# AgriHandbook Protect

Photo and sign check for crops, cattle and buffalo, goats and sheep, poultry, pigs, fish and prawn, honey bees and silkworm.
Live at https://app.agrihandbook.com/protect/ (built into `docs/protect/` and served by GitHub Pages with the Farm Box site).

- `src/kb/*.js` knowledge base (376 problems, sign checklists, first aid). DRAFT: needs review by a veterinarian and a plant protection specialist. No animal drug doses are given on purpose.
- `src/app.js`, `src/app.css`, `src/i18n.js` the app. English and Hindi screen text are built in; Kannada, Telugu and Tamil screen text, the sign lists and the advice texts are translated on demand by the worker and cached on the device.
- `../worker/src/protect.js` `/protect/identify` (Gemini reads photos and signs against the candidate list for the chosen segment) and `/protect/translate`.
- `build.py` builds `docs/protect/`. `tools_gen_*.js` were one-off generators for the crop list and the crop-group sheets taken from Farm Box.
- Tests: `node test/validate.js` (knowledge base integrity), `node test/golden.js` (classic presentations rank the right problem), `node test/devserver.mjs ../docs` (local server with a mock Gemini; open http://127.0.0.1:8792/protect/?api=http://127.0.0.1:8790).

Privacy: photos and text go to the worker and to Google Gemini only to be read and are not stored by Protect. Saved cases stay in the browser (localStorage).
