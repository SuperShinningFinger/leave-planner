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
  shortMessage: string;
  readable: string;
  value: string;
  off: boolean;
}

function dayInfo(store: Store, date: string, label: string, w: Words): DayInfo {
  const slots = store.usages.filter((entry) => entry.type === "comp" && entry.date === date).map((entry) => entry.slot);
  const am = slots.includes("am");
  const pm = slots.includes("pm");
  const join = (msg: string) => (currentLang() === "en" ? `${label}: ${msg.charAt(0).toLowerCase()}${msg.slice(1)}` : `${label}${msg}`);
  if (am && pm) return { label, message: w.cardCompAll, shortMessage: w.cardShortAll, readable: join(w.cardCompAll), value: w.cardValueAll, off: true };
  if (am) return { label, message: w.cardCompAm, shortMessage: w.cardShortAm, readable: join(w.cardCompAm), value: w.cardValueAm, off: true };
  if (pm) return { label, message: w.cardCompPm, shortMessage: w.cardShortPm, readable: join(w.cardCompPm), value: w.cardValuePm, off: true };
  return { label, message: w.cardNoComp, shortMessage: w.cardShortNone, readable: join(w.cardNoComp), value: w.cardValueNone, off: false };
}


/** Inline styles only, so the card needs no `cards.css` and stays compatible with API 1.0 declarations. */
function buildCard(info: DayInfo, w: Words): Card {
  const accent = info.off ? "var(--nt-color-orange)" : "var(--nt-color-teal)";
  const second = info.off ? "var(--nt-color-pink)" : "var(--nt-color-cyan)";
  const bg = `background:linear-gradient(135deg,color-mix(in srgb,${accent} 52%,var(--nt-surface)),color-mix(in srgb,${second} 45%,var(--nt-surface)))`;
  const pill = `background:var(--nt-surface);color:${accent}`;
  // The full English sentence is too long for phone widgets; its short form stays clear
  // while title/value/text keep the complete wording for screen readers.
  const en = currentLang() === "en";
  // All sizing is inline so the card adapts on its own: phone widgets cache cards.css by
  // package ID, while the HTML arrives with each card update. The fill stretches past the
  // host padding on both desktop and phone; the radius scales with the container width so
  // narrow phone slots stay square (the host clips them to 20dp, no white crescent) while
  // wide desktop slots stay rounded.
  const text = `min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;font-weight:800;line-height:1.15;white-space:nowrap`;
  const html = `<div class="lp-card" style="display:flex;height:100%;min-width:0;box-sizing:border-box;font-family:var(--nt-font);container-type:inline-size;margin:-32px;min-height:calc(100% + 64px)">` +
    `<div class="lp-body" style="display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-width:0;box-sizing:border-box;overflow:hidden;gap:2px;padding:clamp(10px,5cqw,18px) clamp(14px,8cqw,24px);border-radius:2px;border-radius:clamp(2px,calc(22cqw - 38px),24px);${bg};color:var(--nt-text)">` +
    `<span class="lp-label" style="display:inline-flex;align-items:center;${pill};padding:2px 8px;padding:clamp(2px,1.2cqw,4px) clamp(6px,3cqw,12px);border-radius:999px;font-size:10px;font-size:clamp(10px,6cqw,14px);font-weight:800;line-height:1.1;white-space:nowrap">${escapeHtml(info.label)}</span>` +
    `<span class="lp-msg" style="${en ? "display:none;" : ""}${text};font-size:13px;font-size:clamp(13px,8cqw,20px)">${escapeHtml(info.message)}</span>` +
    `<span class="lp-msg-short" style="${en ? "" : "display:none;"}${text};font-size:13px;font-size:clamp(13px,8cqw,20px)">${escapeHtml(info.shortMessage)}</span>` +
    `</div></div>`;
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
