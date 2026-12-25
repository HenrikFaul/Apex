# W01 — Alapozás: build, CI, tesztkeret, asset-manifest, legacy-alapvonal

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | Web |
| Előfeltétel | nincs (első sprint) |
| Érintett könyvtárak | `game/**` (új kódbázis), `.github/workflows/game-ci.yml` (új fájl a repo gyökerében), `.github/pull_request_template.md` (új) |
| Tiltott területek | `index.html`, `lib/`, `godot/`, `android/`, `tracks/`, `scripts/`, `vercel.json` — a `699b8be` alapvonalhoz képest **egyetlen bájt sem változhat**; az `ue5/` csak U-sprint feladatának PR-jában (4.11) |
| Kapcsolódó hibák | DEF-032, DEF-035, DEF-036, DEF-037, DEF-038, DEF-009 |
| Kapcsolódó kapuk | QG-CODE-01, QG-BUILD-01, QG-STAB-01; sprintkapuk: W01-G1…G5. Csak az eszközük készül itt, a kapu a W02-ben zár: QG-CODE-02, QG-CODE-03 |
| Átvett elemek | RE-044 (a legacy QA-szkript mérési ötletei: draw call, háromszög, heap, konzolhiba), RE-045 (hibakereső kampók), RE-046 (a futó régi játék) — csak az alapvonal rögzítéséhez |
| Legacy-alapvonal | `699b8be` = az auditált `901104b` + egyetlen megengedett sor az `index.html`-ben (a DEF-046 javítása, a tulaj kérésére). Kódhivatkozás továbbra is a `901104b`-re szól |
| Közös szabályok | `plans/KOZOS_ALAP.md` (kötelező), `plans/SPRINT_TERKEP.md` W01 szakasza |

## 1. Cél és eredmény

**Cél:** olyan alap, amelyen a következő 19 sprint úgy tud építkezni, hogy a hiba azonnal látszik. A sprint végén a `game/` egy üres, de futó alkalmazás, amely tiszta klónból bájtra reprodukálhatóan épül (kivétel a `build.json` egyetlen időmezője, 4.6), minden változását gépi kapuk őrzik, és a legacy játék mérhető alapvonala rögzítve van, hogy a W20-ban bizonyítani lehessen: az új jobb.

**Mérhető eredmények:**

1. `git clone` → `cd game && npm ci && npx playwright install chromium && npm run gate` 0 kilépési kóddal végez. Előfeltétel: git, az `.nvmrc` szerinti Node és hálózat; Linuxon a böngésző rendszercsomagjai is (`npx playwright install --with-deps chromium`). A paraméter nélküli `gate` jelentése: 4.8.
2. A CI a repo gyökeréből **minden** PR-on elindul, és a beolvasztás kötelező ellenőrzése; naponta egyszer ütemezve is fut a `main`-en.
3. Minden gépi kapuról teszt bizonyítja, hogy **tud bukni** (szándékosan hibás minta megbuktatja).
4. A buildbe égetett azonosító a git SHA-t tartalmazza; a bizonyíték-fájlok erre hivatkoznak.
5. A legacy játék alapvonala (betöltés, rajt, képkockaidő, rajzolási terhelés, memória, arany-képek) rögzítve a tulaj D-REF gépén, mindkét állapotról (`901104b`, `699b8be`).

**Nem cél:** játéklogika, megjelenítés, fizika. Ebben a sprintben a képernyőn csak a build-azonosító és egy „APEX — váz" felirat látszik.

## 2. Kiinduló állapot

### 2.1. A legacy tanulságai

