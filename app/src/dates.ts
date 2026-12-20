const TZ = 'Europe/Berlin';

/** Kalendertag in Berlin als YYYY-MM-DD. */
export function berlinDate(ms: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
}

// Spielfrei laut Wikipedia-Spielplan: 24.–26.12. und 31.12.
const BREAK = new Set(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31']);

/** Spieltage der WM 2027 als Ersatz, solange keine Daten geladen sind. */
export function wmDays(): string[] {
  const out: string[] = [];
  for (let t = Date.UTC(2026, 11, 11); t <= Date.UTC(2027, 0, 3); t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (!BREAK.has(d)) out.push(d);
  }
  return out;
}

/** Heute, sonst der nächste WM-Tag, nach der WM der letzte. */
export function defaultDay(now: number, days: string[] = wmDays()): string {
  const today = berlinDate(now);
  return days.find((d) => d >= today) ?? days[days.length - 1];
}
