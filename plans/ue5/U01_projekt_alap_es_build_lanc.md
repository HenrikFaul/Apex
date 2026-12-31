# U01 — UE5 projekt-alap és build-lánc: forduló, csomagolható, tesztelhető váz

## 0. Fejléc

| Mező | Érték |
|---|---|
| Sáv | UE5 |
| Előfeltétel | nincs (a web sávtól független); a közös adatsémákat a web W05 (pálya) és W06 (jármű) adja, de ez a sprint nem függ tőlük |
| Érintett könyvtárak | `ue5/Source/**`, `ue5/Config/**`, `ue5/Tools/**`, `ue5/Docs/**`, `ue5/Evidence/**`, `ue5/.gitattributes`, `ue5/.gitignore`, `ue5/ApexMotorsport.uproject`; a repó gyökerében kizárólag `.github/workflows/ue5-*.yml` |
| Tiltott területek | a legacy web játék és a `game/**`; valódi márka-, pálya- és sorozatnév kódban, konfigurációban, assetnévben; bináris fájl LFS nélkül; `Binaries/`, `Intermediate/`, `Saved/` a repóban |
| Kapcsolódó hibák | DEF-042 (soha nem fordított váz, vegyes nyelvű azonosítók, nincs tartalom), DEF-039 (jogi kockázat), DEF-044 (hatókör-szétfolyás) |
| Kapcsolódó kapuk | U01-G1…G8; a kézikönyv 12.2 kiadási jegyzőkönyv-mezői |
| Átvett elemek | a meglévő 3513 sor C++ osztályszerkezete; a `ue5/Docs/WINDOWS_BUILD_UTMUTATO.md` telepítési lépései; a `ue5/Tracks/validate_tracks.py` ellenőrzési gondolata |
| Közös szabályok | `plans/KOZOS_ALAP.md` (3.2 UE5; 5. státuszok és bizonyíték), `plans/SPRINT_TERKEP.md` U01 szakasza, a kézikönyv 2. és 12. fejezete |

**Alaphelyzet, amely az egész UE5 sávot meghatározza:** a fejlesztő ügynök Linuxon dolgozik, Unreal Engine és GPU nélkül. Ezért (1) minden, ami UE nélkül ellenőrizhető, a CI-ben ellenőrzött; (2) minden, amihez UE kell, a tulaj Windows + RTX gépén fut, **egyetlen paranccsal**, gép által olvasható eredménnyel; (3) bizonyíték nélkül a státusz **NOT RUN**, soha nem PASS.

## 1. Cél és eredmény

**Cél:** a meglévő váz **forduljon, csomagolható legyen és tesztelhető legyen** — ez az alap, amelyre a jármű (U02), a pálya és a verseny (U03), a látvány (U04), a tartalom (U05) és a kiadás (U06) épül.

**Mérhető eredmények:**

1. Az Editor-cél 0 hibával fordul (U01-G1); a Game-cél Development és Shipping konfigurációban is (U01-G2).
2. Egy üres indítópálya csomagolt buildje elindul, a naplóba írja a build-azonosítót, 60 másodperc után szabályosan kilép; a naplóban nincs végzetes hiba (U01-G3).
3. A minta automatizált tesztek lefutnak, 0 bukással (U01-G4).
4. A motorfüggetlen `ApexCore` könyvtár tesztjei Linuxon, a CI-ben zöldek — ezt az ügynök maga futtatja (U01-G5).
5. A C++ kódban nem marad magyar azonosító és valódi márka-, pálya- vagy sorozatnév (U01-G6).
6. A bináris fájlok LFS alatt vannak; fordítási melléktermék nincs a repóban (U01-G7).
7. A kiadási jegyzőkönyv minden mezője kitöltött az indítópálya buildjére, bizonyítékkal (U01-G8).

**Nem cél:** vezethető autó (U02), pálya (U03), látvány (U04). Ebben a sprintben a képernyőn egy üres pálya és egy build-azonosító látszik — és ez így helyes.

## 2. Kiinduló állapot

