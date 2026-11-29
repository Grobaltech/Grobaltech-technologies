/** Grading schemes are configurable data, not hardcoded school-wide assumptions. */
export type GradeBand = {
  min: number
  max: number
  grade: string
  descriptor?: string
}

export function gradeFor(score: number, bands: GradeBand[]): GradeBand | undefined {
  return bands.find((band) => score >= band.min && score <= band.max)
}
