import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { useContext } from 'preact/hooks';
import { App } from '../App';
import { FavoritesContext, FavoritesProvider } from '../favorites';
import { Star } from '../components/Star';

describe('App-Hülle', () => {
  beforeEach(() => { localStorage.clear(); location.hash = ''; });
  afterEach(cleanup);

  it('zeigt fünf Reiter in fester Reihenfolge', () => {
    render(<App />);
    const labels = screen.getAllByRole('button').filter((b) => b.closest('nav')).map((b) => b.textContent);
    expect(labels).toEqual(['Live', 'Spielplan', 'Rangliste', 'Titelchancen', 'Turnierbaum']);
  });

  it('wechselt per Klick auf Spielplan Hash und Titel', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Spielplan' }));
    expect(location.hash).toBe('#spielplan');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Spielplan');
  });

  it('startet auf dem Reiter aus dem Hash', () => {
    location.hash = '#turnierbaum';
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Turnierbaum');
  });

  it('wählt in den Einstellungen Schwarz / Grün und merkt es sich', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
    fireEvent.click(screen.getByLabelText('Schwarz / Grün'));
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#187A43');
    cleanup();
    render(<App />);
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#187A43');
  });
});

describe('Favoriten', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  function Probe() {
    const { favs, toggle } = useContext(FavoritesContext);
    return <Star on={favs.has(16)} name="Martin Schindler" onToggle={() => toggle(16)} />;
  }

  it('schaltet einen Favoriten per Stern um und speichert ihn', () => {
    render(<FavoritesProvider><Probe /></FavoritesProvider>);
    const star = screen.getByRole('button', { name: 'Als Favorit markieren: Martin Schindler' });
    fireEvent.click(star);
    expect(JSON.parse(localStorage.getItem('dwm.favorites')!)).toEqual([16]);
    expect(screen.getByRole('button', { name: 'Favorit entfernen: Martin Schindler' }).getAttribute('aria-pressed')).toBe('true');
  });
});
