# REQUIREMENTS

IDs are stable. Tests cite them.

## Functional

### Accounts (ACC)
- ACC-1 Sign in via Google OAuth 2.0 authorization code flow with `access_type=offline` and `prompt=consent`.
- ACC-2 First account of a user is primary. Exactly one primary at any time.
- ACC-3 Connecting an account already linked to another user is rejected.
- ACC-4 Disconnecting the primary account is refused while other accounts exist; the owner must pick a new primary first. Disconnecting the only account signs the owner out and deletes their data only on explicit request (`DELETE /api/me`).
- ACC-5 Calendars of each account are synced on connect and on demand (`POST /api/accounts/:id/sync`).
- ACC-6 A revoked token marks the account `needsReauth` and surfaces a Reconnect action.

### Tasks (TSK)
- TSK-1 Title required, 1–200 characters. Notes up to 5 000.
- TSK-2 Status ∈ `todo | doing | blocked | done`. Priority ∈ `low | normal | high`.
- TSK-3 `due` and `workDate` are `YYYY-MM-DD` strings or null.
- TSK-4 Setting status to `done` sets `doneAt`; leaving `done` clears it.
- TSK-5 A task may carry a `schedule` (see CAL-6).
- TSK-6 A task belongs to exactly one user. All reads and writes filter by the session user.

### Calendar (CAL)
- CAL-1 Events are read live from Google for the visible range, for every selected calendar of every connected account, in parallel.
- CAL-2 One failing account must not hide the others. The response carries per-account errors.
- CAL-3 Create, update and delete go to Google, using the chosen account and calendar.
- CAL-4 The chosen account and calendar must belong to the session user. Write access is checked (`owner` or `writer`).
- CAL-5 Default account for any new item is the primary account. The form shows the account explicitly.
- CAL-6 Schedule: `{ accountId, calendarId, eventId?, allDay, start, end, timeZone }`. All-day uses dates, timed uses RFC 3339 with offset.
- CAL-7 End must be after start. All-day end is exclusive in Google; the app shows inclusive dates and converts.
- CAL-8 Colour: events and tasks take one of Google's 11 event colours (`colorId` "1".."11") or none. None means the account colour. A task colour is pushed to its linked event; clearing it resets the event to default.
- CAL-9 Range: click a "from" date then a "to" date (either order) in Month, Week or Day header to select a range. A third click starts a new range. Esc or Clear drops it.
- CAL-10 A range offers "New event" (all-day if more than one day, dates prefilled) and "New task" (due = end date, optional calendar block spanning the range).
- CAL-11 A task schedule may span several days: separate Starts and Ends dates. Ends may not precede Starts.

### Work sheet (WRK)
- WRK-1 One record per user per date (unique index).
- WRK-2 Kind ∈ `full | half | leave | holiday | off`.
- WRK-3 Times are `HH:mm` 24 h strings.
- WRK-4 Worked minutes: see Hours.
- WRK-5 Month summary and last-month comparison are computed in the browser by `lib/hours.ts` over the month's day records (the server only stores and returns days). The same function is unit-tested.
- WRK-6 Tasks with `workDate = D` show in day D's panel.
- WRK-7 `leaveType ∈ official | unofficial | null`. **Official = paid leave, unofficial = unpaid leave.** On kind `leave` it covers the whole day (default `official`). On kind `half` it covers the other half of the day, so a day can be "half worked + half official leave". On every other kind it is null.
- WRK-8 A `half` day with a leave half still stores start/end for the worked half only.

### Hours (HRS) — the only formula
Let `S`, `E`, `BS`, `BE` be minutes after midnight.
- HRS-1 `kind ∈ {leave, holiday, off}` → 0.
- HRS-2 Missing `S` or `E` → 0.
- HRS-3 `span = E − S`; if `E ≤ S` the shift crosses midnight: `span = E + 1440 − S`.
- HRS-4 `break = BE − BS` if both present and `BE > BS`, else 0. Break is clamped to `[0, span]`.
- HRS-5 `worked = span − break`, never below 0.
- HRS-6 Month total = sum of day worked minutes. "To date" = sum of days with `date ≤ today`.
- HRS-7 **Same-point comparison:** `thisMonth.through(N)` vs `lastMonth.through(min(N, daysInLastMonth))`, where N is today's day of month (or the last day for past months).
- HRS-8 Hours display as `H:MM` and decimal to one place. Delta shows sign.
- HRS-9 Leave is never "worked": it adds to leave minutes, not to worked minutes. Full leave = `targetDailyMin`; half day + leave = `targetDailyMin / 2`.

