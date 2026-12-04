import { describe, expect, it } from 'vitest'
import {
  MIN_SLICE_DEGREES,
  categoryShares,
  formatPercent,
} from './category-chart'

const sum = (values: Array<number>) => values.reduce((a, b) => a + b, 0)

describe('categoryShares', () => {
  it('gives each category its share, colour and slice, largest first', () => {
    const shares = categoryShares([
      { id: 'food', spentSen: 112_040 },
      { id: 'groceries', spentSen: 84_215 },
      { id: 'bills', spentSen: 68_900 },
      { id: 'transport', spentSen: 56_325 },
    ])
    expect(shares.map((s) => s.percent)).toEqual([35, 26, 21, 18])
    expect(shares.map((s) => s.colour)).toEqual([1, 2, 3, 4])
    expect(shares[0].start).toBe(0)
    expect(shares[1].start).toBeCloseTo(shares[0].sweep)
    expect(sum(shares.map((s) => s.sweep))).toBeCloseTo(360)
  })

  it('makes the percents add up to 100', () => {
    const shares = categoryShares([
      { id: 'a', spentSen: 1 },
      { id: 'b', spentSen: 1 },
      { id: 'c', spentSen: 1 },
    ])
    expect(shares.map((s) => s.percent)).toEqual([34, 33, 33])
  })

  it('leaves out categories with a net refund', () => {
    const shares = categoryShares([
      { id: 'food', spentSen: 5_000 },
      { id: 'shopping', spentSen: -3_000 },
    ])
    expect(shares).toEqual([
      { id: 'food', colour: 1, percent: 100, start: 0, sweep: 360 },
    ])
  })

  it('returns nothing when nothing was spent', () => {
    expect(categoryShares([])).toEqual([])
    expect(categoryShares([{ id: 'shopping', spentSen: -100 }])).toEqual([])
  })

  it('keeps a tiny category visible with a minimum slice', () => {
    const shares = categoryShares([
      { id: 'rent', spentSen: 1_000_000 },
      { id: 'parking', spentSen: 100 },
    ])
    expect(shares[1].sweep).toBe(MIN_SLICE_DEGREES)
    expect(shares[1].percent).toBe(0)
    expect(sum(shares.map((s) => s.sweep))).toBeCloseTo(360)
  })

  it('repeats the last colour after eight categories', () => {
    const shares = categoryShares(
      Array.from({ length: 10 }, (_, i) => ({
        id: `c${i}`,
        spentSen: 1_000 - i,
      })),
    )
    expect(shares.map((s) => s.colour)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 8, 8])
  })
})

describe('formatPercent', () => {
  it('shows whole percents and <1% for tiny shares', () => {
    expect(formatPercent(35)).toBe('35%')
    expect(formatPercent(0)).toBe('<1%')
  })
})
