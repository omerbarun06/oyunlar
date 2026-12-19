'use strict';
/* Şehir gösterisi: internet ulaşan semtler aydınlanır, insanlar sevinir, trafik düzene girer.
   Semt sırası oyundaki bölge sırasıyla aynıdır: Acil, Evler, Okullar, Haberleşme, Ulaşım, Medya, Sanayi, Çarşı. */
function sehirKur(renk, adlar, sesler){
  const TAU = Math.PI*2, AR = 46, YOL = 9, N8 = 8, lin = h => new THREE.Color(h).convertSRGBToLinear();
  const clamp = (v,a,b) => v < a ? a : v > b ? b : v, yum = t => { t = clamp(t,0,1); return t*t*(3-2*t); };
  let seed = 77; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .3, 600);
  const GECE = lin(0x0a1222), SAFAK = lin(0xf2c4b4), gok = GECE.clone(); sc.background = gok; sc.fog = new THREE.Fog(gok.clone(), 90, 330);
  const hemi = new THREE.HemisphereLight(0x8fa8d8, 0x30343c, .5), gun = new THREE.DirectionalLight(0xffd2a0, .35); gun.position.set(-60, 50, 80); sc.add(hemi, gun);
  const merkez = b => ({x:(b%4-1.5)*AR, z:(b < 4 ? -.5 : .5)*AR});
  const M = (c, o = {}) => new THREE.MeshLambertMaterial({color:lin(c), ...o}), kutu = new THREE.BoxGeometry(1,1,1);
  const ekle = (g, m, x, y, z, sx, sy, sz, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.rotation.y = ry; sc.add(o); return o; };

  /* --- zemin ve yollar --- */
  ekle(kutu, M(0x1d232b), 0, -.55, 0, 620, 1, 620);
  const kaldirim = M(0x707983), cim = M(0x3e6b45);
  for(let b = 0; b < N8; b++){ const c = merkez(b); ekle(kutu, kaldirim, c.x, .02, c.z, AR-YOL, .3, AR-YOL); ekle(kutu, cim, c.x, .1, c.z, AR-YOL-6, .3, AR-YOL-6); }
  const serit = new THREE.MeshBasicMaterial({color:0xb9bfc6}), DX = [-2,-1,0,1,2].map(k => k*AR), DZ = [-1,0,1].map(k => k*AR);
  { const q = []; for(const x of DX) for(let z = -AR; z < AR; z += 5) if(Math.min(...DZ.map(k => Math.abs(k-z))) > 6) q.push([x,z,.18,2.2]);
    for(const z of DZ) for(let x = -2*AR; x < 2*AR; x += 5) if(Math.min(...DX.map(k => Math.abs(k-x))) > 6) q.push([x,z,2.2,.18]);
    for(const x of DX) for(const z of DZ) for(let i = -3; i <= 3; i++){ q.push([x+i*1.1, z-6, .55, 1.8],[x+i*1.1, z+6, .55, 1.8],[x-6, z+i*1.1, 1.8, .55],[x+6, z+i*1.1, 1.8, .55]); }
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), serit, q.length), m = new THREE.Matrix4(); q.forEach((a,i) => im.setMatrixAt(i, m.makeScale(a[2],1,a[3]).setPosition(a[0],-.03,a[1]))); im.frustumCulled = false; sc.add(im); }

  /* --- binalar: her semtin üç ışık dalgası var --- */
  const camTex = t => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0,0,128,256);
    for(let y = 0; y < 16; y++) for(let x = 0; x < 8; x++) if(rnd() < .78){ g.fillStyle = ['#ffdf9a','#ffd07a','#fff1cf','#bfe6ff'][Math.floor(rnd()*4)]; g.globalAlpha = .6+rnd()*.4; g.fillRect(x*16+4, y*16+4, 8, 9); } g.globalAlpha = 1;
    const k = new THREE.CanvasTexture(c); k.encoding = THREE.sRGBEncoding; return k; };
  const texler = [camTex(), camTex(), camTex()], SEMT = [];
  for(let b = 0; b < N8; b++) SEMT.push({b, isik:0, hedef:0, mat:[0,1,2].map(i => new THREE.MeshLambertMaterial({color:lin([0x56606e,0x6a5f5a,0x4b5a68][(i+b)%3]), emissive:0xffffff, emissiveMap:texler[i], emissiveIntensity:0})), neon:new THREE.MeshBasicMaterial({color:0x20262e}), c:merkez(b), ozel:[]});
  const bina = (S, x, z, w, h, d) => ekle(kutu, S.mat[Math.floor(rnd()*3)], S.c.x+x, h/2+.2, S.c.z+z, w, h, d), neon = (S, x, y, z, w, h, d, g = kutu) => ekle(g, S.neon, S.c.x+x, y, S.c.z+z, w, h, d);
  const sil = (r, r2, h, m, x, y, z) => ekle(new THREE.CylinderGeometry(r, r2, h, 20), m, x, y, z, 1, 1, 1);
  const beyaz = M(0xdfe5ea), gri = M(0x7b8590), kiremit = M(0xa64b35), agacM = M(0x2f7a43), govM = M(0x5a4330);
  const agac = (S, x, z) => { ekle(new THREE.CylinderGeometry(.18,.24,1.5,6), govM, S.c.x+x, 1, S.c.z+z, 1,1,1); ekle(new THREE.IcosahedronGeometry(1.3,0), agacM, S.c.x+x, 2.6, S.c.z+z, 1,1.2,1); };
  // öndeki (kameraya bakan, +z) yarı meydan olarak boş kalır
  { const S = SEMT[0]; bina(S,-3,-8,17,13,9); bina(S,10,-9,7,9,8); neon(S,-3,15.6,-3.3,1.3,4.6,.5); neon(S,-3,15.6,-3.3,4.6,1.3,.5); ekle(kutu,beyaz,S.c.x-3,2,S.c.z-2.6,7,.4,3); S.amb = ekle(kutu,beyaz,S.c.x+9,1.2,S.c.z+3,4.4,2,2); S.ambI = new THREE.MeshBasicMaterial({color:0x333333}); ekle(kutu,S.ambI,S.c.x+9,2.4,S.c.z+3,.5,.3,1.4); ekle(kutu,M(0xd8343f),S.c.x+9,1.2,S.c.z+3,4.45,.35,2.05); }
  { const S = SEMT[1]; for(let i = 0; i < 8; i++){ const x = -13+(i%4)*8.6, z = i < 4 ? -11 : -2.5; bina(S,x,z,5.6,4,5); const d = ekle(new THREE.ConeGeometry(4.3,2.8,4), kiremit, S.c.x+x, 5.6, S.c.z+z, 1,1,1, Math.PI/4); d.scale.set(1,1,.95); } for(let i = 0; i < 5; i++) agac(S,-15+i*7.4,13); }
  { const S = SEMT[2]; bina(S,0,-9,25,8,8); bina(S,-9,-1,6,5.5,7); neon(S,0,9.2,-5,9,1.1,.4); sil(.12,.12,11,beyaz,S.c.x+13,5.5,S.c.z-1); S.bayrak = ekle(new THREE.PlaneGeometry(3.4,2.1,10,1), M(0xe03a44,{side:THREE.DoubleSide}), S.c.x+14.8, 9.8, S.c.z-1, 1,1,1); for(let i = 0; i < 4; i++) agac(S,-15+i*4,13); }
  { const S = SEMT[3]; bina(S,-11,-9,8,17,8); bina(S,11,-9,8,12,8); for(let i = 0; i < 4; i++) sil(.35-.07*i,.5-.07*i,7,i%2 ? beyaz : M(0xd8404a),S.c.x,3.7+i*7,S.c.z-7); S.halka = []; for(let i = 0; i < 4; i++){ const h = ekle(new THREE.TorusGeometry(1,.07,6,40), new THREE.MeshBasicMaterial({color:lin(renk[3]), transparent:true, opacity:0}), S.c.x, 29, S.c.z-7, 1,1,1); h.rotation.x = Math.PI/2; S.halka.push(h); } neon(S,0,30.4,-7,.9,.9,.9,new THREE.SphereGeometry(.7,12,8)); }
  { const S = SEMT[4]; bina(S,-10,-10,9,10,7); bina(S,10,-10,9,14,7); neon(S,0,8.5,-12,10,1.1,.4); S.tren = new THREE.Group(); for(let i = 0; i < 5; i++){ const v = new THREE.Mesh(kutu, i%4 ? beyaz : M(0x2f86c9)); v.scale.set(7,2.6,2.5); v.position.x = i*7.5; const w = new THREE.Mesh(kutu, S.mat[0]); w.scale.set(6.2,1,2.6); w.position.set(i*7.5,.35,0); S.tren.add(v,w); } S.tren.position.set(-70,7.6,S.c.z-3); sc.add(S.tren);
    ekle(kutu,gri,0,5.8,S.c.z-3,4*AR,.7,3); for(let x = -2*AR+6; x < 2*AR; x += 11.5) if(Math.min(...DX.map(k => Math.abs(k-x))) > 5) sil(.6,.7,5.6,gri,x,2.8,S.c.z-3); }
  { const S = SEMT[5]; const st = ekle(new THREE.TorusGeometry(10,2.6,10,36), gri, S.c.x, 1.5, S.c.z-4, 1,1,1); st.rotation.x = Math.PI/2; ekle(new THREE.CylinderGeometry(8,8,.5,36), M(0x3fa05a), S.c.x, .4, S.c.z-4, 1,1,1); S.ekran = neon(S,0,8.4,-15,13,6,.6); S.huzme = [-1,1,-.4,.4].map((s,i) => { const h = ekle(new THREE.ConeGeometry(2.6,26,20,1,true).translate(0,-13,0).rotateX(Math.PI), new THREE.MeshBasicMaterial({color:lin([0xff66cc,0x66ccff,0xffe066,0xb565ff][i]), transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide}), S.c.x+s*13, 2, S.c.z-12, 1,1,1); return h; }); }
  { const S = SEMT[6]; bina(S,-6,-8,17,7,10); bina(S,9,-9,8,9,8); for(let i = 0; i < 3; i++) sil(.9,1.2,15,kiremit,S.c.x-12+i*5,7.7,S.c.z-13); S.duman = []; for(let i = 0; i < 18; i++) S.duman.push(ekle(new THREE.SphereGeometry(1,8,6), new THREE.MeshLambertMaterial({color:lin(0xdfe6ee), transparent:true, opacity:0}), S.c.x-12+(i%3)*5, 15, S.c.z-13, 1,1,1)); S.cark = []; for(let i = 0; i < 2; i++){ const g = new THREE.Group(), m = S.neon; g.add(new THREE.Mesh(new THREE.TorusGeometry(1.5,.32,8,24), m)); for(let k = 0; k < 8; k++){ const t = new THREE.Mesh(kutu, m); t.scale.set(.5,.6,.5); t.position.set(Math.cos(k*TAU/8)*2,Math.sin(k*TAU/8)*2,0); t.rotation.z = k*TAU/8; g.add(t); } g.position.set(S.c.x-9+i*4.1,4.2,S.c.z-2.6); g.rotation.z = i*.39; sc.add(g); S.cark.push(g); } }
  { const S = SEMT[7]; bina(S,-11,-11,9,11,7); bina(S,0,-11,9,8,7); bina(S,11,-11,9,13,7); for(let i = 0; i < 6; i++){ const x = -14+i*5.6; ekle(kutu, M([0xe0564a,0x4aa3e0,0xe8b93c,0x55b86a,0xb866d6,0xe88a3c][i]), S.c.x+x, 3, S.c.z-2, 4.4,.3,3.6).rotation.x = .18; ekle(kutu, govM, S.c.x+x, 1, S.c.z-2.2, 3.8,1.2,2.2); } for(let i = 0; i < 3; i++) neon(S,-11+i*11,5.4+i%2,-7.3,6,1.2,.4); }
  for(let b = 0; b < N8; b++) for(const s of [-1,1]) agac(SEMT[b], s*16.2, -16);

  /* --- insanlar --- */
  const K = 46, NI = K*N8, govde = new THREE.InstancedMesh(new THREE.CylinderGeometry(.24,.32,1,8).translate(0,.95,0), new THREE.MeshLambertMaterial(), NI), kafa = new THREE.InstancedMesh(new THREE.SphereGeometry(.24,10,8).translate(0,1.72,0), new THREE.MeshLambertMaterial(), NI),
    kolG = new THREE.BoxGeometry(.11,.7,.11).translate(0,.35,0), kol = new THREE.InstancedMesh(kolG, new THREE.MeshLambertMaterial(), NI*2), bacak = new THREE.InstancedMesh(new THREE.BoxGeometry(.38,.5,.2).translate(0,.25,0), M(0x2b3340), NI);
  const INS = []; for(let i = 0; i < NI; i++){ const b = Math.floor(i/K), S = SEMT[b]; let x, z; x = (rnd()-.5)*31; z = 5 + rnd()*11; if(b === 0 && x > 5 && z < 7) z += 5;
    INS.push({b, x:S.c.x+x, z:S.c.z+z, ph:rnd()*TAU, hiz:6+rnd()*4, boy:.85+rnd()*.35, yaw:(rnd()-.5)*1.2, gec:rnd()*1.6}); const c = lin([0xe8574a,0x3f9be8,0xf0c23a,0x58c46a,0xb56ae0,0xf08a3a,0xe9edf1,0x38c7c0][Math.floor(rnd()*8)]); govde.setColorAt(i,c); kol.setColorAt(i*2,c); kol.setColorAt(i*2+1,c); kafa.setColorAt(i, lin([0xf2c9a4,0xd9a07a,0x9a6844,0xf6d8bd][Math.floor(rnd()*4)])); }
  for(const m of [govde,kafa,kol,bacak]){ m.frustumCulled = false; sc.add(m); }

  /* --- trafik: her şeritte öndekini izleyen arabalar, kavşakta ışık --- */
  const ISIK = []; const isikM = {k:new THREE.MeshBasicMaterial({color:0x2a1212}), s:new THREE.MeshBasicMaterial({color:0x10241a}), k2:new THREE.MeshBasicMaterial({color:0x2a1212}), s2:new THREE.MeshBasicMaterial({color:0x10241a})}, top = new THREE.SphereGeometry(.5,12,10), direk = M(0x20262d);
  for(const x of DX) for(const z of DZ) for(const [sx,sz,dik] of [[1,1,1],[-1,-1,1],[1,-1,0],[-1,1,0]]){ const X = x+sx*5.3, Z = z+sz*5.3; ekle(kutu,direk,X,2.4,Z,.22,5,.22); ekle(kutu,direk,X,5.2,Z,1.15,3,1.15);
    for(const o of [0,1]) ekle(top, dik ? (o ? isikM.s : isikM.k) : (o ? isikM.s2 : isikM.k2), X, 5.95-o*1.4, Z, 1.4,1.4,1.4); }
  const SER = []; for(const x of DX) for(const s of [-1,1]) SER.push({dik:true, sab:x+s*2.1, yon:s === 1 ? -1 : 1, uz:AR+14, dur:DZ}); for(const z of DZ) for(const s of [-1,1]) SER.push({dik:false, sab:z+s*2.1, yon:s === 1 ? 1 : -1, uz:2*AR+14, dur:DX});
  const ARB = []; for(const L of SER){ const n = Math.floor(L.uz*2/15); for(let i = 0; i < n; i++) ARB.push({L, s:-L.uz + (i+.2+rnd()*.5)*L.uz*2/n, v:0, sap:(rnd()-.5)*1.5, don:(rnd()-.5)*.9, c:Math.floor(rnd()*7)}); }
  const aG = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9,.8,4.1).translate(0,.6,0), new THREE.MeshPhongMaterial({shininess:70}), ARB.length), aU = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.65,2.1).translate(0,1.3,-.15), new THREE.MeshPhongMaterial({color:0x1a222c, shininess:90}), ARB.length),
    far = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.22,.1).translate(0,.65,2.08), new THREE.MeshBasicMaterial({color:0xfff2c8}), ARB.length), stp = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.22,.1).translate(0,.65,-2.08), new THREE.MeshBasicMaterial(), ARB.length);
  ARB.forEach((a,i) => { aG.setColorAt(i, lin([0xd8433c,0x2f7fd0,0xe9edf2,0x2c333c,0xe0a72e,0x3f9f63,0x9aa5b1][a.c])); stp.setColorAt(i, lin(0xff2a20)); }); for(const m of [aG,aU,far,stp]){ m.frustumCulled = false; sc.add(m); }
  let duzen = 0, faz = 0;                                     // 0: kilit, 1: düzenli akış
  function trafik(dt, t){
    const acik = SEMT[4].isik > .5; duzen += ((acik ? 1 : 0)-duzen)*Math.min(1, dt*.9); if(acik) faz += dt; const f = faz%12, dikY = f < 5, yatY = f >= 6 && f < 11;
    isikM.s.color.setHex(acik && dikY ? 0x3dff8a : 0x10241a).convertSRGBToLinear(); isikM.k.color.setHex(acik && !dikY ? 0xff3a30 : 0x2a1212).convertSRGBToLinear(); isikM.s2.color.setHex(acik && yatY ? 0x3dff8a : 0x10241a).convertSRGBToLinear(); isikM.k2.color.setHex(acik && !yatY ? 0xff3a30 : 0x2a1212).convertSRGBToLinear();
    for(const L of SER){ const a = L.a || (L.a = ARB.filter(q => q.L === L)); a.sort((p,q) => p.s-q.s);
      for(let i = 0; i < a.length; i++){ const c = a[i], o = a[(i+1)%a.length]; let bos = o.s - c.s; if(bos <= 0) bos += L.uz*2; bos -= 6; if(L.dik ? !dikY : !yatY) for(const k of L.dur){ const g = k*L.yon - 7.2 - c.s; if(g > -.6 && g < bos) bos = g; }
        const hd = acik ? clamp(bos*.9, 0, 9.5) : 0; c.v += clamp(hd-c.v, -14*dt, 5*dt); c.s += c.v*dt; if(c.s > L.uz) c.s -= L.uz*2; } }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), bir = new THREE.Vector3(1,1,1), kr = new THREE.Color();
    ARB.forEach((a,i) => { const L = a.L, k = 1-duzen, s = a.s*L.yon; p.set(L.dik ? L.sab+a.sap*k : s, 0, L.dik ? s : L.sab+a.sap*k); e.set(0, (L.dik ? (L.yon > 0 ? 0 : Math.PI) : (L.yon > 0 ? Math.PI/2 : -Math.PI/2)) + a.don*k, 0); m.compose(p, q.setFromEuler(e), bir);
      aG.setMatrixAt(i,m); aU.setMatrixAt(i,m); far.setMatrixAt(i,m); stp.setMatrixAt(i,m); stp.setColorAt(i, kr.setHex(acik ? (a.v < 2 ? 0xff2a20 : 0x5a0f0c) : (Math.sin(t*7+i) > 0 ? 0xffa020 : 0x3a2408))); });
    for(const x of [aG,aU,far,stp]) x.instanceMatrix.needsUpdate = true; stp.instanceColor.needsUpdate = true; }

  function insanlar(t){ const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), r = new THREE.Vector3();
    INS.forEach((a,i) => { const S = SEMT[a.b], n = yum((S.sevinc||0)-a.gec), zip = Math.abs(Math.sin(t*a.hiz*.6+a.ph))*n*.75; e.set(n > .1 ? 0 : .12, a.yaw + Math.sin(t*1.3+a.ph)*.35*n, Math.sin(t*a.hiz*.6+a.ph)*.08*n); q.setFromEuler(e); p.set(a.x, .25+zip, a.z); s.set(a.boy,a.boy,a.boy); m.compose(p,q,s); govde.setMatrixAt(i,m); kafa.setMatrixAt(i,m); bacak.setMatrixAt(i,m);
      for(const k of [0,1]){ const yon = k ? 1 : -1; r.set(yon*.3*a.boy, 1.38*a.boy, 0).applyQuaternion(q).add(p); e.set(0, a.yaw, yon*(-Math.PI*.94 + n*(Math.PI*.8 + Math.sin(t*a.hiz+a.ph+k)*.35))); m.compose(r, q.setFromEuler(e), s); kol.setMatrixAt(i*2+k,m); e.set(0,a.yaw,0); q.setFromEuler(e); } });
    for(const x of [govde,kafa,kol,bacak]) x.instanceMatrix.needsUpdate = true; }

  /* --- havai fişek ve konfeti --- */
  const FN = 2600, fp = new Float32Array(FN*3).fill(-999), fc = new Float32Array(FN*3), fv = new Float32Array(FN*3), fo = new Float32Array(FN), fr = new Float32Array(FN*3), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp,3)); fg.setAttribute('color', new THREE.BufferAttribute(fc,3));
  const fis = new THREE.Points(fg, new THREE.PointsMaterial({size:1.5, map:(() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16,16,0,16,16,16); r.addColorStop(0,'#fff'); r.addColorStop(.35,'rgba(255,255,255,.8)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0,0,32,32); return new THREE.CanvasTexture(c); })(), vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false})); fis.frustumCulled = false; sc.add(fis); let fi = 0;
  function patlat(x, y, z, n, guc, tek){ const c = new THREE.Color(); for(let i = 0; i < n; i++){ const j = fi++%FN, u = Math.random()*2-1, a = Math.random()*TAU, k = Math.sqrt(1-u*u)*guc*(.75+Math.random()*.3); fp.set([x,y,z], j*3); fv.set([Math.cos(a)*k, u*guc, Math.sin(a)*k], j*3); fo[j] = 1; c.set(tek != null ? tek : renk[Math.floor(Math.random()*8)]).convertSRGBToLinear(); fr.set([c.r,c.g,c.b], j*3); } }
  function fisek(dt){ for(let j = 0; j < FN; j++) if(fo[j] > 0){ fo[j] -= dt*.55; const s = Math.pow(.35,dt); for(let q = 0; q < 3; q++){ fv[j*3+q] *= s; fp[j*3+q] += fv[j*3+q]*dt; fc[j*3+q] = fr[j*3+q]*Math.max(0,fo[j])*1.6; } fv[j*3+1] -= 5*dt; if(fo[j] <= 0) fp[j*3+1] = -999; } fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true; }

  /* --- gösteri akışı --- */
  const YAZI = ['Ambulanslar yeniden yolunu buluyor','Evlerde ışıklar yandı, aileler görüntülü konuşuyor','Çocuklar derslerine ve arkadaşlarına kavuştu','Bekleyen bütün mesajlar yerine ulaştı','Trafik ışıkları açıldı, yollar düzene girdi','Yayın başladı, stadyum dolup taşıyor','Fabrikaların bacaları yeniden tütüyor','Çarşıda dükkânlar kepenk açtı'];
  let t = 0, mod = null, adim = [], ai = -1, at = 0, saf = 0, sonF = 0; const bak = new THREE.Vector3(), g0 = new THREE.Vector3(), g1 = new THREE.Vector3(), b0 = new THREE.Vector3(), b1 = new THREE.Vector3();
  const S_ = {scene:sc, cam, yazi:'', alt:'', bitti:false, semt:SEMT, trafik:ARB, hizli:1};
  // durum: bölge doluluk oranları (0..1). tur: 'bak' (gezinti), 'bolge' (tek semt), 'final'
  S_.basla = (tur, oran, b) => { mod = tur; t = 0; ai = -1; at = 0; saf = tur === 'bak' && oran.every(o => o >= 1) ? 1 : 0; sonF = 0; S_.bitti = false; duzen = 0; faz = 0; fo.fill(0); fp.fill(-999);
    SEMT.forEach((s,i) => { const o = tur === 'final' ? 0 : i === b && tur === 'bolge' ? 0 : oran[i]; s.hedef = o; s.isik = o; s.sevinc = o >= 1 ? 9 : 0; }); if(SEMT[4].isik > .5) duzen = 1; ARB.forEach(a => { a.v = 0; });
    adim = tur === 'final' ? [{genel:1, s:5, y:'Şehir karanlıkta bekliyordu', a:'720.000 kablo, tek bir salon'}, ...[0,1,2,3,4,5,6,7].map(i => ({b:i, s:i === 4 ? 10 : 6.5})), {genel:2, s:18, y:'Bütün şehir yeniden birbirine bağlı', a:'Teşekkürler, nöbetçi teknisyen'}] : tur === 'bolge' ? [{b, s:b === 4 ? 12 : 9}] : [{genel:3, s:1e9}];
    sonraki(); };
  function sonraki(){ ai++; at = 0; const A = adim[ai]; if(!A){ S_.bitti = true; return; } g0.copy(cam.position); b0.copy(bak);
    if(A.b != null){ const S = SEMT[A.b], ilk = ai === 0; S_.yazi = adlar[A.b] + ' çevrimiçi'; S_.alt = YAZI[A.b]; const u = A.b === 4; g1.set(S.c.x+(u ? 30 : 4), u ? 19 : A.b < 4 ? 15 : 11, S.c.z+(u ? 37 : A.b < 4 ? 25.5 : 34)); b1.set(S.c.x+(u ? 5 : 0), u ? 1 : 5, S.c.z+(u ? 12 : -2)); if(ilk){ g0.copy(g1).add(new THREE.Vector3(0,14,16)); b0.copy(b1); } A.yak = ilk ? 1 : 1.9; }
    else { S_.yazi = A.y || ''; S_.alt = A.a || ''; g1.set(0, A.genel === 1 ? 62 : 70, A.genel === 1 ? 125 : 118); b1.set(0,0,0); if(ai === 0){ g0.set(-40,74,140); b0.set(0,0,0); } } }
  S_.gec = () => { if(mod === 'final' && ai < adim.length-1){ while(ai < adim.length-2){ ai++; } SEMT.forEach(s => { s.hedef = 1; }); sonraki(); } else S_.bitti = true; };
  S_.guncelle = dt => { if(S_.bitti) return; dt = Math.min(dt,.06); t += dt; at += dt; const A = adim[ai]; if(!A) return;
    if(A.b != null && at > A.yak && !A.ok){ A.ok = true; const S = SEMT[A.b]; S.hedef = 1; S.sevinc = .01; patlat(S.c.x-9,22,S.c.z-12,130,13,renk[A.b]); patlat(S.c.x+10,25,S.c.z-12,130,13,renk[A.b]); sesler.semt(A.b); }
    if(A.genel === 2){ saf = Math.min(1, at/12); if((sonF -= dt) <= 0){ sonF = .32; patlat((Math.random()-.5)*150, 26+Math.random()*24, -20-Math.random()*50, 140, 14+Math.random()*7); if(Math.random() < .45) sesler.patla(); } }
    for(const S of SEMT){ S.isik += (S.hedef-S.isik)*Math.min(1,dt*2.2); if(S.sevinc) S.sevinc += dt; S.mat.forEach((m,i) => { m.emissiveIntensity = yum(S.isik*2.2-i*.55)*(1-.45*saf)*(S.isik < .98 && S.isik > .02 ? .85+.15*Math.sin(t*23+i*2) : 1); }); S.neon.color.set(renk[S.b]).convertSRGBToLinear().multiplyScalar(.1+.95*S.isik); }
    const on = b => SEMT[b].isik > .5 ? SEMT[b].isik : 0;
    SEMT[0].ambI.color.setHex(on(0) ? (Math.sin(t*9) > 0 ? 0xff3030 : 0x3060ff) : 0x333333).convertSRGBToLinear();
    { const p = SEMT[2].bayrak.geometry.attributes.position; for(let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i)*2.2-t*5)*.22*(on(2)?1:.12)*(p.getX(i)+1.7)/2); p.needsUpdate = true; }
    SEMT[3].halka.forEach((h,i) => { const f = (t*.45+i/4)%1; h.scale.setScalar(1+f*13); h.material.opacity = on(3)*(1-f)*.85; });
    if(on(4)){ SEMT[4].tren.position.x += dt*17; if(SEMT[4].tren.position.x > 2*AR+10) SEMT[4].tren.position.x = -2*AR-45; }
    SEMT[5].huzme.forEach((h,i) => { h.material.opacity = on(5)*.2; h.rotation.z = Math.sin(t*1.1+i*1.7)*.5; h.rotation.x = Math.cos(t*.8+i)*.3; });
    SEMT[6].duman.forEach((d,i) => { const f = (t*.16+i/18*3)%1; d.position.y = 15.5+f*13; d.position.x = SEMT[6].c.x-12+(i%3)*5+f*f*5; d.scale.setScalar(.7+f*2.4); d.material.opacity = on(6)*(1-f)*.5; }); SEMT[6].cark.forEach((c,i) => { c.rotation.z += dt*(i ? -1 : 1)*1.3*on(6); });
    trafik(dt,t); insanlar(t); fisek(dt);
    gok.copy(GECE).lerp(SAFAK, saf*.8); sc.fog.color.copy(gok); hemi.intensity = .5+.55*saf; gun.intensity = .35+.95*saf;
    const k = yum(at/(A.genel ? 4 : 2.4)); if(A.genel === 3){ const a = t*.06; cam.position.set(Math.sin(a)*125, 58, Math.cos(a)*112); bak.set(0,0,0); } else { cam.position.lerpVectors(g0,g1,k); bak.lerpVectors(b0,b1,k); const s = at*.5; cam.position.x += Math.sin(s*.5)*(A.genel ? 14 : 3)*k; }
    cam.lookAt(bak); if(at > A.s) sonraki(); };
  return S_;
}
