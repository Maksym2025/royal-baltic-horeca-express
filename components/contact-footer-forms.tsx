"use client";
import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useI18n } from './i18n-provider';
import { footerCopy } from '@/lib/i18n/contact-footer';
import { isContactEmail, validContactText, salesEmail, salesMailDraft } from '@/lib/contact-footer';
import { ArrowRight } from 'lucide-react';
import styles from './contact-footer.module.css';

const subscribeHydration = () => () => {};
function useMailForm() {
  const ready = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [result, setResult] = useState<'ok' | 'email' | 'content' | null>(null);
  const id = useId();
  return { ready, result, setResult, id };
}

// A user click opens a locally prepared message in the mail application, never sends it.
function openMailDraft(href: string) {
  const link = document.createElement('a');
  link.href = href; link.hidden = true;
  document.body.append(link); try { link.click(); } finally { link.remove(); }
}

/** No field names, action URL or transport. Before hydration controls are disabled. */
export function ContactDemoForm() {
  const { locale } = useI18n();
  const c = footerCopy(locale);
  const name = useRef<HTMLInputElement>(null), email = useRef<HTMLInputElement>(null), message = useRef<HTMLTextAreaElement>(null);
  const { ready, result, setResult, id } = useMailForm();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    const sender = email.current?.value.trim() ?? '', who = name.current?.value.trim() ?? '', body = message.current?.value.trim() ?? '';
    if (!isContactEmail(sender)) { setResult('email'); email.current?.focus(); return; }
    if (!validContactText(who, body)) { setResult('content'); return; }
    const href = salesMailDraft(c.contactSubject, [`${c.name}: ${who}`, `${c.email}: ${sender}`, '', body]);
    if (!href) { setResult('content'); return; }
    openMailDraft(href); setResult('ok');
  }
  return <form className={styles.contactForm} onSubmit={submit} autoComplete="off" aria-describedby={`${id}-note`}>
    <h2>{c.contact}</h2>
    <p>{c.contactIntro}</p>
    <fieldset disabled={!ready} onChange={() => setResult(null)}>
      <div className={styles.contactFields}><label>{c.name}<input ref={name} type="text" minLength={2} maxLength={100} required autoComplete="off" /></label>
      <label>{c.email}<input ref={email} type="email" maxLength={160} required autoComplete="off" dir="ltr" aria-invalid={result === 'email'} /></label></div>
      <label>{c.message}<textarea ref={message} minLength={5} maxLength={1200} required rows={3} autoComplete="off" /></label>
      <button type="submit">{c.submit}<ArrowRight size={17} aria-hidden="true" /></button>
    </fieldset>
    <p id={`${id}-note`} className={styles.formNote}>{c.formNote} <a href="/privacy">{c.privacy}</a></p>
    {result && <p role="status" className={styles.result} data-result={result}>{result === 'ok' ? c.contactOk : result === 'email' ? c.invalidEmail : c.invalidContent}</p>}
    <a className={styles.directContact} href={`mailto:${salesEmail}`}>{c.direct}</a>
  </form>;
}

export function SubscribeDemoForm() {
  const { locale } = useI18n();
  const c = footerCopy(locale);
  const email = useRef<HTMLInputElement>(null), consent = useRef<HTMLInputElement>(null);
  const { ready, result, setResult, id } = useMailForm();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || !consent.current?.checked) return;
    const sender = email.current?.value.trim() ?? '';
    if (!isContactEmail(sender)) { setResult('email'); email.current?.focus(); return; }
    const href = salesMailDraft(c.subscribeSubject, [`${c.email}: ${sender}`, c.subscribeConsent]);
    if (!href) { setResult('email'); return; }
    openMailDraft(href); setResult('ok');
  }
  return <form className={styles.subscribeForm} onSubmit={submit} autoComplete="off" aria-describedby={`${id}-note`}>
    <h3>{c.subscribe}</h3>
    <fieldset disabled={!ready} onChange={() => setResult(null)}>
      <label htmlFor={`${id}-mail`} className="sr-only">{c.email}</label>
      <div className={styles.subscribeRow}>
        <input id={`${id}-mail`} ref={email} type="email" placeholder={c.email} required maxLength={160} autoComplete="off" dir="ltr" aria-invalid={result === 'email'} />
        <label className={styles.consent}><input type="checkbox" ref={consent} required /><span>{c.subscribeConsent}</span></label>
        <button type="submit">{c.subscribeAction}</button>
      </div>
    </fieldset>
    <p id={`${id}-note`} className={styles.formNote}>{c.formNote} <a href="/privacy">{c.privacy}</a></p>
    {result && <p role="status" className={styles.result} data-result={result}>{result === 'ok' ? c.subscribeOk : c.invalidEmail}</p>}
  </form>;
}
