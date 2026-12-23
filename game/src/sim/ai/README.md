# sim/ai/

AI-vezető ugyanazzal a járműmodellel (W09 4.4).

- `params.ts` — vezetőparaméterek és nehézségi csomagok adatként; adat: `data/ai/params.json`. Nincs tapadás-/motorerő-szorzó.
- `speed-profile.ts` — sebességprofil-generátor v1: teljesítmény-burok a járműparaméterekből (gumi-mu terhelésérzékenységgel, leszorítóerő, fékplafon, motor), kanyarsebesség + hátra/előre menet súrlódási körrel, köridő-jóslat.
- `types.ts` — vezető-típusok (játékos-jelölés nélkül)
- `driver.ts` — tiszta követés ívhossz-előretekintéssel, PI hosszirányú szabályozás előrecsatolással és telítésvédelemmel, ütközéskerülés + egyszerű előzés egyenesben (tervezés minden 4. lépésben), visszatérés (pályaelhagyás/megpördülés/beragadás), seedelt rajt-reakció.

A közeli autók listájában nincs játékos-jelölés: gumiszalag
szerkezetileg sem építhető bele (DEF-018, W09-G4).
- `tactics.ts` + `planner.ts` + `tactics-types.ts` — AI v2 előzés-tervező (W10 4.8): 3 jelölt ív, 2,5 s előrejelzés, ≥1,0 s elköteleződés-hiszterézis.
- `congestion.ts` — torlódás-kezelés (követési távolság, előzés-tiltás technikai szakaszon, egymás melletti térhagyás, beragadás-feloldás).
- `defend.ts` — egylépéses védekezés és kék zászló.
- `driver-hook.ts` — a taktika/hibamodell/műszerfal bekötése a vezetőbe.
- `mistakes.ts` — seedelt hibamodell (képesség + nyomás) és műszerfal-tudatosság (profil-skálázás a tapadás négyzetgyökével, üzemanyag-takarékosság gázelvétellel).
- `strategy.ts` — stratégia-AI (W10 4.9): legkisebb összidejű terv DP-vel, futam közbeni kiváltók, seedelt ±1–2 kör szórás, boxfoglaltság-ellenőrzés.
