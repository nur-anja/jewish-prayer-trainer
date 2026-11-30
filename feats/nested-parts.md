# Nested parts

Status: done. Shown in the outputs.

## Goal

Show in the PDFs and the Anki deck what a part is built from, where a part that is learned as one unit is built from smaller words, so a learner sees both the unit and how it is made.

## Background

- A part can have its own `parts`: the parts it is built from (see the part's `parts` in data/schema/text.schema.json). For now it is given only for a preposition built from a preposition and a noun.
- First use: Birkot HaShachar, Hama'avir Sheina, line 2. The part for "before" is one preposition part, built from the preposition "to" and the construct plural noun "face of".
- The outputs show the nested parts like the part itself, indented under it in a smaller font: in both PDFs and on the Anki word cards, where each nested part gets its own grammar links (`partsHtml` in scripts/render/common.mjs).

## Open questions

- Which other compound prepositions should get nested parts later?

## Done: an article with a personal pronoun

The article followed by a 3rd person personal pronoun, meaning "that" or "those", is one demonstrative pronoun part with the article and the personal pronoun as its nested parts (Al Hanissim, Chanukah Candle Blessings and Hanerot Halalu). `wordGrammarNotes` in scripts/render/grammar-notes.mjs also looks in nested parts, so the word still links to the "This and that" note.

Not changed: the article followed by a word that is already a demonstrative (the article agrees with the noun, and both parts keep their own meaning), and a demonstrative that exists only with the article (the rest isn't a word on its own).
