"use client";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TimePicker } from "@/components/ui/TimePicker";
import { Field, Input, Textarea, Toggle } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Seal } from "@/components/ui/Seal";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/Toast";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { fmtDue } from "@/components/tasks/TaskCard";
import { api, refresh, useMe, useTasks } from "@/lib/client/api";
import { money, nowHM, todayIn, uid } from "@/lib/client/util";
import { fmtHM, toMin } from "@/lib/dates";
import { breakdown, NO_PAY, roundMoney, travelOf, type DayKind, type LeaveType } from "@/lib/hours";
import type { Me, TaskView, WorkDayView } from "@/lib/types";

const KINDS: { value: DayKind; label: string }[] = [
  { value: "full", label: "Full" }, { value: "half", label: "Half" }, { value: "leave", label: "Leave" }, { value: "holiday", label: "Holiday" }, { value: "off", label: "Off" },
];
type Other = "none" | LeaveType;
const T = (v: string | null | undefined) => v ?? "";

export function DayPanel({ date, day, onDone }: { date: string; day: WorkDayView | undefined; onDone: () => void }) {
  const { data: me } = useMe();
  const [stamp, setStamp] = useState(0);
  if (!me) return null;
  return <DayForm key={`${date}:${JSON.stringify(day ?? null)}`} me={me} date={date} day={day} onDone={onDone} stamp={stamp} onSaved={() => setStamp((n) => n + 1)} />;
}

