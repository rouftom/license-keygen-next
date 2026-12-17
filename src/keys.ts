import {
  KeyObject,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync
} from 'node:crypto'

import { LicenseError } from './errors'
import type { LicenseKeyInput, LicenseKeyPair } from './types'

/** Génère une paire de clés Ed25519 encodée en PEM (SPKI / PKCS#8). */
export function generateLicenseKeyPair(): LicenseKeyPair {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  })

  return {
    publicKey: publicKey.toString(),
    privateKey: privateKey.toString()
  }
}

/** Charge et vérifie une clé privée Ed25519. */
export function loadPrivateKey(input: LicenseKeyInput | undefined): KeyObject {
  try {
    const key =
      input instanceof KeyObject
        ? input
        : createPrivateKey(input as string | Buffer)
    if (key.type !== 'private' || key.asymmetricKeyType !== 'ed25519') {
      throw new LicenseError('INVALID_PRIVATE_KEY')
    }
    return key
  } catch (error) {
    if (error instanceof LicenseError) throw error
    throw new LicenseError('INVALID_PRIVATE_KEY', { cause: error })
  }
}

function isPrivateKeyMaterial(input: string | Buffer): boolean {
  try {
    return createPrivateKey(input).type === 'private'
  } catch {
    return false
  }
}

/** Charge et vérifie une clé publique Ed25519. */
export function loadPublicKey(input: LicenseKeyInput | undefined): KeyObject {
  try {
    if (input instanceof KeyObject) {
      if (input.type !== 'public' || input.asymmetricKeyType !== 'ed25519') {
        throw new LicenseError('INVALID_PUBLIC_KEY')
      }
      return input
    }

    if (typeof input !== 'string' && !Buffer.isBuffer(input)) {
      throw new LicenseError('INVALID_PUBLIC_KEY')
    }

    if (isPrivateKeyMaterial(input)) {
      throw new LicenseError('INVALID_PUBLIC_KEY')
    }

    const key = createPublicKey(input)
    if (key.type !== 'public' || key.asymmetricKeyType !== 'ed25519') {
      throw new LicenseError('INVALID_PUBLIC_KEY')
    }
    return key
  } catch (error) {
    if (error instanceof LicenseError) throw error
    throw new LicenseError('INVALID_PUBLIC_KEY', { cause: error })
  }
}
