// Shared by the layouts that render the text breakdowns in processed/json/ to PDFs with headless Google Chrome:
// a4.mjs (A4 tables) and kindle.mjs (Kindle-sized cards). Each layout supplies its own HTML;
// this file has the grammar labels, the HTML helpers and the command-line driver used by index.mjs.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PDFDocument, PDFName } from "pdf-lib";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const JSON_DIR = join(ROOT, "processed", "json");
const ROOTS_FILE = join(JSON_DIR, "roots.json");
export const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// ---------------------------------------------------------------------------------------------
// GRAMMAR LABELS
//
// The JSON stores every grammatical fact; only these get printed after a part's meaning:
//
//   verb        (Binyan, form, whichever of person, gender, number, construct it has)
//                                                                  (Pa'al, past, 3rd masc. sg.)
//                                                                  (Pa'al, participle, masc. pl. construct)
//                                                                  (Pi'el, infinitive construct)
//   noun        (noun, gender number [construct])                  (noun, fem. sg. construct)
//   adjective   (adjective, gender number [construct])             (adjective, fem. sg.)
//   pronoun,    (gender number), only when the English meaning hides what Hebrew marks:
//   pronoun-      you/your, it/its (deprecated), they/them/their, and the demonstratives this/that/those.
//   suffix        Never for I/me/we/us, he/him/his, she/her or "these" (see LABELED_PRONOUNS).
//   conjunction (vav consecutive) for a vav that flips the tense, no label otherwise
//   all others  no label: prepositions, articles, particles, adverbs, numerals, names.
//
// LANGUAGE IS NEVER HIDDEN. The rules above only filter the grammar fields. A part's language
// (when not Hebrew) is always appended to its label, whatever its part of speech:
//   (adjective, masc. sg., Aramaic)
// ---------------------------------------------------------------------------------------------

const BINYANIM = {
  paal: "Pa'al",
  nifal: "Nif'al",
  piel: "Pi'el",
  pual: "Pu'al",
  hifil: "Hif'il",
  hofal: "Hof'al",
  hitpael: "Hitpa'el",
};

const LANGUAGES = { aramaic: "Aramaic", greek: "Greek", latin: "Latin", persian: "Persian" };

const PERSONS = { 1: "1st", 2: "2nd", 3: "3rd" };
const GENDERS = { masc: "masc.", fem: "fem.", common: "common" };
const NUMBERS = { sg: "sg.", pl: "pl.", dual: "dual" };

// English pronouns whose gender and number the reader can't tell from the English alone.
const LABELED_PRONOUNS = new Set([
  "you", "your", "yours", "yourself", "yourselves",
  // Deprecated: parts translate a masculine or feminine pronoun as he or she, never "it", so these
  // no longer match. Kept in case parts go back to "it".
  "it", "its", "itself",
  "they", "them", "their", "theirs", "themselves",
  "this", "that", "those",
]);

// The readable name of a field's value, or undefined if the part doesn't have the field.
// Fails on a value with no name (e.g. one newly added to the schema) rather than silently dropping it.
function readable(names, part, field) {
  const value = part[field];
  if (value === undefined) return undefined;
  if (!Object.hasOwn(names, value)) throw new Error(`No readable name for ${field} "${value}" of ${part.hebrew}`);
  return names[value];
}

// "3rd masc. pl. construct": whichever of person, gender, number and construct the part has.
function inflection(part, { person = false } = {}) {
  return [
    person && readable(PERSONS, part, "person"),
    readable(GENDERS, part, "gender"),
    readable(NUMBERS, part, "number"),
    part.construct && "construct",
  ]
    .filter(Boolean)
    .join(" ");
}

// The text inside the parentheses after a part, or "" for no label: the structured label and language.
function grammarLabel(part) {
  return [structuredLabel(part), readable(LANGUAGES, part, "language")].filter(Boolean).join(", ");
}

function structuredLabel(part) {
  switch (part.pos) {
    case "verb":
      return [readable(BINYANIM, part, "binyan"), part.form.replace("-", " "), inflection(part, { person: true })]
        .filter(Boolean)
        .join(", ");
    case "noun":
    case "adjective":
      return `${part.pos}, ${inflection(part)}`;
    case "pronoun":
    case "pronoun-suffix": {
      const words = part.meaning.toLowerCase().match(/[a-z]+/g) ?? [];
      return words.some((w) => LABELED_PRONOUNS.has(w)) ? inflection(part) : "";
    }
    case "conjunction":
      return part.consecutive ? "vav consecutive" : "";
    default:
      return "";
  }
}

// ---------------------------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------------------------

export const escape = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The word's standard spelling, in a small line under the word, or nothing when it has none.
export const standardHtml = ({ standard }) =>
  standard ? `<span class="standard" dir="rtl">${escape(standard)}</span>` : "";

