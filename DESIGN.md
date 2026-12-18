---
name: My Task Manager
description: A desk ledger and planner for tasks, Google Calendars and a work sheet. Calm, exact, a little warm.
colors:
  page: "hsl(40 14% 95%)"
  surface: "hsl(40 20% 98%)"
  hover: "hsl(38 12% 90%)"
  control-edge: "hsl(34 7% 54%)"
  ink: "hsl(34 12% 10%)"
  on-ink: "hsl(40 20% 98%)"
  text-secondary: "hsl(34 8% 32%)"
  text-tertiary: "hsl(34 7% 42%)"
  vermilion: "hsl(9 70% 45%)"
  vermilion-text: "hsl(9 72% 38%)"
  vermilion-tint: "hsl(9 60% 95%)"
  doing: "hsl(212 60% 36%)"
  blocked: "hsl(30 80% 30%)"
  done: "hsl(150 45% 26%)"
typography:
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.2
  section:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.5
  figure:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  control: "8px"
  card: "12px"
  dialog: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.control}"
    height: "36px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
    padding: "0 12px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "12px"
  dialog:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.dialog}"
---

# Design System: My Task Manager

## Overview
**Creative North Star: "The Desk Ledger"**

A planner and a ledger on tinted paper: ruled rows, ink text, one red seal. The chrome stays quiet so the owner's own data carries the colour: account hues, status marks, the hours chart. It serves a task, not a pitch (Operate mode), so speed, scanability and trust in the numbers outrank spectacle.

The one signature is the **hanko seal**, a small vermilion ring with a check that stamps a completed work day. It is used on the ledger and the day panel header and nowhere else. The brand mark is a separate thing: a seal ring with a check breaking out of it.

Rejected looks: purple or blue gradient SaaS dashboards, glass, glow and neon, bento for its own sake, emoji as icons, greeting headlines, "AI-powered" language, streaks and confetti for ordinary work. English only: no Japanese text, fonts or kanji motifs.

**Key Characteristics:**
- Neutral warm-graphite surfaces, hairlines, one accent used rarely.
- Everything on one scale: no value outside the tokens.
- Dense but breathable: rows 36–44 px, more space between groups than inside them.
- Motion confirms an action and never loops.

## Colors
Warm graphite neutrals (hue 34) with one vermilion accent. All values are roles defined once in `src/app/globals.css`; components reference roles (`--page`, `--surface`, `--text`, `--accent`), never raw colours, so light, dark and system themes swap one variable set.

### Primary
- **Vermilion** (`hsl(9 70% 45%)`): the seal, focus ring, selection, and the single key figure on a screen. White text on it passes 4.5:1. As text on light surfaces use **Vermilion Text** (`hsl(9 72% 38%)`); selected tint is `hsl(9 60% 95%)` with edge `hsl(9 55% 88%)`.

### Neutral
- **Page** (`hsl(40 14% 95%)`) behind everything; **Surface** (`hsl(40 20% 98%)`) for cards, dialogs and fields; **Hover and hairline** (`hsl(38 12% 90%)`).
- **Control Edge** (`hsl(34 7% 54%)`): the outline that identifies a form control (3:1 on surface).
- **Ink** (`hsl(34 12% 10%)`) is primary text and the primary button; text roles are only `text` (ink), `text-2` (`hsl(34 8% 32%)`) and `text-3` (`hsl(34 7% 42%)`, ≥ 4.5:1).

### Status (always an icon plus a label)
- To do: `text-2` on `hsl(38 12% 90%)`, open circle. Doing: `hsl(212 60% 36%)` on `hsl(212 40% 93%)`, half circle. Blocked: `hsl(30 80% 30%)` on `hsl(38 85% 91%)`, octagon bar. Done: `hsl(150 45% 26%)` on `hsl(150 30% 91%)`, check circle.

### Account and event colours
- Six account hues assigned in order on connect (`--acc-1…6`): ink blue 212, pine 160, ochre 36, plum 330, teal 190, clay 18. Chips use a tint fill with ink from the same hue.
- Events and tasks carry Google's eleven colours (`--ev-1…11`), tuned per theme: tint ≥ 91 % lightness in light, ink ≤ 32 %; the reverse in dark.
- Work-sheet day kinds: Full = ink, Half = ink at 55 %, Leave = ochre, Holiday = pine, Off = neutral 300; each also has a text label.

