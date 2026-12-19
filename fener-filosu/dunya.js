'use strict';
/* Fener Filosu - haritalar, pilotlar, yaratıklar, savaş ve korsan baskını. */
let G = null, menuAc = null, kilitG, sarsinti = 0, etkT = 100, etkYer = null, rota = null;
const kamP = {x: 0, z: 0}, gir = {x: 0, z: 0, bas: false, n: null}, SV = () => seviye(), H = () => HARITA[S.harita];
const usUz = p => H().us ? Math.hypot(p.x - H().us[0], p.z - H().us[1]) : 1e9, gecYakin = (p, r) => G.gec.find(g => uz(g, p) < r);
const guvende = p => usUz(p) < 62 || !!gecYakin(p, 15);

/* ---------- kurma ---------- */
function pilotKur(o){
  const b = GEMILER[o.gemi], g = M.gemiB(b.m, o.ben ? 1 : .95, o.boya || 0); M.sahne.add(g);
  const renk = o.ben ? C(1.5, .62, .18) : o.dost ? C(.3, 1.4, .8) : C(.35, .8, 1.1);
  const p = {pilot: 1, x: 0, z: 0, vx: 0, vz: 0, a: 0, yat: 0, r: b.r, g, namlu: b.namlu, hedef: null, ates: rnd(0, 1), atesT: 9, vurT: 9, olu: 0, dronlar: [], kubbe: 0, gizli: 0, hizli: 0, onar: 0, bk: {}, acik: rnd(0, 6), iz: g.userData.iz.map(() => new M.Iz(renk, b.m === 2 ? .34 : .26)), ...o};
  for(let i = 0; i < (o.dron || 0); i++){ const d = M.dron(); M.sahne.add(d); p.dronlar.push(d); }
  return p;
}
function pilotSil(p){ M.sahne.remove(p.g); p.iz.forEach(i => i.sil()); p.dronlar.forEach(d => M.sahne.remove(d)); }
// oyuncunun gemisini güncel donanımla yeniden kurar; yer, hedef ve sağlık oranı korunur
function benKur(dolu){
  const e = G.ben, i = istat(), o = e ? [e.can / e.enCan, e.kalkan / (e.enKalkan || 1)] : [1, 1];
  const p = pilotKur({ben: 1, ad: S.pad, gemi: S.gemi, boya: S.boya[S.gemi] || 0, dron: S.dron});
  if(e){
    for(const k of ['x', 'z', 'vx', 'vz', 'a', 'hedef', 'yaklas', 'bk', 'ates', 'atesT', 'vurT', 'olu']) p[k] = e[k];
    pilotSil(e); for(const d of G.dusman) if(d.kin === e) d.kin = p;
    for(const m of G.mermi){ if(m.h === e) m.h = p; if(m.kim === e) m.kim = p; }
    for(const q of G.pilot) if(q.lider === e) q.lider = p;
    for(const h of [...G.dusman.map(d => d.pay), G.etk && G.etk.has]) if(h && h.has(e)){ h.set(p, h.get(e)); h.delete(e); }
    const n = G.pilot.indexOf(e); if(n >= 0) G.pilot[n] = p;
  }
  p.enCan = i.can; p.enKalkan = i.kalkan; p.i = i; p.can = i.can * (dolu ? 1 : o[0]); p.kalkan = i.kalkan * (dolu ? 1 : o[1]); G.ben = p;
  G.pilot.forEach(q => { if(q.dost) filoGuc(q); }); return p;
}
function dusmanKur(t, x, z, o = {}){
  const D = TUR[t], l = o.lord ? 1 : 0, g = M.yaratik(t, D.b * (l ? 1.75 : 1), l); g.position.set(x, 0, z); M.sahne.add(g);
  const can = (o.can || D.can) * (l ? 5 : 1), e = {...o, t, T: D, lord: l, ad: (l ? 'Lord ' : '') + D.ad, x, z, vx: 0, vz: 0, a: rnd(0, 6), r: D.r * (l ? 1.6 : 1), g, can, enCan: can, kalkan: can * .4, enKalkan: can * .4, has: (o.has || D.has) * (l ? 2.2 : 1), ates: rnd(.4, 1.6), kin: o.kin || null, ev: {x, z}, yol: null, pay: new Map(), olu: 0, vurT: 9, yon: Math.random() < .5 ? 1 : -1, acik: rnd(0, 6)};
  G.dusman.push(e); return e;
}
function bosYer(){ for(let i = 0; i < 40; i++){ const p = {x: rnd(-EN / 2 + 25, EN / 2 - 25), z: rnd(-BOY / 2 + 25, BOY / 2 - 25)}; if(usUz(p) > 85 && !gecYakin(p, 40) && !(G.ben && uz(G.ben, p) < 60)) return p; } return {x: 0, z: 0}; }
// yaratığın doğduğu yer: aynı gün, aynı harita ve sırada her oyuncuda aynıdır
function yaratikYer(no, gen){ let a = (Math.floor(AG.simdi() / 864e5) * 1000003 + S.harita * 7919 + no * 131 + gen * 17) | 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for(let i = 0; i < 40; i++){ const p = {x: (r() - .5) * (EN - 50), z: (r() - .5) * (BOY - 50)}; if(usUz(p) > 85 && !gecYakin(p, 40)) return p; } return {x: 0, z: 0}; }
function botKur(lv, o = {}){
  const g = kis(Math.round(lv / 2.4 + rnd(-.7, .7)), 0, 5), t = Object.keys(H().yar).pop();
  const p = pilotKur({ad: G.adlar.pop() || 'Pilot' + (Math.random() * 99 | 0), klan: sec(KLAN), gemi: g, boya: Math.random() * 6 | 0, dron: kis(lv / 2 | 0, 0, 6), ...o}), can = GEMILER[p.gemi].can * 2;
  p.can = p.enCan = p.kalkan = p.enKalkan = can; p.vol = TUR[t].can / 9; p.hizi = GEMILER[p.gemi].hiz * .95; G.pilot.push(p); return p;
}
function dunyaSil(){ if(!G) return; G.pilot.forEach(pilotSil); G.uzak.forEach(pilotSil); for(const e of G.dusman) M.sahne.remove(e.g); G.gec.forEach(g => M.sahne.remove(g.g)); if(G.us) M.sahne.remove(G.us); }
function haritaGir(hNo, nereden){
  const e = G && G.ben, bk = e ? e.bk : {}, o = e && !e.olu ? [e.can / e.enCan, e.kalkan / (e.enKalkan || 1)] : [1, 1]; dunyaSil(); S.harita = hNo; const h = H(); M.bolgeKur(h.t, h.ek); M.gokIsik(.46);
  G = {t: 0, pilot: [], uzak: new Map(), oldu: [], dusman: [], mermi: [], kutu: [], cev: [], yazi: [], gec: [], dogan: [], etk: null, adlar: PILOTAD.slice().sort(() => Math.random() - .5), ben: null, hedefN: null};
  for(const [x, z, hd] of h.gec){ const g = M.gecit(); g.position.set(x, 0, z); M.sahne.add(g); G.gec.push({x, z, hd, g}); }
  if(h.us){ G.us = M.ussu(); G.us.position.set(h.us[0], 0, h.us[1]); M.sahne.add(G.us); }
  const p = benKur(true); p.bk = bk; p.can = p.enCan * o[0]; p.kalkan = p.enKalkan * o[1]; G.pilot.push(p);
  const gr = G.gec.find(g => g.hd === nereden) || (h.us ? null : G.gec[0]);
  if(gr){ p.x = gr.x - Math.sign(gr.x) * 6; p.z = gr.z + 4; p.a = gr.x > 0 ? -1.57 : 1.57; } else { p.x = h.us[0] + 8; p.z = h.us[1] + 30; p.a = .6; }
  kamP.x = p.x; kamP.z = p.z;
  let no = 0; for(const t in h.yar) for(let i = 0; i < h.yar[t]; i++){ const y = yaratikYer(no, 0); dusmanKur(t, y.x, y.z, {no: no++, gen: 0}); }
  { const y = yaratikYer(no, 0); dusmanKur(h.lord, y.x, y.z, {lord: 1, no, gen: 0}); }
  for(let i = 0; i < h.kut; i++) kutuKoy();
  for(let i = 0; i < 1; i++){ const b = botKur(h.sv + rnd(0, 3)), y = bosYer(); b.x = y.x; b.z = y.z; }
  filoKur(); gorevOlay('git', hNo); haber(h.ad, h.us ? 'Ana üs burada. Üs çevresi güvenli bölgedir.' : Object.keys(h.yar).map(t => TUR[t].ad).join(' ve ') + ' bölgesi'); AG.gir(); kaydet();
}
const filoEn = () => SV() >= 9 ? 3 : SV() >= 5 ? 2 : SV() >= 2 ? 1 : 0;
function filoKur(){
  for(const p of G.pilot) if(p.dost) pilotSil(p); G.pilot = G.pilot.filter(p => !p.dost); const n = S.filo ? filoEn() : 0;
  for(let i = 0; i < n; i++){ const p = botKur(SV(), {dost: 1, sira: i, ad: ['Çırak', 'Kalfa', 'Usta'][i], klan: 'FİLO', boya: 4, dron: Math.min(S.dron, 4), gemi: kis(S.gemi - i, 0, 5)}); p.lider = G.ben; p.x = G.ben.x + (i - 1) * 9; p.z = G.ben.z + 10; filoGuc(p); p.can = p.enCan; p.kalkan = p.enKalkan; }
}
function filoGuc(p){ const i = G.ben.i; p.enCan = i.can * .8; p.enKalkan = i.kalkan * .8; p.vol = i.hasar * .5; p.hizi = i.hiz * 1.06; p.can = Math.min(p.can, p.enCan); p.kalkan = Math.min(p.kalkan, p.enKalkan); }
function kutuKoy(){ const y = bosYer(); G.kutu.push({x: y.x, z: y.z, g: 0, t: rnd(0, 6)}); }

