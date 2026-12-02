import { onScopeDispose, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { weatherApi } from '@/api/endpoints'
import { isAbortError } from '@/api/client'
import type { WeatherReport } from '@/api/types'

type Coords = { latitude: number; longitude: number } | null

/** Прогноз для координат; перезапитує при їх зміні та скасовує попередній запит. */
export function useWeather(coords: MaybeRefOrGetter<Coords>) {
  const data = ref<WeatherReport | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let controller: AbortController | undefined

  async function load() {
    const c = toValue(coords)
    controller?.abort()
    if (!c) return
    controller = new AbortController()
    loading.value = true
    error.value = null
    try {
      data.value = await weatherApi.report(c.latitude, c.longitude, controller.signal)
      loading.value = false
    } catch (err) {
      if (isAbortError(err)) return
      error.value = (err as Error).message
      loading.value = false
    }
  }

  watch(
    () => {
      const c = toValue(coords)
      return c ? `${c.latitude},${c.longitude}` : null
    },
    () => {
      data.value = null
      void load()
    },
    { immediate: true },
  )

  onScopeDispose(() => controller?.abort())

  return { data, loading, error, refresh: load }
}
