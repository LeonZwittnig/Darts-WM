import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { ROUND_LABELS, ROUND_ORDER, type Match, type RoundKey } from '../../../shared/api';
import { api as defaultApi, type Api } from '../api';
import { usePoll } from '../usePoll';
import { FavoritesContext } from '../favorites';
import { Placeholder, StatusBanner } from '../components/StatusBanner';
import { MatchLines } from '../components/MatchLines';
import { fmtDay, fmtTime } from '../format';

const note = (m: Match) =>
  m.status === 'live' ? 'Live' : m.status === 'finished' ? 'Beendet' : m.start ? `${fmtDay(m.start)}, ab ${fmtTime(m.start)} Uhr` : 'Termin folgt';

export function Bracket(props: { api?: Api }) {
  const api = props.api ?? defaultApi;
  const { favs } = useContext(FavoritesContext);
  const { data, error, lastOk } = usePoll(() => api.getBracket(), 60_000, []);
  const [round, setRound] = useState<RoundKey | null>(null);
  const selRef = useRef<HTMLButtonElement>(null);
  const active = round ?? data?.currentRound ?? 'r1';

  useEffect(() => {
    selRef.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [data === null]);

  const matches = data?.rounds.find((r) => r.key === active)?.matches ?? [];
  const pairs: Match[][] = [];
  for (let i = 0; i < matches.length; i += 2) pairs.push(matches.slice(i, i + 2));

  return (
    <div>
      <div class="pills">
        {ROUND_ORDER.map((k) => (
          <button type="button" key={k} class="pill" ref={k === active ? selRef : undefined} aria-pressed={k === active} onClick={() => setRound(k)}>
            {ROUND_LABELS[k]}
          </button>
        ))}
      </div>
      <div style={{ marginTop: '12px' }}><StatusBanner error={error} lastOk={lastOk} /></div>
      {!data && <Placeholder error={error} />}
      {data && pairs.length === 0 && (
        <p class="card empty" style={{ marginTop: '16px' }}>Diese Runde ist noch offen. Die Paarungen erscheinen, sobald sie feststehen.</p>
      )}
      <div class="bracket">
        {pairs.map((pair) => (
          <div class="pair" key={pair[0].id}>
            <div class="pair-matches">
              {pair.map((m) => (
                <div class="bmatch" key={m.id}>
                  <div class={'note' + (m.status === 'live' ? ' live' : '')}>{note(m)}</div>
                  <MatchLines m={m} favs={favs} />
                </div>
              ))}
            </div>
            {pair.length === 2 && <><div class="clamp" aria-hidden="true" /><div class="stub" aria-hidden="true" /></>}
          </div>
        ))}
      </div>
    </div>
  );
}
