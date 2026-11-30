# Conditional wording

Status: idea. The data has the field; no output shows it yet.

## Goal

Show in the PDFs and the Anki deck which wording is said by men and which by women, so a learner can tell the alternatives apart and study only the one they say.

## Background

- Some prayers have different wordings for men and for women. The schema marks them with `condition` (`men` or `women`) on a line, or on a clause where only part of a line differs (see the line's and clause's `condition` in data/schema/text.schema.json).
- First use: Birkot HaShachar, whose fourth blessing has a men's wording (Shelo Asani Isha) and a women's wording (She'asani Kirtzono), each its own section with one line.
- Words don't carry a condition: a word belongs to its clause and line, so it inherits theirs.
- Today both PDFs print the two wordings one after the other with nothing marking them, as if both were said, and the deck makes cards for both.

## Open questions

- PDFs: how to mark a conditional line or clause (a label such as "men" or "women" next to it, a margin mark, a different style)?
- Anki: tag the notes of conditional lines and clauses (for example `men` and `women`), so a learner can suspend the wording they don't say? Or build the deck for one wording, chosen when it is built?
- Anki: a word that appears only in one wording (such as "woman" in Shelo Asani Isha): does its word note get the tag too?
- Should a section whose only line is conditional show the condition in its title as well?
