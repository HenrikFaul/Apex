# sim/assist — segédréteg (W07 4.5)

Külön, kikapcsolható réteg a vezetői parancs és a fizika (W06) között.
Nem ad rejtett tapadást, nem módosítja a fizikai paramétereket, csak
szenzor-értékeket lát (csúszási arány, yaw-ráta, kormányszög).

- `abs-tc.ts` — blokkolásgátló (kerekenkénti fékszorzó), kipörgésgátló
  (PI, telítésvédelemmel)
- `esc.ts` — stabilitás: referencia-yaw modell, kerekenkénti fékimpulzus
- `steer-gear.ts` — ellenkormány-segéd, automata váltó hiszterézissel,
  fékezési segéd (alapból ki)
- `types.ts` — szenzor/parancs típusok, Könnyű/Normál/Profi csomagok,
  eszközfüggő alapértelmezés
- `index.ts` — `AssistPipeline`: InputFrame + szenzorok -> VehicleCommand
