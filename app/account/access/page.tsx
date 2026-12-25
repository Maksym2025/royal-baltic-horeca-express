import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CustomerAccess } from "@/components/customer-access";
import { customerAccessPolicy } from "@/lib/customer-access-policy";

export const metadata: Metadata = {
  title: "Customer account",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function CustomerAccessPage({ searchParams }: {searchParams: Promise<{error?: string}>}) {
  const policy = customerAccessPolicy();
  if (policy.mode === "closed") notFound();
  const query = await searchParams;
  return <CustomerAccess preview={policy.mode !== "connected"} emailEnabled={policy.email}
    googleEnabled={policy.google} oauthError={policy.mode === "connected" && !!query.error}/>;
}
