import type { Card } from "@nexttodo/plugin";
import { localDate, shiftDays, today } from "./dates";
import { currentLang, words, type Words } from "./i18n";
import type { Store } from "./model";

const CARD_TODAY = "comp-today";
const CARD_TOMORROW = "comp-tomorrow";
const CARD_COUNTDOWN = "comp-countdown";
const LEGACY_CARD = "comp-days";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

interface DayInfo {
  label: string;
  message: string;
  shortMessage: string;
  readable: string;
  value: string;
  accent: string;
  second: string;
  countdown?: boolean;
  bodySize?: string;
  parts?: [string, string];
  countParts?: [string, string, string];
  shortParts?: [string, string, string];
  numScale?: string;
  /** Already-escaped HTML for the date line and the short line, with the half-day chip. */
  dateHtml?: string;
  shortHeadHtml?: string;
  shortTailHtml?: string;
}

function dayInfo(store: Store, date: string, label: string, w: Words): DayInfo {
  const slots = store.usages.filter((entry) => entry.type === "comp" && entry.date === date).map((entry) => entry.slot);
  const am = slots.includes("am");
  const pm = slots.includes("pm");
  const join = (msg: string) => (currentLang() === "en" ? `${label}: ${msg.charAt(0).toLowerCase()}${msg.slice(1)}` : `${label}${msg}`);
  const accent = "var(--nt-color-orange)";
  const second = "var(--nt-color-pink)";
  if (am && pm) return { label, message: w.cardCompAll, shortMessage: w.cardShortAll, readable: join(w.cardCompAll), value: w.cardValueAll, accent, second };
  if (am) return { label, message: w.cardCompAm, shortMessage: w.cardShortAm, readable: join(w.cardCompAm), value: w.cardValueAm, accent, second };
  if (pm) return { label, message: w.cardCompPm, shortMessage: w.cardShortPm, readable: join(w.cardCompPm), value: w.cardValuePm, accent, second };
  return { label, message: w.cardNoComp, shortMessage: w.cardShortNone, readable: join(w.cardNoComp), value: w.cardValueNone, accent: "var(--nt-color-teal)", second: "var(--nt-color-cyan)" };
}

