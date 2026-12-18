import type { NfcEmployeeParseResult, NfcSupportInfo } from '../types'

const NAME_LABEL =
  /(?:full\s*name|employee\s*name|emp(?:loyee)?\s*name|^name)\s*[:=-]\s*(.+)$/i
const NUMBER_LABEL =
  /(?:employee\s*(?:number|no\.?|id)|emp(?:loyee)?\s*(?:no\.?|num(?:ber)?|id)|id\s*(?:number|no\.?)|^id)\s*[:=-]\s*([A-Za-z0-9][A-Za-z0-9._/-]*)$/i
const EMPLOYEE_NUMBER_VALUE = /^[A-Za-z0-9][A-Za-z0-9._/-]{1,31}$/
const PERSON_NAME_VALUE = /^[A-Za-z][A-Za-z .,'-]{1,78}$/

export function normalizeCardId(value: string): string {
  return value.replace(/[^a-fA-F0-9]/g, '').toLowerCase()
}

export function getNfcSupportInfo(): NfcSupportInfo {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      secureContext: false,
      reason: 'NFC scanning is only available in a browser.',
    }
  }

  const secureContext = window.isSecureContext
  if (!secureContext) {
    return {
      supported: false,
      secureContext: false,
      reason: 'NFC scanning requires HTTPS or localhost.',
    }
  }

  if (!('NDEFReader' in window)) {
    return {
      supported: false,
      secureContext: true,
      reason:
        'This browser does not support Web NFC. Use Chrome on an NFC-enabled Android phone.',
    }
  }

  return {
    supported: true,
    secureContext: true,
    reason: null,
  }
}

export function mapNfcError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
        return 'NFC permission was denied. Allow NFC access in the browser and try again.'
      case 'NotSupportedError':
        return 'NFC is not supported on this device or browser.'
      case 'NotReadableError':
        return 'NFC is disabled or unavailable. Turn on NFC in your phone settings and try again.'
      case 'AbortError':
        return 'NFC scanning was stopped.'
      case 'NetworkError':
        return 'The NFC card could not be read. Hold the card steady and try again.'
      case 'InvalidStateError':
        return 'NFC scanning could not start because another scan is already active.'
      default:
        return error.message || 'NFC scanning failed.'
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'NFC scanning failed.'
}

export function decodeNdefRecord(record: NDEFRecord): string | null {
  if (!record.data) {
    return record.recordType === 'empty' ? '' : null
  }

  try {
    if (record.recordType === 'text') {
      return decodeTextRecord(record)
    }

    if (record.recordType === 'url' || record.recordType === 'absolute-url') {
      return new TextDecoder().decode(record.data).trim()
    }

    if (
      record.recordType === 'mime' &&
      record.mediaType?.startsWith('text/')
    ) {
      return new TextDecoder().decode(record.data).trim()
    }

    if (
      record.recordType === 'unknown' ||
      record.recordType === 'mime' ||
      !record.recordType
    ) {
      const decoded = new TextDecoder('utf-8', { fatal: false })
        .decode(record.data)
        .replaceAll('\0', '')
        .trim()
      return decoded || null
    }

    return new TextDecoder().decode(record.data).trim() || null
  } catch {
    return null
  }
}

export function extractNdefTexts(message: NDEFMessage): string[] {
  return message.records
    .map((record) => decodeNdefRecord(record))
    .filter((text): text is string => Boolean(text && text.trim()))
    .map((text) => text.trim())
}

