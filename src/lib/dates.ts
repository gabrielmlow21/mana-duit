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

/** The day before a "YYYY-MM-DD" key. */
export function previousDateKey(key: string): string {
  return new Date(Date.parse(`${key}T00:00:00Z`) - DAY_MS)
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
