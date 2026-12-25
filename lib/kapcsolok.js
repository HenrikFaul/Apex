/* A szerveres funkciók főkapcsolói. Amíg minden áll, a játék semmilyen szervert nem hív, és a menüben sem látszik belőlük semmi.
   fiok:         "ki" | "valaszthato" (be lehet lépni, de nem kell) | "kotelezo" (verseny csak belépve indítható)
   tobbjatekos:  a többjátékos szobák (belépés kell hozzá, tehát a fiok sem lehet "ki")
   fizetes:      valódi pénzes vásárlás a boltban (ehhez is kell a fiók)
   A bekapcsolás lépései: docs/FIOK_TOBBJATEKOS_FIZETES.md */
export const BE={fiok:"ki",tobbjatekos:false,fizetes:false};
/* a Supabase projekt címe és a nyilvános ("publishable") kulcsa; titkos kulcs ide soha nem kerülhet */
export const SZERVER={url:"",kulcs:""};
/* a tájékoztató és a feltételek címe; éles regisztráció előtt kötelező kitölteni */
export const JOGI={adatkezeles:"",aszf:""};
