"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CreditCard, FileText, Landmark, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useI18n } from "./i18n-provider";

const copy = {
  fr: {
    method: "Moyen de paiement",
    stripe: "Carte via Stripe",
    stripeHint: "Paiement sur la page de test sécurisée de Stripe. Les portefeuilles n’apparaissent que si Stripe les propose pour votre appareil et votre configuration.",
    sepa: "Virement SEPA sur facture",
    sepaHint: "Obtenez une facture PDF de test et sa référence. Ne faites aucun vrai virement.",
    preferBank: "Virement recommandé au-delà de",
    getInvoice: "Obtenir la facture de test",
    openingInvoice: "Création de la facture…",
    country: "Pays de test",
    vatNumber: "N° de TVA fictif (facultatif)",
    vatHint: "Utilisez un numéro TEST pour le pays choisi, jamais un vrai numéro de TVA.",
    awaiting_bank_transfer: "En attente du virement de test",
    partially_paid: "Virement partiellement reçu",
    bank_reconciliation: "En attente de confirmation du rapprochement",
    bankReference: "Référence du virement",
    invoicePdf: "Télécharger la facture PDF de test",
    received: "Montant reçu (test)",
    bankTestNotice: "Document de test, sans coordonnées bancaires. Ne transférez pas d’argent.",
    title: "Achat de test", intro: "Parcourez une commande comme un acheteur, sans mouvement d’argent ni de stock réel.",
    catalog: "Catalogue de test", selected: "Dans le panier", empty: "Ajoutez un produit disponible.", noProducts: "Aucun produit de test disponible.",
    add: "Ajouter", remove: "Retirer", plus: "Ajouter un carton", minus: "Retirer un carton", min: "Minimum", stock: "Disponibles", boxes: "cartons", box: "par carton", unavailable: "Indisponible",
    details: "Acheteur fictif", note: "Conservez uniquement des coordonnées fictives. Ces données ne sont pas envoyées à Stripe.",
    company: "Société", contactName: "Contact", email: "E-mail de test", address: "Adresse fictive",
    delivery: "Livraison de test", summary: "Votre panier", goods: "Produits", total: "Total estimé", recalculated: "Montant et disponibilité revérifiés par le serveur avant paiement.",
    checkout: "Continuer vers Stripe", opening: "Ouverture de Stripe…", loading: "Chargement…", retry: "Réessayer", refresh: "Vérifier le statut", resume: "Reprendre dans Stripe", restart: "Nouvelle commande de test",
    error: "Action impossible. Vérifiez la disponibilité et réessayez.", statusError: "Statut indisponible. Réessayez sans relancer le paiement.", result: "Résultat du paiement de test",
    canceled: "Vous avez quitté Stripe. Cela ne confirme ni n’annule un paiement.", checking: "Vérification auprès du serveur…", reference: "Référence de test", confirmed: "Total confirmé", refund: "Montant remboursé", reserved: "Réservation de test confirmée. Aucune expédition autorisée.",
    pending: "Confirmation Stripe en attente", paid: "Paiement de test confirmé", expired: "Session Stripe expirée", stock_unavailable: "Stock de test insuffisant", partially_refunded: "Partiellement remboursé", refunded: "Remboursé",
  },
  en: {
    method: "Payment method",
    stripe: "Card via Stripe",
    stripeHint: "Pay on Stripe’s secure test page. Wallets appear only when Stripe offers them for your device and configuration.",
    sepa: "SEPA bank transfer by invoice",
    sepaHint: "Get a test PDF invoice and reference. Do not send a real bank transfer.",
    preferBank: "Bank transfer recommended above",
    getInvoice: "Get the test invoice",
    openingInvoice: "Creating the invoice…",
    country: "Test country",
    vatNumber: "Fictitious VAT number (optional)",
    vatHint: "Use a TEST number for the selected country, never a real VAT number.",
    awaiting_bank_transfer: "Awaiting test bank transfer",
    partially_paid: "Bank transfer partially received",
    bank_reconciliation: "Awaiting reconciliation confirmation",
    bankReference: "Bank transfer reference",
    invoicePdf: "Download the test PDF invoice",
    received: "Received amount (test)",
    bankTestNotice: "Test document without bank details. Do not send money.",
    title: "Test purchase", intro: "Run the buyer’s checkout without moving real money or inventory.",
    catalog: "Test catalogue", selected: "In the basket", empty: "Add an available product.", noProducts: "No test products available.",
    add: "Add", remove: "Remove", plus: "Add a carton", minus: "Remove a carton", min: "Minimum", stock: "Available", boxes: "cartons", box: "per carton", unavailable: "Unavailable",
    details: "Fictitious buyer", note: "Use fictitious details only. These details are not sent to Stripe.",
    company: "Company", contactName: "Contact", email: "Test email", address: "Fictitious address",
    delivery: "Test delivery", summary: "Your basket", goods: "Products", total: "Estimated total", recalculated: "The server rechecks the amount and availability before payment.",
    checkout: "Continue to Stripe", opening: "Opening Stripe…", loading: "Loading…", retry: "Retry", refresh: "Check status", resume: "Resume in Stripe", restart: "New test order",
    error: "Could not continue. Check availability and try again.", statusError: "Status unavailable. Try checking again without starting another payment.", result: "Test payment result",
    canceled: "You left Stripe. This does not confirm or cancel a payment.", checking: "Checking with the server…", reference: "Test reference", confirmed: "Confirmed total", refund: "Refunded amount", reserved: "Test reservation confirmed. Dispatch is not authorised.",
    pending: "Waiting for Stripe confirmation", paid: "Test payment confirmed", expired: "Stripe session expired", stock_unavailable: "Insufficient test stock", partially_refunded: "Partially refunded", refunded: "Refunded",
  },
  de: {
    method: "Zahlungsart",
    stripe: "Karte über Stripe",
    stripeHint: "Bezahlen Sie auf der geschützten Stripe-Testseite. Wallets erscheinen nur, wenn Stripe sie für Ihr Gerät und Ihre Konfiguration anbietet.",
    sepa: "SEPA-Überweisung per Rechnung",
    sepaHint: "Testrechnung als PDF und Verwendungszweck erhalten. Keine echte Überweisung ausführen.",
    preferBank: "Überweisung empfohlen ab über",
    getInvoice: "Testrechnung erstellen",
    openingInvoice: "Testrechnung wird erstellt…",
    country: "Testland",
    vatNumber: "Fiktive USt-IdNr. (optional)",
    vatHint: "Verwenden Sie eine TEST-Nummer zum gewählten Land, nie eine echte USt-IdNr.",
    awaiting_bank_transfer: "Testüberweisung ausstehend",
    partially_paid: "Überweisung teilweise eingegangen",
    bank_reconciliation: "Bestätigung des Zahlungsabgleichs ausstehend",
    bankReference: "Verwendungszweck",
    invoicePdf: "Testrechnung als PDF herunterladen",
    received: "Erhaltener Betrag (Test)",
    bankTestNotice: "Testdokument ohne Bankdaten. Kein Geld senden.",
    title: "Testbestellung", intro: "Durchlaufen Sie den Kauf wie ein Kunde, ohne echtes Geld oder Lagerbestände zu bewegen.",
    catalog: "Testkatalog", selected: "Im Warenkorb", empty: "Fügen Sie ein verfügbares Produkt hinzu.", noProducts: "Keine Testprodukte verfügbar.",
    add: "Hinzufügen", remove: "Entfernen", plus: "Einen Karton hinzufügen", minus: "Einen Karton abziehen", min: "Mindestmenge", stock: "Verfügbar", boxes: "Kartons", box: "pro Karton", unavailable: "Nicht verfügbar",
    details: "Fiktiver Käufer", note: "Verwenden Sie nur fiktive Angaben. Diese Daten werden nicht an Stripe gesendet.",
    company: "Unternehmen", contactName: "Kontakt", email: "Test-E-Mail", address: "Fiktive Anschrift",
    delivery: "Testlieferung", summary: "Ihr Warenkorb", goods: "Produkte", total: "Voraussichtlicher Gesamtbetrag", recalculated: "Der Server prüft Betrag und Verfügbarkeit vor dem Bezahlen erneut.",
    checkout: "Weiter zu Stripe", opening: "Stripe wird geöffnet…", loading: "Lädt…", retry: "Erneut versuchen", refresh: "Status prüfen", resume: "Bei Stripe fortsetzen", restart: "Neue Testbestellung",
    error: "Aktion nicht möglich. Prüfen Sie die Verfügbarkeit.", statusError: "Status nicht verfügbar. Prüfen Sie erneut, ohne erneut zu zahlen.", result: "Ergebnis der Testzahlung",
    canceled: "Sie haben Stripe verlassen. Dies bestätigt oder storniert keine Zahlung.", checking: "Status wird geprüft…", reference: "Testreferenz", confirmed: "Bestätigter Betrag", refund: "Erstatteter Betrag", reserved: "Testbestand reserviert. Kein Versand freigegeben.",
    pending: "Stripe-Bestätigung ausstehend", paid: "Testzahlung bestätigt", expired: "Stripe-Sitzung abgelaufen", stock_unavailable: "Testbestand nicht ausreichend", partially_refunded: "Teilweise erstattet", refunded: "Erstattet",
  },
  ru: {
    method: "Способ оплаты",
    stripe: "Карта через Stripe",
    stripeHint: "Оплата на защищённой тестовой странице Stripe. Кошельки появляются, только если Stripe поддерживает их для вашего устройства и настроек.",
    sepa: "Перевод SEPA по счёту",
    sepaHint: "Получите тестовый счёт в PDF и назначение платежа. Не отправляйте настоящий перевод.",
    preferBank: "Для суммы свыше этой рекомендуем перевод:",
    getInvoice: "Получить тестовый счёт",
    openingInvoice: "Создаю счёт…",
    country: "Тестовая страна",
    vatNumber: "Вымышленный номер НДС (необязательно)",
    vatHint: "Укажите номер с приставкой TEST для выбранной страны, не настоящий номер НДС.",
    awaiting_bank_transfer: "Ожидаем тестовый перевод",
    partially_paid: "Часть тестового перевода получена",
    bank_reconciliation: "Ожидает подтверждения сверки",
    bankReference: "Назначение перевода",
    invoicePdf: "Скачать тестовый счёт (PDF)",
    received: "Полученная сумма (тест)",
    bankTestNotice: "Тестовый документ без банковских реквизитов. Деньги не переводите.",
    title: "Тестовая покупка", intro: "Пройдите оформление как покупатель. Реальные деньги и складские остатки не меняются.",
    catalog: "Тестовый каталог", selected: "В корзине", empty: "Добавьте доступный товар.", noProducts: "Тестовых товаров пока нет.",
    add: "Добавить", remove: "Убрать", plus: "Добавить коробку", minus: "Убрать коробку", min: "Минимум", stock: "В наличии", boxes: "кор.", box: "за коробку", unavailable: "Нет в наличии",
    details: "Вымышленный покупатель", note: "Указывайте только вымышленные данные. Они не передаются в Stripe.",
    company: "Компания", contactName: "Контактное лицо", email: "Тестовый e-mail", address: "Вымышленный адрес",
    delivery: "Тестовая доставка", summary: "Ваша корзина", goods: "Товары", total: "Предварительный итог", recalculated: "Сервер перепроверит сумму и доступность перед оплатой.",
    checkout: "Перейти в Stripe", opening: "Открываю Stripe…", loading: "Загрузка…", retry: "Повторить", refresh: "Проверить статус", resume: "Продолжить в Stripe", restart: "Новый тестовый заказ",
    error: "Не удалось продолжить. Проверьте доступность и повторите.", statusError: "Статус недоступен. Проверьте снова, не создавая новый платёж.", result: "Результат тестовой оплаты",
    canceled: "Вы вышли из Stripe. Это не подтверждает и не отменяет платёж.", checking: "Проверяю статус на сервере…", reference: "Тестовый номер", confirmed: "Подтверждённая сумма", refund: "Сумма возврата", reserved: "Тестовый резерв подтверждён. Отгрузка не разрешена.",
    pending: "Ждём подтверждение Stripe", paid: "Тестовая оплата подтверждена", expired: "Сессия Stripe истекла", stock_unavailable: "Недостаточно тестовых остатков", partially_refunded: "Частично возвращено", refunded: "Возвращено",
  },
  ar: {
    method: "طريقة الدفع",
    stripe: "بطاقة عبر Stripe",
    stripeHint: "ادفع على صفحة Stripe الآمنة للاختبار. تظهر المحافظ فقط عندما يتيحها Stripe لجهازك وإعداداتك.",
    sepa: "تحويل SEPA بموجب فاتورة",
    sepaHint: "احصل على فاتورة PDF تجريبية ومرجعها. لا تُرسل تحويلًا حقيقيًا.",
    preferBank: "يُنصح بالتحويل عند تجاوز",
    getInvoice: "احصل على فاتورة الاختبار",
    openingInvoice: "جارٍ إعداد الفاتورة…",
    country: "بلد الاختبار",
    vatNumber: "رقم ضريبة القيمة المضافة الوهمي (اختياري)",
    vatHint: "استخدم رقم TEST للبلد المحدد ولا تُدخل رقمًا ضريبيًا حقيقيًا.",
    awaiting_bank_transfer: "بانتظار التحويل التجريبي",
    partially_paid: "استُلِم جزء من التحويل",
    bank_reconciliation: "بانتظار تأكيد المطابقة",
    bankReference: "مرجع التحويل",
    invoicePdf: "تنزيل فاتورة الاختبار بصيغة PDF",
    received: "المبلغ المستلم (اختبار)",
    bankTestNotice: "مستند تجريبي بلا تفاصيل مصرفية. لا تُرسل أموالًا.",
    title: "عملية شراء تجريبية", intro: "جرّب خطوات الشراء دون تحويل أموال حقيقية أو تغيير المخزون الفعلي.",
    catalog: "كتالوج الاختبار", selected: "في السلة", empty: "أضف منتجًا متاحًا.", noProducts: "لا توجد منتجات اختبار متاحة.",
    add: "إضافة", remove: "إزالة", plus: "إضافة صندوق", minus: "إنقاص صندوق", min: "الحد الأدنى", stock: "المتوفر", boxes: "صناديق", box: "لكل صندوق", unavailable: "غير متوفر",
    details: "مشتري وهمي", note: "استخدم بيانات وهمية فقط. لا تُرسل هذه البيانات إلى Stripe.",
    company: "الشركة", contactName: "جهة الاتصال", email: "بريد الاختبار", address: "عنوان وهمي",
    delivery: "توصيل تجريبي", summary: "سلتك", goods: "المنتجات", total: "المجموع التقديري", recalculated: "يعيد الخادم التحقق من المبلغ والتوفر قبل الدفع.",
    checkout: "المتابعة إلى Stripe", opening: "جارٍ فتح Stripe…", loading: "جارٍ التحميل…", retry: "إعادة المحاولة", refresh: "التحقق من الحالة", resume: "استئناف الدفع في Stripe", restart: "طلب اختبار جديد",
    error: "تعذرت المتابعة. تحقق من التوفر وحاول مرة أخرى.", statusError: "الحالة غير متاحة. تحقق مرة أخرى دون بدء دفعة جديدة.", result: "نتيجة الدفع التجريبي",
    canceled: "لقد غادرت Stripe. هذا لا يؤكد الدفع ولا يلغيه.", checking: "جارٍ التحقق من الخادم…", reference: "مرجع الاختبار", confirmed: "المبلغ المؤكد", refund: "المبلغ المسترد", reserved: "تم تأكيد الحجز التجريبي. الشحن غير مصرح به.",
    pending: "بانتظار تأكيد Stripe", paid: "تم تأكيد الدفع التجريبي", expired: "انتهت جلسة Stripe", stock_unavailable: "مخزون الاختبار غير كافٍ", partially_refunded: "تم رد جزء من المبلغ", refunded: "تم رد المبلغ",
  },
} as const;

