"use client";
import Link from "next/link";
import Image from "next/image";
import {useI18n} from "./i18n-provider";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { legalCopy, legalRoutes } from "@/lib/i18n/legal";
import {designCopy} from "./design-copy";
import { storeAdminLogin } from "@/lib/store-admin-policy";
const storeAdminLabel = { fr: "Accès Root Admin", en: "Root Admin access", de: "Root-Admin-Zugang", ru: "Вход Root Admin", ar: "دخول المدير الرئيسي" };
export function MarketFooter({showcaseOnly=false,storeAdminAvailable=false}:{showcaseOnly?:boolean;storeAdminAvailable?:boolean}){const {t,locale}=useI18n();const c=designCopy[locale];const legal=legalCopy[locale === "ar" ? "en" : locale];return (      <footer className="market-footer">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 85C240 0 400 0 720 65S1200 135 1440 45V120H0Z" fill="currentColor"/></svg>
        <div className="rb-footer-columns"><Image className="rb-footer-art" src="/images/footer-vessel.jpg" alt="Royal Baltic & Co OÜ" width={500} height={500}/><div className="rb-footer-text"><h2>HoReCa Express<small>Royal Baltic Trade</small></h2><p>{c.intro}</p><nav>{!showcaseOnly && <Link href="/recipes">{locale==='ru'?'Рецепты':locale==='de'?'Rezepte':locale==='fr'?'Recettes':'Recipes'}</Link>}<Link href={showcaseOnly ? "/#catalog" : "/live"}>{t("catalog")}</Link>{!showcaseOnly && <><Link href="/account">{t("account")}</Link><Link href="/admin/login">{t("admin")}</Link></>}{storeAdminAvailable && <Link href={storeAdminLogin} prefetch={false}>{storeAdminLabel[locale]}</Link>}<a href="mailto:sale@royal-baltic.com">sale@royal-baltic.com</a></nav><nav className="rb-footer-legal" aria-label={legal.navigation}>{legalRoutes.map(([name, path]) => <Link href={path} key={path}>{legal.links[name]}</Link>)}<CookieSettingsButton /></nav><p>Royal Baltic &amp;Co OÜ · 09:00–18:00</p></div></div>
      </footer>);}


