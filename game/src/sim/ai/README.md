# sim/ai/

AI-vezető ugyanazzal a járműmodellel (W09 4.4).

- `params.ts` — vezetőparaméterek és nehézségi csomagok adatként; adat: `data/ai/params.json`. Nincs tapadás-/motorerő-szorzó.
- `speed-profile.ts` — sebességprofil-generátor v1: teljesítmény-burok a járműparaméterekből (gumi-mu terhelésérzékenységgel, leszorítóerő, fékplafon, motor), kanyarsebesség + hátra/előre menet súrlódási körrel, köridő-jóslat.
- `types.ts` — vezető-típusok (játékos-jelölés nélkül)
- `driver.ts` — tiszta követés ívhossz-előretekintéssel, PI hosszirányú szabályozás előrecsatolással és telítésvédelemmel, ütközéskerülés + egyszerű előzés egyenesben (tervezés minden 4. lépésben), visszatérés (pályaelhagyás/megpördülés/beragadás), seedelt rajt-reakció.

A közeli autók listájában nincs játékos-jelölés: gumiszalag
szerkezetileg sem építhető bele (DEF-018, W09-G4).
