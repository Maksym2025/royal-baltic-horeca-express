"use client";
import { facetGroups, facetOptions, type FacetGroup, type FacetSelection, type FacetValue } from "@/lib/catalog-facets";
import type { Locale } from "@/lib/i18n/dictionaries";

const copy: Record<Locale, [string, string, string, string, string, ...string[]]> = {
  fr: ["Conservation", "Découpe", "Préparation", "Fruits de mer", "Réinitialiser", "Réfrigéré", "Surgelé", "Entier", "Filet", "Fumé à chaud", "Fumé à froid", "Séché", "Salé", "Crevettes", "Saint-Jacques", "Autres fruits de mer", "Résultats"],
  en: ["Storage", "Cut", "Preparation", "Seafood", "Clear filters", "Chilled", "Frozen", "Whole", "Fillet", "Hot-smoked", "Cold-smoked", "Dried", "Salted", "Shrimp", "Scallops", "Other seafood", "Results"],
  de: ["Lagerung", "Zuschnitt", "Verarbeitung", "Meeresfrüchte", "Filter zurücksetzen", "Gekühlt", "Tiefgekühlt", "Ganz", "Filet", "Heiß geräuchert", "Kalt geräuchert", "Getrocknet", "Gesalzen", "Garnelen", "Jakobsmuscheln", "Andere Meeresfrüchte", "Ergebnisse"],
  ru: ["Хранение", "Разделка", "Обработка", "Морепродукты", "Сбросить фильтры", "Охлаждённое", "Замороженное", "Целая рыба", "Филе", "Горячее копчение", "Холодное копчение", "Вяленая", "Солёная", "Креветки", "Гребешки", "Другие морепродукты", "Найдено"],
  ar: ["التخزين", "التقطيع", "المعالجة", "المأكولات البحرية", "إعادة ضبط الفلاتر", "مبرد", "مجمد", "سمكة كاملة", "فيليه", "مدخن ساخناً", "مدخن بارداً", "مجفف", "مملح", "روبيان", "محار الإسكالوب", "مأكولات بحرية أخرى", "النتائج"],
};

export const catalogToolbarCopy = {
  fr: { sort: "Trier par", sortName: "Nom : A à Z", sortPrice: "Prix croissant", view: ["Grille", "Liste"], search: "Rechercher dans le catalogue" },
  en: { sort: "Sort by", sortName: "Name: A to Z", sortPrice: "Price: low to high", view: ["Grid", "List"], search: "Search the catalog" },
  de: { sort: "Sortieren nach", sortName: "Name: A bis Z", sortPrice: "Niedrigster Preis zuerst", view: ["Raster", "Liste"], search: "Katalog durchsuchen" },
  ru: { sort: "Сортировка", sortName: "Название: А–Я", sortPrice: "По возрастанию цены", view: ["Плитка", "Список"], search: "Поиск по каталогу" },
  ar: { sort: "الترتيب حسب", sortName: "الاسم أبجدياً", sortPrice: "السعر من الأقل", view: ["شبكة", "قائمة"], search: "ابحث في الكتالوج" },
} satisfies Record<Locale, { sort: string; sortName: string; sortPrice: string; view: [string, string]; search: string }>;

export function CatalogFilterPanel({ locale, selected, counts, resultCount, toggle, clear, hasFilters }: {
  locale: Locale;
  selected: FacetSelection;
  counts: Partial<Record<FacetValue, number>>;
  resultCount: number;
  toggle: (group: FacetGroup, value: FacetValue) => void;
  clear: () => void;
  hasFilters: boolean;
}) {
  const names = copy[locale];
  const options = Object.values(facetOptions).flat();
  return <section className="rb-facet-panel">
    {facetGroups.map((group, index) => <fieldset className="rb-facet-group" key={group}>
      <legend>{names[index]}</legend>
      <div>{facetOptions[group].map((value) => {
        const active = selected[group]?.includes(value) ?? false;
        const count = counts[value] ?? 0;
        return <button key={value} type="button" aria-pressed={active} disabled={!active && count === 0} onClick={() => toggle(group, value)}>
          {names[5 + options.indexOf(value)]} <span>{new Intl.NumberFormat(locale).format(count)}</span>
        </button>;
      })}</div>
    </fieldset>)}
    <div className="rb-facet-tools">
      <span role="status">{names[names.length - 1]}: {new Intl.NumberFormat(locale).format(resultCount)}</span>
      <button type="button" className="rb-text-button" disabled={!hasFilters} onClick={clear}>{names[4]}</button>
    </div>
  </section>;
}
