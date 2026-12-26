import { matchesCatalogCategory } from "../catalog-facets";
import { locales, type Locale } from "../i18n/dictionaries";
import type { LiveProduct } from "../live-api";
import type { AssistantCard } from "./catalog-assistant";

// /api/catalog in Production publishes descriptive cards only. Its zero-valued
// commerce fields are placeholders, not approved availability, weight or prices.
export function projectPublicAssistantCards(products: LiveProduct[]): AssistantCard[] {
  return products.map(product => {
    const names = Object.fromEntries(locales.map(locale => [
      locale, product.translations[locale]?.title || product.title,
    ])) as Record<Locale, string>;
    const categories = [["roe", 3], ["seafood", 2], ["delicacies", 4], ["fish", 1],
      ["salmon", 1], ["trout", 1], ["whitefish", 1]] as const;
    const group = categories.find(([name]) => matchesCatalogCategory(product, name))?.[1] ?? 0;
    return {
      id: product.id, names, group, sku: null, grams: null, minimum: null,
      priceKg: null, availability: "unknown", stock: null,
    };
  });
}
