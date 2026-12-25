/* ROSSA RACING kezdőlap: nyitófilm, túrák, pályafal, időjárás- és autóváltó. */
import {PALYAK} from "./palyak.js";
import {BE} from "../lib/kapcsolok.js";
import {JELLEG} from "../lib/turak.js";
const $=id=>document.getElementById(id),km=v=>v.toLocaleString("hu-HU",{maximumFractionDigits:1})+" km",PALYA=Object.fromEntries(PALYAK.map(p=>[p[0],p]));

/* sima körvonal a pontokból */
function ut([,,,,zart,s]){
  const q=s.split(" ").map(Number),n=q.length/2,P=i=>{i=zart?(i+n)%n:Math.max(0,Math.min(n-1,i));return[q[i*2],q[i*2+1]];},r=v=>v.toFixed(1);let d="M"+P(0).join(" ");
  for(let i=0;i<n-(zart?0:1);i++){const[A,B,C,D]=[P(i-1),P(i),P(i+1),P(i+2)];d+="C"+[B[0]+(C[0]-A[0])/6,B[1]+(C[1]-A[1])/6,C[0]-(D[0]-B[0])/6,C[1]-(D[1]-B[1])/6,...C].map(r).join(" ");}
  return d+(zart?"Z":"");}
const rajz=p=>`<svg viewBox="0 0 400 400" aria-hidden="true"><path pathLength="1" d="${ut(p)}"/></svg>`;
const mozog=!matchMedia("(prefers-reduced-motion: reduce)").matches;
const huz=svg=>{if(mozog)svg.querySelector("path").animate([{strokeDasharray:"0 1"},{strokeDasharray:"1 0"}],{duration:900,easing:"cubic-bezier(.3,0,.2,1)"});};

/* bekapcsolt fióknál (lib/kapcsolok.js) a szöveg is igazodik */
if(BE.fiok!=="ki"){$("regisztracio").textContent=BE.fiok==="kotelezo"?"A böngésződben fut, ingyen. Telepíteni nem kell, csak egy fiókot létrehozni.":"A böngésződben fut, ingyen. Nem kell telepíteni, és fiók nélkül is játszhatsz.";$("mentes-hol").textContent="A mentésed a böngésződben van, belépve a fiókodban is.";}

/* fejléc */
new IntersectionObserver(([e])=>document.querySelector(".fej").classList.toggle("lent",!e.isIntersecting),{rootMargin:"-45% 0px 0px"}).observe($("eleje"));

/* nyitófilm: a feliratok a jelenetekhez igazodnak; adattakarékos módban és csökkentett mozgásnál csak a kép marad */
const HELYEK=["Fudzsi, Japán","Miami, éjszaka","Dolomitok, alkonyat","Copacabana, Rio","Budapest, Duna-part","Garda-tó"],film=$("film"),gomb=$("film-gomb"),takarek=!!(navigator.connection&&navigator.connection.saveData);
film.addEventListener("timeupdate",()=>{if(film.duration)$("film-hely").textContent=HELYEK[Math.min(HELYEK.length-1,Math.floor(film.currentTime/film.duration*HELYEK.length))];});
const allapot=()=>{gomb.textContent=film.paused?"Film indítása":"Film megállítása";};film.addEventListener("play",allapot);film.addEventListener("pause",allapot);
let kezzel=false;function indit(){if(!film.src)film.src=innerWidth<900?"kezdolap/film-kicsi.mp4":"kezdolap/film.mp4";return film.play();}
gomb.addEventListener("click",()=>{if(film.paused){kezzel=false;indit();}else{kezzel=true;film.pause();}});
addEventListener("load",()=>{gomb.hidden=false;allapot();if(mozog&&!takarek)indit().catch(e=>console.info("A film gombnyomásra indul:",e.message));});
new IntersectionObserver(([e])=>{if(!film.src||kezzel)return;if(e.isIntersecting)film.play().catch(h=>console.info(h.message));else film.pause();}).observe(film);

