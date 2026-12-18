"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, Textarea, Toggle } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useMe } from "@/lib/client/api";
import { addDays, endAfterStartDate, endAfterStartTime, todayIn, uid, zoneOf } from "@/lib/client/util";
import { CompletionFields, doneBody, doneError, doneOf, type Done } from "./Completion";
import { NEED_REASON } from "@/lib/completion";
import type { Me, Priority, Repeat, Status, TaskView } from "@/lib/types";

export const STATUS_LABEL: Record<Status, string> = { todo: "To do", doing: "Doing", blocked: "Blocked", done: "Done" };
const writable = (r: string) => r === "owner" || r === "writer";

interface Draft {
  title: string; notes: string; status: Status; priority: Priority; due: string; dueTime: string; labels: string;
  subtasks: { id: string; title: string; done: boolean }[]; repeat: Repeat; remindMin: string;
  fin: Done; color: string | null; sched: boolean; accountId: string; calendarId: string; allDay: boolean; sDate: string; eDate: string; sTime: string; eTime: string;
}

const addMin = (t: string, m: number) => {
  const [h, mm] = t.split(":").map(Number);
  const x = Math.min(23 * 60 + 59, h * 60 + mm + m);
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
};

function initDraft(me: Me, task: TaskView | null, preset?: Partial<Draft> & { workDate?: string }): Draft {
  const today = todayIn(me.settings.timeZone);
  const s = task?.schedule;
  const acc = s?.accountId ?? me.primaryAccountId ?? me.accounts[0]?.id ?? "";
  const sd = s?.start.slice(0, 10) ?? task?.due ?? today;
  const cal = s?.calendarId ?? me.accounts.find((a) => a.id === acc)?.calendars.find((c) => c.primary && writable(c.accessRole))?.calId ?? "";
  return {
    title: task?.title ?? "", notes: task?.notes ?? "", status: task?.status ?? "todo", priority: task?.priority ?? "normal",
    due: task?.due ?? "", dueTime: task?.dueTime ?? "", labels: (task?.labels ?? []).join(", "), subtasks: task?.subtasks ?? [],
    repeat: task?.repeat ?? "none", remindMin: task?.remindMin != null ? String(task.remindMin) : "",
    fin: doneOf(task), color: task?.color ?? null, sched: !!s, accountId: acc, calendarId: cal, allDay: s?.allDay ?? false,
    sDate: sd, eDate: s ? (s.allDay ? addDays(s.end.slice(0, 10), -1) : s.end.slice(0, 10)) : sd, sTime: s && !s.allDay ? s.start.slice(11, 16) : task?.dueTime ?? "09:00",
    eTime: s && !s.allDay ? s.end.slice(11, 16) : addMin(task?.dueTime ?? "09:00", 60),
    ...(task ? {} : preset),
  };
}

type Preset = Partial<Draft> & { workDate?: string };

export function TaskDialog({ task, open, onClose, preset }: { task: TaskView | null; open: boolean; onClose: () => void; preset?: Preset }) {
  const { data: me } = useMe();
  return (
    <Dialog open={open} onClose={onClose} title={task ? "Edit task" : "New task"} wide>
      {me && <TaskForm key={`${open}:${task?._id ?? "new"}`} me={me} task={task} onClose={onClose} preset={preset} />}
    </Dialog>
  );
}

