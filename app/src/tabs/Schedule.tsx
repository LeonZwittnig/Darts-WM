import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { api as defaultApi, type Api } from '../api';
import { usePoll } from '../usePoll';
import { FavoritesContext } from '../favorites';
import { Placeholder, StatusBanner } from '../components/StatusBanner';
import { MatchLines, STATUS_TEXT } from '../components/MatchLines';
import { STAR_PATH } from '../components/Star';
import { berlinDate, defaultDay, wmDays } from '../dates';
import { dayParts, fmtLongDay, fmtTime } from '../format';
import { ROUND_LABELS } from '../../../shared/api';

export function Schedule(props: { api?: Api; now?: () => number }) {
  const api = props.api ?? defaultApi;
  const now = props.now ?? Date.now;
  const today = berlinDate(now());
  const dayList = usePoll(() => api.getDays(), null, []).data ?? wmDays();
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? defaultDay(now(), dayList);
  const [favOnly, setFavOnly] = useState(false);
  const { favs } = useContext(FavoritesContext);
  const { data, error, lastOk } = usePoll(() => api.getDay(day), day === today ? 60_000 : null, [day]);
  const selRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selRef.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [dayList.length]);

  const sessions = (data?.sessions ?? [])
    .map((s) => ({
      ...s,
      matches: s.matches.filter((m) => !favOnly || [m.home, m.away].some((p) => p && favs.has(p.id))),
    }))
    .filter((s) => s.matches.length > 0);

  let empty = '';
  if (data && sessions.length === 0) {
    if (favOnly && data.sessions.length > 0) {
      empty = day === today ? 'Heute spielt keiner deiner Favoriten.' : 'An diesem Tag spielt keiner deiner Favoriten.';
    } else {
      empty = 'An diesem Tag gibt es keine Spiele.';
    }
  }

  return (
    <div>
      <div class="days">
        {dayList.map((d) => {
          const { wd, dn, dm } = dayParts(d);
          const isToday = d === today;
          return (
            <button type="button" key={d} class="day" ref={d === day ? selRef : undefined} aria-pressed={d === day}
              aria-label={`${isToday ? 'Heute, ' : ''}${wd} ${dm}`} onClick={() => setPicked(d)}>
              <span class="wd">{isToday ? 'Heute' : wd}</span>
              <span class="dn">{dn}</span>
            </button>
          );
        })}
      </div>
      <div class="filter-row">
        <span class="day-label">{fmtLongDay(day)}</span>
        <button type="button" class="pill" aria-pressed={favOnly} onClick={() => setFavOnly(!favOnly)}>
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d={STAR_PATH} /></svg>
          Nur Favoriten
        </button>
      </div>
      <StatusBanner error={error} lastOk={lastOk} />
      {!data && <Placeholder error={error} />}
      {empty && <p class="card empty">{empty}</p>}
      {sessions.map((s) => (
        <section key={s.label}>
          <h2 class="section-title">{s.label} <span>· ab {fmtTime(s.matches[0].start)} Uhr</span></h2>
          <div class="matches">
            {s.matches.map((m) => (
              <div key={m.id} class={'match' + (m.status === 'live' ? ' live' : '')}>
                <div class="match-head">
                  <span class="match-meta">Nr. {m.id} · {ROUND_LABELS[m.roundKey]}</span>
                  <span class={'status ' + m.status}>{STATUS_TEXT[m.status]}</span>
                </div>
                <MatchLines m={m} favs={favs} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
