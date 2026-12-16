import { words, type Lang } from "./i18n";

export function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** A local date at noon, so daylight-saving changes never shift the calendar day. */
export function localDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12);
}

export function iso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function today(): string {
  return iso(new Date());
}

export function shiftDays(date: string, days: number): string {
  const d = localDate(date);
  d.setDate(d.getDate() + days);
  return iso(d);
}

export function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const d = new Date(year, m - 1 + delta, 1, 12);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(month: string): string[] {
  const [year, m] = month.split("-").map(Number);
  const last = new Date(year, m, 0, 12).getDate();
  return Array.from({ length: last }, (_, i) => `${month}-${pad(i + 1)}`);
}

/** Monday is 0. */
export function weekIndex(date: string): number {
  return (localDate(date).getDay() + 6) % 7;
}

export function weekday(date: string, lang: Lang): string {
  return words(lang).weekdays[weekIndex(date)];
}

/** A full weekday for task titles: 星期三 / Wednesday. */
export function weekdayLong(date: string, lang: Lang): string {
  const name = weekday(date, lang);
  return lang === "zh" ? `星期${name}` : name;
}
