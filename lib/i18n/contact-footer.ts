import type { Locale } from './dictionaries';

// FR, EN, DE, RU, AR — public contact and subscription copy.
const strings = {
  contact: 'Contactez-nous|Contact us|Kontaktieren Sie uns|Свяжитесь с нами|تواصلوا معنا',
  contactIntro: 'Une question sur notre assortiment ou vos besoins professionnels ? Écrivez-nous.|A question about our range or your professional needs? Write to us.|Eine Frage zu unserem Sortiment oder Ihrem Gastronomiebedarf? Schreiben Sie uns.|Вопрос об ассортименте или потребностях вашего бизнеса? Напишите нам.|لديكم سؤال عن منتجاتنا أو احتياجاتكم المهنية؟ راسلونا.',
  name: 'Nom|Name|Name|Имя|الاسم',
  email: 'E-mail|Email|E-Mail|Электронная почта|البريد الإلكتروني',
  message: 'Message|Message|Nachricht|Сообщение|الرسالة',
  submit: 'Écrire|Write email|E-Mail schreiben|Написать|كتابة رسالة',
  formNote: 'Votre application de messagerie s’ouvrira. Vous envoyez le message vous-même.|Your email app will open. You send the message yourself.|Ihre E-Mail-App wird geöffnet. Sie senden die Nachricht selbst.|Откроется почтовое приложение. Отправьте письмо самостоятельно.|سيفتح تطبيق البريد الإلكتروني. أرسلوا الرسالة بأنفسكم.',
  privacy: 'Confidentialité|Privacy|Datenschutz|Конфиденциальность|الخصوصية',
  invalidEmail: 'Saisissez une adresse e-mail valide.|Enter a valid email address.|Geben Sie eine gültige E-Mail-Adresse ein.|Укажите корректный адрес электронной почты.|أدخلوا عنوان بريد إلكتروني صالحاً.',
  invalidContent: 'Indiquez un nom et un message de longueur valide.|Enter your name and a message within the allowed length.|Geben Sie Namen und Nachricht in zulässiger Länge ein.|Укажите имя и сообщение допустимой длины.|أدخلوا الاسم ورسالة بالطول المسموح.',
  contactOk: 'Vérifiez le message dans votre application de messagerie puis envoyez-le.|Review the draft in your email app and send it yourself.|Prüfen Sie den Entwurf in Ihrer E-Mail-App und senden Sie ihn selbst.|Проверьте черновик в почтовом приложении и отправьте его.|راجعوا المسودة في تطبيق البريد ثم أرسلوها.',
  contactSubject: 'HoReCa Express — Contact|HoReCa Express — Contact|HoReCa Express — Kontakt|HoReCa Express — Обращение|HoReCa Express — تواصل',
  follow: 'Suivez-nous|Follow Us|Folgen Sie uns|Follow Us|تابعونا',
  socials: 'Réseaux sociaux|Social media|Soziale Medien|Социальные сети|وسائل التواصل الاجتماعي',
  pending: 'Activation en attente|Activation pending|Aktivierung ausstehend|Ожидает подключения|في انتظار التفعيل',
  hours: 'Horaires d’ouverture|Opening hours|Öffnungszeiten|Часы работы|ساعات العمل',
  weekdays: 'Lun–Ven|Mon–Fri|Mo–Fr|Пн–Пт|الاثنين–الجمعة',
  mon: 'Lundi|Monday|Montag|Понедельник|الاثنين',
  tue: 'Mardi|Tuesday|Dienstag|Вторник|الثلاثاء',
  wed: 'Mercredi|Wednesday|Mittwoch|Среда|الأربعاء',
  thu: 'Jeudi|Thursday|Donnerstag|Четверг|الخميس',
  fri: 'Vendredi|Friday|Freitag|Пятница|الجمعة',
  subscribe: 'Abonnez-vous|Subscribe|Abonnieren|Подписка|اشتركوا',
  subscribeIntro: 'Actualités et nouveautés de HoReCa Express.|Updates and news from HoReCa Express.|Neuigkeiten von HoReCa Express.|Новости и новинки HoReCa Express.|أحدث أخبار ومنتجات HoReCa Express.',
  subscribeAction: 'Demander l’abonnement|Request subscription|Abonnement anfragen|Запросить подписку|طلب الاشتراك',
  subscribeConsent: 'Je souhaite recevoir les actualités de HoReCa Express à cette adresse.|I agree to receive HoReCa Express updates at this address.|Ich möchte Neuigkeiten von HoReCa Express an diese Adresse erhalten.|Согласен получать новости HoReCa Express на этот адрес.|أوافق على تلقي أخبار HoReCa Express على هذا العنوان.',
  subscribeSubject: 'HoReCa Express — Demande d’abonnement|HoReCa Express — Subscription request|HoReCa Express — Abonnementanfrage|HoReCa Express — Запрос подписки|HoReCa Express — طلب اشتراك',
  subscribeOk: 'Envoyez la demande dans votre messagerie. Aucun abonnement n’est encore créé.|Send the request in your email app. No subscription has been created yet.|Senden Sie die Anfrage in Ihrer E-Mail-App. Noch kein Abonnement erstellt.|Отправьте запрос в почтовом приложении. Подписка пока не оформлена.|أرسلوا الطلب في تطبيق البريد. لم يُنشأ اشتراك بعد.',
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
