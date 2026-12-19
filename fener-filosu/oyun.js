'use strict';
/* Fener Filosu - oyun kuralları, yapay zekâ, arayüz ve ses. Görüntü işleri motor.js'te. */
const $ = id => document.getElementById(id), M = MOTOR, {C, hex} = M;
const rnd = (a, b) => a + Math.random() * (b - a), kis = (v, a, b) => v < a ? a : v > b ? b : v, uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aciF = (a, b) => { let d = (b - a) % 6.28318; if(d > Math.PI) d -= 6.28318; if(d < -Math.PI) d += 6.28318; return d; };
const don = (a, b, h) => a + kis(aciF(a, b), -h, h), say = n => Math.round(n).toLocaleString('tr');

/* ---------- veriler ---------- */
const GEMILER = [
  {ad: 'Kırlangıç', bil: 'Hafif ve çevik. Atılma ile mermilerin arasından sıyrılır.', fiyat: 0, can: 170, kalkan: 130, hiz: 31, hasar: 9, ates: 7, namlu: [[1.23, 2], [-1.23, 2]], yet: {ad: 'Atılma', sure: 4}, ikon: '<path d="M5 16h14M13 8l10 8-10 8M4 10h6M4 22h6"/>'},
  {ad: 'Şahin', bil: 'Ağır vurur. Işık fırtınası önündeki her şeyi tarar.', fiyat: 1800, can: 250, kalkan: 180, hiz: 27, hasar: 14, ates: 6.4, namlu: [[2.5, 2.6], [-2.5, 2.6], [.6, 4], [-.6, 4]], yet: {ad: 'Işık fırtınası', sure: 11}, ikon: '<path d="M16 27V13M16 13l-9-9M16 13l9-9M16 13V3M10 17l-6-3M22 17l6-3"/>'},
  {ad: 'Albatros', bil: 'Filonun kalesi. Kubbesi yanındaki dostları da korur.', fiyat: 6000, can: 400, kalkan: 290, hiz: 23, hasar: 17, ates: 6.8, namlu: [[4.2, 2.2], [-4.2, 2.2], [1.1, 5], [-1.1, 5]], yet: {ad: 'Koruma kubbesi', sure: 16}, ikon: '<path d="M4 22a12 12 0 0124 0zM10 22a6 11 0 0112 0M16 10v12"/>'}];
const ATOLYE = [
  {k: 'lazer', ad: 'Lazer', bil: 'Senin ve filonun hasarı', en: 10}, {k: 'kalkan', ad: 'Kalkan', bil: 'Can ve kalkan dayanımı', en: 10},
  {k: 'motor', ad: 'Motor', bil: 'Hız ve yetenek dolumu', en: 10}, {k: 'filo', ad: 'Filo', bil: 'Yanında uçan pilot sayısı', en: 3}];
const fiyat = (k, s) => k === 'filo' ? [800, 2500][s - 1] : Math.round(90 * 1.5 ** (s - 1) / 10) * 10;
const TUR = {
  pervane: {ad: 'Pervane', can: 40, hiz: 19, hasar: 20, odul: 6, r: 1.6, renk: hex('#ff9a3c')}, mizrak: {ad: 'Mızrak', can: 85, hiz: 21, hasar: 10, odul: 11, r: 2, renk: hex('#5fd0ff')},
  kabuk: {ad: 'Kabuk', can: 320, hiz: 9, hasar: 14, odul: 28, r: 3.2, renk: hex('#ff7a30')}, dokumaci: {ad: 'Dokumacı', can: 170, hiz: 12, hasar: 11, odul: 20, r: 3, renk: hex('#9dff6a')},
  ortu: {ad: 'Örtü', can: 200, hiz: 13, hasar: 36, odul: 26, r: 3.4, renk: hex('#ff5ac8')}, koza: {ad: 'Koza', can: 9500, hiz: 0, hasar: 14, odul: 0, r: 8.5, renk: hex('#ff5030')}, isikyiyen: {ad: 'Işıkyiyen', can: 13500, hiz: 17, hasar: 18, odul: 0, r: 8, renk: hex('#ff4a22')}};
const BOLGELER = [
  {ad: 'Mercan Bulutsusu', bil: 'Sönen ilk fener. Pervaneler burada ürüyor.', can: 1, hasar: 1, odul: 1, karisim: ['pervane', 'pervane', 'mizrak', 'pervane', 'kabuk'], gorev: [{t: 'pervane', n: 12}, {t: 'cevher', n: 8}]},
  {ad: 'Buz Halkası', bil: 'Mızrak sürüleri halkanın gölgesinde avlanır.', can: 1.9, hasar: 1.5, odul: 2.2, karisim: ['mizrak', 'mizrak', 'kabuk', 'pervane', 'dokumaci'], gorev: [{t: 'mizrak', n: 12}, {t: 'cevher', n: 12}, {t: 'kabuk', n: 4}]},
  {ad: 'Kor Çukuru', bil: 'En karanlık bölge. Örtüler ışık dışında görünmez.', can: 3.5, hasar: 2.2, odul: 4.6, karisim: ['ortu', 'dokumaci', 'mizrak', 'kabuk', 'pervane'], gorev: [{t: 'dokumaci', n: 8}, {t: 'cevher', n: 15}, {t: 'ortu', n: 6}]}];
const DALGALAR = [{pervane: 30}, {pervane: 22, mizrak: 14}, {pervane: 18, mizrak: 16, kabuk: 5}, {pervane: 28, mizrak: 12, dokumaci: 8}, {mizrak: 18, kabuk: 7, ortu: 7}, {pervane: 30, mizrak: 18, kabuk: 6, dokumaci: 8, ortu: 6}];
const ODUL = {dalga: 45, koza: 320, son: 700, pay: 7, ilk: 500};
const PILOT = ['Poyraz', 'Lodos', 'Karayel', 'Meltem', 'İmbat', 'Keşişleme'];
const R_DOST = C(1, .62, .2), R_BOT = C(.3, .85, 1), R_FILO = C(1, .5, .18);

/* ---------- kayıt ---------- */
const ILK = () => ({v: 1, isik: 0, gemi: 0, gemiler: [0], sv: {lazer: 1, kalkan: 1, motor: 1, filo: 1}, harita: 0, acik: 1, gorev: [0, 1, 2].map(() => ({no: 0, n: 0})), zafer: [0, 0, 0], enSure: [0, 0, 0], oldurme: 0, ayar: {ses: .7, muzik: .5, kalite: -1}});
let S = ILK(); const anahtar = () => 'fenerFilosu.save.' + HESAP.ukey(HESAP.current());
function yukle(){ try{ const d = JSON.parse(localStorage.getItem(anahtar())); if(d && d.v === 1){ const i = ILK(); S = {...i, ...d, sv: {...i.sv, ...d.sv}, ayar: {...i.ayar, ...d.ayar}}; S.isik = Math.max(0, +S.isik || 0); } }catch(e){} }
function kaydet(){ try{ localStorage.setItem(anahtar(), JSON.stringify(S)); }catch(e){} }

/* ---------- ses: tamamı burada üretilir ---------- */
const SES = (() => {
  let ac, ana, muz, gur, fx; const son = {};
  function baslat(){ if(ac){ if(ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if(!A) return; ac = new A();
    const s = ac.createDynamicsCompressor(); s.connect(ac.destination); ana = ac.createGain(); ana.connect(s); muz = ac.createGain(); muz.connect(s);
    gur = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = gur.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    fx = ac.createConvolver(); const b = ac.createBuffer(2, ac.sampleRate * 2.6, ac.sampleRate); for(let c = 0; c < 2; c++){ const q = b.getChannelData(c); for(let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; } fx.buffer = b; const fg = ac.createGain(); fg.gain.value = .5; fx.connect(fg); fg.connect(muz); ayar(); muzik(); }
  function ayar(){ if(!ac) return; ana.gain.value = S.ayar.ses * .8; muz.gain.value = S.ayar.muzik * .5; }
  const izin = (k, a) => { const t = ac ? ac.currentTime : 0; if(!ac || ac.state !== 'running' || t - (son[k] || 0) < a) return 0; son[k] = t; return 1; };
  function ton(f0, f1, s, g, tip = 'sine', c = ana, t = ac.currentTime){ const o = ac.createOscillator(), v = ac.createGain(); o.type = tip; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + s); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + s); o.connect(v); v.connect(c); o.start(t); o.stop(t + s); }
  function his(f0, f1, s, g, tip = 'lowpass'){ const t = ac.currentTime, o = ac.createBufferSource(), v = ac.createGain(), f = ac.createBiquadFilter(); o.buffer = gur; f.type = tip; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + s); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + s); o.connect(f); f.connect(v); v.connect(ana); o.start(t, Math.random()); o.stop(t + s); }
  // müzik: yavaş akorlar; baskında nabız eklenir
  const AK = [[110, 164.8, 220, 261.6], [87.3, 130.8, 220, 329.6], [98, 146.8, 246.9, 293.7], [82.4, 164.8, 196, 246.9]]; let no = 0, sonraki = 0, adim = 0;
  function muzik(){ setInterval(() => { if(!ac || ac.state !== 'running' || S.ayar.muzik <= 0) return; const t = ac.currentTime, savas = G && G.baskin && !duraklat; if(sonraki < t) sonraki = t + .05; while(sonraki < t + .5){ const b = .25; if(adim % 32 === 0){ for(const f of AK[no % 4]) for(const d of [-.6, .5]){ const o = ac.createOscillator(), v = ac.createGain(), l = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f + d; l.type = 'lowpass'; l.frequency.setValueAtTime(220, sonraki); l.frequency.linearRampToValueAtTime(savas ? 900 : 520, sonraki + 4); l.frequency.linearRampToValueAtTime(200, sonraki + 9); v.gain.setValueAtTime(.0001, sonraki); v.gain.linearRampToValueAtTime(.045, sonraki + 2.5); v.gain.linearRampToValueAtTime(.0001, sonraki + 9.5); o.connect(l); l.connect(v); v.connect(fx); v.connect(muz); o.start(sonraki); o.stop(sonraki + 9.6); } no++; }
      const A = AK[(no + 3) % 4]; if(savas){ if(adim % 2 === 0) ton(A[0] / 2, A[0] / 2 * .98, .24, .2, 'triangle', muz, sonraki); if(adim % 8 === 0) ton(120, 36, .3, .5, 'sine', muz, sonraki); if(adim % 4 === 2) ton(A[1 + adim / 2 % 3 | 0] * 2, A[1 + adim / 2 % 3 | 0] * 2, .3, .03, 'square', fx, sonraki); } else if([3, 9, 14, 22].includes(adim % 32)) ton(A[1 + adim % 3] * 4, A[1 + adim % 3] * 4, 1.6, .05, 'sine', fx, sonraki); adim++; sonraki += b; } }, 120); }
  return {baslat, ayar, get ac(){ return ac; },
    lazer(g = 1){ if(izin('l', .06)){ const p = rnd(.94, 1.06); ton(1250 * p, 190, .11, .075 * g, 'sawtooth'); ton(620 * p, 120, .09, .07 * g); } }, isabet(){ if(izin('i', .05)) his(4200, 900, .06, .07, 'bandpass'); },
    patla(b){ if(izin('p', .05)){ his(1400, 60, .35 + b * .22, Math.min(.75, .2 + b * .13)); ton(130, 28, .3 + b * .16, Math.min(.75, .2 + b * .12)); } }, yara(){ if(izin('y', .12)){ his(700, 120, .18, .3); ton(210, 70, .16, .22, 'square'); } }, al(){ if(izin('a', .05)) ton(880, 1480, .13, .055); },
    roket(){ if(izin('r', .05)) his(500, 2600, .4, .18, 'bandpass'); }, atil(){ if(izin('d', .1)) his(300, 5200, .3, .3, 'bandpass'); }, kubbe(){ if(izin('k', .1)){ ton(180, 720, .5, .2, 'triangle'); ton(270, 1080, .6, .12); } }, uyari(){ if(izin('u', .3)){ ton(440, 430, .22, .12, 'square'); setTimeout(() => ton(330, 320, .3, .12, 'square'), 180); } }, tik(){ if(izin('t', .03)) ton(700, 900, .05, .06); },
    zafer(){ if(izin('z', 1)) [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => setTimeout(() => { ton(f, f, 1.4, .13, 'triangle'); ton(f * 2, f * 2, 1.2, .05); }, i * 130)); }, bogur(){ if(izin('b', .5)){ ton(95, 38, 1.5, .45, 'sawtooth'); his(500, 70, 1.3, .35); } }};
})();

