# Halden & Rowe Admin (frontend)

React + TypeScript + Vite + Tailwind + React Router + Lucide. Companion to the customer site (`halden-rowe-web`).

## Run
    npm install && npm run dev
    npm run build
Demo login: `admin@example.com` / `admin123` (mock, see `src/services/authService.ts`).

## What it manages
| Page | Does | Customer-site area it feeds |
|---|---|---|
| Properties / Add / Edit | create, edit, delete listings, change status | Featured grid, search, detail pages |
| Enquiries | inbox for contact-form submissions, mark handled, delete | receives POST /contact |
| Contents | services, areas (with image upload) | Services and Areas sections |
| Business details | address, phone, email, hours, Google Maps embed URL | Visit section, footer |

## How admin edits reach the customer site (what the backend must do)
Both apps must talk to **one backend and one database**. The admin app writes; the customer app reads the same resources.
1. Build the REST API below. Admin calls need an auth token; the customer site's GETs are public.
2. In the admin app, replace the bodies in `src/services/store.ts` (generic CRUD) and `authService.ts` / `businessService` with real `fetch` calls using `API_BASE_URL`.
3. In the customer site, replace the mock bodies in `src/services/propertyService.ts` and `contactService.ts` with GETs to the same API. No UI changes are needed because the types are identical.
4. Customer pages show new data on next load. For instant updates, use short cache times or revalidate on focus; for a static host, trigger a rebuild webhook on admin saves.

## Endpoints
GET/POST `/properties`, GET/PUT/DELETE `/properties/:id`; same for `/testimonials`, `/services`, `/areas`; GET/PUT/DELETE `/enquiries` (POST `/contact` from the public site creates one); GET/PUT `/settings/business`; POST `/auth/login`; POST `/uploads` (image files, returns URLs; the property form currently takes image URLs).

## Data shapes
`src/types/index.ts`. The shared types are byte-for-byte the customer site's; `Enquiry` and `BusinessInfo` are admin additions. The customer site's Visit section reads the same fields as `BusinessInfo`.

## Notes
- Mock data lives in the browser's localStorage, so it is per-browser and does not reach the customer site until the backend exists.
- Login is a demo only and is not secure. Do real auth server-side (and role checks) before deploying.
- Property IDs from the real backend replace the mock UUIDs; slugs must stay unique.
