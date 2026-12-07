# Deploy the frontend on Vercel

1. Import this repo in Vercel.
2. **Root Directory**: `frontend` · Framework: **Vite** · Build: `npm run build` · Output: `dist`.
3. The API address comes from `frontend/.env.production`:
   `VITE_API_URL=https://dojotraining.pythonanywhere.com`
   (or set the same variable under Project -> Settings -> Environment Variables).
4. Deploy. Then add the Vercel URL (e.g. `https://your-app.vercel.app`) to
   `CORS_ALLOWED_ORIGINS` in the backend's `.env` on PythonAnywhere and Reload the web app.

`frontend/vercel.json` sends every page URL to `index.html`, so links like `/admin/report` work on refresh.

Local dev is unchanged: `npm run dev` proxies `/api` and `/media` to `http://127.0.0.1:8000`.
