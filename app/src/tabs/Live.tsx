import { useContext } from 'preact/hooks';
import { ROUND_LABELS, type LiveMatch, type Match, type PlayerRef } from '../../../shared/api';
import { api as defaultApi, type Api } from '../api';
import { usePoll } from '../usePoll';
import { FavoritesContext } from '../favorites';
import { StarMark } from '../components/Star';
import { Placeholder, StatusBanner } from '../components/StatusBanner';
import { pairName } from '../components/MatchLines';
import { berlinDate } from '../dates';
import { fmtDay, fmtTime } from '../format';

function Row(props: { p: PlayerRef | null; sets: number | null; legs: number | null; rest: number | null; throws: boolean; showRest: boolean; fav: boolean }) {
  const { p } = props;
  return (
    <>
      <div class="who">
        <span class={'dot' + (props.throws ? ' on' : '')} aria-hidden="true" />
        <div style={{ minWidth: 0 }}>
          <div class="who-name">{p?.name ?? 'Noch offen'}{props.fav && <StarMark />}</div>
          {p && <div class="who-meta">{p.country}{p.seed !== null ? ` · Nr. ${p.seed}` : ''}</div>}
        </div>
      </div>
      <span class="sets">{props.sets ?? '–'}</span>
      <span class="legs">{props.legs ?? '–'}</span>
      {props.showRest && <span class={'rest' + (props.throws ? ' on' : '')}>{props.rest ?? '–'}</span>}
    </>
  );
}

function Scoreboard(props: { m: LiveMatch; favs: Set<number> }) {
  const { m, favs } = props;
  const showRest = m.homeRest !== null || m.awayRest !== null;
  const thrower = m.thrower === 'home' ? m.home : m.thrower === 'away' ? m.away : null;
  const leg = m.homeLegs !== null && m.awayLegs !== null ? m.homeLegs + m.awayLegs + 1 : null;
  const round = ROUND_LABELS[m.roundKey] + (m.bestOf ? ` · Best of ${m.bestOf} Sätze` : '');
  return (
    <section class="card">
      <div class="live-top"><span class="badge">LIVE</span><span class="live-round">{round}</span></div>
      <div class={'score' + (showRest ? '' : ' no-rest')}>
        <span class="col">SPIELER</span><span class="col">SÄTZE</span><span class="col">LEGS</span>
        {showRest && <span class="col">REST</span>}
        <Row p={m.home} sets={m.homeSets} legs={m.homeLegs} rest={m.homeRest} throws={m.thrower === 'home'} showRest={showRest} fav={!!m.home && favs.has(m.home.id)} />
        <Row p={m.away} sets={m.awaySets} legs={m.awayLegs} rest={m.awayRest} throws={m.thrower === 'away'} showRest={showRest} fav={!!m.away && favs.has(m.away.id)} />
      </div>
      {m.stats.length === 0 && !m.homeSets && !m.awaySets && !m.homeLegs && !m.awayLegs && (
        <p class="live-foot">Zwischenstand folgt, sobald Wikipedia ihn einträgt.</p>
      )}
      {thrower && (
        <p class="live-foot">
          {thrower.name} wirft{m.currentSet !== null ? ` · ${m.currentSet}. Satz` : ''}{leg !== null ? `, Leg ${leg}` : ''}
        </p>
      )}
    </section>
  );
}

function Stats(props: { m: LiveMatch }) {
  const { m } = props;
  if (m.stats.length === 0) return null;
  return (
    <section class="card">
      <h2>Statistik</h2>
      <div class="stats">
        <span class="h">{m.home?.name.split(' ').pop()}</span><span /><span class="h r">{m.away?.name.split(' ').pop()}</span>
        {m.stats.map((s) => (
          <>
            <span class={'v' + (s.better === 'home' ? ' best' : '')}>{s.home}</span>
            <span class="l">{s.label}</span>
            <span class={'v r' + (s.better === 'away' ? ' best' : '')}>{s.away}</span>
          </>
        ))}
      </div>
    </section>
  );
}

function NextList(props: { next: Match[]; favs: Set<number>; title: string; today: string; after: number | null }) {
  if (props.next.length === 0) return null;
  // Wikipedia kennt nur den Beginn der Session. Folgespiele derselben Session heißen „danach“.
  let prev = props.after;
  return (
    <section class="card">
      <h2>{props.title}</h2>
      {props.next.map((m) => {
        const same = m.start === prev;
        prev = m.start;
        return (
        <div class="next-row" key={m.id}>
          <span class="next-time">
            {same ? <span class="after">danach</span> : fmtTime(m.start)}
            {!same && berlinDate(m.start) !== props.today && <small>{fmtDay(m.start)}</small>}
          </span>
          <span class="next-label">{pairName(m)}</span>
          {[m.home, m.away].some((p) => p && props.favs.has(p.id)) && <StarMark size={16} />}
        </div>
        );
      })}
    </section>
  );
}

export function Live(props: { api?: Api; now?: () => number }) {
  const api = props.api ?? defaultApi;
  const now = props.now ?? Date.now;
  const { favs } = useContext(FavoritesContext);
  const { data, error, lastOk } = usePoll(() => api.getLive(), 15_000, []);
  if (!data) return <Placeholder error={error} />;
  const today = berlinDate(now());
  const first = data.next[0];
  return (
    <div class="stack">
      <StatusBanner error={error} lastOk={lastOk} />
      {data.live ? (
        <>
          <Scoreboard m={data.live} favs={favs} />
          <Stats m={data.live} />
        </>
      ) : (
        <section class="card">
          <h2>Gerade läuft kein Match.</h2>
          <p class="hint" style={{ margin: 0 }}>
            {first ? `Nächstes Match: ${fmtDay(first.start)}, ${fmtTime(first.start)} Uhr` : 'Es ist kein weiteres Match angesetzt.'}
          </p>
        </section>
      )}
      <NextList next={data.next} favs={favs} today={today} title={data.live ? 'Als Nächstes' : 'Die nächsten Matches'} after={data.live?.start ?? null} />
      <p class="source">Quelle: Wikipedia · Stand {fmtTime(data.updatedAt)} Uhr</p>
    </div>
  );
}