/* ---------- uçuş durumu ---------- */
let G = null, ekran = 'yukle', duraklat = false, vitrin, sonBolge = -1, bolgeVeri = null, fenerAci = 0;
const gir = {mx: 0, mz: 0, aci: 0, ates: false, oto: false}, tus = {};
const guc = () => 1.17 ** (S.sv.lazer - 1), daya = () => 1.14 ** (S.sv.kalkan - 1), motorC = () => 1 + .03 * (S.sv.motor - 1), dolum = () => 1 - .04 * (S.sv.motor - 1), botSay = () => 3 + S.sv.filo;

function dostKur(tur, ad, ben){ const b = GEMILER[tur], k = daya() * (ben ? 1 : .8), g = M.gemi(tur, ben ? 1 : .86); M.sahne.add(g);
  return {dost: 1, ben, ad, tur, g, x: 0, z: 0, vx: 0, vz: 0, a: Math.PI, can: b.can * k, enCan: b.can * k, kalkan: b.kalkan * k, enKalkan: b.kalkan * k, hiz: b.hiz * motorC() * (ben ? 1 : .96), r: [1.9, 2.4, 3][tur], ates: 0, namlu: 0, vurulma: 9, hasarT: 0, olu: 0, yat: 0, iz: g.userData.iz.map(() => new M.Iz(ben ? C(1.5, .62, .18) : C(.35, .8, 1.1), tur === 2 ? .34 : .26)), yavas: 0, kubbe: 0, s: {ozel: 0, roket: 0, onar: 0}, tohum: Math.random() * 9, sal: rnd(-1, 1)}; }
function ucusBasla(){
  kaydet(); bolgeHazirla(S.harita); vitrin.visible = false; const B = BOLGELER[S.harita];
  G = {B, no: S.harita, t: 0, dostlar: [], dusman: [], mermi: [], roket: [], isik: [], cevher: [], sayi: [], baskin: null, sars: 0, dogur: 0, kazanc: 0, engel: bolgeVeri.engel, R: bolgeVeri.yaricap, ipT: 0};
  G.ben = dostKur(S.gemi, 'Sen', 1); G.ben.z = 26; G.ben.x = 4; G.dostlar.push(G.ben);
  for(let i = 0; i < botSay(); i++){ const b = dostKur([0, 1, 0, 2, 1, 0][i], PILOT[i]); b.x = -12 + i * 6; b.z = 34 + i % 2 * 5; G.dostlar.push(b); }
  for(let i = 0; i < 10; i++) cevherKoy(); for(let i = 0; i < 12; i++) gezgin();
  $('yOzel').innerHTML = GEMILER[S.gemi].ikon; ekranAc('ucus'); haber(B.ad, S.zafer[G.no] ? 'Fener yanıyor. Dilersen Işıkyiyen\'i yeniden çağır.' : 'Fener zayıf. Görevleri bitir, sonra onu yak.');
  ipucu(M.dokunmatik ? 'Sol yarıda gez, sağ yarıda nişan alıp ateş et.' : 'WASD ile uç, fareyle nişan al, basılı tutup ateş et.', 9); gorevYaz(); SES.baslat();
}
function ucusBit(){ if(!G) return; S.isik += Math.round(G.kazanc); G.kazanc = 0; for(const d of G.dostlar){ M.sahne.remove(d.g); d.iz.forEach(i => i.sil()); } for(const e of G.dusman) dusmanSil(e); G = null; M.ekran({kar: 0}); kaydet(); }
function bolgeHazirla(n){ if(sonBolge !== n){ bolgeVeri = M.bolgeKur(n); sonBolge = n; } }

/* ---------- yaratıklar ---------- */
function dusmanKoy(t, x, z, ek = {}){ const T = TUR[t], g = t === 'koza' ? M.koza() : M.guve(t); M.sahne.add(g); const c = T.can * G.B.can * (ek.kat || 1); const e = {t, T, g, x, z, vx: 0, vz: 0, a: Math.atan2(-x, -z), can: c, enCan: c, r: T.r, hiz: T.hiz * rnd(.9, 1.1), ates: rnd(.8, 2.4), tohum: Math.random() * 9, vur: 0, gor: 0, sal: Math.random() < .5 ? -1 : 1, dogus: 0, ...ek}; G.dusman.push(e); return e; }
const dusmanSil = e => { M.sahne.remove(e.g); if(e.g.userData.saydam) e.g.userData.saydam.forEach(m => m.dispose()); if(e.t === 'koza') e.g.traverse(o => o.geometry && o.geometry.dispose()); };
function gezgin(){ let x, z; do { const a = rnd(0, 6.283), d = rnd(48, G.R - 8); x = Math.cos(a) * d; z = Math.sin(a) * d; } while(Math.hypot(x - G.ben.x, z - G.ben.z) < 44); const t = G.B.karisim[Math.random() * G.B.karisim.length | 0], n = t === 'pervane' ? 3 : t === 'mizrak' ? 2 : 1; for(let i = 0; i < n; i++) dusmanKoy(t, x + rnd(-5, 5), z + rnd(-5, 5), {yuvaX: x, yuvaZ: z}); }
function cevherKoy(){ for(let i = 0; i < 20; i++){ const a = rnd(0, 6.283), d = rnd(26, G.R - 12), x = Math.cos(a) * d, z = Math.sin(a) * d; if(G.engel.every(e => Math.hypot(e.x - x, e.z - z) > e.r + 4)){ G.cevher.push({x, z, s: rnd(.9, 1.4)}); return; } } }
// fener huzmesi iki yöne bakar; içinde kalan düşman açığa çıkar
function isikta(o){ const r = Math.hypot(o.x, o.z); if(r > 80 || r < 3) return false; const a = Math.abs(aciF(Math.atan2(o.x, o.z), fenerAci)); return Math.min(a, Math.PI - a) < .15 + o.r / Math.max(8, r); }

function vur(e, h, kim, yon){
  if(e.can <= 0 || e.dogus > 0) return; const I = e.isik;
  if(e.t === 'kabuk' && !I && yon != null && Math.cos(yon - e.a) < -.35){ h *= .3; if(kim && kim.ben && Math.random() < .3) sayi(e, 'zırh', '#c9b79a'); }
  if(e.t === 'isikyiyen' && e.ortulu) h *= .06; else if(I) h *= 1.5;
  h = Math.min(h, e.can); e.can -= h; e.vur = 1; e.gor = 1.2; e.kizgin = 6; if(kim) kim.hasarT += h; if(G.baskin) G.baskin.top += h;
  if(kim && kim.ben){ e.say = (e.say || 0) + h; e.sayT = e.sayT || .14; SES.isabet(); }
  if(e.can <= 0) oldu(e, kim);
}
function oldu(e, kim){ const yer = G.dusman.indexOf(e); if(yer < 0) return; e.can = 0; G.dusman.splice(yer, 1); dusmanSil(e); const b = e.t === 'koza' ? 7 : e.t === 'isikyiyen' ? 8 : e.r * .62; M.patla(e.x, e.z, b, e.T.renk, .45); M.molozEkle(e.x, e.z, 4 + b * 4 | 0, e.T.renk, 7 + b * 2); const u = uz(e, G.ben); G.sars = Math.min(1.5, G.sars + b * .13 * kis(1 - u / 70, 0, 1)); if(u < 70) SES.patla(b * kis(1.2 - u / 80, .2, 1));
  if(e.say) sayi(e, say(e.say), '#ffcf7a'); S.oldurme++; gorevArt(e.t);
  if(e.T.odul){ const n = e.r > 2.5 ? 4 : 2; for(let i = 0; i < n; i++) G.isik.push({x: e.x, z: e.z, vx: rnd(-11, 11), vz: rnd(-11, 11), d: e.T.odul * G.B.odul / n, t: 0}); }
  if(G.baskin){ if(e.t === 'koza') asamaSon(); else if(e.t === 'isikyiyen') zafer(e); } }
function dostVur(d, h, x, z){
  if(d.olu > 0 || d.dok > 0) return; if(G.dostlar.some(q => q.kubbe > 0 && !q.olu && uz(q, d) < 15)) h *= .15; h *= G.B.hasar * (d.ben ? 1.5 : 1); d.vurulma = 0;
  const a = Math.atan2(x - d.x, z - d.z); if(d.kalkan > 0){ const k = Math.min(h, d.kalkan); d.kalkan -= k; h -= k; M.efekt(4, d.x, .3, d.z, d.r * 1.9, C(.5, 1.6, 1.5), 1.1, .35, {p: a, bag: d}); } if(h > 0){ d.can -= h; M.kivilcim(d.x, d.z, a, C(1, .55, .2), 4); }
  if(d.ben){ M.yara(h > 0 ? .5 : .16); G.sars = Math.min(1.2, G.sars + .22); SES.yara(); }
  if(d.can <= 0){ d.can = 0; d.olu = d.ben ? 5 : 9; d.g.visible = false; d.iz.forEach(i => { i.sifirla(); i.m.visible = false; }); M.patla(d.x, d.z, 2.6, C(1, .5, .2)); M.molozEkle(d.x, d.z, 14, hex('#b9ab98'), 12); SES.patla(2.5); if(d.ben) haber('Gemin düştü', 'Fener seni 5 saniyede geri çağırıyor.'); } }
