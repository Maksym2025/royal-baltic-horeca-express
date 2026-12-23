import { netlifyShowcase } from "./isolated-storefront";
import { rehearsal } from "./rehearsal";
export const storeAdminHome = "/admin/store";
export const storeAdminLogin = "/admin/store/login";
export const storeAdminProject = "rvefhqqlchnqjrnxzpnh";

export function storeAdminBranch(env: NodeJS.ProcessEnv = process.env) {
  return env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "feature/horeca-store-admin-supabase";
}

export function storeAdminCatalogSource(env: NodeJS.ProcessEnv = process.env) {
  if ((env === process.env ? netlifyShowcase() : netlifyShowcase(env))) return "projection";
  return storeAdminBranch(env) ? "projection" : env.HORECA_PUBLIC_CATALOG_SOURCE;
}

export function netlifyPasswordOnly(env: NodeJS.ProcessEnv = process.env) {
  return (env === process.env ? netlifyShowcase() : netlifyShowcase(env))
    && env.VERCEL_ENV !== "production"
    && env.HORECA_NETLIFY_ADMIN_PASSWORD_ONLY === "1";
}

export function storeAdminEnabled(env: NodeJS.ProcessEnv = process.env) {
  if ((env === process.env ? netlifyShowcase() : netlifyShowcase(env))) return netlifyPasswordOnly(env) && env.HORECA_NETLIFY_ADMIN_ENABLED === "1"
    && env.HORECA_CATALOG_SUPABASE_PROJECT_REF === storeAdminProject
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.HORECA_STORE_ROOT_EMAIL ?? "")
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(env.HORECA_STORE_ROOT_ID ?? "")
    && /^sb_publishable_[A-Za-z0-9_-]{16,100}$/.test(env.HORECA_STORE_ADMIN_PUBLISHABLE_KEY ?? "");
  if (rehearsal(env)) return true;
  if (env.VERCEL_ENV === "production") {
    return env.HORECA_STORE_ADMIN_ENABLED === "1"
      && (!env.HORECA_PUBLIC_CATALOG_SOURCE || env.HORECA_PUBLIC_CATALOG_SOURCE === "projection")
      && env.HORECA_CATALOG_SUPABASE_PROJECT_REF === storeAdminProject
      && Boolean(env.HORECA_CATALOG_DATABASE_URL && env.HORECA_STORE_ADMIN_PUBLISHABLE_KEY
        && env.HORECA_STORE_ROOT_ID && env.HORECA_STORE_ROOT_EMAIL);
  }
  return storeAdminCatalogSource(env) === "projection"
    && (env.HORECA_STORE_ADMIN_PREVIEW === "1" || storeAdminBranch(env));
}

export function storeAdminAllowed(path: string, method: string) {
  return (path === storeAdminHome || path === storeAdminLogin)
    && (method === "GET" || method === "HEAD" || method === "POST");
}

// Recovery is available solely on the explicitly enabled Netlify test showcase.
export const storeAdminRecovery = "/admin/store/recover";
export function storeAdminRecoveryAllowed(path: string, method: string, env: NodeJS.ProcessEnv = process.env) {
  return netlifyPasswordOnly(env) && storeAdminEnabled(env) && path === storeAdminRecovery
    && (method === "GET" || method === "HEAD" || method === "POST");
}

export function recentRecoveryClaim(claim: {sub:string;exp:number;amr?:{method:string;timestamp:number}[]} | null, rootId:string, now:number) {
  return Boolean(claim && claim.sub === rootId && claim.exp > now && claim.amr?.some(f => ["otp","recovery"].includes(f.method) && f.timestamp <= now && f.timestamp > now - 900));
}
