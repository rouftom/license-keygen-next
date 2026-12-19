import { describe, expect, test } from 'bun:test'
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign
} from 'node:crypto'

import {
  LicenseError,
  SUPPORTED_OS,
  isSupportedOsType,
  validateLicense
} from '../index'
import type { LicenseErrorCode } from '../index'
import { createLicense, generateLicenseKeyPair } from '../issuer'
import type { CreateLicenseInput, LicenseInfo } from '../issuer'

const keyPair = generateLicenseKeyPair()
const otherKeyPair = generateLicenseKeyPair()

const userInfo: LicenseInfo = {
  name: '3MLogics',
  country: 'Cameroon',
  town: 'Douala',
  zip: '8388',
  address: 'Akwa'
}

const baseInput: CreateLicenseInput = {
  info: userInfo,
  productCode: 'LEN100120',
  appVersion: '1.5',
  osType: 'IOS8',
  expiresAt: '2099-01-01'
}

function create(overrides: Partial<CreateLicenseInput> = {}): string {
  return createLicense(
    { ...baseInput, ...overrides },
    { privateKey: keyPair.privateKey }
  )
}

function validate(
  token: string,
  overrides: Record<string, unknown> = {}
): unknown {
  return validateLicense(token, {
    publicKey: keyPair.publicKey,
    info: userInfo,
    productCode: baseInput.productCode,
    appVersion: baseInput.appVersion,
    osType: baseInput.osType,
    ...overrides
  } as never)
}

function expectError(fn: () => unknown, code: LicenseErrorCode): void {
  try {
    fn()
    throw new Error(`expected LicenseError ${code}`)
  } catch (error) {
    expect(error).toBeInstanceOf(LicenseError)
    expect(error).toBeInstanceOf(Error)
    expect((error as LicenseError).name).toBe('LicenseError')
    expect((error as LicenseError).code).toBe(code)
  }
}

function signRaw(payload: unknown): string {
  const payloadPart = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  )
  const signingInput = `LK1.${payloadPart}`
  const signature = sign(
    null,
    Buffer.from(signingInput, 'utf8'),
    createPrivateKey(keyPair.privateKey)
  ).toString('base64url')
  return `${signingInput}.${signature}`
}

function signRawJson(json: string): string {
  const payloadPart = Buffer.from(json, 'utf8').toString('base64url')
  const signingInput = `LK1.${payloadPart}`
  const signature = sign(
    null,
    Buffer.from(signingInput, 'utf8'),
    createPrivateKey(keyPair.privateKey)
  ).toString('base64url')
  return `${signingInput}.${signature}`
}

const validPayload = {
  version: 1,
  id: '7f9c2d9e-3a4b-4c5d-8e6f-0123456789ab',
  productCode: 'LEN100120',
  appVersion: '1.5',
  osType: 'IOS8',
  subject: 'sha256:' + 'a'.repeat(64),
  issuedAt: '2099-01-01T00:00:00.000Z',
  expiresAt: '2099-01-02T00:00:00.000Z'
}

