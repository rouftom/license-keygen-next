import License from './License'
import errors from './errors'
import type { LicenseData, ValidatedLicense } from './types'

function removeByIndex(str: string, index: number) {
  return str.slice(0, index) + str.slice(index + 1)
}

/**
 * @param licenseData User data
 * @param serial serial to validate
 * @returns validated object
 */
export default function validateLicense(
  licenseData: LicenseData | undefined,
  serial: string
): ValidatedLicense {
  /* error if missing user info */
  if (!licenseData) throw errors('WINFO_MISSING')

  if (!serial || typeof serial !== 'string') {
    throw errors('WNOT_STRING')
  }

  // Validity date of the license
  let validity = ''
  // Splitted license parts
  const serialTab = serial.split('-')

  const extractedParts = Array.from(serialTab)
  extractedParts.splice(2, 1)
  const extractedSerial = extractedParts.join('-')

  if (serialTab.length !== 5) {
    throw errors('INVALID_LICENSE_LENGTH')
  }

  validity += serialTab[0].charAt(4)
  serialTab[0] = removeByIndex(serialTab[0], 4)
  validity += serialTab[1].charAt(0)
  serialTab[1] = removeByIndex(serialTab[1], 0)
  validity += serialTab[3].charAt(0)
  serialTab[2] = removeByIndex(serialTab[3], 0)
  validity += serialTab[4].charAt(4)
  serialTab[3] = removeByIndex(serialTab[4], 4)

  validity += '-'

  validity += serialTab[0].charAt(4)
  serialTab[0] = removeByIndex(serialTab[0], 4)
  validity += serialTab[1].charAt(4)
  serialTab[1] = removeByIndex(serialTab[1], 4)

  validity += '-'

  validity += serialTab[2].charAt(0)
  serialTab[2] = removeByIndex(serialTab[3], 0)
  validity += serialTab[4].charAt(5)
  serialTab[4] = removeByIndex(serialTab[4], 4)

  const license = new License({ ...licenseData, validity })

  const calculatedParts = (license.serial as string).split('-')
  calculatedParts.splice(2, 1)
  const calculedLicense = calculatedParts.join('-')

  if (calculedLicense === extractedSerial) {
    const errros = errors()
    const result = { ...errros, validity } as ValidatedLicense
    Object.assign(result, license)
    return result
  }

  throw errors('NOT_VALID')
}
