import type { PluginOp } from "@nexttodo/plugin";
import "./style.css";
import { byId, drawAtMidnight, el, ntBadge, ntButton, ntEl } from "./dom";
import { daysInMonth, monthOf, shiftMonth, today, weekIndex, weekday, weekdayLong } from "./dates";
import { currentLang, words, type Lang, type Words } from "./i18n";
import {
  EVENT_TYPES,
  HALF_SLOTS,
  OVERTIME_SLOTS,
  OVERTIME_STATUSES,
  absentAt,
  availableOvertimes,
  clearAllEvents,
  lateAt,
  load,
  overtimeAt,
  overtimeStatusColor,
  removeAbsent,
  removeLate,
  removeOvertime,
  removeUsage,
  saveAbsent,
  saveLate,
  saveOvertime,
  saveUsage,
  usageForHalfDay,
  type Absent,
  type AnyEvent,
  type EventType,
  type HalfSlot,
  type Late,
  type Overtime,
  type OvertimeSlot,
  type OvertimeStatus,
  type Store,
  type Usage,
} from "./model";
import { publishCard } from "./card";
import { attachStats, drawStats } from "./stats";
import { parseOvertimeTask } from "./task";

type Tab = "calendar" | "overtime" | "comp" | "leave" | "late" | "absent" | "stats";
type UsageType = "comp" | "leave";
type ImportTarget = "main" | "quick";

const NO_OVERTIME = "__none__";
const PAGE_TABS: Record<string, Tab> = {
  "leave-planner": "calendar",
};

let store: Store = { overtimes: [], usages: [], lates: [], absents: [], events: [] };
let taskIds = new Set<string>();
let tab: Tab = PAGE_TABS[nt.context.id || ""] || "calendar";
let month = monthOf(today());
let selectedDay = today();
let overtimeDate = today();
let usageDate: Record<UsageType, string> = { comp: today(), leave: today() };
let usageSlot: Record<UsageType, HalfSlot> = { comp: "am", leave: "am" };
let selectedOvertimeId: Record<UsageType, string> = { comp: "", leave: "" };
let lateDate = today();
let lateSlot: HalfSlot = "am";
let absentDate = today();
let absentSlot: HalfSlot = "am";
let quickType: EventType = "overtime";
let quickDate = today();
let quickOtSlot: OvertimeSlot = "morning";
let quickHalfSlot: HalfSlot = "am";
let quickOvertimeId = "";
type EditKind = "overtime" | "leave" | "late" | "absent";
let editKind: EditKind | null = null;
let editId = "";
let editDate = today();
let editSlot = "";
let editOvertimeStatus: OvertimeStatus = "unused";
let editOvertimeId = "";
let editNote = "";
let lastToday = today();
let autoImported = false;
const formatted = new Map<string, string>();

function lang(): Lang {
  return currentLang();
}

function w(): Words {
  return words(lang());
}

function setText(id: string, value: string): void {
  byId(id).textContent = value;
}

async function formatDate(date: string): Promise<string> {
  const key = `${lang()}:${date}`;
  let value = formatted.get(key);
  if (!value) {
    value = await nt.format.date(date);
    formatted.set(key, value);
  }
  return value;
}

function overtimeSlotLabel(slot: OvertimeSlot): string {
  const t = w();
  return slot === "morning" ? t.slotMorning : slot === "noon" ? t.slotNoon : slot === "afternoon" ? t.slotAfternoon : t.slotEvening;
}

function halfLabel(slot: HalfSlot): string {
  return slot === "am" ? w().halfAm : w().halfPm;
}

function statusLabel(status: OvertimeStatus): string {
  const t = w();
  return status === "unapplied" ? t.statusUnapplied : status === "unused" ? t.statusUnused : status === "comp_used" ? t.statusCompUsed : status === "leave_used" ? t.statusLeaveUsed : t.statusExpired;
}

function eventLabel(type: EventType): string {
  const t = w();
  return type === "overtime" ? t.eventOvertime : type === "comp" ? t.eventComp : type === "leave" ? t.eventLeave : type === "late" ? t.eventLate : t.eventAbsent;
}

function eventColor(type: EventType): "primary" | "error" | "warn" | "neutral" {
  return type === "comp" ? "primary" : type === "leave" ? "warn" : type === "late" ? "error" : type === "absent" ? "neutral" : "neutral";
}

function currentUsageType(): UsageType {
  return tab === "leave" ? "leave" : "comp";
}

function quickLabel(type: EventType): string {
  const t = w();
  return type === "overtime" ? t.quickOvertime : type === "comp" ? t.quickComp : type === "leave" ? t.quickLeave : type === "late" ? t.quickLate : t.quickAbsent;
}

function emptyNode(text: string): HTMLElement {
  const node = ntEl("nt-empty", text);
  node.setAttribute("icon", "circle-check");
  return node;
}

function openTaskButton(taskId: string): HTMLElement {
  const button = ntButton(w().openTask, "text");
  button.addEventListener("click", () => void nt.ui.open(taskId));
  return button;
}

async function loadTaskIds(): Promise<Set<string>> {
  try {
    const { tasks } = await nt.data();
    return new Set(tasks.map((task) => task.id));
  } catch {
    return new Set();
  }
}

/** A comp-leave or leave record keeps its task id; a task deleted in NextTodo can be created again. */
function usageTaskButtons(entry: Usage): HTMLElement[] {
  if (!entry.taskId) return [];
  if (taskIds.has(entry.taskId)) return [openTaskButton(entry.taskId)];
  const badge = ntBadge(w().taskDeleted, "warn");
  const recreate = ntButton(w().recreateTask, "text");
  recreate.addEventListener("click", () => void recreateTask(entry));
  return [badge, recreate];
}

function cancelButton(entry: Usage): HTMLElement {
  const label = entry.type === "comp" ? w().cancel : w().cancelLeave;
  const button = ntButton(label, "danger");
  button.addEventListener("click", () => void cancelUsage(entry));
  return button;
}

async function recreateTask(entry: Usage): Promise<void> {
  if (!entry.taskId) return;
  const { tasks } = await nt.data();
  if (tasks.some((task) => task.id === entry.taskId)) {
    await nt.ui.toast(w().taskExists);
    await reload();
    return;
  }
  const overtime = store.overtimes.find((item) => item.id === entry.overtimeId);
  const detail = overtime
    ? `${await formatDate(overtime.date)} ${overtimeSlotLabel(overtime.slot)} ${overtime.note}`.trim()
    : entry.note;
  const taskId = nt.id();
  const title = `${await formatDate(entry.date)}${weekdayLong(entry.date, lang())}${halfLabel(entry.slot)}${eventLabel(entry.type)}`;
  await nt.apply([
    {
      op: "task.create",
      id: taskId,
      title,
      description: w().taskDescription(detail),
      due: { date: entry.date },
    },
  ]);
  await saveUsage({ ...entry, taskId });
  taskIds.add(taskId);
  await nt.ui.toast(w().taskRecreated);
  await reload();
}

