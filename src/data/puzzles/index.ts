import type { Puzzle, PuzzleLevel } from '../../types/puzzles.ts'
import { classificationPuzzles } from './classification.ts'
import { flexibilityPuzzles } from './flexibility.ts'
import { patternPuzzles } from './patterns.ts'
import { sequencePuzzles } from './sequences.ts'

export const puzzleLibrary: Puzzle[] = [
  ...patternPuzzles, ...sequencePuzzles, ...classificationPuzzles, ...flexibilityPuzzles,
]

export const puzzleLevels: Record<PuzzleLevel, string> = {
  1: 'Introductory',
  2: 'Intermediate',
  3: 'Advanced',
}