const api = "/api/payment-sandbox";
const stateNames = [
  "pending", "awaiting_bank_transfer", "partially_paid", "bank_reconciliation",
  "paid", "expired", "stock_unavailable", "partially_refunded", "refunded",
] as const;
const paymentMethods = ["stripe_card", "sepa_invoice"] as const;
const testCountries = ["FR", "DE", "AT", "CH"] as const;
const bankRecommendationAbove = 150_000;
type PaymentMethod = typeof paymentMethods[number];
type TestCountry = typeof testCountries[number];
type PaymentState = typeof stateNames[number];
type Copy = typeof copy[keyof typeof copy];
type Product = { id: string; title: string; boxLabel: string; unitAmount: number; stock: number; minBoxes: number };
type Delivery = { id: string; label: string; amount: number };
type Catalogue = { products: Product[]; deliveries: Delivery[]; currency: "eur" };
type Buyer = { company: string; contactName: string; email: string; address: string };
type Result = {
  attemptId: string; paymentMethod: PaymentMethod; status: PaymentState; totalAmount: number; currency: "eur";
  refundedAmount: number; reserved: boolean; checkoutUrl: string | null;
  receivedAmount: number; invoiceReference: string | null; invoiceUrl: string | null;
};
type Returned = "success" | "cancel" | null;
const buyerSeed = {
  company: "Royal Baltic Demo",
  contactName: "Camille Test",
  email: "purchase@example.test",
  address: "100 rue Démonstration, 75001 Paris, France",
};
const buyerFields: Array<{ key: keyof Buyer; max: number }> = [
  { key: "company", max: 120 }, { key: "contactName", max: 100 },
  { key: "email", max: 160 }, { key: "address", max: 250 },
];