### Dark theme
Same roles: page `hsl(34 10% 8%)`, surface `hsl(34 9% 12%)`, text `hsl(40 20% 94%)`, accent `hsl(9 75% 58%)`, accent text `hsl(9 85% 72%)`. The primary button inverts (light ink, dark label). Selected via Settings > Appearance (Light, Dark, System), stored on the user and mirrored in a cookie so the server renders without a flash.

### Named Rules
**The One Seal Rule.** Vermilion marks selection, the seal, focus and one key number per screen. It never fills a large area and never decorates.
**The Role Rule.** A component that names a colour instead of a role is a bug.

## Typography
**Geist** for the interface, **Geist Mono** for times, hours and counts. Sentence case everywhere, no tracked uppercase labels.

### Hierarchy
- **Title** (600, 24 px, 1.2): page title. **Section** (600, 16 px, 1.2): card and section titles.
- **Body** (400, 14 px, 1.5): measure ≤ 70 ch. **Label** (500, 12 px): field labels, sentence case, no tracking.
- **Figure** (Geist Mono 14 px): times, hours, counts. Every number is `tabular-nums`; hours read `7:45` with `7.8 h` secondary.
- Scale in px: 12 · 13 · 14 · 16 · 20 · 24 · 30. Weights 400, 500, 600 only.

## Layout
- Spacing scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Page header 64 px: title left, view controls right.
- Desktop (≥ 1024): 232 px sidebar (brand, Today, Tasks, Calendar, Work, accounts, archive, settings), fluid content up to 1440. Tablet: 64 px icon rail.
- Mobile (< 768): a floating icon-only tab bar, a 288 × 64 pill centred 28 px above the bottom edge plus the safe-area inset, surface at 72 % over `backdrop-blur-xl`, Shadow 3, no border; five 48 px tabs, the active one an ink circle. Every tab has `aria-label`, `title` and `aria-current`. Primary action ("New task") is a full-width button 16 px above the bar; content gets bar-height bottom padding. Dialogs become bottom sheets.
- Z layers: content 0, sticky 10, menu 30, dialog 40, popovers and toast 50.

## Elevation & Depth
Depth is a background step plus soft warm-tinted shadow, not borders. A card separates from the page by `surface` on `page` plus Shadow 1; in dark theme the step alone does it.

**Shadow Vocabulary**
- Shadow 1 `0 1px 2px hsl(34 20% 10% / .08)`: cards.
- Shadow 2 `0 6px 16px -4px hsl(34 20% 10% / .14)`: menus, a dragged card, the range selection bar.
- Shadow 3 `0 16px 40px -12px hsl(34 20% 10% / .22)`: dialogs, dropdown, date and time popovers, the floating tab bar.

### Named Rules
**The No-Card-Border Rule.** Cards have no borders. Hairlines remain only as dividers inside a card or between sidebar and content. Form controls keep their control-edge outline because it identifies the control.

## Shapes
Control 8, card 12, dialog 16, pill 999 (chips and the seal only). Inner radii shrink with padding. Round swatches in colour pickers; day cells in the date picker are circles.

## Components

### Buttons
Primary is ink with on-ink text; Secondary is surface with a control-edge outline; Ghost is text only; Danger appears only inside a confirm. 36 px high (44 on coarse pointers). Press: `scale(.97)`, 120 ms. Disabled: 45 % opacity.

### Fields and pickers
Label above (12/500), control 36 px, 8 radius, `control-edge` outline; focus is a 2 px vermilion ring, 2 px offset; errors in vermilion text with an icon below. All selection controls are custom, never native: **Dropdown** (listbox popover, keyboard and type-ahead, search when over 10 options), **DatePicker** (month grid popover, past dates allowed, `min` greys earlier days, week starts per Settings), **TimePicker** (type `9`, `930` or `09:30`, or pick a 15-minute slot; bad input reverts). Popovers open below or above the trigger, scale in from it (140 ms ease-out), follow scroll, close on outside press, and use Shadow 3 with a hairline ring. Moving an event's start moves its end by the same amount.

### Segmented control
For status, day kind and calendar view. A sliding indicator moves between options.

