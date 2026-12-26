"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";

const types = ["access", "rectification", "erasure", "restriction", "portability", "objection", "withdraw_consent", "other"] as const;
const emailAddress = "info@royal-baltic.eu";
const copy = {
  ar: {title:"ممارسة حقوقي المتعلقة بالبيانات",intro:"يمكنك التواصل مع مسؤول حماية البيانات بشأن معلوماتك الشخصية.",type:"نوع الطلب",email:"البريد الإلكتروني",name:"الاسم",company:"الشركة",details:"التفاصيل",warning:"لا ترسل وثائق هوية أو كلمات مرور.",submit:"إرسال",sending:"جارٍ الإرسال",saved:"رقم الطلب",unavailable:"لتقديم طلبك راسلنا على",error:"تعذّر تأكيد الاستلام. راسلنا على",limited:"حاول لاحقاً أو راسلنا على",alternate:"البريد الإلكتروني",policy:"سياسة الخصوصية",rights:["الاطلاع","التصحيح","الحذف","التقييد","نقل البيانات","الاعتراض","سحب الموافقة","طلب آخر"]},
  fr: {
    title: "Exercer vos droits sur vos données",
    intro: "Envoyez une demande concernant les données personnelles traitées par Royal Baltic.",
    type: "Type de demande", email: "Adresse e-mail", name: "Nom (facultatif)", company: "Entreprise (facultatif)", details: "Précisions",
    warning: "Indiquez les informations nécessaires pour comprendre la demande. N’envoyez ni mot de passe ni pièce d’identité. Nous pourrons vérifier votre identité par un autre moyen si nécessaire.",
    submit: "Envoyer la demande", sending: "Envoi en cours…",
    saved: "Demande enregistrée. Conservez cette référence pour le suivi :",
    unavailable: "Le formulaire est indisponible. Vous pouvez nous écrire à",
    error: "L’enregistrement n’a pas pu être confirmé. Réessayez ou écrivez-nous à",
    limited: "Trop de demandes. Réessayez plus tard ou écrivez-nous à",
    alternate: "Vous pouvez aussi nous écrire à",
    policy: "Retour à la politique de confidentialité",
    rights: ["Accéder à mes données", "Rectifier mes données", "Effacer mes données", "Limiter le traitement", "Recevoir mes données dans un format portable", "M’opposer au traitement", "Retirer mon consentement", "Autre demande"],
  },
  de: {
    title: "Ihre Datenschutzrechte ausüben",
    intro: "Stellen Sie eine Anfrage zu den personenbezogenen Daten, die Royal Baltic verarbeitet.",
    type: "Art der Anfrage", email: "E-Mail-Adresse", name: "Name (optional)", company: "Unternehmen (optional)", details: "Ihre Angaben",
    warning: "Machen Sie nur Angaben, die für die Anfrage erforderlich sind. Senden Sie keine Passwörter oder Ausweisdokumente. Falls erforderlich, prüfen wir Ihre Identität auf anderem Weg.",
    submit: "Anfrage senden", sending: "Wird gesendet…",
    saved: "Anfrage gespeichert. Bewahren Sie diese Referenz für Rückfragen auf:",
    unavailable: "Das Formular ist nicht verfügbar. Schreiben Sie uns an",
    error: "Die Speicherung konnte nicht bestätigt werden. Versuchen Sie es erneut oder schreiben Sie uns an",
    limited: "Zu viele Anfragen. Versuchen Sie es später erneut oder schreiben Sie uns an",
    alternate: "Sie können uns auch schreiben an",
    policy: "Zurück zur Datenschutzerklärung",
    rights: ["Auskunft über meine Daten", "Meine Daten berichtigen", "Meine Daten löschen", "Verarbeitung einschränken", "Meine Daten in einem übertragbaren Format erhalten", "Der Verarbeitung widersprechen", "Einwilligung widerrufen", "Andere Anfrage"],
  },
  en: {
    title: "Exercise your data protection rights",
    intro: "Submit a request about personal data processed by Royal Baltic.",
    type: "Type of request", email: "Email address", name: "Name (optional)", company: "Company (optional)", details: "Details",
    warning: "Provide only the information needed to understand your request. Do not send passwords or identity documents. If necessary, we may verify your identity separately.",
    submit: "Submit request", sending: "Submitting…",
    saved: "Request recorded. Keep this reference for follow-up:",
    unavailable: "The form is unavailable. You can email us at",
    error: "We could not confirm that your request was recorded. Try again or email us at",
    limited: "Too many requests. Try again later or email us at",
    alternate: "You can also email us at",
    policy: "Back to the privacy policy",
    rights: ["Access my data", "Correct my data", "Erase my data", "Restrict processing", "Receive a portable copy of my data", "Object to processing", "Withdraw consent", "Other request"],
  },
  ru: {
    title: "Воспользоваться правами на персональные данные",
    intro: "Отправьте запрос о персональных данных, которые обрабатывает Royal Baltic.",
    type: "Тип запроса", email: "Электронная почта", name: "Имя (необязательно)", company: "Компания (необязательно)", details: "Подробности",
    warning: "Укажите только сведения, необходимые для рассмотрения запроса. Не отправляйте пароли или документы, удостоверяющие личность. При необходимости мы подтвердим вашу личность отдельно.",
    submit: "Отправить запрос", sending: "Отправляем…",
    saved: "Запрос зарегистрирован. Сохраните этот номер для связи:",
    unavailable: "Форма недоступна. Вы можете написать нам на",
    error: "Не удалось подтвердить регистрацию запроса. Повторите попытку или напишите нам на",
    limited: "Слишком много запросов. Попробуйте позже или напишите нам на",
    alternate: "Вы также можете написать нам на",
    policy: "Назад к политике конфиденциальности",
    rights: ["Получить доступ к моим данным", "Исправить мои данные", "Удалить мои данные", "Ограничить обработку", "Получить переносимую копию моих данных", "Возразить против обработки", "Отозвать согласие", "Другой запрос"],
  },
};
const input = "mt-2 block w-full min-w-0 rounded border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";
const mailLink = <a className="font-semibold text-teal-800 underline underline-offset-2 break-all" href={`mailto:${emailAddress}`}><span className="underline underline-offset-2">{emailAddress}</span></a>;

