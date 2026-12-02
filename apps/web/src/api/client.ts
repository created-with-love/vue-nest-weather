export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

/** Тонка обгортка над fetch: same-origin `/api` (Vite proxy у dev, rewrite хостингу в проді), cookie-сесія. */
export async function api<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, 'Network error — check your connection')
  }

  if (res.status === 204) return undefined as T
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok)
    throw new ApiError(res.status, errorMessage(data) ?? `Request failed (${res.status})`)
  return data as T
}

/** Nest віддає `message` рядком або масивом рядків (помилки валідації). */
function errorMessage(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !('message' in data)) return null
  const { message } = data as { message: unknown }
  if (Array.isArray(message)) return message.join('. ')
  return typeof message === 'string' ? message : null
}

export const isAbortError = (err: unknown) =>
  err instanceof DOMException && err.name === 'AbortError'
