# APEX Motorsport — audit és sprintterv

> **Állapot: készülőben.** Ez a könyvtár kizárólag tervdokumentumokat tartalmaz. A játék kódját (`index.html`, `lib/`, `ue5/`, `godot/`, `android/`) ez az ág nem módosítja.
>
> Auditált commit: `901104b` (`main`, 2026-12-22).

## Mi lesz itt

| Fájl / könyvtár | Tartalom | Állapot |
|---|---|---|
| `00_AUDIT_KODMINOSEG.md` | Összevont kódaudit: mérőszámok, megállapítások, a panaszok gyökérokai | készül |
| `audit/A01…A16_*.md` | Részletes zónajelentések `fájl:sor` bizonyítékkal | készül |
| `01_AUDIT_FUTASIDEJU.md` | Képernyős / futásidejű mérések (a kódaudit után) | később |
| `02_NULLA_REGRESSZIO_ES_QA_KAPUK.md` | Globális minőségi kapuk, bizonyíték-formátum, nulla-regresszió protokoll | később |
| `03_UJRAHASZNOSITASI_LELTAR.md` | Mit viszünk át a meglévő munkából (adat, konstans, terv, asset) | később |
| `04_CEL_ARCHITEKTURA.md` | A web újraírás és a UE5 ág célarchitektúrája, közös konvenciók | később |
| `web/W01…W20_*.md` | 20 web sprint (fejlesztői promptok, tesztek, QA-kapuk) | később |
| `ue5/U01…U06_*.md` | 6 UE5 sprint | később |

## Alapdöntések

- **Platform:** web és UE5 párhuzamosan.
- **Architektúra:** tiszta újraírás külön gyökérkönyvtárban; a jelenlegi `index.html` érintetlen referencia marad, amíg az új változat ki nem váltja.
- **Célhardver:** desktop 60 FPS (1080p, dedikált GPU), mobil 30 FPS.
- **Sorrend:** előbb kód és kódminőség, a képernyős tesztelés csak utána.
