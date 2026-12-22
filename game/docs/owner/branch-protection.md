# Ágvédelem beállítása (tulajdonosi lépés, W01-G1)

Állapot: **HOLD** — a CI-folyamat kész (`.github/workflows/game-ci.yml` a repo
gyökerében), de a kötelező ellenőrzések beállítása és az első PR-futás
tulajdonosi lépés. Amíg ez nincs meg, a W01-G1 kapu nem PASS.

## Beállítás a GitHub felületén

Repo → Settings → Branches → Add branch protection rule, ág: `main`.

- [ ] Require a pull request before merging
- [ ] Require status checks to pass before merging, kötelező ellenőrzések:
      `static`, `test`, `build`, `e2e`, `legacy-untouched`
- [ ] Require branches to be up to date before merging
- [ ] Do not allow force pushes (kényszerített push tiltva)

## Bizonyíték

1. Nyiss egy próba-PR-t, amely csak `game/**` fájlt érint: mind a hat feladat
   (`static`, `test`, `build`, `e2e`, `legacy-untouched`, `evidence`) lefut.
2. Nyiss egy próba-ágat, amely szándékosan az `index.html`-t érinti: a
   `legacy-untouched` feladatnak el kell buknia.
3. Készíts képernyőképet az ágvédelmi beállításról és a két PR-futásról, és
   tedd őket a `game/evidence/W01/W01-G1/` könyvtárba. Ezután a kapu
   bizonyítéka frissíthető PASS-ra:

   ```
   cd game && npm run gate -- W01-G1
   ```

   (A futtató tulajdonosi kaput gépi futásból nem PASS-ol; a státuszt a
   bizonyítékok alapján a sprint zárásakor kell átállítani.)
