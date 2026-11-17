import { describe, expect, it } from 'vitest'
import {
  barTone,
  buildCycles,
  cyclePace,
  expectedNextPayday,
  lastPayday,
  salaryReminder,
} from './cycle'

describe('buildCycles', () => {
  it('runs each cycle from one salary to the day before the next', () => {
    expect(
      buildCycles({
        salaryDates: ['2026-09-25', '2026-10-27'],
        firstSpendingDate: '2026-09-25',
        todayKey: '2026-11-10',
      }),
    ).toEqual([
      { start: '2026-10-27', end: null, hasSalary: true },
      { start: '2026-09-25', end: '2026-10-26', hasSalary: true },
    ])
  })

  it('keeps spending on the 25th and 26th in the old cycle when salary lands on the 27th', () => {
    const cycles = buildCycles({
      salaryDates: ['2026-09-25', '2026-10-27'],
      firstSpendingDate: null,
      todayKey: '2026-10-28',
    })
    expect(cycles.at(0)?.start).toBe('2026-10-27')
    expect(cycles.at(1)?.end).toBe('2026-10-26')
  })

  it('gives spending before the first salary its own cycle without a salary', () => {
    expect(
      buildCycles({
        salaryDates: ['2026-10-25'],
        firstSpendingDate: '2026-10-12',
        todayKey: '2026-11-01',
      }),
    ).toEqual([
      { start: '2026-10-25', end: null, hasSalary: true },
      { start: '2026-10-12', end: '2026-10-24', hasSalary: false },
    ])
  })

  it('has one open cycle without a salary until a salary is entered', () => {
    expect(
      buildCycles({
        salaryDates: [],
        firstSpendingDate: '2026-11-02',
        todayKey: '2026-11-10',
      }),
    ).toEqual([{ start: '2026-11-02', end: null, hasSalary: false }])
    expect(
      buildCycles({
        salaryDates: [],
        firstSpendingDate: null,
        todayKey: '2026-11-10',
      }),
    ).toEqual([{ start: '2026-11-10', end: null, hasSalary: false }])
  })

  it('treats two salaries on the same day as one cycle start, in any order', () => {
    expect(
      buildCycles({
        salaryDates: ['2026-10-25', '2026-09-25', '2026-10-25'],
        firstSpendingDate: null,
        todayKey: '2026-11-01',
      }).map((c) => c.start),
    ).toEqual(['2026-10-25', '2026-09-25'])
  })

  it('ignores salary dated after today', () => {
    expect(
      buildCycles({
        salaryDates: ['2026-10-25', '2026-11-25'],
        firstSpendingDate: null,
        todayKey: '2026-11-20',
      }),
    ).toEqual([{ start: '2026-10-25', end: null, hasSalary: true }])
  })
})

describe('expectedNextPayday', () => {
  it('expects the next month’s payday after an on-time or late salary', () => {
    expect(expectedNextPayday('2026-10-25', 25)).toBe('2026-11-25')
    expect(expectedNextPayday('2026-10-27', 25)).toBe('2026-11-25')
  })

  it('does not count a payday just after an early salary', () => {
    expect(expectedNextPayday('2026-10-23', 25)).toBe('2026-11-25')
  })

  it('moves payday to the end of shorter months', () => {
    expect(expectedNextPayday('2027-01-31', 31)).toBe('2027-02-28')
    expect(expectedNextPayday('2028-01-31', 31)).toBe('2028-02-29')
  })

  it('crosses into the next year', () => {
    expect(expectedNextPayday('2026-12-24', 25)).toBe('2027-01-25')
  })
})

describe('cyclePace', () => {
  const running = { start: '2026-10-27', end: null, hasSalary: true }

  it('counts today as elapsed, against the days until the next payday', () => {
    // 27 Oct to 25 Nov is 29 days.
    expect(cyclePace(running, 25, '2026-10-27')).toBeCloseTo(1 / 29)
    expect(cyclePace(running, 25, '2026-11-10')).toBeCloseTo(15 / 29)
    expect(cyclePace(running, 25, '2026-11-24')).toBe(1)
  })

  it('stops at 100% when salary is late', () => {
    expect(cyclePace(running, 25, '2026-11-28')).toBe(1)
  })

  it('has no marker for finished cycles or cycles without a salary', () => {
    expect(
      cyclePace({ ...running, end: '2026-11-24' }, 25, '2026-11-30'),
    ).toBeNull()
    expect(
      cyclePace({ ...running, hasSalary: false }, 25, '2026-11-10'),
    ).toBeNull()
  })
})

describe('barTone', () => {
  it('is green behind the pace marker, amber ahead of it, red over 100%', () => {
    expect(barTone(40_00, 100_00, 0.5)).toBe('ok')
    expect(barTone(50_00, 100_00, 0.5)).toBe('ok')
    expect(barTone(60_00, 100_00, 0.5)).toBe('ahead')
    expect(barTone(100_00, 100_00, 1)).toBe('ok')
    expect(barTone(101_00, 100_00, 1)).toBe('over')
  })

  it('only goes red for a finished cycle, which has no marker', () => {
    expect(barTone(90_00, 100_00, null)).toBe('ok')
    expect(barTone(120_00, 100_00, null)).toBe('over')
  })
})

describe('lastPayday', () => {
  it('is this month’s payday from that day on, else last month’s', () => {
    expect(lastPayday(25, '2026-11-25')).toBe('2026-11-25')
    expect(lastPayday(25, '2026-11-24')).toBe('2026-10-25')
    expect(lastPayday(25, '2027-01-10')).toBe('2026-12-25')
    expect(lastPayday(31, '2026-11-30')).toBe('2026-11-30')
  })
})

describe('salaryReminder', () => {
  it('asks for the first salary when there is none', () => {
    expect(salaryReminder(null, 25, '2026-11-10')).toBe('first')
  })

  it('is quiet between paydays', () => {
    expect(salaryReminder('2026-10-27', 25, '2026-11-24')).toBeNull()
  })

  it('shows from payday until this cycle’s salary is entered', () => {
    expect(salaryReminder('2026-10-27', 25, '2026-11-25')).toBe('due')
    expect(salaryReminder('2026-10-27', 25, '2026-12-03')).toBe('due')
    expect(salaryReminder('2026-11-27', 25, '2026-11-27')).toBeNull()
  })

  it('counts a salary that came up to a week early', () => {
    expect(salaryReminder('2026-11-20', 25, '2026-11-25')).toBeNull()
    expect(salaryReminder('2026-11-17', 25, '2026-11-25')).toBe('due')
  })
})
