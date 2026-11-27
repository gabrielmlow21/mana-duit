// Everything is shown in Malaysia time. Malaysia has a fixed UTC+8 offset with
// no daylight saving, so converting is plain arithmetic.
export const TIME_ZONE = 'Asia/Kuala_Lumpur'
const OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Instant → "YYYY-MM-DD" (the Malaysian calendar day it falls on). */
export function toDateKey(ms: number): string {
  return new Date(ms + OFFSET_MS).toISOString().slice(0, 10)
}

/** Instant → "YYYY-MM-DDTHH:mm", the value a datetime-local input expects. */
export function toDateTimeInput(ms: number): string {
  return new Date(ms + OFFSET_MS).toISOString().slice(0, 16)
}

/** "YYYY-MM-DDTHH:mm" (Malaysia time) → instant, or null if it isn't valid. */
export function fromDateTimeInput(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const ms = Date.parse(`${value}:00+08:00`)
  return Number.isNaN(ms) ? null : ms
}

/** True for a real calendar date written as "YYYY-MM-DD". */
export function isDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false
  const date = new Date(`${key}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(key)
}

/** A "YYYY-MM-DD" key moved by a number of days (negative goes back). */
export function addDays(key: string, days: number): string {
  return new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/** The day before a "YYYY-MM-DD" key. */
export function previousDateKey(key: string): string {
  return addDays(key, -1)
}

/** Whole days from one key to another (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS,
  )
}

/** The instant a Malaysian calendar day starts (midnight, UTC+8). */
export function startOfDayMs(key: string): number {
  return Date.parse(`${key}T00:00:00Z`) - OFFSET_MS
}

/**
 * The given day of a month, moved to the month's last day when the month is
 * shorter (payday 31 in February is the 28th or 29th). `month` is 1–12.
 */
export function dayInMonth(year: number, month: number, day: number): string {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1, Math.min(day, lastDay)))
    .toISOString()
    .slice(0, 10)
}

const dayFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const dayWithYearFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "Today", "Yesterday", "Mon, 16 Nov", or "Mon, 16 Nov 2025" for other years. */
export function formatDayHeading(key: string, todayKey: string): string {
  if (key === todayKey) return 'Today'
  if (key === previousDateKey(todayKey)) return 'Yesterday'
  const date = new Date(`${key}T00:00:00Z`)
  return key.slice(0, 4) === todayKey.slice(0, 4)
    ? dayFormatter.format(date)
    : dayWithYearFormatter.format(date)
}

const shortFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})
const shortWithYearFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "27 Oct", or "27 Oct 2025" when it isn't this year. */
export function formatShortDate(key: string, todayKey: string): string {
  const date = new Date(`${key}T00:00:00Z`)
  return key.slice(0, 4) === todayKey.slice(0, 4)
    ? shortFormatter.format(date)
    : shortWithYearFormatter.format(date)
}

const timeFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** Instant → "1:05 pm" in Malaysia time. */
export function formatTime(ms: number): string {
  return timeFormatter.format(ms).replace(/\s+/g, ' ').toLowerCase()
}

// --- Months ("YYYY-MM") for the Spending chart ---

/** "YYYY-MM-DD" → "YYYY-MM". */
export function monthOf(key: string): string {
  return key.slice(0, 7)
}

/** A "YYYY-MM" key moved by a number of months. */
export function addMonths(month: string, by: number): string {
  const index =
    Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by
  const year = Math.floor(index / 12)
  return `${year}-${String((index % 12) + 1).padStart(2, '0')}`
}

/** Every day of a month as "YYYY-MM-DD" keys. */
export function daysOfMonth(month: string): Array<string> {
  const year = Number(month.slice(0, 4))
  const count = new Date(
    Date.UTC(year, Number(month.slice(5, 7)), 0),
  ).getUTCDate()
  return Array.from(
    { length: count },
    (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`,
  )
}

const monthNameFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  month: 'long',
})
const monthYearFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
})

/** "November". */
export function formatMonthName(month: string): string {
  return monthNameFormatter.format(new Date(`${month}-01T00:00:00Z`))
}

/** "November 2026". */
export function formatMonthYear(month: string): string {
  return monthYearFormatter.format(new Date(`${month}-01T00:00:00Z`))
}

/**
 * The label on the When button: "Today, 26 Nov" when it's now, "Today,
 * 8:12 am" or "8 Nov, 4:40 pm" for a set time, and the day alone for income.
 */
export function formatWhen(
  ms: number | null,
  now: number,
  dateOnly: boolean,
): string {
  const todayKey = toDateKey(now)
  const key = toDateKey(ms ?? now)
  const day = formatShortDate(key, todayKey)
  const relative =
    key === todayKey
      ? 'Today'
      : key === previousDateKey(todayKey)
        ? 'Yesterday'
        : null
  if (ms === null || dateOnly) return relative ? `${relative}, ${day}` : day
  return `${relative ?? day}, ${formatTime(ms)}`
}

/** "Wed, 25 Nov" (no "Today", no year). */
export function formatWeekdayDate(key: string): string {
  return dayFormatter.format(new Date(`${key}T00:00:00Z`))
}

/** Noon (Malaysia time) on a day: where date-only entries like income sit. */
export function noonOf(key: string): number {
  return startOfDayMs(key) + 12 * 60 * 60 * 1000
}
