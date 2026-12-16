import md5 from 'md5'
import moment from 'moment'

import crypt from './encrypt-decrypt'
import errors from './errors'
import os from './supported'
import type { OsDefinition } from './supported'
import type { LicenseData, LicenseInfo } from './types'

/**
 * @class License
 */
export default class License {
  _info: LicenseInfo
  _prodCode: string
  _appVersion: string
  _osType: OsDefinition | undefined
  id: string | null
  serial: string | null
  _validity: string

  /**
   * @param info User details
   * @param prodCode Product code
   * @param appVersion Application version
   * @param osType Operating System type
   */
  constructor({
    info,
    prodCode,
    appVersion = '1.0',
    osType,
    validity
  }: LicenseData = {}) {
    if (!info || typeof info !== 'object') {
      throw errors('WINFO_MISSING')
    }

    if (!prodCode) {
      throw errors('WPRODCODE_MISSING')
    }

    if (!validity || !moment(validity).isValid()) {
      throw errors('VALIDITY_MISSING')
    }

    if (moment(moment.now()).isAfter(validity)) {
      throw errors('EXPIRED_LICENSE')
    }

    // setters
    this._info = info
    this._prodCode = prodCode
    this._appVersion = appVersion
    this._osType = os[osType ?? '']
    this.id = null
    this.serial = null
    this._validity = validity.replace(/\/|-/gim, '')
    this.updateSerial()
  }

  /**
   * @param info User details
   */
  set info(info: LicenseInfo | undefined) {
    if (info) {
      this._info = info
      this.updateSerial()
    }
  }

  /**
   * @param prodCode Product code
   */
  set prodCode(prodCode: string | undefined) {
    if (prodCode) {
      this._prodCode = prodCode
      this.updateSerial()
    }
  }

  /**
   * @param appVersion Application version
   */
  set appVersion(appVersion: string | undefined) {
    if (appVersion) {
      this._appVersion = appVersion
      this.updateSerial()
    }
  }

  /**
   * @param osType Operating System type
   */
  set osType(osType: string | undefined) {
    if (osType) {
      // Comportement historique : le setter stocke la valeur brute.
      this._osType = osType as unknown as OsDefinition
      this.updateSerial()
    }
  }

  /**
   * @param validity License validity
   */
  set validity(validity: string) {
    if (!moment(validity).isValid()) {
      throw errors('VALIDITY_MISSING')
    }

    if (moment(moment.now()).isAfter(validity)) {
      throw errors('EXPIRED_LICENSE')
    }

    this._validity = validity
    this.updateSerial()
  }

  /**
   * update serial number
   */
  updateSerial() {
    const infoData =
      (this._info.name as string) +
      (this._info.country as string) +
      (this._info.town as string) +
      (this._info.poBox as string) +
      (this._info.address as string)

    this.id = generateHash(
      infoData,
      this._prodCode,
      this._appVersion,
      this._osType
    )

    this.serial = createSerial(this.id, this._validity, this._info.secret)
  }

  /**
   * @returns {string} returns serial generated serial number
   */
  getSerial(): string {
    if (this.serial === null) {
      throw errors('WLICENSE_FAILED')
    }
    return this.serial
  }
}

/**
 * @param id id
 * @returns returns generated serial
 */
const createSerial = (
  id: string,
  validity: string,
  secret: string | undefined
) => {
  return generateSerial(id, validity, secret)
}

/**
 * @param info User details
 * @param prodCode Product code
 * @param appVersion Application version
 * @param osType Operating System type
 * @returns returns generated serial
 */
const generateHash = (
  info: string,
  prodCode: string,
  appVersion: string,
  osType: OsDefinition | undefined
) => {
  const userInfo = info.split('')
  const str = userInfo.join()
  const reg = new RegExp('[^0-9a-zA-Z]+', 'g')
  const infoClean = str.replace(reg, '').toUpperCase()

  const regVr = new RegExp('\\.+', 'g')
  const appVr = appVersion.replace(regVr, '')

  const uniqueOSID = generateOSHash(osType)

  const userInfoStr = infoClean + prodCode + appVr + uniqueOSID
  return md5(userInfoStr).toUpperCase()
}

/**
 * create encrypted string
 * @param id id
 * @returns return chunk serial
 */
const generateSerial = (
  id: string,
  validity: string,
  _secret?: string
) => {
  if (!validity) {
    throw errors('VALIDITY_MISSING')
  }

  const regKey = crypt.encryptString(id).toString()
  return chunkString(regKey, 4, validity)
}

/**
 * @param str string value
 * @param length length to chunck
 * @returns {string} chunk serial
 */
const chunkString = (str: string, length: number, validity: string) => {
  const regEx = new RegExp('.{1,' + length + '}', 'g')
  let newStr: string[] = str.match(regEx) ?? []
  const validityStr = validity.replace(/-/gim, '')

  // trim extra
  if (newStr.length > 4) {
    newStr = [
      newStr[0],
      newStr[1],
      generateString(length + 2),
      newStr[2],
      newStr[3]
    ]
  }

  // validity mixing string
  newStr[0] = newStr[0] + validityStr[0] + validityStr[4]

  newStr[1] = validityStr[1] + newStr[1] + validityStr[5]

  newStr[3] = validityStr[2] + validityStr[6] + newStr[3]

  newStr[4] = newStr[4] + validityStr[3] + validityStr[7]

  return newStr.join('-').toUpperCase()
}

/**
 * Create merge system params
 * @param osType Operating System type
 * @returns {string} returns merged string
 */
const generateOSHash = (osType: OsDefinition | undefined) => {
  let osHash = ''
  if (osType) {
    const strObj = osType.os + osType.type + osType.version
    osHash = strObj.replace('.', '').replace('-', '').toUpperCase()
  }
  return osHash
}

/**
 * Generate random string based on specified length
 * @param length String length
 * @returns {string} returns random string with the specified length
 */
const generateString = (length: number) => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

  let result = ''
  const charactersLength = characters.length

  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength))
  }

  return result
}
