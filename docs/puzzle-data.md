# Puzzle data

The library contains 61 authored puzzles, with at least five puzzles per domain at each of three levels.

| Domain | File | ID prefix |
| --- | --- | --- |
| Pattern Recognition | `src/data/puzzles/patterns.ts` | `pat-` |
| Sequencing | `src/data/puzzles/sequences.ts` | `seq-` |
| Classification | `src/data/puzzles/classification.ts` | `cls-` |
| Cognitive Flexibility | `src/data/puzzles/flexibility.ts` | `flx-` |

Levels are 1 (Introductory), 2 (Intermediate), and 3 (Advanced). The catalog order determines the first available puzzle at each level. Use **Teacher dashboard → Inspect puzzle library** to inspect instructions, answer keys, and hints.

## Common fields

Every puzzle has an ID, domain, level, interaction kind, title, instruction, content, answer, explanation, hint, and estimated interaction complexity. Choice puzzles provide answer options. A visual item can carry a glyph and color in addition to its readable label and text equivalent.

| Kind | Content | Answer |
| --- | --- | --- |
| `choice` | Clues or visual items and a set of answer options | Exactly one option label |
| `group` | Pictures and labelled bins | A bin name for each picture |
| `order` | A shuffled list of distinct items | Item labels in the required order |
| `rule-change` | The same set of cards, a first rule, and a different new rule | Matching card IDs for each rule |

Cognitive Flexibility puzzles ask the learner to sort for the first rule, identify the changed rule, then sort the same cards under the new rule. Rules combine attributes such as color, shape, border, size, fill, and dots. Conditions can require all or any of the chosen features.

When adding a puzzle, use a new ID and distinct content, validate the answer against its choices or card set, and provide readable labels for visuals. The authored hint should direct attention to a clue. Worked examples are domain-specific and use a separate set of items.

```sh
npm run test:puzzles
```

The data tests check coverage, duplicate IDs and content, local answer structure, visual text, and both sorting rule results. Evaluation tests check how correct and incorrect submissions are handled. These tests verify the implementation and authored keys.
