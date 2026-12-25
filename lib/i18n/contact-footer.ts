import type { Locale } from './dictionaries';

// FR, EN, DE, RU, AR — all newly introduced visible text, including test status.
const strings = {
  contact: 'Contactez-nous|Contact us|Kontaktieren Sie uns|Свяжитесь с нами|تواصلوا معنا',
  contactIntro: 'Une question sur notre assortiment ou vos besoins professionnels ? Écrivez-nous.|A question about our range or your professional needs? Write to us.|Eine Frage zu unserem Sortiment oder Ihrem Gastronomiebedarf? Schreiben Sie uns.|Вопрос об ассортименте или потребностях вашего бизнеса? Напишите нам.|لديكم سؤال عن منتجاتنا أو احتياجاتكم المهنية؟ راسلونا.',
  name: 'Nom|Name|Name|Имя|الاسم',
  email: 'E-mail|Email|E-Mail|Электронная почта|البريد الإلكتروني',
  message: 'Message|Message|Nachricht|Сообщение|الرسالة',
  submit: 'Envoyer (test)|Submit (test)|Senden (Test)|Отправить (тест)|إرسال (اختبار)',
  formTest: 'Formulaire de démonstration. Ne saisissez que des données fictives. Rien n’est envoyé ni enregistré.|Demo form. Enter fictional details only. Nothing is sent or saved.|Demoformular. Nur fiktive Daten eingeben. Nichts wird gesendet oder gespeichert.|Демонстрационная форма. Вводите только вымышленные данные. Ничего не отправляется и не сохраняется.|نموذج تجريبي. أدخلوا بيانات افتراضية فقط. لا يتم إرسال أو حفظ شيء.',
  invalidEmail: 'En mode test, utilisez une adresse fictive, par exemple demo@example.com.|In test mode use a fictional address, e.g. demo@example.com.|Im Testmodus eine fiktive Adresse verwenden, z. B. demo@example.com.|В тестовом режиме используйте вымышленный адрес, например demo@example.com.|في وضع الاختبار استخدموا عنواناً افتراضياً، مثل demo@example.com.',
  invalidContent: 'Indiquez un nom et un message de test.|Enter a test name and message.|Einen Testnamen und eine Testnachricht eingeben.|Укажите тестовое имя и сообщение.|أدخلوا اسماً ورسالة للاختبار.',
  contactOk: 'Test réussi : formulaire validé. Aucun message envoyé.|Test successful: form validated. No message sent.|Test erfolgreich: Formular geprüft. Keine Nachricht gesendet.|Тест пройден: форма проверена. Сообщение не отправлено.|نجح الاختبار: تم التحقق من النموذج. لم ترسل أي رسالة.',
  follow: 'Suivez-nous|Follow us|Folgen Sie uns|Мы в соцсетях|تابعونا',
  socials: 'Réseaux sociaux|Social media|Soziale Medien|Социальные сети|وسائل التواصل الاجتماعي',
  pending: 'Activation en attente|Activation pending|Aktivierung ausstehend|Ожидает подключения|في انتظار التفعيل',
  hours: 'Horaires d’ouverture|Opening hours|Öffnungszeiten|Часы работы|ساعات العمل',
  weekdays: 'Lun–Ven|Mon–Fri|Mo–Fr|Пн–Пт|الاثنين–الجمعة',
  subscribe: 'Abonnez-vous|Subscribe|Abonnieren|Подписка|اشتركوا',
  subscribeIntro: 'Actualités et nouveautés de HoReCa Express.|Updates and news from HoReCa Express.|Neuigkeiten von HoReCa Express.|Новости и новинки HoReCa Express.|أحدث أخبار ومنتجات HoReCa Express.',
  subscribeAction: 'S’abonner (test)|Subscribe (test)|Abonnieren (Test)|Подписаться (тест)|اشتراك (اختبار)',
  subscribeOk: 'Test réussi : adresse validée. Aucun abonnement créé.|Test successful: email validated. No subscription created.|Test erfolgreich: E-Mail geprüft. Kein Abonnement erstellt.|Тест пройден: адрес проверен. Подписка не оформлена.|نجح الاختبار: تم التحقق من البريد. لم يُنشأ اشتراك.',
  direct: 'Contact commercial direct|Direct sales contact|Direkter Vertriebskontakt|Прямой контакт отдела продаж|التواصل المباشر مع المبيعات',
  recipes: 'Recettes|Recipes|Rezepte|Рецепты|وصفات',
  information: 'Navigation et informations|Navigation and information|Navigation und Informationen|Навигация и информация|التنقل والمعلومات',
  copyright: 'Royal Baltic & Co OÜ',
} as const;
export type FooterCopy = Record<keyof typeof strings, string>;
export function footerCopy(locale: Locale): FooterCopy {
  const i = ['fr', 'en', 'de', 'ru', 'ar'].indexOf(locale);
  return Object.fromEntries(Object.entries(strings).map(([key, text]) => [key, key === 'copyright' ? text : text.split('|')[i]])) as FooterCopy;
}
