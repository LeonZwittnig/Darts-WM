import { describe, it, expect } from 'vitest';
import { SCHEMES, applyScheme } from '../theme';

describe('theme', () => {
  it('kennt genau drei Farbschemen mit den Werten aus dem Design', () => {
    expect(Object.keys(SCHEMES)).toEqual(['navy-rot', 'gruen-rot', 'schwarz-gruen']);
    expect(SCHEMES['navy-rot']).toMatchObject({ label: 'Navy / Rot', head: '#0E1B2C', accent: '#C8102E' });
    expect(SCHEMES['gruen-rot']).toMatchObject({ label: 'Grün / Rot', head: '#0B3A2C', accent: '#C8102E' });
    expect(SCHEMES['schwarz-gruen']).toMatchObject({ label: 'Schwarz / Grün', head: '#141414', accent: '#187A43' });
  });

  it('setzt CSS-Variablen und theme-color', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000">';
    applyScheme('schwarz-gruen');
    const s = document.documentElement.style;
    expect(s.getPropertyValue('--accent')).toBe('#187A43');
    expect(s.getPropertyValue('--head')).toBe('#141414');
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe('#141414');
  });
});
