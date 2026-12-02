interface Entry<T> {
  value: T;
  /** Час, до якого значення свіже. */
  expiresAt: number;
  /** Час, до якого значення ще можна віддати, якщо джерело недоступне. */
  staleUntil: number;
}

export interface TtlCacheOptions {
  ttlMs: number;
  /** Скільки після ttl ще тримати значення як запасне на випадок помилки джерела. */
  staleMs?: number;
  maxEntries?: number;
  now?: () => number;
}

/**
 * In-memory кеш з TTL, LRU-витісненням, дедуплікацією паралельних запитів
 * (один запит до джерела на ключ) і stale-if-error.
 */
export class TtlCache<T> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly ttlMs: number;
  private readonly staleMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(opts: TtlCacheOptions) {
    this.ttlMs = opts.ttlMs;
    this.staleMs = opts.staleMs ?? 0;
    this.maxEntries = opts.maxEntries ?? 500;
    this.now = opts.now ?? Date.now;
  }

  get size() {
    return this.entries.size;
  }

  /** Повертає `{ value, hit }`: hit — значення взято з кешу без звернення до джерела. */
  async getOrLoad(
    key: string,
    load: () => Promise<T>,
  ): Promise<{ value: T; hit: boolean }> {
    const entry = this.entries.get(key);
    const now = this.now();
    if (entry && entry.expiresAt > now) {
      // LRU: переставляємо ключ у кінець Map
      this.entries.delete(key);
      this.entries.set(key, entry);
      return { value: entry.value, hit: true };
    }

    let pending = this.inFlight.get(key);
    if (!pending) {
      pending = load()
        .then((value) => {
          this.set(key, value);
          return value;
        })
        .finally(() => this.inFlight.delete(key));
      this.inFlight.set(key, pending);
    }

    try {
      return { value: await pending, hit: false };
    } catch (err) {
      if (entry && entry.staleUntil > this.now())
        return { value: entry.value, hit: true };
      throw err;
    }
  }

  set(key: string, value: T) {
    const now = this.now();
    this.entries.delete(key);
    this.entries.set(key, {
      value,
      expiresAt: now + this.ttlMs,
      staleUntil: now + this.ttlMs + this.staleMs,
    });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value as string;
      this.entries.delete(oldest);
    }
  }
}
