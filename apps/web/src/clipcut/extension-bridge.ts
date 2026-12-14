/**
 * ClipCut extension bridge — fork-owned, merge-resilient.
 *
 * Listens for postMessage events from the ClipCut Chrome extension (screen
 * recorder). When the user clicks "Edit" in the extension, it opens ClipCut
 * and posts the recorded video blob; the bridge imports it into a fresh
 * project.
 *
 * Extension → App messages:
 *   { type: "openreel-video", blob: Blob, name?: string }
 *
 * This module is deliberately self-contained:
 *   - no static imports (the project store is loaded lazily on first
 *     message, so this file adds nothing to the entry chunk);
 *   - installed once from `main.tsx` (see installExtensionBridge), never
 *     from App.tsx — upstream rewrites App.tsx regularly, which is how
 *     the bridge was lost in the 2.0.1 merge;
 *   - kept in `src/clipcut/`, a directory upstream does not have, so
 *     future merges can never conflict with it.
 */

interface ExtensionBridgeMessage {
  type: "openreel-video";
  blob?: Blob;
  name?: string;
}

interface ExtensionStoreApi {
  createNewProject: (name?: string) => void;
  importMedia: (
    file: File,
    onProgress?: (stage: string) => void,
    source?: { recordedTake?: "screen" | "webcam" | "voiceover" },
  ) => Promise<{ success: boolean; error?: { message?: string } }>;
  addClipToNewTrack: (mediaId: string, startTime?: number) => Promise<{ success: boolean }>;
  project: { mediaLibrary: { items: Array<{ id: string; name: string }> } };
}

interface ExtensionToastApi {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
}

declare global {
  interface Window {
    __clipcutExtensionBridgeInstalled?: boolean;
  }
}

const BRIDGE_FLAG = "__clipcutExtensionBridgeInstalled";

async function importProjectStore(): Promise<ExtensionStoreApi> {
  const module = await import("../stores/project-store");
  return module.useProjectStore.getState() as unknown as ExtensionStoreApi;
}

async function importToast(): Promise<ExtensionToastApi> {
  const module = await import("../stores/notification-store");
  return module.toast;
}

async function handleExtensionVideo(data: ExtensionBridgeMessage): Promise<void> {
  const blob = data.blob as Blob;
  const fileName = data.name || "recording.mp4";

  try {
    const file = new File([blob], fileName, {
      type: blob.type || "video/mp4",
    });

    const store = await importProjectStore();
    store.createNewProject(`From Extension — ${fileName}`);

    const importResult = await store.importMedia(file, undefined, {
      recordedTake: "screen",
    });

    if (!importResult.success) {
      throw new Error(importResult.error?.message || "Failed to import media");
    }

    const fresh = await importProjectStore();
    const mediaItem = fresh.project.mediaLibrary.items.find(
      (item) => item.name === fileName,
    );

    if (mediaItem) {
      await fresh.addClipToNewTrack(mediaItem.id, 0);
    }

    const toast = await importToast();
    toast.success("Recording imported", `${fileName} is ready to edit.`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[ClipCut extension bridge] Failed to import video:", err);
    try {
      const toast = await importToast();
      toast.error("Could not import the recording", message);
    } catch {
      // The toast store itself failed to load; the console error above stands.
    }
  }
}

let messageHandler: ((event: MessageEvent) => void) | null = null;

export function installExtensionBridge(): void {
  if (typeof window === "undefined") return;
  if (window[BRIDGE_FLAG]) return;
  window[BRIDGE_FLAG] = true;

  let hasProcessed = false;

  messageHandler = (event: MessageEvent) => {
    const data = event.data as Partial<ExtensionBridgeMessage> | null;
    if (hasProcessed) return;
    if (data?.type !== "openreel-video") return;
    if (!data.blob) return;

    hasProcessed = true;
    void handleExtensionVideo(data as ExtensionBridgeMessage);
  };

  window.addEventListener("message", messageHandler);
}

/**
 * Test-only: removes the installed listener and flag so a test file can
 * exercise a fresh installation per case. Never called by the app.
 */
export function __resetExtensionBridgeForTests(): void {
  if (typeof window === "undefined") return;
  if (messageHandler) window.removeEventListener("message", messageHandler);
  messageHandler = null;
  window[BRIDGE_FLAG] = false;
}
