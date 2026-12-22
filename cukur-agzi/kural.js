// Çukur Ağzı: oyunun kuralları. Çizim ve dokunuştan bağımsızdır; tarayıcıda KURAL olarak, denge botunda Node modülü olarak çalışır.
// Dünya: çukurun ortası (0,0), surun iç yüzü R = 100 birim uzakta. Yaratıklar çukurun ağzından çıkıp dışa, sura yürür.
(function(kok){
'use strict';
const R = 100, CUKUR = 13, SUR_ON = 96;            // surun önünde durup vururlar

// kule yuvaları: iç halkada 6, dış halkada 12
const YUVALAR = [];
for(let i = 0; i < 6; i++){ const a = (i + .5) / 6 * Math.PI * 2; YUVALAR.push({x: Math.cos(a) * 27, y: Math.sin(a) * 27}); }
for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; YUVALAR.push({x: Math.cos(a) * 70, y: Math.sin(a) * 70}); }

// kuleler. acilis: kilidin açılması için gereken en iyi dalga
const KULE = {
  tufek: {ad: 'Tüfek',  fiyat: 40,  hasar: 6,  hiz: 2.4, menzil: 48, acilis: 0,  not: 'Hızlı, tek hedef'},
  top:   {ad: 'Top',    fiyat: 70,  hasar: 28, hiz: .7,  menzil: 46, alan: 8, acilis: 0,  not: 'Ağır gülle, küçük alan'},
  alev:  {ad: 'Alev',   fiyat: 110, hasar: 16, hiz: 0,   menzil: 22, acilis: 0,  not: 'Yakındaki herkesi yakar, kabuğu yarı deler'},
  simsek:{ad: 'Şimşek', fiyat: 170, hasar: 15, hiz: 1,   menzil: 50, zincir: 3, acilis: 6,  not: 'Yaratıktan yaratığa sıçrar'},
  havan: {ad: 'Havan',  fiyat: 230, hasar: 60, hiz: .33, menzil: 90, alan: 15, acilis: 14, not: 'Uzağa, geniş alana'},
  buz:   {ad: 'Buz',    fiyat: 160, hasar: 3,  hiz: 0,   menzil: 28, acilis: 24, not: 'Yavaşlatır'}
};
const KULELER = Object.keys(KULE);
const SEVIYE_EN = 20;
const yukseltFiyat = (tip, sv) => Math.round(KULE[tip].fiyat * Math.pow(1.62, sv));      // sv -> sv+1
const seviyeCarpan = sv => Math.pow(1.5, sv - 1);

// yaratıklar (görüntü sırası grafik.js ile aynı)
const YARATIK = {
  kazici:  {ad: 'Kazıcı',  can: 20,  hiz: 9,  zirh: 0, ganimet: 3,  vurus: 1.2,  boy: 5},
  cevik:   {ad: 'Çevik',   can: 11,  hiz: 16, zirh: 0, ganimet: 3,  vurus: 1,  boy: 4},
  kabuklu: {ad: 'Kabuklu', can: 46,  hiz: 6,  zirh: 5, ganimet: 6,  vurus: 2.5,  boy: 6.5},
  kurt:    {ad: 'Kurtçuk', can: 6,   hiz: 11, zirh: 0, ganimet: 1,  vurus: .5, boy: 3},
  aga:     {ad: 'Çukur Ağası', can: 260, hiz: 5, zirh: 2, ganimet: 60, vurus: 5, boy: 11}
};
const YARATIKLAR = Object.keys(YARATIK);

// atölye: kalıcı güçlendirmeler (mühürle)
const ATOLYE = {
  sur:     {ad: 'Kalın sur',    not: 'Sur dayanıklılığı +%25',         fiyat: 8,  en: 25},
  onarim:  {ad: 'Taşçılar',     not: 'Her dalga sonu sur %3 onarılır', fiyat: 12, en: 10},
  hasar:   {ad: 'Dövme demir',  not: 'Bütün kulelerin hasarı +%12',    fiyat: 10, en: 30},
  hiz:     {ad: 'Yağlı mekanizma', not: 'Atış hızı +%6',               fiyat: 12, en: 15},
  ganimet: {ad: 'Leş toplayıcı', not: 'Gümüş kazancı +%12',            fiyat: 10, en: 25},
  hazine:  {ad: 'Erzak sandığı', not: 'Tura +40 gümüşle başla',        fiyat: 6,  en: 25},
  muhur:   {ad: 'Mühürdar',     not: 'Tur sonu mühür +%10',            fiyat: 15, en: 20}
};
const ATOLYELER = Object.keys(ATOLYE);
const atolyeFiyat = (k, sv) => Math.round(ATOLYE[k].fiyat * Math.pow(1.6, sv));

const HEDEF = 50;

// tur sonunda kazanılan mühür: geçilen her dalga bir öncekinden biraz daha değerli
function muhurHesap(gecilen, atolye){
  let t = 0; for(let i = 1; i <= gecilen; i++) t += 1 + i * .15;
  return Math.floor(t * (1 + .1 * (atolye.muhur || 0)));
}

// dalga dalga gelen yaratıklar: [tip, sayı]
function dalgaListe(w){
  const l = [['kazici', 4 + Math.floor(w * .6)]];
  if(w >= 3) l.push(['cevik', 2 + Math.floor(w * .3)]);
  if(w >= 4 && w % 2 === 0) l.push(['kurt', 8 + Math.floor(w * .5)]);
  if(w >= 6) l.push(['kabuklu', 1 + Math.floor((w - 4) * .3)]);
  if(w % 5 === 0 && w >= 10) l.push(['aga', w % 10 === 0 && w >= 30 ? 2 : 1]);
  return l;
}
const canCarpan = w => Math.pow(1.15, w - 1);
const ganimetCarpan = w => Math.pow(1.105, w - 1);

// rastgelelik: her tur için tohumlu, böylece kayıttan dönülen dalga aynı akar (kumar yok, yalnızca dağılım)
function tohum(n){ let s = n >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function surEn(atolye){ return Math.round(100 * (1 + .25 * (atolye.sur || 0))); }

// yeni tur; kayit = kalıcı kayıt (atolye, enIyi), ara = yarım kalmış turun anlık görüntüsü
function yeniTur(kayit, ara){
  const at = kayit.atolye || {};
  const s = {
    at, enIyi: kayit.enIyi || 0,
    dalga: 0, altin: 120 + 40 * (at.hazine || 0), sur: surEn(at), surEn: surEn(at),
    kuleler: YUVALAR.map(() => null), yaratik: [], mermi: [], olay: [],
    hazirlik: 15, sure: 0, dalgaT: 0, kuyruk: [], dogumT: 0, bitti: false, kazandi: false, gecilen: 0, oldurulen: 0,
    rnd: tohum(1 + (kayit.turlar || 0) * 7919)
  };
  if(ara && ara.kuleler){
    s.dalga = Math.max(0, (ara.dalga | 0) - 1); s.gecilen = ara.gecilen | 0; s.altin = +ara.altin || 0;
    s.sur = Math.max(1, Math.min(s.surEn, +ara.sur || s.surEn)); s.sure = +ara.sure || 0; s.oldurulen = ara.oldurulen | 0; s.kazandi = !!ara.kazandi;
    ara.kuleler.forEach((k, i) => { if(k && KULE[k.tip] && i < YUVALAR.length) s.kuleler[i] = kuleYap(k.tip, Math.max(1, Math.min(SEVIYE_EN, k.sv | 0)), i, k.harcanan); });
  }
  dalgaBaslat(s);
  return s;
}
function araKayit(s){   // yarım turu sakla: dalga baştan başlar, kuleler ve gümüş kalır
  return {dalga: s.dalga, gecilen: s.gecilen, altin: Math.floor(s.altin), sur: Math.ceil(s.sur), sure: Math.round(s.sure), oldurulen: s.oldurulen, kazandi: s.kazandi,
    kuleler: s.kuleler.map(k => k && {tip: k.tip, sv: k.sv, harcanan: k.harcanan})};
}
function kuleYap(tip, sv, yuva, harcanan){
  let h = 0; for(let i = 0; i < sv; i++) h += i ? yukseltFiyat(tip, i) : KULE[tip].fiyat;
  return {tip, sv, yuva, x: YUVALAR[yuva].x, y: YUVALAR[yuva].y, bekle: 0, aci: Math.atan2(-YUVALAR[yuva].y, -YUVALAR[yuva].x), harcanan: harcanan || h, atis: 0};
}
function dalgaBaslat(s){
  s.dalga++; s.dalgaT = 0;
  if(s.dalga > s.enIyi) s.enIyi = s.dalga;
  const k = [];
  for(const [tip, n] of dalgaListe(s.dalga)) for(let i = 0; i < n; i++) k.push(tip);
  for(let i = k.length - 1; i > 0; i--){ const j = Math.floor(s.rnd() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  // ağalar sona
  k.sort((a, b) => (a === 'aga') - (b === 'aga'));
  s.kuyruk = k; s.dogumAra = Math.min(1.1, (12 + k.length * .2) / k.length); s.dogumT = .5;
  s.olay.push({t: 'dalga', n: s.dalga});
}
function yaratikDogur(s, tip){
  const y = YARATIK[tip], w = s.dalga, a = s.rnd() * Math.PI * 2;
  const can = y.can * canCarpan(w);
  const grup = tip === 'kurt' ? 1 : 0;
  s.yaratik.push({tip, w, a, r: CUKUR - 2, can, canEn: can, hiz: y.hiz * (.92 + s.rnd() * .16), zirh: y.zirh * (1 + w * .04),
    ganimet: y.ganimet * ganimetCarpan(w), vurus: y.vurus * Math.pow(1.06, w - 1), boy: y.boy, yavas: 0, yavasT: 0,
    sal: s.rnd() * 6.28, salH: (grup ? .25 : .12) * (s.rnd() < .5 ? -1 : 1), x: 0, y: 0, yon: a, adimT: s.rnd(), cikis: .6, vuruyor: false, isik: 0});
}

function bonus(s){ const at = s.at; return {hasar: 1 + .12 * (at.hasar || 0), hiz: 1 + .06 * (at.hiz || 0), ganimet: 1 + .12 * (at.ganimet || 0)}; }
function kuleDeger(k, b){
  const d = KULE[k.tip], c = seviyeCarpan(k.sv);
  return {hasar: d.hasar * c * b.hasar, hiz: d.hiz * b.hiz * (1 + .03 * (k.sv - 1)), menzil: d.menzil * (1 + .035 * (k.sv - 1)),
    alan: d.alan ? d.alan * (1 + .03 * (k.sv - 1)) : 0, zincir: d.zincir ? d.zincir + Math.floor((k.sv - 1) / 3) : 0,
    yavas: k.tip === 'buz' ? Math.min(.6, .3 + .03 * (k.sv - 1)) : 0};
}

function vur(s, e, h, delici){
  const z = delici ? e.zirh * .5 : e.zirh;
  e.can -= Math.max(h * .15, h - z); e.isik = .12;
}
function oldur(s, b){
  const kalan = [];
  for(const e of s.yaratik){
    if(e.can > 0){ kalan.push(e); continue; }
    s.altin += e.ganimet * b.ganimet; s.oldurulen++;
    s.olay.push({t: 'ol', x: e.x, y: e.y, tip: e.tip, boy: e.boy});
  }
  s.yaratik = kalan;
}

function hedefSec(s, k, m, en){
  let iyi = null, ir = -1;
  for(const e of s.yaratik){
    if(e.cikis > .3) continue;
    const dx = e.x - k.x, dy = e.y - k.y, d2 = dx * dx + dy * dy;
    if(d2 > m * m || (en && d2 < en * en)) continue;
    const r = e.r + (e.can > 0 ? 0 : -1000);
    if(r > ir){ ir = r; iyi = e; }
  }
  return iyi;
}

function adim(s, dt){
  if(s.bitti) return;
  if(s.hazirlik > 0){ s.hazirlik = Math.max(0, s.hazirlik - dt); return; }   // tur başında kule kurmaya zaman
  s.sure += dt; s.dalgaT += dt;
  const b = bonus(s);
  // doğum
  if(s.kuyruk.length){ s.dogumT -= dt; while(s.dogumT <= 0 && s.kuyruk.length){ yaratikDogur(s, s.kuyruk.shift()); s.dogumT += s.dogumAra; } }
  // yürüyüş
  for(const e of s.yaratik){
    if(e.cikis > 0) e.cikis -= dt;
    if(e.isik > 0) e.isik -= dt;
    if(e.yavasT > 0){ e.yavasT -= dt; if(e.yavasT <= 0) e.yavas = 0; }
    const v = e.hiz * (1 - e.yavas);
    if(e.r < SUR_ON - e.boy * .5){
      e.r = Math.min(SUR_ON - e.boy * .5, e.r + v * dt * (e.cikis > 0 ? .4 : 1));
      e.sal += dt * 1.6; e.a += Math.cos(e.sal) * e.salH * dt * (20 / Math.max(20, e.r));
      e.adimT += dt * v * .18; e.vuruyor = false;
    } else {
      e.vuruyor = true; e.adimT += dt * 1.2;
      s.sur -= e.vurus * dt;
    }
    const nx = Math.cos(e.a) * e.r, ny = Math.sin(e.a) * e.r;
    if(!e.vuruyor && (nx !== e.x || ny !== e.y)) e.yon = Math.atan2(ny - e.y, nx - e.x);
    e.x = nx; e.y = ny;
  }
  // kuleler
  for(const k of s.kuleler){
    if(!k) continue;
    const d = kuleDeger(k, b);
    if(k.atis > 0) k.atis -= dt;
    if(k.tip === 'alev' || k.tip === 'buz'){
      let var_ = false, yakin = null, yr = 1e9;
      for(const e of s.yaratik){
        if(e.cikis > .3) continue;
        const dx = e.x - k.x, dy = e.y - k.y, d2 = dx * dx + dy * dy;
        if(d2 > d.menzil * d.menzil) continue;
        var_ = true; if(d2 < yr){ yr = d2; yakin = e; }
        vur(s, e, d.hasar * dt, k.tip === 'alev');
        if(k.tip === 'buz'){ e.yavas = Math.max(e.yavas, d.yavas); e.yavasT = .4; }
        else e.isik = 0;
      }
      if(yakin) k.aci = Math.atan2(yakin.y - k.y, yakin.x - k.x);
      k.calisiyor = var_;
      continue;
    }
    k.bekle -= dt;
    if(k.bekle > 0) continue;
    const e = hedefSec(s, k, d.menzil, k.tip === 'havan' ? 14 : 0);
    if(!e){ k.bekle = 0; continue; }
    k.bekle += 1 / d.hiz; if(k.bekle < 0) k.bekle = 0;
    k.aci = Math.atan2(e.y - k.y, e.x - k.x); k.atis = .12;
    if(k.tip === 'tufek'){ vur(s, e, d.hasar); s.olay.push({t: 'iz', x1: k.x, y1: k.y, x2: e.x, y2: e.y}); }
    else if(k.tip === 'top'){
      s.mermi.push({t: 'gulle', x0: k.x, y0: k.y, x: e.x, y: e.y, hedef: e, sure: .22, kalan: .22, hasar: d.hasar, alan: d.alan});
    }
    else if(k.tip === 'havan'){
      // düşeceği yeri tahmin et
      const uc = 1.1, r2 = Math.min(SUR_ON - e.boy * .5, e.r + e.hiz * (1 - e.yavas) * uc);
      s.mermi.push({t: 'havan', x0: k.x, y0: k.y, x: Math.cos(e.a) * r2, y: Math.sin(e.a) * r2, sure: uc, kalan: uc, hasar: d.hasar, alan: d.alan});
    }
    else if(k.tip === 'simsek'){
      const vurulan = new Set([e]); let son = e, h = d.hasar; const yol = [{x: k.x, y: k.y}, {x: e.x, y: e.y}];
      vur(s, e, h);
      for(let i = 0; i < d.zincir; i++){
        let ii = null, iy = 22 * 22;
        for(const o of s.yaratik){ if(vurulan.has(o) || o.cikis > .3) continue; const dx = o.x - son.x, dy = o.y - son.y, d2 = dx * dx + dy * dy; if(d2 < iy){ iy = d2; ii = o; } }
        if(!ii) break;
        h *= .82; vur(s, ii, h); vurulan.add(ii); son = ii; yol.push({x: ii.x, y: ii.y});
      }
      s.olay.push({t: 'simsek', yol});
    }
  }
  // mermiler
  const kalan = [];
  for(const m of s.mermi){
    m.kalan -= dt;
    if(m.t === 'gulle' && m.hedef && m.hedef.can > 0){ m.x = m.hedef.x; m.y = m.hedef.y; }
    if(m.kalan > 0){ kalan.push(m); continue; }
    for(const e of s.yaratik){ const dx = e.x - m.x, dy = e.y - m.y; if(dx * dx + dy * dy <= (m.alan + e.boy * .5) ** 2) vur(s, e, m.hasar); }
    s.olay.push({t: 'patla', x: m.x, y: m.y, r: m.alan, buyuk: m.t === 'havan'});
  }
  s.mermi = kalan;
  oldur(s, b);
  // dalga akışı: hepsi ölünce kısa ara, uzarsa bir sonraki üstüne gelir
  // geçilen dalga: o dalgadan ve öncekilerden canlı yaratık kalmamış
  let enEski = s.kuyruk.length ? s.dalga : Infinity;
  for(const e of s.yaratik) if(e.w < enEski) enEski = e.w;
  const gec = enEski === Infinity ? s.dalga : enEski - 1;
  if(gec > s.gecilen){
    for(let n = s.gecilen + 1; n <= gec; n++) s.olay.push({t: 'gecti', n});
    s.gecilen = gec;
    if(s.gecilen >= HEDEF && !s.kazandi){ s.kazandi = true; s.olay.push({t: 'zafer'}); }
  }
  const temiz = !s.kuyruk.length && !s.yaratik.length;
  if(temiz && !s.temizT){
    s.temizT = 4;
    s.altin += (5 + s.dalga * 2) * b.ganimet;
    s.sur = Math.min(s.surEn, s.sur + s.surEn * .03 * (s.at.onarim || 0));
    s.olay.push({t: 'temiz', n: s.dalga});
  }
  if(s.temizT){ s.temizT -= dt; if(s.temizT <= 0){ s.temizT = 0; dalgaBaslat(s); } }
  else if(!s.kuyruk.length && s.dalgaT > 32) dalgaBaslat(s);
  if(s.sur <= 0){ s.sur = 0; s.bitti = true; s.olay.push({t: 'yikildi'}); }
}

function kur(s, yuva, tip){
  const d = KULE[tip]; if(!d || s.kuleler[yuva] || s.altin < d.fiyat || s.enIyi < d.acilis) return false;
  s.altin -= d.fiyat; s.kuleler[yuva] = kuleYap(tip, 1, yuva, d.fiyat); return true;
}
function yukselt(s, yuva){
  const k = s.kuleler[yuva]; if(!k || k.sv >= SEVIYE_EN) return false;
  const f = yukseltFiyat(k.tip, k.sv); if(s.altin < f) return false;
  s.altin -= f; k.sv++; k.harcanan += f; return true;
}
const satisDeger = k => Math.floor(k.harcanan * .7);
function sat(s, yuva){ const k = s.kuleler[yuva]; if(!k) return false; s.altin += satisDeger(k); s.kuleler[yuva] = null; return true; }

const API = {R, CUKUR, SUR_ON, YUVALAR, KULE, KULELER, SEVIYE_EN, YARATIK, YARATIKLAR, ATOLYE, ATOLYELER, HEDEF,
  baslat: s => { s.hazirlik = 0; }, yukseltFiyat, atolyeFiyat, muhurHesap, dalgaListe, surEn, yeniTur, araKayit, adim, kur, yukselt, sat, satisDeger, kuleDeger, bonus};
if(typeof module !== 'undefined' && module.exports) module.exports = API; else kok.KURAL = API;
})(this);
