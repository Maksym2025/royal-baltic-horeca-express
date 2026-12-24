/** Local, opt-in navigation history. It stores identifiers only, never offer snapshots. */
export const RECENTLY_VIEWED_KEY = "rb-recently-viewed-v1";
export const RECENTLY_VIEWED_LIMIT = 6;
export const RECENTLY_VIEWED_TTL = 30 * 24 * 60 * 60 * 1000;
export type ViewedScope = "express" | "catalog";
export type ViewedItem = { scope: ViewedScope; id: string };
export type ViewedHistory = { expires: number; items: ViewedItem[] };

function isViewedItem(value: unknown): value is ViewedItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ViewedItem>;
  return (item.scope === "express" || item.scope === "catalog") &&
    typeof item.id === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(item.id);
}

export function readViewedHistory(raw: string | null, now = Date.now()): ViewedHistory | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const data = parsed as Partial<ViewedHistory>;
    if (typeof data.expires !== "number" || !Number.isSafeInteger(data.expires) ||
      data.expires <= now || data.expires > now + RECENTLY_VIEWED_TTL || !Array.isArray(data.items)) return null;
    const items: ViewedItem[] = [];
    for (const candidate of data.items) {
      if (isViewedItem(candidate) && !items.some(x => x.scope === candidate.scope && x.id === candidate.id)) {
        items.push({ scope: candidate.scope, id: candidate.id });
        if (items.length >= RECENTLY_VIEWED_LIMIT) break;
      }
    }
    return { expires: data.expires, items };
  } catch { return null; }
}

export function startViewedHistory(now = Date.now()): ViewedHistory {
  return { expires: now + RECENTLY_VIEWED_TTL, items: [] };
}

export function addViewedItem(history: ViewedHistory | null, item: ViewedItem, now = Date.now()): ViewedHistory | null {
  if (!history || history.expires <= now || !isViewedItem(item)) return null;
  return {
    expires: history.expires, // a visit cannot prolong the opt-in
    items: [{ scope: item.scope, id: item.id }, ...history.items.filter(x => x.scope !== item.scope || x.id !== item.id)].slice(0, RECENTLY_VIEWED_LIMIT),
  };
}

/** Join a list of IDs to the freshly loaded public catalog, omitting cart and current page. */
export function selectViewed<T extends { id: string }>(history: ViewedHistory | null, scope: ViewedScope, rows: readonly T[], excluded: readonly string[] = []): T[] {
  const current = new Map(rows.map(row => [row.id, row]));
  return (history?.items || []).flatMap(item => {
    const row = item.scope === scope && !excluded.includes(item.id) ? current.get(item.id) : undefined;
    return row ? [row] : [];
  });
}

export function unfinishedCartQuantity(cart: Record<string, number>) {
  return Object.values(cart).reduce((total, count) => total + (Number.isSafeInteger(count) && count > 0 && count <= 1000 ? count : 0), 0);
}