- **A kód soha nem fordult.** A konfiguráció maga rögzíti: [ue5/Config/DefaultEngine.ini:3] `; Őszinte korlát: ez a váz Linux VM-ben, GPU nélkül készült. Az editor és a`. A 3513 sor (13 `.h`/`.cpp` fájl) minden állítása NOT RUN (DEF-042).
- **Nincs tartalom:** a `ue5/Content` alatt 13 helykitöltő fájl van, `.uasset` és `.umap` egy sem — miközben az alapértelmezett pálya és játékmód nem létező assetre mutat: [ue5/Config/DefaultEngine.ini:21] `GameDefaultMap=/Game/Maps/Qiddiya/Qiddiya` és [ue5/Config/DefaultEngine.ini:23] `GlobalDefaultGameMode=/Game/Blueprints/Track/BP_RaceGameMode.BP_RaceGameMode_C`. Az első indítás így hibával vagy tartalék pályával indulna.
- **Vegyes nyelvű azonosítók** a reflexiós felületen is: [ue5/Source/ApexMotorsport/ApexVehiclePawn.h:42] `float TomegKg = 1200.0f;` — ezekre később Blueprint és asset hivatkozna, az átnevezés akkor már átirányítást igényelne.
- **Valódi nevek:** a pályák valódi versenypályák nevét viselik ([ue5/Tracks/suzuka_spline.json:3] `"name": "Suzuka Circuit",`), az autójegyzék valódi márkákat sorol ([ue5/AssetPipeline/cars_manifest.json:118] `"id": "2009-ferrari-f60",`), az osztálylista valódi sorozatokat nevez meg (DEF-039).
- **Két bemeneti rendszer párhuzamosan:** az Enhanced Input mellett a régi tengely-leképezés is él ([ue5/Config/DefaultInput.ini:19] `+AxisMappings=(AxisName="Throttle",Scale=1.000000,Key=W)`).
- **Ellenőrizetlen megjelenítési kapcsolók:** [ue5/Config/DefaultEngine.ini:50] `r.DefaultFeature.AntiAliasing=2` — a kapcsoló neve és értéke a célverzióban igazolandó (a cél az időbeli szuperfelbontás, U04).
- **Minden naplósor az általános kategóriába megy** (25 `LogTemp` hivatkozás, pl. [ue5/Source/ApexMotorsport/ApexCheckpoint.cpp:43] `UE_LOG(LogTemp, Warning,`); automatizált teszt egy sincs.
- **Verziókezelés:** nincs LFS-beállítás és nincs UE-specifikus kizárási lista; az első editor-megnyitás után a melléktermékek és a bináris assetek védelem nélkül kerülnének a repóba.
- **Ami jó és megtartandó:** az osztályok felosztása (jármű, pálya-spline, kapu, játékmód, AI-vezérlő, HUD-adat), a mértékegységek tudatos kezelése több helyen, a részletes telepítési útmutató.

**Tanulság (a kézikönyv 12.2 pontja):** a forrás fordítása, a tartalom előkészítése és az átadható csomag három külön dolog; egyik státusza sem következik a másikból.

## 3. Hatókör

**Benne van:** környezet-rögzítés; modulszerkezet a motorfüggetlen `ApexCore` könyvtárral; a 3513 sor auditja és fordíthatóvá tétele; azonosítók angolra, valódi nevek kivezetése; projektbeállítások; LFS és kizárási lista; tartalom-mappaszerkezet és elnevezési szabály validátorral; szkriptelt editor-műveletek kerete; build–cook–stage–package parancsok; build-azonosító és csomag-jegyzék; tesztváz három szinten; kapufuttató és bizonyíték-protokoll; kiadási jegyzőkönyv-sablon.

**Nincs benne:** Chaos-jármű hangolása (U02); pályaimport (U03); megjelenítési presetek hangolása (U04); tartalom (U05); csomag-optimalizálás (U06).

## 4. Műszaki specifikáció

### 4.1. Környezet (a tulaj gépe)

| Elem | Elvárás |
|---|---|
| Unreal Engine | 5.6 (a projektfájl szerint: [ue5/ApexMotorsport.uproject:4] `"EngineAssociation": "5.6",`), telepített változat |
| Fordítólánc | Visual Studio 2022 a játékfejlesztési C++ munkaterheléssel, a motorverzió kiadási jegyzete szerinti eszközkészlettel és Windows SDK-val |
| Grafika | DX12-képes GPU friss illesztőprogrammal |
| Verziókezelés | Git + Git LFS |
| Lemez | legalább 150 GB szabad hely a motornak, a származtatott adatoknak és a csomagoknak |

`ue5/Tools/Gates/Get-ApexEnvironment.ps1` rögzíti a tényleges állapotot `environment.json`-be: motorverzió (a motor verziófájljából), fordító és SDK, GPU és illesztőprogram, CPU, RAM, operációs rendszer. Minden bizonyíték erre hivatkozik; környezet-leírás nélküli mérés nem bizonyíték.

### 4.2. Modulszerkezet

| Modul | Típus | Tartalom | Függ tőle |
|---|---|---|---|
| `ApexCore` | futásidejű, **motorfüggetlen** | tiszta C++: ívhossz-táblák, előretekintés, sebességprofil, kapu-érvényesítés, bemenet-formálás, telemetria-puffer, mértékegység-segédek | — |
| `ApexMotorsport` | futásidejű | jármű, játékmód, pálya-aktorok, AI-vezérlő, HUD-adat; vékony illesztők az `ApexCore`-hoz | `ApexCore` |
| `ApexMotorsportEditor` | szerkesztő | importálók, validátorok, parancssori feladatok | `ApexMotorsport` |
| `ApexTests` | csak nem kiadási buildben | automatizált tesztek | mind |

- **`ApexCore` szabályai:** szabványos C++, motor-fejléc nélkül (egyetlen modul-regisztráló fájl kivétel, amely a Linuxos fordításból kimarad); kivétel, futásidejű típusinformáció és globális állapot nélkül; saját egyszerű vektor- és szögtípusok, mértékegység a nevekben. Ugyanez a forrás fordul a motorban **és** önállóan, CMake-kel, Linuxon.
- **Miért:** a versenyszabályok, a kormányzás matematikája és a telemetria így a motor nélkül is tesztelhető — az ügynök a CI-ben bizonyítani tudja a logikát, mielőtt a tulaj egyetlen percet rászánna.
- **Függőségi irány:** `ApexCore` ← `ApexMotorsport` ← `ApexMotorsportEditor`; visszafelé hivatkozás tilos (statikus ellenőrzés az include-okon).

