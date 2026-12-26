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
- `src/`  the changes layered on top of the original: `fixes.css`, `fixes.js`, `core-patch.js`, `manifest.webmanifest`, `sw.js`, icons.
- `build.py`  builds all outputs from `original/` and `src/`. Run `python3 build.py` after any change.
- `test/make_pw_test.py`  writes a Playwright script that checks both builds on a 390 x 844 phone screen.
- `test/make_ux_test.py`, `test/make_r3_test.py`, `test/make_r4_test.py`, `test/make_r6_test.py`, `test/make_r7_test.py`, `test/make_r8_test.py`, `test/make_r10_test.py`  measure scrolling, test the setup flow, and test several farms, on phone and desktop.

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

8. Farm setup steps are buttons: go back to any earlier step, or forward to any step already reached.
9. Skip on the optional steps (variety type, location, land, seed and variety). Branch, sub-branch and crop stay required.
10. Delete an unfinished setup from the setup flow or from an "Unfinished setup" card on the dashboard,
    which also has Continue and Edit from the start. Every farm in "Your farms" has Edit and Delete.
11. Lists longer than 8 choices (branches, crops, guide groups, guide items) are dropdowns, on phone and desktop.
12. Desktop: dashboard cards in two columns, budget planner and forms in columns, short option lists in a grid.

13. Several farms: every unit, budget line, expense, sale and stock item belongs to the open farm.
    Farm setup, Units, Budget, Expenses, Income, Stock and Cost per kg start with
    a Farm menu to switch farm, compare all farms or set up a new one. The header shows the open farm's name.
    Data tabs ask for a farm first when none is saved.
14. AgriHandbook logo from the website: the full lockup in the top bar, the mark on the Farm Box badge,
    the site's own favicon and iPhone icon, and app icons drawn from the same mark (`src/logo-*.svg`).
15. Workbench (top of Crop guides, and the Workbench button on the dashboard) holds every section for the open farm:
    cultivation guide, plant protection, units, budget, expenses, income, stock and cost per kg.
    The Dashboard and the Workbench have no farm menu; switch farm with Open in "Your farms" or a section's menu.
16. Photo diagnosis goes to our own reader (`worker/`, Cloudflare Worker with Gemini) with up to 3 photos,
    the affected part and the ticked signs; the answer shows what the reader saw. The Base44 reader is the backup.
    The workbench's Plant protection section is the full diagnosis tool on the farm's crop.
17. "On AgriHandbook" links in each section, picked for the open farm's crop: crop guides, mandi prices,
    calculators and schemes. The app reads the site's post list once a day, so new posts appear without an app
    update; `src/links-snapshot.json` (refreshed by `build.py`) is the built-in copy.
18. Data disclosures: "How Farm Box handles your data" in the farm data box, notes where data leaves the
    device (photo diagnosis, Use my location), and `privacy/farm-box-privacy-section.html` for the site's
    privacy policy page.
19. Season tracker (Season tab, Workbench section, "This week" card on the Dashboard): start a season from
    the sowing, transplanting or planting date, and the crop template lays out dated operations. Mark each
    done (with its cost, which goes into Expenses) or skipped, add your own, move the date, record the harvest
    by grade, see cost per acre, cost per kg, yield per acre and gross margin, share the season as a link
    (data after #, compressed), and close it into Past seasons.
    Templates: `src/season-templates.js`, 12 crops, DRAFT until reviewed by an agronomist; each names its source.
20. AgriHandbook look (`src/theme.css`): the site's fonts (Fraunces headings, Plus Jakarta Sans text, stored in
    `src/fonts/` for the web app; the Blogger page uses the site's own), a dark green header with the farm name and
    season day, icons on the tabs, pill buttons, softer cards, coloured stat tiles and a timeline rail on the Season tab.
21. Setup catalogue (`src/catalog.js`): "What do you grow or raise?" search over every crop, animal, type and named
    variety; 19 farm types in four groups (field crops, horticulture, animals and fish, allied), each one step to
    the crop. Reference topics (soil, plant protection, breeding, engineering, economics, landscape, post-harvest,
    animal health, organic practices) are read in Crop guides only. Saved farms move to the new groups by their crop.
    Fruits are listed by climate. Types, spacing and named varieties added as DRAFT (marked `draft` on the item).
22. Dashboard "All farms" table: planned, spent, income and net per farm for the season, tap a farm to open it.

The step navigation, Skip and delete code is in `src/core-patch.js`, which `build.py` places inside the app's own code.

Saved farm data keeps the same storage keys, so it stays compatible.

## Updating the app
1. Edit files in `src/` (or `build.py` for edits to the original code).
2. Raise `VERSION` in `src/sw.js` so installed copies fetch the new version.
3. Run `python3 build.py` and commit `docs/` with the change.

`test/season_jsdom_test.js`, `test/catalog_jsdom_test.js` and `test/smoke_jsdom_test.js` run the season tracker checks without a browser: `node test/season_jsdom_test.js` (needs `npm install jsdom`).
