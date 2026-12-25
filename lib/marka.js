/* A játék neve EGY helyen. Névváltoztatáskor csak ezt a táblát kell átírni, utána: node scripts/marka.mjs
   (ez frissíti azokat a fájlokat, amelyeket a böngésző a program előtt olvas: index.html fejléce, manifest.webmanifest, README címe).
   Minden felirat, reklámtábla, neon, molinó és menü innen veszi a nevet; képbe égetett név nincs (lásd lib/marka-rajz.js). */
export const MARKA={
  nev:"ROSSA",                             // rövid név: feliratok, versenynevek
  csapat:"ROSSA RACING",                   // a játék teljes neve; a logó képe: assets/team/rossa-logo.webp, a jel: rossa-jel.webp
  ceg:"RossaRacing",                       // a kiadó neve
  alcim:"Realistic World Car Tour",        // a név alatti sor
  leiras:"Valósághű autóverseny a világ valódi útjain és pályáin, telefonra, tabletre és számítógépre",
  web:"www.rossaracing.com"
};
export const markaCim=()=>MARKA.csapat+" — "+MARKA.alcim;
export const ritkit=s=>[...s].join(" "); /* ritkított név a táblákra */
/* szöveges név: az utolsó betű piros, ahogy a versenykijelzőn */
export const markaLogo=()=>MARKA.nev.slice(0,-1)+"<b>"+MARKA.nev.slice(-1)+"</b>";
