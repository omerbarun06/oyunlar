'use strict';
// Modellerin temeli: şekil kurucu, yazılar, istasyon ve elde taşınanlar. Dışarıdan dosya yoktur, hepsi koddan çizilir.
(() => {
const PI = Math.PI, M = globalThis.M = {B:'#e9e7e2', B2:'#cfcdc9', T:'#f0701a', K:'#25282f', K2:'#3a3e48', C:'#9aa3b0', MV:'#2c62b4', KIL:'#e8892b', CY:'#4fe0ff'}, {B, B2, T, K, K2, C, MV, KIL, CY} = M;
const boya = M.boya = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.52, metalness:.08}), isikli = M.isikli = new THREE.MeshBasicMaterial({vertexColors:true, toneMapped:false}), cam = M.cam = new THREE.MeshStandardMaterial({color:G.R('#16365f'), roughness:.12, metalness:.6, emissive:G.R('#1c4c9a'), emissiveIntensity:.35});
M.ic = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.6, metalness:.02});
M.ic.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .46;'); };

const don = new THREE.Matrix4(), e1 = new THREE.Euler(), q1 = new THREE.Quaternion();
// Y: parçaları biriktirir, bitir() en çok üç parçaya (b boya, i ışıklı, c cam) birleştirir
class Y {
  constructor(){ this.l = {b:[], i:[], c:[]}; this.m = new THREE.Matrix4(); this.y = []; }
  koy(g, r, o = {}){
    g = g.index ? g.toNonIndexed() : g;
    don.compose(new THREE.Vector3(...(o.p || [0, 0, 0])), q1.setFromEuler(e1.set(...(o.r || [0, 0, 0]))), new THREE.Vector3(...(o.s || [1, 1, 1]))).premultiply(this.m); g.applyMatrix4(don);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), q = G.R(r); for(let i = 0; i < n; i++){ c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.l[o.t || 'b'].push(g); return this;
  }
  it(x, y, z, ry = 0, s = 1){ this.y.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); return this; }
  cek(){ this.m = this.y.pop(); return this; }
  // yuvarlatılmış kutu
  ku(w, h, d, r, x = 0, y = 0, z = 0, o = {}){
    const k = Math.min(o.k == null ? .06 : o.k, w / 2.01, h / 2.01, d / 2.01); let g;
    if(k < .008) g = new THREE.BoxGeometry(w, h, d);
    else {
      g = new THREE.BoxGeometry(w, h, d, 5, 5, 5).toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
      for(let i = 0; i < p.count; i++){
        const u = [p.getX(i), p.getY(i), p.getZ(i)].map((q, j) => { const t = Math.round((q / H[j] / 2 + .5) * 5), s = t < 2.5 ? -1 : 1, m = s < 0 ? t : 5 - t; return s * (H[j] - (m === 0 ? 0 : m === 1 ? k * .5 : k)); });
        const c = u.map((q, j) => Math.max(-H[j] + k, Math.min(H[j] - k, q))), f = u.map((q, j) => q - c[j]), l = Math.hypot(...f);
        if(l > 1e-6){ p.setXYZ(i, c[0] + f[0] / l * k, c[1] + f[1] / l * k, c[2] + f[2] / l * k); n.setXYZ(i, f[0] / l, f[1] / l, f[2] / l); } else p.setXYZ(i, ...u);
      }
    }
    return this.koy(g, r, {...o, p:[x, y, z]});
  }
  si(r1, r2, h, r, x = 0, y = 0, z = 0, o = {}){ return this.koy(new THREE.CylinderGeometry(r1, r2, h, o.n || 18, 1, !!o.acik), r, {...o, p:[x, y, z]}); }
  to(q, r, x = 0, y = 0, z = 0, o = {}){ return this.koy(new THREE.SphereGeometry(q, o.n || 18, o.m || 12, 0, PI * 2, 0, o.a || PI), r, {...o, p:[x, y, z]}); }
  ha(R, q, r, x = 0, y = 0, z = 0, o = {}){ return this.koy(new THREE.TorusGeometry(R, q, o.m || 8, o.n || 24, o.a || PI * 2), r, {...o, p:[x, y, z]}); }
  boru(p, q, r, o = {}){ return this.koy(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a))), o.n || 14, q, 8, false), r, o); }
  // kıllar: sıra sıra ince, uca doğru açılan demetler
  kil(w, d, h, x, y, z, r = KIL, a0 = .035){
    const a = Math.max(3, Math.round(w / a0)), b = Math.max(2, Math.round(d / .05));
    for(let i = 0; i < a; i++) for(let j = 0; j < b; j++){ const u = (i + .5) / a - .5, v = (j + .5) / b - .5, l = h * (.92 + ((i * 7 + j * 3) % 5) * .03); this.koy(new THREE.BoxGeometry(w / a * .7, l, d / b * .7), (i + j) % 3 ? r : '#f6a94a', {p:[x + u * w * 1.02, y - l / 2, z + v * d * 1.05], r:[v * .5, 0, u * .25]}); }
    return this;
  }
  bitir(ic){
    const g = new THREE.Group();
    for(const k in this.l){ const l = this.l[k]; if(!l.length) continue; let n = 0, i = 0; for(const a of l) n += a.attributes.position.count;
      const p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3);
      for(const a of l){ p.set(a.attributes.position.array, i); q.set(a.attributes.normal.array, i); c.set(a.attributes.color.array, i); i += a.attributes.position.array.length; a.dispose(); }
      const z = new THREE.BufferGeometry(); z.setAttribute('position', new THREE.BufferAttribute(p, 3)); z.setAttribute('normal', new THREE.BufferAttribute(q, 3)); z.setAttribute('color', new THREE.BufferAttribute(c, 3)); z.computeBoundingSphere();
      const m = new THREE.Mesh(z, k === 'b' ? ic ? M.ic : boya : k === 'i' ? isikli : cam); m.castShadow = k !== 'i' && !ic; m.receiveShadow = true; m.renderOrder = 2; g.add(m); }
    return g;
  }
}
M.Y = Y; const I = {t:'i'}, CM = {t:'c'};