const atesEt = (o, a, h, hiz, dost, renk, boy, om, kim, r = .7) => { if(G.mermi.length < 480) G.mermi.push({x: o.x, z: o.z, vx: Math.sin(a) * hiz, vz: Math.cos(a) * hiz, a, h, dost, renk, boy, t: om, kim, r}); };
const D_RENK = C(1, .2, .1), sayi = (e, m, r) => { if(G.sayi.length < 60) G.sayi.push({x: e.x + rnd(-1, 1), z: e.z, m, r, t: 0}); };

function dusmanYurut(e, dt){
  const T = e.T, u = e.g.userData; e.isik = isikta(e); e.gor = Math.max(0, e.gor - dt); e.vur = Math.max(0, e.vur - dt * 6); if(e.kizgin) e.kizgin = Math.max(0, e.kizgin - dt); if(e.sayT && (e.sayT -= dt) <= 0){ sayi(e, say(e.say), e.isik ? '#fff3c4' : '#ffb65c'); e.say = 0; e.sayT = 0; }
  if(e.t === 'koza') return kozaYurut(e, dt); if(e.t === 'isikyiyen') return yiyenYurut(e, dt);
  // hedef seç
  if(!e.hedef || e.hedef.olu > 0 || (e.hs -= dt) <= 0){ e.hs = rnd(1, 2.4); let en = G.baskin ? 999 : e.kizgin ? 80 : 36; e.hedef = null; if(G.baskin && e.fenerci) e.hedef = FENER; else for(const d of G.dostlar){ const m = uz(d, e); if(!d.olu && m < en){ en = m; e.hedef = d; } } if(!e.hedef && G.baskin) e.hedef = FENER; }
  const H = e.hedef; let hx = 0, hz = 0, bak = null, hiz = e.hiz;
  if(!H){ const a = G.t * .3 + e.tohum * 3, x = (e.yuvaX || 0) + Math.sin(a) * 9 - e.x, z = (e.yuvaZ || 0) + Math.cos(a * 1.3) * 9 - e.z, m = Math.hypot(x, z) || 1; hx = x / m; hz = z / m; hiz *= .35; }
  else { const dx = H.x - e.x, dz = H.z - e.z, m = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz); const uzk = {pervane: 0, mizrak: 17, kabuk: 15, dokumaci: 24, ortu: 33}[e.t] + (H === FENER ? 8 : 0), k = kis((m - uzk) / 6, -1, 1), y = e.t === 'pervane' ? Math.sin(G.t * 4 + e.tohum) * .5 : e.sal * (e.t === 'kabuk' ? .2 : .8) * (1 - Math.abs(k) * .6); hx = dx / m * k + dz / m * y; hz = dz / m * k - dx / m * y; bak = a; e.ates -= dt;
    if(e.t === 'pervane'){ if(m < e.r + H.r + .4){ H === FENER ? fenerVur(T.hasar) : dostVur(H, T.hasar, e.x, e.z); e.say = 0; return oldu(e); } }
    else if(m < uzk + 16 && e.ates <= 0){
      if(e.t === 'mizrak'){ e.seri = (e.seri || 0) + 1; e.ates = e.seri % 3 ? .16 : rnd(1.7, 2.6); atesEt({x: e.x + Math.sin(a) * 3, z: e.z + Math.cos(a) * 3}, a + rnd(-.05, .05), T.hasar, 46, 0, C(.2, .75, 1), 1.5, 1.4, e); }
      else if(e.t === 'kabuk'){ e.ates = rnd(2, 2.8); for(const s of [-.22, 0, .22]) atesEt(e, e.a + s, T.hasar, 30, 0, C(1, .45, .12), -.85, 2.2, e, .9); }
      else if(e.t === 'dokumaci'){ e.ates = rnd(2.6, 3.4); for(let i = -2; i <= 2; i++) atesEt(e, a + i * .2, T.hasar, 19, 0, C(.45, 1, .2), -.95, 3, {yavas: 1}, 1); }
      else if(e.t === 'ortu'){ if(!e.nisan){ e.nisan = 1.15; e.nisA = a; SES.uyari(); } } } }
  if(e.nisan){ e.nisan -= dt; e.gor = 1; hiz *= .12; if(e.nisan > .35 && H) e.nisA = don(e.nisA, Math.atan2(H.x - e.x, H.z - e.z), dt * 1.5); bak = e.nisA; M.cizgi(e.x, e.z, e.nisA, 58, .14 + (1.15 - e.nisan) * .3, C(1, .15, .5), .5 + (1.15 - e.nisan)); if(e.nisan <= 0){ e.nisan = 0; e.ates = rnd(3.2, 4.6); atesEt(e, e.nisA, T.hasar, 120, 0, C(1, .25, .8), 3.4, .55, e, 1); } }
  itis(e, hx * hiz, hz * hiz, 2.6, dt); e.a = don(e.a, bak != null && e.t !== 'pervane' ? bak : Math.atan2(e.vx, e.vz), dt * (e.t === 'kabuk' ? 1.5 : 5));
  for(const q of G.dusman) if(q !== e && q.r < 5){ const m = uz(q, e), n = (q.r + e.r) * .85; if(m < n && m > .01){ const k = (n - m) * dt * 3 / m; e.x += (e.x - q.x) * k; e.z += (e.z - q.z) * k; } }
  engeller(e); if(u.saydam){ const h = e.isik || e.gor > 0 ? 1 : .1; e.op = (e.op == null ? 1 : e.op) + (h - (e.op == null ? 1 : e.op)) * Math.min(1, dt * 5); u.saydam.forEach(m => { m.opacity = e.op; }); u.ic.children[1].visible = e.op > .5; }
  guveCiz(e);
}
function guveCiz(e){ const g = e.g, u = g.userData; g.position.set(e.x, 0, e.z); g.rotation.y = e.a; u.ic.rotation.x = -.12; u.ic.rotation.z = kis(aciF(e.a, Math.atan2(e.vx, e.vz)), -1, 1) * -.3; g.scale.setScalar(u.olcek * (1 + e.vur * .1)); M.kanatCirp(g, G.t); if(e.isik && Math.random() < .3) M.parca(e.x + rnd(-e.r, e.r), .5, e.z + rnd(-e.r, e.r), 0, 5, 0, C(1, .8, .4), 2, .4, .5); }
function itis(o, hx, hz, iv, dt){ const k = 1 - Math.exp(-iv * dt); o.vx += (hx - o.vx) * k; o.vz += (hz - o.vz) * k; o.x += o.vx * dt; o.z += o.vz * dt; const r = Math.hypot(o.x, o.z), R = G.R + (o.dost ? 0 : 25); if(r > R){ o.x *= R / r; o.z *= R / r; } }
function engeller(o){ for(const e of G.engel){ const dx = o.x - e.x, dz = o.z - e.z, m = Math.hypot(dx, dz), n = e.r + o.r * .6; if(m < n && m > .01){ o.x = e.x + dx / m * n; o.z = e.z + dz / m * n; } } const m = Math.hypot(o.x, o.z), n = 4.5 + o.r * .5; if(m < n && m > .01){ o.x *= n / m; o.z *= n / m; } }

const FENER = {x: 0, z: 0, r: 9, olu: 0};
function fenerVur(h){ if(!G.baskin || G.baskin.bitti) return; const b = G.baskin; b.fener -= h * G.B.hasar; b.fVur = 1; if(b.fener <= 0){ b.fener = 0; yenilgi(); } }

/* ---------- koza ve Işıkyiyen ---------- */
function kozaYurut(e, dt){ const u = e.g.userData, n = 1 + Math.sin(G.t * 2.4) * .025 + e.vur * .02; e.g.position.set(e.x, 0, e.z); u.ic.scale.set(n, 1 / n, n); u.ic.rotation.y += dt * .05; u.kozaM.color.setScalar(.6 + .5 * Math.sin(G.t * 3) ** 2 + e.vur * 1.2); if(e.dogus > 0){ e.dogus -= dt; e.g.scale.setScalar(Math.max(.01, 1 - e.dogus / 2.5)); return; } e.g.scale.setScalar(1);
  e.ates -= dt; e.yavru = (e.yavru == null ? 3 : e.yavru) - dt; const f = e.can / e.enCan;
  if(e.ates <= 0){ e.no = (e.no || 0) + 1; e.ates = f < .5 ? 1.7 : 2.4; const n = 16 + (f < .5 ? 6 : 0); for(let i = 0; i < n; i++) atesEt({x: e.x, z: e.z}, i / n * 6.283 + e.no * .19, e.T.hasar, 20, 0, D_RENK, -.95, 4.2, e, 1); }
  if(e.yavru <= 0 && G.dusman.length < 14){ e.yavru = f < .5 ? 4.5 : 6; const n = f < .5 ? 4 : 3; for(let i = 0; i < n; i++){ const a = rnd(0, 6.283); dusmanKoy(Math.random() < .75 ? 'pervane' : 'mizrak', e.x + Math.sin(a) * 9, e.z + Math.cos(a) * 9, {fenerci: Math.random() < .4}); } M.efekt(1, e.x, 0, e.z, 6, e.T.renk, 2, .6, {buyu: 1.4}); } }
