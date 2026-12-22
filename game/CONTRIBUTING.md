# Hozzajarulasi szabalyok (W01+W02)

Forras: KOZOS_ALAP.md (kotelezo alap), SPRINT_TERKEP.md es a W01/W02 sprintfajlok.

## Hatarok

- A legacy jatek (repo-gyoker `index.html`, `lib/`) befagyasztott referencia a W20-ig: senki nem modositja.
- Minden uj munka a `game/` alatt tortenik.
- Fuggoseg: `core` <- `sim` <- `game`; `render`/`audio`/`ui` csak olvassa a sim pillanatkepet.
  A `sim` nem importal three.js-t, DOM-ot, megjelenitesi reteget. Gepileg ellenorzott:
  `npm run lint` (eslint + tools/check-deps.mjs).

## Tiltolista (roviden, teljes: KOZOS_ALAP 8)

1. Nincs URL kill-switch, nincs "regi ag kapcsolo mogott".
2. Nincs ures catch, elnyelt hiba, nema tartalek asset/palya/modell helyett.
3. Nincs futasideju mesh-osszevonas, atlasz-sutes, szubdivizio, nev/regex-heurisztika.
4. Nincs canvas-textura foszereplo feluleten, nincs base64 asset forrasban.
5. Nincs kepkockasebesseg-fuggo logika; sim-ben nincs fali ora / Math.random.
6. Nincs globalis irhato allapot, nincs window.* kampo eles kodban.
7. Nincs allokalas forro ciklusban, kepkockankenti traverse / DOM-iras.
8. Minosegi funkcio nem kapcsolhato ki vegleg hiba miatt javitas helyett.
9. Kapu nem adhato ki szoftveres GL / 640x360 meresbol.
10. Nincs hiusagi meroszam minosegi celkent.
11. Nincs kozvetlen kezi deploy elesre kapuk nelkul.
12. Nincs licenc nelkuli valodi marka/logo/palya-/versenyzonev.

## Munkamenet

Tesztelesi sorrend (KOZOS_ALAP 6): statikus -> egyseg -> sim szcenario -> integracio ->
bongeszo fust -> kepernyos/vizualis -> kezi proba. Egy szint csak zold elozo szint utan.

Parancsok: `npm run dev|build|typecheck|lint|test|test:sim|e2e|perf|gate|selftest:gates`
Egyetlen kapu: `npm run gate -- <kapu-azonosito>` (definiciok: tools/gates.json).
Uj gepi szabaly csak a hozza tartozo szandekosan hibas mintaval egyutt veheto fel
(tests/fixtures/violations/, `npm run selftest:gates`).
Kapu-bizonyitek: `npm run gate` -> evidence/W01/gate/result.json;
kapunkent: evidence/<sprint>/<kapu>/result.json (schemaVersion 2).
