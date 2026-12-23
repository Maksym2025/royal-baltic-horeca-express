import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  catalogProjectionPoolConfig, netlifyCatalogConnectionString, catalogProjectionRows, catalogProjectionSelect, parseCatalogProjection, publicCatalogSource,
} from "../lib/server/public-catalog-projection.ts";

const card = {
  id: "fixture-pike", title: "Brochet", category: "whitefish", description: null, packageType: "Carton",
  imageUrl: "/images/example.webp", storageCondition: "frozen",
  translations: {
    fr: { title: "Brochet", description: "Exemple" }, en: { title: "Pike", description: "Sample" },
    de: { title: "Hecht", description: "Beispiel" }, ru: { title: "Щука", description: "Пример" },
  },
};
const now = Date.parse("2030-01-01T10:00:00Z");
const validUntil = "2030-01-01T11:00:00Z";
const parse = (input, expiration = validUntil, host) => parseCatalogProjection({ cards: input, validUntil: expiration }, now, host);

test("production cannot fall through to Neon", () => {
  assert.equal(publicCatalogSource(), "legacy");
  assert.equal(publicCatalogSource(undefined, "production"), "projection");
  assert.throws(() => publicCatalogSource("legacy", "production"), /CONFIG/);
  assert.equal(publicCatalogSource("projection", "preview"), "projection");
  assert.equal(publicCatalogSource("projection", "production"), "projection");
  assert.throws(() => publicCatalogSource("typo", "preview"), /CONFIG/);
});

test("restricted credentials must address the selected separate Supabase project", () => {
  const ref = "abcdefghijklmnopqrst";
  const config = catalogProjectionPoolConfig(`postgres://horeca_catalog_reader.${ref}:fixture@aws-0-example.pooler.supabase.com:6543/postgres`, ref);
  assert.equal(config.ssl.rejectUnauthorized, true);
  assert.throws(() => catalogProjectionPoolConfig("postgres://horeca_catalog_reader:fixture@neon.invalid:5432/postgres", ref), /CONFIG/);
  assert.throws(() => catalogProjectionPoolConfig(`postgres://postgres.${ref}:fixture@aws-0-example.pooler.supabase.com:6543/postgres`, ref), /CONFIG/);
  assert.throws(() => catalogProjectionPoolConfig(`postgres://horeca_catalog_reader:fixture@db.${ref}.supabase.co:5432/postgres?sslmode=no-verify`, ref), /CONFIG/);
  assert.throws(() => catalogProjectionPoolConfig(`postgres://horeca_catalog_reader:fixture@db.${ref}.supabase.co:5432/postgres`, "vwxyzabcdefghijklmn"), /CONFIG/);
});

test("public localized cards are display-only and incomplete or stale payloads fail closed", () => {
  const [returned] = parse([card]);
  assert.equal(returned.translations.ru.title, "Щука");
  assert.deepEqual([returned.priceNetto, returned.stock, returned.stockStatus], [0, 0, "out_of_stock"]);
  assert.deepEqual(parse([]), []);
  assert.throws(() => parse([card], new Date(now)), /EXPIRED/);
  assert.throws(() => parse([card], "invalid"), /EXPIRED/);
  assert.throws(() => parse([card, card]), /INVALID/);
  assert.throws(() => parse([{ ...card, purchaseCost: 123 }]));
});

test("images are independent of Neon and contain no URL credentials or query tokens", () => {
  for (const imageUrl of ["/api/catalog/images/fixture", "//media.example.org/image.jpg",
    "https://another.example.org/image.jpg", "https://media.example.org/image.jpg?key=fixture",
    "https://user:fixture@media.example.org/image.jpg", "/images/../secret.png"]) {
    assert.throws(() => parse([{ ...card, imageUrl }], validUntil, "media.example.org"), /INVALID/);
  }
  assert.equal(parse([{ ...card, imageUrl: "https://media.example.org/image.jpg" }], validUntil, "media.example.org")[0].imageUrl, "https://media.example.org/image.jpg");
});

const pgliteModule = process.env.HORECA_PROJECTION_TEST_PGLITE_MODULE;
test("PostgreSQL: atomic snapshots, stale replay, withdrawal and restricted grants", { skip: !pgliteModule }, async () => {
  const { PGlite } = await import(pgliteModule);
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL("../supabase-migrations/0001_public_catalog_projection.sql", import.meta.url), "utf8"));
    const publish = async (version, entries) => (await db.query(
      "SELECT horeca_showcase.publish_catalog($1, statement_timestamp() + interval '1 day', $2::jsonb) AS changed",
      [version, JSON.stringify(entries)],
    )).rows[0].changed;
    await db.exec("SET ROLE horeca_catalog_publish");
    assert.equal(await publish(2, [card]), true);
    assert.equal(await publish(2, []), false);
    assert.equal(await publish(1, []), false);
    await assert.rejects(publish(3, [{ ...card, customerId: "private" }]), /Invalid public catalog fields/);
    await assert.rejects(publish(3, [{ ...card, translations: { en: { ...card.translations.en, supplier: "private" } } }]), /Invalid public catalog fields/);
    await assert.rejects(db.query(catalogProjectionSelect), (e) => e.code === "42501");
    await db.exec("RESET ROLE; SET ROLE horeca_catalog_read");
    const fresh = await db.query(catalogProjectionSelect);
    assert.equal(parseCatalogProjection(fresh.rows[0], Date.now())[0].id, card.id);
    await assert.rejects(publish(3, []), (e) => e.code === "42501");
    await assert.rejects(db.exec("DELETE FROM horeca_showcase.catalog_projection"), (e) => e.code === "42501");
    await db.exec("RESET ROLE; SET ROLE horeca_catalog_publish");
    assert.equal(await publish(3, []), true);
    await db.exec("RESET ROLE; SET ROLE horeca_catalog_read");
    assert.deepEqual((await db.query(catalogProjectionSelect)).rows[0].cards, []);
  } finally { await db.close(); }
});

