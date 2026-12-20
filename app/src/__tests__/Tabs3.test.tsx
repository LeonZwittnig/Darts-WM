import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/preact';
import { Ranking } from '../tabs/Ranking';
import { Bracket } from '../tabs/Bracket';
import { FavoritesProvider } from '../favorites';
import { createApi } from '../api';

const api = createApi('mock');
const wrap = (el: preact.JSX.Element) => render(<FavoritesProvider>{el}</FavoritesProvider>);

describe('Rangliste', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('graut Ausgeschiedene aus und nennt die Runde', async () => {
    const { container } = wrap(<Ranking api={api} />);
    await screen.findByText('Luke Littler');
    const row = screen.getByText('Ross Smith').closest('.player')!;
    expect(row.classList.contains('out')).toBe(true);
    expect(row.textContent).toContain('Ausgeschieden · 2. Runde');
    expect(screen.getByText('Luke Littler').closest('.player')!.classList.contains('out')).toBe(false);
    expect(container.querySelectorAll('.section-title')[0].textContent).toBe('Gesetzt');
  });

  it('sortiert Gesetzte nach Setzplatz und Ungesetzte alphabetisch', async () => {
    const { container } = wrap(<Ranking api={api} />);
    await screen.findByText('Luke Littler');
    const lists = container.querySelectorAll('.list');
    const seeded = [...lists[0].querySelectorAll('.pn')].map((e) => e.textContent);
    const unseeded = [...lists[1].querySelectorAll('.pn')].map((e) => e.textContent);
    expect(seeded[0]).toBe('Luke Littler');
    expect(seeded[15]).toBe('Martin Schindler');
    expect(unseeded).toEqual([...unseeded].sort((a, b) => a!.localeCompare(b!, 'de')));
  });

  it('übersteht gespeicherte Favoriten, die nicht mehr in der Liste sind', async () => {
    localStorage.setItem('dwm.favorites', '[999, 16]');
    wrap(<Ranking api={api} />);
    await screen.findByText('Luke Littler');
    expect(screen.getByRole('button', { name: 'Favorit entfernen: Martin Schindler' })).toBeTruthy();
  });

  it('setzt per Stern einen Favoriten', async () => {
    wrap(<Ranking api={api} />);
    await screen.findByText('Luke Littler');
    fireEvent.click(screen.getByRole('button', { name: 'Als Favorit markieren: Luke Littler' }));
    expect(JSON.parse(localStorage.getItem('dwm.favorites')!)).toEqual([1]);
  });
});

describe('Turnierbaum', () => {
  afterEach(cleanup);

  it('startet auf der aktuellen Runde', async () => {
    wrap(<Bracket api={api} />);
    expect(await screen.findByText('Rob Cross')).toBeTruthy();
    expect(screen.getByRole('button', { name: '3. Runde' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('nennt bei geplanten Spielen den Beginn der Session', async () => {
    wrap(<Bracket api={api} />);
    expect(await screen.findByText('So. 20.12., ab 21:00 Uhr')).toBeTruthy();
  });

  it('zeigt offene Gegner als „Noch offen“', async () => {
    wrap(<Bracket api={api} />);
    await screen.findByText('Rob Cross');
    fireEvent.click(screen.getByRole('button', { name: 'Achtelfinale' }));
    expect(screen.getAllByText('Noch offen').length).toBeGreaterThan(0);
  });

  it('zeigt „Termin folgt“ ohne bekannte Startzeit', async () => {
    const b = await api.getBracket();
    const custom = { ...api, getBracket: async () => ({ ...b, rounds: b.rounds.map((r) => ({ ...r, matches: r.matches.map((m) => ({ ...m, start: 0, status: 'scheduled' as const })) })) }) };
    wrap(<Bracket api={custom} />);
    expect((await screen.findAllByText('Termin folgt')).length).toBeGreaterThan(0);
  });

  it('meldet eine Runde ohne Paarungen', async () => {
    wrap(<Bracket api={api} />);
    await screen.findByText('Rob Cross');
    fireEvent.click(screen.getByRole('button', { name: '1. Runde' }));
    expect(screen.getByText('Diese Runde ist noch offen. Die Paarungen erscheinen, sobald sie feststehen.')).toBeTruthy();
  });
});
