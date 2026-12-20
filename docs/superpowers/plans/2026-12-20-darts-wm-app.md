# Darts-WM App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine Android-taugliche PWA mit fünf Reitern (Live, Spielplan, Rangliste, Titelchancen, Turnierbaum) für die PDC-WM 2027, gespeist von einem Cloudflare Worker, der Sofascore (und optional odds-api.io) abruft.

**Architecture:** npm-Workspace mit `worker/` (Cloudflare Worker, normalisiert Rohdaten in ein eigenes JSON-Format) und `app/` (Vite + Preact PWA auf GitHub Pages). Beide teilen die Typen in `shared/api.ts`. Die App kennt nur das eigene Format; jede Quellen-Eigenheit steckt in den Normalisierern des Workers.

**Tech Stack:** TypeScript 5, Preact 10, Vite 6, Vitest 2, Wrangler 3, vite-plugin-pwa.

**Spec:** `docs/superpowers/specs/2026-12-20-darts-wm-app-design.md`

## Global Constraints

- Sprache der Oberfläche: Deutsch. Zeiten in `Europe/Berlin`.
- Reiter-Reihenfolge und Labels: `Live`, `Spielplan`, `Rangliste`, `Titelchancen`, `Turnierbaum`.
- Farbschemen exakt: Navy / Rot `{head:'#0E1B2C', accent:'#C8102E', accentOnHead:'#FF4D5E', sub:'#C3CCD8'}`, Grün / Rot `{head:'#0B3A2C', accent:'#C8102E', accentOnHead:'#FF4D5E', sub:'#BFD3CA'}`, Schwarz / Grün `{head:'#141414', accent:'#187A43', accentOnHead:'#3DDC84', sub:'#C8C8C8'}`. Standard: Navy / Rot.
- Basisfarben: Seitengrund `#F2F3F5`, Karten `#FFFFFF`, Text `#111827`, gedämpft `#4B5563`, ausgeschieden/Verlierer `#6B7280`, Favoriten-Stern `#E0A100`.
- Schriften: Inter (Text), Barlow Condensed 600/700 (Zahlen).
- Rundennamen: `1. Runde`, `2. Runde`, `3. Runde`, `Achtelfinale`, `Viertelfinale`, `Halbfinale`, `Finale`.
- Keine Push-Nachrichten, kein Login, keine Buchmacher-Links, keine Wimbledon-Marken.
- Titelchancen-Hinweis wörtlich: „Durchschnitt aus N Wettanbietern. Die Marge der Anbieter ist herausgerechnet. Nur zur Übersicht, keine Wettempfehlung.“
- Fehlerhinweis wörtlich: „Daten gerade nicht erreichbar – Stand: HH:MM“.
- Zwischenspeicher im Worker: live 10 s, Tag 60 s, Spieler/Turnierbaum 300 s, Quoten 1800 s.
- Abruf in der App: Live 15 s, heutiger Spielplan 60 s; kein Abruf bei `document.hidden`.
- Touch-Ziele ≥ 44 px, Text-Kontrast ≥ 4,5:1.

## Review Focus

1. Kein Match läuft (Pause, Weihnachten 24.–27.12., nach dem Finale): Live-Reiter zeigt das nächste Match mit Datum und Uhrzeit, nie eine leere Karte.
2. Worker oder Sofascore antwortet mit Fehler/Timeout: letzter Stand bleibt sichtbar plus Fehlerhinweis; beim allerersten Laden ein klarer Leerzustand statt Spinner ohne Ende.
3. Sofascore liefert für ein Live-Match keine Restpunkte/Statistik: Felder werden ausgeblendet, kein „undefined“/„NaN“.
4. Turnierbaum-Runden ohne feststehende Gegner: Platzhalter „Noch offen“ statt leerem Namen.
5. Ein Favorit, der nicht mehr in der Setzliste vorkommt (gespeicherte ID aus alten Daten): wird ignoriert, kein Absturz.

---

### Task 1: Gerüst und gemeinsame Typen

**Files:**
- Create: `package.json` (workspaces `app`, `worker`; Skripte `test`, `build`), `tsconfig.base.json`, `.gitignore`
- Create: `shared/api.ts`
- Create: `app/package.json`, `app/vite.config.ts`, `app/tsconfig.json`, `app/index.html`, `app/src/main.tsx`
- Create: `worker/package.json`, `worker/wrangler.toml`, `worker/tsconfig.json`, `worker/src/index.ts`
- Test: `worker/test/smoke.test.ts`

