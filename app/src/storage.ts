import { DEFAULT_SCHEME, isSchemeId, type SchemeId } from './theme';

const FAV_KEY = 'dwm.favorites';
const SCHEME_KEY = 'dwm.scheme';

export function loadFavorites(): Set<number> {
  try {
    const raw = JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((x): x is number => typeof x === 'number') : []);
  } catch {
    return new Set();
  }
}

export function saveFavorites(f: Set<number>): void {
  localStorage.setItem(FAV_KEY, JSON.stringify([...f]));
}

export function loadScheme(): SchemeId {
  const v = localStorage.getItem(SCHEME_KEY);
  return isSchemeId(v) ? v : DEFAULT_SCHEME;
}

export function saveScheme(id: SchemeId): void {
  localStorage.setItem(SCHEME_KEY, id);
}
