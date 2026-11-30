# Lemma

Status: idea, not started.

## Goal

Leave a word out of its own root's examples in the outputs even when the example is a different form of the same word, by comparing dictionary forms (lemmas) instead of spellings.

## Background

Each word card shows up to 3 of its root's related words from roots.json (`relatedFor` in scripts/render/common.mjs). It leaves out an example that is, or is a phrase containing, the word itself, its standard spelling or its base word, spelled exactly the same. That misses the same word in another form:

- A base word in construct keeps its construct form, so it doesn't match an example in the absolute form.
- Plural, dual and other inflected forms, and verbs in another person, tense or binyan form, are spelled differently.
- The same word with a different suffix inside an example phrase.

Comparing letters without nikud doesn't fix this: it drops different words that share their letters and still misses forms whose letters change.

## Design

- Text schema: a lemma on the part of a word that carries its root. Every word with a root has exactly one such part. Always set, so the filter and the check need no fallback.
- Roots schema: a lemma on each related word. For a phrase, the lemma of its word with the root.
- `relatedFor` leaves out an example whose lemma is the lemma of the word's root part.
- State in the schema that the lemma only serves to recognize the same word, so its rules need to be only as precise as that needs.
- Define it as the dictionary entry the word would be looked up under, spelled by the rule for the standard spelling.

## Open questions

- Participles: a participle can work as a verb, an adjective or a noun. The verb's lemma ties it to the verb; a participle that became a noun of its own gets its own lemma. Where the line falls needs a rule, as keeping a root with an unrelated meaning does.
- Verbs: the masculine singular 3rd person past in the word's binyan, so that each binyan is a different word. Some verbs aren't used in that form, and dictionaries list hollow and doubled roots differently.
- Whether forms of a root in different binyanim count as one word or several.
- Nouns with no singular (plural-only, dual) need a fallback.
- Plurals that differ from their singular beyond the ending.
- A feminine adjective form that is also a noun with its own meaning.
- Prepositions and particles with suffixes.
- Aramaic words, whose dictionary form is Aramaic.
- A phrase example with two words of the root.

## Steps

1. Decide the open questions, participles first.
2. Add the fields to both schemas and to the breakdown skill.
3. Fill the lemmas of the existing words and related words, derived from the parts where possible, and review them.
4. Switch `relatedFor` and the check in scripts/check-data.mjs to compare lemmas.
