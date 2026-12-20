// Leitet aus dem gelesenen Turnier die Ansichten der App ab.
import type { BracketResponse, DayResponse, LiveMatch, LiveResponse, LiveStat } from '../../../shared/api';
import type { ScheduledMatch, Tournament } from './parse';

const SIX_HOURS = 6 * 3600_000;

/**
 * Wikipedia trägt Ergebnisse erst nach dem Spiel ein. Darum gilt:
 * In einer Session, die begonnen hat (Start ≤ jetzt < Start + 6 h),
 * ist das erste noch offene Spiel „live“, wenn kein Spiel schon live gemeldet ist.
 */
export function markCurrent(t: Tournament, now: number): Tournament {
  const sessions = t.sessions.map((s) => {
    if (!(s.start <= now && now < s.start + SIX_HOURS)) return s;
    if (s.matches.some((m) => m.status === 'live')) return s;
    const i = s.matches.findIndex((m) => m.status === 'scheduled');
    if (i < 0) return s;
    const matches = s.matches.slice();
    matches[i] = { ...matches[i], status: 'live' };
    return { ...s, matches };
  });
  return { ...t, sessions };
}

/** Turnierbaum mit dem aktuellen Live-Status aus dem Spielplan. */
export function toBracket(t0: Tournament, now: number, updatedAt: number): BracketResponse {
  const t = markCurrent(t0, now);
  const live = new Set(t.sessions.flatMap((s) => s.matches).filter((m) => m.status === 'live').map((m) => m.id));
  const rounds = t.bracket.map((r) => ({
    ...r,
    matches: r.matches.map((m) => (live.has(m.id) && m.status === 'scheduled' ? { ...m, status: 'live' as const } : m)),
  }));
  return { rounds, currentRound: t.currentRound, updatedAt };
}

export function days(t: Tournament): string[] {
  return [...new Set(t.sessions.map((s) => s.date))].sort();
}

export function toDay(t0: Tournament, date: string, updatedAt: number, now: number): DayResponse {
  const t = markCurrent(t0, now);
  return {
    date,
    sessions: t.sessions.filter((s) => s.date === date).map((s) => ({ label: s.label, matches: s.matches })),
    updatedAt,
  };
}

const avgText = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function setDone(legs: [number, number], deciding: boolean): boolean {
  const max = Math.max(...legs);
  const diff = Math.abs(legs[0] - legs[1]);
  return max >= 3 && (!deciding || diff >= 2 || max >= 6);
}

function toLiveMatch(m: ScheduledMatch): LiveMatch {
  const sets = m.setLegs;
  const deciding = (i: number) => m.bestOf !== null && i === m.bestOf - 1;
  const done = sets.map((s, i) => setDone(s, deciding(i)));
  const last = sets.length - 1;
  const running = last >= 0 && !done[last];
  const won = (side: 0 | 1) => sets.filter((s, i) => done[i] && s[side] > s[1 - side]).length;

  const stats: LiveStat[] = [];
  if (m.homeAvg !== null && m.awayAvg !== null) {
    stats.push({ label: 'Average', home: avgText(m.homeAvg), away: avgText(m.awayAvg), better: m.homeAvg === m.awayAvg ? null : m.homeAvg > m.awayAvg ? 'home' : 'away' });
  }
  sets.forEach((s, i) => {
    stats.push({ label: `Satz ${i + 1}`, home: String(s[0]), away: String(s[1]), better: done[i] ? (s[0] > s[1] ? 'home' : 'away') : null });
  });

  return {
    ...m,
    homeSets: m.homeSets ?? won(0),
    awaySets: m.awaySets ?? won(1),
    homeLegs: running ? sets[last][0] : 0,
    awayLegs: running ? sets[last][1] : 0,
    homeRest: null,
    awayRest: null,
    thrower: null,
    currentSet: running ? last + 1 : sets.length + 1,
    bestOf: m.bestOf,
    stats,
  };
}

export function toLive(t0: Tournament, now: number, updatedAt: number): LiveResponse {
  const t = markCurrent(t0, now);
  const all = t.sessions.flatMap((s) => s.matches);
  const live = all.filter((m) => m.status === 'live').sort((a, b) => b.start - a.start || a.no - b.no)[0] ?? null;
  const next = all
    .filter((m) => m.status === 'scheduled' && m.start >= now - SIX_HOURS)
    .sort((a, b) => a.start - b.start || a.no - b.no)
    .slice(0, 3);
  return { live: live ? toLiveMatch(live) : null, next, updatedAt };
}
