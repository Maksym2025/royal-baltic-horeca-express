import type { Locale } from "../i18n/dictionaries";
import { publicAnswers } from "./public-answers.generated.mjs";

export const quickTopics = ["delivery", "catalog", "registration"] as const;
const topicLinks = {
  delivery: "contact",
  catalog: "catalog",
  registration: "account",
  ordering: "catalog",
  orderStatus: "orders",
  payment: "contact",
  contact: "contact",
  unknown: "contact",
} as const;
type BaseTopic = keyof typeof topicLinks;
const articleLinks = { business: "catalog", coverage: "contact", location: "contact", minimumOrder: "contact" } as const;
export type SupportTopic = BaseTopic | keyof typeof articleLinks;
export const supportLinks = {
  catalog: "/live",
  account: "/account",
  orders: "/account?view=orders",
  contact: "mailto:sale@royal-baltic.com",
} as const;
type Copy = {
  title: string; subtitle: string; open: string; close: string; ask: string; send: string;
  greeting: string; privateNote: string;
  quick: Record<(typeof quickTopics)[number], string>;
  links: Record<keyof typeof supportLinks, string>;
  answers: Record<BaseTopic, string>;
};

// Reviewed public product copy only. Sources: components/shop-copy.ts and
// components/market-footer.tsx, app/layout.tsx, app/live and account routes.
// Keep site policies, exact delivery estimates and live commercial data out.
export const supportCopy: Record<Locale, Copy> = {
  fr: {
    title: "Aide HoReCa Express", subtitle: "Assistant automatique", open: "Ouvrir l’assistant HoReCa", close: "Fermer le chat", ask: "Votre question…", send: "Envoyer",
    greeting: "Bonjour ! Je peux vous orienter sur le catalogue, la livraison et le compte professionnel.",
    privateNote: "Ne saisissez pas de données personnelles ou de paiement.",
    quick: { delivery: "Livraison", catalog: "Prix et disponibilité", registration: "Compte professionnel" },
    links: { catalog: "Voir le catalogue", account: "Ouvrir l’espace B2B", orders: "Ouvrir mes commandes", contact: "Écrire à l’équipe commerciale" },
    answers: {
      delivery: "HoReCa Express propose la livraison frigorifique en France. Pour vérifier votre adresse, les frais ou une date précise, contactez notre équipe commerciale.",
      catalog: "Consultez les prix et les disponibilités affichés dans le catalogue. La fiche de chaque produit présente son conditionnement.",
      registration: "Ouvrez l’espace B2B et créez un compte, puis renseignez les informations de votre entreprise. L’équipe Royal Baltic vérifie la demande.",
      ordering: "Choisissez vos produits dans le catalogue et ajoutez-les au panier par carton entier. Depuis le panier, passez à la commande et vérifiez les conditions avant de la valider.",
      orderStatus: "Connectez-vous pour consulter vos commandes. Je ne peux pas voir l’état de votre commande dans le chat.",
      payment: "Je ne peux pas confirmer un paiement ni vos conditions de règlement dans le chat. Vérifiez les options à la commande ou écrivez à l’équipe commerciale.",
      contact: "Vous pouvez écrire directement à notre équipe commerciale. Ce chat ne transfère pas automatiquement les messages.",
      unknown: "Je n’ai pas de réponse sûre à cette question. Essayez de la reformuler ou écrivez à notre équipe commerciale.",
    },
  },
  de: {
    title: "Hilfe von HoReCa Express", subtitle: "Automatischer Assistent", open: "HoReCa-Assistent öffnen", close: "Chat schließen", ask: "Ihre Frage…", send: "Senden",
    greeting: "Guten Tag! Ich helfe Ihnen bei Fragen zum Katalog, zur Lieferung und zum Geschäftskonto.",
    privateNote: "Bitte keine persönlichen Daten oder Zahlungsdaten eingeben.",
    quick: { delivery: "Lieferung", catalog: "Preise & Bestand", registration: "Geschäftskonto" },
    links: { catalog: "Katalog öffnen", account: "Zum B2B-Bereich", orders: "Meine Bestellungen öffnen", contact: "Vertriebsteam anschreiben" },
    answers: {
      delivery: "HoReCa Express bietet Kühltransporte in Frankreich an. Ob Ihre Adresse beliefert wird und welche Kosten und Termine gelten, klärt unser Vertriebsteam.",
      catalog: "Die angezeigten Preise & Bestanden finden Sie im Katalog. Die Verpackungseinheit steht auf der jeweiligen Produktseite.",
      registration: "Erstellen Sie im B2B-Bereich ein Konto und geben Sie anschließend Ihre Firmendaten an. Royal Baltic prüft Ihren Antrag.",
      ordering: "Wählen Sie Produkte im Katalog und legen Sie sie kartonweise in den Warenkorb. Prüfen Sie beim Bestellabschluss die Angaben, bevor Sie die Bestellung bestätigen.",
      orderStatus: "Melden Sie sich an, um Ihre Bestellungen einzusehen. Der Chat hat keinen Zugriff auf Ihren Bestellstatus.",
      payment: "Der Chat kann weder Zahlungen noch Ihre Zahlungsbedingungen bestätigen. Prüfen Sie die Optionen beim Bestellabschluss oder schreiben Sie unserem Vertriebsteam.",
      contact: "Sie können unserem Vertriebsteam direkt schreiben. Dieser Chat leitet keine Nachrichten automatisch weiter.",
      unknown: "Darauf habe ich keine verlässliche Antwort. Formulieren Sie die Frage anders oder schreiben Sie unserem Vertriebsteam.",
    },
  },
  en: {
    title: "HoReCa Express help", subtitle: "Automated assistant", open: "Open HoReCa assistant", close: "Close chat", ask: "Your question…", send: "Send",
    greeting: "Hello! I can help you find information about the catalog, delivery and business accounts.",
    privateNote: "Do not enter personal or payment information.",
    quick: { delivery: "Delivery", catalog: "Prices and availability", registration: "Business account" },
    links: { catalog: "Open catalog", account: "Open B2B account", orders: "Open my orders", contact: "Email the sales team" },
    answers: {
      delivery: "HoReCa Express offers refrigerated delivery in France. Contact our sales team to check your address, delivery costs or a specific date.",
      catalog: "See the displayed prices and availability in the catalog. Each product page shows its pack size.",
      registration: "Create an account in the B2B area, then enter your company details. Royal Baltic reviews your application.",
      ordering: "Choose products from the catalog and add whole cartons to your basket. At checkout, review the details before confirming your order.",
      orderStatus: "Sign in to view your orders. This chat cannot see your order status.",
      payment: "This chat cannot verify a payment or your payment terms. Check the options at checkout or email the sales team.",
      contact: "You can email our sales team directly. This chat does not forward messages automatically.",
      unknown: "I don’t have a reliable answer to that. Try rephrasing the question or email our sales team.",
    },
  },
  ru: {
    title: "Помощь HoReCa Express", subtitle: "Автоматический помощник", open: "Открыть помощника HoReCa", close: "Закрыть чат", ask: "Ваш вопрос…", send: "Отправить",
    greeting: "Здравствуйте! Подскажу, где посмотреть каталог, как узнать о доставке и открыть B2B-аккаунт.",
    privateNote: "Не вводите личные или платёжные данные.",
    quick: { delivery: "Доставка", catalog: "Цены и наличие", registration: "B2B-аккаунт" },
    links: { catalog: "Открыть каталог", account: "Открыть B2B-кабинет", orders: "Открыть мои заказы", contact: "Написать отделу продаж" },
    answers: {
      delivery: "HoReCa Express предлагает рефрижераторную доставку по Франции. Чтобы уточнить конкретный адрес, стоимость или дату, напишите в отдел продаж.",
      catalog: "Цены и наличие указаны в каталоге. Упаковка и количество в ней указаны в карточке товара.",
      registration: "Создайте аккаунт в B2B-кабинете и заполните данные компании. Команда Royal Baltic рассмотрит заявку.",
      ordering: "Выберите товар в каталоге и добавьте в корзину целые ящики. Перед подтверждением заказа проверьте данные на странице оформления.",
      orderStatus: "Войдите в аккаунт, чтобы открыть свои заказы. Чат не видит статус вашего заказа.",
      payment: "Чат не может подтвердить оплату или назвать ваши условия расчёта. Проверьте варианты при оформлении или напишите в отдел продаж.",
      contact: "Напишите напрямую в отдел продаж. Сообщения из этого чата не пересылаются автоматически.",
      unknown: "У меня нет надёжного ответа на этот вопрос. Попробуйте переформулировать его или напишите в отдел продаж.",
    },
  },
  ar: {
    title: "مساعدة HoReCa Express", subtitle: "مساعد آلي", open: "فتح مساعد HoReCa", close: "إغلاق المحادثة", ask: "سؤالك…", send: "إرسال",
    greeting: "مرحبًا! يمكنني إرشادك إلى الكتالوج ومعلومات التوصيل وحساب الشركات.",
    privateNote: "لا تدخل بيانات شخصية أو معلومات الدفع.",
    quick: { delivery: "التوصيل", catalog: "الأسعار والتوافر", registration: "حساب الشركات" },
    links: { catalog: "فتح الكتالوج", account: "فتح حساب الشركات", orders: "عرض طلباتي", contact: "مراسلة فريق المبيعات" },
    answers: {
      delivery: "يوفر HoReCa Express خدمة التوصيل المبرد في فرنسا. تواصل مع فريق المبيعات للتحقق من عنوانك أو التكلفة أو موعد محدد.",
      catalog: "اطّلع على الأسعار والتوافر في الكتالوج. تظهر وحدة التعبئة في صفحة كل منتج.",
      registration: "أنشئ حسابًا في قسم الشركات ثم أدخل بيانات شركتك. يراجع فريق Royal Baltic طلبك.",
      ordering: "اختر المنتجات من الكتالوج وأضف صناديق كاملة إلى السلة. راجع تفاصيل الطلب عند إتمامه قبل التأكيد.",
      orderStatus: "سجّل الدخول للاطلاع على طلباتك. لا يمكن للمحادثة رؤية حالة طلبك.",
      payment: "لا يمكن للمحادثة التحقق من الدفع أو شروطه. اطّلع على الخيارات عند إتمام الطلب أو اكتب إلى فريق المبيعات.",
      contact: "يمكنك مراسلة فريق المبيعات مباشرة. هذه المحادثة لا ترسل رسائلك تلقائيًا.",
      unknown: "ليس لدي جواب موثوق عن هذا السؤال. أعد صياغته أو راسل فريق المبيعات.",
    },
  },
};

