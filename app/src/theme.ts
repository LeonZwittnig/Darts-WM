export type SchemeId = 'navy-rot' | 'gruen-rot' | 'schwarz-gruen';

export interface Scheme { label: string; head: string; accent: string; accentOnHead: string; sub: string }

export const SCHEMES: Record<SchemeId, Scheme> = {
  'navy-rot': { label: 'Navy / Rot', head: '#0E1B2C', accent: '#C8102E', accentOnHead: '#FF4D5E', sub: '#C3CCD8' },
  'gruen-rot': { label: 'Grün / Rot', head: '#0B3A2C', accent: '#C8102E', accentOnHead: '#FF4D5E', sub: '#BFD3CA' },
  'schwarz-gruen': { label: 'Schwarz / Grün', head: '#141414', accent: '#187A43', accentOnHead: '#3DDC84', sub: '#C8C8C8' },
};

export const DEFAULT_SCHEME: SchemeId = 'navy-rot';

export function isSchemeId(v: unknown): v is SchemeId {
  return typeof v === 'string' && v in SCHEMES;
}

export function applyScheme(id: SchemeId): void {
  const s = SCHEMES[id];
  const root = document.documentElement.style;
  root.setProperty('--head', s.head);
  root.setProperty('--accent', s.accent);
  root.setProperty('--accent-on-head', s.accentOnHead);
  root.setProperty('--sub', s.sub);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.head);
}
