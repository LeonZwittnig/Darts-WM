import { describe, it, expect, beforeEach } from 'vitest';
import { loadFavorites, saveFavorites, loadScheme, saveScheme } from '../storage';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('speichert und lädt Favoriten', () => {
    saveFavorites(new Set([3, 7]));
    expect([...loadFavorites()].sort()).toEqual([3, 7]);
  });

  it('liefert leere Favoriten bei kaputtem JSON', () => {
    localStorage.setItem('dwm.favorites', '{kaputt');
    expect(loadFavorites().size).toBe(0);
  });

  it('ignoriert Einträge, die keine Zahlen sind', () => {
    localStorage.setItem('dwm.favorites', JSON.stringify([1, 'x', null]));
    expect([...loadFavorites()]).toEqual([1]);
  });

  it('nutzt Navy / Rot als Standard und bei unbekannter ID', () => {
    expect(loadScheme()).toBe('navy-rot');
    localStorage.setItem('dwm.scheme', 'pink');
    expect(loadScheme()).toBe('navy-rot');
  });

  it('merkt sich das gewählte Farbschema', () => {
    saveScheme('schwarz-gruen');
    expect(loadScheme()).toBe('schwarz-gruen');
  });
});
