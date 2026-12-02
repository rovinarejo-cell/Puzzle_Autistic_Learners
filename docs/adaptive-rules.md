# Adaptive rules

The engine selects a puzzle level and optional support using task-specific activity. It makes deterministic selections from the authored catalog. Its output contains the selected puzzle ID and difficulty, recommended difficulty, support level, reason, evidence, and rule.

The engine considers up to four recent graded outcomes for the same learner and reasoning domain. A completed puzzle contributes its final correctness. A skipped puzzle with a known incorrect response can contribute an incorrect outcome. Unattempted skips and unfinished work do not contribute an adaptation outcome. The evidence includes first-attempt correctness, total and incorrect submissions, and hint requests. Guests build evidence within the current session.

## Rule order

Rules are evaluated from top to bottom.

| Condition | Difficulty | Support |
| --- | --- | --- |
| Fewer than three graded outcomes | Level 1 | Independent |
| At least two incorrect submissions or at least three hint requests | Down one level, with a floor of Level 1 | Guided support. Four or more incorrect submissions or five or more hints recommend a demonstration. |
| Four graded outcomes, at least three correct, with at most one hint request | Up one level, with a ceiling of Level 3 | Independent |
| Other combinations | Keep the current level | Visual hint for one incorrect submission or two hints. Independent otherwise. |

Domain isolation applies before the evidence window is taken. The first unvisited puzzle at the recommended level and domain is selected in catalog order. If there is no eligible candidate, the reason explains the exhausted level. An explicit retry remains on the current puzzle.

## Support and facilitator control

Independent play offers support controls without opening them. A visual hint highlights a clue, guided support breaks the task into steps, and a demonstration shows a worked example using different items. Only support the learner opens or uses is recorded.

In a facilitated session, the opening suggestion follows the facilitator's domain and starting level. Later suggestions include the adaptive rule and its evidence. The facilitator accepts the suggestion, chooses another unvisited puzzle in the current domain, or ends the session. The decision history preserves the original suggestion and any override. Learners can open **Why this puzzle?** during play. Facilitators can review the record by learner and session.
