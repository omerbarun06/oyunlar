'use strict';
// Oyun durumu (S) ve fabrika: fiyatlar, satış, bantlar, makineler, enerji, robotlar. Ekranla ilgisi yoktur.
(() => {
const dx = D.dx, dz = D.dz, T = AT.TESIS;
const F = globalThis.F = {liste:[], no:new Map(), cikan:new Map(), ucan:[], olay(){}, S:null, isi:0};
F.yeni = () => ({v:1, para:0, alet:{}, sec:null, hz:{}, yuk:{}, ekip:{}, tesis:[], arac:{}, ayuk:{}, sure:0, gun:.06 * AT.GUN, konum:null, ist:{}, sid:1, gorev:0, kilit:false, bitti:false,
  top:{kg:0, para:0, sektor:0, mesafe:0, kapsul:0, takla:0, kum:0, tas:0}, toz:null});
const yv = k => (F.S.yuk[k] || 0);
F.hazne = k => AT.ALET[k].haz[yv('h_' + k)] * (1 + .15 * yv('sikis'));
F.en = k => AT.ALET[k].en * (1 + .08 * yv('genis')) * (yv('guc') ? 1.25 : 1);
F.der = k => AT.ALET[k].der * (1 + .12 * yv('derin')) * (yv('guc') ? 1.25 : 1);
F.eri = k => AT.ALET[k].eri + .75 * yv('uzun') + (yv('guc') ? .5 : 0);
F.hiz = () => 4.3 * (1 + .09 * yv('adim')) * (F.S.ekip.bot ? 1.15 : 1);
F.kat = () => 1 + .08 * yv('piyasa');
F.odul = () => AT.SEKTOR_ODUL + 15 * yv('bolge');
F.kapKg = () => 10 + 5 * yv('kapsul');
F.bantHiz = () => 2.4 * (1 + .3 * yv('bant'));
F.robotHiz = () => 1 + .2 * yv('robot');
F.makHiz = () => 1 + .25 * yv('makine');
F.aktarHiz = () => 1 / Math.pow(.7, yv('aktar'));
F.fiyat = (f, k) => Math.round(f * (k === 'alet' || k === 'yuk' ? 1 : 1 - .05 * yv('tedarik')) * 100) / 100;
F.acikMi = k => { const g = AT.YUK[k].g; if(AT.YUK[k].alet && !F.S.alet[AT.YUK[k].alet]) return false; return !g || yv(g[0]) >= g[1]; };
F.ode = n => { if(F.S.para + 1e-6 < n) return false; F.S.para = Math.max(0, F.S.para - n); return true; };
F.kazan = n => { F.S.para += n; F.S.top.para += n; };
F.sat = (m, kg) => { const p = kg * AT.KAT[m] * F.kat(); F.kazan(p); if(m !== 'toz') F.S.top[m === 'kum' ? 'kum' : 'tas'] += kg; return p; };
F.aDepo = k => AT.ARAC[k].depo * (1 + .25 * ((F.S.ayuk[k] || {}).depo || 0));
F.aEn = k => AT.ARAC[k].en * (1 + .1 * ((F.S.ayuk[k] || {}).firca || 0));
F.aHiz = k => AT.ARAC[k].hiz * (1 + .12 * ((F.S.ayuk[k] || {}).motor || 0));

/* ---------- yerleşim ---------- */
const IG = [[-9, -8.7, Math.PI], [-3, -8.7, Math.PI], [3, -8.7, Math.PI], [9, -8.7, Math.PI], [-12.7, -4, -Math.PI / 2], [12.7, -4, Math.PI / 2], [-12.7, 1, -Math.PI / 2], [12.7, 1, Math.PI / 2]];
F.IG = IG;
const sc = r => [Math.cos(r), Math.sin(r)];
// port: dünya konumu ve dışa bakan yön
F.port = (e, p) => {
  if(e.t === 'bant') return p ? {x:e.x1, z:e.z1, a:e.r1, k:'o'} : {x:e.x0, z:e.z0, a:e.r0 + Math.PI, k:'i'};
  const q = T[e.t].port[p], [c, s] = sc(e.r); return {x:e.x + q[1] * c + q[2] * s, z:e.z - q[1] * s + q[2] * c, a:e.r + Math.atan2(q[1], q[2]) * (Math.abs(q[1]) > Math.abs(q[2]) ? 1 : 0) + (Math.abs(q[1]) > Math.abs(q[2]) ? 0 : q[2] < 0 ? Math.PI : 0), k:q[0]};
};
F.istPort = (s, p) => ({x:D.wx(D.ISTASYON[s].x + IG[p][0]), z:D.wz(D.ISTASYON[s].z + IG[p][1]), a:IG[p][2], k:'i'});
F.hedefPort = (id, p) => typeof id === 'string' ? F.istPort(+id.slice(1), p) : F.port(F.no.get(id), p);
// bandın yolu: iki ucun yönüne uyan eğri; y arazi üstünden
F.yol = (x0, z0, r0, x1, z1, r1) => {
  const X = x0 + dx(x0, x1), Z = z0 + dz(z0, z1), L0 = Math.hypot(X - x0, Z - z0), g = Math.min(8, L0 * .45), N = Math.max(4, Math.ceil(L0 / .9)), P = [], a = [x0 + Math.sin(r0) * g, z0 + Math.cos(r0) * g], b = [X - Math.sin(r1) * g, Z - Math.cos(r1) * g];
  for(let i = 0; i <= N; i++){ const t = i / N, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, E = t * t * t, x = A * x0 + B * a[0] + C * b[0] + E * X, z = A * z0 + B * a[1] + C * b[1] + E * Z; P.push([x, 0, z, 0]); }
  const y0 = D.yuk(x0, z0) + .8, y1 = D.yuk(x1, z1) + .8; P.forEach((p, i) => { p[1] = Math.max(y0 + (y1 - y0) * i / N, D.yuk(p[0], p[2]) + .55); }); P[0][1] = y0; P[N][1] = y1;
  for(let i = 1; i <= N; i++) P[i][3] = P[i - 1][3] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); return P; };
F.yolda = (P, s) => { let a = 0, b = P.length - 1; while(b - a > 1){ const m = a + b >> 1; if(P[m][3] <= s) a = m; else b = m; } const p = P[a], q = P[b], t = Math.min(1, Math.max(0, (s - p[3]) / (q[3] - p[3] || 1))); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, Math.atan2(q[0] - p[0], q[2] - p[2])]; };

