"use client";
import Link from "next/link";
import Image from "next/image";
import { Camera, Send, SquarePlay, MessageCircle } from 'lucide-react';
import { useI18n } from "./i18n-provider";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { legalCopy, legalRoutes } from "@/lib/i18n/legal";
import { storeAdminLogin } from "@/lib/store-admin-policy";
import { footerCopy } from '@/lib/i18n/contact-footer';
import { socialChannels } from '@/lib/contact-footer';
import { SubscribeDemoForm } from './contact-footer-forms';
import styles from './contact-footer.module.css';

const storeAdminLabel = { fr: "Accès Root Admin", en: "Root Admin access", de: "Root-Admin-Zugang", ru: "Вход Root Admin", ar: "دخول المدير الرئيسي" };
const icons = { instagram: Camera, telegram: Send, youtube: SquarePlay, whatsapp: MessageCircle };
const weekdays = ['mon','tue','wed','thu','fri'] as const;
export function MarketFooter({ showcaseOnly = false, storeAdminAvailable = false }: { showcaseOnly?: boolean; storeAdminAvailable?: boolean }) {
  const { t, locale } = useI18n();
  const c = footerCopy(locale);
  const legal = legalCopy[locale === 'ar' ? 'en' : locale];
  return <footer className={`market-footer ${styles.footer}`}>
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 85C240 0 400 0 720 65S1200 135 1440 45V120H0Z" fill="currentColor"/></svg>
    <div className={`rb-footer-columns ${styles.footerColumns}`}>
      <section className={styles.footerBrand} aria-label={c.follow}>
        <Image className={styles.brandArt} src="/images/footer-vessel.jpg" alt="Royal Baltic & Co OÜ" width={190} height={190}/>
        <h3>{c.follow}</h3>
        <nav className={styles.socials} aria-label={c.socials}>
          {socialChannels.map(channel => {
            const Icon = channel.key === 'facebook' ? null : icons[channel.key];
            const glyph = Icon ? <Icon size={21} strokeWidth={2} aria-hidden="true" /> : <span className={styles.facebookMark} aria-hidden="true">f</span>;
            return channel.href
              ? <a key={channel.key} href={channel.href} title={channel.name} aria-label={channel.name} target="_blank" rel="noopener noreferrer">{glyph}</a>
              : <span key={channel.key} aria-label={`${channel.name} — ${c.pending}`} title={`${channel.name} — ${c.pending}`}>{glyph}</span>;
          })}
        </nav>
      </section>
      <section className={styles.footerHours} aria-label={c.hours}>
        <h3>{c.hours}</h3>
        <dl>{weekdays.map(day => <div key={day}><dt>{c[day]}</dt><dd dir="ltr">09:00–18:00</dd></div>)}</dl>
      </section>
      <section className={styles.footerSub} aria-label={c.information}>
        <SubscribeDemoForm />
        <nav className={styles.footerNavigation} aria-label={c.information}>
          {!showcaseOnly && <Link href="/recipes">{c.recipes}</Link>}
          <Link href={showcaseOnly ? "/#catalog" : "/live"}>{t("catalog")}</Link>
          {!showcaseOnly && <><Link href="/account">{t("account")}</Link><Link href="/admin/login">{t("admin")}</Link></>}
          {storeAdminAvailable && <Link href={storeAdminLogin} prefetch={false}>{storeAdminLabel[locale]}</Link>}
          <a href="mailto:sale@royal-baltic.com">sale@royal-baltic.com</a>
          <a href="mailto:b2b@royal-baltic.eu">b2b@royal-baltic.eu</a>
        </nav>
      </section>
    </div>
    <div className={styles.footerBottom}>
      <nav className="rb-footer-legal" aria-label={legal.navigation}>{legalRoutes.map(([name, path]) => <Link href={path} key={path}>{legal.links[name]}</Link>)}<CookieSettingsButton /></nav>
      <p>{c.copyright}</p>
    </div>
  </footer>;
}
