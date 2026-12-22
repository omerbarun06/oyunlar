// Çukur Ağzı: bütün görüntüler kodla çizilir, dışarıdan görsel yok.
// Zemin bir kez çizilip saklanır; yaratıklar 16 yön × 2 adım, kule başları 16 yön olarak önceden hazırlanır.
// Ölçek değişince (pencere boyutu) hepsi yeniden hazırlanır.
const GRAFIK = (() => {
  const YON = 16, TAM = Math.PI * 2;
  const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const tohum = n => { let s = n >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const yonNo = a => ((Math.round(a / TAM * YON) % YON) + YON) % YON;

  let S = 1;                         // birim başına cihaz pikseli
  let yaratikG = {}, kuleTaban = {}, kuleBas = {};

  /* ---------------- zemin ---------------- */
  function zemin(w, h, cx, cy, s, K){
    const c = tuval(w, h), g = c.getContext('2d'), r = tohum(7);
    const R = K.R * s, Rd = (K.R + 9) * s;
    // dış: kayalık bozkır
    g.fillStyle = '#3a4a2c'; g.fillRect(0, 0, w, h);
    for(let i = 0; i < w * h / 900; i++){ g.fillStyle = r() < .5 ? 'rgba(80,100,55,.35)' : 'rgba(30,38,22,.35)'; const z = (1 + r() * 3) * s * .5; g.fillRect(r() * w, r() * h, z, z); }
    // iç: sıkışmış toprak
    const gr = g.createRadialGradient(cx, cy, K.CUKUR * s, cx, cy, R);
    gr.addColorStop(0, '#5b4330'); gr.addColorStop(.5, '#7a5b3d'); gr.addColorStop(1, '#8b6a47');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAM); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAM); g.clip();
    for(let i = 0; i < 2600; i++){ const a = r() * TAM, d = Math.sqrt(r()) * R, z = (.4 + r() * 1.4) * s;
      g.fillStyle = r() < .55 ? 'rgba(60,40,25,.35)' : 'rgba(170,135,95,.3)'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, z, 0, TAM); g.fill(); }
    // çukurdan çıkan çatlaklar
    g.strokeStyle = 'rgba(35,22,14,.55)'; g.lineCap = 'round';
    for(let i = 0; i < 14; i++){ let a = r() * TAM, d = K.CUKUR * s; g.lineWidth = (1.4 + r()) * s * .5; g.beginPath(); g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      const son = (25 + r() * 35) * s; while(d < son){ d += (3 + r() * 4) * s; a += (r() - .5) * .25; g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } g.stroke(); }
    // ayak izi halkası: yaratıkların ezdiği sur önü
    g.strokeStyle = 'rgba(55,38,24,.28)'; g.lineWidth = 7 * s; g.beginPath(); g.arc(cx, cy, (K.SUR_ON - 3) * s, 0, TAM); g.stroke();
    g.restore();
    // çukur
    const cr = K.CUKUR * s;
    for(let i = 0; i < 30; i++){ const a = i / 30 * TAM + r() * .1, d = cr * (1.02 + r() * .12), z = (1.6 + r() * 1.6) * s;
      g.fillStyle = r() < .5 ? '#4a3a2e' : '#615041'; g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, z, z * .8, a, 0, TAM); g.fill(); }
    const cg = g.createRadialGradient(cx, cy, 0, cx, cy, cr);
    cg.addColorStop(0, '#000'); cg.addColorStop(.55, '#0b0806'); cg.addColorStop(.85, '#24170f'); cg.addColorStop(1, '#3b2a1d');
    g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, cr, 0, TAM); g.fill();
    g.fillStyle = 'rgba(160,60,30,.18)'; g.beginPath(); g.arc(cx, cy, cr * .45, 0, TAM); g.fill();   // dipteki kızıllık
    // sur: taş bloklar
    g.fillStyle = '#5d5a55'; g.beginPath(); g.arc(cx, cy, Rd, 0, TAM); g.arc(cx, cy, R, 0, TAM, true); g.fill();
    const n = Math.round(TAM * K.R / 5.5);
    for(let k = 0; k < 2; k++) for(let i = 0; i < n; i++){
      const a0 = (i + k * .5) / n * TAM, a1 = (i + k * .5 + .92) / n * TAM, r0 = R + (k ? 4.6 : .4) * s, r1 = R + (k ? 8.6 : 4.4) * s, t = 92 + r() * 40 | 0;
      g.fillStyle = `rgb(${t},${t - 4},${t - 10})`; g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath(); g.fill(); }
    // iç yüzde mazgallar
    for(let i = 0; i < n / 2; i++){ const a = i / (n / 2) * TAM, d = R + .2 * s;
      g.fillStyle = '#b4ab9b'; g.save(); g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(a); g.fillRect(-1.4 * s, -1.6 * s, 2.8 * s, 3.2 * s); g.restore(); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2 * s; g.beginPath(); g.arc(cx, cy, R, 0, TAM); g.stroke(); g.beginPath(); g.arc(cx, cy, Rd, 0, TAM); g.stroke();
    // kule yuvaları
    for(const y of K.YUVALAR){ const x = cx + y.x * s, yy = cy + y.y * s, z = 6.3 * s;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + .6 * s, yy + .9 * s, z, 0, TAM); g.fill();
      g.fillStyle = '#8f877a'; g.beginPath(); g.arc(x, yy, z, 0, TAM); g.fill();
      g.fillStyle = '#a69e90'; g.beginPath(); g.arc(x, yy, z * .78, 0, TAM); g.fill();
      g.strokeStyle = '#6f685d'; g.lineWidth = .6 * s; for(let i = 0; i < 6; i++){ const a = i / 6 * TAM; g.beginPath(); g.moveTo(x + Math.cos(a) * z * .3, yy + Math.sin(a) * z * .3); g.lineTo(x + Math.cos(a) * z * .78, yy + Math.sin(a) * z * .78); g.stroke(); }
      g.beginPath(); g.arc(x, yy, z * .3, 0, TAM); g.stroke(); }
    return c;
  }

  /* ---------------- yaratıklar ---------------- */
  // hepsi +x yönüne bakarak çizilir; b: boy (birim), p: adım (0/1)
  const bacak = (g, x, y, dx, dy, w, renk) => { g.strokeStyle = renk; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); };
  const goz = (g, x, y, z, renk) => { g.fillStyle = renk; g.beginPath(); g.arc(x, y, z, 0, TAM); g.fill(); };
  const CIZ = {
    kazici(g, b, p){       // kahverengi kazıcı böcek: iki kürek pençe
      const s = p ? 1 : -1;
      for(const yan of [-1, 1]) for(let i = 0; i < 3; i++) bacak(g, (-.25 + i * .25) * b, yan * .2 * b, (.12 * s * (i % 2 ? -1 : 1)) * b, yan * .42 * b, .07 * b, '#3b2414');
      g.fillStyle = '#6b4024'; g.beginPath(); g.ellipse(-.08 * b, 0, .42 * b, .3 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#86542f'; g.beginPath(); g.ellipse(-.12 * b, -.06 * b, .3 * b, .16 * b, 0, 0, TAM); g.fill();
      g.strokeStyle = '#3b2414'; g.lineWidth = .04 * b; g.beginPath(); g.moveTo(-.5 * b, 0); g.lineTo(.2 * b, 0); g.stroke();
      g.fillStyle = '#4e2e19'; g.beginPath(); g.ellipse(.33 * b, 0, .17 * b, .2 * b, 0, 0, TAM); g.fill();
      for(const yan of [-1, 1]){ g.fillStyle = '#c9a36a'; g.beginPath(); g.ellipse(.52 * b, yan * (.14 + (p ? .03 : 0)) * b, .13 * b, .07 * b, yan * .5, 0, TAM); g.fill(); }
      goz(g, .4 * b, -.09 * b, .045 * b, '#ffdf6b'); goz(g, .4 * b, .09 * b, .045 * b, '#ffdf6b');
    },
    cevik(g, b, p){        // ince yeşil koşucu, uzun kuyruk
      const s = p ? 1 : -1;
      g.strokeStyle = '#3f6b2a'; g.lineWidth = .1 * b; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.2 * b, 0); g.quadraticCurveTo(-.5 * b, s * .15 * b, -.75 * b, -s * .05 * b); g.stroke();
      for(const yan of [-1, 1]){ bacak(g, .12 * b, yan * .12 * b, s * yan * .18 * b, yan * .3 * b, .07 * b, '#2f5320'); bacak(g, -.15 * b, yan * .12 * b, -s * yan * .18 * b, yan * .3 * b, .07 * b, '#2f5320'); }
      g.fillStyle = '#5f9a3c'; g.beginPath(); g.ellipse(0, 0, .34 * b, .16 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#8cc65a'; g.beginPath(); g.ellipse(-.02 * b, 0, .22 * b, .06 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#4f8a32'; g.beginPath(); g.ellipse(.38 * b, 0, .16 * b, .12 * b, 0, 0, TAM); g.fill();
      goz(g, .45 * b, -.07 * b, .04 * b, '#ff5a3c'); goz(g, .45 * b, .07 * b, .04 * b, '#ff5a3c');
    },
    kabuklu(g, b, p){      // gri zırhlı, dilimli kabuk
      const s = p ? 1 : -1;
      for(const yan of [-1, 1]) for(let i = 0; i < 4; i++) bacak(g, (-.3 + i * .2) * b, yan * .25 * b, s * (i % 2 ? -.06 : .06) * b, yan * .2 * b, .09 * b, '#2e2f33');
      g.fillStyle = '#4a4d55'; g.beginPath(); g.ellipse(0, 0, .46 * b, .34 * b, 0, 0, TAM); g.fill();
      for(let i = 0; i < 4; i++){ g.fillStyle = i % 2 ? '#7d828c' : '#6a6f79'; g.beginPath(); g.ellipse((-.3 + i * .17) * b, 0, .1 * b, .3 * b, 0, 0, TAM); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .03 * b; g.beginPath(); g.ellipse(0, -.05 * b, .38 * b, .22 * b, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.fillStyle = '#34363c'; g.beginPath(); g.ellipse(.45 * b, 0, .13 * b, .15 * b, 0, 0, TAM); g.fill();
      goz(g, .52 * b, -.07 * b, .035 * b, '#9df0ff'); goz(g, .52 * b, .07 * b, .035 * b, '#9df0ff');
    },
    kurt(g, b, p){         // pembe kurtçuk, kıvrılarak ilerler
      const s = p ? 1 : -1;
      for(let i = 4; i >= 0; i--){ const x = (-.45 + i * .2) * b, y = Math.sin(i * 1.3 + (p ? 1.5 : 0)) * .08 * b;
        g.fillStyle = i === 4 ? '#c55f74' : i % 2 ? '#e4a0a8' : '#d8838f'; g.beginPath(); g.arc(x, y, (.15 + i * .012) * b, 0, TAM); g.fill(); }
      goz(g, .4 * b, -.05 * b, .04 * b, '#2a0d12'); goz(g, .4 * b, .05 * b, .04 * b, '#2a0d12');
      g.strokeStyle = '#8c3346'; g.lineWidth = .04 * b; g.beginPath(); g.moveTo(.5 * b, 0); g.lineTo(.58 * b, s * .04 * b); g.stroke();
    },
    aga(g, b, p){          // çukur ağası: mor, boynuzlu, kızıl gözlü dev
      const s = p ? 1 : -1;
      for(const yan of [-1, 1]){ bacak(g, .1 * b, yan * .3 * b, s * yan * .14 * b, yan * .2 * b, .12 * b, '#2a1733'); bacak(g, -.22 * b, yan * .3 * b, -s * yan * .14 * b, yan * .2 * b, .12 * b, '#2a1733'); }
      g.fillStyle = '#3d2149'; g.beginPath(); g.ellipse(-.05 * b, 0, .45 * b, .38 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#5a3270'; g.beginPath(); g.ellipse(-.1 * b, 0, .3 * b, .26 * b, 0, 0, TAM); g.fill();
      for(let i = 0; i < 3; i++){ g.fillStyle = '#c7b9a0'; g.beginPath(); g.moveTo((-.35 + i * .16) * b, -.04 * b); g.lineTo((-.3 + i * .16) * b, 0); g.lineTo((-.35 + i * .16) * b, .04 * b); g.fill(); }
      g.fillStyle = '#2a1733'; g.beginPath(); g.ellipse(.36 * b, 0, .18 * b, .2 * b, 0, 0, TAM); g.fill();
      for(const yan of [-1, 1]){ g.fillStyle = '#e8dcc2'; g.beginPath(); g.moveTo(.4 * b, yan * .12 * b); g.quadraticCurveTo(.62 * b, yan * .3 * b, .5 * b, yan * .42 * b); g.lineTo(.36 * b, yan * .18 * b); g.fill(); }
      goz(g, .48 * b, -.07 * b, .05 * b, '#ff3b1f'); goz(g, .48 * b, .07 * b, .05 * b, '#ff3b1f');
    }
  };
  function yaratikHazirla(K){
    yaratikG = {};
    for(const tip of K.YARATIKLAR){
      const b = K.YARATIK[tip].boy * S * 1.25, z = Math.ceil(b * 1.5) + 4, liste = [];
      for(let d = 0; d < YON; d++){ const adimlar = [];
        for(let p = 0; p < 2; p++){ const c = tuval(z, z), g = c.getContext('2d'); g.translate(z / 2, z / 2);
          g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(b * .06, b * .1, b * .5, b * .36, d / YON * TAM, 0, TAM); g.fill();
          g.rotate(d / YON * TAM); CIZ[tip](g, b, p); adimlar.push(c); }
        liste.push(adimlar); }
      yaratikG[tip] = liste;
    }
  }

  /* ---------------- kuleler ---------------- */
  const RENK = {tufek: '#c9b27a', top: '#4c4f57', alev: '#d4632b', simsek: '#4f8fd9', havan: '#6f7a46', buz: '#8fd8ef'};
  function tabanCiz(g, z, tip){
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(.5 * S, .8 * S, z, 0, TAM); g.fill();
    g.fillStyle = '#6c665d'; g.beginPath(); for(let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAM; g.lineTo(Math.cos(a) * z, Math.sin(a) * z); } g.fill();
    g.fillStyle = '#8a8378'; g.beginPath(); for(let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAM; g.lineTo(Math.cos(a) * z * .82, Math.sin(a) * z * .82); } g.fill();
    g.strokeStyle = RENK[tip]; g.lineWidth = .9 * S; g.beginPath(); g.arc(0, 0, z * .66, 0, TAM); g.stroke();
  }
  const BAS = {
    tufek(g, s){ g.fillStyle = '#3a3128'; g.fillRect(0, -.45 * s, 5.2 * s, .9 * s); g.fillStyle = '#26201a'; g.fillRect(4.6 * s, -.6 * s, .9 * s, 1.2 * s);
      g.fillStyle = '#9a8152'; g.beginPath(); g.arc(0, 0, 2.2 * s, 0, TAM); g.fill(); g.fillStyle = RENK.tufek; g.beginPath(); g.arc(-.3 * s, -.3 * s, 1.3 * s, 0, TAM); g.fill(); },
    top(g, s){ g.fillStyle = '#25272c'; g.beginPath(); g.moveTo(0, -1.3 * s); g.lineTo(4.4 * s, -1 * s); g.lineTo(4.4 * s, 1 * s); g.lineTo(0, 1.3 * s); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(4.4 * s, 0, .65 * s, 0, TAM); g.fill();
      g.fillStyle = '#4c4f57'; g.beginPath(); g.arc(0, 0, 2.6 * s, 0, TAM); g.fill(); g.fillStyle = '#6c7079'; g.beginPath(); g.arc(-.4 * s, -.4 * s, 1.4 * s, 0, TAM); g.fill(); },
    alev(g, s){ g.fillStyle = '#5a3a26'; g.fillRect(.5 * s, -.7 * s, 3.6 * s, 1.4 * s); g.fillStyle = '#2b1d14'; g.beginPath(); g.moveTo(3.8 * s, -.7 * s); g.lineTo(5 * s, -1.1 * s); g.lineTo(5 * s, 1.1 * s); g.lineTo(3.8 * s, .7 * s); g.fill();
      for(const y of [-1.2, 1.2]){ g.fillStyle = '#d4632b'; g.beginPath(); g.ellipse(-.6 * s, y * s, 1.8 * s, 1 * s, 0, 0, TAM); g.fill(); g.fillStyle = '#f19a52'; g.beginPath(); g.ellipse(-.9 * s, (y - .3) * s, .9 * s, .4 * s, 0, 0, TAM); g.fill(); } },
    simsek(g, s){ g.fillStyle = '#7a5434'; g.beginPath(); g.arc(0, 0, 2.4 * s, 0, TAM); g.fill();
      g.strokeStyle = '#c98a4d'; g.lineWidth = .5 * s; for(let i = 0; i < 4; i++){ g.beginPath(); g.arc(0, 0, (.9 + i * .4) * s, 0, TAM); g.stroke(); }
      g.fillStyle = '#bfe3ff'; g.beginPath(); g.arc(0, 0, .9 * s, 0, TAM); g.fill(); g.fillStyle = '#4f8fd9'; g.beginPath(); g.arc(1.6 * s, 0, .55 * s, 0, TAM); g.fill(); },
    havan(g, s){ g.fillStyle = '#3f4628'; g.beginPath(); g.arc(.8 * s, 0, 2 * s, 0, TAM); g.fill(); g.fillStyle = '#1a1d10'; g.beginPath(); g.arc(1.2 * s, 0, 1.25 * s, 0, TAM); g.fill();
      g.fillStyle = '#6f7a46'; g.fillRect(-2.6 * s, -1.7 * s, 1.4 * s, 3.4 * s); g.fillStyle = '#8b9658'; g.fillRect(-2.4 * s, -1.4 * s, .5 * s, 2.8 * s); },
    buz(g, s){ for(let i = 0; i < 6; i++){ const a = i / 6 * TAM; g.fillStyle = i % 2 ? '#bff0ff' : '#7fd0ea'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .28) * 1.6 * s, Math.sin(a - .28) * 1.6 * s); g.lineTo(Math.cos(a) * 3 * s, Math.sin(a) * 3 * s); g.lineTo(Math.cos(a + .28) * 1.6 * s, Math.sin(a + .28) * 1.6 * s); g.fill(); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, .8 * s, 0, TAM); g.fill(); }
  };
  function kuleHazirla(K){
    kuleTaban = {}; kuleBas = {};
    for(const tip of K.KULELER){
      const z = 6 * S, t = tuval(z * 2 + 4 * S, z * 2 + 4 * S), g = t.getContext('2d'); g.translate(t.width / 2, t.height / 2); tabanCiz(g, z, tip); kuleTaban[tip] = t;
      const l = [];
      for(let d = 0; d < YON; d++){ const c = tuval(13 * S, 13 * S), h = c.getContext('2d'); h.translate(c.width / 2, c.height / 2); h.rotate(d / YON * TAM);
        h.fillStyle = 'rgba(0,0,0,.25)'; h.beginPath(); h.arc(.4 * S, .6 * S, 2.6 * S, 0, TAM); h.fill();
        BAS[tip](h, S); l.push(c); }
      kuleBas[tip] = l;
    }
  }
  // menüdeki kule simgeleri (sabit boy)
  function simge(tip, px){
    const c = tuval(px, px), g = c.getContext('2d'), eski = S; S = px / 14;
    g.translate(px / 2, px / 2); tabanCiz(g, 6 * S, tip); g.rotate(-Math.PI / 4); BAS[tip](g, S); S = eski;
    return c;
  }

  return {
    YON, yonNo, RENK, simge,
    hazirla(s, K){ S = s; yaratikHazirla(K); kuleHazirla(K); },
    zemin,
    yaratik: (tip, aci, adim) => yaratikG[tip][yonNo(aci)][adim & 1],
    taban: tip => kuleTaban[tip],
    bas: (tip, aci) => kuleBas[tip][yonNo(aci)]
  };
})();
