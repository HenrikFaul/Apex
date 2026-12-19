# APEX UE5 pályaadatok ellenőrzése — 2026-12-19

Módszer: `Tracks/validate_tracks.py` a 4 `*_spline.json` fájlon
(Qiddiya 7 200 m, Singapore 4 940 m, Miami 5 412 m, Suzuka 5 807 m).
Gépi eredmény: `Tracks/track_validation.json`. Ez JSON-szintű
ellenőrzés; vezethetőség, ütközés, FPS UE5 editor/GPU nélkül nem
igazolható (Linux VM, GPU nélkül — futtatás László RTX gépén).

## Eredmények

| Pálya | Poligonhossz | Hiba | Spline | Checkpoint / térköz | Rács min. táv | Boxutca | Min. sugár | Max iránytörés |
|---|---|---|---|---|---|---|---|---|
| Qiddiya | 7 198,3 m | −0,023% | 288 | 14 / ~514 m | 7,21 m | 765,7 m, 33 pont | 42,2 m | **34,0°/25 m @7 175 m** |
| Singapore | 4 938,7 m | −0,026% | 198 | 10 / 494 m | 6,80 m | 780,4 m, 33 pont | **92,8 m** | 15,4°/25 m |
| Miami | 5 409,9 m | −0,039% | 216 | 11 / 492 m | 6,78 m | 766,9 m, 33 pont | 29,1 m | **49,4°/25 m @5 387 m** |
| Suzuka | 5 805,9 m | −0,018% | 232 | 12 / ~484 m | 7,63 m | 827,8 m, 33 pont | **85,5 m** | 16,8°/25 m |

Mind a 4 pályán: `distance_m` monoton, rajtrács 12 autó
(12–56 m a rajt mögött, eltolt két oszlop), box 12 db,
checkpoint-sorrend folytonos, hosszhiba <0,04% (kapu: ±1%).

## Javítva ebben a körben

**Boxutca be-/kihajtási ugrás.** Korábban a boxutca-spline az első
pontján már teljes oldaleltolással indult (Singapore/Miami 11,5 m,
Suzuka 12,5 m, Qiddiya 13,0 m) — az AI-nak oldalra kellett volna
ugrania. Javítás a `Tracks/convert_tracks_to_ue5.py`-ban:
100 m-es smoothstep rámpa mindkét végén; a spline most −400 m-nél
a versenypályáról indul (eltolás 0), −300 m-re éri el a teljes
eltolást, +300…+400 m között tér vissza. Pontszám 25 → 33,
új mezők: `lateral_blend`, `lateral_offset_m` pontonként,
`blend_length_m`, `entry_full_offset_from_m`,
`exit_full_offset_until_m`. Mind a 4 JSON újragenerálva és
újraellenőrizve (első/utolsó eltolás 0,0 m).

## Nyitott hibák (UE-ben / kontrollpont-módosítással javítandó)

1. **Miami ívtörés a rajt előtt** (49,4°/25 m @5 387 m, 23,3° a
   rajtvonalnál) és **Qiddiya ívtörés** (34,0° @7 175 m): a
   kontrollpoligon zárása éles. Greybox előtt simítandó
   (sűrítés Miami ~56, Qiddiya ~64 pontra), utána konverter +
   validator újrafuttatás. Kapu: <20°/25 m.
2. **Singapore (92,8 m) és Suzuka (85,5 m) min. sugár túl nagy:**
   nincs valódi hajtű/sikán (becsült min. kanyarsebesség
   137 / 132 km/h, mu=1,6). Szűk kanyarok kézi behúzása
   referencia alapján, hossz újrakalibrálásával.
3. **Szektorhatár nem esik checkpointra** Qiddiya/Singapore/Miami
   esetén (checkpoint-szám nem osztható 3-mal; Suzukánál esik).
   Nem hiba, ha a szektoridő és a checkpoint-sorrend külön
   logika — a HUD/GameMode ezt így kezelje, ne feltételezzen
   egybeesést.
