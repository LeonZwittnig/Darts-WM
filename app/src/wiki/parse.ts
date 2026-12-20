// Liest den Wikipedia-Artikel „2027 PDC World Darts Championship“ (Wikitext)
// und wandelt ihn in das Datenformat der App um.
import { ROUND_ORDER, type BracketRound, type Match, type PlayerEntry, type PlayerRef, type RoundKey } from '../../../shared/api';

export interface ScheduledMatch extends Match {
  no: number;
  bestOf: number | null;
  setLegs: [number, number][];
  homeAvg: number | null;
  awayAvg: number | null;
}
export interface ScheduleSession { date: string; label: 'Nachmittag' | 'Abend'; start: number; matches: ScheduledMatch[] }
export interface Tournament {
  sessions: ScheduleSession[];
  players: PlayerEntry[];
  bracket: BracketRound[];
  currentRound: RoundKey;
}

/** FNV-1a (32 Bit) über den Namen. Stabile ID für Favoriten. */
export function playerId(name: string): number {
  name = nameKey(name);
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const MONTHS: Record<string, number> = {
  January: 0, February: 1, March: 2, April: 3, May: 4, June: 5, July: 6,
  August: 7, September: 8, October: 9, November: 10, December: 11,
};
const ROUND_BY_WIKI: Record<string, RoundKey> = { '1': 'r1', '2': 'r2', '3': 'r3', '4': 'af', QF: 'vf', SF: 'hf', F: 'f' };

/** Text zwischen einer Überschrift (Regex) und der nächsten Überschrift gleicher oder höherer Ebene. */
function section(text: string, heading: RegExp): string {
  const m = heading.exec(text);
  if (!m) return '';
  const level = (m[0].match(/^=+/) ?? ['=='])[0].length;
  const rest = text.slice(m.index + m[0].length);
  const end = new RegExp(`^={2,${level}}[^=]`, 'm').exec(rest);
  return end ? rest.slice(0, end.index) : rest;
}

interface FlagPlayer { name: string; avg: number | null; bold: boolean; flag: string | null }

/** {{PDCFlag|Name|avg=…|b=1}} oder {{PDCFlag|txt=Name|flag=POL|avg=…}} */
function parseFlag(cell: string | undefined): FlagPlayer | null {
  const m = /\{\{PDCFlag((?:\|[^}]*)?)\}\}/.exec((cell ?? '').replace(/(\{\{PDCFlag\|[^|}]+)\|\|/, '$1|'));
  if (!m) return null;
  const parts = m[1].split('|').slice(1).map((x) => x.trim());
  const named = new Map<string, string>();
  let name = '';
  parts.forEach((x, i) => {
    const eq = /^(\w+)\s*=\s*(.*)$/.exec(x);
    if (eq) named.set(eq[1], eq[2].trim());
    else if (i === 0) name = x;
  });
  name = (named.get('txt') || name).trim();
  if (!name) return null;
  const avg = Number(named.get('avg'));
  return { name, avg: named.get('avg') && !Number.isNaN(avg) ? avg : null, bold: named.get('b') === '1', flag: named.get('flag') || null };
}

function parseScore(cell: string | undefined): [number, number] | null {
  const m = /\{\{dart score\|\s*(\d+)\s*\|\s*(\d+)\s*\}\}/.exec(cell ?? '');
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** Vergleichsschlüssel für Namen: ohne Akzente, einheitlicher Apostroph, klein. */
export function nameKey(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").toLowerCase().trim();
}

/** Teilt eine Tabellenzeile an „||“, aber nicht innerhalb von {{…}}. */
function splitCells(row: string): string[] {
  const cells: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < row.length; i++) {
    const two = row.slice(i, i + 2);
    if (two === '{{') { depth++; cur += two; i++; continue; }
    if (two === '}}') { depth = Math.max(0, depth - 1); cur += two; i++; continue; }
    if (two === '||' && depth === 0) { cells.push(cur.trim()); cur = ''; i++; continue; }
    cur += row[i];
  }
  cells.push(cur.trim());
  return cells;
}

function linkText(raw: string): string {
  const m = /\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/.exec(raw);
  return (m ? m[1] : raw).trim();
}

function countries(text: string): Map<string, string> {
  const out = new Map<string, string>();
  const re = /\{\{flagathlete\|(.*?)\|([A-Z]{3})\}\}/g;
  for (let m = re.exec(text); m; m = re.exec(text)) out.set(nameKey(linkText(m[1])), m[2]);
  return out;
}

/** Status und Sieger aus Ergebnis, fett markiertem Sieger und Best-of. */
function outcome(score: [number, number] | null, boldHome: boolean, boldAway: boolean, bestOf: number | null, hasSets: boolean) {
  if (boldHome || boldAway) return { status: 'finished' as const, winner: boldHome ? ('home' as const) : ('away' as const) };
  if (score) {
    const target = bestOf ? Math.ceil(bestOf / 2) : null;
    const max = Math.max(...score);
    if (target !== null && max >= target && score[0] !== score[1]) {
      return { status: 'finished' as const, winner: score[0] > score[1] ? ('home' as const) : ('away' as const) };
    }
    if (score[0] + score[1] > 0) return { status: 'live' as const, winner: null };
  }
  return { status: hasSets ? ('live' as const) : ('scheduled' as const), winner: null };
}

// ---------- Turnierbaum ----------

interface Slot { seed: string; team: string; score: string }
type Rounds = Map<number, Map<number, Slot>>;

function parseBracketBlock(block: string): { rounds: Rounds; bestOf: Map<number, number> } {
  const rounds: Rounds = new Map();
  const bestOf = new Map<number, number>();
  for (const line of block.split('\n')) {
    const f = /^\|\s*RD(\d)-(seed|team|score)(\d+)\s*=\s*(.*)$/.exec(line);
    if (f) {
      const r = Number(f[1]);
      const i = Number(f[3]);
      if (!rounds.has(r)) rounds.set(r, new Map());
      const slot = rounds.get(r)!.get(i) ?? { seed: '', team: '', score: '' };
      slot[f[2] as keyof Slot] = f[4].trim();
      rounds.get(r)!.set(i, slot);
      continue;
    }
    const lbl = /^\|\s*RD(\d)\s*=.*?best of (\d+) sets/.exec(line);
    if (lbl) bestOf.set(Number(lbl[1]), Number(lbl[2]));
  }
  return { rounds, bestOf };
}

interface RawBracketMatch { round: RoundKey; home: FlagPlayer | null; away: FlagPlayer | null; score: [number, number] | null; bestOf: number | null; idx: number }

function bracketMatches(r: Rounds, round: number, key: RoundKey, bestOf: number | null, startIdx: number): RawBracketMatch[] {
  const slots = r.get(round);
  if (!slots) return [];
  const n = Math.max(...slots.keys());
  const out: RawBracketMatch[] = [];
  for (let i = 1; i < n; i += 2) {
    const a = slots.get(i);
    const b = slots.get(i + 1);
    const sa = a && /^\d+$/.test(a.score) ? Number(a.score) : null;
    const sb = b && /^\d+$/.test(b.score) ? Number(b.score) : null;
    out.push({
      round: key, home: parseFlag(a?.team), away: parseFlag(b?.team),
      score: sa !== null && sb !== null ? [sa, sb] : null, bestOf, idx: startIdx + out.length,
    });
  }
  return out;
}

// ---------- Hauptfunktion ----------

export function parseTournament(text: string): Tournament {
  const country = countries(section(text, /^===\s*List of qualifiers\s*===\s*$/m));
  const draw = section(text, /^==\s*Draw\s*==\s*$/m);

  // Turnierbaum: 8 Sektionen (Runde 1–4) und Finals (Viertelfinale–Finale)
  const finals = parseBracketBlock(section(draw, /^===\s*Finals\s*===\s*$/m));
  const sections = draw.split(/\{\{#invoke:bracket\|16TeamBracket/).slice(1).map(parseBracketBlock);
  const seeds = new Map<string, number>();
  const drawNames: string[] = [];
  for (const s of sections) {
    for (const slot of s.rounds.get(1)?.values() ?? []) {
      const p = parseFlag(slot.team);
      if (!p) continue;
      drawNames.push(p.name);
      if (p.flag && !country.has(nameKey(p.name))) country.set(nameKey(p.name), p.flag);
      if (/^\d+$/.test(slot.seed)) seeds.set(nameKey(p.name), Number(slot.seed));
    }
  }
  const ref = (name: string): PlayerRef => ({ id: playerId(name), name, country: country.get(nameKey(name)) ?? '', seed: seeds.get(nameKey(name)) ?? null });

  const raw: RawBracketMatch[] = [];
  (['r1', 'r2', 'r3', 'af'] as RoundKey[]).forEach((key, i) => {
    for (const s of sections) raw.push(...bracketMatches(s.rounds, i + 1, key, s.bestOf.get(i + 1) ?? null, raw.filter((m) => m.round === key).length));
  });
  (['vf', 'hf', 'f'] as RoundKey[]).forEach((key, i) => {
    raw.push(...bracketMatches(finals.rounds, i + 1, key, finals.bestOf.get(i + 1) ?? null, 0));
  });

  // Spielplan
  const sessions: ScheduleSession[] = [];
  const schedule = section(text, /^==\s*Schedule\s*==\s*$/m);
  let date: string | null = null;
  let dateUtc: [number, number, number] | null = null;
  let session: ScheduleSession | null = null;
  let tableBestOf: number | null = null;
  let tableRound: RoundKey | null = null;
  for (const line of schedule.split('\n')) {
    const d = /title=\w+, (\d{1,2}) (\w+) (\d{4})\}\}/.exec(line);
    if (d && MONTHS[d[2]] !== undefined) {
      dateUtc = [Number(d[3]), MONTHS[d[2]], Number(d[1])];
      date = `${d[3]}-${String(MONTHS[d[2]] + 1).padStart(2, '0')}-${d[1].padStart(2, '0')}`;
      continue;
    }
    if (line.startsWith('{|')) { tableBestOf = null; tableRound = null; continue; }
    const cap = /^\|\+.*?(\w+) session \((\d{1,2}):(\d{2})/.exec(line);
    if (cap && date && dateUtc) {
      const hour = Number(cap[2]);
      session = {
        date,
        label: /^afternoon$/i.test(cap[1]) || hour < 16 ? 'Nachmittag' : 'Abend',
        start: Date.UTC(dateUtc[0], dateUtc[1], dateUtc[2], hour, Number(cap[3])),
        matches: [],
      };
      sessions.push(session);
      continue;
    }
    const setHead = /^!.*\|\s*Set (\d+)\s*$/.exec(line);
    if (setHead) { tableBestOf = Math.max(tableBestOf ?? 0, Number(setHead[1])); continue; }
    const row = /^\|\s*'''(\d+)'''\s*\|\|(.*)$/.exec(line);
    if (!row || !session) continue;
    const cells = splitCells(row[2]);
    let i = 0;
    const rc = /^(?:rowspan="?\d+"?\s*\|\s*)?(1|2|3|4|QF|SF|F)$/.exec(cells[0]);
    if (rc) { tableRound = ROUND_BY_WIKI[rc[1]]; i = 1; }
    const home = parseFlag(cells[i]);
    const away = parseFlag(cells[i + 2]);
    const score = parseScore(cells[i + 1]);
    const setLegs = cells.slice(i + 3).map(parseScore).filter((s): s is [number, number] => s !== null);
    const { status, winner } = outcome(score, !!home?.bold, !!away?.bold, tableBestOf, setLegs.length > 0);
    session.matches.push({
      id: Number(row[1]), no: Number(row[1]), roundKey: tableRound ?? 'r1', start: session.start, status,
      home: home ? ref(home.name) : null, away: away ? ref(away.name) : null,
      homeSets: score ? score[0] : null, awaySets: score ? score[1] : null, winner,
      bestOf: tableBestOf, setLegs, homeAvg: home?.avg ?? null, awayAvg: away?.avg ?? null,
    });
  }
  const scheduled = sessions.flatMap((s) => s.matches);
  const pairKey = (a?: string | null, b?: string | null) => [nameKey(a ?? ''), nameKey(b ?? '')].sort().join('|');
  const byPair = new Map(scheduled.filter((m) => m.home && m.away).map((m) => [pairKey(m.home!.name, m.away!.name), m]));

  // Turnierbaum mit Spielplan verbinden (Startzeit, Status)
  const bracket: BracketRound[] = ROUND_ORDER.map((key) => ({
    key,
    matches: raw.filter((m) => m.round === key).map((m): Match => {
      const s = m.home && m.away ? byPair.get(pairKey(m.home.name, m.away.name)) : undefined;
      const o = outcome(m.score, false, false, m.bestOf, false);
      const fromSchedule = s && s.status !== 'scheduled';
      return {
        id: s?.id ?? 1000 + ROUND_ORDER.indexOf(key) * 100 + m.idx,
        roundKey: key,
        start: s?.start ?? 0,
        status: fromSchedule ? s!.status : o.status,
        home: m.home ? ref(m.home.name) : null,
        away: m.away ? ref(m.away.name) : null,
        homeSets: m.score ? m.score[0] : (s?.homeSets ?? null),
        awaySets: m.score ? m.score[1] : (s?.awaySets ?? null),
        winner: fromSchedule ? s!.winner : o.winner,
      };
    }),
  }));

  // Teilnehmer: alle Spieler der 1. Runde, Ausscheiden aus beendeten Spielen
  const out = new Map<string, RoundKey>();
  for (const m of [...scheduled, ...bracket.flatMap((r) => r.matches)]) {
    if (m.status !== 'finished' || !m.winner || !m.home || !m.away) continue;
    const loser = nameKey(m.winner === 'home' ? m.away.name : m.home.name);
    out.set(loser, m.roundKey);
  }
  const seen = new Set<string>();
  const players: PlayerEntry[] = drawNames
    .filter((name) => !seen.has(nameKey(name)) && !!seen.add(nameKey(name)))
    .map((name) => ({ ...ref(name), eliminatedIn: out.get(nameKey(name)) ?? null }));

  const open = bracket.find((r) => r.matches.length > 0 && r.matches.some((m) => m.status !== 'finished'));
  return { sessions, players, bracket, currentRound: open?.key ?? 'f' };
}
