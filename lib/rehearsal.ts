import { netlifyShowcase } from "./isolated-storefront";
export function rehearsal(env = process.env) {
  if (netlifyShowcase()) return false;
  return env.VERCEL_ENV === "preview"
    ? ["codex/hero-glass-catalog", "feature/horeca-admin-tailadmin-v2"].includes(env.VERCEL_GIT_COMMIT_REF || "")
    : !env.VERCEL_ENV && !env.VERCEL && env.HORECA_LOCAL_REHEARSAL === "1";
}

/** Public shopping flow only. No order submission or access to admin rehearsal data. */
export function shoppingPreview() {
  return process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "feat/strasbourg-delivery-pilot";
}
