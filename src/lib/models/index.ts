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
      },
      // Saved places with a usual one-way-or-return travel expense, to add to a day in one tap.
      places: { type: [mk({ id: String, name: String, expense: Number }, { _id: false })], default: [] },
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
    start: String,
    end: String,
    breakStart: String,
    breakEnd: String,
    note: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);
workDaySchema.index({ userId: 1, date: 1 }, { unique: true });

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
export interface IWorkDay {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  date: string;
  kind: "full" | "half" | "leave" | "holiday" | "off";
  atOffice: boolean;
  leaveType?: "official" | "unofficial" | null;
  visits: { id: string; place: string; expense: number }[];
  start?: string | null;
  end?: string | null;
  breakStart?: string | null;
  breakEnd?: string | null;
  note: string;
}

const get = <T>(name: string, schema: Schema): Model<T> => (models[name] as Model<T>) ?? model<T>(name, schema);

export const User = get<IUser>("User", userSchema);
export const Account = get<IAccount>("Account", accountSchema);
export const Task = get<ITask>("Task", taskSchema);
export const WorkDay = get<IWorkDay>("WorkDay", workDaySchema);