function TaskForm({ me, task, onClose, preset }: { me: Me; task: TaskView | null; onClose: () => void; preset?: Preset }) {
  const [d, setD] = useState<Draft>(() => initDraft(me, task, preset));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => (x ? { ...x, [k]: v } : x));
  const acct = me.accounts.find((a) => a.id === d.accountId);
  const cals = (acct?.calendars ?? []).filter((c) => writable(c.accessRole));

  async function save() {
    if (!d) return;
    if (!d.title.trim()) return setErr("Give the task a title.");
    if (d.status === "done" && doneError(d.fin)) return setErr(doneError(d.fin));
    if (d.sched && (!d.accountId || !d.calendarId)) return setErr("Pick an account and calendar for the event.");
    if (d.sched && (d.eDate < d.sDate || (!d.allDay && `${d.eDate}T${d.eTime}` <= `${d.sDate}T${d.sTime}`))) return setErr("The event must end after it starts.");
    const body = {
      title: d.title.trim(), notes: d.notes, status: d.status, priority: d.priority,
      due: d.due || null, dueTime: d.due && d.dueTime ? d.dueTime : null,
      labels: d.labels.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 10),
      ...(d.status === "done" ? doneBody(d.fin) : { completion: null, reason: null, reasonNote: "" }),
      color: d.color, subtasks: d.subtasks.filter((s) => s.title.trim()), repeat: d.repeat, remindMin: d.remindMin === "" ? null : Number(d.remindMin),
      schedule: d.sched
        ? d.allDay
          ? { accountId: d.accountId, calendarId: d.calendarId, allDay: true, start: d.sDate, end: addDays(d.eDate, 1) }
          : { accountId: d.accountId, calendarId: d.calendarId, allDay: false, start: `${d.sDate}T${d.sTime}`, end: `${d.eDate}T${d.eTime}`, timeZone: zoneOf(me?.settings.timeZone) }
        : null,
    };
    setBusy(true);
    try {
      if (task) await api(`/api/tasks/${task._id}`, "PATCH", body);
      else await api("/api/tasks", "POST", { ...body, workDate: preset?.workDate });
      await Promise.all([refresh("/api/tasks"), refresh("/api/events")]);
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function archive() {
    if (!task) return;
    await api(`/api/tasks/${task._id}`, "DELETE");
    await refresh("/api/tasks");
    onClose();
    toast("Task archived", { label: "Undo", run: async () => { await api(`/api/tasks/${task._id}/restore`, "POST"); await refresh("/api/tasks"); } });
  }

  return (
    <>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Field label="Title" error={err && !d.title.trim() ? err : undefined}>{(id) => <Input id={id} value={d.title} onChange={(e) => set("title", e.target.value)} maxLength={300} />}</Field>
        <Segmented label="Status" value={d.status} onChange={(v) => set("status", v)} options={(Object.keys(STATUS_LABEL) as Status[]).map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
        {d.status === "done" && <CompletionFields value={d.fin} onChange={(v) => { setD({ ...d, fin: v }); setErr(""); }} error={err === NEED_REASON ? err : undefined} />}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority">{(id) => <Dropdown<Priority> id={id} value={d.priority} onChange={(v) => set("priority", v)} options={[{ value: "low", label: "Low" }, { value: "normal", label: "Normal" }, { value: "high", label: "High" }]} />}</Field>
          <Field label="Repeat">{(id) => <Dropdown<Repeat> id={id} value={d.repeat} onChange={(v) => set("repeat", v)} options={[{ value: "none", label: "Does not repeat" }, { value: "daily", label: "Daily" }, { value: "weekdays", label: "Weekdays" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }]} />}</Field>
          <Field label="Due date">{(id) => <DatePicker id={id} value={d.due} onChange={(v) => set("due", v)} />}</Field>
          <Field label="Due time">{(id) => <TimePicker id={id} value={d.dueTime} disabled={!d.due} onChange={(v) => set("dueTime", v)} />}</Field>
          <Field label="Labels" hint="Comma separated">{(id) => <Input id={id} value={d.labels} onChange={(e) => set("labels", e.target.value)} />}</Field>
          <Field label="Reminder">{(id) => <Dropdown id={id} value={d.remindMin} onChange={(v) => set("remindMin", v)} options={[{ value: "", label: "None" }, { value: "0", label: "At the time" }, { value: "10", label: "10 minutes before" }, { value: "60", label: "1 hour before" }, { value: "1440", label: "1 day before" }]} />}</Field>
        </div>
        <div className="flex flex-col gap-1.5"><p className="text-xs font-medium text-text-2">Colour</p><ColorPicker label="Task colour" value={d.color} onChange={(v) => set("color", v)} defaultColor={acct?.color ?? 1} /><p className="text-xs text-text-3">Shown on the board and on Google Calendar. Without one, the account colour is used.</p></div>
        <Field label="Notes">{(id) => <Textarea id={id} value={d.notes} onChange={(e) => set("notes", e.target.value)} maxLength={5000} />}</Field>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-text-2">Subtasks</p>
          {d.subtasks.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <input type="checkbox" checked={s.done} aria-label={`Done: ${s.title}`} onChange={(e) => set("subtasks", d.subtasks.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))} className="size-4 accent-[var(--accent)]" />
              <Input value={s.title} aria-label="Subtask" onChange={(e) => set("subtasks", d.subtasks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
              <button type="button" aria-label="Remove subtask" className="press p-2 text-text-3 hover:text-text" onClick={() => set("subtasks", d.subtasks.filter((_, j) => j !== i))}><Icon name="x" /></button>
            </div>
          ))}
          <Button variant="ghost" className="self-start" onClick={() => set("subtasks", [...d.subtasks, { id: uid(), title: "", done: false }])}><Icon name="plus" />Add subtask</Button>
        </div>
        <div className="flex flex-col gap-3 rounded-control bg-hover p-3">
          <div className="flex items-center justify-between"><span className="text-sm font-medium">Show on a Google calendar</span><Toggle checked={d.sched} onChange={(v) => set("sched", v)} label="Show on a Google calendar" /></div>
          {d.sched && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Account">{(id) => <Dropdown id={id} value={d.accountId} onChange={(v) => { const a = me.accounts.find((x) => x.id === v); setD({ ...d, accountId: v, calendarId: a?.calendars.find((c) => c.primary && writable(c.accessRole))?.calId ?? "" }); }} options={me.accounts.map((a) => ({ value: a.id, label: `${a.email}${a.id === me.primaryAccountId ? " (primary)" : ""}` }))} />}</Field>
              <Field label="Calendar">{(id) => <Dropdown id={id} value={d.calendarId} onChange={(v) => set("calendarId", v)} options={[...(d.calendarId ? [] : [{ value: "", label: "Choose" }]), ...cals.map((c) => ({ value: c.calId, label: c.summary }))]} />}</Field>
              <Field label="Starts">{(id) => <DatePicker id={id} value={d.sDate} onChange={(v) => { const e = endAfterStartDate(d.sDate, d.eDate, v); setD({ ...d, sDate: v, eDate: e < v ? v : e }); }} />}</Field>
              <Field label="Ends">{(id) => <DatePicker id={id} value={d.eDate} min={d.sDate} onChange={(v) => set("eDate", v)} />}</Field>
              <div className="flex items-end gap-2 pb-1.5"><Toggle checked={d.allDay} onChange={(v) => set("allDay", v)} label="All day" /><span className="text-sm">All day</span></div>
              {!d.allDay && <><Field label="Start time">{(id) => <TimePicker id={id} value={d.sTime} onChange={(v) => setD({ ...d, sTime: v, eTime: endAfterStartTime(d.sTime, d.eTime, v, d.sDate === d.eDate) })} />}</Field><Field label="End time">{(id) => <TimePicker id={id} value={d.eTime} onChange={(v) => set("eTime", v)} />}</Field></>}
              {acct?.isDev && <p className="col-span-2 text-xs text-text-3">The local dev account has no Google calendar, so this will be refused. Connect a real account in Settings.</p>}
            </div>
          )}
        </div>
        {err && err !== NEED_REASON && d.title.trim() && <p role="alert" className="text-sm text-accent-text">{err}</p>}
        <div className="flex items-center gap-2">
          <Button variant="primary" type="submit" disabled={busy}>{task ? "Save task" : "Create task"}</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {task && <Button variant="ghost" className="ml-auto text-accent-text" onClick={archive}><Icon name="archive" />Archive</Button>}
        </div>
      </form>
    </>
  );
}
