// The Anki note types: their fields, card templates and styling. Used by deck.mjs.
//
//   Word   Recognize   (turned off for now, see RECOGNIZE_WORDS)
//                      front: the word, its standard spelling (if any), its clause below it with the word in bold
//                      back:  meaning, grammar links for the whole word, the clause's translation, one "**part** - meaning (label) → grammar note
//                             link(s)" per part, root and root meaning, the root's other meanings (if any),
//                             related root words
//          Produce     front: the meaning, the clause with the word blanked out
//                      back:  the meaning, the word with its standard spelling (if any) and grammar links under it, then the same as Recognize
// The Standard field holds the word's standard spelling when it has one, shown in a small line under the word.
// The Meaning field holds the meaning followed by "(lit. ...)" when the word has a literal meaning. The Grammar
// field holds the links to the grammar notes for the word as a whole, shown on the back under the meaning
// (Recognize) or under the word (Produce).
// RootMeaning holds the senses of the homonym the word comes from; OtherRootMeanings holds the senses of the
// root's other homonyms, empty for a root without homonyms.
// The Clause field holds the clause the word is in, with the word in bold, and ClauseTranslation holds the
// clause's translation.
//   Line   Produce     front: the line's translation (English to Hebrew)   back: the Hebrew line
//          Next line   front: the line before it (or "Start of ...")   back: the line and its translation
//   Clause Produce     front: the clause's translation   back: the Hebrew clause
//          Next clause front: the clause before it in the text (or "Start of ...")   back: the clause and its
//                      translation
// Clause notes exist only for lines of more than one clause; a one-clause line has its Line note.
//
// The ids must never change: Anki recognizes a note type by its id, so changing one makes a re-import add
// a second copy of every note. Fields and templates can be changed freely as a change needs: after adding,
// removing, reordering or renaming one, the next import needs "Merge note types" ticked in the import
// dialog, or Anki skips the notes already in it as conflicts (tried with Anki 26.09). Editing the HTML and
// CSS needs nothing.

export const FONT_FILE = "_NotoSerifHebrew.ttf"; // the underscore keeps Anki's "Check Media" from deleting it

const CSS = `
@font-face { font-family: "Prayer Trainer Hebrew"; src: url("${FONT_FILE}"); }
/* Every element states its direction (dir="ltr" or dir="rtl" in the templates and fields): AnkiDroid can
   lay out a whole card right to left when its first text is Hebrew, which reverses the English lines. */
.card {
  direction: ltr;
  --text: #111; --dim: #666; --rule: #999;
  font-family: "Prayer Trainer Hebrew", "Noto Serif Hebrew", "Times New Roman", serif;
  font-size: 20px;
  line-height: 1.45;
  text-align: center;
  color: var(--text);
  background: #fff;
  padding: 0 12px;
}
.card.nightMode, .night_mode .card { --text: #eee; --dim: #aaa; --rule: #777; background: #222; }
.he { direction: rtl; unicode-bidi: isolate; }
.big { font-size: 46px; font-weight: bold; margin-top: 8px; }
.line { font-size: 28px; }
.context { font-size: 24px; color: var(--dim); margin-top: 12px; }
.context .target { color: var(--text); font-weight: bold; }
.blank .target { color: transparent; border-bottom: 2px solid var(--rule); }
.en { font-style: italic; margin-top: 8px; }
.verse-en { font-size: 22px; }
.context-en { font-size: 16px; color: var(--dim); }
.source, .prompt { font-size: 14px; color: var(--dim); margin-top: 14px; }
.prompt { margin: 0 0 10px; }
.start { font-style: italic; color: var(--dim); }
.meaning { font-size: 26px; font-weight: bold; }
.standard { font-size: 22px; color: var(--dim); }
.details { text-align: left; display: inline-block; max-width: 34em; margin-top: 10px; }
.details strong { font-size: 24px; }
.parts div, .related .example { padding-left: 1em; text-indent: -1em; }
.parts .nested { padding-left: 1em; text-indent: 0; font-size: 85%; }
.parts .nested strong { font-size: 20px; }
.root, .related { margin-top: 6px; }
.related { font-size: 18px; }
.other { font-size: 15px; color: var(--dim); }
.related .example { margin-top: 3px; }
.related .sub { font-size: 15px; text-indent: 0; }
.related .sub strong { font-size: 18px; }
.related .src, .related .tag { color: var(--dim); font-style: italic; }
.related .tag { font-size: 15px; }
.heading { font-size: 14px; color: var(--dim); }
.details .heading { margin-top: 10px; }
em { color: var(--dim); }
a.grammar { font-size: 14px; font-weight: normal; font-style: normal; color: var(--dim); white-space: nowrap; text-indent: 0; }
a.grammar::before { content: "→ "; }
.word-notes { margin-top: 2px; }
`;

