import { Schema, model, models, type Model, type SchemaDefinition, type SchemaOptions, type Types } from "mongoose";
import type { ReasonId } from "../completion";

const oid = Schema.Types.ObjectId;
// Typed as a loose definition: mongoose 9 literal inference on these nested schemas exhausts the type checker.
const mk = (def: SchemaDefinition, opts?: SchemaOptions): Schema => new Schema(def, opts);

const timeBlock = mk(
  { start: String, end: String, breakStart: String, breakEnd: String },
  { _id: false },
);

const userSchema = mk(
  {
    name: { type: String, default: "" },
    primaryAccountId: { type: oid, default: null },
    settings: {
      targetDailyMin: { type: Number, default: 480 },
      weekStart: { type: Number, default: 1 }, // 0 Sun, 1 Mon
      timeZone: { type: String, default: "" }, // "" = follow the device
      theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
      fullDay: { type: timeBlock, default: () => ({ start: "09:00", end: "18:00", breakStart: "12:00", breakEnd: "13:00" }) },
      halfDay: { type: timeBlock, default: () => ({ start: "09:00", end: "13:00" }) },
      // Salary structure, typed in by the user. 0 = not set.
      pay: {
        currency: { type: String, default: "JPY" },
        fixedSalary: { type: Number, default: 0 },
        fixedAllowance: { type: Number, default: 0 },
        fixedOvertime: { type: Number, default: 0 },
        fixedOvertimeHours: { type: Number, default: 20 },
        overtime: { type: Number, default: 0 },
        night: { type: Number, default: 0 },
        nightStart: { type: String, default: "22:00" },
        nightEnd: { type: String, default: "05:00" },
        unpaidDeduction: { type: Number, default: 0 },
        fixedCoversNight: { type: Boolean, default: true },
        // Estimated payroll deductions: employee share of insurance (% of pay), resident tax per month.
        healthRate: { type: Number, default: 5 },
        pensionRate: { type: Number, default: 9.15 },
        employmentRate: { type: Number, default: 0.5 },
        residentTax: { type: Number, default: 0 },
        dependents: { type: Number, default: 0 },
        insuredBase: { type: Number, default: 0 }, // standard monthly remuneration, 0 = follow pay
      },
      // Saved places with a usual one-way-or-return travel expense, to add to a day in one tap.
      places: { type: [mk({ id: String, name: String, expense: Number }, { _id: false })], default: [] },
      // One-way fare to the regular office; a day on the office gets twice this as its commute.
      commuteFare: { type: Number, default: 210 },
    },
  },
  { timestamps: true },
);

const accountSchema = mk(
  {
    userId: { type: oid, required: true, index: true },
    googleSub: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    name: { type: String, default: "" },
    picture: { type: String, default: "" },
    color: { type: Number, default: 1 }, // 1..6, see DESIGN.md
    isDev: { type: Boolean, default: false },
    refreshTokenEnc: { type: String, required: true },
    accessTokenEnc: String,
    accessExpiresAt: Date,
    needsReauth: { type: Boolean, default: false },
    calendars: [
      mk(
        {
          calId: String,
          summary: String,
          color: String,
          selected: { type: Boolean, default: false },
          accessRole: String,
          primary: { type: Boolean, default: false },
        },
        { _id: false },
      ),
    ],
  },
  { timestamps: true },
);

const taskSchema = mk(
  {
    userId: { type: oid, required: true },
    title: { type: String, required: true, maxlength: 300 },
    notes: { type: String, default: "", maxlength: 5000 },
    status: { type: String, enum: ["todo", "doing", "blocked", "done"], default: "todo" },
    priority: { type: String, enum: ["low", "normal", "high"], default: "normal" },
    due: String,
    dueTime: String,
    workDate: String,
    labels: { type: [String], default: [] },
    subtasks: {
      type: [mk({ id: String, title: String, done: Boolean }, { _id: false })],
      default: [],
    },
    repeat: { type: String, enum: ["none", "daily", "weekdays", "weekly", "monthly"], default: "none" },
    remindMin: Number,
    color: { type: String, default: null },
    completion: { type: Number, min: 0, max: 100, default: null },
    reason: { type: String, enum: ["info", "time", "blocked", "approval", "priority", "other"], default: null },
    reasonNote: { type: String, default: "", maxlength: 300 },
    order: { type: Number, default: 0 },
    schedule: mk(
      {
        accountId: oid,
        calendarId: String,
        eventId: String,
        allDay: Boolean,
        start: String,
        end: String,
        timeZone: String,
      },
      { _id: false },
    ),
    doneAt: Date,
    archivedAt: Date,
  },
  { timestamps: true },
);
taskSchema.index({ userId: 1, status: 1, archivedAt: 1, order: 1 });
taskSchema.index({ userId: 1, workDate: 1 });

