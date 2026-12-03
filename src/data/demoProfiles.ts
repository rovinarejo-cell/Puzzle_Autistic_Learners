import type { LearnerProfile } from '../types/profiles'

export const demoProfiles: LearnerProfile[] = [
  {
    id: 'demo-orbit',
    displayName: 'Orbit',
    ageGroup: '6–7',
    visualTheme: 'Soft blue',
    instructionFormat: 'Pictures and text',
    responseMethod: 'Choose an answer',
    interests: 'Planets and stars',
    createdAt: '2026-01-01T12:00:00.000Z',
    demonstration: true,
  },
  {
    id: 'demo-fern',
    displayName: 'Fern',
    ageGroup: '8–10',
    visualTheme: 'Soft lavender',
    instructionFormat: 'Step by step',
    responseMethod: 'Arrange items',
    interests: 'Gardens and leaves',
    createdAt: '2026-01-01T12:00:00.000Z',
    demonstration: true,
  },
]
