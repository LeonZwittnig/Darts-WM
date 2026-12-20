import type { Env, Sources } from './router';
import { UnavailableError } from './router';

// Wird in Task 2 mit den Sofascore-Abrufen gefüllt.
export function makeSources(_env: Env): Sources {
  const todo = async (): Promise<never> => { throw new UnavailableError('Datenquelle noch nicht verbunden'); };
  return { day: todo, live: todo, players: todo, bracket: todo, odds: todo };
}
