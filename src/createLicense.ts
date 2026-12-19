import { randomUUID } from 'node:crypto'

import { parseDateInput } from './dates'
import { LicenseError } from './errors'
import { hashLicenseInfo } from './info'
import { loadPrivateKey } from './keys'
import { isSupportedOsType } from './supported'
import { encodeSignedToken } from './token'
import type {
  CreateLicenseInput,
  CreateLicenseOptions,
  LicensePayload
} from './types'

/**
 * Génère une licence signée Ed25519.
 * La clé privée doit rester côté émetteur et ne jamais être exposée au client.
 */
export function createLicense(
  input: CreateLicenseInput,
  options: CreateLicenseOptions
): string {
  const data = (input ?? {}) as Partial<CreateLicenseInput>
  const opts = (options ?? {}) as Partial<CreateLicenseOptions>

  const subject = hashLicenseInfo(data.info as CreateLicenseInput['info'])

  if (typeof data.productCode !== 'string' || data.productCode.trim() === '') {
    throw new LicenseError('INVALID_PRODUCT_CODE')
  }

  const appVersion = data.appVersion ?? '1.0'
  if (typeof appVersion !== 'string' || appVersion.trim() === '') {
    throw new LicenseError('INVALID_APP_VERSION')
  }

  if (data.osType !== undefined && !isSupportedOsType(data.osType)) {
    throw new LicenseError('INVALID_OS_TYPE')
  }

  const issuedAt =
    data.issuedAt === undefined
      ? new Date()
      : parseDateInput(data.issuedAt, 'start')
  const expiresAt = parseDateInput(data.expiresAt, 'end')

  if (expiresAt.getTime() <= issuedAt.getTime()) {
    throw new LicenseError('INVALID_DATE_RANGE')
  }
  if (expiresAt.getTime() <= Date.now()) {
    throw new LicenseError('LICENSE_EXPIRED')
  }

  const privateKey = loadPrivateKey(opts.privateKey)

  const payload: LicensePayload = {
    version: 1,
    id: randomUUID(),
    productCode: data.productCode,
    appVersion,
    osType: data.osType ?? null,
    subject,
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString()
  }

  return encodeSignedToken(payload, privateKey)
}
