// A4 layout: renders a text breakdown to processed/pdf/<name>.pdf. Run through index.mjs.
//
// Page layout:
//   1. Title.
//   2. Full text, one block per section: every chunk on its own row, Hebrew on the left and translation on the
//      right, both with the line's punctuation (chunkTexts). The chunks of a line stand closer together than the
//      lines do. Between the two is the number of the page the chunk's breakdown starts on, which is also a link to it.
//   3. Breakdown, starting on a new page. For every section, its title (if it has one), then for every chunk:
//        - header: the Hebrew chunk (bold) next to its translation (italic)
//        - table:  Hebrew | Meaning | Word Breakdown | Root | Root Meaning | Other Root Words
//
// Every page has its number at the bottom (needs Chrome 131 or later).
//
// Table cells:
//   Hebrew            **word**, with its standard spelling in small type under it when it has one
//   Meaning           meaning in context, followed by "(lit. ...)" when the word has a literal meaning
//   Word Breakdown    one "**part** - meaning *(label)*" line per part; the label follows GRAMMAR LABELS in
//                     common.mjs and is left out when it is empty; the parts a part is built from follow it,
//                     indented and smaller
//   Root              **ר-ו-ט**, empty for words without a root
//   Root Meaning      meaning from roots.json
//   Other Root Words  the first 3 related words from roots.json that aren't the word itself (relatedFor),
//                     each as relatedHtml in common.mjs lays it out
//
// Not rendered: id, hebrewTitle, kind.
//
// Fails, without writing that text's PDF, on a word whose root is missing from roots.json or on a grammar
// value with no readable name in common.mjs (e.g. one newly added to the schema).

import { join } from "node:path";
import { chunkTexts, escape, htmlPage, meaningText, partsHtml, relatedFor, relatedHtml, ROOT, standardHtml, wordRoot } from "./common.mjs";

// ---------------------------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------------------------

const CSS = `
@page {
  size: A4 landscape;
  margin: 12mm 12mm 15mm;
  @bottom-center { content: counter(page); font-family: "Noto Serif Hebrew", serif; font-size: 11pt; }
}
body {
  font-family: "Noto Serif Hebrew", "Times New Roman", serif;
  font-size: 11pt;
  color: #111;
  background: #fff;
}
h1 { font-size: 20pt; text-align: center; margin: 0 0 8mm; }
/* Keep a section title on the same page as the start of its section. */
h2 { font-size: 15pt; text-align: center; margin: 8mm 0 2mm; break-after: avoid; }
/* Chunk header: Hebrew on the left, translation on the right, meeting in the middle. */
div.chunk-row {
  display: flex;
  align-items: baseline;
  gap: 8mm;
  margin: 8mm 0 3mm;
  break-after: avoid;
}
div.chunk-row .verse {
  flex: 1;
  direction: rtl;
  text-align: right;
  font-size: 18pt;
  margin: 0;
}
div.chunk-row .translation {
  flex: 1;
  font-size: 12pt;
  color: #444;
  margin: 0;
}
/* Whole text up front: Hebrew left, page number in the middle, translation right, then the breakdown starts on a new page. */
section.full-text { break-after: page; }
.full-text .stanza { margin-bottom: 6mm; break-inside: avoid; }
/* The page column has a fixed width, so that filling in the numbers doesn't move anything. */
.full-text .line {
  display: grid;
  grid-template-columns: 1fr 14mm 1fr;
  column-gap: 4mm;
  row-gap: 0.5mm;
  align-items: baseline;
  margin-bottom: 2.5mm;
}
.full-text .page { font-size: 11pt; color: #111; text-align: center; white-space: nowrap; }
.full-text .he { direction: rtl; text-align: right; font-size: 15pt; }
.full-text .en { font-size: 12pt; font-style: italic; color: #444; }
table { width: 100%; border-collapse: collapse; margin-bottom: 4mm; }
th, td { border: 1px solid #bbb; padding: 4px 6px; vertical-align: top; }
th { background: #f0ece4; font-size: 10pt; text-align: left; }
tr { break-inside: avoid; }
/* Hebrew word and root columns read right to left, in a larger size. */
td:nth-child(1), td:nth-child(4) { direction: rtl; text-align: right; font-size: 15pt; white-space: nowrap; }
/* Enlarge the Hebrew parts of the mixed Hebrew/English cells. */
td:nth-child(3) strong, td:nth-child(6) strong { font-size: 13pt; }
td:nth-child(1) { width: 11%; }
td .standard { display: block; font-size: 11pt; color: #444; }
td:nth-child(2) { width: 14%; }
td:nth-child(3) { width: 31%; }
td:nth-child(4) { width: 9%; }
td:nth-child(5) { width: 14%; }
/* Parts a part is built from: indented under it, smaller. */
td .nested { padding-left: 4mm; font-size: 85%; }
td .nested strong { font-size: 11pt; }
td .example + .example { margin-top: 3px; }
td .sub { padding-left: 4mm; font-size: 9pt; color: #333; }
td .sub strong { font-size: 11pt; }
td .src, td .tag { color: #555; font-style: italic; }
td .tag { font-size: 9pt; }
`;

