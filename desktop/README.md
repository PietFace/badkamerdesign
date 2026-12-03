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

## Updates

Het programma controleert bij het opstarten (en daarna elke 4 uur) op een nieuwe versie bij de GitHub-releases van `PietFace/badkamerdesign`, downloadt die op de achtergrond en vraagt om te herstarten. Handmatig: **Help → Controleren op updates**.

Een nieuwe versie uitbrengen: verhoog `version` in `desktop/package.json` en push naar de branch `desktop`. De workflow bouwt de installer en publiceert release `v<versie>` met `latest.yml`, waar de geïnstalleerde programma's op letten. Zonder versieverhoging wordt alleen gebouwd, niet gepubliceerd.

Bij nieuwe catalogusgegevens (`src/data/badkamerxxl-catalog.json`, gemaakt met `desktop/build_catalog.py`) ook `XXL_DATA_VERSION` in `src/domain/xxl-catalog.ts` verhogen, zodat bestaande installaties hun catalogus bijwerken.
