import { NextResponse, type NextRequest } from "next/server";
import { paymentSandboxBranchContext, paymentSandboxEnabled, paymentSandboxPath, allowedPaymentSandboxRequest } from "./lib/payment-sandbox-gate";
import { isolatedShowcase, isolatedStorefrontRoute } from "./lib/isolated-storefront";

export function proxy(request: NextRequest) {
  const sandboxBranch = paymentSandboxBranchContext();
  const path = request.nextUrl.pathname;
  if (paymentSandboxPath(path) && paymentSandboxEnabled() && allowedPaymentSandboxRequest(path, request.method)) return NextResponse.next();
  if (!sandboxBranch && !paymentSandboxPath(path) && !isolatedShowcase(process.env.HORECA_PUBLIC_CATALOG_SOURCE, process.env.VERCEL_ENV)) return NextResponse.next();
  const result = sandboxBranch && (path === "/api/catalog" || path === "/" || path === "/live" || path.startsWith("/products/"))
    ? "closed" : isolatedStorefrontRoute(path, request.method);
  if (result === "allow") return NextResponse.next();
  const headers = { "Cache-Control": "no-store" };
  if (result === "anonymous") return NextResponse.json(null, { headers });
  if (result === "catalog-redirect") {
    const target = new URL("/", request.url);
    target.hash = "catalog";
    return NextResponse.redirect(target, { status: 307, headers });
  }
  if (request.nextUrl.pathname === "/api" || request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "STOREFRONT_NOT_OPEN" }, { status: 503, headers });
  }
  return new NextResponse("HoReCa Express — Boutique non ouverte / Store not open.", {
    status: 503, headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
  });
}
