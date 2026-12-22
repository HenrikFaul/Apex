# game/input-devices — eszközréteg (W07)

DOM-függő eszközkezelés: billentyű (fizikai kód, ismétlés-szűrés),
kontroller/kormány (képkockánkénti lekérdezés, szabványos kiosztás),
érintő (mutató-események, többujjas azonosítóval). A tick-bélyegzés,
a profilok és a szabályok a `src/sim/input/` alatt vannak; a segédek
a `src/sim/assist/` alatt.

## Erő-visszacsatolás — őszinte korlát

A webes kontroller-interfész (Gamepad API) csak rezgést ad
(`vibrationActuator`), valódi kormánynyomaték-visszacsatolást nem.
A gumimodell visszatérítő nyomatékának jele ki van vezetve
(`WheelProfile.torqueSignal`, Nm) telemetriára és jövőbeli natív
támogatásra, de böngészőben nem játszható ki.

## Tesztelt eszközök

Még egy fizikai eszköz sem tesztelt (billentyű/kontroller/kormány/
érintő valós készüléken: NOT RUN, a tulaj D-REF/M-REF mérése).
Szimulált eszközzel az egységtesztek fedik a leképezést
(`tests/unit/input-devices.test.ts`). Kuplung és H-váltó csak akkor
„támogatott", ha fizikai eszközzel teszteltük.
