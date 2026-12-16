import { byId, el, ntBadge, ntButton, ntEl } from "./dom";
import { currentLang, words, type Lang, type Words } from "./i18n";
import {
  EVENT_TYPES,
  OVERTIME_STATUSES,
  overtimeStatusColor,
  type AnyEvent,
  type EventType,
  type HalfSlot,
  type OvertimeSlot,
  type OvertimeStatus,
  type Store,
} from "./model";

type TypeFilter = "all" | EventType;
type StatusFilter = "all" | OvertimeStatus;

let store: Store = { overtimes: [], usages: [], lates: [], absents: [], events: [] };
let typeFilter: TypeFilter = "all";
let statusFilter: StatusFilter = "all";
let from = "";
let to = "";
let keyword = "";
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

function emptyNode(text: string): HTMLElement {
  const node = ntEl("nt-empty", text);
  node.setAttribute("icon", "circle-check");
  return node;
}

function applyLanguage(): void {
  formatted.clear();
  const t = w();
  setText("statsTitle", t.statsTitle);
  setText("statsSubtitle", t.statsSubtitle);
  setText("filterTypeLabel", t.filterType);
  setText("filterStatusLabel", t.filterStatus);
  setText("filterKeywordLabel", t.filterKeyword);
  setText("filterFromLabel", t.filterFrom);
  setText("filterToLabel", t.filterTo);
  setText("filterNote", t.filterNote);
  setText("listTitle", t.statsListTitle);
  byId<HTMLInputElement>("filterKeyword").placeholder = t.filterKeywordPh;
  byId("clearBtn").textContent = t.filterClear;
  byId("clearAllBtn").textContent = t.clearAll;

  const types = byId<HTMLElement & { value: string }>("filterType");
  const currentType = types.getAttribute("value") || typeFilter;
  const typeOptions = Array.from(types.querySelectorAll("option"));
  const values: TypeFilter[] = ["all", ...EVENT_TYPES];
  typeOptions.forEach((option, index) => {
    option.value = values[index];
    option.textContent = index === 0 ? t.filterAll : eventLabel(values[index] as EventType);
  });
  types.setAttribute("value", currentType);

  const statuses = byId<HTMLElement & { value: string }>("filterStatus");
  const currentStatus = statuses.getAttribute("value") || statusFilter;
  statuses.replaceChildren(
    new Option(t.filterAllStatus, "all"),
    ...OVERTIME_STATUSES.map((status) => new Option(statusLabel(status), status)),
  );
  statuses.setAttribute("value", currentStatus);
}

async function drawSummary(): Promise<void> {
  const t = w();
  const available = store.overtimes.filter((entry) => entry.status === "unused").length;
  const unapplied = store.overtimes.filter((entry) => entry.status === "unapplied").length;
  const expired = store.overtimes.filter((entry) => entry.status === "expired").length;
  const comp = store.usages.filter((entry) => entry.type === "comp").length;
  const leave = store.usages.filter((entry) => entry.type === "leave").length;
  const kpis: [string, string][] = [
    [t.sumAvailable, String(available)],
    [t.sumUnapplied, String(unapplied)],
    [t.sumExpired, String(expired)],
    [t.sumOvertime, String(store.overtimes.length)],
    [t.sumComp, String(comp)],
    [t.sumLeave, String(leave)],
    [t.sumLate, String(store.lates.length)],
    [t.sumAbsent, String(store.absents.length)],
    [t.sumUsed, String(comp + leave)],
  ];
  byId("summary").replaceChildren(
    ...kpis.map(([label, value]) => {
      const card = el("div", "kpi");
      card.append(el("span", "muted", label), el("span", "", value));
      return card;
    }),
  );
}

async function drawFilters(): Promise<void> {
  const t = w();
  byId<HTMLElement & { value: string }>("filterType").setAttribute("value", typeFilter);
  byId<HTMLElement & { value: string }>("filterStatus").setAttribute("value", statusFilter);
  byId<HTMLInputElement>("filterKeyword").value = keyword;
  const fromButton = byId("filterFromBtn");
  fromButton.textContent = from ? await formatDate(from) : t.pickDate;
  fromButton.setAttribute("aria-label", `${t.filterFrom} ${from ? t.dateSet(from) : ""}`.trim());
  const toButton = byId("filterToBtn");
  toButton.textContent = to ? await formatDate(to) : t.pickDate;
  toButton.setAttribute("aria-label", `${t.filterTo} ${to ? t.dateSet(to) : ""}`.trim());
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
  return `${eventLabel(event.type)}：${date} ${overtimeSlotLabel(overtime.slot)} ${overtime.note}`;
}

function matches(event: AnyEvent): boolean {
  if (typeFilter !== "all" && event.type !== typeFilter) return false;
  if (statusFilter !== "all" && (event.type !== "overtime" || event.status !== statusFilter)) return false;
  if (from && event.date < from) return false;
  if (to && event.date > to) return false;
  if (!keyword.trim()) return true;
  const haystack = [
    eventLabel(event.type),
    event.type === "overtime" ? statusLabel(event.status) : "",
    event.type === "overtime" ? overtimeSlotLabel(event.slot) : "",
    event.type === "comp" || event.type === "leave" || event.type === "late" || event.type === "absent" ? halfLabel(event.slot) : "",
    "note" in event ? event.note : "",
    event.type === "comp" || event.type === "leave" ? (store.overtimes.find((entry) => entry.id === event.overtimeId)?.note ?? "") : "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(keyword.trim().toLowerCase());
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
  if (event.type === "comp" && event.taskId) {
    const open = ntButton(w().openTask, "text");
    open.addEventListener("click", () => void nt.ui.open(event.taskId));
    end.append(open);
  }
  row.append(end);
  return row;
}

async function drawList(): Promise<void> {
  const events = store.events.filter(matches);
  setText("listCount", w().statsCount(events.length));
  const rows = await Promise.all(events.map(eventRow));
  byId("eventList").replaceChildren(...(rows.length ? rows : [emptyNode(w().statsEmpty)]));
}

/** The statistics section lives in index.html; the main page supplies the freshly loaded store. */
export async function drawStats(data: Store): Promise<void> {
  store = data;
  applyLanguage();
  await Promise.all([drawSummary(), drawFilters(), drawList()]);
}

export function attachStats(onClearAll: () => void): void {
  byId("clearAllBtn").addEventListener("click", onClearAll);
  byId("filterType").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    typeFilter = value === "all" || (EVENT_TYPES as readonly string[]).includes(value) ? (value as TypeFilter) : "all";
    void drawFilters();
    void drawList();
  });
  byId("filterStatus").addEventListener("change", (event) => {
    const value = (event.target as HTMLElement & { value: string }).value;
    statusFilter = value === "all" || (OVERTIME_STATUSES as readonly string[]).includes(value) ? (value as StatusFilter) : "all";
    void drawList();
  });
  byId<HTMLInputElement>("filterKeyword").addEventListener("input", (event) => {
    keyword = (event.target as HTMLInputElement).value;
    void drawList();
  });
  byId("filterFromBtn").addEventListener("click", () => void nt.ui.pickDate().then((date) => {
    if (!date) return;
    from = date;
    void drawFilters();
    void drawList();
  }));
  byId("filterToBtn").addEventListener("click", () => void nt.ui.pickDate().then((date) => {
    if (!date) return;
    to = date;
    void drawFilters();
    void drawList();
  }));
  byId("clearBtn").addEventListener("click", () => {
    typeFilter = "all";
    statusFilter = "all";
    from = "";
    to = "";
    keyword = "";
    void drawFilters();
    void drawList();
  });
}
