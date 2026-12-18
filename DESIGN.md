# DESIGN

Register: product (Operate). World: desk ledger and planner. Character: calm, exact, a little warm.
Signature: the red **hanko** seal on completed work days.

## 1. Principles
1. Chrome is quiet. Neutral tinted-paper surfaces, hairlines, one accent.
2. Richness lives in content: account colours, status marks, the hours chart, the seal.
3. Everything on one scale. No value outside the tokens below.
4. Dense but breathable. Rows 36–44 px, groups separated by more space than their insides.
5. Motion confirms. It never loops.

## 2. Colour (HSL, defined once in `globals.css`)

### Neutral ramp (warm graphite, hue 34)
| Token | Value | Use |
|-------|-------|-----|
| `--n-50` | `40 20% 98%` | raised surface (cards, dialogs) |
| `--n-100` | `40 14% 95%` | page background |
| `--n-200` | `38 12% 90%` | hairline, row divider, hover fill |
| `--n-300` | `36 10% 82%` | decorative border |
| `--n-400` | `34 7% 54%` | **control edge** (3:1 on `n-50`) |
| `--n-500` | `34 7% 42%` | tertiary text (≥ 4.5:1) |
| `--n-600` | `34 8% 32%` | secondary text |
| `--n-700` | `34 9% 22%` | strong secondary |
| `--n-800` | `34 10% 15%` | hover on ink |
| `--n-900` | `34 12% 10%` | primary text, ink buttons |

Three text roles only: `--text` (n-900), `--text-2` (n-600), `--text-3` (n-500).

### Accent: vermilion (seal red)
| Token | Value | Use |
|-------|-------|-----|
| `--a-100` | `9 60% 95%` | selected tint |
| `--a-200` | `9 55% 88%` | selected border tint |
| `--a-500` | `9 70% 45%` | seal, focus ring, key figure (white text ≥ 4.5:1 on it) |
| `--a-600` | `9 72% 38%` | accent text on light, hover |

The primary button is **ink** (n-900 with n-50 text). Accent marks selection, the seal, the focus ring and the single key number per screen.

### Status (always paired with an icon and label)
| Status | Ink | Tint | Icon |
|--------|-----|------|------|
| To do | `--n-600` | `--n-200` | open circle |
| Doing | `212 60% 36%` | `212 40% 93%` | half-filled circle |
| Blocked | `30 80% 30%` | `38 85% 91%` | octagon bar |
| Done | `150 45% 26%` | `150 30% 91%` | check circle |

### Account colours (events and chips)
`212 55% 42%` ink blue · `160 40% 32%` pine · `36 70% 38%` ochre · `330 35% 42%` plum · `190 45% 32%` teal · `18 50% 42%` clay. Assigned in order on connect, editable. Event chips use a 12 % tint fill with ink text from the same hue at lightness ≤ 30 %.

### Day kinds (work sheet)
Full = ink. Half = ink at 55 %. Leave = ochre. Holiday = pine. Off = n-300. Each also has a text label.

### Dark theme
Same roles, different values. Components only reference roles (`--page`, `--surface`, `--text`...), so switching theme swaps one set of variables. In Figma the `Color` collection has modes **Light** and **Dark**.

| Role | Dark value (HSL) |
|------|------------------|
| `page` | `34 10% 8%` |
| `surface` | `34 9% 12%` |
| `hover` | `34 8% 18%` |
| `hairline` | `34 8% 20%` |
| `border` | `34 7% 26%` |
| `control-edge` | `34 6% 48%` (≥ 3:1 on surface) |
| `text` | `40 20% 94%` |
| `text-2` | `36 10% 74%` |
| `text-3` | `34 7% 62%` (≥ 4.5:1 on surface) |
| `ink` / `on-ink` | `40 20% 94%` / `34 12% 10%` (primary button inverts) |
| `accent` / `accent-text` | `9 75% 58%` / `9 85% 72%` |
| `accent-tint` / `accent-tint-edge` | `9 35% 20%` / `9 35% 28%` |

