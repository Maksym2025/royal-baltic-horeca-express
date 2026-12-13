import test from "node:test";
import assert from "node:assert/strict";
import { storeAdminAllowed, storeAdminCatalogSource, storeAdminEnabled } from "../lib/store-admin-policy.ts";
import { isolatedStorefrontRoute } from "../lib/isolated-storefront.ts";

test("requires explicit Preview flag and projection; never enables Production", () => {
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
