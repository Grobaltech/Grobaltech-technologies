export const LEVEL_CODES = [
  'BABY', 'MIDDLE', 'TOP',
  'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7',
  'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
] as const

export type LevelCode = (typeof LEVEL_CODES)[number]

/** Final level of each Ugandan school cycle. */
export const CYCLE_FINAL: Record<string, LevelCode> = {
  nursery: 'TOP',
  primary: 'P7',
  o_level: 'S4',
  a_level: 'S6',
}

export function nextLevel(code: LevelCode): LevelCode | null {
  const index = LEVEL_CODES.indexOf(code)
  return index >= 0 && index < LEVEL_CODES.length - 1 ? LEVEL_CODES[index + 1] : null
}
