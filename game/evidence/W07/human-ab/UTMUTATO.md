# Emberi A–B–B–A vezetési próba — útmutató (W07-G6, T-W07-11)

Cél: 30 perc alatt elvégezhető, ismételhető vezethetőségi próba
billentyűvel és kontrollerrel. Státusz a futtatásig: **NOT RUN**.

## Előkészület

1. Ugyanaz a vezető, autó (GT3), pálya (ovál + technikás hurok),
   száraz idő, azonos segédcsomag mindkét változaton, kivéve a
   vizsgált paramétert.
2. Változatok: A = alapértelmezett profil
   (`data/input-profiles/keyboard.json` / `gamepad.json`),
   B = egy paraméterben eltérő változat (egyszerre egy paraméter!).
3. Bemelegítés: 3 kör változatonként, nem számít.

## Futtatás (A–B–B–A)

- Sorrend: A, B, B, A — változatonként 3 érvényes kör.
- Érvényes kör: nincs falérintés, nincs kipörgésből adódó megállás.
- Jegyzőkönyv körönként: köridő, hibák száma és oka, korrigálhatóság
  (1–3), vezethetőségi pont (0–3; kapu: legalább 2 = „vállalható").
- Külön jegyezd: koppintásos korrekció működik-e, irányváltás
  kiszámítható-e, hosszú fék alatt stabil-e, gáz+fék együtt
  nem ragad-e be.

## Értékelés

- W07-G6 PASS: vezethetőségi pont ≥ 2 billentyűvel ÉS kontrollerrel,
  nincs kizáró ok (beragadó parancs, elvesző koppintás, eszközváltási
  ugrás).
- Az eredményt írd a `result.json` measurements mezőjébe
  (köridők, pontok, hibák), státusz PASS/HOLD/FAIL szerint.
- Profilváltoztatás csak mért adattal és A/B jelentéssel
  (`node tools/ab-report/ab-report.mjs <A.json> <B.json>`).
