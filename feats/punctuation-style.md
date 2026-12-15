# Punctuation style

Status: decided for now: a line is punctuated as the siddur punctuates it, and where siddurim differ, as the more common one does (the rule is in the line's `hebrew` in data/schema/text.schema.json). Punctuation mattered mainly for splitting lines, and chunks are now split without it. The options below stay for a later decision on a style of our own. Hamalach Hagoel and Sim Shalom, whose commas had followed the old split, were re-punctuated from memory of the common siddurim, not checked against a source.

## Question

How should the Hebrew of a text be punctuated when its source has no punctuation, or when siddurim punctuate it differently?

## Background

- Before the decision above, the line's `hebrew` kept the source's punctuation, and a verse from the Tanakh without punctuation got ׃ at the end and a comma between its chunks.
- The chunk rule doesn't refer to punctuation (see [chunk-split](chunk-split.md)), so the punctuation style can be chosen freely.
- The sections below were written when chunks were called clauses; "clause" there means a chunk.
- The prayers had no punctuation originally; any punctuation is an editor's choice. Modern siddurim add commas and periods in a broadly modern style, each with its own conventions; Koren relies mostly on its page layout, breaking the text into short lines by sense. No siddur is known to follow the Academy of the Hebrew Language's punctuation rules exactly (not checked against sources).
- The English translation already follows English punctuation rules.
- First raised with Sim Shalom, where siddurim differ: some have almost no commas, some put a comma between every list item.

## How Sim Shalom was punctuated

The clauses were decided first and the commas placed after them, so the comma conditions of the clause rule decided nothing:

1. The text was first written with commas roughly as siddurim have them, including commas inside the lists.
2. The lines were divided into clauses by grammar: the closing blessing splits after its opening words, as in Birkot HaShachar, and the clause starting with "for" in line 2 is a clause of its own.
3. Three clauses had more than 7 words; the clause rule's three ranking tests chose their cuts.
4. A comma was put at each clause boundary inside a line, and the commas that fell inside a clause were removed:

| Comma | Line | Kept or removed | Why |
|---|---|---|---|
| after וְרַחֲמִים | 1 | Kept | Cut of a long clause |
| after וּבְרָכָה | 1 | Removed | Inside a clause |
| after פָּנֶיךָ (before כִּי) | 2 | Kept | Clause boundary |
| after אֱלֹהֵינוּ | 2 | Kept | Cut of a long clause |
| after חֶסֶד | 2 | Removed | Inside a clause |
| after יִשְׂרָאֵל | 3 | Kept | Cut of a long clause |
| after יְיָ | 4 | Kept | Clause boundary |

The comma conditions couldn't have decided anything: Sim Shalom has no two verbs joined by ו, and every boundary was decided by grammar or by the cutting tests. In a text whose punctuation we choose and that has verbs joined by ו with a shared subject, choosing the comma between them would also choose the clauses; that case is still open.

## Options

| Option | For | Against |
|---|---|---|
| Commas at chunk ends only | Each comma matches where a chunk on the cards ends; no judgment calls, so it's easy to apply the same way to every text | No commas inside a chunk, so long lists and addresses to God aren't marked, and the Hebrew can look sparse |
| Commas at chunk ends, plus around an address to God | Keeps the most useful reading aid for a learner with limited Hebrew; still almost no judgment calls | A chunk can hold commas inside it; one more case to define |
| Modern Hebrew rules (the Academy's) | Shows the sentence structure (lists, addresses, inserted phrases) to a learner; an outside standard; looks like a modern printed text | Optional commas leave room for judgment; commas inside chunks; the 11 existing texts would need re-punctuating and checking |
| Copy one siddur's punctuation | Not invented by us | Siddurim differ, so the choice of siddur decides; not every text is in the same siddur |

## Open questions

- Should we check how a few siddurim punctuate Sim Shalom and one or two other texts before choosing? That means fetching outside sources.
- Does the chosen style apply to Tanakh verses without punctuation too, replacing the current rule, or only to other texts?
- Do the existing texts get re-punctuated to the chosen style?

## If an option is chosen

1. Word the rule in the line's `hebrew` description in data/schema/text.schema.json.
2. Re-punctuate the texts in texts/ and processed/json/ that don't follow it.
3. Run `npm run check`.
