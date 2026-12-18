# PRD — My Task Manager

Status: v1 build. Owner: the single user. Stack: Next.js (App Router) + MongoDB.

## 1. Problem
Tasks, schedule and hours are scattered: a to-do list, two or three Google Calendars behind separate logins, and a hand-kept work sheet. Totals and month-to-month comparison are done by hand.

## 2. Goals
| # | Goal | Measure |
|---|------|---------|
| G1 | See and move every task by status | A task changes status in one action |
| G2 | One calendar over many Google accounts, fully editable | Create, edit, delete an event on any connected account from the app, and see it in Google |
| G3 | Log a work day in under 15 seconds | Pick day type, times default, save |
| G4 | Trust the hours | Day, month, month-to-date, and last-month comparison all come from one function |
| G5 | Work-day tasks flow to the calendar | A task received on a work day can be placed on a chosen account's calendar |

## 3. Non-goals
See PRODUCT.md "Out of scope".

## 4. Users and scenarios
- **Morning:** open Tasks, see Doing and Blocked first, drag one to Done.
- **At the desk:** open Calendar, see Work and Personal accounts merged, click a slot, create a meeting on Personal.
- **End of day:** open Work, mark today Full day at office, set break 12:00–13:00, add the task "Prepare invoice batch" received today, push it to the Work calendar for tomorrow 10:00.
- **End of month:** see 164.5 h so far, 6.0 h ahead of last month at the same point, with a daily chart.

## 5. Features

### F1 Accounts
- F1.1 Sign in with Google. The first account becomes the **primary** account.
- F1.2 Connect more Google accounts at any time.
- F1.3 Set any connected account as primary. Disconnect an account (revokes the token, removes stored data for it).
- F1.4 Per account: colour, list of calendars, show or hide each calendar.
- F1.5 Re-auth prompt when a token is revoked or expired.

### F2 Tasks
- F2.1 Create, edit, delete.
- F2.2 Fields: title, notes, status (To do, Doing, Blocked, Done), priority (Low, Normal, High), due date, optional work date, optional calendar placement.
- F2.3 Board by status. Drag a card to change status. A menu changes status on touch devices.
- F2.4 Filter by priority, due date, linked account, text search.
- F2.5 Done tasks record a completion time.

### F3 Calendar
- F3.1 Month, Week and Day views. Today marker, previous, next, Today.
- F3.2 Events from every visible calendar of every connected account, coloured by account.
- F3.3 Create by clicking a day or a time slot. Edit and delete from the event dialog. All-day and timed events.
- F3.4 Event form always shows **Account** and **Calendar**. Default: primary account, its primary calendar. Owner may change both before saving.
- F3.5 Changes are written to Google immediately. Failure shows an error and keeps the dialog open.
- F3.6 Task due dates and scheduled tasks appear on the calendar as tasks (read-only chip, click opens the task).
- F3.7 Colours: pick one of 11 colours for any event or task; default is the account colour.
- F3.8 Range select: click a from date, then a to date. The range is tinted and a bar offers New event or New task for it. A task can also block a calendar range (Starts / Ends).

