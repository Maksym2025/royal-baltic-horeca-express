import { netlifyShowcase } from "./isolated-storefront";
import { rehearsal } from "./rehearsal";
export const storeAdminHome = "/admin/store";
export const storeAdminLogin = "/admin/store/login";
export const storeAdminProject = "rvefhqqlchnqjrnxzpnh";

export function storeAdminBranch(env: NodeJS.ProcessEnv = process.env) {
  return env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "feature/horeca-store-admin-supabase";
}

export function storeAdminCatalogSource(env: NodeJS.ProcessEnv = process.env) {
  if (netlifyShowcase()) return "projection";
  return storeAdminBranch(env) ? "projection" : env.HORECA_PUBLIC_CATALOG_SOURCE;
}

export function storeAdminEnabled(env: NodeJS.ProcessEnv = process.env) {
  if (netlifyShowcase()) return false;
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
