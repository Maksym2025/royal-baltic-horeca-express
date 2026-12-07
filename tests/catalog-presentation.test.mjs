import test from "node:test";
import assert from "node:assert/strict";
import { catalogAvailable, catalogAvailability, fetchCatalogDetail } from "../lib/catalog-presentation.ts";

const card = { id: "salmon", priceNetto: 0, stock: 0, stockStatus: "out_of_stock", imageUrl: "/salmon.webp" };
const signal = new AbortController().signal;

test("warehouse availability changes without authorizing purchase", () => {
  assert.equal(catalogAvailability(card), "out");
  const delivered = { ...card, stockStatus: "in_stock" };
  assert.equal(catalogAvailability(delivered), "stock");
  assert.equal(catalogAvailable(delivered), true);
  assert.equal(delivered.stock, 0);
  assert.equal(catalogAvailability({ ...delivered, stockStatus: "out_of_stock" }), "out");
  assert.equal(catalogAvailability({ stockStatus: "in_stock", stock: 3 }), "low");
});

for (const [label, signedIn, status] of [["anonymous", false, 0], ["pending", true, 403], ["missing customer offer", true, 200]]) {
  test(label + ": keeps the public detail and photo", async () => {
    const seen = [];
    const fulfilledCard = { ...card, stockStatus: "in_stock", stock: 1 };
    const result = await fetchCatalogDetail(card.id, signedIn, signal, async (path, options) => {
      seen.push(path);
      assert.equal(options.signal, signal);
      return path === "/api/products" ? Response.json([], { status }) : Response.json([fulfilledCard]);
    });
    assert.deepEqual(seen, signedIn ? ["/api/products", "/api/catalog"] : ["/api/catalog"]);
    assert.equal(result.imageUrl, card.imageUrl);
    assert.equal(catalogAvailability(result), signedIn ? "stock" : "low");
    assert.equal(result.stock, signedIn ? 0 : 1);
  });
}

test("eligible account keeps its private price and orderable cartons", async () => {
  const offer = { ...card, stock: 2, priceNetto: 22000, stockStatus: "in_stock" };
  const result = await fetchCatalogDetail(card.id, true, signal, async (path) => {
    assert.equal(path, "/api/products");
    return Response.json([offer]);
  });
  assert.deepEqual(result, offer);
});

test("invisible product stays invisible; service failure is not a permission fallback", async () => {
  assert.equal(await fetchCatalogDetail(card.id, true, signal, async () => Response.json([])), null);
  await assert.rejects(fetchCatalogDetail(card.id, true, signal, async (path) => {
    assert.equal(path, "/api/products");
    return Response.json({}, { status: 503 });
  }), /Products unavailable/);
});
