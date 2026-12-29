# VenueApp security and code audit

Read-only review of `/api` (Express + Mongoose) and `/web` (Next.js App Router). Payments and contracts are out of scope. `npm audit` was run on the workspace root and `/api` (both reported **0 vulnerabilities**). `.env` files were not opened.

## Summary

| Severity | Count |
| --- | ---: |
| Critical | 1 |
| High | 6 |
| Medium | 12 |
| Low | 8 |

Authorization for owner/admin/customer **resource IDs is generally scoped** (404 on non-owned records). The serious issues are **committed Cloudinary credentials**, **unsigned Cloudinary upload constraints**, **no auth rate limits**, **split-domain cookies**, and **accept/availability races that allow double-booking**.

## Findings

| ID | Severity | Area | File:line | Problem | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| C1 | Critical | Production readiness | `api/.env.example:11-13` | The example env file contains a real-looking `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` (README claims placeholders). Anyone with the repo can impersonate the Cloudinary account. `NEXT_PUBLIC_MAPBOX_TOKEN` on line 16 is a public token (allowed) but is in the API example instead of `/web`. | Rotate Cloudinary credentials immediately. Replace example values with obvious placeholders. Put Mapbox only in `web/.env.example`. |
| H1 | High | Auth and sessions | `api/src/routes/authRoutes.js:30-31` | `POST /register` and `POST /login` have Zod validation but **no rate limiter**. Message endpoints, search, submit, and upload-sign are limited; credential stuffing is not. | Add `createRateLimiter` on login and register (per IP, strict, e.g. 5/15m). Prefer Redis/shared store in production. |
| H2 | High | Uploads | `api/src/controllers/uploadController.js:45-48` | Signature signs only `{ folder, timestamp }`. `resource_type`, `max_file_size`, and allowed formats are **not** signed. `fileSize` is checked only as an advisory query param (`20-31`). A client can POST the same signature to `raw/upload` or send a huge file. API key is returned (`52-53`); that is expected for signed uploads. Secret is not sent to the browser. | Sign `folder`, `timestamp`, `source: unsigned` alternatives: `allowed_formats`, `max_file_size`, and use the matching Cloudinary upload preset / `eager` constraints. Reject unsigned extra params. |
| H3 | High | Production readiness | `api/src/utils/authTokens.js:21-36` | Cookies are `httpOnly`, `secure` in production, `sameSite: "lax"`. That works for localhost and sibling subdomains of one eTLD+1. **Vercel (`*.vercel.app`) + Render/Railway (`*.onrender.com`) are cross-site**; browsers will not send Lax cookies on `fetch(..., credentials: "include")`, so login will appear to succeed then `/auth/me` will 401. | For two-host deploy: `sameSite: "none"` + `secure: true`, keep CORS `origin: WEB_ORIGIN` with `credentials: true`. Prefer hosting API and web on one site (e.g. `www` + `api` under one domain) and keep Lax. |
| H4 | High | Data integrity | `api/src/controllers/ownerEnquiryController.js:225-227` | `acceptEnquiry` only changes status. Comment states accepting does **not** reserve the date. `getEnquiry` computes `dateAvailable` (`137-146`) but accept **does not check it**. Two owners/customers can end with multiple `accepted` enquiries on the same hall/date/slot. `createEnquiry` checks availability (`125-127`) then inserts with only a per-customer in-memory lock (`139-174`), so two customers can both open enquiries for the same slot. | On accept: re-check availability, then insert a `source: "booking"` `held`/`booked` block in the same flow (unique index + 409). Refuse accept when `dateAvailable` is false. Consider a short hold at enquiry create. |
| H5 | High | Data integrity | `api/src/controllers/availabilityController.js:18-40`, `70-78`, `169-215`; `api/src/models/AvailabilityBlock.js:17` | Cross-slot conflicts (`full` vs `day`/`evening`) are enforced only in process (`withHallLock` Map). Unique index is `{ hall, date, slot }`, so `full` and `day` are different keys. Two API instances (Render/Railway scale) can insert conflicting slots. Duplicate-key rollback (`256-269`) assigns `insertedDocs` only after `insertMany` resolves, so a partial `ordered` failure rolls back **nothing**. | Use a transaction, or a single “occupancy” document per hall+date, or two unique partial indexes that treat `full` as blocking day/evening. On bulk fail, use `err.result`/`insertedIds` for rollback. Do not rely on in-memory Maps. |
| H6 | High | Frontend / production | `web/app/page.js:1-10`; no `web/app` search or customer enquiry routes | Customer home is a Module 1 placeholder. There is **no** customer search, venue detail, or enquiry UI, while `GET /api/venues/search`, public slug/availability, and `/api/enquiries/*` exist. `web/lib/venuesApi.js` is mock-only and **uncalled**. Deploying `/web` does not ship a marketplace. | Ship customer search + venue page + enquiry thread against the existing APIs, or do not market the app as two-sided until that UI exists. |
| M1 | Medium | Auth and sessions | `api/src/controllers/authController.js:22-24` vs `32-35` | Register returns 409 `"An account with this email already exists."` Login uses a generic failure. Emails can be enumerated. | Same generic message on register collision, or require a confirmation email before revealing that the address is taken. |
| M2 | Medium | Auth and sessions | `api/src/controllers/authController.js:74-76`; `api/src/utils/authTokens.js:7-18` | Refresh issues new JWTs with the **same** `authVersion`. Stolen refresh tokens remain valid for 7 days; reuse is not detected. Logout increments `authVersion` (`92-95`) and invalidates **all** devices. | Rotate refresh tokens (store hash of current refresh, reject reuse). Increment version only on password change or explicit “sign out everywhere”. |
| M3 | Medium | Auth and sessions | `api/src/middleware/rateLimit.js:4-23`; `api/src/app.js:16-21` | Limiter is an in-memory `Map`. `app` does not `trust proxy`, so on Render/Railway `req.ip` is often the proxy (one bucket for everyone) or, if proxy is trusted later without care, `X-Forwarded-For` can be spoofed. | Shared store (Redis). `app.set("trust proxy", 1)` only behind a known proxy; key login limits on a validated client IP. |
| M4 | Medium | Authorization / DoS | `api/src/controllers/adminController.js:8-15`; `api/src/routes/adminRoutes.js:18` | Admin venue list is authenticated+admin-only but **unpaginated**. `status=all` loads every venue plus halls. | Add `page`/`limit` (cap 50) like enquiry list schemas. |
| M5 | Medium | Uploads | `api/src/controllers/uploadController.js:70-118`; `api/src/validators/venueSchemas.js:73-79` | Attach requires `publicId` prefix `venueapp/venues/{venueId}/` (`79-82`) but `url` is any `z.string().url()`. An owner can attach `https://evil.example/x.svg` (or a tracking URL) with a fake publicId under their folder. Images/videos are used as `src` in owner/admin UI. | Require `url` host to be `res.cloudinary.com` / configured cloud; or `cloudinary.api.resource(publicId)` before save. Restrict formats to jpg/png/webp/mp4. |
| M6 | Medium | Data integrity | `api/src/controllers/hallController.js:59-77` | Deleting a hall does not delete `AvailabilityBlock` rows. Orphan blocks remain and can still exclude venues in `getBlockedVenueIdsForDate`. | `AvailabilityBlock.deleteMany({ hall: hall._id })` in the same action (transaction if available). |
| M7 | Medium | Data integrity | `api/src/middleware/errorHandler.js:6-13`; `api/src/controllers/venueController.js:55-74` | Unhandled Mongoose `ValidationError`, `CastError`, and duplicate-key `11000` (except register) become **500** `"An unexpected error occurred."` Slug races in `generateUniqueSlug` (`api/src/utils/venueHelpers.js:27-30`) can 500 on concurrent creates. | Map `ValidationError`/`CastError` to 400 and `11000` to 409 in `errorHandler`. Retry slug on duplicate. |
| M8 | Medium | Data integrity | `api/src/controllers/availabilityController.js:256-269` | On `insertMany` failure, rollback uses `insertedDocs` which is still `[]` in the `catch` (assignment happens only on success). Partial inserts can remain. | Capture `err.insertedDocs` / `err.result.getInsertedIds()`; delete those ids. Prefer unordered:false inside a transaction. |
| M9 | Medium | Data integrity | `api/src/models/Hall.js:1-15`; `api/src/models/Enquiry.js:43-44` | `Hall` has **no** `venue` index though almost every query is `{ venue }`. Enquiry list sorts `{ lastMessageAt: -1, createdAt: -1 }` (`enquiryController.js:192-193`, `ownerEnquiryController.js:104-105`) but indexes are `{ customer, createdAt }` and `{ venue, status, createdAt }`. | `hallSchema.index({ venue: 1 })`. Add `{ customer: 1, lastMessageAt: -1 }` and `{ venue: 1, lastMessageAt: -1 }`. |
| M10 | Medium | Production readiness | `web/.env.example:1`; `web/next.config.js:3-9`; `web/components/owner/LocationPicker.jsx:38` | Web example only lists `NEXT_PUBLIC_API_URL`. Mapbox token and `NEXT_PUBLIC_USE_MOCK` are used in code but not documented. Next config sets no security headers (CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`). API uses `helmet()` (`api/src/app.js:18`). | Document `NEXT_PUBLIC_MAPBOX_TOKEN` in `web/.env.example`. Add `headers()` in `next.config.js`. Restrict the Mapbox token by URL in the Mapbox dashboard (Unverified here). |
| M11 | Medium | Authorization | `api/src/routes/authRoutes.js:21`; `api/src/controllers/authController.js:13-17` | Anyone can register `role: "owner"` (not `admin` — that is blocked). Unverified owners can create venues and obtain Cloudinary signatures (`uploadController.js:20-23`) until storage caps. Approval requires admin verify (`adminController.js:74-76`). | Keep self-serve owners if intended; throttle new-owner uploads, and/or require `isVerified` before `/uploads/sign`. |
| M12 | Medium | Data integrity | `api/src/utils/enquiryExpiry.js:4-21`; `api/src/controllers/enquiryController.js:184-185` | Expiry is a lazy `updateMany` on list endpoints plus optional `npm run expire:enquiries`. There is no scheduler in `server.js`. Stale `new`/`contacted` enquiries remain until someone lists. | Run the expire script on a cron (Render cron / Railway). Or call expiry from accept/create as well. |
| L1 | Low | Data leaks | `api/src/controllers/venueController.js:222-241` | Public detail returns `{ ...venue, distanceKm }` (full lean document) plus halls. Search uses a DTO (`venueSearch.js:75-108`). Public detail therefore includes `owner._id` (populate still returns `_id` with `"name isVerified"`), `rejectionReason`, `status`, timestamps. No `passwordHash`, email, or phone on owner. | Shape a public DTO: name, slug, media, packages, halls, owner `{ name, isVerified }` only. |
| L2 | Low | Data leaks | `api/src/utils/enquiryHelpers.js:75-108` | `shapeEnquiry` always sends `customerUnread` and `ownerUnread` to both roles, so a customer can see the owner’s unread count. Contact phones are correctly hidden until `status === "accepted"` (`59-66`, `77-78`). | Include only the viewer’s unread field. |
| L3 | Low | Auth and sessions | `api/src/routes/authRoutes.js:17-19` | Password minimum is 8 characters, no complexity. Bcrypt cost 12 and 72-byte cap are fine. | Require a stronger policy if you care about stuffing of reused passwords; pair with H1. |
| L4 | Low | Frontend | `web/components/AuthGuard.js:11-30` | Guards are client-only (`getCurrentUser` then redirect). `/owner`, `/admin`, `/` JS still loads. API routes enforce roles (see coverage). | Acceptable if APIs stay locked. Optional Next middleware for faster bounce. |
| L5 | Low | Frontend | `web/components/owner/VenueWizard.js:125-129`, `406-413` | Failed load sets `bannerError` then `loading=false` and still renders the empty editor, not a blocking error/empty state. | If `initialVenueId` fails, show error + back link and do not render the wizard form. |
| L6 | Low | Input validation | `api/src/routes/venueRoutes.js:43` | `GET /venues/public/cities` has no rate limit (search does, 30-34). | Reuse `publicSearchLimiter`. |
| L7 | Low | Frontend | `web/components/owner/EnquiriesInbox.jsx:432-451` | `enquiryId` is put in the query string (referrer leakage of a 24-char id). API still 404s other owners (`ownerEnquiryController.js:24-41`). | Prefer a hash or path segment; low impact with unguessable ObjectIds. |
| L8 | Low | Data leaks | `api/src/utils/enquiryHelpers.js:113-125` | `flagged` on each message is returned to both parties, revealing the contact-detection heuristic. | Omit `flagged` for the opposite party, or keep as a UX warning (current owner inbox uses it). |

## Fix order

Small tasks for a coding agent, one at a time:

1. **Rotate Cloudinary credentials** and replace `api/.env.example` Cloudinary values with placeholders. Move Mapbox to `web/.env.example` only. Do not commit secrets.
2. **Rate-limit** `POST /api/auth/login` and `POST /api/auth/register` (IP-based, 429, same error format as other limiters).
3. **Expand Cloudinary signatures** to include `max_file_size` and allowed formats; keep folder bound to the owned venue id.
4. **Document and implement cookie/CORS for production**: either same-site subdomains with Lax, or `SameSite=None; Secure` plus `WEB_ORIGIN` allowlist for Vercel + Render.
5. **Refuse accept when the date is blocked**, and write a `booking`-sourced availability block in the accept path (409 on unique-index conflict).
6. **Replace in-memory `withHallLock`** with a DB constraint or transaction that makes `full` conflict with `day`/`evening` across processes; fix `insertMany` rollback to use the error’s inserted ids.
7. **Validate media `url`** against Cloudinary (host or `api.resource`) before `venue.media.push`.
8. **Delete availability blocks when a hall is deleted**; add `Hall.venue` and enquiry `lastMessageAt` indexes.
9. **Paginate** `GET /api/admin/venues`; map Mongoose validation/duplicate errors to 4xx in `errorHandler`.
10. **Customer UI**: venue search + public detail + customer enquiry list/thread, with loading/empty/error states, calling the existing public and `/api/enquiries` endpoints (do not leave `venuesApi.js` mock as the only client).

## What was checked and looked fine

**Authorization and IDOR**

- Owner venue routes use `requireAuth` + `requireRole("owner")` (`venueRoutes.js:56-116`). `findOwnedVenue` returns 404 if the id is invalid or not owned (`venueHelpers.js:35-45`).
- Nested halls (`hallRoutes.js:11`, `hallController.js:10-70`) load the venue with `findOwnedVenue` and query `{ _id, venue }`; other owners get 404.
- Hall availability (`hallAvailabilityRoutes.js:12`, `findOwnedHall` at `availabilityController.js:42-57`) 404s if the hall’s venue is not owned.
- Customer enquiries: router `requireRole("customer")` (`enquiryRoutes.js:24`); `findCustomerEnquiry` filters `{ _id, customer }` (`enquiryHelpers.js:136-148`). Other customers get 404, not 403.
- Owner enquiries: `requireRole("owner")`; `findOwnedEnquiry` intersects enquiry venue with `Venue.distinct("_id", { owner })` (`ownerEnquiryController.js:20-41`). `venueId` query that is not owned is 404 (`90-94`).
- Admin routes: `requireAuth` + `requireRole("admin")` (`adminRoutes.js:16`).
- Public venue search/detail/availability and categories are unauthenticated by design; search projects a DTO without owner contact (`venueSearch.js:75-108`, `157-174`).
- Register body `.strict()` allows only `customer|owner`, not `admin` (`authRoutes.js:14-22`). `User.create` in register sets `owner: req.user` is N/A; venue create sets `owner: req.user._id` and `status: "draft"` (`venueController.js:55-72`). Update copies a fixed field list (`114-145`) — not `role`, `status` (except derived pending), `owner`, `slug` (except draft/rejected name/city), `priceMin`, `isVerified`, `isFeatured`. Hall Zod schemas plus Mongoose `strict` block mass assignment of those flags. Enquiry create schema is `.strict()` (`enquirySchemas.js:10-19`).

**Response shaping**

- `passwordHash` and `authVersion` are `select: false` (`User.js:23-28`). `toSafeUser` omits the hash (`authTokens.js:50-62`).
- Enquiry `publicContact` reveals phone only after `accepted` (`enquiryHelpers.js:59-78`). Populate selects `"name phone"` on users, not email or hash (`15-21`).

**Auth cookies / CORS / helmet**

- Access 15m, refresh 7d JWTs with `type` claim (`authTokens.js:4-17`). `requireAuth` checks `type === "access"` and `authVersion` (`auth.js:14-26`).
- Refresh cookie `path: "/api/auth"` (`authTokens.js:30-36`). Logout clears cookies and bumps `authVersion` when the refresh JWT is valid.
- CORS is a single `WEB_ORIGIN` with `credentials: true` (`app.js:19`). JSON body limit 64kb (`app.js:20`). Helmet enabled (`app.js:18`). Auth routes send `Cache-Control: no-store` (`authRoutes.js:9-11`).
- Bcrypt cost 12 (`authController.js:14`).

**Validation / injection**

- Validated routes replace `req.body` / `req.query` with Zod output (`validate.js:10-27`). Search builds `$gte/$lte` from coerced numbers, not raw objects. City/amenities regexes are escaped (`venueSearch.js:4-5, 37-38, 63-64`). Enquiry and search pagination capped (`limit` max 50). Availability updates cap 90 dates (`venueSchemas.js:254-263`).
- No `dangerouslySetInnerHTML` / `innerHTML` / `eval` in `/web`.

**Uploads ownership**

- Sign and attach both call `findOwnedVenue` + `ensureVenueEditable`. Folder is `venueapp/venues/${venue._id}` (`uploadController.js:43, 79-82`). Another owner’s folder cannot be obtained without a signature for that id.

**Availability dates**

- Calendar dates are UTC midnight of a YYYY-MM-DD (`dateUtils.js:11-34`). “Today” and the 18-month cap use IST (`47-66`). Public month payload has no notes (`availabilityHelpers.js:196-203`); owner serializer includes `note` only on owner endpoints (`availabilityController.js:60-67`).

**Frontend states that exist**

- Owner dashboard, calendar, admin queue, and owner inbox have loading, empty, and error UI (`owner/page.js`, `AvailabilityCalendar.jsx`, `admin/page.js`, `EnquiriesInbox.jsx`).
- Owner/admin shells use `AuthGuard` in addition to API checks.

**Unverified (not guessed)**

- Whether the Cloudinary/Mapbox values in `api/.env.example` are still live on those vendors’ dashboards (they look real; treat as compromised).
- Mapbox token URL referrer restrictions.
- Exact browser SameSite behavior if you later put web and API on `www.` + `api.` of **one** registered domain (should work with current Lax).
- Zod 4 unknown-key default: venue/hall schemas are not `.strict()`, but controllers whitelist fields and Mongoose `strict` is default on; extra keys were not runtime-tested.
- No live CSRF proof: JSON + CORS allowlist blocks typical cross-origin browser calls; form-POST CSRF against JSON endpoints was not exploited in this pass.

No source files were modified except this `AUDIT.md`.
