# Yaatra Client (Next.js Web) — Pending Tasks, Implementations & Cleanup

> **Last updated:** 2026-08-26 · Audited against actual code in `client/app`, `client/components`, `client/lib`, `client/stores`, `client/hooks`
> **Sources:** `PRD.md` · `task/to-do-list.md` · `backend-task.md`
> Legend: `[x]` = done · `[ ]` = not started · `[~]` = partial/stub exists · `[!]` = bug or blocker

---

## 0. Actual State Snapshot (verified in code)

### Stack (installed & configured)
Next.js 16.3 (App Router) · React 19.2 · Tailwind 4 · Zustand 5 (+persist) · TanStack Query 5 · axios · socket.io-client 4.8 · react-hook-form + zod + @hookform/resolvers · lucide-react · cva/clsx/tailwind-merge · date-fns · @vis.gl/react-google-maps

### DONE — working implementations
| Area | Detail |
|------|--------|
| App skeleton | Route groups `(public)` / `(app)` / `admin`, root layout with fonts + Providers (QueryClient + SocketProvider), `not-found.tsx`, dark theme globals.css |
| Pages created (41 routes) | Public: login, register, otp, role, profile-setup, driver-documents. App: dashboard, ride-now ×4, plan-commute ×3, rides ×2, schedules, wallet ×2, safety ×2, notifications, profile ×2, settings, active-trip. Driver ×8: online, offer-seat, offers, queue, requests, active, earnings, vehicles. Admin ×4: dashboard, users, disputes, verification |
| UI kit (`components/ui`) | badge, bottom-sheet, button, chip, empty-state, error-state, input, rating-bar, skeleton, stepper — complete |
| Shell | app-shell + sidebar + topbar (search box, notification bell w/ unread count). Admin layout wrapped with AppShell. |
| Auth guards | RequireAuth (wraps `(app)` layout), RequireDriver (wraps driver layout), RequireAdmin (wraps admin layout) — hydration-aware redirect |
| lib/api.ts | axios instance, reads JWT from zustand persist `"yaatra-auth"` → `state.token`, 401 → clear + redirect `/login`. Base URL defaults to `http://localhost:5001`. |
| lib/endpoints.ts | Complete endpoint map — removed webhook, removed duplicate `driver.vehicles` (canonical: `/users/me/vehicles`) |
| lib/socket.ts | Socket.IO singleton with token auth, correct port 5001, websocket+polling fallback |
| hooks/use-socket.ts | Auto-connect on auth, listens for `notification`, `unread_count`, `ride:update` events, cleanup on unmount |
| Providers | QueryClientProvider + SocketProvider + GoogleMapsProvider wrapping app |
| Stores | authStore (zustand persist), rideSearchStore, notificationStore, locationStore |
| `.env.example` + `.env.local` | `NEXT_PUBLIC_API_URL=http://localhost:5001`, `NEXT_PUBLIC_MAPS_KEY=` |

### API-Connected Pages (all use React Query + Axios)
| Page | API Endpoints Used |
|------|-------------------|
| login, register, otp | `POST /auth/login`, `POST /auth/register`, `POST /auth/otp`, `POST /auth/resend-otp` |
| profile | `GET /users/me`, `PATCH /users/me` — inline edit name/city |
| profile/places | `GET/POST/DELETE /users/me/places` — full CRUD |
| safety | `PUT /users/me/emergency-contacts` — add/remove contacts |
| safety/report | `POST /safety/report` |
| notifications | `GET /notifications`, `PATCH /:id/read` — mark all read |
| wallet | `GET /wallet`, `POST /wallet/topup` |
| wallet/transactions | `GET /wallet/transactions` |
| rides | `GET /rides/upcoming`, `GET /rides/history` — tabs |
| rides/[id] | `GET /rides/:id`, `POST /rides/:id/cancel`, `POST /rides/:id/rebook` |
| ride-now/options | `GET /rides/available` with pickup/dropoff/filters params |
| ride-now/confirm | `POST /pricing/estimate` + `POST /rides/book`, payment method selection |
| active-trip | `POST /rides/:id/cancel`, `POST /safety/emergency`, `POST /safety/trip-share/:id`, `POST /rating` |
| driver/vehicles | `GET/POST/PATCH/DELETE /users/me/vehicles` — full CRUD |
| driver/earnings | `GET /driver/earnings` |
| driver/offer-seat | `POST /driver/offer` — 4-step stepper publishes to API |
| driver/online | `POST /driver/go-online` / `POST /driver/go-offline`, earnings summary |
| driver/offers | `GET /driver/offers`, `PATCH /driver/offers/:id`, `DELETE /driver/offers/:id` |
| driver/requests | `GET /driver/requests`, `POST /driver/requests/:id/accept`, `POST /driver/requests/:id/reject` |
| driver/queue | `GET /driver/requests`, `POST /driver/accept`, `POST /driver/reject` |
| driver/active | `GET /driver/requests` (filter active), `POST /driver/trips/:id/arrive`, `POST /driver/trips/:id/complete` |
| plan-commute/matches | `GET /rides/schedules/matches` |
| settings | `POST /users/me/role` — role switch, safety/wallet links, logout |
| admin | `GET /admin/stats` |
| admin/users | `GET /admin/users` with search, `PATCH /admin/users/:id/status` |
| admin/verification | `GET /admin/docs/queue`, `PATCH /admin/docs/:id` |
| admin/disputes | `GET /admin/disputes`, `PATCH /admin/disputes/:id` |

