import { rehearsal, shoppingPreview } from "./lib/rehearsal";
import { customerPreviewRoute, hostedCustomerRoute } from "./lib/customer-access-policy";
import { NextResponse, type NextRequest } from "next/server";
import { storeAdminAllowed, storeAdminCatalogSource, storeAdminEnabled, storeAdminRecoveryAllowed } from "./lib/store-admin-policy";
import { isolatedShowcase, isolatedStorefrontRoute, netlifyShowcase } from "./lib/isolated-storefront";

export function proxy(request: NextRequest) {
  if (shoppingPreview()) {
    const path = request.nextUrl.pathname;
    const readable = ["GET", "HEAD"].includes(request.method);
    const allowed = ["/cart", "/checkout"].includes(path) || isolatedStorefrontRoute(path, request.method) === "allow";
    const response = readable && allowed && !path.startsWith("/api/")
      ? NextResponse.next() : new NextResponse(null, { status: 404 });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  // Exact canonical customer-only route admission; Node handlers separately verify runtime identity.
  if (hostedCustomerRoute(request.nextUrl.pathname, request.method, request.nextUrl.origin)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  // A separate read-only candidate page, not another commerce/auth route.
  if (customerPreviewRoute(request.nextUrl.pathname, request.method)) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (rehearsal()) {
    const path = request.nextUrl.pathname;
    const read = ["GET", "HEAD"].includes(request.method);
    if (read && path === "/live")
      return NextResponse.redirect(new URL("/#catalog", request.url));
    if (
      (path === "/admin/store/preview" && (read || request.method === "POST")) ||
      (storeAdminEnabled() && storeAdminAllowed(path, request.method)) ||
      (read &&
        [
          "/account",
          "/cart",
          "/checkout",
          "/privacy/request",
          "/recipes/salmon-0.webp",
        ].includes(path)) ||
      (path === "/api/rehearsal" && request.method === "POST") ||
      (path !== "/api/catalog" &&
        isolatedStorefrontRoute(path, request.method) === "allow")
    ) {
      const response = NextResponse.next();
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    return NextResponse.json(null, { status: 404 });
  }
  if (!isolatedShowcase(storeAdminCatalogSource(), process.env.VERCEL_ENV)) return NextResponse.next();
  if (storeAdminRecoveryAllowed(request.nextUrl.pathname, request.method) || ((netlifyShowcase() || storeAdminEnabled()) && storeAdminAllowed(request.nextUrl.pathname, request.method))) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    // Keep a same-origin Origin header for native Next form submissions.
    response.headers.set("Referrer-Policy", "same-origin");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  const result = isolatedStorefrontRoute(request.nextUrl.pathname, request.method, netlifyShowcase());
  if (result === "allow") {
    const response = NextResponse.next();
    if (netlifyShowcase()) response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (netlifyShowcase()) headers["X-Robots-Tag"] = "noindex, nofollow";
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
