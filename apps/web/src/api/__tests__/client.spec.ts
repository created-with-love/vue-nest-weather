import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, slowRequests } from '../client'

describe('api client', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('flags requests slower than 4s (cold start) and clears the flag afterwards', async () => {
    let resolve!: (r: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise((r) => (resolve = r))),
    )
    const pending = api('/health')
    await vi.advanceTimersByTimeAsync(3_900)
    expect(slowRequests.value).toBe(0)
    await vi.advanceTimersByTimeAsync(200)
    expect(slowRequests.value).toBe(1)
    resolve(Response.json({ status: 'ok' }))
    await expect(pending).resolves.toEqual({ status: 'ok' })
    expect(slowRequests.value).toBe(0)
  })

  it('turns Nest validation errors into a readable ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json(
            { message: ['lat must not be greater than 90', 'lon must be a number'] },
            { status: 400 },
          ),
        ),
    )
    const err = await api('/weather').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({
      status: 400,
      message: 'lat must not be greater than 90. lon must be a number',
    })
  })

  it('reports network failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
    )
    await expect(api('/x')).rejects.toMatchObject({
      status: 0,
      message: 'Network error — check your connection',
    })
  })
})
