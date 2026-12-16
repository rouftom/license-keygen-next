import { describe, expect, test } from 'bun:test'

import { createLicense, validateLicense } from '../index'
import type { LicenseData } from '../types'

const userInfo = {
  name: '3MLogics',
  country: 'Cameroon',
  town: 'Douala',
  zip: '8388',
  address: 'Akwa'
}

const baseData: LicenseData = {
  info: userInfo,
  prodCode: 'LEN100120',
  appVersion: '1.5',
  osType: 'IOS8'
}

describe('licence', () => {
  test('createLicense puis validateLicense', () => {
    const license = createLicense({
      ...baseData,
      validity: '2028-01-01'
    })

    expect(typeof license).toBe('object')
    expect(license).toMatchObject({ message: 'ok', errorCode: 0 })
    expect(typeof license.license).toBe('string')
    expect(license.license.length).toBeGreaterThan(0)

    const validity = validateLicense(baseData, license.license)

    expect(typeof validity).toBe('object')
    expect(validity).toMatchObject({ message: 'ok', errorCode: 0 })
  })

  test('validateLicense lève une erreur sur une licence absente ou altérée', () => {
    // Comportement actuel de la 0.2.x : erreur levée, pas d'objet de retour.
    expect(() => validateLicense(baseData, '')).toThrow()
    expect(() => validateLicense(baseData, 'not-a-license')).toThrow()
  })
})
