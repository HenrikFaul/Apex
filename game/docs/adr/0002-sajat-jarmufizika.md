# ADR-0002 — Saját járműfizika külső fizikai motor helyett

- Statusz: elfogadott
- Datum: 2026-12-22
- Sprint: W06
- Kapcsolodo: DEF-011, DEF-013, DEF-016, DEF-017, QG-SIM-01, QG-HAND-01..03

## Kontextus

A legacy modell pontszerű képletmodell volt (irány közvetlenül
integrálva, oldalcsúszás lecsengéssel, kormánykorlát kódból). A W06
erőalapú, determinisztikus, megjelenítés nélkül tesztelhető
járműmodellt követel: bitre azonos állapot 30/60/144 FPS mellett,
≤ 40 µs lépés autónként, 0 allokáció, osztályonkénti célsávok
(GT3 fékút 200-ról 90–115 m, oldalgyorsulás 1,5–2,0 g).

## Dontes

Saját modell a `game/src/sim/vehicle` + `game/src/sim/tire` alatt:
merev test (kvaternió, félimplicit Euler), sugárvetéses felfüggesztés
a W05 `surfaceAt` lekérdezésére, egyszerűsített Pacejka-gumimodell
kombinált csúszással (súrlódási kör/ellipszis μx/μy tényezőkkel),
terhelésérzékenységgel és relaxációval, kerék-/fékdinamika,
hajtáslánc (nyomatékgörbe, áttételek, differenciálmű, automata
kuplung), aerodinamika DRS-sel, söpört falütközés a W05
`sweepWalls` API-ján, autó–autó SAT-impulzus.

Két numerikus döntés a leíráshoz képest, indoklással:

1. A külső lépés fix 1/120 s, belül 2 allépés (240 Hz) fut, a
   kerék szögsebessége félig implicit (a gumierő ω szerinti
   linearizált meredeksége a nevezőben). Enélkül a merev kerék–gumi
   rendszer 120 Hz-en leng (időállandó ~1–2 ms).
2. A motor tehetetlensége az áttétel négyzetével vetítődik a hajtott
   kerekekre. Enélkül teljes gázas indulásnál a kerék a csúcs mögé
   szalad és kipörög, fékezésnél pedig irreálisan könnyen blokkol.

## Alternativak

- Külső fizikai motor (pl. Rapier, cannon-es, ammo.js): determinizmus
  (bitre azonos hash FPS-től függetlenül) és bundle-méret miatt
  elvetve; a gumimodellt és a célsávokra hangolást amúgy is saját
  kóddal kellene megoldani. A W06 10. fejezete szerint külső motor
  csak akkor jöhet szóba, ha a W06-G1..G5 kapuk saját megoldással
  nem teljesíthetők — a manőver-mérések szerint teljesíthetők
  (evidence/W06).
- Legacy képletek átvétele: a W06 2. fejezete tiltja (DEF-011/013).

## Kovetkezmenyek

- Pozitiv: determinisztikus, allokációmentes lépés; a viselkedés
  erőkből adódik, paraméterek adatokban (`data/cars`, `data/tires`);
  manőver-tesztpad számokkal validál.
- Negativ / koltseg: a hangolás (kuplung, differenciálzár,
  fékegyensúly) saját munka; a hő/kopás/üzemanyag/sérülés W10-ben
  épül a kivezetett csúszási teljesítményre és ütközési eseményekre.
- Kapuk, amelyeket erint: QG-SIM-01, QG-HAND-01..03, W06-G1..G6;
  paraméter- vagy modellváltozás viselkedésváltozás: előtte/utána
  manőver-jelentés kötelező.

## Bizonyitek

evidence/W06/result.json (HOLD, tulaj-mérés nélkül), a manőverek
összesítői evidence/W06/maneuvers.json, beállítási lapok
evidence/W06/setup-sheets.json. Parancs:
`node tools/vehicle/evidence.mjs`.
