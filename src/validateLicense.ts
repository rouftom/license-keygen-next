import { parseDateInput, parseNow } from './dates'
import { LicenseError } from './errors'
import { hashLicenseInfo } from './info'
import { loadPublicKey } from './keys'
import { isSupportedOsType } from './supported'
import { decodeSignedToken } from './token'
import type { ValidateLicenseOptions, ValidatedLicense } from './types'

/**
 * Vérifie une licence signée avec la clé publique Ed25519, contrôle son
 * expiration puis les données attendues (informations, produit, version, OS).
 */
export function validateLicense(
  token: string,
  options: ValidateLicenseOptions
): ValidatedLicense {
  const opts = (options ?? {}) as Partial<ValidateLicenseOptions>
  const publicKey = loadPublicKey(opts.publicKey)
  const payload = decodeSignedToken(token, publicKey)

  const now = parseNow(opts.now)
  const expiresAt = parseDateInput(payload.expiresAt, 'end')
  if (now.getTime() > expiresAt.getTime()) {
    throw new LicenseError('LICENSE_EXPIRED')
  }

  const subject = hashLicenseInfo(opts.info as ValidateLicenseOptions['info'])
  if (subject !== payload.subject) {
    throw new LicenseError('SUBJECT_MISMATCH')
  }

  if (typeof opts.productCode !== 'string' || opts.productCode.trim() === '') {
    throw new LicenseError('INVALID_PRODUCT_CODE')
  }
  if (payload.productCode !== opts.productCode) {
    throw new LicenseError('PRODUCT_MISMATCH')
  }

  if (opts.appVersion !== undefined) {
    if (typeof opts.appVersion !== 'string' || opts.appVersion.trim() === '') {
      throw new LicenseError('INVALID_APP_VERSION')
    }
    if (payload.appVersion !== opts.appVersion) {
      throw new LicenseError('APP_VERSION_MISMATCH')
    }
  }

  if (opts.osType !== undefined) {
    if (!isSupportedOsType(opts.osType)) {
      throw new LicenseError('INVALID_OS_TYPE')
    }
    if (payload.osType !== opts.osType) {
      throw new LicenseError('OS_MISMATCH')
    }
  }

  return { ...payload }
}
