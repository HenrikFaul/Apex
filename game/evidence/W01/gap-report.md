# W01 gap-jelentés (T-W01-01, gap-zárás sáv)

Kiindulás: `plans/web/W01_alapozas_build_ci_tesztkeret.md` 2.2 táblázata
(G-01…G-10) és a 8. fejezet kapui, a `1337a69` váz ellen. Ez a jelentés a
gap-zárás utáni állapotot rögzíti tételesen. Gépi bizonyíték:
`evidence/W01/<kapu>/result.json`, definíciók: `tools/gates.json`.

## G-tételek

| # | Állapot | Bizonyíték / megjegyzés |
| - | ------- | ----------------------- |
| G-01 CI rossz helyen | **Pótolva** | `.github/workflows/game-ci.yml` a repo gyökerében, hat feladattal (`static`, `test`, `build`, `e2e`, `legacy-untouched`, `evidence`); a `game/.github/` másolat törölve. A futás és az ágvédelem tulajdonosi lépés → W01-G1 **HOLD**. |
| G-02 nincs lefedettség-mérő | **Pótolva** | `@vitest/coverage-v8` rögzített verzióval; `npm test` lefedettséggel fut, küszöb a `src/core`+`src/sim` alatt: sor ≥ 85%, ág ≥ 75% (QG-CODE-02). |
| G-03 build-azonosító SHA nélkül | **Részben / HOLD** | Formátum `<sha7>-<commit-dátuma>` + `-dirty`, `dist/build.json` (`buildId`, `commit`, `builtAtUtc`, `node`, `three`). Ebben a munka-másolatban nincs `.git`, ezért a `nogit-` tartalék megmarad; a specifikáció szerinti „SHA nélkül build-hiba" csak valódi klónban kapcsolható be a helyi kapu törése nélkül. CI-ben a SHA beég. |
| G-04 kapuk önpróbája hiányos | **Pótolva** | `npm run selftest:gates`: 13 szándékosan hibás minta (`tests/fixtures/violations/`), mindegyik a várt hibával bukik (W01-G2). |
| G-05 nincs böngészős teszt | **HOLD** | Csak HTTP füstteszt van (`tools/e2e-smoke.mjs`); Playwright bekötés hátravan, QG-STAB-01 ezért legfeljebb HOLD, böngészős PASS nem kiadva. |
| G-06 gate nem paraméterezhető | **Pótolva** | `npm run gate -- <kapu> [--profile] [--scenario]`, `all --sprint Wnn`; lépéssorok `tools/gates.json`-ból; CI profilon perf/vizual kapu NOT RUN + nem nulla exit. |
| G-07 bizonyíték-séma hiányos | **Pótolva** | Séma v2: `commit`, `browser`, `scenario{id,track,car,weather,camera,seed}`, `operator`, `attachments`, `runs`, `profile` enum; a futtató írás előtt validál. |
| G-08 vegyes import-kiterjesztés | **Részben** | A `core`/`sim`/`main.ts` és a W01/W02 tesztek kiterjesztés nélküliek, lint-szabály kényszeríti a core/sim alatt. A párhuzamos W03/W04 sávok `.js` kiterjesztést használnak a saját rétegeikben; egységesítésük külön döntés (ADR) kérdése, a függőség-ellenőrző mindkettőt kezeli. |
| G-09 legacy-alapvonal NOT RUN | **NOT RUN (tulajdonosi)** | Jegyzőkönyv + csak-olvasó konzol-szkript: `tools/legacy-baseline/`. W01-G5 NOT RUN, a W20 nem indítható nélküle. |
| G-10 nincs PR-sablon/ágvédelem | **Részben / HOLD** | `.github/pull_request_template.md` kész; ágvédelem tulajdonosi beállítás (`docs/owner/branch-protection.md`) → W01-G1 HOLD. |

## Kapuk (8. fejezet)

| Kapu | Státusz | Megjegyzés |
| ---- | ------- | ---------- |
| QG-CODE-01 | PASS | typecheck + lint (ESLint + függőség + Prettier-ellenőrzés) 0 hiba. |
| QG-BUILD-01 | PASS (gépi rész) | Két tiszta build azonos (`build:repro-check`, `builtAtUtc` kivéve); a SHA-rész G-03 miatt HOLD ebben a másolatban. |
| QG-STAB-01 | **HOLD** | HTTP füstteszt zöld, böngészős konzolhiba-figyelés nincs (G-05). |
| W01-G1 | **HOLD** | CI-fájl a helyén; PR-futás + ágvédelem tulajdonosi lépés. |
| W01-G2 | PASS | `selftest:gates` 13/13 minta elkapva. |
| W01-G3 | **HOLD** | Legacy-őr szkript + önpróba kész, CI-feladat bekötve; a `901104b` óta számított diff `.git` nélkül nem futtatható itt. |
| W01-G4 | **HOLD** | `game/vercel.json` kész; külön Vercel-projekt tulajdonosi lépés. |
| W01-G5 | **NOT RUN** | Legacy-alapvonal a tulaj D-REF gépén hátravan. |

A sprint gépi része zárt; a sprint egésze **HOLD** a tulajdonosi kapuk
(W01-G1, W01-G4, W01-G5) és a böngészős teszt (QG-STAB-01) miatt.

## Összesített kapusor megjegyzés

Az összesített gépi kapusor (`npm run gate`, 14 lépés) 13/14 PASS; az
egyetlen bukó lépés a `perf-smoke` bundle-költségvetés. Integrációs
frissítés (2026-12-22): a W03 harness devOnly buildbe került
(`npm run build:harness` → `dist-harness/`), az éles `dist/` JS-e így
1 251 347 B-ról 577 625 B-ra csökkent (egyetlen main chunk), de a
three.js `WebGLRenderer` önmagában ~536 kB minifikálva (mérve:
535 851 B), tehát az 524 288 B-os keret keretlazítás vagy render-út
váltás nélkül nem teljesíthető. A költségvetést nem lazítottuk;
**HOLD**, a döntés (költségvetés emelése ADR-rel vagy render-út) a
tulajdonos/W19 sávé. Bizonyíték: `evidence/W01/gate/result.json`
(FAIL, 13/14).
