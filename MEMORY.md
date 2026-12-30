# MEMORY

Project memory and decision log. Newest last. Add an entry for every decision that is not obvious from the code.

## Facts
- Owner: single user. Works shifts and office days at a clinic group; keeps several Google accounts.
- Working folder: `/Users/axdx/Desktop/my-task-manager`.
- Git remote `origin`: `https://github.com/Developer2925/my-task-manager.git` (set 2026-12-18). Not pushed yet.
- Component source folder offered by the owner: `/Users/axdx/Desktop/my-compo`.

## Decisions

### D-001 Custom Google OAuth, no NextAuth (2026-12-18)
Multi-account connect with per-account refresh tokens and calendar sync is the core feature. NextAuth models one account per session. Hand-rolled code flow is ~150 lines and keeps full control.

### D-002 Plain `fetch` to Google, no `googleapis` (2026-12-18)
Only OAuth token endpoints, userinfo, `calendarList.list`, and `events.list/insert/patch/delete` are needed.

### D-003 No local copy of calendar events (2026-12-18)
Google is the source of truth. The app stores only `Task.schedule.eventId`. Avoids sync drift and conflict logic.

### D-004 Scopes (2026-12-18)
`openid email profile`, `calendar.events`, `calendar.calendarlist.readonly`. Narrower than full `calendar`. Calendar creation or deletion is not a feature.

### D-005 Refresh tokens sealed with AES-256-GCM (2026-12-18)
Key in env (`TOKEN_ENC_KEY`, 32 bytes base64). A DB leak alone does not expose Google access.

### D-006 Dates as strings (2026-12-18)
`YYYY-MM-DD` and `HH:mm`. Avoids UTC-parse off-by-one bugs on a JST user. Events carry IANA zone.

### D-007 Dev-only sign-in (2026-12-18)
When Google credentials are unset and `NODE_ENV !== production`, `/api/auth/dev` signs in a local user so Tasks and Work work without a Google project. Calendar needs real credentials. Never active in production.

### D-008 Embedded MongoDB for local use (2026-12-18)
`mongod` is not installed on the owner's machine and Docker is absent. `npm run db` runs `mongodb-memory-server` with a persistent `dbPath` (`.data/mongo`) on port 27017. Atlas works via `MONGODB_URI`.

### D-009 Light theme only in v1 (2026-12-18) — SUPERSEDED by D-021
Original call: light only. Owner then asked for a dark/light switch in Settings.

### D-010 Accent is vermilion, the hanko seal (2026-12-18)
Ties the visual world (planner, ledger, stamp) to the Work sheet. One accent only. The seal now holds a check mark (see D-019).

### D-011 Custom cursor — REMOVED (2026-12-18)
Shipped at the owner's first request, then removed at their later request. Native cursor everywhere. Click ripple (ClickFX) stays.

### D-012 `motion` only, no GSAP (2026-12-18)
Owner asked for `motion`. Mixing GSAP and Motion in one tree is a known source of conflicts.

### D-013 `my-compo` reviewed, nothing imported (2026-12-18)
Folder has the Annnimate starter pack (22 GSAP landing-page components: text reveal, stacking cards, preloader, pricing, and similar) and a `cairn-agents-landing` page. They are marketing and scroll-story pieces; the product is an Operate-mode tool. Only the README descriptions were read, not each source file. One idea borrowed: the pricing component's digit-by-digit number roll, rebuilt with `motion` for the hours counter. Revisit if the owner wants a public landing page.

### D-014 Hours formula (2026-12-18)
Overnight shifts supported (`end <= start` adds 24 h). Break clamped to the span. Leave and Holiday are always 0 h. Same-point comparison is the headline comparison; full-month totals are secondary.

### D-015 Dependency pin (2026-12-18)
`@types/node` pinned to `^24` because vitest 5 requires `>=22`; the scaffold's `^20` caused ERESOLVE.

### D-016 Must-have task features added (2026-12-18)
Owner asked for missing must-haves. Added F7 (Today view, subtasks, labels, recurring, reminders, quick add, Cmd+K, ordering, undo/archive, shortcuts, export, settings, clock in/out, overtime). Deferred: time tracking, dark mode, attachments, offline, email reminders.
Shortcuts taken on purpose: recurrence is a fixed list (no RRULE); quick-add parser is a small token parser, not NLP; reminders are in-app plus Google popup, no server push; search is client-side over loaded tasks.

