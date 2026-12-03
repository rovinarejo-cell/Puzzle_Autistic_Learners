export const ageGroups = ['Under 6', '6–7', '8–10', '11 and over', 'Prefer not to say'] as const
export const visualThemes = ['Soft lavender', 'Soft blue', 'Neutral'] as const
export const instructionFormats = ['Short text', 'Pictures and text', 'Step by step'] as const
export const responseMethods = ['Choose an answer', 'Arrange items', 'Type an answer'] as const
export const facilitatorRoles = ['Teacher', 'Facilitator'] as const

export interface LearnerPreferences {
  displayName: string
  username?: string
  ageGroup: typeof ageGroups[number]
  visualTheme: typeof visualThemes[number]
  instructionFormat: typeof instructionFormats[number]
  responseMethod: typeof responseMethods[number]
  interests?: string
}

export interface LearnerProfile extends LearnerPreferences {
  id: string
  createdAt: string
  demonstration: boolean
}

export interface FacilitatorDetails {
  name: string
  role: typeof facilitatorRoles[number]
}

export interface FacilitatorProfile extends FacilitatorDetails {
  id: string
}

export interface ProfileState {
  learners: LearnerProfile[]
  activeLearnerId: string | null
  facilitatorLearnerId?: string | null
  facilitator: FacilitatorProfile | null
}
