import type { Locale } from "./dictionaries";

export const cardCommercialCopy = {
  fr: { minimum: "Minimum", temperature: "Température de conservation", pallet: "Colis par palette", unknown: "Non renseigné", origin: "Pays d’origine", total: "Total HT", quantity: "Nombre de colis", max: "Maximum pour cette commande", photo: "Photo à venir", details: "Voir la fiche", stock: "En stock", left: "Il reste" },
  en: { minimum: "Minimum", temperature: "Storage temperature", pallet: "Cartons per pallet", unknown: "Not specified", origin: "Country of origin", total: "Total excl. VAT", quantity: "Number of boxes", max: "Maximum for this order", photo: "Photo coming soon", details: "View product", stock: "In stock", left: "Only" },
  de: { minimum: "Mindestmenge", temperature: "Lagertemperatur", pallet: "Kartons pro Palette", unknown: "Nicht angegeben", origin: "Ursprungsland", total: "Summe netto", quantity: "Anzahl Kartons", max: "Maximum für diese Bestellung", photo: "Foto folgt", details: "Produkt ansehen", stock: "Auf Lager", left: "Nur noch" },
  ru: { minimum: "Мин. партия", temperature: "Температура хранения", pallet: "Коробов на паллете", unknown: "Не указано", origin: "Страна происхождения", total: "Итого без НДС", quantity: "Количество коробов", max: "Максимум для этого заказа", photo: "Фото пока нет", details: "Подробнее", stock: "Доступно", left: "Осталось" },
  ar: { minimum: "الحد الأدنى", temperature: "درجة حرارة التخزين", pallet: "صناديق لكل منصة", unknown: "غير محدد", origin: "بلد المنشأ", total: "الإجمالي قبل الضريبة", quantity: "عدد الصناديق", max: "الحد الأقصى لهذا الطلب", photo: "الصورة قريبًا", details: "عرض المنتج", stock: "متوفر", left: "متبقٍ فقط" },
} satisfies Record<Locale, Record<string, string>>;
