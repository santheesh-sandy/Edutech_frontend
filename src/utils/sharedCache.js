// One promise per key, shared by every component that needs it, so it can be given to React's use().
const cache = new Map(); // key → { promise, failed, doneAt }

export function share(key, load, keepMs) {
  const known = cache.get(key);
  if (known && !(known.doneAt && Date.now() - known.doneAt > keepMs)) return known.promise;
  const entry = { doneAt: 0, failed: false };
  entry.promise = load().then(
    (data) => {
      entry.doneAt = Date.now();
      return data;
    },
    (error) => {
      entry.doneAt = Date.now();
      entry.failed = true; // kept until clearFailedRequests(), otherwise React would ask again and again
      throw error;
    }
  );
  cache.set(key, entry);
  return entry.promise;
}

// "Try again", or opening another page
export function clearFailedRequests() {
  for (const [key, entry] of cache) if (entry.failed) cache.delete(key);
}
