/** The By category donut: each category's share, colour and slice. */

/** How many category colours there are (`--category-1` … `--category-8`). */
export const CATEGORY_COLOURS = 8

/** The smallest slice, in degrees, so a tiny category stays visible and clickable. */
export const MIN_SLICE_DEGREES = 2

export type CategoryAmount = { id: string; spentSen: number }

export type CategoryShare = {
  id: string
  /** 1 to 8: largest first; the 8th and later all use the last colour. */
  colour: number
  /** Whole percent of the spending total; the percents add up to 100. */
  percent: number
  /** Where the slice starts and how far it goes, in degrees clockwise from 12 o'clock. */
  start: number
  sweep: number
}

/**
 * Shares for the categories with spending, in the order given (the dashboard
 * sends them largest first). Categories with a net refund (zero or less) get
 * no share. Percents use largest remainders so they add up to 100.
 */
export function categoryShares(
  categories: ReadonlyArray<CategoryAmount>,
): Array<CategoryShare> {
  const spent = categories.filter((c) => c.spentSen > 0)
  const totalSen = spent.reduce((sum, c) => sum + c.spentSen, 0)
  if (totalSen === 0) return []

  const percents = wholePercents(spent.map((c) => c.spentSen / totalSen))
  const sweeps = slicesWithMinimum(
    spent.map((c) => (c.spentSen / totalSen) * 360),
  )

  let start = 0
  return spent.map((c, index) => {
    const share: CategoryShare = {
      id: c.id,
      colour: Math.min(index + 1, CATEGORY_COLOURS),
      percent: percents[index],
      start,
      sweep: sweeps[index],
    }
    start += sweeps[index]
    return share
  })
}

/** "35%", or "<1%" for a share too small to round to 1. */
export function formatPercent(percent: number): string {
  return percent === 0 ? '<1%' : `${percent}%`
}

/** Rounds fractions (adding up to 1) to whole percents adding up to 100. */
function wholePercents(fractions: ReadonlyArray<number>): Array<number> {
  const raw = fractions.map((f) => f * 100)
  const result = raw.map(Math.floor)
  let left = 100 - result.reduce((sum, p) => sum + p, 0)
  const byRemainder = raw
    .map((p, index) => ({ index, remainder: p - Math.floor(p) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (const { index } of byRemainder) {
    if (left <= 0) break
    result[index] += 1
    left -= 1
  }
  return result
}

/**
 * Raises any slice under the minimum to the minimum and takes the difference
 * from the larger slices in proportion, so the slices still fill 360°.
 */
function slicesWithMinimum(sweeps: ReadonlyArray<number>): Array<number> {
  if (sweeps.length * MIN_SLICE_DEGREES >= 360) {
    return sweeps.map(() => 360 / sweeps.length)
  }
  const small = new Set<number>()
  // Raising one slice can push another under the minimum, so repeat.
  for (;;) {
    const fixed = small.size * MIN_SLICE_DEGREES
    const restTotal = sweeps.reduce(
      (sum, s, index) => (small.has(index) ? sum : sum + s),
      0,
    )
    const scale = (360 - fixed) / restTotal
    const next = sweeps.findIndex(
      (s, index) => !small.has(index) && s * scale < MIN_SLICE_DEGREES,
    )
    if (next === -1) {
      return sweeps.map((s, index) =>
        small.has(index) ? MIN_SLICE_DEGREES : s * scale,
      )
    }
    small.add(next)
  }
}
