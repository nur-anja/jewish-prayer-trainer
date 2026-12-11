# Recursive Constituency Chunking Algorithm

How a line of a text is split into its chunks (`chunks` in data/schema/text.schema.json). A terminal is one word of a chunk's `words`: words joined by a maqaf count as separate terminals. Cantillation marks are not used.

## Special cases

These lines are split by the rules below, not by the algorithm.

- **Poem verse halves:** In a poem whose verses are made of two halves, each verse is split between its two halves and nowhere else.

## Definitions and global constraints

- **Heavy Constituent (XP_heavy):** Any phrase XP that either **(a)** spans ≥ **4 terminals**, or **(b)** embeds a **PP**, **CP**, **TP**, or **coordinated projection (&P)**. All other constituents are **Light**.
- **Halt Condition:** Stop splitting any constituent containing ≤ **5 terminals**.
- **Floor Constraint:** Reject any split yielding a substring of **< 3 terminals**; merge orphans (1-2 terminals) into the sister node with which they share the closest c-command/projection bond. [Proposed, not decided: merge the orphan with an adjacent substring, the one with which it shares the lowest dominating node, or, on a tie, the one to its left; orphans are resolved left to right.]
- **Traversal Order:** Apply the splitting hierarchy top-down from **Level 1 to Level 5**, advancing to the next level only if a resulting node still exceeds 5 terminals.

## Splitting hierarchy (loosest to tightest attachment)

1. **Speech-Act Layer & CP Boundaries**
   - Split at the left edge of any coordinated CP or adjoined subordinate CP, keeping the C⁰ head (complementizer/conjunction) as the initial terminal of the right-hand chunk.
   - Split at each edge of a constituent of the SAP layer (VocP, InterjP) where CP material is on the other side.
2. **Clausal & Non-Finite Adjuncts (TP / vP / PredP Adjoined)**
   - Split at the left edge of participial, infinitival, or sentential adverbial adjuncts adjoined above the core predicate projection.
3. **Phrasal Adjuncts (PP / AdvP Adjoined to VP, PredP, or DP)**
   - Split at the left edge of adjoined PP or AdvP modifiers, keeping the P⁰ head attached to its DP complement.
4. **Core Clausal Spine ([Spec, TP] / T′ and Head / Complement)**
   - **4.1 Subject–Predicate Split:** Split between **[Spec, TP]** and **T′** (at the left edge of T⁰, or at the left edge of PredP when T⁰ is phonologically null in nominal/verbless clauses) when [Spec, TP] is **Heavy** and T′ contains ≥ 3 terminals.
   - **4.2 Head–Complement Split:** Split between V⁰ (or overt copular T⁰/Pred⁰) and its internal DP/CP/AP/PP complement when the complement is **Heavy**, keeping functional case/determiner heads (K⁰ / D⁰) with the complement.
   - **4.3 Embedded CP Modifiers:** Split at the left edge of restrictive relative CPs ([Spec, CP] / C⁰) inside a DP.
5. **Internal Phrasal Branching (Fallback)**
   - Split at the left edge of complement PPs inside complex NPs (N⁰ vs. PP), between coordinated internal projections (&P), between T⁰/modals and vP/VP, or between an overt copula/pronominal Pred⁰ and its DP/AP complement.

## Inviolable projection boundaries (never split)

Do not split between a **Head** and its immediate local projection if doing so strands a functional head or breaks a minimal maximal projection:

- D⁰ / Num⁰ / Q⁰ <-> NP complement
- P⁰ / K⁰ <-> DP complement
- C⁰ <-> TP complement
- N⁰ <-> genitive NP/DP complement (genitive/construct head-complement)
- AP <-> immediately modified N⁰
- Words joined by a maqaf