4. **Magasság modellezett, nem mért** (Qiddiya Blade 45 m,
   Suzuka felüljáró Z-különbség mért adatban 10,0 m @1 377/4 631 m,
   Singapore 0–4 m, Miami 0–6 m). UE-ben kézi finomítás,
   ütközés-ellenőrzés (felüljáró alatt ≥6,5 m, hullámvasút
   alatt ≥8 m) kötelező.
5. **Boxutca-oldal modellezett választás** (Singapore bal,
   többi jobb) — referencia alapján ellenőrizendő editorban.

## Újrafuttatás

```bash
python3 Tracks/convert_tracks_to_ue5.py   # JSON újragenerálás
python3 Tracks/validate_tracks.py         # ellenőrzés + track_validation.json
```

---

## 2. kör — ívtörés/min-sugár adatjavítás (2026-12-19, sáv 2/5)

A fenti táblázat és „Nyitott hibák” 1–2. pontja ezzel **felülírva**.
Módszer: kontrollpont-javítás a konverterben
(`Tracks/convert_tracks_to_ue5.py`, `CONTROL_ADJUSTMENTS`), a forrás
`apex-assets/tracks/tracks.json` érintetlen; minden elmozdulás
naplózva a kimeneti JSON `control_point_adjustments` mezőjében.
Greybox-közelítés, nem felmért geometria.

**Kapu-javítás:** a régi kapuk ütköztek (25 m-es mintán <20°/25 m
⇔ sugár >71 m, de a sugárkapu ≤60 m volt ⇔ ≥23,9°/25 m). Új kapuk:
ívtörés-delta (irányváltozás lépésenkénti ugrása) ≤14°; min. sugár
≤80 m. A hajtű nagy irányváltozása önmagában nem hiba.

| Pálya | Javítás | Max. irányváltozás | Ívtörés-delta | Min. sugár | Hosszhiba |
|---|---|---|---|---|---|
| Miami | cp0 +0,035/−0,030 (109,4 m) | 49,4° → **21,3°/25 m** @5 262 m | 26,1° → **12,4°** | 29,1 → 67,3 m | −0,030% |
| Qiddiya | cp0 +0,025/−0,025 (103,3 m) | 34,0° → **18,5°/25 m** @7 175 m | 17,1° → **7,9°** | 42,2 → 77,4 m | −0,017% |
| Singapore | cp2+cp6 élesítés −0,35 (79,5+79,5 m) | 15,4° → 23,9°/25 m @2 545 m | 10,1° | 92,8 → **59,7 m** | −0,033% |
| Suzuka | cp4 −0,9 (135,0 m), cp8 −0,45 (67,5 m) | 16,8° → 23,4°/25 m @1 427 m | 9,0° | 85,5 → **61,4 m** | −0,026% |

Pontszámok változatlanok: Qiddiya 288 spline/14 checkpoint,
Singapore 198/10, Miami 216/11, Suzuka 232/12; rajtrács min.
távolság 6,80–7,63 m; boxutca 766,2–828,4 m, 33 pont, rámpákkal.
Suzuka nyolcas: XY 7,9 m @1 427/4 806 m, Z-különbség 10,2 m
(≥6,5 m szabad magasság teljesül).

Őszinte mellékhatások: Miami/Qiddiya simítása a „szűk” ívet is
eltüntette (67,3 / 77,4 m) — az maga az ívtörés volt; valós szűk
kanyar (Blade, Miami sikán) UE-ben kézzel, referencia alapján
alakítandó, finomabb spline-mintával. Singapore/Suzuka új szűk
ívei modellezettek, nem a valós hajtűk felmérései.

Nyitva marad: szektorhatár ≠ checkpoint (Qiddiya/Singapore/Miami,
tervezett külön logika), modellezett magasság/boxoldal,
vezethetőség/FPS csak László RTX gépén mérhető.
