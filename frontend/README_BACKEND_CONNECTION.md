# Job Portal Frontend — PostgreSQL Backend

Keep `backend/` and `frontend/` as sibling folders in the same repository.

## Local development

1. Configure PostgreSQL and `backend/.env`.
2. In `backend/`, run `npm install`, `npm run db:schema`, `npm run db:seed`, then `npm run dev`.
3. Open `http://localhost:3000/Component/page/client/index.html` (backend serves frontend assets).
4. For VS Code Live Server, `Assets/js/api-config.js` targets `http://localhost:3000` on localhost.

## CV upload

The application page now submits the actual file as `multipart/form-data` under `cvFile`.
The backend accepts PDF, DOC, and DOCX files up to 10MB, saves them to
`backend/uploads/cvs/` locally, and stores the generated filename in PostgreSQL.
The employee CV page downloads the real file from `/api/applications/:id/cv`.

## Render

Use the root `render.yaml` Blueprint so Render deploys the backend and serves the
sibling frontend from the same service. Configure `DATABASE_URL` for a managed
PostgreSQL database. The blueprint mounts a persistent disk at `/var/data`, and
sets `UPLOAD_DIR=/var/data/cvs`; this keeps CVs across deploys/restarts. Do not use
Render's ordinary application filesystem for uploaded CVs because it is ephemeral.

If frontend and backend are hosted separately, set `window.API_BASE_URL` in
`Assets/js/api-config.js` to the backend HTTPS origin and configure backend
`CORS_ORIGINS` with the exact frontend origin.

## Important production limitation

The current project does not implement server-side sessions or role-based access
control. `localStorage` login state is only a UI convenience. Do not expose recruiter
CV listings or download/status endpoints to the public internet until proper backend
authentication and authorization have been added.
