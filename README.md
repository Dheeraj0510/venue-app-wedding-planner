# VenueApp

VenueApp is a two-sided wedding venue marketplace. This first module provides
the monorepo foundation, MongoDB models, cookie-based authentication, and
minimal login and registration pages.

## Requirements

- Node.js 20.13 or newer and npm
- MongoDB running locally or a MongoDB connection string

## Setup

From the repository root:

```powershell
npm install
Copy-Item api\.env.example api\.env
Copy-Item web\.env.example web\.env.local
```

Set the values in `api\.env`, including two different random JWT secrets
(each at least 32 characters). Set admin seed credentials before using the
seed command. The sample values in `.env.example` are placeholders only.

## Run the apps

Open two terminals in the repository root:

```powershell
npm run dev:api
```

```powershell
npm run dev:web
```

The API is available at `http://localhost:4000` and the web app at
`http://localhost:3000`.

Create the initial admin account after configuring `ADMIN_NAME`,
`ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `api\.env`:

```powershell
npm run seed
```

## Manual authentication checklist

1. Open `/register`, select Customer, and register with a valid name, email,
   and password. Confirm you land on `/`.
2. Log out, select Owner, register, and confirm you land on `/owner`.
3. Log in with either account and confirm the redirect matches its role.
4. Try an incorrect password and confirm a clear error appears without
   creating a session.
5. While logged in as a customer, navigate to `/owner` (or `/admin`); the
   route guard should redirect you to your customer landing page.
6. Log out and confirm a protected dashboard returns you to `/login`.
7. (Optional) Seed an admin and verify that account lands on `/admin`.

The API exposes `POST /api/auth/register`, `POST /api/auth/login`,
`POST /api/auth/logout`, `POST /api/auth/refresh`, and `GET /api/auth/me`.

## Authentication rate limits

- `POST /api/auth/login`: 5 attempts per IP address per 15 minutes.
- `POST /api/auth/register`: 5 attempts per IP address per hour.

Excess requests receive HTTP 429 with a JSON `{ success: false, message }`
response and standard rate-limit headers. To run behind a trusted reverse
proxy, set `TRUSTED_PROXIES` in `api\.env` to a comma-separated list of the
proxy's exact IP addresses or CIDR ranges. It is empty by default, so
forwarded client IP headers are not trusted unless explicitly configured.
