/* A mért versenypályák saját látványosságai pályánként. Két fájlban, hogy két szál egymás mellett dolgozhasson rajtuk:
   valos-europa.js: erdei, hegyi, európai pályák és Suzuka, Daytona · valos-vilag.js: városi, tengerparti, sivatagi, amerikai és ázsiai pályák.
   Bejegyzés: "pálya-id":{modellek:["assets/props/uj neve", ...] vagy kis=>[...], epit:async C=>{...}}
   C: a lib/rio.js-ben is használt környezet (G, samples, sides, sampleAt, sideSpot, modelMesh, putCells, propMesh, treeInst, anims, low, el, szunet …), és
   id, zonak (a foglalt helyek listája: {x,z,r}; fa, ház, lelátó nem kerül rá), talaj(x,z) magasság, tav(x,z) -> [távolság az úttól, útmagasság], ejjel, idojaras, local, kozep. */
import {EUROPA} from "./valos-europa.js";
import {VILAG,nyitottKep} from "./valos-vilag.js";
export {nyitottKep};
const D={...EUROPA,...VILAG};
export const diszModellek=(id,kis)=>{const m=D[id]&&D[id].modellek;return m?typeof m==="function"?m(kis):m:[];};
export async function diszEpit(id,C){const d=D[id];if(d&&d.epit)await d.epit(C);}
