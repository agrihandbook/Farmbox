# Farm Box photo reader (Cloudflare Worker)

Receives plant photos from the app, asks Google Gemini to compare them with the crop's list of known
problems, and returns the closest matches. The Gemini key is a Worker secret and never reaches the browser.

- `POST /identify`: photos (up to 3), crop, affected part, ticked signs, candidate problems.
- `GET /models`: Gemini models the key can use (from an allowed origin only).
- `GET /health`: whether the key is set.

Only requests from the origins in `ALLOWED_ORIGINS` are answered. Each visitor is limited to 12 photos
per 10 minutes (best effort, per Worker instance). Models in `GEMINI_MODELS` are tried in order.

Deploys from GitHub Actions (`.github/workflows/deploy-worker.yml`) on every push to `main` that touches
`worker/`, using the repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `GEMINI_API_KEY`.