const terms: Record<Exclude<SupportTopic, "unknown">, string[]> = {
  business: ["wholesale", "who can buy", "for restaurants", "restaurants", "hotels", "pour les restaurants", "professionnels de la restauration", "fur restaurants", "gastronomie", "для ресторанов", "с ресторанами", "с отелями", "для отелей", "оптом", "للمطاعم", "الفنادق"],
  coverage: ["quels pays", "pays desservis", "zone desservie", "zones de livraison", "welche lander", "liefergebiet", "welche regionen", "which countries", "what countries", "delivery areas", "delivery zones", "какие страны", "в каких странах", "зона доставки", "куда отправляете", "какие регионы", "اي دول", "الدول التي", "مناطق الخدمة"],
  location: ["ou etes vous", "ou vous trouvez vous", "votre adresse", "wo sind sie", "wo befinden sie sich", "ihre adresse", "where are you based", "where are you located", "your address", "где вы находитесь", "где вы расположены", "ваш адрес", "где находится компания", "اين مقر", "اين تقع"],
  minimumOrder: ["minimum de commande", "minimum de quantite", "montant minimum", "mindestbestell*", "mindestmenge", "minimum order", "minimum quantity", "order minimum", "minimum purchase", "минимальн*", "наименьшая партия", "минимум заказа", "الحد الادنى", "اقل كمية"],
  orderStatus: ["ma commande", "mes commandes", "suivi commande", "suivi colis", "statut commande", "livraison de ma commande", "meine bestellung", "meiner bestellung", "bestellstatus", "sendungsverfolgung", "wo ist meine", "my order", "track order", "tracking", "order status", "мой заказ", "моего заказа", "где заказ", "статус заказа", "отследить заказ", "طلبي", "طلباتي", "حالة الطلب", "تتبع الطلب"],
  payment: ["paiement", "payer", "reglement", "facture", "zahlung*", "bezahlen", "bezahlt", "rechnung", "payment", "paid", "pay", "invoice", "оплат*", "платеж*", "счет на оплату", "الدفع", "دفعت", "الفاتورة"],
  delivery: ["livraison*", "livrer", "livrez", "livrons", "expedi*", "frais de port", "liefer*", "versand*", "kuhltransport*", "delivery", "deliver*", "shipping", "ship", "достав*", "привез*", "التوصيل", "توصيل", "الشحن"],
  catalog: ["quels produits", "welche produkte", "what do you sell", "which products", "какие товары", "что продаете", "ما المنتجات", "prix", "tarif*", "disponib*", "catalogue", "stock", "combien coute", "preis*", "verfugb*", "lagerbestand", "katalog", "kostet", "price*", "availab*", "catalog*", "in stock", "cost", "цен*", "стоимость", "налич*", "остатки", "каталог", "ассортимент", "الاسعار", "السعر", "التوافر", "الكتالوج", "المخزون"],
  registration: ["compte", "inscri*", "b2b", "professionnel", "anmeld*", "registr*", "geschaftskonto", "firmenkonto", "konto", "account", "register", "sign up", "аккаунт", "зарегистр*", "регистр*", "кабинет", "حساب", "التسجيل", "حساب الشركات"],
  ordering: ["commander", "passer commande", "panier", "carton*", "bestellen", "warenkorb", "karton*", "einkaufen", "order", "buy", "basket", "cart", "carton*", "купить", "заказать", "оформить заказ", "корзин*", "ящик*", "الطلب", "السلة", "صناديق", "اطلب"],
  contact: ["contacter", "contact", "commerc*", "humain", "conseiller", "vertrieb*", "kundenservice", "mitarbeiter", "kontakt", "human", "contact", "sales team", "менеджер*", "связаться", "контакт*", "مبيعات", "اتصل", "التواصل"],
};

