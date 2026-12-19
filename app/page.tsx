import {rehearsal} from "@/lib/rehearsal";
import {offers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { LandingHero } from "@/components/landing-hero";
export default async function HomePage() {
  if(rehearsal()) return <ExpressShop offers={await offers()} view="home" />;
  return <LandingHero showcase />;
}