**Interfaces:**
- Produces (`shared/api.ts`):
```ts
export type MatchStatus = 'scheduled' | 'live' | 'finished';
export interface PlayerRef { id: number; name: string; country: string; seed: number | null }
export interface Match {
  id: number; roundKey: RoundKey; start: number; status: MatchStatus;
  home: PlayerRef | null; away: PlayerRef | null;
  homeSets: number | null; awaySets: number | null; winner: 'home' | 'away' | null;
}
export type RoundKey = 'r1' | 'r2' | 'r3' | 'af' | 'vf' | 'hf' | 'f';
export const ROUND_LABELS: Record<RoundKey, string>; // Werte aus Global Constraints
export interface Session { label: 'Nachmittag' | 'Abend'; matches: Match[] }
export interface DayResponse { date: string; sessions: Session[]; updatedAt: number }
export interface LiveStat { label: string; home: string; away: string; better: 'home' | 'away' | null }
export interface LiveMatch extends Match {
  homeLegs: number | null; awayLegs: number | null; homeRest: number | null; awayRest: number | null;
  thrower: 'home' | 'away' | null; currentSet: number | null; bestOf: number | null; stats: LiveStat[];
}
export interface LiveResponse { live: LiveMatch | null; next: Match[]; updatedAt: number }
export interface PlayerEntry extends PlayerRef { eliminatedIn: RoundKey | null }
export interface PlayersResponse { players: PlayerEntry[]; updatedAt: number }
export interface BracketRound { key: RoundKey; matches: Match[] } // Reihenfolge: Paare (0,1),(2,3)… speisen die nächste Runde
export interface BracketResponse { rounds: BracketRound[]; currentRound: RoundKey; updatedAt: number }
export interface OddsEntry { playerId: number | null; name: string; percent: number }
export interface OddsResponse { entries: OddsEntry[]; bookmakers: number; source: 'sofascore' | 'odds-api.io'; updatedAt: number }
```

- [ ] **Step 1:** Schreibe `worker/test/smoke.test.ts`: `ROUND_LABELS.af === 'Achtelfinale'` und `ROUND_LABELS.r1 === '1. Runde'`.
- [ ] **Step 2:** `npm test -w worker` → FAIL (Modul fehlt).
- [ ] **Step 3:** Lege alle Dateien an. `npm install` mit preact, vite, @preact/preset-vite, vite-plugin-pwa, vitest, wrangler, @cloudflare/workers-types, typescript. `app/vite.config.ts` mit `base: '/darts-wm/'`.
- [ ] **Step 4:** `npm test -w worker` → PASS; `npm run build -w app` → baut ohne Fehler.
- [ ] **Step 5:** Commit „Gerüst: App, Worker, gemeinsame Typen“.

### Task 2: Sofascore-Normalisierer (Tag, Live, Spieler, Turnierbaum)

**Files:**
- Create: `worker/src/sofascore.ts` (Abruf-Client), `worker/src/normalize.ts`
- Create: `worker/test/fixtures/*.json` (echte, gespeicherte Sofascore-Antworten)
- Test: `worker/test/normalize.test.ts`

**Interfaces:**
- Consumes: Typen aus `shared/api.ts`.
- Produces:
```ts
// sofascore.ts
export async function sofa<T>(path: string): Promise<T>; // GET https://api.sofascore.com/api/v1{path}, Browser-ähnliche Header, wirft bei !ok
export async function findWorldChampionship(date: string): Promise<{ utId: number; seasonId: number }>;
// normalize.ts
export function toMatch(ev: SofaEvent): Match;
export function toDay(date: string, events: SofaEvent[], utId: number): DayResponse;
export function toLive(ev: SofaEvent | null, stats: SofaStats | null, upcoming: SofaEvent[]): LiveResponse;
export function toBracket(cupTree: SofaCupTree, events: SofaEvent[]): BracketResponse;
export function toPlayers(bracket: BracketResponse): PlayersResponse;
export function roundKeyOf(name: string): RoundKey; // 'Round of 128'→r1 … 'Final'→f
```

Endpunkte (vor dem Schreiben gegen die echte API prüfen und Fixtures speichern):
`/sport/darts/scheduled-events/{date}`, `/event/{id}`, `/event/{id}/statistics`,
`/unique-tournament/{ut}/season/{s}/cuptrees`. Turnier erkennen über
`tournament.uniqueTournament.name` mit `/world championship/i` und Kategorie PDC.

