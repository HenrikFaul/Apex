/* Az alagutak, galériák és esti szakaszok tükörképe akkora, mint a pálya égboltjáé. A three.js a tükörkép méretét beleírja minden felület
   árnyalójába: eltérő méretnél a szakasz elején, verseny közben fordult volna újra az összes. */
import * as THREE from "three";
let kicsi=()=>false;
export const tukorMeret=f=>{kicsi=f;};
export function tukorkep(renderer,scene,szoras){
  const p=new THREE.PMREMGenerator(renderer),be=p._setSize;if(kicsi())p._setSize=function(){be.call(this,128);};
  const t=p.fromScene(scene,szoras).texture;p.dispose();return t;
}
