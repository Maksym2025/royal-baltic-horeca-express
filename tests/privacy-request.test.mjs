import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { privacyRequestHandler } from "../lib/server/privacy-request-http.ts";
import { storePrivacyRequest } from "../lib/server/privacy-request-store.ts";

const origin = "https://horeca.example.invalid";
const endpoint = origin + "/api/privacy/request";
const data = {
  requestType: "access",
  email: "fixture@example.invalid",
  name: "Synthetic request",
  details: "Synthetic privacy request. No actual personal data.",
  language: "fr",
  submissionId: randomUUID(),
};

const responseRef = "RB-DSR-A422B658-8B60-4E6F-A7D4-0EFBB82C3108";
function request(fields = data, headers = {}) {
  return new Request(endpoint, { method: "POST", headers: { origin, "content-type": "application/json", ...headers }, body: JSON.stringify(fields) });
}

test("disabled intake, bad origin, media type, validation and honeypot issue no writes", async () => {
  let writes = 0;
  let enabled = false;
  const post = privacyRequestHandler({ enabled: () => enabled, save: async () => { writes++; return { state: "stored", reference: responseRef }; } });
  assert.equal((await post(request())).status, 503);
  enabled = true;
  assert.equal((await post(request(data, { origin: "http://horeca.example.invalid" }))).status, 403);
  assert.equal((await post(request(data, { "content-type": "application/x-www-form-urlencoded" }))).status, 415);
  assert.equal((await post(request({ ...data, details: "short" }))).status, 400);
  assert.equal((await post(request({ ...data, extra: true }))).status, 400);
  assert.equal((await post(request({ ...data, website: "bot form fill" }))).status, 400);
  assert.equal(writes, 0);
});

test("reject oversized streams early and reject non-JSON and invalid UTF-8", async () => {
  let writes = 0;
  const post = privacyRequestHandler({ enabled: () => true, save: async () => { writes++; return { state: "stored", reference: responseRef }; } });
  let readCount = 0;
  const body = new ReadableStream({ pull(controller) { readCount++; controller.enqueue(new Uint8Array(8 * 1024)); } });
  const result = await post(new Request(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" }, body, duplex: "half" }));
  assert.equal(result.status, 413);
  assert.ok(readCount < 8);
  assert.equal((await post(request(data, { "content-length": "32769" }))).status, 413);
  const bytes = Uint8Array.of(0xff, 0xff);
  assert.equal((await post(new Request(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" }, body: bytes }))).status, 400);
  assert.equal(writes, 0);
});

test("only an opaque receipt leaves the storage operation; errors and intake limits stay generic", async () => {
  let result = { state: "stored", reference: responseRef };
  const post = privacyRequestHandler({ enabled: () => true, save: async (data) => {
    assert.equal(data.website, undefined);
    return result;
  } });
  let res = await post(request());
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { reference: responseRef });
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  result = { state: "replayed", reference: responseRef };
  res = await post(request());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { reference: responseRef });
  result = { state: "limited" };
  res = await post(request());
  assert.equal(res.status, 429);
  assert.ok(res.headers.get("retry-after"));
  result = { state: "conflict" };
  res = await post(request());
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), { error: "submission_conflict" });
});

const pgliteModule = process.env.HORECA_DSAR_TEST_PGLITE_MODULE;
test("real schema and queue SQL: storage, replay, quota and restricted role", { skip: !pgliteModule }, async () => {
  const { PGlite } = await import(pgliteModule);
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL("../neon-migrations/0006_privacy_requests.sql", import.meta.url), "utf8"));
    const sql = (strings, ...values) => ({
      text: strings.reduce((all, chunk, i) => all + (i ? "$" + i : "") + chunk, ""),
      values,
    });
    sql.transaction = (commands) => db.transaction(async (tx) => {
      const results = [];
      for (const command of commands) results.push((await tx.query(command.text, command.values)).rows);
      return results;
    });
    const post = privacyRequestHandler({ enabled: () => true, save: (submission) => storePrivacyRequest(sql, submission) });
    const created = await post(request());
    assert.equal(created.status, 201);
    const { reference } = await created.json();
    assert.match(reference, /^RB-DSR-[0-9A-F-]{36}$/);
    const replay = await post(request());
    assert.equal(replay.status, 200);
    assert.deepEqual(await replay.json(), { reference });
    assert.equal((await post(request({ ...data, details: "A different synthetic request." }))).status, 409);
    assert.equal((await db.query("SELECT count(*)::int AS n FROM public.horeca_privacy_requests")).rows[0].n, 1);
    const result = await db.query("SELECT requester_email, status, language FROM public.horeca_privacy_requests WHERE request_reference = $1", [reference]);
    assert.deepEqual(result.rows, [{ requester_email: "fixture@example.invalid", status: "new", language: "fr" }]);
    // Use fixtures to reach the quota. These rows exist only in the disposable in-memory database.
    await db.exec(`INSERT INTO public.horeca_privacy_requests(submission_id,payload_digest,request_reference,request_type,requester_email,details,language)
       SELECT gen_random_uuid(), repeat('a',64), 'FIXTURE-'||i, 'access', 'fixture@example.invalid', 'Synthetic fixture details', 'fr' FROM generate_series(1,59) i`);
    assert.equal((await post(request({ ...data, submissionId: randomUUID() }))).status, 429);
    assert.equal((await post(request())).status, 200);
    await db.exec("CREATE ROLE dsar_client; SET ROLE dsar_client;");
    await assert.rejects(db.query("SELECT * FROM public.horeca_privacy_requests"), (error) => error.code === "42501");
    await db.exec("RESET ROLE; UPDATE public.horeca_privacy_requests SET submitted_at = now() - interval '25 hours';");
    assert.equal((await post(request())).status, 409);
    assert.equal((await post(request({ ...data, submissionId: randomUUID() }))).status, 201);
  } finally {
    await db.close();
  }
});