function hazirla(e){ F.no.set(e.id, e);
  if(e.t === 'bant'){ e.P = F.yol(e.x0, e.z0, e.r0, e.x1, e.z1, e.r1); e.L = e.P[e.P.length - 1][3]; e.m = e.m || []; e.x = e.P[e.P.length >> 1][0]; e.z = e.P[e.P.length >> 1][2]; if(e.a) F.cikan.set(e.a[0] + ':' + e.a[1], e); }
  else { e.y = D.yuk(e.x, e.z);
    if(e.t === 'robot1' || e.t === 'robot2'){ e.kg = e.kg || 0; e.ev = D.halka(D.hexAt(e.x, e.z), T[e.t].halka); e.rx = e.x; e.rz = e.z; e.ra = e.r; e.ryuk = e.ryuk || 0; e.hd = -1; e.dur = 'bekle'; }
    if(e.t === 'ahtap'){ e.kg = e.kg || 0; e.hd = -1; e.il = 0; e.dur = 'ara'; e.fa = Math.random() * 6; }
    if(e.t === 'yakala') e.q = e.q || [];
    if(e.t === 'paket') e.kg = e.kg || 0;
    if(e.t === 'oda'){ e.g = e.g || 0; e.c = e.c || 0; e.il = e.il || 0; }
    if(e.t === 'pres'){ e.g = e.g || 0; e.k = e.k || 0; e.c = e.c || 0; e.il = e.il || 0; }
    if(T[e.t].kw) e.b = e.b || 0; if(T[e.t].g) e.guc = 0;
  } return e; }
