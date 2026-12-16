export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function ntEl(tag: string, text = ""): HTMLElement {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

export function ntButton(text: string, variant: "tonal" | "text" | "danger" = "tonal"): HTMLElement {
  const button = ntEl("nt-button", text);
  button.setAttribute("variant", variant);
  return button;
}

export function ntBadge(text: string, color: "primary" | "error" | "warn" | "neutral"): HTMLElement {
  const badge = ntEl("nt-badge", text);
  badge.setAttribute("color", color);
  return badge;
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

/** Replays the day change without a data event: the app has no event for midnight. */
let midnight = 0;
export function drawAtMidnight(draw: () => void): void {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  clearTimeout(midnight);
  midnight = setTimeout(draw, next - now.getTime() + 100);
}
