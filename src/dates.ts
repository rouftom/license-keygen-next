import { LicenseError } from './errors'
import type { DateInput } from './types'

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/
const DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/
const CANONICAL_TIMESTAMP =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{3})Z$/

type DateParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  millisecond: number
}

function isValidDateParts(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function isValidTimeParts(
  hour: number,
  minute: number,
  second: number
): boolean {
  return hour <= 23 && minute <= 59 && second <= 59
}

function toDate(parts: DateParts): Date {
  const date = new Date(0)
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day)
  date.setUTCHours(parts.hour, parts.minute, parts.second, parts.millisecond)
  return date
}

/**
 * Analyse une date d'entrée. Une date seule (`YYYY-MM-DD`) est interprétée en
 * UTC : début de journée pour `issuedAt`, fin de journée incluse pour
 * `expiresAt`. Un horodatage doit porter un fuseau (`Z` ou `±HH:mm`).
 */
export function parseDateInput(
  input: DateInput | undefined,
  boundary: 'start' | 'end'
): Date {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) throw new LicenseError('INVALID_DATE')
    return new Date(input.getTime())
  }

  if (typeof input !== 'string') throw new LicenseError('INVALID_DATE')

  const dateOnly = DATE_ONLY.exec(input)
  if (dateOnly) {
    const year = Number(dateOnly[1])
    const month = Number(dateOnly[2])
    const day = Number(dateOnly[3])
    if (!isValidDateParts(year, month, day)) {
      throw new LicenseError('INVALID_DATE')
    }
    const date = toDate({
      year,
      month,
      day,
      hour: boundary === 'end' ? 23 : 0,
      minute: boundary === 'end' ? 59 : 0,
      second: boundary === 'end' ? 59 : 0,
      millisecond: boundary === 'end' ? 999 : 0
    })
    return date
  }

  const dateTime = DATE_TIME.exec(input)
  if (!dateTime) throw new LicenseError('INVALID_DATE')

  const year = Number(dateTime[1])
  const month = Number(dateTime[2])
  const day = Number(dateTime[3])
  const hour = Number(dateTime[4])
  const minute = Number(dateTime[5])
  const second = Number(dateTime[6])
  const timezone = dateTime[8]

  if (
    !isValidDateParts(year, month, day) ||
    !isValidTimeParts(hour, minute, second)
  ) {
    throw new LicenseError('INVALID_DATE')
  }

  if (timezone !== 'Z') {
    const offsetHours = Number(timezone.slice(1, 3))
    const offsetMinutes = Number(timezone.slice(4, 6))
    if (offsetHours > 23 || offsetMinutes > 59) {
      throw new LicenseError('INVALID_DATE')
    }
  }

  const timestamp = Date.parse(input)
  if (!Number.isFinite(timestamp)) throw new LicenseError('INVALID_DATE')
  return new Date(timestamp)
}

/** Analyse un horodatage canonique produit par `Date#toISOString()`. */
export function parseCanonicalTimestamp(value: unknown): Date {
  if (typeof value !== 'string') throw new LicenseError('INVALID_DATE')
  const match = CANONICAL_TIMESTAMP.exec(value)
  if (!match) throw new LicenseError('INVALID_DATE')

  const parts: DateParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
    millisecond: Number(match[7])
  }

  if (
    !isValidDateParts(parts.year, parts.month, parts.day) ||
    !isValidTimeParts(parts.hour, parts.minute, parts.second)
  ) {
    throw new LicenseError('INVALID_DATE')
  }

  const date = toDate(parts)
  if (date.toISOString() !== value) throw new LicenseError('INVALID_DATE')
  return date
}

/** Retourne l'instant courant ou la date fournie, pour les tests et l'horloge. */
export function parseNow(input: DateInput | undefined): Date {
  if (input === undefined) return new Date()
  return parseDateInput(input, 'start')
}
