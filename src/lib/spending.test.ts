import { describe, expect, it } from 'vitest'
import { buildMonthChart, chartLabel, filterEntries } from './spending'

const at = (iso: string) => Date.parse(`${iso}+08:00`)
const entry = (
  patch: Partial<Parameters<typeof filterEntries>[0][number]>,
) => ({
  kind: 'expense' as const,
  amountSen: 1000,
  at: at('2026-11-25T12:00:00'),
  status: 'confirmed' as const,
  note: null,
  category: { id: 'food' },
  ...patch,
})

describe('buildMonthChart', () => {
  const entries = [
    entry({ amountSen: 2200 }),
    entry({ amountSen: 8460, at: at('2026-11-25T18:25:00') }),
    entry({ amountSen: 12_900, status: 'pending' }),
    entry({
      kind: 'paid_back',
      amountSen: 3000,
      at: at('2026-11-08T16:40:00'),
    }),
    entry({ amountSen: 1520, at: at('2026-11-08T12:30:00') }),
  ]
  const chart = buildMonthChart(entries, '2026-11', '2026-11-26')

  it('has one bar per day, with refunds taken off and pending kept apart', () => {
    expect(chart.days).toHaveLength(30)
    const day25 = chart.days[24]
    expect(day25).toEqual({
      key: '2026-11-25',
      spentSen: 10_660,
      pendingSen: 12_900,
      future: false,
    })
    // 15.20 spent, 30.00 refunded: the bar doesn't go below zero.
    expect(chart.days[7]?.spentSen).toBe(0)
  })

  it('totals the month and averages over the days so far', () => {
    expect(chart.totalSen).toBe(10_660 - 1480)
    expect(chart.averageSen).toBe(Math.round((10_660 - 1480) / 26))
    expect(chart.days[26]?.future).toBe(true)
    expect(chart.maxSen).toBe(10_660)
  })
})

describe('chartLabel', () => {
  it('labels the 1st, every 5th, today and the last day', () => {
    const label = (key: string) => chartLabel(key, '2026-11-26', '2026-11-30')
    expect(label('2026-11-01')).toBe('1')
    expect(label('2026-11-02')).toBe('')
    expect(label('2026-11-25')).toBe('25')
    expect(label('2026-11-26')).toBe('26')
    expect(label('2026-11-30')).toBe('30')
  })
})

describe('filterEntries', () => {
  const entries = [
    entry({ note: 'Nasi lemak' }),
    entry({ note: 'Grab home', category: { id: 'transport' } }),
    entry({ note: null, at: at('2026-11-24T09:00:00') }),
  ]

  it('filters by category, note text and day', () => {
    expect(filterEntries(entries, { categoryId: 'transport' })).toHaveLength(1)
    expect(filterEntries(entries, { q: 'NASI' })).toHaveLength(1)
    expect(filterEntries(entries, { day: '2026-11-24' })).toHaveLength(1)
    expect(filterEntries(entries, {})).toHaveLength(3)
  })
})
