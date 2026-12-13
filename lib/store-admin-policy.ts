export const storeAdminHome = "/admin/store";
export const storeAdminLogin = "/admin/store/login";
export const storeAdminProject = "rvefhqqlchnqjrnxzpnh";

export function storeAdminBranch(env: NodeJS.ProcessEnv = process.env) {
  return env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "feature/horeca-store-admin-supabase";
}

export function storeAdminCatalogSource(env: NodeJS.ProcessEnv = process.env) {
  return storeAdminBranch(env) ? "projection" : env.HORECA_PUBLIC_CATALOG_SOURCE;
}

export function storeAdminEnabled(env: NodeJS.ProcessEnv = process.env) {
  // This revision is for owner acceptance only. A Production release is separate.
  return env.VERCEL_ENV !== "production"
    && storeAdminCatalogSource(env) === "projection"
    && (env.HORECA_STORE_ADMIN_PREVIEW === "1" || storeAdminBranch(env));
}

export function storeAdminAllowed(path: string, method: string) {
  return (path === storeAdminHome || path === storeAdminLogin)
    && (method === "GET" || method === "HEAD" || method === "POST");
}
