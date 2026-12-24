import type { Offer } from '../express-offers';
import type { Locale } from '../i18n/dictionaries';
import { locales } from '../i18n/dictionaries';
import { labels } from '../../components/express/copy';
import { publicRows } from '../netlify-merchandising';
import type { AssistantCard } from './catalog-assistant';

function names(offer: Offer) {
  return Object.fromEntries(locales.map(locale => [locale, offer.translations?.[locale]?.name || offer.name || labels(locale)[offer.id] || offer.id])) as Record<Locale, string>;
}
function validGrams(kg: number | undefined): number | null {
  return typeof kg === 'number' && Number.isFinite(kg) && kg > 0 && kg <= 500 ? Math.round(kg * 1000) : null;
}
function publicAvailability(offer: Offer, row: {available: boolean} | undefined): AssistantCard['availability'] {
  if (!row) return 'unknown';
  if (offer.status === 'expected') return 'expected';
  return row.available ? 'available' : 'out';
}

/** No fallback rehearsal packaging, quantity, physical stock or commercial terms
 * enter the public assistant. The existing public storefront titles are safe display text. */
export function projectAssistantCards(offers: Offer[], rawRows: unknown, rehearsal: boolean): AssistantCard[] {
  const rows = rehearsal ? [] : publicRows.parse(rawRows ?? []);
  const byId = new Map(rows.map(row => [row.product_id, row]));
  return offers.filter(offer => offer.status !== 'withdrawn').map(offer => {
    const row = byId.get(offer.id);
    const editor = row?.editor;
    return {
      id: offer.id,
      names: names(offer),
      sku: rehearsal ? offer.sku ?? null : editor?.sku ?? null,
      group: offer.group,
      grams: validGrams(rehearsal ? offer.kg : editor?.kg),
      minimum: rehearsal ? offer.minimum ?? 1 : editor ? editor.minimum ?? 1 : null,
      priceKg: rehearsal ? offer.unit ?? (offer.cents > 0 ? Math.round(offer.cents / offer.kg) : null) : row?.price_kg_cents || null,
      availability: rehearsal ? offer.status === 'in_stock' && offer.stock > 0 ? 'available' : offer.status === 'expected' ? 'expected' : 'out' : publicAvailability(offer, row),
      stock: rehearsal ? offer.stock : null,
    };
  });
}
