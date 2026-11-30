export const LEVEL_CODES = [
  'BABY', 'MIDDLE', 'TOP',
  'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7',
  'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
] as const

export type LevelCode = (typeof LEVEL_CODES)[number]
export type EducationCycle = 'nursery' | 'primary' | 'o_level' | 'a_level'

export const EDUCATION_CYCLES: Record<EducationCycle, {
  label: string
  levels: readonly LevelCode[]
  curriculum: 'developmental' | 'thematic_transition_subject_based' | 'subject_based'
}> = {
  nursery: { label: 'Nursery / ECCE', levels: ['BABY', 'MIDDLE', 'TOP'], curriculum: 'developmental' },
  primary: { label: 'Primary', levels: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'], curriculum: 'thematic_transition_subject_based' },
  o_level: { label: 'O-Level', levels: ['S1', 'S2', 'S3', 'S4'], curriculum: 'subject_based' },
  a_level: { label: 'A-Level', levels: ['S5', 'S6'], curriculum: 'subject_based' },
}

/** Final level of each Ugandan school cycle. */
export const CYCLE_FINAL: Record<EducationCycle, LevelCode> = {
  nursery: 'TOP',
  primary: 'P7',
  o_level: 'S4',
  a_level: 'S6',
}

const NEXT_LEVEL: Partial<Record<LevelCode, LevelCode>> = {
  BABY: 'MIDDLE', MIDDLE: 'TOP',
  P1: 'P2', P2: 'P3', P3: 'P4', P4: 'P5', P5: 'P6', P6: 'P7',
  S1: 'S2', S2: 'S3', S3: 'S4',
  S5: 'S6',
}

/** Returns the next level within the same education cycle; cycle finals return null. */
export function nextLevel(code: LevelCode): LevelCode | null {
  return NEXT_LEVEL[code] ?? null
}
