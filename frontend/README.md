# RiverJobs frontend

This frontend is plain HTML, CSS, and JavaScript. It uses the browser's native `fetch()` API and does not require a frontend build step, bundler, framework, or third-party API library.

## Run locally

1. Start PostgreSQL and make sure the backend `.env` has a valid `DATABASE_URL`.
2. In a terminal, open `backend/` and run `npm install` once.
3. Start the backend with `npm run dev` (it listens on `http://localhost:3000`).
4. Serve the `frontend/` directory over HTTP. For example, from `frontend/` run `npx serve .`, or use VS Code Live Server.
5. Open the frontend using the URL provided by the static server, usually `http://localhost:5500`.

Do not open `index.html` using `file://`. Browsers block API requests from local files.

## Deploy the complete app to Render

The simplest setup is one Render Node Web Service serving both the frontend and API from the same domain. The root `render.yaml` is configured for this layout:

- Repository root directory: project root (leave Render's Root Directory blank).
- Build command: `cd backend && npm install`
- Start command: `cd backend && npm start`
- Health check: `/api/health`
- Environment variables: `NODE_ENV=production`, `DATABASE_URL=<your managed PostgreSQL connection string>`, and `DB_SSL=true` only if your database provider requires SSL.

The backend's existing static-file middleware serves the `frontend/` directory. The frontend calls `/api` on the same Render domain, so no separate CORS configuration or frontend API URL is needed.

## API URL behavior

`Assets/js/api.js` chooses the API base automatically:

- Local development (`localhost` / `127.0.0.1`): `http://localhost:3000/api`
- Render deployment: `/api` on the current domain

If you later deploy the frontend as a separate static site, define `window.APP_CONFIG.API_BASE_URL` before loading `Assets/js/api.js`, using the full backend URL ending in `/api`.

## Current backend limitations

- The current API does not implement server-side authentication sessions or employer authorization. The dashboard is a frontend convenience, not a secure admin boundary.
- Applications store the resume filename only; actual resume file upload is not implemented.
- Password reset email/OTP delivery is not implemented.