function normalize(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function signals(text: string, patterns: string[]) {
  const tokens = text.split(" ");
  const padded = " " + text + " ";
  return patterns.reduce((best, pattern) => {
    const prefix = pattern.endsWith("*");
    const word = prefix ? pattern.slice(0, -1) : pattern;
    const matched = prefix ? tokens.some((t) => t.startsWith(word)) : padded.includes(" " + word + " ");
    return matched ? Math.max(best, word.includes(" ") ? 2 : 1) : best;
  }, 0);
}

const publicProductTerms = [
  "brochet*", "sandre*", "hareng de la baltique", "fiche technique",
  "hecht*", "zander*", "baltischer hering", "baltischen hering", "produktdatenblatt",
  "pike", "zander", "pike perch", "baltic herring", "technical data sheet", "product specification",
  "щук*", "судак*", "салак*", "техническая характеристика", "техническая спецификация", "техкарт*",
];

export function classifySupportQuestion(question: string, readOnly = false): SupportTopic {
  const text = normalize(question.slice(0, 360));
  if (signals(text, terms.orderStatus) > 0) return "orderStatus";
  if (signals(text, terms.payment) > 0) return "payment";
  const topics = ["business", "coverage", "location", "minimumOrder", "delivery", "catalog", "registration", "ordering", "contact"] as const;
  const matches = topics.map((topic) => ({ topic, score: signals(text, terms[topic]) })).filter((m) => m.score).sort((a, b) => b.score - a.score);
  if (readOnly && signals(text, publicProductTerms)) {
    // "lieferbar" asks about availability, not freight; an explicit freight question stays delivery.
    const distinctIntent = matches.some(({ topic }) => topic !== "catalog" &&
      (topic !== "delivery" || signals(text.replace(/\blieferbar\w*\b/gu, ""), terms.delivery)));
    if (!distinctIntent) return "catalog";
  }
  // Preserve delivery-specific answers if the query asks for a shipping quote.
  if (matches.some((m) => m.topic === "delivery") && matches.every((m) => m.topic === "delivery" || m.topic === "catalog")) return "delivery";
  return matches.length === 0 || matches[0].score === matches[1]?.score ? "unknown" : matches[0].topic;
}

function isPublicArticle(topic: SupportTopic): topic is keyof typeof articleLinks {
  return Object.hasOwn(articleLinks, topic);
}

export function greetingFor(locale: Locale, readOnly: boolean) {
  return readOnly ? publicAnswers.greeting[locale] : supportCopy[locale].greeting;
}

export function answerFor(locale: Locale, topic: SupportTopic, readOnly = false) {
  const copy = supportCopy[locale];
  const result = (text: string, link: keyof typeof supportLinks) => ({
    text, href: readOnly && link === "catalog" ? "/#catalog" : supportLinks[link], label: copy.links[link],
  });
  if (isPublicArticle(topic)) return result(publicAnswers[topic][locale], articleLinks[topic]);
  if (readOnly) {
    if (topic === "catalog") return result(publicAnswers.catalog[locale], "contact");
    if (topic === "delivery") return result(publicAnswers.coverage[locale], "contact");
    if (topic === "ordering" || topic === "registration" || topic === "orderStatus" || topic === "payment") {
      return result(publicAnswers[topic][locale], "contact");
    }
  }
  return result(copy.answers[topic], topicLinks[topic]);
}
