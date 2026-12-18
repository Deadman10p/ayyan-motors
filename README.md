# Ayan Motors

React + TypeScript front end with a small Node.js API. Accounts, sessions, catalogue data, applications, feedback, notifications and the audit log are stored on the server.

## Run in development

```bash
cd ayan-motors
npm install
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:8787
- Data file: `server/data/db.json` (created on first start, ignored by git)

`npm run dev` starts the API and Vite together. Vite sends `/api` requests to the API.

### Development administrator

- Email: `admin@ayanmotors.com`
- Password: `Admin@1234`

Use this account on `/login` to open `/admin`. Change the password (or edit `server/seed.mjs`) before any real deployment.

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start API and web app together |
| `npm run dev:api` | Start only the API (port 8787, restarts on file change) |
| `npm run dev:web` | Start only Vite (port 5173) |
| `npm run build` | Type-check and build the front end into `dist/` |
| `npm start` | Start the API and serve `dist/` (production mode) |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run db:reset` | Reset `server/data/db.json` to the starting seed |

For production, run `npm run build`, set `NODE_ENV=production`, set a strong admin password, and run `npm start`. Session cookies are marked `Secure` in production, so use HTTPS.

## Pages and routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page with rotating destination carousel |
| `/vehicles`, `/showroom`, `/car/:id` | Published vehicles from the server |
| `/marketplace` | Seller listings and seller application form (saved to the server) |
| `/auctions` | Auctions and bidder application form (saved to the server) |
| `/accessories` | Published products and stock status |
| `/feedback` | Public feedback form; requires sign-in or name + email |
| `/login`, `/signup` | Real account sign-in and registration |
| `/forgot-password`, `/reset-password` | Password reset request and single-use reset link |
| `/dashboard` | Signed-in customer area: overview, applications, feedback and replies, in-app notices, saved vehicles, profile and password |
| `/terms` | Terms and Conditions |
| `/admin` | Admin centre (administrator role only) |
| `/403`, `/500`, any unknown path | Access denied, server error and 404 pages |

## What the server does

- Passwords are hashed with `scrypt` and a random salt. Plain passwords are never stored.
- Sessions use a random token in an `HttpOnly`, `SameSite=Lax` cookie. Only the token hash is stored.
- Admin API calls check the session and the `admin` role on every request.
- Public forms save applications and feedback. A signed-in user is linked to them by user id and email, so they appear on the dashboard.
- Admin actions (vehicles, products, stock ledger, auctions, applications, feedback, notifications, reset) run on the server, write an audit entry, and return the fresh state. Public pages read the same server state.
- In-app notices with audience `all`, `sellers` or `auction-bidders` appear in matching customer dashboards and can be marked read.
- Login attempts are limited in memory (10 failures per email/IP per 15 minutes).
- A small set of integration smoke tests runs with `node scripts/smoke.mjs`.

## Data layer

All server storage goes through one small adapter in `server/db.mjs`:

```js
const db = createDatabase();
db.read(selector);   // read a cloned value
db.update(mutator);  // change a copy; save only when the mutator succeeds
```

The adapter supports two modes:

- **File mode** (default for local dev): saves one JSON file (`server/data/db.json`). Used when `AYAN_DB_FILE` is set.
- **Supabase mode** (production): uses a single JSONB `app_state` table in Supabase PostgreSQL. Activated when `AYAN_DB_FILE` is NOT set and `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are present.

Collections in the store:

- `vehicles`, `products`, `stockMoves`, `auctions`
- `applications`, `feedback`, `notifications`, `audit`
- `users`, `sessions`, `passwordResets`
- `meta`

## API summary

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/api/health` | Public |
| `GET` | `/api/content` | Public: published vehicles/products and public auctions |
| `POST` | `/api/applications` | Public or signed in: seller/auction application |
| `POST` | `/api/feedback` | Public or signed in: feedback |
| `POST` | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | Public |
| `GET` | `/api/auth/me` | Public: current user or `null` |
| `POST` | `/api/auth/forgot-password`, `/api/auth/reset-password` | Public |
| `PATCH` | `/api/auth/profile`, `/api/auth/password` | Signed in |
| `GET` | `/api/me/overview` | Signed in: own applications, feedback, notices |
| `POST` | `/api/me/notifications/:id/read`, `/api/me/notifications/read-all` | Signed in |
| `GET` | `/api/admin/state` | Administrator |
| `POST` | `/api/admin/actions` | Administrator |

`POST /api/admin/actions` takes `{ "action": "<name>", "payload": { ... } }`. Action names match the admin actions in `server/domain.mjs`, for example `addVehicle`, `setVehicleAvailability`, `adjustStock`, `respondFeedback`, `addNotification`.

## Email provider

The forgot-password flow uses SendGrid when `SENDGRID_API_KEY` is set in `.env.local` (or Vercel environment variables). Without it, the reset link is returned in the API response for development testing.

## Deploying to Vercel

1. Push the repo to GitHub.
2. Import the repo in Vercel.
3. Set environment variables in Vercel:
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase project credentials)
   - `SENDGRID_API_KEY` (optional, for password reset emails)
4. Vercel builds the frontend with Vite and deploys the API as a serverless function.

## Honest limits

- **No payment provider is connected.** Auction application payment state is an admin-recorded status, not a confirmed online payment.
- **Online bid placement is not connected.** The public auction page takes bidder applications. The admin auction section tracks lifecycle and results; it does not claim live bidding.
- **Saved vehicles** are kept in the browser (`localStorage`), not in the server database.
- **Admin sub-roles** (Inventory Manager, etc.) are planning labels. The server enforces `admin` and `customer` roles only.
- **Dev credentials and the file database** are for development. Use HTTPS, change the seeded admin password, and replace the file adapter for production.
