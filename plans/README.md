# APEX Motorsport – audit és tervek

**Itt kezdd:** a fejlesztés 2026-12-23-tól Unreal Engine 5.9-ben folyik, a tulaj windowsos gépén, új könyvtárban (`F:\ApexUnreal`). A belépési pont az [`ue5/START/CLAUDE.md`](ue5/START/CLAUDE.md).

## Indítás a windowsos gépen

1. Hozd létre az `F:\ApexUnreal` mappát, és indíts benne egy Claude-munkamenetet: a Claude Desktop alkalmazásból, vagy PowerShellben, ebben a mappában a `claude remote-control` paranccsal (ez a telefonos Claude Code alkalmazásban is megjelenik).
2. Másold be ezt az üzenetet:

   > Ebben az üres mappában (`F:\ApexUnreal`) új Unreal Engine 5.9 projektet kezdünk. Klónozd a https://github.com/HenrikFaul/Apex repót a `RegiForras` almappába. Az `origin/claude/apex-audit-sprint-plans` ágról olvasd el a `plans/ue5/START/CLAUDE.md` fájlt: ez a fő vezérlőfájl. Hajtsd végre a 4. pontját (Az első nap), az elejétől. A régi projekthez ne nyúlj.

3. A referenciaképek csomagját bontsd ki az `F:\ApexUnreal\Referencia` mappába. A képek nem kerülnek a repóba, mert az nyilvános.

## Tartalom

Ez a könyvtár csak terveket és kiinduló adatot tartalmaz; a játék kódját ez az ág nem módosítja. Auditált commit: `901104b`.

| Fájl vagy könyvtár | Tartalom | Állapot |
|---|---|---|
| [`ue5/START/CLAUDE.md`](ue5/START/CLAUDE.md) | az új Unreal-projekt fő vezérlőfájlja: követelmény, munkamenet, első nap, sorrend | kész |
| [`ue5/START/KEPI_MERCE.md`](ue5/START/KEPI_MERCE.md) és `ue5/START/jelenetek/` | a tulaj képeinek teljes tárgyjegyzéke, minőségi előírás, U07–U16 sprint | kész |
| `ue5/START/adat/harbor-night/` | saját tervezésű kikötői pálya adatai, AI-futammal igazolva | kész |
| `ue5/U01…U06_*.md` | az Unreal-sáv alapsprintjei | kész |
| `KOZOS_ALAP.md` | kötelező döntések, azonosítók, kapuk, tiltólista | kész |
| `SPRINT_TERKEP.md` | sprintek, sorrend, függőségek | kész |
| `00_AUDIT_KODMINOSEG.md`, `audit/` | a webes játék kódauditja, a hibák gyökérokai | kész |
| `01_AUDIT_FUTASIDEJU.md` | futásidejű mérések | nem készült el; csak az indulási idő mérése futott le |
| `02_NULLA_REGRESSZIO_ES_QA_KAPUK.md` | minőségi kapuk és bizonyíték-szabályok | kész |
| `03_UJRAHASZNOSITASI_LELTAR.md` | mi vehető át a régi játékból | kész |
| `04_CEL_ARCHITEKTURA.md` | célarchitektúra | kész |
| `web/W01…W20_*.md` | a webes újraírás sprintjei | kész; a W01–W12 második ellenőrzése lezárult, a W13–W20-é nem |
