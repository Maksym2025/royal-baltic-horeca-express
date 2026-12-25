/** Customer-only candidate. Never reuse the Root Admin's Supabase auth or environment. */
import { customerAccessPath } from "./customer-access-contract";
const emailPattern = /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/;
export const isCustomerEmail = (value: string) => value.length <= 254 && emailPattern.test(value);
const dnsName = /^(?=.{1,253}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
export type CustomerAccessEnvironment = Record<string,string|undefined>;
type Env = CustomerAccessEnvironment;

export function customerPreviewBoundary(env: Env) {
  return (env === process.env && process.env.HORECA_NETLIFY_SHOWCASE === "1") || env.NETLIFY === "true" || env.HORECA_NETLIFY_SHOWCASE === "1"
    || env.VERCEL_ENV === "production" || env.HORECA_PUBLIC_CATALOG_SOURCE === "projection"
    || (env.VERCEL_ENV === "preview" && ["feature/horeca-store-admin-supabase", "codex/hero-glass-catalog", "feature/horeca-admin-tailadmin-v2"].includes(env.VERCEL_GIT_COMMIT_REF ?? ""))
    || (!env.VERCEL_ENV && !env.VERCEL && env.HORECA_LOCAL_REHEARSAL === "1");
}

export function customerAuthOrigin(env: Env) {
  const value = env.VERCEL_ENV === "preview" && env.VERCEL_URL ? `https://${env.VERCEL_URL}` : env.BETTER_AUTH_URL;
  try {
    const url = new URL(value ?? "");
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(loopback && url.protocol === "http:"))
      || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

export function customerMailSettings(env: Env) {
  const host = env.HORECA_CUSTOMER_SMTP_HOST ?? "";
  const from = env.HORECA_CUSTOMER_SMTP_FROM ?? "";
  const user = env.HORECA_CUSTOMER_SMTP_USER ?? "";
  const password = env.HORECA_CUSTOMER_SMTP_PASSWORD ?? "";
  // TLS from the first byte (port 465); no URL or unchecked header interpolation.
  if (!dnsName.test(host) || !isCustomerEmail(from) || !user || /[\r\n]/.test(user) || !password) return null;
  return { host, from, user, password };
}

export type CustomerAccessMode = "closed" | "preview" | "connected";
export function customerAccessPolicy(env: Env = process.env) {
  const closed = { mode: "closed" as CustomerAccessMode, email: false, google: false, origin: null };
  if ((env === process.env && process.env.HORECA_CUSTOMER_ACCESS_PREVIEW === "1") || env.HORECA_CUSTOMER_ACCESS_PREVIEW === "1") {
    return { ...closed, mode: "preview" as const };
  }
  // This hosted branch is a presentation-only release, not an auth delivery.
  // Explicit configuration objects are used for offline contract tests only.
  if (env === process.env || customerPreviewBoundary(env) || env.HORECA_CUSTOMER_ACCESS_ENABLED !== "1") return closed;
  const origin = customerAuthOrigin(env);
  if (!origin || !/^postgres(?:ql)?:\/\//.test(env.DATABASE_URL ?? "")
    || (env.BETTER_AUTH_SECRET?.length ?? 0) < 32) return closed;
  const email = Boolean(customerMailSettings(env));
  const google = Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
  if (!email && !google) return closed;
  return { mode: "connected" as const, email, google, origin };
}

export function customerPreviewRoute(path: string, method: string, env: Env = process.env) {
  return path === customerAccessPath && ["GET", "HEAD"].includes(method)
    && customerAccessPolicy(env).mode === "preview";
}

export function allowedCustomerCallback(value: unknown, origin: string) {
  if (typeof value !== "string" || value.length > 2000) return false;
  try {
    const parsed = new URL(value, origin);
    if (parsed.origin !== origin || parsed.username || parsed.password || parsed.hash) return false;
    return (parsed.pathname === customerAccessPath && !parsed.search)
      || (parsed.pathname === "/" && !parsed.search)
      || (parsed.pathname === "/account" && ["", "?view=orders"].includes(parsed.search))
      || (parsed.pathname === "/checkout" && !parsed.search);
  } catch { return false; }
}

/** Server route guard supplements, never replaces, Better Auth's state and origin checks. */
export function candidateAuthRequestAllowed(
  method: string, requestUrl: string, originHeader: string | null, data: unknown, origin: string,
) {
  let parsed: URL;
  try { parsed = new URL(requestUrl); } catch { return false; }
  if (parsed.origin !== origin) return false;
  if (method === "POST") {
    if (originHeader !== origin || !data || typeof data !== "object" || Array.isArray(data)) return false;
    const body = data as Record<string, unknown>;
    // No browser input is allowed to supply a role or identity overrides.
    if (["role", "userId", "emailVerified", "isAdmin"].some(k => k in body)) return false;
    if (parsed.pathname.endsWith("/sign-in/social")) {
      const fields = ["provider", "callbackURL", "errorCallbackURL", "newUserCallbackURL", "disableRedirect"];
      if (body.provider !== "google" || Object.keys(body).some(key => !fields.includes(key))) return false;
    }
    for (const key of ["callbackURL", "errorCallbackURL", "newUserCallbackURL", "redirectTo"]) {
      if (key in body && !allowedCustomerCallback(body[key], origin)) return false;
    }
  } else if (method === "GET" || method === "HEAD") {
    for (const key of ["callbackURL", "errorCallbackURL", "newUserCallbackURL", "redirectTo"]) {
      const values = parsed.searchParams.getAll(key);
      if (values.length > 1 || values.some(value => !allowedCustomerCallback(value, origin))) return false;
    }
  } else return false;
  return true;
}

export function candidateCustomerCreateAllowed(email: unknown, role: unknown, ownerEmail: string | undefined) {
  if (typeof email !== "string" || !isCustomerEmail(email)) return false;
  if (role !== undefined && role !== "CUSTOMER") return false;
  return !ownerEmail || email.toLowerCase() !== ownerEmail.trim().toLowerCase();
}
