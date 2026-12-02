export type Role = 'learner' | 'teacher'

export interface Domain {
  name: string
  description: string
  style: 'pattern' | 'sequence' | 'classification' | 'flexibility'
  symbol: string
}
