# Decisions

Choices made where `PETIT_A_PETIT_SPEC.md` was ambiguous, or where the build environment forced a call. Newest at the bottom.

## Milestone 1 — Scaffold

1. **Repo and hosting.** This replaces Nihongo Dash in the same GitHub repo, at the owner's request; the last Nihongo Dash version is tagged `nihongo-dash-final`. The repo was then renamed to `petit-a-petit`, so GitHub Pages serves the app at `/petit-a-petit/`. The base path lives in one constant in `vite.config.ts`.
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

## Milestone 2 — Content pipeline

13. **Content is validated at build time.** A small Vite plugin (`src/content/pipeline.ts`) runs `validateContent()` and fails the build on any problem. That covers broken references, duplicate ids, cloze lines without exactly one blank, café dead ends or unreachable nodes, missing curveballs, unknown `{tokens}` and missing `verified` flags. It also regenerates `CONTENT_REVIEW.md`, and a test fails if the committed copy is stale. The validator is hand-written rather than a schema library, to keep dependencies at zero.
14. **An `items` step type** (a list of item ids) joins the spec's single-item `item` step, so a lesson can introduce related words together.
15. **Gendered French** is stored as `fr` (the female form, the default for this learner) plus an optional `frMale`. Personal details are `{name}`, `{nationality}`, `{nationalityEn}` and `{dreamDestination}` tokens, filled in at runtime. An unfilled name reads as "…".
16. **Each unit's five steps are five lessons** (`unit.paris-cafe.step1` … `step5`), matching the spec's lesson-id example. A unit is complete when all five are done.
17. **Sound items** (the Phase 0 concepts, such as `sound.u-vs-ou`) get only minimal-pair cards, and only when they have pairs. The example words are ordinary `word` items.
18. **The UI words taught in Phase 2** (*Commencer, Révision, Lire, Réglages, Mon Carnet*) have no items in v1, so those labels stay English until Phase 2 content exists. The validator allows this only for `taughtIn: "phase2"`.
19. **The Paris café scene opens from the start** (`unlockedFromStart`), so the Café tab is never empty. Other scenes open when their unit is done.
20. **Café corrections are gentle tips.** In scripted v1 conversations she can't say anything wrong, so "corrections" are usage tips. A tip with `when` is shown only if she passed that node.
21. **Paintings ship with `image: null`.** Images aren't downloaded yet, so the app shows the spec's elegant placeholder. All eight are listed in `CONTENT_REVIEW.md` → "Images needed".
22. **Extra culture content** beyond the spec's seeds is two myths (Napoleon's height, the Eiffel Tower's 20-year permit), each with `needsSource: true`.

## Milestones 3–5 — Review engine, audio, Today and the session player

23. **First review is tomorrow.** A newly introduced item's cards are first due at local midnight, not immediately. Otherwise finishing a lesson put a wall of brand-new cards into the very next session. Cards practiced inside the lesson still get FSRS's short-term steps.
24. **The daily new-item limit gates lessons, not single items.** A lesson may start while she's under the limit (10 by default), even if it then runs a little over, so a lesson is never cut in half. Above 60 due reviews, no new lesson is offered, and Today says why in one line.
25. **Typed answers are lenient about punctuation.** Besides the spec's rules (§7.4), commas, ellipses and guillemets are ignored too, and œ may be typed as oe. Punctuation is never what's being tested.
26. **Lesson practice uses one card per item.** It's the fill-in card if the item has one, else listening, else recognition. That keeps a practice step short, and each rating goes through FSRS.
27. **The minimal-pair drill in a lesson is ungraded** ear training (six rounds). The minimal-pair card is graded later, in reviews.
28. **Recordings are never stored.** The spec's optional "Keep" isn't built: it would need a new table for audio blobs, and nothing else depends on it.
29. **Speaking a Café reply.** Where speech recognition exists, the mic listens, shows "Here's what I heard", and sends the closest suggested reply when it's a good match. It's never a grade. Where recognition is missing, the mic is hidden and she taps a reply.
30. **The Café conversation engine was built in milestone 5,** not 7, because the 30-minute session and the unit roleplay steps both need it. Milestone 7 adds the Café home screen.
31. **A session row is saved once at least one step is finished.** Quitting early still counts toward the consistency dots, because quitting is never framed as failure.
32. **Audio:**
    - Speech is primed on the first tap, because iOS blocks speech that doesn't start inside a tap.
    - Lines that start on their own wait 300 ms first, so they never sound abrupt.
    - Every spoken line has a timeout, because some engines never report that they finished.
    - Pre-recorded files are found through a build-time list (`virtual:audio-manifest`), so the app never probes the network for missing files.
33. **French spacing is non-breaking.** The space before ? ! : ; » and after « becomes a non-breaking space when content loads, so punctuation never wraps onto its own line. The JSON and `CONTENT_REVIEW.md` keep plain spaces.
34. **Speaking moments rotate daily:** repeat a phrase she knows, describe the painting of the week, or answer an "about me" question. The "about me" prompts live in `about-me.json` and are drafts like all the other French.
