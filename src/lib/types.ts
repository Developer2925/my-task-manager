// Shapes the browser receives from /api. Kept free of server imports.
import type { DayKind, LeaveType, PayCfg } from "./hours";
import type { ReasonId } from "./completion";

export type Status = "todo" | "doing" | "blocked" | "done";
export type Priority = "low" | "normal" | "high";
export type Repeat = "none" | "daily" | "weekdays" | "weekly" | "monthly";
export type Theme = "light" | "dark" | "system";

export interface CalendarView {
  calId: string;
  summary: string;
  color?: string;
  selected: boolean;
  accessRole: string;
  primary: boolean;
}
export interface AccountView {
  id: string;
  email: string;
  name: string;
  picture: string;
  color: number;
  isDev: boolean;
  needsReauth: boolean;
  calendars: CalendarView[];
}
export interface Block {
  start?: string;
  end?: string;
  breakStart?: string;
  breakEnd?: string;
}
export interface Settings {
  targetDailyMin: number;
  weekStart: 0 | 1;
  timeZone: string;
  theme: Theme;
  fullDay: Block;
  halfDay: Block;
  pay?: Partial<PayCfg>;
  places?: { id: string; name: string; expense: number }[];
  commuteFare?: number;
}
export interface Me {
  id: string;
  name: string;
  primaryAccountId: string | null;
  settings: Settings;
  accounts: AccountView[];
}
export interface Schedule {
  accountId: string;
  calendarId: string;
  eventId?: string;
  allDay: boolean;
  start: string;
  end: string;
  timeZone?: string;
}
export interface TaskView {
  _id: string;
  title: string;
  notes: string;
  status: Status;
  priority: Priority;
  due?: string | null;
  dueTime?: string | null;
  workDate?: string | null;
  labels: string[];
  subtasks: { id: string; title: string; done: boolean }[];
  repeat: Repeat;
  remindMin?: number | null;
  order: number;
  schedule?: Schedule | null;
  color?: string | null;
  completion?: number | null;
  reason?: ReasonId | null;
  reasonNote?: string;
}
export interface ExpenseView {
  _id: string;
  date: string;
  title: string;
  amount: number;
  category: "transport" | "meals" | "supplies" | "lodging" | "other";
  status: "claim" | "submitted" | "reimbursed";
  note: string;
}
export interface WorkDayView {
  date: string;
  kind: DayKind;
  leaveType?: LeaveType | null;
  atOffice: boolean;
  visits: { id: string; place: string; expense: number }[];
  commute: number;
  start: string | null;
  end: string | null;
  breakStart: string | null;
  breakEnd: string | null;
  note: string;
}
export interface EventView {
  id: string;
  accountId: string;
  calendarId: string;
  title: string;
  description: string;
  location: string;
  allDay: boolean;
  start: string;
  end: string;
  link?: string;
  colorId?: string;
  meeting?: import("./eventProps").Meeting;
  meetingUrl?: string;
  meetingId?: string;
  meetingPass?: string;
  timeUnset?: import("./eventProps").TimeUnset;
  cancelled?: boolean;
  done?: boolean;
  alerts?: import("./alerts").AlertCfg[];
  hostOther?: boolean;
}

export interface NotificationView { id: string; title: string; body: string; createdAt: string; read: boolean }
