import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchWikitext, WIKI_URL } from '../wiki/source';

describe('fetchWikitext', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fragt die Wikipedia-API mit origin=* und liefert Text und Bearbeitungszeit', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({
      query: { pages: [{ title: '2027 PDC World Darts Championship', revisions: [{ timestamp: '2026-12-20T18:00:00Z', slots: { main: { content: '==Schedule==' } } }] }] },
    })));
    vi.stubGlobal('fetch', f);
    const r = await fetchWikitext();
    expect(WIKI_URL).toContain('origin=*');
    expect(WIKI_URL).toContain('titles=2027_PDC_World_Darts_Championship');
    expect(f.mock.calls[0][0]).toBe(WIKI_URL);
    expect(r).toEqual({ text: '==Schedule==', revision: Date.UTC(2026, 11, 20, 18) });
  });

  it('wirft, wenn die Seite fehlt', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ query: { pages: [{ missing: true }] } })));
    await expect(fetchWikitext()).rejects.toThrow();
  });

  it('wirft bei HTTP-Fehler', async () => {
    vi.stubGlobal('fetch', async () => new Response('x', { status: 429 }));
    await expect(fetchWikitext()).rejects.toThrow();
  });
});
