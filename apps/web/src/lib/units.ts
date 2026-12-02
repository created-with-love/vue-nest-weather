import type { Units } from '@/api/types'

/** Бекенд завжди віддає метрику; конвертуємо лише для відображення. */
export const toFahrenheit = (c: number) => (c * 9) / 5 + 32
export const kmhToMph = (kmh: number) => kmh / 1.609344
export const mmToInches = (mm: number) => mm / 25.4
export const hpaToInHg = (hpa: number) => hpa * 0.02953

/** Без «-0°»: -0.3 → 0°. */
const roundSigned = (v: number) => Math.round(v) || 0

export function formatTemp(c: number, units: Units, withUnit = false) {
  const value = roundSigned(units === 'imperial' ? toFahrenheit(c) : c)
  return `${value}°${withUnit ? (units === 'imperial' ? 'F' : 'C') : ''}`
}

export function formatWind(kmh: number, units: Units) {
  return units === 'imperial' ? `${Math.round(kmhToMph(kmh))} mph` : `${Math.round(kmh)} km/h`
}

export function formatPrecip(mm: number, units: Units) {
  return units === 'imperial' ? `${mmToInches(mm).toFixed(2)} in` : `${mm.toFixed(1)} mm`
}

export function formatPressure(hpa: number, units: Units) {
  return units === 'imperial' ? `${hpaToInHg(hpa).toFixed(2)} inHg` : `${Math.round(hpa)} hPa`
}

const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const

/** 0° → N, 225° → SW. */
export function compassDirection(deg: number) {
  const index = Math.round((((deg % 360) + 360) % 360) / 45) % 8
  return DIRECTIONS[index]!
}
