import { describe, expect, it } from 'vitest'
import {
  describeRepeat,
  nextOccurrenceAfter,
  occurrence,
  occurrencesBetween,
  upcomingSpendingSen,
} from './recurrence'

const monthly = { every: 1, unit: 'month' } as const

describe('occurrence', () => {
  it('steps by days, weeks, months and years', () => {
    expect(occurrence('2026-11-26', { every: 3, unit: 'day' }, 2)).toBe(
      '2026-12-02',
    )
    expect(occurrence('2026-11-26', { every: 2, unit: 'week' }, 1)).toBe(
      '2026-12-10',
    )
    expect(occurrence('2026-11-26', monthly, 2)).toBe('2027-01-26')
    expect(occurrence('2024-02-29', { every: 1, unit: 'year' }, 1)).toBe(
      '2025-02-28',
    )
  })

  it('keeps a month-end anchor instead of drifting', () => {
    expect(occurrence('2027-01-31', monthly, 1)).toBe('2027-02-28')
    expect(occurrence('2027-01-31', monthly, 2)).toBe('2027-03-31')
  })
})

describe('nextOccurrenceAfter', () => {
  it('is the start date until it has passed', () => {
    expect(nextOccurrenceAfter('2026-12-25', monthly, '2026-11-26')).toBe(
      '2026-12-25',
    )
  })

  it('is strictly after the given day', () => {
    expect(nextOccurrenceAfter('2026-11-25', monthly, '2026-11-25')).toBe(
      '2026-12-25',
    )
    expect(
      nextOccurrenceAfter(
        '2026-11-26',
        { every: 2, unit: 'week' },
        '2026-11-26',
      ),
    ).toBe('2026-12-10')
  })

  it('jumps far ahead correctly', () => {
    expect(nextOccurrenceAfter('2020-01-31', monthly, '2026-11-26')).toBe(
      '2026-11-30',
    )
    expect(
      nextOccurrenceAfter(
        '2020-01-01',
        { every: 1, unit: 'day' },
        '2026-11-26',
      ),
    ).toBe('2026-11-27')
  })
})

describe('occurrencesBetween', () => {
  it('lists the dates in range, both ends included', () => {
    expect(
      occurrencesBetween(
        '2026-11-03',
        { every: 1, unit: 'week' },
        '2026-11-10',
        '2026-11-24',
      ),
    ).toEqual(['2026-11-10', '2026-11-17', '2026-11-24'])
  })

  it('stops at the limit', () => {
    expect(
      occurrencesBetween(
        '2026-01-01',
        { every: 1, unit: 'day' },
        '2026-01-01',
        '2026-12-31',
        5,
      ),
    ).toHaveLength(5)
  })
})

describe('describeRepeat', () => {
  it('reads naturally', () => {
    expect(describeRepeat(monthly)).toBe('Every month')
    expect(describeRepeat({ every: 2, unit: 'week' })).toBe('Every 2 weeks')
  })
})

describe('upcomingSpendingSen', () => {
  const rule = {
    kind: 'expense' as const,
    amountSen: 12_900,
    startOn: '2026-10-26',
    nextDueOn: '2026-11-26',
    repeat: { every: 1, unit: 'month' as const },
  }

  it('counts occurrences not posted yet in the range', () => {
    expect(upcomingSpendingSen([rule], '2026-11-27', '2026-11-30')).toBe(0)
    expect(upcomingSpendingSen([rule], '2026-11-01', '2026-11-30')).toBe(12_900)
    expect(
      upcomingSpendingSen(
        [{ ...rule, repeat: { every: 1, unit: 'week' } }],
        '2026-11-27',
        '2026-12-24',
      ),
    ).toBe(4 * 12_900)
  })

  it('subtracts refunds and ignores income', () => {
    expect(
      upcomingSpendingSen(
        [
          rule,
          { ...rule, kind: 'paid_back', amountSen: 2_900 },
          { ...rule, kind: 'salary', amountSen: 500_000 },
        ],
        '2026-11-01',
        '2026-11-30',
      ),
    ).toBe(10_000)
  })
})
