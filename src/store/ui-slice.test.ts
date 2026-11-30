import { describe, expect, it } from 'vitest'
import { emptyEntryValues } from '#/lib/entry-form'
import {
  addDraftChanged,
  dayPicked,
  entrySaved,
  entryUndone,
  initialUiState,
  menuClosed,
  menuToggled,
  signedOut,
  uiSlice,
} from './ui-slice'

const reduce = uiSlice.reducer

describe('ui slice', () => {
  it('opens and closes the phone menu', () => {
    const open = reduce(initialUiState(), menuToggled())
    expect(open.menuOpen).toBe(true)
    expect(reduce(open, menuClosed()).menuOpen).toBe(false)
  })

  it('keeps the Add draft until it is saved, then starts fresh', () => {
    const start = initialUiState()
    const draft = { ...emptyEntryValues(), amount: '12.50' }
    const typed = reduce(start, addDraftChanged(draft))
    expect(typed.addDraft.amount).toBe('12.50')

    const saved = reduce(
      typed,
      entrySaved({ source: 'transaction', id: 't1', summary: 'RM12.50' }),
    )
    expect(saved.addDraft).toEqual(emptyEntryValues())
    expect(saved.addClientId).not.toBe(start.addClientId)
    expect(saved.saved).toMatchObject({ id: 't1', undone: false })
    expect(reduce(saved, entryUndone()).saved?.undone).toBe(true)
  })

  it('toggles the picked chart day', () => {
    const picked = reduce(initialUiState(), dayPicked('2026-11-25'))
    expect(picked.pickedDay).toBe('2026-11-25')
    expect(reduce(picked, dayPicked('2026-11-25')).pickedDay).toBeNull()
    expect(reduce(picked, dayPicked(null)).pickedDay).toBeNull()
  })

  it('forgets everything on sign-out', () => {
    let state = reduce(
      initialUiState(),
      addDraftChanged({ ...emptyEntryValues(), amount: '9.90' }),
    )
    state = reduce(
      state,
      entrySaved({ source: 'transaction', id: 't1', summary: 'RM9.90' }),
    )
    state = reduce(state, dayPicked('2026-11-25'))

    const out = reduce(state, signedOut())
    expect(out.addDraft).toEqual(emptyEntryValues())
    expect(out.saved).toBeNull()
    expect(out.pickedDay).toBeNull()
    expect(out.addClientId).not.toBe(state.addClientId)
  })
})
