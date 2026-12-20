import type { BracketResponse, DayResponse, LiveResponse, OddsResponse, PlayersResponse } from '../../shared/api';

export interface Env { ALLOWED_ORIGINS: string; ODDS_API_KEY?: string }

export interface Sources {
  day(date: string): Promise<DayResponse>;
  live(): Promise<LiveResponse>;
  players(): Promise<PlayersResponse>;
  bracket(): Promise<BracketResponse>;
  odds(): Promise<OddsResponse>;
}

/** Quelle ist nicht eingerichtet (z. B. kein Quoten-Schlüssel) → 503. */
export class UnavailableError extends Error {}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('Origin');
  const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, extra: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}

export async function handle(req: Request, env: Env, src: Sources): Promise<Response> {
  const cors = corsHeaders(req, env);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'GET') return json({ error: 'Methode nicht erlaubt' }, 405, cors);

  const url = new URL(req.url);
  let load: (() => Promise<unknown>) | null = null;
  switch (url.pathname) {
    case '/api/day': {
      const date = url.searchParams.get('date') ?? '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'Ungültiges Datum' }, 400, cors);
      load = () => src.day(date);
      break;
    }
    case '/api/live': load = () => src.live(); break;
    case '/api/players': load = () => src.players(); break;
    case '/api/bracket': load = () => src.bracket(); break;
    case '/api/odds': load = () => src.odds(); break;
  }
  if (!load) return json({ error: 'Nicht gefunden' }, 404, cors);

  try {
    return json(await load(), 200, cors);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return json({ error: msg }, e instanceof UnavailableError ? 503 : 502, cors);
  }
}
