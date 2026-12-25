import type { Locale } from "@/lib/i18n/dictionaries";
const strings = {
  minimum: "Min. |Min. |Min. |Мин. |الحد الأدنى ",
  wild: "Pêche sauvage|Wild catch|Wildfang|Дикий вылов|صيد بري",
  farm: "Aquaculture|Aquaculture|Aquakultur|Аквакультура|استزراع",
  days: "jours de conservation|days shelf life|Tage haltbar|дн. хранения|أيام الصلاحية",
  allergens: "Allergènes|Allergens|Allergene|Аллергены|مسببات الحساسية",
  test: "Catalogue · Commandes en ligne indisponibles|Catalog · Online ordering unavailable|Katalog · Online-Bestellung noch nicht verfügbar|Каталог · Онлайн-заказы пока недоступны|الكتالوج · الطلب عبر الإنترنت غير متاح",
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
  cartTitle: "Panier|Basket|Warenkorb|Корзина|السلة",
  cartSummary: "Récapitulatif|Order summary|Bestellübersicht|Ваш заказ|ملخص الطلب",
  cartItems: "Vos articles|Your items|Ihre Artikel|Товары в корзине|منتجاتك",
  cartCount: "Cartons|Cases|Kartons|Ящиков|الصناديق",
  cartWeight: "Poids total|Total weight|Gesamtgewicht|Общий вес|الوزن الكلي",
  cartSubtotal: "Sous-total|Subtotal|Zwischensumme|Сумма товаров|المجموع الفرعي",
  cartDelivery: "Livraison|Delivery|Lieferung|Доставка|التوصيل",
  cartQuote: "À confirmer|To be confirmed|Noch zu bestätigen|Уточняется|يتم التأكيد لاحقاً",
  cartEmptyHint: "Découvrez notre assortiment et choisissez vos produits.|Browse our catalogue and choose your products.|Entdecken Sie unser Sortiment und wählen Sie Ihre Produkte.|Выберите нужные товары в нашем каталоге.|تصفح الكتالوج واختر منتجاتك.",
  cartClosedHint: "Vous pouvez consulter les produits. Les commandes en ligne ne sont pas encore ouvertes.|You can browse products. Online ordering is not open yet.|Sie können Produkte ansehen. Online-Bestellungen sind noch nicht geöffnet.|Товары можно просматривать. Онлайн-заказы пока не открыты.|يمكنك تصفح المنتجات. الطلبات عبر الإنترنت ليست متاحة بعد.",
  cartClosed: "Commande indisponible|Ordering unavailable|Bestellung noch geschlossen|Заказы пока закрыты|الطلب غير متاح",
  next: "Passer commande|Checkout|Zur Kasse|Оформить заказ|إتمام الطلب",
  back: "Continuer mes achats|Continue shopping|Weiter einkaufen|Продолжить покупки|متابعة التسوق",
  total:
    "Total hors livraison|Total excluding delivery|Summe ohne Lieferung|Итого без доставки|المجموع دون التوصيل",
  delivery:
    "Transport à confirmer avant paiement|Delivery quoted before payment|Lieferkosten vor Zahlung bestätigen|Доставка согласуется до оплаты|تأكيد التوصيل قبل الدفع",
  submit:
    "Enregistrer la demande locale|Save local request|Lokale Anfrage speichern|Сохранить заявку на устройстве|حفظ الطلب على الجهاز",
  invoice:
    "Virement sur facture pro forma|Prepay by pro forma invoice|Vorkasse per Proformarechnung|Предоплата по счёту|دفع مسبق بالفاتورة",
  decline:
    "Paiement par carte indisponible|Card payment unavailable|Kartenzahlung nicht verfügbar|Оплата картой недоступна|الدفع بالبطاقة غير متاح",
  refused:
    "Carte refusée. Aucun débit. Choisissez le virement.|Card declined. No charge. Choose transfer.|Karte abgelehnt. Keine Belastung. Überweisung wählen.|Платёж отклонён. Списаний нет. Выберите перевод.|رُفضت البطاقة. اختر التحويل.",
  changed:
    "Prix ou stock modifié. Vérifiez le panier.|Price or stock changed. Review basket.|Preis oder Bestand geändert. Warenkorb prüfen.|Изменились цена или остаток. Проверьте корзину.|تغير السعر أو المخزون. راجع السلة.",
  fail: "Échec. Réessayez.|Failed. Try again.|Fehler. Erneut versuchen.|Ошибка. Попробуйте ещё раз.|حاول مجددا.",
  done: "Demande locale enregistrée · aucun achat|Local request saved · no purchase|Lokale Anfrage gespeichert · kein Kauf|Заявка на устройстве сохранена · без покупки|تم حفظ الطلب على الجهاز · لا شراء",
  unpaid:
    "Non payée · Aucune expédition|Unpaid · No dispatch|Unbezahlt · Kein Versand|Не оплачен · Без отгрузки|غير مدفوع · دون شحن",
  info: "Ne saisissez pas de données personnelles. Historique sur cet appareil uniquement.|Do not enter personal information. History stays on this device.|Keine persönlichen Daten eingeben. Verlauf nur auf diesem Gerät.|Не вводите личные данные. История только на этом устройстве.|لا تدخل بيانات شخصية. السجل على هذا الجهاز فقط.",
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
    Object.entries({ ...strings, ...recovery }).map(([k, v]) => [
      k,
      v.split("|")[i],
    ]),
  ) as Record<string, string>;
}