const workDaySchema = mk(
  {
    userId: { type: oid, required: true },
    date: { type: String, required: true },
    kind: { type: String, enum: ["full", "half", "leave", "holiday", "off"], required: true },
    atOffice: { type: Boolean, default: false },
    leaveType: { type: String, enum: ["official", "unofficial", null], default: null },
    // Every office or place visited that day, with its travel expense.
    visits: { type: [mk({ id: String, place: String, expense: Number }, { _id: false })], default: [] },
    // Round-trip fare of the regular commute to the usual office. 0 on days not at the office.
    commute: { type: Number, default: 0 },
    start: String,
    end: String,
    breakStart: String,
    breakEnd: String,
    note: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);
workDaySchema.index({ userId: 1, date: 1 }, { unique: true });

// Out-of-pocket expenses the company pays back. Amounts are in the user's pay currency (JPY by default).
const expenseSchema = mk(
  {
    userId: { type: oid, required: true, index: true },
    date: { type: String, required: true },
    title: { type: String, required: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, enum: ["transport", "meals", "supplies", "lodging", "other"], default: "other" },
    status: { type: String, enum: ["claim", "submitted", "reimbursed"], default: "claim" },
    note: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true },
);
expenseSchema.index({ userId: 1, date: 1 });

type Block = { start?: string; end?: string; breakStart?: string; breakEnd?: string };
export interface IUser {
  _id: Types.ObjectId;
  name: string;
  primaryAccountId: Types.ObjectId | null;
  settings: {
    targetDailyMin: number;
    weekStart: 0 | 1;
    timeZone: string;
    theme: "light" | "dark" | "system";
    fullDay: Block;
    halfDay: Block;
    pay: {
      currency: string; fixedSalary: number; fixedAllowance: number; fixedOvertime: number; fixedOvertimeHours: number; overtime: number;
      night: number; nightStart: string; nightEnd: string; unpaidDeduction: number; fixedCoversNight: boolean;
      healthRate: number; pensionRate: number; employmentRate: number; residentTax: number; dependents: number; insuredBase: number;
    };
    places: { id: string; name: string; expense: number }[];
  };
}
export interface ICalendar {
  calId: string;
  summary: string;
  color?: string;
  selected: boolean;
  accessRole: string;
  primary: boolean;
}
export interface IAccount {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  googleSub: string;
  email: string;
  name: string;
  picture: string;
  color: number;
  isDev: boolean;
  refreshTokenEnc: string;
  accessTokenEnc?: string;
  accessExpiresAt?: Date;
  needsReauth: boolean;
  calendars: ICalendar[];
}
export interface ISchedule {
  accountId: Types.ObjectId;
  calendarId: string;
  eventId?: string;
  allDay: boolean;
  start: string;
  end: string;
  timeZone?: string;
}
export interface ITask {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  notes: string;
  status: "todo" | "doing" | "blocked" | "done";
  priority: "low" | "normal" | "high";
  due?: string | null;
  dueTime?: string | null;
  workDate?: string | null;
  labels: string[];
  subtasks: { id: string; title: string; done: boolean }[];
  repeat: "none" | "daily" | "weekdays" | "weekly" | "monthly";
  remindMin?: number | null;
  color?: string | null;
  completion?: number | null;
  reason?: ReasonId | null;
  reasonNote?: string;
  order: number;
  schedule?: ISchedule | null;
  doneAt?: Date | null;
  archivedAt?: Date | null;
}
export interface IExpense {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  date: string;
  title: string;
  amount: number;
  category: "transport" | "meals" | "supplies" | "lodging" | "other";
  status: "claim" | "submitted" | "reimbursed";
  note: string;
}
export interface IWorkDay {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  date: string;
  kind: "full" | "half" | "leave" | "holiday" | "off";
  atOffice: boolean;
  leaveType?: "official" | "unofficial" | null;
  visits: { id: string; place: string; expense: number }[];
  commute: number;
  start?: string | null;
  end?: string | null;
  breakStart?: string | null;
  breakEnd?: string | null;
  note: string;
}

// A scheduled alert: one row per (event, offset, channel). Holds only what is needed to deliver it; the event itself stays in Google.
const alertSchema = mk({
  userId: { type: oid, required: true },
  accountId: { type: oid, required: true },
  eventKey: { type: String, required: true }, // accountId|calendarId|eventId
  eventTitle: { type: String, default: "", maxlength: 300 },
  eventStart: { type: String, required: true }, // as Google gave it
  allDay: { type: Boolean, default: false },
  minutes: { type: Number, required: true },
  channel: { type: String, enum: ["app", "email"], required: true },
  fireAt: { type: Date, required: true },
  sentAt: Date,
  attempts: { type: Number, default: 0 },
  purgeAt: { type: Date, required: true }, // removed a week after the event
});
alertSchema.index({ userId: 1, eventKey: 1, minutes: 1, channel: 1 }, { unique: true });
alertSchema.index({ sentAt: 1, fireAt: 1 });
alertSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

const notificationSchema = mk({
  userId: { type: oid, required: true },
  title: { type: String, default: "", maxlength: 300 },
  body: { type: String, default: "", maxlength: 300 },
  readAt: Date,
  createdAt: { type: Date, default: () => new Date() },
});
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 3600 });

const pushSubSchemaDef = mk(
  {
    userId: { type: oid, required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
    userAgent: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: true },
);

export interface IAlert {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  accountId: Types.ObjectId;
  eventKey: string;
  eventTitle: string;
  eventStart: string;
  allDay: boolean;
  minutes: number;
  channel: "app" | "email";
  fireAt: Date;
  sentAt?: Date | null;
  attempts: number;
  purgeAt: Date;
}
export interface INotification {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  body: string;
  readAt?: Date | null;
  createdAt: Date;
}
export interface IPushSub {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
}

const get = <T>(name: string, schema: Schema): Model<T> => (models[name] as Model<T>) ?? model<T>(name, schema);

export const User = get<IUser>("User", userSchema);
export const Account = get<IAccount>("Account", accountSchema);
export const Task = get<ITask>("Task", taskSchema);
export const WorkDay = get<IWorkDay>("WorkDay", workDaySchema);
export const Expense = get<IExpense>("Expense", expenseSchema);
export const Alert = get<IAlert>("Alert", alertSchema);
export const Notification = get<INotification>("Notification", notificationSchema);
export const PushSub = get<IPushSub>("PushSub", pushSubSchemaDef);
