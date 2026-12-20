// Speicher je Worker-Instanz. Schützt Sofascore vor zu vielen Abrufen
// und liefert bei einem Quellenfehler den letzten bekannten Stand.
const store = new Map<string, { value: unknown; until: number }>();

export function clearCache(): void {
  store.clear();
}

export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.until > now) return hit.value as T;
  try {
    const value = await load();
    store.set(key, { value, until: now + ttlSeconds * 1000 });
    return value;
  } catch (e) {
    if (hit) return hit.value as T;
    throw e;
  }
}

export const TTL = { live: 10, day: 60, players: 300, bracket: 300, odds: 1800 } as const;
