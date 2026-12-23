import { netlifyShowcase } from "@/lib/isolated-storefront";
import {rehearsal} from "@/lib/rehearsal";
import {displayOffers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { LandingHero } from "@/components/landing-hero";
export default async function HomePage() {
  if(rehearsal() || netlifyShowcase()) return <ExpressShop offers={await displayOffers()} readOnlyDemo={netlifyShowcase()} view="home" />;
  return <LandingHero showcase />;
}
