import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/preact';
import { Live } from '../tabs/Live';
import { createApi, type Api } from '../api';
import * as mock from '../mock';

const base = createApi('mock');
const withLive = (live: Awaited<ReturnType<Api['getLive']>>): Api => ({ ...base, getLive: async () => live });

describe('Live', () => {
  afterEach(cleanup);

  it('zeigt Sätze, Legs, Restpunkte und Statistik', async () => {
    render(<Live api={base} />);
    expect(await screen.findByText('Martin Schindler')).toBeTruthy();
    expect(screen.getByText('REST')).toBeTruthy();
    expect(screen.getByText('140')).toBeTruthy();
    expect(screen.getByText('Checkout-Quote')).toBeTruthy();
    expect(screen.getByText('3. Runde · Best of 7 Sätze')).toBeTruthy();
  });

  it('blendet Restpunkte aus, wenn die Quelle keine liefert', async () => {
    const l = mock.live();
    const api = withLive({ ...l, live: { ...l.live!, homeRest: null, awayRest: null, bestOf: null, stats: [] } });
    const { container } = render(<Live api={api} />);
    await screen.findByText('Martin Schindler');
    expect(screen.queryByText('REST')).toBeNull();
    expect(screen.queryByText('Statistik')).toBeNull();
    expect(container.textContent).not.toMatch(/null|undefined|NaN/);
    expect(screen.getByText('3. Runde')).toBeTruthy();
  });

  it('zeigt ohne laufendes Match das nächste Match mit Datum und Uhrzeit', async () => {
    const next = mock.live().next;
    render(<Live api={withLive({ live: null, next, updatedAt: 1 })} />);
    expect(await screen.findByText('Gerade läuft kein Match.')).toBeTruthy();
    expect(screen.getByText(/Nächstes Match: So\. 20\.12\., 21:00 Uhr/)).toBeTruthy();
    expect(screen.getByText('Luke Littler – Gabriel Clemens')).toBeTruthy();
  });

  it('erklärt fehlenden Zwischenstand bei einem Match laut Spielplan', async () => {
    const l = mock.live();
    const api = withLive({ ...l, live: { ...l.live!, homeSets: 0, awaySets: 0, homeLegs: 0, awayLegs: 0, homeRest: null, awayRest: null, thrower: null, stats: [] } });
    render(<Live api={api} />);
    expect(await screen.findByText('Zwischenstand folgt, sobald Wikipedia ihn einträgt.')).toBeTruthy();
  });

  it('nennt Wikipedia als Quelle mit Stand der letzten Bearbeitung', async () => {
    const l = mock.live();
    render(<Live api={withLive({ ...l, updatedAt: Date.UTC(2026, 11, 20, 18, 5) })} />);
    expect(await screen.findByText('Quelle: Wikipedia · Stand 19:05 Uhr')).toBeTruthy();
  });

  it('zeigt bei Folgespielen derselben Session „danach“ statt einer Uhrzeit', async () => {
    const l = mock.live();
    const next = [{ ...l.next[0], start: l.live!.start }, { ...l.next[1], start: l.live!.start }];
    render(<Live api={withLive({ ...l, next })} />);
    expect((await screen.findAllByText('danach')).length).toBe(2);
  });

  it('zeigt ohne laufendes und ohne geplantes Match einen klaren Hinweis', async () => {
    render(<Live api={withLive({ live: null, next: [], updatedAt: 1 })} />);
    expect(await screen.findByText('Gerade läuft kein Match.')).toBeTruthy();
    expect(screen.getByText('Es ist kein weiteres Match angesetzt.')).toBeTruthy();
  });
});
