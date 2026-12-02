// Check the JSON data in processed/json/ against the schemas in data/schema/ and for problems a schema can't catch.
//
// Usage:
//   node scripts/check-data.mjs                # roots.json and every text in processed/json/
//
// Checks:
//   - no object has the same key twice (JSON parsers silently keep only the last one)
//   - roots.json matches roots.schema.json, every text matches text.schema.json
//   - no root has both homonyms and senses or related words of its own (reported more clearly than the schema does)
//   - no root lists two homonyms with the same id
//   - every word's root exists in roots.json, and the word names one of its homonyms exactly when the root has homonyms
//   - every root and every homonym is used by a word in a text
//   - no root or homonym lists the same related example twice
//   - a related example with a phrase is one of the phrase's words
//   - every word with a root has at least 2 related words left to show once the word itself is left out (relatedFor)
//   - a line's clauses, in order, cover the whole line, with only punctuation, spaces and a blessing's abbreviated opening between them
//   - a clause's words, in order, make up the whole clause, with only punctuation and spaces between them

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv/dist/2020.js";
import { meaningGroups, relatedFor, rootGroup } from "./render/common.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCHEMA_DIR = join(ROOT, "data", "schema");
const JSON_DIR = join(ROOT, "processed", "json");
const ROOTS_FILE = "roots.json";

const errors = [];
const report = (file, message) => errors.push(`${file}: ${message}`);

// Returns the path of every key that appears twice in the same object, e.g. "sections/0/lines/1/words/2/meaning".
function duplicateKeys(src) {
  const found = [];
  let i = 0;
  const skipWs = () => { while (/\s/.test(src[i])) i++; };
  const readString = () => {
    const start = i++;
    while (src[i] !== '"') i += src[i] === "\\" ? 2 : 1;
    return JSON.parse(src.slice(start, ++i));
  };
  const readValue = (path) => {
    skipWs();
    if (src[i] === "{") {
      const keys = new Set();
      i++;
      for (skipWs(); src[i] !== "}"; skipWs()) {
        if (src[i] === ",") { i++; skipWs(); }
        const key = readString();
        if (keys.has(key)) found.push([...path, key].join("/"));
        keys.add(key);
        skipWs();
        i++; // ':'
        readValue([...path, key]);
      }
      i++;
    } else if (src[i] === "[") {
      i++;
      for (let n = 0; (skipWs(), src[i] !== "]"); n++) {
        if (src[i] === ",") i++;
        readValue([...path, n]);
      }
      i++;
    } else if (src[i] === '"') {
      readString();
    } else {
      while (i < src.length && !/[\s,\]}]/.test(src[i])) i++;
    }
  };
  readValue([]);
  return found;
}

function load(file) {
  const src = readFileSync(join(JSON_DIR, file), "utf8");
  let data;
  try {
    data = JSON.parse(src);
  } catch (e) {
    report(file, `invalid JSON: ${e.message}`);
    return null;
  }
  for (const path of duplicateKeys(src)) report(file, `duplicate key "${path}"`);
  return data;
}

const ajv = new Ajv({ allErrors: true });
for (const name of ["text", "roots"]) {
  ajv.addSchema(JSON.parse(readFileSync(join(SCHEMA_DIR, `${name}.schema.json`), "utf8")));
}
function validate(file, schema, data) {
  const check = ajv.getSchema(schema);
  if (check(data)) return;
  for (const e of check.errors) report(file, `${e.instancePath || "/"} ${e.message} ${JSON.stringify(e.params)}`);
}

const roots = load(ROOTS_FILE) ?? {};
validate(ROOTS_FILE, "roots.schema.json", roots);
for (const [root, entry] of Object.entries(roots)) {
  if (entry.homonyms && ("senses" in entry || "related" in entry)) report(ROOTS_FILE, `${root} has homonyms and also senses or related words of its own`);
  const ids = (entry.homonyms ?? []).map((h) => h.id);
  for (const id of new Set(ids)) if (ids.indexOf(id) !== ids.lastIndexOf(id)) report(ROOTS_FILE, `${root} lists homonym ${id} twice`);
  for (const { id, related = [] } of meaningGroups(entry)) {
    const name = id ? `${root} (${id})` : root;
    const seen = new Set();
    for (const { example, phrase } of related) {
      if (seen.has(example)) report(ROOTS_FILE, `${name} lists related example ${example} twice`);
      seen.add(example);
      if (phrase && !phrase.hebrew.split(/[\s־]+/u).includes(example)) report(ROOTS_FILE, `${name}: phrase ${phrase.hebrew} doesn't contain example ${example}`);
    }
  }
}
// Every root, and every homonym as "root (id)", that a word in a text uses.
const used = new Set();