function applyLanguage(): void {
  formatted.clear();
  const t = w();
  setText("appTitle", t.appTitle);
  setText("appSubtitle", t.appSubtitle);
  byId("archiveBtn").textContent = t.archive;
  byId("prevMonthBtn").textContent = t.prevMonth;
  byId("prevMonthBtn").setAttribute("aria-label", t.prevMonth);
  byId("nextMonthBtn").textContent = t.nextMonth;
  byId("nextMonthBtn").setAttribute("aria-label", t.nextMonth);
  byId("thisMonthBtn").textContent = t.thisMonth;

  byId("quickOpenBtn").textContent = t.quickOpen;
  byId("quickCloseBtn").textContent = t.quickClose;
  byId("quickCloseBtn").setAttribute("aria-label", t.quickClose);
  setText("quickTitle", t.quickTitle);
  for (const [id, type] of [
    ["quickTypeOt", "overtime"],
    ["quickTypeComp", "comp"],
    ["quickTypeLeave", "leave"],
    ["quickTypeLate", "late"],
    ["quickTypeAbsent", "absent"],
  ] as [string, EventType][]) {
    const button = byId(id);
    button.textContent = quickLabel(type);
    button.setAttribute("variant", quickType === type ? "tonal" : "text");
  }
  setText("quickDateLabel", t.quickDate);
  setText("quickSlotLabel", t.quickSlot);
  setText("quickOvertimeLabel", t.usageOvertime);
  setText("quickNoteLabel", t.usageNote);
  byId<HTMLInputElement>("quickNote").placeholder = t.usageNotePh;
  byId("quickAddBtn").textContent = t.quickAdd;
  byId("quickImportBtn").textContent = t.quickImport;

  setText("dayTitle", t.dayTitle);
  setText("otDateLabel", t.overtimeDate);
  setText("otSlotLabel", t.overtimeSlot);
  setText("otNoteLabel", t.overtimeNote);
  setText("otHint", t.overtimeHint);
  byId<HTMLInputElement>("otNote").placeholder = t.overtimeNotePh;
  byId("otAddBtn").textContent = t.overtimeAdd;
  byId("otImportBtn").textContent = t.overtimeImport;

  const type = currentUsageType();
  setText("usSectionTitle", type === "comp" ? t.usageSectionComp : t.usageSectionLeave);
  setText("usDateLabel", t.usageDate);
  setText("usSlotLabel", t.usageSlot);
  setText("usOvertimeLabel", t.usageOvertime);
  setText("usNoteLabel", t.usageNote);
  byId<HTMLInputElement>("usNote").placeholder = t.usageNotePh;
  byId("usAddBtn").textContent = type === "comp" ? t.usageAddComp : t.usageAddLeave;

  setText("editDateLabel", t.editDate);
  setText("editSlotLabel", t.editSlot);
  setText("editNoteLabel", t.editNote);
  setText("editStatusLabel", t.editStatus);
  setText("editOvertimeLabel", t.editOvertime);
  byId("editSaveBtn").textContent = t.editSave;
  byId("editCancelBtn").textContent = t.editCancel;

  setText("lateSectionTitle", t.lateSection);
  setText("lateDateLabel", t.lateDate);
  setText("lateSlotLabel", t.lateSlot);
  setText("lateNoteLabel", t.lateNote);
  byId<HTMLInputElement>("lateNote").placeholder = t.lateNotePh;
  byId("lateAddBtn").textContent = t.lateAdd;

  setText("absentSectionTitle", t.absentSection);
  setText("absentDateLabel", t.absentDate);
  setText("absentSlotLabel", t.absentSlot);
  setText("absentNoteLabel", t.absentNote);
  byId<HTMLInputElement>("absentNote").placeholder = t.absentNotePh;
  byId("absentAddBtn").textContent = t.absentAdd;

  const tabs = byId<HTMLElement & { value: string }>("tabs");
  const tabOptions = Array.from(tabs.querySelectorAll("option"));
  const tabValues: Tab[] = ["calendar", "overtime", "comp", "leave", "late", "absent", "stats"];
  const tabLabels = [t.tabCalendar, t.tabOvertime, t.tabComp, t.tabLeave, t.tabLate, t.tabAbsent, t.tabStats];
  tabOptions.forEach((option, index) => {
    option.textContent = tabLabels[index];
    option.value = tabValues[index];
  });
  tabs.setAttribute("value", tab);

  const tabsSelect = byId<HTMLElement & { value: string }>("tabsSelect");
  tabsSelect.replaceChildren(...tabValues.map((value, index) => new Option(tabLabels[index], value)));
  tabsSelect.setAttribute("value", tab);
  tabsSelect.setAttribute("aria-label", t.viewLabel);

  const otSlot = byId<HTMLElement & { value: string }>("otSlot");
  const currentOtSlot = otSlot.getAttribute("value") || "morning";
  otSlot.replaceChildren(...OVERTIME_SLOTS.map((slot) => new Option(overtimeSlotLabel(slot), slot)));
  otSlot.setAttribute("value", currentOtSlot);

  const usSlot = byId<HTMLElement & { value: string }>("usSlot");
  const currentUsSlot = usSlot.getAttribute("value") || usageSlot[type];
  usSlot.replaceChildren(...HALF_SLOTS.map((slot) => new Option(halfLabel(slot), slot)));
  usSlot.setAttribute("value", currentUsSlot);

  const lateSlotSelect = byId<HTMLElement & { value: string }>("lateSlot");
  lateSlotSelect.replaceChildren(...HALF_SLOTS.map((slot) => new Option(halfLabel(slot), slot)));
  lateSlotSelect.setAttribute("value", lateSlot);

  const absentSlotSelect = byId<HTMLElement & { value: string }>("absentSlot");
  absentSlotSelect.replaceChildren(...HALF_SLOTS.map((slot) => new Option(halfLabel(slot), slot)));
  absentSlotSelect.setAttribute("value", absentSlot);
}

async function drawDates(): Promise<void> {
  const t = w();
  const otDate = await formatDate(overtimeDate);
  const uDate = await formatDate(usageDate[currentUsageType()]);
  const lDate = await formatDate(lateDate);
  const aDate = await formatDate(absentDate);
  const qDate = await formatDate(quickDate);
  const otButton = byId("otDateBtn");
  otButton.textContent = otDate;
  otButton.setAttribute("aria-label", `${t.overtimeDate} ${t.dateSet(otDate)}`);
  const uButton = byId("usDateBtn");
  uButton.textContent = uDate;
  uButton.setAttribute("aria-label", `${t.usageDate} ${t.dateSet(uDate)}`);
  const lButton = byId("lateDateBtn");
  lButton.textContent = lDate;
  lButton.setAttribute("aria-label", `${t.lateDate} ${t.dateSet(lDate)}`);
  const aButton = byId("absentDateBtn");
  aButton.textContent = aDate;
  aButton.setAttribute("aria-label", `${t.absentDate} ${t.dateSet(aDate)}`);
  const qButton = byId("quickDateBtn");
  qButton.textContent = qDate;
  qButton.setAttribute("aria-label", `${t.quickDate} ${t.dateSet(qDate)}`);
}

