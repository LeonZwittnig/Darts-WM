import { createContext, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { loadFavorites, saveFavorites } from './storage';

export interface Favorites { favs: Set<number>; toggle(id: number): void }

export const FavoritesContext = createContext<Favorites>({ favs: new Set(), toggle: () => {} });

export function FavoritesProvider(props: { children: ComponentChildren }) {
  const [favs, setFavs] = useState<Set<number>>(loadFavorites);
  const toggle = (id: number) => {
    setFavs((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id); else next.add(id);
      saveFavorites(next);
      return next;
    });
  };
  return <FavoritesContext.Provider value={{ favs, toggle }}>{props.children}</FavoritesContext.Provider>;
}
