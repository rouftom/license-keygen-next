import { sign, verify } from 'node:crypto'
import type { KeyObject } from 'node:crypto'

import { parseCanonicalTimestamp } from './dates'
import { LicenseError } from './errors'
import { isSupportedOsType } from './supported'
import type { LicensePayload } from './types'

const TOKEN_PREFIX = 'LK1'
const BASE64URL = /^[A-Za-z0-9_-]+$/
const SUBJECT_HASH = /^sha256:[0-9a-f]{64}$/
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const PAYLOAD_KEYS = new Set([
  'version',
  'id',
  'productCode',
  'appVersion',
  'osType',
  'subject',
  'issuedAt',
  'expiresAt'
])

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function serializePayload(payload: LicensePayload): string {
  return JSON.stringify({
    version: payload.version,
    id: payload.id,
    productCode: payload.productCode,
    appVersion: payload.appVersion,
    osType: payload.osType,
    subject: payload.subject,
    issuedAt: payload.issuedAt,
    expiresAt: payload.expiresAt
  })
}

function parsePayload(json: string): LicensePayload {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch (error) {
    throw new LicenseError('INVALID_LICENSE_PAYLOAD', { cause: error })
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new LicenseError('INVALID_LICENSE_PAYLOAD')
  }

  const payload = value as Record<string, unknown>
  if (Object.keys(payload).some(key => !PAYLOAD_KEYS.has(key))) {
    throw new LicenseError('INVALID_LICENSE_PAYLOAD')
  }

  if (payload.version !== 1) {
    if (typeof payload.version === 'number') {
      throw new LicenseError('UNSUPPORTED_LICENSE_VERSION')
    }
    throw new LicenseError('INVALID_LICENSE_PAYLOAD')
  }

  if (
    typeof payload.id !== 'string' ||
    !UUID.test(payload.id) ||
    !isNonEmptyString(payload.productCode) ||
    !isNonEmptyString(payload.appVersion) ||
    typeof payload.subject !== 'string' ||
    !SUBJECT_HASH.test(payload.subject) ||
    (payload.osType !== null && !isSupportedOsType(payload.osType))
  ) {
    throw new LicenseError('INVALID_LICENSE_PAYLOAD')
  }

  let issuedAt: Date
  let expiresAt: Date
  try {
    issuedAt = parseCanonicalTimestamp(payload.issuedAt)
    expiresAt = parseCanonicalTimestamp(payload.expiresAt)
  } catch (error) {
    throw new LicenseError('INVALID_LICENSE_PAYLOAD', { cause: error })
  }

  if (expiresAt.getTime() <= issuedAt.getTime()) {
    throw new LicenseError('INVALID_LICENSE_PAYLOAD')
  }

  return {
    version: 1,
    id: payload.id,
    productCode: payload.productCode,
    appVersion: payload.appVersion,
    osType: payload.osType as LicensePayload['osType'],
    subject: payload.subject,
    issuedAt: payload.issuedAt as string,
    expiresAt: payload.expiresAt as string
  }
}

/** Signe un payload de licence avec une clé privée Ed25519. */
export function encodeSignedToken(
  payload: LicensePayload,
  privateKey: KeyObject
): string {
  const payloadPart = Buffer.from(serializePayload(payload), 'utf8').toString(
    'base64url'
  )
  const signingInput = `${TOKEN_PREFIX}.${payloadPart}`
  const signature = sign(
    null,
    Buffer.from(signingInput, 'utf8'),
    privateKey
  ).toString('base64url')
  return `${signingInput}.${signature}`
}

/** Vérifie la signature Ed25519 puis décode et valide le payload. */
export function decodeSignedToken(
  token: unknown,
  publicKey: KeyObject
): LicensePayload {
  if (typeof token !== 'string' || token.length === 0) {
    throw new LicenseError('INVALID_LICENSE_FORMAT')
  }

  const parts = token.split('.')
  if (parts.length !== 3) throw new LicenseError('INVALID_LICENSE_FORMAT')

  const [header, payloadPart, signaturePart] = parts
  if (header !== TOKEN_PREFIX) {
    if (/^LK\d+$/.test(header)) {
      throw new LicenseError('UNSUPPORTED_LICENSE_VERSION')
    }
    throw new LicenseError('INVALID_LICENSE_FORMAT')
  }

  if (!BASE64URL.test(payloadPart) || !BASE64URL.test(signaturePart)) {
    throw new LicenseError('INVALID_LICENSE_FORMAT')
  }

  const signature = Buffer.from(signaturePart, 'base64url')
  const payloadBytes = Buffer.from(payloadPart, 'base64url')
  if (
    signature.length !== 64 ||
    signature.toString('base64url') !== signaturePart ||
    payloadBytes.toString('base64url') !== payloadPart
  ) {
    throw new LicenseError('INVALID_LICENSE_FORMAT')
  }

  const signingInput = `${header}.${payloadPart}`
  let valid = false
  try {
    valid = verify(
      null,
      Buffer.from(signingInput, 'utf8'),
      publicKey,
      signature
    )
  } catch (error) {
    throw new LicenseError('INVALID_SIGNATURE', { cause: error })
  }
  if (!valid) throw new LicenseError('INVALID_SIGNATURE')

  return parsePayload(payloadBytes.toString('utf8'))
}
