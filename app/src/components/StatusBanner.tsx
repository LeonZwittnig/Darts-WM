const hhmm = (t: number) =>
  new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(t);

/** Hinweis bei Abruffehler. Ohne Fehler wird nichts angezeigt. */
export function StatusBanner(props: { error: boolean; lastOk: number | null }) {
  if (!props.error) return null;
  const text = props.lastOk !== null
    ? `Daten gerade nicht erreichbar – Stand: ${hhmm(props.lastOk)}`
    : 'Daten gerade nicht erreichbar. Die App versucht es gleich erneut.';
  return <p class="banner" role="status">{text}</p>;
}

/** Ladezustand bzw. Fehler ohne Daten. */
export function Placeholder(props: { error: boolean }) {
  return (
    <p class="card empty" role="status">
      {props.error ? 'Daten gerade nicht erreichbar. Die App versucht es gleich erneut.' : 'Lädt …'}
    </p>
  );
}