F.kur = e => { e.id = F.S.sid++; F.liste.push(e); hazirla(e); isiYenile(); F.olay('kur', e); return e; };
F.maliyet = e => e.t === 'bant' ? F.fiyat(Math.max(1, e.L) * T.bant.f) : F.fiyat(T[e.t].f);
F.kaldir = e => { const i = F.liste.indexOf(e); if(i < 0) return 0; F.liste.splice(i, 1); F.no.delete(e.id); const iade = e.od != null ? e.od : F.maliyet(e); F.S.para += iade;
  for(const k of [...F.cikan.keys()]) if(F.cikan.get(k) === e) F.cikan.delete(k);
  for(const b of F.liste) if(b.t === 'bant'){ if(b.a && b.a[0] === e.id){ F.cikan.delete(b.a[0] + ':' + b.a[1]); b.a = null; } if(b.b && b.b[0] === e.id) b.b = null; }
  for(const u of F.ucan) if(u.h === e) u.h = null;
  isiYenile(); F.olay('kaldir', e); return iade; };
// yerleştirme uygun mu; değilse nedenini döndürür
F.uygun = (t, x, z, r) => { const q = T[t], R = Math.max(q.en, q.boy) / 2;
  for(const s of D.ISTASYON) if(Math.abs(dx(s.x, x)) < 12.8 + R && dz(s.z, z) > -8.8 - R && dz(s.z, z) < 11 + R) return 'İstasyona çok yakın';
  const [c, s] = sc(r);
  for(const e of F.liste){ if(e.t === 'bant' || e.t === 'ahtap') continue; const X = dx(e.x, x), Z = dz(e.z, z), Q = T[e.t], d = Math.hypot(X, Z); if(d > R + Math.max(Q.en, Q.boy)) continue;
    const lx = Math.abs(X * Math.cos(e.r) - Z * Math.sin(e.r)), lz = Math.abs(X * Math.sin(e.r) + Z * Math.cos(e.r)), rd = r - e.r, ca = Math.abs(Math.cos(rd)), sa = Math.abs(Math.sin(rd));
    if(lx < Q.en / 2 + (q.en * ca + q.boy * sa) / 2 - .05 && lz < Q.boy / 2 + (q.en * sa + q.boy * ca) / 2 - .05) return 'Başka bir tesisle çakışıyor'; }
  const g = D.egim(x, z); if(Math.hypot(g[0], g[1]) > .55 && t !== 'ahtap') return 'Zemin çok dik'; return ''; };
// bant ucunun bağlanabileceği en yakın port (tur: 'o' başlangıç için, 'i' bitiş için)
F.yakinPort = (x, z, tur, R = 2.2, haric) => { let en = null, b = R; const bak = (id, p, q) => { const d = Math.hypot(dx(x, q.x), dz(z, q.z)); if(q.k === tur && d < b){ b = d; en = {id, p, ...q}; } };
  if(tur === 'i') D.ISTASYON.forEach((s, i) => { if(Math.abs(dx(s.x, x)) < 20 && Math.abs(dz(s.z, z)) < 16) IG.forEach((_, p) => { if(!F.liste.some(e => e.t === 'bant' && e.b && e.b[0] === 'S' + i && e.b[1] === p)) bak('S' + i, p, F.istPort(i, p)); }); });
  for(const e of F.liste){ if(e === haric || Math.abs(dx(e.x, x)) > 30 || Math.abs(dz(e.z, z)) > 30) continue; if(e.t === 'bant'){ if(tur === 'o' && !F.cikan.has(e.id + ':1') && !e.b) bak(e.id, 1, F.port(e, 1)); if(tur === 'i' && !e.a) bak(e.id, 0, F.port(e, 0)); continue; }
    T[e.t].port.forEach((q, p) => { if(q[0] !== tur) return; if(tur === 'o' ? F.cikan.has(e.id + ':' + p) : F.liste.some(b => b.t === 'bant' && b.b && b.b[0] === e.id && b.b[1] === p)) return; bak(e.id, p, F.port(e, p)); }); } return en; };
