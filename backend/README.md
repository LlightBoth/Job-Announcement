# Job Portal API — PostgreSQL

## Local setup

1. Use Node.js 20+ and PostgreSQL 14+.
2. Create a database (for example `job_portal`).
3. Copy `.env.example` to `.env` and set `DATABASE_URL`.
4. Install dependencies: `npm install`.
5. Create/update tables: `npm run db:schema`.
6. Import seed data if this is a new database: `npm run db:seed`.
7. Start the API: `npm run dev`.

The frontend is served by the backend when both project folders are siblings. Open
`http://localhost:3000/Component/page/client/index.html`. Alternatively, use a
static server for the frontend; its API configuration defaults to `localhost:3000`
during local development.

## CV upload flow

- `POST /api/applications` accepts `multipart/form-data` with a `cvFile` file field and
  the candidate/job fields.
- PDF, DOC, and DOCX are accepted, up to 10MB. The server checks file signatures,
  creates a random stored filename, and writes the actual bytes to disk.
- Local uploads are stored in `backend/uploads/cvs/` by default.
- The database stores the generated filename in `applications.cv_path`; the original
  filename remains in `file_name` for display.
- `GET /api/applications/:id/cv` streams the stored file to the browser.
- The employee CV page now uses that endpoint for real downloads.
- Existing applications created before this change have no stored CV and show
  “No uploaded file”.

Re-run `npm run db:schema` after deploying this version so the `cv_path` column is
added to an existing PostgreSQL database. The schema change is idempotent.

## Deploy both frontend and backend to Render

A root-level `render.yaml` is included. It runs the backend from `backend/` and serves
the sibling `frontend/` directory from the same web service. It also provisions a
persistent disk mounted at `/var/data`; uploaded CV files are stored at
`/var/data/cvs` in production. This is intentionally different from the local
`backend/uploads/cvs/` path because Render's application filesystem is ephemeral
unless a persistent disk is mounted.

1. Push the repository with both `backend/` and `frontend/` folders plus `render.yaml`
   to a Git provider.
2. In Render, create a Blueprint deployment from that repository.
3. Create or attach a managed PostgreSQL database and set the web service's
   `DATABASE_URL` to its **internal** connection string when available.
4. Confirm `DB_SSL` matches your database provider's requirements. The included
   Render blueprint sets it to `true`; change it if your provider does not require SSL.
5. Deploy. Check `https://YOUR-SERVICE.onrender.com/api/health`.
6. Open `https://YOUR-SERVICE.onrender.com/Component/page/client/index.html`.

For a separately hosted frontend, edit `frontend/Assets/js/api-config.js` so
`window.API_BASE_URL` is set to the backend's HTTPS origin before `apiFetch` is used,
and set the backend `CORS_ORIGINS` environment variable to the exact frontend origin.

## Production security checklist

- This project currently has no server-side login session or role-based authorization.
  The existing browser `localStorage` login state is not proof of identity. The
  applications list, status mutation, and CV download endpoints therefore must not be
  exposed as a private recruiter console in production until server-side authentication
  and authorization are implemented.
- CVs contain personal information. Restrict access to authorized recruiters before
  real public use; do not rely on an unguessable application ID as access control.
- Keep `.env` out of Git, use HTTPS, back up PostgreSQL and the persistent disk, and
  rotate demo credentials before launch.
- Render persistent disks are attached to a single service instance and should be
  included in your backup/retention plan. If you later scale to multiple instances,
  use shared object storage rather than instance-local disk.
