import type { Locale } from '../i18n/dictionaries';

export type Availability = 'available' | 'out' | 'expected' | 'unknown';
export type AssistantCard = {
  id: string;
  names: Record<Locale, string>;
  sku: string | null;
  group: number;
  grams: number | null;
  minimum: number | null;
  priceKg: number | null; // displayed EUR cents/kg, not a binding offer
  availability: Availability;
  stock: number | null; // deliberately null for every public display card
};
export type AssistantCatalog = { cards: AssistantCard[]; asOf: string; rehearsal: boolean };
export type Units = 'boxes' | 'kg';
export type Quantity = { id: string; amount: string; units: Units };
export const minimumGoodsCents = 20000;
export const maxBoxes = 1000;

// Convert strictly, without silently rounding a requested quantity up or down.
export function quantityInBoxes(amount: string, units: Units, grams: number | null): number | null {
  const normalized = amount.trim().replace(',', '.');
  if (!/^\d{1,6}(?:\.\d{1,3})?$/.test(normalized)) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (units === 'kg' && (!grams || !Number.isSafeInteger(grams) || grams <= 0)) return null;
  const count = units === 'kg' ? Math.round(n * 1000) / grams! : n;
  return Number.isSafeInteger(count) && count > 0 && count <= maxBoxes ? count : null;
}

export function priceBox(card: AssistantCard): number | null {
  if (!Number.isSafeInteger(card.priceKg) || !card.priceKg || card.priceKg <= 0 || !Number.isSafeInteger(card.grams) || !card.grams || card.grams <= 0) return null;
  return Math.round(card.priceKg * card.grams / 1000);
}

export type QuantityIssue = 'quantity' | 'pack' | 'minimum' | 'out' | 'expected' | 'stock' | 'confirmStock' | 'price';
export function evaluateLine(card: AssistantCard, request: Quantity, rehearsal: boolean) {
  const boxes = quantityInBoxes(request.amount, request.units, card.grams);
  const issues: QuantityIssue[] = [];
  if (boxes === null) issues.push('quantity');
  if (!card.grams || !card.minimum) issues.push('pack');
  if (boxes !== null && card.minimum && boxes < card.minimum) issues.push('minimum');
  if (card.availability === 'out') issues.push('out');
  else if (card.availability === 'expected') issues.push('expected');
  else if (rehearsal && card.availability === 'available' && card.stock !== null && boxes !== null && boxes > card.stock) issues.push('stock');
  else if (!rehearsal || card.availability !== 'available' || card.stock === null) issues.push('confirmStock');
  const each = priceBox(card);
  if (each === null || each <= 0) issues.push('price');
  const grossWeight = card.grams && boxes !== null ? card.grams * boxes : null;
  const estimate = boxes !== null && each !== null && each > 0 ? boxes * each : null;
  const structurallyValid = boxes !== null && !issues.includes('pack') && !issues.includes('minimum');
  const eligible = structurallyValid && !issues.some(issue => ['out', 'expected', 'stock'].includes(issue));
  return { card, request, boxes, issues, grossWeight, estimate, eligible };
}

export function assessRequest(catalog: AssistantCatalog, requests: Quantity[]) {
  const idSet = new Set(requests.map(r => r.id));
  if (requests.length > 2 || idSet.size !== requests.length || requests.some(r => !catalog.cards.some(c => c.id === r.id))) return null;
  const lines = requests.map(request => evaluateLine(catalog.cards.find(c => c.id === request.id)!, request, catalog.rehearsal));
  const total = lines.length && lines.every(l => l.estimate !== null) ? lines.reduce((sum, l) => sum + l.estimate!, 0) : null;
  return { lines, total, minimumMet: total === null ? null : total >= minimumGoodsCents, copyAllowed: !!lines.length && lines.every(l => l.eligible) };
}

export function matchCards(cards: AssistantCard[], locale: Locale, query: string, group: number) {
  const normalized = query.normalize('NFKC').toLocaleLowerCase(locale).trim().slice(0, 100);
  return cards.filter(card => (!group || card.group === group) && (!normalized || [card.names[locale], ...Object.values(card.names), card.sku ?? ''].some(name => name.normalize('NFKC').toLocaleLowerCase(locale).includes(normalized))))
    .sort((a, b) => Number(b.availability === 'available') - Number(a.availability === 'available'));
}
