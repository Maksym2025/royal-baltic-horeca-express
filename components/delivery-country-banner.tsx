"use client";

import { useId, useSyncExternalStore } from "react";
import { Truck } from "lucide-react";
import { useI18n } from "./i18n-provider";
import { deliveryCountries, parseDeliveryCountry, defaultDeliveryCountry } from "@/lib/delivery-country";
import type { DeliveryCountry } from "@/lib/delivery-country";
import type { Locale } from "@/lib/i18n/dictionaries";

const key = "rb-delivery-country";
const changed = "rb-delivery-country-change";
let selected: DeliveryCountry | undefined;

const copy: Record<Locale, [label: string, f: string, other: string, contact: string]> = {
  fr: ["Pays de livraison", "Tarif France. Délais et frais de livraison à confirmer.", "Tarif France à titre indicatif. Prix local, délais et frais à confirmer.", "Nous contacter pour la livraison"],
  en: ["Delivery country", "French price list. Delivery times and charges to be confirmed.", "French prices for reference. Local prices, delivery times and charges to be confirmed.", "Ask about delivery"],
  de: ["Lieferland", "Französische Preisliste. Liefertermine und -kosten auf Anfrage.", "Französische Preise zur Orientierung. Lokale Preise sowie Liefertermine und -kosten auf Anfrage.", "Lieferung anfragen"],
  ru: ["Страна доставки", "Французский прайс. Сроки и стоимость доставки уточняются.", "Французский прайс для ориентира. Местные цены, сроки и стоимость доставки уточняются.", "Уточнить доставку"],
  ar: ["بلد التوصيل", "الأسعار الفرنسية. يُرجى التأكد من المواعيد وتكاليف التوصيل.", "الأسعار الفرنسية للمرجعية. يُرجى الاستفسار عن الأسعار المحلية ومواعيد التوصيل وتكاليفه.", "استفسر عن التوصيل"],
};

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  return () => window.removeEventListener(changed, notify);
}

function getCountry() {
  if (selected) return selected;
  try {
    return parseDeliveryCountry(window.sessionStorage.getItem(key));
  } catch {
    return defaultDeliveryCountry;
  }
}

function updateCountry(value: string) {
  const country = parseDeliveryCountry(value);
  selected = country;
  try { window.sessionStorage.setItem(key, country); } catch { /* Keep the tab-local choice. */ }
  window.dispatchEvent(new Event(changed));
}

export function DeliveryCountryBanner() {
  const { locale } = useI18n();
  const id = useId();
  const country = useSyncExternalStore(subscribe, getCountry, () => defaultDeliveryCountry);
  const [label, french, other, contact] = copy[locale];
  const regions = new Intl.DisplayNames(locale, { type: "region" });
  return (
    <section className="rb-delivery-banner" aria-labelledby={id}>
      <div className="rb-delivery-select">
        <Truck size={20} aria-hidden="true" />
        <label id={id} htmlFor={`${id}-country`}>{label}</label>
        <select id={`${id}-country`} value={country} onChange={(event) => updateCountry(event.target.value)} aria-describedby={`${id}-info`}>
          {deliveryCountries.map((code) => <option value={code} key={code}>{regions.of(code)}</option>)}
        </select>
      </div>
      <p id={`${id}-info`} aria-live="polite">{country === "FR" ? french : other}</p>
      <a href={`mailto:sale@royal-baltic.com?subject=${encodeURIComponent(`HoReCa Express · ${label}: ${regions.of(country)} (${country})`)}`}>{contact}</a>
    </section>
  );
}
