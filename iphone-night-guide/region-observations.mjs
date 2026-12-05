const cacheKey = 'steal-an-egg-observed-regions-pages-v1';
export const observationCacheMs = 5 * 60_000;

function readCache(now) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(cacheKey));
    const age = now - saved?.checkedAt;
    if (age >= 0 && age < observationCacheMs &&
        (saved.observations === null || Array.isArray(saved.observations))) return saved;
  } catch {
    // The guide can still run when browser storage is unavailable.
  }
  return null;
}

export async function fetchObservations() {
  const cached = readCache(Date.now());
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9_000);
  let observations = null;
  let observedAt = null;
  try {
    const response = await fetch('./observed-regions.json', { cache: 'no-cache', signal: controller.signal });
    if (response.ok) {
      const result = await response.json();
      if (Array.isArray(result.regions) && result.regions.every((key) => typeof key === 'string')) {
        observations = result.regions;
        if (typeof result.observedAt === 'string' && Number.isFinite(Date.parse(result.observedAt))) {
          observedAt = result.observedAt;
        }
      }
    }
  } catch {
    // An unavailable source is shown separately from a successful empty result.
  } finally {
    window.clearTimeout(timeout);
  }

  const result = { checkedAt: Date.now(), observations, observedAt };
  try {
    window.localStorage.setItem(cacheKey, JSON.stringify(result));
  } catch {
    // Keep the result in memory for the current page.
  }
  return result;
}
