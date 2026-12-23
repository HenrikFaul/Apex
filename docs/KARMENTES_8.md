# Kármentés 8 – saját versenymezőny, szálloda, kikötő

| Elem | Hely |
|---|---|
| Ellenfelek készlete, csapatfestések, rajtszámok | `lib/mezony.js` (`CSAPAT` lista); melyik futamon: `aiCategory()` az `index.html`-ben |
| A festés vetítése az autóra | `lib/livery.js` `teamPaint()`; a mi csapatunk festhető anyagai: `lib/livery-cars.js` |
| Közeli részletes ellenfél | `carLodCfg()`: a két legközelebbi, 26 m-en belül |
| Háromtornyos szálloda, fénycsóvák | `lib/latvany.js`, helye `SZALLO` |
| Kilátás a kikötőre | `SEA_VIEW`, a `buildStreet()` is figyeli |
| Rajtkapu, betonfal | `trackModels()`, `buildSajat()` |

## Ismert hiányok
- A sebességet valódi videokártyán még nem mértük.
- A valódi márkanevű régi autók a garázsban továbbra is választhatók; ellenfélként csak az F1- és a NASCAR-futamon indulnak ilyenek.