function yiyenYurut(e, dt){
  const b = G.baskin, T = e.T; if(e.dogus > 0){ e.dogus -= dt; e.g.scale.setScalar(e.g.userData.olcek * (1 - e.dogus / 3)); guvePoz(e); return; }
  const f = e.can / e.enCan, H = G.ben.olu ? G.dostlar.find(d => !d.olu) || G.ben : G.ben; e.faz = f > .66 ? 1 : f > .33 ? 2 : 3;
  // karanlık örtü yalnızca fener ışığında yanar
  if(e.ortulu){ if(e.isik){ e.yan = (e.yan || 0) + dt; if(Math.random() < .8) M.parca(e.x + rnd(-8, 8), 1, e.z + rnd(-8, 8), rnd(-4, 4), 9, rnd(-4, 4), C(1, .75, .3), 4, .9, .8); if(e.yan > 2.1){ e.ortulu = 0; e.acik = 15; e.yan = 0; M.patla(e.x, e.z, 5, C(1, .8, .4)); M.sok(e.x, e.z, 2.2); SES.patla(4); SES.bogur(); haber('Örtüsü yandı', 'Şimdi bütün gücünle vur!'); G.sars = 1.2; } } }
  else if((e.acik -= dt) <= 0){ e.ortulu = 1; SES.bogur(); haber('Karanlığa büründü', 'Huzmeyi üstüne çevir: fenerin halkasına gir, nişan aldığın yöne döner.'); }
  e.is_ = (e.is_ || 2.5) - dt; const m = uz(e, H), a = Math.atan2(H.x - e.x, H.z - e.z);
  if(e.hamle === 'dalis'){ e.ht -= dt; if(e.ht > .0 && e.ht > 1){ M.cizgi(e.x, e.z, e.hA, 75, 3.6, C(1, .15, .05), .5 * (2.2 - e.ht)); e.a = don(e.a, e.hA, dt * 4); itis(e, 0, 0, 4, dt); } else { itis(e, Math.sin(e.hA) * 80, Math.cos(e.hA) * 80, 6, dt); for(const d of G.dostlar) if(!d.olu && uz(d, e) < 9 && d.vurulma > .5) dostVur(d, T.hasar * 2.4, e.x, e.z); if(e.ht <= 0) e.hamle = null; } guvePoz(e); return; }
  if(e.hamle === 'sarmal'){ e.ht -= dt; e.sn = (e.sn || 0) - dt; if(e.sn <= 0){ e.sn = .085; e.sa = (e.sa || 0) + .33; const k = e.faz + 1; for(let i = 0; i < k; i++) atesEt(e, e.sa + i / k * 6.283, T.hasar * .8, 24, 0, D_RENK, -.9, 4, e, 1); } if(e.ht <= 0) e.hamle = null; }
  if(e.is_ <= 0 && !e.hamle){ e.no = (e.no || 0) + 1; e.is_ = [0, 4.2, 3.5, 2.9][e.faz]; const s = e.no % 4;
    if(s === 1){ for(let k = 0; k < e.faz; k++) for(let i = 0; i < 22; i++) atesEt(e, i / 22 * 6.283 + k * .14, T.hasar, 18 + k * 6, 0, C(1, .35, .1), -1, 4.6, e, 1); SES.patla(1.5); }
    else if(s === 2){ e.hamle = 'dalis'; e.ht = 2.2; e.hA = a; SES.uyari(); }
    else if(s === 3){ e.hamle = 'sarmal'; e.ht = 2.6; }
    else if(G.dusman.length < 12){ for(let i = 0; i < 4 + e.faz; i++){ const q = rnd(0, 6.283); dusmanKoy('pervane', e.x + Math.sin(q) * 10, e.z + Math.cos(q) * 10, {fenerci: i % 2}); } SES.bogur(); } }
  // fenerin çevresinde dolanır, son evrede ona sokulur
  const ya = Math.atan2(e.x, e.z) + .34 * e.sal, yr = e.faz === 3 ? 27 : 40, tx = Math.sin(ya) * yr - e.x, tz = Math.cos(ya) * yr - e.z, tm = Math.hypot(tx, tz) || 1; itis(e, tx / tm * T.hiz * .7, tz / tm * T.hiz * .7, 1.6, dt); e.a = don(e.a, a, dt * 1.8);
  if(e.faz === 3 && Math.hypot(e.x, e.z) < 34){ fenerVur(26 * dt); if(Math.random() < .7){ const q = rnd(0, 6.283); M.parca(Math.sin(q) * 5, 5, Math.cos(q) * 5, e.x * 1.4, -4, e.z * 1.4, C(1, .75, .35), 4, .9, 1.1, 1.4); } }
  guvePoz(e); if(e.ortulu && Math.random() < .5) M.efekt(4, e.x, 1, e.z, 13, C(.7, .16, .1), .45, .6, {bag: e, p: rnd(0, 6)});
}
function guvePoz(e){ const s = e.g.scale.x; guveCiz(e); if(e.dogus > 0) e.g.scale.setScalar(s); }

/* ---------- baskın akışı ---------- */
function baskinBasla(){ if(!G || G.baskin) return; for(const e of G.dusman) dusmanSil(e); G.dusman.length = 0; for(const d of G.dostlar) d.hasarT = 0; const f = 4600 * G.B.hasar; G.baskin = {no: -1, kuyruk: [], ara: 3, fener: f, enFener: f, top: 0, t: 0, gecen: 0, fVur: 0}; $('baskin').classList.add('gizli'); $('orta').classList.remove('gizli'); haber('Fener yanıyor', 'Işığı gören geliyor. Altı dalga boyunca onu koru.'); SES.uyari(); M.efekt(1, 0, 0, 0, 12, C(1, .65, .25), 4, 1.6, {buyu: 5}); M.sok(0, 0, 2); ipucu('Fenerin yanına girersen huzme nişan aldığın yöne döner. Işıktaki düşman yarı yarıya fazla hasar alır.', 12); gorevYaz(); }
function asamaSon(){ const b = G.baskin; b.gecen++; b.fener = Math.min(b.enFener, b.fener + b.enFener * .15); for(const d of G.dostlar) if(!d.olu) d.can = Math.min(d.enCan, d.can + d.enCan * .35); b.ara = 5; if(b.no < 6) haber(`${b.no + 1}. dalga dağıldı`, b.no === 5 ? 'Bir şey örülüyor…' : 'Filo toparlanıyor.'); else haber('Koza parçalandı', 'İçindeki uyandı.'); }
function baskinYurut(dt){ const b = G.baskin; b.fVur = Math.max(0, b.fVur - dt * 2); if(b.bitti){ b.bitti -= dt; if(b.bitti <= 0) sonuc(); return; } b.t += dt;
  if(b.ara > 0){ b.ara -= dt; if(b.ara <= 0){ b.no++; if(b.no < 6){ const D = DALGALAR[b.no], k = 1 + G.no * .15; b.kuyruk = Object.entries(D).flatMap(([t, n]) => Array(Math.round(n * k)).fill(t)).sort(() => Math.random() - .5); b.say = b.kuyruk.length; b.dog = 0; if(b.no) haber(`${b.no + 1}. dalga`, Object.keys(D).map(t => TUR[t].ad).join(', ')); }
      else if(b.no === 6){ let a = 0, ac = -1; for(let i = 0; i < 24; i++){ const q = i / 24 * 6.283, o = Math.min(...G.engel.map(k => Math.hypot(k.x - Math.sin(q) * 44, k.z - Math.cos(q) * 44) - k.r)); if(o > ac){ ac = o; a = q; } } dusmanKoy('koza', Math.sin(a) * 44, Math.cos(a) * 44, {dogus: 2.5, ates: 4}); haber('Koza örüldü', 'Açılmadan parçala!'); SES.bogur(); }
      else { dusmanKoy('isikyiyen', -38, -38, {dogus: 3, ortulu: 1, sal: 1}); haber('Işıkyiyen', 'Örtüsü yalnızca fenerin ışığında yanar.'); ipucu('Fenerin halkasına gir ve Işıkyiyen\'e nişan al: huzme ona döner.', 14); SES.bogur(); M.sok(-38, -38, 2.4); G.sars = 1.4; } } return; }
  if(b.no < 6){ b.dog -= dt; if(b.kuyruk.length && b.dog <= 0 && G.dusman.length < 20){ b.dog = rnd(2, 3.3); const a = rnd(0, 6.283), n = Math.min(b.kuyruk.length, 2 + (Math.random() * 3 | 0)); for(let i = 0; i < n; i++) dusmanKoy(b.kuyruk.pop(), Math.sin(a) * 100 + rnd(-8, 8), Math.cos(a) * 100 + rnd(-8, 8), {fenerci: Math.random() < .55}); } if(!b.kuyruk.length && !G.dusman.length) asamaSon(); } }
function zafer(e){ const b = G.baskin; b.zafer = 1; b.bitti = 4.5; b.gecen++; for(let i = 0; i < 7; i++) setTimeout(() => { if(G){ M.patla(e.x + rnd(-9, 9), e.z + rnd(-9, 9), rnd(2, 4.5), C(1, .6, .25)); SES.patla(3); G.sars = 1; } }, i * 230); for(const q of [...G.dusman]) oldu(q); for(const m of G.mermi) if(!m.dost) m.t = 0; haber('Fener yeniden parlıyor', BOLGELER[G.no].ad + ' artık güvende.'); SES.zafer(); }
function yenilgi(){ const b = G.baskin; b.zafer = 0; b.bitti = 4; M.patla(0, 0, 8, C(1, .6, .3)); SES.patla(6); G.sars = 1.5; haber('Fener söndü', 'Işığını koruyamadık.'); }
function sonuc(){ const b = G.baskin, m = G.B.odul, dal = Math.min(6, b.gecen), payT = G.dostlar.reduce((a, d) => a + d.hasarT, 0) || 1, pay = Math.round(G.ben.hasarT / payT * 100); const sat = [[`Geçilen dalga: ${dal} / 6`, dal * ODUL.dalga * m]]; if(b.gecen > 6) sat.push(['Koza parçalandı', ODUL.koza * m]); if(b.zafer) sat.push(['Işıkyiyen yenildi', ODUL.son * m]); sat.push([`Filo hasarındaki payın: %${pay}`, pay * ODUL.pay * m]);
  if(b.zafer){ if(!S.zafer[G.no]) sat.push(['Bu feneri ilk yakışın', ODUL.ilk * m]); S.zafer[G.no]++; if(!S.enSure[G.no] || b.t < S.enSure[G.no]) S.enSure[G.no] = Math.round(b.t); S.acik = Math.max(S.acik, Math.min(3, G.no + 2)); }
  sat.push(['Yolda toplanan ışık', G.kazanc]); const top = sat.slice(0, -1).reduce((a, q) => a + Math.round(q[1]), 0); const tum = top + Math.round(G.kazanc); S.isik += top; const no = G.no, kz = b.zafer; duraklat = true; ucusBit(); S.harita = kz ? Math.min(S.acik - 1, no + 1) : no; kaydet();
  pencere(`<h2>${kz ? 'Fener yandı' : 'Fener söndü'}</h2><p>${kz ? (no < 2 ? `Yeni bölge açıldı: ${BOLGELER[no + 1].ad}.` : 'Üç bölgenin de ışığı geri geldi. Filo seninle gurur duyuyor.') : 'Atölyede güçlen, sonra yeniden dene. Topladıkların sende kaldı.'}</p><table>${sat.map(([a, v]) => `<tr><td>${a}</td><td>+${say(v)}</td></tr>`).join('')}<tr class="top"><td>Toplam ışık</td><td>+${say(tum)}</td></tr></table><div class="dg"><button data-is="tekrar">Yeniden uç</button><button class="bir" data-is="us">Hangara dön</button></div>`, {us: hangarAc, tekrar: () => { S.harita = no; hangarAc(); ucusBasla(); }}); }

