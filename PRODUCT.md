# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## What it is
**My Task Manager** is a single-user, personal workspace. It joins three things that normally live in three tools:

1. **Tasks** with a current status.
2. **A calendar** that edits real Google Calendars, across several Gmail accounts.
3. **A work sheet** that records each working day, hours, and the tasks received that day.

## Users
One person (the owner) who works shifts or office days, tracks hours themselves, and keeps more than one Google account (for example work and personal). They open it several times a day, on a laptop at a desk and on a phone between tasks.

## Product Purpose
- Answer "what is on my plate, and what state is it in" in one glance.
- Answer "what is my day / week" without switching Google accounts.
- Answer "how many hours have I worked, and am I ahead or behind last month" without a spreadsheet.
- Make one entry do double duty: a task received on a work day can also land on the right Google Calendar.

## Positioning
One entry does double duty. A task received on a work day lands on the work sheet and, if the owner chooses, on the right Google Calendar of the right Gmail account. A calendar app, a task list and a hours spreadsheet each miss that link. Google stays the source of truth for events.

## Operating Context
Opened several times a day on a laptop at a desk and on a phone between tasks. Work is shifts or office days: the owner clocks in and out, records breaks, hours, places visited and the travel expense, and checks the month against the last. Pay is an estimate for the owner's own tracking, from a salary structure the owner types in (nothing assumed).

## Capabilities and Constraints
- Stack: Next.js 16, MongoDB, Google OAuth for sign-in and Google Calendar read and write (several Gmail accounts, one primary).
- English only. No Japanese text, fonts or kanji motifs.
- Single user per account. No teams, sharing or native apps in v1 (see Out of scope).
- Salary rules are fixed by the owner: fixed salary, fixed allowance, fixed overtime covering a set number of hours, overtime paid by the minute, late-night start user-set. Travel expense is separate from pay.

## Brand Commitments
- **Character:** calm, exact, a little warm. Like a well-kept paper planner, not a SaaS dashboard.
- **World:** a desk ledger and a planner. Ruled lines, tinted paper, ink, and a red seal.
- **Signature:** the **hanko stamp**. A small red round seal marks a completed work day on the sheet. It is used for that and nowhere else.
- **Accent:** vermilion (seal red). Used rarely: primary action, selection, the one number that matters.
- **Voice:** plain English, short labels, no hype. The product is English only: no Japanese text, fonts or kanji motifs. The work sheet is called "Work".

## Anti-references
- Purple or blue gradient SaaS dashboards.
- Glass, glow, neon, bento-for-bento's-sake.
- Emoji as icons, greeting headlines, "AI-powered" language.
- Gamified streaks and confetti for ordinary work.

## Evidence on Hand
Docs in the repo: ARCHITECTURE.md, PRD.md, REQUIREMENTS.md, DESIGN.md, RULES.md, MEMORY.md (decisions and security log). Figma file `PZpaGTRyTkclR9HjzFGw2x` holds the screen designs. No real users, testimonials or benchmarks exist; none are to be invented.

## Product Principles
1. **Numbers are sacred.** Hours are computed one way, in one place, and shown with tabular figures.
2. **Primary account by default, explicit on demand.** New items go to the primary account. Every form lets the owner pick another account and calendar before saving.
3. **Google is the source of truth for events.** The app never keeps a second copy of calendar events that can drift.
4. **Quiet chrome, rich content.** Neutral surfaces. Colour comes from the owner's data (accounts, statuses, hours).
5. **Motion explains.** Motion confirms an action or shows where something went. It never loops for decoration.
6. **Keyboard and touch both work.** The click effects never replace real focus rings or touch targets.

## Accessibility & Inclusion
Visible focus rings, 44 px touch targets on coarse pointers, 4.5:1 text contrast, status never by colour alone, reduced motion respected, light, dark and system themes.

## Out of scope (v1)
Multi-user teams, sharing, recurring-event rules editing, attachments, email reminders, native mobile apps, importing a spreadsheet of past work days.
