import { describe, expect, it } from 'vitest'
import {
  getNfcSupportInfo,
  mapNfcError,
  normalizeCardId,
  parseEmployeeFromTexts,
} from './nfc'

describe('NFC employee parsing', () => {
  it('reads labeled name and employee number from NDEF text', () => {
    const result = parseEmployeeFromTexts([
      'Full Name: Ana Reyes',
      'Employee Number: EMP-7788',
    ])

    expect(result.complete).toBe(true)
    expect(result.fullName).toBe('Ana Reyes')
    expect(result.employeeNumber).toBe('EMP-7788')
  })

  it('reads JSON employee payloads', () => {
    const result = parseEmployeeFromTexts([
      '{"fullName":"Ana Reyes","employeeNumber":"EMP-7788"}',
    ])

    expect(result.complete).toBe(true)
    expect(result.fullName).toBe('Ana Reyes')
    expect(result.employeeNumber).toBe('EMP-7788')
  })

  it('does not treat a serial-only card as a successful employee read', () => {
    const result = parseEmployeeFromTexts([], '04-A1-B2-C3')

    expect(result.complete).toBe(false)
    expect(result.fullName).toBeNull()
    expect(result.employeeNumber).toBeNull()
    expect(result.serialNumber).toBe('04-A1-B2-C3')
  })
})

describe('card ID normalization', () => {
  it('treats colon-separated and plain card IDs as the same value', () => {
    expect(normalizeCardId('04:A1:B2:C3')).toBe('04a1b2c3')
    expect(normalizeCardId('04a1b2c3')).toBe('04a1b2c3')
  })
})

describe('NFC compatibility handling', () => {
  it('reports when Web NFC is unavailable', () => {
    const support = getNfcSupportInfo()
    expect(support.supported).toBe(false)
    expect(support.reason).toMatch(/Web NFC|HTTPS|browser/i)
  })

  it('maps permission and hardware errors to readable messages', () => {
    expect(mapNfcError(new DOMException('denied', 'NotAllowedError'))).toMatch(
      /permission was denied/i,
    )
    expect(mapNfcError(new DOMException('off', 'NotReadableError'))).toMatch(
      /NFC is disabled/i,
    )
    expect(mapNfcError(new DOMException('missing', 'NotSupportedError'))).toMatch(
      /not supported/i,
    )
  })
})