### Pay (PAY) — salary tracking, `lib/hours.ts`
The user's salary structure. Every amount is typed in by the user; 0 means not set and the pay card asks for it. Nothing is guessed.
- PAY-1 Settings `pay`: `currency` (3-letter code, default JPY), `fixedSalary`, `fixedAllowance` (fixed monthly allowance, paid in full), `fixedOvertime` (amount of the fixed overtime block), `fixedOvertimeHours` (default 20), `overtime` (per hour, beyond the block), `night` (per hour, late-night overtime beyond the block), `nightStart` (default **22:00**, editable), `nightEnd` (default 05:00), `unpaidDeduction` (per hour of unofficial leave, default 0), `fixedCoversNight` (default on).
- PAY-2 **Pay = `fixedSalary` + `fixedAllowance` + `fixedOvertime` + extra overtime pay + extra late-night pay − unpaid-leave deduction.** The fixed block is received even when no overtime is worked.
- PAY-3 Per day, worked minutes split into **regular**, **overtime** (normal 残業) and **late-night overtime** (深夜残業). Threshold = `targetDailyMin` (full) or half of it (half). Overtime = the work beyond the threshold, taken from the end of the shift, break removed first.
- PAY-4 **Late-night overtime** = overtime minutes inside `[nightStart, nightEnd)` on any clock day the shift touches (22:00 to 05:00 across midnight). Regular work done late is not late-night overtime.
- PAY-5 **The fixed block fills first.** Overtime minutes are consumed in date order, normal before late-night within a day. With `fixedCoversNight` off, late-night minutes never use the block and are always paid extra.
- PAY-6 **Only minutes beyond the block are paid, by the minute.** 25 extra minutes of normal overtime pay `25/60 × overtime`; 25 extra late-night minutes pay `25/60 × night`.
- PAY-7 Official leave and holidays change nothing in pay (they sit inside the fixed salary). Unofficial leave deducts `unpaidDeduction` per hour; with 0 there is no deduction.
- PAY-8 Minutes are summed first and multiplied once per month, then rounded to the currency's own decimals (JPY 0, USD 2). No per-day rounding.
- PAY-9 For the current month the card shows the fixed pay for the whole month plus extras to date, and says so. It also shows fixed overtime used and left (for example "4:15 of 20:00") and the change in extras vs last month at the same point.
- PAY-10 Pay is an estimate for the user's own tracking. It does not model tax, social insurance or company rounding rules, and the UI says so.

### Leave hours (auto)
- LVE-1 Full-day official leave records **8:00** (`targetDailyMin`) automatically. Half-day official leave records **4:00**. A half day worked + half day official leave = the worked hours of one half + 4:00 of leave. The day panel shows these figures and the user does not type them.

### Travel and places (TRV)
- TRV-1 A work day holds **visits**: 0 to 10 entries `{ place, expense }`. A day can visit several offices or locations, each with its own travel expense.
- TRV-2 Travel expense of a day = sum of its visits. Amounts are in the pay currency, 0 to 1,000,000.
- TRV-3 Settings holds up to 30 **saved places** `{ name, expense }`. Tapping one adds a visit with that expense, editable per day.
- TRV-4 Saving a day with any visit sets `atOffice`. Visits are stored only for `full` and `half` days.
- TRV-5 Month view shows travel to date, the month total, days with visits, and a per-place table (visits, expense). Travel is shown beside pay, **not** added to the salary estimate (it is a reimbursement).
- TRV-6 CSV export of the work month includes `places` and `travel` per day.

### Task extras (TSX)
- TSX-1 Subtasks: array of `{ id, title, done }`, max 50, title 1–200. Progress = done/total.
- TSX-2 Labels: up to 10 per task, each 1–24 chars, trimmed, case-insensitive unique. Colour is derived from a hash of the label into the fixed palette.
- TSX-3 `repeat` ∈ `none | daily | weekdays | weekly | monthly`. On status → `done`, create the next task (copy, status `todo`, `due` advanced from the old due, or from today if none). Monthly clamps to month end (31 Jan → 28/29 Feb).
- TSX-4 `remindMin` ∈ `null | 0 | 10 | 30 | 60 | 1440` minutes before the due time. In-app alert while the app is open. Browser notification only after explicit permission. If the task has a `schedule`, the Google event gets a popup reminder of the same minutes.
- TSX-5 `order` is a number per user and status; reorder writes only the moved task (fractional midpoint, rebalance when gap < 1e-6).
- TSX-6 Delete sets `archivedAt`; archived tasks are excluded from boards. Hard delete only from Archive. Archived tasks with a `schedule` keep their event until hard delete.
- TSX-7 Quick-add parser is pure and tested. Order of recognition: `#label`, `!low|!high|!normal`, time `HH:mm`, date words (`today`, `tomorrow`, weekday names, `YYYY-MM-DD`). Remainder is the title.
- TSX-8 Search matches title, notes, labels, subtask titles; case-insensitive; client-side over the loaded set.
- TSX-9 Export endpoints return the signed-in user's data only, with `Content-Disposition: attachment`.
### Landing (LND)
- LND-1 `/` is public. With a valid session it redirects to `/today`.
- LND-2 The preview makes no network request and stores nothing (no cookie, no storage). Reload resets it.
- LND-3 Preview controls are real buttons and inputs with labels. Tabs are a radiogroup. Esc clears a date range.
- LND-4 Reduced motion is honoured. Layout works from 375 px up.
- LND-6 Scroll effects (progress line, glass header, hero entrance, laptop tilt, reveals) use transform and opacity only, run once or follow scroll, and are flattened when the user prefers reduced motion.
- LND-7 Hero and closing CTAs read "Get started" and go to `/login`. No Google button on the landing page.
- LND-5 No claim on the page that the app cannot back up (no counts, no testimonials).


