# APEX Unreal — fő vezérlőfájl

> Ez az `F:\ApexUnreal` projekt kötelező alapja; minden munkamenet ennek az elolvasásával kezdődik. Ha egy másik fájl ellentmond neki, ez az irányadó.
> A képek teljes tárgyjegyzéke: `plans\ue5\START\KEPI_MERCE.md`. Hol tartunk: `ALLAPOT.md`.

## 1. Mit építünk, és hol

- Autóverseny-játék **Unreal Engine 5.9**-ben, Windowson, a tulaj gépén. A döntés napja: 2026-12-23.
- **Új könyvtárban, új projekttel, nulláról.** A régi projekt (`F:\ApexMotorsport_UE5`, ha létezik) és a GitHub-repó csak olvasott forrás: bármi átemelhető belőlük, de bennük semmi nem változhat.
- A webes játék a jelenlegi állapotában marad; ebben a munkában nem módosítjuk.

| Hely | Mire való | Verziókövetés |
|---|---|---|
| `F:\ApexUnreal\CLAUDE.md`, `ALLAPOT.md` | vezérlőfájl és napló | igen |
| `F:\ApexUnreal\plans\` | az összes tervfájl, a GitHubról letöltve | igen |
| `F:\ApexUnreal\Jatek\` | az **új** Unreal-projekt: `ApexUnreal.uproject` | igen |
| `F:\ApexUnreal\Eszkozok\` | parancsfájlok: fordítás, képkészítés, ellenőrzés | igen |
| `F:\ApexUnreal\Mesterfajlok\` | Blender- és textúraforrások | nem; a biztonsági mentés helyét az első napon kérdezd meg a tulajtól |
| `F:\ApexUnreal\Kepek\` | a futó játékból készült képek, jelenetenként | nem |
| `F:\ApexUnreal\Referencia\` | a tulaj képei (17 kép; a K03–K05-öt a `KEPI_MERCE.md` írja le) | **soha** |
| `F:\ApexUnreal\RegiForras\` | a GitHub-repó másolata, csak olvasásra | nem |

Az útvonalakban ne legyen szóköz és ékezet: a motor és a fordító érzékeny rá.

## 2. A tulaj képi követelménye

A tulaj szavai (az ékezeteket pótoltuk):

> „A most átadott képek jelentik az elvárt játékélmény képi, grafikai színvonalát, beleértve az összes, a képen szereplő megjelenített tárgyat, tehát nemcsak a pálya, az autók pontos részletessége törésekkel együtt, vagy a rajtnál a hölgyek és a szerelőszemélyzet és az alkatrészek vagy boxutca, de még az épületek és a pályán kívüli részek, meg az utolsó falevél és fűszál, és távolban lévő hegyorom vagy óriáskerék vagy a tűzijáték és pálya melletti aquapark részlete is, minden! És nem csak a skeletonjai, hanem a full gyönyörűen renderelt összes részlete! Minden, ami az átadott képeken van!"

Ebből következik:

1. **A képeken látható minden tárgy feladat.** A teljes lista a `KEPI_MERCE.md` és a `jelenetek\K*.md` fájlokban van. Új tárgyat felvenni szabad, törölni csak a tulaj szavára.
2. **Váz, doboz, helykitöltő soha nem „kész".** Szürke doboz csak a méretek és a kamera próbájához használható, és a listán `vázlat` állapotú.
3. Egy elem akkor `bemutatható`, ha mind megvan: végleges alak és anyag; kopás, kosz, víz a jelenet szerint; fényben és árnyékban is jó; mozog, ha a valóságban mozogna (levél, zászló, víz, tömeg); a legközelebbi játékkamerából sem esik szét; és **mindez egy futó játékból készült képen látszik**, a referenciakép mellett. `Kész` csak attól lesz, hogy a tulaj elfogadta.
4. **Autó:** panelhézag, tömítés, csavar, féktárcsa, futómű, utastér; és a törés is: karc, horpadás, repedt üveg, leváló és lelógó elem. (A törésmodell az U08 sprintben készül, a hős-jelenethez még nem kell.)
5. **Növény:** egyedi levelek és fűszálak a közeli sávban, széllel mozgatva, lehullott levéllel és szirommal; távolabb egyszerűbb, de nem látszik az átmenet.
6. **Távol:** a hegygerinc, a városkép és a látványosság valódi tömeg és fény, nem egyetlen lapra festett kép.

**Két kivétel van, mindkettő kötelező:**

- **Valódi márka, logó, csapat- és pályanév** nem kerül a játékba írásos engedély nélkül. A tárgy ugyanolyan részletes, de saját név, saját logó, saját formaterv kerül rá. Használható a tulaj saját neve: HENRIS LABS, APEX, VELTRA, ALPENRING. Az Országház és a Lánchíd a tulaj kérésére szerepel; a felhasználás feltételeit kiadás előtt ellenőrizni kell.
- **Szexualizált ábrázolás nem készül.** A rajtnál álló hölgyek (K02) teljes kidolgozással készülnek: felnőtt, egyedi arcú és hajú szereplők, tetoválással, bőr- és fémrészletekkel, bakancsban, kockás zászlóval, jelzőfénnyel; az öltözetük versenyhez illő (bőrdzseki vagy mellény, nadrág). A K03–K05 képből csak a fény és az anyag vehető át: vörös neon, sötét, tükröző padló, bőr és lakk, esőcseppes fényezés.

## 3. A munka hurokja

Minden látványfeladat ugyanígy halad:

1. Válassz elemet a jelenet listájából (`jelenetek\K*.md`), és írd át az állapotát.
2. Készítsd el, tedd a jelenetbe.
3. Készíts képet a **futó játékból**, a referenciakép kamerájából (`Eszkozok\Kep.ps1`).
4. Nyisd meg a saját képedet és a referenciát, és nézd meg őket egymás mellett. Írd le az öt legnagyobb eltérést.
5. Javítsd, és ismételd. Elemenként legfeljebb három kör, utána mutasd meg a képet a tulajnak, és haladj tovább.
6. Tedd a képet a `Kepek\` alá, és frissítsd a listát.

Szabályok:

- Látványról csak olyan képet nézve állíts bármit, amelyet te magad megnyitottál, és amely a futó buildből készült. Szerkesztői nézet, útkövetéses állókép vagy más program képe nem bizonyíték.
- Ha valami nem fordul, nem fut vagy nem hasonlít, azt írd le így. A tulajnak a valós állapot kell.
- Minden munkanap végén legyen egy elinduló játék és legalább egy új kép a tulajnak.

## 4. Az első nap

Az állapotot minden lépés után írd be az `ALLAPOT.md`-be.

**0. Letöltés** (ha még nincs meg). Ha a mappa nem üres, előbb nézd meg, mi van benne, és semmit ne írj felül. PowerShellben:

```powershell
Set-Location F:\ApexUnreal
if (!(Test-Path RegiForras)) { git clone https://github.com/HenrikFaul/Apex.git RegiForras }
git -C RegiForras switch main
git -C RegiForras remote set-url --push origin LETILTVA
git -C RegiForras archive --format=zip -o F:\ApexUnreal\plans.zip origin/claude/apex-audit-sprint-plans plans
Expand-Archive plans.zip -DestinationPath .
Copy-Item plans\ue5\START\CLAUDE.md CLAUDE.md
New-Item -ItemType Directory -Force Jatek, Eszkozok, Mesterfajlok, Kepek, Referencia
git init
```

A letöltés után az itteni `CLAUDE.md` az irányadó példány. A `.gitignore` sorai, kezdő perjellel (Windowson a git nem különbözteti meg a kis- és nagybetűt): `/plans.zip`, `/RegiForras/`, `/Referencia/`, `/Kepek/`, `/Mesterfajlok/`, `/Jatek/Binaries/`, `/Jatek/Intermediate/`, `/Jatek/Saved/`, `/Jatek/DerivedDataCache/`. A `Content` csak Git LFS-sel kerülhet a helyi tárba; amíg nincs LFS, maradjon ki. Ha a `Referencia\` üres, kérd el a tulajtól a képcsomagot.

**1. Felmérés, csak olvasással.** Eredmény: `Eszkozok\environment.json` és öt mondat a tulajnak.

- Motor: `HKLM:\SOFTWARE\EpicGames\Unreal Engine\*` (`InstalledDirectory`), illetve `C:\ProgramData\Epic\UnrealEngineLauncher\LauncherInstalled.dat`; a pontos verzió az `Engine\Build\Build.version` fájlban. Ha nem 5.9 van fent, kérdezd meg a tulajt, melyikkel menjünk.
- Fordító: a szükséges Visual Studio-, MSVC- és SDK-verziót a motor saját `Engine\Config\Windows\Windows_SDK.json` fájljából olvasd ki, ne emlékezetből; a telepítettet a `vswhere.exe` adja meg.
- Videokártya és illesztőprogram, memória, szabad hely az `F:`-en (legalább 150 GB kell), Blender, Git LFS.
- Mi van már az `F:`-en (régi projekt, letöltött csomagok): csak listázd.

**2. Új projekt.** Üres C++ projekt a `Jatek\` alatt, a telepített motor üres C++ sablonjából (`Templates\TP_Blank`), `ApexUnreal` néven. Fordítás:

```powershell
$UE = (Get-ItemProperty 'HKLM:\SOFTWARE\EpicGames\Unreal Engine\5.9').InstalledDirectory   # vagy az 1. lépésben talált hely
& "$UE\Engine\Build\BatchFiles\Build.bat" ApexUnrealEditor Win64 Development -Project="F:\ApexUnreal\Jatek\ApexUnreal.uproject" -WaitMutex
```

Kész, ha a fordítás 0 hibával zárul, és a szerkesztő megnyitja a projektet. Ha nincs fordító, C++ nélküli projekttel menj tovább, és kérd a tulaj engedélyét a telepítéshez.

**3. Kapcsolat a szerkesztővel.** A motor hivatalos, kísérleti **Unreal MCP** bővítménye engedi, hogy a szerkesztőben közvetlenül dolgozz. Az Epic leírása szerint: a bővítménylistában az *Unreal MCP* és az *All Toolsets* bekapcsolása, újraindítás, majd az *Agentic Workflows › Model Context Protocol* beállításnál a kliensbeállítás legyártása (Claude Code az alapértelmezett; a cím `http://127.0.0.1:8000/mcp`). A kiszolgáló induljon a szerkesztővel együtt (*Auto Start Server*). A legyártott `.mcp.json` a projekt gyökerébe kerül: másold fel az `F:\ApexUnreal` mappába, és indíts új munkamenetet, hogy az eszközök betöltődjenek. A neveket a telepített verzióban ellenőrizd. Tartalék: Python-szkriptek a szerkesztőben (`UnrealEditor-Cmd.exe … -run=pythonscript -script=…`).

**4. Képkészítő.** `powershell -ExecutionPolicy Bypass -File Eszkozok\Kep.ps1 -Palya <szint> -Kamera <K02>`: elindítja a játékot, megvárja az árnyalók és a betöltés végét, képkockákat futtat a fény beállásáig, PNG-t ment a `Kepek\` alá, és kilép. Kész, ha két futás képe rögzített játékidővel legfeljebb 2%-ban tér el, és nincs rajta szürke vagy kockás tartalék anyag. **E nélkül ne kezdj látványmunkába.**

**5. Az első jelenet váza:** K02, méretarányos dobozokkal, a referencia kamerájából. Ettől kezdve a 3. pont hurokja megy, ebben a sorrendben: ég, fény és út; épületek; autók; emberek; kijelző. Mindegyik szakasz után kép a tulajnak.

## 5. Sorrend

| Lépés | Mit | Mikor kész |
|---|---|---|
| U00 | első nap (4. pont) | a képkészítő működik |
| **U07 — hős-jelenet: rajt a kikötőben, éjszaka, nedves úton (K02)** | egyetlen jelenet teljes, végleges minőségben: út, lámpák, két autó, rajtkapu, konténerek, daruk, tömeg, rajtszemélyzet, kijelző. Műszaki leírás: `U04` 4.5–4.11 (anyag, nedvesség, fény, eső, mérés) és `U05` 4.10 (rajt) | a K02 minden sora `bemutatható`, és a tulaj elfogadta a képet |
| U01, U02 | build-lánc, majd vezethető autó; a hős-jelenettel felváltva, hogy a jelenetben mielőbb vezetni lehessen | a sprintfájl kapui |
| U03 | pálya, versenybíró, ellenfelek | a sprintfájl kapui |
| U04, U05 | a látványalap és a tartalmi rendszerek lezárása: grafikai szintek, autó- és pályabehozatal, hang, menük | a sprintfájl kapui |
| U08 – U16 | a többi kép tartalma készletenként (`KEPI_MERCE.md`, 4. pont) | a képek sorait a tulaj elfogadta |
| U06 | teljesítmény, csomagolás, kiadás | a sprintfájl kapui |

Azért a K02 az első, mert egyetlen képben benne van szinte minden nehéz feladat: közeli autó, ember, nedves éjszakai út, tömeg, ipari környezet, távoli városkép és kijelző. Amit itt megoldunk, a többi jelenetben újrahasznosul. Egyszerre egy jelenet készül végleges minőségre; félkész jelenetekből ne legyen több.

## 6. A tervek használata

Olvasási sorrend: `plans\KOZOS_ALAP.md`, a soron lévő `plans\ue5\U*.md`, majd a jelenet `jelenetek\K*.md` fájlja. A tervek még arra készültek, hogy az ügynök nem látja a gépet; ebben a projektben ezek változnak:

- a `ue5/…` útvonal helyett `Jatek/…`, a motorverzió 5.6 helyett a telepített;
- a kapukat **te futtatod** ezen a gépen; ahol a terv CI-t ír, ott helyi parancsfájl fut. A bizonyíték a `Jatek\Evidence\` alá kerül és **helyben marad**, akkor is, ha a terv külön ágat vagy PR-t említ;
- az „előbb kód, csak utána kép” sorrend itt nem érvényes: a kód és a látvány együtt halad;
- az U01 4.3 és 4.4 pontja (a régi váz fordíthatóvá tétele) elmarad: új projekt készül, a régi kódból csak részletek jönnek át;
- motor- és bővítménynevet mindig a telepített motor forrásából vagy leírásából ellenőrizz.

Változatlanul érvényes: az U-sprintek saját kapuküszöbei (a `KOZOS_ALAP.md` 7. pontjának webes számai nem), a tiltólista (8. pont) és a cél: 1920×1080, 60 képkocka másodpercenként ezen a gépen (p95 ≤ 16,7 ms). Ha a részletesség és a sebesség ütközik, mérj, írd le a két lehetőséget a tulajnak, és ne vegyél el csendben a látványból.

## 7. Mit érdemes átvenni a régiből

A teljes leltár: `plans\03_UJRAHASZNOSITASI_LELTAR.md`. Az útvonalak a `RegiForras\` alatt értendők, kivéve, ahol más áll.

| Forrás | Mire jó |
|---|---|
| `game\src\sim\**`, `game\tests\**` | kipróbált fizika-, gumi-, ellenfél- és versenylogika TypeScriptben: az algoritmus és a tesztek várt értékei C++-ba átírhatók |
| `game\data\cars\gt3.json`, `tires\slick-gt3.json` | kiinduló autó- és gumiadatok |
| `F:\ApexUnreal\plans\ue5\START\adat\harbor-night\` | saját tervezésű, validált kikötői pálya (2,6 km) falakkal, rázókövekkel, tereptárgyakkal; AI-futammal kipróbálva |
| `ue5\Source\**` | az osztályok felosztása mint ötlet; a kód soha nem fordult le, ezért egészben ne másold |
| `ue5\Docs\WINDOWS_BUILD_UTMUTATO.md` | csak az 1., 2. és 12. fejezet: telepítés és hibatábla; a többi a régi mappába írna |

Nem vehető át: az `index.html` kódja, a letöltött autómodellek, a valódi pályák nyomvonala és neve, a beágyazott képek.

## 8. Tartalom és jog

- Forrás lehet: saját Blender-munka, a motorhoz járó MetaHuman és mintatartalom, valamint olyan Fab- vagy más csomag, amelynek a licence engedi a játékba építést. Más játékból kinyert, „csak szerkesztőségi" vagy ismeretlen licencű anyag tilos.
- Minden letöltött elem bekerül a `Jatek\Docs\ASSET_REGISTER.csv` fájlba (forrás, licenc, hol használjuk).
- **Vásárolni csak a tulaj jóváhagyásával szabad.** A képek szintjéhez az autóknál és az embereknél valószínűleg kell: ilyenkor két-három javaslat árral, licenccel és előnézettel.
- A `HenrikFaul/Apex` repó **nyilvános**. Ide letöltött vagy vásárolt tartalom, referenciakép és mesterfájl nem tölthető fel. Az új projekt alapból csak helyi git-tárban él; távoli, zárt tárolóról a tulaj dönt.

## 9. A gép biztonsága

- Írni és törölni csak az `F:\ApexUnreal` alatt szabad; kivétel a motor saját gyorsítótára és naplója. A régi projekthez, a motor telepítéséhez és a tulaj más fájljaihoz ne nyúlj.
- **`git clean` tilos**: a képcsomagot és a mesterfájlokat is törölné. Takarítani csak név szerint megadott gyorsítótár-mappát szabad.
- Program, Visual Studio-összetevő vagy 5 GB-nál nagyobb letöltés előtt kérdezz.
- Jelszót, Epic-fiókot a tulaj ad meg a saját ablakában; ne kérd el, és ne írd fájlba.
- A hosszú műveletek (fordítás, árnyalók, csomagolás) háttérben fussanak, naplófájllal; ne indítsd újra őket, amíg a napló halad.

## 10. A munkamenet vége

Az `ALLAPOT.md` tetejére: dátum, mi készült el, melyik kép mutatja, mi nem működik, mi a következő lépés, miben kell a tulaj döntése. Utána helyi commit. A következő munkamenet ebből folytatja.
