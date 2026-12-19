import type { KeyObject } from 'node:crypto'

import type { OsType } from './supported'

/** Date acceptée en entrée : objet `Date` ou chaîne ISO 8601. */
export type DateInput = string | Date

/** Valeurs autorisées dans les informations utilisateur d'une licence. */
export type LicenseInfoValue = string | number | boolean | null

/** Informations utilisateur liées à la licence, aplaties et canonisées. */
export type LicenseInfo = Record<string, LicenseInfoValue | undefined>

/** Clé Ed25519 fournie en PEM, en Buffer ou sous forme de `KeyObject`. */
export type LicenseKeyInput = string | Buffer | KeyObject

/** Données nécessaires à la génération d'une licence signée. */
export interface CreateLicenseInput {
  info: LicenseInfo
  productCode: string
  appVersion?: string
  osType?: OsType
  expiresAt: DateInput
  issuedAt?: DateInput
}

/** Options de génération : la clé privée ne doit jamais être embarquée côté client. */
export interface CreateLicenseOptions {
  privateKey: LicenseKeyInput
}

/** Données attendues lors de la validation d'une licence. */
export interface ValidateLicenseOptions {
  publicKey: LicenseKeyInput
  info: LicenseInfo
  productCode: string
  appVersion?: string
  osType?: OsType
  now?: DateInput
}

/** Payload signé et validé d'une licence. */
export interface LicensePayload {
  version: 1
  id: string
  productCode: string
  appVersion: string
  osType: OsType | null
  subject: string
  issuedAt: string
  expiresAt: string
}

/** Résultat renvoyé par `validateLicense`. */
export type ValidatedLicense = LicensePayload

/** Paire de clés Ed25519 encodée en PEM. */
export interface LicenseKeyPair {
  publicKey: string
  privateKey: string
}
