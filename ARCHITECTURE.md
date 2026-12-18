# ARCHITECTURE

## Stack
| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Next.js 16, App Router, TypeScript | Required. Route handlers give the API; server components load the shell. |
| DB | MongoDB via Mongoose | Required. Documents fit tasks, work days, accounts with nested calendars. |
| Auth | Hand-rolled Google OAuth + `jose` JWT cookie | Multi-account connect is the core feature; NextAuth fights it. |
| Google | Plain `fetch` to REST endpoints | Two endpoints families (OAuth, Calendar v3). `googleapis` is 100× the code. |
| Validation | `zod` | One schema per route body. |
| Client data | `swr` | Cache, revalidate, optimistic mutate. |
| Motion | `motion` (`motion/react`) | Requested. Layout animation and presence. |
| Dates | `date-fns` | Tree-shaken; no moment. |
| Styling | Tailwind v4 + CSS variables | Tokens live in `globals.css`. |
| Tests | `vitest` | Hours maths, crypto, schemas. |

## System

```
Browser (React client components, SWR)
   │  JSON over fetch, session cookie
   ▼
Next.js route handlers  ──►  guard (auth + origin + zod)
   │                              │
   │                              ├─► MongoDB (users, accounts, tasks, workdays)
   │                              └─► Google OAuth + Calendar REST (per-account access token)
   ▼
Server components (shell, login)
```

## Folder map
```
src/
  app/
    layout.tsx            fonts, providers, cursor, effects
    globals.css           tokens, scrollbars, cursor, effects
    page.tsx              redirect → /tasks or /login
    login/page.tsx
    (app)/layout.tsx      auth gate + Shell
    (app)/tasks/ calendar/ work/ settings/
    api/
      auth/google/            start
      auth/google/callback/   finish (login or connect)
      auth/dev/               dev-only sign-in
      auth/logout/
      me/                     GET session user
      accounts/               list; [id] PATCH primary/colour, DELETE; [id]/calendars PATCH; [id]/sync POST
      tasks/                  list, create; [id] PATCH, DELETE
      events/                 GET range, POST create; [account]/[calendar]/[event] PATCH, DELETE
      work/                   GET month; [date] PUT, DELETE
  lib/
    env.ts                config reader, fails loud
    db.ts                 cached mongoose connection
    crypto.ts             AES-256-GCM seal/open
    session.ts            sign/verify JWT, cookie helpers
    guard.ts              withAuth(handler, schema)
    google.ts             oauth + calendar client, token refresh
    hours.ts              THE hours formula and summaries (shared client/server)
    dates.ts              YYYY-MM-DD helpers
    models/               User, Account, Task, WorkDay
    schemas.ts            zod
    client/               fetcher, hooks
  components/
    shell/ ui/ tasks/ calendar/ work/ fx/
scripts/dev-db.ts         embedded MongoDB
```

## Data model

```
User      { _id, name, primaryAccountId, createdAt,
            settings: { targetDailyMin, weekStart, fullDay, halfDay, timeZone, theme,
                        pay: { currency, fixedSalary, fixedAllowance, fixedOvertime, fixedOvertimeHours, overtime, night,
                               nightStart, nightEnd, unpaidDeduction, fixedCoversNight },
                        places: [{ id, name, expense }] } }
Account   { _id, userId*, googleSub (unique), email, name, picture, color,
            refreshTokenEnc, accessTokenEnc?, accessExpiresAt?, needsReauth,
            calendars: [{ calId, summary, color, selected, accessRole, primary }],
            connectedAt }
Task      { _id, userId*, title, notes, status, priority, due?, dueTime?, workDate?,
            labels[], subtasks: [{ id, title, done }], repeat, remindMin?, order,
            schedule?: { accountId, calendarId, eventId?, allDay, start, end, timeZone },
            doneAt?, archivedAt?, createdAt, updatedAt }
WorkDay   { _id, userId*, date (YYYY-MM-DD), kind, leaveType? (official|unofficial), atOffice,
            visits: [{ id, place, expense }], start?, end?,
            breakStart?, breakEnd?, note }   unique(userId, date)
```
`*` indexed. Every query includes `userId`.

## Key flows

### Sign-in and connect
1. `GET /api/auth/google?mode=login|connect` sets `oauth_state` cookie (random, 10 min), redirects to Google.
2. Google calls `/api/auth/google/callback?code&state`.
3. Compare `state` to cookie. Exchange code for tokens. Fetch userinfo.
4. `login` without session: find Account by `googleSub`. Found → that user. Not found → create User + Account (primary).
   `connect` with session: attach Account to session user. Conflict if it belongs to another user.
5. Seal refresh token. Sync calendar list. Set session cookie (login). Redirect.

### Token use
`getAccessToken(account)`: if cached token valid for > 60 s, use it. Else refresh with the refresh token, store the new access token (sealed), return it. On `invalid_grant` set `needsReauth` and throw a typed error.

### Calendar read
`GET /api/events?from&to` → for each connected, non-reauth account, for each selected calendar: `events.list` with `singleEvents=true`, `orderBy=startTime`. Run with `Promise.allSettled`. Return merged events plus `errors[]`.

### Task with schedule
`POST /api/tasks` with `schedule` → insert task → create event → store `eventId`. If event creation fails, the task is kept without `eventId` and the response carries `calendarError`. Update and delete mirror this (see CAL and F5 in docs).

### Hours
`lib/hours.ts` exports `workedMinutes(day)`, `summarize(days, today)`, `compareMonths(thisDays, lastDays, today)`. Server and client both import it. Nothing else computes hours.

## Client structure
- Server layout loads the session user once and passes it to `<Shell>`.
- Pages are client components using SWR keys: `/api/tasks`, `/api/events?from&to`, `/api/work?month=`, `/api/accounts`.
- Mutations call the API, then `mutate` the key. Task status drags update optimistically.
- `<Scroll>` wraps scrolling regions and draws its own thumb.
- `<CursorFx>` and `<ClickFx>` mount once in the root layout.

## Error handling
- API returns `{ error: { code, message } }` with a real HTTP status.
- Client shows a toast for failures and keeps dialogs open on error.
- Google errors map: 401/`invalid_grant` → `needs_reauth`; 403 → `forbidden_calendar`; 404 → `gone`; else `google_error`.

## Environment
See `.env.example`: `MONGODB_URI`, `APP_URL`, `SESSION_SECRET`, `TOKEN_ENC_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

## Deployment notes
Any Node host (Vercel, a VM). Set the env vars, add `${APP_URL}/api/auth/google/callback` as an authorized redirect URI in Google Cloud Console, and MongoDB Atlas network access for the host.
