import { cookies } from "next/headers";
import { netlifyShowcase } from "@/lib/isolated-storefront";
import { rehearsal, shoppingPreview } from "@/lib/rehearsal";
import {displayOffers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { MarketContact } from "@/components/market-contact";
import { WelcomeRegistration } from "@/components/welcome-registration";
import { customerAccessPolicy } from "@/lib/customer-access-policy";
import { LandingHero } from "@/components/landing-hero";
export default async function HomePage() {
  const customer = customerAccessPolicy();
  const hasCustomerCookie = (await cookies()).getAll().some(cookie => /^(?:__Secure-)?rb-horeca-customer\.session_token$/.test(cookie.name));
  if(rehearsal() || netlifyShowcase() || shoppingPreview()) return <><ExpressShop offers={await displayOffers()} readOnlyDemo={netlifyShowcase()} view="home" /><MarketContact />{netlifyShowcase() && customer.mode !== "closed" && !hasCustomerCookie && <WelcomeRegistration preview={customer.mode!=="connected"} emailEnabled={customer.email} googleEnabled={customer.google}/>}</>;
  return <><LandingHero showcase /><MarketContact /></>;
}
