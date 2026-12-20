// Gemeinsames Datenformat zwischen Worker und App.
export type MatchStatus = 'scheduled' | 'live' | 'finished';
export type RoundKey = 'r1' | 'r2' | 'r3' | 'af' | 'vf' | 'hf' | 'f';

export const ROUND_ORDER: RoundKey[] = ['r1', 'r2', 'r3', 'af', 'vf', 'hf', 'f'];
export const ROUND_LABELS: Record<RoundKey, string> = {
  r1: '1. Runde',
  r2: '2. Runde',
  r3: '3. Runde',
  af: 'Achtelfinale',
  vf: 'Viertelfinale',
  hf: 'Halbfinale',
  f: 'Finale',
};

export interface PlayerRef { id: number; name: string; country: string; seed: number | null }

export interface Match {
  id: number;
  roundKey: RoundKey;
  start: number; // Unix-Zeit in ms
  status: MatchStatus;
  home: PlayerRef | null;
  away: PlayerRef | null;
  homeSets: number | null;
  awaySets: number | null;
  winner: 'home' | 'away' | null;
}

export interface Session { label: 'Nachmittag' | 'Abend'; matches: Match[] }
export interface DayResponse { date: string; sessions: Session[]; updatedAt: number }

export interface LiveStat { label: string; home: string; away: string; better: 'home' | 'away' | null }
export interface LiveMatch extends Match {
  homeLegs: number | null;
  awayLegs: number | null;
  homeRest: number | null;
  awayRest: number | null;
  thrower: 'home' | 'away' | null;
  currentSet: number | null;
  bestOf: number | null;
  stats: LiveStat[];
}
export interface LiveResponse { live: LiveMatch | null; next: Match[]; updatedAt: number }

export interface PlayerEntry extends PlayerRef { eliminatedIn: RoundKey | null }
export interface PlayersResponse { players: PlayerEntry[]; updatedAt: number }

// Reihenfolge der Matches: Paare (0,1), (2,3) … speisen die nächste Runde.
export interface BracketRound { key: RoundKey; matches: Match[] }
export interface BracketResponse { rounds: BracketRound[]; currentRound: RoundKey; updatedAt: number }

export interface OddsEntry { playerId: number | null; name: string; percent: number }
export interface OddsResponse {
  entries: OddsEntry[];
  bookmakers: number;
  source: 'sofascore' | 'odds-api.io';
  updatedAt: number;
}
