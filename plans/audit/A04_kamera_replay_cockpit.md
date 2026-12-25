# A04 — Kamera (chase/cockpit/hood/T-cam), CAM16, replay, fotómód, vista, cockpit-rig

> **Részjegyzet.** Az ezt író ügynök a használati limiten megszakadt, ezért a megállapítások nyers munkaközi jegyzetek; a kódhivatkozások viszont gépileg ellenőrzöttek. Az összevont értékelés és a hibaregiszter: `../00_AUDIT_KODMINOSEG.md`.
> Auditált commit: 901104b · Lefedettség: index.html 40354–41912 teljesen elolvasva (kontextus-ellenőrzés folyamatban); mintavételezve: 40290–40353

## 1. Megállapítások

(Munkaközi állapot — az első olvasási szelet után. A végleges, súlyosság szerint rendezett lista a teljes olvasás után készül.)

**A04-F01 — Fotómód/replay felülbírálás nem ellenőrzi a játékmódot** · P1 · HUD/UX
- Bizonyíték: [index.html:40927] `if (_cam16PhotoOn) {` ; [index.html:40999] `if (e.code === "KeyF" && (mode === "pause" || (player && player.finished)))`
- A belépés módhoz kötött, a felülbírálás maga nem: ha a fotómód be van kapcsolva és a verseny folytatódik, a kamera a fotó-pózban marad.

**A04-F02 — Mód-váltó dolly a karosszérián megy át; a láthatóság e-küszöbökkel van „időzítve"** · P1 · fekete-kép
- Bizonyíték: [index.html:40411] `if (to === 1) { cockpit = e > 0.65; helmetCabin = e < 0.85; }`

**A04-F03 — Képkockánkénti allokációk a kamera-útvonalon** · P2 · memória
- Bizonyíték: [index.html:40887] `_cam16Shake = CAM16.stepShake(_cam16ShakeSt, dt, {` ; [index.html:40715] `const axis = (pos, vel, tgt, tgtVel) => {` ; [index.html:40409] `if (!active) return { cockpit: mode === 1, helmetCabin: mode !== 1 };`

**A04-F04 — Képkockánkénti jelenetgráf-keresés a láthatóság-kapcsolásban** · P2 · CPU
- Bizonyíték: [index.html:40530] `if (p.visual.cockpit) { const _rp=p.visual.cockpit.getObjectByName('cockpitRoof');`

**A04-F05 — Két párhuzamos replay-rendező (CAM16 + REF11 „javítás")** · P2 · architektúra
- Bizonyíték: [index.html:40960] `const pose = CAM16.directorPose({` ; [index.html:41243] `function _r11ReplayPose(dt) {`

**A04-F06 — 400 ms-os setInterval-polling a DOM-állapot szinkronjára** · P2 · HUD/UX
- Bizonyíték: [index.html:41198] `setInterval(() => {`

## 2. Zónatérkép
(nem készült el — lásd az összevont auditot)

## 3. Kódminőségi értékelés
(nem készült el — lásd az összevont auditot)

## 4. Átvihető elemek
(nem készült el — lásd az összevont auditot)

## 5. Tanulságok az újraíráshoz
(nem készült el — lásd az összevont auditot)

## 6. Nyitott kérdések
(nem készült el — lásd az összevont auditot)