const recovery = {
  weekly:
    "Pêche de la semaine et favoris HoReCa|Weekly catch and HoReCa favourites|Wochenfang und HoReCa-Favoriten|Улов недели и хиты HoReCa|صيد الأسبوع ومختارات المطاعم",
  weeklySub:
    "Notre sélection de la semaine pour votre carte.|Our weekly selection for your menu.|Unsere Auswahl für Ihre Wochenkarte.|Подборка для меню на эту неделю.|اختيارات الأسبوع لقائمتك",
  deal: "Offre de la semaine|Weekly special|Angebot der Woche|Акционный товар недели|عرض الأسبوع",
  featuredProduct: "Produit à découvrir|Featured product|Produkt im Fokus|Товар недели|منتج مميز",
  catalog:
    "Catalogue de gros|Wholesale catalogue|Großhandelskatalog|Оптовый каталог|كتالوج الجملة",
  notes:
    "Prix au kilo et au carton. Commande par cartons entiers.|Prices per kg and case. Whole cases only.|Preise pro kg und Karton. Nur ganze Kartons.|Цены за килограмм и ящик. Заказ кратно ящику.|سعر الكيلو والصندوق. الطلب بصناديق كاملة",
  chef: "Sélection du chef et recommandations|Chef’s selection and recommendations|Empfehlungen des Küchenchefs|Выбор шефа и рекомендуемые товары|اختيارات الشيف وتوصياته",
  cats: "Catégories|Categories|Kategorien|Категории|الفئات",
  cab: "Espace B2B|B2B account|B2B-Konto|B2B-кабинет|حساب الشركات",
  search:
    "Rechercher par référence, poisson ou découpe…|Search SKU, fish or cut…|Artikelnummer, Fisch oder Zuschnitt…|Поиск по артикулу, рыбе или разделке…|ابحث بالرمز أو السمكة أو القطعة",
  shell: "Fruits de mer|Seafood|Meeresfrüchte|Морепродукты|مأكولات بحرية",
  eggs: "Œufs et caviar|Roe and caviar|Rogen und Kaviar|Икра|الكافيار",
  deli: "Épicerie fine de la mer|Seafood delicacies|Feinkost|Морские деликатесы|أطايب البحر",
  fish: "Poissons|Fish|Fisch|Рыба|أسماك",
  chilled: "Réfrigéré|Chilled|Gekühlt|Охлаждённые|مبرد",
  frozen: "Surgelé|Frozen|Tiefgekühlt|Замороженные|مجمد",
  salt: "Salé|Salted|Gesalzen|Солёные|مملح",
  coldSmoke:
    "Fumé à froid|Cold-smoked|Kaltgeräuchert|Холодного копчения|تدخين بارد",
  hotSmoke:
    "Fumé à chaud|Hot-smoked|Heißgeräuchert|Горячего копчения|تدخين ساخن",
  smoke: "Fumé|Smoked|Geräuchert|Копчёные|مدخن",
  process: "Préparation|Processing|Verarbeitung|Обработка|التجهيز",
  storage: "Conservation|Storage|Lagerung|Хранение|الحفظ",
  grid: "Grille|Grid|Raster|Плитка|شبكة",
  fast: "Commande rapide|Quick order|Schnellbestellung|Быстрый заказ|طلب سريع",
  box: "carton|case|Karton|ящ.|صندوق",
  admin: "Administration|Store admin|Verwaltung|Админ-панель|الإدارة",
  nextSlide: "Suivant|Next|Weiter|Далее|التالي",
  prevSlide: "Précédent|Previous|Zurück|Назад|السابق",
  dorade: "Dorade entière|Whole sea bream|Dorade ganz|Дорада целая|دنيس كامل",
  doradeDesc:
    "Pour une cuisson entière au four ou au gril.|For whole roasting or grilling.|Zum Grillen oder Backen im Ganzen.|Для запекания целиком или на гриле.|للشواء كاملة",
  hake: "Merlu surgelé|Frozen hake|Seehecht tiefgekühlt|Хек замороженный|نازلي مجمد",
  hakeDesc:
    "Pour les portions panées et les plats mijotés.|For breaded portions or stews.|Für panierte Portionen oder Eintöpfe.|Для порционных блюд и тушения.|للقلي واليخنات",
  mackerel:
    "Maquereau entier|Whole mackerel|Makrele ganz|Скумбрия целая|ماكريل كامل",
  mackerelDesc:
    "Poisson gras à griller ou à mariner.|Oily fish for grilling or marinating.|Für Grill und Marinaden.|Жирная рыба для гриля и маринадов.|للشواء والتتبيل",
  fillets:
    "Filets de poisson blanc|White fish fillets|Weißfischfilets|Филе белой рыбы|فيليه سمك أبيض",
  filletsDesc:
    "Pour la cuisson vapeur ou à la poêle.|For steaming or pan frying.|Zum Dünsten oder Braten.|Для жарки или приготовления на пару.|للطهي بالبخار أو القلي",
  salted: "Hareng salé|Salted herring|Salzhering|Сельдь солёная|رنجة مملحة",
  saltedDesc:
    "Pour les entrées froides et les salades.|For cold starters and salads.|Für Vorspeisen und Salate.|Для холодных закусок и салатов.|للسلطات والمقبلات",
  hot: "Hareng fumé à chaud|Hot-smoked herring|Bückling|Сельдь горячего копчения|رنجة مدخنة على الساخن",
  hotDesc:
    "Pour les assiettes de poisson fumé.|For smoked fish platters.|Für Räucherfischplatten.|Для рыбных тарелок и закусок.|لأطباق السمك المدخن",
  smoked:
    "Saumon fumé à froid|Cold-smoked salmon|Lachs kaltgeräuchert|Лосось холодного копчения|سلمون مدخن على البارد",
  smokedDesc:
    "En tranches pour les buffets et les petits déjeuners.|Sliced for buffets and breakfast service.|In Scheiben für das Frühstücksbuffet.|Нарезка для завтраков и фуршетов.|شرائح للفطور والبوفيه",
};
