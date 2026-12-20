import type { BracketResponse, DayResponse, LiveResponse, PlayersResponse } from '../../shared/api';
import * as mock from './mock';
import { wmDays } from './dates';
import { fetchWikitext } from './wiki/source';
import { parseTournament, type Tournament } from './wiki/parse';
import { days, toBracket, toDay, toLive } from './wiki/derive';

export interface Api {
  getDays(): Promise<string[]>;
  getDay(date: string): Promise<DayResponse>;
  getLive(): Promise<LiveResponse>;
  getPlayers(): Promise<PlayersResponse>;
  getBracket(): Promise<BracketResponse>;
}

export type DataMode = 'mock' | 'wikipedia';

const CACHE_MS = 120_000;

/** mode 'wikipedia': ein gemeinsamer Abruf für alle Reiter, höchstens alle 2 Minuten. */
export function createApi(mode: DataMode, now: () => number = Date.now): Api {
  if (mode === 'mock') {
    return {
      getDays: async () => wmDays(),
      getDay: async (date) => mock.day(date),
      getLive: async () => mock.live(),
      getPlayers: async () => mock.players(),
      getBracket: async () => mock.bracket(),
    };
  }

  let cache: { at: number; data: Promise<{ t: Tournament; revision: number }> } | null = null;
  const load = () => {
    if (cache && now() - cache.at < CACHE_MS) return cache.data;
    const data = fetchWikitext().then(({ text, revision }) => ({ t: parseTournament(text), revision }));
    const entry = { at: now(), data };
    cache = entry;
    data.catch(() => { if (cache === entry) cache = null; });
    return data;
  };

  return {
    getDays: async () => days((await load()).t),
    getDay: async (date) => { const { t, revision } = await load(); return toDay(t, date, revision, now()); },
    getLive: async () => { const { t, revision } = await load(); return toLive(t, now(), revision); },
    getPlayers: async () => { const { t, revision } = await load(); return { players: t.players, updatedAt: revision }; },
    getBracket: async () => { const { t, revision } = await load(); return toBracket(t, now(), revision); },
  };
}

export const api = createApi(import.meta.env.VITE_DATA === 'mock' ? 'mock' : 'wikipedia');
