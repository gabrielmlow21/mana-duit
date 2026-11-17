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
