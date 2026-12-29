/* Kapcsolat a Supabase szerverrel. A könyvtár (lib/kulso/supabase.js, MIT) csak akkor töltődik le, ha a fiók be van kapcsolva. */
import {BE,SZERVER} from "./kapcsolok.js";
let igeret=null;
export const van=()=>BE.fiok!=="ki"&&!!SZERVER.url&&!!SZERVER.kulcs;
export function szerver(){
  if(!van())return Promise.reject(new Error("A szerver nincs bekapcsolva"));
  return igeret||(igeret=new Promise((jo,rossz)=>{const s=document.createElement("script");s.src=new URL("lib/kulso/supabase.js",document.baseURI).href;
    s.onload=()=>jo(globalThis.supabase.createClient(SZERVER.url,SZERVER.kulcs,{auth:{flowType:"pkce",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true,storageKey:"rossa-belepes"}}));
    s.onerror=()=>{igeret=null;s.remove();rossz(new Error("A szerver könyvtára nem tölthető be"));};document.head.append(s);}));
}
