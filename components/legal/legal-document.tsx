"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { legalCopy, legalRoutes, type LegalDocumentKind } from "@/lib/i18n/legal";
import styles from "./legal-document.module.css";

const company = {
  name: "Royal Baltic &Co OÜ",
  registryCode: "17595055",
  address: "V. Reimani tn 7a-8, 10124 Tallinn",
  email: "info@royal-baltic.eu",
  tel: "+372 55570029",
  host: "Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723",
} as const;

export function LegalDocument({ kind }: { kind: LegalDocumentKind }) {
  const { locale } = useI18n();
  const lang = locale === "ar" ? "en" : locale;
  const copy = legalCopy[lang];
  const page = copy.pages[kind];

  return (
    <main className={`rb-main ${styles.main}`} lang={lang} dir="ltr">
      <header className={styles.header}>
        <p className="rb-eyebrow">HoReCa Express · Royal Baltic Trade</p>
        <h1>{page.title}</h1>
        <nav className={styles.nav} aria-label={copy.navigation}>
          {legalRoutes.map(([key, href]) => (
            <Link key={href} href={href} aria-current={key === kind ? "page" : undefined}>
              {copy.links[key]}
            </Link>
          ))}
        </nav>
      </header>
      <article className={styles.paper}>
        {page.sections.map(([title, ...paragraphs], index) => (
          <section className={`rb-panel ${styles.section}`} key={title}>
            <h2>{title}</h2>
            {kind === "legal" && index === 0 && (
              <address>
                <strong>{company.name}</strong><br />
                {copy.registry}: {company.registryCode}<br />
                {company.address}, {copy.estonia}<br />
                <a href={`mailto:${company.email}`}>{company.email}</a><br />
                <a href="tel:+37255570029">{company.tel}</a>
              </address>
            )}
            {kind === "legal" && index === 1 && (
              <address>
                {company.host}, {copy.usa}<br />
                <a href="https://vercel.com/help">vercel.com/help</a>
              </address>
            )}
            {kind === "privacy" && index === 0 && (
              <address>
                <strong>{company.name}</strong><br />
                {copy.registry}: {company.registryCode}<br />
                {company.address}, {copy.estonia}<br />
                <a href={`mailto:${company.email}`}>{company.email}</a>
              </address>
            )}
            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {kind === "privacy" && index === page.sections.length - 1 && (
              <ul>
                <li><Link href="/privacy/request">{copy.links.request}</Link></li>
                <li><a href={`mailto:${company.email}`}>{company.email}</a></li>
                <li><a href="https://www.aki.ee/en">Andmekaitse Inspektsioon</a></li>
              </ul>
            )}
            {kind === "cookies" && index === 1 && (
              <dl className={styles.storage}>
                {copy.storage.map(([name, text]) => <div key={name}><dt><code>{name}</code></dt><dd>{text}</dd></div>)}
              </dl>
            )}
            {kind === "cookies" && index === page.sections.length - 1 && (
              <CookieSettingsButton />
            )}
          </section>
        ))}
      </article>
    </main>
  );
}