describe('génération de licence', () => {
  test('génère un jeton LK1 signé et valide son payload', () => {
    const token = create()
    const parts = token.split('.')

    expect(parts).toHaveLength(3)
    expect(parts[0]).toBe('LK1')
    expect(parts[1]).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(parts[2]).toMatch(/^[A-Za-z0-9_-]+$/)

    const license = validate(token) as Record<string, unknown>

    expect(license).toMatchObject({
      version: 1,
      productCode: 'LEN100120',
      appVersion: '1.5',
      osType: 'IOS8',
      issuedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      expiresAt: '2099-01-01T23:59:59.999Z'
    })
    expect(license.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    )
    expect(license.subject).toMatch(/^sha256:[0-9a-f]{64}$/)
  })

  test('applique les valeurs par défaut et les dates fournies', () => {
    const token = createLicense(
      {
        info: userInfo,
        productCode: 'P1',
        expiresAt: '2099-01-02',
        issuedAt: '2099-01-01'
      },
      { privateKey: keyPair.privateKey }
    )

    expect(
      validate(token, {
        productCode: 'P1',
        appVersion: undefined,
        osType: undefined
      })
    ).toMatchObject({
      appVersion: '1.0',
      osType: null,
      issuedAt: '2099-01-01T00:00:00.000Z',
      expiresAt: '2099-01-02T23:59:59.999Z'
    })
  })

  test('accepte les dates Date et les horodatages avec fuseau', () => {
    const issuedAt = new Date('2099-01-01T00:00:00.000Z')
    const expiresAt = '2099-01-01T03:00:00+02:00'
    const token = create({ issuedAt, expiresAt })

    expect(validate(token)).toMatchObject({
      issuedAt: '2099-01-01T00:00:00.000Z',
      expiresAt: '2099-01-01T01:00:00.000Z'
    })
  })

  test('canonise les informations utilisateur', () => {
    const token = create({
      info: { z: 1, a: 'Élodie', b: true, c: null, ignore: undefined }
    })

    expect(
      validate(token, {
        info: { ignore: undefined, c: null, b: true, a: 'Élodie', z: 1 }
      })
    ).toMatchObject({ version: 1 })

    expectError(
      () => validate(token, { info: { a: 'Élodie', z: 2, b: true, c: null } }),
      'SUBJECT_MISMATCH'
    )

    const unicodeToken = create({ info: { name: 'Élodie' } })
    expectError(
      () => validate(unicodeToken, { info: { name: 'lodie' } }),
      'SUBJECT_MISMATCH'
    )
  })

  test('préserve l’ordre canonique des clés numériques', () => {
    const token = create({ info: { '2': 'b', '10': 'a' } })

    expect(validate(token, { info: { '10': 'a', '2': 'b' } })).toMatchObject({
      version: 1
    })
  })

  test('accepte les clés PEM, Buffer et KeyObject', () => {
    const tokenFromBuffer = createLicense(baseInput, {
      privateKey: Buffer.from(keyPair.privateKey)
    })
    expect(
      validateLicense(tokenFromBuffer, {
        publicKey: Buffer.from(keyPair.publicKey),
        info: userInfo,
        productCode: baseInput.productCode
      })
    ).toMatchObject({ productCode: baseInput.productCode })

    const tokenFromKeyObject = createLicense(baseInput, {
      privateKey: createPrivateKey(keyPair.privateKey)
    })
    expect(
      validateLicense(tokenFromKeyObject, {
        publicKey: createPublicKey(keyPair.publicKey),
        info: userInfo,
        productCode: baseInput.productCode
      })
    ).toMatchObject({ productCode: baseInput.productCode })
  })

  test('génère une paire de clés Ed25519 PEM utilisable', () => {
    expect(keyPair.publicKey).toContain('BEGIN PUBLIC KEY')
    expect(keyPair.privateKey).toContain('BEGIN PRIVATE KEY')
  })
})

