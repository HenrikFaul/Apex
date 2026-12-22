# W01 — Alapozás: build, CI, tesztkeret, asset-manifest, legacy-alapvonal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | nincs (első sprint) |
| Érintett könyvtárak | `game/**` (új kódbázis), `.github/workflows/game-ci.yml` (új fájl a repo gyökerében), `.github/pull_request_template.md` (új) |
| Tiltott területek | `index.html`, `lib/`, `godot/`, `android/`, `ue5/`, `tracks/`, `scripts/` — **egyetlen bájt sem változhat** |
| Kapcsolódó hibák | DEF-032, DEF-035, DEF-036, DEF-037, DEF-038, DEF-009 |
| Kapcsolódó kapuk | QG-CODE-01, QG-BUILD-01, QG-STAB-01; sprintkapuk: W01-G1…G5 |
| Átvett elemek | a legacy QA-szkript mérési ötletei (draw call, háromszög, heap, konzolhiba) — csak az alapvonal rögzítéséhez |
| Közös szabályok | `plans/KOZOS_ALAP.md` (kötelező), `plans/SPRINT_TERKEP.md` W01 szakasza |

## 1. Cél és eredmény

**Cél:** olyan alap, amelyen a következő 19 sprint úgy tud építkezni, hogy a hiba azonnal látszik. A sprint végén a `game/` egy üres, de futó alkalmazás, amely tiszta klónból bájtra reprodukálhatóan épül, minden változását gépi kapuk őrzik, és a legacy játék mérhető alapvonala rögzítve van, hogy a W20-ban bizonyítani lehessen: az új jobb.

**Mérhető eredmények:**

1. `git clone` → `cd game && npm ci && npm run gate` zöld, hálózati hozzáférésen és Node-on kívül semmit nem igényel.
2. A CI a repo gyökeréből fut minden `game/**` változásra, és **kötelező ellenőrzés** a PR-okon.
3. Minden gépi kapuról teszt bizonyítja, hogy **tud bukni** (szándékosan hibás minta megbuktatja).
4. A buildbe égetett azonosító a git SHA-t tartalmazza; a bizonyíték-fájlok erre hivatkoznak.
5. A legacy játék alapvonala (betöltés, rajt, képkockaidő, rajzolási terhelés, memória, arany-képek) rögzítve a tulaj D-REF gépén.

**Nem cél:** játéklogika, megjelenítés, fizika. Ebben a sprintben a képernyőn csak a build-azonosító és egy „APEX — váz" felirat látszik.

## 2. Kiinduló állapot

### 2.1. A legacy tanulságai

- Nincs `package.json`, teszt, lint, típusellenőrzés és CI; a játék egyetlen 44 917 soros fájl (DEF-032, DEF-035).
- A build nem reprodukálható: a modellek nincsenek a repóban ([.gitignore:3] `assets/models/vehicles/*.glb`), a git-alapú telepítés ki van kapcsolva ([vercel.json:4] `"git": { "deploymentEnabled": false }`), a legutóbbi hat éles telepítés 7,4 óra alatt, kézzel ment ki (DEF-036).
- A minőségi „kapu" szoftveres megjelenítőn futott ([scripts/qa-reference7.mjs:313] `args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader",`), alapértelmezésben 640×360-on ([scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)`), ezért a döntések nem a játékos gépén tapasztalt valóságra épültek (DEF-037).
- A forrásba 603 KB kép van ágyazva: [index.html:3393] `const IMG={menu:"data:image/jpeg;base64,` (DEF-009).

### 2.2. A már megkezdett váz állapota (`main`, `1337a69`)

A `main` ágon megjelent egy első `game/` váz. Ez **nem tekinthető elfogadottnak**: a jelen sprint első feladata a tételes összevetés ezzel a specifikációval. Az előzetes átnézés eredménye:

| # | Megfigyelés | Teendő |
|---|---|---|
| G-01 | A CI-folyamat a `game/.github/workflows/ci.yml` alatt van; a GitHub csak a repo gyökerében lévő `.github/workflows/` fájlokat futtatja, tehát a CI **nem él** | T-W01-02 |
| G-02 | Nincs lefedettség-mérő; a QG-CODE-02 nem mérhető | T-W01-03 |
| G-03 | A rögzített bizonyítékban a build-azonosító `nogit-20261222` — SHA nélkül nem azonosít buildet | T-W01-04 |
| G-04 | 4 tesztfájl van; arra, hogy a kapuk bukni tudnak, csak a függőség-ellenőrzőnek van önpróbája | T-W01-06 |
| G-05 | A füstteszt saját szkript; nincs valódi böngészős teszt konzolhiba-figyeléssel | T-W01-07 |
| G-06 | A `gate` parancs egyetlen, W01-re beégetett lépéssort futtat; nem paraméterezhető kapu-azonosítóval, profillal, szcenárióval | T-W01-05 |
| G-07 | A bizonyíték-sémából hiányzik: commit, böngésző, szcenárió, seed, mérő | T-W01-05 |
| G-08 | Az importok vegyesen kiterjesztéssel és anélkül szerepelnek | T-W01-03 |
| G-09 | A legacy-alapvonal és a böngészős mérés „NOT RUN" | T-W01-09 |
| G-10 | Nincs PR-sablon, kötelező ellenőrzés és ágvédelem | T-W01-02 |