/* ---------- vuruş ---------- */
function yazi(x, z, s, css, b = 1){ if(S.ayar.sayi && G.yazi.length < 60) G.yazi.push({x: x + rnd(-2, 2), z: z - 2, s, css, t: 0, b, d: rnd(-9, 9)}); }
// n demetlik bir salvo; hasarı ilk demet taşır
function volta(p, h, has, renk, n, ek = {}){
  const a = Math.atan2(h.x - p.x, h.z - p.z), c = Math.cos(p.a), s = Math.sin(p.a);
  for(let i = 0; i < n; i++){
    const q = p.namlu ? p.namlu[i % p.namlu.length] : [(i - (n - 1) / 2) * p.r * .5, p.r * .6], g = (i / (p.namlu ? p.namlu.length : 9) | 0) * 3.2;
    G.mermi.push({x: p.x + c * q[0] + s * q[1] - Math.sin(a) * g, z: p.z - s * q[0] + c * q[1] - Math.cos(a) * g, a, h, kim: p, v: 125, r: renk, boy: 2.5, has: i ? 0 : has, t: 0, ky: (i % 2 ? 1 : -1) * Math.min(h.r * .4, 1.6), ...ek});
  }
}
function vur(h, d, kim, m = {}){
  if(h.olu || d <= 0 || h.uzak) return;
  if(h.pilot){ if(h.kubbe > 0){ if(h.ben) yazi(h.x, h.z, 'kalkan', '#8fd0ff'); return; } if(guvende(h) && h.atesT > 5) return; }
  d *= rnd(.88, 1.12); const kd = Math.min(h.kalkan, d * .8); h.kalkan -= kd; h.can -= d - kd; h.vurT = 0; const a = kim ? Math.atan2(kim.x - h.x, kim.z - h.z) : 0;
  if(kd > 0){ if(!(h.kT > G.t)){ h.kT = G.t + .28; M.efekt(4, h.x, 0, h.z, h.r * 1.55, h.pilot ? C(.4, 1.3, 2.6) : C(.5, 1.2, 2.2), h.ben ? .62 : .5, .42, {bag: h, p: Math.PI - a}); } } else M.kivilcim(h.x + Math.sin(a) * h.r * .6, h.z + Math.cos(a) * h.r * .6, a, C(1, .55, .2), 3);
  if(h.ben || (kim && (kim.ben || kim.dost))) yazi(h.x, h.z, say(d), h.ben ? '#ff5a4a' : kim.ben ? m.css || '#ff8a5a' : '#c9b48a', kim && kim.ben ? 1.15 : 1);
  if(!h.pilot){
    if(kim && kim.pilot){ h.pay.set(kim, (h.pay.get(kim) || 0) + d); if(!h.kin || Math.random() < .12) h.kin = kim; if(G.etk && h.ek) G.etk.has.set(kim, (G.etk.has.get(kim) || 0) + d); if(kim.ben) S.ist.hasar += d; }
  } else if(h.ben){ M.yara(Math.min(.6, d / h.enCan * 3)); sarsinti = Math.min(1, sarsinti + d / h.enCan * 4); SES.yara(); if(!h.hedef && M.dokunmatik && !G.hedefN && !gir.x && !gir.z && kim && !kim.pilot && !kim.olu) kilitle(kim); }
  if(m.em && kim){ const e = Math.min(kim.enKalkan - kim.kalkan, d * m.em); if(e > 0){ kim.kalkan += e; yazi(kim.x, kim.z, '+' + say(e), '#6fb8ff', .9); } }
  if(h.can <= 0){ h.can = 0; h.olu = 1; if(h.pilot) pilotOldu(h); else dusmanOldu(h); }
}
// başka bir oyuncunun verdiği hasar; bitir: o oyuncu yaratığı yok etti
function uzakVur(e, d, p, bitir){
  if(e.olu) return; d = bitir ? e.can + e.kalkan : Math.min(d, e.can + e.kalkan); e.pay.set(p, (e.pay.get(p) || 0) + d); e.vurT = 0; if(G.etk && e.ek) G.etk.has.set(p, (G.etk.has.get(p) || 0) + d); const kd = bitir ? e.kalkan : Math.min(e.kalkan, d * .8); e.kalkan -= kd; e.can -= d - kd; if(bitir || e.can <= 0){ e.can = 0; e.olu = 1; dusmanOldu(e); }
}
function dusmanOldu(e){
  const b = e.r / 2.4, u = uz(e, G.ben); M.patla(e.x, e.z, b, e.t === 'golge' ? C(.8, .3, 1.2) : undefined); M.molozEkle(e.x, e.z, 5 + b * 5 | 0, C(.5, .44, .4), 14); if(u < 60) SES.patla(b); M.sahne.remove(e.g); if(u < 45) sarsinti = Math.min(1.2, sarsinti + b * .12);
  let t = 0, n = 0, n0 = 0, yr = 0; for(const [k, v] of e.pay){ t += v; if(!k.uzak) yr += v; if(k.ben || k.dost) n0 += v; if(k.ben || k.dost || (k.uzak && EKIP.ekipte(k.id))) n += v; } const pay = t ? n / t : 0, D = e.T, tak_ = EKIP.yakin(120), ben_ = t && n0 / t > .02; if(e.no != null && yr > 0){ G.oldu.push([e.no, e.gen]); if(G.oldu.length > 5) G.oldu.shift(); }
  // ekip arkadaşının avı: yakındaysan yarım tecrübe
  if(!ben_ && pay > .02 && D.kr && u < 90){ const c = (pay >= .5 ? 1 : pay) * (e.lord ? 6 : 1); odul({xp: D.xp * c * .5}, e.ad + ', ekip payı'); gorevOlay('ekip'); }
  if(ben_ && D.kr){ if(tak_) gorevOlay('ekip');
    const c = (pay >= .5 ? 1 : pay) * (e.lord ? 6 : 1); odul({kr: D.kr * c * G.ben.i.kazanc, xp: D.xp * c * (1 + .1 * tak_), ke: D.ke * c, sn: D.sn * c}, e.ad + ' yok edildi', e); S.ist.yok++; S.ist.tur[e.t] = (S.ist.tur[e.t] || 0) + 1; gorevOlay('yok', e.t);
    if(e.lord){ S.ist.lord++; gorevOlay('lord'); haber(e.ad + ' düştü', 'Ganimetin tamamı senin.'); SES.zafer(); }
    for(const k in D.cv) G.cev.push({x: e.x + rnd(-3, 3), z: e.z + rnd(-3, 3), k, n: D.cv[k] * (e.lord ? 5 : 1), t: 0});
  }
  if(G.ben.hedef === e) kilitle(null); if(e.ek) etkinlikOldu(e); else G.dogan.push({t: e.t, s: e.lord ? 120 : rnd(8, 12), l: e.lord, no: e.no, gen: e.gen + 1});
}
function pilotOldu(p){
  M.patla(p.x, p.z, 2.4); M.molozEkle(p.x, p.z, 14, C(.6, .55, .5), 16); p.g.visible = false; p.dronlar.forEach(d => d.visible = false); p.iz.forEach(i => i.m.visible = false);
  if(p.ben){ S.ist.olum++; SES.bogur(); rota = null; kilitle(null); G.hedefN = null; p.oluT = 1.3; } else p.dogT = 13;
}
function dirilt(p, yer){ p.olu = 0; p.can = p.enCan; p.kalkan = p.enKalkan; p.g.visible = true; p.dronlar.forEach(d => d.visible = true); p.iz.forEach(i => { i.m.visible = true; i.sifirla(); }); if(yer){ p.x = yer.x; p.z = yer.z; } p.vx = p.vz = 0; p.hedef = null; p.atesT = 9; }
function odul(o, ne, e){ if(o.xp) o.xp *= 1 + .03 * S.yt.x;
  const y = [], s0 = SV(); for(const [k, s, ad] of [['kr', 'kredi', 'Kredi'], ['xp', 'xp', 'Tecrübe'], ['ke', 'kehribar', 'Kehribar'], ['sn', 'san', 'Şan'], ['mu', 'muhur', 'Mühür']]){ const n = Math.round(o[k] || 0); if(n){ S[s] += n; y.push(`+${say(n)} ${ad}`); } }
  akis(`${ne}  ${y.join('  ')}`); if(e && o.kr) yazi(e.x, e.z + 3, '+' + say(o.kr) + ' kredi', '#ffd27a'); if(SV() > s0) seviyeOldu();
}
function seviyeOldu(){
  const n = SV(), y = [...HARITA.filter(h => h.sv === n).map(h => h.ad + ' açıldı'), ...GEMILER.filter(g => g.sv === n).map(g => g.ad + ' markette')]; if([2, 5, 9].includes(n)){ y.push('Filona bir pilot daha katıldı'); G.filoYenile = 1; }
  y.push('1 yetenek puanı'); haber('Seviye ' + n, y.join(' · ') || 'Yeni donanım için markete bak.'); SES.zafer(); M.efekt(1, G.ben.x, .2, G.ben.z, 8, C(1, .7, .2), 3, 1, {buyu: 3});
}
function gorevOlay(t, k, n = 1){ ekOlay(t, k, n);
  const g = GOREV[S.gor]; if(!g || g.t !== t || (g.k != null && g.k !== k)) return; S.gi += n;
  if(S.gi >= g.n){ S.gor++; S.gi = 0; for(const c in g.cep || {}) S.cep[c] += g.cep[c]; odul({kr: g.kr, ke: g.ke}, 'Görev tamam: ' + g.ad); haber('Görev tamam', `${g.ad}. Ödül: ${say(g.kr)} kredi, ${g.ke} kehribar${g.cep ? ', cephane' : ''}`); SES.zafer(); G.gorBak = G.t + 2; kaydet(); }
  gorevCiz(); cubukCiz();
}
// günlük ve haftalık görevler; n. günün görevleri herkeste aynıdır
function ekYenile(){ const g = Math.floor((AG.simdi() + 108e5) / 864e5), h = Math.floor((g + 3) / 7); if(S.gun.g !== g) S.gun = {g, i: [0, 0, 0]}; if(S.haf.h !== h) S.haf = {h, i: [0, 0, 0]}; }
function ekGorev(){
  ekYenile(); const n = SV(), u = HARITA.reduce((m, h, i) => h.sv <= n ? i : m, 0), y = [...new Set(HARITA.slice(0, u + 1).flatMap(h => Object.keys(h.yar)))].slice(-3), g = S.gun.g, t = y[g % y.length], xp = Math.round(400 + (ESIK(n + 1) - ESIK(n)) * .1), kr = 4000 * (u + 1);
  const D = [{ad: `${8 + g % 3 * 4} ${TUR[t].ad} yok et`, t: 'yok', k: t, n: 8 + g % 3 * 4}, g % 2 ? {ad: '12 kargo kutusu topla', t: 'kutu', n: 12} : {ad: '30 yaratık yok et', t: 'yok', n: 30}, g % 3 ? {ad: 'Bir korsan baskını tamamla', t: 'etk', n: 1} : {ad: 'Bir Lord yok et', t: 'lord', n: 1}].map((q, i) => ({...q, i, d: S.gun, xp, kr, ke: 40}));
  const W = [{ad: '200 yaratık yok et', t: 'yok', n: 200}, {ad: '8 korsan baskını tamamla', t: 'etk', n: 8}, {ad: 'Ekibinle 60 yaratık avla', t: 'ekip', n: 60}].map((q, i) => ({...q, i, d: S.haf, xp: xp * 4, kr: kr * 5, ke: 250})); return [D, W];
}
function ekOlay(t, k, n){ for(const [s, L] of ekGorev().entries()) for(const q of L) if(q.t === t && (q.k == null || q.k === k) && q.d.i[q.i] < q.n && (q.d.i[q.i] += n) >= q.n){ q.d.i[q.i] = q.n; odul({kr: q.kr, xp: q.xp, ke: q.ke}, (s ? 'Haftalık' : 'Günlük') + ' görev tamam: ' + q.ad); SES.zafer(); } }
// önceden yapılmış işler yeni göreve sayılır
function gorevBak(){ const g = GOREV[S.gor]; if(!g) return; if(g.t === 'git' && S.harita === g.k) gorevOlay('git', g.k); else if(g.t === 'gemi' && S.gemiler.length > 1) gorevOlay('gemi'); else if(g.t === 'dron' && S.dron) gorevOlay('dron'); }