### Task card and board
Surface, no border, Shadow 1, radius 12, padding 12; title 14/500, due and account chip in text-3; priority is a glyph, not colour alone. Drag lifts to Shadow 2 with `scale(1.02)`. Columns have an icon, status name and mono count; body scrolls in `<Scroll>`; an empty column gives one line of guidance.

### Calendar
Event chips: month view 20 px high with tinted fill and hue ink; week view absolute blocks, min 20 px. Task chips use a dashed edge. A range selection tints cells with accent-tint and rings the two end dates in 2 px accent. The colour picker is a radiogroup of 12 round swatches (Default = account colour, then Google's 11) with a check on the selected one.

### Work ledger
Row: date (mono), weekday, kind label, office mark, start–end, break, hours (mono, right-aligned), mini bar on a fixed 0–12 h track. Hover uses neutral 200, selection accent-tint. Complete full and half days carry the **seal**: a 24 px frame with a 22 px vermilion ring and check, tilted −6°, stamping in when first saved (scale 1.4 → 1, 120 ms ease-out). The hours chart is hand-built SVG: ink bars for this month, neutral line for last month, today's bar vermilion, text-table fallback for screen readers. Leave type sits under the day-kind control; the Pay card shows salary, allowance, fixed and extra overtime, late-night, deduction and total, with travel in a separate table.

### Dialog and toast
Dialog: radius 16, Shadow 3, scrim at 40 %, enters `opacity 0→1, y 8→0, scale .98→1` in 200 ms, exits in 140 ms; focus trapped, Esc closes (an open popover takes the first Esc), first field focused. Toast: bottom-centre on desktop, above the bar on mobile, 4 s, `aria-live="polite"`.

### Login and landing
Login has one action, "Continue with Google", in Google's own light and dark treatments (48 px, 8 radius); from xl it splits 520 px sign-in and the landing MacBook preview, below xl it stacks (iPhone preview under md). Landing is left-aligned with no centred hero: headline 60/34 px at 600 and −0.03em, a MacBook Air preview that tilts flat on scroll, hairline-divided feature rows, no cards, and a plain "Get started" button to `/login`.

### Logo and icon
The mark is a seal ring with a check breaking out through a gap, 1.9 stroke, round caps, in vermilion; lockup is mark plus "My Task Manager" at 500 and −0.01em. App icon: the mark in white on a vermilion tile, corner radius 22.5 %. Files `src/app/icon.svg`, `favicon.ico`, `apple-icon.png` (regenerate with `node scripts/make-icons.mjs`). Icons are one stroke set, 16 px, 1.5 stroke, authored inline in `src/components/ui/Icon.tsx`.

## Motion
Easing `cubic-bezier(.23, 1, .32, 1)` out and `cubic-bezier(.77, 0, .175, 1)` in-out; durations 120 ms (press, hover), 200 ms (menus, dialogs, tabs), 280 ms (page and view switch); layout moves use a spring (`duration .35, bounce .12`). Animate `transform` and `opacity`, never `transition: all`; exits are shorter than enters; stagger 30–40 ms, max 8 items; no animation on keyboard-repeated actions. Under reduced motion keep opacity and drop movement. Moments, one each: page enter (fade + 8 px rise), board card reorder, calendar view switch (direction-aware), hours counter, seal stamp. On `pointerdown` a vermilion ring (35 %) expands to 56 px over 320 ms.

## Do's and Don'ts

### Do:
- **Do** reference colour roles (`--surface`, `--accent`) and the spacing, radius and shadow scales above.
- **Do** pair every status and day kind with an icon and a text label.
- **Do** put hours and times in Geist Mono with tabular figures, 24 h `HH:mm`, dates like `Fri 18 Dec`.
- **Do** use the custom Dropdown, DatePicker and TimePicker for any new selector.
- **Do** write empty states that say what goes here and offer the action; errors that state the problem and the fix.
- **Do** theme scrollbars with `<Scroll>` and keep native-scroll fallbacks styled.

### Don't:
- **Don't** add borders to cards, or shadows to anything that does not float.
- **Don't** use `<select>`, `type="date"` or `type="time"`.
- **Don't** use gradients, glow, emoji, exclamation marks, greeting headlines or tracked uppercase labels.
- **Don't** loop or bounce motion, or animate keyboard-driven repeats.
- **Don't** use the seal for anything but a saved work day.
- **Don't** introduce Japanese text, fonts or kanji motifs.
