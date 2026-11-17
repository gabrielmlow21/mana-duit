import { describe, expect, it } from 'vitest'
import { newIncomeValues, toIncomeInput } from './income-form'
import type { Income } from './incomes.server'

const today = '2026-11-25'

const income = (over: Partial<Income>): Income => ({
  id: 'i',
  type: 'salary',
  amountSen: 500_000,
  receivedOn: '2026-10-25',
  note: null,
  ...over,
})

describe('newIncomeValues', () => {
  it('pre-fills the most recent salary, skipping other income', () => {
    const values = newIncomeValues(
      [
        income({ type: 'other', amountSen: 20_000, receivedOn: '2026-11-02' }),
        income({ amountSen: 512_345 }),
        income({ amountSen: 480_000, receivedOn: '2026-09-25' }),
      ],
      today,
    )
    expect(values).toEqual({
      type: 'salary',
      amount: '5123.45',
      receivedOn: today,
      note: '',
    })
  })

  it('starts blank before any salary', () => {
    expect(newIncomeValues([], today).amount).toBe('')
  })
})

describe('toIncomeInput', () => {
  const values = {
    type: 'salary' as const,
    amount: '5,000',
    receivedOn: '2026-11-25',
    note: ' Nov ',
  }

  it('turns the form into an input', () => {
    expect(toIncomeInput(values, today)).toEqual({
      ok: true,
      input: {
        type: 'salary',
        amountSen: 500_000,
        receivedOn: '2026-11-25',
        note: ' Nov ',
      },
    })
  })

  it('rejects a missing amount, a bad date or a future date', () => {
    expect(toIncomeInput({ ...values, amount: '' }, today)).toEqual({
      ok: false,
      error: 'Enter an amount',
    })
    expect(toIncomeInput({ ...values, receivedOn: '' }, today)).toEqual({
      ok: false,
      error: 'Check the date',
    })
    expect(
      toIncomeInput({ ...values, receivedOn: '2026-11-26' }, today),
    ).toEqual({ ok: false, error: "The date can't be in the future" })
  })
})
