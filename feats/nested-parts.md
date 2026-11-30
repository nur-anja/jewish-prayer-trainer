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
- Which other parts should get nested parts later (other compound prepositions; an article with a personal pronoun meaning "that" or "those")?
