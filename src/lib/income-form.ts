import { isDateKey } from './dates'
import { parseRinggit, senToInput } from './money'
import type { Income } from './incomes.server'
import type { IncomeInput } from './incomes.schema'

// What the income form holds while you type, and how it becomes an API input.

export type IncomeFormValues = {
  type: Income['type']
  amount: string
  /** "YYYY-MM-DD", Malaysia time. */
  receivedOn: string
  note: string
}

/** A new entry: salary, today, pre-filled with the last salary's amount. */
export function newIncomeValues(
  incomes: Array<Income>,
  todayKey: string,
): IncomeFormValues {
  const lastSalary = incomes.find((i) => i.type === 'salary')
  return {
    type: 'salary',
    amount: lastSalary ? senToInput(lastSalary.amountSen) : '',
    receivedOn: todayKey,
    note: '',
  }
}

export function incomeValuesFrom(income: Income): IncomeFormValues {
  return {
    type: income.type,
    amount: senToInput(income.amountSen),
    receivedOn: income.receivedOn,
    note: income.note ?? '',
  }
}

export function toIncomeInput(
  values: IncomeFormValues,
  todayKey: string,
): { ok: true; input: IncomeInput } | { ok: false; error: string } {
  const amountSen = parseRinggit(values.amount)
  if (amountSen === null) return { ok: false, error: 'Enter an amount' }
  if (!isDateKey(values.receivedOn)) {
    return { ok: false, error: 'Check the date' }
  }
  if (values.receivedOn > todayKey) {
    return { ok: false, error: "The date can't be in the future" }
  }
  return {
    ok: true,
    input: {
      type: values.type,
      amountSen,
      receivedOn: values.receivedOn,
      note: values.note,
    },
  }
}
