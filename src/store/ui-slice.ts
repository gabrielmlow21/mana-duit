import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { emptyEntryValues } from '#/lib/entry-form'
import type { EntryFormValues } from '#/lib/entry-form'

// Client-only UI state. Server data lives in TanStack Query; anything a
// loader needs (the dashboard's cycle, the Spending month, filters) lives in
// the URL. This slice holds the rest.

export type SavedNotice = {
  source: 'transaction' | 'income'
  id: string
  /** e.g. "RM12.50 · 🍜 Food & Drinks". */
  summary: string
  undone: boolean
}

export type UiState = {
  /** The phone header's menu. */
  menuOpen: boolean
  /** The half-typed Add form, kept when you leave the page and come back. */
  addDraft: EntryFormValues
  /** The id that stops a double tap on Save logging the entry twice. */
  addClientId: string
  /** The "Saved" notice on Add, with Undo. */
  saved: SavedNotice | null
  /** The day picked on the Spending chart ("YYYY-MM-DD"). */
  pickedDay: string | null
}

export function initialUiState(): UiState {
  return {
    menuOpen: false,
    addDraft: emptyEntryValues(),
    addClientId: crypto.randomUUID(),
    saved: null,
    pickedDay: null,
  }
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState: initialUiState,
  reducers: {
    menuToggled(state) {
      state.menuOpen = !state.menuOpen
    },
    menuClosed(state) {
      state.menuOpen = false
    },
    addDraftChanged(state, action: PayloadAction<EntryFormValues>) {
      state.addDraft = action.payload
    },
    /** After a save: an empty form, a fresh id and the Saved notice. */
    entrySaved(state, action: PayloadAction<Omit<SavedNotice, 'undone'>>) {
      state.addDraft = emptyEntryValues()
      state.addClientId = crypto.randomUUID()
      state.saved = { ...action.payload, undone: false }
    },
    entryUndone(state) {
      if (state.saved) state.saved.undone = true
    },
    noticeDismissed(state) {
      state.saved = null
    },
    dayPicked(state, action: PayloadAction<string | null>) {
      // Picking the same day again clears it.
      state.pickedDay =
        state.pickedDay === action.payload ? null : action.payload
    },
    /** Signed out: forget the draft and the Saved notice, so the next
     * person on this device sees none of it. */
    signedOut() {
      return initialUiState()
    },
  },
})

export const {
  menuToggled,
  menuClosed,
  addDraftChanged,
  entrySaved,
  entryUndone,
  noticeDismissed,
  dayPicked,
  signedOut,
} = uiSlice.actions
