# ROSSA RACING — Realistic World Car Tour

Cinematikus böngészős autószimulátor, amely a Formula 1, a Gran Turismo és az Asphalt erősségeit ötvözi. Magyar HUD, 3 autóosztály (Formula V24, VELTRA R9 GT3, Hypercar Vesper), 3 időjárás (aranyóra, esős felszáradó, éjszakai endurance), 12 autós mezőny, boxkiállás, garázs-setup és telemetria.

**Élő játék:** https://www.rossaracing.com/

## Futtatás helyben

A játék statikus fájlokból áll (`index.html` + `lib/`), build nem kell:

```bash
python -m http.server 8000
# majd: http://localhost:8000/
```

ES-modulok miatt `file://` megnyitással nem indul, helyi szerver vagy hosztolás kell.

## Irányítás

- WASD / nyilak: vezetés
- Space: kézifék / drift
- Shift: ERS / nitro
- E: DRS
- C: kamera (chase / cockpit / hood / T-cam)
- B: boxkiállás a célegyenesben
- R: visszahelyezés, Esc/P: szünet és telemetria
- Mobilon érintőgombok

## Android

Az `android/` mappa natív Android shellt tartalmaz (teljes képernyős landscape WebView, offline játékkal). Ikonok generálása: `android/tools/make_icons.py`. APK build a helyi Android toolchain-nel: `android/build_apk.sh`.

## Asset-pipeline

Külső high-poly GLB modellek a Garázsban tölthetők be; a node-bekötést a `vehicle_rig_map.json` írja le, az asseteket a `scripts/verify_assets.py` auditálja. Részletek: `ARCHITECTURE.md`.
