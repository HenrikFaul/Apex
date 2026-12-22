# A02 — Fizikai modell (APEX_PHYS), bemenet, játékos-fizika (stepPlayer)

> **Részjegyzet.** Az ezt író ügynök a használati limiten megszakadt, ezért a megállapítások nyers munkaközi jegyzetek; a kódhivatkozások viszont gépileg ellenőrzöttek. Az összevont értékelés és a hibaregiszter: `../00_AUDIT_KODMINOSEG.md`.
> Auditált commit: 901104b · Lefedettség: index.html 4537–4988 és 39199–39807 teljesen elolvasva; a hívási környezet (animate-alciklus, spec-táblák, nearestIdx, p0id) mintavételezése folyamatban (MUNKAKÖZI ÁLLAPOT — a végleges szerkezet a mintavétel után készül el)

## 1. Megállapítások (munkaközi jegyzetek az első szeletből, 4537–4988)

- **A "tapadási határ" egy yaw-ráta clamp, nem gumimodell.** [index.html:4612] `const cap = latCap(muVal, down) * circle * (hand ? 1.22 : 1) / speed;` — a_lat,max/v alakú korlát a szögsebességre; 4 m/s alatt nincs korlát: [index.html:4609] `if (speed < 4) return demandYaw;`.
- **Súrlódási kör alsó padlója 0,346:** [index.html:4611] `const circle = Math.sqrt(Math.max(0.12, 1 - Math.pow(clamp(longUtil, 0, 1), 2)));`
- **Döntött pálya előjel nélkül növeli a tapadást:** [index.html:4591] `m *= 1 + Math.abs(Math.tan(bank || 0)) * 0.38;`
- **Motor: nincs váltó/nyomatékgörbe, (1-x³) lecsengés + külön légellenállás:** [index.html:4626] `return spec.accel * gas * Math.max(0, 1 - Math.pow(x, 3)) * (assist === 0 ? 1 : 0.985);`
- **module.exports kétszer felülírva:** [index.html:4713] `if (typeof module !== 'undefined' && module.exports) module.exports = APEX_PHYS;` és [index.html:4800] `if (typeof module !== 'undefined' && module.exports) module.exports = APEX_P0DRIFT;`
- **Duplikált táblák/segédek:** [index.html:4546] `const OPT = { soft: 102, medium: 108, hard: 112, inter: 74 };` ↔ [index.html:4815] `const OPT_TEMP={soft:102,medium:108,hard:112,inter:74};`
- **P0DRIFT: szkriptelt cél-slip vezérlő, a "tiszta" függvény a játékos objektumot mutálja:** [index.html:4736] `if (!st) st = p._p0drift = { phase: 'off', dir: 0, t: 0, slipDeg: 0, targetSlipDeg: 0 };`
- **Kill-switch dönti el az alap vezetési segédszintet:** [index.html:4901] `brakeBias:56,assist:_P0DRIVE?2:1,glb:null`

### Munkaközi jegyzetek a második szeletből (39199–39807)

- **Pedálrámpa valós idejű órával, a szimulációs dt-től függetlenül:** [index.html:39236] `const now=performance.now(),pdt=Math.min((now-_pollT)/1000,.05);_pollT=now;`
- **Mindhárom eszközprofil definiálva, de csak a `digital` van bekötve:** [index.html:39252] `const _prof=APEX_INPUT_PROFILES.digital;`
- **Kormány jelút 6 egymásra rakott fokozat:** arbitrázs [index.html:39460] `const _cand=[[input.padSteer,2,.12],[touch.steer,1,.05],[input.left-input.right,0,0]]` → holtzóna+expo [index.html:39474] `Math.pow((Math.abs(steerIn)-dz)/(1-dz),1.35); // finom közép, teljes végkitérés` → 80 ms aluláteresztő [index.html:39483] `(steerIn-(p._ref10Steer||0))*(1-Math.exp(-dt/.08));steerIn=p._ref10Steer;` → tapadásfüggő limit [index.html:39480] `const _baseLimit=THREE.MathUtils.clamp(over*capYaw*_circle/Math.max(yawPerSteer,1e-6),.06,1);` → rátakorlát [index.html:39488] `p.steer+=THREE.MathUtils.clamp(target-p.steer,-rate*dt,rate*dt);` → yaw-clamp + yaw-aluláteresztő [index.html:39540] `p._yawSm+=(_yawT-p._yawSm)*(1-Math.exp(-dt/(_REF10DRIVE&&_P0DRIVE?.055:_P0DRIVE?.045:.07)));`
- **Kinematikus mag:** [index.html:39544] `p.heading+=yawRate*dt;` és [index.html:39574] `p.vel.copy(nf).multiplyScalar(vf).addScaledVector(nr,vr);`
- **Oldalcsúszás = exponenciális lecsengés + szkriptelt injektálás:** [index.html:39554] `vr*=Math.exp(-gripRate*dt);`
- **Szimulációban Math.random és DOM/hang/részecske mellékhatás:** [index.html:39501] `for(let i=0;i<3;i++)flame.emit(p.pos.x-fwd.x*2.4+(Math.random()-.5)*.6,p.pos.y+.42`
- **Kapu-validátor fut, de a kör számolását és a futam végét nem védi:** [index.html:39646] `if(lapNow>p.lap&&p.progress>0){` és [index.html:39652] `if(p.lap>cfg.laps)finishRace();`
