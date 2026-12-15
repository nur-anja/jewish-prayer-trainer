# Chunk split

## Decided: recursive constituency chunking

Status: decided. The rule is in [data/schema/chunking.md](../data/schema/chunking.md), and the chunk description of data/schema/text.schema.json refers to it. The texts were re-split by it.

### Question

The rule below ("a clause rule without commas") split lines by predicates and changes of subject, then cut long parts by ranking tests, with exceptions fitted to the texts processed so far. It was replaced by a general top-down algorithm from syntax: a line is split only while a part has more than 5 words, at the loosest attachment first.

### Rule, in short

- A part of 5 words or fewer isn't split.
- A cut that leaves a part of fewer than 3 words is rejected.
- A poem's verse is split into its two halves and nowhere else, whatever their length.
- Other lines are split in order of attachment, loosest first: coordinated and subordinate clauses; non-finite and sentential adjuncts; phrase adjuncts; subject and predicate, head and heavy complement, relative clauses; then splits inside phrases, such as between list items.
- An address or interjection outside the clause (a VocP or InterjP of the SAP layer) is split off at the loosest level, with the clause boundaries.
- A level keeps only its cuts at the highest node where any is allowed, as many as the 3-word minimum allows; between sets of cuts, the most even parts, then the longer part first. Lower cuts come up when the parts start again from level 1. A list joined throughout by the same conjunction, or by none, counts as flat.
- Any complement of a noun except a genitive one (construct state or with של) can be cut off its noun, whatever its category.
- Every part of more than 5 words that a cut leaves starts again from level 1.
- The subject is cut from its sister wherever it ends up: [Spec, TP] with T′, or [Spec, vP] with v′ in a verb-first clause, where the verb has moved to T⁰. The cut is always at the subject's right edge; a cut at its left edge in a verb-first clause is level 5's, between T⁰ and vP.
- Cantillation isn't used.

### Changed from the rule below

- The split parts are called chunks, not clauses, so that "clause" means only the grammatical term. The JSON field `clauses`, the Anki note type Clause and its fields were renamed with it. The sections below were written before the rename: "clause" there means a chunk.
- A line of 5 words or fewer is never split, except a poem's verse into its halves. The old rule also split short lines at a change of subject or after a relative clause.
- The limit is 5 words, not 7, so infinitive phrases, time phrases, heavy objects and long lists are split off more often.
- The minimum of 3 words has one exception, the split between a poem verse's halves; the old rule also allowed shorter parts after a relative clause.
- A poem's verse is always exactly two chunks, its halves: split even when it has 5 words or fewer, and not split further when a half has more than 5, so every verse of a poem is split the same way.

### A part that isn't a constituent

A cut can leave a part that isn't a constituent: when a phrase of fewer than 3 words follows a relative clause, the part after the cut holds the relative clause and that phrase of the main clause. Starting such a part again from level 1 can cut it across the clause boundary, joining words of two clauses in one chunk. The Shema line ending in "on your heart" is split into "and these words shall be", "which I command you", and "today on your heart", where "today" belongs to the relative clause and "on your heart" to the main clause.

Decided: accept it. Every part restarts from level 1, and the breakdown skill's report lists the chunks that aren't constituents and hold words of more than one clause, for review.

Options kept in case this is revisited:

- Only a part that is a constituent starts again from level 1; a part that isn't continues from the next level. The Shema line would end as 3 and 6 words ("which I command you today on your heart").
- A part that isn't a constituent isn't split again. The same result for the Shema line, but a long part of that kind could stay long.

### Still open

Found while re-splitting the texts:

- A fronted adjunct isn't split off: level 3 cuts only at an adjunct's left edge, which for a fronted adjunct is the start of the substring. Hanerot Halalu 2 keeps "And all eight days of Chanukah these candles are holy" as one chunk of 8 words.
- The levels rank cuts by the kind of attachment, not by depth, so an adjunct inside a relative clause (level 3) is cut before the relative clause itself (level 4.3). In Hamalach Hagoel, Shema and the Chanukah texts this leaves a chunk that joins words of two clauses, such as "from all evil bless the lads".
- Verbs coordinated under one complementizer are a TP coordination, cut only at level 5, so a level 4 cut inside the second verb's phrase comes first. The Chanukah candle blessing splits as "who has sanctified us with His commandments and commanded us" and "to light the light of Chanukah".

## Replaced: a clause rule without commas

