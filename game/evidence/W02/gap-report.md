# W02 gap-jelentés (T-W02-01, gap-zárás sáv)

Kiindulás: `plans/web/W02_motor_mag_fix_lepes_allapotgep.md` 2.2 táblázata
(S-01…S-07) és a 8. fejezet kapui. Gépi bizonyíték:
`evidence/W02/<kapu>/result.json`, definíciók: `tools/gates.json`.

## S-tételek

| # | Állapot | Bizonyíték / megjegyzés |
| - | ------- | ----------------------- |
| S-01 egész akkumulátor, időadósság | **Megtartva, tesztelve** | `tests/unit/fixed-loop.test.ts`: 30/60/144 FPS és szabálytalan sorozat pontos lépésszáma, 200 ms → 16 fut + 8 adósság, 100 ms → 12 lépés adósság nélkül, szünet, érvénytelen dt. |
| S-02 képkockánkénti jelentés-objektum | **Pótolva** | Újrahasznosított `FrameReport` és `SimClock`-nézet; 10 000 képkockás azonosság-teszt (W02-G1). |
| S-03 hiányzó Pit/Replay/Photo | **Pótolva** | `Pit` (Racing alatt), `Replay`/`Photo` (Finished/Results/Paused alól, visszatérési állapottal), `Error` állapot `FATAL_ERROR`-ral, `BACK_TO_MENU` minden versenyállapotból. Generált teszt: minden állapot × esemény pár. |
| S-04 core modulok teszt nélkül | **Pótolva** | Minden core modulra unit teszt (fixed-loop, state-machine, scheduler, event-bus, config, command-queue, disposable, result, math, interpolation, hash, prng, telemetry, logger, build-id) + determinizmus-harness. Lefedettség core+sim: sor ≥ 85%, ág ≥ 75% küszöb kényszerítve. |
| S-05 lépésköz két néven | **Pótolva** | Egyetlen forrás: `core/fixed-loop` (`SIM_STEP_HZ`, `SIM_STEP_SEC`); a `sim` újraexportálja, a `SIM_DT_SECONDS` elavult alias. |
| S-06 konfiguráció ellenőrzése | **Pótolva** | Rétegsorrend, származás, ismeretlen kulcs / típus / tartomány hibák gyűjtve, `explain()` + stabil `resolvedJson()`, feature-flag nyilvántartás lejárat-ellenőrzéssel (max 10 élő flag). URL-paraméter olvasás nincs a játék-csomagban (W02-G4). |
| S-07 telemetria ellenőrzése | **Részben** | Csatorna-nyilvántartás (név, mértékegység, mintavételi osztó), gyűrűpuffer felülírás-számlálóval, futás-fejléc bővítve (platform, config-kivonat, gumi, segédek, időjárás, mintavétel), JSON export. Hiányzik: CSV export, bemeneti/fizikai két idővonal csatornái (W06/W07 tölti), költségvetés-mérés D-REF gépen. |

## További specifikáció-pontok

- Eseménybusz: kézbesítés közben kiadott esemény sorba áll (nincs
  újrabelépés), figyelő-hiba jelentésben szerepel.
- Parancssor: forrás-prioritás azonos ticken, késés számlálva,
  verziózott parancsnapló oda-vissza alakítással.
- Hibakezelés: `Logger` szintekkel (a konzolra csak rajta át), globális
  `error`/`unhandledrejection` kezelő a vázoldalon build-azonosítóval.
  Hiányzik: hibaképernyő érdemi UI (W17), állapotgépen át történő
  fatal-átmenet bekötése a kompozíciós gyökérben (W09).
- Pillanatkép: `SnapshotPair` interpolációval és `snapTo` ugrás-kezeléssel
  kész; tipizált tömbös entitás-pillanatkép a W03/W06 feladata.
- Erőforrás-hatókör állapot-kilépéskor: a `DisposableStore`/`LeakRegistry`
  kész és 100 cikluson tesztelt; állapotgéphez kötött automatikus
  hatókör-lezárás a kompozíciós gyökér feladata.

## Kapuk (8. fejezet)

| Kapu | Státusz | Megjegyzés |
| ---- | ------- | ---------- |
| QG-SIM-01 | PASS | SC-DET-01…03: 30/60/144 FPS és szabálytalan képkockaidők, 7200 tick, tickenként azonos hash. |
| QG-SIM-02 | PASS | ≤ 100 ms képkockáknál 0 eldobott lépés; 250 ms adósság naplózva (SC-DEBT-01). |
| QG-CODE-02 | PASS | Lefedettség core+sim a küszöb felett, `npm test` kényszeríti. |
| QG-CODE-03 | PASS | Fájl ≤ 400 sor, függvény ≤ 60 sor, komplexitás ≤ 12 lint-szabály a core/sim alatt, 0 sértés. |
| W02-G1 | PASS | Újrahasznosított jelentés-objektum, azonosság-teszt 10 000 képkockán. |
| W02-G2 | PASS | 100 újraindítási ciklus után minden szivárgás-számláló nullán. |
| W02-G3 | PASS | Átmenet-tábla 100% állapot × esemény generált teszttel. |
| W02-G4 | PASS | Játék-csomagban 0 URL-olvasás (a W03 debug harness külön oldal, explicit kizárva és jelentve); lejárt flag nincs, a validáció tesztelt. |

A W02 gépi kapui PASS; a fenti „hiányzik" pontok későbbi sprintek
(W03/W06/W07/W09/W17) feladatai, nem hamisított PASS-ok.
