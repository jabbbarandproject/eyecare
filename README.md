# Lumen Eye Care

Optical shop and eye clinic: storefront, appointment booking, order tracking and an owner-only admin panel.

| Part | Stack | Folder |
| --- | --- | --- |
| Frontend | React 19, Vite, Zustand | [`frontend/`](frontend) |
| Backend API | Node 20.19+, Express 5, TypeScript, Prisma 7 | [`backend/`](backend) |
| Database | PostgreSQL (Neon recommended) | |
| Images | Cloudinary | |
| Card payments | Paddle Billing (optional; cash on delivery works without it) | |

---

## 1. Run locally

```bash
# Backend
cd backend
cp .env.example .env          # then fill it in (see section 3)
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed           # demo data + demo admin (local only, see warning below)
npm run dev                   # http://localhost:5000

# Frontend (second terminal)
cd frontend
echo VITE_API_URL=http://localhost:5000/api/v1 > .env.local
npm install
npm run dev                   # http://localhost:5173
```

Admin panel: `/admin/login`. The seed creates `admin@lumeneyecare.test` / `Admin@12345`.

> **Never run the seed against production as-is.** It loads demo products and **resets the admin password to the public default above.**

No Postgres yet? `docker compose up -d` inside `backend/` starts one that matches `.env.example`.

---

## 2. Deploy

Deploy the **database first, then the backend, then the frontend.**

### 2.1 Database (Neon)

