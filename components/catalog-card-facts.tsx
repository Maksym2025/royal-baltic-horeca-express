"use client";

import { kilograms } from "@/lib/cart-math";
import { catalogAvailability, catalogAvailable } from "@/lib/catalog-presentation";
import type { LiveProduct } from "@/lib/live-api";
import type { Locale } from "@/lib/i18n/dictionaries";
import { useI18n } from "./i18n-provider";

const messages: Record<Locale, { ask: string; kg: string; cartonWeight: string; specs: string; storage: string }> = {
  fr: { ask: "Prix sur demande", kg: "par kg", cartonWeight: "Poids par carton", specs: "Caractéristiques", storage: "Conservation" },
  en: { ask: "Price on request", kg: "per kg", cartonWeight: "Carton weight", specs: "Specifications", storage: "Storage" },
  de: { ask: "Preis auf Anfrage", kg: "pro kg", cartonWeight: "Kartongewicht", specs: "Produkteigenschaften", storage: "Lagerung" },
  ru: { ask: "Цена по запросу", kg: "за кг", cartonWeight: "Вес короба", specs: "Характеристики", storage: "Хранение" },
  ar: { ask: "السعر عند الطلب", kg: "لكل كغ", cartonWeight: "وزن الصندوق", specs: "المواصفات", storage: "التخزين" },
};

export function catalogCardMessages(locale: Locale) {
  return messages[locale];
}

export function cartonWeightLabel(label: string | null, locale: Locale): string | null {
  const kg = kilograms(label);
  if (kg === null) return label?.trim() || null;
  return new Intl.NumberFormat(locale, { style: "unit", unit: "kilogram", unitDisplay: "short", maximumFractionDigits: 3 }).format(kg);
}

export function formatCatalogMoney(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function CatalogCardPrice({ product }: { product: Pick<LiveProduct, "priceNetto" | "unitWeight"> }) {
  const { locale, t } = useI18n();
  const copy = messages[locale];
  const { priceNetto, unitWeight } = product;
  if (!Number.isFinite(priceNetto) || priceNetto <= 0) {
    return <div className="rb-card-prices"><p className="rb-card-price-on-request">{copy.ask}</p></div>;
  }
  const kg = kilograms(unitWeight);
  return (
    <div className={kg === null ? "rb-card-prices" : "rb-card-prices rb-card-has-kilo"}>
      <div className="rb-card-carton-price">
        <strong><bdi>{formatCatalogMoney(priceNetto, locale)}</bdi></strong>
        <span>{t("perPack")} · {t("net")}</span>
      </div>
      {kg !== null && <div className="rb-card-kilo-price"><strong><bdi>{formatCatalogMoney(priceNetto / kg, locale)}</bdi></strong><span>{copy.kg} · {t("net")}</span></div>}
    </div>
  );
}

export function CatalogCardAvailability({ product }: { product: Pick<LiveProduct, "stockStatus" | "stock"> }) {
  const { t } = useI18n();
  const available = catalogAvailable(product);
  return (
    <p className={"rb-shop-availability rb-card-availability" + (available ? "" : " rb-stock-empty")}>
      <span className="rb-card-availability-dot" aria-hidden="true" />
      {t(catalogAvailability(product))}
    </p>
  );
}
