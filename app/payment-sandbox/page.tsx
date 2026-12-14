import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaymentSandbox } from "@/components/payment-sandbox";
import { paymentSandboxEnabled } from "@/lib/payment-sandbox-gate";
import "./payment-sandbox.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Stripe Sandbox",
  robots: { index: false, follow: false },
};

type Query = Record<string, string | string[] | undefined>;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export default async function PaymentSandboxPage({ searchParams }: { searchParams: Promise<Query> }) {
  if (!paymentSandboxEnabled()) notFound();
  const query = await searchParams;
  const attempt = typeof query.attempt === "string" && uuid.test(query.attempt) ? query.attempt : null;
  const returned = query.return === "cancel" || query.return === "success" ? query.return : null;
  return <PaymentSandbox attempt={attempt} returned={returned} />;
}
