// Kindle layout: renders a text breakdown to processed/kindle/<name>.pdf. Run through index.mjs.
//
// The page is 90 x 120 mm, the 3:4 screen of a 7" Kindle, so the Kindle shows it without shrinking.
// The text is laid out chunk by chunk, stacked to fit the narrow page. Chunks are numbered through the whole text:
//   1. Title.
//   2. Full text, one block per section: every chunk on its own line, Hebrew with its translation below it, both
//      with the line's punctuation (chunkTexts). The chunks of a line stand closer together than the lines do.
//      At the left of each chunk is its number, a link to the chunk's header in the breakdown.
//   3. Breakdown, starting on a new page. For every section, its title (if it has one), then for every chunk:
//        - header: the chunk's number, the Hebrew chunk (bold) and its translation (italic) below it
//        - a card per word, never split across pages:
//            **word** (right)                 meaning (left), followed by "(lit. ...)" when it has one
//            standard spelling, small, under the word, when it has one
//            one "**part** - meaning *(label)*" per part; the label follows GRAMMAR LABELS in common.mjs;
//            the parts a part is built from follow it, indented and smaller
//            Root **ר-ו-ט** - root meaning
//            the first 3 related words from roots.json that aren't the word itself (relatedFor), each as
//            relatedHtml in common.mjs lays it out
//
// Not rendered: id, kind.
//
// Fails, without writing that text's PDF, on a word whose root is missing from roots.json or on a grammar
// value with no readable name in common.mjs (e.g. one newly added to the schema).

import { join } from "node:path";
import { escape, htmlPage, meaningText, partsHtml, relatedFor, relatedHtml, ROOT, standardHtml, wordRoot } from "./common.mjs";

// ---------------------------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------------------------

const CSS = `
@page { size: 90mm 120mm; margin: 6mm 6mm 7mm; }
body {
  font-family: "Noto Serif Hebrew", "Times New Roman", serif;
  font-size: 10pt;
  line-height: 1.3;
  color: #000;
  background: #fff;
  margin: 0;
}
h1 { font-size: 20pt; text-align: center; margin: 30mm 0 0; break-after: page; }
/* Keep a section title on the same page as the start of its section. */
h2 { font-size: 14pt; text-align: center; margin: 0 0 3mm; break-before: page; break-after: avoid; }
.he { direction: rtl; text-align: right; }
/* Whole text up front, then the breakdown starts on a new page. */
section.full-text { break-after: page; }
.full-text .stanza { margin-bottom: 4mm; }
.full-text .line { margin-bottom: 4mm; }
.full-text .pair { display: flex; margin-bottom: 1.5mm; break-inside: avoid; }
.full-text .pair > div { flex: 1; }
.full-text .he { font-size: 14pt; }
.full-text .en { font-style: italic; margin-top: 0.5mm; }
/* The link fills the whole height of its chunk, to be easy to tap. */
.full-text .note { flex: 0 0 9mm; color: #000; font-size: 11pt; font-weight: bold; padding-top: 1.5mm; }
/* Chunk header, kept with its first card. */
.chunk {
  border-top: 1.5pt solid #000;
  border-bottom: 1.5pt solid #000;
  padding: 1.5mm 0;
  margin: 4mm 0 0;
  break-inside: avoid;
  break-after: avoid;
}
h2 + .chunk { margin-top: 0; }
.chunk .number { float: left; font-size: 11pt; font-weight: bold; margin-right: 3mm; }
.chunk .he { font-size: 15pt; font-weight: bold; }
.chunk .en { clear: left; font-style: italic; margin-top: 1.5mm; }
/* Word cards, separated by thin rules. */
.word { padding: 1.5mm 0; border-bottom: 0.5pt solid #888; break-inside: avoid; }
/* The next chunk's header has its own rule, so the card before it doesn't need one. */
.word:has(+ .chunk) { border-bottom: none; }
.word-head { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; }
.word-head .he { font-size: 17pt; font-weight: bold; white-space: nowrap; }
.word-head .meaning { font-weight: bold; }
.word-head .standard { display: block; font-size: 11pt; font-weight: normal; color: #444; }
.parts, .root, .related { margin-top: 0.8mm; }
.parts div, .related .example { padding-left: 3mm; text-indent: -3mm; }
/* Parts a part is built from: indented under it, smaller. */
.parts .nested { padding-left: 3mm; text-indent: 0; font-size: 85%; }
.parts .nested strong { font-size: 10pt; }
.word strong { font-size: 12pt; }
.word-head strong { font-size: inherit; }
.related { font-size: 9pt; }
.related strong { font-size: 11pt; }
.related .example { margin-top: 0.6mm; }
.related .sub { font-size: 8pt; color: #333; text-indent: 0; }
.related .sub strong { font-size: 10pt; }
.related .src, .related .tag { color: #555; font-style: italic; }
.related .tag { font-size: 8pt; }
.label { color: #333; }
`;

function wordCard(word, roots, file) {
  const root = wordRoot(word, roots, file);
  const related = relatedFor(word, root);
  return (
    `<div class="word">` +
    `<div class="word-head"><span class="meaning">${escape(meaningText(word))}</span>` +
    `<span class="he" dir="rtl">${escape(word.hebrew)}${standardHtml(word)}</span></div>` +
    `<div class="parts">${partsHtml(word.parts)}</div>` +
    (root ? `<div class="root">Root <strong>${escape(word.root)}</strong> - ${escape(root.meaning)}</div>` : "") +
    (related.length
      ? `<div class="related">${related.map(relatedHtml).join("")}</div>`
      : "") +
    `</div>`
  );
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
function chunkTexts(line, file) {
  const hebrew = split(line.hebrew, line.chunks.map((c) => c.hebrew));
  if (!hebrew) throw new Error(`${file}: the chunks of "${line.hebrew}" are not all in it, in order`);
  const translations = line.chunks.map((c) => c.translation);
  const english = split(line.translation, translations) ?? translations;
  return hebrew.map((he, i) => ({ hebrew: he, translation: english[i] }));
}

function fullText(sections, file) {
  let number = 0;
  const pair = ({ hebrew, translation }) => {
    number++;
    return (
      `<div class="pair"><a class="note" href="#chunk-${number}">${number}</a>` +
      `<div><div class="he" dir="rtl">${escape(hebrew)}</div>` +
      `<div class="en">${escape(translation)}</div></div></div>`
    );
  };
  const stanzas = sections.map((section) => {
    const lines = section.lines.map((l) => `<div class="line">${chunkTexts(l, file).map(pair).join("")}</div>`);
    return `<div class="stanza">${lines.join("")}</div>`;
  });
  return `<section class="full-text">${stanzas.join("")}</section>`;
}

// The breakdown's chunks are numbered in the same order as the full text's, so each number links to its own chunk.
function breakdown(sections, roots, file) {
  let number = 0;
  const chunkBreakdown = (chunk) => {
    number++;
    return (
      `<div class="chunk" id="chunk-${number}"><span class="number">${number}</span>` +
      `<div class="he" dir="rtl">${escape(chunk.hebrew)}</div>` +
      `<div class="en">${escape(chunk.translation)}</div></div>` +
      chunk.words.map((w) => wordCard(w, roots, file)).join("")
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

function toHtml(text, roots, file) {
  return htmlPage(
    text.title,
    CSS,
    `<h1>${escape(text.title)}</h1>${fullText(text.sections, file)}${breakdown(text.sections, roots, file)}`,
  );
}

export default { outDir: join(ROOT, "processed", "kindle"), toHtml };
