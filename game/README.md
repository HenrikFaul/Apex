# APEX Motorsport — game/ (tiszta ujrairas, W01 vaz)

A legacy jatek (repo-gyoker `index.html`) befagyasztott referencia; ez a konyvtar az uj,
TypeScript strict + Vite kodbaszis. Terv: `../plans-audit` helyett lasd a plans konyvtarat
(KOZOS_ALAP.md, SPRINT_TERKEP.md W01).

## Parancsok

| Parancs                     | Mit csinal                                                   |
| --------------------------- | ------------------------------------------------------------ |
| `npm run dev`               | Vite fejlesztoi szerver                                      |
| `npm run build`             | Eles build `dist/`-be, beégetett build-azonositoval          |
| `npm run typecheck`         | `tsc --noEmit` (strict + noUncheckedIndexedAccess)           |
| `npm run lint`              | ESLint + fuggosegi szabaly ellenorzo (tools/check-deps.mjs)  |
| `npm test`                  | Vitest: tests/unit + tests/sim                               |
| `npm run test:sim`          | Vitest: csak tests/sim                                       |
| `npm run e2e`               | Build + dist HTTP fustteszt (Playwright bekotes hatravan)    |
| `npm run perf`              | Bundle-koltsegvetes ellenorzes (dist meret)                  |
| `npm run validate:manifest` | Asset-manifest + licenc keresztellenorzes v0                 |
| `npm run gate`              | Teljes W01 kapu, evidence/W01/gate/result.json bizonyitekkal |

## Szerkezet

KOZOS_ALAP 2. pont szerint: src/{core,sim,render,assets,audio,ui,game,debug},
data/, public/assets/, tests/{unit,sim,e2e,visual,perf}, tools/, evidence/, schemas/, docs/adr/.

## Ismert hatarok (W01)

- Nincs jatekmenet: W02 (motor-mag) a kovetkezo sprint.
- Playwright bongeszos fustteszt meg nincs bekotve: bongeszos kapu NOT RUN.
- CI fajl: .github/workflows/ci.yml ebben a konyvtarban; a repo gyokerebe kell mozgatni,
  amikor a git-repo es a kulon Vercel elonezeti projekt elesedik (tulajdonosi lepes).
- Legacy-alapvonal (D-REF meres, arany-kepek, git cimke): tulajdonosi gepen hatravan, NOT RUN.
