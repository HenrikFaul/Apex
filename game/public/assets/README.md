# public/assets/

Generalt binaris assetek, kizarolag az `assets.manifest.json` szerint
(hash8 fajlnev, licenc-azonosito a manifestben). Kezzel ide masolni tilos,
legacy modell licenc-bejegyzes nelkul kulonosen (W04).

- Forras-leirok: `assets-src/<fajta>/<id>/asset.json`
- Generalas/import: `npm run assets:build` (mintak: `npm run assets:samples`)
- Ellenorzes: `npm run assets:check`, `npm run validate:manifest`
- Zarolas/letoltes: `assets.lock.json`, `npm run assets:pull` (ADR-004 HOLD)
