import type { Match, PlayerRef } from '../../../shared/api';
import { StarMark } from './Star';

const CHECK = 'M5 12.5l4.5 4.5L19 7.5';

function Line(props: { p: PlayerRef | null; sets: number | null; side: 'home' | 'away'; m: Match; favs: Set<number> }) {
  const { p, m } = props;
  const won = m.winner === props.side;
  const cls = !p ? 'open' : won ? 'win' : m.winner ? 'lose' : '';
  return (
    <div class={'line ' + cls}>
      <span class="w" aria-hidden="true">
        {won && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d={CHECK} /></svg>
        )}
      </span>
      <span class="n">{p ? p.name : 'Noch offen'}</span>
      {p?.seed != null && <span class="seed-tag" aria-label={`Setzplatz ${p.seed}`}>{p.seed}</span>}
      {p && props.favs.has(p.id) && <StarMark />}
      <span class="s" aria-label={won ? `${props.sets ?? ''}, Sieger` : undefined}>{props.sets ?? ''}</span>
    </div>
  );
}

export function MatchLines(props: { m: Match; favs: Set<number> }) {
  const { m } = props;
  return (
    <div class="lines">
      <Line p={m.home} sets={m.homeSets} side="home" m={m} favs={props.favs} />
      <Line p={m.away} sets={m.awaySets} side="away" m={m} favs={props.favs} />
    </div>
  );
}

export const STATUS_TEXT: Record<Match['status'], string> = { scheduled: 'GEPLANT', live: 'LIVE', finished: 'BEENDET' };

export const pairName = (m: Match) => `${m.home?.name ?? 'Noch offen'} – ${m.away?.name ?? 'Noch offen'}`;
