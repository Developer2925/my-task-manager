import { addDays } from "date-fns";
import { ymd } from "./dates";
import type { Priority } from "./types";

export interface Quick {
  title: string;
  labels: string[];
  priority: Priority;
  due: string | null;
  dueTime: string | null;
}

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** "Pay rent #home !high 17:30 tomorrow" -> title, labels, priority, due, dueTime. */
export function parseQuick(input: string, today: Date): Quick {
  let s = ` ${input} `;
  const labels = [...s.matchAll(/\s#([\w-]{1,30})(?=\s)/g)].map((m) => m[1].toLowerCase());
  s = s.replace(/\s#[\w-]{1,30}(?=\s)/g, " ");
  let priority: Priority = "normal";
  const p = s.match(/\s!(high|low|normal)(?=\s)/i);
  if (p) {
    priority = p[1].toLowerCase() as Priority;
    s = s.replace(p[0], " ");
  }
  let dueTime: string | null = null;
  const t = s.match(/\s([01]?\d|2[0-3]):([0-5]\d)(?=\s)/);
  if (t) {
    dueTime = `${t[1].padStart(2, "0")}:${t[2]}`;
    s = s.replace(t[0], " ");
  }
  let due: string | null = null;
  const d = s.match(/\s(today|tomorrow|mon|tue|wed|thu|fri|sat|sun)(?=\s)/i);
  if (d) {
    const w = d[1].toLowerCase();
    if (w === "today") due = ymd(today);
    else if (w === "tomorrow") due = ymd(addDays(today, 1));
    else {
      const diff = (DAYS.indexOf(w) - today.getDay() + 7) % 7 || 7;
      due = ymd(addDays(today, diff));
    }
    s = s.replace(d[0], " ");
  }
  if (due === null && dueTime) due = ymd(today);
  return { title: s.replace(/\s+/g, " ").trim(), labels: [...new Set(labels)], priority, due, dueTime };
}

/** Pages that carry the floating quick add button. */
export const hasQuickAdd = (path: string): boolean => ["/today", "/tasks", "/calendar", "/work"].some((p) => path === p || path.startsWith(`${p}/`));
