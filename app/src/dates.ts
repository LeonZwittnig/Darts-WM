const TZ = 'Europe/Berlin';

/** Kalendertag in Berlin als YYYY-MM-DD. */
export function berlinDate(ms: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
}

const BREAK = new Set(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);

/** Alle Spieltage der WM 2027 (11.12.2026 – 03.01.2027, ohne Weihnachtspause). */
export function wmDays(): string[] {
  const out: string[] = [];
  for (let t = Date.UTC(2026, 11, 11); t <= Date.UTC(2027, 0, 3); t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (!BREAK.has(d)) out.push(d);
  }
  return out;
}

/** Heute, sonst der nächste WM-Tag, nach der WM der letzte. */
export function defaultDay(now: number): string {
  const today = berlinDate(now);
  const days = wmDays();
  return days.find((d) => d >= today) ?? days[days.length - 1];
}
