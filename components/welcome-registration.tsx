"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { CustomerAccess } from "./customer-access";
import { customerAccessCopy } from "./customer-access-copy";
import { useI18n } from "./i18n-provider";
import styles from "./customer-access.module.css";

const shownKey = "rb-welcome-registration-v1";
let shownInDocument = false;
const closeLabels = {
  fr: "Fermer", en: "Close", de: "Schließen", ru: "Закрыть", ar: "إغلاق",
} as const;

/** Only the first homepage visit in a tab; closing never restricts the catalog. */
export function WelcomeRegistration({preview=true,emailEnabled=false,googleEnabled=false}: {preview?: boolean;emailEnabled?: boolean;googleEnabled?: boolean}) {
  const { locale } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node || shownInDocument) return;
    try { if (sessionStorage.getItem(shownKey)) return; } catch { /* Optional, no tracking. */ }
    if (document.querySelector("dialog[open]") || typeof node.showModal !== "function") return;
    node.showModal();
    shownInDocument = true;
    try { sessionStorage.setItem(shownKey, "1"); } catch { /* Allow browsing without storage. */ }
  }, []);
  const close = () => dialog.current?.close();
  return <dialog data-welcome-registration ref={dialog} className={styles.welcomeDialog} aria-label={customerAccessCopy[locale].title}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
    }}>
    <button type="button" className={styles.welcomeClose} aria-label={closeLabels[locale]} onClick={close}><X size={21} aria-hidden="true" /></button>
    <CustomerAccess modal initialSignup preview={preview} emailEnabled={emailEnabled} googleEnabled={googleEnabled} onDismiss={close} />
  </dialog>;
}