const DETAILS = `
<div dir="ltr" class="en context-en">{{ClauseTranslation}}</div>
<div dir="ltr" class="details">
<div class="parts">{{Parts}}</div>
{{#Root}}<div class="root">Root <strong>{{Root}}</strong> - {{RootMeaning}}</div>{{/Root}}
{{#OtherRootMeanings}}<div class="other">Other meanings: {{OtherRootMeanings}}</div>{{/OtherRootMeanings}}
{{#Related}}<div class="related">{{Related}}</div>{{/Related}}
</div>`;

const GRAMMAR = `{{#Grammar}}\n<div dir="ltr" class="word-notes">{{Grammar}}</div>{{/Grammar}}`;

const STANDARD = `{{#Standard}}\n<div dir="rtl" class="he standard">{{Standard}}</div>{{/Standard}}`;

const SOURCE = `<div dir="ltr" class="source">{{Text}}</div>`;

// The Recognize card of words (Hebrew to English) is turned off for now: set this to true to add it back to
// the Word note type. Turning it off or on changes the note type's templates, so the next import needs
// "Merge note types".
const RECOGNIZE_WORDS = false;

const WORD_RECOGNIZE = {
  name: "Recognize",
  front: `<div dir="rtl" class="he big">{{Hebrew}}</div>${STANDARD}\n<div dir="rtl" class="he context">{{Clause}}</div>\n${SOURCE}`,
  back: `{{FrontSide}}\n<hr id="answer">\n<div dir="ltr" class="meaning">{{Meaning}}</div>${GRAMMAR}${DETAILS}`,
};

const WORD_PRODUCE = {
  name: "Produce",
  front: `<div dir="ltr" class="meaning">{{Meaning}}</div>\n<div dir="rtl" class="he context blank">{{Clause}}</div>\n${SOURCE}`,
  back: `<div dir="ltr" class="meaning">{{Meaning}}</div>\n<hr id="answer">\n<div dir="rtl" class="he big">{{Hebrew}}</div>${STANDARD}${GRAMMAR}
<div dir="rtl" class="he context">{{Clause}}</div>${DETAILS}`,
};

export const WORD = {
  id: 1761955200001,
  name: "Prayer Trainer: Word",
  fields: ["Hebrew", "Standard", "Meaning", "Grammar", "Parts", "Root", "RootMeaning", "OtherRootMeanings", "Related", "Clause", "ClauseTranslation", "Text"],
  templates: RECOGNIZE_WORDS ? [WORD_RECOGNIZE, WORD_PRODUCE] : [WORD_PRODUCE],
  css: CSS,
};

export const LINE = {
  id: 1761955200002,
  name: "Prayer Trainer: Line",
  fields: ["Hebrew", "Translation", "Previous", "Section", "Text"],
  templates: [
    {
      name: "Produce",
      front: `<div dir="ltr" class="en verse-en">{{Translation}}</div>
<div dir="ltr" class="source">{{Text}}{{#Section}} · {{Section}}{{/Section}}</div>`,
      back: `{{FrontSide}}\n<hr id="answer">\n<div dir="rtl" class="he line">{{Hebrew}}</div>`,
    },
    {
      name: "Next line",
      front: `<div dir="ltr" class="prompt">What's the next line?</div>\n<div dir="ltr" class="line context">{{Previous}}</div>
<div dir="ltr" class="source">{{Text}}{{#Section}} · {{Section}}{{/Section}}</div>`,
      back: `{{FrontSide}}\n<hr id="answer">\n<div dir="rtl" class="he line">{{Hebrew}}</div>\n<div dir="ltr" class="en">{{Translation}}</div>`,
    },
  ],
  css: CSS,
};

export const CLAUSE = {
  id: 1761955200003,
  name: "Prayer Trainer: Clause",
  fields: ["Hebrew", "Translation", "Previous", "Section", "Text"],
  templates: [
    {
      name: "Produce",
      front: `<div dir="ltr" class="en verse-en">{{Translation}}</div>
<div dir="ltr" class="source">{{Text}}{{#Section}} · {{Section}}{{/Section}}</div>`,
      back: `{{FrontSide}}\n<hr id="answer">\n<div dir="rtl" class="he line">{{Hebrew}}</div>`,
    },
    {
      name: "Next clause",
      front: `<div dir="ltr" class="prompt">What's the next clause?</div>\n<div dir="ltr" class="line context">{{Previous}}</div>
<div dir="ltr" class="source">{{Text}}{{#Section}} · {{Section}}{{/Section}}</div>`,
      back: `{{FrontSide}}\n<hr id="answer">\n<div dir="rtl" class="he line">{{Hebrew}}</div>\n<div dir="ltr" class="en">{{Translation}}</div>`,
    },
  ],
  css: CSS,
};

export const NOTE_TYPES = [WORD, LINE, CLAUSE];