// bant ekler; uçlar port ise bağlanır. Bant -> bant bağı da 'b' ile tutulur.
F.bantKur = (bas, son) => { const e = {t:'bant', x0:D.wx(bas.x), z0:D.wz(bas.z), r0:bas.a, x1:D.wx(son.x), z1:D.wz(son.z), r1:son.a, a:null, b:null};
  if(bas.id != null){ const o = typeof bas.id === 'number' && F.no.get(bas.id); if(o && o.t === 'bant') e.onc = o.id; else e.a = [bas.id, bas.p]; } if(son.id != null) e.b = [son.id, son.p];
  F.kur(e); e.od = F.maliyet(e); if(e.onc){ const o = F.no.get(e.onc); o.b = [e.id, 0]; e.a = [o.id, 1]; F.cikan.set(o.id + ':1', e); delete e.onc; }
  if(e.b && typeof e.b[0] === 'number'){ const o = F.no.get(e.b[0]); if(o.t === 'bant'){ o.a = [e.id, 1]; F.cikan.set(e.id + ':1', o); } } return e; };

/* ---------- mal akışı ---------- */
const bos = b => !b.m.length || b.m[b.m.length - 1].s > .85;
F.kabul = (id, p, m) => { // bandın ucundaki mal hedefe girebilir mi; girerse true
  if(typeof id === 'string'){ const k = F.sat(m.m, m.kg); F.S.top.kapsul++; F.olay('satis', {s:+id.slice(1), p, k, m}); return true; }
  const e = F.no.get(id); if(!e) return false;
  if(e.t === 'bant'){ if(!bos(e)) return false; e.m.push({m:m.m, kg:m.kg, s:0}); return true; }
  if(e.t === 'oda'){ if(m.m !== 'toz' || e.g >= 60) return false; e.g += m.kg; return true; }
  if(e.t === 'pres'){ if(m.m === 'toz'){ if(e.g >= 60) return false; e.g += m.kg; return true; } if(m.m === 'kum'){ if(e.k >= 60) return false; e.k += m.kg; return true; } return false; }
  if(e.t === 'birles') return ver(e, 3, m);
  if(e.t === 'ayir'){ e.sr = e.sr || 0; for(let i = 0; i < 3; i++){ const q = 1 + (e.sr + i) % 3; if(ver(e, q, m)){ e.sr = (e.sr + i + 1) % 3; return true; } } return false; }
  return false; };
function ver(e, p, m){ const b = F.cikan.get(e.id + ':' + p); if(!b || !bos(b)) return false; b.m.push({m:m.m, kg:m.kg, s:0}); return true; }
F.ver = ver;

/* ---------- enerji: menzildeki paneller makineyi besler ---------- */
let bag = new Map();
function isiYenile(){ bag = new Map(); const pan = F.liste.filter(e => T[e.t].kw); for(const e of F.liste) if(T[e.t].g) bag.set(e, pan.filter(p => Math.hypot(dx(e.x, p.x), dz(e.z, p.z)) < 34)); F.isi++; }
F.bagli = e => bag.get(e) || [];
F.gunes = () => { const a = F.S.gun / AT.GUN * Math.PI * 2, y = Math.sin(a); return {a, y, g:Math.min(1, Math.max(0, (y + .04) * 7))}; };
let et = 0;
function enerji(dt){ const g = F.gunes().g; for(const e of F.liste){ const q = T[e.t]; if(q.kw) e.kal = q.kw * g * dt; }
  for(const [e, l] of bag){ const ist = e.calis ? T[e.t].g * dt : 0; let al = 0; if(ist) for(const p of l){ const n = Math.min(p.kal, ist - al); p.kal -= n; al += n; if(al >= ist - 1e-6) break; }
    if(ist && al < ist - 1e-6) for(const p of l){ const n = Math.min(p.b * 60, ist - al); p.b -= n / 60; al += n; if(al >= ist - 1e-6) break; } e.guc = ist ? al / ist : l.length ? 1 : 0; }
  for(const e of F.liste){ const q = T[e.t]; if(q.bat){ e.b = Math.min(q.bat, e.b + e.kal / 60); } } }   // 1 kWh = 60 oyun saniyesi kW: Ay günü kısa olduğu için