/* ---------- görevler ---------- */
const gorevler = () => G.B.gorev, gorevDur = () => S.gorev[G.no];
function gorevArt(t){ if(!G || G.baskin) return; const d = gorevDur(), q = gorevler()[d.no]; if(q && q.t === t){ d.n++; if(d.n >= q.n){ const o = 120 * G.B.odul; G.kazanc += o; d.no++; d.n = 0; haber('Görev tamam', `+${say(o)} ışık`); SES.zafer(); kaydet(); } gorevYaz(); } }
function gorevYaz(){ const d = gorevDur(), q = gorevler()[d.no], el = $('gorev'); $('baskin').classList.toggle('gizli', !!q || !!G.baskin); if(G.baskin) el.innerHTML = ''; else if(q) el.innerHTML = `<b>${q.t === 'cevher' ? 'Işık kristali topla' : TUR[q.t].ad + ' avla'}: ${d.n} / ${q.n}</b>${q.t === 'cevher' ? 'Kristaller radarda yeşil görünür.' : 'Radardaki kırmızı noktalara uç.'}`; else { const m = G.B.odul; el.innerHTML = `<b>Fener hazır</b>Ödül baştan belli: dalga başına ${say(ODUL.dalga * m)}, Koza ${say(ODUL.koza * m)}, Işıkyiyen ${say(ODUL.son * m)}, hasar payının her %1'i ${say(ODUL.pay * m)} ışık.`; } }

/* ---------- dostlar ---------- */
function silahAt(d, a, carpan){ const b = GEMILER[d.tur], n = b.namlu[d.namlu++ % b.namlu.length], s = Math.sin(d.a), c = Math.cos(d.a), k = d.ben ? 1 : .86, x = d.x + (c * n[0] + s * n[1]) * k, z = d.z + (-s * n[0] + c * n[1]) * k; atesEt({x, z}, a, b.hasar * guc() * carpan, 98, 1, d.ben ? R_DOST : R_BOT, d.ben ? 2.1 : 1.6, .55, d); M.efekt(2, x, .4, z, d.ben ? 1.7 : 1.1, d.ben ? R_DOST : R_BOT, 1.6, .07); if(d.ben) SES.lazer(); }
const gorunur = (e, d) => e.dogus > 0 ? false : e.t !== 'ortu' || e.isik || e.gor > 0 || uz(e, d) < 20;
function enYakin(d, en, f){ let y = null; for(const e of G.dusman){ if(!gorunur(e, d)) continue; const m = uz(e, d) - e.r; if(m < en && (!f || f(e))){ en = m; y = e; } } return y; }
const onAci = (d, e, h) => { const t = uz(d, e) / h; return Math.atan2(e.x + e.vx * t - d.x, e.z + e.vz * t - d.z); };
function benYurut(d, dt){
  let a = gir.aci; const yk = gir.oto ? enYakin(d, 62) : null; if(yk) a = onAci(d, yk, 98); else { let en = M.dokunmatik ? .34 : .17, y = null; for(const e of G.dusman){ if(!gorunur(e, d) || uz(d, e) > 60) continue; const f = Math.abs(aciF(a, onAci(d, e, 98))) - Math.atan2(e.r * .6, uz(d, e)); if(f < en){ en = f; y = e; } } if(y) a = onAci(d, y, 98); }
  d.nisan = a; if(d.atil > 0){ d.atil -= dt; d.dok = d.atil; d.x += d.vx * dt; d.z += d.vz * dt; M.parca(d.x + rnd(-1, 1), 0, d.z + rnd(-1, 1), 0, 0, 0, R_DOST, 3, 1.2, .5); } else { d.dok = 0; itis(d, gir.mx * d.hiz * (d.yavas > 0 ? .55 : 1), gir.mz * d.hiz * (d.yavas > 0 ? .55 : 1), 4.2, dt); }
  const hed = gir.ates || !(gir.mx || gir.mz) ? a : Math.atan2(gir.mx, gir.mz); d.a = don(d.a, gir.ates || !M.dokunmatik ? a : hed, dt * 11); d.ates -= dt; if(gir.ates && d.ates <= 0 && !(G.baskin && G.baskin.bitti)){ d.ates = 1 / GEMILER[d.tur].ates; silahAt(d, a, 1); }
}
function botYurut(d, dt, i){
  if(!d.hedef || d.hedef.can <= 0 || !gorunur(d.hedef, d) || (d.hs = (d.hs || 0) - dt) <= 0){ d.hs = rnd(1.5, 3); d.hedef = enYakin(d, G.baskin ? 120 : 50, e => (G.baskin || uz(e, G.ben) < 55) && (e.t !== 'isikyiyen' || !e.ortulu || G.dusman.length === 1)); }
  const H = d.hedef; let hx, hz, a = null; if(H){ const dx = H.x - d.x, dz = H.z - d.z, m = Math.hypot(dx, dz) || 1, ist = 19 + H.r + i * 1.6, k = kis((m - ist) / 7, -1, 1), y = (Math.sin(G.t * .5 + d.tohum) > 0 ? 1 : -1) * .85; hx = dx / m * k + dz / m * y * (1 - Math.abs(k) * .5); hz = dz / m * k - dx / m * y * (1 - Math.abs(k) * .5); a = onAci(d, H, 98) + Math.sin(G.t * 3 + d.tohum) * .06; d.ates -= dt; if(m < 46 + H.r && d.ates <= 0 && Math.abs(aciF(d.a, a)) < .4 && !(G.baskin && G.baskin.bitti)){ d.ates = 1.9 / GEMILER[d.tur].ates; silahAt(d, a, .72); } }
  else { const q = G.ben.a + Math.PI + (i - (G.dostlar.length - 2) / 2) * .55, r = 11 + i % 2 * 4, dx = G.ben.x + Math.sin(q) * r - d.x, dz = G.ben.z + Math.cos(q) * r - d.z, m = Math.hypot(dx, dz) || 1; hx = dx / m * Math.min(1, m / 9); hz = dz / m * Math.min(1, m / 9); }
  for(const m of G.mermi) if(!m.dost){ const dx = d.x - m.x, dz = d.z - m.z, u = dx * dx + dz * dz; if(u < 60){ const s = Math.sign(dx * m.vz - dz * m.vx) || 1, v = Math.hypot(m.vx, m.vz) || 1; hx += m.vz / v * s * .5; hz -= m.vx / v * s * .5; } }
  for(const q of G.dostlar) if(q !== d){ const m = uz(q, d); if(m < 7 && m > .01){ hx += (d.x - q.x) / m * .6; hz += (d.z - q.z) / m * .6; } } const l = Math.hypot(hx, hz); if(l > 1){ hx /= l; hz /= l; }
  itis(d, hx * d.hiz, hz * d.hiz, 2.6, dt); d.a = don(d.a, a != null ? a : Math.hypot(d.vx, d.vz) > 2 ? Math.atan2(d.vx, d.vz) : d.a, dt * 6);
}
function dostCiz(d, dt){ const g = d.g, u = g.userData, h = Math.hypot(d.vx, d.vz), yan = (d.vx * Math.cos(d.a) - d.vz * Math.sin(d.a)) / d.hiz; d.yat += (kis(-yan * .75, -.8, .8) - d.yat) * Math.min(1, dt * 7); g.position.set(d.x, 0, d.z); g.rotation.y = d.a; u.ic.rotation.z = d.yat; u.ic.position.y = Math.sin(G.t * 1.7 + d.tohum) * .18; const ile = kis((d.vx * Math.sin(d.a) + d.vz * Math.cos(d.a)) / d.hiz, 0, 1.6); u.alev.forEach(a => a.scale.set(1, 1, .35 + ile * .9 + Math.random() * .14)); const s = Math.sin(d.a), c = Math.cos(d.a), k = g.scale.x; d.iz.forEach((z, i) => { const [x, y] = u.iz[i]; z.m.visible = true; z.yurut(d.x + (c * x + s * y) * k, d.z + (-s * x + c * y) * k, dt); }); }
function dostYurut(d, i, dt){
  if(d.olu > 0){ d.olu -= dt; if(d.olu <= 0){ d.olu = 0; d.can = d.enCan; d.kalkan = d.enKalkan; d.x = rnd(-9, 9); d.z = 15 + rnd(0, 5); d.vx = d.vz = 0; d.dok = 0; d.g.visible = true; d.iz.forEach(z => z.sifirla()); M.efekt(1, d.x, 0, d.z, 3, C(1, .75, .3), 3, .6, {buyu: 2}); M.efekt(2, d.x, 1, d.z, 9, C(1, .75, .4), 2, .5); } return; }
  d.vurulma += dt; d.yavas = Math.max(0, d.yavas - dt); d.kubbe = Math.max(0, d.kubbe - dt); for(const k in d.s) d.s[k] = Math.max(0, d.s[k] - dt); if(d.vurulma > 3.5) d.kalkan = Math.min(d.enKalkan, d.kalkan + d.enKalkan * .12 * dt); if(d.vurulma > 8 && !G.baskin) d.can = Math.min(d.enCan, d.can + d.enCan * .04 * dt); if(d.onar > 0){ d.onar -= dt; d.can = Math.min(d.enCan, d.can + d.enCan * .18 * dt); M.parca(d.x + rnd(-2, 2), 0, d.z + rnd(-2, 2), 0, 6, 0, C(.3, 1, .6), 3, .9, .7); }
  d.ben ? benYurut(d, dt) : botYurut(d, dt, i - 1); engeller(d); if(d.firtina > 0){ d.firtina -= dt; d.fs = (d.fs || 0) - dt; while(d.fs <= 0){ d.fs += .035; atesEt({x: d.x + Math.sin(d.a) * 3, z: d.z + Math.cos(d.a) * 3}, d.a + rnd(-.42, .42), GEMILER[1].hasar * guc() * .95, 105, 1, C(1, .8, .35), 2.6, .5, d); SES.lazer(.7); } }
  if(d.kubbe > 0) M.efekt(4, d.x, .5, d.z, 15, C(.35, 1.5, 1.35), .16, .2, {bag: d, p: G.t * 2}); dostCiz(d, dt);
}
function yetenek(k){ const d = G && G.ben; if(!d || duraklat || d.olu || d.s[k] > 0) return; const q = dolum();
  if(k === 'ozel'){ d.s.ozel = d.s.ozelE = GEMILER[d.tur].yet.sure * q; if(d.tur === 0){ const a = gir.mx || gir.mz ? Math.atan2(gir.mx, gir.mz) : d.a; d.atil = .26; d.vx = Math.sin(a) * 98; d.vz = Math.cos(a) * 98; SES.atil(); M.sok(d.x, d.z, .7); } else if(d.tur === 1){ d.firtina = 1.5; } else { d.kubbe = 6; SES.kubbe(); M.efekt(1, d.x, 0, d.z, 5, C(.4, 1.6, 1.4), 3, .6, {buyu: 2}); } }
  else if(k === 'roket'){ const h = G.dusman.filter(e => gorunur(e, d) && uz(e, d) < 72).sort((a, b) => uz(a, d) - uz(b, d)); d.s.roket = d.s.roketE = 8 * q; for(let i = 0; i < 6; i++) G.roket.push({x: d.x, z: d.z, a: d.a + (i - 2.5) * .5, v: 22, h: 26 * guc() * (1 + d.tur * .3), hed: h.length ? h[i % Math.min(h.length, 6)] : null, t: 2.6, kim: d, b: i * .05}); SES.roket(); }
  else { d.s.onar = d.s.onarE = 18 * q; d.onar = 2.4; SES.kubbe(); } }

