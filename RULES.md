# RULES

For humans and AI agents working in this repo.

## Process
1. Read PRODUCT.md, REQUIREMENTS.md and DESIGN.md before changing behaviour or UI.
2. A requirement change updates REQUIREMENTS.md in the same change set.
3. A design decision that departs from DESIGN.md is written in MEMORY.md with the reason.
4. Every new non-trivial logic gets a test. Hours maths is never changed without a test vector.
5. `npm run lint && npm test && npm run build` pass before any push.
6. Run a security review after each feature or change set. Fix findings before pushing. Record them in MEMORY.md.
7. Commit small, one idea per commit. Conventional style: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
8. Never commit `.env*`, tokens, or exported Google data.

## Code
- TypeScript strict. No `any` without a one-line reason.
- One hours formula: `src/lib/hours.ts`. Do not compute hours anywhere else.
- Dates are `YYYY-MM-DD` strings and `HH:mm` strings. Parse with the helpers in `src/lib/dates.ts`. Never `new Date("YYYY-MM-DD")` (it parses as UTC).
- Server code stays in `src/lib` and `src/app/api`. Components never import `lib/db`, `lib/google`, `lib/crypto` or `lib/env`.
- Every API route: `withAuth` → zod parse → query scoped by `userId` → typed JSON response.
- Never return a document straight from Mongoose. Map to a DTO. Never include `refreshTokenEnc`, `accessTokenEnc`.
- No new dependency for something under ~30 lines.
- Comments only for why. Mark deliberate shortcuts: `// shortcut: <limit>, <when to upgrade>`.
- No `console.log` of request bodies, tokens or cookies.

## UI
- Tokens only. No raw hex, no arbitrary px outside the scales in DESIGN.md. Colours come from role variables so both themes work.
- Cards have no borders. Use `surface` on `page` and Shadow 1.
- One icon set, one stroke weight. No emoji in UI.
- Every interactive element: hover, focus-visible, active, disabled. Every data view: loading (skeleton), empty, error.
- Status and day kind are never colour-only.
- Motion follows DESIGN.md section 8. Wrap new animated trees in the shared `MotionConfig` so reduced motion applies.
- Respect `(hover: hover) and (pointer: fine)` for hover effects and the custom cursor.
- Use `<Scroll>` for scrolling regions. Do not ship a browser-default scrollbar in app chrome.
- Text over 70 characters per line gets a measure limit.

## Security
- Treat all request data, Google responses and DB content as untrusted. Validate with zod at the edge.
- Mutating routes check `Origin` and `Content-Type`.
- Sealed tokens only via `lib/crypto.ts`. Rotate `TOKEN_ENC_KEY` by re-sealing, never by editing the DB by hand.
- Do not widen OAuth scopes without updating REQUIREMENTS.md SEC-7.
- If patient or medical data ever enters this app, stop and consult the medical information security knowledge base (iryo-security) before design.
- English only: no Japanese text, fonts or kanji in code, docs, sample data or design.

## AI-agent specifics
- Do not scan whole files when a grep answers it.
- Do not run sub-agents without asking the owner.
- Do not push, force-push, or change the git remote without being asked.
- Never invent numbers or claims in UI copy. Sample data in tests only.
- When unsure whether a Google write is safe, do the read-only path and ask.
