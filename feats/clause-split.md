# Clause split

Status: parked. Nothing decided; the schema rules stand as they are.

## Question

Should a short pasuk be split into clauses at its main pause (the break between its two halves), the way a poem's two-half verse is? Today the schema splits a pasuk at its main pause only when the clause is long, so a short pasuk can stay one clause.

## Background

- A verse of a poem made of two halves is one line, and no clause crosses the break between the halves (schema, line and clause descriptions). Added with Maoz Tsur, whose verses have two halves.
- A pasuk follows the clause rule: a clause with its verb and everything attached to it; a long clause is split at its main pause, as the cantillation divides it; a list of short parallel parts joined by ו stays together.
- Eshet Chayil is from the Tanakh but is sung as a song of two-half verses. Its clauses already follow the halves, because each of its verses is long enough to be split at the main pause.
- Havdala has a short pasuk with two halves that is one clause today:

| Pasuk | First half | Second half | Clauses today |
|---|---|---|---|
| וּשְׁאַבְתֶּם מַיִם בְּשָׂשׂוֹן מִמַּעַיְנֵי הַיְשׁוּעָה | וּשְׁאַבְתֶּם מַיִם בְּשָׂשׂוֹן | מִמַּעַיְנֵי הַיְשׁוּעָה | 1 |

- A clause without a verb of its own is already accepted: the second half of Maoz Tsur's last verse.

## Options

| Option | For | Against |
|---|---|---|
| Keep the current rule | No changes; works for every text so far | A short pasuk with two parallel halves stays one clause, unlike a poem's two-half verse |
| Split every pasuk at its main pause, however short | One simple rule for all pesukim | Makes one-word clauses and cuts lists joined by ו, against the list rule (see below) |
| Split only pesukim of biblical poetry | Matches how Eshet Chayil and the Havdala pasuk are sung | Needs a test for "poetry" that can't be misread |
| Split a pasuk whose two halves are parallel (the second half restates or completes the first), even when short | Fits the Havdala pasuk and Eshet Chayil, leaves prose pesukim alone | "Parallel" is a judgment call, though easier to apply than "poetry" |

Pesukim that splitting at the main pause would break:

| Pasuk | Text | What would happen |
|---|---|---|
| וּכְתַבְתָּם עַל־מְזוּזֹת בֵּיתֶךָ וּבִשְׁעָרֶיךָ | Shema | The last word becomes a one-word clause |
| לַיְּהוּדִים הָיְתָה אוֹרָה וְשִׂמְחָה וְשָׂשֹׂן וִיקָר | Havdala | A list joined by ו is cut in the middle |

## If an option is chosen

1. Word the rule in the clause description of data/schema/text.schema.json.
2. Check every text against it and re-split the clauses that change.
3. Rebuild the PDFs and Anki decks. Clause notes are identified by their number in the line: a re-split line updates the notes of the clause numbers it keeps, adds notes for new ones, and leaves notes of clause numbers it no longer has in Anki, to be deleted by hand.

---

## Idea: a minimum clause length

Status: idea, not started. The schema rules stand as they are.

### Question

Should a clause of fewer than 3 words join a neighboring clause, so that each Anki card shows enough of the line to give context? The clause rules can leave clauses of 2 words, most recently "Hurry, Beloved | for the appointed time has come" in Yedid Nefesh, split because the second verb has a subject of its own.

### Proposed rule

> A clause of fewer than 3 words joins the neighboring clause it depends on, where the result has at most 7 words. This doesn't apply across the break between a verse's two halves, or where the cantillation of a pasuk divides the two.

It would have to say that it takes priority over the rule that verbs with a comma between them are in separate clauses (see row 1 below).

### Effect on the existing texts

Of 17 clauses with fewer than 3 words, 6 would merge and 11 would stay:

