# Fiók, többjátékos mód, fizetés

Mindhárom rész elkészült alapnak, és **ki van kapcsolva**. Amíg a kapcsolók állnak, a játékban semmi nem látszik belőlük, és a játék semmilyen szervert nem hív.

A kapcsolók helye: `lib/kapcsolok.js`

| Kapcsoló | Érték | Mit jelent |
|---|---|---|
| `fiok` | `"ki"` | nincs fiók (most ez él) |
| | `"valaszthato"` | be lehet lépni, de nem kell |
| | `"kotelezo"` | versenyt csak belépve lehet indítani |
| `tobbjatekos` | `true` / `false` | közös verseny szobakóddal (fiók kell hozzá) |
| `fizetes` | `true` / `false` | valódi vásárlás a Boltban (fiók kell hozzá) |

## Mit tud most?

**Fiók.** Regisztráció, belépés, elfelejtett jelszó, jelszócsere, adatok letöltése, fiók törlése. A karrier, a félbehagyott versenyek és a beállítások a fiókkal együtt mennek másik gépre. Ha két gépen is nőtt a karrier, a játék megkérdezi, melyikkel folytatod, és a másikról helyi másolatot hagy.

**Többjátékos.** Valaki szobát nyit, és elküldi a hatjegyű kódot. Legfeljebb nyolcan versenyeznek, a mező többi helyén gépi ellenfelek vannak. Mindenki egyszerre rajtol, a gépek közvetlenül egymással beszélnek. Ha valaki kiszáll, az autóját a gép viszi tovább.

**Fizetés.** Stripe vagy Paddle, a szolgáltató saját fizetőoldalán. Kártyaadat nem jut el a játékhoz. Egy termék van bekötve: a támogatói csomag (arany-fekete festés és TÁMOGATÓ felirat). Erőt nem lehet venni. Visszatérítéskor a csomag magától megszűnik.

## Mi kell a bekapcsoláshoz?

### Tulajdonosi döntések

1. **Szerver.** Külön Supabase projekt kell a játéknak. Ez a meglévő előfizetéstől függően havi díjas lehet, ezért csak külön jóváhagyással jön létre.
2. **Adatkezelési tájékoztató és feltételek.** Regisztráció előtt kötelező. A címüket a `JOGI` sorba kell írni. Jogász nézze át, a gyerekek regisztrációját is.
3. **Levélküldés.** A megerősítő és a jelszólevelekhez saját levelezőszolgáltató kell a rossaracing.com címről.
4. **Fizetési fiók.** Cég vagy vállalkozás nevére. Ha a Stripe „Managed Payments” vagy a Paddle a hivatalos eladó, ők intézik az áfát és a vevői számlát. A bevétel könyvelése a cégé marad.
5. **Ár.** A szolgáltatónál kell beállítani, és ugyanazt az `ARAK` sorba írni.
6. **Autók és nevek.** Fizetős játékban csak a három saját autó maradhat, mert több modell licence tiltja a pénzkeresést. A garázst a fizetés kapcsolója magától szűkíti. Az ellenfelek autóit és a pályaneveket külön át kell nézni (`docs/BEVETEL.md`).

### Technikai lépések

1. Supabase projekt létrehozása, majd `supabase db push` (táblák és szabályok) és `supabase functions deploy`.
2. A projekt címe és a **nyilvános** (`sb_publishable_…`) kulcsa a `SZERVER` sorba. Titkos kulcs a repóba soha nem kerülhet.
3. Az Auth beállításainál: a játék címe, levélküldő, robot elleni védelem (CAPTCHA), aszimmetrikus JWT-kulcs.
4. A Realtime beállításainál a nyilvános csatornák tiltása.
5. Fizetéshez a szerverfüggvények titkai (a Supabase felületén):
   - `FIZETES_SZOLGALTATO`: `stripe` vagy `paddle`
   - Stripe: `STRIPE_KULCS`, `STRIPE_JELZESTITOK`, `STRIPE_AR_TAMOGATO`, és ha a Stripe a hivatalos eladó: `STRIPE_KEZELT=1`, szükség esetén `STRIPE_VERZIO`
   - Paddle: `PADDLE_KULCS`, `PADDLE_JELZESTITOK`, `PADDLE_AR_TAMOGATO`, `PADDLE_OLDAL` (a Paddle fizetőoldalának címe)
   - A szolgáltatónál a jelzések címe: `…/functions/v1/fizetes-jelzes`. Stripe események: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`. Paddle: `transaction.completed`, `adjustment.created`, `adjustment.updated`.
6. Próbavásárlás a szolgáltató tesztmódjában, csak utána az éles kulcsok.
7. A `lib/kapcsolok.js` átállítása, próbakiadás, majd külön jóváhagyással élesítés.

## Mi nincs még kipróbálva?

- Igazi Supabase projekten semmi. A próbák helyi adatbázissal és utánzott szerverrel futottak.
- Igazi Stripe- vagy Paddle-fiókkal semmi. A Managed Payments és a Paddle fizetőoldal pontos beállítását a szolgáltató tesztmódjában kell ellenőrizni.
- Két távoli hálózat között a közvetlen kapcsolat. Ha nem jön létre, a játék a szoba csatornáján megy tovább, ritkább frissítéssel. Sok játékosnál ehhez közvetítő (TURN) szerver kellhet, az is pénzbe kerül.
- Közvetlen kapcsolatnál a szobatársak gépe látja egymás hálózati címét. Ezt a tájékoztatóba bele kell írni.
- Ranglista nincs. A verseny a játékosok gépein fut, ezért az eredmény átírható; díjazott versenyhez szerveroldali ellenőrzés kellene.

## Próbák

- Adatbázis: üres PostgreSQL-en `supabase/proba/csonk.sql`, a migráció, majd `supabase/proba/proba.sql`.
- Fizetés: `node supabase/proba/fizetes.mjs`
