import test from "node:test";
import assert from "node:assert/strict";
import { netlifyPasswordOnly, recentRecoveryClaim, storeAdminRecoveryAllowed, storeAdminAllowed, storeAdminCatalogSource, storeAdminEnabled, storeAdminProject } from "../lib/store-admin-policy.ts";
import { isolatedStorefrontRoute } from "../lib/isolated-storefront.ts";

test("requires explicit Preview flag and projection; does not bleed into Production", () => {
  const active = { HORECA_STORE_ADMIN_PREVIEW: "1", HORECA_PUBLIC_CATALOG_SOURCE: "projection" };
  assert.equal(storeAdminEnabled({ ...active, VERCEL_ENV: "preview" }), true);
  assert.equal(storeAdminEnabled({ ...active, VERCEL_ENV: "production" }), false);
  assert.equal(storeAdminEnabled({ HORECA_STORE_ADMIN_PREVIEW: "1", VERCEL_ENV: "preview" }), false);
  assert.equal(storeAdminEnabled({ HORECA_PUBLIC_CATALOG_SOURCE: "projection", VERCEL_ENV: "preview" }), false);
});
test("exact hosted Preview forces projection even with absent or legacy settings", () => {
  const branch = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feature/horeca-store-admin-supabase" };
  assert.equal(storeAdminEnabled(branch), true);
  assert.equal(storeAdminCatalogSource({ ...branch, HORECA_PUBLIC_CATALOG_SOURCE: "legacy" }), "projection");
  assert.equal(storeAdminEnabled({ ...branch, VERCEL_GIT_COMMIT_REF: "main" }), false);
  assert.equal(storeAdminEnabled({ ...branch, VERCEL_ENV: "production" }), false);
});
test("Production admin requires explicit enable and the entire dedicated setup", () => {
  const configured = {
    VERCEL_ENV: "production", HORECA_STORE_ADMIN_ENABLED: "1",
    HORECA_CATALOG_SUPABASE_PROJECT_REF: storeAdminProject, HORECA_CATALOG_DATABASE_URL: "fixture",
    HORECA_STORE_ADMIN_PUBLISHABLE_KEY: "fixture", HORECA_STORE_ROOT_ID: "fixture", HORECA_STORE_ROOT_EMAIL: "fixture",
  };
  assert.equal(storeAdminEnabled(configured), true);
  for (const key of ["HORECA_STORE_ADMIN_ENABLED", "HORECA_CATALOG_SUPABASE_PROJECT_REF", "HORECA_CATALOG_DATABASE_URL", "HORECA_STORE_ADMIN_PUBLISHABLE_KEY", "HORECA_STORE_ROOT_ID", "HORECA_STORE_ROOT_EMAIL"]) {
    assert.equal(storeAdminEnabled({ ...configured, [key]: undefined }), false);
  }
  assert.equal(storeAdminEnabled({ ...configured, HORECA_PUBLIC_CATALOG_SOURCE: "legacy" }), false);
  assert.equal(storeAdminEnabled({ ...configured, HORECA_CATALOG_SUPABASE_PROJECT_REF: "another-project" }), false);
});
test("narrow routing exception leaves old admin, catalog writes, and commerce closed", () => {
  for (const target of ["/admin/store", "/admin/store/login"]) {
    for (const method of ["GET", "HEAD", "POST"]) assert.equal(storeAdminAllowed(target, method), true);
    for (const method of ["PATCH", "DELETE", "PUT", "OPTIONS"]) assert.equal(storeAdminAllowed(target, method), false);
    assert.equal(isolatedStorefrontRoute(target, "GET"), "closed");
  }
  for (const target of ["/admin", "/admin/login", "/admin/store/extra", "/api/admin", "/api/orders", "/account", "/checkout", "/api/catalog"]) {
    assert.equal(storeAdminAllowed(target, "GET"), false);
    assert.equal(storeAdminAllowed(target, "POST"), false);
    assert.equal(isolatedStorefrontRoute(target, "POST"), "closed");
  }
});