### 4.3. A meglévő 3513 sor auditja és fordíthatóvá tétele

Fájlonként kitöltendő ellenőrzőlista (`ue5/Docs/SOURCE_AUDIT.md`):

1. **Include-rend:** minden fájl azt tartalmazza, amit használ; a generált fejléc az utolsó include a fejlécekben; előre-deklaráció, ahol elég.
2. **Reflexiós makrók:** minden reflektált típusban megvan a törzs-makró; a tulajdonság-jelölők érvényesek; objektum-hivatkozás tagként a motor által követett mutatótípussal; privát tag Blueprint-kitettsége csak a megfelelő metaadattal.
3. **Modul-kiviteli makrók** a nyilvános osztályokon.
4. **Életciklus:** az ősosztály metódusainak hívása; a képkockánkénti frissítés csak ott engedélyezett, ahol kell.
5. **Motor-API:** a Chaos-jármű, az Enhanced Input és a spline-komponens hívásai a célverzió fejlécei szerint (a nevek és aláírások verziónként változhatnak — a kézikönyv 1. fejezetének forráskorlátja szerint a célprojektben ellenőrizendők).
6. **Naplózás:** saját kategóriák (`LogApex`, `LogApexVehicle`, `LogApexRace`, `LogApexAI`); `LogTemp` nem maradhat.
7. **Keresés a világban:** az aktor-bejárás csak induláskor megengedett, hibajelzéssel, ha a keresett elem hiányzik; képkockánkénti keresés tilos (a kézikönyv 2. fejezete).

**Fordítási hurok.** Az ügynök nem lát fordítót, ezért a javítás körökben történik: a tulaj lefuttatja a kaput → a napló visszakerül → az ügynök **az összes** jelzett hibát javítja (nem csak az elsőt) → új kör. Cél: legfeljebb három kör. Minden kör naplója megmarad (`ue5/Evidence/U01/build-loop-N/`). A körök számát csökkenti a **reflexió-ellenőrző** (`ue5/Tools/lint/uht_lint.py`): törzs-makró megléte, a generált fejléc helye, jelöletlen reflektált tag, hiányzó kiviteli makró — ez Linuxon, a CI-ben fut.

### 4.4. Azonosítók angolra, valódi nevek kivezetése

- **Most kell megtenni:** még egyetlen asset sem hivatkozik a nevekre. Tartalom megléte után minden átnevezés átirányítási bejegyzést igényelne a konfigurációban.
- **Megfeleltetési tábla:** `ue5/Docs/IDENTIFIER_MAP.csv` (régi név, új név, fajta, fájl). Az átnevezést szkript végzi a táblából; a kapu azt ellenőrzi, hogy a régi nevek közül egy sem maradt.
- **Névszabály:** a motor kódolási szabványa; logikai érték `b` előtaggal; **mértékegység a névben** (`MassKg`, `SpeedKmh`, `TorqueNm`, `AngleDeg`, `DistanceCm`, `TimeS`).
- **Magyar felület:** a megjelenített név metaadatban és szövegtáblában él (alapnyelv magyar, tartalék angol); az azonosító angol, a felirat magyar.
- **Megjegyzések** maradhatnak magyarul; a naplósorok angolok, stabil előtagokkal (`APEX_BUILD_ID=`, `APEX_GATE:`), hogy gép olvashassa őket.
- **Valódi nevek kivezetése:** a pálya-munkanevek a fiktív azonosítókra váltanak (`harbor-night`, `coast-golden`, `figure-eight`, `desert-night`, `apex-oval`); az osztálylista háromra szűkül (`Formula`, `GT3`, `Hyper` — a web sáv `apx-formula`, `apx-gt3`, `apx-hyper` autóinak megfelelően); a valódi márkákat soroló autójegyzék karanténba kerül (nem kiadható forrás, U05 dönt a sorsáról). Tiltott-szó lista őrzi a kódot, a konfigurációt és az assetneveket.
- **Árkád-maradványok megjelölése** (eltávolításuk az U02 feladata): nitró-mezők; a karosszériára ható „rásegítő" tolóerő; az AI nyomaték-szorzója.

### 4.5. Projektbeállítások

