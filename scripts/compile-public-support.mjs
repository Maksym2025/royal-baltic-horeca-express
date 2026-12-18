// Only explicitly reviewed public Markdown; no directory scan or external sources.
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const contentDirectory = new URL("../content/", import.meta.url);
const wikiDirectory = new URL("Horika%20Express%20Wiki/", contentDirectory);
const approvedSources = Object.freeze(["showcase-faq.md"]);
const destination = new URL("../lib/support/public-answers.generated.mjs", import.meta.url);
const topics = ["greeting", "business", "coverage", "location", "catalog", "minimumOrder", "ordering", "registration", "orderStatus", "payment"];
const locales = ["fr", "de", "en", "ru", "ar"];
export function compileApprovedPublicFaq(readSource) {
  const entries = {};
  for (const filename of approvedSources) {
    if (!/^[a-z0-9][a-z0-9-]*\.md$/u.test(filename)) throw new Error("Invalid approved FAQ filename");
    let topic;
    for (const raw of readSource(filename).split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (!topic && !line.startsWith("## ")) continue;
      if (line.startsWith("## ")) {
        topic = line.slice(3);
        if (!topics.includes(topic) || entries[topic]) throw new Error("Unexpected or duplicate topic in " + filename + ": " + topic);
        entries[topic] = {};
        continue;
      }
      const match = /^- (fr|de|en|ru|ar): ([^\x00-\x1f<>[`\]]{1,440})$/u.exec(line);
      if (!match || entries[topic][match[1]] || /https?:|mailto:/iu.test(match[2])) throw new Error("Invalid plain-text answer in " + filename + ": " + topic);
      entries[topic][match[1]] = match[2];
    }
  }
  if (topics.some((t) => locales.some((l) => !entries[t]?.[l]))) throw new Error("All allowlisted locale/topic entries are required.");
  return entries;
}

function run() {
  if (!lstatSync(contentDirectory).isDirectory() || !lstatSync(wikiDirectory).isDirectory()) {
    throw new Error("Public wiki must be a regular repository directory.");
  }
  const entries = compileApprovedPublicFaq((filename) => {
    const source = new URL(filename, wikiDirectory);
    if (!lstatSync(source).isFile()) throw new Error("Public FAQ source must be a regular file: " + filename);
    return readFileSync(source, "utf8");
  });
  const compiled = "// Generated from the reviewed public FAQ; do not edit by hand.\nexport const publicAnswers = " +
    "/** @type {const} */ (" + JSON.stringify(entries, null, 2) + ");\n";
  if (process.argv.includes("--check")) {
    if (readFileSync(destination, "utf8") !== compiled) throw new Error("Public FAQ is stale: run npm run support:compile and review the public diff.");
  } else {
    writeFileSync(destination, compiled);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();
