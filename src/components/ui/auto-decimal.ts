import type { UseFormRegisterReturn } from 'react-hook-form'
import { digitsToInput, parseRinggit, senToInput } from '#/lib/money'

/**
 * Turns a registered amount field into auto-decimal typing, like TNG eWallet:
 * digits fill in from the right ("1234" shows "12.34"), so there's no "." to
 * find on the phone keypad. A pasted amount ("8.5", "RM8.50") is read as
 * ringgit instead. Spread it in place of `register('amount')`.
 */
export function autoDecimal(field: UseFormRegisterReturn) {
  return {
    ...field,
    inputMode: 'numeric' as const,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      event.target.value = digitsToInput(event.target.value)
      return field.onChange(event)
    },
    onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => {
      const sen = parseRinggit(event.clipboardData.getData('text'))
      event.preventDefault()
      if (sen === null) return
      const input = event.currentTarget
      input.value = senToInput(sen)
      void field.onChange({ target: input, type: 'change' })
    },
  }
}