M.yazi = (s, w, h, o = {}) => {
  const c = document.createElement('canvas'); c.width = o.px || 512; c.height = Math.round(c.width * h / w); const x = c.getContext('2d'); if(o.zemin){ x.fillStyle = o.zemin; x.fillRect(0, 0, c.width, c.height); }
  if(o.ciz) o.ciz(x, c.width, c.height);
  else { x.fillStyle = o.renk || K; x.textAlign = 'center'; x.textBaseline = 'middle'; const l = s.split('\n'), yz = f => { x.font = `800 ${f}px "Baloo 2",system-ui,sans-serif`; }; let f = c.height / l.length * .62; yz(f); const g = Math.max(1, ...l.map(a => x.measureText(a).width)); if(g > c.width * .88) f *= c.width * .88 / g; yz(f); l.forEach((a, i) => x.fillText(a, c.width / 2, c.height * (i + .55) / l.length)); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.isik ? new THREE.MeshBasicMaterial({map:t, transparent:!o.zemin, toneMapped:false}) : new THREE.MeshStandardMaterial({map:t, transparent:!o.zemin, roughness:.7, emissive:new THREE.Color(1, 1, 1), emissiveMap:t, emissiveIntensity:o.ic ? .4 : .03, polygonOffset:true, polygonOffsetFactor:-2}));
  m.renderOrder = 3; m.userData.tuval = c; m.userData.doku = t; return m;
};
// kendi simgemiz: hilal ve süpürge
const simge = M.simge = (x, w, h) => { const r = h * .34, a = w / 2, b = h / 2; x.fillStyle = K; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(a + r * .42, b - r * .25, r * .82, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
  x.save(); x.translate(a + r * .3, b + r * .05); x.rotate(.7); x.fillStyle = T; x.fillRect(-r * .06, -r * .95, r * .12, r * 1.05); x.fillRect(-r * .34, r * .08, r * .68, r * .2); for(let i = -3; i <= 3; i++) x.fillRect(i * r * .1 - r * .035, r * .28, r * .07, r * .3); x.restore(); };
M.rozet = (w = 1) => M.yazi('', w, w, {px:256, ciz:simge});

/* ---------- istasyon: 24 x 16 m, kapı +z ---------- */
M.istasyon = ad => {
  const g = new THREE.Group(), y = new Y(), X = 12, Z = 8;
  const duvar = (w, x, z, ry) => { y.it(x, 0, z, ry); const n = Math.round(w / 4), p = w / n;
    for(let i = 0; i < n; i++){ const q = -w / 2 + (i + .5) * p, d = q + p / 2 - (i === n - 1 ? p : 0);
      y.ku(p - .1, 3.1, .42, B, q, 2.65, 0, {k:.1}).ku(p - .1, 2.5, .42, B, q, 5.75, 0, {k:.1}).ku(p * .56, 1.6, .06, B2, q, 2.95, .22, {k:.03}).ku(p * .56, .42, .07, K, q, 1.62, .22, {k:.02});
      for(let a = 0; a < 4; a++) y.ku(p * .5, .035, .03, K2, q, 1.48 + a * .1, .26, {k:0});
      y.ku(.62, 4.6, .16, K, d, 4.2, .18, {k:.05}).ku(.4, 4.3, .12, B, d, 4.2, .24, {...CM, k:.03}); }
    y.ku(w + .2, .5, .5, K, 0, .85, 0, {k:.05}).ku(w + .2, .14, .5, T, 0, 4.33, .02, {k:.03}).ku(w + .2, .1, .52, T, 0, 1.12, .02, {k:.03}).ku(w + .2, .62, .5, K, 0, 7.15, .02, {k:.06});
    for(let a = 0; a < w / .8 - 1; a++) y.ku(.5, .3, .06, K2, -w / 2 + .8 + a * .8, 7.15, .27, {k:.02}); y.cek(); };
  duvar(24, 0, -Z, PI); duvar(16, -X, 0, -PI / 2); duvar(16, X, 0, PI / 2);
  for(const s of [-1, 1]){ duvar(10.1, s * 6.95, Z, 0); for(const t of [-1, 1]) y.si(.75, .75, 7.2, B, s * X, 4.3, t * Z, {n:20}).si(.79, .79, .16, T, s * X, 4.33, t * Z, {n:20}).si(.8, .8, .6, K, s * X, 7.15, t * Z, {n:20}).si(.85, .85, .5, K, s * X, .85, t * Z, {n:20}); }
  y.ku(24.6, .7, 16.6, B, 0, 7.85, 0, {k:.3}).ku(17, .5, 9, B2, 0, 8.4, 0, {k:.2}).ku(25.4, .6, 17.4, C, 0, .3, 0, {k:.12});
  for(let i = 0; i < 4; i++) y.ku(2.2, .9, 1.6, B2, -7 + i * 4.4, 8.9, -1.6, {k:.15}).si(.5, .5, .12, K, -7 + i * 4.4, 9.4, -1.6);
  y.si(.08, .1, 4, C, 9.5, 10, -5).to(.9, B, 9.5, 12, -5, {a:PI / 2, r:[2.2, 0, 0]}).ku(.12, .12, .12, '#ff4a35', 9.5, 12.6, -5, I);
  // kapı kulesi: ortası açık
  for(const s of [-1, 1]) y.ku(.85, 7.6, 1.6, K, s * 1.9, 4, Z + .1, {k:.12}).ku(.3, 3.5, .3, T, s * 1.62, 2.2, Z + .9, {k:.1});
  y.ku(4.6, 4, 1.6, K, 0, 5.8, Z + .1, {k:.12}).ku(3.54, .3, .3, T, 0, 3.95, Z + .9, {k:.1}).ku(.7, .16, .3, '#ffd08a', 0, 4.4, Z + .85, I);
  for(let i = 0; i < 4; i++) y.ku(5 - i * .1, .15, .5, C, 0, .52 - i * .14, Z + 1.15 + i * .45, {k:.03});
  F.IG.forEach(([x, z, a]) => { y.it(x, 0, z, a); y.ku(1.9, 1.9, .5, T, 0, 1.15, -.35, {k:.2}).ku(1.55, 1.5, .56, K, 0, 1.12, -.34, {k:.15}).ku(1.1, .12, .6, CY, 0, 1.95, -.36, I).ku(1.2, .12, .9, K2, 0, .7, .05, {k:.03}); y.cek(); });
  g.add(y.bitir());
  const lv = M.yazi(ad.toLocaleUpperCase('tr'), 3.8, .7, {zemin:K, renk:'#f2f0ea'}); lv.position.set(0, 5.1, Z + .92); const ak = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({color:G.R(B), roughness:.6})); ak.position.set(0, 6.6, Z + .91); ak.renderOrder = 2; const rz = M.rozet(1.5); rz.position.set(0, 6.6, Z + .92); g.add(ak, lv, rz);

  /* içerisi */
  const i = new Y(), iX = 11.6, iZ = 7.6, iH = 4.6, f = .62;
  i.ku(23.2, .1, 16.4, '#c9c8c5', 0, f - .05, .6, {k:0}).ku(23.2, .12, 15.2, '#efeeea', 0, f + iH, 0, {k:0});
  const pan = (w, x, z, ry, bos) => { i.it(x, f, z, ry); const n = Math.round(w / 2.4), p = w / n;
    for(let a = 0; a < n; a++){ const q = -w / 2 + (a + .5) * p; if(bos && Math.abs(q) < bos) continue; i.ku(p - .05, 2.1, .16, '#edebe6', q, 1.35, 0, {k:.05}).ku(p - .05, 1.5, .2, '#f4f3ef', q, 3.5, 0, {k:.05}).ku(p, .3, .14, K2, q, .15, .04, {k:.03}).ku(p, .12, .1, T, q, 2.58, .1, {k:.02}); if(a % 3 === 1) i.ku(.7, .4, .05, '#b9b8b5', q, .75, .1, {k:.02}).ku(.6, .05, .04, K2, q, .75, .13, {k:0}).ku(.6, .05, .04, K2, q, .85, .13, {k:0}); }
    i.ku(w, .16, .24, '#dddbd6', 0, 4.4, .06, {k:.03}); i.cek(); };
  pan(23.2, 0, -iZ, 0); pan(15.2, -iX, 0, PI / 2); pan(15.2, iX, 0, -PI / 2); pan(23.2, 0, iZ, PI, 1.2); for(const s of [-1, 1]) i.ku(.9, 4.5, .2, '#edebe6', s * 2, f + 2.25, iZ, {k:.04}).ku(.12, 3.1, .3, T, s * 1.58, f + 1.5, iZ, {k:.03}); i.ku(4, 1.6, .2, '#f4f3ef', 0, f + 3.8, iZ, {k:.04}).ku(3.2, .14, .3, T, 0, f + 3, iZ, {k:.03});
  for(const x of [-7.5, 0, 7.5]) i.ku(4.6, .12, 6, '#dcdad5', x, f + iH - .08, 0, {k:.04}).ku(3.6, .1, 5, '#ffffff', x, f + iH - .12, 0, {...I, k:.02});
  const cz = (w, d, x, z, r = T, a = 0) => i.ku(w, .012, d, r, x, f + .008, z, {k:0, r:[0, a, 0]});
  for(let a = 0; a < 6; a++){ const t = a * PI / 3 + PI / 6; cz(2.55, .07, Math.sin(t) * 2.2, Math.cos(t) * 2.2 - 1, T, t); cz(3.1, .05, Math.sin(t) * 2.7, Math.cos(t) * 2.7 - 1, '#8f8f8d', t); } cz(.1, 3.4, -1.6, 5.8); cz(.1, 3.4, 1.6, 5.8); cz(.22, 7, 5, 2.4, K2); cz(.07, 7, 4.8, 2.4);
  // harita masası
  i.it(0, f, -1); i.si(1.25, 1.5, .18, K, 0, .09, 0, {n:6}).si(1.05, 1.2, .85, B, 0, .6, 0, {n:6}).si(1.35, 1.12, .2, B2, 0, 1.1, 0, {n:6}).si(1.38, 1.38, .05, T, 0, 1.02, 0, {n:6}).si(.75, .9, .06, K, 0, 1.22, 0, {n:6}).si(.5, .5, .03, '#ffb14a', 0, 1.26, 0, {...I, n:24}); i.cek();
  // toplayıcı (sağ arka)
  i.it(8.6, f, -5.9); i.ku(4.6, .22, 2.6, K, 0, .11, 0, {k:.05}).ku(4.7, .08, 2.7, T, 0, .05, 0, {k:.02}).si(1.22, 1.22, 1.2, B, -.9, 1.5, 0, {r:[PI / 2, 0, 0], n:30}).ha(1.12, .2, T, -.9, 1.5, .66, {n:40, m:10}).si(.95, .95, .1, K, -.9, 1.5, .62, {r:[PI / 2, 0, 0], n:30}).ha(.62, .05, K2, -.9, 1.5, .68).ha(.34, .04, K2, -.9, 1.5, .68).si(.2, .28, 1, B, -.9, 3.1, -.1).si(.34, .34, .2, T, -.9, 2.8, -.1)
    .ku(1.5, 2.1, 1.2, B, 1.35, 1.25, .1, {k:.12}).ku(1.16, .62, .1, K, 1.35, 1.92, .68, {k:.06}).ku(.9, .95, .08, B2, 1.35, 1, .7, {k:.04}).si(.2, .2, .12, T, 1.35, .95, .78, {r:[PI / 2, 0, 0]}).ha(.23, .03, K, 1.35, .95, .75);
  for(let a = -1; a < 2; a++) i.si(.05, .05, .04, '#7dffb4', 1.35 + a * .16, 1.32, .75, {...I, r:[PI / 2, 0, 0], n:10}); for(let a = 0; a < 10; a++){ const t = a * PI / 5; i.ku(.07, .22, .05, '#ffffff', -.9 + Math.sin(t) * 1.12, 1.5 + Math.cos(t) * 1.12, .86, {...I, k:0, r:[0, 0, -t]}); } i.cek();
  // malzeme duvarı (sol arka)
  i.it(-7.2, f, -7.4); i.ku(6.4, 3, .2, K2, 0, 1.9, .1, {k:.05}); for(let a = 0; a < 4; a++) i.ku(6.4, .07, .5, T, 0, .75 + a * .75, .4, {k:.02}); for(const x of [-3.2, 0, 3.2]) i.ku(.1, 3, .5, B2, x, 1.9, .38, {k:.03}); i.ku(6.4, .7, .9, B, 0, .35, .5, {k:.05});
  const rr = [B, T, C, B2, '#6b7078']; for(let a = 0; a < 22; a++){ const h = .16 + a % 4 * .08; i.ku(.22 + a % 3 * .1, h, .26, rr[a % 5], -2.85 + a % 11 * .57, (a < 11 ? .79 : 2.29) + h / 2, .4, {k:.03}); }
  AT.ALETLER.forEach((k, n) => { i.it(-2.6 + n * 1.04, 1.95, .34, 0, 1); i.ku(Math.min(.8, AT.ALET[k].en * .7), .12, .12, B, 0, -.2, 0, {k:.03}).ku(Math.min(.78, AT.ALET[k].en * .68), .1, .09, KIL, 0, -.3, 0, {k:0}).si(.02, .02, .45, C, 0, .05, 0, {n:8}); i.cek(); }); i.cek();
  // yükseltme ekranı (sol duvar)
  i.it(-11.35, f, 1.2, PI / 2); i.ku(5.4, 2.5, .2, K, 0, 2, .05, {k:.08}).ku(5, 1, .9, B, 0, .4, .6, {k:.1}).ku(5.05, .08, .95, T, 0, .88, .6, {k:.02}).ku(3.4, .04, .5, K, 0, .92, .62, {k:.01}); for(let a = 0; a < 9; a++) i.ku(.14, .03, .14, a % 3 ? CY : T, -1.2 + a * .3, .95, .62, {...I, k:0}); i.cek();
  // hava hokeyi masası, sandalyeler, yataklar, dolaplar
  i.it(6.6, f, 2.4); i.ku(2, .2, 3.6, '#f7f7f5', 0, .92, 0, {k:.1}).ku(1.66, .04, 3.2, '#e2eaec', 0, 1.02, 0, {k:.01}).ku(.08, .12, 3.4, K, -.9, 1.05, 0, {k:.02}).ku(.08, .12, 3.4, K, .9, 1.05, 0, {k:.02}).ku(1.8, .12, .08, K, 0, 1.05, 1.68, {k:.02}).ku(1.8, .12, .08, K, 0, 1.05, -1.68, {k:.02}).ku(.7, .7, 1.4, B, 0, .4, 0, {k:.1}).ku(1.1, .1, 1.9, K, 0, .05, 0, {k:.04}).ku(1.66, .006, .03, T, 0, 1.043, 0, {k:0}).ha(.3, .012, '#7fd8e6', 0, 1.043, 0, {r:[PI / 2, 0, 0]})
    .si(.1, .1, .05, K, .2, 1.07, 1.2).si(.04, .05, .07, CY, .2, 1.11, 1.2).si(.1, .1, .05, K, -.1, 1.07, -1.2).si(.04, .05, .07, T, -.1, 1.11, -1.2).si(.05, .05, .02, K2, .1, 1.05, .3); i.cek();
  for(const [x, z, a] of [[10.2, 5.6, -2], [-9.2, 5.6, 2.4], [-5.4, 5.9, 2.9]]){ i.it(x, f, z, a); i.si(.28, .34, .05, K, 0, .05, 0).si(.04, .04, .4, C, 0, .25, 0).ku(.6, .12, .56, B, 0, .5, 0, {k:.06}).ku(.6, .7, .1, B, 0, .9, -.28, {k:.05, r:[-.15, 0, 0]}); i.cek(); }
  for(const z of [-2.2, .4, 3]){ i.it(11, f, z, -PI / 2); i.ku(2.3, 1.25, .8, '#f1f0ec', 0, 1.9, .1, {k:.12}).ku(2.05, .95, .5, K2, 0, 1.9, .3, {k:.1}).ku(1.9, .18, .5, '#e07a35', 0, 1.6, .34, {k:.06}).ku(.4, .14, .4, '#ffffff', -.7, 1.74, .34, {k:.05}).ku(1.6, .04, .05, '#fff3d6', 0, 2.32, .5, {...I, k:0}); i.cek(); }
  for(let a = 0; a < 4; a++) i.ku(.78, 2, .6, '#dfddd8', 2 + a * .84, f + 1, -7.2, {k:.04}).ku(.06, .3, .05, T, 2.26 + a * .84, f + 1.1, -6.88, {k:.01}); i.ku(1.2, 1.4, .5, B2, -2.4, f + .7, -7.2, {k:.06}).ku(.9, .5, .06, CY, -2.4, f + 1.05, -6.93, {...I, k:.02});
  const icG = i.bitir(true); g.add(icG);
  const ek = (s, w, h, x, yy, z, ry, o) => { const m = M.yazi(s, w, h, {ic:1, ...o}); m.position.set(x, yy, z); m.rotation.y = ry; g.add(m); return m; };
  ek('YÜKSELTMELER', 5, 2.1, -11.14, f + 2, 1.2, PI / 2, {isik:1, zemin:'#1d4c9c', renk:'#cfe2ff'}); g.userData.kantar = ek('', 1.04, .52, 9.95, f + 1.92, -5.15, 0, {isik:1, zemin:'#0b2350', px:256});
  ek('MALZEME DUVARI', 2.6, .42, -7.2, f + 3.72, -7.38, 0, {zemin:K, renk:'#fff'}); ek('TOPLAYICI', 1.8, .4, 8.6, f + 3.95, -7.46, 0, {zemin:T, renk:'#fff'}); ek('İŞ BU TARAFTA', 2.4, .5, 0, f + 3.6, 7.47, PI, {isik:1, zemin:'#1c9a56', renk:'#fff'}); ek('KASKINI\nUNUTMA', .9, 1.1, 4.4, f + 1.5, 7.47, PI, {zemin:'#f4f2ea'}); ek('AY BİR KERE\nTEMİZLENİR', 1.4, 1, -.9, f + 1.6, -7.47, 0, {zemin:'#f4f2ea', renk:'#c2561a'}); ek('', 1.3, 1.3, -8.4, f + 1.5, 7.47, PI, {ciz:simge, px:256});
  const kure = new THREE.Mesh(new THREE.SphereGeometry(.85, 40, 28), M.kureMat()); kure.position.set(0, f + 2.75, -1); kure.renderOrder = 8; g.add(kure); g.userData.kure = kure;
  const kp = s => { const k = new Y(); k.ku(1.45, 2.9, .22, B, 0, 1.45, 0, {k:.08}).ku(.5, 1.7, .26, MV, 0, 1.75, 0, {...CM, k:.1}).ku(1.45, .16, .25, T, 0, .5, 0, {k:.03}).ku(.06, 2.8, .25, K, -s * .7, 1.45, 0, {k:.02}); const m = k.bitir(); m.position.set(s * .74, f, Z + .1); g.add(m); return m; };
  g.userData.kapi = [kp(-1), kp(1)]; return g;
};
M.kureMat = () => M._km || (M._km = new THREE.ShaderMaterial({transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:{h:{value:G.hTex}, o:{value:.62}}, vertexShader:`varying vec3 vP; varying vec3 vN; void main(){ vP = normalize(position); vec4 mvPosition = modelViewMatrix * vec4(position, 1.); ${G.EG} vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mvPosition; }`,
  fragmentShader:`uniform sampler2D h; uniform float o; varying vec3 vP, vN; void main(){ float lo = atan(vP.x, vP.z) / 6.2831853, la = asin(clamp(vP.y, -1., 1.)) / 3.14159265; vec2 u = vec2(fract(lo + 1.), .5 - la); vec4 b = texture2D(h, u); vec2 g = abs(fract(vec2(u.x * 24., u.y * 12.)) - .5); float c = smoothstep(.47, .5, max(g.x, g.y)), r = pow(1. - abs(vN.z), 1.6); vec3 k = mix(mix(vec3(1., .47, .05), vec3(1., .8, .2), b.g * .8), vec3(.3, .95, .42), b.r); k = mix(k, k * 1.5 + .12, c * .7); gl_FragColor = vec4(k * (.8 + r * .5), o * (.72 + .3 * c + r * .4)); }`}));

