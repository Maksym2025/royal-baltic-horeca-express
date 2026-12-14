import { getSandboxInvoice } from "@/lib/server/payment-sandbox/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) { return getSandboxInvoice(request); }