- Nincs `package.json`, teszt, lint, típusellenőrzés és CI; a játék egyetlen 44 917 soros fájl (DEF-032, DEF-035).
- A build nem reprodukálható: a modellek nincsenek a repóban ([.gitignore:3] `assets/models/vehicles/*.glb`), a git-alapú telepítés ki van kapcsolva ([vercel.json:4] `"git": { "deploymentEnabled": false }`), a legutóbbi hat éles telepítés 7,4 óra alatt, kézzel ment ki (a telepítési naplóból: audit 6. fejezet; DEF-036).
- A minőségi „kapu" szoftveres megjelenítőn futott ([scripts/qa-reference7.mjs:313] `args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader",`), a KPI-mérés alapértelmezésben 640×360-on, a referenciaképek 1280×720-on ([scripts/qa-reference7.mjs:21] `QA_W/QA_H (KPI viewport, alap 640x360)`), ezért a döntések nem a játékos gépén tapasztalt valóságra épültek (DEF-037).
- A forrásba 603 KB base64-szöveg van ágyazva (öt kép, dekódolva kb. 453 KB), egyetlen sorban: [index.html:3393] `const IMG={menu:"data:image/jpeg;base64,` (DEF-009).
- A leírás elszakadt a kódtól: [ARCHITECTURE.md:31] `- **Pálya:** ~1,96 km zárt spline emelkedőkkel` — a kód 31 pályát tartalmaz (DEF-038). Tanulság: ami a dokumentumból gépileg ellenőrizhető, azt a CI ellenőrizze (4.14).
- Ami a méréshez használható: a játék a teljes belső állapotát kiteszi ([index.html:44666] `window.__apex={renderer:renderer,scene:scene,camera:camera`), a rajzolási számlálót képkockánként egyszer nullázza ([index.html:37115] `renderer.info.autoReset=false;`), ezért két képkocka között olvasva az az egész képkocka összege, és a visszaszámlálás eseményeit időbélyeggel naplózza ([index.html:38575] `window.__apexCountdown={log:[],wall:!_P0DESK_OFF};`).

### 2.2. A már megkezdett váz állapota (`main`, `1337a69` → `699b8be`)

A `main` ágon él egy `game/` váz; az első változata a `1337a69`, a `699b8be` állapot már a W01–W11 első változatát tartalmazza. Ez **nem tekinthető elfogadottnak**: a jelen sprint első feladata a tételes összevetés ezzel a specifikációval. A második állapotoszlop forrásolvasás eredménye, nem állapotítélet; kaput csak bizonyíték zár. Ahol e fájl „üres oldalt" ír, a `main`-en élő kezdőoldal értendő (ma a W03 kalibrációs jelenete); a küszöbök azonosak, és a már megírt későbbi kódot e sprint nem törli.

| # | Megfigyelés a `1337a69`-en | A `699b8be`-n olvasható állapot | Teendő |
|---|---|---|---|
| G-01 | A CI-folyamat a `game/.github/workflows/ci.yml` alatt van; a GitHub csak a repo gyökerében lévő `.github/workflows/` fájlokat futtatja, tehát a CI **nem él** | változatlan: a gyökérben nincs `.github/`, pedig a `game/evidence/W01/gap-report.md` „pótolva" állítást tesz | T-W01-02 |
| G-02 | Nincs lefedettség-mérő; a QG-CODE-02 nem mérhető | van, rögzített verzióval és küszöbbel | T-W01-03 ellenőrzi |
| G-03 | A rögzített bizonyítékban a build-azonosító `nogit-20261222` — SHA nélkül nem azonosít buildet | a `nogit` tartalék megmaradt, a W01 bizonyítékai SHA nélküliek; a dátum helyi idő, nem UTC | T-W01-04 |
| G-04 | 4 tesztfájl van; arra, hogy a kapuk bukni tudnak, csak a függőség-ellenőrzőnek van önpróbája | van `selftest:gates`, 13 mintával; build-, füstteszt-, típus- és bizonyíték-minta hiánya ellenőrizendő | T-W01-06 |
| G-05 | A füstteszt saját szkript; nincs valódi böngészős teszt konzolhiba-figyeléssel | változatlan (a füstteszt HTTP-kérés, nem böngésző) | T-W01-07 |
| G-06 | A `gate` parancs egyetlen, W01-re beégetett lépéssort futtat; nem paraméterezhető kapu-azonosítóval, profillal, szcenárióval | részben: `--sprint`, `--profile`, `--scenario` van; `--track`, `--car` nincs; a W03 kapui beégetett külön ágon futnak | T-W01-05 |
| G-07 | A bizonyíték-sémából hiányzik: commit, böngésző, szcenárió, seed, mérő | a séma v2-ben szerepelnek; a `hardware` egyetlen szöveg | T-W01-05 |
| G-08 | Az importok vegyesen kiterjesztéssel és anélkül szerepelnek | részben: a szabály csak a `core` és a `sim` alatt él | T-W01-03 |
| G-09 | A legacy-alapvonal és a böngészős mérés „NOT RUN" | változatlan; a segédszkript egyetlen pillanatképet olvas a konzolból, időt és percentilist nem mér | T-W01-09 |
| G-10 | Nincs PR-sablon, kötelező ellenőrzés és ágvédelem | változatlan (leírás van a tulajnak, sablon nincs) | T-W01-02 |
| G-11 | A manifest a `game/` gyökerében áll, nem a kiszolgált `public/assets/` alatt | változatlan; a közös hely `public/assets/assets.manifest.json` (4.7), a licencfájl marad `game/LICENSES.json` | T-W01-11 |
| G-12 | Nincs előnézeti beállítás | van `game/vercel.json`, de a teljes `/assets/` útvonal egy évig változhatatlan fejlécet kap — a manifest is (4.12) | T-W01-10 |

Ami jó és megtartandó: a rögzített függőségverziók, a `sim`/`core` rétegre vonatkozó tiltott importok és globálisok lint-szabályai, a függőség-ellenőrző önpróbája, a manifest-, licenc- és bizonyíték-séma megléte.

## 3. Hatókör

**Benne van:** build-lánc, szkriptek, lint/típus/formázás, függőségi határok, tesztkeret négy szinten, CI, PR-sablon, build-azonosító, manifest- és licenc-séma v0 ellenőrzővel, bizonyíték-keret és kapufuttató, ADR-sablon, hozzájárulási szabályok, előnézeti telepítés, legacy-alapvonal.

**Nincs benne:** bármilyen játékfunkció; az asset-pipeline eszközei (W04); a renderer (W03); a fix lépésű ciklus és az állapotgép érdemi felülvizsgálata (W02 — a vázban már meglévő `src/core` modulokat ez a sprint csak lefordítja és linteli, nem minősíti).

## 4. Műszaki specifikáció

### 4.1. Könyvtárszerkezet

A `KOZOS_ALAP.md` 2. pontja szerint. Ebben a sprintben minden ott felsorolt `src/` alkönyvtár létezik, az `src/sw/` kivételével (azt a W19–W20 hozza létre); az üresek egy `README.md`-t tartalmaznak a réteg felelősségével és tiltásaival. A sémák helye `game/schemas/`, a játékadaté `game/data/`, az asset-forrásleíróké `game/assets-src/`. A teszt-könyvtárak: `tests/unit`, `tests/sim`, `tests/e2e`, `tests/visual`, `tests/perf`, `tests/fixtures/violations` (szándékosan hibás minták a kapuk önpróbájához).

### 4.2. Eszközverziók és konfiguráció

- Node: az `.nvmrc`-ben **pontos** verzióval (nem csak főverzióval) rögzített LTS; a CI és a helyi fejlesztés ezt használja. A `package.json` `engines.node` mezője ugyanennek a főverziója (`NN.x` alak), mert az előnézeti tárhely ebből választ. A reprodukálhatóság (QG-BUILD-01) azonos Node-verzióra szól; a `build.json` rögzíti a ténylegeset.
- Csomagkezelő: `npm`, `package-lock.json` a repóban; telepítés csak `npm ci`-vel.
- Minden függőség **pontos verzióval** (nincs `^` és `~`).
- TypeScript: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `moduleResolution: "bundler"`, `isolatedModules`.
- Importstílus: a TypeScript-modulok relatív importja **kiterjesztés nélkül** (`.ts`, `.js` nem írható ki); ezt lint-szabály kényszeríti ki a `src` és a `tests` alatt. A nem kódmodul (`.json`, `.css`, munkás- és shader-fájl) kiterjesztéssel importálandó, különben nem oldható fel.
- Formázás: Prettier, a CI `prettier --check`-kel ellenőriz.
- A build nem ágyaz be bináris fájlt szövegként: a Vite `build.assetsInlineLimit` értéke 0.

### 4.3. Szkriptek

| Szkript | Mit csinál | Időkeret |
|---|---|---|
| `dev` | fejlesztői szerver | — |
| `build` | éles build a `dist/` alá, beégetett build-azonosítóval | ≤ 60 s |
| `typecheck` | `tsc --noEmit` | ≤ 30 s |
| `lint` | ESLint + Prettier-ellenőrzés + függőségi határok + dokumentáció-egyezés (4.14) | ≤ 30 s |
| `test` | egységtesztek lefedettséggel | ≤ 60 s |
| `test:sim` | determinisztikus szcenáriók fej nélkül | ≤ 120 s |
| `e2e` | böngészős füstteszt a már buildelt `dist/` csomagon (nem buildel újra; hiányzó `dist/` hiba) | ≤ 120 s |
| `perf` | teljesítmény-harness (ebben a sprintben csak váz) | — |
| `validate:manifest` | asset-manifest és licenc-nyilvántartás ellenőrzése | ≤ 10 s |
| `gate` | kapufuttató (4.8) | a kaputól függ |
| `selftest:gates` | a kapuk önpróbája hibás mintákkal (4.9) | ≤ 120 s |

### 4.4. Lint-szabályok (kötelező minimum)

| Szabály | Hatókör | Miért |
|---|---|---|
| nincs `any` | `src/**` | típusbiztonság (QG-CODE-03) |
| nincs üres blokk, üres `catch` sem | `src/**`, `tests/**` | DEF-034 |
| tiltott import: megjelenítési rétegek | `src/core/**`, `src/sim/**` | réteghatár |
| tiltott import: `three` | `src/**`, a `render`, a `game` és a `debug` kivételével | réteghatár; a `src/assets` sem lát megjelenítést (W04 6.) |
| tiltott globális: `window`, `document`, `navigator`, `location` | `src/core/**`, `src/sim/**`; a `location` egyetlen kivétele a `src/core/config` (lásd a `location.search` sort) | fej nélküli futtathatóság |
| tiltott tulajdonság: `Math.random`, `performance.now`, `Date.now`, `new Date()` | `src/core/**`, `src/sim/**` | determinizmus (DEF-017) |
| tiltott: `setTimeout`, `setInterval`, `requestAnimationFrame` | `src/core/**`, `src/sim/**` | szimulációs idő |
| tiltott: `innerHTML` hozzárendelés nem konstans értékkel | `src/ui/**` | biztonság, DEF-029 |
| tiltott: `location.search` olvasása | `src/**`, a `src/core/config` kivételével; ott is csak fordítási idejű fejlesztői ágban, a `game` által hívott függvényen belül (W02 4.6) — betöltéskor nem futhat le, mert a Node-os teszt ott a `location` hiánya miatt elszállna | DEF-033 |
| tiltott: 1024 karakternél hosszabb `data:` cím a forrásban | a `game/` alatt: `src/**`, `index.html`, `data/**` | DEF-009 |
| függvényhossz ≤ 60 sor, fájlhossz ≤ 400 sor, komplexitás ≤ 12 | `src/**` | QG-CODE-03 |
| nincs `console.log` | `src/**` (a naplózó modul kivételével) | zajmentes konzol, QG-STAB-01 |
| nincs kiterjesztés relatív importban | `src/**`, `tests/**` | egységesség (G-08) |

A fájl- és függvényméret-korlát alól kivétel csak ADR-rel adható, a fájl elején hivatkozva. A `main`-en már élő, későbbi sprinthez tartozó kód (pl. `render`, `sim/ai`, `sim/race`) sértő fájljai a szabály felvételekor egyetlen ADR listájába kerülnek, a gazda-sprinttel mint lejárattal; a lista csak rövidülhet, új fájlra a szabály azonnal él. Enélkül a QG-CODE-01 csak idegen sprintek kódjának átírásával lenne teljesíthető.

### 4.5. Függőségi határok

Megengedett importirányok (a nyíl jelentése: „importálhatja"):

```
game  → core, sim, render, assets, audio, ui, debug
render, audio, ui, debug → core, sim (csak típus, lásd lent), assets
debug → render (csak típus)
assets → core
sim   → core
core  → (semmi a projekten belül)
sw    → (semmi a projekten belül)
src/main.ts (belépési pont) → game
```

- **A `sim` olvasása:** a `render`, `audio`, `ui`, `debug` réteg a `sim`-ből kizárólag típust importál (`import type`). Az értéket — a pillanatképet és a `render` esetében a csak olvasó `TrackQuery` felületet (a kamera falsöpréséhez, W08) — futás közben a `game` kompozíciós gyökér adja át. `sim`-érték importja hiba.
- **Szolgáltatásmunkás:** az `src/sw/` (W19–W20) a játékból semmit nem importál, és a játékból sem importálja senki; önálló belépési pont.

A `tools/check-deps` ezt a táblát ellenőrzi minden `src` fájl importjain, a típus- és az értékimportot megkülönböztetve; a táblában nem szereplő `src` alkönyvtár hiba; a tábla a szkriptben adatként szerepel, és egységteszt bizonyítja, hogy megegyezik az itt leírttal. Körkörös import bármely két modul között hiba.

### 4.6. Build-azonosító

- Formátum: `<sha7>-<ÉÉÉÉHHNN>`; nem tiszta munkafánál `-dirty` utótag. A `sha7` a teljes commit-azonosító első hét jegye (a rövidített git-kimenet ütközésnél hosszabb lehet), a dátum a commit dátuma **UTC-ben**. Az UE-sáv 12 jegyű SHA-t és ugyanezt a dátumformát használja (U01); ez dokumentált eltérés, a két azonosító előtag-egyezéssel vethető össze.
- **Tiszta munkafa:** a `game/evidence/` alatti változás nem számít; minden más módosított vagy nem követett fájl igen. Enélkül a kapufuttató első kiírt `result.json`-ja a következő kapu buildjét `-dirty`-vé tenné, és a kapusor soha nem lehetne érvényes (02, É1).
- Forrás: build időben a git-ből; ha a SHA nem olvasható, **a build hibával leáll** (nincs `nogit` tartalék). Kivétel a fejlesztői szerver, ott `dev` az érték.
- A CI-ben `-dirty` utótagú build hibának számít; helyben elkészül, de kapu nem adhat rá PASS-t.
- Megjelenés: a kezdőképernyő láblécében, a böngésző-konzol első naplósorában (a naplózó modulon át), és a `dist/build.json` fájlban (`buildId`, `commit`, `builtAtUtc`, `node`, `three`).
- A reprodukálhatósági teszt a `builtAtUtc` mezőt kizárja az összevetésből; a dátumrész a commit dátumából származik, nem a fali órából. A `builtAtUtc` más kimeneti fájlba nem kerülhet be.

### 4.7. Asset-manifest és licenc-nyilvántartás (v0)

Fájlok: `game/public/assets/assets.manifest.json` (a manifest; a W04-től generált), `game/LICENSES.json` (a licenc-nyilvántartás, a `main` ág nevén), sémáik a `game/schemas/` alatt. A letöltési zárolás (`game/assets.lock.json`) a W04 feladata.

Manifest-bejegyzés mezői: `id`, `path`, `sha256`, `bytes`, `kind` (az `assets-src/` fajtái: `car`, `prop`, `hdri`, `texture-set`, `track-piece`, `env-kit`, `audio`, `ui`), `licenseId`, `tags[]`. A W04 bővíti LOD-, memória- és kötegmezőkkel; a séma `schemaVersion` mezőt tartalmaz (v0: 1; a W04 v1-é: 2).

Licenc-bejegyzés mezői: `licenseId`, `name`, `url`, `redistributionAllowed` (logikai), `commercialAllowed` (logikai), `attribution`, `source`, `acquiredAt`, `notes`.

Az ellenőrző (`validate:manifest`) hibát ad, ha: a fájl hiányzik; a hash vagy a méret nem egyezik; a `licenseId` nem létezik; a licenc nem engedi a nyilvános terjesztést; a `public/assets` alatt van a manifestben nem szereplő fájl. Az utóbbi szabály alól két kivétel van: maga az `assets.manifest.json` (különben az üres manifest is mindig megbukna) és a könyvtár `README.md`-je. E sprint saját assetet nem vesz fel; a `main`-en már élő W04-mintaassetek bejegyzései megmaradnak. Az ellenőrző helyességét a hibás minták bizonyítják.

### 4.8. Bizonyíték-keret és kapufuttató

Bizonyíték helye: `game/evidence/<sprint>/<kapu>/result.json` + mellékletek; ha egy kaput több profilon vagy változatban kell mérni, változatonként alkönyvtár: `<kapu>/<profil vagy változat>/result.json` (pl. `QG-PERF-01/D-REF/`, `QG-HAND-02/wet/`). A futtató meglévő eredményt csak azonos profilú és változatú új futással ír felül; `NOT RUN` soha nem ír felül lemért eredményt.

A bizonyíték a mérés **utáni** commitba kerül, ezért a `commit` mező a mért build commitja, nem a bizonyítékot tartalmazóé.

A `result.json` kötelező mezői:

| Mező | Tartalom |
|---|---|
| `schemaVersion` | egész |
| `sprint`, `gate` | pl. `W01`, `QG-BUILD-01` |
| `status` | `PASS` \| `HOLD` \| `FAIL` \| `NOT RUN` |
| `buildId`, `commit` | a mért build azonosítói |
| `timestampUtc` | mérés ideje |
| `profile` | `D-REF` \| `D-MIN` \| `M-REF` \| `CI` |
| `hardware` | objektum: `cpu`, `gpu`, `driver`, `ram`, `display`, `os`; ami a gépen nem létezik, annak értéke `"n/a"` |
| `browser` | név és verzió, vagy `node` |
| `scenario` | objektum: `id` mindig; `track`, `car`, `weather`, `camera`, `seed` hardveres, szimulációs és látványkapunál kötelező |
| `measurements` | mért értékek mértékegységgel a névben (`p95Ms`, `heapMb`); teljesítménykapunál a mérési mód is (`A`, `B`, `C` — 02, 3. fejezet) |
| `thresholds` | az alkalmazott küszöbök |
| `runs` | ismétlések száma, medián, szórás |
| `operator` | `automata` vagy a mérő neve |
| `attachments[]` | képek, trace-ek, naplók relatív útvonala |
| `notes` | szabad szöveg |

Kapufuttató: `npm run gate -- <kapu> [--sprint <Wnn>] [--profile <jel>] [--scenario <azonosító>] [--track <azonosító>] [--car <azonosító>]`.

| Hívás | Jelentés |
|---|---|
| `npm run gate` | minden kapu, amely `CI` profilon kiadható, a 6. pont sorrendjében; a hardveres és a tulajdonosi kapukat nem futtatja, csak felsorolja; vegyes kapunál csak a CI-rész fut, és csak az számít a kilépési kódba |
| `npm run gate -- <kapu>` | egy kapu |
| `npm run gate -- all --sprint W01` | az adott sprint összes kilépési kapuja, a tulajdonosiak is (bizonyíték híján HOLD vagy NOT RUN) |
| `npm run gate -- all` | minden sprint minden kapuja (QG-REG-01) |

- A `--sprint` azt a sprintet jelöli, amelynek a bizonyítékai közé az eredmény kerül; elhagyva a kaput létrehozó sprint. `--profile` alapértéke `CI`. A `--track` és a `--car` értéke a `scenario` mezőbe kerül. Ismeretlen kapu, kapcsoló vagy azonosító hiba.
- A lépéssort, a küszöböt, az engedélyezett profilokat és a kapu fajtáját egy adatfájl (`tools/gates.json`) adja; kapuazonosítóra elágazó kód a futtatóban nincs.
- A lépéseket a `KOZOS_ALAP.md` 6. pontja szerinti sorrendben futtatja, az első hibánál megáll, és mindig ír `result.json`-t a megkezdett kapuhoz. Több kapunál a hátralévők az összesítőben NOT RUN sorként jelennek meg.
- **Kilépési kód:** 0 = minden kért kapu PASS; 1 = legalább egy FAIL; 2 = hibás hívás vagy érvénytelen `result.json`; 3 = nincs FAIL, de van HOLD vagy NOT RUN.
- **Hardveres kapu `CI` profilon nem adhat PASS-t:** a futtató `NOT RUN`-t ír, és 3-as kóddal lép ki. Hardveres a QG-LOAD, a QG-PERF, a QG-MEM és a QG-VIS család, valamint a QG-HAND-04 teljes lánca (02, 2.0). Vegyes kapunál (`gates.json`: `ciPart`) a CI-ben mérhető rész külön részeredmény: a QG-MEM-02 számlálói és a QG-HAND-04 lépésszintű része; a kapu egésze a hardveres részig HOLD.
- **Tulajdonosi kapu** (`gates.json`: `kind: owner`; itt W01-G1, -G4, -G5): a futtató a kapu könyvtárában lévő, kézzel kitöltött `owner.json`-t értékeli. PASS csak akkor, ha a `gates.json`-ban felsorolt minden mező ki van töltve (mérő, dátum, commit, hivatkozás, mért érték), a küszöbök teljesülnek, és minden hivatkozott melléklet létezik; hiányzó fájlnál HOLD, mérőkapunál (W01-G5) NOT RUN. A `result.json` kézzel nem szerkeszthető.
- **Buildet igénylő kapu** (pl. QG-STAB-01) a meglévő `dist/`-et használja, ha a `build.json` `commit` mezője a mért commit, és nem `-dirty`; különben előbb buildel.
- `-dirty` vagy SHA nélküli buildre a futtató nem ad PASS-t.

### 4.9. A kapuk önpróbája

A `tests/fixtures/violations/` alatt minden gépi szabályhoz és minden gépi kapuhoz van egy szándékosan hibás minta:

| Ellenőrző | Hibás minták |
|---|---|
| típusellenőrzés | `type-error.ts` |
| lint (4.4, soronként legalább egy) | `sim-imports-three.ts`, `empty-catch.ts`, `math-random-in-sim.ts`, `any-in-core.ts`, `long-function.ts`, `embedded-data-uri.ts`, … |
| függőségi határok (4.5) | `circular-import/`, `render-imports-sim-value.ts`, `sw-imports-core.ts` |
| manifest és licenc (4.7) | `manifest-wrong-hash.json`, `manifest-nc-license.json` és a többi hibafajta |
| bizonyíték-séma, futtató (4.8) | `ci-perf-pass.json`, `dirty-pass.json` |
| reprodukálhatóság (QG-BUILD-01) | két kis `dist`-minta egy eltérő bájttal |
| füstteszt (QG-STAB-01) | három statikus lap: `console.error`, nem kezelt hiba, 404-es kérés |
| legacy-őr (4.11) | tiltott fájl módosítása, törlése és átnevezése |

- **Hatókörös szabály mintája:** a minták nem a `src/` alatt élnek, ezért egy `src/sim/**` hatókörű szabály magától nem futna le rajtuk. Minden minta első sora megadja a látszólagos útvonalát (`// path: src/sim/x.ts`), és az önpróba ezzel az útvonallal adja át az ellenőrzőnek.
- A `selftest:gates` minden mintára lefuttatja a megfelelő ellenőrzőt, és **akkor zöld, ha az ellenőrző elbukik** a várt szabály-azonosítóval vagy hibaüzenettel. Más okból bekövetkező bukás nem számít.
- **Ellenpróba:** ellenőrzőnként egy hibátlan minta is van, amelyre 0 hibát kell adnia; enélkül a mindig bukó ellenőrző is „működne".
- A minták ki vannak zárva a rendes lint-, típus-, formázás- és lefedettség-futásból. Új gépi szabály csak a hozzá tartozó hibás mintával együtt vehető fel: egy teszt a 4.4 szabálylistáját és a `gates.json` gépi kapuit (magát az önpróbát kivéve) összeveti a mintákkal, és hiány esetén bukik.

### 4.10. CI

Fájl: `.github/workflows/game-ci.yml` a **repo gyökerében**. Indítók:

- `pull_request`, **útvonalszűrő nélkül**. Útvonalra szűrt munkafolyamat nem indul el a kizárt PR-on, a kötelező ellenőrzése viszont örökre függőben marad: a csak `plans/` vagy `ue5/` alatti PR nem lenne beolvasztható, a csak `index.html`-t módosító PR-on pedig az őr le sem futna.
- `push` a `main`-re.
- `schedule`: naponta egyszer, a `main`-en (`17 3 * * *`, UTC), és kézi indítás. Itt fut a 02-es fájl 4.3 pontjának napi oszlopa; W01-ben ugyanaz a hat feladat, a hosszú készleteket a sprintek a `gates.json`-ban veszik fel.

| Feladat | Lépések | Kötelező? |
|---|---|---|
| `legacy-untouched` | az őr (4.11); kimenete még, hogy a PR érint-e `game/**`, `.github/workflows/game-ci.yml` vagy `plans/KOZOS_ALAP.md` fájlt (`push` és `schedule` esetén mindig igen) | igen; **mindig fut** |
| `static` | `npm ci` → a kapufuttatóval QG-CODE-01 (`typecheck`, `lint`, `selftest:gates`) → `validate:manifest` | igen |
| `test` | `npm ci` → `test` (lefedettséggel) → `test:sim` | igen |
| `build` | QG-BUILD-01: két üres könyvtárban `npm ci` → `build` → `test`, majd a két `dist` hash-listájának összevetése; a `dist` átadása melléktermékként | igen |
| `e2e` | a `build` átvett `dist`-jén böngészős füstteszt (szoftveres megjelenítő, csak funkcionális); a böngésző telepítése: `npx playwright install --with-deps chromium` | igen |
| `evidence` | az előző feladatok által külön feltöltött `game/evidence/` részek összegyűjtése egyetlen melléktermékbe | nem; bukás után is fut |

- **Kihagyás feladatszinten:** ha a PR nem érinti a játékot, a `static`, `test`, `build`, `e2e` a feladat feltételével marad ki; a feltétellel kihagyott feladat sikeres ellenőrzésnek számít, így a PR beolvasztható.
- **Külön gépek:** a feladatok nem látják egymás fájljait; ezért minden feladat maga tölti fel a saját bizonyítékát (bukás után is), és az `evidence` ezeket fűzi össze.
- **Letöltés:** a PR **fejcommitja** (nem az automatikus összefésülési commit, amelynek az azonosítója nem marad meg az előzményben), teljes előzménnyel és címkékkel — az őr és a build-azonosító enélkül nem működik. Hogy a fejcommit egyben az összefésült állapot legyen, az ág naprakészségét az ágvédelem írja elő (12.1).
- A munkakönyvtár `game`; a gyorsítótár kulcsa a `package-lock.json` hash-e. A munkafolyamat jogosultsága csak olvasás; titkot nem használ.
- **Időkeret:** a teljes futás ≤ 10 perc, feladatonkénti időkorláttal. A kritikus út a 4.3 kereteivel: `build` 2 × (30 + 60 + 60) = 300 s, utána `e2e` 90 s előkészítés + 120 s = 210 s, összesen 510 s ≈ 8,5 perc, plusz a feladatok indulása.

A kötelező feladatok ágvédelmi szabályként is be vannak állítva a `main`-re (ez tulajdonosi lépés; a pontos beállítás: 12.1).

### 4.11. A legacy érintetlenségének őre

A `legacy-untouched` feladat (`game/tools/check-legacy-untouched`) két szabályt ellenőriz; találatnál elbukik, és kiírja az érintett fájlokat.

1. **Befagyasztott útvonalak:** `index.html`, `lib/`, `godot/`, `android/`, `tracks/`, `scripts/`, `vercel.json`. A vizsgált állapot nem a PR fájllistájához, hanem a rögzített alapvonalhoz mérendő, így egy megkerüléssel beolvasztott módosítás a következő futáson is kiderül:
   - `git diff --no-renames --numstat legacy-baseline-699b8be HEAD -- index.html lib godot android tracks scripts vercel.json` → üres kimenet;
   - `git diff --no-renames --numstat legacy-baseline-901104b legacy-baseline-699b8be -- index.html lib godot android tracks scripts vercel.json` → pontosan egy sor: `1  1  index.html` (a DEF-046 megengedett javítása).
2. **`ue5/`:** PR-on csak akkor változhat, ha a PR címe U-sprint feladatával kezdődik (`T-Unn-kk`); a cím idegen szöveg, ezért környezeti változóként kerül a szkripthez, parancsszövegbe soha; `push` és `schedule` esetén ez a szabály nem értelmezett.

A szkript a két alapvonal **teljes** commit-azonosítóját tartalmazza (`901104ba1c46ec5b114d75eaa0cffffbc49833ec`, `699b8be1b953533604e8c541ede4d75f826fbced`), és hibát ad, ha a címke máshová mutat. Az átnevezés-felismerés kikapcsolása kötelező: bekapcsolva, a teljes fájllistában egy `index.html` → `game/x.html` áthelyezés csak az új nevén jelenne meg, és átcsúszna. Feloldás csak a W20-ban, tulajdonosi jóváhagyással.

### 4.12. Előnézeti telepítés

- Külön Vercel-projekt a `game/` gyökérkönyvtárral, git-kapcsolattal: minden PR előnézeti címet kap. Az éles `apex-alpha` projekt és a gyökér `vercel.json` érintetlen marad. A tárhely sekély klónból, a PR fejcommitjából épít; a build-azonosítóhoz ez elég.
- Build-parancs: `npm ci && npm run build`; kimenet: `dist`.
- Fejlécek (`game/vercel.json`): `Cache-Control: public, max-age=31536000, immutable` **csak** arra az útvonalra, amelynek a fájlneve tartalom-hash-t hordoz; `no-cache` a `/`, `/index.html`, `/build.json` és `/assets/assets.manifest.json` címre. A `/assets/` könyvtár egésze nem jelölhető változhatatlannak: a manifest neve állandó, egy évre beragadna a látogatók gyorsítótárába, és az új build a régi assetlistát olvasná.
- Ellenőrzés: az előnézeti címen a négy `no-cache` cím és egy hash-elt fájl válaszfejléce lekérve, a bizonyítékhoz csatolva (W01-G4).
- Az előnézeti oldal láblécében a build-azonosító látszik; hibajelentés csak azonosítóval fogadható el.

### 4.13. Legacy-alapvonal

Cél: rögzített, megismételhető mérés a régi játékról, amelyhez a W20 4.11 az újat hasonlítja.

- **Két állapot:** `legacy-baseline-901104b` (az auditált commit, erre szólnak a tulaj panaszai) és `legacy-baseline-699b8be` (a DEF-046 javítása után). Minden mérés mindkettőről készül.
- **Mérés helye:** a tulaj **D-REF** gépe, valódi GPU-val, 1920×1080-on, helyi statikus kiszolgálóról, a két címke külön munkakönyvtárából. A modellek nincsenek a repóban: a tulaj gépén lévő készlet kerül mindkét könyvtárba, hash-listával rögzítve. Az éles oldal csak akkor mérhető, ha a letöltött `index.html` sha256-a megegyezik a címke állományáéval; build-azonosító híján másból nem tudható, melyik kódot mérjük.
- **Pályák** (mind a kód saját, kitalált pályája; a W20 párosítása az első kettőre épül): `neon-city` (éjszakai, városi), `desert-highway` (nappali), `apex-alpen` (havas, hegyi). Választás a meglévő `?track=<azonosító>` paraméterrel; alapértelmezett autó, 12 autós mezőny, alapértelmezett (`auto`) minőség. Az `auto` futás közben is változtat a felbontáson, ezért a tényleges belső felbontás is rögzítendő.
- **Eszköz** (`game/tools/legacy-baseline/`): külső mérőprogram a T-W01-07 böngésző-vezérlőjével, látható ablakban, valódi GPU-n, új profillal. Konzolba illesztett szkript nem elég: a betöltés előtt nem tud elindulni, és a nyitott fejlesztői eszköz a mérést érvényteleníti (02, 2.3). A program a legacy **fájljait nem módosítja**; a nyilvános kampókat olvassa, illetve hívja: [index.html:44669] `setCam:(m)=>{camMode=m;updateCamera(1);updateHUD(1);}`, [index.html:44671] `teleport:(sPos,lat,kmh)=>`.

| Mért érték | Meghatározás | Futás |
|---|---|---|
| Hideg betöltés a menüig (s) | navigáció kezdete → a `#btn-race` gomb látható, és két egymást követő képkocka lefutott | gépi, 5 ismétlés mediánja |
| „Verseny" → rajtrács (s) | valódi kattintás a `#btn-race` gombra a menü első kezelhető képkockáján → a `__apexCountdown` napló `arm` eseményét követő első képkocka | gépi, 5 ismétlés mediánja |
| Visszaszámlálás hossza (ms) | `arm` → `GO` a naplóból; medián és szórás, a kód szerinti 3600 ms-hoz mérve | gépi, 5 ismétlés |
| Képkockaidő p50/p95/p99 (ms) | a `GO` eseménytől az első kör végéig + 5 s, legalább 60 s; minden képkocka; **B mód** (feloldott képfrissítés, 02 3. fejezet) — zárolt képfrissítésnél 60 Hz-en soha nem lenne 16,7 ms alatt, és a W20 nem vethetné össze | a tulaj vezet, pályánként és állapotonként egy kör |
| Rajzolási hívás, háromszög | a képkocka összege (`renderer.info.render`); medián és legrosszabb | ugyanaz a kör |
| JS heap (MB) | a kör végén és öt újraindítás után, kényszerített szemétgyűjtéssel | gépi |
| Fekete arány (%) | a QG-STAB-02 képlete 30, a pálya hosszán egyenletesen elosztott helyen, két nézetből; a legrosszabb öt minta képként mentve, hogy a W03 detektora újraszámolhassa | gépi |
| Konzolhibák száma | a teljes futás alatt | gépi |

- **Hálózat a betöltésekhez:** 50 Mbit/s le, 10 Mbit/s fel, 20 ms (02, 2.3); fojtás nélkül a helyi kiszolgáló hamisan gyors.
- **Arany-képek:** pályánként három, a pályahossz arányában rögzített helyen (rajtrács, egy kiemelt kanyar bejárata, célegyenes), álló autóval, követő és belső nézetből, 1280×720-on: 3 × 3 × 2 = 18 kép állapotonként, összesen 36.
- **Időigény:** a tulaj aktív ideje ≤ 30 perc: előkészítés 10 perc + 6 kör (a pályák játékbeli hossza 4,1, 2,1 és 2,0 km, 150 km/h átlaggal, legalább 60 s-os ablakkal együtt 3,7 perc állapotonként) + 6 betöltés legfeljebb 1 perccel ≈ 24 perc. A felügyelet nélküli gépi rész pályánként és állapotonként kb. 15 perc, összesen kb. 1,5 óra.
- **Kimenet:** `game/evidence/W01/W01-G5/901104b/result.json` és `game/evidence/W01/W01-G5/699b8be/result.json` + képek, mérési jegyzőkönyv (02, 7.2). Amíg a tulaj nem futtatta, a státusz **NOT RUN**, a sprint pedig legfeljebb **HOLD**.

### 4.14. Dokumentumok

- `game/README.md`: telepítés, szkriptek, kapuk, a réteghatárok rövid leírása. A benne felsorolt szkriptnevek és kapuazonosítók egyezését a `package.json`, illetve a `tools/gates.json` tartalmával a `lint` ellenőrzi (DEF-038).
- `game/CONTRIBUTING.md`: a `KOZOS_ALAP.md` tiltólistája fejlesztői nyelven, a tesztelési sorrend, a bizonyíték-szabályok.
- `game/docs/adr/0000-template.md`: kérdés, lehetőségek, döntés, mérési feltétel, következmények, felülvizsgálat ideje.
- `.github/pull_request_template.md`: a PR címének formája (`T-Wnn-kk` vagy `T-Unn-kk`), változás-osztály, érintett kapuk, bizonyíték-hivatkozások, „a legacy nem változott" jelölő.

## 5. Fejlesztői promptok

> Minden feladat önállóan kiadható. Közös szabály mindegyikhez: olvasd el a `plans/KOZOS_ALAP.md`-t; a tiltott területekhez nem nyúlhatsz; a feladat végén futtasd a megadott ellenőrzést, és a kimenetét csatold. Függőségi sorrend: 01 → 04, 05 → 03, 08, 11 → 07 → 02 → 06 → 10, 09.

**T-W01-01 — Állapotfelmérés a meglévő vázról**
Cél: tételes eltéréslista a `game/` jelenlegi tartalma és e sprintfájl 4. fejezete között. Lépések: (1) futtasd tiszta klónból: `npm ci`, `typecheck`, `lint`, `test`, `build`, és rögzítsd a kimenetet; (2) menj végig a 4.1–4.14 pontokon, és minden pontnál jelöld: megfelel / részben / hiányzik, fájlhivatkozással; (3) ellenőrizd a 2.2 táblázat G-01…G-12 megfigyeléseit a `main` aktuális commitján, és egészítsd ki; a `game/evidence/W01/` meglévő állításait vesd össze a fájlokkal (a G-01 pótlásáról szóló állítása nem volt igaz). Tiltás: ebben a feladatban kódot ne módosíts. Elfogadás: `game/evidence/W01/gap-report.md` a teljes listával. 

**T-W01-02 — CI a repo gyökerébe, PR-sablon**
Cél: a 4.10 és 4.11 szerinti folyamat éljen. Lépések: (1) hozd létre a `.github/workflows/game-ci.yml` fájlt a hat feladattal, a három indítóval (PR útvonalszűrő nélkül, `main`-push, napi ütemezés), a fejcommit teljes előzményű letöltésével és a feladatszintű kihagyással; (2) töröld a `game/.github/` alatti másolatot; (3) hozd létre és küldd fel a két alapvonal-címkét: `git tag legacy-baseline-901104b 901104ba1c46ec5b114d75eaa0cffffbc49833ec`, `git tag legacy-baseline-699b8be 699b8be1b953533604e8c541ede4d75f826fbced`, majd `git push origin legacy-baseline-901104b legacy-baseline-699b8be`; (4) írd meg a `legacy-untouched` feladat szkriptjét (`game/tools/check-legacy-untouched`) a 4.11 két szabályával, egységteszttel; (5) add hozzá a PR-sablont; (6) a 12.1 alapján írd le a tulajnak az ágvédelem beállítását. Tiltás: titkos kulcs vagy tárolt titok nem kerülhet a folyamatba. Elfogadás (W01-G1, W01-G3): három próba-PR: (a) `game/**`-t érintőn mind a hat feladat lefut; (b) csak `plans/**`-t (de nem a `KOZOS_ALAP.md`-t) érintőn a kötelező ellenőrzések közül egy sem marad függőben, a PR beolvasztható; (c) `index.html`-t módosító, illetve átnevező ágon a `legacy-untouched` bukik. A (b) és (c) PR beolvasztás nélkül lezárandó.

**T-W01-03 — Könyvtárváz, lint, típus, réteghatár, lefedettség, importstílus**
Cél: a 4.1, 4.2, 4.4 és 4.5 teljes megvalósítása. Lépések: (1) könyvtárváz és réteg-leírások; (2) egészítsd ki a TypeScript-beállításokat; (3) vedd fel a 4.4 táblázat minden szabályát a megadott hatókörrel; (4) a `tools/check-deps` táblája a 4.5 szerint, típus- és értékimport megkülönböztetésével, körkörösség-kereséssel; (5) lefedettség-mérés a `test` szkriptben, a `src/core` és a `src/sim` külön kimutatásával; a küszöb (sor ≥ 85%, ág ≥ 75%) a `gates.json`-ban áll a QG-CODE-02 kapunál; (6) egységesítsd az importokat kiterjesztés nélkülire. A lefedettség W01-ben csak jelentés; a QG-CODE-02 a W02 kilépési kapuja, onnantól a küszöb megsértése a `test` feladatot is buktatja. Ha a meglévő modulok a küszöb alatt vannak, a küszöb nem lazítható. Elfogadás: QG-CODE-01 PASS; a lefedettségi összesítő az `evidence/W01/QG-CODE-01/` melléklete, a két könyvtár mért sor- és ágértékével.

**T-W01-04 — Build-azonosító**
Cél: a 4.6 szerinti azonosító. Lépések: (1) a build olvassa ki a teljes SHA-t és a commit dátumát UTC-ben; (2) SHA hiányában álljon le érthető hibával, a `nogit` tartalék törlendő; (3) írja ki a `dist/build.json`-t; (4) a kezdőképernyő lábléce és az első naplósor mutassa az azonosítót; (5) egységteszt a formátumra, az UTC-napváltásra és a `-dirty` ágra. Elfogadás: a buildelt csomagban az azonosító SHA-része a `git rev-parse HEAD` kimenetének első hét jegye; egy új `game/evidence/` fájl nem ad `-dirty` utótagot, egy módosított forrásfájl igen.

**T-W01-05 — Bizonyíték-séma és kapufuttató**
Cél: a 4.8 megvalósítása. Lépések: (1) bővítsd a bizonyíték-sémát a táblázat mezőire; (2) írd át a futtatót paraméterezhetőre az öt kapcsolóval (`--sprint`, `--profile`, `--scenario`, `--track`, `--car`), a lépéssorokat `tools/gates.json`-ból olvasva, kapuhoz kötött külön ág nélkül; (3) építsd be a szabályokat: hardveres kapu `CI` profilon nem adhat PASS-t, `-dirty` buildre nincs PASS, lemért eredményt `NOT RUN` nem ír felül; (4) séma-validáció minden kiírt `result.json`-ra; (5) a négy kilépési kód; (6) egységtesztek a futtató döntési logikájára. Elfogadás: `npm run gate -- QG-CODE-01` és `npm run gate -- QG-BUILD-01` érvényes `result.json`-t ír; egy `QG-PERF-01 --profile CI` hívás `NOT RUN`-t ír és 3-as kóddal lép ki; `npm run gate -- all --sprint W01` egymás után kétszer lefut úgy, hogy a második futás buildje sem `-dirty`.

**T-W01-06 — A kapuk önpróbája**
Cél: a 4.9 megvalósítása. Lépések: (1) készítsd el a hibás mintákat a 4.9 táblázat minden sorához, a látszólagos útvonallal, és ellenőrzőnként egy hibátlan mintát; (2) írd meg a `selftest:gates` szkriptet, amely mintánként a várt szabály-azonosítót vagy hibaüzenetet is ellenőrzi; (3) a teljesség-teszt: szabálylista és `gates.json` a mintákkal összevetve; (4) zárd ki a mintákat a rendes futásból. Elfogadás (W01-G2): a szkript zöld ≤ 120 s alatt; egy ideiglenes ágon egyenként kikapcsolt három szabály (egy lint, egy réteghatár, egy manifest) mindegyikére piros lesz, a naplók a bizonyíték mellé kerülnek.

**T-W01-07 — Böngészős füstteszt**
Cél: valódi böngészős teszt a buildelt csomagon. Lépések: (1) Playwright felvétele rögzített verzióval, a böngésző telepítésének leírásával; (2) az oldalnak legyen saját ikonja, hogy a böngésző automatikus ikonkérése ne adjon 404-et; (3) teszt, amelynek figyelői az oldal első szkriptje előtt kapcsolódnak: az oldal betölt, a build-azonosító látszik és megegyezik a `build.json`-nal, 10 másodperc alatt nincs `console.error`, nincs nem kezelt hiba, nincs sikertelen hálózati kérés; (4) a teszt a CI-ben szoftveres megjelenítővel fut, és ezt a `result.json` `profile: CI` mezője jelzi. Elfogadás: QG-STAB-01 az üres oldalon PASS (CI-profil, funkcionális értelemben).

**T-W01-08 — Reprodukálható build**
Cél: QG-BUILD-01. Lépések: (1) szkript, amely két külön, üres könyvtárba klónoz, és mindkettőben `npm ci && npm run build && npm test` fut ugyanarról a commitról; (2) a `dist` fájljainak sha256-listáját összeveti a `build.json` `builtAtUtc` mezőjének kizárásával; (3) eltérésnél kiírja az eltérő fájlokat; (4) ellenőrzi az azonosító SHA-részét, és lefuttatja a `validate:manifest` lépést. Elfogadás: a két build azonos, 0 eltérő fájl; a teszt a CI `build` feladatában fut.

**T-W01-09 — Legacy-alapvonal eszközei**
Cél: a 4.13 szerinti mérés előkészítése a tulajnak. Előfeltétel: T-W01-02 (címkék), T-W01-05 (séma), T-W01-07 (böngésző-vezérlő). Lépések: (1) mérőprogram és szcenárió-leíró (pályák, mérőhelyek a pályahossz arányában) a `game/tools/legacy-baseline/` alatt; (2) előkészítő szkript: két munkakönyvtár a két címkéből, a modellkészlet hash-listája, az `index.html` sha256-ának ellenőrzése; (3) a gépi mérések és a vezetett kör rögzítése a 4.13 táblázat meghatározásaival; (4) kimenet a 4.8 séma szerint, állapotonként külön; (5) kitöltési útmutató képernyőképes lépésekkel. Tiltás: a legacy fájlok módosítása, saját éles telepítés, konzolba illesztett időmérés. Elfogadás: a program szoftveres megjelenítőn mindhárom pályán, mindkét állapotban végigfut, minden mezőt kitölt, és `NOT RUN` státuszt ír (az értékek nem használhatók); a tulaj aktív ideje a jegyzőkönyv szerint ≤ 30 perc; a W01-G5 a tulaj futtatásáig NOT RUN.

**T-W01-10 — Előnézeti telepítés és dokumentumok**
Cél: a 4.12 és 4.14. Lépések: (1) a `game/vercel.json` a 4.12 fejléceivel (a jelenlegi, teljes `/assets/` könyvtárra szóló szabály javítása); (2) leírás a tulajnak a külön projekt létrehozásáról (ez tulajdonosi lépés); (3) README, CONTRIBUTING, ADR-sablon frissítése e sprintfájl szerint; (4) a README-egyezés ellenőrzője a `lint` részeként. Elfogadás (W01-G4): egy PR előnézeti címén az üres oldal betölt, a lábléc azonosítója megegyezik a PR fejcommitjával, és az öt lekért válaszfejléc a 4.12 szerinti.

**T-W01-11 — Asset-manifest és licenc-nyilvántartás v0**
Cél: a 4.7. Lépések: (1) a két séma és a két adatfájl a 4.7 szerinti helyen (a `game/assets.manifest.json` átköltöztetése a `public/assets/` alá, az összes hivatkozásával); a W04 mezői, ha már szerepelnek, megmaradnak; (2) a `validate:manifest` hat hibafajtája (hiányzó fájl, rossz hash, rossz méret, ismeretlen licenc, nem terjeszthető licenc, nyilvántartatlan fájl), mindegyik a fájl nevét, a szabályt és a teendőt megnevező üzenettel; (3) hibafajtánként egy hibás minta a T-W01-06-hoz. Elfogadás: a `validate:manifest` a sprint manifestjén 0 hibával fut ≤ 10 s alatt; mind a hat minta a várt üzenettel bukik.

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
- `validate:manifest`: 0 hiba a sprint manifestjén és egy üres manifesten is.

**2. Egységtesztek**
- Build-azonosító: formátum; `-dirty` ág (módosított forrás: igen; új bizonyíték-fájl: nem); SHA hiánya hibát ad; `2026-12-23T00:30+01:00` commitidő → `20261222` (UTC).
- Függőségi határok: a 4.5 táblázat minden megengedett irányára egy átmenő, minden tiltottra egy bukó pár; a `render` → `sim` típusimport átmegy, értékimport bukik; `src/main.ts` → `sim` bukik.
- Manifest-ellenőrző: hiányzó fájl, rossz hash, rossz méret, ismeretlen licenc, nem terjeszthető licenc, manifestben nem szereplő fájl — mind külön eset, várt hibaüzenettel.
- Bizonyíték-séma: érvényes és hat érvénytelen minta (hiányzó mező, rossz státusz, rossz profil, hiányzó commit, hiányzó `track` teljesítménykapunál, PASS `CI` profilon hardveres kapura).
- Kapufuttató: lépéssor-sorrend, megállás az első hibánál, mindig ír eredményt; mind a négy kilépési kód; ismeretlen kapcsoló és kapu → 2; `--track`, `--car` a `scenario` mezőbe kerül; `NOT RUN` nem ír felül lemért eredményt; két profil külön könyvtárba ír.
- Legacy-őr, ideiglenes git-tárban: módosított, törölt és `game/` alá átnevezett tiltott fájl → bukás; `game/**` változás → átmegy; a `901104b` és a `699b8be` közötti egy sor → átmegy, egy második sor → bukás; elmozdított címke → hiba; `ue5/**` változás `T-U03-01` című PR-on átmegy, `T-W05-01` címűn bukik.

**3. Determinisztikus szcenáriók**
- Ebben a sprintben egyetlen füst-szcenárió: a seedelt véletlen 10 000 lépés után azonos seeddel kétszer azonos, eltérő seeddel eltérő hash-t ad. (Az érdemi szcenáriók a W02-től.)

**4. Integráció**
- `selftest:gates`: minden hibás minta megbuktatja a saját ellenőrzőjét a várt okkal; minden hibátlan minta átmegy; a teljesség-teszt zöld.
- Reprodukálható build: két tiszta build azonos.
- `npm run gate -- all --sprint W01` kétszer egymás után: a második futás buildje sem `-dirty`.

**5. Böngészős füstteszt**
- Az oldal betölt, a build-azonosító egyezik a `build.json`-nal, 10 s alatt 0 konzolhiba, 0 nem kezelt hiba, 0 sikertelen kérés.

**6. Képernyős és teljesítményteszt**
- Ebben a sprintben nincs új. A legacy-alapvonal mérése a tulaj gépén, mindkét állapotra (4.13): NOT RUN, amíg a tulaj nem futtatta; hiánytalan eredmény után PASS.

**7. Kézi próba**
- A tulaj megnyitja az előnézeti címet, leolvassa a build-azonosítót, és összeveti a PR fejcommitjával.

## 8. QA-kapuk

**Belépési feltétel:** nincs.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Mérés | Bizonyíték |
|---|---|---|---|---|
| QG-CODE-01 | típus-, lint-, formázási és függőségi-határ hibák | 0; a `selftest:gates` zöld | `npm run gate -- QG-CODE-01` | `evidence/W01/QG-CODE-01/result.json` + lint-kimenet, lefedettségi összesítő |
| QG-BUILD-01 | reprodukálható build tiszta klónból | két üres könyvtárban `npm ci && npm run build && npm test` zöld; 0 eltérő fájl a `builtAtUtc` nélkül; azonosító SHA-része = a commit első 7 jegye; `validate:manifest` 0 hiba | `npm run gate -- QG-BUILD-01` | `evidence/W01/QG-BUILD-01/result.json` + két hash-lista |
| QG-STAB-01 | konzolhiba, nem kezelt hiba, sikertelen kérés az üres oldalon, 10 s alatt | 0 | `npm run gate -- QG-STAB-01 --profile CI` | `evidence/W01/QG-STAB-01/result.json` + konzolnapló |
| W01-G1 | a CI a gyökérből fut, kötelező, és nem akaszt el PR-t | `game/**`-t érintő PR-on 6/6 feladat lefut ≤ 10 perc alatt; csak `plans/**`-t érintő PR-on 0 függőben maradt kötelező ellenőrzés; a napi ütemezett futás legalább egyszer zöld; ágvédelem a 12.1 szerint beállítva | a három próba-PR (T-W01-02) és az ütemezett futás; `npm run gate -- W01-G1` a hivatkozásokból | `evidence/W01/W01-G1/result.json` + futás-hivatkozások, az ágvédelem képernyőképe |
| W01-G2 | minden gépi kapu tud bukni | minden hibás minta a várt okkal bukik, minden hibátlan minta átmegy, minta nélküli szabály vagy kapu: 0 | `npm run gate -- W01-G2` (= `npm run selftest:gates`) | `evidence/W01/W01-G2/result.json` |
| W01-G3 | a legacy érintetlen | a befagyasztott útvonalakon 0 változás a `699b8be` óta; a `901104b`-hez képest pontosan egy megengedett sor az `index.html`-ben | `npm run gate -- W01-G3` (a 4.11 két parancsa); CI: `legacy-untouched` | `evidence/W01/W01-G3/result.json` + a két parancs kimenete |
| W01-G4 | előnézeti telepítés | a PR előnézeti címe a fejcommit azonosítóját mutatja; öt válaszfejléc a 4.12 szerint; az éles projekt telepítéslistája változatlan | kézi, a 12.6 lépései szerint | `evidence/W01/W01-G4/result.json` + képernyőkép, fejlécek |
| W01-G5 | legacy-alapvonal | 2 állapot × 3 pálya: a 4.13 táblázat mind a nyolc sora kitöltve, 36 arany-kép, mérési jegyzőkönyv; D-REF, valódi GPU | a tulaj futtatja: `npm run gate -- W01-G5 --profile D-REF` | `evidence/W01/W01-G5/901104b/`, `evidence/W01/W01-G5/699b8be/` |

A W01-G5 a tulaj futtatásáig **NOT RUN**; a sprint ekkor **HOLD** állapotban van, a W02 ettől még indulhat (a W02 belépési feltétele ezt megengedi), de a W20 nem. A W01-G1 ágvédelmi és a W01-G4 projekt-lépése is tulajdonosi: elvégzésükig a két kapu HOLD, és a W02 nem indul.

## 9. Nulla-regresszió ellenőrzőlista

Ez az első sprint, korábbi sprint kapuja nincs. Mivel a `main` ágon a W01–W11 első változata már él, e sprint minden PR-ján le kell futnia a meglévő egység- és szcenárióteszteknek is; meglévő teszt törlése vagy lazítása W01-feladatban tilos. Zárás előtt a nyolc W01-kapu egyetlen, közös commiton fut újra (`npm run gate -- all --sprint W01`), a hardveres és tulajdonosi kapuk a saját lépéseikkel. Amit ez a sprint a jövőre nézve rögzít, és ami innentől **nem romolhat**:

- [ ] A CI hat feladata kötelező marad; feladatot törölni vagy „megengedett bukásra" állítani tilos.
- [ ] A lint-szabályok száma csak nőhet; kikapcsolás csak ADR-rel.
- [ ] A `pull_request` indító útvonalszűrő nélküli marad; a napi ütemezett futás él.
- [ ] A lefedettségi küszöb csak emelkedhet.
- [ ] A `selftest:gates` minden új szabállyal bővül.
- [ ] A build reprodukálható marad; a reprodukálhatósági teszt minden PR-on fut.
- [ ] A legacy tiltott útvonalai a W20-ig a `699b8be` alapvonallal azonosak; a két címke nem mozdítható.
- [ ] A bizonyíték-séma visszafelé kompatibilisen bővül (`schemaVersion` emelésével, migrációs megjegyzéssel).
- [ ] Lemért eredményt `NOT RUN` vagy más profilú futás nem ír felül.

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| Az eszközök új főverziói törő változást hoznak | a CI elromlik frissítéskor | pontos verziók; frissítés külön PR-ban, a teljes kapusorral |
| A CI szoftveres megjelenítőjén a füstteszt instabil | hamis bukások | a füstteszt csak funkcionális állításokat tesz; az oldal 10 s-os figyelési ablakához 30 s-os időkorlát tartozik; instabil teszt 24 órán belül javítandó vagy karanténba kerül ADR-rel |
| A tulaj nem futtatja az alapvonal-mérést | a W20 összevetése lehetetlen | a W01 HOLD-ban marad; a `plans/README.md` W01-sora ezt kimondja |
| A meglévő váz eltér a specifikációtól, és ráépült kód készült | átdolgozás | a T-W01-01 eltéréslista dönt; a W02 nem zárható, amíg a W01-G5-ön kívüli W01-kapuk nem PASS állapotúak; a már megírt W02–W11 kód jelölt, nem elfogadott |
| Az ágvédelem beállítása tulajdonosi lépés, elmaradhat | a kapuk megkerülhetők | a W01-G1 bizonyítéka a beállítás képernyőképe; ha a tároló privát, és a csomagja nem kínál ágvédelmet, a W01-G1 HOLD, amíg a tulaj nem dönt a csomagról vagy a láthatóságról |
| Az ütemezett futás csendben leáll (hosszabb tétlenség után a szolgáltató kikapcsolhatja) | a hosszú tesztek nem futnak | sprintzáráskor az utolsó ütemezett futás dátuma ≤ 48 órás; különben kézi indítás |
| A tulaj gépén lévő modellkészlet nem egyezik az éles oldaléval | az alapvonal nem a játékos élményét méri | hash-lista a bizonyítékban; ha az éles oldal azonosítható, egy ellenőrző betöltés onnan is |

**Visszaállás:** a sprint feladatonkénti PR-okból áll, és a `game/` alatt meglévő fájlokat is módosít, ezért a visszavonás is feladatonkénti, a beolvasztással ellentétes sorrendben; a legacy és az éles oldal egyik lépésben sem érintett.

1. A hibás feladat PR-jának visszavonása külön PR-ban, a CI zöld futásával.
2. Ha maga a CI-folyamat a hibás: a tulaj **előbb** kiveszi a kötelező ellenőrzéseket az ágvédelemből, csak utána vonható vissza a folyamat. Fordított sorrendben a kötelező ellenőrzések soha nem jelentenének, és a visszavonó PR sem lenne beolvasztható. A javított folyamat után az ellenőrzések visszakapcsolandók, és a W01-G1 újramérendő.
3. Az előnézeti projekt a tárhelyen önmagában törölhető; az éles projekthez nem kapcsolódik.
4. A két alapvonal-címke és a lemért bizonyíték visszavonáskor is megmarad.
5. Ellenőrzés: `npm run gate -- W01-G3` PASS, és az éles cím betölt.

## 11. Leadandók és Definition of Done

**Leadandók:** a `game/` váz a 4. fejezet szerint; `.github/workflows/game-ci.yml`; PR-sablon; `tools/` szkriptek egységtesztekkel; `tests/fixtures/violations/`; a két alapvonal-címke; manifest és licenc-nyilvántartás v0 sémával; `evidence/W01/` a nyolc kapu eredményével; `evidence/W01/gap-report.md`; a tulajnak szóló három rövid útmutató (ágvédelem, előnézeti projekt, alapvonal-mérés).

**Kész, ha:**

- [ ] a T-W01-01…11 feladat mind lezárva, mindegyikhez bizonyítékkal;
- [ ] QG-CODE-01, QG-BUILD-01, QG-STAB-01 és W01-G1…G4 **PASS**;
- [ ] W01-G5 **PASS** mindkét alapvonalra; amíg NOT RUN, a sprint HOLD, nem lezárt;
- [ ] a 2.2 táblázat minden G-tétele lezárva vagy ADR-rel indokolva;
- [ ] a `git diff --no-renames --stat legacy-baseline-699b8be -- index.html lib godot android tracks scripts vercel.json` üres;
- [ ] ugyanez a parancs a `legacy-baseline-901104b` címkével egyetlen fájlt mutat: `index.html`, 1 új és 1 törölt sor;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblájában a W01 állapota frissítve.

## 12. Függelék

### 12.1. Ágvédelem (tulajdonosi beállítás)

A `main` ágra: pull request kötelező; kötelező állapotellenőrzések: `static`, `test`, `build`, `e2e`, `legacy-untouched` (az `evidence` nem kötelező); az ágnak naprakésznek kell lennie beolvasztás előtt; kényszerített push és ágtörlés tiltva; a szabály az adminisztrátorra is érvényes. Az ellenőrzések csak azután választhatók ki, hogy a munkafolyamat legalább egyszer lefutott, ezért a sorrend: a T-W01-02 PR-ja → első futás → ágvédelem → a három próba-PR. A beállítás után egy képernyőkép kerül az `evidence/W01/W01-G1/` alá.

### 12.2. PR-sablon tartalma

```
PR címe: T-Wnn-kk vagy T-Unn-kk — rövid leírás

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
[ ] a tiltott útvonalakon nincs változás a legacy-baseline-699b8be óta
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
  "hardware": { "cpu": "x86-64, 4 mag", "gpu": "n/a", "driver": "n/a", "ram": "16 GB", "display": "n/a", "os": "linux" },
  "browser": "node",
  "scenario": { "id": "SC-BUILD-TWICE" },
  "measurements": { "filesCompared": 14, "filesDiffering": 0, "manifestErrors": 0 },
  "thresholds": { "filesDiffering": 0, "manifestErrors": 0 },
  "runs": { "count": 1, "median": null, "stdDev": null },
  "operator": "automata",
  "attachments": ["dist-hashes-a.txt", "dist-hashes-b.txt"],
  "notes": ""
}
```

### 12.4. Parancsok gyorslistája

```
cd game
npm ci
npx playwright install chromium
npm run typecheck && npm run lint
npm test && npm run test:sim
npm run build && npm run e2e
npm run selftest:gates && npm run validate:manifest
npm run gate                                  # minden CI-ben kiadható kapu
npm run gate -- all --sprint W01              # a sprint nyolc kapuja
npm run gate -- W01-G5 --profile D-REF        # csak a tulaj gépén
```

### 12.5. Miért így

A legacy legnagyobb hiánya nem egy funkció volt, hanem a visszajelzés: semmi nem szólt, amikor valami elromlott, és semmi nem bizonyította, hogy valami megjavult. Ez a sprint ezért kizárólag visszajelzést épít. Minden további sprint sebessége és biztonsága azon múlik, hogy az itt felhúzott kapuk valóban bukni tudnak-e — ezért kap külön kaput az önpróba (W01-G2), és ezért nem zárható le a sprint úgy, hogy a CI csak a fejlesztő gépén „fut".

### 12.6. Az előnézeti telepítés próbája (W01-G4, tulajdonosi lépés)

1. Új projekt a tárhelyen ugyanahhoz a tárolóhoz; gyökérkönyvtár: `game`; a build-parancsot és a kimenetet a `game/vercel.json` adja. Az éles `apex-alpha` projekt beállításaihoz nem nyúlunk.
2. Egy `game/**`-t érintő PR előnézeti címének megnyitása; a lábléc azonosítójának első hét jegye = a PR fejcommitjának első hét jegye.
3. Válaszfejlécek lekérése (`curl -sI <cím>`): `/`, `/index.html`, `/build.json`, `/assets/assets.manifest.json` → `no-cache`; egy hash-t hordozó fájl → `immutable`. A `/index.html` átirányítása esetén a végső cím fejléce számít.
4. Az éles projekt telepítéslistájának legfelső sora a próba előtt és után azonos.
5. A képernyőkép, az öt fejléc és a két telepítéslista-kép az `evidence/W01/W01-G4/` alá kerül.
