// Beispieldaten für Entwicklung und Screenshots. Keine echten Ergebnisse.
import type { BracketResponse, DayResponse, LiveResponse, Match, OddsResponse, PlayerEntry, PlayersResponse, RoundKey } from '../../shared/api';

const P: PlayerEntry[] = [
  [1, 'Luke Littler', 'ENG', 1, null], [2, 'Luke Humphries', 'ENG', 2, null], [3, 'Michael van Gerwen', 'NED', 3, null],
  [4, 'Gerwyn Price', 'WAL', 4, null], [5, 'Stephen Bunting', 'ENG', 5, null], [6, 'Rob Cross', 'ENG', 6, null],
  [7, 'Jonny Clayton', 'WAL', 7, null], [8, 'Gian van Veen', 'NED', 8, null], [9, 'Josh Rock', 'NIR', 9, 'r3'],
  [10, 'Danny Noppert', 'NED', 10, 'r3'], [11, 'Chris Dobey', 'ENG', 11, 'r2'], [12, 'Nathan Aspinall', 'ENG', 12, null],
  [13, 'James Wade', 'ENG', 13, 'r3'], [14, 'Damon Heta', 'AUS', 14, null], [15, 'Ross Smith', 'ENG', 15, 'r2'],
  [16, 'Martin Schindler', 'GER', 16, null], [17, 'Gabriel Clemens', 'GER', null, null], [18, 'Dirk van Duijvenbode', 'NED', null, null],
  [19, 'Wessel Nijman', 'NED', null, null], [20, 'Joe Cullen', 'ENG', null, null], [21, 'Mike De Decker', 'BEL', null, 'r3'],
  [22, 'Ricardo Pietreczko', 'GER', null, 'r2'], [23, 'Peter Wright', 'SCO', null, 'r2'], [24, 'Michael Smith', 'ENG', null, 'r1'],
  [25, 'Ryan Searle', 'ENG', null, 'r3'],
].map(([id, name, country, seed, out]) => ({
  id: id as number, name: name as string, country: country as string, seed: seed as number | null, eliminatedIn: out as RoundKey | null,
}));

const byId = (id: number) => { const { eliminatedIn: _e, ...ref } = P.find((p) => p.id === id)!; return ref; };
const at = (h: number, m: number, day = 20) => Date.UTC(2026, 11, day, h - 1, m); // Berlin = UTC+1

let nextId = 100;
function m(round: RoundKey, start: number, a: number | null, b: number | null, as: number | null = null, bs: number | null = null, status: Match['status'] = 'scheduled'): Match {
  const winner = status === 'finished' && as !== null && bs !== null ? (as > bs ? 'home' : 'away') : null;
  return { id: nextId++, roundKey: round, start, status, home: a ? byId(a) : null, away: b ? byId(b) : null, homeSets: as, awaySets: bs, winner };
}

const afternoon = [
  m('r3', at(13, 30), 10, 18, 3, 4, 'finished'),
  m('r3', at(14, 45), 13, 19, 1, 4, 'finished'),
  m('r3', at(16, 0), 6, 21, 4, 2, 'finished'),
];
const liveMatch = m('r3', at(19, 30), 16, 14, 2, 1, 'live');
const evening = [liveMatch, m('r3', at(21, 0), 1, 17), m('r3', at(22, 15), 3, 20)];

export function day(date: string): DayResponse {
  const sessions = date === '2026-12-20'
    ? [{ label: 'Nachmittag' as const, matches: afternoon }, { label: 'Abend' as const, matches: evening }]
    : [];
  return { date, sessions, updatedAt: Date.now() };
}

export function live(): LiveResponse {
  return {
    live: {
      ...liveMatch, homeLegs: 1, awayLegs: 2, homeRest: 81, awayRest: 140, thrower: 'home', currentSet: 4, bestOf: 7,
      stats: [
        { label: 'Average', home: '97,4', away: '95,1', better: 'home' },
        { label: '180er', home: '6', away: '4', better: 'home' },
        { label: 'Checkout-Quote', home: '41 % (9/22)', away: '38 % (8/21)', better: 'home' },
        { label: 'Höchstes Finish', home: '121', away: '104', better: 'home' },
      ],
    },
    next: evening.slice(1),
    updatedAt: Date.now(),
  };
}

export function players(): PlayersResponse {
  return { players: P, updatedAt: Date.now() };
}

export function bracket(): BracketResponse {
  const r3 = [
    evening[1], liveMatch, afternoon[2], evening[2], afternoon[0], afternoon[1],
    m('r3', at(13, 30, 19), 2, 25, 4, 1, 'finished'), m('r3', at(20, 0, 19), 5, 9, 4, 3, 'finished'),
  ];
  const af = [
    m('af', at(13, 30, 28), null, null), m('af', at(14, 45, 28), 6, null),
    m('af', at(19, 30, 29), 18, 19), m('af', at(21, 0, 29), 2, 5),
  ];
  return {
    rounds: [
      { key: 'r1', matches: [] }, { key: 'r2', matches: [] }, { key: 'r3', matches: r3 }, { key: 'af', matches: af },
      { key: 'vf', matches: [m('vf', at(20, 0, 30), null, null), m('vf', at(21, 30, 30), null, null)] },
      { key: 'hf', matches: [m('hf', at(20, 0, 2), null, null)] }, { key: 'f', matches: [m('f', at(20, 0, 3), null, null)] },
    ],
    currentRound: 'r3',
    updatedAt: Date.now(),
  };
}

export function odds(): OddsResponse {
  const e: [number | null, string, number][] = [
    [1, 'Luke Littler', 36], [2, 'Luke Humphries', 11], [3, 'Michael van Gerwen', 8], [8, 'Gian van Veen', 7],
    [4, 'Gerwyn Price', 6], [5, 'Stephen Bunting', 4], [7, 'Jonny Clayton', 3], [16, 'Martin Schindler', 2], [14, 'Damon Heta', 2],
  ];
  return { entries: e.map(([playerId, name, percent]) => ({ playerId, name, percent })), bookmakers: 6, source: 'odds-api.io', updatedAt: Date.now() };
}