function DayForm({ me, date, day, onDone, stamp, onSaved }: { me: Me; date: string; day: WorkDayView | undefined; onDone: () => void; stamp: number; onSaved: () => void }) {
  const s = me.settings;
  const cur = s.pay?.currency ?? "JPY";
  const blk = day ? null : s.fullDay;
  const [kind, setKind] = useState<DayKind>(day?.kind ?? "full");
  const [leave, setLeave] = useState<LeaveType>(day?.kind === "leave" ? (day.leaveType ?? "official") : "official");
  const [other, setOther] = useState<Other>(day?.kind === "half" ? (day.leaveType ?? "none") : "none");
  const [office, setOffice] = useState(day?.atOffice ?? false);
  const [t, setT] = useState(day ? { start: T(day.start), end: T(day.end), bs: T(day.breakStart), be: T(day.breakEnd) } : { start: T(blk?.start), end: T(blk?.end), bs: T(blk?.breakStart), be: T(blk?.breakEnd) });
  const [visits, setVisits] = useState(day?.visits ?? []);
  const [commute, setCommute] = useState(day?.commute ?? 0);
  const fare2 = (s.commuteFare ?? 210) * 2;
  const [note, setNote] = useState(day?.note ?? "");
  const [err, setErr] = useState("");
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskEdit, setTaskEdit] = useState<TaskView | null>(null);
  const { data: tasks } = useTasks(`?workDate=${date}`);

  const defaults = (k: DayKind) => (k === "half" ? s.halfDay : s.fullDay);
  function pickKind(k: DayKind) {
    setKind(k);
    if (k === "full" || k === "half") {
      const d = defaults(k);
      if (!t.start && !t.end) setT({ start: T(d?.start), end: T(d?.end), bs: T(d?.breakStart), be: T(d?.breakEnd) });
    }
  }
  const worked = kind === "full" || kind === "half";
  const live = !!day?.start && !day.end && day.date === todayIn(s.timeZone) && kind !== "leave";
  const target = s.targetDailyMin ?? 480;
  const bd = useMemo(
    () => breakdown({ kind, leaveType: kind === "leave" ? leave : kind === "half" && other !== "none" ? other : null, start: t.start || null, end: t.end || (live && t.start ? (nowHM(me.settings.timeZone) > t.start ? nowHM(me.settings.timeZone) : t.start) : null), breakStart: t.bs || null, breakEnd: t.be || null }, target, { ...NO_PAY, ...s.pay }),
    [kind, leave, other, t, target, s.pay, live, me.settings.timeZone],
  );
  const preset = useMemo(() => ({ due: date, workDate: date }), [date]);
  const places = s.places ?? [];
  const atOffice = office || visits.length > 0;
  const travel = travelOf({ commute: worked && atOffice ? commute : 0, visits });
  // Going to the office puts the usual round-trip fare on the day, unless one is already set.
  const goOffice = (on: boolean) => { setOffice(on); if (on && !commute) setCommute(fare2); };
  const addVisit = (place: string, expense: number) => { setVisits([...visits, { id: uid(), place, expense }]); if (!atOffice) goOffice(true); };

  async function save() {
    if (worked && ((t.start && !t.end) || (!t.start && t.end))) return setErr("Set both start and end, or leave both empty.");
    if ((t.bs && !t.be) || (!t.bs && t.be)) return setErr("Set both break start and break end.");
    const body = {
      kind, atOffice: worked ? atOffice : false, commute: worked && atOffice ? commute : 0,
      visits: worked ? visits.filter((v) => v.place.trim()) : [],
      leaveType: kind === "leave" ? leave : kind === "half" && other !== "none" ? other : null,
      start: worked && t.start ? t.start : null, end: worked && t.end ? t.end : null,
      breakStart: worked && t.bs ? t.bs : null, breakEnd: worked && t.be ? t.be : null, note,
    };
    try {
      await api(`/api/work/${date}`, "PUT", body);
      await refresh("/api/work");
      onSaved();
      setErr("");
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  async function clear() {
    await api(`/api/work/${date}`, "DELETE");
    await refresh("/api/work");
    toast("Day cleared");
    onDone();
  }
  const title = new Date(`${date}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const brk = bd.workedMin && t.bs && t.be ? fmtHM(toMin(t.be) - toMin(t.bs)) : "";
  const summary = kind === "full" ? "Full day" : kind === "half" ? (other === "none" ? "Half day worked" : `Half day worked, half day ${other} leave`) : kind === "leave" ? `${leave === "official" ? "Official" : "Unofficial"} leave, ${leave === "official" ? "paid" : "unpaid"}` : kind === "holiday" ? "Holiday" : "Day off";
  const leaveMin = bd.paidLeaveMin + bd.unpaidLeaveMin;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="text-base leading-[22px] font-semibold">{title}</h2><p className="text-xs leading-4 text-text-2">{live ? `Clocked in ${t.start}, still working` : summary}</p></div>
        {stamp > 0 ? <Seal key={stamp} stamp size={28} /> : day?.start && day.end ? <Icon name="st-done" size={20} className="text-accent-text" /> : null}
      </div>
      <Segmented<DayKind> label="Day kind" value={kind} onChange={pickKind} options={KINDS} />
      {kind === "half" && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-text-2">Other half</p>
          <Segmented<Other> label="Other half" value={other} onChange={setOther} options={[{ value: "none", label: "None" }, { value: "official", label: "Official" }, { value: "unofficial", label: "Unofficial" }]} />
          <p className="text-xs text-text-3">Official leave is paid. Unofficial leave is unpaid.</p>
        </div>
      )}
      {kind === "leave" && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-text-2">Leave type</p>
          <Segmented<LeaveType> label="Leave type" value={leave} onChange={setLeave} options={[{ value: "official", label: "Official" }, { value: "unofficial", label: "Unofficial" }]} />
          <p className="text-xs text-text-3">Official leave is paid. Unofficial leave is unpaid.</p>
        </div>
      )}
      {worked && (
        <>
          <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm"><Icon name="office" />Went to the office</span><Toggle checked={atOffice} onChange={goOffice} label="Went to the office" /></div>
          {atOffice && <Field label={`Commute, round trip (${cur})`}>{(id) => <Input id={id} type="number" min={0} step="any" value={commute || ""} onChange={(e) => setCommute(Math.max(0, Number(e.target.value) || 0))} />}</Field>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start">{(id) => <TimePicker id={id} value={t.start} onChange={(v) => setT({ ...t, start: v })} />}</Field>
            <Field label="End">{(id) => <TimePicker id={id} value={t.end} onChange={(v) => setT({ ...t, end: v })} />}</Field>
            <Field label="Break start">{(id) => <TimePicker id={id} value={t.bs} onChange={(v) => setT({ ...t, bs: v })} />}</Field>
            <Field label="Break end">{(id) => <TimePicker id={id} value={t.be} onChange={(v) => setT({ ...t, be: v })} />}</Field>
          </div>
        </>
      )}
      <p className="flex flex-wrap items-end gap-x-2">
        <span className="mono text-[30px] leading-9 font-semibold">{fmtHM(bd.workedMin)}</span>
        <span className="pb-1 text-xs leading-4 text-text-2">{leaveMin ? `worked, plus ${fmtHM(leaveMin)} ${bd.paidLeaveMin ? "paid" : "unpaid"} leave` : kind === "leave" ? "no work, leave day" : `${live ? "worked so far" : "worked"}${brk ? `, ${brk} break` : ""}`}</span>
      </p>
      {kind === "leave" && <p className="text-xs text-text-3">Leave hours are set from your daily target ({fmtHM(target)}). You do not type them.</p>}
      {worked && (
        <section className="flex flex-col gap-3 border-t border-hairline pt-4" aria-label="Places visited">
          <div className="flex items-center justify-between"><h3 className="text-sm font-medium">Other offices visited today</h3><Button onClick={() => addVisit("", 0)}>Add place</Button></div>
          {visits.map((v, i) => (
            <div key={v.id} className="grid grid-cols-[1fr_6rem_auto] items-end gap-2">
              <Field label="Place">{(id) => <Input id={id} value={v.place} maxLength={100} onChange={(e) => setVisits(visits.map((x, j) => (j === i ? { ...x, place: e.target.value } : x)))} />}</Field>
              <Field label="Expense">{(id) => <Input id={id} type="number" min={0} step="any" value={v.expense || ""} onChange={(e) => setVisits(visits.map((x, j) => (j === i ? { ...x, expense: Math.max(0, Number(e.target.value) || 0) } : x)))} />}</Field>
              <button type="button" aria-label={`Remove ${v.place || "place"}`} className="press mb-1.5 p-1.5 text-text-3 hover:text-text" onClick={() => setVisits(visits.filter((_, j) => j !== i))}><Icon name="x" /></button>
            </div>
          ))}
          {places.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-3">Saved
              {places.map((p) => <button key={p.id} type="button" onClick={() => addVisit(p.name, p.expense)} className="press rounded-full bg-hover px-3 py-1.5 text-text">{p.name}</button>)}
            </div>
          )}
          {travel > 0 && <p className="flex items-center justify-between text-xs text-text-3"><span>Travel today{commute > 0 && atOffice ? `, commute${visits.length ? ` and ${visits.length} ${visits.length === 1 ? "visit" : "visits"}` : ""}` : `, ${visits.length} ${visits.length === 1 ? "visit" : "visits"}`}</span><span className="mono text-sm text-text">{money(roundMoney(travel, cur), cur)}</span></p>}
        </section>
      )}
      <Field label="Note">{(id) => <Textarea id={id} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className="min-h-14" />}</Field>
      <section className="flex flex-col gap-2 border-t border-hairline pt-4" aria-label="Tasks received today">
        <div className="flex items-center justify-between"><h3 className="text-sm font-medium">Tasks received today</h3><Button onClick={() => { setTaskEdit(null); setTaskOpen(true); }}>Add task</Button></div>
        {tasks?.tasks.length ? tasks.tasks.map((x) => (
          <div key={x._id} className="flex flex-col gap-1 rounded-card bg-hover px-3 py-2.5">
            <button type="button" onClick={() => { setTaskEdit(x); setTaskOpen(true); }} className="text-left text-sm leading-[21px] font-medium">{x.title}</button>
            <p className="flex items-center gap-2 text-xs leading-4 text-text-2">{x.schedule ? <><span className="size-2 rounded-full" style={{ background: `var(--acc-${me.accounts.find((a) => a.id === x.schedule?.accountId)?.color ?? 1})` }} />On calendar{x.due ? ` \u00b7 ${fmtDue(x, todayIn(s.timeZone))}` : ""}</> : <><Icon name="calendar" size={14} className="text-text-3" /><span className="text-text-3">Not on calendar</span><button type="button" onClick={() => { setTaskEdit(x); setTaskOpen(true); }} className="press ml-1 font-medium text-text">Add to calendar</button></>}</p>
          </div>
        )) : <p className="text-xs text-text-3">No tasks received on this day.</p>}
      </section>
      {err && <p role="alert" className="text-sm text-accent-text">{err}</p>}
      <div className="flex items-center gap-2">
        <Button variant="primary" onClick={save}>Save day</Button>
        {day && <Button variant="ghost" onClick={clear}>Clear day</Button>}
        <Button variant="ghost" className="ml-auto lg:hidden" onClick={onDone}>Close</Button>
      </div>
      <TaskDialog task={taskEdit} open={taskOpen} onClose={() => setTaskOpen(false)} preset={preset} />
    </div>
  );
}
