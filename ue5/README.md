# APEX Motorsport — UE5 ág

Cinematic autóverseny-játék Unreal Engine 5-ben: Chaos Vehicles fizika,
spline-követő AI-mezőny, checkpoint/kör logika, magyar HUD, Nanite + Lumen
látvány. Célpályák: Qiddiya, Singapore, Miami, Suzuka (később Hungaroring),
autóosztályok: F1 / Formula / GT3 / Hypercar / NASCAR / utcai.

A rendszer alapja a „How to Create a Racing Game in Unreal Engine 5" tananyag
(https://www.youtube.com/watch?v=eYM0x9OwVlg, 59:23, UE 5.6 Vehicle template),
amelynek részletes magyar feldolgozása a
`workspace/apex-assets/ue5-course/TANANYAG.md` fájlban van. Az APEX-bővítések
(pozíció, szektoridő, box, gumi/üzemanyag, előző AI, MetaSounds, Niagara)
erre az alapra épülnek, a tananyagban nincsenek benne.

## Őszinte állapot

Ez a csomag **projektváz és forrásanyag, nem kész játék**:

- Az Unreal Editort ebben a Linux VM-ben **nem futtattuk** (nincs GPU, nincs
  Windows) — a Blueprint-gráfok, a level és a csomagolás a te Windows 11-es,
  RTX 5060 Ti 16 GB-os gépeden készül el, lépésről lépésre az
  [útmutató](Docs/WINDOWS_BUILD_UTMUTATO.md) szerint.
- Ami itt készült: C++/Blueprint-terv, pálya-spline adatok (JSON),
  asset-pipeline manifest a meglévő GLB autóflottáról, anyag/lighting
  preset-javaslatok és ez a dokumentáció.
- A meglévő autóflotta (78 egyedi GLB, `AssetPipeline/cars_manifest.json`)
  forrás-háromszögszáma autónként ~108k–687k, **egyik sem éri el a 2M-s
  APEX-célt** — ez importálható kiindulás, nem a végső cinematic minőség.
  A végső játék célja 10 GB felett van, licencelt high-poly assetekkel.
- Csak licencelt asset kerülhet be (GLB/FBX/OBJ/KN5). EA/Codemasters ERP
  modok nem köthetők be; vonalvezetésük legfeljebb referenciaként használható
  saját építéshez.

## Mappaszerkezet

```
apex-ue5/                     <- ez a csomag; Windowson: F:\ApexMotorsport_UE5\
  README.md                   <- ez a fájl
  ApexMotorsport.uproject     <- ezt nyisd meg az editorban
  Docs/
    WINDOWS_BUILD_UTMUTATO.md <- lépésről lépésre telepítés, build, csomagolás
    ELLENORZO_LISTA.md        <- pipálható lista a tananyag fejezeteivel
    BLUEPRINT_TERV.md         <- Blueprint-osztályok és gráfok terve
  Source/ApexMotorsport/      <- C++ forrás (jármű, AI, spline, checkpoint, HUD)
  Config/                     <- projektbeállítások (engine, game, input)
  Content/                    <- UE assetek helye (editorban töltődik fel)
    Blueprints/               <- Cars/, AI/, Track/, UI/ Blueprint-osztályok
    Vehicles/                 <- F1/, GT3/, Hypercar/, NASCAR/, Street/ meshek
    Maps/                     <- Qiddiya/, Singapore/, Miami/, Suzuka/ levelek
    Materials/, Audio/, FX/   <- anyagok, MetaSounds, Niagara effektek
  Tracks/                     <- pálya-spline JSON-ok (qiddiya/miami/
                                 singapore/suzuka_spline.json), PALYAEPITES.md,
                                 convert_tracks_to_ue5.py konverter
  AssetPipeline/              <- ASSET_PIPELINE.md, import_checklist.md,
                                 convert_glb_to_fbx.py,
    cars_manifest.json        <- 78 egyedi GLB, kategóriák, háromszögszámok
```

## Gyorsindítás (összefoglalva)

1. Telepítsd az **Epic Games Launchert** és benne az **Unreal Engine 5.6**-ot
   (vagy újabb stabilt), plusz a **Visual Studio 2022**-t a
   „Game development with C++" workload-dal. Részletek: útmutató 1–2. fejezet.
2. Csomagold ki ezt a csomagot ide: `F:\ApexMotorsport_UE5\`
   (rövid, ékezet- és szóközmentes útvonal — az UE és a fordító is meghálálja).
3. Nyisd meg a `.uproject` fájlt. Ha a projekt C++-t tartalmaz, az editor
   felajánlja a modulok fordítását — hagyd jóvá. Ha nincs `.uproject` a
   csomagban, hozz létre egyet az útmutató 4. fejezete szerint
   (Games → Vehicle template, Time Trial variáns), és másold át a
   `Content/`, `Config/`, `Tracks/`, `AssetPipeline/`, `Docs/` mappákat.
4. Vedd át a Vehicle template assetjeit (autó, Track Gate, start widget),
   építsd meg a Blueprinteket a `Docs/BLUEPRINT_TERV.md` alapján, importáld
   a pálya-spline-t a `Tracks/*.json` alapján és egy autót az
   `AssetPipeline` alapján. Útmutató 6–9. fejezet.
5. **Play** teszt, majd screenshot chase + cockpit nézetből, és küldd vissza
   ellenőrzésre (útmutató 10. és 14. fejezet).
6. Ha minden áll: **Platforms → Windows → Package Project**, Shipping
   konfiguráció, pak fájlokkal. Útmutató 11. fejezet.

Haladásjelöléshez használd az [ellenőrző listát](Docs/ELLENORZO_LISTA.md):
fejezetenként, a videó időbélyegeivel pipálható.

## Gépigény / célhardver

- Windows 11, 64 GB RAM, RTX 5060 Ti 16 GB (László gépe) — erre hangoljuk a
  teljesítmény-presetet: Lumen, Nanite, Virtual Shadow Maps, DLSS.
- Lemez: az UE 5.6 telepítés ~40–60 GB, a projekt DerivedDataCache-sel és
  builddel együtt gyorsan 100 GB fölé nő; az `F:` meghajtón legyen bőven hely,
  lehetőleg NVMe SSD-n.
