# Lumen Eye Care — Backend API

REST API for the dynamic parts of the Lumen Eye Care frontend:

| Frontend page | Backed by |
| --- | --- |
| **Services** (`/services`) | `services`, `doctors` |
| **Contact** (`/contact`) | `contact` messages |
| **Shop** (`/shop`, `/shop/:id`, `/cart`, `/checkout`, `/order-confirmation`) | `products`, `categories`, `orders`, `promos`, customer accounts |
| **Appointment** (`/book-appointment`) | `appointments`, `services`, `doctors` |

`Home` and `About` are intentionally static and have no API dependency.

Admin endpoints under `/api/v1/admin` let a dashboard manage all of the above.

---

## Tech stack

- **Node.js 20.19+**, **Express 5**, **TypeScript** (ESM)
- **PostgreSQL** + **Prisma 7** (driver adapter: `@prisma/adapter-pg`)
- **Zod** validation, **JWT** auth (httpOnly cookie + Bearer token)
- **Helmet**, **CORS**, **rate limiting**, **compression**, **morgan**

---

## Requirements

- Node.js **20.19 or newer**
- PostgreSQL **14 or newer**
- npm

---

## Getting started

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Create the database

With a local PostgreSQL server running:

```bash
createdb lumen_eyecare
```

Or create it with `psql`:

```sql
CREATE DATABASE lumen_eyecare;
```

### 3. Configure environment

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Then edit `.env`:

```env
NODE_ENV=development
PORT=5000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lumen_eyecare?schema=public"
JWT_SECRET="a-long-random-string-at-least-32-characters"
JWT_EXPIRES_IN=7d
COOKIE_NAME=lumen_token
BCRYPT_ROUNDS=12
CLIENT_URL="http://localhost:5173"
```

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Generate the Prisma client

The generated client is git-ignored, so run this after cloning and whenever
`prisma/schema.prisma` changes:

```bash
npm run prisma:generate
```

### 5. Run the first migration

```bash
npm run prisma:migrate
```

Name the migration when prompted (for example `init`).

### 6. Seed demo data

```bash
npm run prisma:seed
```

This creates categories, products, services, doctors, promo codes, settings,
and three demo accounts.

### 7. Start the dev server

```bash
npm run dev
```

- API: `http://localhost:5000/api/v1`
- Health check: `http://localhost:5000/api/v1/health`

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@lumeneyecare.test` | `Admin@12345` |
| Staff | `staff@lumeneyecare.test` | `Staff@12345` |
| Customer | `customer@example.com` | `Customer@12345` |

> Change or remove these before deploying.

---

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the API with hot reload (`tsx watch`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server (`dist/server.js`) |
| `npm run typecheck` | Type-check without emitting |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:validate` | Validate `schema.prisma` |
| `npm run prisma:migrate` | Create/apply a development migration |
| `npm run prisma:deploy` | Apply migrations in production |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run prisma:seed` | Seed the database |
| `npm run db:reset` | Reset the database and re-seed |

---

## Project structure

```text
backend/
├─ prisma/
│  ├─ schema.prisma        # Database models and enums
│  └─ seed.ts              # Demo data
├─ prisma.config.ts        # Prisma 7 CLI config (datasource URL, seed command)
├─ src/
│  ├─ config/              # env validation, Prisma client
│  ├─ middlewares/         # auth, validation, errors, rate limiting
│  ├─ modules/             # feature modules (routes → controller → service)
│  │  ├─ appointments/
│  │  ├─ auth/
│  │  ├─ categories/
│  │  ├─ contact/
│  │  ├─ dashboard/
│  │  ├─ doctors/
│  │  ├─ orders/
│  │  ├─ products/
│  │  ├─ promos/
│  │  ├─ services/
│  │  ├─ settings/
│  │  └─ users/
│  ├─ routes/              # public + admin route composition
│  ├─ types/               # Express request augmentation
│  ├─ utils/               # ApiError, JWT, cookies, pagination, serializers
│  ├─ app.ts               # Express app
│  └─ server.ts            # HTTP server + graceful shutdown
├─ .env.example
└─ README.md
```

Each module follows the same pattern:

- `*.validation.ts` — Zod schemas and inferred body types
- `*.service.ts` — business logic and Prisma access
- `*.controller.ts` — request/response handling
- `*.routes.ts` — public routes
- `*.admin.routes.ts` — protected admin routes

---

## API overview

Base URL: `/api/v1`

### Public storefront

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/auth/register` | Customer registration |
| `POST` | `/auth/login` | Login (sets httpOnly cookie) |
| `POST` | `/auth/logout` | Clear session |
| `GET` | `/auth/me` | Current user |
| `PATCH` | `/auth/me` | Update own profile |
| `PATCH` | `/auth/me/password` | Change own password |
| `GET` | `/categories` | Active categories |
| `GET` | `/categories/:identifier` | Category by id or slug |
| `GET` | `/products` | Paginated/filterable products |
| `GET` | `/products/:identifier` | Product by id, slug, or SKU |
| `POST` | `/promos/validate` | Validate a promo code against a subtotal |
| `POST` | `/orders` | Place an order (guest or logged in) |
| `GET` | `/orders/my` | Logged-in customer's orders |
| `GET` | `/orders/track/:orderNumber?email=` | Guest order tracking |
| `GET` | `/services` | Active services |
| `GET` | `/services/:identifier` | Service by id or slug |
| `GET` | `/doctors` | Active doctors |
| `GET` | `/doctors/:identifier` | Doctor by id or slug |
| `POST` | `/appointments` | Book an appointment |
| `GET` | `/appointments/track/:reference?email=` | Track an appointment |
| `POST` | `/contact` | Submit the contact form |
| `GET` | `/settings/public` | Public store/shipping/payment settings |

