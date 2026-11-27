# Halden & Rowe: full-stack real-estate application

```
halden-rowe-fullstack/
├── web/        Customer website (React + Vite + Tailwind)        http://localhost:5173
├── admin/      Admin console    (React + Vite + Tailwind)        http://localhost:5174
├── backend/    REST API + SQLite database (Node + Express)       http://localhost:4000/api
├── RUN_LOCALLY.md   Step-by-step guide to run everything
└── package.json     One-command scripts (setup, dev, test, build)
```

Quick start (details in `RUN_LOCALLY.md`):

```
npm install
npm run setup
npm run dev
```
Admin login: `admin@example.com` / `admin123` (from `backend/.env`).

## How it fits together

`web` and `admin` call `/api/...`. In development each Vite server proxies `/api` and `/uploads` to the backend, so there is no CORS to configure. The backend stores everything in one SQLite file (`backend/data/halden-rowe.db`); the admin writes, the customer site reads.

## Backend

Express 4, SQLite via Node's built-in `node:sqlite` (Node 22.13+, nothing native to install), zod validation, JWT (HS256) admin auth with bcrypt password hashing, helmet, CORS allow-list, rate limits on login and public forms, multer for image uploads (type + magic-byte check, 8 MB limit).

```
backend/src/
  server.js        starts the API (creates admin user, loads sample data into empty tables)
  app.js           middleware and route mounting
  config.js        environment settings (+ production safety check)
  db.js            schema (tables created on first run)
  seed.js          sample data and admin account
  schemas.js       request validation
  routes/          properties, collections (testimonials/services/areas), enquiries, misc (auth, settings, uploads)
  middleware/      auth (JWT), rate limits
backend/test/api.test.js   end-to-end API tests (npm test)
```

### Endpoints (all under `/api`)

| Method & path | Access | Used by |
|---|---|---|
| `GET /properties?location=&propertyType=&listingType=&maxPrice=` | public | site search |
| `GET /properties/featured` | public | home page grid |
| `GET /properties/locations` | public | search "Area" dropdown |
| `GET /properties/:slug-or-id` | public | detail page / admin edit form |
| `POST /properties`, `PUT /properties/:id`, `DELETE /properties/:id` | admin | admin |
| `GET /testimonials`, `/services`, `/areas` (+ `/:id`) | public | site sections |
| `POST/PUT/DELETE /services`, `/areas` | admin | admin "Contents" |
| `POST /contact` | public (rate-limited) | contact + property enquiry forms |
| `POST /listings` | public (rate-limited) | "sell" submissions (stored) |
| `GET /listings` | admin | seller submissions |
| `GET /enquiries`, `PUT /enquiries/:id` (status), `DELETE /enquiries/:id` | admin | admin inbox |
| `GET /settings/business` | public | site footer and Visit section |
| `PUT /settings/business` | admin | admin "Business details" |
| `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | | admin sign-in |
| `POST /uploads` (multipart, field `files`) | admin | returns image URLs (`/uploads/<id>.jpg`) |
| `GET /health` | public | uptime check |

Errors are JSON: `{ "error": "message", "details": [{ "field", "message" }] }`.

### Database tables
`properties`, `testimonials`, `services`, `areas`, `enquiries`, `listing_submissions`, `settings`, `admin_users` (see `backend/src/db.js`).

### Notes
- The admin property form still takes image **URLs** (as in your design). The upload endpoint and a ready `uploadImages()` helper (`admin/src/services/adminService.ts`) are in place if you later want an "upload" button.
- Slugs are made unique automatically (`my-house`, `my-house-2`, …).
- "Featured" on the home page = the four newest listings that are not sold.
- Area "listings" counts are the numbers typed in the admin "Areas" editor (as before), not auto-calculated.
