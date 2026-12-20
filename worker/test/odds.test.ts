import { describe, it, expect } from 'vitest';
import { oddsToPercent } from '../src/odds';

describe('oddsToPercent', () => {
  const books = [
    [{ name: 'A', playerId: 1, decimal: 2.0 }, { name: 'B', playerId: 2, decimal: 2.0 }],
    [{ name: 'A', playerId: 1, decimal: 1.5 }, { name: 'B', playerId: 2, decimal: 3.0 }],
  ];

  it('rechnet die Marge heraus und mittelt über die Anbieter', () => {
    const r = oddsToPercent(books);
    expect(r[0].name).toBe('A');
    expect(r[0].percent).toBeCloseTo(58.3, 1);
    expect(r[1].percent).toBeCloseTo(41.7, 1);
  });

  it('ergibt in Summe 100 Prozent', () => {
    const marged = [[
      { name: 'A', playerId: 1, decimal: 1.8 },
      { name: 'B', playerId: 2, decimal: 3.5 },
      { name: 'C', playerId: 3, decimal: 6.0 },
    ]];
    const sum = oddsToPercent(marged).reduce((s, e) => s + e.percent, 0);
    expect(Math.abs(sum - 100)).toBeLessThanOrEqual(0.2);
  });

  it('verwirft Quoten kleiner oder gleich 1', () => {
    const r = oddsToPercent([[{ name: 'A', playerId: 1, decimal: 1.0 }, { name: 'B', playerId: 2, decimal: 2.0 }]]);
    expect(r.map((e) => e.name)).toEqual(['B']);
    expect(r[0].percent).toBe(100);
  });

  it('wertet Spieler nur bei den Anbietern, die sie führen', () => {
    const r = oddsToPercent([
      [{ name: 'A', playerId: 1, decimal: 2 }, { name: 'B', playerId: 2, decimal: 2 }],
      [{ name: 'A', playerId: 1, decimal: 2 }, { name: 'B', playerId: 2, decimal: 4 }, { name: 'C', playerId: 3, decimal: 4 }],
    ]);
    expect(r.find((e) => e.name === 'C')).toBeDefined();
    expect(r.reduce((s, e) => s + e.percent, 0)).toBeCloseTo(100, 0);
  });
});