// Text left over after taking `pieces` out of `whole` in order, or null if a piece isn't found.
function leftover(whole, pieces) {
  let rest = "";
  let cursor = 0;
  for (const piece of pieces) {
    const at = whole.indexOf(piece, cursor);
    if (at < 0) return null;
    rest += whole.slice(cursor, at);
    cursor = at + piece.length;
  }
  return rest + whole.slice(cursor);
}

// Reports a standard spelling that is the same as the word, or that differs from it by more than added ו and י letters.
function checkStandard(file, word) {
  if (typeof word.standard !== "string") return;
  if (word.standard === word.hebrew) return report(file, `standard spelling of ${word.hebrew} is the same as the word`);
  const letters = (s) => s.replace(/[\u0591-\u05BD\u05BF-\u05C7]/gu, ""); // keep letters and maqaf
  const text = letters(word.hebrew);
  let i = 0;
  for (const ch of letters(word.standard)) {
    if (ch === text[i]) i++;
    else if (ch !== "ו" && ch !== "י") return report(file, `standard spelling ${word.standard} of ${word.hebrew} changes more than ו and י`);
  }
  if (i < text.length) report(file, `standard spelling ${word.standard} of ${word.hebrew} leaves out letters of the word`);
}

// A blessing's opening formula, written abbreviated in the line and left out of its clauses.
const BLESSING_OPENING = "בא״י אמ״ה";

// Reports a line whose clauses don't cover it, and a clause whose words don't make it up.
function checkClauses(file, line) {
  if (typeof line.hebrew !== "string" || !Array.isArray(line.clauses)) return;
  const clauses = line.clauses.filter((c) => typeof c.hebrew === "string");
  const between = leftover(line.hebrew, clauses.map((c) => c.hebrew))?.replace(BLESSING_OPENING, "") ?? null;
  if (between === null) report(file, `the clauses of "${line.hebrew}" are not all in it, in order`);
  else if (/[^\s,.:;!?׃]/u.test(between)) report(file, `"${between.trim()}" of "${line.hebrew}" is in none of its clauses`);
  for (const clause of clauses) {
    if (!Array.isArray(clause.words)) continue;
    const rest = leftover(clause.hebrew, clause.words.map((w) => w.hebrew));
    if (rest === null) report(file, `the words of clause "${clause.hebrew}" are not all in it, in order`);
    else if (/[^\s,.:;!?׃]/u.test(rest)) report(file, `"${rest.trim()}" of clause "${clause.hebrew}" is in none of its words`);
  }
}

// Reports a word whose root is missing, whose homonym doesn't match its root, or that has fewer than 2 related
// words to show besides itself.
function checkRoot(file, word) {
  const entry = roots[word.root];
  if (!entry) return report(file, `root ${word.root} of ${word.hebrew} is missing from ${ROOTS_FILE}`);
  const ids = (entry.homonyms ?? []).map((h) => h.id);
  if (ids.length && !ids.includes(word.homonym)) return report(file, `${word.hebrew} must name one of the homonyms of ${word.root} (${ids.join(", ")}), not ${word.homonym ?? "none"}`);
  if (!ids.length && word.homonym) return report(file, `${word.hebrew} names homonym ${word.homonym}, but ${word.root} has no homonyms`);
  used.add(word.root);
  if (word.homonym) used.add(`${word.root} (${word.homonym})`);
  const group = rootGroup(word, roots, file);
  if (relatedFor(word, group).length < 2) report(file, `${word.hebrew} has fewer than 2 related words of ${word.root} to show besides itself`);
}

const textFiles = readdirSync(JSON_DIR).filter((f) => f.endsWith(".json") && f !== ROOTS_FILE).sort();
for (const file of textFiles) {
  const text = load(file);
  if (!text) continue;
  validate(file, "text.schema.json", text);
  for (const section of text.sections ?? []) {
    for (const line of section.lines ?? []) {
      for (const word of (line.clauses ?? []).flatMap((c) => c.words ?? [])) {
        if (word.root) checkRoot(file, word);
        checkStandard(file, word);
      }
      checkClauses(file, line);
    }
  }
}

for (const [root, entry] of Object.entries(roots)) {
  if (!used.has(root)) report(ROOTS_FILE, `no word in a text has the root ${root}`);
  else for (const { id } of entry.homonyms ?? []) if (!used.has(`${root} (${id})`)) report(ROOTS_FILE, `no word in a text comes from homonym ${id} of ${root}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log(`OK: ${ROOTS_FILE} and ${textFiles.length} text(s) checked.`);
