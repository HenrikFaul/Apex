/* Képfokozatok: melyik gép mit bír. A rajt előtt, a betöltőképernyő mögött próbaképet mérünk, verseny közben csak visszaveszünk.
   A létra alja (REGI) pontosan a korábbi felbontás és élsimítás, ennél gyengébb képet emiatt senki nem kap.
   Tiszta számítás, a scripts/ellenor/kepfokozat.mjs ellenőrzi. */
export const REGI=3; // a létra alja
const kozep=(a,b,k)=>a+(b-a)*k;

/* Egy fokozat felbontása, mintaszáma, árnyéka. regi: a korábbi szabály szerinti képpontsűrűség. */
export function keret({mobil,dpr,w,h,regi,szint,minta}){
  const t=Math.max(1,w*h),s=Math.max(0,Math.min(REGI,szint));
  if(mobil){const cs=Math.max(regi,Math.min(dpr||1,2,Math.sqrt(1500000/t)));
    return{pr:s>=REGI?regi:kozep(regi,cs,[1,.62,.3][s]),minta:0,arnyek:s<2?1024:0,ragyogas:false};}
  const cs=Math.max(regi,Math.min(2,Math.max(dpr||1,1.25),Math.sqrt(3700000/t)));
  if(s>=REGI)return{pr:regi,minta:0,arnyek:0,ragyogas:false};
  return{pr:kozep(regi,cs,[1,.5,0][s]),minta:Math.min(4,minta||0),arnyek:s<2?2048:0,ragyogas:true};
}

export class Kepor{
  constructor({mobil,tar,kulcs="kep-szint"}){this.mobil=mobil;this.tar=tar;this.kulcs=kulcs;this.szint=REGI;this.alja=0;this.elozo=null;this.zar=false;
    const v=tar?+tar.getItem(kulcs):NaN;if(tar&&tar.getItem(kulcs)!==null&&v>=0&&v<=REGI)this.szint=Math.round(v);}
  ment(){if(this.tar)this.tar.setItem(this.kulcs,String(this.szint));}
  /* a játékos kérésére (Beállítások: Hűvösebb telefon) csak a létra alja jöhet: kevesebb képpont, kevesebb meleg */
  huvos(be){if(be){this.alja=REGI;this.kert=true;}else if(this.kert){this.alja=0;this.kert=false;}}
  /* mer(szint): egy kész kép ideje ezredmásodpercben. A legszebb fokozatot adja, amelyik belefér az időbe. */
  proba(mer){
    const hat=this.mobil?19:10.5,also=mer(REGI);this.zar=false;this.elozo=null;let jo=REGI;
    if(also<=60)for(let s=this.alja;s<REGI;s++){const m=mer(s);
      if(m<=hat||m<=also*1.12){jo=s;break;} // ha a processzor a szűk keresztmetszet, a szebb kép nem kerül semmibe
      if(also>hat)break;}
    this.szint=jo;this.ment();return jo;}
  /* Verseny közben: igaz, ha fokozatot váltott. fps: az elmúlt ablak átlaga, cel: ez alatt lép. */
  figyel(fps,cel){
    if(this.zar)return false;
    if(this.elozo&&this.szint>=REGI){ // végig visszavettünk: segített-e egyáltalán?
      const e=this.elozo;this.elozo=null;if(fps<e.fps*1.08){this.szint=e.szint;this.zar=true;this.ment();return true;}
      this.alja=Math.min(REGI,e.szint+1);return false;}
    if(this.szint>=REGI||fps>=cel)return false;
    if(!this.elozo)this.elozo={szint:this.szint,fps};
    this.szint=Math.min(REGI,this.szint+(fps<cel*.65?2:1));this.ment();return true;}
}
