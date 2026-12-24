/* A torony emblémáján a két szó (HENRIS + LABS) egybe kerül, a betűk képe tiszta #FF0000.
   Használat: node emblema_nev.mjs <be.glb> <ki.glb> <python (PIL)>   (kell: @gltf-transform/core, extensions, functions, meshoptimizer) */
import {NodeIO} from "@gltf-transform/core";import {ALL_EXTENSIONS} from "@gltf-transform/extensions";import {dequantize,meshopt} from "@gltf-transform/functions";
import {MeshoptDecoder,MeshoptEncoder} from "meshoptimizer";import {execFileSync} from "node:child_process";import fs from "node:fs";import os from "node:os";import path from "node:path";
const [be,ki,py]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.decoder":MeshoptDecoder,"meshopt.encoder":MeshoptEncoder}),D=await io.read(be);
const node=D.getRoot().listNodes().find(n=>n.getMesh()),M=node.getMesh().listPrimitives()[0],mat=M.getMaterial(),tt=mat.getBaseColorTextureInfo().getExtension("KHR_texture_transform");
const uvT=tt?{o:tt.getOffset(),s:tt.getScale()}:{o:[0,0],s:[1,1]};await D.transform(dequantize());
const P=M.getAttribute("POSITION"),I=M.getIndices().getArray(),U=M.getAttribute("TEXCOORD_0"),n=P.getCount(),W=node.getWorldMatrix(),v=[],w=Array.from({length:n},(_,i)=>{P.getElement(i,v);return[0,1,2].map(k=>W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]+W[12+k]);});
/* összefüggő darabok az azonos helyű pontok mentén */
const sz=Array.from({length:n},(_,i)=>i),gy=i=>{while(sz[i]!==i)i=sz[i]=sz[sz[i]];return i;},hely=new Map();w.forEach((p,i)=>{const k=p.map(q=>q.toFixed(2)).join();hely.has(k)?sz[gy(i)]=gy(hely.get(k)):hely.set(k,i);});
for(let t=0;t<I.length;t+=3){sz[gy(I[t+1])]=gy(I[t]);sz[gy(I[t+2])]=gy(I[t]);}
const y=w.map(p=>p[1]),y0=Math.min(...y),y1=Math.max(...y),hat=y0+(y1-y0)*.212,G=new Map();for(let i=0;i<n;i++){const k=gy(i),g=G.get(k)||{i:[],top:-1e9,a:1e9,b:-1e9};g.i.push(i);g.top=Math.max(g.top,y[i]);g.a=Math.min(g.a,w[i][2]);g.b=Math.max(g.b,w[i][2]);G.set(k,g);}
const B=[...G.values()].filter(g=>g.top<hat).sort((p,q)=>p.a-q.a),jel=[];for(const g of B){const l=jel.at(-1);if(l&&g.a<l.b-.02){l.b=Math.max(l.b,g.b);l.i.push(...g.i);}else jel.push({a:g.a,b:g.b,i:[...g.i]});}
const res=jel.slice(1).map((l,k)=>l.a-jel[k].b),nagy=Math.max(...res),h=res.indexOf(nagy),koz=[...res].sort((a,b)=>a-b)[res.length>>1],tol=(nagy-koz)/2;console.log("betűk:",jel.length,"hézagok:",res.map(r=>r.toFixed(2)).join(" "));
if(nagy>koz*2)jel.forEach((l,k)=>{for(const i of l.i){P.getElement(i,v);v[2]+=(k<=h?tol:-tol)/W[10];P.setElement(i,v);}});
const betu=new Set(jel.flatMap(l=>l.i)),haromszog=[];for(let t=0;t<I.length;t+=3)if(betu.has(I[t]))for(let k=0;k<3;k++){U.getElement(I[t+k],v);haromszog.push(v[0]*uvT.s[0]+uvT.o[0],v[1]*uvT.s[1]+uvT.o[1]);}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"embl-"));fs.writeFileSync(tmp+"/uv.json",JSON.stringify(haromszog));
for(const T of[mat.getBaseColorTexture(),mat.getEmissiveTexture()]){fs.writeFileSync(tmp+"/k.webp",T.getImage());execFileSync(py,["-I","-c",`
import json,sys
from PIL import Image,ImageDraw
i=Image.open(sys.argv[1]+"/k.webp").convert("RGB");d=ImageDraw.Draw(i);u=json.load(open(sys.argv[1]+"/uv.json"));W,H=i.size
for k in range(0,len(u),6):
    p=[(u[k+j]*W,u[k+j+1]*H) for j in(0,2,4)];d.polygon(p,fill=(255,0,0));d.line(p+[p[0]],fill=(255,0,0),width=3)
i.save(sys.argv[1]+"/k.webp",quality=80,method=6)`,tmp]);T.setImage(new Uint8Array(fs.readFileSync(tmp+"/k.webp")));}
fs.rmSync(tmp,{recursive:true});await D.transform(meshopt({encoder:MeshoptEncoder,level:"medium"}));await io.write(ki,D);console.log(ki,Math.round(fs.statSync(ki).size/1024)+" KB");
