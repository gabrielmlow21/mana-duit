import { describe, expect, it } from 'vitest'
import { digitsToInput, formatRinggit, parseRinggit, senToInput } from './money'

describe('parseRinggit', () => {
  it.each([
    ['8', 800],
    ['8.5', 850],
    ['8.50', 850],
    ['8.', 800],
    ['0.10', 10],
    ['RM8.50', 850],
    ['rm 12', 1200],
    ['1,234.56', 123456],
    ['  23.40  ', 2340],
    ['0.07', 7],
  ])('%s → %i sen', (input, sen) => {
    expect(parseRinggit(input)).toBe(sen)
  })

  it.each(['', '0', '0.00', '-5', '8.555', 'abc', '8.5.0', '.50', '1e3'])(
    'rejects %j',
    (input) => {
      expect(parseRinggit(input)).toBeNull()
    },
  )

  it('avoids float rounding (0.1 + 0.2 style)', () => {
    expect(parseRinggit('19.99')).toBe(1999)
    expect(parseRinggit('1.15')).toBe(115)
  })
})

describe('formatRinggit', () => {
  it.each([
    [850, 'RM8.50'],
    [7, 'RM0.07'],
    [123456, 'RM1,234.56'],
    [0, 'RM0.00'],
    [-500, '-RM5.00'],
  ])('%i sen → %s', (sen, text) => {
    expect(formatRinggit(sen)).toBe(text)
  })
})

describe('senToInput', () => {
  it.each([
    [850, '8.50'],
    [800, '8.00'],
    [7, '0.07'],
    [123456, '1234.56'],
  ])('%i sen → %s', (sen, text) => {
    expect(senToInput(sen)).toBe(text)
    expect(parseRinggit(text)).toBe(sen)
  })
})

describe('digitsToInput', () => {
  it.each([
    ['', ''],
    ['1', '0.01'],
    ['0.012', '0.12'], // "0.01" then 2
    ['0.123', '1.23'],
    ['1.234', '12.34'],
    ['12.3', '1.23'], // backspace on "12.34"
    ['0.0', ''], // backspace on "0.01"
    ['0', ''],
    ['12.34.', '12.34'], // a typed "." is ignored
    ['RM 8.50', '8.50'],
    ['123456789012', '123456789.01'], // capped at 11 digits
  ])('%j → %j', (text, expected) => {
    expect(digitsToInput(text)).toBe(expected)
  })
})
