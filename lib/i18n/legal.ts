import type { Metadata } from "next";
import { isLocale, type Locale } from "./dictionaries";

export const legalRoutes = [
  ["legal", "/legal"], ["privacy", "/privacy"], ["cookies", "/cookies"],
  ["terms", "/terms"], ["request", "/privacy/request"],
] as const;

export type LegalDocumentKind = Exclude<(typeof legalRoutes)[number][0], "request">;
type Copy = {
  navigation: string;
  links: Record<LegalDocumentKind | "request", string>;
  registry: string;
  estonia: string;
  usa: string;
  storage: readonly (readonly [string, string])[];
  pages: Record<LegalDocumentKind, { title: string; sections: readonly (readonly [string, ...string[]])[] }>;
};

export const legalCopy = {
  fr: {
    navigation: "Documents juridiques",
    links: { legal: "Mentions légales", privacy: "Confidentialité", cookies: "Cookies", terms: "Conditions B2B", request: "Exercer mes droits" },
    registry: "Registre du commerce estonien (Äriregister)", estonia: "Estonie", usa: "États-Unis",
    storage: [
      ["rb_locale", "Cookie de langue, enregistré lorsque vous choisissez une langue : 365 jours."],
      ["rb-customer.session_token", "Cookie de connexion, préfixé par __Secure- en production. Durée par défaut : 7 jours pour une session persistante, sinon la session du navigateur."],
      ["rb-customer.state", "État technique temporaire de connexion, si vous choisissez un fournisseur de connexion externe : 5 minutes."],
      ["rb-cart-* / rb-pending-*", "Stockage de session pour le panier et la reprise d’une tentative de commande ; limité à la session de l’onglet ; les données de reprise sont effacées après traitement ou abandon de la tentative."],
      ["__Host-rb-consultation", "Identifiant de session du dialogue, si le pilote de consultation est disponible et que vous ouvrez un dialogue : 2 heures."],
      ["rb-public-assets-v4", "Cache de l’application installable : ressources publiques (icônes, images, page hors connexion), pas de données de commande ni de réponses API. Il est remplacé lorsque la version du cache change et peut être vidé dans le navigateur."],
    ],
    pages: {
      legal: {
        title: "Mentions légales",
        sections: [
          ["Éditeur du site", "Royal Baltic &Co OÜ est une société à responsabilité limitée de droit estonien (Osaühing). Elle exploite HoReCa Express sur HoReCa Express."],
          ["Hébergement du site"],
          ["Activité professionnelle", "HoReCa Express est un canal d’approvisionnement en poissons et fruits de mer pour les professionnels de la restauration et de l’hôtellerie. La disponibilité des services et les conditions propres à une transaction sont précisées dans les documents commerciaux applicables."],
        ],
      },
      privacy: {
        title: "Politique de confidentialité",
        sections: [
          ["Responsable du traitement", "Cette politique concerne les visiteurs, les demandeurs d’un accès B2B ainsi que les clients professionnels et leurs représentants sur HoReCa Express."],
          ["Données et finalités", "Nous traitons les coordonnées professionnelles, les informations de société et de vérification, les données de compte et de connexion, ainsi que les demandes commerciales et les échanges que vous nous adressez. Lorsque la commande est disponible, nous traitons le contenu et l’historique des commandes, l’adresse et le créneau de livraison, ainsi que les données de facturation et le statut du règlement, selon le dossier.", "Les champs obligatoires servent à instruire votre demande ou à fournir la fonction demandée. Sans eux, nous pouvons être dans l’impossibilité de créer le compte, de vérifier l’entreprise ou de traiter la demande. Les journaux techniques et les identifiants de session servent à faire fonctionner et sécuriser le service."],
          ["Bases juridiques", "Les mesures précontractuelles et l’exécution du contrat s’appliquent lorsque vous êtes vous-même partie au contrat (art. 6, par. 1, b du RGPD). Notre intérêt légitime (f) couvre les échanges avec les représentants d’entreprises, l’administration de la relation professionnelle et la sécurité du service. Les dossiers de facturation et autres traitements imposés par la loi relèvent des obligations légales (c)."],
          ["Destinataires et transferts", "Les collaborateurs habilités utilisent ces données pour répondre, vérifier l’accès B2B et gérer la relation. Selon la fonction, les dossiers utiles sont traités dans la CRM et les outils opérationnels de Royal Baltic et accessibles aux prestataires nécessaires à l’hébergement, à la base de données ou à la livraison. Netlify héberge cette vitrine. Supabase assure le stockage du catalogue publié et l’authentification de l’administration. Si une connexion Google est proposée et que vous la choisissez, Google intervient dans cette connexion.", "Lorsqu’un prestataire traite des données hors de l’Espace économique européen, les conditions du chapitre V du RGPD s’appliquent. Vous pouvez nous contacter pour obtenir des précisions sur les pays concernés et les garanties applicables, et demander une copie de ces garanties."],
          ["Conservation", "Nous conservons les données selon la durée nécessaire à la demande, à la relation professionnelle ou à la fonction de sécurité concernée. Les critères comprennent l’état du compte, la fin de la relation, les délais de prescription applicables, le traitement d’un litige et les obligations légales, notamment comptables et fiscales."],
          ["Vos droits", "Selon les conditions du RGPD, vous pouvez demander l’accès à vos données, leur rectification, leur effacement, la limitation du traitement ou leur portabilité, et vous opposer à certains traitements. Vous pouvez retirer un consentement lorsqu’un traitement repose sur celui-ci. Vous pouvez aussi saisir l’autorité de contrôle compétente, dont l’autorité estonienne.", "Lorsqu’il est disponible, le formulaire d’exercice des droits enregistre vos coordonnées, le type et les détails de la demande et une référence pour permettre à une personne habilitée de l’instruire. Nous pouvons vérifier votre identité si nécessaire. N’y joignez ni pièce d’identité ni mot de passe ; vous pouvez aussi utiliser le contact par e-mail."],
        ],
      },
      cookies: {
        title: "Politique relative aux cookies",
        sections: [
          ["Comment ce site utilise le stockage", "HoReCa Express utilise des cookies et d’autres technologies de stockage nécessaires aux fonctions demandées. Le site n’active actuellement aucun traceur facultatif de mesure d’audience ou de publicité. Vous pouvez choisir d’enregistrer localement jusqu’à six références de produits consultés (rb-recently-viewed-v1), pour 30 jours seulement. Aucun prix ni compte ne sont enregistrés dans cet historique, qui n’est pas envoyé au serveur. Vous pouvez l’effacer et le désactiver dans les paramètres ou dans la section des produits consultés."],
          ["Cookies et stockage nécessaires"],
          ["Vos paramètres", "Les paramètres indiquent les services actifs et les choix disponibles. Votre navigateur permet aussi de vider les données du site ; cela peut vous déconnecter, réinitialiser votre langue ou vider votre panier."],
        ],
      },
      terms: {
        title: "Conditions d’utilisation B2B",
        sections: [
          ["Accès professionnel", "HoReCa Express est réservé à un usage professionnel. La personne qui crée un compte ou soumet une demande pour une entreprise doit être habilitée à la représenter. Nous pouvons demander les éléments nécessaires à la vérification de l’entreprise ; l’inscription seule ne donne pas accès à la commande."],
          ["Catalogue, demandes et commandes", "Les informations du catalogue et les demandes de devis ne constituent pas une offre ferme, sauf indication expresse. Une confirmation de réception automatique ne vaut pas acceptation de la commande. L’accord se forme lors de l’acceptation écrite ou de la confirmation de la commande par Royal Baltic. Les références, le conditionnement, la disponibilité, les taxes, les coûts et les modalités de règlement sont précisés dans les documents commerciaux applicables."],
          ["Livraison et réclamations", "L’adresse, le créneau, le transport et les conditions de chaîne du froid applicables sont ceux convenus pour la commande. Contrôlez les quantités et l’état des emballages à réception. Signalez rapidement toute anomalie à votre interlocuteur avec la référence de commande et, si possible, la référence du lot et les éléments utiles. Les modalités d’annulation ou de retour dépendent de l’accord commercial et du droit applicable."],
        ],
      },
    },
  },
  en: {
    navigation: "Legal documents",
    links: { legal: "Legal notice", privacy: "Privacy policy", cookies: "Cookies", terms: "B2B terms", request: "Exercise my rights" },
    registry: "Estonian Commercial Register (Äriregister)", estonia: "Estonia", usa: "United States",
    storage: [
      ["rb_locale", "Language cookie, stored when you choose a language: 365 days."],
      ["rb-customer.session_token", "Sign-in cookie, with an __Secure- prefix in production. Default lifetime: 7 days for a persistent session, otherwise the browser session."],
      ["rb-customer.state", "Temporary sign-in state if you choose an external identity provider: 5 minutes."],
      ["rb-cart-* / rb-pending-*", "Session storage for the basket and restoring an order attempt, limited to the tab session. Retry data is cleared when the attempt completes or is abandoned."],
      ["__Host-rb-consultation", "Conversation session identifier if the live consultation pilot is available and you open a conversation: 2 hours."],
      ["rb-public-assets-v4", "Installable app cache for public assets (icons, images and the offline page), not order data or API responses. Replaced on cache-version changes and clearable in the browser."],
    ],
    pages: {
      legal: {
        title: "Legal notice",
        sections: [
          ["Website operator", "Royal Baltic &Co OÜ is an Estonian private limited company (Osaühing). It operates HoReCa Express at HoReCa Express."],
          ["Website hosting"],
          ["Business activity", "HoReCa Express is a procurement channel for fish and seafood for foodservice and hospitality professionals. Service availability and transaction-specific terms are set out in the applicable commercial documents."],
        ],
      },
      privacy: {
        title: "Privacy policy",
        sections: [
          ["Data controller", "This policy applies to visitors, applicants for B2B access, professional customers and their representatives on HoReCa Express."],
          ["Data and purposes", "We handle business contact details, company and verification information, account and sign-in information, and commercial requests and messages you send us. Where ordering is available, we handle order details and history, delivery address and slot, and billing data and payment status relevant to the order.", "Mandatory fields enable us to assess your request or provide the requested feature. Without them we may be unable to create your account, verify your business or process your request. Technical logs and session identifiers are used to operate and secure the service."],
          ["Legal bases", "Pre-contractual steps and performance of a contract apply when you are a party to the contract (GDPR Art. 6(1)(b)). Our legitimate interests (f) cover communications with business representatives, the administration of professional relationships and service security. Billing records and other processing required by law are based on legal obligations (c)."],
          ["Recipients and transfers", "Authorised staff use the data to respond, verify B2B access and manage the relationship. Depending on the feature, relevant records are processed in Royal Baltic’s CRM and operational tools and made available to providers necessary for hosting, database or delivery services. Netlify hosts this storefront. Supabase provides storage for the published catalog and authentication for store administration. If Google sign-in is offered and you select it, Google takes part in that sign-in.", "Where a provider processes data outside the European Economic Area, GDPR Chapter V requirements apply. Contact us for details of the countries and safeguards concerned and to request a copy of the safeguards."],
          ["Retention", "We retain data for as long as needed for the request, business relationship or relevant security function. Criteria include account status, the end of the relationship, the applicable limitation periods, handling disputes and statutory requirements such as accounting and tax obligations."],
          ["Your rights", "Subject to the conditions of the GDPR, you may request access, rectification, erasure, restriction or portability, or object to certain processing. You may withdraw consent where processing relies on it. You may also complain to a competent supervisory authority, including the Estonian authority.", "When available, the rights-request form records your contact details, the request type and details, and a reference so an authorised person can handle it. We may verify your identity if needed. Do not send identity documents or passwords through the form; you may also contact us by email."],
        ],
      },
      cookies: {
        title: "Cookie policy",
        sections: [
          ["How this site uses storage", "HoReCa Express uses cookies and similar storage necessary for requested features. The site does not currently run optional analytics or advertising trackers. You may choose to save up to six recently viewed product IDs locally (rb-recently-viewed-v1) for 30 days only. No prices or account details are stored in that history, which is not sent to a server. You can clear it and turn it off in settings or the recently viewed section."],
          ["Necessary cookies and storage"],
          ["Your settings", "Settings show which services are active and what choices are available. You can also clear site data in your browser; this can sign you out, reset your language or clear your basket."],
        ],
      },
      terms: {
        title: "B2B platform terms",
        sections: [
          ["Professional access", "HoReCa Express is for professional use. A person creating an account or making a request for a business must be authorised to represent it. We may request information needed to verify the business; registration alone does not grant ordering access."],
          ["Catalogue, requests and orders", "Catalogue information and requests for quotations are not binding offers unless expressly stated. An automated receipt acknowledgement is not order acceptance. An agreement is formed upon Royal Baltic’s written acceptance or order confirmation. Specifications, packaging, availability, taxes, charges and payment terms are set out in the applicable commercial documents."],
          ["Delivery and claims", "The applicable address, delivery window, carriage and cold-chain terms are those agreed for the order. Inspect quantities and packaging at delivery. Notify your contact promptly of a discrepancy, providing the order reference and, where possible, the lot reference and supporting information. Cancellation and return conditions depend on the commercial agreement and applicable law."],
        ],
      },
    },
  },
  de: {
    navigation: "Rechtliche Informationen",
    links: { legal: "Impressum", privacy: "Datenschutz", cookies: "Cookies", terms: "B2B-Bedingungen", request: "Datenschutzrechte ausüben" },
    registry: "Estnisches Handelsregister (Äriregister)", estonia: "Estland", usa: "USA",
    storage: [
      ["rb_locale", "Sprachcookie, das bei der Auswahl einer Sprache gespeichert wird: 365 Tage."],
      ["rb-customer.session_token", "Anmeldecookie, in der Produktionsumgebung mit dem Präfix __Secure-. Standarddauer: 7 Tage für eine dauerhafte Anmeldung, sonst bis zum Ende der Browsersitzung."],
      ["rb-customer.state", "Vorübergehender Anmeldestatus bei Auswahl eines externen Anmeldediensts: 5 Minuten."],
      ["rb-cart-* / rb-pending-*", "Sitzungsspeicher für den Warenkorb und die Wiederaufnahme eines Bestellversuchs; auf die Tab-Sitzung begrenzt. Die Wiederaufnahmedaten werden nach Abschluss oder Abbruch des Versuchs gelöscht."],
      ["__Host-rb-consultation", "Sitzungskennung eines Gesprächs, wenn der Liveberatungs-Pilot verfügbar ist und Sie ein Gespräch öffnen: 2 Stunden."],
      ["rb-public-assets-v4", "Cache der installierbaren App für öffentliche Ressourcen (Symbole, Bilder und Offlineseite), nicht für Bestelldaten oder API-Antworten. Wird bei einem Versionswechsel ersetzt und kann im Browser gelöscht werden."],
    ],
    pages: {
      legal: {
        title: "Impressum",
        sections: [
          ["Anbieter der Website", "Royal Baltic &Co OÜ ist eine Gesellschaft mit beschränkter Haftung nach estnischem Recht (Osaühing). Sie betreibt HoReCa Express unter HoReCa Express."],
          ["Hosting der Website"],
          ["Geschäftstätigkeit", "HoReCa Express ist ein Beschaffungskanal für Fisch und Meeresfrüchte für Gastronomie und Hotellerie. Die Verfügbarkeit der Leistungen und die für eine Transaktion geltenden Bedingungen stehen in den jeweiligen Geschäftsunterlagen."],
        ],
      },
      privacy: {
        title: "Datenschutzerklärung",
        sections: [
          ["Verantwortlicher", "Diese Erklärung gilt für Besucher, Antragsteller für einen B2B-Zugang, gewerbliche Kunden und deren Vertreter auf HoReCa Express."],
          ["Daten und Zwecke", "Wir verarbeiten berufliche Kontaktdaten, Unternehmens- und Prüfungsdaten, Konto- und Anmeldedaten sowie die geschäftlichen Anfragen und Nachrichten, die Sie uns senden. Soweit Bestellungen möglich sind, verarbeiten wir Bestelldaten und -verlauf, Lieferadresse und Zeitfenster sowie die zugehörigen Rechnungsdaten und den Zahlungsstatus.", "Pflichtfelder sind erforderlich, um Ihre Anfrage zu prüfen oder die gewünschte Funktion bereitzustellen. Ohne diese Angaben können wir möglicherweise das Konto nicht anlegen, das Unternehmen nicht prüfen oder die Anfrage nicht bearbeiten. Technische Protokolle und Sitzungskennungen dienen dem Betrieb und Schutz der Website."],
          ["Rechtsgrundlagen", "Vorvertragliche Maßnahmen und Vertragserfüllung gelten, wenn Sie selbst Vertragspartei sind (Art. 6 Abs. 1 lit. b DSGVO). Unsere berechtigten Interessen (lit. f) umfassen die Kommunikation mit Unternehmensvertretern, die Pflege der Geschäftsbeziehung und die Sicherheit des Dienstes. Rechnungsunterlagen und andere gesetzlich vorgeschriebene Verarbeitungen beruhen auf rechtlichen Verpflichtungen (lit. c)."],
          ["Empfänger und Übermittlungen", "Berechtigte Mitarbeiter bearbeiten Anfragen, prüfen den B2B-Zugang und betreuen die Geschäftsbeziehung. Je nach Funktion werden relevante Vorgänge im CRM und in den betrieblichen Systemen von Royal Baltic verarbeitet und den für Hosting, Datenbank oder Lieferung benötigten Dienstleistern zugänglich gemacht. Netlify hostet diesen Katalog. Supabase stellt die Datenbank für den veröffentlichten Katalog und die Anmeldung der Shopverwaltung bereit. Wird Google-Anmeldung angeboten und von Ihnen gewählt, ist Google an dieser Anmeldung beteiligt.", "Soweit ein Dienstleister Daten außerhalb des Europäischen Wirtschaftsraums verarbeitet, gelten die Anforderungen von Kapitel V der DSGVO. Auf Anfrage informieren wir Sie über die betreffenden Länder und Schutzmaßnahmen und stellen Ihnen eine Kopie der Schutzmaßnahmen zur Verfügung."],
          ["Speicherdauer", "Wir speichern Daten so lange, wie dies für die Anfrage, die Geschäftsbeziehung oder die jeweilige Sicherheitsfunktion erforderlich ist. Maßgeblich sind unter anderem der Kontostatus, das Ende der Geschäftsbeziehung, anwendbare Verjährungsfristen, Streitfälle sowie gesetzliche Aufbewahrungspflichten, insbesondere aus dem Steuer- und Rechnungslegungsrecht."],
          ["Ihre Rechte", "Nach Maßgabe der DSGVO können Sie Auskunft, Berichtigung, Löschung, Einschränkung oder Datenübertragbarkeit verlangen und bestimmten Verarbeitungen widersprechen. Eine Einwilligung können Sie widerrufen, wenn die Verarbeitung darauf beruht. Sie können sich bei einer zuständigen Aufsichtsbehörde beschweren, darunter der estnischen Datenschutzbehörde.", "Wenn das Formular verfügbar ist, speichert es Ihre Kontaktdaten, Art und Einzelheiten des Antrags und eine Referenz für die Bearbeitung durch befugte Personen. Wir können bei Bedarf Ihre Identität prüfen. Schicken Sie keine Ausweisdokumente oder Passwörter über das Formular. Sie können uns auch per E-Mail kontaktieren."],
        ],
      },
      cookies: {
        title: "Cookie-Richtlinie",
        sections: [
          ["Wie diese Website Daten speichert", "HoReCa Express verwendet Cookies und ähnliche Speichertechniken, die für angeforderte Funktionen erforderlich sind. Die Website verwendet derzeit keine optionalen Analyse- oder Werbetracker. Sie können bis zu sechs Nummern angesehener Produkte 30 Tage lang lokal speichern (rb-recently-viewed-v1). Der Verlauf enthält keine Preise oder Kontodaten und wird nicht an einen Server übertragen. Sie können ihn in den Einstellungen oder im Bereich „Zuletzt angesehen“ löschen und deaktivieren."],
          ["Erforderliche Cookies und Speichertechniken"],
          ["Ihre Einstellungen", "Die Einstellungen zeigen aktive Dienste und verfügbare Wahlmöglichkeiten. Sie können die Website-Daten auch in Ihrem Browser löschen. Das kann Sie abmelden, Ihre Sprachwahl zurücksetzen oder den Warenkorb leeren."],
        ],
      },
      terms: {
        title: "B2B-Nutzungsbedingungen",
        sections: [
          ["Gewerblicher Zugang", "HoReCa Express ist für die gewerbliche Nutzung bestimmt. Wer für ein Unternehmen ein Konto anlegt oder eine Anfrage stellt, muss zu dessen Vertretung berechtigt sein. Wir können Nachweise zur Prüfung des Unternehmens verlangen. Die Registrierung allein berechtigt nicht zur Bestellung."],
          ["Katalog, Anfragen und Bestellungen", "Katalogangaben und Angebotsanfragen sind keine verbindlichen Angebote, sofern nicht ausdrücklich anders angegeben. Eine automatische Eingangsbestätigung ist keine Annahme der Bestellung. Der Vertrag kommt durch schriftliche Annahme oder Bestellbestätigung von Royal Baltic zustande. Spezifikationen, Verpackung, Verfügbarkeit, Steuern, Kosten und Zahlungsbedingungen stehen in den jeweiligen Geschäftsunterlagen."],
          ["Lieferung und Reklamationen", "Es gelten die für die Bestellung vereinbarte Adresse, das Lieferfenster, die Transport- und Kühlkettenbedingungen. Prüfen Sie bei Erhalt Menge und Verpackung. Melden Sie Abweichungen zeitnah unter Angabe der Bestellnummer und möglichst der Chargennummer sowie der relevanten Nachweise. Stornierungen und Rückgaben richten sich nach der Vereinbarung und dem anwendbaren Recht."],
        ],
      },
    },
  },
  ru: {
    navigation: "Правовые документы",
    links: { legal: "Реквизиты", privacy: "Конфиденциальность", cookies: "Файлы cookie", terms: "Условия B2B", request: "Запрос по персональным данным" },
    registry: "Коммерческий регистр Эстонии (Äriregister)", estonia: "Эстония", usa: "США",
    storage: [
      ["rb_locale", "Cookie языка, сохраняется при выборе языка: 365 дней."],
      ["rb-customer.session_token", "Cookie входа, в рабочей среде с префиксом __Secure-. Срок по умолчанию: 7 дней для сохранённого входа, иначе до окончания сеанса браузера."],
      ["rb-customer.state", "Временное состояние входа при выборе внешнего сервиса авторизации: 5 минут."],
      ["rb-cart-* / rb-pending-*", "Данные корзины и восстановления попытки заказа хранятся до конца сеанса вкладки; данные повторной попытки удаляются после завершения или отмены попытки."],
      ["__Host-rb-consultation", "Идентификатор сеанса переписки, если доступна пилотная консультация и вы открываете диалог: 2 часа."],
      ["rb-public-assets-v4", "Кэш устанавливаемого приложения для публичных ресурсов (значков, изображений и страницы офлайн), без данных заказов и ответов API. Заменяется при смене версии; его также можно очистить в браузере."],
    ],
    pages: {
      legal: {
        title: "Правовая информация",
        sections: [
          ["Владелец сайта", "Royal Baltic &Co OÜ — общество с ограниченной ответственностью по праву Эстонии (Osaühing), оператор HoReCa Express на HoReCa Express."],
          ["Хостинг сайта"],
          ["Деятельность компании", "HoReCa Express — канал закупки рыбы и морепродуктов для предприятий общественного питания и гостиничного бизнеса. Доступность услуг и условия конкретной сделки указываются в применимых коммерческих документах."],
        ],
      },
      privacy: {
        title: "Политика конфиденциальности",
        sections: [
          ["Оператор персональных данных", "Эта политика касается посетителей HoReCa Express, заявителей на B2B-доступ, профессиональных клиентов и их представителей."],
          ["Данные и цели обработки", "Мы обрабатываем рабочие контакты, сведения о компании и её проверке, данные аккаунта и входа, а также коммерческие запросы и сообщения, которые вы нам отправляете. Когда заказ доступен, мы обрабатываем состав и историю заказов, адрес и время доставки, платёжный статус и необходимые данные для выставления счетов.", "Обязательные поля помогают рассмотреть запрос или предоставить запрошенную функцию. Без этих сведений мы можем не суметь создать аккаунт, проверить компанию или обработать запрос. Технические журналы и идентификаторы сеансов нужны для работы и защиты сервиса."],
          ["Правовые основания", "Если вы сами сторона договора, основанием могут служить преддоговорные действия и исполнение договора (ст. 6(1)(b) GDPR). Наш законный интерес (f) заключается в работе с представителями компаний, ведении деловых отношений и обеспечении безопасности сервиса. Сведения для выставления счетов и другая обязательная обработка основаны на требованиях закона (c)."],
          ["Кому передаём данные", "Уполномоченные сотрудники обрабатывают запросы, проверяют B2B-доступ и ведут деловые отношения. В зависимости от функции соответствующие записи обрабатываются в CRM и рабочих системах Royal Baltic и доступны поставщикам хостинга, базы данных или доставки, когда это необходимо. Витрина размещена на Netlify. Для хранения опубликованного каталога и входа в админку используется Supabase. Если вход через Google предлагается и вы его выбираете, Google участвует в авторизации.", "Если поставщик обрабатывает данные за пределами Европейской экономической зоны, применяются требования главы V GDPR. У нас можно уточнить страны и применимые меры защиты и запросить их копию."],
          ["Срок хранения", "Мы храним данные, пока они нужны для рассмотрения запроса, деловых отношений или обеспечения безопасности. При определении срока учитываются состояние аккаунта, завершение деловых отношений, применимые сроки исковой давности, споры и требования закона, включая бухгалтерский и налоговый учёт."],
          ["Ваши права", "На условиях GDPR вы можете запросить доступ к данным, исправление, удаление, ограничение обработки или перенос данных и возразить против определённых видов обработки. Если обработка основана на согласии, его можно отозвать. Вы также можете обратиться с жалобой в компетентный надзорный орган, в том числе в Эстонии.", "Если форма доступна, она сохраняет ваши контакты, вид и детали запроса и его номер для обработки уполномоченным сотрудником. При необходимости мы можем проверить вашу личность. Не отправляйте через форму документы, удостоверяющие личность, или пароли. Можно также обратиться по электронной почте."],
        ],
      },
      cookies: {
        title: "Политика использования cookie",
        sections: [
          ["Как сайт использует хранение данных", "HoReCa Express использует cookie и аналогичные способы хранения данных, необходимые для запрошенных функций. Сейчас сайт не запускает необязательные трекеры аналитики и рекламы. По вашему выбору в браузере локально сохраняются идентификаторы до шести просмотренных товаров на 30 дней (rb-recently-viewed-v1). История не содержит цен и данных аккаунта и не отправляется на сервер. Её можно очистить и отключить в настройках или в разделе просмотренных товаров."],
          ["Необходимые cookie и локальное хранение"],
          ["Ваши настройки", "В настройках перечислены активные сервисы и доступные варианты. Вы также можете удалить данные сайта в браузере. Это может сбросить язык, очистить корзину или завершить сеанс входа."],
        ],
      },
      terms: {
        title: "Условия использования B2B",
        sections: [
          ["Доступ для бизнеса", "HoReCa Express предназначен для профессионального использования. Тот, кто создаёт аккаунт или подаёт запрос от имени компании, должен иметь право её представлять. Мы можем запросить сведения для проверки компании. Сама по себе регистрация не даёт права оформлять заказы."],
          ["Каталог, запросы и заказы", "Сведения в каталоге и запросы цены не являются обязательным предложением, если прямо не указано иное. Автоматическое уведомление о получении не означает принятия заказа. Договор заключается после письменного принятия или подтверждения заказа Royal Baltic. Характеристики, упаковка, наличие, налоги, расходы и порядок оплаты указываются в применимых коммерческих документах."],
          ["Доставка и претензии", "Адрес, время доставки, порядок перевозки и условия холодовой цепи согласуются для конкретного заказа. При получении проверьте количество и состояние упаковки. Если есть расхождения, быстро сообщите своему контактному лицу номер заказа и по возможности номер партии и подтверждающие сведения. Условия отмены и возврата определяются соглашением и применимым правом."],
        ],
      },
    },
  },
  ar: {
    navigation: "الوثائق القانونية", links: { legal: "بيانات الناشر", privacy: "سياسة الخصوصية", cookies: "ملفات تعريف الارتباط", terms: "شروط التعامل التجاري", request: "ممارسة حقوقي" },
    registry: "السجل التجاري الإستوني", estonia: "إستونيا", usa: "الولايات المتحدة",
    storage: [
      ["rb_locale", "يحفظ اللغة المختارة لمدة سنة."],
      ["rb-recently-viewed-v1", "يحفظ محلياً معرّفات آخر ستة منتجات لمدة ٣٠ يوماً عند تفعيل الخيار. يمكنك مسحها وإيقاف الحفظ."],
    ],
    pages: {
      legal: { title: "بيانات الناشر", sections: [["مشغّل الموقع", "تدير شركة رويال بالتيك الإستونية هذه المنصة المهنية."], ["استضافة الموقع"], ["النشاط", "عرض الأسماك والمأكولات البحرية للمطاعم والمشترين المهنيين. تحدد الوثائق التجارية شروط كل معاملة."]]},
      privacy: { title: "سياسة الخصوصية", sections: [["المسؤول عن معالجة البيانات", "تنطبق السياسة على زوار المنصة وممثلي الشركات الذين يتواصلون معنا."], ["البيانات وأغراض المعالجة", "نستخدم بيانات الاتصال المهني ومحتوى الرسائل للرد على الطلبات. تُستخدم السجلات التقنية لتشغيل الموقع وحمايته. يبقى مسودّة الطلب في المتصفح حتى تختار نسخها أو إرسالها بنفسك."], ["الأسس القانونية", "نعالج الطلبات استعداداً للتعاقد أو تنفيذاً له، ونتواصل مع ممثلي الأعمال ونحمي الخدمة استناداً إلى المصالح المشروعة. تُحفظ بيانات الفوترة وفق الالتزامات القانونية."], ["المستلمون ونقل البيانات", "يصل الموظفون المخولون إلى المعلومات اللازمة لعملهم. تستضيف Netlify الموقع وتوفر Supabase قاعدة بيانات الكتالوج وخدمة دخول الإدارة. يمكن طلب تفاصيل البلدان وضمانات النقل خارج المنطقة الاقتصادية الأوروبية."], ["مدة الاحتفاظ", "تعتمد المدة على الغرض من الطلب والعلاقة التجارية ومتطلبات الأمان والمحاسبة ومدد التقادم."], ["حقوقك", "يمكنك طلب الاطلاع أو التصحيح أو الحذف أو تقييد المعالجة أو نقل البيانات، والاعتراض أو سحب الموافقة بحسب الحالة. راسلنا عبر البريد الإلكتروني، ويمكنك تقديم شكوى إلى سلطة حماية البيانات الإستونية. لا ترسل كلمات مرور أو وثائق هوية."]]},
      cookies: {title: "ملفات تعريف الارتباط والتخزين",sections:[["كيف نستخدم التخزين", "يستخدم الموقع التخزين اللازم للوظائف المطلوبة. عرض المنتجات التي شاهدتها سابقاً خيار يمكنك تفعيله وإيقافه. لا يتضمن سجل المشاهدة أسعاراً أو بيانات حساب."], ["التخزين في المتصفح"], ["إعداداتك", "يمكنك تعديل اختياراتك أو حذف بيانات الموقع من متصفحك. قد يؤدي الحذف إلى إعادة ضبط اللغة أو إنهاء الجلسة."]]},
      terms: {title:"شروط استخدام المنصة للأعمال",sections:[["الدخول المهني","المنصة للمشترين المهنيين. يجب أن يملك ممثل الشركة صلاحية التصرف باسمها. التسجيل لا يمنح تلقائياً حق الطلب."],["الكتالوج والطلبات","الأسعار التقديرية ومسودات الطلبات ليست عروضاً ملزمة. يتطلب قبول الطلب تأكيداً كتابياً من رويال بالتيك. تُحدد العبوة والتوفر والضرائب والسعر في الوثائق التجارية."],["التسليم والمطالبات","تُتفق شروط التسليم وسلسلة التبريد لكل طلب. افحص الكمية والعبوة عند الاستلام وأبلغ عن أي اختلاف مع رقم الطلب ورقم الدفعة عند توفره."]]},
    },
  },
} satisfies Record<Locale, Copy>;

export function getLegalMetadata(kind: LegalDocumentKind, value: string | undefined): Metadata {
  const locale = isLocale(value) ? value : "fr";
  return { title: legalCopy[locale].pages[kind].title };
}