| Terület | Beállítás | Megjegyzés |
|---|---|---|
| Megjelenítő | DX12, a legújabb shader-modell | már beállítva; a csomagolt build indítási naplója igazolja |
| Globális megvilágítás és tükröződés | Lumen | hardveres sugárkövetés választható, az U04 presetjei döntenek |
| Geometria | Nanite engedélyezve | assetenként dől el (U04, U05) |
| Árnyék | virtuális árnyéktérképek | — |
| Élsimítás | időbeli szuperfelbontás | a jelenlegi kapcsoló igazolandó vagy cserélendő |
| Régi, önálló sugárkövetéses effektek kapcsolói | eltávolítva, amíg az U04 méréssel nem igazolja a szükségüket | ellenőrizetlen kapcsoló nem maradhat a konfigurációban |
| Fizika | részlépés ideiglenes alapértékekkel | a végleges időlépésről az U02 dönt (ADR-U02) |
| Bemenet | csak Enhanced Input; a régi tengely-leképezések törölve | két rendszer nem élhet egymás mellett |
| Indítópálya | `/Game/Apex/Maps/L_Boot` | szkript hozza létre (4.8) |
| Alap játékmód | natív osztály (`ApexBootGameMode`) | nem függhet nem létező Blueprinttől |
| Nyelv | magyar, angol tartalékkal | — |

Szabály: **minden konfigurációs sor mellett megjegyzés áll arról, mi igazolja** (mérés, dokumentáció vagy sprint). A csomagolt build induláskor naplózza a ténylegesen feloldott kulcsértékeket (megjelenítő, élsimítás, megvilágítási módszer, fizikai időlépés) — a konfiguráció javítása így nyomon követhető (a kézikönyv 2. fejezete).

### 4.6. Bináris assetek verziókezelése

- `ue5/.gitattributes`: LFS alá kerül minden motor-asset és pálya (`*.uasset`, `*.umap`), a forrásformátumok (`*.fbx`, `*.blend`, `*.wav`, `*.exr`, `*.hdr`, `*.tga`, `*.psd`) és a nagy képek; a motor-assetek zárolhatóként jelölve (nem összefésülhetők).
- `ue5/.gitignore`: `Binaries/`, `Intermediate/`, `Saved/`, `DerivedDataCache/`, a fejlesztőkörnyezet fájljai, a csomagok kimenete.
- **ADR-U01 — bináris tárolás:** az LFS tárhely- és forgalmi kerete korlátos; az ADR mérlegeli az alternatívát, és rögzíti a döntést, mielőtt az U04–U05 tartalma megérkezik.
- **Asset-nyilvántartás** (`ue5/Docs/ASSET_REGISTER.csv`): alkotó, forrás, licenc-azonosító, alkalmazási kör, terjesztési jog, importkori módosítások (a kézikönyv 10.1 pontja). Nyilvántartás nélküli asset nem kerülhet a `Content` alá — a validátor (4.7) megállítja.
- A mesterfájl és a játékba exportált változat külön kezelendő; a mesterfájl nem kerül a csomagba.

### 4.7. Tartalom-mappaszerkezet és elnevezés

```
/Game/Apex/
  Core/            játékmód, közös adat-assetek
  Input/           IA_*, IMC_*
  Vehicles/<id>/   SK_, PHYS_, ABP_, BP_, MI_, T_
  Tracks/<id>/     L_<id>, pályaadat, DA_
  Environment/Kits/<kit>/   SM_, MI_, T_
  Materials/       M_, MF_, MI_
  FX/              NS_
  Audio/           MS_, SW_
  UI/              WBP_, T_
  Maps/            L_Boot, L_Dev_*
  Dev/             csak fejlesztési tartalom — a csomagból kizárva
```

| Fajta | Előtag | Fajta | Előtag |
|---|---|---|---|
| Blueprint | `BP_` | Niagara-rendszer | `NS_` |
| Anyag / példány / függvény | `M_` / `MI_` / `MF_` | MetaSound-forrás | `MS_` |
| Textúra (`_BC`, `_N`, `_ORM` utótaggal) | `T_` | Felület-widget | `WBP_` |
| Statikus / csontvázas háló | `SM_` / `SK_` | Bemeneti művelet / kontextus | `IA_` / `IMC_` |
| Adat-asset | `DA_` | Pálya (szint) | `L_` |
| Fizikai anyag | `PM_` | Görbe | `CV_` |

Csak ASCII karakter, szóköz és ékezet nélkül. **Validátor** (szerkesztő-modulban, parancssorból futtatható): névszabály, mappahely, nyilvántartási bejegyzés megléte, tiltott szavak, a `Dev` mappára mutató hivatkozás kiadási tartalomból.

### 4.8. Szkriptelt editor-műveletek

Az ügynök nem tud bináris assetet létrehozni, és nem látja a szerkesztőt. Ezért **minden editoros lépés szkript**, amelyet a tulaj parancssorból futtat, és amely megismételhető:

- Keret: a szerkesztő Python-szkriptelése (a szükséges bővítmények a projektfájlban engedélyezve) vagy saját parancssori feladat a szerkesztő-modulban.
- Első szkriptek: `create_boot_map.py` (üres indítópálya egy égbolttal, egy talajjal, egy kamerával), `validate_content.py` (4.7).
- Szabályok: a szkript idempotens (kétszer futtatva ugyanazt adja); a végén menti az érintett asseteket és naplózza a listájukat; kézi kattintás csak kivétel, lépésenként dokumentálva, képernyőképpel visszaigazolva.
- A szkriptek motor-API-hívásait a célverzió dokumentációjából kell venni; az első futtatás naplója a hurok része (mint a fordításnál).

### 4.9. Build → cook → stage → package és a build-azonosító

