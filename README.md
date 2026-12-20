# Darts-WM 2027

Web-App zum Verfolgen der PDC-Darts-WM 2027 (11.12.2026 – 03.01.2027).
Vier Reiter: **Live**, **Spielplan**, **Rangliste**, **Turnierbaum**.
Favoriten setzt du mit dem Stern. Das Farbschema wählst du über das Zahnrad oben rechts.

## Datenquelle

Die App liest den Wikipedia-Artikel
[2027 PDC World Darts Championship](https://en.wikipedia.org/wiki/2027_PDC_World_Darts_Championship)
direkt im Browser. Es gibt keinen eigenen Server.

- Freiwillige tragen Ergebnisse, Satz- und Leg-Stände sowie Averages ein, meist wenige Minuten nach Spielende.
- Während eines Spiels zeigt der Live-Reiter das Match, das laut Spielplan gerade läuft.
  Einen Zwischenstand gibt es nur, wenn ihn jemand schon eingetragen hat.
- Die App fragt Wikipedia höchstens einmal pro Minute ab.
- Inhalte von Wikipedia stehen unter CC BY-SA 4.0.

## Veröffentlichen auf GitHub Pages (einmalig)

1. Öffne auf GitHub: **Settings → Pages**. Wähle bei **Source** den Eintrag **GitHub Actions**.
2. Führe den Code auf `main` zusammen. Die Aktion „App auf GitHub Pages veröffentlichen“ startet von selbst.
3. Die App liegt danach unter: https://leonzwittnig.github.io/darts-wm/

## App auf dem Android-Handy installieren

1. Öffne https://leonzwittnig.github.io/darts-wm/ in Chrome.
2. Tippe auf das Menü (⋮) → **Zum Startbildschirm hinzufügen** → **Installieren**.
3. Starte die App über das neue Icon.

## Entwickeln

```
npm install
npm test                    # alle Tests
npm run dev -w app          # App mit echten Wikipedia-Daten: http://localhost:5173/darts-wm/
npm run dev:mock -w app     # App mit Beispieldaten
```

Die Datei `app/src/__tests__/fixtures/wiki-2026-12-20.txt` ist eine Kopie des Wikipedia-Artikels
vom 20.12.2026 (CC BY-SA 4.0). Die Tests prüfen den Leser gegen diesen Stand.