Status and account colours lighten: ink at 66–72 % lightness, tint at 18–20 %. Account base `62 %`, tint `20 %`, ink `78 %`.

Theme switch lives in **Settings > Appearance**: Light, Dark, System (default System). Stored on the user and mirrored in a cookie so the server renders the right theme with no flash. Theme change cross-fades `background-color` and `color` over 200 ms and is skipped under reduced motion.

## 3. Type
- **Geist** (UI) + **Geist Mono** (times, hours, counts). English only: no Japanese text, fonts or kanji motifs anywhere.
- Scale (px): 12 · 13 · 14 · 16 · 20 · 24 · 30. Body 14. Page title 24/600. Section title 16/600. Label 12/500 sentence case, no tracking.
- Weights: 400, 500, 600 only.
- Numbers: `font-variant-numeric: tabular-nums` everywhere. Hours in Geist Mono.
- Line height: 1.5 body, 1.2 titles. Measure ≤ 70 ch.

## 4. Space, radius, depth
- Spacing: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64.
- Radius: control 8 · card 12 · dialog 16 · pill 999 (chips and the seal only).
- Shadow (neutral, warm-tinted `hsla(34 20% 10% / a)`): `--sh-1: 0 1px 2px a.08`, `--sh-2: 0 6px 16px -4px a.14`, `--sh-3: 0 16px 40px -12px a.22` (dialogs).
- **Cards have no borders.** A card separates from the page by a background step (`surface` on `page`) plus Shadow 1. In dark theme the step alone does the work. Hairlines remain only as dividers inside a card or between sidebar and content. Form controls keep their `control-edge` outline (it identifies the control, 3:1). Shadow 2 and 3 are for things that float (menus, dialogs, a dragged card). The floating mobile tab bar uses Shadow 3 plus a backdrop blur (Figma style `Glass/tab bar`).
- Z layers: content 0, sticky 10, menu 30, dialog 40, toast 50.

## 5. Layout
- Desktop (≥ 1024): 232 px sidebar, fluid content, max 1440. Sidebar: brand, nav (Today, Tasks, Calendar, Work), account switcher, archive, settings.
- Tablet: sidebar collapses to a 64 px icon rail.
- Mobile (< 768): **floating tab bar with backdrop blur**, icons only, no labels. A pill (radius pill, 288 × 64 px, 8 px padding), centred, floating 28 px above the bottom edge plus the safe-area inset. Fill is `surface` at 72 % opacity over `backdrop-filter: blur(24px)` (Tailwind `backdrop-blur-xl`), no border, soft Shadow 3. Falls back to solid `surface` where `backdrop-filter` is unsupported or `prefers-reduced-transparency` is set. Five 48 px tabs (Today, Tasks, Calendar, Work, Settings) with 8 px gaps. Active tab is an `ink` circle with an `on-ink` icon; inactive icons use `text-2`. Because there are no labels, every tab has `aria-label` and `title`, and the current one has `aria-current="page"`. The primary action ("New task") is a full-width button 16 px above the bar, in the thumb zone. Content gets bottom padding (bar height + inset + 16) so nothing hides behind the bar. Dialogs become bottom sheets.
- Page header: title left, view controls right, 64 px tall.

## 6. Components

### Button
Primary (ink), Secondary (n-50 fill, n-400 edge), Ghost (text only), Danger (only inside confirm). Height 36 (44 on coarse pointers). Press: `scale(.97)` 120 ms. Disabled: 45 % opacity, no pointer.

### Field
Label above, 12/500. Input 36 px high, edge `n-400`, radius 8. Focus: 2 px `a-500` ring with 2 px offset. Error text below in `a-600` with an icon.

### Segmented control
Used for status, day kind, calendar view. A sliding indicator (`layoutId`) moves between options.

### Task card
n-50 fill, no border, Shadow 1, radius 12, padding 12. Title 14/500, due and account chip in text-3. Priority shown as a small bar glyph, not a colour alone. Drag lifts to `--sh-2` with `scale(1.02)`.

