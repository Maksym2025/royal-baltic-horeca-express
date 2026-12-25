"use client";
import Link from "next/link";
import Image from "next/image";
import { Camera, Send, UsersRound, Play, MessageCircle, Clock3 } from 'lucide-react';
import { useI18n } from "./i18n-provider";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { legalCopy, legalRoutes } from "@/lib/i18n/legal";
import { designCopy } from "./design-copy";
import { storeAdminLogin } from "@/lib/store-admin-policy";
import { footerCopy } from '@/lib/i18n/contact-footer';
import { socialChannels } from '@/lib/contact-footer';
import { SubscribeDemoForm } from './contact-footer-forms';
import styles from './contact-footer.module.css';

const storeAdminLabel = { fr: "Accès Root Admin", en: "Root Admin access", de: "Root-Admin-Zugang", ru: "Вход Root Admin", ar: "دخول المدير الرئيسي" };
const icons = { instagram: Camera, telegram: Send, facebook: UsersRound, youtube: Play, whatsapp: MessageCircle };
export function MarketFooter({ showcaseOnly = false, storeAdminAvailable = false }: { showcaseOnly?: boolean; storeAdminAvailable?: boolean }) {
  const { t, locale } = useI18n();
  const c = footerCopy(locale);
  const legal = legalCopy[locale === 'ar' ? 'en' : locale];
  return <footer className={`market-footer ${styles.footer}`}>
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 85C240 0 400 0 720 65S1200 135 1440 45V120H0Z" fill="currentColor"/></svg>
    <div className={`rb-footer-columns ${styles.footerColumns}`}>
      <section className={styles.footerBrand} aria-label={c.follow}>
        <Image className={styles.brandArt} src="/images/footer-vessel.jpg" alt="Royal Baltic & Co OÜ" width={300} height={300}/>
        <h3>{c.follow}</h3>
        <nav className={styles.socials} aria-label={c.socials}>
          {socialChannels.map(channel => {
            const Icon = icons[channel.key];
            return channel.href
              ? <a key={channel.key} href={channel.href} target="_blank" rel="noopener noreferrer"><Icon size={17} aria-hidden="true" />{channel.name}</a>
              : <span key={channel.key} aria-label={`${channel.name} — ${c.pending}`}><Icon size={17} aria-hidden="true" /><span>{channel.name}<small>{c.pending}</small></span></span>;
          })}
        </nav>
      </section>
      <section className={styles.footerHours} aria-label={c.hours}>
        <Clock3 size={28} className={styles.hoursIcon} aria-hidden="true" />
        <h3>{c.hours}</h3>
        <p className={styles.hoursLine}>{c.weekdays}<strong dir="ltr">09:00–18:00</strong></p>
        <SubscribeDemoForm />
      </section>
      <section className={styles.footerSub} aria-label={c.information}>
        <h2 className={styles.brandTitle}>HoReCa Express<small>Royal Baltic Trade</small></h2>
        <p>{designCopy[locale].intro}</p>
        <nav className={styles.footerNavigation} aria-label={c.information}>
          {!showcaseOnly && <Link href="/recipes">{c.recipes}</Link>}
          <Link href={showcaseOnly ? "/#catalog" : "/live"}>{t("catalog")}</Link>
          {!showcaseOnly && <><Link href="/account">{t("account")}</Link><Link href="/admin/login">{t("admin")}</Link></>}
          {storeAdminAvailable && <Link href={storeAdminLogin} prefetch={false}>{storeAdminLabel[locale]}</Link>}
          <a href="mailto:sale@royal-baltic.com">sale@royal-baltic.com</a>
        </nav>
      </section>
    </div>
    <div className={styles.footerBottom}>
      <nav className="rb-footer-legal" aria-label={legal.navigation}>{legalRoutes.map(([name, path]) => <Link href={path} key={path}>{legal.links[name]}</Link>)}<CookieSettingsButton /></nav>
      <p>{c.copyright}</p>
    </div>
  </footer>;
}
