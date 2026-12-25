import { netlifyShowcase } from "@/lib/isolated-storefront";
import {rehearsal} from "@/lib/rehearsal";
import {displayOffers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { MarketContact } from "@/components/market-contact";
import { WelcomeRegistration } from "@/components/welcome-registration";
import { customerAccessPolicy } from "@/lib/customer-access-policy";
import { LandingHero } from "@/components/landing-hero";
export default async function HomePage() {
  if(rehearsal() || netlifyShowcase()) return <><ExpressShop offers={await displayOffers()} readOnlyDemo={netlifyShowcase()} view="home" /><MarketContact />{netlifyShowcase() && customerAccessPolicy().mode === "preview" && <WelcomeRegistration />}</>;
  return <><LandingHero showcase /><MarketContact /></>;
}