/* ---------- oyuncu ---------- */
function kilitle(h){ const p = G.ben; if(p.hedef !== h){ p.hedef = h; p.birak = 0; p.yaklas = 1; if(h) SES.tik(); } }
function yakinHedef(){ const p = G.ben; let e = null, u = 70; for(const d of G.dusman){ if(d.olu || d === p.hedef) continue; const k = uz(d, p) - (d.kin === p ? 14 : 0); if(k < u){ u = k; e = d; } } return e; }
function yetenek(k){
  const p = G && G.ben; if(!p || p.olu || menuAc || G.gidis) return;
  if(CEP[k]){ if(k !== 'x1' && !(S.cep[k] > 0)) return uyar(CEP[k].ad + ' yok. Marketten alabilirsin.'); S.sec = k; SES.tik(); cubukCiz(); return; }
  if(p.bk[k] > 0) return;
  if(k === 'roket'){
    if(!p.hedef || p.hedef.olu) kilitle(yakinHedef()); const h = p.hedef; if(!h) return uyar('Yakında hedef yok.'); if(uz(h, p) > p.i.menzil + 14 + h.r) return uyar('Hedef roket için uzak.');
    if(!S.cep[S.rok]) S.rok = ['r3', 'r2', 'r1'].find(r => S.cep[r] > 0) || S.rok; if(!S.cep[S.rok]) return uyar('Roketin kalmadı. Marketten alabilirsin.');
    S.cep[S.rok]--; const R = ROKET[S.rok]; G.mermi.push({x: p.x, z: p.z, a: p.a, h, kim: p, v: 40, r: C(5, 2, .6), boy: 1.6, has: R.g, alan: R.alan, rok: 1, t: 0, css: '#ffd27a'}); p.bk.roket = 2.6; p.atesT = 0; SES.roket(); return;
  }
  if(k === 'onar'){ if(p.can >= p.enCan * .995) return uyar('Gövden sağlam.'); p.onar = 5; }
  if(k === 'kubbe'){ p.kubbe = 3.5; SES.kubbe(); }
  if(k === 'sis'){ p.gizli = 5; for(const e of G.dusman) if(e.kin === p) e.kin = null; for(let i = 0; i < 26; i++) M.parca(p.x, 0, p.z, rnd(-16, 16), rnd(-2, 6), rnd(-16, 16), C(.5, .9, 1), 2.4, 1.6, rnd(.5, 1.4)); SES.atil(); }
  if(k === 'itici'){ p.hizli = 4; SES.atil(); M.efekt(1, p.x, 0, p.z, 4, C(1, .7, .3), 2, .5, {buyu: 2}); }
  p.bk[k] = YET[k].sure;
}
function konfig(c = 1 - S.cf){ if((G.cfT || 0) > G.t) return uyar('Konfigürasyon için biraz bekle.'); S.cf = c; benKur(); G.cfT = G.t + 5; uyar(`Konfigürasyon ${c + 1}`); cubukCiz(); }
function atla(){
  const p = G.ben, g = gecYakin(p, 13); if(!g || p.olu || G.gidis) return; const h = HARITA[g.hd];
  if(SV() < h.sv){ rota = null; return uyar(`${h.ad} için seviye ${h.sv} gerekir, sen seviye ${SV()}`); }
  G.gidis = {t: 0, g}; G.hedefN = null; SES.atil(); M.efekt(1, g.x, 0, g.z, 6, C(.4, 1.4, 2.4), 4, 1, {buyu: 2.4}); $('perde').classList.add('ac');
}
// a'dan b'ye giderken ilk atlanacak harita
function rotaBul(a, b){ const on = {[a]: -1}, k = [a]; while(k.length){ const n = k.shift(); if(n === b) break; for(const [, , h] of HARITA[n].gec) if(!(h in on) && HARITA[h].sv <= SV()){ on[h] = n; k.push(h); } } if(!(b in on)) return null; let n = b; while(on[n] !== a && on[n] !== -1) n = on[n]; return n; }
function it(p, tx, tz, hiz, dt, iv = 4){ p.vx += (tx * hiz - p.vx) * Math.min(1, dt * iv); p.vz += (tz * hiz - p.vz) * Math.min(1, dt * iv); p.x = kis(p.x + p.vx * dt, -EN / 2, EN / 2); p.z = kis(p.z + p.vz * dt, -BOY / 2, BOY / 2); }
function pilotCiz(p, dt, bak){
  const v = Math.hypot(p.vx, p.vz), e = p.a, g = p.g; p.a = don(p.a, bak, dt * (p.ben ? 7 : 4.5)); p.yat += (kis(aciF(e, p.a) / Math.max(dt, .001) * -.22, -.6, .6) - p.yat) * Math.min(1, dt * 6);
  g.position.set(p.x, Math.sin(G.t * 1.3 + p.acik) * .25, p.z); g.rotation.y = p.a; g.userData.ic.rotation.z = p.yat; const k = .25 + v / 34 + (p.hizli > 0 ? .7 : 0); for(const a of g.userData.alev) a.scale.set(1, 1, k * rnd(.9, 1.1));
  const c = Math.cos(p.a), s = Math.sin(p.a), o = p.ben ? 1 : .95; p.iz.forEach((z, i) => { const q = g.userData.iz[i]; z.yurut(p.x + (c * q[0] + s * q[1]) * o, p.z + (-s * q[0] + c * q[1]) * o, dt); });
  const n = p.dronlar.length; p.dronlar.forEach((d, i) => { const a = p.a + Math.PI + (i - (n - 1) / 2) * Math.min(.62, 4.4 / n), R = p.r + 4.4 + (i % 2) * 1.5, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R, w = Math.min(1, dt * 9), q = d.position; q.x += (x - q.x) * w; q.z += (z - q.z) * w; if(uz(q, p) > 40){ q.x = x; q.z = z; } q.y = .4 + Math.sin(G.t * 2 + i) * .3; d.rotation.y = p.a; });
}
function toparla(p, dt){
  for(const k of ['kubbe', 'gizli', 'hizli']) p[k] = Math.max(0, p[k] - dt); p.atesT += dt; p.vurT += dt;
  if(p.onar > 0){ p.onar -= dt; const e = Math.min(p.enCan - p.can, p.enCan * .1 * dt); p.can += e; if((p.onY = (p.onY || 0) + e) > p.enCan * .05){ yazi(p.x, p.z, '+' + say(p.onY), '#6ff09a'); p.onY = 0; } }
  const us = guvende(p) && p.atesT > 4; if(p.vurT > 8 || us) p.kalkan = Math.min(p.enKalkan, p.kalkan + p.enKalkan * (us ? .2 : .08) * dt); if(us || p.vurT > 14) p.can = Math.min(p.enCan, p.can + p.enCan * (us ? .12 : .02) * dt);
}
function benAdim(p, dt){
  toparla(p, dt); for(const k in p.bk) p.bk[k] = Math.max(0, p.bk[k] - dt);
  if(S.cila > 0 && (S.cila -= dt) <= 0){ S.cila = 0; p.i = istat(); akis('Lazer cilası bitti'); }
  let tx = 0, tz = 0; const j = gir.x || gir.z; if(j){ tx = gir.x; tz = gir.z; G.hedefN = null; rota = null; } else if(gir.bas && gir.n){ G.hedefN = gir.n; rota = null; }
  if(rota != null){ if(rota === S.harita) rota = null; else { const n = rotaBul(S.harita, rota), g = G.gec.find(q => q.hd === n); if(!g) rota = null; else if(uz(g, p) < 8){ atla(); if(G.gidis) return; } else G.hedefN = {x: g.x, z: g.z}; } }
  if(p.hedef && (p.hedef.olu || uz(p.hedef, p) > 115)) kilitle(null); const h = p.hedef;
  if(!j && G.hedefN){ const u = uz(G.hedefN, p); if(u < 1.4) G.hedefN = null; else { const k = Math.min(1, u / 7); tx = (G.hedefN.x - p.x) / u * k; tz = (G.hedefN.z - p.z) / u * k; } }
  else if(!j && h && p.yaklas && !p.birak){ const u = uz(h, p), m = p.i.menzil * .72 + h.r; if(u > m){ const k = Math.min(1, (u - m) / 5); tx = (h.x - p.x) / u * k; tz = (h.z - p.z) / u * k; } }
  it(p, tx, tz, p.i.hiz * (p.hizli > 0 ? 1.6 : 1), dt); p.ates -= dt; const ic = p.icerde = h && !p.birak && uz(h, p) < p.i.menzil + h.r;
  if(ic && p.ates <= 0 && p.i.laz){
    const c = CEP[S.sec]; volta(p, h, p.i.hasar * c.c, c.r, kis(Math.ceil(p.i.laz / 3) * 2, 2, 8), {css: c.css, em: c.em}); p.ates = .9; p.atesT = 0; SES.lazer(.9);
    if(S.sec !== 'x1' && (S.cep[S.sec] = Math.max(0, S.cep[S.sec] - p.i.laz)) === 0){ uyar(c.ad + ' bitti, kızıl demete geçildi.'); S.sec = 'x1'; cubukCiz(); }
  }
  pilotCiz(p, dt, ic ? Math.atan2(h.x - p.x, h.z - p.z) : Math.hypot(p.vx, p.vz) > 2 ? Math.atan2(p.vx, p.vz) : p.a);
  if(p.kubbe > 0 && !(p.kbT > G.t)){ p.kbT = G.t + .22; M.efekt(4, p.x, 0, p.z, p.r * 1.9, C(.5, 1.8, 3.4), 2, .5, {bag: p, p: rnd(0, 6)}); }
  for(const k of G.kutu) if(uz(k, p) < 5 + p.r * .4){ k.g = 1; S.ist.kutu++; const n = S.harita + 1; odul({kr: 400 * n, ke: 15 + 5 * n}, 'Kargo kutusu'); gorevOlay('kutu'); SES.al(); M.efekt(2, k.x, 0, k.z, 6, C(1, .75, .2), 2.4, .4); }
  if(G.kutu.some(k => k.g)){ G.kutu = G.kutu.filter(k => !k.g); while(G.kutu.length < H().kut) kutuKoy(); }
  for(const c of G.cev){ c.t += dt; const u = uz(c, p); if(u < 13){ const yer = p.i.kargo - S.kargo.demir - S.kargo.kobalt - S.kargo.safir; if(yer <= 0){ if(!(G.dolu > G.t)){ G.dolu = G.t + 20; uyar('Kargo dolu. Menüdeki Kargo bölümünden sat.'); } continue; } c.x += (p.x - c.x) * dt * 6; c.z += (p.z - c.z) * dt * 6; if(u < 3.5){ const n = Math.min(yer, c.n); S.kargo[c.k] += n; c.bit = 1; akis(`+${n} ${CEVHER[c.k].ad}`); SES.al(); } } }
  G.cev = G.cev.filter(c => !c.bit && c.t < 90);
}
function botAdim(p, dt){
  toparla(p, dt); p.ates -= dt; let h = p.hedef, tx = 0, tz = 0, bak = null; if(h && (h.olu || uz(h, p) > 170)) h = p.hedef = null;
  const git = (x, z, dur) => { const u = Math.hypot(x - p.x, z - p.z) || 1; if(u > dur){ const k = Math.min(1, (u - dur) / 6); tx = (x - p.x) / u * k; tz = (z - p.z) / u * k; } }, E = G.etk && G.etk.evre !== 'bekle';
  if(p.dost){ const l = p.lider; h = p.hedef = !l.olu && l.hedef && !l.birak && (l.icerde || l.atesT < 3) ? l.hedef : null; if(!h){ const a = l.a + Math.PI + (p.sira - .5) * .8, R = 14 + p.sira * 3; git(l.x + Math.sin(a) * R, l.z + Math.cos(a) * R, 1.5); if(uz(l, p) > 95){ p.x = l.x - 12; p.z = l.z + 12; p.iz.forEach(i => i.sifirla()); } } }
  else { if(p.can < p.enCan * .3) p.kac = 1;
    if(p.kac){ h = p.hedef = null; const g = G.gec.reduce((a, b) => uz(a, p) < uz(b, p) ? a : b); git(g.x + 4, g.z + 4, 3); if(p.can > p.enCan * .95) p.kac = 0; }
    else if(!h){ p.ara = (p.ara || 0) - dt; if(p.ara <= 0){ p.ara = rnd(1, 4); let u = E ? 500 : 130; for(const e of G.dusman){ if(e.olu || e.lord || (e.agT && G.t - e.agT < 3) || (E && !e.ek) || (!e.ek && G.ben.hedef === e)) continue; const k = uz(e, p) + (e.kin && !e.ek ? 80 : 0); if(k < u){ u = k; p.hedef = e; } } } if(!p.yol || uz(p.yol, p) < 5) p.yol = bosYer(); git(p.yol.x, p.yol.z, 1); } }
  if(h){ const u = uz(h, p), m = 24 + h.r; if(u > m) git(h.x, h.z, m - 1); else { const a = Math.atan2(p.x - h.x, p.z - h.z) + (p.acik > 3 ? .5 : -.5); git(h.x + Math.sin(a) * (m - 4), h.z + Math.cos(a) * (m - 4), .5); tx *= .6; tz *= .6; }
    if(u < m + 8){ bak = Math.atan2(h.x - p.x, h.z - p.z); if(p.ates <= 0){ p.ates = rnd(.85, 1.1); p.atesT = 0; volta(p, h, h.ek && G.etk ? G.etk.botC : p.vol, p.dost ? CEP.x2.r : CEP[['x1', 'x2', 'x3'][p.acik / 2.1 | 0] || 'x1'].r, p.gemi > 2 ? 4 : 2); if(uz(p, G.ben) < 45) SES.lazer(.35); } } }
  for(const q of G.pilot) if(q !== p && !q.olu){ const u = uz(q, p); if(u < 9 && u > .01){ tx += (p.x - q.x) / u * .5; tz += (p.z - q.z) / u * .5; } }
  it(p, tx, tz, p.hizi, dt, 2.6); pilotCiz(p, dt, bak != null ? bak : Math.hypot(p.vx, p.vz) > 2 ? Math.atan2(p.vx, p.vz) : p.a);
}