Ami jó és megtartandó: a rögzített függőségverziók, a `sim`/`core` rétegre vonatkozó tiltott importok és globálisok lint-szabályai, a függőség-ellenőrző önpróbája, a manifest-, licenc- és bizonyíték-séma megléte.

## 3. Hatókör

**Benne van:** build-lánc, szkriptek, lint/típus/formázás, függőségi határok, tesztkeret négy szinten, CI, PR-sablon, build-azonosító, manifest- és licenc-séma v0 ellenőrzővel, bizonyíték-keret és kapufuttató, ADR-sablon, hozzájárulási szabályok, előnézeti telepítés, legacy-alapvonal.

**Nincs benne:** bármilyen játékfunkció; az asset-pipeline eszközei (W04); a renderer (W03); a fix lépésű ciklus és az állapotgép érdemi felülvizsgálata (W02 — a vázban már meglévő `src/core` modulokat ez a sprint csak lefordítja és linteli, nem minősíti).

## 4. Műszaki specifikáció

### 4.1. Könyvtárszerkezet

A `KOZOS_ALAP.md` 2. pontja szerint. Ebben a sprintben minden `src/` alkönyvtár létezik; az üresek egy `README.md`-t tartalmaznak a réteg felelősségével és tiltásaival. A teszt-könyvtárak: `tests/unit`, `tests/sim`, `tests/e2e`, `tests/visual`, `tests/perf`, `tests/fixtures/violations` (szándékosan hibás minták a kapuk önpróbájához).

### 4.2. Eszközverziók és konfiguráció

- Node: az `.nvmrc`-ben rögzített LTS; a `package.json` `engines` mezője ugyanezt követeli; a CI az `.nvmrc`-ből olvas.
- Csomagkezelő: `npm`, `package-lock.json` a repóban; telepítés csak `npm ci`-vel.
- Minden függőség **pontos verzióval** (nincs `^` és `~`).
- TypeScript: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `moduleResolution: "bundler"`, `isolatedModules`.
- Importstílus: relatív importok **kiterjesztés nélkül**, egységesen; ezt lint-szabály kényszeríti ki a `src` és a `tests` alatt.
- Formázás: Prettier, a CI `prettier --check`-kel ellenőriz.

### 4.3. Szkriptek

| Szkript | Mit csinál | Időkeret |
|---|---|---|
| `dev` | fejlesztői szerver | — |
| `build` | éles build a `dist/` alá, beégetett build-azonosítóval | ≤ 60 s |
| `typecheck` | `tsc --noEmit` | ≤ 30 s |
| `lint` | ESLint + Prettier-ellenőrzés + függőségi határok | ≤ 30 s |
| `test` | egységtesztek lefedettséggel | ≤ 60 s |
| `test:sim` | determinisztikus szcenáriók fej nélkül | ≤ 120 s |
| `e2e` | böngészős füstteszt a buildelt csomagon | ≤ 120 s |
| `perf` | teljesítmény-harness (ebben a sprintben csak váz) | — |
| `validate:manifest` | asset-manifest és licenc-nyilvántartás ellenőrzése | ≤ 10 s |
| `gate` | kapufuttató (4.8) | a kaputól függ |
| `selftest:gates` | a kapuk önpróbája hibás mintákkal (4.9) | ≤ 120 s |

### 4.4. Lint-szabályok (kötelező minimum)

