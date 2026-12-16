import test from "node:test";
import assert from "node:assert/strict";
import { rehearsal } from "../lib/rehearsal.ts";
test("commercial rehearsal fails closed on Production, other branches and unspecified Vercel deployments", () => {
  const branch = {
    VERCEL_GIT_COMMIT_REF: "recovery/horeca-express-commerce",
    HORECA_LOCAL_REHEARSAL: "1",
  };
  assert.equal(rehearsal({ ...branch, VERCEL_ENV: "production" }), false);
  assert.equal(rehearsal({ ...branch, VERCEL: "1" }), false);
  assert.equal(
    rehearsal({
      ...branch,
      VERCEL_ENV: "preview",
      VERCEL_GIT_COMMIT_REF: "main",
    }),
    false,
  );
  assert.equal(rehearsal({ ...branch, VERCEL_ENV: "preview" }), true);
  assert.equal(rehearsal({}), false);
  assert.equal(rehearsal({ HORECA_LOCAL_REHEARSAL: "1" }), true);
});
