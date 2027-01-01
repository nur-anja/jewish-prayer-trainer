// Kindle layout: writes a text breakdown to processed/kindle/<name>.epub, to be sent to the Kindle. Run through index.mjs.
//
// The text is laid out chunk by chunk. Chunks are numbered through the whole text. The book holds:
//   1. Cover (cover.mjs), which the Kindle shows in the library.
//   2. "Full text": the title, then every chunk, its number and Hebrew on one line and its translation below them, both
//      with the line's punctuation (chunkTexts). The chunks of a line stand closer together than the lines do.
//      The number is a link to the chunk's chapter.
//   3. Breakdown: a chapter per chunk, listed in the table of contents by its Hebrew. The title of a section (if it has
//      one) stands above its first chunk. Then:
//        - header: the chunk's number, a link back to the chunk in the full text, the Hebrew chunk (bold) and its
//          translation (italic) below them
//        - a card per word, kept on one page when it fits:
//            meaning (left), followed by "(lit. ...)" when it has one                 **word** (right)
//            standard spelling, small, under the word, when it has one
//            one "**part** - meaning *(label)*" per part; the label follows GRAMMAR LABELS in common.mjs;
//            the parts a part is built from follow it, indented and smaller
//            Root **ר-ו-ט** - root meaning
//            the first 3 related words from roots.json that aren't the word itself (relatedFor), each as
//            relatedHtml in common.mjs lays it out
//
// Not rendered: kind.
//
// Fails, without writing that text's EPUB, on a word whose root is missing from roots.json or on a grammar
// value with no readable name in common.mjs (e.g. one newly added to the schema).

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strToU8, zipSync } from "fflate";
import { chunkTexts, escape, meaningText, partsHtml, relatedFor, relatedHtml, ROOT, wordRoot } from "./common.mjs";
import { coverImage } from "./cover.mjs";

const FONTS = ["NotoSerifHebrew-Regular.ttf", "NotoSerifHebrew-Bold.ttf"];
const FONT_DIR = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------------------------
// STYLES
//
// Whatever stands side by side is a row of inline blocks: the Kindle ignores floats and flexbox, and splits a block
// with a table in it across pages. Their widths add up to less than 100%, or the second could drop below the first.
// The Kindle lets the reader choose the font, its size and the colors.
// ---------------------------------------------------------------------------------------------

const CSS = `
@font-face { font-family: "Noto Serif Hebrew"; src: url(NotoSerifHebrew-Regular.ttf); font-weight: normal; }
@font-face { font-family: "Noto Serif Hebrew"; src: url(NotoSerifHebrew-Bold.ttf); font-weight: bold; }
body { font-family: "Noto Serif Hebrew", serif; line-height: 1.3; margin: 0; }
h1 { font-size: 1.6em; text-align: center; margin: 0 0 1em; }
h2 { font-size: 1.4em; text-align: center; margin: 0 0 0.6em; page-break-after: avoid; break-after: avoid; }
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
.start { page-break-inside: avoid; break-inside: avoid; }
.chunk { border-top: 2px solid; border-bottom: 2px solid; padding: 0.4em 0; }
.chunk { page-break-inside: avoid; break-inside: avoid; page-break-after: avoid; break-after: avoid; }
.chunk .number { font-size: 1.5em; }
.chunk .right { font-weight: bold; }
.chunk .en { margin-top: 0.4em; }
/* Words, separated by thin rules. */
.word { border-bottom: 1px solid #888; padding: 0.5em 0; page-break-inside: avoid; break-inside: avoid; }
.word-last { border-bottom: none; }
.head { font-size: 1.7em; }
.head .left { font-size: 0.59em; font-weight: bold; vertical-align: baseline; }
.head .right { font-weight: bold; white-space: nowrap; vertical-align: baseline; }
.standard { font-size: 1.1em; }
.parts, .root, .related { margin-top: 0.25em; }
.parts div, .root, .example { padding-left: 1em; text-indent: -1em; }
.word strong { font-size: 1.2em; }
.related { font-size: 0.9em; }
.example { margin-top: 0.2em; }
/* The parts a part is built from, and the usage of a related word. In percent: the Kindle shrinks indents given in em
   to about a third. */
.parts .nested, .example .sub { text-indent: 0; padding-left: 0; margin-left: 6%; }
.parts .nested { font-size: 0.85em; }
.example .sub { font-size: 0.9em; }
.src, .tag { font-style: italic; }
`;

// ---------------------------------------------------------------------------------------------
// CONTENT
// ---------------------------------------------------------------------------------------------

