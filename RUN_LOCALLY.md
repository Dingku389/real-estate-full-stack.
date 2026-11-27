# Halden & Rowe: Step-by-Step Guide to Run Locally

This guide gets the complete application (customer website, admin console, API and database) running on your own computer. It takes about 10 minutes.

## What you are running

| Part | Folder | Address | What it is |
|---|---|---|---|
| Customer website | `web/` | http://localhost:5173 | The public real-estate site (your original front end) |
| Admin console | `admin/` | http://localhost:5174 | Staff panel to manage listings, enquiries, content (your original front end) |
| Backend API + database | `backend/` | http://localhost:4000/api | Node.js + Express server with a SQLite database file |

Both front ends talk to the **same backend and the same database**. When you change something in the admin console, the customer website shows it on the next page load.

---

## Step 1: Install Node.js (one time)

1. Go to https://nodejs.org and install the **LTS** version (Node 22 or newer; this project needs at least **22.13**).
2. Open a terminal (Windows: *Command Prompt* or *PowerShell*; Mac: *Terminal*) and check:
   ```
   node -v
   npm -v
   ```
   `node -v` should print `v22.13.0` or higher (for example `v22.x.x` or `v24.x.x`).

> The database is SQLite built into Node itself, so there is nothing extra to compile or install for it. If you have an older Node (18 or 20) the project will stop with a clear message; install the LTS version above.

## Step 2: Unzip the project

Unzip `halden-rowe-fullstack.zip`. Put the folder somewhere simple such as `C:\projects\` or `~/projects/`. Avoid very long paths.

## Step 3: Open a terminal in the project folder

The folder you open must be the one that contains `package.json`, `backend`, `web` and `admin`.

- Windows: open the folder in File Explorer, click the address bar, type `cmd`, press Enter.
- Mac/Linux: `cd path/to/halden-rowe-fullstack`
- VS Code: *File → Open Folder*, then *Terminal → New Terminal*.

## Step 4: Install everything (one time)

```
npm install
npm run setup
```

- `npm install` installs the small helper that starts all three servers together.
- `npm run setup` installs the packages for `backend`, `web` and `admin`, and creates `backend/.env` with a freshly generated secret key.

This takes 1 to 3 minutes. Warnings about "deprecated" or "audit" are normal and can be ignored.

## Step 5: Start the whole application

```
npm run dev
```

You will see three coloured log streams (`api`, `web`, `admin`). Wait until you see:

```
[api]   Halden & Rowe API running on http://localhost:4000/api
[web]   Local:   http://localhost:5173/
[admin] Local:   http://localhost:5174/
```

On the very first start the backend creates the database file and loads the sample listings, testimonials, services, areas and two sample enquiries (the same content your front ends had as mock data).

**Leave this terminal open.** Press `Ctrl + C` in it to stop everything.

## Step 6: Open the apps

- Customer website: **http://localhost:5173**
- Admin console: **http://localhost:5174**

Admin login:

| Email | Password |
|---|---|
| `admin@example.com` | `admin123` |

(These are set in `backend/.env`. Change them there and restart; see "Changing the admin login" below.)

## Step 7: Try the full flow (good for the demo)

1. **Customer site:** scroll the home page. Listings, services, areas and testimonials now come from the database. Try the search bar (for example *Rent*), then open a property.
2. **Send an enquiry:** on a property page, fill in the "Enquire about this property" form and submit.
3. **Admin console:** sign in. The Dashboard shows your enquiry. Open **Enquiries** and click *Mark as handled*.
4. **Edit a listing:** go to **Properties**, change a status from the dropdown or click *Edit*, change the title, save. Reload the customer site: the change is there.
5. **Add a listing:** *Add property*, fill the form (images are URLs, one per line), save. It appears first on the customer site.
6. **Contents:** edit a service or upload a new area image; reload the customer site.
7. **Business details:** change the address, phone or hours; the footer and "Visit our office" section on the customer site update.
8. **Delete** a listing in the admin console; it disappears from the customer site.

## Running the automated checks (optional)

```
npm test
```

Starts the API against a temporary database and checks login, access protection, every property/enquiry/content/settings/upload endpoint and input validation. All checks should pass.

## Common tasks

**Start fresh with the sample data**
```
npm run seed:reset
```

**Start with an empty database (no sample content)**
```
npm --prefix backend run seed:reset:empty
```
(Then add your own listings in the admin console. Stop the server with Ctrl+C before running this, and make sure `SEED_DEMO=false` is set in `backend/.env`, otherwise the sample content is reloaded when the server starts again.)

**Changing the admin login**
Edit `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then restart `npm run dev`. The account is updated automatically on start.