async function drawSlotHints(): Promise<void> {
  const otSlotValue = byId<HTMLElement & { value: string }>("otSlot").value;
  const otSlot: OvertimeSlot = (OVERTIME_SLOTS as readonly string[]).includes(otSlotValue) ? (otSlotValue as OvertimeSlot) : "morning";
  const otTaken = overtimeAt(store, overtimeDate, otSlot);
  setText("otSlotHint", otTaken ? w().overtimeSlotTaken(overtimeSlotLabel(otSlot)) : "");

  setText("lateSlotHint", lateAt(store, lateDate, lateSlot) ? w().lateSlotTaken(halfLabel(lateSlot)) : "");
  setText("absentSlotHint", absentAt(store, absentDate, absentSlot) ? w().absentSlotTaken(halfLabel(absentSlot)) : "");
}

function drawTabs(): void {
  byId("calendarView").hidden = tab !== "calendar";
  byId("overtimeView").hidden = tab !== "overtime";
  byId("usageView").hidden = tab !== "comp" && tab !== "leave";
  byId("lateView").hidden = tab !== "late";
  byId("absentView").hidden = tab !== "absent";
  byId("statsView").hidden = tab !== "stats";
  byId<HTMLElement & { value: string }>("tabs").setAttribute("value", tab);
  byId<HTMLElement & { value: string }>("tabsSelect").setAttribute("value", tab);
}

async function drawCalendar(): Promise<void> {
  const t = w();
  const [year, mon] = month.split("-").map(Number);
  setText("monthLabel", t.monthLabel(year, mon));
  byId("weekHead").replaceChildren(...t.weekdaysShort.map((name) => el("span", "", name)));

  const days = daysInMonth(month);
  const nodes: HTMLElement[] = [];
  for (let i = 0; i < weekIndex(days[0]); i++) nodes.push(el("button", "day blank"));
  for (const date of days) {
    const button = el("button", "day");
    button.type = "button";
    const types = new Set<EventType>(store.events.filter((event) => event.date === date).map((event) => event.type));
    const dots = el("span", "dots");
    for (const type of EVENT_TYPES) {
      if (types.has(type)) dots.append(el("span", `dot ${type}`));
    }
    button.append(el("span", "", String(Number(date.slice(-2)))), dots);
    button.setAttribute("aria-label", `${await formatDate(date)} ${weekday(date, lang())} ${Array.from(types).map(eventLabel).join("、")}`);
    button.classList.toggle("today", date === today());
    button.classList.toggle("selected", date === selectedDay);
    button.addEventListener("click", () => {
      selectedDay = date;
      quickDate = date;
      void drawCalendar();
      void drawDayList();
      void drawDates();
    });
    nodes.push(button);
  }
  while (nodes.length % 7 !== 0) nodes.push(el("button", "day blank"));
 byId("calendarGrid").replaceChildren(...nodes);

  const legend = el("div", "legend");
  legend.append(el("span", "", t.legend));
  for (const type of EVENT_TYPES) {
    const item = el("span", "item");
    item.append(el("span", `dot ${type}`), el("span", "", eventLabel(type)));
    legend.append(item);
  }
  byId("legend").replaceChildren(legend);
}

async function drawQuickForm(): Promise<void> {
  const available = availableOvertimes(store);
  const needsOvertime = quickType === "comp" || quickType === "leave";
  setText("quickTitle", w().quickTitleFor(await formatDate(quickDate)));

  for (const [id, type] of [
    ["quickTypeOt", "overtime"],
    ["quickTypeComp", "comp"],
    ["quickTypeLeave", "leave"],
    ["quickTypeLate", "late"],
    ["quickTypeAbsent", "absent"],
  ] as [string, EventType][]) {
    byId(id).setAttribute("variant", quickType === type ? "tonal" : "text");
  }

  const slotSelect = byId<HTMLElement & { value: string }>("quickSlot");
  if (quickType === "overtime") {
    slotSelect.replaceChildren(...OVERTIME_SLOTS.map((slot) => new Option(overtimeSlotLabel(slot), slot)));
    slotSelect.setAttribute("value", quickOtSlot);
  } else {
    slotSelect.replaceChildren(...HALF_SLOTS.map((slot) => new Option(halfLabel(slot), slot)));
    slotSelect.setAttribute("value", quickType === "late" ? lateSlot : quickType === "absent" ? absentSlot : quickHalfSlot);
  }
  byId("quickSlotField").hidden = false;
  byId("quickOvertimeField").hidden = !needsOvertime;
  byId("quickImportBtn").hidden = quickType !== "overtime";
  byId<HTMLInputElement>("quickNote").placeholder = quickType === "overtime" ? w().overtimeNotePh : quickType === "late" ? w().lateNotePh : quickType === "absent" ? w().absentNotePh : w().usageNotePh;

  let slotHint = "";
  if (quickType === "overtime") {
    if (overtimeAt(store, quickDate, quickOtSlot)) slotHint = w().overtimeSlotTaken(overtimeSlotLabel(quickOtSlot));
  } else if (quickType === "late") {
    if (lateAt(store, quickDate, lateSlot)) slotHint = w().lateSlotTaken(halfLabel(lateSlot));
  } else if (quickType === "absent") {
    if (absentAt(store, quickDate, absentSlot)) slotHint = w().absentSlotTaken(halfLabel(absentSlot));
  } else if (usageForHalfDay(store, quickDate, quickHalfSlot)) {
    slotHint = w().usageSlotTaken(halfLabel(quickHalfSlot));
  }
  setText("quickSlotHint", slotHint);

  if (!needsOvertime) return;
  const options = await Promise.all(
    available.map(async (entry) => new Option(`${await formatDate(entry.date)} ${overtimeSlotLabel(entry.slot)} ${entry.note}`, entry.id)),
  );
  const select = byId<HTMLElement & { value: string }>("quickOvertime");
  select.replaceChildren(...(options.length ? options : [new Option(w().usageOvertimePh, NO_OVERTIME)]));
  if (!available.some((entry) => entry.id === quickOvertimeId)) quickOvertimeId = available[0]?.id || NO_OVERTIME;
  select.setAttribute("value", quickOvertimeId);
  setText("quickNoAvailable", available.length ? "" : w().usageNoAvailable);
}