- [ ] **Step 1:** Speichere Fixtures: ein Tag mit beendeten, laufenden und geplanten Spielen; ein Live-Event mit Statistik; ein Cup-Tree.
- [ ] **Step 2:** Schreibe Tests:
  - `toDay` gruppiert nach Berliner Uhrzeit: Start < 17:00 → `Nachmittag`, sonst `Abend`; Spiele anderer Turniere fehlen; Sessions ohne Spiele fehlen.
  - `toMatch` setzt `winner` nur bei `status === 'finished'`.
  - `toLive(null, null, upcoming)` → `live === null`, `next` sortiert nach `start`, höchstens 3.
  - `toLive` mit Event ohne Restpunkte/Statistik → `homeRest === null`, `stats` leer (Review Focus 3).
  - Statistik-Labels: `Average`, `180er`, `Checkout-Quote`, `Höchstes Finish`; `better` ist die Seite mit dem höheren Zahlenwert, bei Gleichstand `null`.
  - `toBracket`: sieben Runden in Reihenfolge `r1`…`f`; unbekannte Gegner → `home === null` (Review Focus 4); `currentRound` = früheste Runde mit nicht beendetem Spiel.
  - `toPlayers`: Verlierer eines beendeten Spiels bekommt `eliminatedIn` = Runde; Sortierung: gesetzte nach Setzplatz, dann ungesetzte alphabetisch.
- [ ] **Step 3:** `npm test -w worker` → FAIL.
- [ ] **Step 4:** Implementiere. `bestOf` aus Sofascore übernehmen, sonst `null` (keine erfundenen Werte).
- [ ] **Step 5:** `npm test -w worker` → PASS.
- [ ] **Step 6:** Commit „Worker: Sofascore-Normalisierer“.

### Task 3: Titelchancen

**Files:**
- Create: `worker/src/odds.ts`
- Test: `worker/test/odds.test.ts`

**Interfaces:**
- Produces:
```ts
export function oddsToPercent(books: Array<Array<{ name: string; playerId: number | null; decimal: number }>>): OddsEntry[];
export async function fetchOdds(env: Env, utId: number, seasonId: number): Promise<OddsResponse>; // zuerst Sofascore-Outrights, sonst odds-api.io mit env.ODDS_API_KEY
```
Algorithmus: je Anbieter `p = 1/decimal`, auf Summe 1 normieren; je Spieler Mittel über die Anbieter, die ihn führen; Ergebnis auf 100 normieren; absteigend sortieren; auf eine Nachkommastelle runden.

- [ ] **Step 1:** Tests: zwei Anbieter `[A:2.0, B:2.0]` und `[A:1.5, B:3.0]` → A ≈ 58.3, B ≈ 41.7; Summe der Prozente = 100 ± 0.2; Eintrag mit `decimal <= 1` wird verworfen.
- [ ] **Step 2:** FAIL. **Step 3:** Implementiere. **Step 4:** PASS.
- [ ] **Step 5:** Prüfe gegen die echte API, welche Quelle Turniersieger-Quoten liefert; Fixture speichern. Fehlt `ODDS_API_KEY` und Sofascore liefert nichts → Worker antwortet 503.
- [ ] **Step 6:** Commit „Worker: Titelchancen“.

### Task 4: Worker-Router, Cache, CORS

**Files:**
- Modify: `worker/src/index.ts`
- Create: `worker/src/cache.ts`
- Test: `worker/test/router.test.ts`

**Interfaces:**
- Produces HTTP: `GET /api/day?date=YYYY-MM-DD` → `DayResponse`; `/api/live` → `LiveResponse`; `/api/players` → `PlayersResponse`; `/api/bracket` → `BracketResponse`; `/api/odds` → `OddsResponse`. Fehler: `{ error: string }` mit Status 502/503.
- `export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>` (Cache API; TTLs aus Global Constraints).
- `wrangler.toml`: Variable `ALLOWED_ORIGINS = "https://leonzwittnig.github.io,http://localhost:5173"`.

- [ ] **Step 1:** Tests (Fetch gemockt): ungültiges `date` → 400; erlaubter Origin bekommt `Access-Control-Allow-Origin`, fremder nicht; Sofascore-Fehler → 502 mit `{error}`; unbekannter Pfad → 404.
- [ ] **Step 2:** FAIL. **Step 3:** Implementiere. **Step 4:** PASS.
- [ ] **Step 5:** `npx wrangler dev` lokal, `curl localhost:8787/api/day?date=2026-12-20` liefert JSON.
- [ ] **Step 6:** Commit „Worker: Router, Cache, CORS“.