**Product filters:** `page`, `limit`, `search`, `category`, `frameShape`,
`gender`, `minPrice`, `maxPrice`, `sort` (`popularity`, `price-asc`,
`price-desc`, `rating`, `newest`), `featured`.

**Order payload** (matches the frontend checkout):

```json
{
  "items": [{ "productId": "...", "qty": 2 }],
  "shippingAddress": {
    "fullName": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+1 555 0100",
    "address": "123 Main St",
    "city": "Seacliff",
    "zip": "94920",
    "country": "United States"
  },
  "paymentMethod": "card",
  "promoCode": "EYECARE10",
  "notes": "Leave at the door"
}
```

The server recalculates prices, discount, shipping, and totals — client totals
are never trusted.

### Admin (`/api/v1/admin`, requires `ADMIN` or `STAFF`)

| Area | Endpoints |
| --- | --- |
| Dashboard | `GET /dashboard/stats` |
| Orders | `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status`, `PATCH /orders/:id/payment` |
| Appointments | `GET /appointments`, `GET /appointments/:id`, `PATCH /appointments/:id/status` |
| Products | `GET/POST /products`, `GET/PATCH/DELETE /products/:id` |
| Categories | `GET/POST /categories`, `GET/PATCH/DELETE /categories/:id` |
| Services | `GET/POST /services`, `GET/PATCH/DELETE /services/:id` |
| Doctors | `GET/POST /doctors`, `GET/PATCH/DELETE /doctors/:id` |
| Promo codes | `GET/POST /promos`, `GET/PATCH/DELETE /promos/:id` |
| Contact messages | `GET /messages`, `GET /messages/:id`, `PATCH /messages/:id/status`, `DELETE /messages/:id` |

Admin-only (`ADMIN` role): `/admin/settings` and `/admin/users`.

---

## Response format

Success:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "total": 16,
    "page": 1,
    "limit": 20,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": { "email": ["Enter a valid email address"] }
}
```

---

## Authentication

- Login returns the JWT in an **httpOnly cookie** and also accepts
  `Authorization: Bearer <token>` for API clients.
- Roles: `ADMIN`, `STAFF`, `CUSTOMER`.
- Admin routes require `ADMIN` or `STAFF`; settings and user management require
  `ADMIN`.
- Passwords are hashed with bcrypt (`BCRYPT_ROUNDS`).

---

## Notes

- Prisma 7 uses a **driver adapter** (`@prisma/adapter-pg`) and stores the
  datasource URL in `prisma.config.ts` instead of `schema.prisma`.
- The Prisma client is generated into `src/generated/prisma` and is ignored by
  git. Run `npm run prisma:generate` after cloning or changing the schema.
- CORS only allows the origins listed in `CLIENT_URL` (comma-separated).
- Set `NODE_ENV=production` in production so auth cookies are marked `Secure`
  and errors are not leaked.