/* ---------- tek adım ---------- */
function adim(dt){
  G.t += dt; const B = G.baskin, ben = G.ben;
  // huzme: yanındaki oyuncu yönetir, yoksa kendi döner
  const sende = B && !ben.olu && Math.hypot(ben.x, ben.z) < 21; G.sende = sende; if(sende){ const h = ben.nisan || 0, t = Math.abs(aciF(fenerAci, h)) < Math.PI / 2 ? h : h + Math.PI; fenerAci = don(fenerAci, t, dt * 1.7); } else fenerAci += dt * .4;
  G.dostlar.forEach((d, i) => dostYurut(d, i, dt)); for(const e of [...G.dusman]) if(e.can > 0) dusmanYurut(e, dt);
  for(let i = G.mermi.length - 1; i >= 0; i--){ const m = G.mermi[i]; m.x += m.vx * dt; m.z += m.vz * dt; let bit = (m.t -= dt) <= 0; const ad = Math.hypot(m.vx, m.vz) * dt * .5;
    if(!bit){ if(m.dost){ for(const e of G.dusman) if(e.dogus <= 0 && Math.hypot(e.x - m.x, e.z - m.z) < e.r + ad + .3){ vur(e, m.h, m.kim, m.a); M.kivilcim(m.x, m.z, m.a + Math.PI, m.renk, m.kim.ben ? 4 : 2); bit = 1; break; } }
      else { for(const d of G.dostlar) if(!d.olu && Math.hypot(d.x - m.x, d.z - m.z) < d.r * .72 + m.r * .5 + ad * .6){ if(!(d.dok > 0)){ if(m.kim && m.kim.yavas) d.yavas = 1.6; dostVur(d, m.h, m.x, m.z); bit = 1; } break; } if(!bit && B && Math.hypot(m.x, m.z) < 5.5){ fenerVur(m.h); M.kivilcim(m.x, m.z, m.a + Math.PI, m.renk, 3); bit = 1; } }
      if(!bit) for(const e of G.engel) if(Math.hypot(e.x - m.x, e.z - m.z) < e.r * .9){ M.kivilcim(m.x, m.z, m.a + Math.PI, m.renk, 3); bit = 1; break; } }
    if(bit){ const s = G.mermi.pop(); if(i < G.mermi.length) G.mermi[i] = s; } }
  for(let i = G.roket.length - 1; i >= 0; i--){ const r = G.roket[i]; if(r.b > 0){ r.b -= dt; r.x = r.kim.x; r.z = r.kim.z; continue; } r.t -= dt; r.v = Math.min(74, r.v + 78 * dt); if(!r.hed || r.hed.can <= 0) r.hed = enYakin(r, 50); if(r.hed) r.a = don(r.a, Math.atan2(r.hed.x - r.x, r.hed.z - r.z), dt * 6.5); r.x += Math.sin(r.a) * r.v * dt; r.z += Math.cos(r.a) * r.v * dt; M.parca(r.x, 0, r.z, rnd(-2, 2), rnd(-1, 1), rnd(-2, 2), R_FILO, 3, 1, .5); M.parilti(r.x, .4, r.z, 1.5, C(1, .7, .35), 2);
    const e = G.dusman.find(q => q.dogus <= 0 && Math.hypot(q.x - r.x, q.z - r.z) < q.r + 1.2); if(e || r.t <= 0){ M.patla(r.x, r.z, 1.5); SES.patla(1); for(const q of [...G.dusman]) if(uz(q, r) < q.r + 5) vur(q, r.h, r.kim); G.roket.splice(i, 1); } }
  for(let i = G.isik.length - 1; i >= 0; i--){ const p = G.isik[i]; p.t += dt; const m = uz(p, ben); if(!ben.olu && (m < 17 || (B && p.t > 1.2))){ const k = (m < 17 ? 70 : 55) * dt / (m || 1); p.vx += (ben.x - p.x) * k * 2.4; p.vz += (ben.z - p.z) * k * 2.4; } const s = Math.exp(-2.4 * dt); p.vx *= s; p.vz *= s; p.x += p.vx * dt; p.z += p.vz * dt; if(m < 3 && !ben.olu){ G.kazanc += p.d; SES.al(); G.isik.splice(i, 1); } else if(p.t > 40) G.isik.splice(i, 1); }
  for(let i = G.cevher.length - 1; i >= 0; i--){ const c = G.cevher[i]; if(!ben.olu && uz(c, ben) < 4.6){ G.cevher.splice(i, 1); G.kazanc += 7 * G.B.odul; SES.al(); M.patla(c.x, c.z, .7, C(.3, 1, .8), 1); gorevArt('cevher'); if(!B) cevherKoy(); } }
  for(let i = G.sayi.length - 1; i >= 0; i--) if((G.sayi[i].t += dt) > .8) G.sayi.splice(i, 1);
  if(B) baskinYurut(dt); else if((G.dogur -= dt) <= 0){ G.dogur = 1.6; if(G.dusman.length < 15) gezgin(); }
}

/* ---------- çizim ---------- */
const kamP = {x: 0, z: 26, y: 1}; let uzK = 1;
function kamera(dt){ const [w, h] = M.olcu, k = M.kam, dik = w / h < 1 ? 1.35 : 1; if(ekran !== 'ucus' || !G){ const t = M.zaman.value * .16, g = vitrin.position; if(w / h < .8){ k.position.set(g.x + Math.sin(t) * 19, 9, g.z + Math.cos(t) * 19); k.lookAt(g.x, -4.6, g.z); } else { k.position.set(g.x + Math.sin(t) * 10.5, 3.6, g.z + Math.cos(t) * 10.5); k.lookAt(g.x, .2, g.z); const s = new THREE.Vector3(1, 0, 0).applyQuaternion(k.quaternion).multiplyScalar(2.6); k.position.add(s); k.translateY(-.3); } return; }
  const b = G.ben, on = M.dokunmatik ? 4 : 7, hx = b.x + Math.sin(gir.aci) * on + b.vx * .12, hz = b.z + Math.cos(gir.aci) * on + b.vz * .12, q = 1 - Math.exp(-dt * 4.5); if(!b.olu){ kamP.x += (hx - kamP.x) * q; kamP.z += (hz - kamP.z) * q; } const dev = G.dusman.find(e => e.r > 7), bos = dev ? 1.3 : 1; if(dev && !b.olu){ kamP.x += kis((dev.x - b.x) * .3, -13, 13) * q * .8; kamP.z += kis((dev.z - b.z) * .3, -11, 9) * q * .8; } uzK += (bos - uzK) * Math.min(1, dt); G.sars = Math.max(0, G.sars - dt * 1.9); const s = G.sars ** 2 * 1.5, z = M.zaman.value * 41; const sx = Math.sin(z) * s, sz = Math.cos(z * 1.27) * s; k.position.set(kamP.x + sx, 53 * uzK * dik, kamP.z + 31 * uzK * dik + sz); k.lookAt(kamP.x + sx * .6, 0, kamP.z + sz * .6 - 1); }
let uk, ug, rk, rg; const _p = new THREE.Vector3(), izd = (x, z, y = 0) => { _p.set(x, y, z).project(M.kam); const [w, h] = M.olcu; return [(_p.x * .5 + .5) * w, (-_p.y * .5 + .5) * h]; };
function ustCiz(){ const [w, h] = M.olcu; ug.clearRect(0, 0, w, h); if(!G || ekran !== 'ucus') return; ug.textAlign = 'center'; ug.lineJoin = 'round';
  const yaz = (m, x, y, r, f) => { ug.font = f; ug.lineWidth = 3; ug.strokeStyle = 'rgba(8,9,14,.75)'; ug.strokeText(m, x, y); ug.fillStyle = r; ug.fillText(m, x, y); }, bar = (x, y, g, o, r, b = 3) => { ug.fillStyle = 'rgba(8,9,14,.65)'; ug.fillRect(x - g / 2 - 1, y - 1, g + 2, b + 2); ug.fillStyle = r; ug.fillRect(x - g / 2, y, g * kis(o, 0, 1), b); };
  for(const d of G.dostlar){ if(d.olu) continue; const [x, y] = izd(d.x, d.z + d.r + 2.2); if(d.ben){ bar(x, y, 46, d.kalkan / d.enKalkan, '#6fe0d2'); bar(x, y + 5, 46, d.can / d.enCan, '#ffb84d'); } else { yaz(d.ad, x, y + 8, '#bfe9f2', '600 12px Saira,system-ui'); bar(x, y + 12, 30, d.can / d.enCan, '#7fd7e8', 2); } }
  for(const e of G.dusman){ if(e.r > 7 || e.can >= e.enCan || (e.op != null && e.op < .5)) continue; const [x, y] = izd(e.x, e.z - e.r - 1.4); bar(x, y, 20 + e.r * 7, e.can / e.enCan, '#ff6a4a'); }
  for(const s of G.sayi){ const [x, y] = izd(s.x, s.z); ug.globalAlpha = kis(2.4 - s.t * 3, 0, 1); const b = s.t < .1 ? 1.35 : 1; yaz(s.m, x, y - 16 - s.t * 44, s.r, `700 ${17 * b | 0}px "Saira Condensed",system-ui`); } ug.globalAlpha = 1;
  // ekran dışı yön okları
  const hed = []; const bs = G.dusman.find(e => e.r > 7); if(bs) hed.push([bs, '#ff6a4a']); if(G.baskin) hed.push([FENER, '#ffb84d']); else { const q = G.B.gorev[S.gorev[G.no].no]; const L = q ? q.t === 'cevher' ? G.cevher : G.dusman.filter(e => e.t === q.t) : []; let y = null, en = 1e9; for(const e of L){ const m = uz(e, G.ben); if(m < en){ en = m; y = e; } } if(y) hed.push([y, q.t === 'cevher' ? '#6fe0d2' : '#ff6a4a']); }
  for(const [o, r] of hed){ const [x, y] = izd(o.x, o.z); if(x > 30 && x < w - 30 && y > 30 && y < h - 30) continue; const a = Math.atan2(o.z - G.ben.z, o.x - G.ben.x), R = Math.min(w, h) * .33, cx = w / 2 + Math.cos(a) * R, cy = h / 2 + Math.sin(a) * R; ug.save(); ug.translate(cx, cy); ug.rotate(a); ug.beginPath(); ug.moveTo(15, 0); ug.lineTo(-7, -9); ug.lineTo(-2, 0); ug.lineTo(-7, 9); ug.closePath(); ug.fillStyle = r; ug.strokeStyle = 'rgba(8,9,14,.8)'; ug.lineWidth = 3; ug.stroke(); ug.fill(); ug.restore(); }
  if(!M.dokunmatik && !G.ben.olu){ const [mx, my] = fare; ug.strokeStyle = 'rgba(8,9,14,.7)'; for(const [l, r] of [[4, 'rgba(8,9,14,.6)'], [1.8, '#ffd9a0']]){ ug.lineWidth = l; ug.strokeStyle = r; ug.beginPath(); for(let i = 0; i < 3; i++){ const a = i * 2.094 - 1.571 + (gir.ates ? G.t * 3 : 0); ug.moveTo(mx + Math.cos(a - .6) * 13, my + Math.sin(a - .6) * 13); ug.arc(mx, my, 13, a - .6, a + .6); } ug.stroke(); } ug.fillStyle = '#ffd9a0'; ug.fillRect(mx - 1.5, my - 1.5, 3, 3); }
  radarCiz(); }