const xhtml = (heading, body) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><meta charset="utf-8"/><title>${escape(heading)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>${body}</body></html>`;

// A chunk with its number, a link, at the left, and the translation below them, starting under the number.
const numbered = (link, hebrew, translation) =>
  `<div class="row number"><span class="left">${link}</span><span class="right he" dir="rtl">${escape(hebrew)}</span></div>` +
  `<p class="en">${escape(translation)}</p>`;

function fullText(sections, file) {
  let number = 0;
  const line = (l) => {
    const chunks = chunkTexts(l, file);
    return chunks.map(({ hebrew, translation }, i) => {
      number++;
      const link = `<a href="chunk-${number}.xhtml#chunk-${number}">${number}</a>`;
      return `<div id="text-${number}" class="pair${i === chunks.length - 1 ? " last" : ""}">${numbered(link, hebrew, translation)}</div>`;
    }).join("\n");
  };
  return sections.flatMap((s) => s.lines).map(line).join("\n");
}

function wordCard(word, isLast, roots, file) {
  const root = wordRoot(word, roots, file);
  const related = relatedFor(word, root);
  // The Hebrew gets the share of the line it needs in large print, the meaning the rest.
  const letters = word.hebrew.replace(/[^א-ת]/g, "").length;
  const share = Math.min(72, Math.max(30, 3 + 8 * letters));
  return (
    `<div class="word${isLast ? " word-last" : ""}"><div class="row head">` +
    `<span class="left" style="width: ${99 - share}%">${escape(meaningText(word))}</span>` +
    `<span class="right he" style="width: ${share}%" dir="rtl">${escape(word.hebrew)}</span></div>` +
    (word.standard ? `<p class="standard he" dir="rtl">${escape(word.standard)}</p>` : "") +
    `<div class="parts">${partsHtml(word.parts)}</div>` +
    (root ? `<div class="root">Root <strong>${escape(word.root)}</strong> - ${escape(root.meaning)}</div>` : "") +
    (related.length ? `<div class="related">${related.map(relatedHtml).join("")}</div>` : "") +
    `</div>`
  );
}

// The breakdown's chapters, { name, title, body }. Their chunks are numbered in the same order as the full text's, so
// each number links to its own chunk.
function chapters(sections, roots, file) {
  let number = 0;
  return sections.flatMap((section) =>
    section.lines.flatMap((line) => line.chunks).map((chunk, i) => {
      number++;
      const link = `<a href="text.xhtml#text-${number}">‹ ${number}</a>`;
      const [first, ...rest] = chunk.words.map((w, j) => wordCard(w, j === chunk.words.length - 1, roots, file));
      return {
        name: `chunk-${number}`,
        title: chunk.hebrew,
        body:
          (i === 0 && section.title ? `<h2>${escape(section.title)}</h2>` : "") +
          `<div class="start"><div class="chunk" id="chunk-${number}">${numbered(link, chunk.hebrew, chunk.translation)}</div>\n` +
          `${first}</div>\n${rest.join("\n")}`,
      };
    }),
  );
}

// ---------------------------------------------------------------------------------------------
// EPUB
// ---------------------------------------------------------------------------------------------

const CONTAINER = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles></container>`;

// The book's metadata, files and reading order.
const packageFile = (id, title, pages) => `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">${id}</dc:identifier>
<dc:title>${escape(title)}</dc:title>
<dc:language>en</dc:language>
<dc:creator>Prayer Trainer</dc:creator>
<meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta>
<meta name="cover" content="cover"/>
</metadata>
<manifest>
<item id="cover" href="cover.png" media-type="image/png" properties="cover-image"/>
<item id="css" href="style.css" media-type="text/css"/>
${FONTS.map((f, i) => `<item id="font${i}" href="${f}" media-type="font/ttf"/>`).join("\n")}
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
${pages.map(({ name }) => `<item id="${name}" href="${name}.xhtml" media-type="application/xhtml+xml"/>`).join("\n")}
</manifest>
<spine toc="ncx">${pages.map(({ name }) => `<itemref idref="${name}"/>`).join("")}</spine>
</package>`;

// The table of contents, in the EPUB 3 form and in the older one that the Kindle also reads.
const navFile = (pages) =>
  xhtml(
    "Contents",
    `<nav epub:type="toc"><h1>Contents</h1><ol>` +
      pages.map(({ name, title }) => `<li><a href="${name}.xhtml">${escape(title)}</a></li>`).join("\n") +
      `</ol></nav>`,
  );
const ncxFile = (id, title, pages) => `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head>
<docTitle><text>${escape(title)}</text></docTitle>
<navMap>${pages
  .map(
    (page, i) =>
      `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${escape(page.title)}</text></navLabel>` +
      `<content src="${page.name}.xhtml"/></navPoint>`,
  )
  .join("\n")}</navMap></ncx>`;

function toFile(text, roots, file, workDir) {
  const id = `jewish-prayer-trainer-${text.id}`;
  const body = `<h1>${escape(text.title)}</h1>\n${fullText(text.sections, file)}`;
  const pages = [{ name: "text", title: "Full text", body }, ...chapters(text.sections, roots, file)];
  return zipSync({
    mimetype: [strToU8("application/epub+zip"), { level: 0 }], // the format wants it first and uncompressed
    "META-INF/container.xml": strToU8(CONTAINER),
    "OEBPS/content.opf": strToU8(packageFile(id, text.title, pages)),
    "OEBPS/nav.xhtml": strToU8(navFile(pages)),
    "OEBPS/toc.ncx": strToU8(ncxFile(id, text.title, pages)),
    "OEBPS/style.css": strToU8(CSS),
    ...Object.fromEntries(FONTS.map((f) => [`OEBPS/${f}`, readFileSync(join(FONT_DIR, f))])),
    "OEBPS/cover.png": coverImage(text, workDir),
    ...Object.fromEntries(pages.map((p) => [`OEBPS/${p.name}.xhtml`, strToU8(xhtml(p.title, p.body))])),
  });
}

export default { outDir: join(ROOT, "processed", "kindle"), extension: "epub", toFile };
