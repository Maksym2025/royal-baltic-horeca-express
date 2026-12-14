import { NextResponse, type NextRequest } from "next/server";
import { allowedPaymentSandboxRequest, paymentSandboxBranchContext, paymentSandboxEnabled, paymentSandboxPath } from "./lib/payment-sandbox-gate";
import { storeAdminAllowed, storeAdminCatalogSource, storeAdminEnabled } from "./lib/store-admin-policy";
import { isolatedShowcase, isolatedStorefrontRoute } from "./lib/isolated-storefront";

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const sandboxBranch = paymentSandboxBranchContext();
  const sandboxPath = paymentSandboxPath(path);
  if (sandboxPath && paymentSandboxEnabled() && allowedPaymentSandboxRequest(path, request.method)) {
    return NextResponse.next();
  }
  if (!sandboxBranch && !sandboxPath && !isolatedShowcase(storeAdminCatalogSource(), process.env.VERCEL_ENV)) {
    return NextResponse.next();
  }
  if (!sandboxBranch && !sandboxPath && storeAdminEnabled() && storeAdminAllowed(path, request.method)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    // Keep a same-origin Origin header for native Next form submissions.
    response.headers.set("Referrer-Policy", "same-origin");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  const ordinaryCatalog = path === "/" || path === "/api/catalog" || path === "/live" || path.startsWith("/products/");
  const result = sandboxPath || (sandboxBranch && ordinaryCatalog)
    ? "closed"
    : isolatedStorefrontRoute(path, request.method);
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
