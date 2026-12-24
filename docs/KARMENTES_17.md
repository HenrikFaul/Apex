# Kármentés 17 – Garda: fény, olajfák, falvak, növényzet

## Fény és színek
- `lib/looks.js` `garda`: `sky-late` ég kékebb színszorzóval, magasabb és semlegesebb nap, kékes pára.
- `lib/garda-kozos.js`: szürkébb, világosabb mészkő és rakott kő, zöldebb lejtő, bokros foltok, kibukkanó sziklák. `lib/garda.js`: mélyebb türkiz tó, sűrűbb és bordázott túlparti hegyek.

## Modellek
- `scripts/props/olajfa.py` → `g_olajfa.glb` (2582 háromszög) és `g_olajfa_lod1.glb` (72 háromszög, három nézetből renderelt kép). A levélkép és a kéreg rajzolt, külső forrás nincs.
- `scripts/props/garda_modellek.py`: `villa_d`, `villa_e` és távoli változatuk.
- A vakolat színét a `lib/garda-disz.js` `vakolat` árnyalója cseréli házanként; a kő, a zsalu és a tető marad.

## Táj (`lib/garda-disz.js`)
- Repkény: a sziklafal alakját követő lapok, 160 méterenként összevonva. Bozót és fűcsomó az út mentén, bozót a szurdok fölött. Olajfasorok Pieve és a célszakasz között. Szörfösök, sárkányok a galériák előtt.

## Ellenőrzés
- 34 pálya hiba nélkül betölt; két kör Melbourne, Monza, Szingapúr falütközés nélkül; mindkét Garda-változaton teljes mezőny körbeért, a köridők nem változtak; négy verseny egymás után hiányzó kép nélkül; internet nélküli indulás; telefonos elrendezés.
- Nincs kipróbálva: valódi telefon és folyamatosság valódi videokártyán.
