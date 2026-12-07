import type { Locale } from "./dictionaries";

export const catalogCollections = ["salmon", "trout", "seafood", "whitefish", "roe"] as const;
export type CatalogCollection = (typeof catalogCollections)[number];

export const catalogCollectionLabels: Record<Locale, Record<CatalogCollection, string>> = {
  fr: { trout: "Truite", salmon: "Saumon", seafood: "Fruits de mer", whitefish: "Poissons blancs", roe: "Œufs de poisson" },
  en: { trout: "Trout", salmon: "Salmon", seafood: "Seafood", whitefish: "Whitefish", roe: "Fish roe" },
  de: { trout: "Forelle", salmon: "Lachs", seafood: "Meeresfrüchte", whitefish: "Weißfisch", roe: "Fischrogen" },
  ru: { trout: "Форель", salmon: "Лосось", seafood: "Морепродукты", whitefish: "Белая рыба", roe: "Икра" },
  ar: { trout: "تروتة", salmon: "سلمون", seafood: "مأكولات بحرية", whitefish: "سمك أبيض", roe: "بيض السمك" },
};