/* túrák */
const TURAK=[["rio","Rio de Janeiro","A Copacabana homokjától a tengerparti sziklaúton és az esőerdőn át a Krisztus-szobor alá.",1],["nippon","Fudzsi – Tokió","Cseresznyefák a vulkán alatt, őszi hegyi út, végül a kivilágított főváros."],
 ["dolomiti","Dolomitok","Hat hágó Cortina körül. Reggel indulsz, és alkonyatkor érsz célba."],["tatrak","Magas-Tátra","Zakopanétól Pribylináig egyetlen menetben, a teljes hegylánc mentén.",1],
 ["garda","Garda-tó","Sziklába vájt galériák a víz fölött, aztán fel a szurdokba, a Strada della Forrán.",1],["helvetia","Grindelwald – Luzern","Az Eiger lábától vízesések és tavak mellett az óvárosig."]];
$("tura-lista").innerHTML=TURAK.map(([id,nev,sz,nagy])=>`<article class="tura${nagy?" nagy":""}"><div class="tura-kep"><img src="kezdolap/tura-${id}.webp" width="1280" height="720" loading="lazy" alt="${nev}: képkocka a játékból">${rajz(PALYA[id])}</div><div class="tura-fej"><h3>${nev}</h3><b>${km(PALYA[id][3])}</b></div><p>${sz}</p><p class="jelleg">${JELLEG[id]}</p></article>`).join("");
const lat=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){lat.unobserve(e.target);huz(e.target);}},{threshold:.6});document.querySelectorAll(".tura svg").forEach(s=>lat.observe(s));

/* pályafal */
const racs=$("racs");racs.innerHTML=PALYAK.map(p=>`<button type="button" data-id="${p[0]}" aria-label="${p[1]}, ${p[2]}, ${km(p[3])}">${rajz(p)}</button>`).join("");
let most=null;function mutat(b,anim=true){if(!b||b===most)return;if(most)most.classList.remove("sel");most=b;b.classList.add("sel");const p=PALYA[b.dataset.id];$("k-hely").textContent=p[1];$("k-adat").textContent=p[2]+", "+km(p[3])+(JELLEG[p[0]]?". "+JELLEG[p[0]]:"");if(anim)huz(b.firstElementChild);}
for(const t of["pointerover","focusin","click"])racs.addEventListener(t,e=>mutat(e.target.closest("button")));mutat(racs.querySelector('[data-id="rio"]'),false);

/* váltók: nyilakkal is léptethetők */
function valto(hova,lista,valaszt){const h=$(hova);h.innerHTML=lista.map(([,n],i)=>`<button type="button" role="radio" aria-checked="${!i}" tabindex="${i?-1:0}">${n}</button>`).join("");const g=[...h.children];
  const v=(i,f)=>{g.forEach((b,j)=>{b.setAttribute("aria-checked",i===j);b.tabIndex=i===j?0:-1;});if(f)g[i].focus();valaszt(lista[i][0],lista[i][1]);};
  g.forEach((b,i)=>{b.onclick=()=>v(i);b.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();v((i+d+g.length)%g.length,true);}};});}
const IDOK=[["golden","Aranyóra"],["rain","Eső"],["night","Éjszaka"],["snow","Hóesés"]];
$("ido-kepek").innerHTML=IDOK.map(([id,n],i)=>`<img class="${i?"":"sel"}" data-id="${id}" src="kezdolap/ido-${id}.webp" width="1280" height="720" loading="lazy" alt="${i?"":"Hegyi út a Dolomitokban: "+n.toLowerCase()}">`).join("");
valto("ido-valto",IDOK,(id,n)=>{for(const k of $("ido-kepek").children){const s=k.dataset.id===id;k.classList.toggle("sel",s);k.alt=s?"Hegyi út a Dolomitokban: "+n.toLowerCase():"";}});
valto("auto-valto",[["veltra","VELTRA R"],["kupe","ALPENRING GT"],["rossa","ROSSA GT"]],(id,n)=>{const k=$("auto-kep");k.src="kezdolap/auto-"+id+".webp";k.alt=n+" a műhelyben";});
