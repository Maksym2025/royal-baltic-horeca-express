import type { Locale } from "@/lib/i18n/dictionaries";
const strings = {
  test: "Boutique test · Aucune vente réelle|Test store · No real sales|Testshop · Kein Verkauf|Тестовый магазин · Без продаж|متجر تجريبي · لا بيع فعلي",
  hero: "De la mer à votre cuisine|From sea to kitchen|Vom Meer in Ihre Küche|Из моря на вашу кухню|من البحر إلى مطبخك",
  sub: "Poissons et fruits de mer pour les professionnels de la restauration.|Fish and seafood for professional kitchens.|Fisch und Meeresfrüchte für die Gastronomie.|Рыба и морепродукты для профессиональной кухни.|أسماك ومأكولات بحرية للمطابخ المحترفة.",
  go: "Voir le catalogue|Browse products|Zum Sortiment|В каталог|عرض المنتجات",
  one: "Dès un carton|From one case|Ab einem Karton|От одной коробки|من صندوق واحد",
  cold: "Chaîne du froid|Cold chain|Kühlkette|Холодовая цепь|سلسلة التبريد",
  shipping:
    "Livraison sur devis|Delivery on request|Lieferung auf Anfrage|Доставка по запросу|التوصيل حسب الطلب",
  pro: "Tarifs professionnels|Trade prices|Gewerbepreise|Оптовые цены|أسعار الجملة",
  catalog: "Nos produits|Our products|Unser Sortiment|Наши товары|منتجاتنا",
  all: "Tout voir|All|Alle|Все|الكل",
  fish: "Poissons|Fish|Fisch|Рыба|أسماك",
  shell: "Crustacés|Shellfish|Krustentiere|Ракообразные|قشريات",
  eggs: "Œufs de poisson|Fish roe|Fischrogen|Икра|بيض السمك",
  chilled: "Frais|Chilled|Gekühlt|Охлаждённые|مبرد",
  frozen: "Surgelé|Frozen|Tiefgekühlt|Замороженные|مجمد",
  salmon: "Saumon entier|Whole salmon|Lachs ganz|Лосось целый|سلمون كامل",
  prawns:
    "Gambas entières|Whole tiger prawns|Riesengarnelen|Тигровые креветки|روبيان كامل",
  bass: "Bar entier|Whole sea bass|Wolfsbarsch ganz|Сибас целый|قاروص كامل",
  roe: "Œufs de saumon|Salmon roe|Lachskaviar|Икра лосося|بيض السلمون",
  heads: "Têtes de saumon|Salmon heads|Lachsköpfe|Головы лосося|رؤوس السلمون",
  salmonDesc:
    "Pour la découpe en filets ou en darnes.|For filleting or cutting into steaks.|Für Filets oder Steaks.|Для разделки на филе и стейки.|للفيليه أو الشرائح.",
  prawnsDesc:
    "Avec carapace, pour le gril ou la plancha.|Shell-on prawns for the grill or griddle.|Mit Schale für Grill oder Plancha.|В панцире, для гриля или планчи.|بالقشر للشواء.",
  bassDesc:
    "À rôtir entier ou en croûte de sel.|Roast whole or bake in a salt crust.|Im Ganzen oder in der Salzkruste garen.|Для запекания целиком или в соли.|للشوي كاملاً أو في قشرة الملح.",
  roeDesc:
    "Pour les canapés et les entrées froides.|For canapés and cold starters.|Für Canapés und kalte Vorspeisen.|Для канапе и холодных закусок.|للمقبلات الباردة.",
  headsDesc:
    "Pour les fumets et les soupes de poisson.|For stocks and fish soups.|Für Fischfond und Suppen.|Для бульонов и рыбных супов.|للمرق والحساء.",
  search:
    "Rechercher un produit…|Search products…|Produkte suchen…|Найти товар…|ابحث عن منتج…",
  box: "carton|case|Karton|коробка|صندوق",
  add: "Ajouter|Add|Hinzufügen|Добавить|إضافة",
  available: "En stock|In stock|Auf Lager|В наличии|متوفر",
  out: "Rupture de stock|Out of stock|Ausverkauft|Нет в наличии|غير متوفر",
  soon: "Réapprovisionnement prévu|Restock expected|Nachschub erwartet|Ожидается поставка|متوقع قريبًا",
  sort: "Disponibilité|Availability|Verfügbarkeit|Наличие|التوفر",
  price: "Prix / kg|Price / kg|Preis / kg|Цена за кг|السعر للكيلو",
  ask: "Prix sur demande|Price on request|Preis auf Anfrage|Цена по запросу|السعر عند الطلب",
  chef: "Sélection du chef|Chef’s selection|Empfehlung der Küche|Выбор шефа|مختارات الشيف",
  related:
    "À découvrir aussi|You may also like|Weitere Produkte|Другие товары|منتجات أخرى",
  clear: "Réinitialiser|Reset|Zurücksetzen|Сбросить|إعادة ضبط",
  none: "Aucun produit trouvé|No products found|Keine Treffer|Ничего не найдено|لا توجد نتائج",
  empty:
    "Votre panier est vide|Your basket is empty|Ihr Warenkorb ist leer|Корзина пуста|السلة فارغة",
  next: "Passer commande|Checkout|Zur Kasse|Оформить заказ|إتمام الطلب",
  back: "Continuer mes achats|Continue shopping|Weiter einkaufen|Продолжить покупки|متابعة التسوق",
  total:
    "Total hors livraison|Total excluding delivery|Summe ohne Lieferung|Итого без доставки|المجموع دون التوصيل",
  delivery:
    "Transport à confirmer avant paiement|Delivery quoted before payment|Lieferkosten vor Zahlung bestätigen|Доставка согласуется до оплаты|تأكيد التوصيل قبل الدفع",
  submit:
    "Confirmer la commande test|Confirm test order|Testbestellung bestätigen|Подтвердить тестовый заказ|تأكيد الطلب التجريبي",
  invoice:
    "Virement sur facture pro forma|Prepay by pro forma invoice|Vorkasse per Proformarechnung|Предоплата по счёту|دفع مسبق بالفاتورة",
  decline:
    "Simuler un refus de carte|Simulate card decline|Kartenablehnung simulieren|Проверить отказ карты|محاكاة رفض البطاقة",
  refused:
    "Carte refusée. Aucun débit. Choisissez le virement.|Card declined. No charge. Choose transfer.|Karte abgelehnt. Keine Belastung. Überweisung wählen.|Платёж отклонён. Списаний нет. Выберите перевод.|رُفضت البطاقة. اختر التحويل.",
  changed:
    "Prix ou stock modifié. Vérifiez le panier.|Price or stock changed. Review basket.|Preis oder Bestand geändert. Warenkorb prüfen.|Изменились цена или остаток. Проверьте корзину.|تغير السعر أو المخزون. راجع السلة.",
  fail: "Échec. Réessayez.|Failed. Try again.|Fehler. Erneut versuchen.|Ошибка. Попробуйте ещё раз.|حاول مجددا.",
  done: "Commande test enregistrée|Test order recorded|Testbestellung erfasst|Тестовый заказ создан|تم تسجيل الطلب التجريبي",
  unpaid:
    "Non payée · Aucune expédition|Unpaid · No dispatch|Unbezahlt · Kein Versand|Не оплачен · Без отгрузки|غير مدفوع · دون شحن",
  info: "Utilisez des données fictives. Historique sur cet appareil uniquement.|Use fictional details. History on this device only.|Nur Testdaten verwenden. Verlauf nur auf diesem Gerät.|Используйте вымышленные данные. История только на этом устройстве.|استخدم بيانات وهمية. السجل على هذا الجهاز فقط.",
  company: "Établissement|Business|Betrieb|Компания|الشركة",
  address:
    "Rue, code postal et ville|Street, postcode and city|Straße, PLZ und Ort|Улица, индекс и город|الشارع والرمز والمدينة",
  country:
    "Pays de livraison|Delivery country|Lieferland|Страна доставки|بلد التوصيل",
  method: "Paiement|Payment|Zahlung|Оплата|الدفع",
  remove: "Supprimer|Remove|Entfernen|Удалить|حذف",
  close: "Fermer|Close|Schließen|Закрыть|إغلاق",
  noorders:
    "Aucune commande|No orders|Keine Bestellungen|Заказов пока нет|لا توجد طلبات",
  edit: "Modifier|Edit|Ändern|Изменить|تعديل",
};
export function labels(locale: Locale) {
  const i = ["fr", "en", "de", "ru", "ar"].indexOf(locale);
  return Object.fromEntries(
    Object.entries(strings).map(([k, v]) => [k, v.split("|")[i]]),
  ) as Record<string, string>;
}
