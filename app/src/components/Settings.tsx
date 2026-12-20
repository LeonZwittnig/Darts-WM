import { SCHEMES, type SchemeId } from '../theme';

export function Settings(props: { scheme: SchemeId; onPick(id: SchemeId): void; onClose(): void }) {
  return (
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div class="sheet-head">
        <h2 id="settings-title">Einstellungen</h2>
        <button type="button" class="close" onClick={props.onClose}>Schließen</button>
      </div>
      <fieldset class="card schemes">
        <legend>Farbschema</legend>
        {(Object.keys(SCHEMES) as SchemeId[]).map((id) => {
          const s = SCHEMES[id];
          return (
            <label key={id} class="scheme">
              <input type="radio" name="scheme" value={id} checked={props.scheme === id} onChange={() => props.onPick(id)} />
              <span class="swatch" aria-hidden="true">
                <span style={{ background: s.head }} /><span style={{ background: s.accent }} />
              </span>
              <span>{s.label}</span>
            </label>
          );
        })}
      </fieldset>
      <p class="note">Daten: Sofascore (inoffiziell) · Titelchancen: Durchschnitt mehrerer Wettanbieter. Alle Angaben ohne Gewähr.</p>
    </div>
  );
}
