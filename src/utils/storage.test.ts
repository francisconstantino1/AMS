import { beforeEach, describe, expect, it } from 'vitest'
import {
  STORAGE_KEYS,
  clearHistory,
  loadHistory,
  loadProfile,
  loadStatus,
  saveHistory,
  saveProfile,
  saveStatus,
} from './storage'

describe('localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('defaults attendance status to OUT', () => {
    expect(loadStatus().value).toBe('OUT')
  })

  it('saves and restores the employee profile, status, and history', () => {
    expect(
      saveProfile({
        fullName: 'Maria Santos',
        employeeNumber: 'EMP-2048',
      }),
    ).toBe(true)
    expect(saveStatus('IN')).toBe(true)
    expect(
      saveHistory([
        {
          id: '1',
          employeeName: 'Maria Santos',
          employeeNumber: 'EMP-2048',
          attendanceType: 'IN',
          date: '2026-12-19',
          time: '08:01:02',
          timestamp: '2026-12-19T00:01:02.000Z',
        },
      ]),
    ).toBe(true)

    expect(loadProfile().value).toEqual({
      fullName: 'Maria Santos',
      employeeNumber: 'EMP-2048',
    })
    expect(loadStatus().value).toBe('IN')
    expect(loadHistory().value).toHaveLength(1)
    expect(window.localStorage.getItem(STORAGE_KEYS.profile)).toContain(
      'Maria Santos',
    )
  })

  it('clears attendance history without touching the saved profile', () => {
    saveProfile({ fullName: 'Maria Santos', employeeNumber: 'EMP-2048' })
    saveHistory([
      {
        id: '1',
        employeeName: 'Maria Santos',
        employeeNumber: 'EMP-2048',
        attendanceType: 'IN',
        date: '2026-12-19',
        time: '08:01:02',
        timestamp: '2026-12-19T00:01:02.000Z',
      },
    ])

    expect(clearHistory()).toBe(true)
    expect(loadHistory().value).toEqual([])
    expect(loadProfile().value?.employeeNumber).toBe('EMP-2048')
  })
})