### F4 Work sheet
- F4.1 Month ledger: one row per date of the month.
- F4.2 Day kinds: **Full day**, **Half day**, **Leave**, **Holiday**, **Off** (nothing logged). Weekends default to Off until marked.
- F4.3 Office flag: went to the office or not.
- F4.4 Times: start, end, break start, break end. Defaults fill when a kind is chosen (editable).
- F4.5 Computed per day: worked minutes = (end − start) − break. Leave and Holiday count 0 h.
- F4.6 Computed per month: total hours, hours to today, days worked (full + half), office days, leave days, holidays, average per worked day.
- F4.7 Comparison with last month: total, and **same-point** comparison (hours through day N of this month vs through day N of last month). Percent and hour delta.
- F4.8 Analysis: daily bar chart with last month overlay, weekday averages, plain-language insights.
- F4.9 Day tasks: add, edit, delete tasks received that day. Each can be placed on an account's calendar (F5).
- F4.10 **Leave type.** Every leave is **Official** (paid) or **Unofficial** (unpaid); the user picks per day.
- F4.11 **Half day + leave.** A Half day can pair its worked half with an official or unofficial leave for the other half (for example, morning worked, afternoon official leave).
- F4.12 **Salary tracking.** The user enters the structure: fixed salary, a fixed allowance (15,000 in the owner's case, paid in full), a fixed overtime amount that covers a set number of hours (20), the per-hour wage beyond that for normal overtime and for late-night overtime (start time editable, default 22:00), and an optional deduction per unpaid-leave hour. Overtime is paid by the minute once the fixed block is used up. The sheet shows regular, overtime and late-night hours, fixed overtime used and left, and the pay estimate. It is an estimate (no tax or insurance).
- F4.13 **Leave hours are automatic.** Full-day official leave = 8:00, half-day = 4:00, and a half day worked + half day official leave = the worked hours + 4:00.
- F4.14 **Travel and places.** A day can list several offices or locations visited, each with its own travel expense. Saved places give one-tap adds. The month shows travel to date, the total, and a table of places visited.

### F5 Task → calendar
- F5.1 A task with a schedule (account, calendar, start, end or all-day) creates a Google event.
- F5.2 Editing the task updates the event. Deleting the task deletes the event. Changing the account moves it (create on new, delete on old).
- F5.3 Task links back to the event ID. If the event is deleted in Google, the task keeps working and shows "not on calendar".

### F6 Interface
- F6.1 Motion for transitions, layout changes, dialogs. Reduced-motion respected.
- F6.2 Custom scrollbars (built component, not browser default).
- F6.3 Custom cursor (fine pointers only), native cursor in text fields.
- F6.4 Click effects: a ring ripple at the pointer, a press-scale on controls.
- F6.5 Responsive: sidebar on desktop; on mobile a **floating, icon-only pill tab bar with backdrop blur** (no labels, aria-labels instead).
- F6.6 Cards have no borders; they separate by background step and a soft shadow.
- F6.7 English only. No Japanese text, fonts or motifs.

### F7 Must-have task-manager features (added 2026-12-18)
- F7.1 **Today view** is the home screen: overdue and due-today tasks, today's calendar events, today's work status with **Clock in / Clock out**.
- F7.2 **Subtasks** (checklist). Card shows progress `2/5`. Parent cannot be Done while it has open subtasks unless the owner confirms.
- F7.3 **Labels** (free text, coloured by a fixed palette). Filter by label. Labels apply to tasks only.
- F7.4 **Recurring tasks**: daily, weekdays, weekly, monthly. Completing one creates the next occurrence.
- F7.5 **Reminders**: tasks with a time get an in-app "due soon" alert and optional browser notification. Tasks placed on a calendar can carry a Google popup reminder (minutes before).
- F7.6 **Quick add** (bar at the top of Tasks and Today): `Call clinic tomorrow 15:00 #work !high`. Parses date words, `HH:mm`, `#label`, `!priority`. Falls back to plain title.
- F7.7 **Search and command palette** (`Cmd/Ctrl+K`): find tasks, jump to a view or date, run "New task", "New event", "Clock in".
- F7.8 **Manual order** inside each status column (drag to reorder).
- F7.9 **Undo and archive**: delete moves to Archive; toast offers Undo for 6 s; Archive view restores or deletes forever.
- F7.10 **Keyboard shortcuts**: `N` new task, `E` new event, `/` search, `G T` / `G C` / `G W` go to Tasks, Calendar, Work, `?` shows the list. Off while typing in a field.
- F7.11 **Export**: tasks as JSON or CSV; Work month as CSV (date, kind, office, start, end, break, hours).
- F7.12 **Settings**: target daily hours (default 8), week starts Monday or Sunday, default full-day and half-day times and break, time zone, accounts.
- F7.13 **Overtime**: with a target set, the work sheet shows per-day and monthly over/under target.

### F8 Theme
- F8.1 **Settings > Appearance** switches Light, Dark or System (default System).
- F8.2 The choice is saved on the user and mirrored in a cookie; first paint is correct with no flash.
- F8.3 Every screen and component works in both themes; contrast rules hold in both.

Deferred: time tracking per task, attachments, offline/PWA, email reminders, sharing.

### F9 Landing page (added 2026-12-18)
- F9.1 `/` is a public landing page for signed-out visitors. A signed-in visitor is redirected to `/today`.
- F9.2 Hero: headline, one line of copy, Continue with Google (or Sign in when Google is not set up), link to the preview.
- F9.3 Interactive preview: three tabs, Tasks (add, cycle status, delete), Calendar (pick a from and a to date, add an event or a task with a colour), Work (click a day to change its kind, hours and leave update). All state is local to the page. No request is sent and nothing is saved.
- F9.5 The preview is shown inside a MacBook frame on tablet and desktop, and inside an iPhone frame on phones. Scroll effects: progress line, glass header, hero entrance, laptop opening, reveals.
- F9.4 Features list (four rows), closing call to action, footer.

## 6. Success criteria
- All of F1–F5 work end to end against real Google accounts.
- Hour calculation passes the unit tests in REQUIREMENTS.md section "Hours".
- No secret or token reaches the browser.

## 7. Risks
| Risk | Mitigation |
|------|------------|
| Google OAuth app in "testing" mode expires refresh tokens after 7 days | Document; show re-auth prompt; publish app or add owner as test user |
| Token theft from DB | AES-256-GCM encryption of refresh tokens, key outside DB |
| Event drift between app and Google | No local event copy; only task→event ID link |
| Time zones around midnight | Dates stored as `YYYY-MM-DD` strings; events carry explicit IANA zone |
| Mongo not installed locally | `npm run db` starts an embedded MongoDB; Atlas works with the same `MONGODB_URI` |

## 8. Open items
- Recurring events (view works through Google's expansion; editing rules is not in v1).
- Overtime target hours per day.
