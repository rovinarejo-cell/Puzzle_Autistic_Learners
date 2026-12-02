export function ProgressIndicator({ step }: { step: 1 | 2 }) {
  return (
    <ol className="steps" aria-label="Getting started">
      <li aria-current={step === 1 ? 'step' : undefined}><span aria-hidden="true">1</span> Choose a role</li>
      <li aria-current={step === 2 ? 'step' : undefined}><span aria-hidden="true">2</span> Open dashboard</li>
    </ol>
  )
}
