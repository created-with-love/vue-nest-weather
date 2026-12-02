import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { searchLanguage, useCitySearch } from '../useCitySearch'

const kyiv = { id: 1, name: 'Kyiv', latitude: 50.45, longitude: 30.52, population: 1 }

describe('useCitySearch', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.useFakeTimers()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function setup() {
    const scope = effectScope()
    const query = ref('')
    const api = scope.run(() => useCitySearch(query, { delay: 300 }))!
    return { query, ...api, stop: () => scope.stop() }
  }

  it('debounces typing into a single request', async () => {
    fetchMock.mockResolvedValue(Response.json([kyiv]))
    const { query, results, loading, stop } = setup()

    for (const q of ['Ky', 'Kyi', 'Kyiv']) {
      query.value = q
      await nextTick()
      vi.advanceTimersByTime(100)
    }
    expect(fetchMock).not.toHaveBeenCalled()
    expect(loading.value).toBe(true)

    await vi.advanceTimersByTimeAsync(300)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]![0])).toBe('/api/places/search?q=Kyiv&lang=en')
    expect(results.value).toEqual([kyiv])
    expect(loading.value).toBe(false)
    stop()
  })

  it('does not search for short queries and clears results', async () => {
    const { query, results, stop } = setup()
    results.value = [kyiv]
    query.value = 'K'
    await nextTick()
    await vi.advanceTimersByTimeAsync(500)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(results.value).toEqual([])
    stop()
  })

  it('aborts a stale request when the query changes', async () => {
    const signals: AbortSignal[] = []
    fetchMock.mockImplementation((_url, init) => {
      signals.push(init!.signal!)
      return new Promise(() => {}) // ніколи не резолвиться
    })
    const { query, stop } = setup()
    query.value = 'Lon'
    await nextTick()
    await vi.advanceTimersByTimeAsync(300)
    query.value = 'London'
    await nextTick()
    expect(signals[0]!.aborted).toBe(true)
    stop()
  })

  it('exposes API errors', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ message: 'Weather provider is unavailable' }, { status: 502 }),
    )
    const { query, error, results, stop } = setup()
    query.value = 'Paris'
    await nextTick()
    await vi.advanceTimersByTimeAsync(300)
    expect(error.value).toBe('Weather provider is unavailable')
    expect(results.value).toEqual([])
    stop()
  })

  it('searches in Ukrainian for Cyrillic input', () => {
    expect(searchLanguage('Львів')).toBe('uk')
    expect(searchLanguage('Lviv')).toBe('en')
  })
})