export function parseEmployeeFromTexts(
  texts: string[],
  serialNumber = '',
): NfcEmployeeParseResult {
  const rawTexts = texts.map((text) => text.trim()).filter(Boolean)
  let fullName: string | null = null
  let employeeNumber: string | null = null

  for (const text of rawTexts) {
    const jsonResult = parseJsonEmployee(text)
    if (jsonResult.fullName && !fullName) {
      fullName = jsonResult.fullName
    }
    if (jsonResult.employeeNumber && !employeeNumber) {
      employeeNumber = jsonResult.employeeNumber
    }
  }

  const lines = rawTexts.flatMap((text) =>
    text
      .split(/\r?\n|[|;]/)
      .map((line) => line.trim())
      .filter(Boolean),
  )

  for (const line of lines) {
    const nameMatch = line.match(NAME_LABEL)
    if (nameMatch?.[1] && !fullName) {
      fullName = cleanName(nameMatch[1])
    }

    const numberMatch = line.match(NUMBER_LABEL)
    if (numberMatch?.[1] && !employeeNumber) {
      employeeNumber = cleanNumber(numberMatch[1])
    }
  }

  if (!fullName || !employeeNumber) {
    const unlabeled = lines.filter(
      (line) => !NAME_LABEL.test(line) && !NUMBER_LABEL.test(line),
    )

    if (!employeeNumber) {
      const numberCandidate = unlabeled.find((line) =>
        EMPLOYEE_NUMBER_VALUE.test(line),
      )
      if (numberCandidate && !looksLikePersonName(numberCandidate)) {
        employeeNumber = cleanNumber(numberCandidate)
      } else if (unlabeled.length >= 2) {
        const last = unlabeled[unlabeled.length - 1]
        if (EMPLOYEE_NUMBER_VALUE.test(last)) {
          employeeNumber = cleanNumber(last)
        }
      }
    }

    if (!fullName) {
      const nameCandidate = unlabeled.find(
        (line) => looksLikePersonName(line) && line !== employeeNumber,
      )
      if (nameCandidate) {
        fullName = cleanName(nameCandidate)
      }
    }
  }

  if (employeeNumber && serialNumber) {
    const normalizedSerial = serialNumber.replace(/[^A-Za-z0-9]/g, '').toLowerCase()
    const normalizedNumber = employeeNumber.replace(/[^A-Za-z0-9]/g, '').toLowerCase()
    if (normalizedSerial && normalizedSerial === normalizedNumber) {
      employeeNumber = null
    }
  }

  return {
    fullName,
    employeeNumber,
    rawTexts,
    serialNumber,
    complete: Boolean(fullName && employeeNumber),
  }
}

function decodeTextRecord(record: NDEFRecord): string | null {
  if (!record.data) {
    return null
  }

  const encoding = record.encoding || 'utf-8'
  const decoded = new TextDecoder(encoding).decode(record.data).trim()
  const bytes = new Uint8Array(
    record.data.buffer,
    record.data.byteOffset,
    record.data.byteLength,
  )

  if (bytes.length < 3) {
    return decoded || null
  }

  const status = bytes[0]
  const languageLength = status & 0x3f
  const reservedBitsClear = (status & 0x40) === 0

  if (
    reservedBitsClear &&
    languageLength > 0 &&
    languageLength <= 8 &&
    bytes.length > languageLength + 1
  ) {
    const language = new TextDecoder().decode(bytes.slice(1, 1 + languageLength))
    if (/^[a-z]{2,3}(?:-[A-Za-z0-9]+)?$/.test(language)) {
      const payloadEncoding =
        record.encoding || ((status & 0x80) !== 0 ? 'utf-16' : 'utf-8')
      return new TextDecoder(payloadEncoding)
        .decode(bytes.slice(1 + languageLength))
        .trim()
    }
  }

  return decoded || null
}

function parseJsonEmployee(text: string): {
  fullName: string | null
  employeeNumber: string | null
} {
  if (!text.startsWith('{') || !text.endsWith('}')) {
    return { fullName: null, employeeNumber: null }
  }

  try {
    const parsed = JSON.parse(text) as Record<string, unknown>
    const fullName = firstString(parsed, [
      'fullName',
      'full_name',
      'name',
      'employeeName',
      'employee_name',
    ])
    const employeeNumber = firstString(parsed, [
      'employeeNumber',
      'employee_number',
      'employeeNo',
      'employee_no',
      'employeeId',
      'employee_id',
      'id',
      'empNo',
    ])

    return {
      fullName: fullName ? cleanName(fullName) : null,
      employeeNumber: employeeNumber ? cleanNumber(employeeNumber) : null,
    }
  } catch {
    return { fullName: null, employeeNumber: null }
  }
}

function firstString(
  source: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
    if (typeof value === 'number') {
      return String(value)
    }
  }

  return null
}

function looksLikePersonName(value: string): boolean {
  return PERSON_NAME_VALUE.test(value) && /[A-Za-z]/.test(value) && value.includes(' ')
}

function cleanName(value: string): string | null {
  const cleaned = value.replace(/\s+/g, ' ').trim()
  return cleaned.length >= 2 ? cleaned : null
}

function cleanNumber(value: string): string | null {
  const cleaned = value.trim()
  return EMPLOYEE_NUMBER_VALUE.test(cleaned) ? cleaned : null
}