| Szabály | Hatókör | Miért |
|---|---|---|
| nincs `any` | `src/**` | típusbiztonság (QG-CODE-03) |
| nincs üres blokk, üres `catch` sem | `src/**`, `tests/**` | DEF-034 |
| tiltott import: `three`, megjelenítési rétegek | `src/core/**`, `src/sim/**` | réteghatár |
| tiltott globális: `window`, `document`, `navigator` | `src/core/**`, `src/sim/**` | fej nélküli futtathatóság |
| tiltott tulajdonság: `Math.random`, `performance.now`, `Date.now`, `new Date()` | `src/core/**`, `src/sim/**` | determinizmus (DEF-017) |
| tiltott: `setTimeout`, `setInterval`, `requestAnimationFrame` | `src/sim/**` | szimulációs idő |
| tiltott: `innerHTML` hozzárendelés nem konstans értékkel | `src/ui/**` | biztonság, DEF-029 |
| tiltott: `location.search` olvasása | `src/**` a `src/core/config` kivételével | DEF-033 |
| függvényhossz ≤ 60 sor, fájlhossz ≤ 400 sor, komplexitás ≤ 12 | `src/**` | QG-CODE-03 |
| nincs `console.log` | `src/**` (a naplózó modul kivételével) | zajmentes konzol, QG-STAB-01 |
| nincs kiterjesztés relatív importban | `src/**`, `tests/**` | egységesség (G-08) |

A fájl- és függvényméret-korlát alól kivétel csak ADR-rel adható, a fájl elején hivatkozva.

### 4.5. Függőségi határok

