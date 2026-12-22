# ADR-005 — Tónusleképezés: filmes / semleges / modern telítettségőrző görbe

- Státusz: **HOLD** — döntés nincs; GPU-mérési képek nélkül nem születhet
  (W11 T-W11-01, W11-G1)
- Dátum: 2026-12-22
- Sprint: W11
- Kapcsolódó: DEF-005, DEF-020; QG-VIS-02, W11-G1, W11-G2; ADR-001
  (render-út, szintén HOLD, ideiglenes B út: klasszikus WebGL2)

## Kontextus

A megvilágítás lineáris, jelenet-referált térben számolódik
fél-lebegőpontos célpufferbe; a megjelenítési transzformáció
(tónusleképezés + sRGB) a lánc legvégén, egyszer történik (W11 4.1).
A legacy színkorrekciója a tónusleképezés után, a megjelenítési térben
futott — ez megszűnik. A pályánkénti LUT csak korlátozott erősséggel
mehet a tónusleképezés után (a korlát adat: `gradeMaxDeviation` a
presetben, jelenleg 0,15).

Kalibrációs konvenció (W11 4.1): a nappali preset 1,0 expozícióján a
kalibrációs jelenet 18%-os szürke gömbjének megvilágított oldala
110–128 közötti sRGB-értéket ad; a többi preseten a rögzített célérték
±8 (`src/render/lighting/presets.ts`, `greyTargetSrgb`). A konvenció
CPU-modellje kész és tesztelt (`src/render/lighting/calibration.ts`:
egységnyi megvilágítás + 18% szürke ≈ 118 sRGB tónusleképezés nélkül),
de ez nem mérés.

## Jelöltek

- **A jelölt — filmes görbe** (ACES-jellegű): erős csúcsfény-lecsengés,
  ismert viselkedés; kockázat: telített színek (féklámpa, neon)
  eltolódása, középtónus-kontraszt.
- **B jelölt — semleges görbe** (Khronos PBR Neutral-jellegű): a
  színek hűsége a cél, kevesebb „filmes" karakter; kockázat: laposabb
  kép a célképekhez képest.
- **C jelölt — modern, telítettséget jobban őrző görbe**
  (AgX-jellegű): csúcsfények színeltolódás nélkül, telített világító
  felületek kezelése; kockázat: középtónusok tompítása, implementációs
  költség a választott render-úton (ADR-001 még HOLD).

## Értékelési szempontok (W11 4.1)

1. Csúcsfények lecsengése a fényezésen és az égen színeltolódás nélkül.
2. Telített világító felületek (neon, féklámpa) kezelése.
3. Középtónusok kontrasztja.
4. A 18%-os szürke kalibrációs cél (110–128 sRGB nappal) teljesülése
   presetenként, az expozíció-alapértékekkel együtt.

## Mérési terv (a tulaj D-REF/M-REF gépén)

Őszinte korlát: ebben a VM-ben nincs GPU és nincs futtatható headless
böngésző (lásd ADR-001), licencelt HDRI sincs még (W04). Ezért itt
minden mérési tétel **NOT RUN**, és a kapu HOLD.

1. Előfeltétel: öt licencelt HDRI a W04 csővezetéken át, licenc-
   bejegyzéssel; a preset `hdriStatus` mezője `licensed`-re vált.
2. A jelöltek kapcsolhatóan megvalósítva a kalibrációs jeleneten
   (W03) és három célkép-helyzeten (nappali kontrollpálya, aranyóra,
   éjszakai város).
3. Rögzített kamerákból arany-képek jelöltenként és presetenként;
   a szürke gömb megjelenített értékének kiolvasása (W11-G2).
4. Összehasonlító képsor + pontozás az értékelési szempontok szerint;
   a döntés és a mérési képek ebbe az ADR-be kerülnek, bizonyíték:
   `evidence/W11/W11-G1/`, `evidence/W11/W11-G2/`.

## Döntés

**Nincs döntés.** A görbe rögzítése mérési képekhez kötött; amíg a
mérés nem fut le, a W11-G1 kapu HOLD, és a sprint sem zárható
PASS-szal ezen a ponton. Ideiglenes alapértelmezésként a renderer
meglévő beállítása marad (ADR-001 B út), új görbe nem kerül éles
kódba döntés nélkül.

## Következmények

- Pozitív: a kalibrációs konvenció és az expozíció-rendszer
  (`src/render/lighting/exposure.ts`, ±1 EV automata, külön
  világosodási/sötétedési sebesség, kameraváltásra nincs ugrás)
  görbefüggetlenül kész és tesztelt.
- Negatív: a tónusleképezés-váltás minden arany-képet megváltoztat
  (W11 10. pont kockázata); a döntést a sprint elején kell meghozni,
  amint a mérési feltételek adottak, utána a görbe ADR-köteles.