### Settings and clock (SET)
- SET-1 Settings on the user: `targetDailyMin` (default 480), `weekStart` (`mon|sun`), `fullDay`, `halfDay` (`{start,end,breakStart?,breakEnd?}`), `timeZone` (IANA).
- SET-2 Clock in writes today's `start` (now, rounded to the minute) and kind `full` if the day has no kind. Clock out writes `end`. Both are editable afterwards.
- SET-3 Overtime for a day = `worked − targetDailyMin` for `full` days; for `half` days the target is half. Leave and holiday are excluded.
- SET-4 Pay settings (PAY-1) live under Settings > Pay and are saved on the user. Validation: amounts 0 to 100,000,000; fixed overtime hours 0 to 300; currency `^[A-Z]{3}$`; times `HH:mm`.
- SET-5 Saved places (TRV-3) live under Settings > Places.

### Theme and appearance (THM)
- THM-1 Theme ∈ `light | dark | system`, stored as `settings.theme` (default `system`).
- THM-2 A `theme` cookie (`light|dark|system`, `SameSite=Lax`, 1 year, not HttpOnly) is written on every change so the server can set `data-theme` on `<html>` before first paint. `system` uses `prefers-color-scheme` through CSS, with no script flash.
- THM-3 All colours come from CSS variables keyed by role. No component hard-codes a colour.
- THM-4 Contrast rules (A11Y-1) are checked in both themes.
- THM-5 Cards have no border. They use `surface` on `page` plus Shadow 1 (DESIGN.md section 4).

### Language (LANG)
- LANG-1 All UI text, docs, sample data and fonts are English only. No Japanese characters in the repo.

## Non-functional

### Security (SEC)
- SEC-1 Google refresh tokens encrypted at rest with AES-256-GCM. Key in env, never in DB or client.
- SEC-2 Session is a signed, `HttpOnly`, `SameSite=Lax`, `Secure` (production) JWT cookie, 30-day expiry.
- SEC-3 OAuth `state` is random, stored in a short-lived `HttpOnly` cookie, compared in constant time.
- SEC-4 Every API route authenticates, validates input with zod, and scopes queries by `userId`.
- SEC-5 State-changing routes require `Origin` equal to the app origin and `Content-Type: application/json`.
- SEC-6 No token, secret or encrypted blob in any API response or log.
- SEC-7 Scopes requested: `openid email profile`, `calendar.events`, `calendar.calendarlist.readonly`. Nothing broader.
- SEC-8 Security headers: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`.
- SEC-9 Dev-only sign-in exists only when `NODE_ENV !== production` and Google credentials are unset.
- SEC-10 Medical-data rule: this app holds no patient data. If that ever changes, consult the medical information security knowledge base (iryo-security) first.

### Performance (PERF)
- PERF-1 Event fetch for a month < 1.5 s with three accounts.
- PERF-2 Animations use `transform` and `opacity`; durations ≤ 300 ms for feedback.
- PERF-3 Route-level code splitting; calendar and work views lazy-load their heavy parts.

### Accessibility (A11Y)
- A11Y-1 Contrast ≥ 4.5:1 for text, ≥ 3:1 for control edges.
- A11Y-2 Full keyboard operation; visible focus ring; dialogs trap focus and close on Esc.
- A11Y-3 `prefers-reduced-motion`: movement removed, opacity kept. Click ripples off.
- A11Y-4 Custom scrollbar never removes keyboard or wheel scrolling.
- A11Y-5 Touch targets ≥ 44 px on coarse pointers.
- A11Y-6 Status is never colour-only: each status has an icon and a label.
- A11Y-7 The mobile floating tab bar (backdrop blur, 72 % fill) is icon-only by design; icons keep 3:1 contrast over the blurred content in both themes. Each tab is a link with `aria-label` and `title`, the active one has `aria-current="page"`, and every tab is at least 44 × 44 px.

### Compatibility
- Latest Chrome, Safari, Firefox, Edge. iOS Safari 17+. Viewports 360 px to 1920 px.

### Operations
- OPS-1 Config only through env vars (see `.env.example`).
- OPS-2 `npm run db` starts an embedded MongoDB for local use.
- OPS-3 `npm test` runs unit tests; `npm run build` must pass before any push.
