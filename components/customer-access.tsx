"use client";
import { useState, useRef, useId, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "./i18n-provider";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound, ShieldCheck, Info } from "lucide-react";
import { authClient, signIn, signUp } from "@/lib/auth-client";
import { customerAccessPath, customerCredentialResult } from "@/lib/customer-access-contract";
import { customerAccessCopy } from "./customer-access-copy";
import styles from "./customer-access.module.css";

type Props = { preview: boolean; emailEnabled: boolean; googleEnabled: boolean; oauthError?: boolean; modal?: boolean; initialSignup?: boolean; onDismiss?: () => void };
type Notice = "error" | "confirm" | "googleError" | "resendNotice";

export function CustomerAccess({ preview, emailEnabled, googleEnabled, oauthError, modal = false, initialSignup = false, onDismiss }: Props) {
  const {locale} = useI18n();
  const c = customerAccessCopy[locale];
  const id = useId();
  const guard = useRef(false);
  const [signup, setSignup] = useState(initialSignup);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"form" | "google" | "resend" | null>(null);
  const [notice, setNotice] = useState<Notice | null>(oauthError ? "googleError" : null);
  const [email, setEmail] = useState("");
  const allowEmail = !preview && emailEnabled;
  const allowGoogle = !preview && googleEnabled;
  function changeMode(next: boolean) {
    setSignup(next); setShowPassword(false); setNotice(null);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowEmail || guard.current) return;
    guard.current = true; setBusy("form"); setNotice(null);
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") || "").trim();
    const password = String(values.get("password") || "");
    try {
      const result = signup
        ? await signUp.email({ email, password, name: String(values.get("name") || "").trim(), callbackURL: customerAccessPath })
        : await signIn.email({ email, password });
      const outcome = customerCredentialResult(signup, result);
      if (outcome === "signed-in" && !signup) {
        // Force a new document so Better Auth useSession and server membership are freshly loaded.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/account");
        return;
      }
      if (outcome === "confirm-email") {
        form.reset(); setSignup(false); setShowPassword(false); setNotice("confirm");
      } else setNotice("error");
    } catch { setNotice("error"); }
    finally { guard.current = false; setBusy(null); }
  }
  async function google() {
    if (!allowGoogle || guard.current) return;
    guard.current = true; setBusy("google"); setNotice(null);
    try {
      // No callback URL is read from the query string, form or browser storage.
      const result = await signIn.social({
        provider: "google", callbackURL: "/account",
        errorCallbackURL: customerAccessPath, newUserCallbackURL: "/account",
      });
      if (result.error) setNotice("googleError");
    } catch { setNotice("googleError"); }
    finally { guard.current = false; setBusy(null); }
  }
  async function resend() {
    if (!allowEmail || signup || guard.current || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return;
    guard.current = true; setBusy("resend"); setNotice(null);
    try {
      const result = await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: customerAccessPath });
      setNotice(result.error ? "error" : "resendNotice");
    } catch { setNotice("error"); }
    finally { guard.current = false; setBusy(null); }
  }
  const Container = modal ? "div" : "main";
  const Heading = modal ? "h2" : "h1";
  return <Container className={modal ? styles.modalContent : styles.page} aria-labelledby={`${id}-heading`}>
    {!modal && <><Image className={styles.background} src="/images/captain-clean.jpg" alt="" fill sizes="100vw" priority />
    <div className={styles.shade} aria-hidden="true"/></>}
    <section className={styles.card}>
      <header className={styles.intro}>
        <Image className={styles.brand} src="/images/customer-whale.webp" alt="Royal Baltic" width={96} height={96} priority />
        <p className={styles.kicker}>{c.subtitle}</p>
        <Heading id={`${id}-heading`}>{signup ? c.signUp : c.signIn}</Heading>
      </header>
      <div role="group" aria-label={c.switchModes} className={styles.modes}>
        <button type="button" disabled={!!busy} aria-pressed={!signup} onClick={() => changeMode(false)}>{c.signIn}</button>
        <button type="button" disabled={!!busy} aria-pressed={signup} onClick={() => changeMode(true)}>{c.signUp}</button>
      </div>
      {preview && <p className={styles.preview} id={`${id}-preview`} role="status"><Info size={18} aria-hidden="true"/><span>{c.preview}</span></p>}
      <form className={styles.form} onSubmit={submit} method="post" action={customerAccessPath}
        aria-describedby={preview ? `${id}-preview` : undefined} aria-busy={!!busy} autoComplete={preview ? "off" : "on"}>
        <fieldset disabled={!allowEmail || !!busy}>
          {signup && <label className={styles.field}>
            <span>{c.name}</span><span className={styles.control}><UserRound size={19} aria-hidden="true"/>
              <input name="name" autoComplete="name" placeholder={c.name} required minLength={2} maxLength={160} /></span>
          </label>}
          <label className={styles.field}>
            <span>{c.email}</span><span className={styles.control}><Mail size={19} aria-hidden="true" />
              <input name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
                dir="ltr" placeholder={c.emailExample} maxLength={254} required
                value={email} onChange={(e) => setEmail(e.currentTarget.value)} />
            </span>
          </label>
          <div className={styles.field}>
            <label htmlFor={`${id}-password`}>{c.password}</label>
            <span className={styles.control}><LockKeyhole size={19} aria-hidden="true" />
              <input key={signup ? "signup" : "signin"} name="password" id={`${id}-password`} dir="ltr"
                type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"}
                placeholder="••••••••" minLength={signup ? 8 : undefined} maxLength={128} required
                aria-describedby={signup ? `${id}-hint` : undefined}/>
              <button type="button" className={styles.eye} aria-controls={`${id}-password`}
                aria-label={showPassword ? c.hide : c.show} onClick={() => setShowPassword(v => !v)}>
                {showPassword ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}
              </button>
            </span>
            {signup && <small id={`${id}-hint`}>{c.passwordHint}</small>}
          </div>
          <button type="submit" className={styles.primary}>{busy === "form" ? c.busy : signup ? c.signUp : c.signIn}</button>
        </fieldset>
        {!preview && !allowEmail && <p className={styles.subtle}>{c.emailUnavailable}</p>}
      </form>
      {!preview && !signup && allowEmail && <button className={styles.resend} type="button" disabled={!!busy || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)} onClick={() => void resend()}>{busy === "resend" ? c.busy : c.resend}</button>}
      {notice && <p role={notice === "error" || notice === "googleError" ? "alert" : "status"} className={notice === "error" || notice === "googleError" ? styles.error : styles.notice}>{c[notice]}</p>}
      <p className={styles.divider}>{c.or}</p>
      <button type="button" className={styles.google} disabled={!allowGoogle || !!busy}
        title={allowGoogle ? undefined : c.googleUnavailable} onClick={() => void google()}>
        <span className={styles.googleMark} aria-hidden="true">G</span>{busy === "google" ? c.busy : c.google}
      </button>
      {!preview && !allowGoogle && <p className={styles.subtle}>{c.googleUnavailable}</p>}
      <p className={styles.switch}>{signup ? c.haveAccount : c.newHere}{" "}
        <button type="button" disabled={!!busy} onClick={() => changeMode(!signup)}>{signup ? c.signIn : c.signUp}</button>
      </p>
      {signup && <p className={styles.review}><ShieldCheck size={17} aria-hidden="true" />{c.review}</p>}
      <footer className={styles.links}>
        <Link prefetch={false} href="/#catalog" onClick={onDismiss}>{c.back}</Link>
        <Link prefetch={false} href="/privacy" onClick={onDismiss}>{c.privacy}</Link>
        <a href="mailto:sale@royal-baltic.com">{c.help}</a>
      </footer>
    </section>
  </Container>;
}