/* ---------- robotlar ---------- */
const don = (a, b, n) => { let d = D.mod(b - a + Math.PI, Math.PI * 2) - Math.PI; return a + Math.max(-n, Math.min(n, d)); };
F.don = don;
function robot(e, dt){ const q = T[e.t], hiz = q.hiz * F.robotHiz();
  if(e.dur === 'bekle'){ if(e.kg >= q.depo * 4){ e.uy = 'Yuva dolu: çıkışına bant bağla ya da tozu al'; return; } e.uy = ''; let b = -1, bd = 1e9; for(const h of e.ev) if(!D.bitti[h]){ const m = D.hexMer(h), d = Math.hypot(dx(e.x, m[0]), dz(e.z, m[1])); if(d < bd){ bd = d; b = h; } }
    if(b < 0){ e.uy = 'Çevresi temiz'; e.tamam = true; return; } e.hd = b; e.dur = 'git'; e.il = 0; }
  if(e.dur === 'git' || e.dur === 'supur'){ if(D.bitti[e.hd]){ e.dur = e.ryuk > 1 ? 'don' : 'bekle'; return; }
    const m = D.hexMer(e.hd), sat = Math.ceil(16.6 / (q.gen * .92)); if(e.sr == null || e.dur === 'git' && e.il === 0) { if(e.sh !== e.hd){ e.sh = e.hd; e.sr = 0; e.yn = 1; } e.il = 1; }
    const tz = m[1] - 8.2 + (e.sr + .5) * 16.4 / sat, yari = Math.min(7, 7 - Math.max(0, (Math.abs(tz - m[1]) - 4.04) * 1.73)) + .2, tx = m[0] + e.yn * yari;
    const X = dx(e.rx, tx), Z = dz(e.rz, tz), d = Math.hypot(X, Z), n = Math.min(d, hiz * dt); if(d > .01){ e.ra = don(e.ra, Math.atan2(X, Z), dt * 9); e.rx = D.wx(e.rx + X / d * n); e.rz = D.wz(e.rz + Z / d * n); }
    e.ryuk += D.supur(e.rx, e.rz, d > .01 ? Math.atan2(X, Z) : e.ra, q.gen, .55); if(d < .12){ if(e.ucta){ e.sr++; e.ucta = 0; if(e.sr >= sat){ e.sr = 0; D.yuzde(e.hd) > .9 && (e.ryuk += D.bitir(e.hd)); } } else { e.yn *= -1; e.ucta = 1; } }
    if(e.ryuk >= q.depo) e.dur = 'don'; }
  else if(e.dur === 'don'){ const X = dx(e.rx, e.x), Z = dz(e.rz, e.z), d = Math.hypot(X, Z), n = Math.min(d, hiz * 1.6 * dt); if(d < .6){ e.kg += e.ryuk; e.ryuk = 0; e.dur = 'bekle'; return; } e.ra = don(e.ra, Math.atan2(X, Z), dt * 9); e.rx = D.wx(e.rx + X / d * n); e.rz = D.wz(e.rz + Z / d * n); } }