test("production only reads approved cards; an empty projection never publishes preview fixtures", () => {
  const demo = { ...card, id: "rb-horeca-preview-p1-demo" };
  const old = new Date(now - 1000);
  assert.deepEqual(catalogProjectionRows([], now, undefined, true), []);
  assert.deepEqual(catalogProjectionRows([{ cards: [demo], validUntil }], now, undefined, true), []);
  assert.deepEqual(catalogProjectionRows([{ cards: [demo], validUntil: old }], now, undefined, true), []);
  assert.equal(catalogProjectionRows([{ cards: [demo], validUntil }], now)[0].id, demo.id);
  assert.deepEqual(catalogProjectionRows([{ cards: [card, demo], validUntil }], now, undefined, true).map(it => it.id), [card.id]);
  assert.throws(() => catalogProjectionRows([{ cards: [card], validUntil: old }], now, undefined, true), /EXPIRED/);
});

test("production requires its own least-privilege reader, not the Preview credential", () => {
  const ref = "rvefhqqlchnqjrnxzpnh";
  const url = name => `postgresql://${name}.${ref}:fixture@aws-0-example.pooler.supabase.com:6543/postgres`;
  assert.equal(catalogProjectionPoolConfig(url("horeca_catalog_prod_reader"), ref, undefined, true).ssl.rejectUnauthorized, true);
  assert.throws(() => catalogProjectionPoolConfig(url("horeca_catalog_reader"), ref, undefined, true), /CONFIG/);
  assert.throws(() => catalogProjectionPoolConfig(url("horeca_catalog_prod_reader"), ref), /CONFIG/);
});


test("Netlify exclusively accepts the dedicated read-only role and project", () => {
  const ref = "rvefhqqlchnqjrnxzpnh";
  const url = (role, project = ref) => `postgresql://${role}.${project}:fixture@aws-0-example.pooler.supabase.com:6543/postgres`;
  assert.equal(catalogProjectionPoolConfig(url("horeca_catalog_netlify_reader"), ref, undefined, true, true).ssl.rejectUnauthorized, true);
  for (const role of ["postgres", "horeca_catalog_reader", "horeca_catalog_prod_reader"])
    assert.throws(() => catalogProjectionPoolConfig(url(role), ref, undefined, true, true), /CONFIG/);
  assert.throws(() => catalogProjectionPoolConfig(url("horeca_catalog_netlify_reader"), ref, undefined, true), /CONFIG/);
  assert.throws(() => catalogProjectionPoolConfig(url("horeca_catalog_netlify_reader", "abcdefghijklmnopqrst"), "abcdefghijklmnopqrst", undefined, true, true), /CONFIG/);
});


test("Netlify assembles the URI from only the dedicated password, including punctuation", () => {
  const fixture = "synthetic:@/#?% +ü";
  const uri = netlifyCatalogConnectionString(fixture);
  const parsed = new URL(uri);
  assert.equal(parsed.hostname, "aws-0-eu-central-1.pooler.supabase.com");
  assert.equal(parsed.port, "6543");
  assert.equal(decodeURIComponent(parsed.password), fixture);
  assert.equal(parsed.username, "horeca_catalog_netlify_reader.rvefhqqlchnqjrnxzpnh");
  assert.equal(parsed.search, "");
  assert.equal(parsed.hash, "");
  assert.equal(catalogProjectionPoolConfig(uri, "rvefhqqlchnqjrnxzpnh", undefined, true, true).ssl.rejectUnauthorized, true);
  assert.throws(() => netlifyCatalogConnectionString(), /CONFIG/);
});

test("Netlify reference display keeps all fixture cards unavailable and unpriced without database access", async () => {
  const { displayOffers } = await import("../lib/server/preview-offers.ts");
  const old = process.env.HORECA_NETLIFY_SHOWCASE;
  process.env.HORECA_NETLIFY_SHOWCASE = "1";
  try {
    const rows = await displayOffers();
    assert.equal(rows.length, 12);
    assert.ok(rows.every(p => p.status === "out_of_stock" && p.stock === 0 && p.cents === 0 && !p.previous));
    assert.ok(rows.every(p => p.photo));
  } finally {
    if (old === undefined) delete process.env.HORECA_NETLIFY_SHOWCASE;
    else process.env.HORECA_NETLIFY_SHOWCASE = old;
  }
});
