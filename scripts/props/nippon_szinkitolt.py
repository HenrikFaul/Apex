"""Grand Prix Nippon — a modellek sütött képein a szigetek közti fekete hátteret a szomszéd színekkel tölti ki, hogy távolról (kisebb képszinteken) ne sötétedjenek be.
Használat: python nippon_szinkitolt.py <glb> [<glb> …]  (helyben ír; ismételt futtatás nem változtat a látható részeken)"""
import sys, io, json, struct
import numpy as np
from PIL import Image
def kitolt(a,m): # húz-tol piramis: súlyozott kicsinyítés, majd visszatöltés
    if min(a.shape[:2])<=1:return a
    h,w=a.shape[:2];A=(a*m[...,None])[:h//2*2,:w//2*2].reshape(h//2,2,w//2,2,3).sum((1,3));M=m[:h//2*2,:w//2*2].reshape(h//2,2,w//2,2).sum((1,3));k=np.where(M[...,None]>0,A/np.maximum(M,1e-6)[...,None],0);k=kitolt(k,(M>0).astype(np.float32))
    n=np.repeat(np.repeat(k,2,0),2,1)[:h,:w];return a*m[...,None]+n*(1-m[...,None])
for f in sys.argv[1:]:
    b=open(f,"rb").read();n=struct.unpack("<I",b[12:16])[0];j=json.loads(b[20:20+n]);bin_=b[28+n:];R=[bin_[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]] for v in j["bufferViews"]];ki=0
    for im in j.get("images",[]):
        i=im["bufferView"];p=Image.open(io.BytesIO(R[i]));a=np.asarray(p.convert("RGB")).astype(np.float32);m=(a.max(2)>9).astype(np.float32)
        if m.mean()>.97 or m.mean()==0:continue
        q=io.BytesIO();Image.fromarray(np.clip(kitolt(a,m),0,255).astype(np.uint8)).save(q,"WEBP",quality=88,method=5);R[i]=q.getvalue();ki+=1
    o=0;B=b""
    for v,r in zip(j["bufferViews"],R):v["byteOffset"]=o;v["byteLength"]=len(r);r+=b"\0"*(-len(r)%4);B+=r;o+=len(r)
    j["buffers"][0]["byteLength"]=len(B);J=json.dumps(j,separators=(",",":")).encode();J+=b" "*(-len(J)%4);open(f,"wb").write(struct.pack("<4sIIII",b"glTF",2,28+len(J)+len(B),len(J),0x4E4F534A)+J+struct.pack("<II",len(B),0x004E4942)+B);print(f.split("/")[-1],ki,"kép",len(b)//1024,"->",(28+len(J)+len(B))//1024,"KB")
