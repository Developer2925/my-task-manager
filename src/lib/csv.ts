/** CSV cell with formula-injection guard (=,+,-,@ and tab/CR prefixes get a leading quote). */
export function cell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const toCsv = (head: string[], rows: unknown[][]): string =>
  [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
