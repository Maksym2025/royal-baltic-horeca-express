import {rehearsal} from "@/lib/rehearsal";
import {sample} from "@/lib/server/rehearsal-catalog";
import {ExpressShop} from "@/components/express/shop";
import { LiveCommerce } from "@/components/live-commerce";
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  if(rehearsal()) return <ExpressShop offers={sample} view="account" />;
  return (
    <LiveCommerce initialView={view === "orders" ? "orders" : "account"}
      googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)}
      authCallback={view === "orders" ? "/account?view=orders" : "/account"} />
  );
}
