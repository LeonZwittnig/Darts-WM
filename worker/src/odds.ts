import type { OddsEntry } from '../../shared/api';

export interface BookOdd { name: string; playerId: number | null; decimal: number }

const keyOf = (o: BookOdd) => (o.playerId !== null ? `id:${o.playerId}` : `name:${o.name.toLowerCase()}`);

/**
 * Wandelt Turniersieger-Quoten mehrerer Anbieter in Prozent um.
 * Je Anbieter: 1/Quote, auf Summe 1 normiert (Marge raus).
 * Je Spieler: Mittel über die Anbieter, die ihn führen. Danach auf 100 normiert.
 */
export function oddsToPercent(books: BookOdd[][]): OddsEntry[] {
  const acc = new Map<string, { name: string; playerId: number | null; sum: number; n: number }>();
  for (const book of books) {
    const valid = book.filter((o) => Number.isFinite(o.decimal) && o.decimal > 1);
    const total = valid.reduce((s, o) => s + 1 / o.decimal, 0);
    if (total <= 0) continue;
    for (const o of valid) {
      const k = keyOf(o);
      const e = acc.get(k) ?? { name: o.name, playerId: o.playerId, sum: 0, n: 0 };
      e.sum += 1 / o.decimal / total;
      e.n += 1;
      acc.set(k, e);
    }
  }
  const avg = [...acc.values()].map((e) => ({ name: e.name, playerId: e.playerId, p: e.sum / e.n }));
  const total = avg.reduce((s, e) => s + e.p, 0);
  return avg
    .map((e) => ({ name: e.name, playerId: e.playerId, percent: Math.round((e.p / total) * 1000) / 10 }))
    .sort((a, b) => b.percent - a.percent);
}
