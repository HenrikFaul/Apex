# ADR-006 — Éjszakai helyi fények: fürtözött (A) vs sütött + 8 dinamikus (B)

- Státusz: **HOLD** — döntés nincs; D-REF/M-REF GPU-mérés nélkül nem
  születhet (W11 T-W11-06, W11-G6)
- Dátum: 2026-12-22
- Sprint: W11
- Kapcsolódó: QG-PERF-01, W11-G6; ADR-001 (render-út, HOLD);
  kézikönyv 9.2 (az út olvashatósága éjszaka)

## Kontextus

Éjszakai városi presetnél a kulcsfényt helyi lámpák adják, meleg és
hideg színhőmérséklettel. Követelmény: a kulcsfények mellett az aszfalt
a sötét zónákban is olvasható, a fénypontok nem égnek ki összefüggő
fehér mezővé; a világító felület nem helyettesíti a valódi fényt ott,
ahol az út olvashatósága múlik rajta.

Mérőjelenet (W11 4.4): 400 m-es utcaszakasz 64 lámpával, nedves aszfalt
nélkül (az a W13). Költségkeret (W11 4.8): éjszakai helyi fények
többlete D-REF ≤ 2,0 ms, M-REF ≤ 3,0 ms; teljes képkocka a
kontrollpályán 20 autóval D-REF p95 ≤ 16,7 ms, M-REF p95 ≤ 33,3 ms.

A pályafények adatmodellje mindkét jelöltet kiszolgálja
(`TrackLight`: hely, irány, kúpszög, színhőmérséklet, erősség —
`src/render/lighting/types.ts`, validátor:
`src/render/lighting/night-lights.ts`).

## Jelöltek

- **A jelölt — fürtözött megvilágítás** sok dinamikus fénnyel, ha a
  választott megjelenítési út hatékonyan támogatja. Előny: minden lámpa
  valódi fény, mozgó objektumokra is hat. Kockázat: a render-út
  (ADR-001) még HOLD; mobilon a költségkeret szűk.
- **B jelölt — előre sütött fénytérkép** a statikus környezetre,
  mellette a kamerához legközelebbi legfeljebb 8 árnyék nélküli
  dinamikus fény és világító felületek. Előny: kiszámítható költség
  minden profilon. Kockázat: a sütési munkafolyamat nehézkessége
  (W11 10. pont), a dinamikus tárgyak megvilágítása korlátozott.

Fényszórók mindkét jelöltnél: a játékos autóján két fénykúp (magas
profilon az egyik árnyékkal), a mezőny autóin világító felület és az
útra vetített fényfolt (`headlightConfigForProfile`).

## Ami már kész (CPU-oldal, tesztelt)

- B jelölt kiválasztási logikája: legközelebbi ≤ 8 dinamikus fény,
  determinisztikus sorrend (távolság, majd azonosító), nem véges
  pozíciójú fény kizárva —
  `selectNearestDynamicLights`, tesztek:
  `tests/unit/lighting-night-lights.test.ts`.
- Pályafény-validátor és fényszóró-konfiguráció profilonként.

Ez nem döntés a B jelölt mellett: a logika azért készült el, mert
mérőjelenet és adatmodell nélkül is tesztelhető, és az A jelölt
választása esetén is használható tartalékként mobilon (a specifikáció
szerint M-REF-en a B egyszerűsített változata fut).

## Mérési terv (a tulaj D-REF/M-REF gépén)

Őszinte korlát: ebben a VM-ben nincs GPU és nincs futtatható headless
böngésző (ADR-001), ezért minden mérési tétel **NOT RUN**.

1. Mérőjelenet felépítése: 400 m utcaszakasz, 64 lámpa a
   `TrackLight` adatmodellben, éjszakai város preset.
2. Mindkét jelölt megvalósítása kapcsolhatóan; képkockaidő mérése
   pass-onkénti bontásban D-REF és M-REF gépen, 1080p.
3. Döntési szabály: az A jelölt akkor választott, ha D-REF p95 a
   költségvetésen belül van (helyi fények többlete ≤ 2,0 ms) és nincs
   megkerülhetetlen hibája; különben a B jelölt. M-REF-en minden
   esetben a B egyszerűsített változata.
4. Olvashatósági ellenőrzés arany-képpel: sötét zónákban az aszfalt
   olvasható, fénypontok nem égnek ki összefüggő fehér mezővé.
5. Mérési tábla és döntés ebbe az ADR-be; bizonyíték:
   `evidence/W11/W11-G6/`.

## Döntés

**Nincs döntés.** A W11-G6 kapu HOLD, amíg a mérési tábla el nem
készül a tulaj gépén.

## Következmények

- Pozitív: az adatmodell és a B-logika kész, a mérés azonnal
  indítható, amint van GPU-s környezet és éjszakai HDRI.
- Negatív: a sütött fénytérkép munkafolyamata a W15 hős-pályáján dől
  el véglegesen; addig a pályagyártás ezt nem tudja véglegesíteni.
