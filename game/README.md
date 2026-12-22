# APEX Motorsport — game/ (tiszta ujrairas, W01+W02 vaz)

A legacy jatek (repo-gyoker `index.html`) befagyasztott referencia; ez a konyvtar az uj,
TypeScript strict + Vite kodbaszis. Terv: `../plans-audit` helyett lasd a plans konyvtarat
(KOZOS_ALAP.md, SPRINT_TERKEP.md, W01/W02 sprintfajlok).

## Parancsok

| Parancs                     | Mit csinal                                                   |
| --------------------------- | ------------------------------------------------------------ |
| `npm run dev`               | Vite fejlesztoi szerver                                      |
| `npm run build`             | Eles build `dist/`-be (csak jatek-entry, harness nelkul)    |
| `npm run build:harness`     | DevOnly W03 harness-build `dist-harness/`-be                 |
| `npm run typecheck`         | `tsc --noEmit` (strict + noUncheckedIndexedAccess)           |
| `npm run lint`              | ESLint + fuggosegi szabaly ellenorzo (tools/check-deps.mjs)  |
| `npm test`                  | Vitest: tests/unit + tests/sim, lefedettseggel (core+sim: sor >= 85%, ag >= 75%) |
| `npm run test:sim`          | Vitest: csak tests/sim                                       |
| `npm run e2e`               | Build + dist HTTP fustteszt (Playwright bekotes hatravan)    |
| `npm run perf`              | Bundle-koltsegvetes ellenorzes (dist meret)                  |
| `npm run validate:manifest` | Asset-manifest v1 + licenc + zarolas ellenorzes (W04)        |
| `npm run assets:build`      | Asset import/hash: assets-src leirok -> public/assets + manifest/lock |
| `npm run assets:check`      | Determinisztikus manifest/lock + hash ellenorzes (iras nelkul) |
| `npm run assets:pull`       | Zarolas szerinti letoltes + hash-ellenorzes (ADR-004 HOLD)   |
| `npm run assets:license-report` | QG-LEGAL-01 licenc-jelentes + kreditlista                |
| `npm run selftest:gates`    | Kapuk onprobaja szandekosan hibas mintakkal (W01-G2)          |
| `npm run build:repro-check` | Ket tiszta build azonossaga (QG-BUILD-01)                     |
| `npm run check:bundle`      | Eles csomagban nincs URL-olvasas (W02-G4)                     |
| `npm run gate`              | Osszesitett gepi kapusor, evidence/W01/gate/result.json      |
| `npm run gate -- <kapu>`    | Egyetlen kapu (tools/gates.json), pl. QG-CODE-01, QG-SIM-01   |
| `npm run gate -- all --sprint W01` | A sprint osszes kapuja, HOLD/NOT RUN jelolessel        |

## Szerkezet

KOZOS_ALAP 2. pont szerint: src/{core,sim,render,assets,audio,ui,game,debug},
data/, public/assets/, tests/{unit,sim,e2e,visual,perf}, tools/, evidence/, schemas/, docs/adr/.

## Ismert hatarok (W01+W02 gap-zaras utan)

- Perf-koltsegvetes HOLD: az eles JS a harness kizarasa utan is ~605 kB
  (three.js WebGLRenderer onmagaban ~536 kB) az 512 KiB-os keret felett;
  a keretet nem lazitottuk, a dontes (ADR / render-ut) tulaj/W19.

- Nincs jatekmenet: a motor-mag (src/core) kesz es tesztelt, a megjelenites
  es a jateklogika a W03+ sprintek feladata.
- CI: `.github/workflows/game-ci.yml` a repo gyokereben (hat feladat).
  Agvedelem es elso PR-futas: tulajdonosi lepes, W01-G1 HOLD
  (docs/owner/branch-protection.md).
- Playwright bongeszos fustteszt meg nincs bekotve: QG-STAB-01 HOLD
  (csak HTTP fustteszt van).
- Kulon Vercel elonezeti projekt: tulajdonosi lepes, W01-G4 HOLD
  (docs/owner/vercel-preview.md).
- Legacy-alapvonal (D-REF meres, arany-kepek): tulajdonosi gepen hatravan,
  W01-G5 NOT RUN (tools/legacy-baseline/).
- Build-azonosito: `<sha7>-<commit-datuma>` (+ `-dirty`); .git nelkuli
  munka-masolatban `nogit-` elotag marad (G-03 HOLD, CI-ben valodi SHA).
- Teteles gap-allapot: evidence/W01/gap-report.md es evidence/W02/gap-report.md.
