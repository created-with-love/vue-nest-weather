import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { placesApi } from '@/api/endpoints'
import type { Place, SavedPlace } from '@/api/types'
import { placeKey } from '@/lib/place'
import { readJson, writeJson } from '@/lib/storage'
import { useAuthStore } from './auth'

const GUEST_RECENT_KEY = 'weather.recent'
const MAX_RECENT = 8

/**
 * Улюблені — лише для користувачів (зберігаються на бекенді).
 * Нещодавні — у гостя в localStorage, у користувача на бекенді.
 */
export const usePlacesStore = defineStore('places', () => {
  const auth = useAuthStore()
  const favorites = ref<SavedPlace[]>([])
  const recent = ref<Place[]>([])
  const loading = ref(false)

  const favoriteKeys = computed(() => new Map(favorites.value.map((f) => [placeKey(f), f.id])))
  const isFavorite = (p: Place) => favoriteKeys.value.has(placeKey(p))

  async function load() {
    if (!auth.isLoggedIn) {
      favorites.value = []
      recent.value = readJson<Place[]>(GUEST_RECENT_KEY, [])
      return
    }
    loading.value = true
    try {
      ;[favorites.value, recent.value] = await Promise.all([
        placesApi.favorites(),
        placesApi.recent(),
      ])
    } finally {
      loading.value = false
    }
  }

  // Перезавантажуємо при вході/виході.
  watch(
    () => auth.user?.id,
    () => void load().catch(() => {}),
  )

  async function toggleFavorite(p: Place) {
    const id = favoriteKeys.value.get(placeKey(p))
    if (id) {
      const before = favorites.value
      favorites.value = favorites.value.filter((f) => f.id !== id) // оптимістично
      try {
        await placesApi.removeFavorite(id)
      } catch (err) {
        favorites.value = before
        throw err
      }
    } else {
      favorites.value = [...favorites.value, await placesApi.addFavorite(p)]
    }
  }

  async function addRecent(p: Place) {
    const key = placeKey(p)
    recent.value = [p, ...recent.value.filter((r) => placeKey(r) !== key)].slice(0, MAX_RECENT)
    if (auth.isLoggedIn) await placesApi.touchRecent(p)
    else writeJson(GUEST_RECENT_KEY, recent.value)
  }

  async function clearRecent() {
    recent.value = []
    if (auth.isLoggedIn) await placesApi.clearRecent()
    else writeJson(GUEST_RECENT_KEY, [])
  }

  return { favorites, recent, loading, isFavorite, load, toggleFavorite, addRecent, clearRecent }
})
