import { onScopeDispose, ref, watch, type Ref } from 'vue'
import { weatherApi } from '@/api/endpoints'
import { isAbortError } from '@/api/client'
import type { SearchResult } from '@/api/types'

/**
 * Автодоповнення міст: debounce, скасування застарілих запитів (AbortController)
 * і мінімальна довжина запиту — менше навантаження на API і жодних race conditions.
 */
export function useCitySearch(query: Ref<string>, { delay = 300, minLength = 2 } = {}) {
  const results = ref<SearchResult[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined

  watch(query, (value, _old, onCleanup) => {
    const q = value.trim()
    clearTimeout(timer)
    controller?.abort()
    error.value = null

    if (q.length < minLength) {
      results.value = []
      loading.value = false
      return
    }

    loading.value = true
    timer = setTimeout(async () => {
      controller = new AbortController()
      try {
        results.value = await weatherApi.search(q, searchLanguage(q), controller.signal)
      } catch (err) {
        if (isAbortError(err)) return
        results.value = []
        error.value = (err as Error).message
      }
      loading.value = false
    }, delay)

    onCleanup(() => clearTimeout(timer))
  })

  onScopeDispose(() => controller?.abort())

  return { results, loading, error }
}

/** Кирилиця → шукаємо українською, щоб «Львів» знаходився і показувався рідною мовою. */
export function searchLanguage(q: string) {
  return /[а-яіїєґ]/i.test(q) ? 'uk' : 'en'
}
