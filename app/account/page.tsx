import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { netlifyShowcase } from "@/lib/isolated-storefront";
import { currentHostedCustomer } from "@/lib/server/netlify-customer-auth";
import { HostedCustomerAccount } from "@/components/hosted-customer-account";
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
  if(netlifyShowcase() && candidate.mode === "connected") {
    const customer = await currentHostedCustomer(new Headers(await headers()));
    if (!customer) redirect("/account/access");
    return <HostedCustomerAccount customer={customer} />;
  }
  if(candidate.mode === "preview") return <CustomerAccess preview emailEnabled={false} googleEnabled={false} />;
  return (
    <LiveCommerce customerAccess={candidate.mode === "connected" ? {emailEnabled:candidate.email, googleEnabled:candidate.google} : undefined} initialView={view === "orders" ? "orders" : "account"}
      googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)}
      authCallback={view === "orders" ? "/account?view=orders" : "/account"} />
  );
}
