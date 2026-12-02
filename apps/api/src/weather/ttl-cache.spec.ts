import { TtlCache } from './ttl-cache.js';

describe('TtlCache', () => {
  let now = 0;
  const clock = () => now;
  beforeEach(() => (now = 1_000));

  it('caches values until ttl expires', async () => {
    const cache = new TtlCache<number>({ ttlMs: 100, now: clock });
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);

    expect(await cache.getOrLoad('k', load)).toEqual({ value: 1, hit: false });
    now += 99;
    expect(await cache.getOrLoad('k', load)).toEqual({ value: 1, hit: true });
    now += 2;
    expect(await cache.getOrLoad('k', load)).toEqual({ value: 2, hit: false });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent loads of the same key', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, now: clock });
    let resolve!: (v: string) => void;
    const load = vi.fn(() => new Promise<string>((r) => (resolve = r)));

    const a = cache.getOrLoad('k', load);
    const b = cache.getOrLoad('k', load);
    resolve('v');
    expect((await a).value).toBe('v');
    expect((await b).value).toBe('v');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('serves a stale value when the source fails within the stale window', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, staleMs: 50, now: clock });
    await cache.getOrLoad('k', async () => 'old');
    now += 120; // прострочено, але в межах stale
    const failing = () => Promise.reject(new Error('down'));
    expect(await cache.getOrLoad('k', failing)).toEqual({
      value: 'old',
      hit: true,
    });
    now += 100; // за межами stale
    await expect(cache.getOrLoad('k', failing)).rejects.toThrow('down');
  });

  it('does not cache failures', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, now: clock });
    await expect(
      cache.getOrLoad('k', () => Promise.reject(new Error('x'))),
    ).rejects.toThrow('x');
    expect(await cache.getOrLoad('k', async () => 'ok')).toEqual({
      value: 'ok',
      hit: false,
    });
  });

  it('evicts the least recently used entry', async () => {
    const cache = new TtlCache<number>({
      ttlMs: 1_000,
      maxEntries: 2,
      now: clock,
    });
    await cache.getOrLoad('a', async () => 1);
    await cache.getOrLoad('b', async () => 2);
    await cache.getOrLoad('a', async () => 0); // торкаємось a → b найстаріший
    await cache.getOrLoad('c', async () => 3);
    expect(cache.size).toBe(2);
    expect((await cache.getOrLoad('a', async () => -1)).hit).toBe(true);
    expect((await cache.getOrLoad('b', async () => 22)).hit).toBe(false);
  });
});