A parancsok a `ue5/Tools/Gates/` szkriptjeibe csomagolva futnak; a szkript a motor helyét paraméterből vagy a telepítési jegyzékből veszi. A négy alapművelet:

| Művelet | Mit igazol | Sikerjel a naplóban |
|---|---|---|
| Projektfájlok generálása | a modul- és célleírások értelmezhetők | hiba nélküli befejezés |
| Editor-cél fordítása (Development) | a kód a szerkesztőhöz fordul | a fordító sikeres záró sora, 0 hiba |
| Game-cél fordítása (Development, Shipping) | a kód játékként is fordul | ugyanaz, mindkét konfigurációra |
| Build–cook–stage–pak–archive | az átadható csomag összeáll | az automatizáló eszköz sikeres záró sora és 0 kilépési kód |

- **Build-azonosító:** a commit 12 jegyű rövid hash-e + UTC dátum; módosított munkafánál `-dirty` utótag, ilyen buildre kapu **nem adhat PASS-t**. Az azonosító generált (nem verziókezelt) fájlba kerül, a csomag része, a játék induláskor naplózza (`APEX_BUILD_ID=…`), később a menüben is látszik (U05).
- **Csomag-jegyzék:** csomagolás után `manifest.json` a csomag minden fájljának sha256-ával és méretével.
- **Jelöltenként külön könyvtár:** a csomag soha nem íródik egy korábbi fölé; egy futtatható fájl nem másolható át másik build tartalma mellé (a kézikönyv 12.2 pontja).
- **Önkilépés méréshez:** saját indítókapcsoló (`-ApexAutoQuit=<mp>`), amely a megadott idő után szabályosan kilép, és előtte `APEX_BOOT_OK` sort naplóz.

### 4.10. Tesztváz három szinten

| Szint | Hol fut | Mit fed | Ki futtatja |
|---|---|---|---|
| `ApexCore` egység- és szcenáriótesztek | Linux, CI (`.github/workflows/ue5-core.yml` a repó **gyökerében**) | tiszta logika | az ügynök, minden változtatásnál |
| Motor-automatizált tesztek (`Apex.*`) | a tulaj gépe, szerkesztő parancssori módban | illesztők, reflexió, adatbetöltés | kapufuttató |
| Funkcionális próba csomagolt buildben | a tulaj gépe | indulás, önkilépés, napló | kapufuttató |

Mintatesztek ebben a sprintben: mértékegység-átváltások (pl. 120 km/h = 33,33 m/s; 0,7 s alatt 23,3 m — nem centiméter); zárt hurok távolság-modulója (4 920 m + 25 m egy 4 927 m-es körön = 18 m); véges és tartományon belüli bemenet-ellenőrzés (NaN, túlcsordulás, negatív lépés). A megjelenítő nélküli futtatás logikai tesztre alkalmas, **grafikai bizonyítékra nem** (a kézikönyv 5. fejezete).

### 4.11. Kapufuttató és bizonyíték-protokoll

`ue5/Tools/Gates/Run-Gate.ps1 -Gate <azonosító>`:

1. rögzíti a környezetet és a build-azonosítót;
2. lefuttatja a kapu parancsait, a teljes kimenetet naplófájlba irányítva;
3. **elemzi a naplót:** a kilépési kód önmagában nem elég — végzetes hiba, sikertelen ellenőrzés vagy összeomlási nyom esetén a státusz FAIL akkor is, ha a kód 0 (a kézikönyv 12.2 pontja);
4. megírja a `result.json`-t (a web W01 4.8 mezői + motorverzió, cél, konfiguráció, megjelenítő, csomag-jegyzék hash-e, indító);
5. összecsomagolja a **visszaküldendő** anyagot: `ue5/Evidence/<sprint>/<kapu>/` (napló, eredmény, környezet, képernyőkép).

A naplóelemző mintanaplókon (sikeres, hibás, összeomlott) tesztelt; a szkriptek szintaxisa és a motorfüggetlen logikájuk a CI-ben ellenőrzött. A tulaj a bizonyítékot külön ágon vagy a PR-hoz csatolva küldi vissza.

**Állapotok:** „fordítás folyik" (a folyamat él, a napló halad) · **FAIL** (leállt; az első valódi hiba idézve) · **HOLD** (lefutott, de a bizonyíték hiányos) · **PASS** (az előre leírt teszt lefutott, a bizonyíték megvan) · **NOT RUN**.

### 4.12. Kiadási jegyzőkönyv-sablon

`ue5/Docs/RELEASE_PROTOCOL_TEMPLATE.md`, a kézikönyv 12.2 pontjának kötelező mezőivel: build-azonosító és commit; motorváltozat és cél; csomag-jegyzék; indító; grafikai beállítás; lejátszott pályák és időjárás; bemeneti eszköz; kép és mozgó szakasz elérhetősége; telemetria; normál kilépés; futamidő; korlátok. Az U01 az indítópálya buildjére tölti ki először — a mezők többsége itt „nem értelmezett", de a folyamat végigmegy.

## 5. Fejlesztői promptok

