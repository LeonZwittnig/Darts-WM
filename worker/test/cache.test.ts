import { describe, it, expect, beforeEach } from 'vitest';
import { cached, clearCache } from '../src/cache';

describe('cached', () => {
  beforeEach(() => clearCache());

  it('ruft die Quelle innerhalb der TTL nur einmal ab', async () => {
    let calls = 0;
    const load = async () => ++calls;
    expect(await cached('k', 10, load, 0)).toBe(1);
    expect(await cached('k', 10, load, 9_000)).toBe(1);
    expect(calls).toBe(1);
  });

  it('ruft nach Ablauf der TTL neu ab', async () => {
    let calls = 0;
    const load = async () => ++calls;
    await cached('k', 10, load, 0);
    expect(await cached('k', 10, load, 10_001)).toBe(2);
  });

  it('liefert bei Quellenfehler den letzten Stand', async () => {
    await cached('k', 10, async () => 'alt', 0);
    const r = await cached('k', 10, async () => { throw new Error('down'); }, 20_000);
    expect(r).toBe('alt');
  });

  it('wirft den Fehler, wenn es keinen letzten Stand gibt', async () => {
    await expect(cached('x', 10, async () => { throw new Error('down'); }, 0)).rejects.toThrow('down');
  });
});
