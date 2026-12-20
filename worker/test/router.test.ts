import { describe, it, expect } from 'vitest';
import { handle, type Sources } from '../src/router';

const env = { ALLOWED_ORIGINS: 'https://leonzwittnig.github.io,http://localhost:5173' };
const ok: Sources = {
  day: async (date) => ({ date, sessions: [], updatedAt: 1 }),
  live: async () => ({ live: null, next: [], updatedAt: 1 }),
  players: async () => ({ players: [], updatedAt: 1 }),
  bracket: async () => ({ rounds: [], currentRound: 'r1', updatedAt: 1 }),
  odds: async () => ({ entries: [], bookmakers: 0, source: 'sofascore', updatedAt: 1 }),
};
const req = (path: string, origin = 'https://leonzwittnig.github.io') =>
  new Request(`https://w.example${path}`, { headers: { Origin: origin } });

describe('router', () => {
  it('liefert den Spieltag als JSON', async () => {
    const r = await handle(req('/api/day?date=2026-12-20'), env, ok);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ date: '2026-12-20', sessions: [], updatedAt: 1 });
  });

  it('lehnt ein ungültiges Datum mit 400 ab', async () => {
    const r = await handle(req('/api/day?date=20.12.2026'), env, ok);
    expect(r.status).toBe(400);
  });

  it('setzt CORS nur für erlaubte Origins', async () => {
    const good = await handle(req('/api/live'), env, ok);
    expect(good.headers.get('Access-Control-Allow-Origin')).toBe('https://leonzwittnig.github.io');
    const bad = await handle(req('/api/live', 'https://evil.example'), env, ok);
    expect(bad.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('meldet einen Quellenfehler als 502 mit error-Feld', async () => {
    const r = await handle(req('/api/players'), env, { ...ok, players: async () => { throw new Error('403'); } });
    expect(r.status).toBe(502);
    expect(await r.json()).toHaveProperty('error');
  });

  it('meldet fehlende Quoten-Quelle als 503', async () => {
    const r = await handle(req('/api/odds'), env, { ...ok, odds: async () => { throw new UnavailableError('kein Schlüssel'); } });
    expect(r.status).toBe(503);
  });

  it('antwortet auf unbekannte Pfade mit 404', async () => {
    const r = await handle(req('/api/foo'), env, ok);
    expect(r.status).toBe(404);
  });

  it('beantwortet Preflight-Anfragen', async () => {
    const r = await handle(new Request('https://w.example/api/live', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } }), env, ok);
    expect(r.status).toBe(204);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
  });
});

import { UnavailableError } from '../src/router';