// "meaning (lit. literal)", or just the meaning when the word has no literal meaning.
export const meaningText = ({ meaning, literal }) => (literal ? `${meaning} (lit. ${literal})` : meaning);

// "**hebrew** - meaning", the format of both the word breakdown and the other root words.
export const gloss = ({ hebrew, meaning }) => `<strong>${escape(hebrew)}</strong> - ${escape(meaning)}`;

// "**part** - meaning *(label)*", the label left out when it is empty.
export function partGloss(part) {
  const label = grammarLabel(part);
  return label ? `${gloss(part)} <em>(${escape(label)})</em>` : gloss(part);
}

// One <div> per part, "**part** - meaning *(label)*" followed by after(parts, i). A part built from smaller
// parts is followed by a <div class="nested"> holding their lines the same way, for the layout to indent.
export function partsHtml(parts, after = () => "") {
  return parts
    .map(
      (p, i) =>
        `<div>${partGloss(p)}${after(parts, i)}</div>` +
        (p.parts ? `<div class="nested">${partsHtml(p.parts, after)}</div>` : ""),
    )
    .join("");
}

// The pieces of a line's text that hold its chunks, in order: each chunk with the punctuation after it, the first
// also with whatever comes before it (a blessing's abbreviated opening, which is in no chunk). Undefined when the
// chunks aren't all in the text, in order.
function split(text, chunks) {
  const starts = [];
  let from = 0;
  for (const chunk of chunks) {
    const at = text.indexOf(chunk, from);
    if (at < 0) return undefined;
    starts.push(at);
    from = at + chunk.length;
  }
  return chunks.map((_, i) => text.slice(i ? starts[i] : 0, starts[i + 1]).trim());
}

// The Hebrew and translation of each chunk of a line as the full text shows them, with the line's punctuation.
// The line's translation can't always be divided, since English may order the words differently or put the final
// punctuation inside a closing quotation mark; the chunks' own translations are used then.
export function chunkTexts(line, file) {
  const hebrew = split(line.hebrew, line.chunks.map((c) => c.hebrew));
  if (!hebrew) throw new Error(`${file}: the chunks of "${line.hebrew}" are not all in it, in order`);
  const translations = line.chunks.map((c) => c.translation);
  const english = split(line.translation, translations) ?? translations;
  return hebrew.map((he, i) => ({ hebrew: he, translation: english[i] }));
}

// The word's entry in roots.json, or undefined for a word without a root. Fails on a root missing from roots.json.
export function wordRoot(word, roots, file) {
  const root = word.root && roots[word.root];
  if (word.root && !root) throw new Error(`${file}: root ${word.root} of ${word.hebrew} is not in roots.json`);
  return root;
}

// The related words of a word's root to show with the word: at most the first 3, leaving out any whose
// example is spelled the same as the word, its standard spelling or any of its parts, nested parts included
// (a maqaf at either end is ignored).
export function relatedFor(word, root) {
  const bare = (s) => s.replace(/^־|־$/g, "");
  const forms = new Set([bare(word.hebrew)]);
  if (word.standard) forms.add(bare(word.standard));
  const addParts = (parts = []) => parts.forEach((p) => { forms.add(bare(p.hebrew)); addParts(p.parts); });
  addParts(word.parts);
  return (root?.related ?? []).filter((r) => !forms.has(r.example)).slice(0, 3);
}

// One related word: "**example** - meaning" on its first line, then by its type:
//   jewish   its phrase "**phrase** - meaning" when it has one, then "*transliteration*: explanation"
//   text     its phrase "**phrase** - meaning (source)" when it has one; otherwise "(source)" ends the first line
//   modern   "(modern)" ends the first line
// The lines after the first are in <div class="sub">, the source in <span class="src">, "(modern)" in <span class="tag">.
export function relatedHtml(r) {
  const he = (s) => `<strong dir="rtl">${escape(s)}</strong>`;
  const phrase = r.phrase && `${he(r.phrase.hebrew)} - ${escape(r.phrase.meaning)}`;
  const source = r.source && `<span class="src">(${escape(r.source)})</span>`;
  let head = `${he(r.example)} - ${escape(r.meaning)}`;
  const sub = [];
  if (r.type === "jewish") {
    if (phrase) sub.push(phrase);
    sub.push(`<em>${escape(r.transliteration)}</em>: ${escape(r.explanation)}`);
  } else if (r.type === "text") {
    if (phrase) sub.push(`${phrase} ${source}`);
    else head += ` ${source}`;
  } else {
    head += ` <span class="tag">(modern)</span>`;
  }
  return `<div class="example">${head}${sub.map((l) => `<div class="sub">${l}</div>`).join("")}</div>`;
}

