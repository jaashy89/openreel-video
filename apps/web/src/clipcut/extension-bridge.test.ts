import { describe, expect, it, vi, beforeEach } from "vitest";
import { installExtensionBridge, __resetExtensionBridgeForTests } from "./extension-bridge";

/** The project store is imported lazily by the bridge; mock both targets. */
vi.mock("../stores/project-store", () => {
  const state = {
    createNewProject: vi.fn(),
    importMedia: vi.fn().mockResolvedValue({ success: true }),
    addClipToNewTrack: vi.fn().mockResolvedValue({ success: true }),
    project: {
      mediaLibrary: {
        items: [{ id: "m1", name: "recording.mp4" }],
      },
    },
  };
  return { useProjectStore: { getState: () => state } };
});

vi.mock("../stores/notification-store", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import { useProjectStore } from "../stores/project-store";
import { toast } from "../stores/notification-store";

const postFromExtension = (blob?: Blob, name?: string) => {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { type: "openreel-video", blob, name },
    }),
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  // Fresh installation per case: the module keeps a one-shot guard that must
  // not leak between tests.
  __resetExtensionBridgeForTests();
  installExtensionBridge();
});

describe("ClipCut extension bridge", () => {
  it("imports a recording posted by the extension into a fresh project", async () => {
    const blob = new Blob(["screen-recording"], { type: "video/mp4" });
    postFromExtension(blob, "recording.mp4");

    await vi.waitFor(() => {
      expect(useProjectStore.getState().createNewProject).toHaveBeenCalledWith(
        "From Extension — recording.mp4",
      );
    });

    const state = useProjectStore.getState();
    await vi.waitFor(() => {
      expect(state.importMedia).toHaveBeenCalledWith(
        expect.any(File),
        undefined,
        { recordedTake: "screen" },
      );
      expect(state.addClipToNewTrack).toHaveBeenCalledWith("m1", 0);
      expect(toast.success).toHaveBeenCalledWith(
        "Recording imported",
        "recording.mp4 is ready to edit.",
      );
      expect(toast.error).not.toHaveBeenCalled();
    });
  });

  it("reports a toast error when the import fails", async () => {
    const state = useProjectStore.getState();
    vi.mocked(state.importMedia).mockResolvedValueOnce({
      success: false,
      error: { code: "UNSUPPORTED_FORMAT", message: "Unsupported codec" },
    });

    postFromExtension(new Blob(["x"]), "broken.webm");

    await vi.waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Could not import the recording",
        "Unsupported codec",
      );
    });
  });

  it("ignores messages that are not from the extension", async () => {
    window.dispatchEvent(
      new MessageEvent("message", { data: { type: "something-else" } }),
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(useProjectStore.getState().createNewProject).not.toHaveBeenCalled();
  });

  it("processes only the first extension message", async () => {
    postFromExtension(new Blob(["first"]));
    postFromExtension(new Blob(["second"]));

    await vi.waitFor(() => {
      expect(useProjectStore.getState().createNewProject).toHaveBeenCalledTimes(1);
    });
  });
});