type State = { status: "idle" | "sending" | "limited" | "error" | "unavailable" } | { status: "saved"; reference: string };

export function PrivacyRequestForm({ enabled }: { enabled: boolean }) {
  const { locale } = useI18n();
  const language = locale;
  const t = copy[language];
  const [state, setState] = useState<State>({ status: "idle" });
  const pending = useRef(false);
  const retry = useRef<{ key: string; id: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const key = JSON.stringify({ ...data, language });
    pending.current = true;
    setState({ status: "sending" });
    try {
      if (retry.current?.key !== key) retry.current = { key, id: crypto.randomUUID() };
      const response = await fetch("/api/privacy/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, language, submissionId: retry.current.id }),
      });
      if (!response.ok) {
        setState({ status: response.status === 429 ? "limited" : response.status === 503 ? "unavailable" : "error" });
        return;
      }
      const result = await response.json() as { reference?: unknown };
      if (typeof result.reference !== "string" || !/^RB-DSR-[0-9A-F-]{36}$/.test(result.reference))
        throw new Error("Missing case reference");
      form.reset();
      retry.current = null;
      setState({ status: "saved", reference: result.reference });
    } catch {
      setState({ status: "error" });
    } finally {
      pending.current = false;
    }
  }

  return (
    <main lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6 border-b border-slate-300 pb-5">
          <h1 className="font-serif text-3xl leading-tight font-bold text-slate-950 sm:text-4xl">{t.title}</h1>
          <p className="mt-3 max-w-prose text-base leading-7 text-slate-700">{t.intro}</p>
        </header>
        {enabled ? (
          <form onSubmit={submit} className="space-y-5 rounded-lg border border-slate-300 bg-white p-4 text-slate-950 shadow-sm sm:p-7">
            <fieldset disabled={state.status === "sending"} className="space-y-5">
              <label className="block text-sm font-semibold">
                {t.type}
                <select name="requestType" required defaultValue="access" className={input}>
                  {types.map((type, i) => <option key={type} value={type}>{t.rights[i]}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold">
                {t.email}
                <input name="email" type="email" autoComplete="email" required maxLength={254} className={input} />
              </label>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  {t.name}
                  <input name="name" autoComplete="name" maxLength={120} className={input} />
                </label>
                <label className="block text-sm font-semibold">
                  {t.company}
                  <input name="company" autoComplete="organization" maxLength={180} className={input} />
                </label>
              </div>
              <input name="website" type="text" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />
              <label className="block text-sm font-semibold">
                {t.details}
                <textarea name="details" aria-describedby="privacy-request-warning" required minLength={10} maxLength={4000} rows={5} className={input} />
              </label>
              <p id="privacy-request-warning" className="text-sm leading-6 text-slate-700">{t.warning}</p>
              <div className="pt-3">
                <button type="submit" className="min-h-11 w-full rounded bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:opacity-70 sm:w-auto">
                  {state.status === "sending" ? t.sending : t.submit}
                </button>
              </div>
            </fieldset>
            {state.status === "saved" && <p role="status" className="rounded border border-teal-300 bg-teal-50 p-3 text-sm leading-6 text-teal-950">{t.saved} <strong className="break-all">{state.reference}</strong></p>}
            {(state.status === "error" || state.status === "limited" || state.status === "unavailable") && (
              <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm leading-6 text-red-900">{t[state.status]} {mailLink}.</p>
            )}
          </form>
        ) : <p className="rounded-lg border border-slate-300 bg-white p-5 text-sm leading-6">{t.unavailable} {mailLink}.</p>}
        <aside className="mt-5 space-y-3 text-sm leading-6 text-slate-800">
          {enabled && <p>{t.alternate} {mailLink}.</p>}
          <Link href="/privacy" className="font-semibold text-teal-800 underline underline-offset-2"><span className="underline underline-offset-2">{t.policy}</span></Link>
        </aside>
      </div>
    </main>
  );
}
