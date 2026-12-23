import { netlifyShowcase } from "./isolated-storefront";
export function rehearsal(env = process.env) {
  if (netlifyShowcase()) return false;
  return env.VERCEL_ENV === "preview"
    ? ["codex/hero-glass-catalog", "feature/horeca-admin-tailadmin-v2"].includes(env.VERCEL_GIT_COMMIT_REF || "")
    : !env.VERCEL_ENV && !env.VERCEL && env.HORECA_LOCAL_REHEARSAL === "1";
}
