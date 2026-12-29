# Szabályok minden munkaszálnak

Ezt minden új munkaszál olvassa el, mielőtt pályához, úthoz vagy díszlethez nyúl.

## 1. A valódi pálya valódi
**Ami valódi versenypálya vagy valódi út nevét viseli, annak a vonala a mért valóság, méterről méterre. Weben, Unrealben, Godotban, Androidon egyaránt.** A tulajdonos kifejezett kérése.
- Emlékezetből, ránézésre vagy a `tracks/tracks.json` `control_points` mezőjéből rajzolt vonal nem mehet ki: azok régi közelítések.
- A mért vonal: `tracks/valodi-vonalak.json` (méter, magassággal; Unrealhez ez kell), nyersen `scripts/props/valos_vonal.json`, a webnek `lib/valos-adat.js`.
- A vonalat nem nyújtjuk, nem forgatjuk, nem tükrözzük a díszlet kedvéért. A díszlet igazodik a vonalhoz, a valódi helyek a térképi helyükre kerülnek.
- Új valódi pályához előbb mért vonal kell. Ha nincs mért forrás, a pálya nem kaphat valódi nevet.
- Kész, ha a `node scripts/ellenor/palyavonal.mjs` és a `node scripts/kezdolap_palyak.mjs --ellenor` hiba nélkül lefut, és a rajz össze van vetve a valódi pálya térképével.
- Kivétel a tulajdonos döntésével (2026-12-25): a rövidített túrák (Dolomitok, Helvetia, Nippon) és a szakaszversenyek maradnak. A két Garda-pálya a tulajdonos kérésére (2026-12-29) átkerült a valódi út mért vonalára, a mérőkapu azt is nézi. A túrák jellegét a `lib/turak.js` írja ki a pálya kártyájára; új túra is oda kerüljön.
- Részletek: `docs/VALODI_PALYAK.md`.

## 2. Név és jogok
- A játék neve a `lib/marka.js` táblájából jön, sehová nem írjuk be kézzel. Valódi márka, csapat, versenyző neve vagy jele nem kerülhet a játékba.
- A tároló nyilvános: magánadat, vásárolt vagy tisztázatlan jogú modell, a tulajdonostól kapott mintakép nem kerülhet bele. Minden átvett anyag forrása az `ASSETS_LICENSES.md` fájlba kerül.

## 3. Kiadás
- A fő ágba olvasztani és élesíteni csak a tulajdonos saját, arra a csomagra adott igenjével lehet.
- A meglévő funkciók megmaradnak. Hibát javítunk, nem rejtünk el.
