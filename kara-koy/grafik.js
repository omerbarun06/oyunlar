// Kara Köy: çizim. Dışarıdan görsel yok; her şey kodla çizilir.
// Arazi mevsime göre bir kez tuvale çizilip saklanır; bir kare değişince (ağaç kesildi, kaya bitti) yalnızca o bölge yeniden çizilir.
const GRAFIK = (() => {
  'use strict';
  const TS = 24;                                   // bir karenin dünya pikseli
  let cv, ctx, O, M, zc, zx, isik, ix, dpr = 1, cw = 0, ch = 0, mevsimCizili = -1;
  const kam = {x: 0, y: 0, z: 1, min: .5, max: 3.2};
  const hayalet = {t: null, x: 0, y: 0, ok: false, menzil: 0};
  let secili = null, yuruyen = [], kar = [], zaman = 0;

  const h = (i, k = 0) => { let t = Math.imul(i * 374761393 + k * 668265263, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const RENK = {
    cim: ['#6ea648', '#8aa846', '#a7984a', '#e9eef0'], cim2: ['#5d9440', '#79973e', '#93833f', '#d5dee3'],
    yaprak: ['#7cc25a', '#4f8f3a', '#d0782c', null], yaprak2: ['#a6d97a', '#3f7a30', '#b8452a', null],
    cam: '#2e5b3b', cam2: '#24492f', su: ['#3f7896', '#3a7090', '#3d6a87', '#bcd6e3'], kaya: '#8b8d8a', kaya2: '#6f716e'};

  /* ---------- kurulum ---------- */
  function kur(c, oyun){
    cv = c; ctx = cv.getContext('2d'); O = oyun; M = MOTOR;
    zc = document.createElement('canvas'); zc.width = M.W * TS; zc.height = M.H * TS; zx = zc.getContext('2d');
    isik = document.createElement('canvas'); ix = isik.getContext('2d');
    mevsimCizili = -1; yuruyen = []; secili = null;
    boyut(); sigdir();
  }
  function boyut(){
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const r = cv.getBoundingClientRect(); cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);       // tuval CSS ile %100; çözünürlük ayrı
    isik.width = Math.ceil(cw / 2); isik.height = Math.ceil(ch / 2);
    kam.min = Math.min(cw / (M.W * TS), ch / (M.H * TS)) * .95;
    kam.z = Math.max(kam.min, Math.min(kam.max, kam.z)); sinirla();
  }
  function sigdir(){ kam.x = M.W * TS / 2; kam.y = M.H * TS / 2; kam.z = Math.max(kam.min, Math.min(1.4, Math.max(cw / (30 * TS), ch / (24 * TS)))); sinirla(); }
  function sinirla(){ const gw = M.W * TS, gh = M.H * TS, yx = cw / 2 / kam.z, yy = ch / 2 / kam.z;
    kam.x = gw <= yx * 2 ? gw / 2 : Math.max(yx, Math.min(gw - yx, kam.x)); kam.y = gh <= yy * 2 ? gh / 2 : Math.max(yy, Math.min(gh - yy, kam.y)); }
  const dunya = (px, py) => [(px - cw / 2) / kam.z + kam.x, (py - ch / 2) / kam.z + kam.y];
  function kaydir(dx, dy){ kam.x -= dx / kam.z; kam.y -= dy / kam.z; sinirla(); }
  function yakinlas(k, px = cw / 2, py = ch / 2){ const [wx, wy] = dunya(px, py); kam.z = Math.max(kam.min, Math.min(kam.max, kam.z * k)); kam.x = wx - (px - cw / 2) / kam.z; kam.y = wy - (py - ch / 2) / kam.z; sinirla(); }
  const kare = (px, py) => { const [wx, wy] = dunya(px, py); return [Math.floor(wx / TS), Math.floor(wy / TS)]; };
  function odakla(x, y){ kam.x = x * TS; kam.y = y * TS; sinirla(); }

  /* ---------- arazi ---------- */
  function zemin(c, i, m){
    const S = O.S, x = i % M.W, y = i / M.W | 0, px = x * TS, py = y * TS, z = S.zemin[i];
    if(z === 1){
      c.fillStyle = RENK.su[m]; c.fillRect(px, py, TS, TS);
      if(m === 3){ c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + h(i) * TS, py + 3); c.lineTo(px + h(i, 1) * TS, py + TS - 4); c.stroke(); }
      else { c.strokeStyle = 'rgba(200,230,245,.35)'; c.lineWidth = 1.3; for(let k = 0; k < 2; k++){ const yy = py + 5 + h(i, k) * (TS - 10), xx = px + h(i, k + 5) * (TS - 10); c.beginPath(); c.moveTo(xx, yy); c.quadraticCurveTo(xx + 4, yy - 2, xx + 8, yy); c.stroke(); } }
      // kıyı: komşu karada ince toprak şerit
      c.fillStyle = m === 3 ? 'rgba(160,180,190,.5)' : 'rgba(120,95,55,.45)';
      if(y > 0 && S.zemin[i - M.W] !== 1) c.fillRect(px, py, TS, 2.5); if(y < M.H - 1 && S.zemin[i + M.W] !== 1) c.fillRect(px, py + TS - 2.5, TS, 2.5);
      if(x > 0 && S.zemin[i - 1] !== 1) c.fillRect(px, py, 2.5, TS); if(x < M.W - 1 && S.zemin[i + 1] !== 1) c.fillRect(px + TS - 2.5, py, 2.5, TS);
      return;
    }
    c.fillStyle = RENK.cim[m]; c.fillRect(px, py, TS, TS);
    c.fillStyle = RENK.cim2[m];
    for(let k = 0; k < 4; k++){ const a = h(i, k * 2), b = h(i, k * 2 + 1); c.fillRect(px + a * (TS - 3), py + b * (TS - 3), m === 3 ? 3 : 2, m === 3 ? 2 : 3); }
    if(m === 0 && h(i, 9) < .12){ c.fillStyle = h(i, 10) < .5 ? '#f3e7a0' : '#f2c1d6'; c.beginPath(); c.arc(px + h(i, 11) * TS, py + h(i, 12) * TS, 1.6, 0, 7); c.fill(); }
  }
  function nesne(c, i, m){
    const S = O.S, x = i % M.W, y = i / M.W | 0, px = x * TS, py = y * TS, z = S.zemin[i], a = S.agac[i];
    if(z === 2){
      const n = Math.max(.45, Math.min(1, S.tasm[i] / 28));
      for(let k = 0; k < 3; k++){ const cx = px + TS * (.28 + .44 * h(i, k)), cy = py + TS * (.35 + .4 * h(i, k + 3)), r = TS * (.22 + .14 * h(i, k + 6)) * n;
        c.fillStyle = RENK.kaya2; c.beginPath(); c.ellipse(cx, cy + 2, r, r * .78, 0, 0, 7); c.fill();
        c.fillStyle = RENK.kaya; c.beginPath(); c.ellipse(cx - 1, cy, r * .92, r * .7, 0, 0, 7); c.fill();
        c.fillStyle = m === 3 ? '#f4f8fa' : 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(cx - r * .25, cy - r * .3, r * .45, r * .25, 0, 0, 7); c.fill(); }
      return;
    }
    if(z === 3){
      const cx = px + TS / 2, cy = py + TS * .58;
      c.fillStyle = m === 3 ? '#7d6a55' : '#3e6e34'; c.beginPath(); c.arc(cx - 4, cy, 6, 0, 7); c.arc(cx + 4, cy, 6, 0, 7); c.arc(cx, cy - 4, 6.5, 0, 7); c.fill();
      if(m === 3){ c.fillStyle = '#f4f8fa'; c.beginPath(); c.ellipse(cx, cy - 8, 7, 2.6, 0, 0, 7); c.fill(); }
      c.fillStyle = '#c8283a';
      for(let k = 0; k < S.yemis[i]; k++){ c.beginPath(); c.arc(cx - 7 + h(i, k + 20) * 14, cy - 8 + h(i, k + 30) * 11, 1.7, 0, 7); c.fill(); }
      return;
    }
    if(!a) return;
    if(a === 1){ c.fillStyle = '#6b4a2b'; c.beginPath(); c.ellipse(px + TS / 2, py + TS * .62, 5, 3.4, 0, 0, 7); c.fill(); c.fillStyle = '#c79a62'; c.beginPath(); c.ellipse(px + TS / 2, py + TS * .58, 4, 2.4, 0, 0, 7); c.fill(); return; }
    const s = a === 2 ? .42 : a === 3 ? .7 : 1, cx = px + TS / 2 + (h(i, 40) - .5) * 6, by = py + TS * .86, cam = h(i, 41) < .42;
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(cx + 2, by, 9 * s, 3.5 * s, 0, 0, 7); c.fill();
    c.fillStyle = '#5b3e24'; c.fillRect(cx - 1.6 * s, by - 9 * s, 3.2 * s, 9 * s);
    if(cam){
      for(let k = 0; k < 3; k++){ const w = (12 - k * 3) * s, t = by - (8 + k * 9) * s;
        c.fillStyle = k % 2 ? RENK.cam : RENK.cam2; c.beginPath(); c.moveTo(cx - w, t); c.lineTo(cx + w, t); c.lineTo(cx, t - 15 * s); c.fill();
        if(m === 3){ c.fillStyle = '#f4f8fa'; c.beginPath(); c.moveTo(cx - w * .45, t - 8 * s); c.lineTo(cx + w * .45, t - 8 * s); c.lineTo(cx, t - 15 * s); c.fill(); } }
      return;
    }
    if(m === 3){ c.strokeStyle = '#5b3e24'; c.lineWidth = 1.6 * s; c.beginPath();
      for(let k = 0; k < 4; k++){ const aa = -Math.PI / 2 + (k - 1.5) * .5; c.moveTo(cx, by - 8 * s); c.lineTo(cx + Math.cos(aa) * 13 * s, by - 8 * s + Math.sin(aa) * 15 * s); } c.stroke();
      c.fillStyle = '#f4f8fa'; c.beginPath(); c.ellipse(cx, by - 22 * s, 6 * s, 1.8 * s, 0, 0, 7); c.fill(); return; }
    const r = 9.5 * s, oy = by - 18 * s;
    c.fillStyle = RENK.yaprak[m]; c.beginPath(); c.arc(cx - r * .55, oy + 2 * s, r * .8, 0, 7); c.arc(cx + r * .55, oy + 2 * s, r * .8, 0, 7); c.arc(cx, oy - r * .45, r * .9, 0, 7); c.fill();
    c.fillStyle = RENK.yaprak2[m]; c.beginPath(); c.arc(cx - r * .3, oy - r * .6, r * .42, 0, 7); c.fill();
    if(m === 0 && h(i, 42) < .5){ c.fillStyle = '#fbe3ee'; for(let k = 0; k < 4; k++){ c.beginPath(); c.arc(cx + (h(i, 50 + k) - .5) * r * 1.6, oy + (h(i, 60 + k) - .6) * r * 1.4, 1.5, 0, 7); c.fill(); } }
  }
  function araziHepsi(m){
    for(let i = 0; i < M.N; i++) zemin(zx, i, m);
    for(let i = 0; i < M.N; i++) nesne(zx, i, m);
    mevsimCizili = m;
  }
  // bir karenin çevresini yeniden çizer: üstteki ağaç ya da alttan taşan dallar da yeniden çizilsin
  function bolge(l, m){
    const r = new Set(); for(const i of l) r.add(i);
    for(const i of r){ const x = i % M.W, y = i / M.W | 0, x0 = Math.max(0, x - 1), y0 = Math.max(0, y - 1), x1 = Math.min(M.W, x + 2), y1 = Math.min(M.H, y + 2);
      zx.save(); zx.beginPath(); zx.rect(x0 * TS, y0 * TS, (x1 - x0) * TS, (y1 - y0) * TS); zx.clip();
      for(let yy = y0; yy < y1; yy++) for(let xx = x0; xx < x1; xx++) zemin(zx, yy * M.W + xx, m);
      for(let yy = y0; yy < Math.min(M.H, y + 3); yy++) for(let xx = Math.max(0, x - 2); xx < Math.min(M.W, x + 3); xx++) nesne(zx, yy * M.W + xx, m);
      zx.restore(); }
  }

  /* ---------- yapılar ---------- */
  const kutu = (c, x, y, w, hh, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, hh, r) : c.rect(x, y, w, hh); c.fill(); };
  function catili(c, x, y, w, hh, duvar, cati, tas){
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + 3, y + hh - 3, w - 2, 5);
    kutu(c, x, y + hh * .38, w, hh * .62, 2, duvar);
    if(tas){ c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for(let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x, y + hh * (.52 + k * .15)); c.lineTo(x + w, y + hh * (.52 + k * .15)); c.stroke(); } }
    else { c.fillStyle = 'rgba(60,35,15,.35)'; for(let k = 1; k < 4; k++) c.fillRect(x + w * k / 4 - 1, y + hh * .38, 2, hh * .62); }
    c.fillStyle = cati; c.beginPath(); c.moveTo(x - 3, y + hh * .44); c.lineTo(x + w / 2, y - hh * .05); c.lineTo(x + w + 3, y + hh * .44); c.fill();
    c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(x - 3, y + hh * .44); c.lineTo(x + w / 2, y - hh * .05); c.lineTo(x + w / 2, y + hh * .1); c.fill();
    if(O.mevsim() === 3){ c.fillStyle = '#f4f8fa'; c.beginPath(); c.moveTo(x + w * .12, y + hh * .26); c.lineTo(x + w / 2, y - hh * .05); c.lineTo(x + w * .88, y + hh * .26); c.lineTo(x + w / 2, y + hh * .12); c.fill(); }
    c.fillStyle = '#3b2716'; c.fillRect(x + w / 2 - 3.5, y + hh - 11, 7, 11);
  }
  function yapiCiz(c, b, gece){
    const d = M.YAPI[b.t], x = b.x * TS, y = b.y * TS, w = d.w * TS, hh = d.h * TS, m = O.mevsim();
    switch(b.t){
      case 'ev':
        catili(c, x + 4, y + 6, w - 8, hh - 8, b.tas ? '#9a9890' : '#9b6a3f', b.tas ? '#5a4a3e' : '#c7a24f', b.tas);
        c.fillStyle = gece ? '#ffcf6a' : '#3a2a1a'; c.fillRect(x + 10, y + hh - 18, 6, 5); c.fillRect(x + w - 16, y + hh - 18, 6, 5);
        if(gece && O.ihtiyac() > 0 && O.S.odun > 0){ c.fillStyle = 'rgba(200,200,200,.45)'; const t = zaman * 1.2 + b.id;
          for(let k = 0; k < 3; k++){ const f = (t + k / 3) % 1; c.beginPath(); c.arc(x + w - 12 + Math.sin(f * 6) * 2, y + 4 - f * 16, 2 + f * 3, 0, 7); c.fill(); } }
        break;
      case 'oduncu':
        catili(c, x + 3, y + 4, w * .62, hh * .7, '#8a5a32', '#6d4a2a');
        for(let k = 0; k < 3; k++){ c.fillStyle = '#7a4f2b'; c.beginPath(); c.ellipse(x + w * .78, y + hh * .55 + k * 6, 8, 3, 0, 0, 7); c.fill(); c.fillStyle = '#d3a56a'; c.beginPath(); c.arc(x + w * .78 + 7, y + hh * .55 + k * 6, 2.6, 0, 7); c.fill(); }
        c.fillStyle = '#6b4a2b'; c.fillRect(x + w * .3, y + hh * .82, 9, 6); c.strokeStyle = '#ccd'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w * .3 + 4, y + hh * .82); c.lineTo(x + w * .3 + 8, y + hh * .74); c.stroke();
        break;
      case 'toplayici':
        catili(c, x + 3, y + 4, w * .62, hh * .7, '#a3784a', '#8a9a4a');
        for(let k = 0; k < 2; k++){ const bx = x + w * .74 + k * 9, by = y + hh * .7; kutu(c, bx - 5, by, 10, 8, 2, '#a5763e'); c.fillStyle = m === 3 ? '#7a6a5a' : '#c8283a'; c.beginPath(); c.arc(bx - 2, by, 2.4, 0, 7); c.arc(bx + 2, by - 1, 2.4, 0, 7); c.fill(); }
        break;
      case 'tarla': {
        kutu(c, x + 2, y + 2, w - 4, hh - 4, 3, m === 3 ? '#d9dfe2' : '#7a5634');
        const renk = ['#8fd065', '#4f9a35', '#d8b24a', null][m];
        for(let k = 0; k < 6; k++){ const yy = y + 8 + k * (hh - 14) / 5;
          c.strokeStyle = m === 3 ? '#b9c3c8' : '#5e4026'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, yy); c.lineTo(x + w - 6, yy); c.stroke();
          if(renk){ c.fillStyle = renk; const boy = m === 0 ? 3 : m === 1 ? 6 : 7; for(let j = 0; j < 9; j++){ const xx = x + 9 + j * (w - 18) / 8; c.fillRect(xx - 1.5, yy - boy, 3, boy); if(m === 2){ c.fillStyle = '#e8c96a'; c.fillRect(xx - 2, yy - boy - 2, 4, 3); c.fillStyle = renk; } } } }
        c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, w - 4, hh - 4);
        break; }
      case 'avci':
        catili(c, x + 3, y + 4, w * .62, hh * .7, '#7e5634', '#5e6b3a');
        c.fillStyle = '#b08a5a'; c.beginPath(); c.ellipse(x + w * .78, y + hh * .62, 7, 9, 0, 0, 7); c.fill();
        c.strokeStyle = '#e6d6b8'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w * .74, y + hh * .5); c.lineTo(x + w * .7, y + hh * .38); c.moveTo(x + w * .82, y + hh * .5); c.lineTo(x + w * .86, y + hh * .38); c.stroke();
        break;
      case 'tasci':
        catili(c, x + 3, y + 4, w * .62, hh * .7, '#8f8a80', '#5e5a52', true);
        for(let k = 0; k < 3; k++) kutu(c, x + w * .68 + (k % 2) * 8, y + hh * .6 + (k > 1 ? -7 : 0), 9, 7, 1.5, k % 2 ? '#a7a9a5' : '#8b8d8a');
        break;
      case 'kule': {
        const cx = x + TS / 2;
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 3, y + TS - 2, 10, 4, 0, 0, 7); c.fill();
        c.strokeStyle = '#6b4a2b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx - 8, y + TS - 2); c.lineTo(cx - 5, y - 12); c.moveTo(cx + 8, y + TS - 2); c.lineTo(cx + 5, y - 12);
        c.moveTo(cx - 7, y + 10); c.lineTo(cx + 7, y - 2); c.moveTo(cx + 7, y + 10); c.lineTo(cx - 7, y - 2); c.stroke();
        kutu(c, cx - 10, y - 18, 20, 7, 1, '#8a5a32'); c.fillStyle = '#5a3a1f'; c.beginPath(); c.moveTo(cx - 12, y - 18); c.lineTo(cx, y - 28); c.lineTo(cx + 12, y - 18); c.fill();
        if(b.cal){ c.fillStyle = '#3b3b48'; c.beginPath(); c.arc(cx, y - 13, 3, 0, 7); c.fill(); }
        if(gece && b.cal){ const f = .7 + Math.sin(zaman * 13 + b.id) * .3; c.fillStyle = `rgba(255,${170 + f * 60 | 0},60,.95)`; c.beginPath(); c.arc(cx + 9, y - 16, 2.6 * f + 1, 0, 7); c.fill(); }
        break; }
      case 'cit': {
        const S = O.S, at = (xx, yy) => { const q = O.yapiAt(yy * M.W + xx); return q && q.t === 'cit'; };
        c.strokeStyle = '#6b4a2b'; c.lineWidth = 3; c.beginPath();
        const cx = x + TS / 2, cy = y + TS / 2 + 2;
        if(b.x + 1 < M.W && at(b.x + 1, b.y)){ c.moveTo(cx, cy - 4); c.lineTo(cx + TS, cy - 4); c.moveTo(cx, cy + 2); c.lineTo(cx + TS, cy + 2); }
        if(b.y + 1 < M.H && at(b.x, b.y + 1)){ c.moveTo(cx - 2, cy); c.lineTo(cx - 2, cy + TS); c.moveTo(cx + 2, cy); c.lineTo(cx + 2, cy + TS); }
        c.stroke(); void S;
        c.fillStyle = '#7a5230'; for(const ox of [-5, 0, 5]){ c.beginPath(); c.moveTo(cx + ox - 2, cy + 7); c.lineTo(cx + ox - 2, cy - 7); c.lineTo(cx + ox, cy - 11); c.lineTo(cx + ox + 2, cy - 7); c.lineTo(cx + ox + 2, cy + 7); c.fill(); }
        break; }
      case 'kuyu': {
        const cx = x + TS / 2, cy = y + TS / 2 + 3;
        c.fillStyle = '#8b8d8a'; c.beginPath(); c.ellipse(cx, cy, 10, 7, 0, 0, 7); c.fill(); c.fillStyle = m === 3 ? '#cfe2ea' : '#264c66'; c.beginPath(); c.ellipse(cx, cy - 1, 6.5, 4, 0, 0, 7); c.fill();
        c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 9, cy); c.lineTo(cx - 9, cy - 16); c.moveTo(cx + 9, cy); c.lineTo(cx + 9, cy - 16); c.moveTo(cx - 9, cy - 13); c.lineTo(cx + 9, cy - 13); c.stroke();
        c.fillStyle = '#5a3a1f'; c.beginPath(); c.moveTo(cx - 13, cy - 15); c.lineTo(cx, cy - 23); c.lineTo(cx + 13, cy - 15); c.fill();
        break; }
      case 'sifahane':
        catili(c, x + 4, y + 6, w - 8, hh - 8, '#d8cfb8', '#6a7f5a');
        c.fillStyle = '#5c8f3c'; c.beginPath(); c.ellipse(x + w / 2 - 6, y + hh * .58, 3, 6, -.6, 0, 7); c.ellipse(x + w / 2 + 6, y + hh * .58, 3, 6, .6, 0, 7); c.fill();
        c.fillStyle = gece ? '#ffd98a' : '#3a2a1a'; c.fillRect(x + 10, y + hh - 18, 6, 5);
        break;
      case 'ocak': {
        const cx = x + TS / 2, cy = y + TS / 2 + 3;
        c.fillStyle = '#6f716e'; for(let k = 0; k < 7; k++){ const a = k / 7 * Math.PI * 2; c.beginPath(); c.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 5.5, 3, 0, 7); c.fill(); }
        c.fillStyle = '#5b3e24'; c.fillRect(cx - 7, cy - 1, 14, 3);
        for(let k = 0; k < 3; k++){ const f = Math.sin(zaman * (9 + k * 3) + k) * .25 + .9; c.fillStyle = ['#ff8a1f', '#ffc23d', '#fff2a8'][k]; c.beginPath(); c.moveTo(cx - (6 - k * 2), cy); c.quadraticCurveTo(cx, cy - (16 - k * 4) * f, cx + (6 - k * 2), cy); c.fill(); }
        break; }
    }
    const mx = O.canMax(b);
    if(b.can < mx - .5){ c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x + 2, y - 6, w - 4, 4); c.fillStyle = b.can / mx > .4 ? '#7bd651' : '#f0605a'; c.fillRect(x + 2, y - 6, (w - 4) * Math.max(0, b.can / mx), 4); }
  }

  /* ---------- köylüler (yalnızca görüntü; kayda girmez) ---------- */
  function hedefBul(b){
    const S = O.S, d = M.YAPI[b.t], r = d.menzil || 3, cx = b.x + d.w / 2, cy = b.y + d.h / 2;
    for(let k = 0; k < 14; k++){ const a = Math.random() * 7, u = Math.random() * r, x = cx + Math.cos(a) * u | 0, y = cy + Math.sin(a) * u | 0;
      if(x < 0 || y < 0 || x >= M.W || y >= M.H) continue; const i = y * M.W + x;
      if(b.t === 'oduncu' && S.agac[i] === 4) return [x + .5, y + .8]; if(b.t === 'toplayici' && S.zemin[i] === 3) return [x + .5, y + .9];
      if(b.t === 'tasci' && S.zemin[i] === 2) return [x + .5, y + .95]; if(b.t === 'avci' && S.agac[i] >= 3) return [x + .5, y + .8]; }
    if(b.t === 'tarla') return [b.x + .4 + Math.random() * 2.2, b.y + .4 + Math.random() * 2.2];
    return [cx + (Math.random() - .5) * 3, cy + d.h / 2 + Math.random()];
  }
  function koyluler(dt, gece){
    const S = O.S, is = new Map();
    if(!gece && O.saat() > M.IS_BAS && O.saat() < M.IS_SON) for(const b of S.yapi) if(b.cal && b.t !== 'kule' && b.t !== 'sifahane') for(let k = 0; k < b.cal; k++) is.set(b.id + ':' + k, b);
    if(!gece) for(let k = 0; k < Math.min(6, O.bosta || 0); k++){ const oc = S.yapi.find(b => b.t === 'ocak'); if(oc) is.set('bos:' + k, oc); }
    yuruyen = yuruyen.filter(v => { if(is.has(v.k) && O.yapiId(v.b.id)) return true; v.gidiyor = true; return v.ev !== undefined; });
    for(const [k, b] of is) if(!yuruyen.some(v => v.k === k)){ const d = M.YAPI[b.t]; yuruyen.push({k, b, x: b.x + d.w / 2, y: b.y + d.h, hx: b.x + d.w / 2, hy: b.y + d.h, bek: Math.random() * 2, renk: ['#8b3a2a', '#3a5a8b', '#6b5a2a', '#4a6b3a', '#7a4a6b'][Math.random() * 5 | 0]}); }
    const evl = S.yapi.filter(b => b.t === 'ev');
    for(let n = yuruyen.length - 1; n >= 0; n--){ const v = yuruyen[n];
      if(v.gidiyor){ if(v.ev === undefined){ const e = evl[Math.random() * evl.length | 0]; v.ev = e ? [e.x + 1, e.y + 2] : null; }
        if(!v.ev){ yuruyen.splice(n, 1); continue; } v.hx = v.ev[0]; v.hy = v.ev[1]; }
      const dx = v.hx - v.x, dy = v.hy - v.y, u = Math.hypot(dx, dy), s = dt * 1.6;
      if(u > s){ v.x += dx / u * s; v.y += dy / u * s; v.a = (v.a || 0) + dt * 10; }
      else if(v.gidiyor){ yuruyen.splice(n, 1); }
      else if((v.bek -= dt) <= 0){ v.git = !v.git; const [x, y] = v.git ? hedefBul(v.b) : [v.b.x + M.YAPI[v.b.t].w / 2, v.b.y + M.YAPI[v.b.t].h]; v.hx = x; v.hy = y; v.bek = 1 + Math.random() * 2.5; }
    }
  }
  function koyluCiz(c, v){ const x = v.x * TS, y = v.y * TS, s = Math.sin(v.a || 0) * 1.5;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y, 4, 1.6, 0, 0, 7); c.fill();
    c.fillStyle = '#3a2a1a'; c.fillRect(x - 2.2, y - 3 + Math.min(0, s), 1.8, 3); c.fillRect(x + .4, y - 3 - Math.max(0, s), 1.8, 3);
    c.fillStyle = v.renk; c.fillRect(x - 3, y - 9, 6, 6.5); c.fillStyle = '#e8c39a'; c.beginPath(); c.arc(x, y - 11, 2.6, 0, 7); c.fill(); }

  /* ---------- yaratıklar ve efektler ---------- */
  function yaratikCiz(c, k){
    if(k.b > 0) return; const x = k.x * TS, y = k.y * TS, t = zaman * 5 + x;
    c.fillStyle = 'rgba(10,0,20,.35)'; c.beginPath(); c.ellipse(x, y + 4, 9, 3, 0, 0, 7); c.fill();
    c.fillStyle = '#17121f'; c.beginPath(); c.moveTo(x - 8, y + 4);
    for(let j = 0; j <= 6; j++){ const a = Math.PI + j / 6 * Math.PI; c.lineTo(x + Math.cos(a) * (8 + Math.sin(t + j) * 1.5), y - 3 + Math.sin(a) * (11 + Math.cos(t * .7 + j) * 2)); }
    c.lineTo(x + 8, y + 4); for(let j = 0; j < 4; j++) c.lineTo(x + 6 - j * 4, y + 4 + (j % 2 ? 3 : 0) + Math.sin(t + j) * 1.2); c.fill();
    c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(x - 3, y - 6, 1.6, 0, 7); c.arc(x + 3, y - 6, 1.6, 0, 7); c.fill();
    if(k.can < k.cmax){ c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - 8, y - 18, 16, 3); c.fillStyle = '#e8584a'; c.fillRect(x - 8, y - 18, 16 * Math.max(0, k.can / k.cmax), 3); }
  }
  let efekt = [];
  function efektCiz(c, dt){
    for(const e of O.efekt.slice(-80)) efekt.push(e); O.efekt.length = 0;   // hızlı sarmada biriken eski efektler atlanır if(efekt.length > 300) efekt.splice(0, efekt.length - 300);
    for(let n = efekt.length - 1; n >= 0; n--){ const e = efekt[n]; e.t += dt;
      if(e.tur === 'ok'){ const s = Math.min(1, e.t / .18); if(e.t > .2){ efekt.splice(n, 1); continue; }
        const x1 = e.x * TS, y1 = e.y * TS - 16, x2 = e.x2 * TS, y2 = e.y2 * TS - 4, px = x1 + (x2 - x1) * s, py = y1 + (y2 - y1) * s, a = Math.atan2(y2 - y1, x2 - x1);
        c.strokeStyle = '#f2e2b0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px - Math.cos(a) * 7, py - Math.sin(a) * 7); c.lineTo(px, py); c.stroke(); }
      else { const omur = e.tur === 'yik' ? 1.2 : .9; if(e.t > omur){ efekt.splice(n, 1); continue; } const f = e.t / omur;
        c.fillStyle = e.tur === 'kan' ? `rgba(140,20,30,${.7 * (1 - f)})` : e.tur === 'yik' ? `rgba(150,130,110,${.6 * (1 - f)})` : `rgba(60,50,80,${.6 * (1 - f)})`;
        for(let k = 0; k < 5; k++){ const a = k * 1.26 + e.x; c.beginPath(); c.arc(e.x * TS + Math.cos(a) * f * 14, e.y * TS - f * 10 + Math.sin(a) * f * 8, 3 + f * (e.tur === 'yik' ? 9 : 5), 0, 7); c.fill(); } }
    }
  }

  /* ---------- karanlık ---------- */
  function karanlik(){
    const f = O.saat(), m = O.mevsim(); let d = 0;
    if(f >= .72 && f < .84) d = (f - .72) / .12; else if(f >= .84 || f < .2) d = 1; else if(f >= .2 && f < .32) d = 1 - (f - .2) / .12;
    return d * (m === 3 ? .8 : .72);
  }
  function isikCiz(d){
    const w = isik.width, hh = isik.height, k = .5 * kam.z, S = O.S;
    ix.globalCompositeOperation = 'source-over'; ix.clearRect(0, 0, w, hh); ix.fillStyle = `rgba(8,10,32,${d})`; ix.fillRect(0, 0, w, hh);
    ix.globalCompositeOperation = 'destination-out';
    const delik = (wx, wy, r, g) => { const sx = ((wx - kam.x) * kam.z + cw / 2) / 2, sy = ((wy - kam.y) * kam.z + ch / 2) / 2, rr = r * TS * k;
      if(sx < -rr || sy < -rr || sx > w + rr || sy > hh + rr) return;
      const gr = ix.createRadialGradient(sx, sy, 0, sx, sy, rr); gr.addColorStop(0, `rgba(0,0,0,${g})`); gr.addColorStop(.55, `rgba(0,0,0,${g * .6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ix.fillStyle = gr; ix.beginPath(); ix.arc(sx, sy, rr, 0, 7); ix.fill(); };
    for(const b of S.yapi){ const dd = M.YAPI[b.t], cx = (b.x + dd.w / 2) * TS, cy = (b.y + dd.h / 2) * TS;
      if(b.t === 'ocak') delik(cx, cy, 5.5 + Math.sin(zaman * 7) * .2, 1);
      else if(b.t === 'kule' && b.cal) delik(cx, cy - 8, 4, .9);
      else if(b.t === 'ev' || b.t === 'sifahane') delik(cx, cy, 2.3, .75);
      else delik(cx, cy, 1.2, .35); }
    ix.globalCompositeOperation = 'source-over';
  }

  /* ---------- ana çizim ---------- */
  function ciz(dtGercek){
    zaman += dtGercek;
    const S = O.S, m = O.mevsim();
    if(m !== mevsimCizili){ araziHepsi(m); O.degisen.length = 0; }
    else if(O.degisen.length){ if(O.degisen.length > 300) araziHepsi(m); else bolge(O.degisen, m); O.degisen.length = 0; }
    const d = karanlik(), gece = d > .3;
    if(!S.bitti) koyluler(dtGercek * Math.min(2, O.hiz || 1), gece);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = m === 3 ? '#c9d3d8' : '#3d5a2c'; ctx.fillRect(0, 0, cv.width, cv.height);
    const z = kam.z * dpr; ctx.setTransform(z, 0, 0, z, dpr * (cw / 2 - kam.x * kam.z), dpr * (ch / 2 - kam.y * kam.z));
    ctx.imageSmoothingEnabled = true; ctx.drawImage(zc, 0, 0);
    // seçili yapının ve yerleştirilecek yapının menzili
    const menzil = (x, y, r, renk) => { ctx.strokeStyle = renk; ctx.lineWidth = 2 / kam.z; ctx.setLineDash([6 / kam.z, 5 / kam.z]); ctx.beginPath(); ctx.arc(x * TS, y * TS, r * TS, 0, 7); ctx.stroke(); ctx.setLineDash([]); };
    if(secili){ const b = O.yapiId(secili); if(!b) secili = null; else { const dd = M.YAPI[b.t];
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5 / kam.z; ctx.strokeRect(b.x * TS - 2, b.y * TS - 2, dd.w * TS + 4, dd.h * TS + 4);
      if(dd.menzil) menzil(b.x + dd.w / 2, b.y + dd.h / 2, dd.menzil, 'rgba(255,226,122,.85)'); } }
    // derinlik sırası: yapılar, köylüler, yaratıklar
    const l = [];
    for(const b of S.yapi) l.push([b.y + M.YAPI[b.t].h, 0, b]);
    for(const v of yuruyen) l.push([v.y, 1, v]);
    for(const k of S.yaratik) l.push([k.y, 2, k]);
    l.sort((a, b) => a[0] - b[0]);
    for(const [, t, o] of l) t === 0 ? yapiCiz(ctx, o, gece) : t === 1 ? koyluCiz(ctx, o) : yaratikCiz(ctx, o);
    efektCiz(ctx, dtGercek);
    if(hayalet.t){ const dd = M.YAPI[hayalet.t];
      ctx.fillStyle = hayalet.ok ? 'rgba(120,230,120,.35)' : 'rgba(240,80,70,.35)'; ctx.fillRect(hayalet.x * TS, hayalet.y * TS, dd.w * TS, dd.h * TS);
      ctx.strokeStyle = hayalet.ok ? '#8ef08e' : '#ff7a70'; ctx.lineWidth = 2 / kam.z; ctx.strokeRect(hayalet.x * TS, hayalet.y * TS, dd.w * TS, dd.h * TS);
      if(dd.menzil) menzil(hayalet.x + dd.w / 2, hayalet.y + dd.h / 2, dd.menzil, 'rgba(255,255,255,.75)'); }
    // kar
    if(m === 3){ if(kar.length < 90) for(let k = 0; k < 3; k++) kar.push({x: Math.random(), y: Math.random(), v: .04 + Math.random() * .05, s: .6 + Math.random()}); }
    else if(kar.length) kar.length = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if(d > .01){ isikCiz(d); ctx.drawImage(isik, 0, 0, cw, ch); }
    if(kar.length){ ctx.fillStyle = 'rgba(255,255,255,.85)'; for(const p of kar){ p.y += p.v * dtGercek; p.x += Math.sin(zaman + p.s * 9) * .0006; if(p.y > 1){ p.y = 0; p.x = Math.random(); } ctx.beginPath(); ctx.arc(p.x * cw, p.y * ch, 1.2 * p.s + .4, 0, 7); ctx.fill(); } }
  }

  return {kur, boyut, ciz, kaydir, yakinlas, kare, odakla, sigdir, hayalet, TS,
    get secili(){ return secili; }, set secili(v){ secili = v; }, yeniden(){ mevsimCizili = -1; }};
})();
