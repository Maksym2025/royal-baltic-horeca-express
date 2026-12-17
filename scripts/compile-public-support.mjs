// Fixed public source only: never read a vault, internal docs, or arbitrary Markdown paths.
import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../content/public-support/showcase-faq.md", import.meta.url);
const destination = new URL("../lib/support/public-answers.generated.mjs", import.meta.url);
const topics = ["greeting", "business", "coverage", "location", "minimumOrder", "ordering", "registration", "orderStatus", "payment"];
const locales = ["fr", "de", "en", "ru", "ar"];
const entries = {};
let topic;
for (const raw of readFileSync(source, "utf8").split(/\r?\n/)) {
  const line = raw.trim();
  if (!line) continue;
  if (!topic && !line.startsWith("## ")) continue;
  if (line.startsWith("## ")) {
    topic = line.slice(3);
    if (!topics.includes(topic) || entries[topic]) throw new Error("Unexpected or duplicate topic: " + topic);
    entries[topic] = {};
    continue;
  }
  const match = /^- (fr|de|en|ru|ar): ([^\x00-\x1f<>[`\]]{1,440})$/u.exec(line);
  if (!match || entries[topic][match[1]] || /https?:|mailto:/iu.test(match[2])) throw new Error("Invalid plain-text answer in " + topic);
  entries[topic][match[1]] = match[2];
}
if (topics.some((t) => locales.some((l) => !entries[t]?.[l]))) throw new Error("All allowlisted locale/topic entries are required.");
const compiled = "// Generated from the reviewed public FAQ; do not edit by hand.\nexport const publicAnswers = " +
  "/** @type {const} */ (" + JSON.stringify(entries, null, 2) + ");\n";
if (process.argv.includes("--check")) {
  if (readFileSync(destination, "utf8") !== compiled) throw new Error("Public FAQ is stale: run npm run support:compile and review the public diff.");
} else {
  writeFileSync(destination, compiled);
}