### Board column
Header: icon, status name, count (mono). Body scrolls inside `<Scroll>`. Empty column shows one line of guidance.

### Event chip
Month view: 20 px high, tinted fill, account-hue ink. Week view: absolute block with title and time, min height 20 px. Task chips use a dashed edge to differ from events.

### Work ledger row
Date (mono) · weekday · kind label · office mark · start–end · break · hours (mono, right-aligned) · mini bar (hours on a fixed 0–12 h track). Hovered and selected rows use `n-200` and `a-100`. Completed full or half days carry the **seal**.

### The seal (signature)
A 24 px frame holding a 22 px `accent` ring (1.5 px) with a check mark in `accent`, tilted −6°. When a day is first saved as Full or Half it stamps in: scale 1.4 → 1 with a 120 ms ease-out and a faint opacity step. Used only on the ledger and the day panel header.

### Chart (hours)
Hand-built SVG. Bars = this month by day (ink). Line = last month's cumulative or daily (n-400). Today's bar uses `a-500`. Grid `n-200`, labels `n-500` mono. Each bar has a hover value and a text table fallback (`<table class="sr-only">`).

### Login
One action: "Continue with Google". From xl up the screen splits 520 px sign-in / the landing MacBook (same interactive preview, no outer card, scaled to fit); below xl the page stacks: brand, headline, button, then the same preview in its device (iPhone below md, MacBook from md); mobile stacks brand, headline, and the button in the bottom third. The button uses Google's own light and dark treatment (white `#FFFFFF` with `#747775` edge and `#1F1F1F` label; dark `#131314` with `#8E918F` edge and `#E3E3E3` label), 48 px tall, 8 radius, G mark at 20 px. Display type 36/112 % desktop, 30 mobile. Copy states that calendar changes are saved to Google Calendar. Errors (cancelled, denied) show as one line under the button.

