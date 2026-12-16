import createLicense from './createLicense'
import validateLicense from './validateLicense'

export { createLicense, validateLicense }
export type { ErrorName, LicenseError } from './errors'
export type { OsDefinition } from './supported'
export type {
  CreatedLicense,
  LicenseData,
  LicenseInfo,
  ValidatedLicense
} from './types'
