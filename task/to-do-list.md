# Yaatra — Master To-Do List

> Single source of truth for tracking ALL work across **Backend (NestJS)**, **Frontend (Next.js)**, and **Mobile (Flutter)**.
> Trace every item back to `PRD.md` sections. Status legend: `[ ]` = pending, `[x]` = done, `[~]` = in progress.

---

## Phase 0 — Project Setup & Foundations

### Backend (NestJS + Prisma + PostgreSQL)
- [x] Verify `.env` is complete (`PORT`, `DATABASE_URL`, `JWT_SECRET`, OTP/Gateway provider keys, MinIO keys).
- [x] Add missing env vars: `OTP_PROVIDER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `FCM_SERVER_KEY`, `MINIO_*`, `GOOGLE_MAPS_API_KEY`.
- [x] Complete `prisma/schema.prisma` — added: Otp, Trip, TripLocation, EmergencyAlert, Dispute models; DriverProfile fields (driverType, isOnline, currentLat/Lng, currentZone); Vehicle fields (color, isCommercial, fitnessCertUrl, permitUrl); Payment (bookingId optional + tripId); Rating (tags, supports rideInstanceId OR tripId); KycDocument (rejectionReason).
- [x] Enable `datasource.url = env("DATABASE_URL")` — Done via `prisma.config.ts`
- [x] Install required packages (redis, twilio, razorpay, @nestjs/schedule, @nestjs/throttler, minio, ioredis, firebase-admin, etc.)
- [x] Create global `ValidationPipe`, exception filter, and response interceptor in `main.ts`.
- [x] Configure CORS + Swagger with bearer auth.
- [x] Register ThrottlerModule (100 req/min) + ScheduleModule globally.
- [x] Register LoggerMiddleware globally via `NestModule.configure()`.
- [ ] Run `npx prisma migrate dev --name init` (requires PostgreSQL running).
- [ ] Write e2e test setup (supertest, test DB).

### Frontend (Next.js) — Phase 0 DONE
- [x] Install UI/utility deps (zustand, react-query, axios, socket.io-client, lucide-react, clsx, tailwind-merge, cva, date-fns, zod, @hookform/resolvers, @vis.gl/react-google-maps).
- [x] Set up API client (`lib/api.ts`) with base URL + axios interceptors for JWT (reads from zustand persist).
- [x] Set up global state (authStore, rideSearchStore, notificationStore, locationStore).
- [x] Create shared UI components library (badge, bottom-sheet, button, chip, empty-state, error-state, input, rating-bar, skeleton, stepper).
- [x] Create shared map components (GoogleMapsProvider, AddressAutocomplete, RouteMap, LiveTrackingMap) in `components/maps/`.
- [x] Add ESLint + prettier config (already present via create-next-app).
- [x] Socket.IO singleton + `useSocket` hook + SocketProvider in providers.
- [x] Auth guards (RequireAuth, RequireAdmin, RequireDriver) — hydration-aware.
- [x] Shell layout (AppShell + Sidebar + Topbar) — admin pages also wrapped.

### Mobile (Flutter)
- [ ] `flutter create yaatra_mobile` in `mobile/` dir.
- [ ] Add pubspec deps: dio, riverpod (or bloc), go_router, google_maps_flutter, flutter_local_notifications, firebase_messaging, shared_preferences, etc.
- [ ] Set up project folder structure (features-first — see mobile structure doc).
- [ ] Configure Android (min SDK 21+ → target Android 8.0+ per PRD) and iOS (iOS 13+).
- [ ] Set up theming, routing (go_router), and localization (en + hi).

---

## Phase 1 — MVP (3 months per PRD §9)

### 1. Auth & Onboarding  *(PRD §3.1)*
- [x] **Backend:** OTP send/verify endpoints — DONE (superseded by next item: `otp.service.ts` + endpoints implemented).
- [x] **Backend:** OTP send/verify/resend endpoints — `otp.service.ts` (Redis-backed, 6-digit code, 5 attempts lockout, 30s resend cooldown), `sms.service.ts` (Twilio + dev fallback), DTOs added. `POST /auth/otp`, `POST /auth/verify`, `POST /auth/resend-otp`.
- [x] **Backend:** Master OTP mode — `MASTER_OTP=TRUE` + `MASTER_OTP_VALUE=123456` in `.env`. When enabled, any phone accepts the master value (no real SMS needed). OTP always logged to console with phone number.
- [x] **Backend:** Role selection & profile setup (rider/carpool/pro/both). — `POST /users/me/role` implemented with fixed enum.
- [x] **Backend:** Vehicle & driver document models + upload + verification status. — KYC module fully implemented with MinIO.
- [x] **Frontend:** Login/OTP screen, onboarding flow, role selection, profile setup, document upload — all built (login, register, otp, role, profile-setup, driver-documents pages).
- [x] **Frontend:** OTP resend cooldown timer (30s) + lockout error states (5 attempts, 5min lockout); aligned OTP page with backend endpoints (`/auth/otp`, `/auth/login`).
- [ ] **Mobile:** Login/OTP screen (auto-read SMS), onboarding, role selection, profile setup, document upload.

### 2. Rider — Find & Book a Ride  *(PRD §3.2)*
- [x] **Backend:** `/rides/available` (on-demand + scheduled), `/rides/book`, `/rides/{id}`, `/rides/{id}/cancel`.
- [x] **Backend:** Recurring schedule management (pause/edit/cancel instance).
- [x] **Frontend:** Ride Now flow — destination search page built with Google Places Autocomplete, options page wired to `GET /rides/available` API with filters + RouteMap. Confirm page wired to `GET /pricing/estimate` + `POST /rides/book` (ON_DEMAND/SCHEDULED).
- [x] **Frontend:** Plan Commute flow — schedule builder UI built with Google Places Autocomplete + geolocation, matches page wired to `GET /plan-commute/matches`, confirm books via `POST /rides/book`.
- [x] **Frontend:** Rides list — upcoming/history tabs wired to `GET /rides/upcoming` + `/rides/history`. Detail page wired to `GET /rides/:id` + cancel/rebook.
- [x] **Frontend:** Ride confirm → `GET /pricing/estimate` + `POST /rides/book` wired; payment method selection (wallet/UPI/card) implemented.
- [x] **Frontend:** Active trip → cancel via `POST /rides/:id/cancel`, share trip via `POST /safety/trip-share/:id`, emergency SOS via `POST /safety/emergency`, rate via `POST /rating`.
- [ ] **Mobile:** Ride Now flow, Plan Commute flow, filters, fare breakdown, scheduled ride management.

### 3. Driver — Offer a Seat / Go Online  *(PRD §3.3)*
- [x] **Backend:** `/driver/offer` (carpool commute publish), `/driver/go-online`, `/driver/accept`.
- [x] **Backend:** Ride request management for carpool drivers; pooled request queue for pro drivers (≤2 pickups).
- [x] **Frontend:** Offer a Seat — 4-step stepper form built with Google Places Autocomplete, publishes via `POST /driver/offer`.
- [x] **Frontend:** Vehicles — full CRUD via `GET/POST/PATCH/DELETE /users/me/vehicles`.
- [x] **Frontend:** Earnings — wired to `GET /driver/earnings`.
- [x] **Frontend:** Go Online toggle → `POST /driver/go-online`/`POST /driver/go-offline` wired; summary from earnings API.
- [x] **Frontend:** Offers list → `GET /driver/offers` + delete/toggle wired; Requests → `GET /driver/requests` + accept/reject wired; Queue → wired; Active trip → arrive/complete wired.
- [x] **Frontend:** Driver online/offers/requests/queue/active pages — fully wired to real API (no backend stubs in these flows; e2e-verified via `backend/e2e-newflows.js`).
- [ ] **Mobile:** Carpool driver offer flow, pro driver online toggle, request accept/reject, earnings.

### 4. Matching & Pricing  *(PRD §3.4)*
- [x] **Backend:** Matching service (route overlap within X km, time window, detour ≤ acceptable).
- [x] **Backend:** Scheduled match suggestions within 5s; on-demand matching < 2s (cached locations via Redis/WS).
- [x] **Backend:** Pricing service: carpool ₹/km cost-share; professional base+per-km+per-min with capped surge.

### 5. Payments & Wallet  *(PRD §3.5)*
- [x] **Backend:** Payment gateway integration (Razorpay) + `/payments/charge`, `/payments/payout`.
- [x] **Backend:** Wallet module (balance, transactions, topup, refund, adjustment).
- [x] **Backend:** Commission auto-deduction (carpool 10–15%, pro 20–25%) before payout.
- [x] **Frontend:** Wallet screen — balance via `GET /wallet`, topup via `POST /wallet/topup`, transactions via `GET /wallet/transactions`.
- [x] **Frontend:** Transaction history page wired.
- [x] **Frontend:** Payment method selection (wallet/UPI/card) on ride confirm screen wired.
- [x] **Frontend:** Driver earnings payout — wired to `GET /driver/earnings`.
- [ ] **Mobile:** Payment method selection, wallet screen, earnings screen, transaction history, receipts.

### 6. Safety & Trust  *(PRD §3.6)*
- [x] **Backend:** KYC document upload via MinIO — Document upload/list/delete implemented.
- [ ] **Backend:** Emergency alert endpoint + trip sharing link — STUB: `safety.controller.ts` returns `TODO: implement...` for `POST /emergency`, `POST /report`, `POST /trip-share/:tripId`, `GET /trust/:userId`. Frontend is wired; backend + persistence needed.
- [x] **Frontend:** Emergency contacts — wired to `PUT /users/me/emergency-contacts` (add/remove).
- [x] **Frontend:** Report issue — wired to `POST /safety/report`.
- [x] **Frontend:** Emergency SOS button → `POST /safety/emergency` wired; share trip link → `POST /safety/trip-share/:id` wired. Active trip page has LiveTrackingMap with real-time driver position.
- [ ] **Mobile:** Emergency button in active ride screen, share trip, report issue, post-ride rating.

### 7. Notifications  *(PRD §3.7)*
- [x] **Backend:** In-app notification center (read/unread), FCM push, booking/cancel/reminder/promo events.
- [x] **Backend:** WebSocket gateway for real-time events (ride accepted, live location).
- [x] **Frontend:** Notification center — `GET /notifications` + mark-read wired. Topbar badge reads from notificationStore. Socket.io hook pushes `notification` events to store.
- [ ] **Mobile:** Notification center screen, push notification handling, badge counts.

### 8. Ride Management  *(PRD §3.8)*
- [~] **Backend:** Upcoming/completed ride endpoints, rebook, report issue. — `GET /rides/upcoming`, `GET /rides/history`, `POST /rides/:id/rebook` live; report issue hits safety stub.
- [ ] **Backend:** Recurring commute group management (co-riders list, remove/block rider).
- [x] **Backend:** Favorites / saved places CRUD. — `GET/POST/DELETE /users/me/places` implemented. Fixed to include lat/lng in creation.

### 9. Real-Time Tracking  *(PRD §7.2)*
- [x] **Backend:** Location WebSocket channel (`/trips/{id}/location`) with location history. — TripLocation model added.
- [x] **Backend:** `GET /trips/:id/location` REST fallback (latest + history) with auth check.
- [x] **Backend:** JWT handshake auth on all gateways (via room-based join).
- [x] **Frontend:** Live map tracking during trip — `LiveTrackingMap` component, `locationStore` for driver position, `trip.location` socket event listener in `use-socket.ts`, integrated in active-trip, driver/active, ride-now/searching pages. Route polylines via Google Maps API + SVG fallback.

### 10. Admin Dashboard (minimal)  *(PRD §2.1)*
- [x] **Backend:** Admin-only endpoints (list users, disputes, doc verification queue, ride stats). — All implemented with `@Roles('ADMIN')` guard.
- [x] **Frontend:** Admin dashboard — `GET /admin/stats` wired.
- [x] **Frontend:** Admin users — `GET /admin/users` with search + `PATCH /admin/users/:id/status` for suspend/activate.
- [x] **Frontend:** Admin verification — `GET /admin/docs/queue` + `PATCH /admin/docs/:id` for approve/reject.
- [x] **Frontend:** Admin disputes — `GET /admin/disputes` + `PATCH /admin/disputes/:id` for resolve/dismiss.
- [x] **Frontend:** Admin layout wrapped with AppShell (sidebar + topbar).

---

## Phase 2 — Enhanced (3–6 months)  *(PRD §9)*
- [ ] Professional driver pooled on-demand rides (multi-passenger corridor matching).
- [ ] Automated matching algorithm improvements (corridor + detour-time based).
- [ ] Recurring schedule management refinement.
- [ ] Wallet + driver daily payouts.
- [ ] Expand to 3 more cities (config-driven city support).

---

## Phase 3 — Scale (6–12 months)  *(PRD §9)*
- [ ] Women-only mode (driver + co-riders female).
- [ ] Corporate tie-ups.
- [ ] Advanced route optimization (multi-pickup/dropoff).
- [ ] Multi-language support (hi + en).
- [ ] Referral program.

---

## Out of Scope (MVP)  *(PRD §2.2)*
- [ ] Bike-taxi pooling, inter-city carpooling, corporate transport, full chat, web platform (mobile-first).

---

## Cross-Cutting / NFR  *(PRD §4)*
- [ ] TLS 1.2+ in transit, AES-256 at rest; PCI DSS via gateway.
- [x] OTP rate limiting (ThrottlerModule registered globally).
- [ ] App launch < 2s mid-range Android; 60fps maps on 2GB RAM devices.
- [ ] Offline mode for upcoming rides (cached data).
- [ ] Accessibility: WCAG 2.1 AA, 48dp touch targets, 4.5:1 contrast, screen-reader support.
- [ ] Localization: EN + HI, ₹ currency, Indian locale date/time.
- [ ] Analytics events (funnel/ride/driver/safety/system) — Mixpanel/Amplitude + Crashlytics.

---

## Definition of Done (per module)
1. Code follows repo conventions (see `AGENTS.md` / README patterns).
2. Backend: schema migrated, endpoints Swagger-tested, unit + e2e tests passing, `npm run lint` clean.
3. Frontend: `npm run lint` + `npm run build` clean; pages responsive + accessible.
4. Mobile: `flutter analyze` clean, `flutter test` passing, works on Android 8+ / iOS 13+.
5. Every feature traces back to a PRD requirement (no scope creep).
