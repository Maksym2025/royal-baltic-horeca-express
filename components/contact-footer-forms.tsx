"use client";
import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useI18n } from './i18n-provider';
import { footerCopy } from '@/lib/i18n/contact-footer';
import { isFictionalEmail, validDemoText } from '@/lib/contact-footer';
import { ArrowRight } from 'lucide-react';
import styles from './contact-footer.module.css';

const subscribeHydration = () => () => {};
function useLocalDemo() {
  const ready = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [result, setResult] = useState<'ok' | 'email' | 'content' | null>(null);
  const id = useId();
  return { ready, result, setResult, id };
}

/** No field names, action URL or transport; before hydration all controls disabled.
 * Do not persist, echo, log, or copy contact data. The test only checks syntax and clears inputs. */
export function ContactDemoForm() {
  const { locale } = useI18n();
  const c = footerCopy(locale);
  const name = useRef<HTMLInputElement>(null), email = useRef<HTMLInputElement>(null), message = useRef<HTMLTextAreaElement>(null);
  const { ready, result, setResult, id } = useLocalDemo();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    if (!isFictionalEmail(email.current?.value ?? '')) { setResult('email'); email.current?.focus(); return; }
    if (!validDemoText(name.current?.value ?? '', message.current?.value ?? '')) { setResult('content'); return; }
    e.currentTarget.reset(); setResult('ok');
  }
  return <form className={styles.contactForm} onSubmit={submit} autoComplete="off" aria-describedby={`${id}-note`}>
    <h2>{c.contact}</h2>
    <p>{c.contactIntro}</p>
    <p id={`${id}-note`} className={styles.demoNote}>{c.formTest}</p>
    <fieldset disabled={!ready} onChange={() => setResult(null)}>
      <div className={styles.contactFields}><label>{c.name}<input ref={name} type="text" minLength={2} maxLength={100} required autoComplete="off" /></label>
      <label>{c.email}<input ref={email} type="email" maxLength={160} required autoComplete="off" placeholder="demo@example.com" dir="ltr" aria-invalid={result === 'email'} /></label></div>
      <label>{c.message}<textarea ref={message} minLength={5} maxLength={1200} required rows={3} autoComplete="off" /></label>
      <button type="submit">{c.submit}<ArrowRight size={17} aria-hidden="true" /></button>
    </fieldset>
    {result && <p role="status" className={styles.result} data-result={result}>{result === 'ok' ? c.contactOk : result === 'email' ? c.invalidEmail : c.invalidContent}</p>}
    <a className={styles.directContact} href="mailto:sale@royal-baltic.com">{c.direct}</a>
  </form>;
}

export function SubscribeDemoForm() {
  const { locale } = useI18n();
  const c = footerCopy(locale);
  const email = useRef<HTMLInputElement>(null);
  const { ready, result, setResult, id } = useLocalDemo();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready) return;
    if (!isFictionalEmail(email.current?.value ?? '')) { setResult('email'); email.current?.focus(); return; }
    e.currentTarget.reset(); setResult('ok');
  }
  return <form className={styles.subscribeForm} onSubmit={submit} autoComplete="off" aria-describedby={`${id}-note`}>
    <h3>{c.subscribe}</h3>
    <p>{c.subscribeIntro}</p>
    <fieldset disabled={!ready} onChange={() => setResult(null)}>
      <label htmlFor={`${id}-mail`} className="sr-only">{c.email}</label>
      <div className={styles.subscribeRow}>
        <input id={`${id}-mail`} ref={email} type="email" placeholder={c.email} required maxLength={160} autoComplete="off" dir="ltr" aria-invalid={result === 'email'} />
        <button type="submit">{c.subscribeAction}</button>
      </div>
    </fieldset>
    <p id={`${id}-note`} className={styles.demoNote}>{c.formTest}</p>
    {result && <p role="status" className={styles.result} data-result={result}>{result === 'ok' ? c.subscribeOk : c.invalidEmail}</p>}
  </form>;
}
