# Farm Box

Farm planning web app by [AgriHandbook](https://www.agrihandbook.com): farm profile, production units,
season budget, expenses, income, cost per kg, crop guides and plant protection.

Live app: https://app.agrihandbook.com (served by GitHub Pages from `docs/`).

Farm data is stored only in the user's browser (`localStorage`). The app has a backup and restore box
so users can keep a copy or move to another device.

## Repository layout
- `docs/`  the published web app: `index.html`, `manifest.webmanifest`, `sw.js` (offline support), icons, `CNAME`.
- `blogger-paste.html`  same app for pasting into the Blogger page (HTML view).
- `farmbox-standalone.html`  same app as one plain file, no install or offline support.
- `original/blogger-page-body.html`  content of the live Blogger page on 24 Dec 2026, kept for rollback.
- `src/`  the changes layered on top of the original: `fixes.css`, `fixes.js`, `manifest.webmanifest`, `sw.js`, icons.
- `build.py`  builds all outputs from `original/` and `src/`. Run `python3 build.py` after any change.
- `test/make_pw_test.py`  writes a Playwright script that checks both builds on a 390 x 844 phone screen.

## Changes from the Blogger version
1. Phone layout uses the full screen width, with a shorter header.
2. The tab row fades where more tabs are hidden, and the open tab scrolls into view.
3. Crop guide filters show readable names instead of cut-off first words.
4. Crop guides show 6 items per group with a "Show all" button.
5. Backup and restore of farm data as a JSON file.
6. Installable on phones ("Add to Home screen") and opens offline after the first visit.
7. Less scrolling on phones: branch and crop choices in two columns, Back and Continue stay on screen in
   Farm setup, form fields two per row, budget planner amounts beside their labels, Crop guides opens on a
   list of groups, guide filters on one scrolling line, and an empty dashboard hides cards that would only show zeros.

Saved farm data keeps the same storage keys, so it stays compatible.

## Updating the app
1. Edit files in `src/` (or `build.py` for edits to the original code).
2. Raise `VERSION` in `src/sw.js` so installed copies fetch the new version.
3. Run `python3 build.py` and commit `docs/` with the change.
