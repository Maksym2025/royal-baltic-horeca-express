"use client";
import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { signIn, signUp } from "@/lib/auth-client";
import { useI18n } from "./i18n-provider";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { accountAccessCopy } from "./account-access-copy";
import "./account-access.css";

const companyFields = {
  name: { label:"companyName", type:"text", autoComplete:"organization", minLength:2, maxLength:160 },
  email: { label:"email", type:"email", autoComplete:"email", maxLength:254 },
  phone: { label:"phone", type:"tel", autoComplete:"tel", maxLength:60 },
  address: { label:"address", type:"text", autoComplete:"street-address", minLength:5, maxLength:300 },
  vatNumber: { label:"vatNumber", type:"text", autoComplete:"off", maxLength:40 },
} as const;

export function AuthFlow({
  onReady,
  companyMode = false,
  googleEnabled = false,
  callbackURL = "/account",
}: {
  onReady?: () => void;
  companyMode?: boolean;
  googleEnabled?: boolean;
  callbackURL?: "/account" | "/account?view=orders" | "/checkout";
}) {
  const { t, locale } = useI18n();
  const c = accountAccessCopy[locale];
  const id = useId();
  const inFlight = useRef(false);
  const [signup, setSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"form"|"google"|null>(null);
  const [error, setError] = useState<"companyError"|"signInError"|"signUpError"|"googleError"|null>(null);
  const [email, setEmail] = useState("");
  const heading = companyMode ? t("registerCompany") : signup ? c.signUp : c.signIn;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy("form");
    setError(null);
    const data = new FormData(e.currentTarget);
    try {
      if (companyMode) {
        const response = await fetch("/api/company", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(data)),
        });
        if (!response.ok) throw new Error();
      } else {
        const credentials = { email: String(data.get("email")), password: String(data.get("password")) };
        const result = signup
          ? await signUp.email({ ...credentials, name: String(data.get("name")) })
          : await signIn.email(credentials);
        if (result.error) throw new Error();
      }
      onReady?.();
    } catch {
      setError(companyMode ? "companyError" : signup ? "signUpError" : "signInError");
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  async function google() {
    if (!googleEnabled || companyMode || inFlight.current) return;
    inFlight.current = true;
    setBusy("google");
    setError(null);
    try {
      const result = await signIn.social({ provider: "google", callbackURL });
      if (result.error) throw new Error();
    } catch {
      setError("googleError");
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  function switchMode(next: boolean) {
    setSignup(next);
    setError(null);
    setShowPassword(false);
  }

  return (
    <main className="rb-access" aria-labelledby={`${id}-heading`}>
      <section className="rb-access-card">
        <header className="rb-access-intro">
          <span className="rb-access-kicker"><ShieldCheck size={16} aria-hidden="true"/>{c.label}</span>
          <h1 id={`${id}-heading`}>{heading}</h1>
          <p>{companyMode ? c.company : signup ? c.start : c.welcome}</p>
        </header>
        {!companyMode && <>
          <div className="rb-access-modes" role="group" aria-label={c.modes}>
            <button type="button" disabled={!!busy} aria-pressed={!signup} onClick={() => switchMode(false)}>{c.signIn}</button>
            <button type="button" disabled={!!busy} aria-pressed={signup} onClick={() => switchMode(true)}>{c.signUp}</button>
          </div>
          {googleEnabled && <>
            <button type="button" className="rb-access-google" disabled={!!busy} onClick={() => void google()}>
              <span aria-hidden="true">G</span>{busy === "google" ? t("sending") : c.google}
            </button>
            <p className="rb-access-divider">{c.or}</p>
          </>}
        </>}
        <form className="rb-access-form" onSubmit={submit} aria-busy={!!busy} autoComplete="on">
          {companyMode ? (
            <div className="rb-access-company-fields">
              {(Object.keys(companyFields) as (keyof typeof companyFields)[]).map((key) => {
                const { label, ...input }=companyFields[key];
                return <label key={key} className={key === "address" ? "rb-access-full" : undefined}>
                  <span>{t(label)}{key === "phone" && <small> · {c.optional}</small>}</span>
                  <input {...input} name={key} required={key !== "phone"}/>
                </label>;
              })}
            </div>
          ) : (
            <div className="rb-access-fields" key={signup ? "signup" : "signin"}>
              {signup && <label><span>{t("name")}</span><input name="name" autoComplete="name" required maxLength={160}/></label>}
              <label><span>{t("email")}</span><input name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} value={email} onChange={(e) => setEmail(e.currentTarget.value)}/></label>
              <div className="rb-access-password">
                <label htmlFor={`${id}-password`}>{t("password")}</label>
                <div className="rb-access-password-field">
                  <input id={`${id}-password`} name="password" type={showPassword ? "text" : "password"}
                    autoComplete={signup ? "new-password" : "current-password"}
                    aria-describedby={signup ? `${id}-hint` : undefined}
                    minLength={signup ? 8 : undefined} maxLength={128} required/>
                  <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? c.hide : c.show} aria-controls={`${id}-password`}>
                    {showPassword ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}
                  </button>
                </div>
                {signup && <small id={`${id}-hint`}>{t("passwordHint")}</small>}
              </div>
            </div>
          )}
          {error && <p role="alert" className="rb-access-error">{c[error]}</p>}
          <button type="submit" className="rb-access-primary" disabled={!!busy}>
            {busy === "form" ? t("sending") : companyMode ? t("submitCompany") : signup ? t("signUp") : c.signIn}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
        <aside className="rb-access-review">
          <ShieldCheck size={19} aria-hidden="true"/>
          <p>{c.review}</p>
        </aside>
        <div className="rb-access-links">
          <Link href="/live">{c.back}</Link>
          <a href="mailto:sale@royal-baltic.com">{c.help}</a>
        </div>
      </section>
    </main>
  );
}
