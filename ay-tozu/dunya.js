'use strict';
// Ay yüzeyi: arazi yüksekliği, altıgen sektörler ve toz örtüsü. Ekranla ilgisi yoktur.
// Dünya iki yönde de kendine bağlıdır (yürüyerek Ay'ın çevresini dolaşırsın). Toz, 12,5 cm'lik hücrelerde tutulur;
// yalnızca el değmiş 16 m'lik karolar bellekte yer kaplar. Bütün değişiklikler süpür() ve bitir() üstünden geçer:
// ileride ortak oyunda bu iki çağrı (konum, açı, boyut / sektör no) ağdan gönderilip herkeste aynı sonucu verir.
(() => {
const W = 896, H = 672, HUC = .125, CX = W / HUC, CZ = H / HUC, NX = 64, NZ = 56, NH = NX * NZ, KN = 128, TX = CX / KN, TZ = CZ / KN;
const mod = (a, n) => ((a % n) + n) % n, KOK = 12.1243557 / 12, HEXHUC = 14 * 12 * 64, DOLU = HEXHUC * 255, KG = AT.SEKTOR_KG / DOLU;
const wx = x => mod(x, W), wz = z => mod(z, H);
const dx = (a, b) => { const d = mod(b - a, W); return d > W / 2 ? d - W : d; }, dz = (a, b) => { const d = mod(b - a, H); return d > H / 2 ? d - H : d; };

/* ---------- sektörler ---------- */
function hexHam(x, z){ let b = 1e9, I = 0, J = 0; const j0 = Math.floor(z / 12);
  for(let j = j0; j <= j0 + 1; j++){ const ox = (j & 1) * 7, i = Math.round((x - ox) / 14), ex = x - ox - i * 14, ez = (z - j * 12) * KOK, d = ex * ex + ez * ez; if(d < b){ b = d; I = i; J = j; } }
  return [I, J]; }
const hexNo = (i, j) => mod(j, NZ) * NX + mod(i, NX);
const hexAt = (x, z) => { const h = hexHam(x, z); return hexNo(h[0], h[1]); };
const hexMer = h => { const j = (h / NX) | 0, i = h % NX; return [i * 14 + (j & 1) * 7, j * 12]; };
function halka(h, r){ const [x, z] = hexMer(h), l = [], g = r * 14 + 1; for(let b = -r; b <= r; b++) for(let a = -r - 1; a <= r + 1; a++){ const X = x + a * 14 + (b & 1) * 7, Z = z + b * 12, q = Math.abs(b) / 2 + Math.abs(X - x) / 14; if(Math.max(Math.abs(b), q) <= r + .01) l.push(hexAt(X, Z)); } return [...new Set(l)]; }
// hücre -> sektör tablosu: desen 14 x 24 m'de bir yinelenir
const DSI = new Int8Array(112 * 192), DSJ = new Int8Array(112 * 192);
for(let b = 0; b < 192; b++) for(let a = 0; a < 112; a++){ const h = hexHam((a + .5) * HUC, (b + .5) * HUC); DSI[b * 112 + a] = h[0]; DSJ[b * 112 + a] = h[1]; }
function hucreHex(cx, cz){ const a = cx % 112, b = cz % 192, k = b * 112 + a, j = ((cz - b) / 96 | 0) / 1 + DSJ[k], i = (cx - a) / 112 + DSI[k]; return (j >= NZ ? j - NZ : j) * NX + (i >= NX ? i - NX : i < 0 ? i + NX : i); }
const HUCRE = new Int32Array(NH); { const say = [0, 0]; for(let k = 0; k < DSJ.length; k++) say[DSJ[k] & 1]++; for(let h = 0; h < NH; h++) HUCRE[h] = say[((h / NX) | 0) & 1] * 255; }

/* ---------- arazi ---------- */
function rasgele(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ISTASYON = [{id:0, ad:'Kuzey İstasyonu', x:224, z:168}, {id:1, ad:'Doğu İstasyonu', x:672, z:168}, {id:2, ad:'Güney İstasyonu', x:448, z:504}, {id:3, ad:'Batı İstasyonu', x:0, z:504}];
const AX = 448, AZ = 336, AH = new Float32Array(AX * AZ), ADX = new Float32Array(AX * AZ), ADZ = new Float32Array(AX * AZ);
(function arazi(){
  const gur = (px, pz, s) => { const r = rasgele(s), g = new Float32Array(px * pz); for(let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    return (u, v) => { u = mod(u, 1) * px; v = mod(v, 1) * pz; const a = Math.floor(u), b = Math.floor(v); let f = u - a, t = v - b; f = f * f * f * (f * (f * 6 - 15) + 10); t = t * t * t * (t * (t * 6 - 15) + 10);
      const A = a % px, B = b % pz, A1 = (a + 1) % px, B1 = (b + 1) % pz; return (g[B * px + A] * (1 - f) + g[B * px + A1] * f) * (1 - t) + (g[B1 * px + A] * (1 - f) + g[B1 * px + A1] * f) * t; }; };
  const b1 = gur(6, 4, 11), b2 = gur(13, 10, 12), b3 = gur(29, 22, 13), b4 = gur(61, 46, 14), r = rasgele(77), kr = [];
  while(kr.length < 46){ const x = r() * W, z = r() * H, R = 7 + Math.pow(r(), 2.6) * 46; if(ISTASYON.some(s => Math.hypot(dx(s.x, x), dz(s.z, z)) < R * 1.5 + 52)) continue; kr.push([x, z, R, R * (.1 + r() * .07)]); }
  for(let j = 0; j < AZ; j++) for(let i = 0; i < AX; i++){ const x = i * 2, z = j * 2, u = i / AX, v = j / AZ;
    const m = Math.max(0, b1(u, v) * .75 + b2(u, v) * .45 + .06), dag = 1 - Math.abs(b2(u + .31, v + .17)), dag2 = 1 - Math.abs(b3(u, v));
    let y = b2(u, v) * 3 + b3(u, v) * 1.5 + b4(u, v) * .35 + Math.min(1, m * 2.2) * (dag * dag * 25 + dag2 * dag2 * 9 + b4(u, v) * 1.2);
    for(const k of kr){ const d = Math.hypot(dx(k[0], x), dz(k[1], z)) / k[2]; if(d > 1.7) continue; y += d < 1 ? k[3] * (d * d * 1.45 - 1) : k[3] * .45 * Math.pow(1 - (d - 1) / .7, 2); }
    for(const s of ISTASYON){ const d = Math.hypot(dx(s.x, x), dz(s.z, z)); if(d < 92){ let t = Math.min(1, Math.max(0, (d - 44) / 48)); t = t * t * (3 - 2 * t); y = y * t; } }
    AH[j * AX + i] = y; }
  for(let j = 0; j < AZ; j++) for(let i = 0; i < AX; i++){ ADX[j * AX + i] = (AH[j * AX + (i + 1) % AX] - AH[j * AX + (i + AX - 1) % AX]) / 4; ADZ[j * AX + i] = (AH[(j + 1) % AZ * AX + i] - AH[(j + AZ - 1) % AZ * AX + i]) / 4; }
})();
function bsp(G, x, z){ const u = mod(x, W) / 2, v = mod(z, H) / 2, a = Math.floor(u), b = Math.floor(v), f = u - a, t = v - b;
  const w = q => { const q2 = q * q, q3 = q2 * q; return [(1 - 3 * q + 3 * q2 - q3) / 6, (4 - 6 * q2 + 3 * q3) / 6, (1 + 3 * q + 3 * q2 - 3 * q3) / 6, q3 / 6]; }, A = w(f), B = w(t); let s = 0;
  for(let j = 0; j < 4; j++){ const J = (b + j - 1 + AZ) % AZ * AX; s += B[j] * (A[0] * G[J + (a - 1 + AX) % AX] + A[1] * G[J + a % AX] + A[2] * G[J + (a + 1) % AX] + A[3] * G[J + (a + 2) % AX]); } return s; }
const yuk = (x, z) => bsp(AH, x, z), egim = (x, z) => [bsp(ADX, x, z), bsp(ADZ, x, z)];

/* ---------- toz ---------- */
const TEMIZ = new Uint8Array(KN * KN);
const karo = new Array(TX * TZ).fill(null);         // null: el değmemiş, TEMIZ: tamamen temiz, dizi: ayrıntılı
const karoTop = new Float64Array(TX * TZ);
const kalan = new Int32Array(NH), bitti = new Uint8Array(NH);
const D = {W, H, HUC, CX, CZ, NX, NZ, NH, KN, TX, TZ, AX, AZ, AH, ADX, ADZ, ISTASYON, KG, kalan, bitti, karo, TEMIZ, HUCRE, mod, wx, wz, dx, dz, hexAt, hexMer, hexNo, halka, yuk, egim, rasgele, bitenSay:0, baslangic:0,
  degisti(){}, tamam(){}};                          // ekran ve oyun bu ikisini kendi işleviyle değiştirir
function ac(t){ let k = karo[t]; if(!k){ k = karo[t] = new Uint8Array(KN * KN).fill(255); karoTop[t] = KN * KN * 255; } return k; }
D.toz = (x, z) => { const a = Math.floor(wx(x) / HUC), b = Math.floor(wz(z) / HUC), k = karo[(b / KN | 0) * TX + (a / KN | 0)]; return k ? k[(b % KN) * KN + a % KN] / 255 : 1; };
D.yuzde = h => bitti[h] ? 1 : 1 - kalan[h] / HUCRE[h];
D.oran = () => (D.bitenSay - D.baslangic) / (NH - D.baslangic);

// (x, z) ortalı, acı yönüne bakan en x der dikdörtgenindeki tozu alır; alınan kiloyu döndürür
D.supur = (x, z, aci, en, der) => {
  const c = Math.cos(aci), s = Math.sin(aci), he = en / 2, hd = der / 2, r = Math.hypot(he, hd) + HUC, x0 = Math.floor((x - r) / HUC), x1 = Math.ceil((x + r) / HUC), z0 = Math.floor((z - r) / HUC), z1 = Math.ceil((z + r) / HUC);
  let al = 0, degen = null;
  for(let b = z0; b < z1; b++){ const cz = mod(b, CZ), tz = (cz / KN | 0) * TX, kz = (cz % KN) * KN, pz = (b + .5) * HUC - z;
    for(let a = x0; a < x1; a++){ const px = (a + .5) * HUC - x, l = Math.abs(px * c - pz * s) - he, n = Math.abs(px * s + pz * c) - hd, u = .5 - Math.max(l, n) / HUC; if(u <= 0) continue;
      const cx = mod(a, CX), t = tz + (cx / KN | 0); if(karo[t] === TEMIZ) continue;
      const hed = u >= 1 ? 0 : 255 * (1 - u) | 0; let k = karo[t]; if(!k) k = ac(t); const i = kz + cx % KN, e = k[i]; if(e <= hed) continue;
      k[i] = hed; const f = e - hed; al += f; karoTop[t] -= f; const h = hucreHex(cx, cz); kalan[h] -= f; if(!bitti[h] && kalan[h] < HUCRE[h] * .022){ (degen = degen || new Set()).add(h); } } }
  if(al) D.degisti(x0, z0, x1 - x0, z1 - z0);
  let kg = al * KG; if(degen) for(const h of degen) kg += D.bitir(h);
  return kg;
};
// sektörü tamamen temizler, kalan kiloyu döndürür
D.bitir = (h, sessiz) => {
  if(bitti[h]) return 0; const kg = kalan[h] * KG, [mx, mz] = hexMer(h), x0 = Math.floor((mx - 7) / HUC) - 1, z0 = Math.floor((mz - 8.1) / HUC) - 1, n = 114, m = 132;
  bitti[h] = 1; D.bitenSay++; kalan[h] = 0;
  for(let b = z0; b < z0 + m; b++){ const cz = mod(b, CZ), tz = (cz / KN | 0) * TX, kz = (cz % KN) * KN;
    for(let a = x0; a < x0 + n; a++){ const cx = mod(a, CX); if(hucreHex(cx, cz) !== h) continue; const t = tz + (cx / KN | 0), k = ac(t); if(k === TEMIZ) continue; const i = kz + cx % KN; if(k[i]){ karoTop[t] -= k[i]; k[i] = 0; } } }
  for(const a of [0, n]) for(const b of [0, m / 2, m]){ const t = (mod(z0 + b, CZ) / KN | 0) * TX + (mod(x0 + a, CX) / KN | 0); if(karo[t] && karo[t] !== TEMIZ && karoTop[t] <= 0) karo[t] = TEMIZ; }
  if(!sessiz){ D.degisti(x0, z0, n, m); D.tamam(h); }
  return kg;
};
D.sifirla = () => { karo.fill(null); karoTop.fill(0); bitti.fill(0); kalan.set(HUCRE); D.bitenSay = 0;
  for(const s of ISTASYON) for(const h of halka(hexAt(s.x, s.z), 1)) D.bitir(h, true); D.baslangic = D.bitenSay; };
D.sifirla();

/* ---------- kayıt: biten sektörler bit dizisi, yarım karolar bir bitlik ve uzunluk kodlu ---------- */
const b64 = u => { let s = ''; for(let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
const coz = s => { const b = atob(s), u = new Uint8Array(b.length); for(let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
function paket(adim){ const o = [], yaz = n => { while(n > 127){ o.push(n & 127 | 128); n >>= 7; } o.push(n); };
  for(let t = 0; t < karo.length; t++){ const k = karo[t]; if(!k || k === TEMIZ) continue; const bx = t % TX * KN, bz = (t / TX | 0) * KN; let v = 1, n = 0, kosu = [], anlam = false;
    for(let z = 0; z < KN; z += adim) for(let x = 0; x < KN; x += adim){ const h = hucreHex(bx + x, bz + z); let y = v; if(!bitti[h]){ y = k[z * KN + x] > 127 ? 1 : 0; if(!y) anlam = true; } if(y !== v){ kosu.push(n); n = 0; v = y; } n++; }
    if(!anlam) continue; yaz(t); yaz(kosu.length); for(const c of kosu) yaz(c); }
  return new Uint8Array(o); }
D.kaydet = () => { const b = new Uint8Array(NH / 8); for(let h = 0; h < NH; h++) if(bitti[h]) b[h >> 3] |= 1 << (h & 7);
  let a = 1, p = paket(1); while(p.length > 52000 && a < 8){ a *= 2; p = paket(a); } return {v:1, b:b64(b), a, k:b64(p)}; };
D.yukle = s => { D.sifirla(); if(!s || s.v !== 1) return; const b = coz(s.b); for(let h = 0; h < NH; h++) if(b[h >> 3] >> (h & 7) & 1) D.bitir(h, true);
  const p = coz(s.k), a = [1, 2, 4, 8].includes(s.a) ? s.a : 1; let i = 0; const oku = () => { let n = 0, k = 0, c; do{ c = p[i++]; n |= (c & 127) << k; k += 7; }while(c & 128); return n; }, ilk = new Set();
  while(i < p.length){ const t = oku(), m = oku(); if(t >= karo.length) break; const k = ac(t); if(k === TEMIZ){ for(let q = 0; q < m; q++) oku(); continue; } const bx = t % TX * KN, bz = (t / TX | 0) * KN; let v = 1, q = 0, kal = m ? oku() : 1e9;
    for(let z = 0; z < KN; z += a) for(let x = 0; x < KN; x += a){ while(kal === 0){ v ^= 1; q++; kal = q < m ? oku() : 1e9; } kal--; if(!v) for(let e = 0; e < a; e++) for(let f = 0; f < a; f++) k[(z + e) * KN + x + f] = 0; } ilk.add(t); }
  // kenarları yumuşat, sayaçları baştan say
  for(const t of ilk){ const k = karo[t], e = k.slice(), bx = t % TX * KN, bz = (t / TX | 0) * KN; let top = 0;
    for(let z = 0; z < KN; z++) for(let x = 0; x < KN; x++){ const j = z * KN + x; if(x && z && x < KN - 1 && z < KN - 1 && e[j]){ const n = (e[j - 1] + e[j + 1] + e[j - KN] + e[j + KN]) / 4; if(n < 255) k[j] = (e[j] + n) / 2; } const h = hucreHex(bx + x, bz + z); if(bitti[h]) k[j] = 0; else kalan[h] -= 255 - k[j]; top += k[j]; } karoTop[t] = top; }
  for(let h = 0; h < NH; h++) if(!bitti[h] && kalan[h] < HUCRE[h] * .022) D.bitir(h, true); };
globalThis.D = D;
})();
