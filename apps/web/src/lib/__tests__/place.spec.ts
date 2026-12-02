import { describe, expect, it } from 'vitest'
import { describeWeather } from '../weather-codes'
import { flag, placeFromQuery, placeKey, placeRoute, placeSubtitle } from '../place'

describe('place helpers', () => {
  const kyiv = {
    name: 'Kyiv',
    admin1: 'Kyiv City',
    country: 'Ukraine',
    countryCode: 'UA',
    latitude: 50.454661,
    longitude: 30.5238,
  }

  it('round-trips a place through the route query', () => {
    const route = placeRoute(kyiv) as { query: Record<string, string> }
    expect(route.query).toEqual({
      lat: '50.4547',
      lon: '30.5238',
      name: 'Kyiv',
      region: 'Kyiv City',
      country: 'Ukraine',
      cc: 'UA',
    })
    expect(placeFromQuery(route.query)).toEqual({ ...kyiv, latitude: 50.4547 })
  })

  it('rejects broken coordinates', () => {
    expect(placeFromQuery({ lat: 'abc', lon: '1' })).toBeNull()
    expect(placeFromQuery({ lat: '91', lon: '1' })).toBeNull()
    expect(placeFromQuery({ lon: '1' })).toBeNull()
  })

  it('builds keys, subtitles and flags', () => {
    expect(placeKey({ latitude: 50.454661, longitude: 30.52381 })).toBe('50.4547,30.5238')
    expect(placeSubtitle(kyiv)).toBe('Kyiv City, Ukraine')
    expect(placeSubtitle({ ...kyiv, admin1: 'Kyiv' })).toBe('Ukraine')
    expect(flag('ua')).toBe('🇺🇦')
    expect(flag(null)).toBe('')
  })

  it('describes WMO codes with day/night icons and a fallback', () => {
    expect(describeWeather(0, true)).toMatchObject({
      label: 'Clear sky',
      icon: '☀️',
      mood: 'clear',
    })
    expect(describeWeather(0, false).icon).toBe('🌙')
    expect(describeWeather(1234).label).toBe('Unknown')
  })
})