> Közös szabály: olvasd el a `plans/KOZOS_ALAP.md`-t és e fájl 4. fejezetét. Nem tudsz UE-t fordítani: amit állítasz, azt vagy a CI bizonyítja (ApexCore, lint), vagy NOT RUN, amíg a tulaj vissza nem küldi a bizonyítékot. Motor-API nevét ne emlékezetből írd: a célverzió fejlécéből vagy dokumentációjából ellenőrizd, és ahol nem tudtad, jelöld meg a `SOURCE_AUDIT.md`-ben.

**T-U01-01 — Környezet-rögzítő és kapufuttató**
Cél: 4.1, 4.11. Lépések: `Get-ApexEnvironment.ps1`; `Run-Gate.ps1` a naplóelemzővel; mintanaplók és tesztek; `result.json` séma. Elfogadás: a naplóelemző tesztjei zöldek a CI-ben; hibás mintanaplón FAIL-t ad 0 kilépési kód mellett is.

**T-U01-02 — `ApexCore` és a Linuxos tesztlánc**
Cél: 4.2, 4.10. Lépések: modulváz; CMake; tesztkeret; a mintatesztek; munkafolyamat a repó gyökerében. Elfogadás: U01-G5.

**T-U01-03 — Forrás-audit és reflexió-ellenőrző**
Cél: 4.3. Lépések: `SOURCE_AUDIT.md` fájlonként; `uht_lint.py`; a statikusan látható hibák javítása; a bizonytalan API-hívások megjelölése. Elfogadás: a lint zöld; az audit minden fájlra kitöltött.

**T-U01-04 — Azonosítók angolra**
Cél: 4.4. Lépések: megfeleltetési tábla; átnevező szkript; megjelenített nevek metaadatba és szövegtáblába; naplókategóriák. Elfogadás: U01-G6 azonosító-része.

**T-U01-05 — Valódi nevek kivezetése**
Cél: 4.4. Lépések: tiltott-szó lista; pálya-munkanevek és osztálylista cseréje; az autójegyzék karanténba; a projektleírás szövegei. Elfogadás: U01-G6 jogi része.

**T-U01-06 — Projektbeállítások**
Cél: 4.5. Lépések: a konfiguráció átírása igazoló megjegyzésekkel; a régi bemeneti leképezések törlése; natív alap játékmód; a feloldott értékek indítási naplózása. Elfogadás: a csomagolt build naplója a 4.5 kulcsértékeit mutatja (U01-G3 része).

**T-U01-07 — LFS, kizárási lista, asset-nyilvántartás**
Cél: 4.6. Lépések: `ue5/.gitattributes`, `ue5/.gitignore`; ADR-U01; nyilvántartás-séma; CI-ellenőrzés LFS-en kívüli binárisra. Elfogadás: U01-G7.

**T-U01-08 — Mappaszerkezet, névszabály, validátor**
Cél: 4.7. Lépések: a szabály dokumentálása; validátor a szerkesztő-modulban; a névszabály tiszta része `ApexCore`-ban tesztelve. Elfogadás: a validátor hibás mintán megáll, helyesen zöld.

**T-U01-09 — Szkriptelt editor-műveletek kerete**
Cél: 4.8. Lépések: a szükséges bővítmények engedélyezése; `create_boot_map.py`; `validate_content.py`; futtató burkoló a kapufuttatóban. Elfogadás: a tulaj egy paranccsal létrehozza az indítópályát; második futtatás nem változtat.

**T-U01-10 — Build-lánc és build-azonosító**
Cél: 4.9. Lépések: a négy művelet szkriptjei; build-azonosító generálása és naplózása; csomag-jegyzék; önkilépő kapcsoló. Elfogadás: U01-G1, U01-G2, U01-G3.

**T-U01-11 — Motor-tesztek váza és jegyzőkönyv-sablon**
Cél: 4.10, 4.12. Lépések: `ApexTests` modul mintatesztekkel; futtatás a kapufuttatóból jelentéssel; a jegyzőkönyv-sablon és első kitöltése. Elfogadás: U01-G4, U01-G8.

## 6. Kódminőségi elvárások

- A motor kódolási szabványa; egy osztály egy fájlpár; fájl ≤ 500 sor, függvény ≤ 80 sor.
- A szabály-, kormányzás- és telemetria-logika az `ApexCore`-ban él; a motor-osztályok vékony illesztők.
- Mértékegység minden fizikai mennyiség nevében; a motor centimétere és az SI közti átváltás **egy helyen**, tesztelve.
- Nincs `LogTemp`; nincs képkockánkénti világ-keresés; nincs „varázsszám" indoklás és mértékegység nélkül.
- Ismeretlen pálya- vagy autó-azonosítóra kontrollált hiba; néma tartalék tilos (a kézikönyv 2. fejezete).
- Minden konfigurációs sor igazolással; ellenőrizetlen kapcsoló nem kerülhet be.
- Titok, helyi útvonal és személynév nem kerülhet kódba, konfigurációba, dokumentumba.

## 7. Tesztterv

**1. Statikus (CI):** reflexió-ellenőrző; include-irány; régi azonosítók és tiltott szavak keresése; LFS-ellenőrzés; a PowerShell-szkriptek szintaxisa; a konfigurációs sorok igazoló megjegyzésének megléte.

