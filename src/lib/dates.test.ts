import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  daysOfMonth,
  formatMonthName,
  formatMonthYear,
  formatWhen,
  monthOf,
  dayInMonth,
  daysBetween,
  formatDayHeading,
  formatShortDate,
  isDateKey,
  startOfDayMs,
  formatTime,
  fromDateTimeInput,
  previousDateKey,
  toDateKey,
  toDateTimeInput,
} from './dates'

// 2026-11-16 23:30 in Malaysia = 2026-11-16 15:30 UTC.
const lateEvening = Date.UTC(2026, 10, 16, 15, 30)
// 2026-11-17 00:10 in Malaysia = 2026-11-16 16:10 UTC (still the 16th in UTC).
const justAfterMidnight = Date.UTC(2026, 10, 16, 16, 10)

describe('toDateKey', () => {
  it('uses the Malaysian calendar day, not UTC', () => {
    expect(toDateKey(lateEvening)).toBe('2026-11-16')
    expect(toDateKey(justAfterMidnight)).toBe('2026-11-17')
  })
})

describe('datetime-local round trip', () => {
  it('formats in Malaysia time', () => {
    expect(toDateTimeInput(justAfterMidnight)).toBe('2026-11-17T00:10')
  })

  it('parses back to the same instant', () => {
    expect(fromDateTimeInput('2026-11-17T00:10')).toBe(justAfterMidnight)
  })

  it.each(['', '2026-11-17', '2026-13-40T99:99', 'nonsense'])(
    'rejects %j',
    (value) => {
      expect(fromDateTimeInput(value)).toBeNull()
    },
  )
})

describe('previousDateKey', () => {
  it.each([
    ['2026-11-17', '2026-11-16'],
    ['2026-03-01', '2026-02-28'],
    ['2028-03-01', '2028-02-29'],
    ['2027-01-01', '2026-12-31'],
  ])('%s → %s', (key, previous) => {
    expect(previousDateKey(key)).toBe(previous)
  })
})

describe('formatDayHeading', () => {
  it('says Today and Yesterday', () => {
    expect(formatDayHeading('2026-11-17', '2026-11-17')).toBe('Today')
    expect(formatDayHeading('2026-11-16', '2026-11-17')).toBe('Yesterday')
  })

  it('shows weekday and date, with the year only for other years', () => {
    expect(formatDayHeading('2026-11-09', '2026-11-17')).toBe('Mon, 9 Nov')
    expect(formatDayHeading('2025-12-31', '2026-01-05')).toBe(
      'Wed, 31 Dec 2025',
    )
  })
})

describe('formatTime', () => {
  it('shows Malaysian 12-hour time', () => {
    expect(formatTime(justAfterMidnight)).toBe('12:10 am')
    expect(formatTime(lateEvening)).toBe('11:30 pm')
  })
})

describe('date key helpers', () => {
  it('checks real dates', () => {
    expect(isDateKey('2026-02-28')).toBe(true)
    expect(isDateKey('2026-02-30')).toBe(false)
    expect(isDateKey('2026-2-3')).toBe(false)
  })

  it('moves and measures days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween('2026-10-27', '2026-11-25')).toBe(29)
    expect(daysBetween('2026-11-25', '2026-10-27')).toBe(-29)
  })

  it('starts a Malaysian day at 16:00 UTC the day before', () => {
    expect(startOfDayMs('2026-11-17')).toBe(Date.UTC(2026, 10, 16, 16))
    expect(toDateKey(startOfDayMs('2026-11-17'))).toBe('2026-11-17')
    expect(toDateKey(startOfDayMs('2026-11-17') - 1)).toBe('2026-11-16')
  })

  it('clamps a day to the end of shorter months', () => {
    expect(dayInMonth(2026, 2, 31)).toBe('2026-02-28')
    expect(dayInMonth(2028, 2, 30)).toBe('2028-02-29')
    expect(dayInMonth(2026, 11, 25)).toBe('2026-11-25')
  })

  it('formats short dates, with the year only when it differs', () => {
    expect(formatShortDate('2026-10-27', '2026-11-17')).toBe('27 Oct')
    expect(formatShortDate('2025-10-27', '2026-11-17')).toBe('27 Oct 2025')
  })
})

describe('months', () => {
  it('moves across years', () => {
    expect(addMonths('2026-11', 2)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })

  it('lists the days of a month', () => {
    expect(daysOfMonth('2026-02')).toHaveLength(28)
    expect(daysOfMonth('2026-11').at(-1)).toBe('2026-11-30')
    expect(monthOf('2026-11-26')).toBe('2026-11')
  })

  it('names months', () => {
    expect(formatMonthName('2026-11')).toBe('November')
    expect(formatMonthYear('2026-11')).toBe('November 2026')
  })
})

describe('formatWhen', () => {
  const now = Date.parse('2026-11-26T10:00:00+08:00')

  it('shows the day for "now" and for income', () => {
    expect(formatWhen(null, now, false)).toBe('Today, 26 Nov')
    expect(formatWhen(Date.parse('2026-11-25T12:00:00+08:00'), now, true)).toBe(
      'Yesterday, 25 Nov',
    )
  })

  it('shows the time for a set time', () => {
    expect(
      formatWhen(Date.parse('2026-11-26T08:12:00+08:00'), now, false),
    ).toBe('Today, 8:12 am')
    expect(
      formatWhen(Date.parse('2026-11-08T16:40:00+08:00'), now, false),
    ).toBe('8 Nov, 4:40 pm')
  })
})
