# Decisions: 029-quick-start

- Extended `e2e/guide-screens.e2e.ts` (not in scope_files) with per-screen state-marker assertions for the four new screens. The generic loop proves offline open only; the markers prove each setup lands in the state the guide describes. Reviewer-20 accepted; lead informed in the final report.
- Deferred app strings kept unchanged (`savedAsMessage` in `src/lib/browser/download.ts`, Students-screen empty-state sentence): neither disagrees with the guide. Cites lead-decisions "A place for everything": "Download-location wording" and "Empty-state sentence (spec 008)".
- Assumptions per spec: Finder icon described as "the blue-and-white face in the Dock"; Windows Extract All window shows the `Safe Hands Log` folder.
- One-page fit: content overflowed by about 20 percent at the original stylesheet. Tightened `guide.css` spacing (line-height 1.5 to 1.35, `@page` margin 0.75in to 0.5in, smaller h1/h2/p/list margins) and dropped the Mac Option-Command-L shortcut. "No internet is needed." was kept because it fits. Body font size unchanged at 11pt. Fit is tight (about 955 of 960px), so any later added text needs trimming.
- Step 15 and 18 acts filter `getByRole('status')` by text because two status paragraphs can be on screen (the skills screen also shows the storage statement).
- Lead approved the scope extension to `e2e/guide-screens.e2e.ts` (per-entry state checks for the new screens belong there).
