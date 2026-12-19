export type LicenseErrorCode =
  | 'INVALID_INFO'
  | 'INVALID_PRODUCT_CODE'
  | 'INVALID_APP_VERSION'
  | 'INVALID_OS_TYPE'
  | 'INVALID_DATE'
  | 'INVALID_DATE_RANGE'
  | 'LICENSE_EXPIRED'
  | 'INVALID_PRIVATE_KEY'
  | 'INVALID_PUBLIC_KEY'
  | 'INVALID_LICENSE_FORMAT'
  | 'UNSUPPORTED_LICENSE_VERSION'
  | 'INVALID_LICENSE_PAYLOAD'
  | 'INVALID_SIGNATURE'
  | 'SUBJECT_MISMATCH'
  | 'PRODUCT_MISMATCH'
  | 'APP_VERSION_MISMATCH'
  | 'OS_MISMATCH'

const errorMessages: Record<LicenseErrorCode, string> = {
  INVALID_INFO: 'license info must be a non-empty object of primitive values',
  INVALID_PRODUCT_CODE: 'product code must be a non-empty string',
  INVALID_APP_VERSION: 'application version must be a non-empty string',
  INVALID_OS_TYPE: 'unsupported operating system type',
  INVALID_DATE: 'date must be a valid Date or ISO 8601 date string',
  INVALID_DATE_RANGE: 'expiration date must be after the issue date',
  LICENSE_EXPIRED: 'license has expired',
  INVALID_PRIVATE_KEY: 'private key must be an Ed25519 private key',
  INVALID_PUBLIC_KEY: 'public key must be an Ed25519 public key',
  INVALID_LICENSE_FORMAT: 'license token format is invalid',
  UNSUPPORTED_LICENSE_VERSION: 'license token version is not supported',
  INVALID_LICENSE_PAYLOAD: 'license payload is invalid',
  INVALID_SIGNATURE: 'license signature is invalid',
  SUBJECT_MISMATCH: 'license information does not match the token subject',
  PRODUCT_MISMATCH: 'license was issued for another product code',
  APP_VERSION_MISMATCH: 'license was issued for another application version',
  OS_MISMATCH: 'license was issued for another operating system'
}

/** Erreur métier levée par la génération et la validation de licences. */
export class LicenseError extends Error {
  readonly code: LicenseErrorCode

  constructor(code: LicenseErrorCode, options?: ErrorOptions) {
    super(errorMessages[code], options)
    this.name = 'LicenseError'
    this.code = code
  }
}
