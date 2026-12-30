/* A játékos beállításai: ami a Beállítások és a Műhely képernyőn változik, és a legutóbb választott autó, a következő indításkor is úgy marad.
   Az időjárás, a körszám és a pálya szándékosan nincs köztük: azokat a pálya kiválasztása állítja. Tárolás: localStorage "apex-beallitas". */
const KULCS="apex-beallitas",$=i=>document.getElementById(i);
const VALASZTO=["sel-ai","sel-quality","sel-compound","sel-assist","sel-telefon"],CSUSZKA=["rng-wing","rng-brake","rng-spring","rng-camber","rng-steersens","rng-deadzone","rng-ffb"];
let B={},menthet=true;
function olvas(){try{const a=JSON.parse(localStorage.getItem(KULCS)||"{}");return a&&typeof a==="object"?a:{};}catch(e){console.warn("A beállítások nem olvashatók:",e.message);return{};}}
function ment(){if(!menthet)return;try{localStorage.setItem(KULCS,JSON.stringify(B));}catch(e){menthet=false;console.warn("A beállítások nem menthetők:",e.message);}}
/* Csak olyan értéket állít be, amit a mező ma is ismer. */
export function visszatolt(){B=olvas();
  for(const id of VALASZTO){const m=$(id),v=B[id];if(m&&typeof v==="string"&&[...m.options].some(o=>o.value===v))m.value=v;}
  for(const id of CSUSZKA){const m=$(id),v=B[id];if(m&&typeof v==="string"&&Number.isFinite(+v)){m.value=v;m.dispatchEvent(new Event("input"));}}
  return B;}
export function autotMent(kat,id){B.auto=[kat,id];ment();}
export function figyel(){addEventListener("input",e=>{const i=e.target&&e.target.id;if(!VALASZTO.includes(i)&&!CSUSZKA.includes(i)||B[i]===e.target.value)return;B[i]=e.target.value;ment();});}
