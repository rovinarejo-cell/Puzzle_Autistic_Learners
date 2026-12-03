import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { SupportLevel, SupportUsed } from '../../types/adaptation'
import type { LearnerPreferences } from '../../types/profiles'
import type { Puzzle } from '../../types/puzzles'
import type { ResponseStep, SubmittedResponse } from '../../types/responseHistory'
import { describeCard, describeRule, evaluateChoice, evaluateGroups, evaluateOrder, evaluateSort } from '../../utils/puzzleInteraction'
import { ChoiceControls } from './ChoiceControls'
import { GroupControls } from './GroupControls'
import { OrderControls } from './OrderControls'
import { PuzzleItems } from './PuzzleItems'
import { PuzzleSupport } from './PuzzleSupport'
import { ruleBins, SortControls } from './SortControls'

const correctMessages: Record<Puzzle['domain'], string> = {
  pattern: 'Well done! You found the pattern.',
  sequence: 'Well done! You worked out the sequence.',
  classification: 'Well done! You found what fits the rule.',
  flexibility: 'Well done! You used both rules.',
}

type RuleStage = 'first' | 'switch' | 'next'

const responseSteps = { first: 'first-sort', switch: 'alternative-rule', next: 'next-sort' } as const

export function PuzzleActivity({ puzzle, support, initialStep, preferences, onAttempt, onSupport, onNext }: {
  puzzle: Puzzle
  support: SupportLevel
  initialStep?: ResponseStep
  preferences?: Pick<LearnerPreferences, 'instructionFormat' | 'responseMethod'>
  onAttempt: (response: SubmittedResponse, correct: boolean) => Promise<boolean>
  onSupport: (step: ResponseStep, support: SupportUsed) => Promise<boolean>
  onNext: () => void
}) {
  const [choice, setChoice] = useState('')
  const [slots, setSlots] = useState<(string | null)[]>(() => puzzle.kind === 'order' ? puzzle.content.map(() => null) : [])
  const [placements, setPlacements] = useState<Record<string, string>>({})
  const [stage, setStage] = useState<RuleStage>(() => initialStep === 'alternative-rule' ? 'switch' : initialStep === 'next-sort' ? 'next' : 'first')
  const [highlight, setHighlight] = useState(false)
  const [responseMode, setResponseMode] = useState<'choose' | 'type'>(() => preferences?.responseMethod === 'Type an answer' ? 'type' : 'choose')
  const [typed, setTyped] = useState('')
  const [typingError, setTypingError] = useState(false)
  const [result, setResult] = useState<'correct' | 'incorrect' | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const instruction = useRef<HTMLParagraphElement>(null)
  const responseModeId = useId()

  useEffect(() => { heading.current?.focus() }, [stage])
  useEffect(() => { if (result) feedback.current?.focus() }, [result])

  const step = puzzle.kind === 'rule-change' ? responseSteps[stage] : 'answer'
  const switching = puzzle.kind === 'rule-change' && stage === 'switch'
  const canSubmit = puzzle.kind === 'order' ? slots.every(slot => slot !== null)
    : puzzle.kind === 'group' ? puzzle.content.every(item => placements[item.label])
      : puzzle.kind === 'choice' ? Boolean(responseMode === 'type' ? typed.trim() : choice)
      : switching ? Boolean(choice) : puzzle.content.cards.every(card => placements[describeCard(card)])
  const complete = result === 'correct' && (puzzle.kind !== 'rule-change' || stage === 'next')
  const correctMessage = puzzle.kind === 'rule-change' && stage !== 'next'
    ? stage === 'first' ? 'Well done! These cards fit the first rule.' : 'That’s the new rule. Let’s try it with all the cards.'
    : correctMessages[puzzle.domain]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (result || !canSubmit) return
    let response: SubmittedResponse
    let correct: boolean
    if (puzzle.kind === 'choice') {
      const option = responseMode === 'type'
        ? puzzle.options.find(item => item.label.toLocaleLowerCase() === typed.trim().toLocaleLowerCase())?.label
        : choice
      if (!option) {
        setTypingError(true)
        return
      }
      response = { step: 'answer', kind: 'choice', option }
      correct = evaluateChoice(puzzle, option)
    } else if (puzzle.kind === 'order') {
      response = { step: 'answer', kind: 'order', itemOrder: slots.filter(item => item !== null) }
      correct = evaluateOrder(puzzle, slots)
    } else if (puzzle.kind === 'group') {
      response = { step: 'answer', kind: 'group', groups: placements }
      correct = evaluateGroups(puzzle, placements)
    } else if (stage === 'switch') {
      correct = choice === describeRule(puzzle.content.next)
      response = { step: 'alternative-rule', kind: 'rule', rule: correct ? 'next' : 'first' }
    } else {
      const cards = puzzle.content.cards.filter(card => placements[describeCard(card)] === ruleBins[0]).map(card => card.id)
      response = { step: responseSteps[stage], kind: 'sort', cardIds: cards }
      correct = evaluateSort(puzzle, stage, cards)
    }
    if (await onAttempt(response, correct)) {
      setResult(correct ? 'correct' : 'incorrect')
      if (correct && (puzzle.kind !== 'rule-change' || stage === 'next')) setHighlight(false)
    }
  }

  function continueRule() {
    setStage(stage === 'first' ? 'switch' : 'next')
    setChoice('')
    setPlacements({})
    setHighlight(false)
    setResult(null)
  }

  return (
    <article className="play-card">
      <h2 ref={heading} tabIndex={-1}>{puzzle.title}</h2>
      {puzzle.kind === 'rule-change' && <ol className="rule-steps" aria-label="Sorting steps">
        <li aria-current={stage === 'first' ? 'step' : undefined}>1. First rule</li>
        <li aria-current={stage !== 'first' ? 'step' : undefined}>2. Switch rules</li>
      </ol>}
      <p ref={instruction} tabIndex={-1} className={`play-instruction ${highlight ? 'instruction-highlight' : ''}`} id="puzzle-instruction">
        {puzzle.instruction}
        {puzzle.kind === 'rule-change' && stage !== 'switch' && <span className="instruction-current-rule">
          {stage === 'first' ? 'First rule: ' : 'New rule: '}{describeRule(puzzle.content[stage])}
        </span>}
        {puzzle.kind === 'rule-change' && stage === 'switch' && <span className="instruction-current-rule">
          Choose a rule that differs from “{describeRule(puzzle.content.first)}”.
        </span>}
      </p>
      {preferences?.instructionFormat === 'Pictures and text' && (
        <ol className="visual-instructions" aria-label="Activity steps" role="list">
          <li><span aria-hidden="true">◎</span> Read the clue</li>
          <li><span aria-hidden="true">◇</span> {puzzle.kind === 'order' ? 'Arrange the items' : 'Choose'}</li>
          <li><span aria-hidden="true">✓</span> Check your answer</li>
        </ol>
      )}
      <form onSubmit={submit} aria-describedby="puzzle-instruction">
        {puzzle.kind === 'choice' && <>
          <PuzzleItems items={puzzle.content} ordered={puzzle.domain !== 'classification'} />
          <div className="response-method"><label htmlFor={responseModeId}>Response method</label>
            <select id={responseModeId} value={responseMode} disabled={Boolean(result)} onChange={event => {
              setResponseMode(event.target.value === 'type' ? 'type' : 'choose')
              setTypingError(false)
            }}>
              <option value="choose">Choose an answer</option>
              <option value="type">Type an answer</option>
            </select>
          </div>
          {responseMode === 'choose' ? (
            <ChoiceControls items={puzzle.options} selected={choice} onSelect={setChoice}
              disabled={Boolean(result)} legend="Choose one answer" />
          ) : (
            <fieldset className="play-fieldset" disabled={Boolean(result)}>
              <legend>Type one of these answers</legend>
              <PuzzleItems items={puzzle.options} />
              <label className="response-method">Your answer
                <input value={typed} maxLength={160} onChange={event => { setTyped(event.target.value); setTypingError(false) }}
                  aria-invalid={typingError || undefined} aria-describedby={typingError ? 'typed-answer-error' : undefined} />
              </label>
              {typingError && <p id="typed-answer-error" className="form-error" role="alert">Type one of the choices shown above.</p>}
            </fieldset>
          )}
        </>}
        {puzzle.kind === 'group' && <GroupControls items={puzzle.content} groups={puzzle.groups} placements={placements}
          onPlace={(item, group) => setPlacements(previous => ({ ...previous, [item]: group }))} disabled={Boolean(result)} />}
        {puzzle.kind === 'order' && <OrderControls items={puzzle.content} slots={slots} onChange={setSlots} disabled={Boolean(result)} />}
        {puzzle.kind === 'rule-change' && (stage === 'switch' ? (
          <ChoiceControls items={[describeRule(puzzle.content.first), describeRule(puzzle.content.next)].sort().map(label => ({ label }))}
            selected={choice} onSelect={setChoice} disabled={Boolean(result)}
            legend={`You used “${describeRule(puzzle.content.first)}”. Which rule is different?`} />
        ) : (
          <>
            <SortControls key={stage} cards={puzzle.content.cards} placements={placements}
              onPlace={(item, group) => setPlacements(previous => ({ ...previous, [item]: group }))} disabled={Boolean(result)} />
          </>
        ))}
        <div className="play-actions">
          {!result && <button type="submit" className="primary-button" disabled={!canSubmit}>Check answer</button>}
        </div>
        {!complete && <PuzzleSupport key={step} puzzle={puzzle} step={step} level={support} preferSteps={preferences?.instructionFormat === 'Step by step'}
          onUse={used => onSupport(step, used)} onRepeat={() => instruction.current?.focus()}
          onHighlight={setHighlight} />}
        <div ref={feedback} tabIndex={-1} className={result ? 'play-feedback' : undefined} data-result={result ?? undefined} role="status">
          {result === 'correct' && <><span className="play-celebration" aria-hidden="true">✦</span><strong>{correctMessage}</strong>{complete && <p>{puzzle.explanation}</p>}
            {complete && puzzle.kind === 'order' && <PuzzleItems
              items={puzzle.answer.flatMap(label => puzzle.content.filter(item => item.label === label))} ordered />}
            {complete && puzzle.kind === 'rule-change' && <ol className="puzzle-rules">
              <li>First: {describeRule(puzzle.content.first)}</li>
              <li>Then: {describeRule(puzzle.content.next)}</li>
            </ol>}</>}
          {result === 'incorrect' && <strong>Good try. Let’s look at the clues again.</strong>}
        </div>
        {result && (
          <div className="play-actions">
            {result === 'incorrect' && <button type="button" className="primary-button" onClick={() => { setResult(null); heading.current?.focus() }}>Try again</button>}
            {result === 'correct' && !complete && <button type="button" className="primary-button" onClick={continueRule}>
              {stage === 'first' ? 'Choose a different rule' : 'Sort with the new rule'}
            </button>}
            {complete && <button type="button" className="primary-button" onClick={onNext}>Continue <span aria-hidden="true">→</span></button>}
          </div>
        )}
      </form>
    </article>
  )
}