Megengedett importirányok (a nyíl jelentése: „importálhatja"):

```
game  → core, sim, render, assets, audio, ui, debug
render, audio, ui, debug → core, sim (csak típus és pillanatkép olvasás), assets
assets → core
sim   → core
core  → (semmi a projekten belül)
```

A `tools/check-deps` ezt a táblát ellenőrzi minden `src` fájl importjain; a tábla a szkriptben adatként szerepel, és egységteszt bizonyítja, hogy megegyezik az itt leírttal. Körkörös import bármely két modul között hiba.

### 4.6. Build-azonosító

- Formátum: `<git-sha-7>-<ÉÉÉÉHHNN>` ; nem tiszta munkafánál `-dirty` utótag.
- Forrás: build időben a git-ből; ha a SHA nem olvasható, **a build hibával leáll** (nincs `nogit` tartalék). Kivétel a fejlesztői szerver, ott `dev` az érték.
- A CI-ben `-dirty` utótagú build hibának számít.
- Megjelenés: a kezdőképernyő láblécében, a böngésző-konzol első naplósorában (a naplózó modulon át), és a `dist/build.json` fájlban (`buildId`, `commit`, `builtAtUtc`, `node`, `three`).
- A reprodukálhatósági teszt a `builtAtUtc` mezőt kizárja az összevetésből; a dátumrész a commit dátumából származik, nem a fali órából.

### 4.7. Asset-manifest és licenc-nyilvántartás (v0)

Manifest-bejegyzés mezői: `id`, `path`, `sha256`, `bytes`, `kind` (`model` | `texture` | `hdri` | `audio` | `data`), `licenseId`, `tags[]`. A W04 bővíti LOD-, memória- és kötegmezőkkel; a séma `schemaVersion` mezőt tartalmaz.

Licenc-bejegyzés mezői: `licenseId`, `name`, `url`, `allowsPublicDistribution` (logikai), `allowsCommercialUse`, `attribution`, `source`, `acquiredAt`, `notes`.

Az ellenőrző (`validate:manifest`) hibát ad, ha: a fájl hiányzik; a hash vagy a méret nem egyezik; a `licenseId` nem létezik; a licenc nem engedi a nyilvános terjesztést; a `public/assets` alatt van a manifestben nem szereplő fájl. Ebben a sprintben a manifest üres — az ellenőrző helyességét a hibás minták bizonyítják.

### 4.8. Bizonyíték-keret és kapufuttató

Bizonyíték helye: `game/evidence/<sprint>/<kapu>/result.json` + mellékletek. A `result.json` kötelező mezői:

| Mező | Tartalom |
|---|---|
| `schemaVersion` | egész |
| `sprint`, `gate` | pl. `W01`, `QG-BUILD-01` |
| `status` | `PASS` \| `HOLD` \| `FAIL` \| `NOT RUN` |
| `buildId`, `commit` | a mért build azonosítói |
| `timestampUtc` | mérés ideje |
| `profile` | `D-REF` \| `D-MIN` \| `M-REF` \| `CI` |
| `hardware` | CPU, GPU, RAM, kijelző, operációs rendszer |
| `browser` | név és verzió, vagy `node` |
| `scenario` | szcenárió-azonosító, pálya, autó, időjárás, kamera, seed |
| `measurements` | mért értékek mértékegységgel |
| `thresholds` | az alkalmazott küszöbök |
| `runs` | ismétlések száma, medián, szórás |
| `operator` | `automata` vagy a mérő neve |
| `attachments[]` | képek, trace-ek, naplók relatív útvonala |
| `notes` | szabad szöveg |

Kapufuttató: `npm run gate -- <kapu-azonosító> [--profile <jel>] [--scenario <azonosító>] [--sprint <Wnn>]`. A futtató a kapu-azonosítóhoz tartozó lépéssort egy adatfájlból (`tools/gates.json`) veszi, a lépéseket a `KOZOS_ALAP.md` 6. pontja szerinti sorrendben futtatja, az első hibánál megáll, és mindig ír `result.json`-t. `CI` profilon teljesítmény- és látványkapu **nem adhat PASS-t**: a futtató ilyenkor `NOT RUN` státuszt ír és nem nulla kóddal lép ki, ha valaki mégis megpróbálja.

`npm run gate -- all --sprint W01` az adott sprint összes kilépési kapuját futtatja.

### 4.9. A kapuk önpróbája

A `tests/fixtures/violations/` alatt minden gépi szabályhoz van egy szándékosan hibás minta (pl. `sim-imports-three.ts`, `empty-catch.ts`, `math-random-in-sim.ts`, `any-in-core.ts`, `long-function.ts`, `manifest-wrong-hash.json`, `manifest-nc-license.json`, `circular-import/`). A `selftest:gates` minden mintára lefuttatja a megfelelő ellenőrzőt, és **akkor zöld, ha az ellenőrző elbukik** a várt hibaüzenettel. A minták ki vannak zárva a rendes lint- és típusfutásból. Új gépi szabály csak a hozzá tartozó hibás mintával együtt vehető fel.

### 4.10. CI

Fájl: `.github/workflows/game-ci.yml` a **repo gyökerében**. Indítók: `pull_request` és `push` a `game/**`, a `.github/workflows/game-ci.yml` és a `plans/KOZOS_ALAP.md` útvonalakra.

| Feladat | Lépések | Kötelező? |
|---|---|---|
| `static` | `npm ci` → `typecheck` → `lint` → `selftest:gates` → `validate:manifest` | igen |
| `test` | `npm ci` → `test` (lefedettséggel) → `test:sim` | igen |
| `build` | `npm ci` → `build` kétszer, tiszta könyvtárból → a két `dist` hash-ének összevetése | igen |
| `e2e` | a `build` termékén böngészős füstteszt (szoftveres megjelenítő, csak funkcionális) | igen |
| `legacy-untouched` | ellenőrzi, hogy a PR nem módosít a tiltott területeken (4.11) | igen |
| `evidence` | a `game/evidence/` feltöltése melléktermékként | mindig fut |

A munkakönyvtár `game`; a gyorsítótár kulcsa a `package-lock.json` hash-e. A teljes futás célideje ≤ 8 perc. A kötelező feladatok ágvédelmi szabályként is be vannak állítva a `main`-re (ez tulajdonosi lépés; a sprintfájl függeléke megadja a pontos beállítást).

### 4.11. A legacy érintetlenségének őre

A `legacy-untouched` feladat a PR változott fájljainak listáját veti össze a tiltott útvonalakkal (`index.html`, `lib/**`, `godot/**`, `android/**`, `ue5/**` — az utóbbi az U-sprintek PR-jaiban megengedett —, `tracks/**`, `scripts/**`, `vercel.json`). Találat esetén a feladat elbukik, és kiírja az érintett fájlokat. Feloldás csak a W20-ban, tulajdonosi jóváhagyással.

### 4.12. Előnézeti telepítés

- Külön Vercel-projekt a `game/` gyökérkönyvtárral, git-kapcsolattal: minden PR előnézeti címet kap. Az éles `apex-alpha` projekt érintetlen marad.
- Build-parancs: `npm ci && npm run build`; kimenet: `dist`.
- Fejlécek: a hash-elt nevű fájlokra `Cache-Control: public, max-age=31536000, immutable`; a `index.html`-re és a `build.json`-ra `no-cache`.
- Az előnézeti oldal láblécében a build-azonosító látszik; hibajelentés csak azonosítóval fogadható el.

### 4.13. Legacy-alapvonal

Cél: rögzített, megismételhető mérés a régi játékról, amelyhez a W20 az újat hasonlítja.

- Címke: `legacy-baseline-901104b` az auditált commitra.
- Mérés helye: a tulaj **D-REF** gépe, valódi GPU-val, az éles oldalon vagy helyi statikus kiszolgálóról az éles assetekkel.
- Szcenáriók: három pálya (egy nappali, egy éjszakai városi, egy vegyes), alapértelmezett autó, 12 autós mezőny, alapértelmezett minőség.
- Mért értékek, öt ismétlés mediánjával: hideg betöltés a menüig; „Verseny" → visszaszámlálás kezdete; visszaszámlálás tényleges hossza; képkockaidő p50/p95/p99 egy teljes körön; rajzolási hívások és háromszögek képkockánként; JS heap a kör végén és öt újraindítás után; konzolhibák száma.
- Arany-képek: pályánként három rögzített helyzetből (rajtrács, egy kiemelt kanyar bejárata, célegyenes), követő és belső nézetből.
- A mérést egy konzolba illeszthető szkript és egy lépésről lépésre leírt jegyzőkönyv segíti (`tools/legacy-baseline/`), amely **nem módosítja** a legacy kódot: csak a nyilvános hibakereső kampókat és a böngésző teljesítmény-interfészeit olvassa.
- Kimenet: `game/evidence/W01/legacy-baseline/result.json` + képek. Amíg a tulaj nem futtatta, a státusz **NOT RUN**, a sprint ezen kapuja **HOLD**.

### 4.14. Dokumentumok

- `game/README.md`: telepítés, szkriptek, kapuk, a réteghatárok rövid leírása.
- `game/CONTRIBUTING.md`: a `KOZOS_ALAP.md` tiltólistája fejlesztői nyelven, a tesztelési sorrend, a bizonyíték-szabályok.
- `game/docs/adr/0000-template.md`: kérdés, lehetőségek, döntés, mérési feltétel, következmények, felülvizsgálat ideje.
- `.github/pull_request_template.md`: változás-osztály, érintett kapuk, bizonyíték-hivatkozások, „a legacy nem változott" jelölő.

## 5. Fejlesztői promptok

> Minden feladat önállóan kiadható. Közös szabály mindegyikhez: olvasd el a `plans/KOZOS_ALAP.md`-t; a tiltott területekhez nem nyúlhatsz; a feladat végén futtasd a megadott ellenőrzést, és a kimenetét csatold.

**T-W01-01 — Állapotfelmérés a meglévő vázról**
Cél: tételes eltéréslista a `game/` jelenlegi tartalma és e sprintfájl 4. fejezete között. Lépések: (1) futtasd tiszta klónból: `npm ci`, `typecheck`, `lint`, `test`, `build`, és rögzítsd a kimenetet; (2) menj végig a 4.1–4.14 pontokon, és minden pontnál jelöld: megfelel / részben / hiányzik, fájlhivatkozással; (3) ellenőrizd a 2.2 táblázat G-01…G-10 megfigyeléseit, és egészítsd ki. Tiltás: ebben a feladatban kódot ne módosíts. Elfogadás: `game/evidence/W01/gap-report.md` a teljes listával. 

**T-W01-02 — CI a repo gyökerébe, PR-sablon**
Cél: a 4.10 és 4.11 szerinti folyamat éljen. Lépések: (1) hozd létre a `.github/workflows/game-ci.yml` fájlt a hat feladattal; (2) töröld a `game/.github/` alatti másolatot; (3) írd meg a `legacy-untouched` feladat szkriptjét (`game/tools/check-legacy-untouched`), egységteszttel; (4) add hozzá a PR-sablont; (5) a függelék alapján írd le a tulajnak az ágvédelem beállítását. Tiltás: titkos kulcs vagy környezeti változó nem kerülhet a folyamatba. Elfogadás: egy próba-PR-on mind a hat feladat lefut; egy szándékosan `index.html`-t érintő próba-ág megbukik a `legacy-untouched` feladaton.

**T-W01-03 — Lint, típus, lefedettség, importstílus**
Cél: a 4.2 és 4.4 teljes megvalósítása. Lépések: (1) egészítsd ki a TypeScript-beállításokat; (2) vedd fel a 4.4 táblázat minden szabályát; (3) állíts be lefedettség-mérést a `test` szkriptben, küszöbökkel a `src/core` és `src/sim` alatt (sor ≥ 85%, ág ≥ 75%) — a küszöb megsértése bukás; (4) egységesítsd az importokat kiterjesztés nélkülire. Elfogadás: `lint` és `typecheck` zöld; a lefedettségi jelentés a bizonyítékok közé kerül. Megjegyzés: ha a meglévő `src/core` modulok lefedettsége a küszöb alatt van, azt **ne** a küszöb lazításával oldd meg — a hiányzó tesztek a W02 feladatai, addig a `test` szkript W01-ben a lefedettséget jelenti, de csak W02 kilépésétől kényszeríti.

**T-W01-04 — Build-azonosító**
Cél: a 4.6 szerinti azonosító. Lépések: (1) a build olvassa ki a SHA-t és a commit dátumát; (2) SHA hiányában álljon le érthető hibával; (3) írja ki a `dist/build.json`-t; (4) a kezdőképernyő lábléce és az első naplósor mutassa az azonosítót; (5) egységteszt a formátumra és a `-dirty` ágra. Elfogadás: a buildelt csomagban az azonosító megegyezik a `git rev-parse --short=7 HEAD` kimenetével.

**T-W01-05 — Bizonyíték-séma és kapufuttató**
Cél: a 4.8 megvalósítása. Lépések: (1) bővítsd a bizonyíték-sémát a táblázat mezőire; (2) írd át a futtatót paraméterezhetőre, a lépéssorokat `tools/gates.json`-ból olvasva; (3) építsd be a szabályt: `CI` profilon teljesítmény- és látványkapu nem adhat PASS-t; (4) séma-validáció minden kiírt `result.json`-ra; (5) egységtesztek a futtató döntési logikájára. Elfogadás: `npm run gate -- QG-CODE-01` és `npm run gate -- QG-BUILD-01` érvényes `result.json`-t ír; egy `QG-PERF-01 --profile CI` hívás `NOT RUN`-t ír és nem nulla kóddal lép ki.

**T-W01-06 — A kapuk önpróbája**
Cél: a 4.9 megvalósítása. Lépések: (1) készítsd el a hibás mintákat a 4.4 és 4.7 minden szabályához; (2) írd meg a `selftest:gates` szkriptet, amely mintánként a várt hibaüzenetet is ellenőrzi; (3) zárd ki a mintákat a rendes futásból. Elfogadás: a szkript zöld; ha bármelyik szabályt kikapcsolod, a szkript piros lesz (ezt egy szabállyal demonstráld, majd állítsd vissza).

**T-W01-07 — Böngészős füstteszt**
Cél: valódi böngészős teszt a buildelt csomagon. Lépések: (1) Playwright felvétele rögzített verzióval; (2) teszt: az oldal betölt, a build-azonosító látszik és megegyezik a `build.json`-nal, 10 másodperc alatt nincs `console.error`, nincs nem kezelt hiba, nincs sikertelen hálózati kérés; (3) a teszt a CI-ben szoftveres megjelenítővel fut, és ezt a `result.json` `profile: CI` mezője jelzi. Elfogadás: QG-STAB-01 az üres oldalon PASS (CI-profil, funkcionális értelemben).

**T-W01-08 — Reprodukálható build**
Cél: QG-BUILD-01. Lépések: (1) szkript, amely két külön tiszta könyvtárban buildel ugyanarról a commitról; (2) a `dist` fájljainak sha256-listáját összeveti a `build.json` `builtAtUtc` mezőjének kizárásával; (3) eltérésnél kiírja az eltérő fájlokat. Elfogadás: a két build azonos; a teszt a CI `build` feladatában fut.

**T-W01-09 — Legacy-alapvonal eszközei**
Cél: a 4.13 szerinti mérés előkészítése a tulajnak. Lépések: (1) mérőszkript és jegyzőkönyv a `game/tools/legacy-baseline/` alatt; (2) a szkript csak olvas: a böngésző teljesítmény-interfészeit és a legacy nyilvános hibakereső kampóit; (3) kimeneti séma a 4.8 szerint; (4) kitöltési útmutató képernyőképes lépésekkel. Tiltás: a legacy fájlok módosítása, saját éles telepítés. Elfogadás: a jegyzőkönyv alapján a mérés 30 percen belül elvégezhető; a státusz a tulaj futtatásáig NOT RUN.

**T-W01-10 — Előnézeti telepítés és dokumentumok**
Cél: a 4.12 és 4.14. Lépések: (1) a `game/vercel.json` a fejlécekkel; (2) leírás a tulajnak a külön projekt létrehozásáról (ez tulajdonosi lépés); (3) README, CONTRIBUTING, ADR-sablon frissítése e sprintfájl szerint. Elfogadás: egy PR előnézeti címén az üres oldal betölt, a lábléc azonosítója megegyezik a PR fejcommitjával.

## 6. Kódminőségi elvárások

- A `tools/` alatti szkriptek is kódnak számítanak: lint alatt állnak, a döntési logikájuk egységtesztelt, és nem tartalmaznak beégetett sprint-azonosítót.
- Minden konfigurációs fájlban a nem magától értetődő beállítás mellett egysoros indoklás áll.
- Nincs „ideiglenes" kikapcsolt szabály: szabályt kikapcsolni csak ADR-rel és lejárati sprinttel lehet.
- A hibák üzenete megmondja, **mit kell tenni** (pl. „a `src/sim/x.ts` importálja a `three` csomagot; a `sim` réteg nem függhet megjelenítéstől — lásd `KOZOS_ALAP.md` 2. pont").
- A CI-napló egy bukásnál az első képernyőn mutatja az okot; nincs több száz soros zaj.

## 7. Tesztterv

A sorrend kötött; egy szint csak akkor fut, ha az előző zöld.

**1. Statikus ellenőrzés**
- `typecheck`: 0 hiba.
- `lint`: 0 hiba, 0 figyelmeztetés.
- Függőségi határok: 0 sértés; a tábla-egyezés tesztje zöld.
- `validate:manifest`: üres manifesten zöld.

**2. Egységtesztek**
- Build-azonosító: formátum, `-dirty` ág, SHA hiánya hibát ad.
- Manifest-ellenőrző: hiányzó fájl, rossz hash, rossz méret, ismeretlen licenc, nem terjeszthető licenc, manifestben nem szereplő fájl — mind külön eset, várt hibaüzenettel.
- Bizonyíték-séma: érvényes és hat érvénytelen minta (hiányzó mező, rossz státusz, rossz profil, hiányzó commit, hiányzó szcenárió teljesítménykapunál, PASS `CI` profilon teljesítménykapura).
- Kapufuttató: lépéssor-sorrend, megállás az első hibánál, mindig ír eredményt.
- Legacy-őr: tiltott útvonal felismerése, megengedett útvonal átengedése, átnevezés kezelése.

**3. Determinisztikus szcenáriók**
- Ebben a sprintben egyetlen füst-szcenárió: a seedelt véletlen 10 000 lépés után kétszer azonos hash-t ad. (Az érdemi szcenáriók a W02-től.)

**4. Integráció**
- `selftest:gates`: minden hibás minta megbuktatja a saját ellenőrzőjét.
- Reprodukálható build: két tiszta build azonos.

**5. Böngészős füstteszt**
- Az oldal betölt, a build-azonosító egyezik, nincs konzolhiba, nincs sikertelen kérés.

**6. Képernyős és teljesítményteszt**
- Ebben a sprintben nincs új. A legacy-alapvonal mérése a tulaj gépén: NOT RUN → a futtatás után PASS.

**7. Kézi próba**
- A tulaj megnyitja az előnézeti címet, leolvassa a build-azonosítót, és összeveti a PR fejcommitjával.

## 8. QA-kapuk

**Belépési feltétel:** nincs.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-CODE-01 | típus- és lint-hibák | 0 | `npm run gate -- QG-CODE-01` | `evidence/W01/QG-CODE-01/result.json` |
| QG-BUILD-01 | reprodukálható build tiszta klónból | két build azonos; azonosító = git SHA | `npm run gate -- QG-BUILD-01` | `evidence/W01/QG-BUILD-01/result.json` + hash-lista |
| QG-STAB-01 | konzolhiba és nem kezelt hiba az üres oldalon | 0 | `npm run gate -- QG-STAB-01 --profile CI` | `evidence/W01/QG-STAB-01/result.json` |
| W01-G1 | a CI a gyökérből fut és kötelező | mind a hat feladat lefut egy PR-on; ágvédelem beállítva | PR-futás hivatkozása | `evidence/W01/W01-G1/result.json` |
| W01-G2 | minden gépi kapu tud bukni | `selftest:gates` zöld, minden szabályhoz van minta | `npm run selftest:gates` | `evidence/W01/W01-G2/result.json` |
| W01-G3 | a legacy érintetlen | a tiltott útvonalakon 0 változás a `901104b` óta | `legacy-untouched` feladat | CI-futás |
| W01-G4 | előnézeti telepítés | a PR előnézeti címe a fejcommit azonosítóját mutatja | kézi | képernyőkép + `result.json` |
| W01-G5 | legacy-alapvonal | három pálya mérése és arany-képei rögzítve D-REF gépen | a tulaj futtatja | `evidence/W01/legacy-baseline/` |

A W01-G5 a tulaj futtatásáig **NOT RUN**; a sprint ekkor **HOLD** állapotban zárható, de a W20 nem indítható nélküle.

## 9. Nulla-regresszió ellenőrzőlista

Ez az első sprint, korábbi kapu nincs. Amit ez a sprint a jövőre nézve rögzít, és ami innentől **nem romolhat**:

- [ ] A CI hat feladata kötelező marad; feladatot törölni vagy „megengedett bukásra" állítani tilos.
- [ ] A lint-szabályok száma csak nőhet; kikapcsolás csak ADR-rel.
- [ ] A lefedettségi küszöb csak emelkedhet.
- [ ] A `selftest:gates` minden új szabállyal bővül.
- [ ] A build reprodukálható marad; a reprodukálhatósági teszt minden PR-on fut.
- [ ] A legacy tiltott útvonalai a W20-ig érintetlenek.
- [ ] A bizonyíték-séma visszafelé kompatibilisen bővül (`schemaVersion` emelésével, migrációs megjegyzéssel).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az eszközök új főverziói törő változást hoznak | a CI elromlik frissítéskor | pontos verziók; frissítés külön PR-ban, a teljes kapusorral |
| A CI szoftveres megjelenítőjén a füstteszt instabil | hamis bukások | a füstteszt csak funkcionális állításokat tesz; időkorlátok bőségesen; instabil teszt 24 órán belül javítandó vagy karanténba kerül ADR-rel |
| A tulaj nem futtatja az alapvonal-mérést | a W20 összevetése lehetetlen | a W01 HOLD-ban zár; a `plans/README.md` állapottáblája ezt kiemeli |
| A meglévő váz eltér a specifikációtól, és ráépült kód készült | átdolgozás | a T-W01-01 eltéréslista dönt; a W02 nem indul, amíg a W01 kilépési kapui nincsenek meg |
| Az ágvédelem beállítása tulajdonosi lépés, elmaradhat | a kapuk megkerülhetők | a W01-G1 bizonyítéka a beállítás képernyőképe |

**Visszaállás:** a sprint minden változása új fájl a `game/` és a `.github/` alatt; a teljes sprint egyetlen revert-tel visszavonható, a legacy és az éles oldal érintése nélkül.

## 11. Leadandók és Definition of Done

**Leadandók:** a `game/` váz a 4. fejezet szerint; `.github/workflows/game-ci.yml`; PR-sablon; `tools/` szkriptek egységtesztekkel; `tests/fixtures/violations/`; `evidence/W01/` a nyolc kapu eredményével; `evidence/W01/gap-report.md`; a tulajnak szóló három rövid útmutató (ágvédelem, előnézeti projekt, alapvonal-mérés).

**Kész, ha:**

- [ ] a T-W01-01…10 feladat mind lezárva, mindegyikhez bizonyítékkal;
- [ ] QG-CODE-01, QG-BUILD-01, QG-STAB-01 és W01-G1…G4 **PASS**;
- [ ] W01-G5 PASS, vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 2.2 táblázat minden G-tétele lezárva vagy ADR-rel indokolva;
- [ ] a `git diff --stat legacy-baseline-901104b -- index.html lib godot android tracks scripts vercel.json` üres;
- [ ] a `plans/README.md` állapottáblájában a W01 sora frissítve.

## 12. Függelék

### 12.1. Ágvédelem (tulajdonosi beállítás)

A `main` ágra: pull request kötelező; kötelező állapotellenőrzések: `static`, `test`, `build`, `e2e`, `legacy-untouched`; az ágnak naprakésznek kell lennie beolvasztás előtt; kényszerített push tiltva. A beállítás után egy képernyőkép kerül az `evidence/W01/W01-G1/` alá.

### 12.2. PR-sablon tartalma

```
## Változás-osztály
[ ] tiszta refaktor  [ ] viselkedésváltozás  [ ] tartalom  [ ] teljesítmény  [ ] eszköz/CI

## Érintett sprint és feladat
Wnn / T-Wnn-kk

## Érintett kapuk és bizonyíték
| Kapu | Státusz | result.json |

## Regresszió
[ ] a korábban PASS kapuk újrafuttatva PASS (lista)
[ ] arany-referencia nem változott / változott (külön indoklás és jóváhagyás)

## Legacy
[ ] a tiltott útvonalakon nincs változás
```

### 12.3. Példa `result.json`

```json
{
  "schemaVersion": 2,
  "sprint": "W01",
  "gate": "QG-BUILD-01",
  "status": "PASS",
  "buildId": "a1b2c3d-20261223",
  "commit": "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
  "timestampUtc": "2026-12-23T10:15:00Z",
  "profile": "CI",
  "hardware": "linux/x64",
  "browser": "node",
  "scenario": { "id": "SC-BUILD-TWICE" },
  "measurements": { "filesCompared": 14, "filesDiffering": 0 },
  "thresholds": { "filesDiffering": 0 },
  "runs": { "count": 1 },
  "operator": "automata",
  "attachments": ["dist-hashes-a.txt", "dist-hashes-b.txt"],
  "notes": ""
}
```

### 12.4. Parancsok gyorslistája

```
cd game
npm ci
npm run typecheck && npm run lint
npm test && npm run test:sim
npm run build && npm run e2e
npm run selftest:gates
npm run gate -- all --sprint W01
```

### 12.5. Miért így

A legacy legnagyobb hiánya nem egy funkció volt, hanem a visszajelzés: semmi nem szólt, amikor valami elromlott, és semmi nem bizonyította, hogy valami megjavult. Ez a sprint ezért kizárólag visszajelzést épít. Minden további sprint sebessége és biztonsága azon múlik, hogy az itt felhúzott kapuk valóban bukni tudnak-e — ezért kap külön kaput az önpróba (W01-G2), és ezért nem zárható le a sprint úgy, hogy a CI csak a fejlesztő gépén „fut".
