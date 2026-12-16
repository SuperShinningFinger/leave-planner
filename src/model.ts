import type { Json } from "@nexttodo/plugin";

export type OvertimeSlot = "morning" | "noon" | "afternoon" | "evening";
export type HalfSlot = "am" | "pm";
export type OvertimeStatus = "unapplied" | "unused" | "comp_used" | "leave_used" | "expired";
export type EventType = "overtime" | "comp" | "leave" | "late" | "absent";

export interface Overtime {
  id: string;
  type: "overtime";
  date: string;
  slot: OvertimeSlot;
  note: string;
  status: OvertimeStatus;
  createdAt: number;
}

export interface Usage {
  id: string;
  type: "comp" | "leave";
  date: string;
  slot: HalfSlot;
  overtimeId: string;
  note: string;
  taskId: string;
  createdAt: number;
}

export interface Late {
  id: string;
  type: "late";
  date: string;
  slot: HalfSlot;
  note: string;
  createdAt: number;
}

export interface Absent {
  id: string;
  type: "absent";
  date: string;
  slot: HalfSlot;
  note: string;
  createdAt: number;
}

export type AnyEvent = Overtime | Usage | Late | Absent;

export interface Store {
  overtimes: Overtime[];
  usages: Usage[];
  lates: Late[];
  absents: Absent[];
  events: AnyEvent[];
}

export const OVERTIME_SLOTS: readonly OvertimeSlot[] = ["morning", "noon", "afternoon", "evening"];
export const HALF_SLOTS: readonly HalfSlot[] = ["am", "pm"];
export const OVERTIME_STATUSES: readonly OvertimeStatus[] = ["unapplied", "unused", "comp_used", "leave_used", "expired"];
export const EVENT_TYPES: readonly EventType[] = ["overtime", "comp", "leave", "late", "absent"];

const OT_PREFIX = "ot:";
const USE_PREFIX = "use:";
const LATE_PREFIX = "late:";
const ABSENT_PREFIX = "absent:";

