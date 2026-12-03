# BadkamerSchets voor Windows

Dezelfde app als de webversie in Lovable, verpakt als Windows-programma (Electron).

- `src/desktop/` – entry point en root-route zonder server (geen SSR, hash-URL's)
- `vite.desktop.config.ts` – bouwt de app naar `desktop/renderer/`
- `desktop/src/main.js` – venster, menu (back-up maken/terugzetten), externe links openen in de browser
- `.github/workflows/desktop-windows.yml` – bouwt `BadkamerSchets-Setup-<versie>.exe` op een Windows-machine bij elke push naar de branch `desktop`

Lokaal:

```
bun install
bun run build:desktop
cd desktop && npm install && npm start      # app starten
npx electron-builder --win nsis --x64       # installer (op Windows)
```

Gegevens staan in de localStorage van het programma (per Windows-gebruiker). Maak back-ups via **Bestand → Back-up maken**.
