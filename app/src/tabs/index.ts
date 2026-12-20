import type { FunctionComponent } from 'preact';
import type { Api } from '../api';

export interface TabProps { api?: Api; now?: () => number }
import { Live } from './Live';
import { Schedule } from './Schedule';
import { Ranking } from './Ranking';
import { Odds } from './Odds';
import { Bracket } from './Bracket';

export interface TabDef { id: string; label: string; title: string; sub: string; icon: string; View: FunctionComponent<TabProps> }

export const TABS: TabDef[] = [
  { id: 'live', label: 'Live', title: 'Live', sub: 'Das laufende Match', View: Live,
    icon: 'M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM8 16a5.6 5.6 0 0 1 0-8M16 8a5.6 5.6 0 0 1 0 8M5 19a9.9 9.9 0 0 1 0-14M19 5a9.9 9.9 0 0 1 0 14' },
  { id: 'spielplan', label: 'Spielplan', title: 'Spielplan', sub: 'Alle Matches des Tages', View: Schedule,
    icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
  { id: 'rangliste', label: 'Rangliste', title: 'Rangliste', sub: 'WM-Setzliste', View: Ranking,
    icon: 'M9 6h11M9 12h11M9 18h11M4 6h1.5M4 12h1.5M4 18h1.5' },
  { id: 'titelchancen', label: 'Titelchancen', title: 'Titelchancen', sub: 'Wer gewinnt die WM?', View: Odds,
    icon: 'M3 20h18M6 20v-6M11 20V5M16 20v-9M21 20v-3' },
  { id: 'turnierbaum', label: 'Turnierbaum', title: 'Turnierbaum', sub: 'Alle Runden und Ergebnisse', View: Bracket,
    icon: 'M3 5h5v6M3 17h5v-6M8 11h5M13 7h4v8h-4M17 11h4' },
];
