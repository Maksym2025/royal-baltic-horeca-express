import test from "node:test";
import assert from "node:assert/strict";
import { isolatedShowcase, isolatedStorefrontRoute as route } from "../lib/isolated-storefront.ts";

test("the unchanged deployment does not inherit showcase restrictions", () => {
  for (const value of [undefined, "", "legacy"]) assert.equal(isolatedShowcase(value), false);
  assert.equal(isolatedShowcase("projection"), true);
});

test("showcase serves the public catalog, product details and legal documents only", () => {
  for (const path of ["/", "/api/catalog", "/products/example", "/privacy", "/cookies", "/images/brand-whale.jpg", "/_next/static/main.js"]) {
    assert.equal(route(path, "GET"), "allow");
    assert.equal(route(path, "HEAD"), "allow");
    assert.equal(route(path, "POST"), "closed");
  }
  assert.equal(route("/live", "GET"), "catalog-redirect");
  assert.equal(route("/api/auth/get-session", "GET"), "anonymous");
  assert.equal(route("/api/auth/get-session", "POST"), "closed");
});

test("future endpoints fail closed rather than waking legacy commerce", () => {
  for (const path of [
    "/account", "/cart", "/checkout", "/admin", "/recipes", "/privacy/request",
    "/api/auth/sign-in/email", "/api/products", "/api/company", "/api/categories",
    "/api/orders", "/api/delivery-slots", "/api/profile", "/api/admin/orders",
    "/api/catalog/images/example", "/api/support/live", "/api/privacy/request",
    "/api/content", "/api/recipes/foo/comments", "/api/payments/stripe", "/api/future",
  ]) {
    for (const method of ["GET", "HEAD", "POST", "PUT", "DELETE"]) assert.equal(route(path, method), "closed");
  }
});

test("production default and invalid settings cannot open the commerce boundary", () => {
  for (const value of [undefined, "", "legacy", "projection", "typo"]) {
    assert.equal(isolatedShowcase(value, "production"), true);
  }
  assert.equal(isolatedShowcase("legacy", "preview"), false);
});
