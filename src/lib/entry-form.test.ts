import { describe, expect, it } from 'vitest'
import {
  emptyEntryValues,
  entryFormSchema,
  kindOf,
  repeatFields,
  repeatHint,
  repeatOf,
  toEntryInput,
  valuesFromEntry,
} from './entry-form'
import type { EntryFormValues } from './entry-form'

// 26 Nov 2026, 10:00 in Malaysia.
const NOW = Date.parse('2026-11-26T10:00:00+08:00')

const values = (patch: Partial<EntryFormValues>): EntryFormValues => ({
  ...emptyEntryValues(),
  ...patch,
})

function errors(v: EntryFormValues) {
  const result = entryFormSchema(() => NOW).safeParse(v)
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]))
}

describe('kindOf', () => {
  it('maps Spent and the Received sources to entry kinds', () => {
    expect(kindOf({ direction: 'spent', from: null })).toBe('expense')
    expect(kindOf({ direction: 'received', from: 'refund' })).toBe('paid_back')
    expect(kindOf({ direction: 'received', from: 'salary' })).toBe('salary')
    expect(kindOf({ direction: 'received', from: 'other' })).toBe('other')
    expect(kindOf({ direction: 'received', from: null })).toBeNull()
  })
})

describe('entryFormSchema', () => {
  it('needs an amount and a category for spending', () => {
    expect(errors(values({}))).toEqual({
      amount: 'Enter an amount',
      categoryId: 'Pick a category',
    })
  })

  it('needs a source for money received, and the spending for a refund', () => {
    expect(errors(values({ direction: 'received', amount: '30' }))).toEqual({
      from: 'Pick where it’s from',
    })
    expect(
      errors(values({ direction: 'received', from: 'refund', amount: '30' })),
    ).toEqual({ categoryId: 'Pick which spending it was for' })
  })

  it('refuses income dated in the future but allows future spending', () => {
    const tomorrow = '2026-11-27T09:00'
    expect(
      errors(
        values({
          direction: 'received',
          from: 'salary',
          amount: '5000',
          when: tomorrow,
        }),
      ),
    ).toEqual({ when: 'Income can’t be dated in the future' })
    expect(
      errors(values({ amount: '12.50', categoryId: 'food', when: tomorrow })),
    ).toEqual({})
  })

  it('checks the custom repeat number', () => {
    expect(
      errors(
        values({
          amount: '80',
          categoryId: 'other',
          repeat: true,
          frequency: 'custom',
          customEvery: '0',
        }),
      ),
    ).toEqual({ customEvery: 'Use a whole number from 1 to 366' })
  })
})

describe('toEntryInput', () => {
  it('builds spending with now as the time by default', () => {
    expect(
      toEntryInput(
        values({ amount: '12.50', categoryId: 'food', note: ' lunch ' }),
        NOW,
      ),
    ).toEqual({
      kind: 'expense',
      amountSen: 1250,
      categoryId: 'food',
      note: ' lunch ',
      occurredAt: NOW,
      repeat: null,
    })
  })

  it('drops the category for income and keeps the repeat', () => {
    expect(
      toEntryInput(
        values({
          direction: 'received',
          from: 'salary',
          amount: '5,000',
          categoryId: 'left-over',
          repeat: true,
          frequency: 'month',
        }),
        NOW,
      ),
    ).toMatchObject({
      kind: 'salary',
      amountSen: 500_000,
      categoryId: null,
      repeat: { every: 1, unit: 'month' },
    })
  })
})

describe('repeat helpers', () => {
  it('reads presets and custom repeats', () => {
    expect(repeatOf(values({ repeat: false }))).toBeNull()
    expect(repeatOf(values({ repeat: true, frequency: 'year' }))).toEqual({
      every: 1,
      unit: 'year',
    })
    expect(
      repeatOf(
        values({
          repeat: true,
          frequency: 'custom',
          customEvery: '2',
          customUnit: 'week',
        }),
      ),
    ).toEqual({ every: 2, unit: 'week' })
  })

  it('turns a repeat back into form fields', () => {
    expect(repeatFields({ every: 1, unit: 'month' })).toMatchObject({
      frequency: 'month',
    })
    expect(repeatFields({ every: 3, unit: 'day' })).toEqual({
      frequency: 'custom',
      customEvery: '3',
      customUnit: 'day',
    })
  })

  it('says when the next one shows up', () => {
    expect(
      repeatHint(
        values({ amount: '129', repeat: true, frequency: 'month' }),
        NOW,
      ),
    ).toBe(
      'Next one shows up as “To confirm” on 26 Dec, so you only check the amount. It’s listed on Recurring.',
    )
    expect(
      repeatHint(
        values({
          repeat: true,
          frequency: 'custom',
          customEvery: '2',
          customUnit: 'week',
        }),
        NOW,
      ),
    ).toBe(
      'Every 2 weeks from 26 Nov. Next one shows up as “To confirm” on 10 Dec.',
    )
  })
})

describe('valuesFromEntry', () => {
  it('fills the form for a refund', () => {
    expect(
      valuesFromEntry({
        kind: 'paid_back',
        amountSen: 3000,
        note: 'Refund for the shoes',
        at: Date.parse('2026-11-08T16:40:00+08:00'),
        category: { id: 'shopping' },
      }),
    ).toMatchObject({
      direction: 'received',
      from: 'refund',
      amount: '30.00',
      categoryId: 'shopping',
      when: '2026-11-08T16:40',
    })
  })
})

describe('repeatHint on a rule', () => {
  it('names the chosen date first, then the one after', () => {
    expect(
      repeatHint(
        values({ repeat: true, frequency: 'month', when: '2026-12-26T12:00' }),
        NOW,
        { forRule: true },
      ),
    ).toBe(
      'Shows up as “To confirm” on 26 Dec, then 26 Jan 2027, and every month after that.',
    )
  })
})