| # | Text | Short clause (words) | Neighbor | Result | Why |
|---|---|---|---|---|---|
| 1 | Birkot Hashachar, Vihi Ratzon | that You will accustom us to Your Torah (2) | and attach us to Your commandments (2) | Merges (4) | Prose, not a pasuk; overrides the comma rule |
| 2 | Birkot Hashachar, Vihi Ratzon | and attach us to Your commandments (2) | (row 1) | Merges with row 1 | Same merge |
| 3 | Menucha V'simcha, stanza 4, line 2 | He will hasten to strengthen you (2) | Arise, call out to Him (3) | Merges (5) | Poem line with no halves |
| 4 | Menucha V'simcha, stanza 4, line 3 | and also "we will revere You" (2) | [Say] "the soul of every living thing" (3) | Merges (5) | Poem line with no halves |
| 5 | Menucha V'simcha, stanza 4, line 4 | Eat with joy (2) | for already He has favored you (3) | Merges (5) | Poem line with no halves |
| 6 | Yedid Nefesh, stanza 4, line 3 | Hurry, Beloved (2) | for the appointed time has come (3) | Merges (5) | Inside the first half of the verse |
| 7 | Maoz Tsur, line 3 | of the barking foe (2) | When You prepare a slaughter (3) | Stays | Across the break between halves |
| 8 | Maoz Tsur, line 4 | the dedication of the altar (2) | then I will complete with a song of psalm (4) | Stays | Across the break between halves |
| 9 | Eshet Chayil, verse 8 | and strengthens her arms (2) | She girds with strength her loins (3) | Stays | Cantillation |
| 10 | Havdala | To the LORD belongs salvation (2) | upon Your people be Your blessing, Selah (4) | Stays | Cantillation |
| 11 | Havdala | LORD of Hosts (2) | happy is the person who trusts in You (4) | Stays | Cantillation |
| 12 | Havdala | LORD, save! (2) | May the King answer us on the day we call (4) | Stays | Cantillation |
| 13 | Shema | Hear, Israel (2) | the LORD is our God, the LORD is one (4) | Stays | Cantillation |
| 14 | Shema, V'ahavta | upon your heart (2) | that I command you today (4) | Stays | Cantillation (the schema's own example) |
| 15 | Shema, V'ahavta | And you shall teach them to your children (2) | and speak of them (2) | Stays | Cantillation |
| 16 | Shema, V'ahavta | and speak of them (2) | (row 15) | Stays | Cantillation |
| 17 | Shema, V'ahavta | when you lie down and when you rise up (2) | when you sit in your house and when you walk on the way (4) | Stays | Cantillation |

### Other options

| Option | For | Against |
|---|---|---|
| A minimum only for the split at a verb with its own subject: it splits only where both clauses would have at least 3 words | Changes only the Yedid Nefesh clause | Leaves the other short clauses; other rules can still make new ones |
| The proposed rule without the cantillation exception | Clauses of 3+ words in pesukim too | Joins what the cantillation divides, such as "LORD, save! May the King answer us…" |
| Keep a dependent clause (starting with for, that, when, who) with the clause before, where together they have at most 7 words | Goes by grammar, not length | Leaves short clauses that aren't dependent, such as "LORD of Hosts"; contradicts the schema's relative-clause example |

### Open question

The rule that verbs sharing a subject stay in one clause names only verbs joined by ו. Two verbs with the same subject and no ו between them, such as Menucha V'simcha's "Arise, call out to Him", aren't covered. Dropping "joined by ו" would cover them, and no existing text would change.

### If the idea is taken up

1. Word the rule in the clause description of data/schema/text.schema.json.
2. Check every text against it and re-split the clauses that change.
3. Rebuild the PDFs and Anki decks; clause notes behave as described above under "If an option is chosen".

---

## Decided: when a clause is long

Status: decided. The rule is in the clause description of data/schema/text.schema.json.

### Rule

