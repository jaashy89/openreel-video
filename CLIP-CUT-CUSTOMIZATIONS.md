# ClipCut Fork Customizations

This fork (jaashy89/openreel-video) tracks [Augani/openreel-video](https://github.com/Augani/openreel-video) upstream and rebrands/customizes it as **ClipCut (5AB Foundry)**. This document maps every customization so upstream merges stay mechanical and nothing is silently lost.

## After every upstream merge

```bash
pnpm check:clipcut        # verifies every customization below is intact
```

Any `FAIL` output tells you exactly which file to re-apply. The sections below explain each one.

---

## 1. Fork-owned files (upstream can never conflict with these)

| File | Purpose |
|---|---|
| `apps/web/src/clipcut/clipcut-theme.css` | The entire 5AB Foundry theme: lime/ink tokens (light + dark), legacy shadcn HSL retune, Space Grotesk, dark-mode lime hover, and a dark-mode remap of every green/emerald text, border, ring and background utility to lime. Loaded **after** `index.css` in `main.tsx`; unlayered so it always wins the cascade. `index.css` itself stays pure upstream. |
| `apps/web/src/clipcut/extension-bridge.ts` | Chrome extension bridge. Listens for `{ type: "openreel-video", blob, name }` posted by the ClipCut screen-recorder extension and imports the recording into a fresh project. Self-contained (lazy imports, no React). |
| `apps/web/src/clipcut/extension-bridge.test.ts` | Locks the bridge behavior into the test suite. |
| `EXTENSION-SETUP.md` | Protocol/architecture doc for the Chrome extension. |
| `scripts/verify-clipcut-customizations.mjs` | The `pnpm check:clipcut` verifier. |
| `docs/AGENT-CAPABILITIES.md` | Generated agent capability reference, ClipCut-branded title. Upstream regenerates this with `pnpm --filter @openreel/agent docs:capabilities` + `git add -f`; the generator (`packages/agent/src/gen-docs.ts`) carries our "ClipCut Agent" title. |

## 2. Touchpoints inside upstream-owned files (re-apply if `check:clipcut` fails)

These are small edits inside files upstream owns — a merge can revert them.

| File | Edit |
|---|---|
| `apps/web/src/main.tsx` | `import "./clipcut/clipcut-theme.css"` after `./index.css`, and `installExtensionBridge()` in the `if (!blocked)` block. **Never wire the bridge through App.tsx** — upstream rewrites that file and the wiring was lost once already (2.0.1 merge). |
| `apps/web/index.html` | `<title>ClipCut</title>`, Google Fonts CDN `<link>`s (the fork loads fonts from Google instead of vendored `/fonts/google-fonts.css`), theme-color `#0A0A0B`, 5AB dark-boot script. |
| `apps/web/tailwind.config.js` | `fontFamily.sans = Space Grotesk`, JetBrains Mono + Geist Mono, `transitionTimingFunction.foundry`. |
| `apps/web/src/components/welcome/WelcomeScreen.tsx` | Brand name `ClipCut`; welcome card gradient `from-lime-500/20 to-teal-500/20` (not emerald). |
| `apps/web/src/pages/SharePage.tsx` | Brand name `ClipCut`. |
| `apps/web/src/components/Toast.tsx` | Success tone `text-lime-500` (not emerald). |
| `apps/web/src/components/editor/inspector/AdjustmentLayerSection.tsx` | Layers icon `text-lime-500` (not emerald). |
| `apps/web/src/desktop/UpdateBanner.tsx` | "A new version of ClipCut is ready to download." |
| `apps/web/public/manifest.json` | Fork's version (name/short_name ClipCut). |
| `apps/web/public/sw.js` | Fork's version (ClipCut service worker). |
| `apps/web/scripts/vendor-fonts.mjs` | Fork's version (Google Fonts vendoring script). |
| `apps/web/src/components/editor/tour/tour-steps.ts` | Fork's version (tour copy). |
| `apps/web/wrangler.toml` | `name = "clipcut"` / `clipcut-preview` + clipcut domain comments. |
| `apps/web/package.json` | Deploy scripts `--project-name=clipcut`. |
| `apps/web/functions/api/proxy/[[catchall]].ts` | CORS origins `clipcut.pages.dev`, `clipcut-preview.pages.dev`. |
| `apps/web/src/components/editor/AboutDialog.tsx` | No `apps/desktop/package.json` import (this fork is web-only); falls back to the web version. |
| `apps/web/src/components/editor/Toolbar.tsx` | Workspace brand button reads `ClipCut` (not OpenReel). |
| `apps/web/src/components/editor/about-links.ts` | Docs/issues links point at the fork repo (jaashy89/openreel-video). |
| `packages/i18n/src/translate.ts` | Brand substitution: every translated/fallback string renders OpenReel as **ClipCut** (all languages, including English). Keys, URLs and hyphenated identifiers stay untouched — dictionaries and components stay pure upstream. |
| `apps/web/src/hooks/useAnalytics.ts` | Permanent no-op — ClipCut collects no telemetry. The `posthog-js` dependency is removed from `apps/web/package.json`; if a merge reintroduces either, remove again. |
| `apps/web/src/components/audio-mixer/RackPluginsPanel.tsx` | The non-translated plugin-hosting message says "ClipCut desktop app" (t()-wrapped strings are covered by the i18n rebrand). |
| `apps/web/src/components/MobileBlocker.tsx` | Logo alt text is `ClipCut`. |
| `README.md` / `README.zh-CN.md` | Fork-branded: title ClipCut, editor link `clipcut.pages.dev`, clone URLs to the fork repo, upstream-only download/store/sponsor links removed. (Intentional upstream mentions remain only in the "tracks upstream" lines.) |
| `packages/ui/src/styles/globals.css` | Fork's version. |
| `packages/agent/src/gen-docs.ts` | "ClipCut Agent" branding in the generated doc title. |

## 3. Fork policy (not file edits — decisions to re-make on merges)

- **Web-only**: `apps/desktop`, `apps/studio`, `apps/image`, `apps/cloud`, `docs/` (except the agent docs above), `infra/`, `scripts/filters` stay **removed**. Resolve merge conflicts on them as "keep deleted".
- **No CI**: `.github` stays minimal (FUNDING.yml only). Do not accept upstream's desktop/perf/release workflows.
- **Deleted upstream files stay deleted** (e.g. the `mcp-instructions.drift.test.ts` cross-desktop test, `apps/web/src/services/proxy-fullres-export.test.ts` walking `apps/desktop` — that one is patched to tolerate the missing dir).
- **Branding at the i18n layer**: `packages/i18n/src/translate.ts` rewrites OpenReel → ClipCut in every rendered message (all locales, English fallback included). Locale dictionaries and component source strings stay pure upstream, so merges can't revert visible branding.
- **Cloud endpoints** point at upstream's live services (`api.openreel.video`, `openreel-3pq.pages.dev` share API). The fork's former `cloud.clipcut.5ab.org` GPU cloud predates the new architecture. If you self-host, update `apps/web/src/config/api-endpoints.ts` and the `SHARE_SERVICE` binding in `apps/web/wrangler.toml`.

## 4. Upstream merge procedure

```bash
git fetch upstream main
git merge upstream/main
# Resolve conflicts: keep deleted things deleted, take upstream for apps/web + packages,
# then run:
pnpm install
pnpm check:clipcut          # re-apply anything it flags (section 2)
pnpm -r typecheck && pnpm build && pnpm -r test:run
```

The pre-2.0.1 fork state is preserved on branch `backup/pre-upgrade-2.0.1` if anything needs recovering.
