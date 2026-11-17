import { describe, expect, it } from 'vitest'
import { keyFromKeyboard, pressKey } from './keypad'
import type { KeypadKey } from './keypad'

function type(keys: Array<KeypadKey>, start = '') {
  return keys.reduce(pressKey, start)
}

describe('pressKey', () => {
  it('builds an amount digit by digit', () => {
    expect(type(['1', '2', '.', '5', '0'])).toBe('12.50')
  })

  it('starts a decimal with 0', () => {
    expect(type(['.', '5'])).toBe('0.5')
  })

  it('allows only one decimal point and two decimals', () => {
    expect(type(['8', '.', '.', '5', '5', '5'])).toBe('8.55')
  })

  it('drops a leading zero', () => {
    expect(type(['0', '0', '7'])).toBe('7')
  })

  it('keeps 0 before a decimal point', () => {
    expect(type(['0', '.', '0', '7'])).toBe('0.07')
  })

  it('caps whole digits at 7', () => {
    expect(type(['9', '9', '9', '9', '9', '9', '9', '9'])).toBe('9999999')
  })

  it('backspace removes the last character', () => {
    expect(type(['backspace'], '12.5')).toBe('12.')
    expect(type(['backspace'], '')).toBe('')
  })
})

describe('keyFromKeyboard', () => {
  it.each([
    ['7', '7'],
    ['.', '.'],
    [',', '.'],
    ['Backspace', 'backspace'],
    ['a', null],
    ['Enter', null],
  ])('%s → %s', (key, expected) => {
    expect(keyFromKeyboard(key)).toBe(expected)
  })
})
