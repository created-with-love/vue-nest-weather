import type { Place } from '@/api/types'
import type { RouteLocationRaw } from 'vue-router'

/** Округлення як на бекенді (4 знаки ≈ 11 м) — однакове місто має однаковий ключ. */
export const roundCoord = (v: number) => Math.round(v * 1e4) / 1e4
export const placeKey = (p: Pick<Place, 'latitude' | 'longitude'>) =>
  `${roundCoord(p.latitude)},${roundCoord(p.longitude)}`

export function placeSubtitle(p: Place) {
  return [p.admin1, p.country].filter((s) => s && s !== p.name).join(', ')
}

/** Місто кодується в query — сторінку можна відкрити за посиланням або оновити. */
export function placeRoute(p: Place): RouteLocationRaw {
  const query: Record<string, string> = {
    lat: String(roundCoord(p.latitude)),
    lon: String(roundCoord(p.longitude)),
    name: p.name,
  }
  if (p.admin1) query.region = p.admin1
  if (p.country) query.country = p.country
  if (p.countryCode) query.cc = p.countryCode
  return { name: 'weather', query }
}

export function placeFromQuery(q: Record<string, unknown>): Place | null {
  const str = (v: unknown) => (typeof v === 'string' && v ? v : null)
  const lat = Number(q.lat)
  const lon = Number(q.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return null
  if (q.lat === '' || q.lon === '' || q.lat == null || q.lon == null) return null
  return {
    name: str(q.name) ?? `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    admin1: str(q.region),
    country: str(q.country),
    countryCode: str(q.cc),
    latitude: lat,
    longitude: lon,
  }
}

/** 🇺🇦 із "UA". */
export function flag(countryCode?: string | null) {
  if (!countryCode || !/^[a-z]{2}$/i.test(countryCode)) return ''
  return String.fromCodePoint(
    ...[...countryCode.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  )
}