async function eventTitle(event: AnyEvent): Promise<string> {
  const date = await formatDate(event.date);
  if (event.type === "overtime") return `${date} · ${eventLabel("overtime")} · ${overtimeSlotLabel(event.slot)}`;
  if (event.type === "comp") return `${date} · ${eventLabel("comp")} · ${halfLabel(event.slot)}`;
  if (event.type === "leave") return `${date} · ${eventLabel("leave")} · ${halfLabel(event.slot)}`;
  if (event.type === "absent") return `${date} · ${eventLabel("absent")} · ${halfLabel(event.slot)}`;
  return `${date} · ${eventLabel("late")} · ${halfLabel(event.slot)}`;
}

async function eventSub(event: AnyEvent): Promise<string> {
  if (event.type === "overtime") return event.note || eventLabel("overtime");
  if (event.type === "late") return event.note || eventLabel("late");
  if (event.type === "absent") return event.note || eventLabel("absent");
  const overtime = store.overtimes.find((entry) => entry.id === event.overtimeId);
  if (!overtime) return event.note || eventLabel(event.type);
  const date = await formatDate(overtime.date);
  return `${eventLabel(event.type)}：${date} ${overtimeSlotLabel(overtime.slot)} ${overtime.note}`.trim();
}

async function eventRow(event: AnyEvent): Promise<HTMLElement> {
  const row = ntEl("nt-row");
  row.append(await eventTitle(event));
  const sub = el("span");
  sub.slot = "sub";
  sub.textContent = await eventSub(event);
  row.append(sub);
  const end = el("span", "row-end");
  end.slot = "end";
  const label = event.type === "overtime" ? statusLabel(event.status) : eventLabel(event.type);
  const color = event.type === "overtime" ? overtimeStatusColor(event.status) : eventColor(event.type);
  end.append(ntBadge(label, color));
  if (event.type === "overtime") {
    end.append(...overtimeActionButtons(event));
  } else {
    if (event.type === "leave" || event.type === "late" || event.type === "absent") {
      const edit = ntButton(w().edit, "text");
      edit.addEventListener("click", () => void openEdit(event));
      end.append(edit);
    }
    if (event.type === "comp" || event.type === "leave") end.append(...usageTaskButtons(event), cancelButton(event));
  }
  row.append(end);
  return row;
}

function closeEdit(): void {
  editKind = null;
  editId = "";
  editNote = "";
  byId("editCard").hidden = true;
}

async function openEdit(event: AnyEvent): Promise<void> {
  if (event.type !== "overtime" && event.type !== "leave" && event.type !== "late" && event.type !== "absent") return;
  editKind = event.type;
  editId = event.id;
  editDate = event.date;
  editSlot = event.slot;
  editOvertimeStatus = event.type === "overtime" ? event.status : "unused";
  editOvertimeId = event.type === "leave" ? event.overtimeId : "";
  editNote = event.note;
  await drawEdit();
}

async function drawEdit(): Promise<void> {
  const card = byId("editCard");
  if (!editKind || !editId) {
    card.hidden = true;
    return;
  }
  const entry = editKind === "overtime"
    ? store.overtimes.find((item) => item.id === editId)
    : editKind === "leave"
      ? store.usages.find((item) => item.id === editId && item.type === "leave")
      : editKind === "late"
        ? store.lates.find((item) => item.id === editId)
        : store.absents.find((item) => item.id === editId);
  if (!entry) {
    closeEdit();
    return;
  }

  const t = w();
  card.hidden = false;
  setText("editTitle", t.editTitle(eventLabel(editKind)));
  const dateText = await formatDate(editDate);
  const dateBtn = byId("editDateBtn");
  dateBtn.textContent = dateText;
  dateBtn.setAttribute("aria-label", `${t.editDate} ${t.dateSet(dateText)}`);

  const slotSelect = byId<HTMLElement & { value: string }>("editSlot");
  if (editKind === "overtime") {
    slotSelect.replaceChildren(...OVERTIME_SLOTS.map((slot) => new Option(overtimeSlotLabel(slot), slot)));
    slotSelect.setAttribute("value", editSlot);
    const used = store.usages.some((item) => item.overtimeId === editId);
    byId("editStatusField").hidden = used;
    if (!used) {
      const statusSelect = byId<HTMLElement & { value: string }>("editStatus");
      const choices: OvertimeStatus[] = ["unapplied", "unused", "expired"];
      statusSelect.replaceChildren(...choices.map((status) => new Option(statusLabel(status), status)));
      statusSelect.setAttribute("value", editOvertimeStatus);
    }
    byId("editOvertimeField").hidden = true;
    setText("editNoAvailable", "");
    const slot = editSlot as OvertimeSlot;
    const conflict = overtimeAt(store, editDate, slot);
    setText("editSlotHint", conflict && conflict.id !== editId ? t.overtimeSlotTaken(overtimeSlotLabel(slot)) : "");
  } else {
    slotSelect.replaceChildren(...HALF_SLOTS.map((slot) => new Option(halfLabel(slot), slot)));
    slotSelect.setAttribute("value", editSlot);
    byId("editStatusField").hidden = true;
    if (editKind === "leave") {
      byId("editOvertimeField").hidden = false;
      const current = store.overtimes.find((item) => item.id === editOvertimeId);
      const candidates = [current, ...availableOvertimes(store).filter((item) => item.id !== editOvertimeId)];
      const options = await Promise.all(
        candidates
          .filter((item): item is Overtime => Boolean(item))
          .map(async (item) => new Option(`${await formatDate(item.date)} ${overtimeSlotLabel(item.slot)} ${item.note}`, item.id)),
      );
      const overtimeSelect = byId<HTMLElement & { value: string }>("editOvertime");
      overtimeSelect.replaceChildren(...options);
      if (!options.some((option) => option.value === editOvertimeId)) editOvertimeId = options[0]?.value || NO_OVERTIME;
      overtimeSelect.setAttribute("value", editOvertimeId);
      setText("editNoAvailable", options.length ? "" : t.usageNoAvailable);
      const slot = editSlot as HalfSlot;
      const conflict = usageForHalfDay(store, editDate, slot);
      setText("editSlotHint", conflict && conflict.id !== editId ? t.usageSlotTaken(halfLabel(slot)) : "");
    } else {
      byId("editOvertimeField").hidden = true;
      setText("editNoAvailable", "");
      const slot = editSlot as HalfSlot;
      const conflict = editKind === "late" ? lateAt(store, editDate, slot) : absentAt(store, editDate, slot);
      const taken = editKind === "late" ? t.lateSlotTaken : t.absentSlotTaken;
      setText("editSlotHint", conflict && conflict.id !== editId ? taken(halfLabel(slot)) : "");
    }
  }
  byId<HTMLInputElement>("editNote").value = editNote;
}