function stripeCheckoutURL(source: string | null | undefined) {
  if (!source) return null;
  try {
    const url = new URL(source);
    if (url.origin === "https://checkout.stripe.com" && !url.username && !url.password &&
        /^\/(?:c\/)?pay\/cs_test_[A-Za-z0-9]+\/?$/.test(url.pathname)) return url.toString();
  } catch {
    // Unexpected locations are never delegated to the browser.
  }
  return null;
}

function testInvoiceURL(source: string | null, attempt: string) {
  // The invoice is protected by the same browser session as the order.
  const path = api + "/invoice?attempt=" + encodeURIComponent(attempt);
  return source === path ? path : null;
}

async function body<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error("Sandbox API unavailable");
  return response.json();
}

function SandboxBadge() {
  return <span className="rb-sandbox-badge">Stripe Sandbox</span>;
}

export function PaymentSandbox({ attempt, returned }: { attempt: string | null; returned: Returned }) {
  const { locale } = useI18n();
  const c = copy[locale];
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const price = (amount: number) => format.format(amount / 100);
  if (attempt) return <PaymentResult attempt={attempt} returned={returned} c={c} price={price} />;
  const regions = new Intl.DisplayNames([locale], { type: "region" });
  return <SandboxOrder c={c} price={price} countryName={code => regions.of(code) ?? code} />;
}