function shortDate(date: string, lang: "zh" | "en"): string {
  const [, m, d] = date.split("-").map(Number);
  if (lang === "en") return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${d}`;
  return `${m}月${d}日`;
}

/** Split the countdown tail so the day number can be shown larger than the surrounding words. */
function countdownParts(tail: string, days: number, emoji: string): [string, string, string] {
  const match = days > 0 ? tail.match(/^([^\d]*)(\d+)(.*)$/) : null;
  if (match) return [match[1], match[2], match[3]];
  const whole = tail.replace(emoji, "").trim();
  return ["", whole, ` ${emoji}`];
}

/** How close the next comp leave is decides both the gradient and the face. */
function countdownInfo(store: Store, from: string, w: Words): DayInfo {
  const lang = currentLang();
  const upcoming = store.usages
    .filter((entry) => entry.type === "comp" && entry.date >= from)
    .map((entry) => entry.date)
    .sort();
  if (!upcoming.length) {
    return {
      label: w.cardCountdownLabel,
      message: w.cardCountdownNone,
      shortMessage: w.cardCountdownNone,
      readable: w.cardCountdownNoneFull,
      value: w.cardCountdownNone,
      accent: "var(--nt-color-gray)",
      second: "var(--nt-color-blue)",
      countdown: true,
      bodySize: "clamp(10px,min(12cqw,28cqh),20px)",
    };
  }
  const date = upcoming[0];
  const days = Math.round((localDate(date).getTime() - localDate(from).getTime()) / 86400000);
  const label = shortDate(date, lang);
  const compact = `${Number(date.split("-")[1])}/${Number(date.split("-")[2])}`;
  const emoji = days === 0 ? "🎉" : days <= 2 ? "😆" : days <= 7 ? "😊" : days <= 30 ? "😌" : "🌙";
  const accent = days <= 2 ? "var(--nt-color-orange)" : days <= 7 ? "var(--nt-color-amber)" : days <= 30 ? "var(--nt-color-teal)" : "var(--nt-color-indigo)";
  const second = days <= 2 ? "var(--nt-color-pink)" : days <= 7 ? "var(--nt-color-yellow)" : days <= 30 ? "var(--nt-color-cyan)" : "var(--nt-color-blue)";
  const tail = w.cardCountdownMessage("", days, emoji).replace(/^ · /, "");
  const displayTail = days === 0 ? (lang === "en" ? `Today ${emoji}` : `今天 ${emoji}`) : tail;
  const shortRaw = w.cardCountdownShort(compact, days, emoji);
  const shortHead = days === 0 ? "" : `${compact} `;
  const shortTail = shortRaw.slice(shortHead.length);
  const shortNum = countdownParts(shortTail, days, emoji);
  // Say which half of the day is off for every next comp leave, near or far. The next
  // comp leave always has a slot, so this is only missing for a store without one.
  const daySlots = store.usages.filter((entry) => entry.type === "comp" && entry.date === date).map((entry) => entry.slot);
  const dayAm = daySlots.includes("am");
  const dayPm = daySlots.includes("pm");
  const slotText = dayAm && dayPm ? w.cardSlotAll : dayAm ? w.cardSlotAm : dayPm ? w.cardSlotPm : "";
  const slotChip = slotText
    ? `<span class="lp-slot" style="color:color-mix(in srgb,${accent} 70%,var(--nt-text));background:color-mix(in srgb,${accent} 16%,var(--nt-surface))">${escapeHtml(slotText)}</span>`
    : "";
  const shortHeadText = shortHead + shortNum[0];
  const shortHeadHtml = days === 0
    ? ""
    : escapeHtml(compact) + slotChip + escapeHtml(shortHeadText.slice(compact.length));
  const shortTailHtml = days === 0 && slotChip ? slotChip + escapeHtml(shortNum[2]) : undefined;
  return {
    label: w.cardCountdownLabel,
    message: w.cardCountdownMessage(label, days, emoji),
    parts: [label, displayTail],
    dateHtml: escapeHtml(label) + slotChip,
    shortHeadHtml,
    shortTailHtml,
    countParts: countdownParts(displayTail, days, emoji),
    shortParts: [shortHead + shortNum[0], shortNum[1], shortNum[2]],
    numScale: days >= 100 ? "1.05em" : days >= 10 ? "1.1em" : slotText && days === 0 ? "1.3em" : "1.55em",
    shortMessage: shortRaw,
    readable: slotText ? w.cardCountdownSlotFull(label, days, emoji, slotText) : w.cardCountdownFull(label, days, emoji),
    value: slotText ? w.cardCountdownSlotValue(days, emoji, slotText) : days === 0 ? emoji : lang === "en" ? `${days}d ${emoji}` : `还有${days}天 ${emoji}`,
    accent,
    second,
    countdown: true,
    bodySize: "clamp(10px,min(12cqw,28cqh),20px)",
  };
}


/** Card HTML uses classes with all responsive rules in cards.css: NextTodo strips <style>
 *  tags from card HTML, so inline style blocks never reach the phone widget or desktop card. */
function buildCard(info: DayInfo, w: Words): Card {
  const { accent, second } = info;
  const bg = `background:linear-gradient(135deg,color-mix(in srgb,${accent} 52%,var(--nt-surface)),color-mix(in srgb,${second} 45%,var(--nt-surface)))`;
  const pill = `background:var(--nt-surface);color:${accent}`;
  // The full English sentence is too long for phone widgets; its short form stays clear
  // while title/value/text keep the complete wording for screen readers.
  const shortFirst = currentLang() === "en" && !info.countdown;
  const numColor = `color:color-mix(in srgb,${accent} 72%,var(--nt-text))`;
  const dayNumStyle = `font-size:${info.numScale || "1.5em"};font-weight:900;line-height:.9;font-variant-numeric:tabular-nums;${numColor}`;
  const shortNumStyle = `font-size:1.35em;font-weight:900;line-height:.9;font-variant-numeric:tabular-nums;${numColor}`;
  const msgHtml = info.countParts
    ? `<span class="lp-date">${info.dateHtml ?? escapeHtml(info.parts![0])}</span><span class="lp-tail">${escapeHtml(info.countParts[0])}<span class="lp-days-num" style="${dayNumStyle}">${escapeHtml(info.countParts[1])}</span>${escapeHtml(info.countParts[2])}</span>`
    : escapeHtml(info.message);
  const shortHtml = info.shortParts
    ? `${info.shortHeadHtml ?? escapeHtml(info.shortParts[0])}<span class="lp-days-num lp-short-num" style="${shortNumStyle}">${escapeHtml(info.shortParts[1])}</span>${info.shortTailHtml ?? escapeHtml(info.shortParts[2])}`
    : escapeHtml(info.shortMessage);
  const html = `<div class="lp-card${currentLang() === "en" ? " lp-en" : ""}">` +
    `<div class="lp-bg" style="${bg}"></div>` +
    `<div class="lp-body${info.countdown ? " lp-countdown" : ""}">` +
    `<span class="lp-label" style="color:${accent}"><span class="lp-pill" style="${pill}">${escapeHtml(info.label)}</span></span>` +
    `<span class="lp-msg"${shortFirst ? ' style="display:none"' : ""}>${msgHtml}</span>` +
    `<span class="lp-msg-short"${shortFirst ? ' style="display:inline"' : ""}>${shortHtml}</span>` +
    `</div></div>`;
  return {
    title: info.label === w.cardCountdownLabel ? `${w.cardTitle} · ${w.cardCountdown}` : `${w.cardTitle} · ${info.label}`,
    value: info.value,
    text: info.readable,
    html,
  };
}

/** Publish separate cards for today, tomorrow and the next comp-leave countdown (API 1.5+). */
export async function publishCard(store: Store): Promise<void> {
  const cards = nt.cards as { set(name: string, card: Card | null): Promise<void>; list(): Promise<{ name: string; card: Card }[]> } | undefined;
  if (!cards?.set) return;
  const w = words(currentLang());
  const now = today();
  const next: [string, Card][] = [
    [CARD_TODAY, buildCard(dayInfo(store, now, w.cardToday, w), w)],
    [CARD_TOMORROW, buildCard(dayInfo(store, shiftDays(now, 1), w.cardTomorrow, w), w)],
    [CARD_COUNTDOWN, buildCard(countdownInfo(store, now, w), w)],
  ];
  try {
    const existing = await cards.list();
    const byName = new Map(existing.map((item) => [item.name, item.card]));
    for (const [name, card] of next) {
      const current = byName.get(name);
      if (current && current.title === card.title && current.value === card.value && current.text === card.text && current.html === card.html) continue;
      await cards.set(name, card);
    }
    if (byName.has(LEGACY_CARD)) await cards.set(LEGACY_CARD, null);
  } catch {
    // A missing API or a temporary write restriction must never break the plugin's own page.
  }
}