**2. Egységtesztek (CI, `ApexCore`):** mértékegység-átváltások; távolság-moduló; bemenet-ellenőrzés; a naplóelemző mintanaplókon; a névszabály-ellenőrző.

**3. Determinisztikus szcenáriók (CI):** ebben a sprintben egy minta: rögzített bemenetsor a bemenet-ellenőrzőn — kétszer futtatva bitre azonos kimenet.

**4. Motor-automatizált tesztek (a tulaj gépe):** `Apex.*` minták parancssori módban; jelentés a bizonyítékok közé.

**5. Funkcionális próba (a tulaj gépe):** a csomagolt Development és Shipping build indítása az önkilépő kapcsolóval; naplóelemzés.

**6. Képernyős ellenőrzés (a tulaj gépe):** egy képernyőkép az indítópályáról a csomagolt buildből — azt igazolja, hogy a megjelenítő elindult; látványt nem minősít.

**7. Kézi próba (a tulaj):** a csomag indítása a szokásos módon (dupla kattintás), friss felhasználói profillal; kilépés a szokásos módon; megjegyzések a jegyzőkönyvbe.

## 8. QA-kapuk

**Belépési kapu:** a 4.1 környezete telepítve; `environment.json` visszaküldve.

**Kilépési kapuk:**

| Kapu | Mérőszám | Küszöb | Parancs | Visszaküldendő |
|---|---|---|---|---|
| U01-G1 | Editor-cél fordítása | 0 hiba; a figyelmeztetések listája csatolva | `Run-Gate.ps1 -Gate U01-G1` | fordítási napló, `result.json` |
| U01-G2 | Game-cél fordítása | 0 hiba Development és Shipping konfigurációban | `Run-Gate.ps1 -Gate U01-G2` | két napló, `result.json` |
| U01-G3 | csomagolt indítópálya | elindul; `APEX_BUILD_ID=` és `APEX_BOOT_OK` a naplóban; 60 s után 0 kóddal kilép; nincs végzetes hiba vagy összeomlási nyom; a feloldott kulcsértékek a 4.5 szerint | `Run-Gate.ps1 -Gate U01-G3` | csomagolási és futási napló, `manifest.json`, egy képernyőkép |
| U01-G4 | motor-automatizált minták | minden teszt lefut, 0 bukás | `Run-Gate.ps1 -Gate U01-G4` | tesztjelentés |
| U01-G5 | `ApexCore` Linuxon | minden teszt zöld a CI-ben | CI (az ügynök futtatja) | a futás hivatkozása |
| U01-G6 | azonosítók és nevek | 0 régi azonosító a megfeleltetési táblából; 0 tiltott szó kódban, konfigurációban, assetnévben | CI | ellenőrző kimenete |
| U01-G7 | repó-higiénia | minden bináris LFS alatt; nincs melléktermék a repóban | CI | ellenőrző kimenete |
| U01-G8 | kiadási jegyzőkönyv | minden mező kitöltve az indítópálya buildjére, bizonyíték-hivatkozással | kézi + a G1–G4 eredményei | a kitöltött jegyzőkönyv |

Az U01-G1…G4 és G8 csak a tulaj gépén adható ki; bizonyíték nélkül **NOT RUN**.

## 9. Nulla-regresszió ellenőrzőlista

- [ ] A változtatás csak `ue5/**` alatt és a gyökér `.github/workflows/ue5-*.yml` fájljaiban történt; a web sáv (`game/**`) és a legacy érintetlen.
- [ ] A gyökér `.gitignore` és a legacy fájlok változatlanok (az UE-szabályok az `ue5/` saját fájljaiban élnek).
- [ ] Az átnevezés után a megfeleltetési tábla minden sora ellenőrzött; a viselkedést leíró megjegyzések megmaradtak.
- [ ] A meglévő dokumentumok (`ue5/Docs/**`) hivatkozásai az új nevekre frissültek, vagy a dokumentum „elavult" jelzést kapott.
- [ ] A meglévő pálya-adatfájlok és a konverter tartalma változatlan (az U03 auditálja őket); csak a munkanevek leképezése készült el.
- [ ] A CI új munkafolyamata nem lassítja a web sáv ellenőrzéseit (útvonal-szűrővel csak `ue5/**` változásra fut).

## 10. Kockázatok és visszaállás

| Kockázat | Hatás | Ellenlépés |
|---|---|---|
| A fordítási hurok elhúzódik | a sprint csúszik | reflexió-ellenőrző; az összes hiba javítása körönként; a bizonytalan API-hívások előre megjelölve |
| A célverzió API-ja eltér az ügynök tudásától | fordítási hibák, hibás szkriptek | név csak fejlécből vagy dokumentációból; az első futás a hurok része |
| Az LFS-keret kevés | elakadó tartalom-munka | ADR-U01 a tartalom előtt |
| A tulaj ideje szűkös | NOT RUN kapuk | egy parancs kapunként; a visszaküldendő csomag automatikus |
| Az átnevezés hibát visz be | viselkedés-változás | szkriptelt, táblából; előtte–utána szimbólumlista-összevetés; a logika tesztjei az `ApexCore`-ban |
| A szkriptelt editor-művelet a célverzióban másképp működik | kézi munka | idempotens szkript; dokumentált kézi tartalék képernyőképes visszaigazolással |