function radarCiz(){ const n = rk.width, R = n / 2, k = (R - 4) / (G.R + 6), P = (o, r, c, f) => { rg.fillStyle = c; rg.beginPath(); rg.arc(R + o.x * k, R + o.z * k, r * n / 168, 0, 7); rg.fill(); }; rg.clearRect(0, 0, n, n); rg.fillStyle = 'rgba(11,13,20,.72)'; rg.beginPath(); rg.arc(R, R, R - 2, 0, 7); rg.fill(); rg.strokeStyle = 'rgba(241,232,216,.3)'; rg.lineWidth = n / 168; rg.stroke(); rg.save(); rg.clip(); rg.fillStyle = 'rgba(255,184,77,.2)'; for(const s of [0, Math.PI]){ const a = Math.PI / 2 - fenerAci + s; rg.beginPath(); rg.moveTo(R, R); rg.arc(R, R, 80 * k, a - .15, a + .15); rg.fill(); } for(const e of G.engel) P(e, e.r * k * 168 / n, 'rgba(241,232,216,.2)'); for(const c of G.cevher) P(c, 2, '#6fe0d2'); for(const e of G.dusman) if(e.t !== 'ortu' || e.op > .5) P(e, e.r > 7 ? 6 : 2.3, '#ff6a4a'); for(const d of G.dostlar) if(!d.olu && !d.ben) P(d, 2.2, '#8fe3f3'); P(FENER, 3.4, '#ffb84d'); const b = G.ben; rg.translate(R + b.x * k, R + b.z * k); rg.rotate(Math.PI - b.a); rg.fillStyle = '#fff'; const q = n / 168; rg.beginPath(); rg.moveTo(0, -6.5 * q); rg.lineTo(4 * q, 4 * q); rg.lineTo(-4 * q, 4 * q); rg.fill(); rg.restore(); }
let hudT = 0; const olc = (id, v) => { $(id).firstElementChild.style.transform = `scaleX(${kis(v, 0, 1)})`; };
function hud(dt){ if((hudT -= dt) > 0) return; hudT = .08; const b = G.ben, B = G.baskin; olc('cK', b.kalkan / b.enKalkan); olc('cC', b.can / b.enCan); $('para').textContent = say(S.isik + G.kazanc) + ' ışık'; document.querySelectorAll('.yt').forEach(e => { const k = e.dataset.y, d = b.s[k]; e.style.setProperty('--d', d > 0 ? 1 - d / b.s[k + 'E'] : 1); e.classList.toggle('hazir', !(d > 0)); });
  if(B){ const bs = G.dusman.find(e => e.r > 7), kal = B.kuyruk.length + G.dusman.length; $('oBas').textContent = B.bitti ? (B.zafer ? 'Fener yandı' : 'Fener söndü') : bs ? bs.T.ad : B.no < 0 ? 'Hazırlan' : B.no < 6 ? `${B.no + 1}. dalga / 6` : 'Koza'; olc('cB', bs ? bs.can / bs.enCan : B.no < 6 && B.say ? kal / B.say : 0); olc('cF', B.fener / B.enFener); $('cF').style.boxShadow = B.fVur > 0 ? '0 0 0 2px #ff6a4a' : ''; $('oAlt').textContent = (bs && bs.ortulu ? 'Örtülü: huzmeyi üstüne tut · ' : G.sende ? 'Huzme sende · ' : '') + `Fener %${Math.ceil(B.fener / B.enFener * 100)}`;
    $('sira').innerHTML = [...G.dostlar].sort((a, q) => q.hasarT - a.hasarT).map((d, i) => `<div class="${d.ben ? 'ben' : ''}"><span>${i + 1}</span><span>${d.ad}</span><span>${say(d.hasarT)}</span></div>`).join(''); } else { $('sira').innerHTML = ''; $('orta').classList.add('gizli'); } }
let hbT = 0, ipT = 0; function haber(a, b = ''){ const e = $('haber'); e.children[0].textContent = a; e.children[1].textContent = b; e.style.opacity = 1; e.classList.remove('gel'); void e.offsetWidth; e.classList.add('gel'); hbT = 3.4; } function ipucu(m, s){ $('ipucu').textContent = m; $('ipucu').style.opacity = 1; ipT = s; }

/* ---------- hangar ---------- */
let sekme = 'bolge';
function vitrinKur(){ if(vitrin) M.sahne.remove(vitrin); vitrin = M.gemi(S.gemi); vitrin.position.set(34, 0, 30); vitrin.userData.alev.forEach(a => a.scale.set(1, 1, .5)); M.sahne.add(vitrin); }
function hangarAc(){ ucusBit(); duraklat = false; $('pencere').classList.add('gizli'); bolgeHazirla(S.harita); vitrinKur(); ekranAc('hangar'); hangarCiz(); }
function ekranAc(e){ ekran = e; $('hangar').classList.toggle('gizli', e !== 'hangar'); $('ucus').classList.toggle('gizli', e !== 'ucus'); M.gokIsik(e === 'ucus' ? .42 : .9); $('k').style.cursor = e === 'ucus' && !M.dokunmatik ? 'none' : ''; }
function hangarCiz(){ const b = GEMILER[S.gemi]; $('kPara').textContent = say(S.isik); document.querySelectorAll('#sekme button').forEach(q => { const a = q.dataset.s === sekme; q.classList.toggle('ac', a); q.setAttribute('aria-selected', a); });
  const o = (a, v, en, m) => `<div class="olcu"><span>${a}</span><s><b style="width:${Math.min(100, v / en * 100)}%"></b></s><span>${m}</span></div>`; $('gemiBilgi').innerHTML = `<h2>${b.ad}</h2><p>${b.bil}</p>` + o('Ateş gücü', b.hasar * b.ates * guc(), 480, say(b.hasar * b.ates * guc())) + o('Dayanım', (b.can + b.kalkan) * daya(), 2250, say((b.can + b.kalkan) * daya())) + o('Hız', b.hiz * motorC(), 40, say(b.hiz * motorC())) + o('Filo', botSay(), 6, botSay() + ' pilot');
  let h = ''; if(sekme === 'gemi') h = GEMILER.map((g, i) => { const v = S.gemiler.includes(i); return `<div class="sat ${i === S.gemi ? 'sec' : ''}"><h3>${g.ad}</h3><p>${g.yet.ad}</p><button class="al yan ${i === S.gemi ? '' : v ? 'dolu' : ''}" data-g="${i}" ${i === S.gemi || (!v && S.isik < g.fiyat) ? 'disabled' : ''}>${i === S.gemi ? 'Seçili' : v ? 'Seç' : say(g.fiyat) + ' ışık'}</button></div>`; }).join('');
  else if(sekme === 'atolye') h = ATOLYE.map(a => { const s = S.sv[a.k], son = s >= a.en, f = fiyat(a.k, s); return `<div class="sat"><div><h3>${a.ad}</h3><div class="kad">${Array.from({length: a.en}, (_, i) => `<i class="${i < s ? 'd' : ''}"></i>`).join('')}</div></div><p>${a.bil}</p><button class="al yan" data-a="${a.k}" ${son || S.isik < f ? 'disabled' : ''}>${son ? 'Tamam' : say(f) + ' ışık'}</button></div>`; }).join('');
  else h = BOLGELER.map((q, i) => { const k = i >= S.acik, z = S.zafer[i], d = S.gorev[i]; return `<button class="sat ${i === S.harita ? 'sec' : ''} ${k ? 'kilit' : ''}" data-b="${i}" ${k ? 'disabled' : ''}><h3>${q.ad}</h3><p>${k ? 'Önceki feneri yakınca açılır.' : q.bil}</p><span class="yan">${k ? 'Kilitli' : z ? 'Yanıyor' + (S.enSure[i] ? `, ${S.enSure[i] / 60 | 0}:${String(S.enSure[i] % 60).padStart(2, '0')}` : '') : d.no >= q.gorev.length ? 'Baskın hazır' : `Görev ${d.no + 1} / ${q.gorev.length}`}</span></button>`; }).join('');
  $('liste').innerHTML = h; $('uc').textContent = `${BOLGELER[S.harita].ad}: uçuşa çık`; }
