# W04 T-W04-01 — Allapotfelmeres (v0 -> v1) es megmarado resek

Kiindulas: `src/assets/manifest.ts` v0 validator (5 teszt), schemaVersion=1
sema, ures manifest, `LICENSES.json` ures, `public/assets/` csak README,
betolto/pipeline nincs.

| Terulet (W04) | Allapot e sprint utan |
|---|---|
| 4.3 Forras-leiro | KESZ: `assets-src/<fajta>/<id>/asset.json` + `schemas/asset-descriptor.schema.json`, 4 mintaleiro |
| 4.4 Jarmu-szerzodes | RESZBEN: kotelezo csomopontok + hossz (3,5-5,8 m) ellenorizve leiroban es GLB-ben; tukros kerekhelyzet / Cam_Cockpit tavolsag NOT RUN |
| 4.5 Offline eszkozlanc | RESZBEN: import/validalas/hash/csomagolas/jelentes (`assets:build`, `--only`, `--check`); meshopt, KTX2, LOD-egyszerusites, ORM-csomagolas, HDRI-eloszures NOT RUN (nincs kodolo-fuggoseg) |
| 4.6 Koltsegvetesek | KESZ mintaszinten: leiro-budget (bajt/tris/anyaghely) + koteg desktop/mobil/GPU korlat, serto minta bukik (selftest) |
| 4.7 Manifest v1 + kotegek | KESZ: schemaVersion=2, files[]/gpu/tris/anchors/bounds/variants/bundles, v0 migracios hiba; core + start:sample koteg |
| 4.8 Tarolas + pull | RESZBEN: `assets.lock.json` + `assets:pull` (helyi/file/https, hash); ADR-004 javaslat HOLD, feltoltes NOT RUN |
| 4.9 Betolto | RESZBEN: prioritas/parhuzamossag (max 6), timeout, retry (2, 404-re soha), abort, meret+hash, oszinte progress (70/30), tipusos hibak; worker-dekodolas es idoszeletelt GPU-feltoltes kampo szinten (decodeFn), W03 bekotes NOT RUN |
| 4.10 Gyorsitotar | RESZBEN: AssetCache felulet + memoria LRU kvotaval/prune; Cache Storage adapter NOT RUN |
| 4.11 Konyveles/fogantyuk | KESZ: refcount fogantyuk, stats(), LeakRegistry, 50 ciklus teszt |
| 4.12 Licenc/karanten | KESZ: proofFile/containsRealBrand/brandLicenseRef, `assets:license-report` (QG-LEGAL-01), karanten-lista, devOnly kizaras + dist selftest |
| 4.13 Mintaassetek | RESZBEN: 4 sajat CC0 minta (szurke auto teljes csomopont-szerzodessel, prop, textura-keszlet, HDRI), egy-egy LOD; 4 LOD / KTX2 NOT RUN |

Kapuk: QG-LEGAL-01 PASS; W04-G1 determinizmus (ketszeres build hash-egyezes)
PASS; W04-G2/G3/G4 funkcionális PASS (teszt+selftest); QG-MEM-02 funkcionális
(50 ciklus, 0 szivargas) — heap/GPU-szam D-REF meres NOT RUN;
QG-LOAD-02 NOT RUN (D-REF, tulaj); W04-G5 NOT RUN (ADR-004 dontes + feltoltes
utan tiszta klon). Ezert a sprint statusza: **HOLD**.
