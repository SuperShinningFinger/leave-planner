import type { Card } from "@nexttodo/plugin";
import { shiftDays, today } from "./dates";
import { currentLang, words, type Words } from "./i18n";
import type { Store } from "./model";

const CARD_NAME = "comp-days";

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
  value: string;
  off: boolean;
}

function dayInfo(store: Store, date: string, label: string, w: Words): DayInfo {
  const slots = store.usages.filter((entry) => entry.type === "comp" && entry.date === date).map((entry) => entry.slot);
  const am = slots.includes("am");
  const pm = slots.includes("pm");
  if (am && pm) return { label, message: w.cardCompAll, value: w.cardValueAll, off: true };
  if (am) return { label, message: w.cardCompAm, value: w.cardValueAm, off: true };
  if (pm) return { label, message: w.cardCompPm, value: w.cardValuePm, off: true };
  return { label, message: w.cardNoComp, value: w.cardValueNone, off: false };
}

const ICON_SIZE = "flex:none;width:20px;height:20px;width:clamp(14px,5.2cqw,20px);height:clamp(14px,5.2cqw,20px)";
const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true" style="${ICON_SIZE}"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const CLOUD = `<svg viewBox="0 0 24 24" aria-hidden="true" style="${ICON_SIZE}"><path d="M6 18h11.5a3.5 3.5 0 0 0 .3-7 5.5 5.5 0 0 0-10.6-1.5A4.3 4.3 0 0 0 6 18z" fill="currentColor"/></svg>`;

/** Inline styles only, so the card needs no `cards.css` and stays compatible with API 1.0 declarations. */
function row(info: DayInfo): string {
  const accent = info.off ? "var(--nt-color-orange)" : "var(--nt-color-teal)";
  const second = info.off ? "var(--nt-color-pink)" : "var(--nt-color-cyan)";
  const bg = `background:linear-gradient(135deg,color-mix(in srgb,${accent} 32%,var(--nt-surface)),color-mix(in srgb,${second} 32%,var(--nt-surface)))`;
  const icon = info.off ? SUN : CLOUD;
  return `<div style="display:flex;align-items:center;gap:8px;gap:clamp(4px,1.4cqw,8px);min-height:0;min-width:0;box-sizing:border-box;overflow:hidden;padding:10px 12px;padding:clamp(4px,2.2cqw,10px) clamp(6px,2.8cqw,12px);border-radius:var(--nt-radius-button,12px);${bg};color:var(--nt-text);font-size:var(--nt-font-size,14px);font-size:clamp(11px,4cqw,var(--nt-font-size,14px))">` +
    `<span style="flex:none;font-size:.8em;font-weight:700;padding:3px 10px;padding:clamp(2px,.8cqw,3px) clamp(6px,2cqw,10px);border-radius:999px;background:var(--nt-surface);color:${accent};white-space:nowrap">${escapeHtml(info.label)}</span>` +
    `<span style="flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(info.message)}</span>` +
    `<span style="flex:none;display:flex;align-items:center;color:${accent}">${icon}</span></div>`;
}

function buildCard(store: Store): Card {
  const lang = currentLang();
  const w = words(lang);
  const now = today();
  const t = dayInfo(store, now, w.cardToday, w);
  const m = dayInfo(store, shiftDays(now, 1), w.cardTomorrow, w);
  const suffix = lang === "en" ? ": " : "";
  return {
    title: w.cardTitle,
    value: t.value,
    text: w.cardSummary(`${w.cardToday}${suffix}${t.message}`, `${w.cardTomorrow}${suffix}${m.message}`),
    html: `<div style="display:grid;gap:8px;gap:clamp(4px,1.2cqw,8px);height:100%;min-height:0;grid-template-rows:repeat(2,minmax(0,1fr));font-family:var(--nt-font);container-type:inline-size">${row(t)}${row(m)}</div>`,
  };
}

/** Publish today's and tomorrow's comp leave as a plugin card (API 1.5+; silently skipped on older apps). */
export async function publishCard(store: Store): Promise<void> {
  const cards = nt.cards as { set(name: string, card: Card | null): Promise<void>; list(): Promise<{ name: string; card: Card }[]> } | undefined;
  if (!cards?.set) return;
  const next = buildCard(store);
  try {
    const existing = await cards.list();
    const current = existing.find((item) => item.name === CARD_NAME)?.card;
    if (current && current.title === next.title && current.value === next.value && current.text === next.text && current.html === next.html) return;
    await cards.set(CARD_NAME, next);
  } catch {
    // A missing API or a temporary write restriction must never break the plugin's own page.
  }
}
