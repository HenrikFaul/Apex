# sim/race/

Versenybíró: rajt, körök, rangsor, eredmény (W09 4.1).

- `types.ts` — munkamenet-állapotok, szabályok, események, HUD-adatszerződés (4.6)
- `rules.ts` — szabálycsomagok (easy/normal/strict) + validátor; adat: `data/race/rules.json`
- `director.ts` — tiszta állapotgép: lámpák szimulációs időben (csak RENDER_READY + GRID_READY után), korai rajt, rangsor igazolt kapukból, célba érés befagyasztással és időkorláttal, pályaelhagyás, visszahelyezés szellem-idővel, helyi sárga zászló, futamnapló + hash
- `gates.ts` — kapu-áthaladások: sorrend, kihagyott kapu, levágás (pályán kívüli kapu nem teljesül), szektor-/köridők lépésen belüli interpolációval
- `standings.ts` — rangsor, különbségek, eredmény, HUD-blokk, napló-hash
- `director-helpers.ts` — lámpasor, korai rajt, figyelmeztetés, rossz irány, visszahelyezés, besorolás
- `harness.ts` (+ `harness-types.ts`, `harness-helpers.ts`) — fej nélküli futam: bíró + AI + W07 segédréteg + W06 fizika + ütközés, FixedLoop FPS-függetlenséggel

Determinisztikus, render/DOM import tilos (check-deps). A rajtengedélyt
kizárólag a bíró adja (`driveEnabled`); a UI csak megjeleníti.
