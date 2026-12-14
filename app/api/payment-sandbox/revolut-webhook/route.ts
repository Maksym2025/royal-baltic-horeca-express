import { revolutSandboxWebhook } from "@/lib/server/payment-sandbox/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return revolutSandboxWebhook(request); }