export const overtimeKey = (id: string): string => `${OT_PREFIX}${id}`;
export const usageKey = (id: string): string => `${USE_PREFIX}${id}`;
export const lateKey = (id: string): string => `${LATE_PREFIX}${id}`;
export const absentKey = (id: string): string => `${ABSENT_PREFIX}${id}`;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function stamp(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function isDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function oneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

function byDateThenTime(a: AnyEvent, b: AnyEvent): number {
  return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
}

/** One key per record: two devices adding entries cannot overwrite each other's list. */
export async function load(): Promise<Store> {
  const keys = await nt.storage.keys();
  const entries = await Promise.all(keys.map(async (key) => ({ key, value: await nt.storage.get(key) })));
  const overtimes: Overtime[] = [];
  const usages: Usage[] = [];
  const lates: Late[] = [];
  const absents: Absent[] = [];

  for (const { key, value } of entries) {
    const data = asRecord(value);
    if (!data || !isDate(data.date)) continue;
    const id = text(data.id) || key.slice(key.indexOf(":") + 1);
    if (!id) continue;

    if (key.startsWith(OT_PREFIX) && data.type === "overtime" && oneOf(OVERTIME_SLOTS, data.slot) && oneOf(OVERTIME_STATUSES, data.status)) {
      overtimes.push({ id, type: "overtime", date: data.date, slot: data.slot, note: text(data.note), status: data.status, createdAt: stamp(data.createdAt) });
    } else if (key.startsWith(USE_PREFIX) && (data.type === "comp" || data.type === "leave") && oneOf(HALF_SLOTS, data.slot)) {
      usages.push({
        id,
        type: data.type,
        date: data.date,
        slot: data.slot,
        overtimeId: text(data.overtimeId),
        note: text(data.note),
        taskId: text(data.taskId),
        createdAt: stamp(data.createdAt),
      });
    } else if (key.startsWith(LATE_PREFIX) && data.type === "late") {
      lates.push({
        id,
        type: "late",
        date: data.date,
        slot: oneOf(HALF_SLOTS, data.slot) ? data.slot : "am",
        note: text(data.note),
        createdAt: stamp(data.createdAt),
      });
    } else if (key.startsWith(ABSENT_PREFIX) && data.type === "absent") {
      absents.push({
        id,
        type: "absent",
        date: data.date,
        slot: oneOf(HALF_SLOTS, data.slot) ? data.slot : "am",
        note: text(data.note),
        createdAt: stamp(data.createdAt),
      });
    }
  }

  overtimes.sort(byDateThenTime);
  usages.sort(byDateThenTime);
  lates.sort(byDateThenTime);
  absents.sort(byDateThenTime);
  const events: AnyEvent[] = [...overtimes, ...usages, ...lates, ...absents].sort(byDateThenTime);
  return { overtimes, usages, lates, absents, events };
}

export function saveOvertime(entry: Overtime): Promise<void> {
  return nt.storage.set(overtimeKey(entry.id), entry as unknown as NonNullable<Json>);
}

export function saveUsage(entry: Usage): Promise<void> {
  return nt.storage.set(usageKey(entry.id), entry as unknown as NonNullable<Json>);
}

export function saveLate(entry: Late): Promise<void> {
  return nt.storage.set(lateKey(entry.id), entry as unknown as NonNullable<Json>);
}

export function saveAbsent(entry: Absent): Promise<void> {
  return nt.storage.set(absentKey(entry.id), entry as unknown as NonNullable<Json>);
}

export function removeOvertime(id: string): Promise<void> {
  return nt.storage.remove(overtimeKey(id));
}

export function removeUsage(id: string): Promise<void> {
  return nt.storage.remove(usageKey(id));
}

export function removeLate(id: string): Promise<void> {
  return nt.storage.remove(lateKey(id));
}

export function removeAbsent(id: string): Promise<void> {
  return nt.storage.remove(absentKey(id));
}

/** Remove every record owned by this plugin, leaving other plugins' storage untouched. */
export async function clearAllEvents(): Promise<void> {
  const keys = await nt.storage.keys();
  const prefixes = [OT_PREFIX, USE_PREFIX, LATE_PREFIX, ABSENT_PREFIX];
  const owned = keys.filter((key) => prefixes.some((prefix) => key.startsWith(prefix)));
  await Promise.all(owned.map((key) => nt.storage.remove(key)));
}

export function availableOvertimes(store: Store): Overtime[] {
  return store.overtimes.filter((entry) => entry.status === "unused");
}

/** Comp leave and leave share one slot: only one record per date and half day. */
export function usageForHalfDay(store: Store, date: string, slot: HalfSlot): Usage | undefined {
  return store.usages.find((entry) => entry.date === date && entry.slot === slot);
}

/** Overtime has four slots a day; each date + slot allows one entry. */
export function overtimeAt(store: Store, date: string, slot: OvertimeSlot): Overtime | undefined {
  return store.overtimes.find((entry) => entry.date === date && entry.slot === slot);
}

/** A late arrival is a half day: each date + slot allows one entry. */
export function lateAt(store: Store, date: string, slot: HalfSlot): Late | undefined {
  return store.lates.find((entry) => entry.date === date && entry.slot === slot);
}

/** An absence is a half day: each date + slot allows one entry. */
export function absentAt(store: Store, date: string, slot: HalfSlot): Absent | undefined {
  return store.absents.find((entry) => entry.date === date && entry.slot === slot);
}

export function overtimeStatusColor(status: OvertimeStatus): "primary" | "error" | "warn" | "neutral" {
  if (status === "unapplied") return "warn";
  if (status === "unused") return "primary";
  if (status === "comp_used") return "primary";
  if (status === "leave_used") return "neutral";
  return "error";
}
