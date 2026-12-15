# Deployment Guide — Bengaluru Civic Connect

This project has two deployable parts:

- `frontend` — React + Vite static site
- `backend` — Node.js + Express API
- MongoDB Atlas — database

Recommended free/free-tier setup: **Render** for both the frontend (Static Site) and backend (Web Service), and **MongoDB Atlas** for the database. Vercel/Netlify also work for the frontend; SPA config files are included for those platforms.

> Never commit `backend/.env` or `frontend/.env`. Set secrets in the hosting dashboards instead.

## Current production deployment

| Service | URL |
|---|---|
| Frontend (Render Static Site) | https://bengaluru-civic-connect-web.onrender.com |
| Backend (Render Web Service) | https://bengaluru-civic-connect-api.onrender.com |
| Health check | https://bengaluru-civic-connect-api.onrender.com/api/health |

The backend service uses `https://bengaluru-civic-connect-web.onrender.com` as `CLIENT_URL` and the frontend uses `https://bengaluru-civic-connect-api.onrender.com` for `VITE_API_URL` / `VITE_SERVER_URL`.

> Render free web services spin down after inactivity, so the first request after idle can take 30–60 seconds.

---

## 1. Deploy the backend on Render

1. Sign in to [Render](https://render.com/) and choose **New → Web Service**.
2. Connect the GitHub repository: `vivekgit103/Bengaluru-Civic-Connect`.
3. Use these settings:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add these environment variables in Render:

```env
NODE_ENV=production
MONGO_URI=your-mongodb-atlas-connection-string
JWT_SECRET=a-long-random-production-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-frontend.vercel.app
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

Do **not** set `PORT`; Render provides it automatically.

5. In MongoDB Atlas, open **Network Access** and allow the backend to connect:
   - Easiest: add `0.0.0.0/0`.
   - More restrictive: allow Render's outbound IPs if your plan provides static IPs.
6. Deploy and wait for the health check to pass.

### Seed the database (only once)

The current Atlas database already has the demo accounts and an empty complaint board. If you create a **new empty database**, seed it once from your computer:

```bash
cd backend
# temporarily point MONGO_URI at the production database
npm run seed
```

> Warning: `npm run seed` clears users, complaints, and notifications. Do not run it after real data exists.

### Photo uploads on Render

Render's filesystem is ephemeral. Without Cloudinary, complaint photos stored in `backend/uploads` disappear when the service restarts or redeploys. For production, configure:

```env
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

---

## 2. Deploy the frontend on Vercel

1. Sign in to [Vercel](https://vercel.com/) and choose **Add New → Project**.
2. Import `vivekgit103/Bengaluru-Civic-Connect`.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add these environment variables:

```env
VITE_API_URL=https://your-backend.onrender.com/api
VITE_SERVER_URL=https://your-backend.onrender.com
VITE_SHOW_DEMO_LOGINS=false
```

5. Deploy.

The included `frontend/vercel.json` sends React Router paths such as `/login` and `/forgot-password` to `index.html`, so refreshes work.

### Netlify alternative

Use `frontend` as the base directory, `npm run build` as the build command, and `dist` as the publish directory. The included `frontend/public/_redirects` handles SPA routing.

---

## 3. Connect frontend, backend, and Google

1. Copy the deployed Vercel URL, for example:

```text
https://bengaluru-civic-connect.vercel.app
```

2. In Render, update:

```env
CLIENT_URL=https://bengaluru-civic-connect.vercel.app
```

   - Use the exact origin.
   - No trailing slash.
   - For multiple origins, separate them with commas:
     `CLIENT_URL=http://localhost:5173,https://bengaluru-civic-connect.vercel.app`

3. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
   - Open your OAuth 2.0 Web client.
   - Under **Authorized JavaScript origins**, add:
     `https://bengaluru-civic-connect.vercel.app`
   - Keep `http://localhost:5173` for local development.
   - No redirect URI is required for this sign-in flow.

4. Redeploy or restart the Render backend after changing environment variables.

---

## 4. Enable real forgot-password emails

In production, password reset sends codes through the configured email provider.
Use Brevo's HTTPS API on a free Render web service, which blocks outbound SMTP on ports 25, 465, and 587.

Create a Brevo API key with transactional email send permission and configure a verified sender.
In the Render backend's **Environment** page, add:

```env
BREVO_API_KEY=your-brevo-api-key
EMAIL_FROM=Bengaluru Civic Connect <verified-sender@example.com>
```

Save and deploy the backend, then request a reset using a test account with an inbox you control.
For local development or a host that permits SMTP, the `SMTP_*` settings in `backend/.env.example` are also supported.

---

## 5. Post-deployment checks

- Open `https://your-backend.onrender.com/api/health` — should return `success: true`.
- Sign in as admin with the seeded demo account.
- Open the site in an incognito window and test **Continue with Google**.
- Test **Forgot password?** and confirm the email arrives.
- Submit a complaint with a photo and confirm the image survives a backend restart (Cloudinary/persistent disk).
- Refresh a nested route such as `/login` to confirm SPA routing.

---

## 6. Common problems

| Problem | Fix |
| :--- | :--- |
| CORS error | Set `CLIENT_URL` to the exact deployed frontend origin and restart Render. |
| Google origin error | Add the deployed frontend origin to Authorized JavaScript origins and wait a few minutes. |
| Atlas authentication failed | Correct `MONGO_URI`; URL-encode special characters in the password. |
| Atlas connection timeout | Add the backend to Atlas **Network Access**. |
| Password reset email missing | Check `BREVO_API_KEY`, the verified `EMAIL_FROM` sender, and the Render and Brevo logs. |
| Images disappear after restart | Configure Cloudinary or attach persistent storage to the backend. |
| Backend slow on first request | Render free services spin down when idle; the first request wakes them. |

---

## Local development reminder

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`, then fill in your own values. These files are git-ignored and must never be pushed.