$('liste').onclick = e => { const b = e.target.closest('button'); if(!b || b.disabled) return; SES.baslat(); SES.tik(); if(b.dataset.g != null){ const i = +b.dataset.g; if(!S.gemiler.includes(i)){ if(S.isik < GEMILER[i].fiyat) return; S.isik -= GEMILER[i].fiyat; S.gemiler.push(i); SES.zafer(); } S.gemi = i; vitrinKur(); } else if(b.dataset.a){ const k = b.dataset.a, f = fiyat(k, S.sv[k]); if(S.isik < f) return; S.isik -= f; S.sv[k]++; SES.kubbe(); M.efekt(1, vitrin.position.x, 0, vitrin.position.z, 4, C(1, .65, .25), 2.5, .7, {buyu: 1.5}); } else { S.harita = +b.dataset.b; bolgeHazirla(S.harita); } kaydet(); hangarCiz(); };
$('sekme').onclick = e => { const b = e.target.closest('button'); if(b){ sekme = b.dataset.s; SES.baslat(); SES.tik(); hangarCiz(); } };
$('uc').onclick = () => ucusBasla(); $('baskin').onclick = () => baskinBasla(); $('dur').onclick = () => durdur();
let penIs = {}; function pencere(h, is){ $('penIc').innerHTML = h; penIs = is; $('pencere').classList.remove('gizli'); $('k').style.cursor = ''; gir.ates = false; }
$('pencere').onclick = e => { const b = e.target.closest('[data-is]'); if(b && penIs[b.dataset.is]){ SES.tik(); penIs[b.dataset.is](b); } };
function durdur(){ if(!G || duraklat) return; duraklat = true; const ciz = () => { const q = S.ayar.kalite < 0 ? M.kalite : S.ayar.kalite; pencere(`<h2>Duraklatıldı</h2><div class="ayr"><label for="aS">Ses</label><input id="aS" type="range" min="0" max="1" step=".05" value="${S.ayar.ses}"></div><div class="ayr"><label for="aM">Müzik</label><input id="aM" type="range" min="0" max="1" step=".05" value="${S.ayar.muzik}"></div><div class="ayr"><span>Görüntü</span><div>${['Hızlı', 'Dengeli', 'En iyi'].map((a, i) => `<button data-is="kalite" data-n="${i}" class="${i === q ? 'ac' : ''}">${a}</button>`).join('')}</div></div>${M.dokunmatik ? '' : '<div class="tus"><b>WASD</b><span>Uçuş</span><b>Fare</b><span>Nişan ve ateş</span><b>Boşluk</b><span>Gemi yeteneği</span><b>Q</b><span>Roket</span><b>E</b><span>Onarım</span></div>'}<div class="dg"><button data-is="us">Hangara dön</button><button class="bir" data-is="devam">Devam et</button></div>`, {devam, us: hangarAc, kalite: b => { S.ayar.kalite = +b.dataset.n; M.kaliteAyar(S.ayar.kalite); kaydet(); ciz(); }}); $('aS').oninput = e => { S.ayar.ses = +e.target.value; SES.ayar(); }; $('aM').oninput = e => { S.ayar.muzik = +e.target.value; SES.ayar(); }; }; ciz(); }
function devam(){ duraklat = false; $('pencere').classList.add('gizli'); kaydet(); ekranAc('ucus'); }

/* ---------- girdi ---------- */
const fare = [0, 0], zemin = (x, y) => { const [w, h] = M.olcu, v = new THREE.Vector3(x / w * 2 - 1, 1 - y / h * 2, .5).unproject(M.kam).sub(M.kam.position), t = -M.kam.position.y / v.y; return {x: M.kam.position.x + v.x * t, z: M.kam.position.z + v.z * t}; };
addEventListener('keydown', e => { if(e.repeat) return; tus[e.code] = 1; if(ekran !== 'ucus') return; if(e.code === 'Space'){ e.preventDefault(); if(!duraklat) yetenek('ozel'); } if(e.code === 'KeyQ') yetenek('roket'); if(e.code === 'KeyE') yetenek('onar'); if(e.code === 'KeyF' && G && !$('baskin').classList.contains('gizli')) baskinBasla(); if(e.code === 'Escape' || e.code === 'KeyP'){ if(!duraklat) durdur(); else if(G) devam(); } });
addEventListener('keyup', e => { tus[e.code] = 0; }); addEventListener('blur', () => { for(const k in tus) tus[k] = 0; gir.ates = false; });
const cub = {sol: null, sag: null}, kan = $('k');
kan.addEventListener('contextmenu', e => e.preventDefault());
kan.addEventListener('pointerdown', e => { SES.baslat(); if(ekran !== 'ucus') return; if(e.pointerType === 'mouse'){ fare[0] = e.clientX; fare[1] = e.clientY; if(e.button === 0) gir.ates = true; if(e.button === 2) yetenek('roket'); return; } const t = e.clientX < innerWidth * .45 ? 'sol' : 'sag'; if(cub[t]) return; try{ kan.setPointerCapture(e.pointerId); }catch(x){} cub[t] = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0}; cubCiz(); });
addEventListener('pointermove', e => { if(e.pointerType === 'mouse'){ fare[0] = e.clientX; fare[1] = e.clientY; return; } for(const t of ['sol', 'sag']){ const c = cub[t]; if(c && c.id === e.pointerId){ let x = (e.clientX - c.x) / 56, y = (e.clientY - c.y) / 56; const l = Math.hypot(x, y); if(l > 1){ x /= l; y /= l; } c.dx = x; c.dy = y; cubCiz(); } } });
const birak = e => { if(e.pointerType === 'mouse'){ if(e.button === 0) gir.ates = false; return; } for(const t of ['sol', 'sag']) if(cub[t] && cub[t].id === e.pointerId) cub[t] = null; cubCiz(); }; addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
function cubCiz(){ for(const [t, id, vx, vy] of [['sol', 'cbS', 100, 100], ['sag', 'cbD', innerWidth - 100, 100]]){ const el = $(id), c = cub[t]; el.classList.toggle('gizli', !M.dokunmatik); el.classList.toggle('ac', !!c); el.style.left = (c ? c.x : vx) + 'px'; el.style.top = (c ? c.y : innerHeight - vy) + 'px'; el.firstElementChild.style.transform = c ? `translate(${c.dx * 36}px,${c.dy * 36}px)` : ''; } }
document.querySelectorAll('.yt').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); yetenek(b.dataset.y); }));
function girdi(){ let x = (tus.KeyD || tus.ArrowRight ? 1 : 0) - (tus.KeyA || tus.ArrowLeft ? 1 : 0), z = (tus.KeyS || tus.ArrowDown ? 1 : 0) - (tus.KeyW || tus.ArrowUp ? 1 : 0); const l = Math.hypot(x, z) || 1; x /= l; z /= l; if(cub.sol){ x = cub.sol.dx; z = cub.sol.dy; } gir.mx = x; gir.mz = z;
  if(M.dokunmatik || cub.sag){ const c = cub.sag; gir.ates = !!c; gir.oto = !!c && Math.hypot(c.dx, c.dy) < .3; if(c && !gir.oto) gir.aci = Math.atan2(c.dx, c.dy); else if(gir.oto && G.ben.nisan != null) gir.aci = G.ben.nisan; else if(x || z) gir.aci = Math.atan2(x, z); } else { const p = zemin(...fare); gir.oto = false; gir.aci = Math.atan2(p.x - G.ben.x, p.z - G.ben.z); } }

/* ---------- döngü ---------- */
let son = 0, yavasT = 0, kareO = 16, elle = false;
function kare(t){ requestAnimationFrame(kare); if(elle) return; const ham = (t - son) / 1000, dt = Math.min(.05, ham); son = t; if(!(dt > 0) || document.hidden) return;
  // kare hızı düşük kalırsa kaliteyi kendiliğinden indir (oyuncu seçmediyse)
  if(S.ayar.kalite < 0 && ham < .2){ kareO += (ham * 1000 - kareO) * .04; yavasT = kareO > 25 ? yavasT + ham : 0; if(yavasT > 4 && M.kalite > (M.dokunmatik || kareO > 55 ? 0 : 1)){ M.kaliteAyar(M.kalite - 1); yavasT = 0; kareO = 16; } }
  ciz1(dt); }
function ciz1(dt, girdiYok){ const ak = G && !duraklat; if(ak){ if(!girdiYok) girdi(); adim(dt); if(!G) return; hud(dt); if((hbT -= dt) < 0) $('haber').style.opacity = 0; if((ipT -= dt) < 0) $('ipucu').style.opacity = 0; } else if(!G) fenerAci += dt * .25;
  if(G){ for(const m of G.mermi) M.mermiCiz.push({x: m.x, z: m.z, a: m.a, r: m.renk, boy: m.boy}); for(const p of G.isik) M.parilti(p.x, .4, p.z, 1.5 + Math.sin(G.t * 9 + p.x) * .2, C(1, .72, .25), 2.2); for(const c of G.cevher){ M.kristal.push(c); M.parilti(c.x, .4, c.z, 3.4, C(.2, 1, .75), .35); } const y = G.dusman.find(e => e.t === 'isikyiyen'); G.kar = (G.kar || 0) + ((y && y.ortulu ? .55 : 0) - (G.kar || 0)) * Math.min(1, dt * 1.5); M.ekran({kar: G.kar}); }
  const yan = G ? (G.baskin ? .85 * (.35 + .65 * G.baskin.fener / G.baskin.enFener) : S.zafer[G.no] ? .8 : .25) : S.zafer[S.harita] ? .7 : .25; M.fenerOyna(fenerAci, dt, G && G.baskin && G.baskin.bitti ? (G.baskin.zafer ? 2 : 0) : yan); M.efektYurut(ak || !G ? dt : 0); kamera(dt); M.ciz(ak || !G ? dt : 0); ustCiz(); }
function boyut(){ M.boyut(); const [w, h] = M.olcu, o = Math.min(devicePixelRatio || 1, 1.5); uk.width = w * o; uk.height = h * o; ug.setTransform(o, 0, 0, o, 0, 0); const r = rk.clientWidth || 168; rk.width = rk.height = r * o; cubCiz(); }
addEventListener('resize', () => { if(uk) boyut(); }); document.addEventListener('visibilitychange', () => { if(document.hidden){ if(G && !duraklat) durdur(); if(SES.ac) SES.ac.suspend(); } else if(SES.ac) SES.ac.resume(); }); addEventListener('pagehide', () => { if(G){ S.isik += Math.round(G.kazanc); G.kazanc = 0; } kaydet(); });

HESAP.ready.then(async () => {
  const nefes = m => { $('yukYazi').textContent = m; return new Promise(r => setTimeout(r, 30)); };
  try{ yukle(); uk = $('ust'); ug = uk.getContext('2d'); rk = $('radar'); rg = rk.getContext('2d'); document.body.classList.toggle('tch', M.dokunmatik); if(S.ayar.kalite >= 0) M.kaliteAyar(S.ayar.kalite); else M.kaliteAyar(M.dokunmatik ? 1 : 2); await nefes('Gemiler yapılıyor'); M.baslat($('k')); M.malzemeKur(); boyut(); M.fenerKur(); vitrinKur(); await nefes('Gökyüzü çiziliyor'); bolgeHazirla(S.harita); await nefes('Güveler uyanıyor');
    const on = []; for(const t of Object.keys(TUR)){ if(t === 'koza') continue; const g = M.guve(t); g.position.set(34, -8, 30); M.sahne.add(g); on.push(g); await nefes('Güveler uyanıyor'); } for(const i of [0, 1, 2]){ const g = M.gemi(i); g.position.set(34, -8, 30); M.sahne.add(g); on.push(g); } ekranAc('hangar'); ciz1(.016); on.forEach(g => M.sahne.remove(g)); hangarCiz(); $('yukle').style.opacity = 0; setTimeout(() => $('yukle').classList.add('gizli'), 750); requestAnimationFrame(t => { son = t; kare(t); }); }
  catch(e){ console.error(e); $('yukYazi').textContent = 'Oyun açılamadı. Tarayıcında 3D görüntü (WebGL 2) kapalı olabilir; güncel Chrome, Edge ya da Safari ile dene.'; document.querySelector('#yukle i').style.display = 'none'; }
});
