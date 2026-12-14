# RiverJobs

RiverJobs is a responsive job portal with a static HTML/CSS/JavaScript frontend, Express API, and PostgreSQL database. The modern RiverJobs interface is retained and its job, applicant, employee, company, and CV-management workflows are connected to the backend.

## Local setup

1. Create a PostgreSQL database.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and `DB_SSL` for your database.
3. Open a terminal in `backend` and run `npm install`.
4. Run `npm run db:schema` to create/update the database tables. This adds the `file_path` column needed for uploaded CVs.
5. Optionally run `npm run db:seed` to add sample categories and companies.
6. Run `npm run dev` and open `http://localhost:3000`.

You can also use VS Code Live Server: open the `frontend` folder itself as the workspace and serve `frontend/index.html`. The API helper connects to `http://localhost:3000/api` during local development.

## Included workflows

- Responsive homepage, featured jobs, job search, categories, and company directory.
- Login and registration.
- Job posting with job type, salary, work schedule, description, requirements, and benefits.
- Applicant form with contact details, cover letter, and actual PDF/DOC/DOCX CV upload (10 MB maximum).
- Employer dashboard with job management and application overview.
- Employee directory, add employee, activate/suspend employee.
- Company directory management, add company, activate/deactivate company.
- CV management, CV download, and application status updates.

## CV file storage

CVs are stored by the backend in `backend/uploads/cvs`, not in a public frontend asset directory. PostgreSQL stores the original filename and relative file path. This avoids exposing applicant CVs as ordinary public static assets. On Render, `render.yaml` configures a persistent disk mounted at `backend/uploads`, so uploaded files survive deploys. Persistent disks may require a paid Render plan.

For an existing database, run `cd backend && npm run db:schema` once to apply the `file_path` migration.

## Deployment and security

Deploy using the included `render.yaml` and set `DATABASE_URL` in Render. Before using real employee or applicant information, add server-side authentication and role-based authorization to employee-management endpoints and the CV download endpoint. The current browser-side login state is not a substitute for API authorization.


## Applicant login and profile
- Browsing jobs is public. Opening the application form requires login; the selected job is remembered and reopened after successful login or registration.
- CV uploads are accepted only for an authenticated account. The backend verifies a signed bearer token and uses the account's registered name, email and phone for the application.
- Applicants can open **My profile** to update their name, phone and address and review their application history.
- Set `AUTH_TOKEN_SECRET` to a long random value in your backend environment (required in production). Existing accounts can log in normally; after deploying this update, users should sign in again to receive a token.

For local development, add `AUTH_TOKEN_SECRET` to `backend/.env` (the `.env.example` shows the setting). Render generates a secret automatically from `render.yaml`.
