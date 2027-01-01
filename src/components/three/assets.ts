/** Tracks async assets (map data etc.) so the loader's warm-up waits for every world to be complete. */
const pending = new Set<Promise<unknown>>();
let waiters: (() => void)[] = [];

export const assets = {
  track<T>(p: Promise<T>): Promise<T> {
    pending.add(p);
    const done = () => { pending.delete(p); if (!pending.size) { const w = waiters; waiters = []; w.forEach((f) => f()); } };
    p.then(done, done);
    return p;
  },
  ready(): Promise<void> {
    return pending.size ? new Promise((res) => waiters.push(res)) : Promise.resolve();
  },
};

/** Cached JSON fetch, tracked for the warm-up. */
const cache = new Map<string, Promise<unknown>>();
export function loadJSON<T>(url: string): Promise<T> {
  if (!cache.has(url)) cache.set(url, assets.track(fetch(url).then((r) => r.json())));
  return cache.get(url) as Promise<T>;
}
