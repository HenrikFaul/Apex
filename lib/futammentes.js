/* Futammentés: a verseny teljes állása (minden autó helye, sebessége, köre, gumija, sérülése, ideje) elmenthető és később onnan folytatható.
   Tárolás: localStorage "apex-futam": {v, auto: a futó verseny önműködő mentése, l: kézi mentések}. A fut azonosító egy futamhoz tartozik. */
const KULCS="apex-futam",V=1,MAX=10;
const KIHAGY=new Set(["visual","spec","name","isPlayer","color"]);
let menthet=true;
const ures=()=>({v:V,auto:null,l:[]});
function be(){try{const a=JSON.parse(localStorage.getItem(KULCS)||"null");return a&&a.v===V&&Array.isArray(a.l)?a:ures();}catch(e){console.warn("APEX: a mentett verseny nem olvasható:",e.message);return ures();}}
function ki(a){if(!menthet)return false;try{localStorage.setItem(KULCS,JSON.stringify(a));return true;}catch(e){console.warn("APEX: a verseny nem menthető:",e.message);return false;}}
/* az aláhúzással kezdődő összetett mezők képkockánként újraszámolt munkaadatok, azokat a játék magától felépíti */
/* ---------- egy autó állapota: számok, szövegek, vektorok, sorozatok; a látvány és a másik autóra mutató hivatkozás kimarad ---------- */
const szam=v=>Number.isFinite(v)?Math.round(v*1e5)/1e5:undefined;
function csomag(v,m=0){
  if(v===null||typeof v==="boolean"||typeof v==="string")return v;if(typeof v==="number")return szam(v);if(typeof v!=="object"||m>4)return undefined;
  if(v.isVector3)return{$v:[szam(v.x),szam(v.y),szam(v.z)]};if(v.isObject3D||v.visual||v.isMaterial)return undefined;
  if(ArrayBuffer.isView(v))return{$t:Array.from(v,szam)};if(Array.isArray(v))return v.length>6000?undefined:v.map(q=>{const c=csomag(q,m+1);return c===undefined?null:c;});
  if(Object.getPrototypeOf(v)!==Object.prototype)return undefined;const o={};for(const k in v){const c=csomag(v[k],m+1);if(c!==undefined)o[k]=c;}return o;}
export function auto(a){const o={};for(const k in a){if(KIHAGY.has(k)||k[0]==="_"&&k!=="_gate"&&a[k]&&typeof a[k]==="object")continue;const c=csomag(a[k]);if(c!==undefined)o[k]=c;}return o;}
function bont(c,regi){if(c===null||typeof c!=="object")return c;if(c.$v){if(regi&&regi.isVector3)return regi.set(...c.$v);return undefined;}
  if(c.$t){if(regi&&ArrayBuffer.isView(regi)&&regi.length===c.$t.length){regi.set(c.$t);return regi;}return undefined;}
  if(Array.isArray(c))return c.map((q,i)=>bont(q,Array.isArray(regi)?regi[i]:undefined));const o={};for(const k in c){const q=bont(c[k],regi&&regi[k]);if(q!==undefined)o[k]=q;}return o;}
export function autoVissza(a,c){for(const k in c){if(KIHAGY.has(k))continue;const q=bont(c[k],a[k]);if(q!==undefined)a[k]=q;}}
/* ---------- mentések ---------- */
export const ujFut=()=>Date.now().toString(36)+Math.floor(performance.now()).toString(36);
/* az önműködő mentés másik futamé: megőrizzük a listában, hogy az összeomlott vagy bezárt verseny se vesszen el */
function auto2lista(a,fut){if(a.auto&&a.auto.fut!==fut){if(!a.l.some(q=>q.fut===a.auto.fut))a.l.unshift(a.auto);a.auto=null;a.l.length=Math.min(a.l.length,MAX);}return a;}
export const ment=s=>{const a=auto2lista(be(),s.fut);a.auto=null;a.l=[s,...a.l.filter(q=>q.fut!==s.fut)].slice(0,MAX);return ki(a);};
export const autoMent=s=>{const a=auto2lista(be(),s.fut);a.auto=s;return ki(a);};
/* kilépés mentés nélkül: a kézi mentés megmarad; célba érés: a futam minden mentése törlődik */
export const eldob=fut=>{const a=be();if(a.auto&&a.auto.fut===fut){a.auto=null;ki(a);}};
export const torol=fut=>{const a=be();if(a.auto&&a.auto.fut===fut)a.auto=null;a.l=a.l.filter(q=>q.fut!==fut);ki(a);};
/* a legfrissebb elöl; ugyanannak a futamnak az újabb állása számít */
export function lista(){const a=be(),l=a.l.slice();if(a.auto){const i=l.findIndex(q=>q.fut===a.auto.fut);if(i<0)l.push(a.auto);else if(a.auto.ido>l[i].ido)l[i]=a.auto;}return l.sort((x,y)=>y.ido-x.ido);}
