// Turns one text breakdown into the decks and notes of its Anki deck. Used by index.mjs.
//
// Deck: "Prayer Trainer::<title>". Notes, in the order Anki introduces them (text order):
//   for every line: for each chunk, a Word note for each of its words not seen before in this text, then
//   the chunk's Chunk note (only when the line has more than one chunk); then the Line note.
//
// Notes are identified (their guid) by:
//   Word  text id + spelling. A spelling that comes back with a different breakdown (meaning, parts or
//         root) gets a second note, identified by text id + spelling + meaning. The first occurrence gives
//         the context: the chunk the word is in, with the word highlighted, and the chunk's translation.
//   Line  text id + section number + line number
//   Chunk text id + section number + line number + chunk number
// So fixing a breakdown and re-importing updates the note; renaming a text id or moving lines makes new ones.
//
// A part built from smaller parts is followed by their lines, indented and smaller, each with its own links.
// A part's line in the Parts field ends with links to the grammar notes for its form, e.g. Prefix letters
// after a וְ־ prefix. The Grammar field holds the links to the notes for the word as a whole, e.g. This and
// that for הָהֵם (see grammar-notes.mjs).
//
// The Meaning field adds "(passive)" after the meaning of a word with a passive participle part: the
// participle has no tense, so its English past participle ("created") would read as an active past tense.
//
// Tags: the text id, "section::<title>" when the section has a title, and "pos::<part of speech>" for
// every part of a word.
//
// Fails on a word whose root is missing from roots.json or on a grammar value with no readable name,
// like the PDFs.

import { createHash } from "node:crypto";
import { escape, meaningText, partsHtml, relatedFor, relatedHtml, wordRoot } from "../render/common.mjs";
import { grammarNotes, wordGrammarNotes } from "../render/grammar-notes.mjs";
import { CHUNK, LINE, WORD } from "./templates.mjs";

const hash = (s) => createHash("sha1").update(s).digest("hex");
const guid = (...identity) => hash(identity.join("\x1f")).slice(0, 20);
// A stable deck id from its name; Anki recognizes decks by id. Kept below 2^48 to stay a safe JS integer.
const deckId = (name) => parseInt(hash(name).slice(0, 12), 16);

const tag = (s) => s.replace(/\s+/g, "_");

const noteLinks = (notes) => notes.map((n) => ` <a class="grammar" href="${escape(n.url)}">${escape(n.title)}</a>`).join("");

// The word's meaning as the Meaning field shows it, "(passive)" added for a tenseless passive form.
function meaningField(word) {
  if (!word.parts.some((p) => p.form === "passive-participle")) return meaningText(word);
  return meaningText({ ...word, meaning: `${word.meaning} (passive)` });
}

// One line per part: its gloss, then links to the grammar notes that explain its form (grammar-notes.mjs).
const partLines = (parts) => partsHtml(parts, (ps, i) => noteLinks(grammarNotes(ps, i)));

// The word's position in its chunk: the first occurrence at or after `from`.
function locate(chunk, word, from) {
  const at = chunk.indexOf(word, from);
  if (at < 0) throw new Error(`${word} is not in its chunk ${chunk}`);
  return { at, end: at + word.length };
}

// The chunk with the word at { at, end } wrapped in <span class="target">.
const highlight = (chunk, { at, end }) =>
  escape(chunk.slice(0, at)) + `<span class="target">${escape(chunk.slice(at, end))}</span>` + escape(chunk.slice(end));

export function buildDeck(text, roots, file) {
  const deck = { id: deckId(`Prayer Trainer::${text.title}`), name: `Prayer Trainer::${text.title}` };
  const notes = [];
  const words = new Map(); // spelling -> [{ signature, ... }]
  const start = `<div dir="ltr" class="start">Start of ${escape(text.title)}</div>`;
  let previous = start;
  let previousChunk = start; // the chunk before, across lines, for the Next chunk card

  text.sections.forEach((section, s) => {
    const sectionTags = section.title ? [`section::${tag(section.title)}`] : [];
    // Show the section (on the back of the card, see templates.mjs) only when it tells the sections apart:
    // not for a one-section text ("Havdala: Hinei El · Hinei El"), nor when it repeats the title ("Shema · Shema").
    const sectionField =
      section.title && text.sections.length > 1 && section.title !== text.title ? escape(section.title) : "";

    section.lines.forEach((line, l) => {
      line.chunks.forEach((chunk, c) => {
        let cursor = 0;
        for (const word of chunk.words) {
          const position = locate(chunk.hebrew, word.hebrew, cursor);
          cursor = position.end;
          const context = highlight(chunk.hebrew, position);

          const root = wordRoot(word, roots, file);
          const signature = JSON.stringify([word.meaning, word.literal, word.standard, word.parts, word.root]);
          const seen = words.get(word.hebrew) ?? [];
          if (seen.includes(signature)) continue;
          const id = seen.length === 0 ? guid(text.id, "word", word.hebrew) : guid(text.id, "word", word.hebrew, word.meaning);
          words.set(word.hebrew, [...seen, signature]);

          const posTags = [...new Set(word.parts.map((p) => `pos::${tag(p.pos)}`))];
          notes.push({
            guid: id,
            noteType: WORD,
            deck,
            tags: [text.id, ...sectionTags, ...posTags],
            fields: [
              escape(word.hebrew),
              word.standard ? escape(word.standard) : "",
              escape(meaningField(word)),
              noteLinks(wordGrammarNotes(word)).trim(),
              partLines(word.parts),
              root ? escape(word.root) : "",
              root ? escape(root.meaning) : "",
              root ? relatedFor(word, root).map(relatedHtml).join("") : "",
              context,
              escape(chunk.translation),
              escape(text.title),
            ],
          });
        }

        if (line.chunks.length > 1) {
          notes.push({
            guid: guid(text.id, "chunk", s, l, c),
            noteType: CHUNK,
            deck,
            tags: [text.id, ...sectionTags],
            fields: [
              escape(chunk.hebrew),
              escape(chunk.translation),
              previousChunk,
              sectionField,
              escape(text.title),
            ],
          });
        }
        previousChunk = `<div dir="rtl" class="he">${escape(chunk.hebrew)}</div>`;
      });

      notes.push({
        guid: guid(text.id, "line", s, l),
        noteType: LINE,
        deck,
        tags: [text.id, ...sectionTags],
        fields: [
          escape(line.hebrew),
          escape(line.translation),
          previous,
          sectionField,
          escape(text.title),
        ],
      });
      previous = `<div dir="rtl" class="he">${escape(line.hebrew)}</div>`;
    });
  });

  return { decks: [deck], notes };
}
