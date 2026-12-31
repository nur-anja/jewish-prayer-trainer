// Test versions of one text for the Kindle, to find out what it supports:
//   <name>-pdf-test.pdf    the Kindle PDF with links that point straight at a page instead of at a name
//   <name>-epub-test.epub  an EPUB with a library cover and links from the full text to the breakdown
//
// Usage: node test/kindle/build.mjs <name> <cover image, png>

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strToU8, zipSync } from "fflate";
import { PDFDocument, PDFName } from "pdf-lib";
import { chunkTexts, escape, meaningText, partsHtml, relatedFor, relatedHtml, ROOT, standardHtml, wordRoot } from "../../scripts/render/common.mjs";

const OUT = dirname(fileURLToPath(import.meta.url));
const [name, coverFile] = process.argv.slice(2);
const json = (n) => JSON.parse(readFileSync(join(ROOT, "processed/json", `${n}.json`), "utf8"));

// --- PDF ---
{
  const pdf = await PDFDocument.load(readFileSync(join(ROOT, "processed/kindle", `${name}.pdf`)));
  const key = PDFName.of("Dest");
  const dests = pdf.catalog.lookup(PDFName.of("Dests"));
  let links = 0;
  for (const page of pdf.getPages()) {
    const annots = page.node.Annots();
    for (let i = 0; i < (annots?.size() ?? 0); i++) {
      const link = annots.lookup(i);
      const target = link.get(key);
      if (!(target instanceof PDFName)) continue;
      link.set(key, dests.lookup(target).clone());
      links++;
    }
  }
  pdf.catalog.delete(PDFName.of("Dests"));
  pdf.setTitle(`${json(name).title} (PDF test)`, { showInWindowTitleBar: true });
  writeFileSync(join(OUT, `${name}-pdf-test.pdf`), await pdf.save({ useObjectStreams: false }));
  console.log(`PDF: ${links} links`);
}

// --- EPUB ---
const text = json(name);
const roots = json("roots");
const file = `${name}.json`;
const title = `${text.title} (EPUB test)`;
// No flexbox: the Kindle doesn't lay it out.
const CSS = `
@font-face { font-family: "Noto Serif Hebrew"; src: url(hebrew.ttf); }
.he, strong { font-family: "Noto Serif Hebrew", serif; }
h1, h2 { text-align: center; }
.he { text-align: right; margin: 0; }
.pair { margin: 0 0 0.6em; page-break-inside: avoid; }
.last { margin-bottom: 1.5em; }
.pair .he { font-size: 1.4em; }
.en { font-style: italic; margin: 0; }
.note { font-style: normal; font-weight: bold; }
.chunk { border-top: 2px solid; border-bottom: 2px solid; padding: 0.4em 0; margin: 1.5em 0 0; page-break-inside: avoid; page-break-after: avoid; }
.chunk .he { font-size: 1.5em; font-weight: bold; }
.word { border-bottom: 1px solid #888; padding: 0.5em 0; page-break-inside: avoid; }
.word .he { font-size: 1.7em; font-weight: bold; }
.standard { display: block; font-size: 0.65em; font-weight: normal; }
.meaning { font-weight: bold; }
.nested, .sub { margin-left: 1em; font-size: 0.9em; }
.related { font-size: 0.9em; margin-top: 0.3em; }
.src, .tag { font-style: italic; }
`;
const page = (heading, body) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><meta charset="utf-8"/><title>${escape(heading)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>${body}</body></html>`;

let number = 0;
const pairs = text.sections.flatMap((s) => s.lines).map((l) => {
  const chunks = chunkTexts(l, file);
  return chunks.map(({ hebrew, translation }, i) => {
    number++;
    return `<div class="pair${i === chunks.length - 1 ? " last" : ""}"><p class="he" dir="rtl">${escape(hebrew)}</p>` +
      `<p class="en"><a class="note" href="breakdown.xhtml#chunk-${number}">[${number}]</a> ${escape(translation)}</p></div>`;
  }).join("\n");
});
const total = number;

number = 0;
const word = (w) => {
  const root = wordRoot(w, roots, file);
  const related = relatedFor(w, root);
  return `<div class="word"><div class="he" dir="rtl">${escape(w.hebrew)}${standardHtml(w)}</div>` +
    `<div class="meaning">${escape(meaningText(w))}</div><div>${partsHtml(w.parts)}</div>` +
    (root ? `<div>Root <strong>${escape(w.root)}</strong> - ${escape(root.meaning)}</div>` : "") +
    (related.length ? `<div class="related">${related.map(relatedHtml).join("")}</div>` : "") + `</div>`;
};
const breakdown = text.sections.map((s) =>
  (s.title ? `<h2>${escape(s.title)}</h2>` : "") +
  s.lines.flatMap((l) => l.chunks).map((c) => {
    number++;
    return `<div class="chunk" id="chunk-${number}"><div class="he" dir="rtl">${escape(c.hebrew)}</div>` +
      `<div class="en"><span class="note">${number}</span> ${escape(c.translation)}</div></div>\n${c.words.map(word).join("\n")}`;
  }).join("\n")).join("\n");
if (number !== total) throw new Error("chunk numbers differ");

const id = `jewish-prayer-trainer-${name}-epub-test`;
const files = {
  mimetype: [strToU8("application/epub+zip"), { level: 0 }],
  "META-INF/container.xml": strToU8(`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`),
  "OEBPS/content.opf": strToU8(`<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">${id}</dc:identifier><dc:title>${escape(title)}</dc:title><dc:language>en</dc:language><dc:creator>Prayer Trainer</dc:creator>
<meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta><meta name="cover" content="cover"/></metadata>
<manifest><item id="cover" href="cover.png" media-type="image/png" properties="cover-image"/><item id="css" href="style.css" media-type="text/css"/>
<item id="font" href="hebrew.ttf" media-type="font/ttf"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/><item id="breakdown" href="breakdown.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine toc="ncx"><itemref idref="text"/><itemref idref="breakdown"/></spine></package>`),
  "OEBPS/nav.xhtml": strToU8(page("Contents", `<nav epub:type="toc"><h1>Contents</h1><ol><li><a href="text.xhtml">Full text</a></li><li><a href="breakdown.xhtml">Breakdown</a></li></ol></nav>`)),
  "OEBPS/toc.ncx": strToU8(`<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${escape(title)}</text></docTitle><navMap><navPoint id="n1" playOrder="1"><navLabel><text>Full text</text></navLabel><content src="text.xhtml"/></navPoint><navPoint id="n2" playOrder="2"><navLabel><text>Breakdown</text></navLabel><content src="breakdown.xhtml"/></navPoint></navMap></ncx>`),
  "OEBPS/style.css": strToU8(CSS),
  "OEBPS/hebrew.ttf": readFileSync(join(ROOT, "scripts/anki/NotoSerifHebrew.ttf")),
  "OEBPS/cover.png": readFileSync(coverFile),
  "OEBPS/text.xhtml": strToU8(page(text.title, `<h1>${escape(text.title)}</h1>\n${pairs.join("\n")}`)),
  "OEBPS/breakdown.xhtml": strToU8(page("Breakdown", `<h1>Breakdown</h1>\n${breakdown}`)),
};
writeFileSync(join(OUT, `${name}-epub-test.epub`), zipSync(files));
console.log(`EPUB: ${total} links`);
