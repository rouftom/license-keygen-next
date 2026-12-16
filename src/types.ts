import type { LicenseError } from './errors'

/** Informations utilisateur liées à la licence. */
export interface LicenseInfo {
  name?: string
  country?: string
  town?: string
  zip?: string
  poBox?: string
  address?: string
  secret?: string
  [key: string]: unknown
}

/** Données nécessaires à la création ou à la validation d'une licence. */
export interface LicenseData {
  info?: LicenseInfo
  prodCode?: string
  appVersion?: string
  osType?: string
  validity?: string
}

/** Résultat de `createLicense`. */
export interface CreatedLicense extends LicenseError {
  license: string
}

/** Résultat de `validateLicense`. */
export interface ValidatedLicense extends LicenseError {
  validity: string
  _info: LicenseInfo
  _prodCode: string
  _appVersion: string
  _osType: unknown
  id: string | null
  serial: string | null
  _validity: string
}
