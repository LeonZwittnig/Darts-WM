export interface TabItem { id: string; label: string; icon: string }

export function TabBar(props: { tabs: TabItem[]; active: string; onPick(id: string): void }) {
  return (
    <nav class="tabbar" aria-label="Hauptmenü">
      {props.tabs.map((t) => {
        const on = t.id === props.active;
        return (
          <button type="button" key={t.id} class={'tab' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined} onClick={() => props.onPick(t.id)}>
            <span class="tab-bar" aria-hidden="true" />
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            <span class="tab-label">{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