### D-017 Design in Figma before code (2026-12-18)
Owner asked for UI design in Figma first. File "My Task Manager" (key `PZpaGTRyTkclR9HjzFGw2x`, team plan of the owner). Pages: Screens, Components, Foundations. Tokens live as Figma variables (Color, Space, Radius), text styles and effect styles that mirror DESIGN.md. Code is built from the Figma frames.

### D-018 Work-sheet summary computed in the browser (2026-12-18)
Server returns day records only; `lib/hours.ts` computes summaries and comparisons on the client. One formula, tested once, no summary endpoint.

### D-019 English only (2026-12-18)
Owner: "English only - no japanese". Removed the Japanese sheet name, the kanji seal, Noto Sans JP and the JP text styles from Figma and docs. Sheet is named "Work". Seal glyph is a check mark. Fonts: Geist and Geist Mono only.

### D-020 Cards have no borders (2026-12-18)
Owner request. Cards use `surface` on `page` plus Shadow 1. Hairlines stay only as inner dividers and the sidebar edge. Form controls keep their outline because it identifies the control (3:1 rule). Done in Figma: card strokes removed on 11 screen frames plus Task card and active nav item.

### D-021 Dark and light theme, switch in Settings (2026-12-18)
Owner request, reverses D-009. Roles map to CSS variables; Figma `Color` collection has Light and Dark modes. Setting is Light, Dark or System (default System), stored on the user and mirrored in a cookie for flash-free first paint. Dark values are written as direct colours, not aliases of the ramp, because the ramp has no 12 % or 8 % steps and text-3 needs 4.5:1.

### D-022 Mobile floating icon-only tab bar with backdrop blur (2026-12-18)
Owner iterated three times: floating pill, then docked with 3xl top corners, then "return to the tabs UI ... add a backdrop blur". Final: floating pill (288 x 64, radius pill, five tabs: Today, Tasks, Calendar, Work, Settings) with `surface` at 72 % over a 24 px backdrop blur, icons only, safe-area offset. Docked variant dropped. Solid fallback when `backdrop-filter` is unsupported or `prefers-reduced-transparency`. Trade-off: icon-only hurts discoverability; mitigated by aria-label, title and a strong active state.

### D-023 Figma file (2026-12-18)
https://www.figma.com/design/PZpaGTRyTkclR9HjzFGw2x. Screens page is grouped in five sections: Login / Desktop (light, dark), Desktop / Light and Desktop / Dark (Today, Tasks, Calendar, Work sheet, Settings), Mobile (Login and Tasks, light and dark), Work and Settings details (day panel with half day + official leave and visits, day panel unofficial leave, Pay card, Settings pay card, Settings places card). Details have no dark copies yet. Login is Google only (the app has no passwords); the Google button follows Google brand rules (white or dark fill, G mark, no recolouring). Components: icons, Button, Status badge, Label chip, Seal, Account chip, Nav item, Task card, Event block, Ledger row, Field, Sidebar. Known quirk: in screenshots, instance dots bound to an account variable can render black until Figma refreshes; the bound variable is correct.

