import type { Locale } from "./i18n/dictionaries";

export const pwaName = "HoReCa Express";
export const siteTitle = "HoReCa Express - Royal Baltic Trade";

export const siteDescription: Record<Locale, string> = {
  fr: "Poissons et fruits de mer pour les professionnels de l’hôtellerie et de la restauration.",
  de: "Fisch und Meeresfrüchte für Gastronomie, Hotellerie und Catering.",
  en: "Fish and seafood for hospitality, restaurants and catering businesses.",
  ru: "Рыба и морепродукты для ресторанов, отелей и кейтеринга.",
  ar: "أسماك ومأكولات بحرية للمطاعم والفنادق وشركات تقديم الطعام.",
};

export const openGraphLocale: Record<Locale, string> = {
  fr: "fr_FR", de: "de_DE", en: "en_GB", ru: "ru_RU", ar: "ar",
};
