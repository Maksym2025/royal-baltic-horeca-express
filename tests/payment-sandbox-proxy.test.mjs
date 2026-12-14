import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { proxy } from "../proxy.ts";
import { storeAdminProject } from "../lib/store-admin-policy.ts";

const p5 = {
  VERCEL_ENV: "preview",
  VERCEL_GIT_COMMIT_REF: "feature/p5-payment-sandbox",
  HORECA_PAYMENT_SANDBOX: "1",
};
const admin = {
  HORECA_STORE_ADMIN_ENABLED: "1",
  HORECA_STORE_ADMIN_PREVIEW: "1",
  HORECA_PUBLIC_CATALOG_SOURCE: "projection",
  HORECA_CATALOG_SUPABASE_PROJECT_REF: storeAdminProject,
  HORECA_CATALOG_DATABASE_URL: "fixture",
  HORECA_STORE_ADMIN_PUBLISHABLE_KEY: "fixture",
  HORECA_STORE_ROOT_ID: "fixture",
  HORECA_STORE_ROOT_EMAIL: "fixture",
};
const p5Routes = [
  ["/payment-sandbox", "GET"],
  ["/api/payment-sandbox/checkout", "POST"],
  ["/api/payment-sandbox/webhook", "POST"],
];

function inspect(path, method, env) {
  const keys = Object.keys({ ...p5, ...admin });
  const prior = new Map(keys.map(key => [key, process.env[key]]));
  try {
    for (const key of keys) {
      if (env[key] === undefined) delete process.env[key];
      else process.env[key] = env[key];
    }
    const result = proxy(new NextRequest("https://fixture.invalid" + path, { method }));
    return { status: result.status, headers: result.headers };
  } finally {
    for (const [key, value] of prior) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("actual proxy declines sandbox routes on Production, wrong branch and missing flag", () => {
  for (const [path, method] of p5Routes) {
    for (const env of [
      { ...p5, ...admin, VERCEL_ENV: "production" },
      { ...p5, VERCEL_GIT_COMMIT_REF: "another-preview" },
      { ...p5, HORECA_PAYMENT_SANDBOX: undefined },
    ]) {
      const result = inspect(path, method, env);
      assert.equal(result.status, 503);
      assert.equal(result.headers.get("cache-control"), "no-store");
    }
    assert.equal(inspect(path, method, p5).headers.get("x-middleware-next"), "1");
  }
  assert.equal(inspect("/api/payment-sandbox/checkout", "GET", p5).status, 503);
  assert.equal(inspect("/api/payment-sandbox/refund", "POST", p5).status, 503);
});

test("sandbox branch cannot fall back to the real catalog, admin or order routes", () => {
  for (const flag of [undefined, "1"]) {
    for (const [path, method] of [
      ["/", "GET"], ["/api/catalog", "GET"], ["/products/zander", "GET"],
      ["/admin/store/login", "GET"], ["/admin/store/login", "POST"],
      ["/checkout", "GET"], ["/api/orders", "POST"],
    ]) {
      assert.equal(inspect(path, method, { ...admin, ...p5, HORECA_PAYMENT_SANDBOX: flag }).status, 503);
    }
  }
});

test("existing live TailAdmin scope and response headers remain unchanged", () => {
  const env = { ...admin, VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" };
  for (const path of ["/admin/store/login", "/admin/store"]) {
    const { headers } = inspect(path, "POST", env);
    assert.equal(headers.get("x-middleware-next"), "1");
    assert.equal(headers.get("cache-control"), "private, no-store");
    assert.equal(headers.get("referrer-policy"), "same-origin");
    assert.equal(headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(inspect(path, "PATCH", env).status, 503);
  }
  assert.equal(inspect("/admin", "GET", env).status, 503);
  assert.equal(inspect("/checkout", "GET", env).status, 503);
  assert.equal(inspect("/api/catalog", "GET", env).headers.get("x-middleware-next"), "1");
});
