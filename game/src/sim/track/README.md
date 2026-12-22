# sim/track/

Pályafelület-lekérdezés, falak, kapuk (W05 sáv A: T-W05-01, 02, 04, 05, 06, 07, 09 mag).

- `types.ts` — pályaadat-típusok (4.1/12.1), kimenő paraméterek; séma: `schemas/track.schema.json`
- `curve.ts` — zárt centripetális Catmull-Rom + ívhossz-tábla
- `bake.ts` — sütött mintasor 1 m lépéssel, csavarodás-minimalizált keretek záródási korrekcióval, dőlés
- `query.ts` — `TrackQuery`: project / surfaceAt / boundsAt / sweepWalls / distanceAhead / gatesCrossed, allokációmentes
- `walls.ts` — fal-polilinek, 20 m rácsos index, söpört kör–szakasz teszt
- `validate.ts` + `validate-geometry.ts` + `validate-rules.ts` — szemantikus validátor, szabályonként nevezett függvények
- `zone.ts` — foglalt zóna (0,5 m rácsra sütve) és zóna-validátor teljes nyomvonalra mérve
- `racing-line.ts` — ideális ív + sebességprofil v0 (offline generálás)

Konvenció: oldaltávolság pozitív = bal oldal; célvonal s = 0; kapuátlépés félnyitott intervallum
(előre (prev, curr], hátra [curr, prev)). Determinisztikus, render/DOM import tilos (check-deps).