### Task 5: App-Grundlage – Farbschema, Speicher, Datenabruf

**Files:**
- Create: `app/src/theme.ts`, `app/src/storage.ts`, `app/src/api.ts`, `app/src/usePoll.ts`, `app/src/mock.ts`
- Test: `app/src/__tests__/storage.test.ts`, `app/src/__tests__/usePoll.test.ts`

**Interfaces:**
- Produces:
```ts
// theme.ts
export type SchemeId = 'navy-rot' | 'gruen-rot' | 'schwarz-gruen';
export const SCHEMES: Record<SchemeId, { label: string; head: string; accent: string; accentOnHead: string; sub: string }>;
export function applyScheme(id: SchemeId): void; // setzt CSS-Variablen --head, --accent, --accent-on-head, --sub auf :root und <meta name="theme-color">
// storage.ts
export function loadFavorites(): Set<number>; export function saveFavorites(f: Set<number>): void;
export function loadScheme(): SchemeId; export function saveScheme(id: SchemeId): void;
// api.ts
export const API_BASE: string; // import.meta.env.VITE_API_BASE; 'mock' nutzt mock.ts
export function getDay(date: string): Promise<DayResponse>; // ebenso getLive, getPlayers, getBracket, getOdds
// usePoll.ts
export function usePoll<T>(load: () => Promise<T>, intervalMs: number | null, deps: unknown[]): { data: T | null; error: boolean; lastOk: number | null };
```

- [ ] **Step 1:** Tests: kaputtes JSON in localStorage → leere Favoriten bzw. `'navy-rot'`; unbekannte Schema-ID → `'navy-rot'`; `usePoll` behält `data` bei einem Fehler nach erfolgreichem Abruf und setzt `error = true` (Review Focus 2); kein Abruf, solange `document.hidden`.
- [ ] **Step 2:** FAIL. **Step 3:** Implementiere; `mock.ts` liefert die Beispieldaten der Vorschau. **Step 4:** PASS.
- [ ] **Step 5:** Commit „App: Farbschema, Speicher, Datenabruf“.

### Task 6: App-Hülle – Kopf, Reiterleiste, Einstellungen

**Files:**
- Create: `app/src/App.tsx`, `app/src/components/Header.tsx`, `TabBar.tsx`, `Settings.tsx`, `Star.tsx`, `StatusBanner.tsx`, `app/src/styles.css`
- Test: `app/src/__tests__/App.test.tsx` (@testing-library/preact, jsdom)

**Interfaces:**
- Produces: `<Star on: boolean; name: string; onToggle(): void>` (Button 44×44, `aria-pressed`, `aria-label` „Als Favorit markieren: NAME“ / „Favorit entfernen: NAME“); `<StatusBanner lastOk: number | null>` mit dem wörtlichen Fehlerhinweis; Kontext `FavoritesContext { favs: Set<number>; toggle(id: number): void }`.
- Layout wie Vorschau: Kopf mit Wortmarke „DARTS-WM 2027“, „Alexandra Palace · London“, Titel und Untertitel des Reiters, Zahnrad-Button (`aria-label="Einstellungen"`) oben rechts. Einstellungen als Vollbild-Blatt mit den drei Schemen als Auswahl (Radio-Buttons mit Farbvorschau) und Schließen-Button.
- Aktiver Reiter in `location.hash` (`#live`, `#spielplan`, `#rangliste`, `#titelchancen`, `#turnierbaum`), Standard `#live`.

- [ ] **Step 1:** Tests: Klick auf „Spielplan“ setzt Hash und Titel; Auswahl „Schwarz / Grün“ setzt `--accent` auf `#187A43` und bleibt nach Neu-Rendern erhalten; Stern umschalten speichert in localStorage.
- [ ] **Step 2:** FAIL. **Step 3:** Implementiere. **Step 4:** PASS.
- [ ] **Step 5:** Commit „App: Hülle, Reiterleiste, Einstellungen“.

### Task 7: Reiter Live und Spielplan

**Files:**
- Create: `app/src/tabs/Live.tsx`, `app/src/tabs/Schedule.tsx`
- Test: `app/src/__tests__/Live.test.tsx`, `Schedule.test.tsx`

