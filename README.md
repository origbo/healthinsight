# HealthInsight (Live + Real Accounts)

This project now runs as a **real multi-user web app**:

- **Backend**: Node/Express
- **Database**: file-based JSON store (`server/data.json`) (works on Windows without C++ build tools)
- **Auth**: real signup/login with server-side password hashing + session cookie
- **Live data**: realtime stream updates metrics every few seconds for signed-in users

## Pages

- `index.html`: **Landing page** (home)
- `login.html`: Log in
- `signup.html`: Create account
- `dashboard.html`: Main dashboard
- `analytics.html`: Analytics charts + correlations
- `patterns.html`: AI pattern discovery
- `lifestyle.html`: Manual health log
- `reports.html`: Weekly report
- `profile.html`: Profile
- `settings.html`: Settings
- `devices.html`: **QR codes** to open phone/tablet/watch views
- `handoff.html`: Device-optimized view (based on `?device=phone|tablet|watch`)
- `admin.html`: **Admin console** (demo role-based access)

## Demo users & logins

Demo users are seeded into `server/data.json` automatically on first run.

- Regular users: `*@demo.com` with password `demo123`
- Admin user:
  - Email: `admin@healthinsight.demo`
  - Password: `admin123`

> Important: This is still a demo, but **passwords are now hashed on the server** (not stored in front-end JS).

## Run locally (recommended)

From the project folder:

```bash
npm install
npm run dev
```

Open `http://localhost:59000/` (or `http://localhost:59000/index.html`).

## One-command start (runs frontend + backend together)

Because the frontend is served by the backend, **starting the server runs both**.

### Option A (recommended): npm

```bash
npm install
npm run start:app
```

This will start the server and open the app in your browser.

### Option B: double-click (Windows)

- Double-click `start.app.cmd`

## Run on another person’s laptop (step-by-step)

1) **Install prerequisites**
- Install **Node.js** (recommended: Node 20+ or 22+)

2) **Copy the project**
- Zip the whole `HealthInsight` folder and send it, or share the repo

3) **Install dependencies**

From inside the project folder:

```bash
npm install
```

4) **Start the server**

```bash
npm run start:app
```

5) **Open the app**
- Go to `http://localhost:59000/index.html`

## Commands

- **Install**: `npm install`
- **Run (dev/start)**: `npm run dev` (same as `npm start`)
- **Run app (opens browser)**: `npm run start:app`

## Where the “real” data is stored

- **Database file**: `server/data.json`
  - This contains users, sessions, and saved health metrics.
  - Each laptop will have its **own** `server/data.json` unless you deploy to a shared server.

## Reset everything (fresh start)

- Stop the server
- Delete `server/data.json`
- Start again with `npm run dev` (it will re-seed demo users)

## Make it live (public deployment)

This version is **NOT** GitHub-Pages/Netlify static anymore (it needs a server).

To deploy it, use a Node-capable host (examples):
- Render
- Railway
- Fly.io
- DigitalOcean / VPS
- Azure App Service

## Next step (for real users)

To make this production-grade for real users, you’ll need a backend for:

- Secure auth (hashed passwords, sessions/JWT)
- User database + roles
- Admin management (create/disable users, password resets)

If you want, I can convert this demo into a real app (Node/Express + SQLite or Firebase).

## Optional: `start.app()` boot helper

There is a small helper function in `js/start.app.js`:

- `start.app({ requireAuth: true })` to enforce sign-in on a page
- `start.app({ requireAdmin: true })` to enforce admin access