describe('validation de licence', () => {
  test('refuse une signature altérée', () => {
    const token = create()
    const parts = token.split('.')

    const flipFirst = (value: string) =>
      (value.startsWith('A') ? 'B' : 'A') + value.slice(1)

    const tamperedPayload = [parts[0], flipFirst(parts[1]), parts[2]].join('.')
    const tamperedSignature = [parts[0], parts[1], flipFirst(parts[2])].join(
      '.'
    )

    expectError(() => validate(tamperedPayload), 'INVALID_SIGNATURE')
    expectError(() => validate(tamperedSignature), 'INVALID_SIGNATURE')
  })

  test('refuse une signature base64url non canonique', () => {
    const token = create()
    const parts = token.split('.')
    const alphabet =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
    const last = parts[2].at(-1) as string
    const index = alphabet.indexOf(last)
    const groupStart = index & ~15
    const replacement = alphabet[groupStart + ((index - groupStart + 1) % 16)]
    const nonCanonical = [
      parts[0],
      parts[1],
      parts[2].slice(0, -1) + replacement
    ].join('.')

    expectError(() => validate(nonCanonical), 'INVALID_LICENSE_FORMAT')
  })

  test('refuse une licence signée avec une autre clé', () => {
    const token = create()
    expectError(
      () => validate(token, { publicKey: otherKeyPair.publicKey }),
      'INVALID_SIGNATURE'
    )
  })

  test('refuse les jetons malformés et les anciens serials', () => {
    expectError(() => validate(''), 'INVALID_LICENSE_FORMAT')
    expectError(
      () => validate('ZY6W20-07YZ71-2Z4B9H-20711X-I57F81'),
      'INVALID_LICENSE_FORMAT'
    )
    expectError(() => validate('a.b'), 'INVALID_LICENSE_FORMAT')
    expectError(() => validate('LK1.!!!.AAAA'), 'INVALID_LICENSE_FORMAT')
    expectError(() => validate('LK1.AAAA.AAAA'), 'INVALID_LICENSE_FORMAT')
    expectError(() => validate('LK2.AAAA.AAAA'), 'UNSUPPORTED_LICENSE_VERSION')
  })

  test('refuse les payloads signés mais invalides', () => {
    expectError(
      () => validate(signRaw({ ...validPayload, version: 2 })),
      'UNSUPPORTED_LICENSE_VERSION'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, version: '1' })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, extra: true })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, id: 'not-a-uuid' })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, productCode: '' })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, subject: 'md5:abc' })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, osType: 'LINUX' })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRaw({ ...validPayload, issuedAt: '2099-01-01' })),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () =>
        validate(
          signRaw({
            ...validPayload,
            expiresAt: validPayload.issuedAt
          })
        ),
      'INVALID_LICENSE_PAYLOAD'
    )
    expectError(
      () => validate(signRawJson('not json')),
      'INVALID_LICENSE_PAYLOAD'
    )
  })

  test('contrôle l’expiration et la borne incluse', () => {
    const token = create({
      issuedAt: '2099-01-01T00:00:00.000Z',
      expiresAt: '2099-01-01T12:00:00.000Z'
    })

    expect(validate(token, { now: '2099-01-01T12:00:00.000Z' })).toMatchObject({
      version: 1
    })
    expectError(
      () => validate(token, { now: '2099-01-01T12:00:00.001Z' }),
      'LICENSE_EXPIRED'
    )
  })

  test('contrôle les informations, le produit, la version et l’OS', () => {
    const token = create()

    expectError(
      () => validate(token, { info: { ...userInfo, town: 'Yaoundé' } }),
      'SUBJECT_MISMATCH'
    )
    expectError(
      () => validate(token, { productCode: 'AUTRE' }),
      'PRODUCT_MISMATCH'
    )
    expectError(
      () => validate(token, { appVersion: '2.0' }),
      'APP_VERSION_MISMATCH'
    )
    expectError(() => validate(token, { osType: 'ANDROID7' }), 'OS_MISMATCH')
    expectError(() => validate(token, { osType: 'LINUX' }), 'INVALID_OS_TYPE')
    expectError(
      () => validate(token, { appVersion: '   ' }),
      'INVALID_APP_VERSION'
    )
    expectError(
      () => validate(token, { productCode: '' }),
      'INVALID_PRODUCT_CODE'
    )
    expectError(() => validate(token, { info: [] }), 'INVALID_INFO')
    expectError(() => validate(token, { now: '2099-01-02' }), 'LICENSE_EXPIRED')
  })

  test('refuse une horloge invalide', () => {
    const token = create()
    expectError(() => validate(token, { now: 'pas-une-date' }), 'INVALID_DATE')
    expectError(
      () => validate(token, { now: new Date(Number.NaN) }),
      'INVALID_DATE'
    )
  })

  test('refuse les clés publiques invalides', () => {
    const token = create()

    expectError(
      () => validate(token, { publicKey: 'not-a-key' }),
      'INVALID_PUBLIC_KEY'
    )
    expectError(
      () => validate(token, { publicKey: keyPair.privateKey }),
      'INVALID_PUBLIC_KEY'
    )
    expectError(
      () =>
        validate(token, { publicKey: createPrivateKey(keyPair.privateKey) }),
      'INVALID_PUBLIC_KEY'
    )
  })
})

