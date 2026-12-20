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

  it('zeigt ohne laufendes und ohne geplantes Match einen klaren Hinweis', async () => {
    render(<Live api={withLive({ live: null, next: [], updatedAt: 1 })} />);
    expect(await screen.findByText('Gerade läuft kein Match.')).toBeTruthy();
    expect(screen.getByText('Es ist kein weiteres Match angesetzt.')).toBeTruthy();
  });
});