---

## 1. P0 — Blockers

- [x] **Token storage mismatch** — FIXED: `api.ts` now reads from zustand persist `"yaatra-auth"` → `state.token`. Logout clears correct key.
- [x] **api.ts baseURL fallback** — FIXED: defaults to `http://localhost:5001`.
- [x] **Create `.env.example`** — DONE: documents `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MAPS_KEY`.
- [x] **OTP flow alignment** — DONE: OTP page uses `POST /auth/otp` for resend, `POST /auth/login` for verify with `{ phone, otp }`. Added lockout tracking (5 attempts → 5min lockout). Resend cooldown 30s. Aligned with backend endpoints.
- [x] **Role enum mismatch ripple** — VERIFIED: role page posts `RIDER`/`CARPOOL`/`PROFESSIONAL`/`BOTH`, all accepted by backend `SetRoleDto` enum (`@IsEnum`).

## 2. ~~Wire All Static Pages to Real APIs~~ — MOSTLY DONE

### Completed
- [x] `profile/page.tsx` — load/update profile via `GET/PATCH /users/me`, inline edit
- [x] `profile/places/page.tsx` — full CRUD via `GET/POST/DELETE /users/me/places`
- [x] `safety/page.tsx` — emergency contacts via `PUT /users/me/emergency-contacts`
- [x] `safety/report/page.tsx` — submit via `POST /safety/report`
- [x] `notifications/page.tsx` — `GET /notifications` + mark-read, wired to notificationStore
- [x] `wallet/page.tsx` — `GET /wallet`, `POST /wallet/topup`
- [x] `wallet/transactions/page.tsx` — `GET /wallet/transactions`
- [x] `rides/page.tsx` — `GET /rides/upcoming`, `GET /rides/history` with tabs
- [x] `rides/[id]/page.tsx` — `GET /rides/:id`, cancel, rebook
- [x] `ride-now/options/page.tsx` — `GET /rides/available` with filters
- [x] `driver/vehicles/page.tsx` — full CRUD via `/users/me/vehicles`
- [x] `driver/earnings/page.tsx` — `GET /driver/earnings`
- [x] `driver/offer-seat/page.tsx` — `POST /driver/offer` on publish
- [x] `admin/page.tsx` — `GET /admin/stats`
- [x] `admin/users/page.tsx` — `GET /admin/users` + status toggle
- [x] `admin/verification/page.tsx` — `GET /admin/docs/queue` + approve/reject
- [x] `admin/disputes/page.tsx` — `GET /admin/disputes` + resolve

### Remaining (blocked on backend stubs or cosmetic)
- [x] `ride-now/searching/page.tsx` — live updates via 3s `refetchInterval` polling + `ride:update` socket event (backend has no `ride.match`/`trip.assigned` events; `trip.location` feeds LiveTrackingMap)
- [x] `plan-commute/page.tsx` + `confirm` — wired: form → `GET /plan-commute/matches` → `POST /rides/book` (SCHEDULED), selection passed via query params
- [x] `schedules/page.tsx` — wired: real `{asRider, asDriver}` lists, pause/resume via `PATCH /driver/offer/:id {status}`, cancel via `POST /rides/schedules/instances/:id/cancel` (schedule *edit* UI not built)

## 3. Google Maps Integration — COMPLETE

- [x] Install `@vis.gl/react-google-maps`
- [x] Create shared map components: `GoogleMapsProvider`, `AddressAutocomplete`, `RouteMap`, `LiveTrackingMap` in `components/maps/`
- [x] Address autocomplete on ride-now, plan-commute, offer-seat, places pages
- [x] Map rendering: ride options (RouteMap), active trip (LiveTrackingMap), driver active (LiveTrackingMap), searching (LiveTrackingMap with pulsing overlay)
- [x] Route polylines via Google Maps Polyline API + SVG fallback for no-API-key mode
- [x] Live tracking via WebSocket — `locationStore` updated from `trip.location` socket event in `use-socket.ts`
- [x] `next.config.ts` — `allowedDevOrigins` includes local IPs + tunnel domains
- [x] Graceful fallback: all map components render placeholder when `NEXT_PUBLIC_MAPS_KEY` is empty
- [ ] User needs to set `NEXT_PUBLIC_MAPS_KEY` in `client/.env.local` for live maps

