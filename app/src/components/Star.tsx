export const STAR_PATH = 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z';

/** Kleiner, nicht klickbarer Stern als Markierung. */
export function StarMark(props: { size?: number }) {
  const s = props.size ?? 14;
  return (
    <svg class="star-mark" width={s} height={s} viewBox="0 0 24 24" role="img" aria-label="Favorit">
      <path d={STAR_PATH} />
    </svg>
  );
}

export function Star(props: { on: boolean; name: string; onToggle(): void }) {
  const label = (props.on ? 'Favorit entfernen: ' : 'Als Favorit markieren: ') + props.name;
  return (
    <button type="button" class={'star' + (props.on ? ' on' : '')} aria-pressed={props.on} aria-label={label} onClick={props.onToggle}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d={STAR_PATH} /></svg>
    </button>
  );
}
