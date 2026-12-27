"use client";
import {useState} from "react";
import Link from "next/link";
import {signOut} from "@/lib/auth-client";
import {useI18n} from "./i18n-provider";
import styles from "./customer-access.module.css";

const notes = {
  fr:"Votre compte est actif. Les commandes en ligne ne sont pas encore ouvertes.",
  en:"Your account is active. Online ordering is not open yet.",
  de:"Ihr Konto ist aktiv. Online-Bestellungen sind noch nicht verfügbar.",
  ru:"Ваш аккаунт активен. Онлайн-заказы пока недоступны.",
  ar:"حسابك نشط. الطلبات عبر الإنترنت ليست متاحة بعد.",
};
export function HostedCustomerAccount({customer}:{customer:{name:string,email:string}}) {
  const {locale,t}=useI18n(); const [busy,setBusy]=useState(false);
  return <main className={styles.page}><section className={styles.card}>
    <h1>{customer.name}</h1><p dir="auto">{customer.email}</p><p>{notes[locale]}</p>
    <button className={styles.primary} type="button" disabled={busy} onClick={async()=>{
      setBusy(true);try {const result=await signOut();if(!result.error)window.location.assign("/account/access");}finally{setBusy(false);}
    }}>{t("signOut")}</button>
    <Link href="/#catalog">{t("catalog")}</Link>
  </section></main>;
}
