"use client";

import { matchesCatalogCategory } from "@/lib/catalog-facets";
import { catalogCollections, catalogCollectionLabels } from "@/lib/i18n/catalog-collections";
import { useState } from "react";
import Image from "next/image";
import { Fish, Minus, Plus, Snowflake, Thermometer } from "lucide-react";
import { cardCommercialCopy } from "@/lib/i18n/card-commercial-copy";
import { catalogTemperature, clampCartons, countryOfOrigin } from "@/lib/catalog-purchase";
import { kilograms } from "@/lib/cart-math";
import { catalogAvailability, catalogAvailable } from "@/lib/catalog-presentation";
import { productStorage } from "@/lib/product-storage";
import type { LiveProduct } from "@/lib/live-api";
import type { Locale } from "@/lib/i18n/dictionaries";
import { useI18n } from "./i18n-provider";
import { shopCopy } from "./shop-copy";
import "./catalog-arena.css";

const messages: Record<Locale, { ask: string; kg: string; cartonWeight: string; specs: string; storage: string; availability: string }> = {
  fr: { ask: "Prix sur demande", kg: "/ kg", cartonWeight: "Poids par carton", specs: "Caractéristiques", storage: "Conservation", availability: "Disponibilité" },
  en: { ask: "Price on request", kg: "/ kg", cartonWeight: "Carton weight", specs: "Specifications", storage: "Storage", availability: "Availability" },
  de: { ask: "Preis auf Anfrage", kg: "/ kg", cartonWeight: "Kartongewicht", specs: "Produkteigenschaften", storage: "Lagerung", availability: "Verfügbarkeit" },
  ru: { ask: "Цена по запросу", kg: "/ кг", cartonWeight: "Вес короба", specs: "Характеристики", storage: "Хранение", availability: "Наличие" },
  ar: { ask: "السعر عند الطلب", kg: "/ كغ", cartonWeight: "وزن الصندوق", specs: "المواصفات", storage: "التخزين", availability: "التوفر" },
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
    return <div className="rb-arena-price-line"><p className="rb-card-price-on-request">{copy.ask}</p></div>;
  }
  const kg = kilograms(unitWeight);
  return (
    <div className="rb-arena-price-line">
      {kg !== null && <p className="rb-card-kilo-price"><strong><bdi>{formatCatalogMoney(priceNetto / kg, locale)}</bdi></strong><span>{copy.kg} · {t("net")}</span></p>}
      <p className={"rb-card-carton-price"+(kg === null ? " rb-arena-only-price" : "")}>
        <strong><bdi>{formatCatalogMoney(priceNetto, locale)}</bdi></strong>
        <span>{t("perPack")}{kg === null && ` · ${t("net")}`}</span>
      </p>
    </div>
  );
}

export function CatalogCardAvailability({ product }: { product: Pick<LiveProduct, "stockStatus" | "stock"> }) {
  const { locale, t } = useI18n();
  const state = catalogAvailability(product);
  const c = cardCommercialCopy[locale];
  const count = Number.isSafeInteger(product.stock) && product.stock > 0 ? product.stock : 0;
  return <p className={`rb-arena-stock-note${state === "low" ? " rb-arena-stock-low" : ""}`}>
    {state !== "out" && count ? `${state === "low" ? c.left : c.stock}: ${cartonCount(count, locale)}` : t(state)}
  </p>;
}

export function CatalogCaseWeight({ weight }: { weight: string | null }) {
  const { locale } = useI18n();
  const label = cartonWeightLabel(weight, locale);
  return label ? <>{cartonCount(1, locale)} = {label}</> : <>{cartonCount(1, locale)}</>;
}

export function CatalogPhoto({ src, title, size = "card" }: { src?: string | null; title: string; size?: "card" | "detail" | "thumb" }) {
  const { locale } = useI18n();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src)
    return <span className="rb-arena-no-image" aria-hidden={size === "thumb"}><Fish aria-hidden="true" size={size === "detail" ? 56 : size === "thumb" ? 22 : 32} />{size !== "thumb" && <small>{cardCommercialCopy[locale].photo}</small>}</span>;
  // Same approved photo, served as a stable JPEG for the SKU whose WebP
  // appeared corrupted in the owner's browser. New CRM photos still win.
  const displaySrc = src === "/api/catalog/images/372f4051-de22-4b02-8d5a-31ce877d1657"
    ? "/images/salmon-heads-display.jpg" : src;
  return <Image src={displaySrc} alt={size === "thumb" ? "" : title} width={size === "thumb" ? 96 : size === "detail" ? 800 : 640} height={size === "thumb" ? 80 : size === "detail" ? 800 : 480} loading={size === "detail" ? "eager" : "lazy"} onError={() => setFailedSrc(src)} unoptimized />;
}

