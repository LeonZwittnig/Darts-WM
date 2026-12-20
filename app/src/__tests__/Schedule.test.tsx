import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/preact';
import { Schedule } from '../tabs/Schedule';
import { FavoritesProvider } from '../favorites';
import { createApi } from '../api';
import { wmDays, defaultDay } from '../dates';

const api = createApi('mock');
const now = () => Date.UTC(2026, 11, 20, 18, 0);
const ui = () => render(<FavoritesProvider><Schedule api={api} now={now} /></FavoritesProvider>);

describe('WM-Tage', () => {
  it('reichen vom 11.12. bis 03.01. ohne 24.–27.12.', () => {
    const d = wmDays();
    expect(d[0]).toBe('2026-12-11');
    expect(d[d.length - 1]).toBe('2027-01-03');
    expect(d).not.toContain('2026-12-24');
    expect(d).toContain('2026-12-27');
  });

  it('wählen heute oder den nächstliegenden Spieltag aus der Liste', () => {
    const list = ['2026-12-11', '2026-12-20', '2026-12-27', '2027-01-03'];
    expect(defaultDay(Date.UTC(2026, 11, 20, 12), list)).toBe('2026-12-20');
    expect(defaultDay(Date.UTC(2026, 11, 25, 12), list)).toBe('2026-12-27');
    expect(defaultDay(Date.UTC(2026, 10, 1), list)).toBe('2026-12-11');
    expect(defaultDay(Date.UTC(2027, 1, 1), list)).toBe('2027-01-03');
  });
});

describe('Spielplan', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('zeigt Sessions und markiert das laufende Spiel', async () => {
    const { container } = ui();
    expect(await screen.findByText('Nachmittag')).toBeTruthy();
    expect(screen.getByText('Abend')).toBeTruthy();
    const live = container.querySelector('.match.live')!;
    expect(live.textContent).toContain('Martin Schindler');
    expect(live.textContent).toContain('LIVE');
  });

  it('meldet, wenn heute kein Favorit spielt', async () => {
    ui();
    await screen.findByText('Nachmittag');
    fireEvent.click(screen.getByRole('button', { name: /Nur Favoriten/ }));
    expect(screen.getByText('Heute spielt keiner deiner Favoriten.')).toBeTruthy();
  });

  it('filtert auf Favoriten', async () => {
    localStorage.setItem('dwm.favorites', '[16]');
    ui();
    await screen.findByText('Nachmittag');
    fireEvent.click(screen.getByRole('button', { name: /Nur Favoriten/ }));
    expect(screen.queryByText('Danny Noppert')).toBeNull();
    expect(screen.getByText('Martin Schindler')).toBeTruthy();
  });

  it('zeigt die Spielnummer und die Startzeit der Session', async () => {
    ui();
    expect(await screen.findByText(/^Nr\. 100 · /)).toBeTruthy();
    expect(screen.getByText('· ab 13:30 Uhr')).toBeTruthy();
  });

  it('hebt den Sieger hervor', async () => {
    const { container } = ui();
    await screen.findByText(/^Nr\. 100 · /);
    const winners = container.querySelectorAll('.line.win');
    expect(winners.length).toBeGreaterThan(0);
    expect(winners[0].querySelector('.w svg')).toBeTruthy();
    expect(screen.getAllByLabelText(/, Sieger$/).length).toBe(winners.length);
  });

  it('nimmt die Spieltage aus den Daten', async () => {
    const custom = { ...api, getDays: async () => ['2026-12-27', '2026-12-28'] };
    render(<FavoritesProvider><Schedule api={custom} now={() => Date.UTC(2026, 11, 25, 12)} /></FavoritesProvider>);
    const btn = await screen.findByRole('button', { name: /So 27\.12\./ });
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('button', { name: /Fr 25\.12\./ })).toBeNull();
  });

  it('meldet einen Tag ohne Spiele', async () => {
    ui();
    await screen.findByText('Nachmittag');
    fireEvent.click(screen.getByRole('button', { name: /^Mo 21/ }));
    expect(await screen.findByText('An diesem Tag gibt es keine Spiele.')).toBeTruthy();
  });
});
