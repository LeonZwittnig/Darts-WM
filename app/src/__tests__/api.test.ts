import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createApi } from '../api';

const text = readFileSync(join(__dirname, 'fixtures/wiki-2026-12-20.txt'), 'utf8');
const wikiResponse = () => new Response(JSON.stringify({
  query: { pages: [{ revisions: [{ timestamp: '2026-12-20T18:00:00Z', slots: { main: { content: text } } }] }] },
}));

describe('createApi wikipedia', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('leitet alle Ansichten aus einem Abruf ab', async () => {
    const f = vi.fn(async () => wikiResponse());
    vi.stubGlobal('fetch', f);
    let now = Date.UTC(2026, 11, 20, 19, 30);
    const api = createApi('wikipedia', () => now);
    expect((await api.getPlayers()).players.length).toBe(128);
    expect(await api.getDays()).toContain('2026-12-27');
    const day = await api.getDay('2026-12-20');
    expect(day.updatedAt).toBe(Date.UTC(2026, 11, 20, 18));
    expect((await api.getLive()).live?.home?.name).toBe('Kevin Doets');
    expect((await api.getBracket()).rounds.length).toBe(7);
    expect(f).toHaveBeenCalledTimes(1);
    now += 119_000;
    await api.getLive();
    expect(f).toHaveBeenCalledTimes(1);
    now += 2_000;
    await api.getLive();
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('markiert das laufende Spiel auch im Turnierbaum', async () => {
    vi.stubGlobal('fetch', async () => wikiResponse());
    const api = createApi('wikipedia', () => Date.UTC(2026, 11, 20, 19, 30));
    const r2 = (await api.getBracket()).rounds.find((r) => r.key === 'r2')!;
    expect(r2.matches.find((m) => m.id === 69)?.status).toBe('live');
    expect(r2.matches.find((m) => m.id === 70)?.status).toBe('scheduled');
  });

  it('wirft bei einem Abruffehler', async () => {
    vi.stubGlobal('fetch', async () => new Response('x', { status: 503 }));
    await expect(createApi('wikipedia').getLive()).rejects.toThrow();
  });

  it('ruft nach einem Fehler beim nächsten Mal erneut ab', async () => {
    let fail = true;
    vi.stubGlobal('fetch', async () => (fail ? new Response('x', { status: 503 }) : wikiResponse()));
    const api = createApi('wikipedia');
    await expect(api.getPlayers()).rejects.toThrow();
    fail = false;
    expect((await api.getPlayers()).players.length).toBe(128);
  });
});

describe('createApi mock', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('liefert Beispieldaten ohne Netz', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    const api = createApi('mock');
    expect((await api.getPlayers()).players.length).toBeGreaterThan(10);
    expect((await api.getBracket()).rounds.length).toBe(7);
    expect((await api.getDays()).length).toBeGreaterThan(5);
    expect(f).not.toHaveBeenCalled();
  });
});
