# Lumen Eye Care — Ophthalmology Clinic & Optical Shop

A full React e-commerce + clinic frontend for a fictional ophthalmology practice, **Lumen Eye Care**. Patients can book eye exams, browse prescription glasses, sunglasses, contact lenses and accessories, manage a cart, check out as a guest or signed-in customer, and view their order history.

The storefront is now wired to the Lumen Eye Care REST API (`backend/`) for products, categories, services, doctors, appointments, orders, promo validation, contact messages, and customer accounts. Home and About remain static marketing pages.

## Tech Stack

| Layer | Choice |
|---|---|
| Build tool | [Vite](https://vitejs.dev/) |
| UI library | React 19 (functional components + hooks) |
| Routing | React Router v7 (`react-router-dom`) |
| Global state | [Zustand](https://github.com/pmndrs/zustand) + `persist` middleware (localStorage for cart/order cache/session hint) |
| HTTP client | [Axios](https://axios-http.com/) with a shared instance and interceptors |
| Styling | CSS Modules per component/page + shared design tokens (`src/styles/tokens.css`) and global utilities (`src/styles/base.css`) |
| Notifications | `react-hot-toast` |
| Fonts | Google Fonts — Fraunces (display) + Plus Jakarta Sans (body) |
| Images | [Picsum Photos](https://picsum.photos/) seeded placeholder images |

The API is the source of truth for catalog data, stock, prices, discounts, order totals, and accounts. The browser keeps a local cart and a cached copy of the last order so the confirmation page survives a refresh.

## Folder Structure

```
eyecare-ecommerce/
├── index.html
├── public/
│   └── eye-icon.svg
├── src/
│   ├── main.jsx                    # App entry, BrowserRouter mount
│   ├── App.jsx                     # Route table, auth bootstrap, Header/Footer shell, Toaster
│   ├── api/                        # Axios instance + one service module per domain
│   │   ├── axiosClient.js          # baseURL, credentials, envelope unwrap, error helpers
│   │   ├── auth.api.js
│   │   ├── products.api.js
│   │   ├── categories.api.js
│   │   ├── services.api.js
│   │   ├── doctors.api.js
│   │   ├── orders.api.js
│   │   ├── appointments.api.js
│   │   ├── promos.api.js
│   │   ├── contact.api.js
│   │   ├── settings.api.js
│   │   └── index.js
│   ├── components/                 # Header, Footer, ProductCard, StarRating,
│   │                               # skeletons, ScrollToTop, ProtectedRoute
│   ├── lib/
│   │   └── adapters.js             # Backend → UI shape normalization
│   ├── pages/                      # One file (+ CSS module) per route
│   │   ├── Home.jsx                # Static content + API featured products
│   │   ├── Services.jsx            # API-backed services
│   │   ├── BookAppointment.jsx     # API-backed appointment request
│   │   ├── Shop.jsx                # API-backed catalog + filters
│   │   ├── ProductDetail.jsx       # API-backed detail + related products
│   │   ├── Cart.jsx                # Local cart + API promo validation
│   │   ├── Checkout.jsx            # Guest/customer checkout → POST /orders
│   │   ├── OrderConfirmation.jsx   # Server order confirmation
│   │   ├── About.jsx               # Static
│   │   ├── Contact.jsx             # POST /contact
│   │   ├── Account.jsx             # Customer profile + order history
│   │   ├── auth/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Auth.module.css
│   │   └── NotFound.jsx
│   ├── store/
│   │   ├── useAuthStore.js         # Session bootstrap/login/register/logout
│   │   ├── useCatalogStore.js      # Cached products + categories
│   │   ├── useClinicStore.js       # Cached services + doctors
│   │   ├── useCartStore.js         # Persisted cart + server-validated promo
│   │   └── useOrdersStore.js       # Persisted last orders for confirmation
│   ├── data/                       # Static Home/About marketing content
│   ├── styles/
│   │   ├── tokens.css
│   │   └── base.css
│   └── utils/
│       └── format.js               # Price/date formatting helpers
└── README.md
```

## Getting Started

1. Start the API first (see `backend/README.md`). It should be reachable at `http://localhost:5000/api/v1`.
2. Copy the environment example and adjust if needed:

   ```bash
   cp .env.example .env.local
   ```

   ```dotenv
   VITE_API_URL=http://localhost:5000/api/v1
   ```

3. Install and run the frontend:

   ```bash
   npm install
   npm run dev
   ```

Visit the printed local URL (typically `http://localhost:5173`).

> If your shell environment has `NODE_ENV=production` set globally, `npm install` will skip devDependencies (including Vite itself). If `npm run dev` or `npm run build` reports `vite: not found`, run `npm install --include=dev`.

## API Integration Notes

- All requests go through `src/api/axiosClient.js`, which uses `withCredentials: true` so the API's httpOnly auth cookie is sent.
- The API response envelope `{ success, data, meta }` is unwrapped by an Axios response interceptor. Failures become `Error` objects with `status`, `errors`, and `isNetworkError` fields.
- `getFieldErrors()` flattens backend validation errors (`{ field: string[] }`) into `{ field: message }` for inline form errors.
- `src/lib/adapters.js` converts backend records to the shapes components already expect:
  - `category` object → category name string
  - `images: [{ url }]` → `images: [url]`
  - `ratingAvg` / `ratingCount` → `rating` / `reviewCount`
  - `shippingAddress` and order totals are normalized for confirmation/history views
- Order totals are always recalculated by the API; the cart's displayed totals are for UI only.
- Guest checkout is supported. Signed-in customers automatically link orders and appointments to their account.

### Customer accounts

- `POST /auth/register` and `POST /auth/login` set the `lumen_token` httpOnly cookie.
- `GET /auth/me` re-validates the session on app start (see `useAuthStore.bootstrap`).
- `/account` is wrapped in `ProtectedRoute` and lists orders from `GET /orders/my`.
- Demo customer: `customer@example.com` / `Customer@12345`.

## Building for Production

```bash
npm run build
```

Output is written to `dist/`. Preview it with:

```bash
npm run preview
```

Set `VITE_API_URL` to the deployed API URL at build time. The API must allow the deployed frontend origin through `CLIENT_URL` and CORS credentials.

## Design System — "Clinical Warmth"

A deliberately non-generic visual identity built for an optical/medical brand — premium, calm, and human rather than sterile.

**Color palette** (`src/styles/tokens.css`):

- **Deep teal/navy** (`#0a2f3c`, `#0b3d3e`) — primary brand color. Conveys trust, precision, and "optics" without feeling cold.
- **Warm amber/gold** (`#e8a64c`) — accent for CTAs, highlights, and the logomark's iris/pupil.
- **Soft cream/off-white** (`#faf7f2`, `#fefcf9`) — page background, warmer than stark white.
- **Muted rose** (`#d97757`) — destructive/alert actions in an on-brand tone.
- **Teal tints** (`#dcefec`, `#7fc2bc`) — soft section backgrounds.

**Typography:**

- **Fraunces** (variable serif) for headings/display text — editorial and premium.
- **Plus Jakarta Sans** (geometric sans) for body copy and UI — clean and legible at small sizes.

**Component language:** rounded-pill buttons, soft card shadows, 2px accent underlines on nav links, floating stat badges on the hero, and a custom inline-SVG logomark — no icon library or Bootstrap classes.

## Core Functionality Implemented

- **Routing:** customer storefront routes plus `/login`, `/register`, and protected `/account`, with a catch-all 404.
- **Catalog:** Shop, Home featured products, and Product Detail load products/categories from the API with loading, error, and empty states.
- **Cart:** Zustand store persisted to `localStorage`; add/update-qty/remove, live navbar badge, and derived display totals. Old mock-data carts are cleared on upgrade because their product IDs do not exist in the API.
- **Promo codes:** validated against `POST /promos/validate`; the server also re-validates the code during checkout. Seeded demo codes: `EYECARE10` and `LUMEN20`.
- **Checkout:** guest and signed-in checkout, inline validation, card-format checks, and Cash on Delivery support. Sends `items`, `shippingAddress`, `paymentMethod`, and optional `promoCode` to `POST /orders`.
- **Order confirmation:** renders the API response (order number, items, discount, shipping, tax, total, status, estimated delivery) and survives a refresh via the persisted orders store.
- **Appointment booking:** services and bookable doctors load from the API; submissions go to `POST /appointments` and show the server reference number.
- **Contact:** submissions go to `POST /contact` with field-level error handling.
- **Accounts:** registration/login/logout, session revalidation, protected account page, and order history from `GET /orders/my`.
- **Search & filters:** header and Shop search via `?q=`, plus category, frame shape, gender, max-price filters and popularity/price/rating sorting, computed client-side from the cached catalog.
- **Responsive design:** flexbox/grid layouts with breakpoints around 960px and 640px; header collapses into a mobile menu; Shop filters collapse into a toggle panel.

## Demo Limitations

- **No real payment processing** — the card form validates format only. Orders are recorded with `PENDING` payment status; no gateway is integrated.
- **Placeholder imagery** — product photos and marketing images use Picsum seeded URLs.
- **Synthetic reviews** — Product Detail review text/names are deterministically generated from the product rating; the API does not yet expose a public review list.
- **No real map** — the Contact page uses a styled placeholder instead of an embedded map.
- **No email/SMS confirmations** — order and appointment confirmations are shown in-app only.
- **Home/About content is static** — these pages are marketing surfaces and are not managed by the admin API.

## Verification Performed

- `npm run build` — succeeds.
- `npm run lint` — passes with only two pre-existing React warnings (Footer `Date` call and Checkout prefill effect).
- End-to-end browser smoke test against the local API and Vite dev server:
  - Shop catalog loads (16 products, categories, filters).
  - Product Detail loads by slug, related products and reviews render.
  - Add to cart → apply `EYECARE10` → discount updates.
  - Guest checkout → order created → confirmation shows server order number and totals.
  - Customer login → `/account` shows order history.
  - Customer registration → empty order state.
  - Appointment booking → confirmation reference renders.
  - Contact form → success notice renders.
  - Home featured products and Services load from the API.