/* ---------- yaratıklar ---------- */
const vurulur = p => p && !p.olu && !(p.gizli > 0) && !(guvende(p) && p.atesT > 5);
function dusmanAdim(e, dt){
  const D = e.T; e.vurT += dt; let k = e.kin; if(k && (!vurulur(k) || (!e.ek && (uz(e, k) > 75 || uz(e, e.ev) > 130)))) k = e.kin = null;
  if(!k){
    e.ara = (e.ara || rnd(0, .6)) - dt; if(e.ara <= 0){ e.ara = .6; if(D.sal || e.lord){ let u = e.ek ? 500 : 27; for(const p of G.pilot) if(vurulur(p)){ const d = uz(e, p); if(d < u){ u = d; e.kin = p; } } } }
    if(e.vurT > 12 && !e.ek){ e.can = Math.min(e.enCan, e.can + e.enCan * .08 * dt); e.kalkan = Math.min(e.enKalkan, e.kalkan + e.enKalkan * .1 * dt); if(e.can === e.enCan) e.pay.clear(); }
  }
  let tx = 0, tz = 0, hz = D.hiz, bak = null; const git = q => { const u = uz(q, e) || 1; tx = (q.x - e.x) / u; tz = (q.z - e.z) / u; return u; }, yana = c => { [tx, tz] = [-tz * e.yon, tx * e.yon]; hz *= c; };
  if(e.t === 'kamikaze'){ if(k){ const u = git(k); hz = 22 + Math.min(8, e.yas = (e.yas || 0) + dt); if(u < k.r + 2.6){ M.patla(e.x, e.z, 2.2); SES.patla(2); e.olu = 1; M.sahne.remove(e.g); if(G.ben.hedef === e) kilitle(null); vur(k, e.has, e); return; } } }
  else if(e.t === 'karakol') karakolAdim(e, dt);
  else if(e.t === 'komutan'){ const r = komutanAdim(e, dt); if(e.olu) return; if(r) [tx, tz, hz] = r; else if(k && git(k) < 26) yana(.7); }
  else if(k){ const u = git(k), m = (e.t === 'dikenli' || e.t === 'burc' ? 20 : 17) + e.r; if(u < m - 4){ tx *= -1; tz *= -1; } else if(u < m + 3) yana(.55); if(Math.random() < dt * .25) e.yon *= -1; }
  else if(!e.ek){
    if(!e.yol || uz(e.yol, e) < 3){ if((e.bek = (e.bek || 0) - dt) <= 0){ e.yol = {x: kis(e.ev.x + rnd(-30, 30), -EN / 2 + 8, EN / 2 - 8), z: kis(e.ev.z + rnd(-30, 30), -BOY / 2 + 8, BOY / 2 - 8)}; e.bek = rnd(.5, 4); if(usUz(e.yol) < 72 || gecYakin(e.yol, 20)) e.yol = null; } }
    if(e.yol && uz(e.yol, e) > 3){ git(e.yol); hz *= .35; }
  }
  if(e.agT && G.t - e.agT < 1.2){ const w = Math.min(1, dt * 4); e.x += (e.agX - e.x) * w; e.z += (e.agZ - e.z) * w; hz = 0; }
  if(hz){ for(const q of G.dusman) if(q !== e && !q.olu){ const u = uz(q, e), m = (q.r + e.r) * 1.05; if(u < m && u > .01){ tx += (e.x - q.x) / u * .9; tz += (e.z - q.z) / u * .9; } } it(e, tx, tz, hz, dt, 2.2); }
  if(k && D.say && e.t !== 'karakol'){ bak = Math.atan2(k.x - e.x, k.z - e.z); e.ates -= dt; if(e.ates <= 0 && uz(e, k) < 34 + e.r){ e.ates = rnd(1.1, 1.5); volta(e, k, e.has, D.renk, D.say, {v: 85, boy: 1.9}); if(uz(e, G.ben) < 50) SES.lazer(.4); } } else if(Math.hypot(e.vx, e.vz) > 1) bak = Math.atan2(e.vx, e.vz);
  const dn = {sonda: .7, dikenli: .7, burc: .25, karakol: .05, kamikaze: 4}[e.t]; if(dn) e.a += dt * dn; else if(bak != null) e.a = don(e.a, bak, dt * (e.t === 'komutan' ? 1.4 : 3));
  e.g.position.set(e.x, Math.sin(G.t + e.acik) * .4 - (e.t === 'karakol' ? 5 : 0), e.z); e.g.rotation.y = e.a; if(e.t === 'dikenli' || e.t === 'kamikaze') e.g.userData.ic.rotation.x += dt * .5;
}

