# Run RiverJobs with VS Code Live Server

You do **not** need to open HTML files using `file://`. Serve the `frontend` folder with Live Server instead.

## 1. Start the backend first

Open a terminal in the project folder and run:

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`, set your PostgreSQL `DATABASE_URL` (and any required database settings), then initialize the schema if this is a fresh database:

```bash
npm run db:schema
npm run db:seed   # optional sample data
npm run dev
```

The backend should be available at `http://localhost:3000`. Check `http://localhost:3000/api/health`.

## 2. Start the frontend with Live Server

1. Open the project folder in VS Code.
2. Install the **Live Server** extension if it is not installed.
3. In VS Code Explorer, right-click `frontend/index.html`.
4. Choose **Open with Live Server**.
5. The browser should open at `http://127.0.0.1:5500` (or `http://localhost:5500`).

The root page automatically opens `Component/page/client/index.html`. CSS, JavaScript, images and page-to-page links are loaded from the served frontend folder.

## 3. API connection

`frontend/Assets/js/api-config.js` automatically points Live Server on `localhost` / `127.0.0.1` to `http://localhost:3000`. The backend allows the usual Live Server ports 5500 and 5501 by default. If you use a different port, set `CORS_ORIGINS` in `backend/.env` to include the exact frontend origin, for example:

```env
CORS_ORIGINS=http://127.0.0.1:5502,http://localhost:5502
```

If your backend runs on a different host or port, edit `window.API_BASE_URL` near the top of `frontend/Assets/js/api-config.js` before the scripts load. Do not include a trailing slash.

## 4. CV uploads

Use the application form from the Live Server website. The browser sends the CV to the backend API; the backend stores the file. Live Server does not store uploads. In local development, the backend upload directory is `backend/uploads/cvs/`. On Render, use the configured persistent disk path.

## 5. Common issues

- **CORS error:** ensure the frontend origin (including port) is listed in `CORS_ORIGINS`, then restart the backend.
- **Failed to fetch:** make sure the backend is running and `http://localhost:3000/api/health` responds.
- **Database error:** verify `DATABASE_URL`, start PostgreSQL, and run `npm run db:schema`.
- **CSS/images missing:** open the site through Live Server with `frontend` as the served folder; do not double-click HTML files.
- **Port already in use:** Live Server may choose 5501; that port is allowed by the default backend CORS configuration.

For production on Render, use the Render deployment instructions in the repository root.
