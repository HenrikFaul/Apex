/* A játék neve EGY helyen. Névváltoztatáskor csak ezt a táblát kell átírni, utána: node scripts/marka.mjs
   (ez frissíti azokat a fájlokat, amelyeket a böngésző a program előtt olvas: index.html fejléce, manifest.webmanifest, README címe).
   Minden felirat, reklámtábla, neon, molinó és menü innen veszi a nevet; képbe égetett név nincs (lásd lib/marka-rajz.js). */
export const MARKA={
  nev:"ROSSA",                             // logó, feliratok, versenynevek
  csapat:"ROSSA RACING",                   // reklámtáblák hosszabb változata
  ceg:"RossaRacing",                       // a kiadó neve
  alcim:"Realistic World Car Tour",        // a név alatti sor
  leiras:"Valósághű autóverseny a világ valódi útjain és pályáin, telefonra, tabletre és számítógépre",
  web:"www.rossaracing.com"
};
export const markaCim=()=>MARKA.nev+" — "+MARKA.alcim;
/* logó: az utolsó betű piros, ahogy a menüben és a versenykijelzőn */
export const markaLogo=()=>MARKA.nev.slice(0,-1)+"<b>"+MARKA.nev.slice(-1)+"</b>";
