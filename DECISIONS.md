# Decisions

Choices made where `PETIT_A_PETIT_SPEC.md` was ambiguous, or where the build environment forced a call. Newest at the bottom.

## Milestone 1 — Scaffold

1. **Repo and hosting.** Built in the existing `Nihongi-dash` GitHub repo and served by GitHub Pages at `/Nihongi-dash/`, replacing Nihongo Dash at the owner's request. The last Nihongo Dash version is tagged `nihongo-dash-final`. The base path lives in one constant in `vite.config.ts`; change it there if the repo is renamed.
2. **Hash routing.** Uses `HashRouter` (`…/Nihongi-dash/#/journey`). GitHub Pages has no SPA fallback, and hash URLs work identically online, offline and from the iOS home screen. The spec's route paths are unchanged after the `#`.
3. **Manifest `start_url` / `scope`** are the base path rather than `/`, because the app does not live at the domain root.
4. **TypeScript 6.0.3, not 7.0.2.** `typescript-eslint` (required for ESLint) supports TypeScript `<6.1` only. Everything else is pinned to the current stable release.
5. **`.npmrc` sets `legacy-peer-deps=true`.** npm 10.8's resolver crashes (`Cannot read properties of null (reading 'edgesOut')`) on the optional peer dependencies of Vite 8 and `@vitejs/plugin-react` 6. The flag affects only peer-dependency resolution; all versions are still pinned exactly.
6. **Fonts load the Latin subset only.** It covers every French character (accents, ç, œ, « », ’), so the other subsets would only add precache weight.
7. **Café tab label.** The spec's label map lists *Le Café*, but the mockup's tab reads *Café*. The tab says *Café* (always unlocked, as the spec notes); *Le Café* stays the screen title.
8. **Bonjour greeting subtitle.** It reads "Hello", not "Good morning", because *Bonjour* is shown all day until 18:00. *Bonsoir* reads "Good evening", as in the mockup.
9. **Placeholders are hidden in the UI.** Unfilled `[LIKE_THIS]` values in `personal.json` render as empty (for example, "Bonsoir" with no name) rather than showing brackets.
10. **Mockup vs spec.** The spec wins where they differ. The Today screen puts "Your session" and the Start button above the painting. The Café uses suggested-reply buttons in v1 (the mockup's free-text box is the v2 AI design). Chart "sample data" is never shown.
11. **Icons** are a gilt Cormorant Garamond "P" on navy. The glyph is converted to an SVG path, so the icon doesn't depend on installed fonts. PNGs are rendered from that SVG.
12. **jsdom 29.1.1, not 30.** jsdom 30 needs Node ≥ 22.22 (and not 25). The local machine runs Node 20, so 29.1.1 is the newest release that runs everywhere. CI uses Node 22.
