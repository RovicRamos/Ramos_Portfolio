# Rovic Fermin Ramos - Portfolio

Personal portfolio site with an admin page (`/admin.html`) and REST API (`/api/*`) configured for Netlify.

## Stack

- Static frontend (`public/index.html`, `public/admin.html`, `public/style.css`, `public/app.js`, `public/admin.js`)
- Netlify Functions REST API (`netlify/functions/api.mjs`)
- Storage: uses MySQL/TiDB when `TIDB_HOST` or `DB_HOST` is set (`database/portfolio.sql`), Netlify Blobs when deployed without a DB, or a local JSON file during `npm run dev`
- Postman collection (`postman_collection.json`) and API reference (`API.md`)

## Running Locally

Requires Node.js 20 or newer.

```bash
npm install
npm run build
npm run dev
```

Pages:
- Portfolio: `http://localhost:8888/`
- Admin: `http://localhost:8888/admin.html` (default login: `admin` / `portfolio2026`)
- API health check: `http://localhost:8888/api/health`

Run API tests:

```bash
npm test
```

## Deploying to Netlify

1. Push this folder to GitHub and import the repo in Netlify.
2. `netlify.toml` sets the build command (`npm run build`), publish folder (`public`), and functions folder (`netlify/functions`).
3. Set these environment variables in **Site configuration -> Environment variables**:
   - `ADMIN_USER` (default: `admin`)
   - `ADMIN_PASSWORD` (set a strong password)
   - `API_TOKEN` (static token for Postman `Authorization: Bearer` or `X-API-Key`)
4. Optional MySQL / TiDB Cloud setup:
   - Import `database/portfolio.sql` in TiDB Cloud or phpMyAdmin.
   - Add `TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, and `TIDB_DATABASE` (or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) in Netlify environment variables and redeploy.

## Testing with Postman

1. Import `postman_collection.json` into Postman.
2. Open the collection's **Variables** tab and set `base_url` to `http://localhost:8888` (or your Netlify URL).
3. Update `admin_username` and `admin_password` if you changed them in Netlify.
4. Click **Run collection**. All temporary test entries created during the run are deleted at the end.