Status: replaced by [recursive constituency chunking](#decided-recursive-constituency-chunking). The rule was in the clause description of data/schema/text.schema.json. It also settles the two parked questions below (a short pasuk's main pause, a minimum clause length) and amends the ranking tests of [when a clause is long](#decided-when-a-clause-is-long).

### Question

The clause rule relied on commas: a clause ended "usually at a comma", and verbs joined by ו that share their subject were one clause only "with no comma between them". For a verse of the Tanakh without punctuation, the line rule put a comma between its clauses, so the two rules pointed at each other, and elsewhere a siddur's editor decided clauses through their punctuation. The clause rule had to stop referring to punctuation before a punctuation style could be chosen freely (see [punctuation-style](punctuation-style.md)).

### Rule, in short

- A line is one clause unless one of the splits below applies.
- A predicate is a verb in the past, future, imperative or present form, or what a statement without such a verb says about its subject. A verb inside a title or name isn't a predicate.
- A change of subject between predicates starts a new clause, at the first word attached to the new predicate alone. So predicates that share their subject stay together, and an address or other word attached to no predicate stays with the clause before it.
- Words after a relative clause that belong to a predicate before it start a new clause.
- A pasuk is split at its main pause, unless that cuts a list joined by ו; a poem's verse of two halves is split between them.
- A clause of more than 7 words is cut as before, until no allowed cut is left. The first ranking test is a cut between predicates, and no cut may put a word in a part with another predicate but without its own.
- No split leaves a clause of fewer than 3 words, except between the halves of a poem's verse and after a relative clause.
- A clause is "a part of the line", no longer "a subsentence": three clauses now hold two sentences (see below).

### Why this rule

- Existing clauses weren't kept at any cost: a change that made the rule shorter and the clauses no worse was accepted.
- Verbs sharing a subject stay together whatever their objects. Drafts that split them when two of them had objects or phrases of their own matched today's clauses better, but needed exceptions for object pronouns, for phrases shared by the verbs and for a bare verb between two others, each resting on one or two cases. The long-clause rule already keeps clauses short, and the new first ranking test makes it cut between predicates before cutting inside one.
- The main-pause split keeps Eshet Chayil's verses in their two halves, which the merged predicates would otherwise lose, and replaces the parked options for a short pasuk.
- One minimum of 3 words replaces three separate conditions: the long-clause rule's one-word test, a limit on the main-pause split and the one-word fix of the earlier attempt. Unlike the parked minimum, it blocks a split instead of merging clauses, so it never has to choose a neighbour or re-check the 7-word limit.
- Two-sentence clauses are accepted: keeping a sentence end as a boundary would need a test for where a sentence ends without punctuation, to bring back clauses of 2 words.
- Parts that follow from the others were removed: that a clause holds predicates, that predicates sharing a subject are one clause, where words attached to no predicate go, and that a line without a predicate is one clause. All of them follow from starting with one clause per line and splitting only where a rule says so.
- Parts that only the current texts made unnecessary were kept, because they matter in general: the list exception at the main pause (a short pasuk whose main pause falls inside a list), titles and names (a longer title with a verb in it), and the rule for words after a relative clause ("He put the book that I bought yesterday | on the table", where "on the table" belongs to "put").
- The relative-clause rule names the words after the relative clause, not the relative clause itself: the earlier wording, "splits it into three", also split off a relative clause of one word.
- No cut puts a word in a part with another predicate but without its own: when a cut between predicates is blocked by the minimum, the next allowed cut could otherwise put a phrase with the wrong verb. A long clause with no allowed cut stays as it is: a clause over 7 words is better on a card than a phrase paired with the wrong verb, or a clause of 1 or 2 words.
- That condition applies to cuts only. Applied to every clause, it would also split off a subject that comes before a relative clause, as in "The man whom I saw yesterday | went to the big market".
- The cut between predicates stays the first ranking test, though the condition above already rules out most cuts inside a predicate's words: without it, a phrase that can be dropped would be cut off before the cut between two predicates.

### Clauses re-split

| Text | Line | Clause now | Before |
|---|---|---|---|
| Birkot HaShachar | 16:2 | שֶׁתַּרְגִּילֵנוּ בְּתוֹרָתֶךָ, וְדַבְּקֵנוּ בְּמִצְוֹתֶיךָ | 2 clauses |
| Birkot HaShachar | 16:2 | וְלֹא לִידֵי נִסָּיוֹן, וְלֹא לִידֵי בִזָּיוֹן | 2 clauses |
| Chanukah candles | 1:1 | אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל חֲנֻכָּה | 2 clauses |
| Shema | 1:1 | שְׁמַע יִשְׂרָאֵל יְיָ אֱלֹהֵינוּ יְיָ אֶחָד | 2 clauses |
| Shema | 3:3 | וְשִׁנַּנְתָּם לְבָנֶיךָ וְדִבַּרְתָּ בָּם | 2 clauses |
| Shema | 3:3 | בְּשִׁבְתְּךָ בְּבֵיתֶךָ וּבְלֶכְתְּךָ בַדֶּרֶךְ וּבְשָׁכְבְּךָ וּבְקוּמֶךָ | 2 clauses |
| Menucha V'simcha | 4:2 | קוּם קְרָא אֵלָיו יָחִישׁ לְאַמְּצָךְ | 2 clauses |
| Menucha V'simcha | 4:3 | נִשְׁמַת כָּל חַי וְגַם נַעֲרִיצָךְ | 2 clauses |
| Menucha V'simcha | 4:4 | אֱכוֹל בְּשִׂמְחָה כִּי כְבָר רָצָךְ | 2 clauses |
| Havdala | 1:3 | לַיְיָ הַיְשׁוּעָה, עַל עַמְּךָ בִרְכָתֶךָ סֶּלָה | 2 clauses |
| Havdala | 1:5 | יְיָ צְבָאוֹת, אַשְׁרֵי אָדָם בֹּטֵחַ בָּךְ | 2 clauses |
| Havdala | 1:6 | יְיָ הוֹשִׁיעָה, הַמֶּלֶךְ יַעֲנֵנוּ בְיוֹם קָרְאֵנוּ | 2 clauses |
| Eshet Chayil | 1:8 | חָגְרָה בְעוֹז מָתְנֶיהָ, וַתְּאַמֵּץ זְרֹעוֹתֶיהָ | 2 clauses |
| Yedid Nefesh | 4:3 | מַהֵר אָהוּב כִּי בָא מוֹעֵד | 2 clauses |

168 clauses became 154. Every clause has 3 to 7 words, except the three the minimum's exceptions keep: the two short halves in Maoz Tsur and "upon your heart" in the Shema.

### Fitted to these texts

The numbers and the main-pause split were chosen by how they work on these 12 texts, not tested on others: 7 words because most clauses had 2 to 7 words, 3 words because shorter clauses gave too little context on a card, and the main pause because it keeps Eshet Chayil's verses in two halves. The next text processed is their first real test; check its clauses against them.

### Still open

- The main pauses of the pesukim were taken from memory of the cantillation, not checked against a source. The splits that depend on them alone are Eshet Chayil verses 12, 13, 14 and 16 and Psalm 116:13 in Havdala.
- Commas that the line rule put between the clauses of a verse of the Tanakh may now fall inside a clause (Eshet Chayil verse 17). Left for the punctuation style.
- Two clauses' translations differed from their line's translation before the merge (Shema 6:7, Menucha V'simcha 4:3); the merged clauses now follow the line.

---

## Short pasuk split at its main pause

Status: decided by [the rule without commas](#decided-a-clause-rule-without-commas): a pasuk is split at its main pause, unless that cuts a list joined by ו or leaves a clause of fewer than 3 words. The Havdala pasuk below stays one clause, because its second half has 2 words.

### Question

Should a short pasuk be split into clauses at its main pause (the break between its two halves), the way a poem's two-half verse is? Today the schema splits a pasuk at its main pause only when the clause is long, so a short pasuk can stay one clause.

### Background

- A verse of a poem made of two halves is one line, and no clause crosses the break between the halves (schema, line and clause descriptions). Added with Maoz Tsur, whose verses have two halves.
- A pasuk follows the clause rule: a clause with its verb and everything attached to it; a long clause is split at its main pause, as the cantillation divides it; a list of short parallel parts joined by ו stays together.
- Eshet Chayil is from the Tanakh but is sung as a song of two-half verses. Its clauses already follow the halves, because each of its verses is long enough to be split at the main pause.
- Havdala has a short pasuk with two halves that is one clause today:

| Pasuk | First half | Second half | Clauses today |
|---|---|---|---|
| וּשְׁאַבְתֶּם מַיִם בְּשָׂשׂוֹן מִמַּעַיְנֵי הַיְשׁוּעָה | וּשְׁאַבְתֶּם מַיִם בְּשָׂשׂוֹן | מִמַּעַיְנֵי הַיְשׁוּעָה | 1 |

- A clause without a verb of its own is already accepted: the second half of Maoz Tsur's last verse.

### Options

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

### If an option is chosen

1. Word the rule in the clause description of data/schema/text.schema.json.
2. Check every text against it and re-split the clauses that change.
3. Rebuild the PDFs and Anki decks. Clause notes are identified by their number in the line: a re-split line updates the notes of the clause numbers it keeps, adds notes for new ones, and leaves notes of clause numbers it no longer has in Anki, to be deleted by hand.

---

## Idea: a minimum clause length

Status: replaced by the 3-word minimum in [the rule without commas](#decided-a-clause-rule-without-commas), which blocks a split instead of merging clauses. The proposal and its counts below are from before that rule.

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

Status: decided. The rule is in the clause description of data/schema/text.schema.json. Amended by [the rule without commas](#decided-a-clause-rule-without-commas): the first ranking test is now a cut between predicates, and the one-word test became the shared 3-word minimum.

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

Status: tried and dropped, then superseded by [the rule without commas](#decided-a-clause-rule-without-commas). The original rule was restored at the time; this section keeps the attempt and the rule it led to, in case the question comes back (for example if a punctuation style is chosen, see [punctuation-style](punctuation-style.md)).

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
