# Roots with the same letters and different meanings

Status: done. The rules are in data/schema/roots.schema.json and the word's root and homonym descriptions in data/schema/text.schema.json; `npm run check` enforces what a schema can't.

## Goal

Let roots.json hold two entries for one set of root letters when they carry unrelated meanings, so each word links to the sense it actually comes from, and its related words show only that sense.

## Background

roots.json was keyed by the root letters, so each spelling had exactly one entry. When the same letters carried two meanings, both shared that entry, its meaning listed both senses, and its related words mixed them: "bread" in Menucha V'simcha showed "war" as a related word.

## How it works

- A root's letters can be shared by words of different origins (homonyms). Meanings that developed from one another (polysemy) stay together as the senses of one homonym, however far apart they have drifted.
- Klein's dictionary decides whether two meanings have one origin: one when it derives one from the other, or both from one base, as certain or probable. A link it calls possible or uncertain, or gives only as some scholars' view, doesn't count. BDB decides for a word Klein leaves out.
- Only homonyms that a word in a text comes from are listed. A root whose words all come from one homonym keeps the plain form (`senses`, `related`); a root with words from two or more lists them under `homonyms`, each with an `id`, and never has both.
- A word of a root with homonyms names its homonym by id in its `homonym` field.
- The outputs show the senses and related words of the word's homonym, and, under "Other meanings", the senses of the root's other homonyms without their related words, so a learner who met the root elsewhere with another meaning isn't confused.

## Decided along the way

- A word that shares its root letters with no other word of its own origin gets no root (the text schema's root rule).
- The dictionary check (Sefaria's copies of Klein and BDB, December 2026) also corrected related words and senses of other origins in roots that have only one homonym in the texts.