/* ---------- korsan baskını: dört dalga, karakol, kaçan komutan ---------- */
// Ekipte baskın herkes için ortaktır: yeri ve saati ekip numarasıyla sunucu saatinden bulunur. Baskının
// hangi aşamada olduğu konum kaydıyla yayılır (AG); geride kalan ya da sonra gelen öndekine yetişir.
let etkBitti = null, etkDuyuru = null;
function etkinlikSaat(dt){
  if(G.etk) return; const o = EKIP.baskin();
  if(o){
    if(etkBitti === o.id || o.t < -300){ etkYer = null; return; } etkYer = o.yer; etkT = o.t;
    if(etkDuyuru !== o.id){ etkDuyuru = o.id; telsiz('Keşif', `Ekip baskını: ${HARITA[o.yer].ad}.`); haber('Ekip baskını', `${HARITA[o.yer].ad}${o.t > 0 ? `, ${Math.ceil(o.t)} saniye sonra` : ', başladı'}`); SES.uyari(); }
    if(o.t <= 0 && o.yer === S.harita) etkinlikKur(o.id); return;
  }
  etkT -= dt;
  if(etkYer == null && etkT < 60){ const a = HARITA.map((h, i) => i).filter(i => i > 0 && HARITA[i].sv <= SV()); etkYer = a[a.length - 1 - (a.length > 2 ? Math.random() * 2 | 0 : 0)]; telsiz('Keşif', `Korsan izi: ${HARITA[etkYer].ad}. Baskın bir dakika içinde.`); haber('Korsanlar yaklaşıyor', `${HARITA[etkYer].ad}, bir dakika sonra`); SES.uyari(); }
  if(etkT <= 0 && etkYer === S.harita) etkinlikKur(); else if(etkT < -420){ etkYer = null; etkT = 200; telsiz('Keşif', 'Korsanlar geri çekildi.'); }
}
const etkGuc = () => Math.max(G.ben.i.hasar * 2, TUR[Object.keys(H().yar)[0]].can / 6);
function etkinlikKur(ortak){
  const p = G.ben, gc = etkGuc(); G.etk = {x: 0, z: 0, evre: 'bekle', dalga: 0, t: 9, has: new Map(), guc: gc, gc: gc * .42, dy: p.enCan + p.enKalkan, botC: gc * .34, sure: 0, ort: ortak != null, id: ortak != null ? ortak : 1000 + Math.random() * 8999 | 0, yn: 0};
  for(let i = 0; i < 1; i++){ const b = botKur(H().sv + 3), g = sec(G.gec); b.x = g.x + rnd(-9, 9); b.z = g.z + rnd(-9, 9); b.konuk = 1; }
  for(const b of G.pilot) G.etk.has.set(b, 0); haber(ortak != null ? 'Ekip baskını' : 'Korsan baskını', 'Haritanın ortasına git. Dört dalga, ardından karakol ve komutan.'); SES.uyari();
}
// ilk: ilk korsanın numarası. Yer numaradan bulunur, böylece ekipte herkeste aynıdır
function korsanSal(n, ilk, c = 7, yakin){ const E = G.etk, r = k => { const s = Math.sin(k * 12.9898 + E.id * 78.233) * 43758.5453; return s - Math.floor(s); }; for(let i = 0; i < n; i++){ const no = ilk + i, a = r(no) * 6.28, R = yakin ? 24 : 30 + r(no + .5) * 22; dusmanKur('korsan', E.x + Math.sin(a) * R, E.z + Math.cos(a) * R, {can: E.gc * c, has: E.dy * .0055, ek: 1, no, gen: E.id}); } }
// baskını verilen aşamaya getirir: 1-4 dalga, 5 karakol, 6 ara, 7 komutan
const etkAsama = () => { const E = G.etk; return {bekle: 0, dalga: E.dalga, karakol: 5, ara: 6, komutan: 7}[E.evre]; };
function etkinlikAsama(n){
  const E = G.etk; for(const e of G.dusman) if(e.ek && !e.olu){ e.olu = 1; M.sahne.remove(e.g); if(G.ben.hedef === e) kilitle(null); } E.k = null;
  if(n < 5){ const a = 4 + n * 2; E.evre = 'dalga'; E.dalga = n; korsanSal(a, 1000 + n * 30); haber(n + '. dalga', a + ' korsan'); SES.uyari(); }
  else if(n === 5){ E.evre = 'karakol'; E.k = dusmanKur('karakol', E.x, E.z, {can: E.gc * 230, has: E.dy * .014, ek: 1, no: 1300, gen: E.id}); haber('Korsan karakolu ortaya çıktı', 'Önce kalkanını düşür, sonra gövdesini dağıt.'); SES.bogur(); M.sok(E.x, E.z, 2.4); }
  else if(n === 6){ E.evre = 'ara'; E.t = 6; }
  else { E.evre = 'komutan'; E.k = dusmanKur('komutan', E.x, E.z - 20, {can: E.gc * 300, has: E.dy * .01, ek: 1, hT: 8, no: 1301, gen: E.id}); haber('Kızıl Komutan sıkıştı', 'Kırmızı küreler kamikazedir, uzak dur ya da vur.'); SES.bogur(); M.sok(E.x, E.z, 2.4); }
}
// ekip arkadaşından gelen baskın durumu
function etkinlikEs(p, d){
  const [n, id, gc] = d, o = EKIP.baskin(); p.bas = {n, id, t: G.t}; if(!EKIP.ekipte(p.id) || etkBitti === id) return;
  if(!G.etk){ if(n < 8 && o && o.id === id && !G.ben.olu && !G.gidis) etkinlikKur(id); else return; } const E = G.etk; if(!E.ort || E.id !== id) return;
  if(n === 8) return etkinlikBit(false); if(gc > 0 && n > 0 && (n > etkAsama() || p.id < AG.kim()) && Math.abs(gc / E.gc - 1) > .01){ const k = gc / E.gc; E.gc = gc; for(const e of G.dusman) if(e.ek){ for(const q of ['can', 'enCan', 'kalkan', 'enKalkan']) e[q] *= k; } } if(n > etkAsama()) etkinlikAsama(n);
}
const etkUye = () => [...G.uzak.values()].filter(p => EKIP.ekipte(p.id) && p.bas && G.etk && p.bas.id === G.etk.id && G.t - p.bas.t < 20);
function etkinlikAdim(dt){
  const E = G.etk; if(!E) return; E.t -= dt; E.sure += dt; const kal = G.dusman.some(e => e.ek && !e.olu);
  if(E.evre === 'bekle' && E.t <= 0){ const u = E.ort ? etkUye() : []; if(E.t < -5 || u.every(p => p.id > AG.kim())){ E.gc = .42 * E.guc * (1 + .65 * u.length); etkinlikAsama(1); } }
  else if(E.evre === 'dalga' && !kal){ etkinlikAsama(E.dalga + 1); }
  else if(E.evre === 'ara' && E.t <= 0)etkinlikAsama(7);
}
function karakolAdim(e, dt){
  const E = G.etk; e.ates -= dt; if(e.ates <= 0){ e.ates = 1; const a = G.pilot.filter(p => vurulur(p) && uz(p, e) < 62); if(a.length) volta(e, Math.random() < .4 && a.includes(G.ben) ? G.ben : sec(a), e.has, e.T.renk, 5, {v: 70, boy: -1.1}); }
  e.hT = (e.hT == null ? 12 : e.hT) - dt; if(e.hT <= 0){ e.hT = 18; korsanSal(3, 1200 + E.yn % 90, 3, 1); E.yn += 3; } if(e.kalkan > 0 && !(e.kbT > G.t)){ e.kbT = G.t + .5; M.efekt(4, e.x, 0, e.z, 25, C(.35, 1, 2.2), .8, 1.1, {p: rnd(0, 6)}); }
}
function komutanAdim(e, dt){
  const E = G.etk;
  if(!e.kac){
    e.hT -= dt; if(e.hT <= 0){ e.hT = rnd(11, 15); haber('Kamikaze saldırısı', 'Uzaklaş ya da vur.'); SES.uyari(); for(let i = 0; i < 4; i++){ const a = i * 1.57; dusmanKur('kamikaze', e.x + Math.sin(a) * 13, e.z + Math.cos(a) * 13, {can: E.gc * 1.2, has: E.dy * .09, ek: 1, kin: i < 2 && !G.ben.olu ? G.ben : null}); } }
    if(e.can < e.enCan * .25){ e.kac = 32; const g = G.gec.reduce((a, b) => uz(a, e) > uz(b, e) ? a : b); e.git = {x: g.x, z: g.z}; haber('Komutan kaçıyor', 'Geçide ulaşmadan düşür.'); SES.uyari(); } return null;
  }
  e.kac -= dt; const u = uz(e.git, e) || 1; if(u < 8 || e.kac <= 0){ e.olu = 1; M.sahne.remove(e.g); M.efekt(1, e.x, 0, e.z, 10, C(.4, 1.4, 2.4), 4, 1, {buyu: 2}); if(G.ben.hedef === e) kilitle(null); etkinlikBit(false); return null; } return [(e.git.x - e.x) / u, (e.git.z - e.z) / u, 8.5];
}
function etkinlikOldu(e){ const E = G.etk; if(!E) return; if(e.t === 'karakol'){ E.evre = 'ara'; E.t = 6; M.patla(e.x, e.z, 7); M.sok(e.x, e.z, 2.4); SES.patla(5); haber('Karakol dağıldı', 'Komutan enkazdan çıkıyor.'); } if(e.t === 'komutan'){ M.patla(e.x, e.z, 6); M.sok(e.x, e.z, 2.4); SES.patla(5); etkinlikBit(true); } }
const etkSira = () => { const a = [...G.etk.has].sort((x, y) => y[1] - x[1]), t = a.reduce((s, x) => s + x[1], 0) || 1; return a.map(([p, h]) => ({p, h, y: h / t * 100})); };
// y: oyuncunun, ekipteyse ekibin toplam hasar payı
const etkOdul = y0 => { const y = y0 * .5; return ({mu: 30 + Math.round(y * 2), kr: Math.round((12000 + y * 500) * (S.harita + 1)), ke: 120 + 40 * S.harita, xp: Math.round((3000 + y * 150) * (S.harita + 1)), sn: 25}); };
function etkinlikBit(ok){
  for(const e of G.dusman) if(e.ek && !e.olu){ e.olu = 1; M.patla(e.x, e.z, 1.2); M.sahne.remove(e.g); if(G.ben.hedef === e) kilitle(null); }
  const E = G.etk, s = etkSira(), b = s.find(x => x.p.ben), o = etkOdul(s.reduce((t, x) => t + (x.p.ben || x.p.dost || (x.p.uzak && E.ort) ? x.y : 0), 0)); G.etkSon = null; if(E.ort){ etkBitti = E.id; G.etkSon = {id: E.id, t: G.t, ok}; } if(!ok) for(const k in o) o[k] = Math.round(o[k] / 2); G.etk = null; etkYer = null; etkT = 330; for(const p of G.pilot) if(p.konuk) p.gitti = 1;
  if(b.h > 0){ odul(o, ok ? 'Baskın ödülü' : 'Baskın ödülü (yarım)'); S.ist.etk++; gorevOlay('etk'); G.sonuc = {t: 2.2, ok, s, o}; } if(ok) SES.zafer(); kaydet();
}

