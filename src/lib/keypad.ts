// The Add page's on-screen keypad edits a plain amount string like "12.5".

export type KeypadKey =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'backspace'

const MAX_WHOLE_DIGITS = 7 // up to RM9,999,999

/** Applies one key press. Ignores presses that would make the amount invalid. */
export function pressKey(amount: string, key: KeypadKey): string {
  if (key === 'backspace') return amount.slice(0, -1)

  const dot = amount.indexOf('.')
  if (key === '.') {
    if (dot !== -1) return amount
    return amount === '' ? '0.' : `${amount}.`
  }

  if (dot !== -1) {
    return amount.length - dot - 1 >= 2 ? amount : amount + key
  }
  if (amount === '0') return key // no leading zeros: "0" then "5" is "5"
  if (amount.length >= MAX_WHOLE_DIGITS) return amount
  return amount + key
}

/** Maps a physical keyboard key to a keypad key (desktop typing). */
export function keyFromKeyboard(key: string): KeypadKey | null {
  if (/^[0-9]$/.test(key)) return key as KeypadKey
  if (key === '.' || key === ',') return '.'
  if (key === 'Backspace') return 'backspace'
  return null
}
