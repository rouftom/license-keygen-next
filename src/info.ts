import { createHash } from 'node:crypto'

import { LicenseError } from './errors'
import type { LicenseInfo, LicenseInfoValue } from './types'

function isInfoValue(value: unknown): value is LicenseInfoValue {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  )
}

function infoEntries(info: unknown): Array<[string, LicenseInfoValue]> {
  if (typeof info !== 'object' || info === null || Array.isArray(info)) {
    throw new LicenseError('INVALID_INFO')
  }

  const prototype = Object.getPrototypeOf(info)
  if (prototype !== Object.prototype && prototype !== null) {
    throw new LicenseError('INVALID_INFO')
  }

  const entries: Array<[string, LicenseInfoValue]> = []
  for (const key of Object.keys(info).sort()) {
    if (key.length === 0) throw new LicenseError('INVALID_INFO')
    const value = (info as Record<string, unknown>)[key]
    if (value === undefined) continue
    if (!isInfoValue(value)) throw new LicenseError('INVALID_INFO')
    entries.push([key, value])
  }

  if (entries.length === 0) throw new LicenseError('INVALID_INFO')
  return entries
}

/**
 * Sérialise les informations utilisateur de façon canonique : clés triées,
 * valeurs `undefined` ignorées, chaîne construite explicitement pour préserver
 * l'ordre des clés numériques.
 */
export function canonicalizeLicenseInfo(info: LicenseInfo): string {
  const entries = infoEntries(info)
  const body = entries
    .map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`)
    .join(',')
  return `{${body}}`
}

/** Calcule l'empreinte SHA-256 canonique des informations utilisateur. */
export function hashLicenseInfo(info: LicenseInfo): string {
  const digest = createHash('sha256')
    .update(canonicalizeLicenseInfo(info), 'utf8')
    .digest('hex')
  return `sha256:${digest}`
}
