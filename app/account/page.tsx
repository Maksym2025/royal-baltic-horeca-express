import {rehearsal} from "@/lib/rehearsal";
import {offers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { LiveCommerce } from "@/components/live-commerce";
import { customerAccessPolicy } from "@/lib/customer-access-policy";
import { CustomerAccess } from "@/components/customer-access";
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  if(rehearsal()) return <ExpressShop offers={await offers()} view="account" />;
  const candidate = customerAccessPolicy();
  if(candidate.mode === "preview") return <CustomerAccess preview emailEnabled={false} googleEnabled={false} />;
  return (
    <LiveCommerce customerAccess={candidate.mode === "connected" ? {emailEnabled:candidate.email, googleEnabled:candidate.google} : undefined} initialView={view === "orders" ? "orders" : "account"}
      googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)}
      authCallback={view === "orders" ? "/account?view=orders" : "/account"} />
  );
}
