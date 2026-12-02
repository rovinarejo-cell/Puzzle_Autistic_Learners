import type { Domain } from '../types/exploration'

export const domains: Domain[] = [
  { name: 'Pattern Recognition', description: 'Spot what repeats and see what comes next.', style: 'pattern', symbol: '◈' },
  { name: 'Sequencing', description: 'Put things in an order that makes sense.', style: 'sequence', symbol: '≡' },
  { name: 'Classification', description: 'Find what belongs together and why.', style: 'classification', symbol: '▦' },
  { name: 'Cognitive Flexibility', description: 'Try a different approach when a rule changes.', style: 'flexibility', symbol: '↝' },
]
