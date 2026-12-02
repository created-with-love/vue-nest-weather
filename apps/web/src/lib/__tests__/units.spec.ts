import { describe, expect, it } from 'vitest'
import { compassDirection, formatPrecip, formatPressure, formatTemp, formatWind } from '../units'

describe('units', () => {
  it('formats temperature in both systems without "-0"', () => {
    expect(formatTemp(21.6, 'metric')).toBe('22°')
    expect(formatTemp(0, 'imperial', true)).toBe('32°F')
    expect(formatTemp(-0.3, 'metric', true)).toBe('0°C')
  })

  it('converts wind, precipitation and pressure', () => {
    expect(formatWind(16.09, 'imperial')).toBe('10 mph')
    expect(formatWind(12.4, 'metric')).toBe('12 km/h')
    expect(formatPrecip(25.4, 'imperial')).toBe('1.00 in')
    expect(formatPressure(1013.25, 'imperial')).toBe('29.92 inHg')
    expect(formatPressure(1013.25, 'metric')).toBe('1013 hPa')
  })

  it.each([
    [0, 'N'],
    [44, 'NE'],
    [225, 'SW'],
    [359, 'N'],
    [-90, 'W'],
  ])('maps %i° to %s', (deg, dir) => {
    expect(compassDirection(deg)).toBe(dir)
  })
})
