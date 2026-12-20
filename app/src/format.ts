const TZ = 'Europe/Berlin';

export function fmtTime(ms: number): string {
  return new Intl.DateTimeFormat('de-DE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(ms);
}

/** z. B. „So. 20.12.“ */
export function fmtDay(ms: number): string {
  const p = new Intl.DateTimeFormat('de-DE', { timeZone: TZ, weekday: 'short', day: '2-digit', month: '2-digit' }).formatToParts(ms);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${get('weekday').replace('.', '')}. ${get('day')}.${get('month')}.`;
}

/** Wochentag kurz ohne Punkt und Tageszahl für einen YYYY-MM-DD-Tag. */
export function dayParts(date: string): { wd: string; dn: string; dm: string } {
  const ms = Date.parse(date + 'T12:00:00Z');
  const wd = new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', weekday: 'short' }).format(ms).replace('.', '');
  const [, m, d] = date.split('-');
  return { wd, dn: String(Number(d)), dm: `${d}.${m}.` };
}

export function fmtLongDay(date: string): string {
  return new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(Date.parse(date + 'T12:00:00Z'));
}
