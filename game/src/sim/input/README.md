# sim/input — bemeneti profilréteg és szabályok (W07)

Determinisztikus réteg a tick-bélyegzett nyers minta és a vezetői
parancs között. Nincs DOM, nincs fali óra, nincs második simító fokozat.

- `types.ts` — jelút-típusok, `InputFrame` (120 Hz, replay-egység)
- `curves.ts` — holtzóna/görbe, kalibráció, sebességfüggő tartomány
- `profile-data.ts` — profil-adatok alapértékei és validálása
  (adatfájlok: `data/input-profiles/*.json`)
- `keyboard-profile.ts` — digitális rámpák szimulációs időben (4.3)
- `analog-profile.ts` — kontroller/kormány/érintő leképezés (4.4)
- `arbitration.ts` — eszköz-arbitrázs, fókusz/lecsatlakozás/rajtzár (4.6)
- `bindings.ts` — újrakiosztás adatmodellje (4.9; felület: W17)
- `tick-stamp.ts` — arányos tick-bélyegzés, él-megőrzés (4.2)
- `frame.ts` — replay-formátum és hash
- `probes.ts` — szkriptelt próbák P-TAP80/P-STEP/P-REV/P-BRAKE/P-WS/
  P-FOCUS/P-FPS profil-szinten (yaw-kapuk a W06 járműmodellel)
- `latency.ts` — késleltetés-modell (4.8)
- `telemetry-channels.ts` — csatornák rétegenként (4.7)