> A clause of more than 7 words is cut into clauses of at most 7 words, biggest cut first. In a pasuk, the cuts and their order are the cantillation's. Elsewhere, a clause is cut only between its sentence parts: its subject; its verb or, without a verb, what it says about its subject; the verb's object, including a phrase the verb needs; each phrase the sentence reads whole without; and each item of a list joined by ו. Cuts are ranked by these tests, each deciding only where the earlier ones tie: first, a cut that leaves no one-word part; then, a cut that sets off a phrase the sentence reads whole without; then, the cut that leaves the two parts' word counts closest, the first part being the longer one on a tie.

It replaces "a long clause is split at its main pause, as the cantillation divides it, and a list of short parallel parts joined by ו stays together", which didn't say what "long" is or where the main pause is without cantillation.

### Why this wording

- 7 words: of 97 clauses, all but 6 had 2–7 words.
- Lists are capped too: a list of 8 or more words is as hard to hold as any other long clause.
- Biggest cut first, rather than "chunks of at most 7 words at the main pauses": with several possible cuts, the shorter wording doesn't say which to make or how many chunks to end up with. Cutting at the biggest cut first, and only while a part is over 7 words, settles both, and no clause spans a bigger break than the one it was cut at.
- Without cantillation, phrases first, then subject, verb and object: a text that isn't a pasuk has no cantillation. A phrase the sentence reads whole without (when, where, how, why, through whom) comes off most cleanly, leaving a sentence that still reads whole; cutting between subject, verb and object breaks the sentence itself, so it is left for when no phrase is left to cut off. Rules built around one sentence part, such as a long subject, were set aside: extra words can attach to any part.
- A phrase the verb needs, such as an object taken through a preposition, counts as the verb's object, not as a phrase to cut off: cutting it off breaks the sentence as badly as a cut between subject and verb.
- One-word parts last: cutting off a one-word phrase first would leave a one-word clause where a cut between subject, verb and object could give two balanced parts.
- Balance among cuts of the same kind, as for list items: it keeps the parts readable and is a test that can't be misread.
- Sentence parts include what a sentence without a verb says about its subject, as the clause definition does, and the items of a list, so one ranking covers every clause.
- One term, "cut", and the three tests in one ranked list: earlier wordings mixed "pause" and "cut" and spread the tests over sentences worded differently.
- A relative clause isn't named, because it is already a clause of its own: it has its own verb, and the schema already splits a clause around a relative clause inside it. An article with a participle, though translated as a relative clause, is part of the noun it describes.

### Clauses re-split

| Text | Line | Clauses now | Hebrew |
|---|---|---|---|
| Hamalach Hagoel | 1 | 1 | הַמַּלְאָךְ הַגֹּאֵל אֹתִי מִכָּל־רָע |
| Hamalach Hagoel | 1 | 2 | יְבָרֵךְ אֶת־הַנְּעָרִים |
| Hanerot Halalu | 1 | 2 | עַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת |
| Hanerot Halalu | 1 | 3 | וְעַל הַתְּשׁוּעוֹת וְעַל הַמִּלְחָמוֹת |
| Hanerot Halalu | 2 | 1 | וְכָל שְׁמוֹנַת יְמֵי חֲנֻכָּה |
| Hanerot Halalu | 2 | 2 | הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם |
| Al Hanissim | 1 | 1 | עַל הַנִּסִּים, וְעַל הַפֻּרְקָן, וְעַל הַגְּבוּרוֹת |
| Al Hanissim | 1 | 2 | וְעַל הַתְּשׁוּעוֹת, וְעַל הַמִּלְחָמוֹת |

Hamalach Hagoel is split at the revia on מִכָּל־רָע, the main division of the verse's first part before the segol on הַנְּעָרִים; its line got a comma there, as the line rule asks for a verse of the Tanakh.

### Related call, kept as is

Hanerot Halalu also makes the phrase after a comma its own clause, though it belongs to the verb before it ("through Your holy priests"). The schema's "usually ending at a comma" supports this.

## Tried: a clause rule without commas

Status: tried and dropped. The original rule was restored; this section keeps the attempt and the rule it led to, in case the question comes back (for example if a punctuation style is chosen, see [punctuation-style](punctuation-style.md)).