**Visszaállás:** a sprint minden lépése külön commit; az átnevezés egyetlen, önálló commit (visszavonható). A tulaj gépén a korábbi csomag könyvtára érintetlen marad — új csomag mindig új könyvtárba kerül.

## 11. Leadandók és Definition of Done

**Leadandók:** négy modul váza; `ApexCore` CMake-kel és tesztekkel; `SOURCE_AUDIT.md`; `IDENTIFIER_MAP.csv` és az átnevezett forrás; tiltott-szó lista; átírt konfiguráció igazolásokkal; `ue5/.gitattributes`, `ue5/.gitignore`; ADR-U01; asset-nyilvántartás sémája; mappaszerkezet- és névszabály-dokumentum validátorral; szkriptelt editor-műveletek kerete az indítópályával; kapufuttató és környezet-rögzítő; build-azonosító és csomag-jegyzék; `ApexTests` mintákkal; jegyzőkönyv-sablon; `ue5/Evidence/U01/`.

**Kész, ha:**

- [ ] a T-U01-01…11 lezárva;
- [ ] U01-G5, U01-G6, U01-G7 **PASS** a CI-ben;
- [ ] U01-G1…G4 és U01-G8 PASS a tulaj visszaküldött bizonyítékával — vagy dokumentáltan NOT RUN és a sprint HOLD;
- [ ] a 9. fejezet listája kipipálva;
- [ ] a `plans/README.md` állapottáblája frissítve.

## 12. Függelék

### 12.1. Megfeleltetési tábla (részlet)

| Régi | Új | Fajta |
|---|---|---|
| `TomegKg` | `MassKg` | tulajdonság |
| `Legellenallas` | `DragCoefficient` | tulajdonság |
| `Leszoritoero` | `DownforceCoefficient` | tulajdonság |
| `bVanDRS` / `bVanERS` | `bHasDRS` / `bHasERS` | tulajdonság |
| `GumiKopasSebesseg` | `TyreWearRate` | tulajdonság |
| `UzemanyagFogyasztas` | `FuelBurnRate` | tulajdonság |
| `Attetelek` / `VegsoAttetel` | `GearRatios` / `FinalDriveRatio` | tulajdonság |
| `ValtasiIdoMp` | `GearChangeTimeS` | tulajdonság |
| `MaxKormanySzogLassuFok` | `MaxSteerAngleLowSpeedDeg` | tulajdonság |
| `FekNyomatekKerekenkentNm` | `BrakeTorquePerWheelNm` | tulajdonság |
| `TomegkozeppontMagassagCm` | `CenterOfMassHeightCm` | tulajdonság |
| `KameraMod` / `JarmuOsztaly` | `CameraMode` / `VehicleClass` | tulajdonság |
| `VersenyAllapot` / `Versenyzok` | `RaceState` / `Competitors` | tag |
| `PalyaSpline` / `SajatAuto` | `TrackSpline` / `OwnedVehicle` | tag |
| `KovessSpline` | `FollowSpline` | függvény |
| `GetSplineTavolsagPoziciohoz` | `GetDistanceAlongSplineAtLocation` | függvény |
| `ErzekeloDoboz` / `Sorszam` | `TriggerBox` / `OrderIndex` | tag |

### 12.2. A `result.json` UE-kiegészítő mezői

| Mező | Tartalom |
|---|---|
| `engineVersion` | a motor verziófájljából |
| `target`, `configuration` | pl. `ApexMotorsportEditor`, `Development` |
| `rhi` | a futási naplóból kiolvasott megjelenítő |
| `packageManifestSha256` | a csomag-jegyzék hash-e (csomagolt kapuknál) |
| `launcher` | hogyan indult (kapufuttató, parancsikon, kézi) |
| `logScan` | végzetes hibák, sikertelen ellenőrzések, összeomlási nyomok száma |
| `buildLoop` | a fordítási hurok sorszáma |

### 12.3. A meglévő váz megfelelői

| Meglévő állapot | Új állapot |
|---|---|
| soha nem fordított kód | fordítási hurok bizonyítékkal; a logika motor nélkül tesztelve |
| nem létező pályára és Blueprintre mutató alapértékek | szkripttel létrehozott indítópálya, natív alap játékmód |
| magyar azonosítók a reflexiós felületen | angol azonosító, magyar megjelenített név |
| valódi pálya-, márka- és sorozatnevek | fiktív azonosítók, tiltott-szó lista |
| két bemeneti rendszer | csak Enhanced Input |
| ellenőrizetlen megjelenítési kapcsolók | minden sor igazolással; a feloldott érték naplózva |
| nincs LFS, nincs kizárási lista | `ue5/.gitattributes`, `ue5/.gitignore`, ADR-U01 |
| nincs teszt | három szintű tesztváz, a CI-ben futó maggal |
| „működik nálam" | kapufuttató, `result.json`, visszaküldendő csomag |
