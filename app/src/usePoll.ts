import { useEffect, useState } from 'preact/hooks';

export interface PollState<T> { data: T | null; error: boolean; lastOk: number | null }

/**
 * Lädt sofort und danach alle `intervalMs` (null = nur einmal).
 * Im Hintergrund (document.hidden) wird nicht abgerufen.
 * Bei einem Fehler bleiben die letzten Daten erhalten, `error` wird true.
 */
export function usePoll<T>(load: () => Promise<T>, intervalMs: number | null, deps: unknown[]): PollState<T> {
  const [state, setState] = useState<PollState<T>>({ data: null, error: false, lastOk: null });

  useEffect(() => {
    let alive = true;
    setState({ data: null, error: false, lastOk: null });
    const run = async () => {
      if (document.hidden) return;
      try {
        const data = await load();
        if (alive) setState({ data, error: false, lastOk: Date.now() });
      } catch {
        if (alive) setState((s) => ({ ...s, error: true }));
      }
    };
    run();
    const timer = intervalMs ? setInterval(run, intervalMs) : undefined;
    const onVisible = () => { if (!document.hidden) run(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      if (timer) clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, deps);

  return state;
}
