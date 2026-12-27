import { useEffect, useState } from 'react'
import type { ContactType } from './api/types'

/**
 * Locale used by the date/time helpers below. Kept in sync with the UI
 * language by the LanguageProvider ('el-GR' vs 'en'); undefined means the
 * browser default. Assigning it during the provider's render guarantees
 * children format with the locale of the language they render with.
 */
let activeLocale: string | undefined

export function setActiveLocale(locale: string | undefined): void {
  activeLocale = locale
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(activeLocale, { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(activeLocale, { dateStyle: 'medium' })
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString(activeLocale, { timeStyle: 'short' })
}

/** Format a Date for a `datetime-local` input. */
export function toDatetimeLocal(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Parse a `datetime-local` input value into an ISO string; null when empty or invalid. */
export function fromDatetimeLocal(value: string): string | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** A short-lived status message that clears itself after a few seconds. */
export function useFlash(timeoutMs = 4000) {
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), timeoutMs)
    return () => clearTimeout(timer)
  }, [message, timeoutMs])
  return [message, setMessage] as const
}

/**
 * Same rule as the API's contact normalization (amulock-api, app/utils/contact.py):
 * a phone must be international once spaces, dots, dashes and parentheses are ignored
 * and a `00` prefix counts as `+`; an email is trimmed and lowercased. A contact that
 * fails here can't be stored or matched by the API, so check before sending.
 */
export function isValidContact(contactType: ContactType, value: string): boolean {
  if (contactType === 'phone') {
    let phone = value.replace(/[\s().-]/g, '')
    if (phone.startsWith('00')) phone = `+${phone.slice(2)}`
    return /^\+[1-9]\d{7,14}$/.test(phone)
  }
  const email = value.trim().toLowerCase()
  return email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
}
