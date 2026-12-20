import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, waitFor, act } from '@testing-library/preact';
import { usePoll } from '../usePoll';

function Probe(props: { load: () => Promise<number>; ms: number | null; out: { v?: ReturnType<typeof usePoll<number>> } }) {
  props.out.v = usePoll(props.load, props.ms, []);
  return null;
}

describe('usePoll', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });

  it('lädt sofort und meldet lastOk', async () => {
    const out: { v?: any } = {};
    render(<Probe load={async () => 5} ms={null} out={out} />);
    await waitFor(() => expect(out.v.data).toBe(5));
    expect(out.v.error).toBe(false);
    expect(out.v.lastOk).toBeTypeOf('number');
  });

  it('behält die Daten bei einem späteren Fehler und setzt error', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let n = 0;
    const load = async () => { n++; if (n > 1) throw new Error('down'); return 7; };
    const out: { v?: any } = {};
    render(<Probe load={load} ms={1000} out={out} />);
    await waitFor(() => expect(out.v.data).toBe(7));
    await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
    await waitFor(() => expect(out.v.error).toBe(true));
    expect(out.v.data).toBe(7);
  });

  it('ruft nicht ab, solange die App im Hintergrund ist', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let n = 0;
    const out: { v?: any } = {};
    render(<Probe load={async () => ++n} ms={1000} out={out} />);
    await waitFor(() => expect(n).toBe(1));
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    await act(async () => { await vi.advanceTimersByTimeAsync(3500); });
    expect(n).toBe(1);
  });
});
