#!/usr/bin/env node
/**
 * Verifies that all ClipCut fork customizations are still in place.
 *
 * Run this after every upstream merge:
 *   node scripts/verify-clipcut-customizations.mjs   (or: pnpm check:clipcut)
 *
 * It checks, file by file, that upstream changes have not silently reverted
 * our branding, theme, extension bridge or deploy configuration. Any FAIL
 * means: re-apply that customization (see CLIP-CUT-CUSTOMIZATIONS.md).
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (p) => readFileSync(join(root, p), "utf8");
let failures = 0;

function check(name, file, test) {
  try {
    if (!existsSync(join(root, file))) throw new Error("file is missing");
    const ok = test(read(file));
    if (ok) {
      console.log(`  PASS  ${name}`);
    } else {
      throw new Error("content check failed");
    }
  } catch (err) {
    failures++;
    console.log(`  FAIL  ${name}  (${file}: ${err.message})`);
  }
}

console.log("ClipCut fork customizations:\n");

// --- Fork-owned files (upstream never has these; they must simply exist) ---
check("extension bridge module", "apps/web/src/clipcut/extension-bridge.ts", (s) =>
  s.includes("openreel-video") && s.includes("installExtensionBridge"));
check("Foundry lime theme css", "apps/web/src/clipcut/clipcut-theme.css", (s) =>
  s.includes("#dfff61") && s.includes("#65a30d") && s.includes("Space Grotesk"));
check("dark mode remaps green to lime", "apps/web/src/clipcut/clipcut-theme.css", (s) =>
  s.includes(".text-green-400") && s.includes(".bg-green-500") && s.includes(".border-green-500\\/30"));
check("extension setup doc", "EXTENSION-SETUP.md", () => true);

// --- Touchpoints inside upstream-owned files (these get lost on merges) ---
check("main.tsx wires theme css", "apps/web/src/main.tsx", (s) =>
  s.includes("./clipcut/clipcut-theme.css"));
check("main.tsx installs extension bridge", "apps/web/src/main.tsx", (s) =>
  s.includes("installExtensionBridge"));
check("index.html title is ClipCut", "apps/web/index.html", (s) =>
  /<title>ClipCut<\/title>/.test(s));
check("index.html loads Google Fonts CDN", "apps/web/index.html", (s) =>
  s.includes("fonts.googleapis.com"));
check("tailwind uses Space Grotesk", "apps/web/tailwind.config.js", (s) =>
  s.includes("Space Grotesk"));
check("tailwind keeps foundry easing", "apps/web/tailwind.config.js", (s) =>
  s.includes("foundry:"));
check("welcome screen is ClipCut-branded", "apps/web/src/components/welcome/WelcomeScreen.tsx", (s) =>
  /\bClipCut\b/.test(s) && s.includes("from-lime-500/20"));
check("welcome has no emerald gradient", "apps/web/src/components/welcome/WelcomeScreen.tsx", (s) =>
  !s.includes("from-emerald-500"));
check("share page is ClipCut-branded", "apps/web/src/pages/SharePage.tsx", (s) =>
  /\bClipCut\b/.test(s));
check("toast success uses lime", "apps/web/src/components/Toast.tsx", (s) =>
  s.includes("text-lime-500") && !s.includes("text-emerald-500"));
check("adjustment layer icon uses lime", "apps/web/src/components/editor/inspector/AdjustmentLayerSection.tsx", (s) =>
  s.includes("text-lime-500") && !s.includes("text-emerald-500"));
check("update banner says ClipCut", "apps/web/src/desktop/UpdateBanner.tsx", (s) =>
  s.includes("new version of ClipCut"));
check("manifest is ClipCut", "apps/web/public/manifest.json", (s) =>
  s.includes('"name": "ClipCut"'));
check("service worker is ClipCut", "apps/web/public/sw.js", (s) =>
  s.includes("ClipCut"));
check("wrangler deploys clipcut", "apps/web/wrangler.toml", (s) =>
  /^name = "clipcut"/m.test(s));
check("deploy script targets clipcut", "apps/web/package.json", (s) =>
  s.includes("--project-name=clipcut"));
check("proxy allows clipcut origins", "apps/web/functions/api/proxy/[[catchall]].ts", (s) =>
  s.includes("https://clipcut.pages.dev"));
check("generated agent doc is ClipCut-branded", "docs/AGENT-CAPABILITIES.md", (s) =>
  s.includes("# ClipCut Agent — Capability Reference"));
check("AboutDialog needs no desktop package", "apps/web/src/components/editor/AboutDialog.tsx", (s) =>
  !s.includes("desktop/package.json"));
check("i18n rebrands OpenReel to ClipCut", "packages/i18n/src/translate.ts", (s) =>
  s.includes("rebrand") && s.includes("ClipCut"));
check("toolbar brand button says ClipCut", "apps/web/src/components/editor/Toolbar.tsx", (s) =>
  /\/>ClipCut/.test(s) && !/\/>OpenReel/.test(s));
check("about links point at the fork repo", "apps/web/src/components/editor/about-links.ts", (s) =>
  s.includes("github.com/jaashy89/openreel-video"));
check("README is ClipCut-branded", "README.md", (s) =>
  s.startsWith("# ClipCut") && s.includes("https://clipcut.pages.dev/"));
check("Chinese README is ClipCut-branded", "README.zh-CN.md", (s) =>
  s.startsWith("# ClipCut") && s.includes("https://clipcut.pages.dev/"));
check("analytics is a permanent no-op", "apps/web/src/hooks/useAnalytics.ts", (s) =>
  !s.includes("posthog") && s.includes("isEnabled: false"));
check("no posthog dependency", "apps/web/package.json", (s) =>
  !s.includes("posthog"));
check("rack plugin message says ClipCut", "apps/web/src/components/audio-mixer/RackPluginsPanel.tsx", (s) =>
  !s.includes("needs the OpenReel desktop app"));
check("mobile blocker alt says ClipCut", "apps/web/src/components/MobileBlocker.tsx", (s) =>
  !s.includes('alt="OpenReel"'));

console.log(
  failures === 0
    ? "\nAll ClipCut customizations are in place."
    : `\n${failures} customization(s) MISSING — re-apply per CLIP-CUT-CUSTOMIZATIONS.md.`,
);
process.exit(failures === 0 ? 0 : 1);