async function saveEdit(): Promise<void> {
  if (!editKind || !editId) return;
  const fresh = await load();
  const slot = editSlot;

  if (editKind === "overtime") {
    if (!(OVERTIME_SLOTS as readonly string[]).includes(slot)) return;
    const entry = fresh.overtimes.find((item) => item.id === editId);
    if (!entry) {
      closeEdit();
      await reload();
      return;
    }
    const overtimeSlot = slot as OvertimeSlot;
    const conflict = overtimeAt(fresh, editDate, overtimeSlot);
    if (conflict && conflict.id !== editId) {
      await nt.ui.toast(w().overtimeSlotTaken(overtimeSlotLabel(overtimeSlot)));
      return;
    }
    const used = fresh.usages.some((item) => item.overtimeId === editId);
    await saveOvertime({
      ...entry,
      date: editDate,
      slot: overtimeSlot,
      note: editNote.trim(),
      status: used ? entry.status : editOvertimeStatus,
    });
    await nt.ui.toast(w().saved);
    selectedDay = editDate;
    month = monthOf(editDate);
    closeEdit();
    await reload();
    return;
  }

  if (editKind === "leave") {
    if (!(HALF_SLOTS as readonly string[]).includes(slot)) return;
    const entry = fresh.usages.find((item) => item.id === editId && item.type === "leave");
    if (!entry) {
      closeEdit();
      await reload();
      return;
    }
    const halfSlot = slot as HalfSlot;
    const conflict = usageForHalfDay(fresh, editDate, halfSlot);
    if (conflict && conflict.id !== editId) {
      await nt.ui.toast(w().usageSlotTaken(halfLabel(halfSlot)));
      return;
    }
    const overtime = fresh.overtimes.find(
      (item) => item.id === editOvertimeId && (item.id === entry.overtimeId || item.status === "unused"),
    );
    if (!overtime) {
      await nt.ui.toast(w().conflict);
      return;
    }
    const note = editNote.trim();
    const ops: PluginOp[] = [];
    if (entry.taskId) {
      const { tasks } = await nt.data();
      if (tasks.some((task) => task.id === entry.taskId)) {
        const formattedDate = await formatDate(editDate);
        const title = `${formattedDate}${weekdayLong(editDate, lang())}${halfLabel(halfSlot)}${eventLabel("leave")}`;
        const detail = `${await formatDate(overtime.date)} ${overtimeSlotLabel(overtime.slot)} ${overtime.note}`.trim();
        ops.push({
          op: "task.update",
          id: entry.taskId,
          title,
          description: w().taskDescription(detail),
          due: { date: editDate },
        });
      }
    }
    if (ops.length) await nt.apply(ops);
    if (entry.overtimeId !== overtime.id) {
      const old = fresh.overtimes.find((item) => item.id === entry.overtimeId);
      if (old && (old.status === "leave_used" || old.status === "comp_used")) await saveOvertime({ ...old, status: "unused" });
      await saveOvertime({ ...overtime, status: "leave_used" });
    }
    await saveUsage({ ...entry, date: editDate, slot: halfSlot, overtimeId: overtime.id, note });
    await nt.ui.toast(w().saved);
    selectedDay = editDate;
    month = monthOf(editDate);
    closeEdit();
    await reload();
    return;
  }

  if (!(HALF_SLOTS as readonly string[]).includes(slot)) return;
  const halfSlot = slot as HalfSlot;
  if (editKind === "late") {
    const entry = fresh.lates.find((item) => item.id === editId);
    if (!entry) {
      closeEdit();
      await reload();
      return;
    }
    const conflict = lateAt(fresh, editDate, halfSlot);
    if (conflict && conflict.id !== editId) {
      await nt.ui.toast(w().lateSlotTaken(halfLabel(halfSlot)));
      return;
    }
    await saveLate({ ...entry, date: editDate, slot: halfSlot, note: editNote.trim() });
  } else {
    const entry = fresh.absents.find((item) => item.id === editId);
    if (!entry) {
      closeEdit();
      await reload();
      return;
    }
    const conflict = absentAt(fresh, editDate, halfSlot);
    if (conflict && conflict.id !== editId) {
      await nt.ui.toast(w().absentSlotTaken(halfLabel(halfSlot)));
      return;
    }
    await saveAbsent({ ...entry, date: editDate, slot: halfSlot, note: editNote.trim() });
  }
  await nt.ui.toast(w().saved);
  selectedDay = editDate;
  month = monthOf(editDate);
  closeEdit();
  await reload();
}

async function drawDayList(): Promise<void> {
  setText("dayTitle", `${await formatDate(selectedDay)} ${weekdayLong(selectedDay, lang())} · ${w().dayTitle}`);
  const events = store.events.filter((event) => event.date === selectedDay);
  const rows = await Promise.all(events.map(eventRow));
  byId("dayList").replaceChildren(...(rows.length ? rows : [emptyNode(w().noDayEvents)]));
}

async function overtimeRow(entry: Overtime): Promise<HTMLElement> {
  const row = ntEl("nt-row");
  row.append(`${await formatDate(entry.date)} · ${overtimeSlotLabel(entry.slot)}`);
  const sub = el("span");
  sub.slot = "sub";
  sub.textContent = entry.note || eventLabel("overtime");
  row.append(sub);
  const end = el("span", "row-end");
  end.slot = "end";
  end.append(ntBadge(statusLabel(entry.status), overtimeStatusColor(entry.status)));
  end.append(...overtimeActionButtons(entry));
  row.append(end);
  return row;
}

/** Shared overtime controls for both the overtime menu list and the calendar day list. */
function overtimeActionButtons(entry: Overtime): HTMLElement[] {
  const buttons: HTMLElement[] = [];
  const used = store.usages.some((usage) => usage.overtimeId === entry.id);
  if (used) return buttons;
  if (entry.status === "unapplied") {
    const apply = ntButton(w().statusApply, "text");
    apply.addEventListener("click", () => void markApplied(entry));
    buttons.push(apply);
  }
  if (entry.status !== "comp_used" && entry.status !== "leave_used") {
    const status = ntButton(w().statusEdit, "text");
    status.addEventListener("click", () => void editStatus(entry, status));
    const remove = ntButton(w().remove, "danger");
    remove.addEventListener("click", () => void deleteOvertime(entry));
    buttons.push(status, remove);
  }
  return buttons;
}

async function drawOvertimes(): Promise<void> {
  setText("otListTitle", `${w().overtimeList} · ${availableOvertimes(store).length} ${w().halfCredits}`);
  const rows = await Promise.all(store.overtimes.map(overtimeRow));
  byId("otList").replaceChildren(...(rows.length ? rows : [emptyNode(w().overtimeEmpty)]));
}

async function usageRow(entry: Usage): Promise<HTMLElement> {
  const row = ntEl("nt-row");
  row.append(`${await formatDate(entry.date)} · ${eventLabel(entry.type)} · ${halfLabel(entry.slot)}`);
  const sub = el("span");
  sub.slot = "sub";
  sub.textContent = await eventSub(entry);
  row.append(sub);
  const end = el("span", "row-end");
  end.slot = "end";
  end.append(ntBadge(eventLabel(entry.type), eventColor(entry.type)));
  end.append(...usageTaskButtons(entry), cancelButton(entry));
  row.append(end);
  return row;
}

