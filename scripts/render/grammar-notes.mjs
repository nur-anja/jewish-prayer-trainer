// Links from a word, or one of its parts, to the notes in grammar/ that explain its form. Used by the Anki
// cards (scripts/anki/deck.mjs), which show a part's links after its gloss and the word's links after its meaning.
//
// A part gets a link when the JSON says enough to know which note applies:
//
//   prefix (preposition, conjunction, article, particle)  Prefix letters
//     a vav consecutive                            Flipping vav, On a past form or On a future form, by the verb's form
//     a preposition prefix with "the" in it        Prefix letters, "The" hiding inside in, to, like
//   pronoun suffix on a noun                       Possessive endings
//   pronoun suffix on a preposition                Possessive endings, Same endings on prepositions
//   pronoun suffix on a verb                       Object endings
//     on an infinitive                             Object endings, After an infinitive
//   noun or adjective in construct                 Construct forms
//   noun or adjective in the plural                Plural forms (as well as Construct forms if both)
//   noun with a pattern                            Nouns built from roots, the pattern's section
//   part with an assimilated nun                   Letter assimilation: מ for "from" on a preposition,
//                                                    Roots starting with נ otherwise
//   part with an assimilated lamed                 Letter assimilation, The root לקח
//   verb, past / future                            Past tense / Future tense
//   verb, present / participle / passive participle  Participle
//
// A word gets a link when its meaning comes from its parts together, not from one of them:
//
//   article followed by a pronoun (this, that, these, those)  This and that; also where they are the nested
//                                                             parts of one part (that, those)
//   article followed by the whole word, as a pronoun          This and that, Pronouns only with "the"
//
// Nothing else links. Anchors follow GitHub's heading ids, so renaming a heading in grammar/ means updating
// it here.

const BASE = "https://github.com/nur-anja/jewish-prayer-trainer/blob/main/grammar/";

const NOTES = {
  prefix: ["prefix-letters.md", "Prefix letters"],
  hiddenThe: ["prefix-letters.md#the-hiding-inside-in-to-like", "Prefix letters"],
  possessive: ["possessive-endings.md", "Possessive endings"],
  onPreposition: ["possessive-endings.md#same-endings-on-prepositions", "Possessive endings"],
  object: ["object-endings.md", "Object endings"],
  onInfinitive: ["object-endings.md#after-an-infinitive", "Object endings"],
  construct: ["construct.md", "Construct forms"],
  plural: ["plural.md", "Plural forms"],
  past: ["past-tense.md", "Past tense"],
  future: ["future-tense.md", "Future tense"],
  flipToFuture: ["flipping-vav.md#on-a-past-form", "Flipping vav"],
  flipToPast: ["flipping-vav.md#on-a-future-form", "Flipping vav"],
  participle: ["participle.md", "Participle"],
  nunFrom: ["assimilation.md#מ-for-from", "Letter assimilation"],
  nunRoot: ["assimilation.md#roots-starting-with-נ", "Letter assimilation"],
  lamed: ["assimilation.md#the-root-לקח", "Letter assimilation"],
  "mem-prefix": ["nouns.md#מ-prefix", "Nouns built from roots"],
  "tav-prefix": ["nouns.md#ת-prefix", "Nouns built from roots"],
  "vav-tav-ending": ["nouns.md#ות-ending-for-abstract-nouns", "Nouns built from roots"],
  demonstrative: ["demonstratives.md", "This and that"],
  onlyWithThe: ["demonstratives.md#pronouns-only-with-the", "This and that"],
};

const link = (k, what) => {
  if (!NOTES[k]) throw new Error(`No grammar note for pattern "${k}" of ${what}`);
  return { url: encodeURI(BASE + NOTES[k][0]), title: NOTES[k][1] };
};

const VERB_FORMS = { past: "past", future: "future", present: "participle", participle: "participle", "passive-participle": "participle" };

// The notes for parts[i], as [{ url, title }]; empty when no note applies.
export function grammarNotes(parts, i) {
  const part = parts[i];
  const before = parts[i - 1];
  const isPrefix = part.hebrew.endsWith("־") && i < parts.length - 1;
  const keys = [];

  if (part.consecutive) {
    keys.push(parts[i + 1]?.form === "past" ? "flipToFuture" : "flipToPast");
  } else if (isPrefix && ["preposition", "conjunction", "article", "particle"].includes(part.pos)) {
    keys.push(part.pos === "preposition" && /\bthe\b/i.test(part.meaning) ? "hiddenThe" : "prefix");
  }
  if (part.pos === "pronoun-suffix" && before?.pos === "noun") keys.push("possessive");
  if (part.pos === "pronoun-suffix" && before?.pos === "preposition") keys.push("onPreposition");
  if (part.pos === "pronoun-suffix" && before?.pos === "verb") {
    keys.push(before.form === "infinitive-construct" ? "onInfinitive" : "object");
  }
  if (part.pattern) keys.push(part.pattern);
  if (part.assimilated === "nun") keys.push(part.pos === "preposition" ? "nunFrom" : "nunRoot");
  if (part.assimilated === "lamed") keys.push("lamed");
  if (["noun", "adjective"].includes(part.pos)) {
    if (part.construct) keys.push("construct");
    if (part.number === "pl") keys.push("plural");
  }
  if (part.pos === "verb" && VERB_FORMS[part.form]) keys.push(VERB_FORMS[part.form]);

  return keys.map((k) => link(k, part.hebrew));
}

// The notes for the word as a whole, as [{ url, title }]; empty when no note applies.
export function wordGrammarNotes(word) {
  const keys = [];
  // The word's parts and, for each part built from smaller parts, those too.
  const lists = [];
  const collect = (parts) => {
    lists.push(parts);
    for (const p of parts) if (p.parts) collect(p.parts);
  };
  collect(word.parts);
  for (const parts of lists) {
    for (let i = 1; i < parts.length; i++) {
      if (parts[i - 1].pos === "article" && parts[i].pos === "pronoun") {
        keys.push(parts[i].hebrew === word.hebrew ? "onlyWithThe" : "demonstrative");
      }
    }
  }
  return keys.map((k) => link(k, word.hebrew));
}
