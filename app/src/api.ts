import type { BracketResponse, DayResponse, LiveResponse, OddsResponse, PlayersResponse } from '../../shared/api';
import * as mock from './mock';

export interface Api {
  getDay(date: string): Promise<DayResponse>;
  getLive(): Promise<LiveResponse>;
  getPlayers(): Promise<PlayersResponse>;
  getBracket(): Promise<BracketResponse>;
  getOdds(): Promise<OddsResponse>;
}

/** base = Worker-Adresse oder 'mock' für Beispieldaten ohne Netz. */
export function createApi(base: string): Api {
  if (base === 'mock') {
    return {
      getDay: async (date) => mock.day(date),
      getLive: async () => mock.live(),
      getPlayers: async () => mock.players(),
      getBracket: async () => mock.bracket(),
      getOdds: async () => mock.odds(),
    };
  }
  const get = async <T>(path: string): Promise<T> => {
    const res = await fetch(`${base.replace(/\/$/, '')}${path}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  };
  return {
    getDay: (date) => get(`/api/day?date=${encodeURIComponent(date)}`),
    getLive: () => get('/api/live'),
    getPlayers: () => get('/api/players'),
    getBracket: () => get('/api/bracket'),
    getOdds: () => get('/api/odds'),
  };
}

export const api = createApi(import.meta.env.VITE_API_BASE ?? 'mock');
