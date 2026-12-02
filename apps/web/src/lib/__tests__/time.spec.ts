import { describe, expect, it } from 'vitest'
import { dayLabel, daylight, hourLabel } from '../time'

describe('time', () => {
  it('reads wall-clock time without timezone conversion', () => {
    expect(hourLabel('2026-12-02T07:00')).toBe('07:00')
  })

  it('labels days relative to the city date', () => {
    expect(dayLabel('2026-12-02', '2026-12-02')).toBe('Today')
    expect(dayLabel('2026-12-03', '2026-12-02')).toBe('Tomorrow')
    expect(dayLabel('2026-12-04', '2026-12-02')).toBe('Fri')
    expect(dayLabel('2027-01-01', '2026-12-31')).toBe('Tomorrow')
  })

  it('computes daylight length', () => {
    expect(daylight('2026-12-02T07:37', '2026-12-02T15:53')).toBe('8h 16m')
  })
})
