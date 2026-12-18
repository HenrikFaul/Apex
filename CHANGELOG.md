# CHANGELOG — APEX MOTORSPORT SIMULATION

## 2026-12-18 — Első játszható böngészős kiadás

- Főmenü, garázs/setup, pilótaprofil, irányítás képernyők a jóváhagyott
  látványtervekkel (VELTRA R9 GT3, GT3 chase, Formula cockpit, Hypercar box).
- 3 autóosztály (Formula Apex V24, VELTRA R9 GT3, Hypercar Vesper),
  3 időjárás (aranyóra / esős felszáradó / éjszakai endurance).
- Three.js 0.160 lokálisan (`lib/`, importmap) — offline működés böngészőben
  és Android WebView-ban; ACES tone mapping, UnrealBloom, árnyékok,
  égbolt-shader, köd, eső/vízpermet/szikra/por részecskék, izzó féktárcsa.
- 12 autós mezőny (11 AI), rajt-visszaszámlálás, kör/szektor/delta,
  időmérő torony, minimap, team rádió, DRS/ERS, drift, sérülés, gumikopás.
- Boxkiállás (B) referencia-stílusú képernyővel és valós állóidővel.
- Engineering Labs telemetria szünetben + CSV export.
- Külső GLB betöltés a Garázsban `vehicle_rig_map.json` szerződéssel,
  explicit `MISSING_ASSET_ERROR` hibakezeléssel (nincs néma fallback).
- `scripts/verify_assets.py` asset-auditor + `asset_audit_report.json`.
- Érintővezérlés, teljes képernyő/landscape kérés, FPS-alapú minőség-őr.
- Tesztelve headless Chromiumban (SwiftShader): menü/garázs/profil/eső/box
  screenshotok, fizika-szimuláció (kör teljesítés, AI tempó), konzolhiba nélkül.
  Javítva teszt közben: NaN HUD-értékek, fekete composer-kép (UnsignedByte RT),
  tükrözött táblák, kamera terep alá kerülése, AI tempó/gumikopás egyensúly.
