# Előnézeti telepítés (tulajdonosi lépés, W01-G4)

Állapot: **HOLD** — a `game/vercel.json` kész (gyorsítótár-fejlécekkel), de a
külön Vercel-projekt létrehozása tulajdonosi lépés. Az éles `apex-alpha`
projekt érintetlen marad.

## Beállítás

1. Vercel → Add New Project → importáld a repót.
2. Root Directory: `game`
3. Build Command: `npm ci && npm run build`
4. Output Directory: `dist`
5. Git-kapcsolat bekapcsolva: minden PR előnézeti címet kap.

A fejléceket a `game/vercel.json` adja: a hash-elt nevű fájlokra
`Cache-Control: public, max-age=31536000, immutable`, az `index.html`-re és a
`build.json`-ra `no-cache`.

## Bizonyíték

1. Nyiss egy PR-t, nyisd meg az előnézeti címet.
2. Ellenőrizd: a lábléc build-azonosítója megegyezik a PR fejcommitjének
   első 7 karakterével és a commit dátumával (`<sha7>-<ÉÉÉÉHHNN>`).
3. Képernyőkép a `game/evidence/W01/W01-G4/` könyvtárba; ezután a kapu
   státusza PASS-ra állítható. Hibajelentés csak build-azonosítóval
   fogadható el.