/* ---------- elde taşınanlar: uç y=0'da zeminde, sap -z yönünde yukarı ---------- */
M.alet = k => {
  const y = new Y(), a = AT.ALET[k], w = a && a.en, d = a && a.der;
  if(k === 'cekic') return y.si(.028, .034, .52, '#3c6ea8', 0, -.1, 0).si(.036, .036, .2, K, 0, -.3, 0).ha(.036, .008, T, 0, -.2, 0, {r:[PI / 2, 0, 0]}).ku(.13, .12, .13, B, 0, .18, 0, {k:.03}).ku(.135, .05, .05, T, 0, .18, .05, {k:.01}).si(.045, .052, .14, C, -.13, .18, 0, {r:[0, 0, PI / 2], n:6}).boru([[.05, .19, 0], [.14, .2, 0], [.23, .15, 0], [.28, .06, 0]], .03, '#6f9cc8').si(.022, .022, .02, K, 0, .18, .075, {r:[PI / 2, 0, 0], n:6}).bitir();
  if(k === 'dis') return y.ku(w * .36, .05, w * .9, '#f5f3ee', 0, .13, 0, {k:.02}).kil(w * .34, w * .84, .11, 0, .12, 0, KIL, .03).ku(.055, .035, .5, '#f5f3ee', 0, .17, -.4, {k:.015, r:[.16, 0, 0]}).ku(.06, .04, .2, K, 0, .225, -.68, {k:.018, r:[.16, 0, 0]}).bitir();
  if(k === 'tirnak') return y.ku(w, .09, d * .9, B, 0, .16, 0, {k:.035}).ku(w * .7, .03, d * .5, T, 0, .21, 0, {k:.01}).kil(w * .94, d * .8, .12, 0, .12, 0).bitir();
  if(k === 'el') return y.ku(w * .62, .08, d, B, 0, .17, 0, {k:.035}).ku(w * .4, .02, d * .3, T, 0, .215, 0, {k:.005}).kil(w * .6, d * .9, .13, 0, .14, 0).ku(.075, .05, .42, B, 0, .22, -.32, {k:.022, r:[.22, 0, 0]}).ku(.08, .055, .16, K, 0, .29, -.56, {k:.02, r:[.22, 0, 0]}).bitir();
  y.ku(w, .11, d * .8, B, 0, .22, 0, {k:.045}); const n = Math.round(w / .2); for(let i = 0; i < n; i++) y.ku(.1, .012, .03, T, (i + .5) * w / n - w / 2, .278, .03, {k:0}); for(const s of [-1, 1]) y.ku(.09, .13, d * .84, B2, s * (w / 2 - .02), .22, 0, {k:.03});
  return y.kil(w * .97, d * .72, .16, 0, .17, 0, KIL, .042).si(.06, .07, .1, K, 0, .31, 0).to(.062, T, 0, .36, 0, {n:12, m:8}).bitir();
};
M.sap = () => new Y().si(.026, .026, 1, '#7d8fa6', 0, .5, 0).si(.034, .034, .07, B, 0, .42, 0).si(.034, .034, .05, K, 0, .48, 0).bitir();
M.eldiven = () => new Y().ku(.1, .09, .15, C, 0, 0, 0, {k:.035}).ku(.13, .13, .2, B, 0, -.01, -.16, {k:.05}).ku(.14, .14, .04, T, 0, -.01, -.08, {k:.02}).bitir();
M.kapsul = () => new Y().si(.27, .27, .42, '#c9c6c0', 0, .3, 0, {n:14}).si(.3, .31, .1, B, 0, .06, 0, {n:14}).si(.3, .3, .06, T, 0, .13, 0, {n:14}).si(.2, .3, .1, B, 0, .55, 0, {n:14}).ku(.16, .06, .05, K, 0, .63, 0, {k:0}).bitir();
M.blok = () => new Y().ku(.5, .36, .5, '#ffffff', 0, .19, 0, {k:.03}).bitir();
})();
