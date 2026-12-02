import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '../auth'
import { usePlacesStore } from '../places'

const place = (name: string, lat: number) => ({ name, latitude: lat, longitude: lat })

describe('places store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.unstubAllGlobals()
  })

  it('keeps guest history in localStorage, newest first, without duplicates', async () => {
    const store = usePlacesStore()
    for (let i = 0; i < 10; i++) await store.addRecent(place(`City ${i}`, i))
    await store.addRecent(place('City 3 again', 3.00001))

    expect(store.recent).toHaveLength(8)
    expect(store.recent[0]!.name).toBe('City 3 again')
    expect(store.recent.filter((p) => p.latitude === 3)).toHaveLength(0)
    expect(JSON.parse(localStorage.getItem('weather.recent')!)).toHaveLength(8)

    await store.clearRecent()
    expect(JSON.parse(localStorage.getItem('weather.recent')!)).toEqual([])
  })

  it('rolls back an optimistic favorite removal when the API fails', async () => {
    const auth = useAuthStore()
    auth.user = { id: 'u1', email: 'a@b.c', units: 'metric' }
    const store = usePlacesStore()
    store.favorites = [{ id: 'f1', ...place('Kyiv', 50.45) }]

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ message: 'Server error' }, { status: 500 })),
    )
    const removal = store.toggleFavorite(place('Kyiv', 50.45))
    expect(store.favorites).toEqual([]) // оптимістично прибрали
    await expect(removal).rejects.toThrow('Server error')
    expect(store.favorites).toHaveLength(1) // повернули
    expect(store.isFavorite(place('Kyiv', 50.45))).toBe(true)
  })
})
