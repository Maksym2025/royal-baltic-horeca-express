import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compileApprovedPublicFaq } from "../scripts/compile-public-support.mjs";
import { publicAnswers } from "../lib/support/public-answers.generated.mjs";

const wiki = new URL("../content/Horika%20Express%20Wiki/", import.meta.url);
const seed = readFileSync(new URL("showcase-faq.md", wiki), "utf8");

test("only the explicitly approved note is read and its public output is unchanged", () => {
  const notes = new Map([
    ["showcase-faq.md", seed],
    ["unapproved-draft.md", "SYNTHETIC_UNPUBLISHED_TEXT"],
  ]);
  const read = [];
  const output = compileApprovedPublicFaq((name) => {
    read.push(name);
    return notes.get(name);
  });
  assert.deepEqual(read, ["showcase-faq.md"]);
  assert.deepEqual(output, publicAnswers);
  assert.doesNotMatch(JSON.stringify(output), /SYNTHETIC_UNPUBLISHED_TEXT/);
});

test("missing locales, duplicate topics and answer links are rejected", () => {
  assert.throws(() => compileApprovedPublicFaq(() => seed.replace(/^- en: .+\r?\n/mu, "")), /All allowlisted locale\/topic/);
  assert.throws(() => compileApprovedPublicFaq(() => seed + "\n## greeting\n"), /duplicate topic/);
  assert.throws(() => compileApprovedPublicFaq(() => seed.replace(/^- en: .+/mu, "- en: [[not-public]]")), /Invalid plain-text answer/);
});