const alinan = new Set();
function ahtap(e, dt){ const h = F.robotHiz(); e.uy = '';
  if(e.kg >= 60){ let b = null, bd = 1e9; for(const y of F.liste) if(y.t === 'yakala' && y.q.length + (y.yol || 0) < 60){ const d = Math.hypot(dx(e.x, y.x), dz(e.z, y.z)); if(d < bd){ bd = d; b = y; } }
    if(b){ b.yol = (b.yol || 0) + 1; F.ucan.push({x:e.x, z:e.z, y:D.yuk(e.x, e.z) + 2.4, h:b, t:0, sur:2 + bd / 60, m:{m:'toz', kg:e.kg}, d:bd}); F.olay('firlat', e); e.kg = 0; } else if(e.kg >= 240){ e.uy = 'Hazne dolu: Kapsül Yakalayıcı kur ya da tozu elle al'; return; } }
  if(e.dur === 'ara'){ if(e.hd >= 0) alinan.delete(e.hd); let b = -1, bd = 1e9; for(let i = 0; i < D.NH; i++) if(!D.bitti[i] && !alinan.has(i)){ const m = D.hexMer(i), d = dx(e.x, m[0]) ** 2 + dz(e.z, m[1]) ** 2; if(d < bd){ bd = d; b = i; } }
    if(b < 0){ e.hd = -1; e.uy = 'Temizlenecek sektör kalmadı'; return; } e.hd = b; alinan.add(b); e.dur = 'git'; }
  if(D.bitti[e.hd]){ alinan.delete(e.hd); e.dur = 'ara'; return; }
  const m = D.hexMer(e.hd), X = dx(e.x, m[0]), Z = dz(e.z, m[1]), d = Math.hypot(X, Z);
  if(e.dur === 'git'){ const n = Math.min(d, 6 * h * dt); if(d < .1){ e.dur = 'supur'; e.il = 0; } else { e.r = don(e.r, Math.atan2(X, Z), dt * 2.5); e.x = D.wx(e.x + X / d * n); e.z = D.wz(e.z + Z / d * n); e.yur = (e.yur || 0) + n; } }
  else { e.il += dt * h / 11; e.fa += dt * 1.25 * h; const R = 8.3 * (1 - e.il); if(R > .4) for(let k = 0; k < 6; k++){ const a = e.fa + k * Math.PI / 3; e.kg += D.supur(e.x + Math.sin(a) * R, e.z + Math.cos(a) * R, a + Math.PI / 2, 1.7, 1); } if(e.il >= 1){ e.kg += D.bitir(e.hd); alinan.delete(e.hd); e.dur = 'ara'; } } }

/* ---------- adım ---------- */
F.adim = dt => { const S = F.S; S.gun = (S.gun + dt) % AT.GUN; et += dt; if(et > .25){ enerji(et); et = 0; }
  const bh = F.bantHiz() * dt, mh = F.makHiz();
  for(const e of F.liste){ switch(e.t){
    case 'bant': { let son = e.L + 1; for(let i = 0; i < e.m.length; i++){ const m = e.m[i]; m.s = Math.min(m.s + bh, son - .8); if(m.s >= e.L){ m.s = e.L; if(!i && e.b && F.kabul(e.b[0], e.b[1], m)){ e.m.shift(); i--; continue; } } son = m.s; } break; }
    case 'paket': e.t0 = (e.t0 || 0) - dt; if(e.kg > .05 && e.t0 <= 0){ const k = Math.min(e.kg, F.kapKg()); if(ver(e, 0, {m:'toz', kg:k})){ e.kg -= k; e.t0 = .6; } } break;
    case 'robot1': case 'robot2': robot(e, dt); if(e.kg >= F.kapKg() || e.kg > .5 && e.tamam){ const k = Math.min(e.kg, F.kapKg()); if(ver(e, 0, {m:'toz', kg:k})) e.kg -= k; } break;
    case 'ahtap': ahtap(e, dt); break;
    case 'yakala': e.t0 = (e.t0 || 0) - dt; if(e.q.length && e.t0 <= 0 && ver(e, 0, e.q[0])){ e.q.shift(); e.t0 = .3; } break;
    case 'oda': e.calis = e.g >= 10 && e.c < 40; if(e.calis && e.guc > .05){ e.il += dt * e.guc * mh / 12; if(e.il >= 1){ e.il = 0; e.g -= 10; e.c += 10; } } if(e.c >= 10 && ver(e, 1, {m:'kum', kg:10})) e.c -= 10; break;
    case 'pres': e.calis = e.g >= 2 && e.k >= 2 && e.c < 16; if(e.calis && e.guc > .05){ e.il += dt * e.guc * mh / 6; if(e.il >= 1){ e.il = 0; e.g -= 2; e.k -= 2; e.c += 4; } } if(e.c >= 4 && ver(e, 2, {m:'tas', kg:4})) e.c -= 4; break; } }
  for(let i = F.ucan.length - 1; i >= 0; i--){ const u = F.ucan[i]; u.t += dt; if(u.t >= u.sur){ F.ucan.splice(i, 1); if(u.h){ u.h.yol--; u.h.q.push(u.m); } else F.sat('toz', u.m.kg * .5); } } };