### D-024 Leave types, half-day mix (2026-12-18)
Owner: leave can be official or unofficial; a half day can be half worked + half official leave. **Official = paid, unofficial = unpaid** (my reading of "official/unofficial"; the owner's Japanese terms for worked and paid leave map to "Worked" and "Official leave"). `leaveType` on WorkDay; on a `half` day it is the other half. Full official leave auto-sets 8:00, half 4:00 (`targetDailyMin`, editable in settings).

### D-025 Salary structure and travel (2026-12-18) — replaces the first hourly pay model
Owner's structure: fixed salary (206,000 as the example), fixed allowance (15,000, added later, paid in full every month), fixed overtime 28,000 for 20 h (received even with no overtime), beyond 20 h paid per hour at a wage the owner sets, late-night overtime with its own start (default 22:00, was 22:30 in the first message) and own wage; "if I did 25 minutes of overtime I get 25 minutes". Decisions: (1) amounts are typed in, never defaulted; (2) pay = fixed salary + fixed allowance + fixed overtime + extra overtime by the minute - unpaid deduction; (3) the 20 h block fills in date order, normal before late-night within a day; (4) **assumption:** late-night overtime also counts toward the 20 h; `fixedCoversNight` switch if the company pays it always extra; (5) **assumption:** unofficial leave deducts only if the owner sets a per-hour amount (0 = none), because the owner gave no deduction rule; (6) night end 05:00 is my assumption; (7) the owner's example salary figures are not stored anywhere in the app. Travel: a day holds several visits (place + expense); saved places in settings; travel is shown beside pay, not inside it (reimbursement). All computed in the browser by `lib/hours.ts`.
### D-026 Colours use Google's 11 event colour ids (2026-12-18)
Events store `colorId` on Google. Tasks store `color` and push `colorId` to the linked event. None = account colour (`--acc-N`). Palette in `lib/palette.ts`, CSS vars `--ev-N`. Reason: round-trips with Google Calendar with no custom colour store.

### D-027 Calendar range selection (2026-12-18)
Two clicks pick from/to; state is local to `CalendarView`, nothing persisted. Event dialog gets `endDate`/`allDay` presets; task dialog gets Starts/Ends. Chosen over drag-select: works on touch and with keyboard (day cells are buttons). Dialog close clears the range.

### D-028 Login previews (2026-12-18)
Desktop login shows a Work-page screenshot (`public/preview-*.jpg`, light/dark swapped by CSS on theme). Mobile shows a Today-page crop. Screenshots must be re-captured after big UI changes.
### D-031 Logo and icon (2026-12-18)
One mark for logo, app icon and favicon: seal ring with a check breaking out. Kept the existing vermilion instead of a new colour, so the brand and the accent read as one. Static files, not `ImageResponse`: nothing to render at request time, and `scripts/make-icons.mjs` rebuilds the ico and PNG. Replaces the old `Seal` check in the sidebar, login and landing; `Seal` remains the day-saved stamp.

### D-030 MacBook frame and scroll motion on the landing page (2026-12-18)
Device is CSS, not an image, so the live demo stays crisp and themable. Hidden below md on purpose: a 311 px laptop screen cannot hold the demo. Scroll-linked tilt uses `useScroll` on the laptop; it is skipped with `useReducedMotion`. Chosen over scroll-jacking or pinned sections: the page keeps normal scrolling.

### D-029 Landing page with a local-state preview (2026-12-18)
`/` shows the landing page when signed out, `/today` when signed in. The preview is a real mini-app (not a video or screenshots) driven by React state only. Chosen over a scripted auto-play: visitors can try the thing, and it needs no backend, no seed data and no extra assets. Preview figures are sample data. Tabs are Tasks, Calendar and Work; the Today page is not shown. The window is fully rounded in code (Figma shows a cropped bottom edge) so the controls are never cut off.


## Open items
- Owner must create a Google Cloud OAuth client (Web). Redirect URI: `http://localhost:3000/api/auth/google/callback`. While the consent screen is in "Testing", add each Gmail as a test user; refresh tokens last 7 days until the app is published.
- GitHub: `gh` is logged in as `it-initiative-lang`, and `git ls-remote` on the target repo returns "Repository not found". The repo is private, not created, or needs the `Developer2925` account. Resolve before pushing.
- Dark theme, recurring-event editing, overtime targets.

## Security log
### 2026-12-18 — inline audit, sign-in failure reasons (diff-scoped, no agents)
Scope read: OAuth callback catch block, `lib/oauth-error.ts`, login and settings error maps.
- No finding. The callback now redirects with one of four fixed codes (`oauth_db`, `oauth_config`, `oauth_google`, `oauth`). The pages map codes to static text through a lookup, never echo the query value, and unknown codes fall back to the generic message. No error message, env value or token reaches the client. Test: `oauth-error.test.ts`.
### 2026-12-18 — inline audit, pay deductions estimate + chart labels (diff-scoped, no agents)
Scope read: `payPatch` (new `healthRate`, `pensionRate`, `employmentRate`, `residentTax`, `dependents`, `insuredBase`, `commuteAllowance`), `lib/tax.ts`, PayCard, Settings pay form, HoursChart and Today week bars.
- No finding. New fields sit inside the existing `strictObject` pay patch with bounds (rates 0–30 / 0–10, integer dependents 0–10, money cap); no new route, no new query. Tax maths is a pure client-side function over the user's own numbers. Chart labels render numbers as text only. Tests: `tax.test.ts` (maths, caps, schema bounds).
- Not covered: accuracy of the estimate against a real payslip (labelled approximate in the UI).
### 2026-12-18 — inline audit, expenses + commute + UI changes (diff-scoped, no agents)
Scope read: `api/expenses` (GET/POST), `api/expenses/[id]` (PATCH/DELETE), `kind=expenses` export, `expenseBody`/`expensePatch`, `publicExpense`, commute fields on work days, task card expand/edit, scroll/nav/popover changes (front-end only).
- SEC-4 (Info, fixed): expenses JSON export returned the raw DB document (`userId`, `__v`). Own id only, no cross-user leak, but now mapped through `publicExpense`. Same shape as the list API.
- SEC-5 (Low, fixed before audit): malformed expense id caused a 500 (cast error). Now 404 via `/^[a-f0-9]{24}$/`. Checked at runtime: PATCH/DELETE with bad or unknown id both return 404.
- Checked, no finding: every Expense query scoped by `userId` (no cross-user read/write by id); `strictObject` bodies reject extra keys such as `userId` (tested); amount bounded 0–10,000,000 and finite; month regex before `$regex`; CSV goes through `toCsv` formula guard; same-origin and JSON content-type guard applies via `route()`; no HTML sinks in new UI (text nodes only).
- Not covered: real-account data, touch behaviour on real devices, expense rate limiting (none on any route).
### 2026-12-18 — inline audit, whole feature set (partial coverage, no agents)
Scope read: OAuth start/callback (state cookie, add vs login), session JWT, CSRF guard, userId scoping on every API route, AES-GCM token sealing, CSV export, zod bodies (colour enums), response headers, dev login.
- SEC-1 (Low, fixed): dev sign-in gated only by NODE_ENV and missing Google creds. A non-production deploy without creds would let anyone sign in. Now also requires a local APP_URL. Test: `lib/security.test.ts`.
- SEC-2 (Low, fixed): no CSP or HSTS. Added `frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` and HSTS. Full script CSP not added (needs nonces, Next inline scripts). Test: same file.
- SEC-3 (Fixed, not a security issue): client `api()` sent `{}` without a JSON content-type on bodyless POSTs, so the CSRF guard returned 415 for dev login. Now always sends the header on non-GET.
- Checked, no finding: state compared constant-time, cleared on use; add flow binds to session user; account-in-use blocked; every Task/WorkDay/Account query scoped by userId; event routes check account ownership and calendar membership and write access; CSV formula guard; month regex before `$regex`; strict zod bodies; refresh tokens sealed.
### 2026-12-18 — inline audit, time-zone setting and custom Dropdown (diff-scoped, no agents)
Scope read: `mePatch.settings.timeZone` (now accepts `""` = follow device), model default, `zoneOf` use in task/event dialogs, new `ui/Dropdown.tsx` and its call sites.
- No finding. Time zone still checked against `Intl` before save, `strictObject` unchanged, `""` stored as-is and resolved client-side. Dropdown renders labels as text (no HTML sink), adds no API surface. Test: `schemas.test.ts` (accepts `Asia/Tokyo` and `""`, rejects `Mars/Base`).
- Not covered: existing dev user still stores "UTC" until they pick Automatic once.
### 2026-12-18 — inline audit, custom date/time pickers (diff-scoped, no agents)
Scope read: `ui/DatePicker`, `ui/TimePicker`, `ui/Popover`, `normTime`, end-follows-start helpers, 4 call sites.
- No finding. Client-only UI, no new route or sink. Free-typed time is normalised by `normTime` (regex, range check) and invalid input reverts; dates only come from a generated grid. Server schemas for event/task/work times are unchanged and still validate. Test: `lib/client/util.test.ts`.
- Not covered: keyboard/screen-reader pass with a real assistive tool.
### 2026-12-18 — inline audit, timed event writes use the calendar's zone (diff-scoped, no agents)
Scope read: `inCalendarZone` in `lib/google.ts`, callers (event routes, `taskEvents`).
- No finding. One extra read, `GET /calendars/{id}`, on the already ownership- and write-checked calendar id, URL-encoded; failure falls back to the client zone. No new input accepted.
- Behaviour fix, not a vulnerability: events were written in the user's zone setting but shown in the calendar's zone, so edits looked unsaved (or moved day). Not unit-tested: needs a Google call; verify by editing an event.
### 2026-12-18 — inline audit, event hover card (diff-scoped, no agents)
Scope read: `calendar/EventTip.tsx`, hover wiring in `CalendarView`.
- No finding. Read-only, client-only. Event title, location and description come from Google and render as React text (no HTML sink).
### 2026-12-18 — inline audit, clickable links in event text (diff-scoped, no agents)
Scope read: `splitLinks` / `ui/Linked`, hover card, event dialog link row, `Textarea` Ctrl/Cmd+Enter.
- No finding. Links come from Google-controlled text, so only `http:` and `https:` are ever turned into anchors (validated with `new URL`), always `target=_blank rel="noopener noreferrer"`; `javascript:` and other schemes stay plain text. Test: `lib/client/util.test.ts`. The hover card now takes the pointer so links are clickable.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Open (Medium, accepted for now): no rate limiting on API or OAuth start.
- Open (Low): sessions are stateless 30-day JWTs, so logout does not revoke a stolen cookie.
- Open (Low): disconnecting an account does not revoke the Google refresh token.
- Open (Low): invalid ids in `/api/tasks/[id]` return 500 (CastError), not 400.
- 2026-12-18 landing (`/`, `components/landing`): public route, reads the session only to redirect; the preview sends no requests and stores nothing; no new input reaches a server. No finding.
- 2026-12-18 landing rework (laptop frame, desktop demo, nav, cursor removal, hero CTA to /login, `suppressHydrationWarning` on body for extension-injected attributes): front-end only, no new server input, no new network call, no dangerouslySetInnerHTML. No finding.
- 2026-12-18 login bug (not a vulnerability): `Response.redirect()` headers are immutable, so appending the session Set-Cookie threw and the callback fell into `/login?error=oauth`. Fixed with `redirectTo()` (mutable headers), test first. Diff-scoped review of the callback: cookie attributes, state check and scoping unchanged. No finding.
- 2026-12-18 mini-month day card (`DayCard.tsx`, `MiniMonth`): read-only list from the existing `GET /api/events` (session-scoped, unchanged); titles render as React text (no dangerouslySetInnerHTML); "Add event" and row clicks only open the existing dialogs, which keep their server validation. No new endpoint, no new input. No finding.
- 2026-12-18 task completion (`completion`, `reason`, `reasonNote`, `Completion.tsx`, `settleCompletion`): new fields go through the strict zod schema (int 0-100, enum reason, note max 300, `strictObject`), the invariant (partial needs a reason; open tasks carry none) is enforced server-side in POST and PATCH and tested first; routes stay `userId`-scoped; note text renders as React text; the CSV export passes the note through the existing formula-safe `cell()`. No finding. Also: quick-add focus ring removed at the user's request (keyboard users keep the caret as the focus cue).
- 2026-12-18 board drag and drop, hover expand, whole-card click (`TaskCard`, `TasksView`): front-end only; a drop calls the existing `PATCH /api/tasks/[id]` (same userId scoping, strict schema, completion rule); dropping on Done opens the completion dialog; notes in the expanded card render as React text with `Linked` (http/https only, `rel=noopener noreferrer`). No new endpoint or input. No finding.
- 2026-12-18 commute expense (`commute` on workdays, `settings.commuteFare`): both numbers go through strict zod (`commute` 0-100000, `commuteFare` 0-50000, tests first, non-numbers rejected); the server zeroes `commute` unless the day is a worked office day; `PUT /api/work/[date]` and `PATCH /api/me` keep their userId scoping and the settings `$set` keys come only from the validated schema. CSV gets a numeric `commute` column and a travel total (numbers only, no injection surface). No findings. Not covered: legacy office days keep commute 0 until re-saved.
- Not covered: real Google flows, deployed headers/proxy behaviour, IDOR with two real users (dev login makes one user).
### 2026-12-28 — inline audit, event alerts + push + PWA (diff-scoped to the alerts surface, no agents)
Scope read: `api/cron/alerts`, `lib/cron.ts`, `lib/deliver.ts`, `lib/alertStore.ts`, `lib/mail.ts`, `lib/push.ts`, `api/push/subscribe`, `api/notifications` (+`/read`), `alertsSchema` on event bodies, `public/sw.js`, manifest, Notifications page, event dialog alert section.
- SEC-6 (Low, fixed): service worker accepted a push `url` like `/\evil.test`; browsers read `\` as `/`, so a tap could open another origin. Payloads are signed by our VAPID key (only the server can send), so not remotely reachable, but the check was wrong. Now rejects `/` and `\` after the first slash. Test first: `lib/sw.test.ts` (runs `public/sw.js` against a fake scope).
- Checked, no finding: cron route returns 401 unless `Authorization: Bearer <CRON_SECRET>` (sha256 + timingSafeEqual, empty secret denies, tested); every Alert/Notification/PushSub query carries `userId`; read/unsubscribe by id or endpoint are scoped to the session user; push endpoints are allowlisted (https, real push-service hosts, no credentials or odd ports) so the server cannot be pointed at internal hosts; push keys are base64url only; email is plain text, subject one line, sent only to the Account email owned by the alert's user; alert bodies are `strictObject` with minutes 0..52 weeks and at most 20; alerts are claimed with `findOneAndUpdate` so overlapping cron runs do not double send; alerts more than 1 hour late are dropped; `npm audit` 0 vulnerabilities; `.env` is git-ignored; the service worker has no fetch handler and caches nothing.
- Known limit (Low, accepted): a push endpoint moves to whichever user subscribes it last. The endpoint URL is a secret the browser generates, and a hijacker has to supply their own keys, so the old device can only lose pushes, not leak them.
- Known limit: alerts follow edits made in this app. An event moved or deleted directly in Google Calendar keeps its old alert until it fires.
- Not covered: real delivery on a phone, Brevo sender verification, cron-job.org setup, iOS Home Screen install, rate limiting of `/api/cron/alerts` (secret is 256 bits).
### 2026-12-28 — inline audit, update prompt + zoom lock (diff-scoped, no agents)
Scope read: `api/version` (public GET), `lib/version.ts`, `UpdatePrompt`, `NoZoom`, viewport/CSS zoom lock, `next.config.ts` build id.
- No finding. `/api/version` takes no input, reads no data, returns a 12-char commit id with `no-store`. The id is not a secret (it only reveals which deploy is live). The prompt only reloads the page, it navigates nowhere else and renders no server text.
- Accepted trade-off: zoom is locked at the user's request, which fails WCAG 1.4.4 for people who need to enlarge text. Revisit with an in-app text size setting if the app is shared.
- Not covered: behaviour on real phones. Unknown-id builds (no `VERCEL_GIT_COMMIT_SHA`) never show the prompt.
### 2026-12-28 — inline audit, update card, settings split, notification delete (diff-scoped, no agents)
Scope read: `api/notifications/delete` (new), `notificationsDelete` schema, `NotificationsView`, `lib/client/update.ts`, `UpdateCard`, settings split routes.
- No finding. The delete route sits behind `route()` (session + same-origin check), takes a strict body of 1 to 100 string ids, validates each with `oid`, and deletes only `{ userId: uid, _id: $in }`. Another user's id matches nothing, so there is no IDOR and no delete-all. Test: `notificationsDelete` in `schemas.test.ts` (empty, over 100, extra keys, long ids).
- The update store keeps only the previous build id in `localStorage` (not a secret). Notification titles render as React text, so no HTML injection. Settings tabs add no input and no new API.
- Accepted: deletes are permanent with no undo. Rows hold alert text only.
- Not covered: touch long press on a real phone, rate limiting of the delete route.
### 2026-12-28 — inline audit, instant push refresh + exact-time alerts via QStash (diff-scoped, no agents)
Scope read: `public/sw.js` (window message), `Shell` listener, `lib/qstash.ts`, `api/qstash/alert`, `route({ external })` in `lib/guard.ts`, `deliverById`, `syncAlerts` publish.
- No finding. The receiver reads the raw body, checks the `Upstash-Signature` JWT first (HS256 against current or next signing key via sha256 + timingSafeEqual; `alg` must be HS256, issuer `Upstash`, `sub` must equal our own receiver URL, body hash must match, exp/nbf window with 5 s skew), and only then parses a strict `{ alertId }` body. No keys configured means every call is 401 (tested). Tests first: `lib/qstash.test.ts` (wrong key, tampered body, other URL, expired, not yet valid, alg none, malformed, empty keys).
- `route({ external: true })` skips only the browser origin check; it is used by this one route and still needs its own signature. Auth stays off, so the handler never touches a user session.
- Delivery stays idempotent: cron and QStash both go through the same `findOneAndUpdate` claim, so a replay, retry or overlap sends nothing twice. A moved or deleted alert makes the old scheduled call a no-op (not due, or gone). The alert id comes from a signed payload we created, the DB query is by `_id`, and delivery targets the alert's own `userId`.
- Publish destination is built from `APP_URL`, never from user input; the QStash token is read from env, never logged (status code only). A failed publish only loses exact timing, the per-minute cron still fires the alert.
- The service worker message `tasky:push` carries no data; the page only re-fetches `/api/notifications`. Tests: `lib/sw.test.ts`.
- Accepted: a replayed signed call within its 5 min window is harmless (claim). Delays over 7 days are not scheduled (cron fires them).
- Not covered: a real QStash account and delivery, free-plan quota and max delay (assumed 7 days), message arrival on a real phone.
### 2026-12-28 — inline audit, after-sign-in intro animation (diff-scoped, no agents)
Scope read: `lib/intro.ts` (flag cookie), sign-in callback and dev login (set the flag), `(app)/layout` (reads it), `Shell`, `Intro`, intro CSS.
- No finding. The flag cookie `tasky-intro=1` carries no data and grants nothing; it is set only on a fresh sign-in (not when adding a Gmail account), lives 60 s, is `SameSite=Lax` and `Secure` in production, and is deliberately not HttpOnly so the page can clear it. Anyone who sets it on their own browser only replays an animation. Test first: `lib/intro.test.ts`.
- Fixed while building (robustness, not a vuln): the server-rendered overlay could cover the app for good if hydration failed. A CSS-only failsafe now hides it after 4 s. A strict-mode cleanup also ended the intro early; cleanup now only cancels.
- Accepted: the page content is hidden by a `data-intro` attribute set from script; if the script died mid-intro the content would stay hidden until a reload.
- Not covered: phone layout (no sidebar logo, so it fades and lifts instead of flying), dark theme, a real Google sign-in, other pages with more than 6 top-level blocks (they stagger only the first 6).

### 2026-12-29 — inline audit, collapsible sidebar (diff-scoped, no agents)
Scope read: `lib/sidebar.ts` (new cookie), `(app)/layout` (reads it), `Shell`, `Tip`, `SignOut`, `UpdatePrompt`, sidebar CSS.
- No finding. The `sidebar` cookie is a UI preference: the server only compares it with `closed` and never echoes it, the client writes one of two fixed strings, and the layout still checks the session first. Account emails in tooltips are rendered as React text (escaped). No new route, input or dependency. Test first: `lib/sidebar.test.ts`.
- Accepted: the cookie is readable by script and not `Secure`, like `theme`. It carries no data.
- Not covered: the signed-in app (checked on a temporary preview page with fake data, then removed), tablet touch at 768px and up, the sign-in intro with a collapsed sidebar (it lifts and fades instead of flying to the logo).

### 2026-12-30 — inline audit, quick add button and Android bar colour (diff-scoped, no agents)
Scope read: `shell/QuickAdd`, `fx/ThemeBars`, `lib/themeColor`, `lib/quickadd` (`hasQuickAdd`), `Shell`, `app/layout`, `SettingsView` (theme switch).
- No finding. Quick add only opens the existing task and event dialogs, so it adds no route, input or permission; the server checks are unchanged. ThemeBars writes one of two constant colours into the theme-color tags. No new dependency. Tests first: `lib/quickadd.test.ts`, `lib/themeColor.test.ts`.
- Also changed: `theme_color` is gone from the manifest, so Android's bottom bar follows the phone's light or dark mode instead of staying light (test first: `app/manifest.test.ts`). The bottom bar follows the phone, not the in-app theme.
- Not covered: the signed-in app (temporary preview page with fake data, then removed), a real Android phone, saving a task or event from the new button.