## 4. Real-Time / Socket Integration — PARTIALLY DONE

- [x] `lib/socket.ts` — fixed port, added polling fallback
- [x] `hooks/use-socket.ts` — auto-connect on auth, event listeners for `notification`, `unread_count`, `ride:update`, `trip.location`
- [x] `providers.tsx` — SocketProvider + GoogleMapsProvider wraps app globally
- [x] Backend WS events reality-check — backend only emits `trip.location`, `notification`, `unread_count` (all handled in `use-socket.ts`); events like `trip.arriving`/`booking.confirmed`/`driver.online` do NOT exist backend-side yet
- [ ] Reconnection handling + auth-token refresh on reconnect

## 5. Auth Flow Gaps

- [ ] OTP auto-read SMS hint (web fallback: autofill/OTP input component exists — `components/auth/otp-input.tsx`)
- [x] Resend OTP cooldown timer (30s) + lockout error states (5 attempts, 5min lockout) — implemented in otp page
- [x] Post-login routing by role — VERIFIED: all roles land on role-aware `/dashboard` (renders driver/admin sections by role); ADMIN also has dedicated `/admin` routes
- [x] Role-switch from profile (PRD §3.1 "switch roles later") — added in Settings page via `POST /users/me/role`
- [ ] Document upload UX: rejection reason display + re-upload flow (PRD edge case)
- [ ] Session expiry UX: api.ts hard-redirects on 401 — consider toast + preserve return URL

## 6. NFR / Cross-Cutting *(PRD §4)*

- [ ] **Localization EN + HI (PRD §4.4)** — nothing exists: no i18n lib, all strings hardcoded English
- [ ] **Accessibility WCAG 2.1 AA (PRD §4.3)** — pervasive `text-white/30`, `text-white/40`, `text-white/50` grays on black likely fail 4.5:1 contrast; verify touch targets ≥48px; keyboard nav on bottom-sheet/stepper; aria labels on icon-only buttons
- [ ] Offline mode for upcoming rides (cached query persistence) — PRD §4.1
- [ ] Analytics events (funnel/ride/driver/safety per PRD §8) — no analytics SDK present
- [ ] SEO/metadata per page + favicon replacement (default Next favicon.ico still in app/)
- [ ] Performance: bundle-analyze pass; lazy-load map SDK; image optimization for avatars

## 7. Testing & Quality — completely missing

- [ ] Zero tests: no test runner, no test files, no CI script beyond lint/build
- [x] Run `npm run lint` and `npm run build` clean — DONE: lint 0 errors/0 warnings (dev scripts `audit.js`/`screenshot.js` in eslint ignores), build passes
- [ ] Add zod schemas shared between forms and API responses (zod installed; validators.ts exists — check coverage)
- [ ] TypeScript strictness pass on stores/pages (any leaks)

---

## 8. REMOVAL / CLEANUP LIST

| # | Item | Status | Reason |
|---|------|--------|--------|
| 1 | `stores/walletStore.ts` | **DELETED** | Was never imported; wallet pages now use React Query |
| 2 | `stores/activeTripStore.ts` | **DELETED** | Was never imported; active-trip page is static |
| 3 | `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` | **DELETED** | Default create-next-app assets, unreferenced |
| 4 | `endpoints.ts` → `payments.webhook` | **REMOVED** | Server-to-server gateway callback; web client should never call it |
| 5 | `endpoints.ts` → `driver.vehicles/vehicleById` | **REMOVED** | Canonical implementation lives at `/users/me/vehicles` |
| 6 | Topbar global search box | **KEEP** | Decorative for now; implement search in Phase 2 |
| 7 | Hardcoded mock datasets in ride-now/options, plan-commute/matches | **REMOVED** | both pages now fully API-driven (`/rides/available`, `/plan-commute/matches`) |

---

## 9. Suggested Execution Order

1. ~~§1 P0 fixes~~ (done) → 2. ~~§2 wire already-live backend modules~~ (done) → 3. ~~§5 auth flow polish~~ (done: OTP lockout, role switch) → 4. ~~§3 maps + ride-now/search flows~~ (done: autocomplete, route maps, live tracking, polylines) → 5. §4 socket reconnection polish (only 3 WS events exist backend-side; rest handled by polling) → 6. ~~plan-commute/schedules booking API~~ (done: matches, booking, schedules, offers all wired + e2e-verified) → 7. §6 i18n + a11y + analytics → 8. §7 tests → 9. §8 cleanup throughout.
