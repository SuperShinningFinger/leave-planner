import type { Card } from "@nexttodo/plugin";
import { shiftDays, today } from "./dates";
import { currentLang, words, type Words } from "./i18n";
import type { Store } from "./model";

const CARD_TODAY = "comp-today";
const CARD_TOMORROW = "comp-tomorrow";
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
  readable: string;
  value: string;
  off: boolean;
}

function dayInfo(store: Store, date: string, label: string, w: Words): DayInfo {
  const slots = store.usages.filter((entry) => entry.type === "comp" && entry.date === date).map((entry) => entry.slot);
  const am = slots.includes("am");
  const pm = slots.includes("pm");
  const join = (msg: string) => (currentLang() === "en" ? `${label}: ${msg.charAt(0).toLowerCase()}${msg.slice(1)}` : `${label}${msg}`);
  if (am && pm) return { label, message: w.cardShortAll, readable: join(w.cardCompAll), value: w.cardValueAll, off: true };
  if (am) return { label, message: w.cardShortAm, readable: join(w.cardCompAm), value: w.cardValueAm, off: true };
  if (pm) return { label, message: w.cardShortPm, readable: join(w.cardCompPm), value: w.cardValuePm, off: true };
  return { label, message: w.cardShortNone, readable: join(w.cardNoComp), value: w.cardValueNone, off: false };
}

const ICON_SIZE = "flex:none;width:14px;height:14px;width:clamp(12px,4.5cqw,20px);height:clamp(12px,4.5cqw,20px)";
const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true" style="${ICON_SIZE}"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const CLOUD = `<svg viewBox="0 0 24 24" aria-hidden="true" style="${ICON_SIZE}"><path d="M6 18h11.5a3.5 3.5 0 0 0 .3-7 5.5 5.5 0 0 0-10.6-1.5A4.3 4.3 0 0 0 6 18z" fill="currentColor"/></svg>`;

/** Inline styles only, so the card needs no `cards.css` and stays compatible with API 1.0 declarations. */
function buildCard(info: DayInfo, w: Words): Card {
  const lang = currentLang();
  const suffix = lang === "en" ? " " : "";
  const accent = info.off ? "var(--nt-color-orange)" : "var(--nt-color-teal)";
  const second = info.off ? "var(--nt-color-pink)" : "var(--nt-color-cyan)";
  const bg = `background:linear-gradient(135deg,color-mix(in srgb,${accent} 48%,var(--nt-surface)),color-mix(in srgb,${second} 42%,var(--nt-surface)))`;
  const icon = info.off ? SUN : CLOUD;
  const shortLabel = lang === "en" ? (info.label === w.cardToday ? w.cardShortToday : w.cardShortTomorrow) : info.label;
  const body = `${escapeHtml(shortLabel)}${suffix}${escapeHtml(info.message)}`;
  const html = `<div style="display:flex;height:100%;min-height:0;min-width:0;font-family:var(--nt-font);container-type:inline-size">` +
    `<div style="display:flex;flex:1;align-items:center;justify-content:center;min-height:28px;min-width:0;box-sizing:border-box;overflow:hidden;gap:4px;gap:clamp(3px,1.4cqw,8px);padding:2px 5px;padding:clamp(2px,1.6cqw,8px) clamp(5px,2.4cqw,12px);border-radius:var(--nt-radius-button,10px);${bg};color:var(--nt-text);font-size:11.5px;font-size:clamp(11px,3.4cqw,15px);font-weight:700;line-height:1.15;white-space:nowrap">` +
    `<span style="flex:none;display:flex;align-items:center;color:${accent}">${icon}</span>` +
    `<span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${body}</span></div></div>`;
  return {
    title: `${w.cardTitle} · ${info.label}`,
    value: info.value,
    text: info.readable,
    html,
  };
}

/** Publish two separate cards for today and tomorrow (API 1.5+; silently skipped on older apps). */
export async function publishCard(store: Store): Promise<void> {
  const cards = nt.cards as { set(name: string, card: Card | null): Promise<void>; list(): Promise<{ name: string; card: Card }[]> } | undefined;
  if (!cards?.set) return;
  const w = words(currentLang());
  const now = today();
  const next: [string, Card][] = [
    [CARD_TODAY, buildCard(dayInfo(store, now, w.cardToday, w), w)],
    [CARD_TOMORROW, buildCard(dayInfo(store, shiftDays(now, 1), w.cardTomorrow, w), w)],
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
