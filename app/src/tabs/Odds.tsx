import { useContext } from 'preact/hooks';
import { api as defaultApi, type Api } from '../api';
import { usePoll } from '../usePoll';
import { FavoritesContext } from '../favorites';
import { StarMark } from '../components/Star';
import { Placeholder, StatusBanner } from '../components/StatusBanner';
import { fmtDay, fmtTime } from '../format';

const pct = (p: number) => `${p.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`;

export function Odds(props: { api?: Api }) {
  const api = props.api ?? defaultApi;
  const { favs } = useContext(FavoritesContext);
  const { data, error, lastOk } = usePoll(() => api.getOdds(), null, []);
  if (!data) return <Placeholder error={error} />;
  const max = Math.max(...data.entries.map((e) => e.percent), 1);

  return (
    <div>
      <StatusBanner error={error} lastOk={lastOk} />
      <p class="card hint" style={{ margin: 0 }}>
        Durchschnitt aus {data.bookmakers} Wettanbietern. Die Marge der Anbieter ist herausgerechnet. Nur zur Übersicht, keine Wettempfehlung.
      </p>
      <div class="card" style={{ marginTop: '12px', padding: '4px 14px' }}>
        {data.entries.length === 0 && <p class="empty">Gerade liegen keine Quoten vor.</p>}
        {data.entries.map((e, i) => {
          const fav = e.playerId !== null && favs.has(e.playerId);
          return (
            <div key={e.name} class={'odds-row' + (fav ? ' fav' : '')}>
              <div class="odds-top">
                <span class="rk">{i + 1}</span>
                <span class="on">{e.name}{fav && <StarMark />}</span>
                <span class="pc">{pct(e.percent)}</span>
              </div>
              <div class="track"><div class="fill" style={{ width: `${Math.round((e.percent / max) * 1000) / 10}%` }} /></div>
            </div>
          );
        })}
      </div>
      <p class="source">Stand: {fmtDay(data.updatedAt)}, {fmtTime(data.updatedAt)} Uhr · Quelle: {data.source}</p>
    </div>
  );
}