/* ---------- kayıt ---------- */
const y2 = n => Math.round(n * 100) / 100;
F.kaydet = () => { const S = F.S; S.para = y2(S.para); S.toz = D.kaydet();
  S.tesis = F.liste.map(e => { const o = {i:e.id, t:e.t}; if(e.od != null) o.o = y2(e.od); if(e.t === 'bant'){ o.p = [e.x0, e.z0, e.r0, e.x1, e.z1, e.r1].map(y2); if(e.a) o.a = e.a; if(e.b) o.b = e.b; const g = {}; for(const m of e.m) g[m.m] = y2((g[m.m] || 0) + m.kg); if(e.m.length) o.m = e.m.length > 8 ? Object.entries(g) .map(x => [x[0], x[1]]) : e.m.map(m => [m.m, y2(m.kg)]); return o; }
    o.p = [y2(e.x), y2(e.z), y2(e.r)]; for(const k of ['kg', 'g', 'k', 'c', 'b', 'ryuk']) if(e[k]) o[k] = y2(e[k]); if(e.ryuk){ o.kg = y2((e.kg || 0) + e.ryuk); delete o.ryuk; } if(e.q && e.q.length) o.q = y2(e.q.reduce((a, m) => a + m.kg, 0)); return o; });
  return S; };
F.yukle = s => { F.liste = []; F.no.clear(); F.cikan.clear(); F.ucan = []; alinan.clear(); const y = F.yeni(); F.S = s ? Object.assign(y, s, {top:Object.assign(y.top, s.top)}) : y; D.yukle(F.S.toz);
  for(const o of F.S.tesis || []){ if(!T[o.t]) continue; const e = {id:o.i, t:o.t}; if(o.o != null) e.od = o.o;
    if(o.t === 'bant'){ [e.x0, e.z0, e.r0, e.x1, e.z1, e.r1] = o.p; e.a = o.a || null; e.b = o.b || null; e.m = (o.m || []).map(m => ({m:m[0], kg:m[1], s:0})); }
    else { [e.x, e.z, e.r] = o.p; for(const k of ['kg', 'g', 'k', 'c', 'b']) if(o[k]) e[k] = o[k]; if(o.q) e.q = Array.from({length:Math.ceil(o.q / 60)}, (_, i) => ({m:'toz', kg:Math.min(60, o.q - i * 60)})); }
    F.liste.push(e); hazirla(e); if(e.t === 'bant') e.m.forEach((m, i) => { m.s = Math.max(0, e.L - i * .85); }); }
  for(const e of F.liste) if(e.t === 'bant'){ if(e.b && typeof e.b[0] === 'number' && !F.no.has(e.b[0])) e.b = null; if(e.a && !F.no.has(e.a[0])) e.a = null; }
  isiYenile(); return F.S; };
})();
