import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from 'react'

/** Parse a field that must hold a whole number. The trimmed text must be
 *  digits only, nothing else — "32px", "3.5" and "1e2" are not numbers
 *  here, even though parseInt would silently read a number out of them.
 *  Returns null for anything else (empty, letters, signs, decimals). */
export function parseWholeNumber(value: string): number | null {
  const text = value.trim()
  if (!/^\d+$/.test(text)) return null
  const n = Number(text)
  return Number.isSafeInteger(n) ? n : null
}

/** Keys allowed in a whole-number field: digits, plus the editing and
 *  navigation keys. Everything else (letters, signs, decimal points) is
 *  stopped, so it cannot be typed in the first place. */
const ALLOWED_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'Escape',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
])

export function wholeNumberKeyDown(e: KeyboardEvent): void {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (ALLOWED_KEYS.has(e.key)) return
  if (!/^[0-9]$/.test(e.key)) e.preventDefault()
}

/** Only digit-only text may be pasted into a whole-number field. */
export function wholeNumberPaste(e: ClipboardEvent): void {
  const text = e.clipboardData.getData('text')
  if (!/^\d+$/.test(text.trim())) e.preventDefault()
}

/** Change handler for whole-number fields: a value below 1 — reached via
 *  the spinner buttons or arrow keys, which the browser lets run past
 *  the field's min — is clamped back to 1, so a negative can never sit
 *  in the field. Empty and non-numeric text is left alone for the
 *  submit validation to report. */
export function clampWholeNumberMin(e: ChangeEvent<HTMLInputElement>): void {
  const input = e.currentTarget
  const text = input.value.trim()
  if (text === '') return
  const n = parseWholeNumber(text)
  if (n !== null && n < 1) {
    input.value = '1'
    return
  }
  if (/^-\d+$/.test(text)) input.value = '1'
}