test("Netlify migration forces projection but owner editing requires explicit independent setup", () => {
  const env = { HORECA_NETLIFY_SHOWCASE: "1", VERCEL_ENV: "preview", HORECA_STORE_ADMIN_PREVIEW: "1", HORECA_LOCAL_REHEARSAL: "1", HORECA_PUBLIC_CATALOG_SOURCE: "legacy" };
  assert.equal(storeAdminCatalogSource(env), "projection");
  assert.equal(storeAdminEnabled(env), false);
  const configured = { ...env, HORECA_NETLIFY_ADMIN_ENABLED:"1", HORECA_CATALOG_SUPABASE_PROJECT_REF:storeAdminProject, HORECA_STORE_ADMIN_PUBLISHABLE_KEY:"sb_publishable_synthetic0000000000", HORECA_STORE_ROOT_ID:"11111111-1111-4111-8111-111111111111", HORECA_STORE_ROOT_EMAIL:"owner@example.test" };
  assert.equal(storeAdminEnabled(configured), false);
  configured.HORECA_NETLIFY_ADMIN_PASSWORD_ONLY="1";
  assert.equal(storeAdminEnabled(configured), true);
  assert.equal(storeAdminEnabled({...configured,HORECA_STORE_ROOT_EMAIL:"not-an-email"}), false);
  assert.equal(storeAdminEnabled({...configured,HORECA_CATALOG_SUPABASE_PROJECT_REF:"other-project"}), false);
});
test("Netlify test shop permits the browser-only basket but no checkout, auth, or writes", () => {
  assert.equal(isolatedStorefrontRoute("/cart", "GET", true), "allow");
  assert.equal(isolatedStorefrontRoute("/cart", "GET"), "closed");
  for (const path of ["/checkout", "/account", "/admin/store", "/admin/store/preview", "/api/rehearsal", "/api/orders"]) {
    assert.equal(isolatedStorefrontRoute(path, "GET", true), "closed");
    assert.equal(isolatedStorefrontRoute(path, "POST", true), "closed");
  }
  assert.equal(isolatedStorefrontRoute("/api/catalog", "GET", true), "allow");
  assert.equal(isolatedStorefrontRoute("/cart", "POST", true), "closed");
});

test("password only explicitly scoped to Netlify test, never Vercel production",()=> {
  assert.equal(netlifyPasswordOnly({HORECA_NETLIFY_SHOWCASE:"1"}),false);
  assert.equal(netlifyPasswordOnly({HORECA_NETLIFY_SHOWCASE:"1",HORECA_NETLIFY_ADMIN_PASSWORD_ONLY:"1"}),true);
  assert.equal(netlifyPasswordOnly({HORECA_NETLIFY_SHOWCASE:"1",HORECA_NETLIFY_ADMIN_PASSWORD_ONLY:"1",VERCEL_ENV:"production"}),false);
  assert.equal(netlifyPasswordOnly({HORECA_NETLIFY_ADMIN_PASSWORD_ONLY:"1"}),false);
});

test("recovery route only on configured Netlify test, never Vercel",()=>{
 const good={HORECA_NETLIFY_SHOWCASE:"1",HORECA_NETLIFY_ADMIN_ENABLED:"1",HORECA_NETLIFY_ADMIN_PASSWORD_ONLY:"1",HORECA_CATALOG_SUPABASE_PROJECT_REF:storeAdminProject,HORECA_STORE_ADMIN_PUBLISHABLE_KEY:"sb_publishable_synthetic0000000000",HORECA_STORE_ROOT_ID:"11111111-1111-4111-8111-111111111111",HORECA_STORE_ROOT_EMAIL:"owner@example.test"};
 for(const method of ["GET","HEAD","POST"]) assert.equal(storeAdminRecoveryAllowed("/admin/store/recover",method,good),true);
 assert.equal(storeAdminRecoveryAllowed("/admin/store/recover","PUT",good),false);
 assert.equal(storeAdminRecoveryAllowed("/admin/store/recover","GET",{...good,VERCEL_ENV:"production"}),false);
 assert.equal(storeAdminRecoveryAllowed("/admin/store/recover","GET",{...good,HORECA_NETLIFY_ADMIN_ENABLED:"0"}),false);
 assert.equal(storeAdminRecoveryAllowed("/admin/store/recover/extra","GET",good),false);
});
test("validates fresh recovery for only root; fails stale/wrong owner/password/future/expired",()=>{
 const now=10000, id="root", claim={sub:id,exp:now+3600,amr:[{method:"otp",timestamp:now-5}]};
 assert.equal(recentRecoveryClaim(claim,id,now),true);
 for(const bad of [{...claim,sub:"other"},{...claim,exp:now},{...claim,amr:[{method:"password",timestamp:now-5}]},{...claim,amr:[{method:"otp",timestamp:now-900}]},{...claim,amr:[{method:"otp",timestamp:now+1}]},null]) assert.equal(recentRecoveryClaim(bad,id,now),false);
});