1. Create a project at [neon.tech](https://neon.tech) and copy the connection strings.
2. Use the **pooled** string (host contains `-pooler`) as `DATABASE_URL`.
3. Use the **direct** string (no `-pooler`) as `DIRECT_URL`. Prisma migrations need it.

### 2.2 Backend (any Node host: Render, Railway, Fly, a VPS)

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Build command | `npm ci && npx prisma generate && npm run build` |
| Pre-deploy / release command | `npx prisma migrate deploy` |
| Start command | `npm start` |
| Health check | `GET /api/v1/health` |

`prisma generate` is required before the build: the generated client is not committed.
Set the environment variables from section 3, with `NODE_ENV=production`.

**Create the owner account.** Production has no seed. Either:
- run the seed **once** on a fresh database, then change the password at once with `PATCH /api/v1/auth/me/password` (body: `currentPassword`, `newPassword`; the admin panel has no page for it), then delete the demo products; or
- insert one `ADMIN` user with a bcrypt hash of your own password (`BCRYPT_ROUNDS` = 12).

### 2.3 Frontend (Vercel, Netlify, Cloudflare Pages, any static host)

| Setting | Value |
| --- | --- |
| Root directory | `frontend` |
| Build command | `npm ci && npm run build` |
| Output directory | `dist` |
| Env var | `VITE_API_URL` (see below) |

The app uses client-side routing: configure a **fallback to `index.html`** for all paths (Vercel/Netlify rewrite `/* -> /index.html`).

### 2.4 Make the login cookie work (important)

The admin login uses an httpOnly cookie: `Secure` in production and `SameSite=Lax`.
The browser drops it if the frontend and API sit on **different sites**
(for example `shop.vercel.app` + `api.onrender.com`). Pick one:

- **Same site (simplest):** serve both under one domain, e.g. `www.example.com` and `api.example.com`.
  Set `VITE_API_URL=https://api.example.com/api/v1` and backend `CLIENT_URL=https://www.example.com`.
- **Same origin:** have the host forward `/api/*` to the backend (a Vercel/Netlify rewrite or an nginx `location /api/`),
  and set `VITE_API_URL=/api/v1`.

Backend `CLIENT_URL` must list the exact frontend origin(s), comma-separated, no trailing slash.

---

## 3. Environment variables

### Backend (`backend/.env`, never commit it)

| Variable | Required | What it is / where to get it |
| --- | --- | --- |
| `NODE_ENV` | yes | `production` when deployed. |
| `PORT` | no | Most hosts set it for you. Default 5000. |
| `DATABASE_URL` | yes | Neon dashboard → **Connection details** → pooled string. |
| `DIRECT_URL` | on Neon | Same page, unpooled string (no `-pooler`). Used only for migrations. |
| `JWT_SECRET` | yes | 32+ random characters. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | no | Login lifetime. Default `7d`. |
| `COOKIE_NAME` | no | Default `lumen_token`. |
| `BCRYPT_ROUNDS` | no | 8-15. Default 12. |
| `CLIENT_URL` | yes | Frontend origin(s) allowed by CORS, e.g. `https://www.example.com`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | for uploads | [console.cloudinary.com](https://console.cloudinary.com) → **Settings → API Keys**. Without them the API runs but image uploads return 503. |
| `CLOUDINARY_FOLDER` | no | Root folder for uploads. Default `lumen-eyecare`. |
| `PADDLE_ENVIRONMENT` | for cards | `sandbox` or `production`. Must match the keys below. |
| `PADDLE_API_KEY` | for cards | Paddle → **Developer tools → Authentication → API keys**. Sandbox key starts `pdl_sdbx_`, live `pdl_live_`. |
| `PADDLE_CLIENT_TOKEN` | for cards | Same page → **Client-side tokens**. Sandbox `test_`, live `live_`. |
| `PADDLE_WEBHOOK_SECRET` | for cards | Paddle → **Developer tools → Notifications** → your destination → secret key (`pdl_ntfset_…`). |
| `PADDLE_CURRENCY` | no | 3-letter code. Default `USD`. |

Card checkout switches on only when both `PADDLE_API_KEY` and `PADDLE_CLIENT_TOKEN` are set. The server reads `.env` at start-up, so **restart after changing it.**

### Frontend (build-time, set in your host's dashboard)

| Variable | Required | What it is |
| --- | --- | --- |
| `VITE_API_URL` | yes | API base URL including `/api/v1`, or just `/api/v1` when the host proxies `/api`. Default `http://localhost:5000/api/v1`. |

Vite bakes this in at build time: change it, then **rebuild.**

---

## 4. Paddle (card payments)

1. Use [sandbox-vendors.paddle.com](https://sandbox-vendors.paddle.com) to test and [vendors.paddle.com](https://vendors.paddle.com) for live. They are separate accounts with separate keys.
2. **Checkout → Checkout settings → Default payment link:** set it to your frontend URL. Paddle refuses to create payments until this is set, and it does not accept `localhost`.
3. **Developer tools → Notifications → New destination:**
   - URL: `https://<your-api-domain>/api/v1/webhooks/paddle`
   - Events: `transaction.paid`, `transaction.completed`, `transaction.payment_failed`
   - Copy its secret into `PADDLE_WEBHOOK_SECRET` and restart the backend.
4. Sandbox test card: `4242 4242 4242 4242`, any future expiry, any CVC. `4000 0000 0000 0002` is declined.
5. To test locally, expose the app with a tunnel (`cloudflared tunnel --url http://localhost:5173`) and use that address for the payment link and webhook.

> **Check Paddle's acceptable use policy before going live.** Paddle's terms restrict physical goods and medical services, and it may reject this business. If it does, keep cash on delivery enabled, or use another gateway.

The shop takes card payments only when **Admin → Settings → Payment methods → Card** is on *and* Paddle is configured.

---

## 5. After deploying: quick check

- [ ] `https://<api>/api/v1/health` returns OK
- [ ] The shop shows products and images
- [ ] Admin login works and stays signed in after a refresh
- [ ] An admin image upload lands in Cloudinary
- [ ] A cash-on-delivery order appears in **Admin → Orders** and on `/track`
- [ ] A card order is marked **Paid** after a test payment (confirms the webhook)

## 6. Troubleshooting

| Symptom | Cause |
| --- | --- |
| Login "succeeds" but you are signed out immediately | Frontend and API are on different sites: see 2.4. |
| Browser CORS error on every request | `CLIENT_URL` doesn't exactly match the frontend origin. |
| Build fails with missing `generated` Prisma client | Run `npx prisma generate` before `npm run build`. |
| Migration hangs or fails on Neon | Set `DIRECT_URL` to the unpooled string. |
| "The payment provider could not start the payment" | Wrong key type for `PADDLE_ENVIRONMENT`, or no default payment link set in Paddle. |
| Card order stays unpaid after paying | `PADDLE_WEBHOOK_SECRET` missing or wrong, or the webhook URL is unreachable. |
| Image upload returns 503 | Cloudinary credentials not set. |

More detail: [`backend/README.md`](backend/README.md) (API reference) and [`frontend/README.md`](frontend/README.md).
