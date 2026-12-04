// Money is stored and summed as integer sen (RM8.50 = 850) to avoid
// floating-point drift. Convert only at the edges (input and display).

/** RM1,000,000: any single amount bigger than this is a typo. */
export const MAX_SEN = 100_000_000

/**
 * Parses what someone types ("8", "8.5", "RM 8.50", "1,234.50") into sen.
 * Returns null for anything that isn't a positive amount with at most 2 decimals.
 */
export function parseRinggit(input: string): number | null {
  const cleaned = input
    .trim()
    .replace(/^rm\s*/i, '')
    .replace(/,/g, '')
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(cleaned)
  if (!match) return null
  // `fraction` is undefined when there's no decimal point ("8").
  const [, whole, fraction = ''] = match
  const total = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return total > 0 ? total : null
}

const formatter = new Intl.NumberFormat('en-MY', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 850 → "RM8.50", 123450 → "RM1,234.50", -500 → "-RM5.00". */
export function formatRinggit(sen: number): string {
  const sign = sen < 0 ? '-' : ''
  return `${sign}RM${formatter.format(Math.abs(sen) / 100)}`
}

/** 850 → "8.50", 800 → "8.00": the plain text to pre-fill an amount field with. */
export function senToInput(sen: number): string {
  const whole = Math.trunc(sen / 100)
  const fraction = sen % 100
  return `${whole}.${String(fraction).padStart(2, '0')}`
}

/** Most digits an amount field takes: 9 for ringgit, 2 for sen. */
const MAX_DIGITS = 11

/**
 * Auto-decimal typing, like TNG eWallet: digits fill in from the right, so
 * typing 1, 2, 3, 4 shows "0.01", "0.12", "1.23", "12.34". Takes the field's
 * text after a keystroke; anything but digits is ignored. Empty stays empty.
 */
export function digitsToInput(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITS)
  return digits === '' ? '' : senToInput(Number(digits))
}
