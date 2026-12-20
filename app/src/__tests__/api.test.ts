import { describe, it, expect, vi, afterEach } from 'vitest';
import { createApi } from '../api';

describe('createApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('ruft den Worker unter /api/… ab', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ date: '2026-12-20', sessions: [], updatedAt: 1 })));
    vi.stubGlobal('fetch', f);
    const api = createApi('https://w.example');
    const day = await api.getDay('2026-12-20');
    expect(f).toHaveBeenCalledWith('https://w.example/api/day?date=2026-12-20');
    expect(day.date).toBe('2026-12-20');
  });

  it('wirft bei einer Fehlerantwort', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"error":"x"}', { status: 502 }));
    await expect(createApi('https://w.example').getLive()).rejects.toThrow();
  });

  it('liefert im Modus mock Beispieldaten ohne Netz', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    const api = createApi('mock');
    expect((await api.getPlayers()).players.length).toBeGreaterThan(10);
    expect((await api.getBracket()).rounds.length).toBe(7);
    expect(f).not.toHaveBeenCalled();
  });
});