async function lateRow(entry: Late): Promise<HTMLElement> {
  const row = ntEl("nt-row");
  row.append(`${await formatDate(entry.date)} · ${eventLabel("late")} · ${halfLabel(entry.slot)}`);
  const sub = el("span");
  sub.slot = "sub";
  sub.textContent = entry.note || eventLabel("late");
  row.append(sub);
  const end = el("span", "row-end");
  end.slot = "end";
  const edit = ntButton(w().edit, "text");
  edit.addEventListener("click", () => void openEdit(entry));
  const remove = ntButton(w().remove, "danger");
  remove.addEventListener("click", () => void deleteLate(entry));
  end.append(edit, remove);
  row.append(end);
  return row;
}

async function absentRow(entry: Absent): Promise<HTMLElement> {
  const row = ntEl("nt-row");
  row.append(`${await formatDate(entry.date)} · ${eventLabel("absent")} · ${halfLabel(entry.slot)}`);
  const sub = el("span");
  sub.slot = "sub";
  sub.textContent = entry.note || eventLabel("absent");
  row.append(sub);
  const end = el("span", "row-end");
  end.slot = "end";
  const edit = ntButton(w().edit, "text");
  edit.addEventListener("click", () => void openEdit(entry));
  const remove = ntButton(w().remove, "danger");
  remove.addEventListener("click", () => void deleteAbsent(entry));
  end.append(edit, remove);
  row.append(end);
  return row;
}

async function drawUsages(type: UsageType): Promise<void> {
  const available = availableOvertimes(store);
  const select = byId<HTMLElement & { value: string }>("usOvertime");
  const options = await Promise.all(
    available.map(async (entry) => new Option(`${await formatDate(entry.date)} ${overtimeSlotLabel(entry.slot)} ${entry.note}`, entry.id)),
  );
  select.replaceChildren(...(options.length ? options : [new Option(w().usageOvertimePh, NO_OVERTIME)]));
  if (!available.some((entry) => entry.id === selectedOvertimeId[type])) selectedOvertimeId[type] = available[0]?.id || NO_OVERTIME;
  select.setAttribute("value", selectedOvertimeId[type]);
  setText("usNoAvailable", available.length ? "" : w().usageNoAvailable);
  const taken = usageForHalfDay(store, usageDate[type], usageSlot[type]);
  setText("usSlotHint", taken ? w().usageSlotTaken(halfLabel(usageSlot[type])) : "");

  const entries = store.usages.filter((entry) => entry.type === type);
  setText("usListTitle", `${type === "comp" ? w().usageListComp : w().usageListLeave} · ${entries.length}`);
  const rows = await Promise.all(entries.map(usageRow));
  byId("usList").replaceChildren(...(rows.length ? rows : [emptyNode(w().usageEmpty)]));
}

async function drawLateList(): Promise<void> {
  setText("lateListTitle", `${w().lateList} · ${store.lates.length}`);
  const rows = await Promise.all(store.lates.map(lateRow));
  byId("lateList").replaceChildren(...(rows.length ? rows : [emptyNode(w().lateEmpty)]));
}

async function drawAbsentList(): Promise<void> {
  setText("absentListTitle", `${w().absentList} · ${store.absents.length}`);
  const rows = await Promise.all(store.absents.map(absentRow));
  byId("absentList").replaceChildren(...(rows.length ? rows : [emptyNode(w().absentEmpty)]));
}

async function createOvertime(date: string, slot: OvertimeSlot, note: string): Promise<boolean> {
  const fresh = await load();
  if (overtimeAt(fresh, date, slot)) {
    await nt.ui.toast(w().overtimeSlotTaken(overtimeSlotLabel(slot)));
    return false;
  }
  await saveOvertime({ id: nt.id(), type: "overtime", date, slot, note, status: "unapplied", createdAt: Date.now() });
  await nt.ui.toast(w().saved);
  await reload();
  return true;
}

async function addOvertimeFromMain(): Promise<void> {
  const slotValue = byId<HTMLElement & { value: string }>("otSlot").value;
  const slot = (OVERTIME_SLOTS as readonly string[]).includes(slotValue) ? (slotValue as OvertimeSlot) : "morning";
  const note = byId<HTMLInputElement>("otNote").value.trim();
  byId<HTMLInputElement>("otNote").value = "";
  await createOvertime(overtimeDate, slot, note);
}

async function markApplied(entry: Overtime): Promise<void> {
  await saveOvertime({ ...entry, status: "unused" });
  await nt.ui.toast(w().saved);
  await reload();
}

async function editStatus(entry: Overtime, at: Element): Promise<void> {
  const choices: OvertimeStatus[] = ["unapplied", "unused", "expired"];
  const picked = await nt.ui.choose(
    choices.map((status) => ({ value: status, label: statusLabel(status) })),
    { at, value: entry.status },
  );
  if (!picked || !(OVERTIME_STATUSES as readonly string[]).includes(picked)) return;
  await saveOvertime({ ...entry, status: picked as OvertimeStatus });
  await nt.ui.toast(w().saved);
  await reload();
}

async function deleteOvertime(entry: Overtime): Promise<void> {
  if (store.usages.some((usage) => usage.overtimeId === entry.id)) {
    await nt.ui.toast(w().cannotDeleteUsed);
    return;
  }
  if (!(await nt.ui.confirm(w().removeAsk(eventLabel("overtime"))))) return;
  await removeOvertime(entry.id);
  await nt.ui.toast(w().deleted);
  await reload();
}

async function createUsage(type: UsageType, date: string, slot: HalfSlot, overtimeId: string, note: string): Promise<boolean> {
  const fresh = await load();
  if (usageForHalfDay(fresh, date, slot)) {
    await nt.ui.toast(w().usageSlotTaken(halfLabel(slot)));
    return false;
  }
  const overtime = fresh.overtimes.find((entry) => entry.id === overtimeId && entry.status === "unused");
  if (!overtime) {
    await nt.ui.toast(w().conflict);
    await reload();
    return false;
  }
  const id = nt.id();
  const taskId = nt.id();
  const status: OvertimeStatus = type === "comp" ? "comp_used" : "leave_used";

  const formattedDate = await formatDate(date);
  const title = `${formattedDate}${weekdayLong(date, lang())}${halfLabel(slot)}${eventLabel(type)}`;
  const detail = `${await formatDate(overtime.date)} ${overtimeSlotLabel(overtime.slot)} ${overtime.note}`.trim();
  const ops: PluginOp[] = [
    {
      op: "task.create",
      id: taskId,
      title,
      description: w().taskDescription(detail),
      due: { date },
    },
  ];
  await nt.apply(ops);

  await saveOvertime({ ...overtime, status });
  await saveUsage({ id, type, date, slot, overtimeId: overtime.id, note, taskId, createdAt: Date.now() });
  await nt.ui.toast(w().saved);
  await reload();
  return true;
}