const COLUMNS = ["Hebrew", "Meaning", "Word Breakdown", "Root", "Root Meaning", "Other Root Words"];

function wordRow(word, roots, file) {
  const root = wordRoot(word, roots, file);

  const cells = [
    `<strong>${escape(word.hebrew)}</strong>${standardHtml(word)}`,
    escape(meaningText(word)),
    partsHtml(word.parts),
    root ? `<strong>${escape(word.root)}</strong>` : "",
    root ? escape(root.meaning) : "",
    relatedFor(word, root).map(relatedHtml).join(""),
  ];
  return `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
}

function fullText(sections, file, pages) {
  let number = 0;
  const row = ({ hebrew, translation }) => {
    const id = `chunk-${++number}`;
    return (
      `<div class="he" dir="rtl">${escape(hebrew)}</div>` +
      `<a class="page" href="#${id}">p. ${pages?.get(id) ?? "0"}</a>` +
      `<div class="en">${escape(translation)}</div>`
    );
  };
  const stanzas = sections.map((section) => {
    const lines = section.lines.map((l) => `<div class="line">${chunkTexts(l, file).map(row).join("")}</div>`);
    return `<div class="stanza">${lines.join("")}</div>`;
  });
  return `<section class="full-text">${stanzas.join("")}</section>`;
}

// The breakdown's chunks are numbered in the same order as the full text's, so each link leads to its own chunk.
function breakdown(sections, roots, file) {
  let number = 0;
  const head = `<tr>${COLUMNS.map((c) => `<th>${c}</th>`).join("")}</tr>`;
  const chunkBreakdown = (chunk) => {
    const rows = chunk.words.map((w) => wordRow(w, roots, file)).join("");
    return (
      `<div class="chunk-row" id="chunk-${++number}"><p class="verse" dir="rtl"><strong>${escape(chunk.hebrew)}</strong></p>` +
      `<p class="translation"><em>${escape(chunk.translation)}</em></p></div>` +
      `<table><thead>${head}</thead><tbody>${rows}</tbody></table>`
    );
  };
  return sections
    .map(
      (section) =>
        (section.title ? `<h2>${escape(section.title)}</h2>` : "") +
        section.lines.flatMap((line) => line.chunks).map(chunkBreakdown).join(""),
    )
    .join("");
}

function toHtml(text, roots, file, pages) {
  return htmlPage(
    text.title,
    CSS,
    `<h1>${escape(text.title)}</h1>${fullText(text.sections, file, pages)}${breakdown(text.sections, roots, file)}`,
  );
}

export default { outDir: join(ROOT, "processed", "pdf"), toHtml, printsPageNumbers: true };