/* ---------- adım ---------- */
function mermiAdim(dt){
  for(const m of G.mermi.slice()){
    m.t += dt; const h = m.h; if(h.olu || m.t > 3.5){ m.bit = 1; if(m.rok) M.patla(m.x, m.z, .8); continue; }
    if(m.rok){ m.v = Math.min(95, m.v + dt * 90); m.a = don(m.a, Math.atan2(h.x - m.x, h.z - m.z), dt * 7); M.parca(m.x, 0, m.z, rnd(-1, 1), 0, rnd(-1, 1), C(1, .5, .2), 2.4, .9, .5); }
    else { const k = m.ky || 0; m.a = Math.atan2(h.x + Math.cos(m.a) * k - m.x, h.z - Math.sin(m.a) * k - m.z); }
    m.x += Math.sin(m.a) * m.v * dt; m.z += Math.cos(m.a) * m.v * dt; if(uz(m, h) >= h.r * .7 + 1.4 + m.v * dt * .5) continue; m.bit = 1;
    if(m.rok){ M.patla(m.x, m.z, m.alan ? 2.4 : 1.3); SES.patla(1.5); if(m.alan) for(const e of G.dusman.slice()) if(e !== h && !e.olu && uz(e, h) < m.alan) vur(e, m.has * .6, m.kim, m); } else M.efekt(2, m.x, .5, m.z, 1.8, m.r, .5, .12);
    if(m.has){ vur(h, m.has, m.kim, m); if(uz(h, G.ben) < 45) SES.isabet(); }
  }
  G.mermi = G.mermi.filter(m => !m.bit);
}
let telsizN = 0, telsizT = 9, kayT = 12;
const TELSIZ = [h => `${h.ad} bugün kalabalık.`, () => 'Lordu gören var mı?', () => `${sec([...'ABCDEFGH'])}${1 + (Math.random() * 5 | 0)} karesinde kutu var.`, () => 'Yeşil demet bitti, üsse dönüyorum.', () => 'İkinci konfigürasyonu hıza ayırdım, çok rahat.', () => 'Baskında karakolda buluşalım.', h => `${TUR[Object.keys(h.yar).pop()].ad} avına çıkıyorum.`, () => 'Kalkan bitince geçide sığının.', () => 'Kamikazeler yaklaşınca itici kullanın.'];
function adim(dt){
  G.t += dt; S.ist.sure += dt; let p = G.ben;
  if(G.gidis){ const d = G.gidis; d.t += dt; p.x += (d.g.x - p.x) * dt * 4; p.z += (d.g.z - p.z) * dt * 4; pilotCiz(p, dt, p.a); if(d.t > .75){ haritaGir(d.g.hd, S.harita); $('perde').classList.remove('ac'); } return; }
  if(G.filoYenile){ G.filoYenile = 0; filoKur(); } if(G.gorBak && G.t > G.gorBak){ G.gorBak = 0; gorevBak(); }
  if(!p.olu) benAdim(p, dt); else if(p.oluT > 0 && (p.oluT -= dt) <= 0) oluPencere(); if(G.gidis) return; if(G.sonuc && (G.sonuc.t -= dt) <= 0){ const s = G.sonuc; G.sonuc = null; etkPencere(s); }
  for(const q of G.pilot.slice()){ if(q.ben) continue; if(q.olu){ q.dogT -= dt; if(q.dogT <= 0) dirilt(q, q.dost ? {x: p.x - 14, z: p.z + 10} : sec(G.gec)); } else botAdim(q, dt); }
  for(const e of G.dusman.slice()) if(!e.olu) dusmanAdim(e, dt); AG.adim(dt); mermiAdim(dt); etkinlikAdim(dt); etkinlikSaat(dt); G.dusman = G.dusman.filter(e => !e.olu);
  if(G.pilot.some(q => q.gitti)){ G.pilot.filter(q => q.gitti).forEach(pilotSil); G.pilot = G.pilot.filter(q => !q.gitti); }
  for(const y of G.dogan){ y.s -= dt; if(y.s <= 0){ const b = yaratikYer(y.no, y.gen); dusmanKur(y.t, b.x, b.z, {lord: y.l, no: y.no, gen: y.gen}); } } G.dogan = G.dogan.filter(y => y.s > 0);
  for(const y of G.yazi) y.t += dt; G.yazi = G.yazi.filter(y => y.t < 1.1); for(const g of G.gec) g.g.userData.d.children[0].rotation.z = g.g.userData.d.children[1].rotation.z = G.t * .05; if(G.us) G.us.userData.d.rotation.y = G.t * .012;
  if((telsizT -= dt) <= 0){ telsizT = rnd(18, 40); const b = G.pilot.filter(q => !q.ben && !q.dost); if(b.length){ telsizN = (telsizN + 1 + (Math.random() * 4 | 0)) % TELSIZ.length; telsiz(sec(b).ad, TELSIZ[telsizN](H())); } } if((kayT -= dt) < 0){ kayT = 12; kaydet(); }
}