**Interfaces:**
- Consumes: `getLive`, `getDay`, `usePoll`, `Star`, `StatusBanner`, `FavoritesContext`.
- WM-Tage für die Tagesleiste: 11.12.2026 – 03.01.2027 ohne 24.–27.12.; heute vorausgewählt und in Sicht gescrollt; außerhalb der WM der nächstliegende Tag.

- [ ] **Step 1:** Tests: `live === null` → Karte „Gerade läuft kein Match“ plus nächstes Match mit Datum und Uhrzeit (Review Focus 1); `homeRest === null` → keine Rest-Spalte, kein „null“; Filter „Nur Favoriten“ ohne Treffer → „Heute spielt keiner deiner Favoriten.“; laufendes Spiel trägt Rahmen und Badge `LIVE`.
- [ ] **Step 2:** FAIL. **Step 3:** Implementiere nach Vorschau. **Step 4:** PASS.
- [ ] **Step 5:** Commit „App: Live und Spielplan“.

### Task 8: Reiter Rangliste, Titelchancen, Turnierbaum

**Files:**
- Create: `app/src/tabs/Ranking.tsx`, `app/src/tabs/Odds.tsx`, `app/src/tabs/Bracket.tsx`
- Test: `app/src/__tests__/Ranking.test.tsx`, `Odds.test.tsx`, `Bracket.test.tsx`

- [ ] **Step 1:** Tests: ausgeschiedener Spieler hat Klasse `out` und Text „Ausgeschieden · 2. Runde“; Favoriten-ID, die in `players` fehlt, verursacht keinen Fehler (Review Focus 5); Titelchancen zeigen den wörtlichen Hinweis mit `N = bookmakers`; Balkenbreite relativ zum Höchstwert; Turnierbaum startet auf `currentRound`; `home === null` → „Noch offen“.
- [ ] **Step 2:** FAIL. **Step 3:** Implementiere nach Vorschau. **Step 4:** PASS.
- [ ] **Step 5:** Commit „App: Rangliste, Titelchancen, Turnierbaum“.

### Task 9: PWA, Deployment, Anleitung

**Files:**
- Modify: `app/vite.config.ts` (vite-plugin-pwa: Name „Darts-WM 2027“, `display: standalone`, `theme_color '#0E1B2C'`, Icons 192/512 + maskable; nur App-Hülle cachen, `/api/*` NetworkOnly)
- Create: `app/public/icons/*` (Zielscheiben-Icon), `.github/workflows/pages.yml`, `README.md`

- [ ] **Step 1:** `pages.yml`: bei Push auf `main` → `npm ci`, `npm test`, `npm run build -w app` mit `VITE_API_BASE` aus Repo-Variable, Deploy über `actions/deploy-pages`.
- [ ] **Step 2:** README auf Deutsch: Cloudflare-Konto anlegen, `npx wrangler login`, `npx wrangler deploy`, optional `npx wrangler secret put ODDS_API_KEY`, Worker-URL als Repo-Variable `VITE_API_BASE` eintragen, GitHub Pages auf „GitHub Actions“ stellen, App in Chrome öffnen → „Zum Startbildschirm hinzufügen“.
- [ ] **Step 3:** `npm test && npm run build` → grün. Lighthouse-PWA-Prüfung des Builds mit Chromium: installierbar.
- [ ] **Step 4:** Screenshots aller fünf Reiter (Mock-Daten, 390×844) prüfen gegen die Vorschau.
- [ ] **Step 5:** Commit „PWA, Deployment, Anleitung“.

---

## Nachtrag 20.12.2026: Wikipedia statt Sofascore

Sofascore sperrt Abrufe (403), odds-api.io hat keine Gratis-Schlüssel mehr. Leon: Quelle Wikipedia,
Reiter Titelchancen entfällt. Task 2, 3 und 4 (Worker) entfallen; der Worker ist gelöscht.
Format des Artikels „2027 PDC World Darts Championship“ (Fixture: `app/src/__tests__/fixtures/wiki-2026-12-20.txt`):

- `==Schedule==`: je Tag `{{hidden begin|…|title=Sunday, 20 December 2026}}`, je Session eine Tabelle mit
  Titel `'''Afternoon session (12:30 [[Greenwich Mean Time|GMT]])'''` (Zeiten in GMT). Zeilen:
  `| '''65''' || rowspan="4" | 2 || {{PDCFlag|Cor Dekker|avg=88.08|b=1}} || {{dart score|3|1}} || {{PDCFlag|Ian White|avg=88.76}} || {{dart score|3|0}} || …`
  Rundenzelle nur in der ersten Zeile (rowspan). Runden `1 2 3 4 QF SF F`. Leere Spieler: `style="text-align:center;" |`.
  Anzahl `Set N`-Spalten = Best of.
