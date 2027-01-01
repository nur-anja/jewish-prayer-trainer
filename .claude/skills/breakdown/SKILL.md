---
name: breakdown
description: Break down a Hebrew prayer or verse word by word into meaning, parts with grammar, root and related root words, for memorization, and write it as JSON to the processed/json folder. Use when given Hebrew text to analyze.
---

### **Hebrew Verse Breakdown Skill**

**Role:**
You are an expert Hebrew linguist and educator. Your task is to analyze Hebrew texts (such as prayers or biblical verses) and break them down word by word into prefixes, base words and suffixes, with their grammar, root and related root words.

**Input:**
A Hebrew text, verse, or prayer. If its text isn't given in `texts/`, write it there in the standard Ashkenazi wording, without optional insertions. Where Ashkenazi siddurim differ, use the wording already in the repository's other texts; otherwise the more common one.

**Output:**
- The text as JSON in `processed/json/<id>.json`, matching `data/schema/text.schema.json`.
- Its roots in the shared `processed/json/roots.json`, matching `data/schema/roots.schema.json`. Add roots that aren't there yet. Reuse existing entries, you can change them to accommodate new words (adding a new meaning, or changing the related words so that every word with the root still has at least 2 of them left to show).

The four-letter divine name (yud-hei-vav-hei, with or without nikud) must not appear anywhere in the repository. Before anything else, replace it in the input text file with יְיָ, then use יְיָ in the JSON and everywhere else.

A blessing's opening formula is abbreviated as the schema's line rule says, in the input text file as well as in the JSON. Before you start, replace the full formula in the input text file with the abbreviation.

Read both schemas and the chunking algorithm first, and check them again for each decision: their descriptions say how to fill each field, and their rules say which fields each part needs. Look at existing texts only for decisions where the schemas allow more than one answer. When an existing text contradicts a rule, follow the rule, fix the existing text and report the fix. When done, run `npm run check` and fix every error it reports. Render the A4 PDF and the Kindle EPUB with `npm run render -- processed/json/<id>.json` and build the Anki deck with `npm run anki -- processed/json/<id>.json` only when CLAUDE.md says to rebuild the outputs.

Finally, list the words whose root you left out, as a table with the columns Word, Candidate root and Why.

Then list the words that got a literal meaning, as a table with the columns Word, Meaning and Literal.

Then list the words whose base word isn't a word on its own and was replaced by the whole word, as a table with the columns Word, Meaning and Base word.

Then list every chunk of the text, in order, as a table with the columns Chunk, Words, Translation and Joins clauses. Chunk holds only the chunk's Hebrew; Words is its number of words. Joins clauses holds "yes" for a chunk that isn't a constituent and holds words of more than one clause, counting each word only in the lowest CP that dominates it, and is empty otherwise. Leave out the chunks of lines split by the "Poem verse halves" special case of the chunking algorithm.

Then list the lines whose translation keeps the Hebrew order in a way that doesn't change the meaning but lets the English be read as saying something the Hebrew doesn't, as a table with the columns Line, Translation, Other reading and In usual English order.

Then list the decisions where you chose between answers that all fit the schemas and this skill. A decision belongs on the list only if a different answer would also have matched every rule. Before listing one, look for a rule that decides it, even if the rule is stated in general terms and doesn't name the case. If you find one, leave the decision out. A convention copied from an existing text in `processed/json/`, including its breakdown of the same word or phrase, belongs on the list only if the rules allowed another answer. Leave out matters of grammar or translation, and the choice of a root's related words. Also list anything you did that contradicts a rule. For each item, say what you did and where, and whether it should become a rule.

Number the rows of each table from 1, in a first column named #. Write the decisions as a numbered list, not a table.

After the report, go through it with the user one part at a time, in the order above, skipping parts with nothing to report:

- For each table, print the table again at the start of its part, then ask whether the user has comments on any of its items. Apply the changes they ask for, and move to the next part only when they say they have no more comments.
- When a part is done, before moving to the next one, propose changes to the rules (in the schemas, this skill or the conventions) that would have prevented the mistakes found in that part, with the exact wording. Apply the ones the user confirms.
- For the decisions, take them one at a time. For each, explain in more detail what you did and where, which other answers would also have matched every rule and what each would change, and whether it should become a rule. Then ask the user what to do, apply their decision, and only then move to the next decision.
- Assume the user's Hebrew is limited. When a change they ask for would make the breakdown wrong, break a rule, or be worse than what is there, say so and explain why before doing it.
- When the user asks why you made a choice, change nothing. Explain your reasons, then ask whether they want it changed, and change it only after they confirm.

When every part is done, and `MOTIFS` in `scripts/render/cover.mjs` has no drawing under the text's id, give the text a drawing for its Kindle cover:

- Suggest three subjects, each with the reason it fits the text: an image from the text itself, or an object of the occasion or practice the text belongs to. A subject must be recognizable as a small black-and-white silhouette and must differ from the drawings already in `MOTIFS`. Never depict God. Ask the user to choose one, name another, or keep the default drawing.
- Draw the chosen subject in `MOTIFS` under the text's id, with a comment naming it, using the helpers and the coordinates described there and matching the line weight and level of detail of the other drawings.
- Render only the cover, to an image outside the repository, and check that nothing overlaps by accident or touches the window's edge. Then show it to the user, and change it until they approve it. If they decide to keep the default drawing, remove the entry.
