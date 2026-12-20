import { useEffect, useState } from 'preact/hooks';
import { Header } from './components/Header';
import { TabBar } from './components/TabBar';
import { Settings } from './components/Settings';
import { FavoritesProvider } from './favorites';
import { TABS } from './tabs';
import { applyScheme, type SchemeId } from './theme';
import { loadScheme, saveScheme } from './storage';

const tabFromHash = () => {
  const id = location.hash.replace('#', '');
  return TABS.some((t) => t.id === id) ? id : 'live';
};

export function App() {
  const [tab, setTab] = useState(tabFromHash);
  const [scheme, setScheme] = useState<SchemeId>(loadScheme);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => applyScheme(scheme), [scheme]);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const pick = (id: string) => {
    setTab(id);
    history.replaceState(null, '', '#' + id);
  };
  const pickScheme = (id: SchemeId) => {
    saveScheme(id);
    setScheme(id);
  };

  const cur = TABS.find((t) => t.id === tab)!;
  const View = cur.View;
  return (
    <FavoritesProvider>
      <div class="app">
        <Header title={cur.title} sub={cur.sub} onSettings={() => setSettingsOpen(true)} />
        <main class="content" key={cur.id}>
          <View />
        </main>
        <TabBar tabs={TABS} active={cur.id} onPick={pick} />
        {settingsOpen && <Settings scheme={scheme} onPick={pickScheme} onClose={() => setSettingsOpen(false)} />}
      </div>
    </FavoritesProvider>
  );
}
