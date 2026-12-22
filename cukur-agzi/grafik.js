// Çukur Ağzı: bütün görüntüler kodla çizilir, dışarıdan görsel yok.
// Zemin (çukurun haritası) bir kez çizilip saklanır; yaratıklar 16 yön × 2 adım, kule başları 16 yön olarak önceden hazırlanır.
// Ölçek ya da harita değişince yeniden hazırlanır.
const GRAFIK = (() => {
  const YON = 16, TAM = Math.PI * 2;
  const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const tohum = n => { let s = n >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const yonNo = a => ((Math.round(a / TAM * YON) % YON) + YON) % YON;
  let S = 1, yaratikG = {}, kuleTaban = {}, kuleBas = {};

  /* ---------------- zemin ---------------- */
  // h: harita, (cx, cy): dünya merkezinin piksel yeri, s: birim başına piksel
  function zemin(w, h_, cx, cy, s, K, h, L){
    const c = tuval(w, h_), g = c.getContext('2d'), r = tohum(31 + L * 17);
    const P = (x, y) => [cx + x * s, cy + y * s];
    // dış zemin: koyu kayalık
    g.fillStyle = '#3b3633'; g.fillRect(0, 0, w, h_);
    for(let i = 0; i < w * h_ / 1400; i++){ g.fillStyle = r() < .5 ? 'rgba(90,82,74,.35)' : 'rgba(25,22,20,.35)'; const z = (.6 + r() * 2) * s; g.beginPath(); g.arc(r() * w, r() * h_, z, 0, TAM); g.fill(); }
    // kaya öbekleri (kenardan uzakta)
    for(let i = 0; i < 70; i++){ const x = (r() - .5) * w / s, y = (r() - .5) * h_ / s; if(K.kenarUzak(h, x, y) < K.KURMA_UZAK + 6) continue;
      const [px, py] = P(x, y), z = (2.5 + r() * 5) * s; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px + z * .25, py + z * .3, z, z * .8, 0, 0, TAM); g.fill();
      g.fillStyle = r() < .5 ? '#4a4440' : '#57504a'; g.beginPath(); g.ellipse(px, py, z, z * .82, r() * 3, 0, TAM); g.fill();
      g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.ellipse(px - z * .25, py - z * .3, z * .5, z * .35, 0, 0, TAM); g.fill(); }
    // çukurun yamacı: lobların birleşimi, içe doğru koyulaşan halkalar
    const lobDoldur = (pay, renk) => { g.fillStyle = renk; g.beginPath(); for(const [x, y, rr] of h.lob){ const [px, py] = P(x, y); g.moveTo(px + (rr - pay) * s, py); g.arc(px, py, Math.max(0, rr - pay) * s, 0, TAM); } g.fill(); };
    lobDoldur(-1.5, '#6b6058'); lobDoldur(1, '#5a4f48'); lobDoldur(3.5, '#463d37'); lobDoldur(6, '#2f2925');
    // taban dokusu
    g.save(); g.beginPath(); for(const [x, y, rr] of h.lob){ const [px, py] = P(x, y); g.moveTo(px + (rr - 6) * s, py); g.arc(px, py, (rr - 6) * s, 0, TAM); } g.clip();
    for(let i = 0; i < 1800; i++){ const x = (r() - .5) * w, y = (r() - .5) * h_; g.fillStyle = r() < .5 ? 'rgba(70,58,50,.4)' : 'rgba(15,12,10,.35)'; g.beginPath(); g.arc(cx + x, cy + y, (.4 + r() * 1.2) * s, 0, TAM); g.fill(); }
    // çatlaklar
    g.strokeStyle = 'rgba(10,6,4,.5)'; g.lineCap = 'round';
    for(const [dx, dy] of h.delik) for(let i = 0; i < 5; i++){ let a = r() * TAM, d = 3; g.lineWidth = (.5 + r() * .6) * s; g.beginPath(); g.moveTo(...P(dx + Math.cos(a) * d, dy + Math.sin(a) * d));
      const son = 10 + r() * 20; while(d < son){ d += 2 + r() * 3; a += (r() - .5) * .4; g.lineTo(...P(dx + Math.cos(a) * d, dy + Math.sin(a) * d)); } g.stroke(); }
    g.restore();
    // adalar: ortada yükselen düzlük
    for(const [x, y, rr] of h.ada){ const [px, py] = P(x, y);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(px + s, py + 1.6 * s, (rr + 5) * s, 0, TAM); g.fill();
      g.fillStyle = '#5a4f48'; g.beginPath(); g.arc(px, py, (rr + 5) * s, 0, TAM); g.fill();
      g.fillStyle = '#6b6058'; g.beginPath(); g.arc(px, py, (rr + 1.5) * s, 0, TAM); g.fill();
      g.fillStyle = '#433d39'; g.beginPath(); g.arc(px, py, rr * s, 0, TAM); g.fill();
      for(let i = 0; i < rr * 4; i++){ const a = r() * TAM, d = Math.sqrt(r()) * rr; g.fillStyle = r() < .5 ? 'rgba(90,82,74,.35)' : 'rgba(25,22,20,.35)'; g.beginPath(); g.arc(px + Math.cos(a) * d * s, py + Math.sin(a) * d * s, (.5 + r()) * s, 0, TAM); g.fill(); } }
    // delikler
    for(const [x, y] of h.delik){ const [px, py] = P(x, y), z = 4.2 * s;
      const gr = g.createRadialGradient(px, py, 0, px, py, z * 2.2); gr.addColorStop(0, 'rgba(200,60,30,.45)'); gr.addColorStop(1, 'rgba(200,60,30,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, z * 2.2, 0, TAM); g.fill();
      g.fillStyle = '#120c0a'; g.beginPath(); g.ellipse(px, py, z, z * .8, 0, 0, TAM); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(px, py + z * .1, z * .7, z * .55, 0, 0, TAM); g.fill(); }
    // kenar: yalnızca dışta kalan yaylar parlar
    const kenarCiz = (renk, kal) => { g.strokeStyle = renk; g.lineWidth = kal; g.beginPath();
      for(const [x, y, rr] of h.lob){ const n = Math.ceil(TAM * rr / 1.5); let ac = false;
        for(let i = 0; i <= n; i++){ const a = i / n * TAM, qx = x + Math.cos(a) * rr, qy = y + Math.sin(a) * rr;
          const dis = !h.lob.some(([a2, b2, r2]) => (a2 !== x || b2 !== y || r2 !== rr) && (qx - a2) ** 2 + (qy - b2) ** 2 < (r2 - .3) ** 2);
          const [px, py] = P(qx, qy); if(dis){ if(ac) g.lineTo(px, py); else { g.moveTo(px, py); ac = true; } } else ac = false; } }
      for(const [x, y, rr] of h.ada){ const [px, py] = P(x, y); g.moveTo(px + (rr + 5) * s, py); g.arc(px, py, (rr + 5) * s, 0, TAM); }
      g.stroke(); };
    kenarCiz('rgba(255,170,60,.18)', 4 * s); kenarCiz('rgba(255,190,90,.85)', .7 * s);
    return c;
  }
  // kurulum sırasında kule kurulabilecek şerit
  function kurmaAlani(w, h_, cx, cy, s, K, h){
    const c = tuval(w, h_), g = c.getContext('2d');
    g.fillStyle = 'rgba(120,220,255,.13)'; g.beginPath();
    for(const [x, y, rr] of h.lob){ g.moveTo(cx + x * s + (rr + K.KURMA_UZAK) * s, cy + y * s); g.arc(cx + x * s, cy + y * s, (rr + K.KURMA_UZAK) * s, 0, TAM); }
    g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath();
    for(const [x, y, rr] of h.lob){ g.moveTo(cx + x * s + (rr + K.KURMA_EN) * s, cy + y * s); g.arc(cx + x * s, cy + y * s, (rr + K.KURMA_EN) * s, 0, TAM); }
    g.fill(); g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(120,220,255,.13)';
    for(const [x, y, rr] of h.ada){ g.beginPath(); g.arc(cx + x * s, cy + y * s, (rr - 3) * s, 0, TAM); g.fill(); }
    return c;
  }

  /* ---------------- yaratıklar: hepsi +x yönüne bakar ---------------- */
  const bacak = (g, x, y, dx, dy, w, renk) => { g.strokeStyle = renk; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); };
  const daire = (g, x, y, z, renk) => { g.fillStyle = renk; g.beginPath(); g.arc(x, y, z, 0, TAM); g.fill(); };
  const insan = (g, b, p, ten, giysi, kol) => {   // yukarıdan bakılan kambur yürüyen gövde
    const s = p ? 1 : -1;
    bacak(g, .05 * b, -.2 * b, (.42 + s * .1) * b, -.02 * b, .13 * b, kol);
    bacak(g, .05 * b, .2 * b, (.42 - s * .1) * b, .02 * b, .13 * b, kol);
    g.fillStyle = giysi; g.beginPath(); g.ellipse(-.05 * b, 0, .22 * b, .34 * b, 0, 0, TAM); g.fill();
    daire(g, .12 * b, 0, .17 * b, ten);
  };
  const CIZ = {
    curuk(g, b, p){ insan(g, b, p, '#b8c39a', '#5d6470', '#9aa67e'); g.fillStyle = 'rgba(60,40,30,.5)'; g.fillRect(-.18 * b, -.1 * b, .12 * b, .2 * b); daire(g, .2 * b, -.06 * b, .03 * b, '#ff5533'); daire(g, .2 * b, .06 * b, .03 * b, '#ff5533'); },
    segirtgen(g, b, p){ const s = p ? 1 : -1;
      g.strokeStyle = '#4f6b3a'; g.lineWidth = .1 * b; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.2 * b, 0); g.quadraticCurveTo(-.5 * b, s * .15 * b, -.72 * b, -s * .05 * b); g.stroke();
      for(const yan of [-1, 1]){ bacak(g, .12 * b, yan * .12 * b, s * yan * .18 * b, yan * .3 * b, .08 * b, '#3a5229'); bacak(g, -.15 * b, yan * .12 * b, -s * yan * .18 * b, yan * .3 * b, .08 * b, '#3a5229'); }
      g.fillStyle = '#6f9a4a'; g.beginPath(); g.ellipse(0, 0, .34 * b, .16 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#5c8a3c'; g.beginPath(); g.ellipse(.38 * b, 0, .15 * b, .12 * b, 0, 0, TAM); g.fill();
      daire(g, .45 * b, -.06 * b, .035 * b, '#ffdd44'); daire(g, .45 * b, .06 * b, .035 * b, '#ffdd44'); },
    kemikci(g, b, p){ const s = p ? 1 : -1;
      bacak(g, .02 * b, -.2 * b, (.42 + s * .1) * b, 0, .06 * b, '#e8e0cc'); bacak(g, .02 * b, .2 * b, (.42 - s * .1) * b, 0, .06 * b, '#e8e0cc');
      g.strokeStyle = '#e8e0cc'; g.lineWidth = .05 * b; for(let i = 0; i < 4; i++){ g.beginPath(); g.moveTo((-.22 + i * .08) * b, -.22 * b); g.lineTo((-.22 + i * .08) * b, .22 * b); g.stroke(); }
      g.beginPath(); g.moveTo(-.28 * b, 0); g.lineTo(.05 * b, 0); g.stroke();
      daire(g, .14 * b, 0, .15 * b, '#f2ecdc'); daire(g, .19 * b, -.06 * b, .04 * b, '#1b1410'); daire(g, .19 * b, .06 * b, .04 * b, '#1b1410'); },
    hantal(g, b, p){ const s = p ? 1 : -1;
      bacak(g, .1 * b, -.32 * b, (.3 + s * .08) * b, -.06 * b, .17 * b, '#7d5a4c'); bacak(g, .1 * b, .32 * b, (.3 - s * .08) * b, .06 * b, .17 * b, '#7d5a4c');
      g.fillStyle = '#8c6656'; g.beginPath(); g.ellipse(-.05 * b, 0, .36 * b, .42 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#a57b69'; g.beginPath(); g.ellipse(-.1 * b, -.08 * b, .2 * b, .22 * b, 0, 0, TAM); g.fill();
      g.strokeStyle = 'rgba(60,30,25,.6)'; g.lineWidth = .03 * b; g.beginPath(); g.moveTo(-.25 * b, .15 * b); g.lineTo(0, .2 * b); g.stroke();
      daire(g, .26 * b, 0, .15 * b, '#6b4a3e'); daire(g, .33 * b, -.05 * b, .03 * b, '#ffcc33'); daire(g, .33 * b, .05 * b, .03 * b, '#ffcc33'); },
    bey(g, b, p){ const s = p ? 1 : -1;
      for(const yan of [-1, 1]){ bacak(g, .1 * b, yan * .3 * b, s * yan * .14 * b, yan * .2 * b, .12 * b, '#2a1733'); bacak(g, -.22 * b, yan * .3 * b, -s * yan * .14 * b, yan * .2 * b, .12 * b, '#2a1733'); }
      g.fillStyle = '#3d2149'; g.beginPath(); g.ellipse(-.05 * b, 0, .45 * b, .38 * b, 0, 0, TAM); g.fill();
      g.fillStyle = '#5a3270'; g.beginPath(); g.ellipse(-.1 * b, 0, .3 * b, .26 * b, 0, 0, TAM); g.fill();
      for(let i = 0; i < 3; i++){ g.fillStyle = '#c7b9a0'; g.beginPath(); g.moveTo((-.35 + i * .16) * b, -.04 * b); g.lineTo((-.3 + i * .16) * b, 0); g.lineTo((-.35 + i * .16) * b, .04 * b); g.fill(); }
      g.fillStyle = '#2a1733'; g.beginPath(); g.ellipse(.36 * b, 0, .18 * b, .2 * b, 0, 0, TAM); g.fill();
      for(const yan of [-1, 1]){ g.fillStyle = '#e8dcc2'; g.beginPath(); g.moveTo(.4 * b, yan * .12 * b); g.quadraticCurveTo(.62 * b, yan * .3 * b, .5 * b, yan * .42 * b); g.lineTo(.36 * b, yan * .18 * b); g.fill(); }
      daire(g, .48 * b, -.07 * b, .05 * b, '#ff3b1f'); daire(g, .48 * b, .07 * b, .05 * b, '#ff3b1f'); }
  };
  function yaratikHazirla(K){
    yaratikG = {};
    for(const tip of K.DUSMANLAR){
      const b = K.DUSMAN[tip].boy * S * 1.3, z = Math.ceil(b * 1.6) + 4, liste = [];
      for(let d = 0; d < YON; d++){ const adimlar = [];
        for(let p = 0; p < 2; p++){ const c = tuval(z, z), g = c.getContext('2d'); g.translate(z / 2, z / 2);
          g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(b * .08, b * .12, b * .42, b * .32, d / YON * TAM, 0, TAM); g.fill();
          g.rotate(d / YON * TAM); CIZ[tip](g, b, p); adimlar.push(c); }
        liste.push(adimlar); }
      yaratikG[tip] = liste;
    }
  }

  /* ---------------- kuleler ---------------- */
  const RENK = {tufek: '#e0c070', alev: '#f07a32', simsek: '#6fb6ff', havan: '#b5c46a', nisanci: '#e05a5a', zehir: '#7ee05a'};
  function tabanCiz(g, z, tip){
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(.5 * S, .9 * S, z, 0, TAM); g.fill();
    g.fillStyle = '#5b5550'; g.beginPath(); for(let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAM; g.lineTo(Math.cos(a) * z, Math.sin(a) * z); } g.fill();
    g.fillStyle = '#7a736b'; g.beginPath(); for(let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAM; g.lineTo(Math.cos(a) * z * .8, Math.sin(a) * z * .8); } g.fill();
    g.strokeStyle = RENK[tip]; g.lineWidth = .8 * S; g.beginPath(); g.arc(0, 0, z * 1.08, 0, TAM); g.stroke();
  }
  const BAS = {
    tufek(g, s){ g.fillStyle = '#3a3128'; g.fillRect(0, -.8 * s, 4.6 * s, .7 * s); g.fillRect(0, .1 * s, 4.6 * s, .7 * s);
      daire(g, 0, 0, 2 * s, '#8a7448'); daire(g, -.3 * s, -.3 * s, 1.2 * s, RENK.tufek); },
    alev(g, s){ g.fillStyle = '#5a3a26'; g.fillRect(.5 * s, -.6 * s, 3.4 * s, 1.2 * s); g.fillStyle = '#2b1d14'; g.beginPath(); g.moveTo(3.6 * s, -.6 * s); g.lineTo(4.6 * s, -1 * s); g.lineTo(4.6 * s, 1 * s); g.lineTo(3.6 * s, .6 * s); g.fill();
      for(const y of [-1.1, 1.1]){ g.fillStyle = '#d4632b'; g.beginPath(); g.ellipse(-.6 * s, y * s, 1.7 * s, .95 * s, 0, 0, TAM); g.fill(); g.fillStyle = '#f19a52'; g.beginPath(); g.ellipse(-.9 * s, (y - .3) * s, .8 * s, .35 * s, 0, 0, TAM); g.fill(); } },
    simsek(g, s){ daire(g, 0, 0, 2.2 * s, '#3d4f6e'); g.strokeStyle = '#c98a4d'; g.lineWidth = .45 * s; for(let i = 0; i < 3; i++){ g.beginPath(); g.arc(0, 0, (.9 + i * .45) * s, 0, TAM); g.stroke(); }
      daire(g, 0, 0, .9 * s, '#cfe8ff'); daire(g, 1.7 * s, 0, .5 * s, RENK.simsek); },
    havan(g, s){ daire(g, .8 * s, 0, 2 * s, '#4c5530'); daire(g, 1.2 * s, 0, 1.25 * s, '#15170c');
      g.fillStyle = '#6f7a46'; g.fillRect(-2.5 * s, -1.6 * s, 1.3 * s, 3.2 * s); g.fillStyle = RENK.havan; g.fillRect(-2.3 * s, -1.3 * s, .45 * s, 2.6 * s); },
    nisanci(g, s){ g.fillStyle = '#26221f'; g.fillRect(0, -.35 * s, 6.4 * s, .7 * s); g.fillRect(5.8 * s, -.55 * s, .8 * s, 1.1 * s);
      g.fillStyle = '#4a4440'; g.fillRect(.6 * s, -1.2 * s, 2.2 * s, .6 * s); daire(g, 2.8 * s, -.9 * s, .3 * s, '#9fd8ff');
      daire(g, 0, 0, 1.9 * s, '#6a3434'); daire(g, -.3 * s, -.3 * s, 1 * s, RENK.nisanci); },
    zehir(g, s){ daire(g, -.6 * s, 0, 2 * s, '#2f4a22'); daire(g, -.6 * s, 0, 1.4 * s, '#5fbf3e'); daire(g, -1 * s, -.4 * s, .5 * s, '#b8ff9a');
      g.fillStyle = '#2b2b2b'; g.fillRect(.8 * s, -.45 * s, 3 * s, .9 * s); g.fillStyle = '#3d3d3d'; g.beginPath(); g.arc(3.9 * s, 0, .7 * s, 0, TAM); g.fill(); }
  };
  function kuleHazirla(K){
    kuleTaban = {}; kuleBas = {};
    for(const tip of K.KULELER){
      const z = 3.6 * S, t = tuval(z * 2.4 + 3 * S, z * 2.4 + 3 * S), g = t.getContext('2d'); g.translate(t.width / 2, t.height / 2); tabanCiz(g, z, tip); kuleTaban[tip] = t;
      const l = [];
      for(let d = 0; d < YON; d++){ const c = tuval(15 * S * .62, 15 * S * .62), h = c.getContext('2d'); h.translate(c.width / 2, c.height / 2); h.rotate(d / YON * TAM); h.scale(.62, .62);
        h.fillStyle = 'rgba(0,0,0,.3)'; h.beginPath(); h.arc(.4 * S, .6 * S, 2.2 * S, 0, TAM); h.fill();
        BAS[tip](h, S); l.push(c); }
      kuleBas[tip] = l;
    }
  }
  function simge(tip, px){
    const c = tuval(px, px), g = c.getContext('2d'), eski = S; S = px / 10;
    g.translate(px / 2, px / 2); tabanCiz(g, 3.6 * S, tip); g.rotate(-Math.PI / 4); g.scale(.62, .62); BAS[tip](g, S); S = eski;
    return c;
  }
  return {YON, yonNo, RENK, simge, zemin, kurmaAlani,
    hazirla(s, K){ S = s; yaratikHazirla(K); kuleHazirla(K); },
    yaratik: (tip, aci, adim) => yaratikG[tip][yonNo(aci)][adim & 1],
    taban: tip => kuleTaban[tip],
    bas: (tip, aci) => kuleBas[tip][yonNo(aci)]};
})();
