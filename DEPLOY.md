# MindCare Deployment Guide (MongoDB Atlas, Render & Vercel)

> **Verify Helplines Before Launch:** Review [`src/config/helplines.js`](src/config/helplines.js) and confirm national (`112`, `14416`) and campus helpline numbers with your institution's student-welfare office before going live.

---

## 1. Local Setup & Seeding

1. Install dependencies (Node.js >= 18; Node 20 LTS recommended):
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env` and fill in `MONGODB_URI` and a strong `JWT_SECRET` (minimum 32 characters in production).
3. Seed the initial Admin, Demo Counsellor, Demo Student, and public resources:
   ```bash
   npm run seed
   ```
4. Start the single-deployment server (serves both REST API and SPA frontend):
   ```bash
   npm start
   ```
5. Verify health:
   - Open `http://localhost:3000`
   - Check `GET http://localhost:3000/api/health`

---

## 2. MongoDB Atlas Setup (Step-by-Step)

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** privileges and a strong password (avoid unencoded special characters or URL-encode them).
3. Under **Network Access**, add IP access:
   - For local testing: click **Add Current IP Address**.
   - For Render or Vercel deployments (dynamic egress IPs): add `0.0.0.0/0` and rely on strong credentials + TLS.
4. Click **Connect -> Drivers -> Node.js**, copy the `mongodb+srv://...` connection string, and insert your password and database name (e.g., `/mindcare?retryWrites=true&w=majority`).
5. Set `MONGODB_URI` in your `.env` (local) or hosting dashboard, then run `npm run seed` once against the Atlas cluster.

---

## 3. Deploy to Render (Single Server via `render.yaml`)

1. Push the `mindcare` directory to a Git repository (or set Root Directory to `mindcare` if inside a parent repo).
2. In Render, choose **New -> Blueprint** and select the repo containing `render.yaml`.
3. Provide the prompted secrets:
   - `MONGODB_URI`: your MongoDB Atlas SRV string
   - `APP_BASE_URL`: your Render service URL (e.g., `https://mindcare-wellness.onrender.com`)
   - Optional: `SMTP_*` variables (for password reset emails) and `LLM_API_KEY` (for AI Wellness Chat)
4. Render automatically runs `npm ci`, `npm start`, and monitors `/api/health`.
5. Run `npm run seed` from Render Shell (or locally pointing at the Atlas URI) to provision the initial Admin and sample resources.

---

## 4. Deploy to Vercel (Serverless + Static SPA via `vercel.json`)

1. Connect `https://github.com/dineshpandurangan07/MindCard` in the Vercel dashboard (keep Root Directory as `./` when deploying the `MindCard` repository directly).
2. `vercel.json` routes:
   - `/api/*` -> `api/index.js` (reuses a single cached Mongoose connection across warm invocations)
   - Static files (`public/**`, including `public/vendor/chart.umd.js`) served directly from Vercel CDN with SPA fallback to `/index.html`
3. Add environment variables in **Vercel Project Settings -> Environment Variables**:
   - `NODE_ENV=production`
   - `MONGODB_URI`
   - `JWT_SECRET` (at least 32 chars)
   - `APP_BASE_URL` (your `https://...vercel.app` domain)
   - Optional `SMTP_*` and `LLM_API_KEY`
4. Deploy and verify `https://<your-app>.vercel.app/api/health`.

---

## 5. Troubleshooting Table

| Symptom / Error | Likely Cause | Fix |
|---|---|---|
| `ENV_CONFIG_ERROR` on startup | Missing `MONGODB_URI` or `JWT_SECRET` (or `< 32` chars in production) | Copy `.env.example` to `.env` and set valid `MONGODB_URI` and a 32+ char `JWT_SECRET`. |
| `MongoServerSelectionError` / `/api/health` returns `503` | Atlas IP not allowlisted or wrong DB password | Add `0.0.0.0/0` (or current IP) in Atlas Network Access and verify DB credentials. |
| `SMTP_NOT_CONFIGURED` (`503`) on Forgot Password | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, or `MAIL_FROM` not set | Configure all 5 SMTP variables in `.env` / host env; MindCare intentionally refuses to fake email delivery when unconfigured. |
| `LLM_NOT_CONFIGURED` (`503`) / AI chat input disabled | `LLM_API_KEY` is empty | Set `LLM_API_KEY` (and optional `LLM_API_URL`, `LLM_MODEL`). Crisis check + helplines still remain active. |
| `409 SLOT_UNAVAILABLE` on booking | Counsellor or student already has an active appointment within 44 minutes | Choose a different time slot; cancelled/rejected slots are freed automatically. |
| `429 RATE_LIMITED` behind proxy | Reverse proxy IP forwarding | `trust proxy` is enabled (`app.set('trust proxy', 1)`), verify your host forwards `X-Forwarded-For`. |
| Assets blocked on `http://localhost` | Browser forced HTTPS upgrade | Helmet CSP sets `upgradeInsecureRequests: null` and serves Chart.js from `/vendor/chart.umd.js`. |
