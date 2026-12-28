<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <img src="assets/banner-light.png" alt="tasky" width="640">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshot-dark.webp">
    <img src="assets/screenshot-light.webp" alt="tasky landing page and work sheet preview">
  </picture>
</p>

**Live app:** https://taskyhq.vercel.app

A single-user personal workspace that brings together **tasks**, **Google Calendar across multiple Gmail accounts**, event **alerts**, and a **daily work sheet** for hours, overtime, places visited, and travel expenses.

Built for someone who works office days or shifts, keeps more than one Google account, and wants one calm place to answer: *What is on my plate, what does my week look like, and how many hours have I worked?*

## Highlights

- **Tasks with status, priority, labels, subtasks, due dates, and repeat rules**
- **Multi-account Google Calendar** — connect several Gmail accounts, choose a primary account, and read/write selected calendars without keeping a second copy of events
- **Work sheet** — record each working day, clock-in/out, breaks, office/leave/off days, visits, and travel expense
- **Hours and pay estimates** — fixed salary, allowances, fixed overtime, per-minute overtime, and late-night rules configured by the owner
- **Event alerts** — pick one or more alerts per event; each arrives in the app, as a system push notification, or by email, at the exact second
- **Notifications** — unread badge, mark as read, multi-select delete, long press to select on touch devices; open tabs refresh the moment a push lands
- **Expenses** — a simple ledger next to the work sheet, with CSV export
- **Installable PWA** — add it to a home screen or desktop; an update card appears when a new version is live
- **One entry, double duty** — a task received on a work day can also be scheduled onto the right Google Calendar
- **Calm planner design** — light, dark, and system themes; keyboard and touch friendly; reduced-motion support

## Tech Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **MongoDB** with **Mongoose**
- **Google OAuth** + **Google Calendar API**
- **Web Push** (VAPID), **Brevo** email, **QStash** for exact-time alerts, a per-minute cron as the safety net
- **Tailwind CSS 4**, **Motion**, **SWR**, **Zod**, **date-fns**
- **Vitest** for hours maths, crypto, and schema tests

## Architecture

```text
Browser (React client components, SWR)
   │ JSON over fetch, session cookie
   ▼
Next.js route handlers ──► guard (auth + origin + Zod)
   │                         ├─► MongoDB (users, accounts, tasks, workdays)
   │                         └─► Google OAuth + Calendar REST
   ▼
Server components (shell, login)

Alerts:  event saved ─► QStash (delayed call) ─► /api/qstash/alert ─┐
         cron every minute (safety net) ─► /api/cron/alerts ────────┴─► claim once ─► in-app + Web Push / email
Service worker: push ─► system notification + message to open tabs ─► list and badge refresh
```

Google remains the source of truth for calendar events. Refresh tokens are sealed with AES-256-GCM before storage, and every database query is scoped to the signed-in user.

See [ARCHITECTURE.md](./ARCHITECTURE.md), [PRODUCT.md](./PRODUCT.md), and [DESIGN.md](./DESIGN.md) for the full product and system design.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Configure `.env.local` with your MongoDB URI, app URL, session secret, token encryption key, and Google OAuth client credentials. Add `${APP_URL}/api/auth/google/callback` as an authorized redirect URI in Google Cloud Console.

### Alerts (optional)

Alerts need these variables; a feature without its keys stays off. See `.env.example`.

| Variable | Used for |
| --- | --- |
| `CRON_SECRET` | Bearer secret for the per-minute `GET /api/cron/alerts` ping (for example from cron-job.org) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | System push notifications |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Email alerts |
| `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`, `QSTASH_URL` | Exact-time firing; without them alerts fire within a minute through the cron |

## Scripts

```bash
npm run dev        # start development server
npm run build      # production build
npm run start      # start production server
npm run lint       # ESLint
npm run test       # Vitest
npm run typecheck  # TypeScript check
```

## Status

Personal project, actively developed. Single-user by design in v1; teams, sharing, attachments, and native apps are intentionally out of scope.

---

Built by [Om Dhakulkar](https://omdhakulkar.vercel.app) — Bilingual System Engineer in Nagoya, Japan.