**Where is my data?**
- Database: `backend/data/halden-rowe.db` (one file; copy it to back it up, delete it to reset everything)
- Uploaded images: `backend/uploads/`

**Look at the database** (optional): open `backend/data/halden-rowe.db` with the free *DB Browser for SQLite* app.

**Test the API directly**: open http://localhost:4000/api/properties in a browser, or http://localhost:4000/api/health.

## Troubleshooting

| Problem | Fix |
|---|---|
| `node` is not recognised | Install Node.js (Step 1), then close and reopen the terminal. |
| "This project needs Node.js 22.13 or newer" | Your Node is too old. Install the current LTS from https://nodejs.org, reopen the terminal, check `node -v`, run again. |
| `npm run setup` fails with network errors | Check your internet/proxy. It only downloads normal npm packages (no compiling). Run it again. |
| "Port 5173/5174/4000 is already in use" | Another program or an earlier run is using it. Close the old terminal (or press Ctrl+C), then run again. The ports are fixed on purpose. |
| Admin login says "Cannot reach the server" | The backend is not running. Run `npm run dev` from the project root and wait for the `[api]` line. |
| Admin login says "Email or password is incorrect" | Use the values in `backend/.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Restart after changing them. |
| Customer site shows no properties | Check http://localhost:4000/api/properties in the browser. If it errors, look at the `[api]` log. |
| Photos are grey blocks | The sample photos are Unsplash links and need internet. Your own image URLs or uploaded images work as well. |
| You were signed out in the admin | The login lasts 8 hours (`JWT_EXPIRES_IN`) and is kept per browser tab. Sign in again. |
| Saving a property shows an error message | It lists what is wrong (for example price must be above zero). Fix it and save again. |

## What was changed in the front ends

Your design, layout, styling, pages and components are unchanged. Only the data layer was connected to the backend, exactly at the integration points your READMEs described:

**Customer website (`web/`)**
- `src/services/propertyService.ts`, `contactService.ts`: mock data replaced with real API calls.
- `src/config/api.ts`: added a small `request()` helper.
- `src/config/business.ts` + `src/main.tsx`: the address, phone, hours and map now load from the admin's "Business details" before the first render (Footer and Visit section are unchanged).
- `src/components/property/PropertySearch.tsx`: the "Area" dropdown loads its list from the backend (falls back to the old three areas), so new areas added in admin appear in the filter.
- `vite.config.ts`: dev proxy for `/api` and `/uploads`, fixed port 5173.

**Admin console (`admin/`)**
- `src/services/authService.ts`: real login with a token instead of the demo login.
- `src/services/store.ts`, `adminService.ts`: localStorage replaced with real API calls.
- `src/config/api.ts`: added the `request()` helper that attaches the login token and returns to the login page when the session expires.
- Small robustness edits: `Login.tsx` (message when the server is unreachable), `PropertyForm.tsx` (shows the server's error instead of freezing on "Saving…"), `hooks.ts` (no endless "Loading…" if a request fails).
- `vite.config.ts`: dev proxy, fixed port 5174.

## Before you host it (for the next step)

- Set a long random `JWT_SECRET` and a strong `ADMIN_PASSWORD` in the server's environment. In production mode (`NODE_ENV=production`) the server refuses to start with the demo values.
- Set `CORS_ORIGINS` to your two website addresses, `TRUST_PROXY=1` if the host sits behind a proxy, and `PUBLIC_API_ORIGIN` if the API is on its own domain.
- Build the front ends with `VITE_API_BASE_URL=https://your-api-domain/api npm run build` (inside `web` and `admin`) and upload the `dist` folders to static hosting.
- Put the SQLite file and the `uploads` folder on persistent storage (or move to PostgreSQL/MySQL and cloud image storage if your host has no persistent disk).
- Serve everything over HTTPS.

Ask me when you are ready and I will prepare the hosting setup.