describe('validation des entrées', () => {
  test('refuse les informations utilisateur invalides', () => {
    expectError(() => create({ info: undefined as never }), 'INVALID_INFO')
    expectError(() => create({ info: {} }), 'INVALID_INFO')
    expectError(() => create({ info: [] as never }), 'INVALID_INFO')
    expectError(
      () => create({ info: { nested: { a: 1 } as never } }),
      'INVALID_INFO'
    )
    expectError(() => create({ info: { n: Number.NaN } }), 'INVALID_INFO')
    expectError(() => create({ info: new Date() as never }), 'INVALID_INFO')
    expectError(() => create({ info: { '': 'x' } }), 'INVALID_INFO')
  })

  test('refuse les codes produit, versions et OS invalides', () => {
    expectError(() => create({ productCode: '' }), 'INVALID_PRODUCT_CODE')
    expectError(() => create({ productCode: '   ' }), 'INVALID_PRODUCT_CODE')
    expectError(
      () => create({ productCode: 42 as never }),
      'INVALID_PRODUCT_CODE'
    )
    expectError(() => create({ appVersion: '' }), 'INVALID_APP_VERSION')
    expectError(() => create({ appVersion: 2 as never }), 'INVALID_APP_VERSION')
    expectError(() => create({ osType: 'LINUX' as never }), 'INVALID_OS_TYPE')
    expectError(() => create({ osType: 'ios8' as never }), 'INVALID_OS_TYPE')
  })

  test('refuse les dates invalides ou incohérentes', () => {
    expectError(() => create({ expiresAt: '2099' }), 'INVALID_DATE')
    expectError(() => create({ expiresAt: '01/01/2099' }), 'INVALID_DATE')
    expectError(() => create({ expiresAt: '2099-02-30' }), 'INVALID_DATE')
    expectError(() => create({ expiresAt: '2100-02-29' }), 'INVALID_DATE')
    expectError(
      () => create({ expiresAt: '2099-01-01T00:00:00' }),
      'INVALID_DATE'
    )
    expectError(
      () => create({ expiresAt: '2099-01-01T25:00:00Z' }),
      'INVALID_DATE'
    )
    expectError(
      () => create({ expiresAt: '2099-01-01T00:00:00+25:00' }),
      'INVALID_DATE'
    )
    expectError(
      () => create({ expiresAt: new Date(Number.NaN) }),
      'INVALID_DATE'
    )
    expectError(
      () =>
        create({
          issuedAt: '2099-01-02',
          expiresAt: '2099-01-01'
        }),
      'INVALID_DATE_RANGE'
    )
    expectError(
      () =>
        create({
          issuedAt: '1999-01-01',
          expiresAt: '2000-01-01'
        }),
      'LICENSE_EXPIRED'
    )
  })

  test('accepte une date bissextile valide', () => {
    const token = create({ expiresAt: '2096-02-29' })
    expect(validate(token, { now: '2096-02-29T23:59:59.999Z' })).toMatchObject({
      expiresAt: '2096-02-29T23:59:59.999Z'
    })
  })

  test('refuse les clés privées invalides', () => {
    expectError(
      () => createLicense(baseInput, { privateKey: undefined as never }),
      'INVALID_PRIVATE_KEY'
    )
    expectError(
      () => createLicense(baseInput, { privateKey: 'not-a-key' }),
      'INVALID_PRIVATE_KEY'
    )
    expectError(
      () => createLicense(baseInput, { privateKey: keyPair.publicKey }),
      'INVALID_PRIVATE_KEY'
    )
    expectError(
      () =>
        createLicense(baseInput, {
          privateKey: createPublicKey(keyPair.publicKey)
        }),
      'INVALID_PRIVATE_KEY'
    )

    const ec = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    expectError(
      () =>
        createLicense(baseInput, {
          privateKey: ec.privateKey.export({
            type: 'pkcs8',
            format: 'pem'
          }) as string
        }),
      'INVALID_PRIVATE_KEY'
    )
  })

  test('exporte les OS supportés et le prédicat associé', () => {
    expect(Object.keys(SUPPORTED_OS)).toContain('IOS8')
    expect(isSupportedOsType('IOS8')).toBe(true)
    expect(isSupportedOsType('LINUX')).toBe(false)
    expect(isSupportedOsType(null)).toBe(false)
  })
})
