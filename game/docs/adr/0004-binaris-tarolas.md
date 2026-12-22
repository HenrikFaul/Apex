# ADR-0004 — Binaris asset-tarolas: Git LFS vs tartalom-cimzett objektumtar

- Statusz: **javasolt / HOLD** — tulaj-dontesre var (koltseg + fiok); a zarolasi
  fajl (`assets.lock.json`) es az `assets:pull` ellenorzes tarolofuggetlen,
  igy a dontes nem blokkolja a pipeline-t (W04 4.8).
- Datum: 2026-12-22
- Sprint: W04
- Kapcsolodo: DEF-036, QG-BUILD-01, QG-LOAD-02, W04-G5

## Kontextus

A legacy modellek nincsenek a repoban (DEF-036), a build nem reprodukalhato.
W14-W16 tartalommal a futasideju binarisok merete nagysagrendileg:
indulo keszlet <= 20 MB/<= 8 MB (W04 4.7), de a teljes keszlet (autok LOD-lanccal,
palyak, HDRI-k, forrasfajlok kulon elotaggal) 10-200 GiB savba nohet.
Ket kulon igeny: (1) fejlesztoi/CI letoltes reprodukalhato buildhez,
(2) jatekos-kiszolgalas valtozhatatlan cache-fejlecekkel (W04 4.10).

Arak (2026-12-22-i lekerdezes, donteskor ujra ellenorizendo):

- GitHub Git LFS: Free/Pro 10 GiB tarolas + 10 GiB savszelesseg/honap ingyen;
  felette tarolas 0,07 USD/GiB-ho, letoltes 0,0875 USD/GiB, a repo tulajdonosa
  fizet minden letoltesert (CI is). Forras: https://docs.github.com/en/billing/concepts/product-billing/git-lfs
- Cloudflare R2 (objektumtar-pelda): 10 GB-ho ingyen; Standard 0,015 USD/GB-ho
  (2027-01-01-tol uj elofizetesekre 0,0185), egress ingyen, muveleti dijak
  (iras 4,50 / olvasas 0,36 USD/millio) ennel a forgalomnal elhanyagolhatok.
  Forras: https://developers.cloudflare.com/r2/pricing/

## Merlegeles (havi koltseg, USD)

| Forgatokonyv | Git LFS | Objektumtar (R2) |
|---|---:|---:|
| 10 GiB tarolt, 10 GiB letoltes/ho | 0 | 0 |
| 50 GiB tarolt, 200 GiB letoltes/ho (CI + fejlesztes) | (40*0,07)+(190*0,0875) = 19,43 | 40*0,015 = 0,60 |
| 200 GiB tarolt, 1000 GiB letoltes/ho | (190*0,07)+(990*0,0875) = 99,93 | 190*0,015 = 2,85 (3,52 az uj aron) |
| Jatekos-kiszolgalas 10 000 letoltes * 20 MB = 200 GB/ho | +~16,6 csak savszelesseg, CDN/cache-fejlec kontroll nelkul, hitelesitett LFS-vegpontrol | egress 0, CDN ele teheto, valtozhatatlan fejlecek |

Tovabbi szempontok: LFS-nel a klon/CI minden asset-verziot huzhat, a kvota
tullepes fizetesi mod nelkul blokkol; elonye, hogy nincs uj fiok/szolgaltato,
es `git lfs lock` van. Objektumtarnal uj fiok + fizetesi mod + feltolto
eszkoz (kulcs soha nem kerul repoba) kell, viszont a tartalom-cimzett
(hash-elt) kulcsok termeszetesen illeszkednek a manifest/lock modellhez,
es ugyanaz a tar szolgálja ki a jatekost is.

## Javaslat (dontes: tulaj)

**Tartalom-cimzett objektumtar egress-dij nelkuli szolgaltatonal (R2-osztaly)**,
a W04 4.8 alapertelmezese szerint; a repoban csak `assets.lock.json` (sha256,
meret, url), forrasfajlok kulon elotaggal (`sources/`), futasideju binarisok
`assets/<sha256>` kulcs alatt. Git LFS csak akkor, ha a tulaj nem akar uj
fiokot es a keszlet tartosan 10 GiB alatt marad, a jatekos-kiszolgalas pedig
kulon megoldott — a lock/pull valtozatlanul mukodik mindket esetben.

Nyitott tulaj-pontok: szolgaltato es fiok, fizetesi mod/koltsegkeret,
nyilvanos vs alairt URL, sajat domain/CDN. Ezek nelkul: **HOLD**,
`assets.lock.json` storage.status=HOLD, url=null; feltolto eszkoz NOT RUN.

## Kovetkezmenyek

- Pozitiv: reprodukalhato build (`assets:pull` + hash-ellenorzes mar mukodik
  helyi/file:// es https url-re), jatekos-kiszolgalas ugyanonnan.
- Negativ / koltseg: uj szolgaltatoi fiok es kulcskezeles a tulajnal.
- Kapuk: QG-BUILD-01 az `assets:pull` lepessel bovul; W04-G5 (tiszta klonbol
  pull+build ketszer azonos) a dontes es feltoltes utan merheto — addig NOT RUN.

## Bizonyitek

evidence/W04/gate/result.json; `npm run assets:pull` helyi hash-ellenorzessel PASS.
