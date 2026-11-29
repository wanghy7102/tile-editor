import type { ClipboardEvent, KeyboardEvent } from 'react'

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
