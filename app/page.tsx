import {rehearsal} from "@/lib/rehearsal";
import {sample} from "@/lib/server/rehearsal-catalog";
import {ExpressShop} from "@/components/express/shop";
import { LandingHero } from "@/components/landing-hero";
export default function HomePage() {
  if(rehearsal()) return <ExpressShop offers={sample} view="home" />;
  return <LandingHero showcase />;
}