### Work: leave type, visits, pay
Leave selector (None / Official / Unofficial) sits under the day-kind segmented control for half days; full leave shows Official / Unofficial only. Official leave auto-fills hours (8:00 full, 4:00 half). "Places visited today" lists visit rows (place + expense), saved-place chips, and a travel subtotal. The Pay card lists fixed salary, fixed allowance, fixed overtime (hours used of 20:00), overtime beyond fixed, late-night overtime beyond fixed, unofficial leave deduction, and total; travel is a separate table and not part of pay. Settings holds Pay (currency, salary, allowance, fixed overtime amount and hours, wages, late-night window, deduction, toggle) and Places (name + usual expense).
### Calendar range and colour
Range cells tint `accent-tint`; the two end dates get a 2px accent ring. A selection bar (surface, Shadow 2, no border) sits above the grid: dates + day count left, New event (primary), New task, Clear right. Colour picker: radiogroup of 12 round swatches (Default = account colour, then Google's 11); selected swatch shows a check. Swatch values are `--ev-N`, tuned per theme.

### Landing
Left-aligned, no centred hero. Headline 60/34 px, weight 600, tracking -0.03em. The preview window (surface, Shadow 3, radius 16, no border) follows the hero on the same grid, 1120 wide at most. Window bar: segmented Tasks / Calendar / Work on the left, "Interactive. Click anything, nothing is saved" with an accent dot on the right. Features: a title column (380) and four hairline-divided rows, no cards. Closing band uses the hover surface, radius 16. Figma: sections `Landing / Desktop` and `Landing / Mobile`.
The nav is full viewport width (content on the 1440 grid), blurred surface once scrolled, no border or shadow. The preview sits inside a MacBook Air 13 in (1240 x 741) from md up: dark lid 1120 x 721 (top radius 24, camera dot), a 16:10 screen 1080 x 675 with radius 16, and a flared silver deck 20 px high, 1240 wide at the front and 1160 at the hinge, so it runs wider than the lid as seen from above. The whole laptop is drawn at that size and scaled to the column width (never up). The screen shows the real app laid out at 1500 x 860 and scaled .72: window bar 56, then sidebar 232 plus main (Work sheet by default: month stats, hours chart against last month, ledger, day panel). The hero CTA is a plain "Get started" button to /login; the Google button lives on the login screen only. Below md the device is an iPhone instead: 335 wide, 10 px dark bezel, radius 46, Dynamic Island, status bar (9:41), home indicator. The screen is 560 high and scrolls inside with no visible scrollbar, so the demo keeps its real size.
Scroll motion (ease-out `cubic-bezier(.23,1,.32,1)`, all off or flat under reduced motion): accent progress line on top; header turns into blurred glass after 8 px; hero staggers in on load (70 ms steps); the laptop tilts from 22° to flat, scales .94 to 1 and rises 40 px as it enters; feature rows and the closing band fade up once; the features title sticks on lg.


### Logo and icon
Mark: a seal ring (radius 8 on a 24 grid) with a check that breaks out of it through a gap in the ring. Stroke 1.9, round caps, `currentColor`, drawn in the accent (vermilion, `#C33B22` light, `#E45C43` dark). Lockup: mark + "My Task Manager", weight 500, tracking -0.01em, mark height equal to the cap-to-descender span. App icon and favicon: the same mark in white on a vermilion tile, corner radius 22.5%, stroke 2.3 (2.8 under 17 px). Files: `src/app/icon.svg`, `favicon.ico` (16, 32, 48), `apple-icon.png` (180); `node scripts/make-icons.mjs` regenerates the last two from the SVG. The stamp (`Seal`) stays as the "day saved" signature, the mark is the brand. Figma: Foundations, section `Brand / Logo and icon`.

### Dialog
Radius 16, `--sh-3`, scrim `n-900 @ 40 %`. Enters with `opacity 0→1`, `y 8→0`, `scale .98→1`, 200 ms ease-out. Exit 140 ms. Focus trapped, Esc closes, first field focused.

### Toast
Bottom-centre desktop, above nav on mobile. Auto-dismiss 4 s. `aria-live="polite"`.

## 7. Browser surfaces
- Selection: `a-200` background, `n-900` text. Caret: `a-500`.
- **Scrollbars:** `<Scroll>` component draws its own overlay track and thumb (6 px, grows to 10 px on hover or drag, fades after 900 ms idle). A global CSS fallback styles `::-webkit-scrollbar` and `scrollbar-color` for textareas and native regions.
- **Click effects:** on `pointerdown`, a ring expands from 0 to 56 px at the pointer while fading (320 ms, `a-500` at 35 %). Controls also press-scale.

## 8. Motion tokens
| Token | Value |
|-------|-------|
| `--ease-out` | `cubic-bezier(.23, 1, .32, 1)` |
| `--ease-in-out` | `cubic-bezier(.77, 0, .175, 1)` |
| `--t-fast` | 120 ms (press, hover) |
| `--t-base` | 200 ms (menus, dialogs, tabs) |
| `--t-slow` | 280 ms (page, view switch) |
| Spring | `{ type: "spring", duration: .35, bounce: .12 }` for layout moves |

Rules: no `transition: all`. Animate `transform` and `opacity`. Exit shorter than enter. Stagger 30–40 ms, capped at 8 items. Never animate on keyboard-driven repeated actions (arrow navigation, shortcuts). Reduced motion: keep opacity, drop movement.

Motion moments, one each: page enter (fade + 8 px rise), board card reorder (layout spring), calendar view switch (direction-aware slide), hours counter (rolling digits), seal stamp.

## 9. Content style
- Sentence case. No trailing periods on labels. No exclamation marks. No emoji.
- Controls name their action: "Save day", "Add task", "Move to Done".
- Empty states say what goes here and offer the action: "No tasks yet. Add your first task."
- Errors say the problem and the fix: "Couldn't reach Google. Check your connection and try again."
- Times 24 h `HH:mm`. Dates `Fri 18 Dec`. Hours `7:45` with `7.8 h` as secondary.

## 10. Icons
Lucide-style stroke icons, 16 px, 1.5 stroke, drawn inline as authored SVG in `components/ui/icons.tsx`. One set only.
