# Weather Compass

A post and tool for agrihandbook.com about how weather affects crops.

- `src/article.html` the article (the tool is inserted at `<!--TOOL-->`)
- `src/calc.js` weather maths (VPD, ET0, light units, GDD, height correction)
- `src/crops.js` DRAFT crop needs (83 crops) and the suitability engine
- `src/ui.js`, `src/compass.css` the widget
- `build.py` makes `dist/weather-compass-post.html`: one block to paste into Blogger's HTML view
- `../worker/src/wx.js` the `/wx/*` weather relay (MET Norway forecast, NASA POWER history and climate, OpenStreetMap place search). Deployed with the worker.
- `test/` calibration and sanity scripts and saved climate fixtures. `node test/calibrate.js`

Crop numbers are planning ranges that need review by an agronomist before the tool is promoted.
Run locally: `node test/devserver.mjs dist` then open http://127.0.0.1:8791/test.html
