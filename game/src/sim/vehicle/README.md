# sim/vehicle/

Jarmufizika v2 (W06): merev test, felfuggesztes, hajtaslanc, aero,
fek, utkozes. A viselkedes erokbol adodik (gumiero, sulyathelyezes,
aerodinamika), nem hangolt kepletekbol.

- `types.ts` — parameter- es allapottipusok (W06 4.2, 12.1), parancs, talaj-lekerdezes felulet
- `params.ts` — validator szarmaztatott ellenorzesekkel, beallitasi lap, felulettabla
- `params-parse.ts` — JSON-betoltes (`data/cars/*.json` + `data/tires/*.json`, semak: `schemas/car.schema.json`, `schemas/tire.schema.json`)
- `vehicle-step.ts` — a lepes vezerlese (W06 4.3 sorrend); kulso lepes 1/120 s, belul 2 allepes, allokaciomentes
- `suspension.ts` — felfuggesztes-sugarvetes, stabilizator
- `wheel.ts` — gumi-kinematika/relaxacio, kerekdinamika (felig implicit), fek
- `body.ts` — aero es merev test integralasa
- `wall-collision.ts` — fal-utkozes a W05 sweepWalls API-n
- `scratch.ts` — kozos munkaterulet-elrendezes, elore lefoglalt segedobjektumok
- `drivetrain.ts` — nyomatékgorbe, valto, automata kuplung, differencialmu zarassal
- `collision.ts` — fal-impulzus, auto-auto SAT-impulzus, energia nem no
- `ground.ts` — W05 TrackQuery adapter (project/surfaceAt/sweepWalls) es sik fold a tesztpadnak
- `state.ts` — allapot letrehozasa/elhelyezese, hash (QG-SIM-01)

Konvenciok: Y fel, helyi elore -Z, jobb +X; kormany +1 = jobbra;
kereksorrend bal elso, jobb elso, bal hatso, jobb hatso. Seged es
bemeneti szuro nincs a magban (W07); ho/kopas/uzemanyag/serules W10
(a csuszasi teljesitmeny es az utkozesi esemenyek ki vannak vezetve).
Determinizmus: azonos parancssor 30/60/144 FPS mellett bitre azonos
hash-t ad. Manover-tesztpad: `tests/sim/maneuvers/pad.ts`,
bizonyitek: `evidence/W06/` (`node tools/vehicle/evidence.mjs`).