### Question

Two sentences of the clause rule rely on Hebrew punctuation, and the punctuation of a prayer is an editor's choice:

> a clause with its verb (or, without a verb, what it says about its subject) and everything attached to it, usually ending at a comma. Verbs joined by ו that share their subject, with no comma between them, are in one clause; a verb with a subject of its own starts a new clause.

Can they be stated by grammar alone, so that punctuation decides nothing in the data? Raised with Sim Shalom, whose punctuation differs between siddurim.

### What the comma decides

Checked over all 12 texts: 8 clauses with more than one verb in the past, future, imperative or present form, and 19 boundaries between verbs that share their subject. In every case the comma marks one thing: whether the earlier verb has words of its own, not shared with the next verb.

| Case | Between the verbs | Clauses |
|---|---|---|
| "I will trust and not be afraid" (Havdala) | Only a negation | One |
| "who has kept us alive and sustained us and brought us to this time" (Chanukah candles) | Nothing; each "us" is a suffix | One |
| "that You will accustom us to Your Torah, and attach us to Your commandments" (Birkot HaShachar) | A phrase of the earlier verb alone | Two |

### Resulting rule

Replacing both sentences, after several rounds:

> A verb in the past, future, imperative or present form starts a new clause when its subject differs from the previous one's, or when the previous one has an object or phrase that it doesn't share (suffixes, particles and adverbs don't count). A one-word clause joins the neighbouring clause in its line or half-verse that shares its subject or object, or else the one before it; a line or half-verse of one word is one clause.

It gives the same clauses as today in all 12 texts. What each part is for:

| Part | Why it is needed |
|---|---|
| "in the past, future, imperative or present form" | Infinitives and participles aren't the verb of a clause. Without this, 10 existing clauses split, such as "and bend our inclination ‖ to subjugate itself to You" |
| "an object or phrase that it doesn't share" | The outcome wanted: a clause is one predication, and it ends where a verb has words of its own. A phrase both verbs share doesn't split them |
| "suffixes, particles and adverbs don't count" | Keeps Shehecheyanu (object suffixes) and "have mercy, please, and do not hide" (Yedid Nefesh) in one clause each. An earlier wording, "a phrase built on a noun or pronoun", also left out objects that are infinitive phrases |
| The one-word sentence | Eshet Chayil verse 6, וַתִּקָּחֵהוּ, would otherwise be a one-word clause: "a field" is the object of "considered" alone. Today it stays only because there is no comma before it |

Without the condition on unshared objects and phrases, every verb sharing a subject would be in one clause: the requests of Birkot HaShachar's "may it be the will" would become one clause of about 57 words, cut by word counts instead of by request.

### Why it was dropped

- Too complicated for what it fixes: the original rule matches all 12 texts, and its comma conditions only matter if a text's punctuation is changed.
- The original rule handles infinitives and participles without saying so: they are part of "everything attached to" the clause's verb, and the Shema infinitives joined by ו ("when you sit in your house and when you walk on the way") have no comma between them. A shorter rule without the comma, limited to verbs joined by ו, splits that Shema clause, and fixing it needs the form condition above.
- An intermediate version was applied to the schema and reverted: it said "a verb" without the form condition, so it contradicted the 10 clauses above.

### Also considered

Following the grammatical definition of a clause instead: each verb in the past, future, imperative or present form starts a clause, and a one-word clause joins a neighbour. Simpler to state, but it splits three clauses that read as one unit today:

| Text | First clause | Second clause |
|---|---|---|
| Chanukah candles | שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ | וְהִגִּיעָנוּ לַזְּמַן הַזֶּה |
| Yedid Nefesh | וְחוּסָה נָא | וְאַל תִּתְעַלָּם |
| Yedid Nefesh | הִגָּלֶה נָא | וּפְרֹס חֲבִיבִי עָלַי |

It also needs to say which neighbour a one-word clause joins: joining the clause before it would move "I will trust" (Havdala) into "Behold, God is my salvation".
