import { CONFIG } from './config.js';

const lastHit = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const UA = process.env.USER_AGENT ||
  'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

// Pamięć stron w ramach jednego importu: obszary (np. Międzyrzec i Szóstka) korzystają z tych samych
// stron powiatu, więc pobieramy je tylko raz.
const pageCache = new Map();

/** fetch z limitem częstotliwości per host, ponowieniami i pamięcią stron. */
export async function politeFetch(url, opts = {}) {
  const key = `${opts.json ? 'j' : 'h'}:${url}`;
  if (!pageCache.has(key)) pageCache.set(key, rawFetch(url, opts).catch((e) => { pageCache.delete(key); throw e; }));
  return pageCache.get(key);
}

async function rawFetch(url, { json = false, retries = 2 } = {}) {
  const host = new URL(url).host;
  const wait = (lastHit.get(host) || 0) + CONFIG.minDelayMs - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(host, Date.now());

  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          'Accept-Language': 'pl-PL,pl;q=0.9',
          Accept: json ? 'application/json' : 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} dla ${url}`);
      return json ? await res.json() : await res.text();
    } catch (e) {
      if (attempt >= retries) throw e;
      await sleep(3000 * (attempt + 1));
    }
  }
}
