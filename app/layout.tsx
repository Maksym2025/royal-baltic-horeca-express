import { rehearsal, shoppingPreview } from "@/lib/rehearsal";
import {displayOffers, netlifyPublicMerchandising} from "@/lib/server/preview-offers";
import {ExpressHeader} from "@/components/express/shop";
import { cookies } from "next/headers";
import { I18nProvider } from "@/components/i18n-provider";
import { MarketFooter } from "@/components/market-footer";
import { projectAssistantCards } from "@/lib/support/catalog-projection";
import { SupportChat } from "@/components/support-chat";
import { AppHeader } from "@/components/app-header";
import { storeAdminCatalogSource, storeAdminEnabled } from "@/lib/store-admin-policy";
import { isolatedShowcase, netlifyShowcase } from "@/lib/isolated-storefront";
import { customerAccessPolicy } from "@/lib/customer-access-policy";
import { customerAccessPath } from "@/lib/customer-access-contract";
import { isLocale } from "@/lib/i18n/dictionaries";
import { siteTitle, pwaName, siteDescription, openGraphLocale } from "@/lib/site-brand";
import { PrivacyProvider } from "@/components/privacy/privacy-provider";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./procurement.css";
import "./design-fonts.css";
import "./market.css";
import "./privacy-consent.css";
import "./catalog-front.css";
async function storefrontLocale() {
  const value = (await cookies()).get("rb_locale")?.value;
  return isLocale(value) ? value : "fr";
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await storefrontLocale();
  const description = siteDescription[locale];
  return {
    title: { default: siteTitle, template: `%s | ${siteTitle}` },
    description,
    applicationName: pwaName,
    manifest: "/manifest.json",
    icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
    appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: pwaName },
    openGraph: { type: "website", siteName: siteTitle, title: siteTitle, description, locale: openGraphLocale[locale] },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#12394a",
  viewportFit: "cover",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await storefrontLocale();
  const showcaseOnly = rehearsal() || isolatedShowcase(storeAdminCatalogSource(), process.env.VERCEL_ENV);
  const supportEnabled = process.env.HORECA_SUPPORT_CHAT_ENABLED !== "0"
    && (!showcaseOnly || process.env.HORECA_PUBLIC_FAQ_ENABLED === "1");
  const isRehearsal = rehearsal();
  const isNetlify = netlifyShowcase();
  const customerAccessHref = customerAccessPolicy().mode !== "closed" ? customerAccessPath : undefined;
  const assistantCatalog = supportEnabled && process.env.HORECA_SUPPORT_CATALOG_ENABLED === "1" && (isRehearsal || isNetlify)
    ? { cards: projectAssistantCards(await displayOffers(), isNetlify ? await netlifyPublicMerchandising() : null, isRehearsal), asOf: new Date().toISOString(), rehearsal: isRehearsal }
    : undefined;
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body>
        <I18nProvider initialLocale={locale}>
          <PrivacyProvider>
            {(rehearsal() || netlifyShowcase() || shoppingPreview()) ? <ExpressHeader offers={await displayOffers()} readOnlyDemo={netlifyShowcase()} customerAccessHref={customerAccessHref} /> : <AppHeader showcaseOnly={showcaseOnly} customerAccessHref={customerAccessHref} />}
            {shoppingPreview() && <p role="status">Preview · Catalogue de démonstration. Aucune commande ne sera transmise.</p>}
            {children}
            <MarketFooter showcaseOnly={showcaseOnly} storeAdminAvailable={storeAdminEnabled()} />
            {(rehearsal() || supportEnabled) && <SupportChat catalog={assistantCatalog} readOnly={showcaseOnly} consultEnabled={!showcaseOnly && process.env.HORECA_CONSULT_ENABLED === "1"}/>}
          </PrivacyProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

