import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseTournament, type Tournament } from '../wiki/parse';
import { markCurrent, toDay, toLive, days } from '../wiki/derive';

const base = parseTournament(readFileSync(join(__dirname, 'fixtures/wiki-2026-12-20.txt'), 'utf8'));
const at = (h: number, m = 0, d = 20) => Date.UTC(2026, 11, d, h, m);
const nos = (ms: { id: number }[]) => ms.map((m) => m.id);

describe('markCurrent', () => {
  it('markiert das erste offene Spiel einer laufenden Session als live', () => {
    const t = markCurrent(base, at(19, 30));
    const ev = t.sessions.find((s) => s.date === '2026-12-20' && s.label === 'Abend')!;
    expect(ev.matches.map((m) => m.status)).toEqual(['live', 'scheduled', 'scheduled', 'scheduled']);
  });

  it('markiert vor Sessionbeginn und lange danach nichts', () => {
    for (const now of [at(11), at(16), at(3, 0, 21)]) {
      expect(markCurrent(base, now).sessions.flatMap((s) => s.matches).some((m) => m.status === 'live')).toBe(false);
    }
  });

  it('verändert die Eingabe nicht', () => {
    markCurrent(base, at(19, 30));
    expect(base.sessions.flatMap((s) => s.matches).some((m) => m.status === 'live')).toBe(false);
  });
});

describe('toDay', () => {
  it('liefert die Sessions eines Tages', () => {
    const d = toDay(base, '2026-12-20', 5, at(11));
    expect(d.sessions.map((s) => s.label)).toEqual(['Nachmittag', 'Abend']);
    expect(nos(d.sessions[1].matches)).toEqual([69, 70, 71, 72]);
    expect(d.updatedAt).toBe(5);
  });

  it('markiert das laufende Spiel auch in der Tagesansicht', () => {
    const d = toDay(base, '2026-12-20', 5, at(19, 30));
    expect(d.sessions[1].matches.map((m) => m.status)).toEqual(['live', 'scheduled', 'scheduled', 'scheduled']);
  });

  it('liefert für einen spielfreien Tag keine Sessions', () => {
    expect(toDay(base, '2026-12-25', 5, at(11)).sessions).toEqual([]);
  });
});

describe('days', () => {
  it('listet alle Spieltage aus dem Spielplan', () => {
    const d = days(base);
    expect(d[0]).toBe('2026-12-11');
    expect(d).toContain('2026-12-27');
    expect(d).not.toContain('2026-12-25');
    expect(d[d.length - 1]).toBe('2027-01-03');
  });
});

describe('toLive', () => {
  it('zeigt das laufende Spiel und die nächsten drei', () => {
    const l = toLive(base, at(19, 30), 1);
    expect(l.live?.id).toBe(69);
    expect(l.live?.homeRest).toBeNull();
    expect(l.live?.thrower).toBeNull();
    expect(l.live?.bestOf).toBe(5);
    expect(nos(l.next)).toEqual([70, 71, 72]);
  });

  it('zeigt zwischen den Sessions die nächsten Spiele ohne live', () => {
    const l = toLive(base, at(16), 1);
    expect(l.live).toBeNull();
    expect(nos(l.next)).toEqual([69, 70, 71]);
  });

  it('liest Legs des laufenden Satzes, Satzstand und Statistik', () => {
    const t: Tournament = structuredClone(base);
    const m = t.sessions.flatMap((s) => s.matches).find((x) => x.id === 69)!;
    Object.assign(m, { status: 'live', homeSets: null, awaySets: null, setLegs: [[3, 1], [1, 2]], homeAvg: 95.5, awayAvg: 91 });
    const l = toLive(t, at(19, 30), 1).live!;
    expect([l.homeSets, l.awaySets]).toEqual([1, 0]);
    expect([l.homeLegs, l.awayLegs]).toEqual([1, 2]);
    expect(l.currentSet).toBe(2);
    expect(l.stats[0]).toEqual({ label: 'Average', home: '95,50', away: '91,00', better: 'home' });
    expect(l.stats[1]).toEqual({ label: 'Satz 1', home: '3', away: '1', better: 'home' });
    expect(l.stats[2]).toEqual({ label: 'Satz 2', home: '1', away: '2', better: null });
  });

  it('beginnt nach einem abgeschlossenen Satz mit 0:0 im nächsten', () => {
    const t: Tournament = structuredClone(base);
    const m = t.sessions.flatMap((s) => s.matches).find((x) => x.id === 69)!;
    Object.assign(m, { status: 'live', homeSets: 1, awaySets: 0, setLegs: [[3, 2]] });
    const l = toLive(t, at(19, 30), 1).live!;
    expect([l.homeLegs, l.awayLegs, l.currentSet]).toEqual([0, 0, 2]);
  });
});
