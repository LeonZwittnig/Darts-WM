import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseTournament, playerId } from '../wiki/parse';

// Wikipedia-Artikel „2027 PDC World Darts Championship“, Stand 20.12.2026 (CC BY-SA 4.0)
const text = readFileSync(join(__dirname, 'fixtures/wiki-2026-12-20.txt'), 'utf8');
const t = parseTournament(text);
const all = t.sessions.flatMap((s) => s.matches);
const byNo = (n: number) => all.find((m) => m.no === n)!;

describe('Spielplan', () => {
  it('liest alle 127 Spiele', () => {
    expect(all.length).toBe(127);
  });

  it('teilt den 20.12. in Nachmittag und Abend mit Startzeit in UTC', () => {
    const day = t.sessions.filter((s) => s.date === '2026-12-20');
    expect(day.map((s) => s.label)).toEqual(['Nachmittag', 'Abend']);
    expect(day[0].start).toBe(Date.UTC(2026, 11, 20, 12, 30));
    expect(day[1].start).toBe(Date.UTC(2026, 11, 20, 19, 0));
    expect(day[0].matches.map((m) => m.no)).toEqual([65, 66, 67, 68]);
    expect(day[1].matches.map((m) => m.no)).toEqual([69, 70, 71, 72]);
  });

  it('liest Ergebnis, Sieger, Average und Sätze eines beendeten Spiels', () => {
    const m = byNo(65);
    expect(m.home?.name).toBe('Cor Dekker');
    expect(m.away?.name).toBe('Ian White');
    expect([m.homeSets, m.awaySets]).toEqual([3, 1]);
    expect(m.winner).toBe('home');
    expect(m.status).toBe('finished');
    expect([m.homeAvg, m.awayAvg]).toEqual([88.08, 88.76]);
    expect(m.setLegs).toEqual([[3, 0], [1, 3], [3, 2], [3, 2]]);
    expect(m.bestOf).toBe(5);
    expect(m.roundKey).toBe('r2');
  });

  it('erkennt den Sieger auf der Gastseite und Averages mit Leerzeichen', () => {
    const m = byNo(47);
    expect(m.winner).toBe('away');
    expect(m.homeAvg).toBe(90.11);
  });

  it('liest geplante Spiele ohne Ergebnis', () => {
    const m = byNo(69);
    expect(m.home?.name).toBe('Kevin Doets');
    expect(m.status).toBe('scheduled');
    expect(m.homeSets).toBeNull();
    expect(m.homeAvg).toBeNull();
    expect(m.setLegs).toEqual([]);
  });

  it('liest offene Paarungen mit Spieler null', () => {
    const m = byNo(103);
    expect(m.home).toBeNull();
    expect(m.away).toBeNull();
    expect(m.roundKey).toBe('r3');
    expect(m.bestOf).toBe(7);
  });

  it('verkraftet doppelte Trennzeichen innerhalb einer Vorlage', () => {
    const m = byNo(21);
    expect(m.home?.name).toBe('Kim Huybrechts');
    expect(m.homeAvg).toBe(86.93);
    expect(m.winner).toBe('away');
    expect(m.status).toBe('finished');
  });

  it('meldet bei vollständigen Daten kein Spiel als live', () => {
    expect(all.filter((m) => m.status === 'live')).toEqual([]);
  });

  it('liest das Finale', () => {
    const m = byNo(127);
    expect(m.roundKey).toBe('f');
    expect(m.bestOf).toBe(13);
    expect(t.sessions.find((s) => s.matches.includes(m))!.date).toBe('2027-01-03');
  });

  it('übernimmt Land und Setzplatz in die Spieler der Spiele', () => {
    const m = byNo(3);
    expect(m.home).toEqual({ id: playerId('Luke Littler'), name: 'Luke Littler', country: 'ENG', seed: 1 });
  });
});

describe('Teilnehmer', () => {
  const p = (name: string) => t.players.find((x) => x.name === name)!;

  it('listet 128 Spieler', () => {
    expect(t.players.length).toBe(128);
  });

  it('kennt Setzplatz und Land', () => {
    expect(p('Luke Littler')).toMatchObject({ seed: 1, country: 'ENG', eliminatedIn: null });
    expect(p('Gian van Veen').seed).toBe(2);
    expect(p('Cor Dekker').seed).toBeNull();
  });

  it('ordnet Länder trotz Akzenten und Apostroph-Varianten zu', () => {
    expect(p('Dawid Herberg').country).toBe('POL');
    expect(p('William O’Connor').country).toBe('IRL');
    expect(p('Anton Ostlund').country).toBe('SWE');
  });

  it('leitet das Ausscheiden aus den Ergebnissen ab', () => {
    expect(p('Gerwyn Price').eliminatedIn).toBe('r1');
    expect(p('Joe Cullen').eliminatedIn).toBe('r2');
  });
});

describe('Turnierbaum', () => {
  const round = (k: string) => t.bracket.find((r) => r.key === k)!.matches;

  it('hat sieben Runden mit der richtigen Zahl an Spielen', () => {
    expect(t.bracket.map((r) => [r.key, r.matches.length])).toEqual([
      ['r1', 64], ['r2', 32], ['r3', 16], ['af', 8], ['vf', 4], ['hf', 2], ['f', 1],
    ]);
  });

  it('beginnt mit Littler gegen Kist', () => {
    const m = round('r1')[0];
    expect([m.home?.name, m.homeSets, m.away?.name, m.awaySets, m.winner]).toEqual(['Luke Littler', 3, 'Christian Kist', 0, 'home']);
    expect(m.status).toBe('finished');
  });

  it('zeigt offene Plätze als null', () => {
    const m = round('f')[0];
    expect(m.home).toBeNull();
    expect(m.status).toBe('scheduled');
  });
});

describe('Robustheit', () => {
  it('liefert bei leerem Text leere Listen', () => {
    const e = parseTournament('');
    expect(e.sessions).toEqual([]);
    expect(e.players).toEqual([]);
    expect(e.bracket.every((r) => r.matches.length === 0)).toBe(true);
  });

  it('vergibt stabile IDs je Name', () => {
    expect(playerId('Luke Littler')).toBe(playerId('Luke Littler'));
    expect(playerId('Luke Littler')).not.toBe(playerId('Luke Humphries'));
  });
});
