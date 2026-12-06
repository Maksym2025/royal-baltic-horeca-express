import { test } from "node:test";
import assert from "node:assert/strict";
import { readPreferences, serializePreferences } from "../lib/privacy/preferences.ts";
import { optionalPrivacyServices } from "../lib/privacy/service-registry.ts";

const now = 1_800_000_000_000;
const testServiceIds = ["fixture-a-v1", "fixture-b-v1"];

test("no optional services or choices on the first visit", () => {
  assert.deepEqual(optionalPrivacyServices, []);
  assert.equal(readPreferences(null, testServiceIds, now), null);
  assert.equal(readPreferences(serializePreferences([], [], now), [], now), null);
});

test("accept, reject, and granular choices persist without introducing other grants", () => {
  for (const grants of [testServiceIds, [], [testServiceIds[1]]]) {
    const raw = serializePreferences(testServiceIds, [...grants, "unknown-service"], now);
    assert.deepEqual(readPreferences(raw, testServiceIds, now + 1), grants);
  }
});

test("removing, expiring, or changing the service invalidates old consent", () => {
  const raw = serializePreferences(testServiceIds, testServiceIds, now);
  const expiry = JSON.parse(raw).expires;
  assert.equal(readPreferences(null, testServiceIds, now), null);
  assert.equal(readPreferences(raw, testServiceIds, expiry), null);
  assert.equal(readPreferences(raw, ["fixture-a-v2", "fixture-b-v1"], now), null);
  assert.equal(readPreferences(raw, ["fixture-a-v1"], now), null);
});

test("malformed preferences fail closed rather than loading any optional service", () => {
  for (const malformed of [
    "invalid-json", "null", "{}",
    JSON.stringify({ version: 1, expires: now + 1, ids: testServiceIds, grants: ["unexpected"] }),
    JSON.stringify({ version: 2, expires: now + 1, ids: testServiceIds, grants: testServiceIds }),
    JSON.stringify({ version: 1, expires: now + 100_000_000_000, ids: testServiceIds, grants: testServiceIds }),
  ]) assert.equal(readPreferences(malformed, testServiceIds, now), null);
});
