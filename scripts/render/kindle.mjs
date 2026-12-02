// Kindle layout: renders a text breakdown to processed/kindle/<name>.pdf. Run through index.mjs.
//
// The page is 90 x 120 mm, the 3:4 screen of a 7" Kindle, so the Kindle shows it without shrinking.
// Same content as a4.mjs, stacked to fit the narrow page instead of laid out as a table:
//   1. Title.
//   2. Full text: every line, Hebrew with its translation below it, one block per section.
//   3. Breakdown, starting on a new page. For every section, its title (if it has one), then for every line:
//        - header: the Hebrew line (bold) with its translation (italic) below it
//        - a card per word, never split across pages:
//            **word** (right)                 meaning (left), followed by "(lit. ...)" when it has one
//            standard spelling, small, under the word, when it has one
//            one "**part** - meaning *(label)*" per part; the label follows GRAMMAR LABELS in common.mjs;
//            the parts a part is built from follow it, indented and smaller
//            Root **ר-ו-ט** - the senses of the homonym the word comes from (rootGroup), then, for a root
//            with homonyms, "Other meanings: ..." with the senses of its other homonyms, smaller
//            the first 3 related words from roots.json that aren't the word itself (relatedFor), each as
//            relatedHtml in common.mjs lays it out
//
// Not rendered: id, kind.
//
// Fails, without writing that text's PDF, on a word whose root or homonym is missing from roots.json or on a grammar
// value with no readable name in common.mjs (e.g. one newly added to the schema).

import { join } from "node:path";
import { escape, htmlPage, lineWords, meaningText, otherMeaningsText, partsHtml, relatedFor, relatedHtml, ROOT, rootGroup, sensesText, standardHtml } from "./common.mjs";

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
.full-text .pair { margin-bottom: 2mm; break-inside: avoid; }
.full-text .he { font-size: 14pt; }
.full-text .en { font-style: italic; margin-top: 1.5mm; }
/* Line header, kept with its first card. */
.verse {
  border-top: 1.5pt solid #000;
  border-bottom: 1.5pt solid #000;
  padding: 1.5mm 0;
  margin: 4mm 0 0;
  break-inside: avoid;
  break-after: avoid;
}
h2 + .verse { margin-top: 0; }
.verse .he { font-size: 15pt; font-weight: bold; }
.verse .en { font-style: italic; margin-top: 1.5mm; }
/* Word cards, separated by thin rules. */
.word { padding: 1.5mm 0; border-bottom: 0.5pt solid #888; break-inside: avoid; }
/* The next line's header has its own rule, so the card before it doesn't need one. */
.word:has(+ .verse) { border-bottom: none; }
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
.other { font-size: 8pt; color: #555; }
.label { color: #333; }
`;

function wordCard(word, roots, file) {
  const root = rootGroup(word, roots, file);
  const others = root && otherMeaningsText(root);
  const related = relatedFor(word, root);
  return (
    `<div class="word">` +
    `<div class="word-head"><span class="meaning">${escape(meaningText(word))}</span>` +
    `<span class="he" dir="rtl">${escape(word.hebrew)}${standardHtml(word)}</span></div>` +
    `<div class="parts">${partsHtml(word.parts)}</div>` +
    (root ? `<div class="root">Root <strong>${escape(word.root)}</strong> - ${escape(sensesText(root.senses))}</div>` : "") +
    (others ? `<div class="other">Other meanings: ${escape(others)}</div>` : "") +
    (related.length
      ? `<div class="related">${related.map(relatedHtml).join("")}</div>`
      : "") +
    `</div>`
  );
}

function lineBreakdown(line, roots, file) {
  const header =
    `<div class="verse"><div class="he" dir="rtl">${escape(line.hebrew)}</div>` +
    `<div class="en">${escape(line.translation)}</div></div>`;
  return header + lineWords(line).map((w) => wordCard(w, roots, file)).join("");
}

function fullText(sections) {
  const stanzas = sections.map((section) => {
    const pairs = section.lines
      .map(
        (l) =>
          `<div class="pair"><div class="he" dir="rtl">${escape(l.hebrew)}</div>` +
          `<div class="en">${escape(l.translation)}</div></div>`,
      )
      .join("");
    return `<div class="stanza">${pairs}</div>`;
  });
  return `<section class="full-text">${stanzas.join("")}</section>`;
}

function toHtml(text, roots, file) {
  const breakdown = text.sections
    .map(
      (section) =>
        (section.title ? `<h2>${escape(section.title)}</h2>` : "") +
        section.lines.map((line) => lineBreakdown(line, roots, file)).join(""),
    )
    .join("");

  return htmlPage(text.title, CSS, `<h1>${escape(text.title)}</h1>${fullText(text.sections)}${breakdown}`);
}

export default { outDir: join(ROOT, "processed", "kindle"), toHtml };
