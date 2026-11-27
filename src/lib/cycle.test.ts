import { describe, expect, it } from 'vitest'
import {
  barTone,
  cycleFor,
  cycleLabel,
  cycleProgress,
  cyclesUpTo,
  previousCycle,
} from './cycle'

describe('cycleFor', () => {
  it('uses calendar months by default', () => {
    expect(cycleFor('2026-11-26', 1)).toEqual({
      start: '2026-11-01',
      end: '2026-11-30',
    })
    expect(cycleFor('2026-02-01', 1)).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    })
  })

  it('runs from a set day to the day before it next month', () => {
    expect(cycleFor('2026-11-26', 25)).toEqual({
      start: '2026-11-25',
      end: '2026-12-24',
    })
    // The 24th still belongs to the cycle that started last month.
    expect(cycleFor('2026-11-24', 25)).toEqual({
      start: '2026-10-25',
      end: '2026-11-24',
    })
  })

  it('crosses the year end', () => {
    expect(cycleFor('2027-01-10', 25)).toEqual({
      start: '2026-12-25',
      end: '2027-01-24',
    })
  })

  it('starts on the last day of months without the start day', () => {
    expect(cycleFor('2027-02-28', 31)).toEqual({
      start: '2027-02-28',
      end: '2027-03-30',
    })
    expect(cycleFor('2027-02-27', 31)).toEqual({
      start: '2027-01-31',
      end: '2027-02-27',
    })
  })
})

describe('previousCycle and cyclesUpTo', () => {
  it('steps back one cycle', () => {
    expect(
      previousCycle({ start: '2026-11-25', end: '2026-12-24' }, 25),
    ).toEqual({ start: '2026-10-25', end: '2026-11-24' })
  })

  it('lists cycles from the first entry to now, newest first', () => {
    expect(cyclesUpTo('2026-09-14', '2026-11-26', 1)).toEqual([
      { start: '2026-11-01', end: '2026-11-30' },
      { start: '2026-10-01', end: '2026-10-31' },
      { start: '2026-09-01', end: '2026-09-30' },
    ])
  })

  it('is just the current cycle with no entries, or only future ones', () => {
    expect(cyclesUpTo(null, '2026-11-26', 1)).toHaveLength(1)
    expect(cyclesUpTo('2027-01-01', '2026-11-26', 1)).toHaveLength(1)
  })
})

describe('cycleProgress', () => {
  it('counts today as a day gone', () => {
    expect(
      cycleProgress({ start: '2026-11-01', end: '2026-11-30' }, '2026-11-26'),
    ).toEqual({ day: 26, of: 30, left: 4, pace: 26 / 30 })
  })

  it('is null outside the cycle', () => {
    expect(
      cycleProgress({ start: '2026-10-01', end: '2026-10-31' }, '2026-11-26'),
    ).toBeNull()
  })
})

describe('barTone', () => {
  it('is ok behind the pace marker, ahead past it, over above 100%', () => {
    expect(barTone(40_000, 100_000, 0.5)).toBe('ok')
    expect(barTone(60_000, 100_000, 0.5)).toBe('ahead')
    expect(barTone(120_000, 100_000, 0.5)).toBe('over')
  })

  it('is ok without an amount or a pace (past cycles)', () => {
    expect(barTone(60_000, 0, 0.5)).toBe('ok')
    expect(barTone(60_000, 100_000, null)).toBe('ok')
  })
})

describe('cycleLabel', () => {
  it('names calendar months, with the year only when it differs', () => {
    const today = '2026-11-26'
    expect(cycleLabel(cycleFor(today, 1), 1, today)).toBe('November')
    expect(cycleLabel(cycleFor('2025-12-03', 1), 1, today)).toBe(
      'December 2025',
    )
  })

  it('shows the dates for set-day cycles', () => {
    expect(cycleLabel(cycleFor('2026-11-26', 25), 25, '2026-11-26')).toBe(
      '25 Nov – 24 Dec',
    )
  })
})
