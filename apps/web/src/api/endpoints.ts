import { api } from './client'
import type { Place, SavedPlace, SearchResult, Units, User, WeatherReport } from './types'

const qs = (params: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()

export const weatherApi = {
  search: (q: string, lang: string, signal?: AbortSignal) =>
    api<SearchResult[]>(`/places/search?${qs({ q, lang })}`, { signal }),
  report: (lat: number, lon: number, signal?: AbortSignal) =>
    api<WeatherReport>(`/weather?${qs({ lat, lon })}`, { signal }),
}

export const authApi = {
  me: () => api<{ user: User | null }>('/auth/me'),
  login: (email: string, password: string) =>
    api<{ user: User }>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (email: string, password: string) =>
    api<{ user: User }>('/auth/register', { method: 'POST', body: { email, password } }),
  logout: () => api<{ ok: true }>('/auth/logout', { method: 'POST' }),
  settings: (units: Units) =>
    api<{ user: User }>('/auth/settings', { method: 'PATCH', body: { units } }),
}

/** Лише поля, які приймає бекенд (forbidNonWhitelisted). */
const placeBody = (p: Place): Place => ({
  name: p.name,
  admin1: p.admin1 ?? null,
  country: p.country ?? null,
  countryCode: p.countryCode ?? null,
  latitude: p.latitude,
  longitude: p.longitude,
  timezone: p.timezone ?? null,
})

export const placesApi = {
  favorites: () => api<SavedPlace[]>('/favorites'),
  addFavorite: (p: Place) => api<SavedPlace>('/favorites', { method: 'POST', body: placeBody(p) }),
  removeFavorite: (id: string) => api<void>(`/favorites/${id}`, { method: 'DELETE' }),
  recent: () => api<SavedPlace[]>('/recent'),
  touchRecent: (p: Place) => api<void>('/recent', { method: 'POST', body: placeBody(p) }),
  clearRecent: () => api<void>('/recent', { method: 'DELETE' }),
}
