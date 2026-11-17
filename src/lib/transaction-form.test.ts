import { describe, expect, it } from 'vitest'
import {
  emptyFormValues,
  formValuesFromTransaction,
  itemsTotalSen,
  toTransactionInput,
} from './transaction-form'
import type { FormValues, ItemDraft } from './transaction-form'
import type { Transaction } from './transactions.server'

const NOW = Date.UTC(2026, 10, 17, 4, 5) // 12:05 pm in Malaysia

function values(overrides: Partial<FormValues>): FormValues {
  return {
    ...emptyFormValues(),
    amount: '8.50',
    categoryId: 'food',
    ...overrides,
  }
}

function item(overrides: Partial<ItemDraft>): ItemDraft {
  return { key: 'k', name: '', qty: '1', amount: '', ...overrides }
}

describe('toTransactionInput', () => {
  it('turns a minimal form into an input dated now', () => {
    expect(toTransactionInput(values({}), NOW)).toEqual({
      ok: true,
      input: {
        kind: 'expense',
        amountSen: 850,
        categoryId: 'food',
        note: '',
        occurredAt: NOW,
        items: [],
      },
    })
  })

  it('needs an amount and a category', () => {
    expect(toTransactionInput(values({ amount: '' }), NOW)).toEqual({
      ok: false,
      error: 'Enter an amount',
    })
    expect(toTransactionInput(values({ amount: '0.' }), NOW)).toMatchObject({
      ok: false,
    })
    expect(toTransactionInput(values({ categoryId: null }), NOW)).toEqual({
      ok: false,
      error: 'Pick a category',
    })
  })

  it('uses a chosen date in Malaysia time', () => {
    const result = toTransactionInput(values({ when: '2026-11-16T20:30' }), NOW)
    expect(result).toMatchObject({
      ok: true,
      input: { occurredAt: Date.UTC(2026, 10, 16, 12, 30) },
    })
  })

  it('keeps items, skips blank rows, and allows an item with no price', () => {
    const result = toTransactionInput(
      values({
        items: [
          item({ name: ' Teh ais ', qty: '2', amount: '5' }),
          item({}),
          item({ name: 'Straw' }),
        ],
      }),
      NOW,
    )
    expect(result).toMatchObject({
      ok: true,
      input: {
        items: [
          { name: 'Teh ais', qty: 2, amountSen: 500 },
          { name: 'Straw', qty: 1, amountSen: 0 },
        ],
      },
    })
  })

  it('explains which item is wrong', () => {
    expect(
      toTransactionInput(values({ items: [item({ amount: '3' })] }), NOW),
    ).toEqual({ ok: false, error: 'Item 1: add a name' })
    expect(
      toTransactionInput(
        values({ items: [item({ name: 'Rice', qty: '0' })] }),
        NOW,
      ),
    ).toEqual({ ok: false, error: 'Item 1: quantity must be 1–999' })
    expect(
      toTransactionInput(
        values({ items: [item({ name: 'Rice', amount: 'abc' })] }),
        NOW,
      ),
    ).toEqual({ ok: false, error: 'Item 1: check the amount' })
  })
})

describe('formValuesFromTransaction', () => {
  it('round-trips an existing transaction', () => {
    const t: Transaction = {
      id: 't1',
      kind: 'paid_back',
      amountSen: 1200,
      note: 'Ali paid me back',
      occurredAt: Date.UTC(2026, 10, 16, 12, 30),
      status: 'confirmed',
      source: 'web',
      category: { id: 'food', name: 'Food', emoji: '🍜', archived: false },
      items: [{ id: 'i1', name: 'Nasi', qty: 1, amountSen: 0 }],
    }
    const form = formValuesFromTransaction(t)
    expect(form).toMatchObject({
      kind: 'paid_back',
      amount: '12',
      when: '2026-11-16T20:30',
      items: [{ name: 'Nasi', qty: '1', amount: '' }],
    })
    expect(toTransactionInput(form, NOW)).toMatchObject({
      ok: true,
      input: {
        kind: 'paid_back',
        amountSen: 1200,
        occurredAt: t.occurredAt,
        items: [{ name: 'Nasi', qty: 1, amountSen: 0 }],
      },
    })
  })
})

describe('itemsTotalSen', () => {
  it('adds the amounts that parse', () => {
    expect(
      itemsTotalSen([
        item({ amount: '5' }),
        item({ amount: '2.50' }),
        item({}),
      ]),
    ).toBe(750)
  })
})
