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
const title = `${text.title} (EPUB test 6)`;
// Sizes are the Kindle PDF's, relative to its 10pt text. Whatever stands side by side is a table: the Kindle ignores
// floats and flexbox. It doesn't reliably keep blocks together either, so a chunk of the full text is a single table,
// and every chunk of the breakdown starts a new page, to keep its header with its first word. Colors are left to the Kindle where the PDF uses black, so that dark mode works.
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
.translation { text-align: left; }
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
// One table, for the Kindle to keep on one page.
const numbered = (link, hebrew, translation) =>
  `<table><tr><td class="number">${link}</td><td class="body"><p class="he" dir="rtl">${escape(hebrew)}</p></td></tr>` +
  `<tr><td class="translation" colspan="2"><p class="en">${escape(translation)}</p></td></tr></table>`;

let number = 0;
const pairs = text.sections.flatMap((s) => s.lines).map((l) => {
  const chunks = chunkTexts(l, file);
  return chunks.map(({ hebrew, translation }, i) => {
    number++;
    return `<div id="text-${number}" class="pair${i === chunks.length - 1 ? " last" : ""}">${numbered(`<a href="breakdown.xhtml#chunk-${number}">${number}</a>`, hebrew, translation)}</div>`;
  }).join("\n");
});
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
      `${numbered(`<a href="text.xhtml#text-${number}">‹ ${number}</a>`, c.hebrew, c.translation)}</div>\n${c.words.map(word).join("\n")}`;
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

const id = `jewish-prayer-trainer-${name}-epub-test-6`;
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
<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/><item id="breakdown" href="breakdown.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine toc="ncx"><itemref idref="text"/><itemref idref="breakdown"/></spine></package>`),
  "OEBPS/nav.xhtml": strToU8(page("Contents", `<nav epub:type="toc"><h1>Contents</h1><ol><li><a href="text.xhtml">Full text</a></li><li><a href="breakdown.xhtml">Breakdown</a></li></ol></nav>`)),
  "OEBPS/toc.ncx": strToU8(`<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${escape(title)}</text></docTitle><navMap><navPoint id="n1" playOrder="1"><navLabel><text>Full text</text></navLabel><content src="text.xhtml"/></navPoint><navPoint id="n2" playOrder="2"><navLabel><text>Breakdown</text></navLabel><content src="breakdown.xhtml"/></navPoint></navMap></ncx>`),
  "OEBPS/style.css": strToU8(CSS),
  ...Object.fromEntries(FONTS.map((f) => [`OEBPS/${f}`, readFileSync(join(OUT, f))])),
  "OEBPS/cover.png": coverImage(),
  "OEBPS/text.xhtml": strToU8(page(text.title, `<h1>${escape(text.title)}</h1>\n${pairs.join("\n")}`)),
  "OEBPS/breakdown.xhtml": strToU8(page("Breakdown", breakdown)),
};
writeFileSync(join(OUT, `${name}-epub-test.epub`), zipSync(files));
console.log(`EPUB: ${total} links`);
