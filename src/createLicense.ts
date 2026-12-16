import License from './License'
import errors from './errors'
import type { CreatedLicense, LicenseData } from './types'

/**
 * @param licenseData User data
 * @returns {object} generated serial
 */
export default function createLicense(
  licenseData: LicenseData = {}
): CreatedLicense {
  const license = new License(licenseData)
  return { ...errors(), license: license.getSerial() }
}
