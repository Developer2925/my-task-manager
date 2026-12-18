// Google Calendar's eleven event colours. Ids are what Google stores; the app retunes the look per theme (--ev-N in globals.css).
export const EVENT_COLORS = [
  { id: "1", name: "Lavender" },
  { id: "2", name: "Sage" },
  { id: "3", name: "Grape" },
  { id: "4", name: "Flamingo" },
  { id: "5", name: "Banana" },
  { id: "6", name: "Tangerine" },
  { id: "7", name: "Peacock" },
  { id: "8", name: "Graphite" },
  { id: "9", name: "Blueberry" },
  { id: "10", name: "Basil" },
  { id: "11", name: "Tomato" }
] as const;
export type EventColorId = (typeof EVENT_COLORS)[number]["id"];
export const EVENT_COLOR_IDS = EVENT_COLORS.map((c) => c.id) as unknown as [EventColorId, ...EventColorId[]];

/** Chip style for an event or task: its own colour when set, otherwise the account's default colour. */
export function chipStyle(colorId: string | null | undefined, accountColor: number): { background: string; color: string } {
  return colorId && EVENT_COLORS.some((c) => c.id === colorId)
    ? { background: `var(--ev-${colorId}t)`, color: `var(--ev-${colorId})` }
    : { background: `var(--acc-${accountColor}t)`, color: `var(--acc-${accountColor})` };
}
