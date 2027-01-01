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
import { CHROME, chunkTexts, escape, htmlPage, meaningText, partsHtml, relatedFor, relatedHtml, ROOT, wordRoot } from "../../scripts/render/common.mjs";
import { COVER_CSS, coverHtml } from "../../scripts/render/cover.mjs";

const OUT = dirname(fileURLToPath(import.meta.url));
const [name] = process.argv.slice(2);
const json = (n) => JSON.parse(readFileSync(join(ROOT, "processed/json", `${n}.json`), "utf8"));

// --- EPUB ---
const text = json(name);
const roots = json("roots");
const file = `${name}.json`;
const FONTS = ["NotoSerifHebrew-Regular.ttf", "NotoSerifHebrew-Bold.ttf"];
const title = `${text.title} (EPUB test 11)`;
// Sizes are the Kindle PDF's, relative to its 10pt text. Whatever stands side by side is a row of inline blocks: the
// Kindle ignores floats and flexbox, and splits a block with a table in it across pages. Their widths add up to less
// than 100%, or the second could drop below the first. Colors are left to the Kindle where the PDF uses black, so that
// dark mode works.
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
/* Two blocks side by side. */
.row { text-align: left; page-break-after: avoid; break-after: avoid; }
.left, .right { display: inline-block; }
.left { text-align: left; }
.right { text-align: right; }
/* A chunk's number, sized within the Hebrew's line so that the two line up. */
.number .left { width: 15%; font-size: 0.8em; font-weight: bold; vertical-align: top; }
.number .right { width: 84%; vertical-align: top; }
.number + .en { page-break-before: avoid; break-before: avoid; }
.pair { margin: 0 0 0.45em; page-break-inside: avoid; break-inside: avoid; }
.last { margin-bottom: 1.5em; }
.pair .number { font-size: 1.4em; }
/* Chunk header, kept with its first word. */
.start { margin-top: 1.2em; page-break-inside: avoid; break-inside: avoid; }
.chunk { border-top: 2px solid; border-bottom: 2px solid; padding: 0.4em 0; page-break-after: avoid; break-after: avoid; }
.chunk .number { font-size: 1.5em; }
.chunk .right { font-weight: bold; }
.chunk .en { margin-top: 0.4em; }
/* Words, separated by thin rules. */
.word { border-bottom: 1px solid #888; padding: 0.5em 0; page-break-inside: avoid; break-inside: avoid; }
.word-last { border-bottom: none; }
.head { font-size: 1.7em; }
/* The Kindle lines up the blocks' edges, not their baselines. The strut, the space after the meaning's first word, is as
   large as the Hebrew. It makes the first line as high as the Hebrew's, so that the baselines meet in any font. */
.head .left { font-size: 0.59em; font-weight: bold; vertical-align: top; }
.head .right { font-weight: bold; white-space: nowrap; vertical-align: top; }
.sample { font-size: 1.7em; font-weight: bold; }
.strut { font-size: 1.7em; letter-spacing: -0.1em; }
.standard { font-size: 1.1em; }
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
  `<div class="row number"><span class="left">${link}</span><span class="right he" dir="rtl">${escape(hebrew)}</span></div>` +
  `<p class="en">${escape(translation)}</p>`;

let number = 0;
const pairs = text.sections.flatMap((s) => s.lines).map((l) => {
  const chunks = chunkTexts(l, file);
  return chunks.map(({ hebrew, translation }, i) => {
    number++;
    return `<div id="text-${number}" class="pair${i === chunks.length - 1 ? " last" : ""}">` +
      `${numbered(`<a href="breakdown.xhtml#chunk-${number}">${number}</a>`, hebrew, translation)}</div>`;
  }).join("\n");
});
const total = number;

number = 0;
const strutted = (meaning) => {
  const [first, ...rest] = meaning.split(" ");
  return `${escape(first)}<span class="strut">${rest.length ? " " : "&#160;"}</span>${escape(rest.join(" "))}`;
};
const word = (w, i, words) => {
  const root = wordRoot(w, roots, file);
  const related = relatedFor(w, root);
  // The Hebrew gets the share of the line it needs in large print, the meaning the rest.
  const letters = w.hebrew.replace(/[^א-ת]/g, "").length;
  const share = Math.min(72, Math.max(30, 3 + 8 * letters));
  return `<div class="word${i === words.length - 1 ? " word-last" : ""}"><div class="row head">` +
    `<span class="left" style="width: ${99 - share}%">${strutted(meaningText(w))}</span>` +
    `<span class="right he" style="width: ${share}%" dir="rtl">${escape(w.hebrew)}</span></div>` +
    (w.standard ? `<p class="standard he" dir="rtl">${escape(w.standard)}</p>` : "") +
    `<div class="parts">${partsHtml(w.parts)}</div>` +
    (root ? `<div class="root">Root <strong>${escape(w.root)}</strong> - ${escape(root.meaning)}</div>` : "") +
    (related.length ? `<div class="related">${related.map(relatedHtml).join("")}</div>` : "") + `</div>`;
};
// Ways of putting the meaning on the Hebrew word's baseline that are being compared, each as the styles of the
// meaning's block, of the text in it and of the Hebrew's block, inside a row in the Hebrew's size.
const ALIGNMENTS = [
  ["font-size: 0.59em; vertical-align: baseline", "", "vertical-align: baseline"],
  ["font-size: 0.59em; padding-bottom: 0.23em", "", ""],
  ["", "font-size: 0.59em", ""],
  ["line-height: 1", "font-size: 0.59em", "line-height: 1"],
  ["font-size: 0.59em", "position: relative; top: -0.23em", ""],
  ["font-size: 0.59em", "vertical-align: 0.23em", ""],
];
const SAMPLES = [["to meet", "לִקְרַאת"], ["let us welcome (lit. we will welcome)", "נְקַבְּלָה"]];
const style = (css) => (css ? ` style="${css}"` : "");
const alignments = ALIGNMENTS.map(([left, inner, right], i) =>
  `<div class="word"><p>Method ${i + 1}</p>` + SAMPLES.map(([meaning, hebrew]) =>
    `<div class="row sample"><span class="left" style="width: 48%; ${left}"><span${style(inner)}>${meaning}</span></span>` +
    `<span class="right he" style="width: 51%; ${right}" dir="rtl">${hebrew}</span></div>`).join("") + `</div>`).join("\n");

const breakdown = text.sections.map((s) =>
  (s.title ? `<h2>${escape(s.title)}</h2>` : "") +
  s.lines.flatMap((l) => l.chunks).map((c) => {
    number++;
    const [first, ...rest] = c.words.map(word);
    return `<div class="start"><div class="chunk" id="chunk-${number}">` +
      `${numbered(`<a href="text.xhtml#text-${number}">‹ ${number}</a>`, c.hebrew, c.translation)}</div>\n${first}</div>\n${rest.join("\n")}`;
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

const id = `jewish-prayer-trainer-${name}-epub-test-11`;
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
<item id="align" href="align.xhtml" media-type="application/xhtml+xml"/><item id="text" href="text.xhtml" media-type="application/xhtml+xml"/><item id="breakdown" href="breakdown.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine toc="ncx"><itemref idref="align"/><itemref idref="text"/><itemref idref="breakdown"/></spine></package>`),
  "OEBPS/nav.xhtml": strToU8(page("Contents", `<nav epub:type="toc"><h1>Contents</h1><ol><li><a href="align.xhtml">Alignment test</a></li><li><a href="text.xhtml">Full text</a></li><li><a href="breakdown.xhtml">Breakdown</a></li></ol></nav>`)),
  "OEBPS/toc.ncx": strToU8(`<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${escape(title)}</text></docTitle><navMap>${[{ name: "align", label: "Alignment test" }, { name: "text", label: "Full text" }, { name: "breakdown", label: "Breakdown" }].map((t, i) => `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${t.label}</text></navLabel><content src="${t.name}.xhtml"/></navPoint>`).join("")}</navMap></ncx>`),
  "OEBPS/style.css": strToU8(CSS),
  ...Object.fromEntries(FONTS.map((f) => [`OEBPS/${f}`, readFileSync(join(OUT, f))])),
  "OEBPS/cover.png": coverImage(),
  "OEBPS/align.xhtml": strToU8(page("Alignment test", `<h2>Alignment test</h2>\n${alignments}`)),
  "OEBPS/text.xhtml": strToU8(page(text.title, `<h1>${escape(text.title)}</h1>\n${pairs.join("\n")}`)),
  "OEBPS/breakdown.xhtml": strToU8(page("Breakdown", breakdown)),
};
writeFileSync(join(OUT, `${name}-epub-test.epub`), zipSync(files));
console.log(`EPUB: ${total} links`);
