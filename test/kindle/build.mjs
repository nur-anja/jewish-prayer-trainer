// Test version of one text for the Kindle, to find out what it supports:
//   <name>-epub-test.epub  an EPUB with a library cover and links between the full text and the breakdown
//
// Usage: node test/kindle/build.mjs <name>   (CHROME_PATH as for scripts/render/)

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { strToU8, zipSync } from "fflate";
import { CHROME, chunkTexts, escape, htmlPage, meaningText, partsHtml, relatedFor, relatedHtml, ROOT, standardHtml, wordRoot } from "../../scripts/render/common.mjs";
import { COVER_CSS, coverHtml } from "../../scripts/render/cover.mjs";

const OUT = dirname(fileURLToPath(import.meta.url));
const [name] = process.argv.slice(2);
const json = (n) => JSON.parse(readFileSync(join(ROOT, "processed/json", `${n}.json`), "utf8"));

// --- EPUB ---
const text = json(name);
const roots = json("roots");
const file = `${name}.json`;
const FONTS = ["NotoSerifHebrew-Regular.ttf", "NotoSerifHebrew-Bold.ttf"];
const title = `${text.title} (EPUB test 7)`;
// Sizes are the Kindle PDF's, relative to its 10pt text. Whatever stands side by side is a table with a single row: the
// Kindle ignores floats and flexbox, and adds a zoom button to a table with more rows. It doesn't reliably keep blocks
// together, so every chunk of the breakdown starts a new page, to keep its header with its first word; for the full
// text, LAYOUTS are being compared. Colors are left to the Kindle where the PDF uses black, so that dark mode works.
const CSS = `
@font-face { font-family: "Noto Serif Hebrew"; src: url(NotoSerifHebrew-Regular.ttf); font-weight: normal; }
@font-face { font-family: "Noto Serif Hebrew"; src: url(NotoSerifHebrew-Bold.ttf); font-weight: bold; }
body { font-family: "Noto Serif Hebrew", serif; line-height: 1.3; margin: 0; }
h1 { font-size: 1.6em; text-align: center; margin: 0 0 1em; }
h2 { font-size: 1.4em; text-align: center; margin: 0 0 0.6em; page-break-before: always; page-break-after: avoid; }
p { margin: 0; text-indent: 0; }
a { color: inherit; }
.he, strong { font-family: "Noto Serif Hebrew", serif; }
.he { text-align: right; }
.en { font-style: italic; }
table { width: 100%; border-collapse: collapse; page-break-inside: avoid; break-inside: avoid; }
tr { page-break-inside: avoid; break-inside: avoid; }
td { padding: 0; border: none; }
.number { width: 15%; font-weight: bold; font-size: 1.1em; text-align: left; vertical-align: top; white-space: nowrap; }
.body { width: 85%; vertical-align: top; }
.keep { page-break-inside: avoid; break-inside: avoid; }
.keep table, .keep td, .keep .he { page-break-after: avoid; break-after: avoid; }
.keep .en { page-break-before: avoid; break-before: avoid; }
.pair .inline-number { display: inline-block; width: 15%; font-weight: bold; font-size: 0.8em; text-align: left; vertical-align: top; }
.pair .inline-body { display: inline-block; width: 82%; vertical-align: top; text-align: right; }
.pair .pulled { margin-left: -17.6%; }
.pair { margin: 0 0 0.45em; page-break-inside: avoid; break-inside: avoid; }
.last { margin-bottom: 1.5em; }
.pair .number { padding: 0.3em 0; }
.pair .he { font-size: 1.4em; }
/* Chunk header, kept with its first word. */
.chunk { border-top: 2px solid; border-bottom: 2px solid; padding: 0.4em 0; page-break-before: always; page-break-inside: avoid; break-inside: avoid; page-break-after: avoid; }
/* The first chunk of a section stands under the section's title, or starts the file. */
.chunk-first { page-break-before: auto; }
.chunk .number { padding: 0.2em 0; }
.chunk .he { font-size: 1.5em; font-weight: bold; }
.chunk .en { margin-top: 0.4em; }
/* Words, separated by thin rules. */
.word { border-bottom: 1px solid #888; padding: 0.5em 0; page-break-inside: avoid; break-inside: avoid; }
.word-last { border-bottom: none; }
.head td { vertical-align: bottom; }
.head .meaning { font-weight: bold; text-align: left; padding-right: 0.8em; }
.head .he { font-size: 1.7em; font-weight: bold; white-space: nowrap; }
.standard { display: block; font-size: 0.65em; font-weight: normal; }
.parts, .root, .related { margin-top: 0.25em; }
.parts div, .root, .example { padding-left: 1em; text-indent: -1em; }
.word strong { font-size: 1.2em; }
.parts .nested { padding-left: 1em; text-indent: 0; font-size: 0.85em; }
.related { font-size: 0.9em; }
.example { margin-top: 0.2em; }
.example .sub { font-size: 0.9em; text-indent: 0; padding-left: 0; }
.src, .tag { font-style: italic; }
`;
const page = (heading, body) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><meta charset="utf-8"/><title>${escape(heading)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>${body}</body></html>`;

// A chunk with its number, a link, at the left, and the translation below them, starting under the number.
const numbered = (link, hebrew, translation) =>
  `<table><tr><td class="number">${link}</td><td class="body"><p class="he" dir="rtl">${escape(hebrew)}</p></td></tr></table>` +
  `<p class="en">${escape(translation)}</p>`;

// The ways of laying out a chunk of the full text that are being compared, for one that the Kindle keeps on one page.
const keep = (html) => `<div class="keep">${html}</div>`;
const LAYOUTS = {
  A: ["Breaks forbidden around the translation", (link, he, en) => keep(numbered(link, he, en))],
  B: ["A table around the whole chunk", (link, he, en) => `<table><tr><td>${keep(numbered(link, he, en))}</td></tr></table>`],
  C: ["No tables", (link, he, en) =>
    keep(`<div class="he"><span class="inline-number">${link}</span><span class="inline-body" dir="rtl">${escape(he)}</span></div>` +
      `<p class="en">${escape(en)}</p>`)],
  D: ["Translation pulled to the left", (link, he, en) =>
    `<table><tr><td class="number">${link}</td><td class="body"><p class="he" dir="rtl">${escape(he)}</p>` +
    `<p class="en pulled">${escape(en)}</p></td></tr></table>`],
  E: ["Number in front of the translation", (link, he, en) =>
    keep(`<p class="he" dir="rtl">${escape(he)}</p><p class="en"><strong>${link}</strong>  ${escape(en)}</p>`)],
};

let number = 0;
const fullText = (layout) => {
  number = 0;
  return text.sections.flatMap((s) => s.lines).map((l) => {
    const chunks = chunkTexts(l, file);
    return chunks.map(({ hebrew, translation }, i) => {
      number++;
      return `<div id="text-${number}" class="pair${i === chunks.length - 1 ? " last" : ""}">` +
        `${layout(`<a href="breakdown.xhtml#chunk-${number}">${number}</a>`, hebrew, translation)}</div>`;
    }).join("\n");
  }).join("\n");
};
const texts = Object.entries(LAYOUTS).map(([letter, [label, layout]]) => ({
  name: `text-${letter.toLowerCase()}`, label: `${letter}. ${label}`, body: fullText(layout),
}));
const total = number;

number = 0;
const word = (w, i, words) => {
  const root = wordRoot(w, roots, file);
  const related = relatedFor(w, root);
  return `<div class="word${i === words.length - 1 ? " word-last" : ""}"><table class="head"><tr><td class="meaning">${escape(meaningText(w))}</td>` +
    `<td class="he" dir="rtl">${escape(w.hebrew)}${standardHtml(w)}</td></tr></table>` +
    `<div class="parts">${partsHtml(w.parts)}</div>` +
    (root ? `<div class="root">Root <strong>${escape(w.root)}</strong> - ${escape(root.meaning)}</div>` : "") +
    (related.length ? `<div class="related">${related.map(relatedHtml).join("")}</div>` : "") + `</div>`;
};
const breakdown = text.sections.map((s) =>
  (s.title ? `<h2>${escape(s.title)}</h2>` : "") +
  s.lines.flatMap((l) => l.chunks).map((c, i) => {
    number++;
    const first = i === 0 && (s.title || number === 1);
    return `<div class="chunk${first ? " chunk-first" : ""}" id="chunk-${number}">` +
      `${numbered(`<a href="text-a.xhtml#text-${number}">‹ ${number}</a>`, c.hebrew, c.translation)}</div>\n${c.words.map(word).join("\n")}`;
  }).join("\n")).join("\n");
if (number !== total) throw new Error("chunk numbers differ");

// The cover as a 1600 x 2560 picture; it is laid out 90 mm wide.
function coverImage() {
  const dir = mkdtempSync(join(tmpdir(), "cover-"));
  try {
    const [html, png] = [join(dir, "cover.html"), join(dir, "cover.png")];
    const css = `html { zoom: ${1600 / ((90 / 25.4) * 96)}; } body { margin: 0; font-family: "Noto Serif Hebrew", serif; }`;
    writeFileSync(html, htmlPage(text.title, css + COVER_CSS, coverHtml(text, "tall")));
    execFileSync(CHROME, ["--headless", "--disable-gpu", "--hide-scrollbars", "--window-size=1600,2560",
      "--virtual-time-budget=10000", `--screenshot=${png}`, pathToFileURL(html).href], { stdio: "pipe" });
    return readFileSync(png);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const id = `jewish-prayer-trainer-${name}-epub-test-7`;
const files = {
  mimetype: [strToU8("application/epub+zip"), { level: 0 }],
  "META-INF/container.xml": strToU8(`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`),
  "OEBPS/content.opf": strToU8(`<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">${id}</dc:identifier><dc:title>${escape(title)}</dc:title><dc:language>en</dc:language><dc:creator>Prayer Trainer</dc:creator>
<meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta><meta name="cover" content="cover"/></metadata>
<manifest><item id="cover" href="cover.png" media-type="image/png" properties="cover-image"/><item id="css" href="style.css" media-type="text/css"/>
${FONTS.map((f, i) => `<item id="font${i}" href="${f}" media-type="font/ttf"/>`).join("")}<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
${texts.map((t) => `<item id="${t.name}" href="${t.name}.xhtml" media-type="application/xhtml+xml"/>`).join("")}<item id="breakdown" href="breakdown.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine toc="ncx">${texts.map((t) => `<itemref idref="${t.name}"/>`).join("")}<itemref idref="breakdown"/></spine></package>`),
  "OEBPS/nav.xhtml": strToU8(page("Contents", `<nav epub:type="toc"><h1>Contents</h1><ol>${texts.map((t) => `<li><a href="${t.name}.xhtml">${t.label}</a></li>`).join("")}<li><a href="breakdown.xhtml">Breakdown</a></li></ol></nav>`)),
  "OEBPS/toc.ncx": strToU8(`<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${escape(title)}</text></docTitle><navMap>${[...texts, { name: "breakdown", label: "Breakdown" }].map((t, i) => `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${t.label}</text></navLabel><content src="${t.name}.xhtml"/></navPoint>`).join("")}</navMap></ncx>`),
  "OEBPS/style.css": strToU8(CSS),
  ...Object.fromEntries(FONTS.map((f) => [`OEBPS/${f}`, readFileSync(join(OUT, f))])),
  "OEBPS/cover.png": coverImage(),
  ...Object.fromEntries(texts.map((t) => [`OEBPS/${t.name}.xhtml`, strToU8(page(t.label, `<h1>Layout ${t.label[0]}</h1>\n${t.body}`))])),
  "OEBPS/breakdown.xhtml": strToU8(page("Breakdown", breakdown)),
};
writeFileSync(join(OUT, `${name}-epub-test.epub`), zipSync(files));
console.log(`EPUB: ${total} links`);