// A whole HTML document with the Hebrew web font loaded.
export function htmlPage(title, css, body) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escape(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+Hebrew:wght@400;700&display=block">
<style>${css}</style></head>
<body>${body}</body></html>`;
}

// ---------------------------------------------------------------------------------------------
// COMMAND LINE
//
// Renders every text in processed/json/, or the files given as arguments, in every layout.
// (The Anki deck in scripts/anki/ isn't printed with Chrome, so it shares only loadTexts.)
// A layout is { outDir, toHtml, printsPageNumbers, directLinks }: toHtml(text, roots, fileName, pages) returns the whole HTML
// document of one text, rendered to <outDir>/<name>.pdf.
// A layout with printsPageNumbers prints the page numbers its links lead to. They are known only once the text is
// laid out, so it is rendered twice: first without pages, then with pages, a Map from each link's target id to its
// page number. The numbers must not change the layout; it fails, without writing the PDF, when they do.
// A layout with directLinks gets links that hold their target's page and position. Chrome's links hold only the
// target's name, which the Kindle doesn't follow.
// ---------------------------------------------------------------------------------------------

export async function main(layouts) {
  if (!existsSync(CHROME)) {
    console.error(`Google Chrome not found at ${CHROME}. Set CHROME_PATH to its executable.`);
    process.exit(1);
  }

  const { files, roots } = loadTexts(process.argv.slice(2));
  for (const { outDir } of layouts) mkdirSync(outDir, { recursive: true });
  const workDir = mkdtempSync(join(tmpdir(), "render-"));
  try {
    for (const file of files) for (const layout of layouts) await convert(file, roots, workDir, layout);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

// The JSON files to convert and the parsed roots.json: the files given as arguments, or every text in
// processed/json/. Exits when there is nothing to convert. Also used by the Anki deck (scripts/anki/).
export function loadTexts(args) {
  const files = args.length
    ? args.map((f) => resolve(f))
    : readdirSync(JSON_DIR)
        .filter((f) => f.endsWith(".json") && f !== basename(ROOTS_FILE))
        .map((f) => join(JSON_DIR, f));

  if (files.length === 0) {
    console.log("No .json texts to convert.");
    process.exit(0);
  }

  return { files, roots: JSON.parse(readFileSync(ROOTS_FILE, "utf8")) };
}

async function convert(jsonFile, roots, workDir, { outDir, toHtml, printsPageNumbers, directLinks }) {
  const name = basename(jsonFile, ".json");
  const file = basename(jsonFile);
  const workFile = join(workDir, `${name}.pdf`);
  const pdfFile = join(outDir, `${name}.pdf`);
  const text = JSON.parse(readFileSync(jsonFile, "utf8"));

  print(toHtml(text, roots, file), workFile);
  if (printsPageNumbers) {
    const pages = await linkPages(workFile);
    print(toHtml(text, roots, file, pages), workFile);
    const printed = await linkPages(workFile);
    for (const [id, page] of pages) {
      if (printed.get(id) !== page) throw new Error(`${file}: ${id} moved from page ${page} to ${printed.get(id)}`);
    }
  }
  if (directLinks) await makeLinksDirect(workFile);
  copyFileSync(workFile, pdfFile);
  console.log(`✓ ${pdfFile.replace(ROOT + "/", "")}`);
}

// Prints an HTML document to a PDF file with Chrome.
function print(html, pdfFile) {
  const htmlFile = `${pdfFile}.html`;
  writeFileSync(htmlFile, html);
  execFileSync(
    CHROME,
    [
      "--headless",
      "--disable-gpu",
      "--no-pdf-header-footer",
      "--virtual-time-budget=10000", // give the web font time to load
      `--print-to-pdf=${pdfFile}`,
      pathToFileURL(htmlFile).href,
    ],
    { stdio: "pipe" },
  );
}

// Replaces the target name in every link of a printed PDF with the target itself.
async function makeLinksDirect(pdfFile) {
  const pdf = await PDFDocument.load(readFileSync(pdfFile), { updateMetadata: false });
  const targets = pdf.catalog.lookup(PDFName.of("Dests"));
  for (const page of pdf.getPages()) {
    for (const ref of page.node.Annots()?.asArray() ?? []) {
      const link = pdf.context.lookup(ref);
      const name = link.get(PDFName.of("Dest"));
      if (name instanceof PDFName) link.set(PDFName.of("Dest"), targets.lookup(name).clone());
    }
  }
  writeFileSync(pdfFile, await pdf.save({ useObjectStreams: false }));
}

// The page number, from 1, of every element of a printed PDF that a link leads to, by the element's id.
async function linkPages(pdfFile) {
  const pdf = await PDFDocument.load(readFileSync(pdfFile));
  const pageRefs = pdf.getPages().map((p) => p.ref);
  const targets = pdf.catalog.lookup(PDFName.of("Dests"));
  return new Map(
    targets.entries().map(([id, target]) => [id.decodeText(), pageRefs.indexOf(pdf.context.lookup(target).get(0)) + 1]),
  );
}
