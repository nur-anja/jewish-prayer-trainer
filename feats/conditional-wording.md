# Conditional wording

Status: idea. The data has the field; no output shows it yet.

## Goal

Show in the PDFs and the Anki deck when a line is said only under a condition (by men or by women today; later perhaps a time of year or a holiday), so a learner can tell alternatives apart and study only what they say.

## Background

- Some lines are said only under a condition. The schema marks such a line with `condition` (see the line's `condition` in data/schema/text.schema.json). Its values today are `men` and `women`; more are added when a text needs them.
- First use: Birkot HaShachar, whose fourth blessing has a men's wording (Shelo Asani Isha) and a women's wording (She'asani Kirtzono), each its own section with one line.
- Only lines have a condition for now; sections, chunks or words get one when a text needs it.
- Today the A4 PDF and the Kindle EPUB print the two wordings one after the other with nothing marking them, as if both were said, and the deck makes cards for both.

## Open questions

- PDFs: how to mark a conditional line (a label such as "men" or "women" next to it, a margin mark, a different style)?
- Anki: tag the notes of conditional lines (for example `men` and `women`), so a learner can suspend the wording they don't say? Or build the deck for one wording, chosen when it is built?
- Anki: a word that appears only in one wording (such as "woman" in Shelo Asani Isha): does its word note get the tag too?
- Should a section whose only line is conditional show the condition in its title as well?
