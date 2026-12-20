import { useContext } from 'preact/hooks';
import { ROUND_LABELS, type PlayerEntry } from '../../../shared/api';
import { api as defaultApi, type Api } from '../api';
import { usePoll } from '../usePoll';
import { FavoritesContext } from '../favorites';
import { Star } from '../components/Star';
import { Placeholder, StatusBanner } from '../components/StatusBanner';

function PlayerRow(props: { p: PlayerEntry; fav: boolean; onToggle(): void }) {
  const { p } = props;
  const status = p.eliminatedIn ? `Ausgeschieden · ${ROUND_LABELS[p.eliminatedIn]}` : 'Im Turnier';
  return (
    <div class={'player' + (p.eliminatedIn ? ' out' : '')}>
      <span class="seed">{p.seed ?? '–'}</span>
      <div class="info">
        <div class="pn">{p.name}</div>
        <div class="pm">{p.country} · {status}</div>
      </div>
      <Star on={props.fav} name={p.name} onToggle={props.onToggle} />
    </div>
  );
}

export function Ranking(props: { api?: Api }) {
  const api = props.api ?? defaultApi;
  const { favs, toggle } = useContext(FavoritesContext);
  const { data, error, lastOk } = usePoll(() => api.getPlayers(), null, []);
  if (!data) return <Placeholder error={error} />;

  const seeded = data.players.filter((p) => p.seed !== null).sort((a, b) => a.seed! - b.seed!);
  const unseeded = data.players.filter((p) => p.seed === null).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const group = (label: string, list: PlayerEntry[]) =>
    list.length > 0 && (
      <section>
        <h2 class="section-title">{label}</h2>
        <div class="list">
          {list.map((p) => <PlayerRow key={p.id} p={p} fav={favs.has(p.id)} onToggle={() => toggle(p.id)} />)}
        </div>
      </section>
    );

  return (
    <div>
      <StatusBanner error={error} lastOk={lastOk} />
      <p class="hint">Ausgegraut: schon ausgeschieden. Tippe den Stern, um Favoriten zu setzen.</p>
      {group('Gesetzt', seeded)}
      {group('Ungesetzt', unseeded)}
    </div>
  );
}