export function CatalogPhotoBadge({ product }: { product: Pick<LiveProduct, "stockStatus" | "stock"> }) {
  const { t } = useI18n();
  return catalogAvailable(product) ? null : <span className="rb-arena-empty-badge">{t("out")}</span>;
}

export function CatalogStorageChips({ product }: { product: LiveProduct }) {
  const { locale } = useI18n();
  const state = productStorage(product);
  const temperature = catalogTemperature(product.storageTemperature);
  const origin = countryOfOrigin(product.origin, locale);
  if (state === "unspecified" && !origin && !temperature) return null;
  const c = shopCopy[locale];
  return <div className="rb-arena-chips">
    {state === "chilled" && <span className="rb-arena-chip rb-arena-chilled"><Thermometer size={13} aria-hidden="true" />{c.chilled}{temperature && <> · <bdi>{temperature}</bdi></>}</span>}
    {state === "frozen" && <span className="rb-arena-chip rb-arena-frozen"><Snowflake size={13} aria-hidden="true" />{c.frozen}{temperature && <> · <bdi>{temperature}</bdi></>}</span>}
    {state === "unspecified" && temperature && <span className="rb-arena-chip"><bdi>{temperature}</bdi></span>}
    {origin && <span className="rb-arena-chip">{origin}</span>}
  </div>;
}

const cartonUnits: Record<Locale, Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }> = {
  fr: { one: "carton", other: "cartons" },
  en: { one: "box", other: "boxes" },
  de: { one: "Karton", other: "Kartons" },
  ru: { one: "короб", few: "короба", many: "коробов", other: "короба" },
  ar: { one: "صندوق", two: "صندوقان", few: "صناديق", other: "صندوق" },
};
export function cartonCount(boxes: number, locale: Locale) {
  const forms = cartonUnits[locale];
  const unit = forms[new Intl.PluralRules(locale).select(boxes)] || forms.other;
  return `${new Intl.NumberFormat(locale).format(boxes)} ${unit}`;
}

export function CatalogStepper({ boxes, onChange, min = 1, max, weight, disabled, title }: {
  boxes: number; onChange: (boxes: number) => void; min?: number; max: number; weight: string | null;
  disabled: boolean; title: string;
}) {
  const { locale, t } = useI18n();
  const c = shopCopy[locale];
  const view = cartonsWeight(boxes, weight, locale);
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="rb-arena-stepper" role="group" aria-label={`${c.box}: ${title}`}>
      <button type="button" disabled={disabled || boxes <= min} onClick={() => onChange(boxes - 1)} aria-label={`${t("remove")} ${title}`}><Minus size={16} aria-hidden="true" /></button>
      <div className="rb-arena-stepper-value">
        <input type="text" inputMode="numeric" aria-label={`${cardCommercialCopy[locale].quantity}: ${title}`}
          value={draft ?? String(boxes)} disabled={disabled}
          onFocus={e => e.currentTarget.select()}
          onChange={e => { if (/^\d{0,4}$/.test(e.target.value)) setDraft(e.target.value); }}
          onBlur={() => { if (draft) onChange(clampCartons(Number(draft), min, max)); setDraft(null); }}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
        />
        <output aria-live="polite">{cartonCount(boxes, locale)}{view && <> · {view}</>}</output>
      </div>
      <button type="button" disabled={disabled || boxes >= max} onClick={() => onChange(boxes + 1)} aria-label={`${t("add")} ${title}`}><Plus size={16} aria-hidden="true" /></button>
    </div>
  );
}

export function cartonsWeight(boxes: number, weight: string | null, locale: Locale) {
  const kg = kilograms(weight);
  return kg === null ? null : cartonWeightLabel(`${Math.round(boxes * kg * 1000) / 1000} kg`, locale);
}

export function productCollectionLabel(product: { title: string; category: string; species?: string | null }, locale: Locale) {
  const group = catalogCollections.find((collection) => matchesCatalogCategory(product, collection));
  return group ? catalogCollectionLabels[locale][group] : "";
}