- `==Draw==`: `===Finals===` mit `{{8TeamBracket` (RD1 Viertelfinale, RD2 Halbfinale, RD3 Finale),
  danach 8 Sektionen `{{#invoke:bracket|16TeamBracket` (RD1–RD4 = Runde 1–4), Felder `RDn-seedNN`, `RDn-teamNN`, `RDn-scoreNN`.
- `===List of qualifiers===`: `{{flagathlete|[[Link|Name]]|ENG}}` → Land je Name.

### Task 10: Wikipedia-Leser

**Files:** Create `app/src/wiki/parse.ts`; Test `app/src/__tests__/parse.test.ts`

**Interfaces (Produces):**
```ts
export interface ScheduledMatch extends Match { no: number; bestOf: number | null; setLegs: [number, number][]; homeAvg: number | null; awayAvg: number | null }
export interface ScheduleSession { date: string; label: 'Nachmittag' | 'Abend'; start: number; matches: ScheduledMatch[] }
export interface Tournament { sessions: ScheduleSession[]; players: PlayerEntry[]; bracket: BracketRound[] }
export function parseTournament(wikitext: string): Tournament;
export function playerId(name: string): number; // FNV-1a 32 Bit über den Namen, stabil für Favoriten
```
- [ ] Tests mit der Fixture: 20.12. hat Nachmittag (Start 12:30 GMT) mit Spielen 65–68 und Abend mit 69–72; Spiel 65: Cor Dekker 3–1 Ian White, Sieger home, Average 88.08/88.76, Sätze [[3,0],[1,3],[3,2],[3,2]], bestOf 5, Runde r2, Status finished; Spiel 69: Doets–Scutt ohne Ergebnis → scheduled; Spiel 103 (28.12.): beide Spieler null; Spiel 127: Runde f, bestOf 13.
- [ ] Teilnehmer: 128 Spieler; Littler Setzplatz 1, ENG; Gerwyn Price ausgeschieden in r1; Joe Cullen ausgeschieden in r2 (Verlierer Spiel 68); Ungesetzte haben seed null.
- [ ] Turnierbaum: r1 hat 64 Matches in Turnierbaum-Reihenfolge (erstes: Littler 3–0 Kist), r2 32, r3 16, af 8, vf 4, hf 2, f 1; offene Plätze → Spieler null; currentRound r2.
- [ ] Robustheit: leerer Text → leere Listen, kein Fehler.

### Task 11: Wikipedia-Abruf und Ableitungen

**Files:** Create `app/src/wiki/source.ts`, `app/src/wiki/derive.ts`; Modify `app/src/api.ts`; Tests `app/src/__tests__/derive.test.ts`, `api.test.ts`

**Interfaces:**
```ts
// derive.ts
export function toDay(t: Tournament, date: string): DayResponse;
export function toLive(t: Tournament, now: number): LiveResponse;
export function markCurrent(t: Tournament, now: number): Tournament; // erstes offenes Spiel einer laufenden Session (Start ≤ now < Start + 6 h) → status 'live'
// source.ts
export async function fetchWikitext(): Promise<{ text: string; revision: number }>; // api.php?action=query&prop=revisions&rvprop=content|timestamp&rvslots=main&titles=2027_PDC_World_Darts_Championship&format=json&formatversion=2&origin=*
// api.ts
export function createApi(mode: 'mock' | 'wikipedia', now?: () => number): Api; // ein gemeinsamer Abruf, 60 s im Speicher
```
- Live: `homeLegs/awayLegs` = Legs des laufenden Satzes; `stats` = Average und je Satz eine Zeile „Satz N“; Rest/Werfer null.
- `updatedAt` = Zeitpunkt der letzten Wikipedia-Bearbeitung.
- Abrufintervall in den Reitern: 120 s.
- Modus: `import.meta.env.VITE_DATA === 'mock'` → Beispieldaten, sonst Wikipedia.

### Task 12: Oberfläche an Wikipedia-Daten anpassen

- Spielplan: Tage aus den Daten statt fester Liste; Zeitspalte zeigt Spielnummer, Session-Kopf die Startzeit (Berlin).
- Live: „Jetzt am Board“ auch ohne Zwischenstand; Quelle „Wikipedia · Stand HH:MM“.
- README und Einstellungen: Quelle Wikipedia, kein Cloudflare-Schritt.
