# Darts-WM App – Design

Stand: 20.12.2026 · Freigegeben von Leon (Vorschau: https://claude.ai/artifact/HXZsbWzh6b2NKr8atbQuks)

## Zweck

Leon schaut die PDC-Darts-WM 2027 (11.12.2026 – 03.01.2027, Alexandra Palace).
Vorhandene Apps und Websites sind ihm zu unübersichtlich. Die App soll auf einen
Blick zeigen: Wer spielt heute, wie steht das laufende Match, wer ist noch im
Turnier, wer hat die besten Titelchancen, wie sieht der Turnierbaum aus.

Die WM läuft bereits. Die App muss schnell nutzbar sein.

## Ziele

- Fünf Reiter in einer unteren Leiste, Aufbau angelehnt an die Wimbledon-App:
  Live, Spielplan, Rangliste, Titelchancen, Turnierbaum.
- Favoriten per Stern markieren. Favoriten sind in allen Reitern hervorgehoben.
- Drei Farbschemen zur Auswahl in der App: Navy / Rot, Grün / Rot, Schwarz / Grün.
- Läuft auf Android als Web-App vom Home-Bildschirm (PWA).
- Alles kostenlos.

## Nicht-Ziele

- Keine Push-Nachrichten (von Leon gestrichen).
- Kein Benutzerkonto, kein Login.
- Keine native App, kein App Store.
- Kein iPhone-spezifischer Feinschliff.
- Keine anderen Turniere als die PDC-WM.

## Anti-Ziele

- Keine Wett-Optik: keine Quoten-Dezimalzahlen, keine Links zu Buchmachern,
  kein „Jetzt wetten“. Titelchancen nur als Prozent mit Hinweis „keine Wettempfehlung“.
- Keine Logos, Namen oder Markenfarben von Wimbledon. Nur Aufbau und Stil.
- Die App darf bei einem Ausfall der Datenquelle nicht leer oder kaputt aussehen.

## Rahmenbedingungen

- Datenquelle Live, Spielplan, Setzliste, Turnierbaum: Sofascore, inoffiziell
  (Leon hat das ausdrücklich akzeptiert). Kann ohne Warnung ausfallen.
- Datenquelle Titelchancen: zuerst Sofascore-Quoten, falls die Turniersieger-Quoten
  dort nicht reichen, odds-api.io (Leon registriert sich kostenlos).
- Der Browser kann Sofascore nicht direkt abrufen (CORS, Bot-Schutz). Ein
  Cloudflare Worker (Gratis-Tarif, Leon legt das Konto an) holt die Daten.
- Repository `leonzwittnig/darts-wm` ist öffentlich → Hosting der App auf GitHub Pages.
- Sprache Deutsch, Zeiten in Europe/Berlin.

## Ansätze (Vermittler für die Daten)

| Ansatz | Vorteil | Nachteil |
|---|---|---|
| **A – Cloudflare Worker (gewählt)** | Fast echtzeitnah (Abruf alle 15–20 s), Gratis-Tarif reicht | Leon braucht ein Cloudflare-Konto |
| B – GitHub Actions nach Zeitplan | Kein weiteres Konto | Nur alle 5–20 min aktuell, kein echter Live-Score |
| Fremder öffentlicher CORS-Proxy | Kein Aufwand | Unzuverlässig, sieht alle Anfragen |

Leon hat A gewählt.

## Aufbau

```
Handy (PWA, GitHub Pages)  ──fetch──►  Cloudflare Worker  ──►  Sofascore API
                                                          ──►  odds-api.io (optional)
```

### Worker

- Holt Rohdaten von Sofascore, wandelt sie in ein eigenes, schlankes JSON-Format um.
  Die App kennt nur dieses eigene Format. So bleibt ein Quellenwechsel auf den Worker beschränkt.
- Endpunkte:
  - `GET /api/day?date=YYYY-MM-DD` – Spiele eines Tages, nach Sessions gruppiert
  - `GET /api/live` – laufendes Match inkl. Restpunkte, Werfer, Statistik; `null` wenn keins läuft
  - `GET /api/players` – Setzliste mit Status (im Turnier / ausgeschieden in Runde X)
  - `GET /api/bracket` – alle Runden mit Paarungen und Ergebnissen
  - `GET /api/odds` – Titelchancen in Prozent, Marge herausgerechnet, mit Zeitstempel
- Zwischenspeicher (Cache API): live 10 s, Tag 60 s, Turnierbaum/Spieler 5 min, Quoten 30 min.
- CORS nur für die GitHub-Pages-Adresse und localhost.
- odds-api.io-Schlüssel liegt als Worker-Secret, nie im Frontend.

### App

- Vite + Preact + TypeScript, als PWA (Manifest, Service Worker für App-Hülle).
- Reiter wie in der Vorschau. Zusätzlich: Zahnrad oben rechts → Einstellungen
  mit den drei Farbschemen. Auswahl in `localStorage`.
- Favoriten in `localStorage` (Spieler-ID der Quelle).
- Aktualisierung: Live-Reiter alle 15 s, Spielplan des heutigen Tages alle 60 s,
  sonst beim Öffnen des Reiters. Kein Abruf, wenn die App im Hintergrund ist.
- Fehlerfall: letzter bekannter Stand bleibt sichtbar, dazu Hinweis
  „Daten gerade nicht erreichbar – Stand: HH:MM“.
- Kein laufendes Match: Live-Reiter zeigt das nächste Match mit Startzeit.

### Reiter im Detail

Wie in der Vorschau, mit echten Daten:

1. **Live** – Sätze, Legs, Restpunkte, Werfer-Punkt, Runde und Best-of. Statistik:
   Average, 180er, Checkout-Quote, höchstes Finish (soweit die Quelle liefert;
   fehlende Werte werden ausgeblendet). Liste „Als Nächstes heute“.
2. **Spielplan** – Tagesleiste über die WM-Tage, heute vorausgewählt. Sessions
   Nachmittag/Abend. Status Geplant/Live/Beendet. Filter „Nur Favoriten“.
3. **Rangliste** – WM-Setzliste: gesetzt (1–32) und ungesetzt. Ausgeschiedene grau
   mit Runde des Ausscheidens. Stern zum Setzen der Favoriten.
4. **Titelchancen** – Prozent je Spieler, Balken, sortiert. Nur noch aktive Spieler.
   Quelle und Stand sichtbar.
5. **Turnierbaum** – Rundenauswahl (1. Runde bis Finale), aktuelle Runde vorausgewählt,
   Paare mit Klammer, Sieger fett.

## Entscheidungen von Leon

- Android, Web-App (PWA), alles kostenlos, keine Push-Nachrichten.
- Live-Daten inoffiziell von Sofascore, mit Statistik.
- Rangliste = WM-Setzliste.
- Cloudflare Worker als Vermittler.
- odds-api.io erlaubt, falls nötig.
- Alle drei Farbschemen wählbar in der App.

## Dem Umsetzenden überlassen (Claude)

- Framework Preact (klein, schnell) statt reinem JS oder React.
- Zahnrad im Kopfbereich als Ort der Einstellungen.
- Genaue Sofascore-Endpunkte und Feldnamen; Zuordnung der Sessions (Nachmittag < 17 Uhr).
- Umrechnung Quote → Prozent: 1/Quote je Anbieter, auf 100 % normiert, Mittel über Anbieter.
- Tests für die Umwandlung der Rohdaten (Worker) mit gespeicherten Beispielantworten.
- Deployment: GitHub Action für Pages; Worker per `wrangler deploy` mit Anleitung für Leon.

## Risiken

- Sofascore blockiert Anfragen aus Rechenzentren (auch Cloudflare). Dann zeigt die App
  den Fehlerhinweis. Ausweichquelle müsste neu besprochen werden.
- Feldformate von Sofascore sind nicht dokumentiert und können sich ändern.

## Änderung vom 20.12.2026 (nach Prüfung der Datenquellen)

- **Sofascore sperrt automatische Abrufe (HTTP 403).** Die Sperre wird nicht umgangen.
- **odds-api.io vergibt seit 27.08.2026 keine kostenlosen Schlüssel mehr.**
- Leons Entscheidung:
  - **Datenquelle: Wikipedia** (Artikel zur PDC-WM 2027). Kostenlos und für automatische Abrufe erlaubt.
  - **Reiter Titelchancen entfällt.** Die App hat vier Reiter: Live, Spielplan, Rangliste, Turnierbaum.
- Folgen:
  - Kein Zwischenstand während des Spiels (keine Legs, Restpunkte, Statistik), soweit Wikipedia sie nicht führt.
    Der Live-Reiter zeigt das Match, das laut Spielplan gerade läuft, und die letzten Ergebnisse.
  - Ergebnisse erscheinen, sobald Freiwillige sie eintragen (meist wenige Minuten nach Spielende).
  - **Kein Cloudflare Worker mehr** (Claudes Entscheidung): Die Wikipedia-API erlaubt Abrufe direkt aus dem
    Browser (CORS mit `origin=*`). Die App liest den Artikel selbst und wandelt ihn um. Leon braucht kein Cloudflare-Konto.
  - Abruf höchstens alle 2 Minuten, ein gemeinsamer Abruf für alle Reiter.
