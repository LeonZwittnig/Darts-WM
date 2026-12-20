# Darts-WM 2027

Web-App zum Verfolgen der PDC-Darts-WM 2027 (11.12.2026 – 03.01.2027).
Fünf Reiter: **Live**, **Spielplan**, **Rangliste**, **Titelchancen**, **Turnierbaum**.
Favoriten setzt du mit dem Stern. Das Farbschema wählst du über das Zahnrad oben rechts.

## Aufbau

```
Handy (Web-App auf GitHub Pages)  →  Cloudflare Worker  →  Sofascore
                                                         →  odds-api.io (optional, Titelchancen)
```

- `app/` – die Web-App (Preact, Vite).
- `worker/` – der Cloudflare Worker. Er holt die Daten und wandelt sie in ein eigenes Format um.
- `shared/api.ts` – das gemeinsame Datenformat.

Die Live-Daten kommen inoffiziell von Sofascore. Sie können ohne Vorwarnung ausfallen.
Die App zeigt dann den letzten bekannten Stand und einen Hinweis.

## Einrichten (einmalig)

### 1. Cloudflare Worker veröffentlichen

1. Lege ein kostenloses Konto an: https://dash.cloudflare.com/sign-up
2. Öffne ein Terminal im Ordner dieses Projekts.
3. Installiere die Abhängigkeiten:
   ```
   npm install
   ```
4. Melde dich bei Cloudflare an. Ein Browserfenster öffnet sich:
   ```
   npx wrangler login
   ```
5. Veröffentliche den Worker:
   ```
   npm run deploy -w worker
   ```
6. Notiere die Adresse, die am Ende erscheint. Sie sieht so aus:
   `https://darts-wm.<dein-name>.workers.dev`

### 2. Optional: Schlüssel für die Titelchancen

Nur nötig, wenn Sofascore keine Turniersieger-Quoten liefert.

1. Registriere dich kostenlos bei https://odds-api.io und kopiere deinen API-Schlüssel.
2. Hinterlege ihn als Geheimnis im Worker:
   ```
   cd worker && npx wrangler secret put ODDS_API_KEY
   ```

### 3. Web-App auf GitHub Pages veröffentlichen

1. Öffne auf GitHub: **Settings → Pages**. Wähle bei **Source** den Eintrag **GitHub Actions**.
2. Öffne **Settings → Secrets and variables → Actions → Variables**.
   Lege die Variable `VITE_API_BASE` an. Wert: die Worker-Adresse aus Schritt 1.6.
3. Führe den Code auf `main` zusammen. Die Aktion „App auf GitHub Pages veröffentlichen“ startet von selbst.
4. Die App liegt danach unter: https://leonzwittnig.github.io/darts-wm/

### 4. App auf dem Android-Handy installieren

1. Öffne https://leonzwittnig.github.io/darts-wm/ in Chrome.
2. Tippe auf das Menü (⋮) → **Zum Startbildschirm hinzufügen** → **Installieren**.
3. Starte die App über das neue Icon.

## Entwickeln

```
npm install
npm test                 # alle Tests
npm run dev -w app       # App mit Beispieldaten auf http://localhost:5173/darts-wm/
npm run dev -w worker    # Worker lokal auf http://localhost:8787
```

Ohne `VITE_API_BASE` nutzt die App Beispieldaten. Für echte Daten im lokalen Test:

```
VITE_API_BASE=http://localhost:8787 npm run dev -w app
```
