import { z } from "zod";
import { alertsSchema } from "./alerts";
import { DATE_RE, MONTH_RE, TIME_RE } from "./dates";
import { EVENT_COLOR_IDS, HEX_RE } from "./palette";
import { MEETINGS } from "./eventProps";
import { REASON_IDS } from "./completion";
import { CATEGORY_IDS, EXPENSE_STATUS_IDS } from "./expenses";

const date = z.string().regex(DATE_RE);
const time = z.string().regex(TIME_RE);
const id = z.string().regex(/^[a-f0-9]{24}$/);
const money = z.number().min(0).max(100_000_000);

export const STATUSES = ["todo", "doing", "blocked", "done"] as const;
export const KINDS = ["full", "half", "leave", "holiday", "off"] as const;

const schedule = z.strictObject({
  accountId: id,
  calendarId: z.string().min(1).max(300),
  allDay: z.boolean(),
  start: z.string().min(8).max(40), // YYYY-MM-DD, or YYYY-MM-DDTHH:mm
  end: z.string().min(8).max(40), // all-day: exclusive end date (Google semantics)
  timeZone: z.string().max(64).optional(),
});

const taskShape = {
  title: z.string().trim().min(1).max(300),
  notes: z.string().max(5000),
  status: z.enum(STATUSES),
  priority: z.enum(["low", "normal", "high"]),
  due: date.nullable(),
  dueTime: time.nullable(),
  workDate: date.nullable(),
  labels: z.array(z.string().trim().min(1).max(30)).max(10),
  subtasks: z.array(z.strictObject({ id: z.string().min(1).max(40), title: z.string().trim().min(1).max(200), done: z.boolean() })).max(50),
  repeat: z.enum(["none", "daily", "weekdays", "weekly", "monthly"]),
  remindMin: z.number().int().min(0).max(10080).nullable(),
  schedule: schedule.nullable(),
  color: z.enum(EVENT_COLOR_IDS).nullable(),
  completion: z.number().int().min(0).max(100).nullable(),
  reason: z.enum(REASON_IDS).nullable(),
  reasonNote: z.string().max(300),
  order: z.number().finite(),
};

export const taskCreate = z.strictObject({ ...taskShape, title: taskShape.title }).partial().required({ title: true });
export const taskPatch = z.strictObject(taskShape).partial();

export const workPut = z.strictObject({
  kind: z.enum(KINDS),
  atOffice: z.boolean().default(false),
  commute: z.number().min(0).max(100_000).default(0),
  visits: z.array(z.strictObject({ id: z.string().min(1).max(40), place: z.string().trim().min(1).max(100), expense: z.number().min(0).max(1_000_000) })).max(10).default([]),
  // official = paid leave, unofficial = unpaid. kind "leave": whole day. kind "half": the other half.
  leaveType: z.enum(["official", "unofficial"]).nullish(),
  start: time.nullish(),
  end: time.nullish(),
  breakStart: time.nullish(),
  breakEnd: time.nullish(),
  note: z.string().max(500).default(""),
});

export const monthQ = z.string().regex(MONTH_RE);
export const dateQ = date;

const block = z.strictObject({ start: time.optional(), end: time.optional(), breakStart: time.optional(), breakEnd: time.optional() });
export const payPatch = z
  .strictObject({
    currency: z.string().regex(/^[A-Z]{3}$/),
    fixedSalary: money,
    fixedAllowance: money,
    fixedOvertime: money,
    fixedOvertimeHours: z.number().min(0).max(300),
    overtime: money,
    night: money,
    nightStart: time,
    nightEnd: time,
    unpaidDeduction: money,
    fixedCoversNight: z.boolean(),
    // Estimated payroll deductions (rates are percentages of pay).
    healthRate: z.number().min(0).max(30),
    pensionRate: z.number().min(0).max(30),
    employmentRate: z.number().min(0).max(10),
    residentTax: money,
    dependents: z.number().int().min(0).max(10),
    insuredBase: money,
  })
  .partial();

export const mePatch = z
  .strictObject({
    name: z.string().trim().max(80),
    primaryAccountId: id,
    settings: z
      .strictObject({
        targetDailyMin: z.number().int().min(30).max(1440),
        weekStart: z.union([z.literal(0), z.literal(1)]),
        timeZone: z.string().max(64).refine((z) => {
          if (z === "") return true; // follow the device
          try {
            Intl.DateTimeFormat(undefined, { timeZone: z });
            return true;
          } catch {
            return false;
          }
        }, "Unknown time zone"),
        theme: z.enum(["light", "dark", "system"]),
        fullDay: block,
        halfDay: block,
        pay: payPatch,
        commuteFare: z.number().min(0).max(50_000),
        places: z.array(z.strictObject({ id: z.string().min(1).max(40), name: z.string().trim().min(1).max(100), expense: z.number().min(0).max(1_000_000) })).max(30),
      })
      .partial(),
  })
  .partial();

export const accountPatch = z
  .strictObject({
    color: z.number().int().min(1).max(6),
    calendars: z.array(z.strictObject({ calId: z.string().max(300), selected: z.boolean() })).max(200),
  })
  .partial();

export const eventBody = z.strictObject({
  accountId: id,
  calendarId: z.string().min(1).max(300),
  title: z.string().trim().min(1).max(300),
  description: z.string().max(5000).optional(),
  location: z.string().max(300).optional(),
  allDay: z.boolean(),
  start: z.string().min(8).max(40),
  end: z.string().min(8).max(40),
  timeZone: z.string().max(64).optional(),
  // one of Google's eleven ids, or a custom "#rrggbb" (kept in an extended property, see google.ts)
  colorId: z.union([z.enum(EVENT_COLOR_IDS), z.string().regex(HEX_RE)]).nullable().optional(),
  // meeting kind and link (Teams / Zoom only), and which times are unknown; all kept in private event properties
  meeting: z.enum(MEETINGS).nullable().optional(),
  meetingUrl: z.string().max(500).regex(/^https:\/\/\S+$/).nullable().optional(),
  meetingId: z.string().trim().max(64).nullable().optional(),
  meetingPass: z.string().trim().max(64).nullable().optional(),
  timeUnset: z.enum(["all", "end"]).nullable().optional(),
  hostOther: z.boolean().nullable().optional(), // Meet only: someone else hosts
  cancelled: z.boolean().nullable().optional(),
  done: z.boolean().nullable().optional(), // marked as done; kept in a private event property
  alerts: alertsSchema.optional(), // [] turns alerts off; left out keeps them. Stored in our database, not in Google. // kept in a private event property
});
export const eventPatch = eventBody.omit({ accountId: true, calendarId: true }).partial();

const expenseShape = {
  date,
  title: z.string().trim().min(1).max(120),
  amount: z.number().finite().min(0).max(10_000_000),
  category: z.enum(CATEGORY_IDS),
  status: z.enum(EXPENSE_STATUS_IDS),
  note: z.string().max(300).default(""),
};
export const expenseBody = z.strictObject(expenseShape);
export const expensePatch = z.strictObject(expenseShape).partial();

/** Delete chosen notifications. Ids only: there is no "delete everything" shortcut. */
export const notificationsDelete = z.strictObject({ ids: z.array(z.string().max(40)).min(1).max(100) });
