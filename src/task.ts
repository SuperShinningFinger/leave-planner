import { localDate, pad, today } from "./dates";
import type { OvertimeSlot } from "./model";

export interface TaskLike {
  title: string;
  description: string;
  due?: { date?: string; time?: string } | null;
  start?: string | null;
  start_time?: string;
}

export interface OvertimeDraft {
  date: string;
  slot: OvertimeSlot;
  note: string;
  dateFound: boolean;
}

const SLOT_WORDS: [RegExp, OvertimeSlot][] = [
  [/(晚上|晚间|夜间|夜里|\bevening\b|\bnight\b)/i, "evening"],
  [/(下午|午后|\bafternoon\b|\bpm\b)/i, "afternoon"],
  [/(中午|午间|晌午|\bnoon\b|\blunch\b)/i, "noon"],
  [/(上午|早上|早晨|清晨|\bmorning\b|\bam\b)/i, "morning"],
];

const DATE_WORDS = [
  /\d{4}[-/]\d{1,2}[-/]\d{1,2}/g,
  /\d{1,2}月\d{1,2}日/g,
  /\d{1,2}[\/.]\d{1,2}/g,
  /星期[一二三四五六日天]|周[一二三四五六日天]/g,
];

function validDate(year: number, month: number, day: number): string | null {
  const date = new Date(year, month - 1, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

function nearestYear(month: number, day: number, base: string): string | null {
  const baseTime = localDate(base).getTime();
  const currentYear = localDate(base).getFullYear();
  let best: string | null = null;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const year of [currentYear - 1, currentYear, currentYear + 1]) {
    const value = validDate(year, month, day);
    if (!value) continue;
    const gap = Math.abs(localDate(value).getTime() - baseTime);
    if (gap < bestGap) {
      bestGap = gap;
      best = value;
    }
  }
  return best;
}

function dateFromText(text: string, base: string): string | null {
  const isoMatch = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) return validDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));

  const chinese = text.match(/(\d{4}年)?\s*(\d{1,2})月(\d{1,2})日/);
  if (chinese) {
    if (chinese[1]) return validDate(Number(chinese[1].slice(0, 4)), Number(chinese[2]), Number(chinese[3]));
    return nearestYear(Number(chinese[2]), Number(chinese[3]), base);
  }

  const slash = text.match(/\b(\d{1,2})[\/.](\d{1,2})\b/);
  if (slash) return nearestYear(Number(slash[1]), Number(slash[2]), base);
  return null;
}

function slotFromWords(text: string): OvertimeSlot | null {
  for (const [pattern, slot] of SLOT_WORDS) {
    if (pattern.test(text)) return slot;
  }
  return null;
}

function slotFromTime(time: string | undefined): OvertimeSlot | null {
  const match = time?.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  if (hour < 12) return "morning";
  if (hour < 14) return "noon";
  if (hour < 18) return "afternoon";
  return "evening";
}

function clean(text: string): string {
  let value = text;
  for (const pattern of DATE_WORDS) value = value.replace(pattern, " ");
  for (const [pattern] of SLOT_WORDS) value = value.replace(pattern, " ");
  return value
    .replace(/(?:加班|值班|调休|请假)/g, " ")
    .replace(/\b(?:overtime|comp leave|leave)\b/gi, " ")
    .replace(/^[的年\s,，:：、\-—]+|[的年\s,，:：、\-—]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Turns a picked task into an overtime draft: date, period and what was done. */
export function parseOvertimeTask(task: TaskLike, base = today()): OvertimeDraft {
  const text = `${task.title}\n${task.description || ""}`;
  const explicitDate = task.due?.date || task.start || "";
  const parsedDate = (explicitDate && validDate(Number(explicitDate.slice(0, 4)), Number(explicitDate.slice(5, 7)), Number(explicitDate.slice(8, 10)))) || dateFromText(text, base);
  const date = parsedDate || base;
  const slot = slotFromWords(text) || slotFromTime(task.due?.time) || slotFromTime(task.start_time) || "evening";
  const note = clean(task.title) || clean(task.description || "") || task.title;
  return { date, slot, note, dateFound: Boolean(parsedDate) };
}