function SandboxOrder({ c, price, countryName }: { c: Copy; price: (n: number) => string; countryName: (code: TestCountry) => string }) {
  const router = useRouter();
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [catalogueError, setCatalogueError] = useState(false);
  const [reload, setReload] = useState(0);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [buyer, setBuyer] = useState<Buyer>(buyerSeed);
  const [deliveryId, setDeliveryId] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("stripe_card");
  const [country, setCountry] = useState<TestCountry>("FR");
  const [vatNumber, setVatNumber] = useState("");
  const [vatError, setVatError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const submitLock = useRef(false);
  const attempts = useRef(new Map<string, string>());

  useEffect(() => {
    const abort = new AbortController();
    fetch(api + "/catalog", { cache: "no-store", credentials: "same-origin", signal: abort.signal })
      .then(body<Catalogue>)
      .then(data => {
        if (abort.signal.aborted) return;
        setCatalogue(data);
        setDeliveryId(data.deliveries[0]?.id ?? "");
      })
      .catch(() => { if (!abort.signal.aborted) setCatalogueError(true); });
    return () => abort.abort();
  }, [reload]);

  const products = catalogue?.products ?? [];
  const deliveries = catalogue?.deliveries ?? [];
  const lines = products.flatMap(product => {
    const quantity = quantities[product.id];
    return quantity && quantity >= product.minBoxes && quantity <= product.stock ? [{ product, quantity }] : [];
  });
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.product.unitAmount * line.quantity, 0);
  const delivery = deliveries.find(d => d.id === deliveryId);
  const shipping = count ? delivery?.amount ?? 0 : 0;
  const estimatedTotal = subtotal + shipping;

  function changeQuantity(product: Product, next: number) {
    if (busy) return;
    setSubmitError(false);
    setQuantities(old => {
      if (next === 0) {
        const updated = { ...old };
        delete updated[product.id];
        return updated;
      }
      if (!Number.isSafeInteger(next) || next < product.minBoxes || next > product.stock) return old;
      return { ...old, [product.id]: next };
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || !lines.length || !delivery) return;
    const validEmail = /^[^@\s]+@(?:example\.test|[^@\s]+\.(?:example|invalid))$/i.test(buyer.email.trim());
    if (!validEmail || buyerFields.some(({ key, max }) => !buyer[key].trim() || buyer[key].trim().length > max)) {
      setSubmitError(true);
      return;
    }
    const testVat = vatNumber.trim().toUpperCase();
    const vatPrefix = "TEST-" + country + "-";
    if (testVat && (!testVat.startsWith(vatPrefix) || !/^[0-9]{1,12}$/.test(testVat.slice(vatPrefix.length)))) {
      setVatError(true);
      document.getElementById("sandbox-vat-number")?.focus();
      return;
    }
    const normalizedBuyer = {
      ...Object.fromEntries(buyerFields.map(({ key }) => [key, buyer[key].trim()])),
      country, ...(testVat ? { vatNumber: testVat } : {}),
    };
    const items = lines.map(({ product, quantity }) => ({ productId: product.id, quantity }));
    const payload = JSON.stringify({ items, deliveryId, paymentMethod: method, buyer: normalizedBuyer });
    const attemptId = attempts.current.get(payload) ?? crypto.randomUUID();
    attempts.current.set(payload, attemptId);
    submitLock.current = true;
    setBusy(true);
    setSubmitError(false);
    try {
      const response = await fetch(api + "/checkout", {
        method: "POST", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, items, deliveryId, paymentMethod: method, buyer: normalizedBuyer }),
      });
      const { attemptId: serverAttempt, status, checkoutUrl, paymentMethod } =
        await body<Pick<Result, "attemptId" | "status" | "checkoutUrl" | "paymentMethod">>(response);
      if (serverAttempt !== attemptId || paymentMethod !== method || !stateNames.includes(status)) throw new Error("Mismatched attempt");
      if (checkoutUrl) {
        const url = stripeCheckoutURL(checkoutUrl);
        if (!url || method !== "stripe_card" || status !== "pending") throw new Error("Unexpected Checkout destination");
        window.location.assign(url);
      } else {
        router.replace("/payment-sandbox?attempt=" + encodeURIComponent(attemptId));
      }
    } catch {
      setSubmitError(true);
      setBusy(false);
      submitLock.current = false;
    }
  }

  return (
    <main className="rb-sandbox">
      <header className="rb-sandbox-heading"><SandboxBadge /><h1>{c.title}</h1><p>{c.intro}</p></header>
      {!catalogue && (
        <div className="rb-sandbox-panel rb-sandbox-state" role="status">
          {catalogueError ? (
            <><p>{c.error}</p><button className="rb-sandbox-btn" type="button" onClick={() => { setCatalogueError(false); setReload(n => n + 1); }}>{c.retry}</button></>
          ) : c.loading}
        </div>
      )}
      {catalogue && (
        <form className="rb-sandbox-grid" onSubmit={submit} autoComplete="off">
          <div className="rb-sandbox-flow">
            <section aria-labelledby="sandbox-catalog-title" className="rb-sandbox-panel">
              <h2 id="sandbox-catalog-title">{c.catalog}</h2>
              {!products.length && <p className="rb-sandbox-muted">{c.noProducts}</p>}
              <ul className="rb-sandbox-products">
                {products.map(product => {
                  const n = quantities[product.id] ?? 0;
                  const available = product.stock >= product.minBoxes;
                  return (
                    <li key={product.id}>
                      <div className="rb-sandbox-product-text">
                        <h3>{product.title}</h3>
                        <p>{product.boxLabel} · {price(product.unitAmount)} {c.box}</p>
                        <p className="rb-sandbox-muted">{available ? `${c.min} ${product.minBoxes} · ${c.stock} ${product.stock}` : c.unavailable}</p>
                      </div>
                      {n > 0 ? (
                        <div className="rb-sandbox-count">
                          <div className="rb-sandbox-stepper" role="group" aria-label={`${c.selected}: ${product.title}`}>
                            <button type="button" aria-label={`${c.minus}: ${product.title}`} disabled={busy || n <= product.minBoxes}
                              onClick={() => changeQuantity(product, n - 1)}><Minus size={16} aria-hidden /></button>
                            <output aria-label={c.selected}>{n}</output>
                            <button type="button" aria-label={`${c.plus}: ${product.title}`} disabled={busy || n >= product.stock}
                              onClick={() => changeQuantity(product, n + 1)}><Plus size={16} aria-hidden /></button>
                          </div>
                          <button type="button" className="rb-sandbox-textbtn" disabled={busy} onClick={() => changeQuantity(product, 0)}
                            aria-label={`${c.remove}: ${product.title}`}>{c.remove}</button>
                        </div>
                      ) : (
                        <button className="rb-sandbox-btn" type="button" disabled={busy || !available} aria-label={`${c.add}: ${product.title}`}
                          onClick={() => changeQuantity(product, product.minBoxes)}><Plus size={16} aria-hidden />{c.add}</button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
            <fieldset className="rb-sandbox-panel" disabled={busy} aria-describedby="sandbox-buyer-note">
              <legend>{c.details}</legend>
              <p id="sandbox-buyer-note" className="rb-sandbox-muted">{c.note}</p>
              <div className="rb-sandbox-fields">
                {buyerFields.map(({ key, max }) => (
                  <label key={key} className={key === "address" ? "rb-sandbox-address" : undefined}>
                    <span>{c[key]}</span>
                    <input type={key === "email" ? "email" : "text"} required maxLength={max} value={buyer[key]}
                      onChange={event => {
                        const value = event.currentTarget.value;
                        setBuyer(current => ({ ...current, [key]: value }));
                        setSubmitError(false);
                      }} />
                  </label>
                ))}
                <label>
                  <span>{c.country}</span>
                  <select value={country} onChange={event => {
                    const value = event.currentTarget.value as TestCountry;
                    if (!testCountries.includes(value)) return;
                    setCountry(value); setVatNumber(""); setVatError(false); setSubmitError(false);
                  }}>
                    {testCountries.map(code => <option key={code} value={code}>{countryName(code)}</option>)}
                  </select>
                </label>
                <label>
                  <span>{c.vatNumber}</span>
                  <input id="sandbox-vat-number" maxLength={20} autoComplete="off"
                    value={vatNumber} placeholder={`TEST-${country}-12345`}
                    aria-invalid={vatError} aria-describedby={vatError ? "sandbox-vat-error" : undefined}
                    onChange={event => { setVatNumber(event.currentTarget.value); setVatError(false); setSubmitError(false); }} />
                </label>
                {vatError && <p className="rb-sandbox-address rb-sandbox-error" id="sandbox-vat-error" role="alert">{c.vatHint}</p>}
              </div>
            </fieldset>
            <fieldset className="rb-sandbox-panel" disabled={busy}>
              <legend>{c.delivery}</legend>
              {deliveries.map(option => (
                <label key={option.id} className="rb-sandbox-delivery">
                  <input type="radio" name="delivery" checked={deliveryId === option.id} value={option.id} required
                    onChange={() => { setDeliveryId(option.id); setSubmitError(false); }} />
                  <span>{option.label}</span><strong>{price(option.amount)}</strong>
                </label>
              ))}
            </fieldset>
            <fieldset className="rb-sandbox-panel rb-sandbox-payment" disabled={busy}>
              <legend>{c.method}</legend>
              <label className="rb-sandbox-payment-option">
                <input type="radio" name="payment-method" value="stripe_card" checked={method === "stripe_card"}
                  onChange={() => { setMethod("stripe_card"); setSubmitError(false); }} required />
                <CreditCard size={22} aria-hidden />
                <span><strong>{c.stripe}</strong><small>{c.stripeHint}</small></span>
              </label>
              <label className="rb-sandbox-payment-option">
                <input type="radio" name="payment-method" value="sepa_invoice" checked={method === "sepa_invoice"}
                  onChange={() => { setMethod("sepa_invoice"); setSubmitError(false); }} required />
                <Landmark size={22} aria-hidden />
                <span><strong>{c.sepa}</strong><small>{c.sepaHint}</small></span>
              </label>
              {estimatedTotal > bankRecommendationAbove && <p className="rb-sandbox-recommendation" role="status">{c.preferBank} <strong>{price(bankRecommendationAbove)}</strong>.</p>}
            </fieldset>
          </div>
          <aside className="rb-sandbox-panel rb-sandbox-order" aria-labelledby="sandbox-summary-title">
            <h2 id="sandbox-summary-title"><ShoppingBag size={21} aria-hidden />{c.summary}</h2>
            {lines.length ? (
              <ul className="rb-sandbox-lines">
                {lines.map(({ product, quantity }) => (
                  <li key={product.id}><span>{product.title}<small>{quantity} {c.boxes}</small></span><strong>{price(product.unitAmount * quantity)}</strong></li>
                ))}
              </ul>
            ) : <p className="rb-sandbox-muted">{c.empty}</p>}
            <dl className="rb-sandbox-costs">
              <div><dt>{c.goods}</dt><dd>{price(subtotal)}</dd></div>
              <div><dt>{c.delivery}</dt><dd>{price(shipping)}</dd></div>
              <div className="rb-sandbox-total" aria-live="polite"><dt>{c.total}</dt><dd>{price(estimatedTotal)}</dd></div>
            </dl>
            <p className="rb-sandbox-muted">{c.recalculated}</p>
            <button type="submit" className="rb-sandbox-btn rb-sandbox-primary" disabled={busy || !count || !delivery}>
              {method === "stripe_card" ? (
                <>{busy ? c.opening : c.checkout}<ArrowUpRight size={17} aria-hidden /></>
              ) : (
                <>{busy ? c.openingInvoice : c.getInvoice}<FileText size={17} aria-hidden /></>
              )}
            </button>
            {submitError && <p className="rb-sandbox-error" role="alert">{c.error}</p>}
          </aside>
        </form>
      )}
    </main>
  );
}

function PaymentResult({ attempt, returned, c, price }: { attempt: string; returned: Returned; c: Copy; price: (n: number) => string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  const [manual, setManual] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    let rounds = 0;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      try {
        const response = await fetch(api + "/status?attempt=" + encodeURIComponent(attempt), {
          signal: abort.signal, cache: "no-store", credentials: "same-origin",
        });
        const status = await body<Result>(response);
        if (abort.signal.aborted) return;
        if (status.attemptId !== attempt || !paymentMethods.includes(status.paymentMethod) || !stateNames.includes(status.status)) throw new Error("Mismatched attempt");
        setResult(status);
        setFailed(false);
        if (returned === "success" && status.paymentMethod === "stripe_card" && status.status === "pending" && ++rounds < 8) timer = setTimeout(check, 3000);
      } catch {
        if (!abort.signal.aborted) setFailed(true);
      }
    }
    void check();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [attempt, returned, manual]);

  const checkout = result?.paymentMethod === "stripe_card" && result.status === "pending" && stripeCheckoutURL(result.checkoutUrl);
  const bank = result?.paymentMethod === "sepa_invoice" ? result : null;
  const invoice = bank && testInvoiceURL(bank.invoiceUrl, attempt);

  return (
    <main className="rb-sandbox rb-sandbox-result">
      <header className="rb-sandbox-heading"><SandboxBadge /><h1>{c.result}</h1></header>
      <section className="rb-sandbox-panel">
        {returned === "cancel" && !bank && <p className="rb-sandbox-return">{c.canceled}</p>}
        <h2 role="status">{result ? c[result.status] : failed ? c.statusError : c.checking}</h2>
        {failed && result && <p role="alert" className="rb-sandbox-error">{c.statusError}</p>}
        <dl className="rb-sandbox-costs">
          <div><dt>{c.reference}</dt><dd className="rb-sandbox-ref"><bdi>{attempt}</bdi></dd></div>
          {result && <div><dt>{c.method}</dt><dd>{bank ? c.sepa : c.stripe}</dd></div>}
          {result && <div><dt>{c.confirmed}</dt><dd>{price(result.totalAmount)}</dd></div>}
          {bank && <div><dt>{c.received}</dt><dd>{price(bank.receivedAmount)}</dd></div>}
          {bank?.invoiceReference && <div><dt>{c.bankReference}</dt><dd className="rb-sandbox-ref"><bdi>{bank.invoiceReference}</bdi></dd></div>}
          {!!result?.refundedAmount && <div><dt>{c.refund}</dt><dd>{price(result.refundedAmount)}</dd></div>}
        </dl>
        {bank && <p className="rb-sandbox-return">{c.bankTestNotice}</p>}
        {result?.reserved && <p className="rb-sandbox-muted">{c.reserved}</p>}
        <div className="rb-sandbox-actions">
          <button type="button" className="rb-sandbox-btn" onClick={() => setManual(n => n + 1)}>{c.refresh}</button>
          {checkout && returned !== "success" && <a className="rb-sandbox-btn rb-sandbox-primary" href={checkout}>{c.resume}<ArrowUpRight size={17} aria-hidden /></a>}
          {invoice && <a className="rb-sandbox-btn rb-sandbox-primary" href={invoice}><FileText size={16} aria-hidden />{c.invoicePdf}</a>}
          <Link className="rb-sandbox-btn" href="/payment-sandbox" prefetch={false}>{c.restart}</Link>
        </div>
      </section>
    </main>
  );
}