async function addUsageFromMain(): Promise<void> {
  const type = currentUsageType();
  const overtimeId = selectedOvertimeId[type];
  if (!overtimeId || overtimeId === NO_OVERTIME) {
    await nt.ui.toast(w().usageNoAvailable);
    return;
  }
  const slotValue = byId<HTMLElement & { value: string }>("usSlot").value;
  const slot: HalfSlot = slotValue === "pm" ? "pm" : "am";
  const note = byId<HTMLInputElement>("usNote").value.trim();
  byId<HTMLInputElement>("usNote").value = "";
  await createUsage(type, usageDate[type], slot, overtimeId, note);
}

async function cancelUsage(entry: Usage): Promise<void> {
  const isComp = entry.type === "comp";
  const ask = isComp ? w().cancelAsk : w().cancelLeaveAsk;
  if (!(await nt.ui.confirm(ask))) return;
  const fresh = await load();
  const ops: PluginOp[] = [];
  if (entry.taskId) {
    const { tasks } = await nt.data();
    if (tasks.some((task) => task.id === entry.taskId)) ops.push({ op: "task.delete", id: entry.taskId });
  }
  if (ops.length) await nt.apply(ops);
  const overtime = fresh.overtimes.find((item) => item.id === entry.overtimeId);
  if (overtime && (overtime.status === "comp_used" || overtime.status === "leave_used")) {
    await saveOvertime({ ...overtime, status: "unused" });
  }
  await removeUsage(entry.id);
  taskIds.delete(entry.taskId);
  await nt.ui.toast(isComp ? w().cancelled : w().cancelledLeave);
  await reload();
}

async function createLate(date: string, slot: HalfSlot, note: string): Promise<boolean> {
  const fresh = await load();
  if (lateAt(fresh, date, slot)) {
    await nt.ui.toast(w().lateSlotTaken(halfLabel(slot)));
    return false;
  }
  await saveLate({ id: nt.id(), type: "late", date, slot, note, createdAt: Date.now() });
  await nt.ui.toast(w().saved);
  await reload();
  return true;
}

async function addLateFromMain(): Promise<void> {
  const note = byId<HTMLInputElement>("lateNote").value.trim();
  byId<HTMLInputElement>("lateNote").value = "";
  await createLate(lateDate, lateSlot, note);
}

async function deleteLate(entry: Late): Promise<void> {
  if (!(await nt.ui.confirm(w().removeAsk(eventLabel("late"))))) return;
  await removeLate(entry.id);
  await nt.ui.toast(w().deleted);
  await reload();
}

async function createAbsent(date: string, slot: HalfSlot, note: string): Promise<boolean> {
  const fresh = await load();
  if (absentAt(fresh, date, slot)) {
    await nt.ui.toast(w().absentSlotTaken(halfLabel(slot)));
    return false;
  }
  await saveAbsent({ id: nt.id(), type: "absent", date, slot, note, createdAt: Date.now() });
  await nt.ui.toast(w().saved);
  await reload();
  return true;
}

async function addAbsentFromMain(): Promise<void> {
  const note = byId<HTMLInputElement>("absentNote").value.trim();
  byId<HTMLInputElement>("absentNote").value = "";
  await createAbsent(absentDate, absentSlot, note);
}

async function deleteAbsent(entry: Absent): Promise<void> {
  if (!(await nt.ui.confirm(w().removeAsk(eventLabel("absent"))))) return;
  await removeAbsent(entry.id);
  await nt.ui.toast(w().deleted);
  await reload();
}

function openQuick(): void {
  quickDate = selectedDay;
  byId("quickOverlay").hidden = false;
  void drawQuickForm();
}

function closeQuick(): void {
  byId("quickOverlay").hidden = true;
}

async function addQuick(): Promise<void> {
  const note = byId<HTMLInputElement>("quickNote").value.trim();
  let ok = false;
  if (quickType === "overtime") {
    ok = await createOvertime(quickDate, quickOtSlot, note);
  } else if (quickType === "late") {
    ok = await createLate(quickDate, lateSlot, note);
  } else if (quickType === "absent") {
    ok = await createAbsent(quickDate, absentSlot, note);
  } else if (!quickOvertimeId || quickOvertimeId === NO_OVERTIME) {
    await nt.ui.toast(w().usageNoAvailable);
    return;
  } else {
    ok = await createUsage(quickType, quickDate, quickHalfSlot, quickOvertimeId, note);
  }
  if (ok) {
    byId<HTMLInputElement>("quickNote").value = "";
    closeQuick();
  }
}

async function importFromTask(taskId: string, target: ImportTarget): Promise<void> {
  const { tasks } = await nt.data();
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    await nt.ui.toast(w().taskNotFound);
    return;
  }
  const draft = parseOvertimeTask(task);
  if (target === "main") {
    overtimeDate = draft.date;
    byId<HTMLElement & { value: string }>("otSlot").setAttribute("value", draft.slot);
    byId<HTMLInputElement>("otNote").value = draft.note;
  } else {
    quickType = "overtime";
    quickDate = draft.date;
    quickOtSlot = draft.slot;
    byId<HTMLInputElement>("quickNote").value = draft.note;
  }
  await nt.ui.toast(draft.dateFound ? w().taskImported : w().taskNoDate);
  applyLanguage();
  await Promise.all([drawDates(), drawQuickForm()]);
}

async function pickTaskInto(target: ImportTarget): Promise<void> {
  const taskId = await nt.ui.pickTask();
  if (!taskId) return;
  await importFromTask(taskId, target);
}

async function archive(): Promise<void> {
  const targets = store.overtimes.filter((entry) => entry.status === "unused" || entry.status === "unapplied");
  if (!targets.length) {
    await nt.ui.toast(w().archiveNone);
    return;
  }
  if (!(await nt.ui.confirm(w().archiveAsk(targets.length)))) return;
  for (const entry of targets) await saveOvertime({ ...entry, status: "expired" });
  await nt.ui.toast(w().archived(targets.length));
  await reload();
}

async function pickDate(update: (date: string) => void): Promise<void> {
  const picked = await nt.ui.pickDate();
  if (!picked) return;
  update(picked);
  await drawDates();
}

function switchTab(value: string): void {
  if (value !== "calendar" && value !== "overtime" && value !== "comp" && value !== "leave" && value !== "late" && value !== "absent" && value !== "stats") return;
  tab = value;
  applyLanguage();
  drawTabs();
  void Promise.all([drawDates(), drawUsages(currentUsageType())]);
}

