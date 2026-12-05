# Lumen Eye Care — Ophthalmology Clinic & Optical Shop

A full React.js e-commerce + clinic website for a fictional ophthalmology practice, **Lumen Eye Care**. Patients can book eye exams and other services, browse a catalog of prescription glasses, sunglasses, contact lenses and accessories, and complete a full cart → checkout → confirmation flow — all running client-side with mock data and `localStorage`.

## Tech Stack

| Layer | Choice |
|---|---|
| Build tool | [Vite](https://vitejs.dev/) |
| UI library | React 19 (functional components + hooks) |
| Routing | React Router v7 (`react-router-dom`) |
| Global state | [Zustand](https://github.com/pmndrs/zustand) + `persist` middleware (localStorage) |
| Styling | Plain **CSS Modules** per component/page + a shared design-token stylesheet (`src/styles/tokens.css`) and global utility classes (`src/styles/base.css`) |
| Notifications | `react-hot-toast` |
| Fonts | Google Fonts — Fraunces (display) + Plus Jakarta Sans (body) |
| Images | [Picsum Photos](https://picsum.photos/) seeded placeholder images (no real product photography) |

No backend, no database, no real payment gateway. Everything that needs to "persist" (cart, completed orders, appointment bookings) is written to `localStorage` via three small Zustand stores.

> **Note:** React 19 was installed by the `create-vite` scaffold at build time instead of React 18 (the originally requested version). The codebase uses no React-19-only APIs — only standard hooks (`useState`, `useEffect`, `useMemo`) — so it is fully compatible with React 18 if you prefer to downgrade (`npm install react@18 react-dom@18`).

## Folder Structure

```
eyecare-ecommerce/
├── index.html                  # HTML shell, Google Fonts, favicon
├── public/
│   └── eye-icon.svg            # Favicon (eye + lens-ring logomark)
├── src/
│   ├── main.jsx                 # App entry, BrowserRouter mount
│   ├── App.jsx                  # Route table, Header/Footer shell, Toaster
│   ├── components/              # Reusable UI: Header, Footer, ProductCard,
│   │                             # Logo, StarRating, skeleton loaders, ScrollToTop
│   ├── pages/                   # One file (+ CSS module) per route
│   │   ├── Home.jsx / .module.css
│   │   ├── Services.jsx / .module.css
│   │   ├── BookAppointment.jsx / .module.css
│   │   ├── Shop.jsx / .module.css
│   │   ├── ProductDetail.jsx / .module.css
│   │   ├── Cart.jsx / .module.css
│   │   ├── Checkout.jsx / .module.css
│   │   ├── OrderConfirmation.jsx / .module.css
│   │   ├── About.jsx / .module.css
│   │   ├── Contact.jsx / .module.css
│   │   └── NotFound.jsx / .module.css
│   ├── store/                   # Zustand stores (persisted to localStorage)
│   │   ├── useCartStore.js      # cart items, promo codes, totals
│   │   ├── useOrdersStore.js    # completed order history
│   │   └── useAppointmentsStore.js # booked appointments
│   ├── data/                    # Mock JSON-like data modules
│   │   ├── products.js          # 16 eyewear products across 4 categories
│   │   ├── services.js          # 8 ophthalmology services + booking doctor list
│   │   ├── doctors.js           # 3 doctor profiles for the About page
│   │   └── testimonials.js      # Patient testimonials + trust badges
│   ├── styles/
│   │   ├── tokens.css           # Design tokens: color, type, spacing, shadows
│   │   └── base.css             # Resets, layout helpers, buttons, forms, cards
│   └── utils/
│       ├── format.js            # Price formatting, mock order/appointment IDs
│       └── useSimulatedLoading.js # Fake-latency hook for skeleton loaders
└── README.md
```

## Getting Started

```bash
npm install
npm run dev
```

Visit the printed local URL (typically `http://localhost:5173`).

> If your shell environment has `NODE_ENV=production` set globally, `npm install` will skip devDependencies (including Vite itself). If `npm run dev` or `npm run build` reports `vite: not found`, run:
> ```bash
> npm install --include=dev
> ```

## Building for Production

```bash
npm run build
```

Output is written to `dist/`. This has been verified to build cleanly with no errors (see **Verification** below). Preview the production build locally with:

```bash
npm run preview
```

## Design System — "Clinical Warmth"

A deliberately non-generic visual identity built for an optical/medical brand — premium, calm, and human rather than sterile.

**Color palette** (`src/styles/tokens.css`):

- **Deep teal/navy** (`#0a2f3c`, `#0b3d3e`) — primary brand color. Conveys trust, precision, and "optics" without feeling cold.
- **Warm amber/gold** (`#e8a64c`) — the accent color used for CTAs, highlights, and the logomark's iris/pupil. Represents warmth and optimism against the clinical navy.
- **Soft cream/off-white** (`#faf7f2`, `#fefcf9`) — page background. Warmer and softer than stark white, avoiding a sterile-hospital feel.
- **Muted rose** (`#d97757`) — reserved for destructive/alert actions (remove-from-cart, clear filters) in a tone that stays on-brand rather than a harsh red.
- **Teal tints** (`#dcefec`, `#7fc2bc`) — used for soft section backgrounds (services strip, spec boxes, promo banners).

**Typography:**

- **Fraunces** (variable serif) for all headings/display text — editorial, premium, slightly warm, distinguishes this from generic sans-only templates.
- **Plus Jakarta Sans** (geometric sans) for body copy and UI — clean and highly legible at small sizes.

**Component language:** rounded-pill buttons, soft card shadows that deepen on hover, 2px accent underlines on nav links, floating stat badges on the hero image, and a custom inline-SVG logomark (eye + glasses lens ring) — no icon library or Bootstrap classes used anywhere.

## Core Functionality Implemented

- **Routing:** 11 routes via React Router v7, including a dynamic `/shop/:productId` and a catch-all 404.
- **Cart:** Zustand store (`useCartStore`) persisted to `localStorage`. Supports add/update-qty/remove, live navbar badge, and derived subtotal/discount/shipping/total getters.
- **Promo codes:** `EYECARE10` (10% off) and `LUMEN20` (20% off) are hardcoded in `useCartStore.js`.
- **Checkout validation:** required-field checks, email regex, phone-length check, 16-digit card number (auto-formatted into groups of 4), MM/YY expiry format + expiry-date check, 3–4 digit CVV — all with inline error messages. "Cash on Delivery" skips card fields entirely.
- **Order placement:** generates a mock order ID (`LUM-XXXXXXXX`), saves the full order to `useOrdersStore` (localStorage), clears the cart, and redirects to `/order-confirmation` with the order ID passed via router state.
- **Appointment booking:** separate form + validation + `useAppointmentsStore`, independent from the cart/order flow.
- **Search:** header search bar and an in-page Shop search both filter the catalog client-side by product name via a `?q=` query param.
- **Filtering & sorting:** category, frame shape, gender, and max-price-range filters, plus sort by popularity/price/rating — all computed client-side with `useMemo`.
- **Responsive design:** flexbox/grid layouts with breakpoints at ~960px and ~640px across every page; header collapses into a slide-down mobile menu; Shop filters collapse into a toggle panel on mobile.
- **Polish:** shimmer skeleton loaders (`useSimulatedLoading` fakes a short fetch delay on Home/Shop), hover-lift + image-zoom on product cards, floating animated badges on the hero, and `react-hot-toast` notifications for cart/checkout/booking/contact actions.

## Mock / Demo Limitations

This is a **demo-quality storefront**, not a production system. Be aware of:

- **No backend or database** — all "persistence" is `localStorage` in the visitor's own browser. Clearing site data wipes cart/orders/appointments.
- **No real payment processing** — the card form validates format only (length/regex); no PCI-compliant gateway (Stripe, etc.) is integrated. Submitting "places" a mock order after a simulated delay.
- **No authentication** — there's no login/account system; "Order History" would need a user system to be meaningful across devices.
- **No real inventory/stock tracking** — quantities are not checked against any stock limit.
- **Placeholder imagery** — all product photos, doctor headshots, and the hero image come from [Picsum Photos](https://picsum.photos/) seeded URLs, not real photography. Replace these with real asset URLs before using commercially.
- **No real map** — the Contact page uses a styled placeholder box instead of an embedded Google/Mapbox map (to avoid requiring an API key).
- **No email/SMS confirmations** — "booking confirmed" and "order placed" states are shown in-app only; no real email is sent.
- **Reviews are synthetic** — product review text/names on the Product Detail page are deterministically generated from the product's mock rating, not real customer data.

## Verification Performed

- `npm install` (with devDependencies) — succeeds.
- `npm run build` — **succeeds with no errors** (one informational chunk-size warning about the single JS bundle, which is expected for a app of this scope and does not affect functionality).
- Automated Playwright smoke test against the `vite` dev server covering: Home → Services → Shop (with simulated loading) → quick-add to cart from the grid → Product Detail → add to cart → Cart (promo code applied) → Checkout (full form fill, card validation) → Place Order → Order Confirmation (order number + summary rendered) → 404 page → Book Appointment (validation + successful submission). **Result: all steps passed with zero browser console errors.**

## Suggested Next Step

Deploy it live for a shareable public URL via the **AgentBase** skill (Render.com-backed static hosting with custom domain + SSL support) — this is a static Vite build (`npm run build` → `dist/`), so it should deploy cleanly as a static site without any backend configuration needed.
