import type { Match, PlayerRef } from '../../../shared/api';
import { StarMark } from './Star';

function Line(props: { p: PlayerRef | null; sets: number | null; side: 'home' | 'away'; m: Match; favs: Set<number> }) {
  const { p, m } = props;
  const cls = !p ? 'open' : m.winner === props.side ? 'win' : m.winner ? 'lose' : '';
  return (
    <div class={'line ' + cls}>
      <span class="n">{p ? p.name : 'Noch offen'}</span>
      {p && props.favs.has(p.id) && <StarMark />}
      <span class="s">{props.sets ?? ''}</span>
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
