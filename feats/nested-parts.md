# Nested parts

Status: idea. The data has the field; no output shows it yet.

## Goal

Show in the PDFs and the Anki deck what a part is built from, where a part that is learned as one unit is built from smaller words, so a learner sees both the unit and how it is made.

## Background

- A part can have its own `parts`: the parts it is built from (see the part's `parts` in data/schema/text.schema.json). For now it is given only for a preposition built from a preposition and a noun.
- First use: Birkot HaShachar, Hama'avir Sheina, line 2. The part for "before" is one preposition part, built from the preposition "to" and the construct plural noun "face of".
- The outputs ignore the field today: the PDFs and the deck show the part as one part.

## Open questions

- PDFs: how to show the nested parts (a sub-line under the part, in brackets after it)?
- Anki: on the word card, a sub-row under the part, or a line in the part's row? Does each nested part link to its grammar note, like a top-level part?
- Which other compound prepositions should get nested parts later?

## Planned: an article with a personal pronoun

The article followed by a 3rd person personal pronoun makes a new word meaning "that" or "those". Today it is two top-level parts, the article and the personal pronoun, and the word's meaning gives the demonstrative sense. The plan is to make it one demonstrative pronoun part, meaning "that" or "those", with the article and the personal pronoun as its nested parts. It appears today in Al Hanissim, Chanukah Candle Blessings and Hanerot Halalu.

Not affected: the article followed by a word that is already a demonstrative (the article agrees with the noun, and both parts keep their own meaning), and a demonstrative that exists only with the article (the rest isn't a word on its own).

Steps:

1. Schema: rewrite the part's `type` rule (a 3rd person pronoun after the article is personal, and the word's meaning gives the demonstrative sense) and the word's `literal` rule (left out for a pronoun with the article; its grammar note explains how it is built), and allow nested parts on such a pronoun.
2. Texts: change the three texts.
3. Outputs: `wordGrammarNotes` in scripts/render/grammar-notes.mjs finds an article followed by a pronoun among the top-level parts and links the word to the "This and that" note. Make it also look in nested parts, so the link isn't lost.