function attach(): void {
  attachStats(() => void clearAll());
  byId("tabs").addEventListener("change", (event) => {
    switchTab((event.target as HTMLElement & { value: string }).value);
  });
  byId("tabsSelect").addEventListener("change", (event) => {
    switchTab((event.target as HTMLElement & { value: string }).value);
  });
  for (const [id, type] of [
    ["quickTypeOt", "overtime"],
    ["quickTypeComp", "comp"],
    ["quickTypeLeave", "leave"],
    ["quickTypeLate", "late"],
    ["quickTypeAbsent", "absent"],
  ] as [string, EventType][]) {
    byId(id).addEventListener("click", () => {
      quickType = type;
      applyLanguage();
      void drawQuickForm();
    });
  }
  byId("quickSlot").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    if (quickType === "overtime" && (OVERTIME_SLOTS as readonly string[]).includes(value)) quickOtSlot = value as OvertimeSlot;
    if ((quickType === "comp" || quickType === "leave") && (HALF_SLOTS as readonly string[]).includes(value)) quickHalfSlot = value as HalfSlot;
    if (quickType === "late" && (HALF_SLOTS as readonly string[]).includes(value)) lateSlot = value as HalfSlot;
    if (quickType === "absent" && (HALF_SLOTS as readonly string[]).includes(value)) absentSlot = value as HalfSlot;
    void drawQuickForm();
  });
  byId("quickOvertime").addEventListener("change", (event) => {
    quickOvertimeId = (event.target as HTMLElement & { value: string }).value;
  });
  byId("quickOpenBtn").addEventListener("click", openQuick);
  byId("quickCloseBtn").addEventListener("click", closeQuick);
  byId("quickBackdrop").addEventListener("click", closeQuick);
  byId("quickDateBtn").addEventListener("click", () => void pickDate((date) => { quickDate = date; void drawQuickForm(); }));
  byId("quickAddBtn").addEventListener("click", () => void addQuick());
  byId("quickImportBtn").addEventListener("click", () => void pickTaskInto("quick"));
  byId("editDateBtn").addEventListener("click", () => void pickDate((date) => { editDate = date; void drawEdit(); }));
  byId("editSlot").addEventListener("change", (event) => {
    editSlot = (event.target as HTMLElement & { value: string }).value;
    void drawEdit();
  });
  byId("editStatus").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    if ((OVERTIME_STATUSES as readonly string[]).includes(value)) editOvertimeStatus = value as OvertimeStatus;
  });
  byId("editOvertime").addEventListener("change", (event) => {
    editOvertimeId = (event.target as HTMLElement & { value: string }).value;
  });
  byId("editNote").addEventListener("input", (event) => {
    editNote = (event.target as HTMLInputElement).value;
  });
  byId("editSaveBtn").addEventListener("click", () => void saveEdit());
  byId("editCancelBtn").addEventListener("click", closeEdit);
  byId("otImportBtn").addEventListener("click", () => void pickTaskInto("main"));
  byId("usOvertime").addEventListener("change", (event) => {
    selectedOvertimeId[currentUsageType()] = (event.target as HTMLElement & { value: string }).value;
  });
  byId("usSlot").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    if ((HALF_SLOTS as readonly string[]).includes(value)) usageSlot[currentUsageType()] = value as HalfSlot;
    void drawUsages(currentUsageType());
  });
  byId("prevMonthBtn").addEventListener("click", () => {
    month = shiftMonth(month, -1);
    void drawCalendar();
  });
  byId("nextMonthBtn").addEventListener("click", () => {
    month = shiftMonth(month, 1);
    void drawCalendar();
  });
  byId("thisMonthBtn").addEventListener("click", () => {
    month = monthOf(today());
    selectedDay = today();
    quickDate = today();
    void drawCalendar();
    void drawDayList();
    void drawDates();
  });
  byId("archiveBtn").addEventListener("click", () => void archive());
  byId("otDateBtn").addEventListener("click", () => void pickDate((date) => { overtimeDate = date; void drawSlotHints(); }));
  byId("usDateBtn").addEventListener("click", () => void pickDate((date) => { usageDate[currentUsageType()] = date; void drawUsages(currentUsageType()); }));
  byId("lateDateBtn").addEventListener("click", () => void pickDate((date) => { lateDate = date; void drawSlotHints(); }));
  byId("lateSlot").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    if ((HALF_SLOTS as readonly string[]).includes(value)) lateSlot = value as HalfSlot;
    void drawSlotHints();
  });
  byId("absentDateBtn").addEventListener("click", () => void pickDate((date) => { absentDate = date; void drawSlotHints(); }));
  byId("absentSlot").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    if ((HALF_SLOTS as readonly string[]).includes(value)) absentSlot = value as HalfSlot;
    void drawSlotHints();
  });
  byId("otSlot").addEventListener("change", () => void drawSlotHints());
  byId("otAddBtn").addEventListener("click", () => void addOvertimeFromMain());
  byId("usAddBtn").addEventListener("click", () => void addUsageFromMain());
  byId("lateAddBtn").addEventListener("click", () => void addLateFromMain());
  byId("absentAddBtn").addEventListener("click", () => void addAbsentFromMain());
  for (const id of ["otNote", "usNote", "lateNote", "absentNote", "quickNote"]) {
    byId<HTMLInputElement>(id).addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      void (id === "otNote" ? addOvertimeFromMain() : id === "usNote" ? addUsageFromMain() : id === "absentNote" ? addAbsentFromMain() : id === "quickNote" ? addQuick() : addLateFromMain());
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !byId("quickOverlay").hidden) closeQuick();
  });
}

async function clearAll(): Promise<void> {
  if (!(await nt.ui.confirm(w().clearAllAsk))) return;
  const fresh = await load();
  const ops: PluginOp[] = [];
  for (const usage of fresh.usages) {
    if (usage.taskId && taskIds.has(usage.taskId)) ops.push({ op: "task.delete", id: usage.taskId });
  }
  if (ops.length) await nt.apply(ops);
  await clearAllEvents();
  await nt.ui.toast(w().clearedAll);
  await reload();
}

async function reload(): Promise<void> {
  taskIds = await loadTaskIds();
  const now = today();
  if (now !== lastToday) {
    lastToday = now;
    overtimeDate = now;
    usageDate = { comp: now, leave: now };
    lateDate = now;
    absentDate = now;
    selectedDay = now;
    quickDate = now;
    month = monthOf(now);
  }
  store = await load();
  await publishCard(store);
  document.body.classList.toggle("narrow", nt.context.layout === "narrow");
  let taskToImport = "";
  if (nt.context.task && !autoImported) {
    autoImported = true;
    tab = "overtime";
    taskToImport = nt.context.task;
  }
  applyLanguage();
  drawTabs();
  await Promise.all([
    drawDates(),
    drawCalendar(),
    drawDayList(),
    drawOvertimes(),
    drawUsages(currentUsageType()),
    drawSlotHints(),
    drawLateList(),
    drawAbsentList(),
    drawStats(store),
    drawQuickForm(),
    drawEdit(),
  ]);
  if (taskToImport) await importFromTask(taskToImport, "main");
  drawAtMidnight(() => void reload());
}

attach();
void reload();
nt.on("data", () => void reload());
nt.on("context", () => void reload());
