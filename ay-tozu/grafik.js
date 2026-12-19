'use strict';
// Görüntü: zemin, toz örtüsü, gökyüzü, ışık, gölge ve parçacıklar. (three.js r128)
(() => {
const G = globalThis.G = {}, V3 = THREE.Vector3, R = h => new THREE.Color(h).convertSRGBToLinear(); G.R = R;
G.EGRI = 1 / 1800;                  // ufuk eğriliği (1 / 2R): Ay küçük ve yuvarlak görünsün
G.KALIN = .13;                      // toz örtüsünün kalınlığı
G.AYAR = {dusuk:{pen:512, n:64, s:.25, kat:6, golge:0, pr:1, parca:90, det:0}, orta:{pen:1024, n:96, s:.125, kat:6, golge:1024, pr:1.25, parca:220, det:1}, yuksek:{pen:1024, n:160, s:.125, kat:6, golge:2048, pr:2, parca:420, det:1}};

/* bütün hazır malzemelere ufuk eğriliği: gölge geçişine karışmaz */
const EG = `{ vec3 yk = (viewMatrix * vec4(0.,1.,0.,0.)).xyz; float yd = dot(mvPosition.xyz, yk); mvPosition.xyz -= yk * max(0., dot(mvPosition.xyz, mvPosition.xyz) - yd * yd) * ${G.EGRI.toFixed(8)}; }`;
const PV = `vec4 mvPosition = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition;\n#endif\nmvPosition = modelViewMatrix * mvPosition;\n${EG}\ngl_Position = projectionMatrix * mvPosition;`;
for(const k of ['standard', 'physical', 'basic', 'lambert', 'phong', 'points']) THREE.ShaderLib[k].vertexShader = THREE.ShaderLib[k].vertexShader.replace('#include <project_vertex>', PV);
THREE.ShaderLib.sprite.vertexShader = THREE.ShaderLib.sprite.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', EG + '\ngl_Position = projectionMatrix * mvPosition;');
G.EG = EG;

const ren = G.ren = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'}); if(!ren.capabilities.isWebGL2) throw new Error('WebGL2');
ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const sah = G.sah = new THREE.Scene(), kam = G.kam = new THREE.PerspectiveCamera(70, 1, .05, 900); kam.rotation.order = 'YXZ'; sah.add(kam); G.P = {x:0, z:0};
G.yer = (o, x, y, z) => { o.position.set(G.P.x + D.dx(G.P.x, x), y, G.P.z + D.dz(G.P.z, z)); return o; };

/* ---------- ışık ---------- */
const gok = G.gok = new THREE.HemisphereLight(R('#c4c8ff'), R('#8f8c9c'), .4), gun = G.gun = new THREE.DirectionalLight(R('#fff3e2'), 2.5); sah.add(gok, gun, gun.target);
gun.shadow.bias = -.0006; gun.shadow.normalBias = .035; Object.assign(gun.shadow.camera, {near:5, far:260, left:-42, right:42, top:42, bottom:-42});
const lam = G.lam = new THREE.SpotLight(R('#ffb063'), 3, 14, .34, .55, 1.1); kam.add(lam, lam.target); lam.position.set(.1, .18, 0); lam.target.position.set(0, -.04, -4);
const ic = G.ic = new THREE.PointLight(R('#fff6ea'), 0, 34, 1.2); sah.add(ic);
const far = G.far = new THREE.SpotLight(R('#fff4dd'), 0, 46, .5, .6, 1); sah.add(far, far.target);
const arka = G.arka = new THREE.PointLight(R('#ff2a1c'), 0, 9, 1.4); sah.add(arka);

/* ---------- zemin verileri ---------- */
const yarim = THREE.DataUtils && THREE.DataUtils.toHalfFloat ? THREE.DataUtils.toHalfFloat : (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return v => { f[0] = v; const x = u[0], s = x >> 16 & 0x8000; let e = (x >> 23 & 255) - 112, m = x >> 13 & 1023; if(e <= 0) return s; if(e >= 31) return s | 0x7bff; return s | e << 10 | m; }; })();
const hv = new Uint16Array(D.AX * D.AZ * 4); for(let i = 0; i < D.AH.length; i++){ const t = Math.floor(D.AH[i]); hv[i * 4] = yarim(t); hv[i * 4 + 1] = yarim(D.AH[i] - t); hv[i * 4 + 2] = yarim(D.ADX[i]); hv[i * 4 + 3] = yarim(D.ADZ[i]); }
const yTex = new THREE.DataTexture(hv, D.AX, D.AZ, THREE.RGBAFormat, THREE.HalfFloatType); yTex.wrapS = yTex.wrapT = THREE.RepeatWrapping; yTex.magFilter = yTex.minFilter = THREE.LinearFilter; yTex.needsUpdate = true;
const hB = new Uint8Array(D.NX * D.NZ * 4), hTex = new THREE.DataTexture(hB, D.NX, D.NZ, THREE.RGBAFormat); hTex.wrapS = hTex.wrapT = THREE.RepeatWrapping; hTex.magFilter = hTex.minFilter = THREE.NearestFilter; G.hTex = hTex; G.hB = hB;
G.hexTazele = () => { for(let h = 0; h < D.NH; h++){ hB[h * 4] = D.bitti[h] ? 255 : 0; hB[h * 4 + 1] = 255 * D.yuzde(h); hB[h * 4 + 3] = 255; } hTex.needsUpdate = true; G.hexSay = (G.hexSay || 0) + 1; };
// toz ayrıntı dokusu: çukur, çakıl ve ince pürüz; xy eğim, z yükseklik, w renk oynaması
const detTex = (() => { const n = 512, r = D.rasgele(5), h = new Float32Array(n * n), at = (x, z) => ((z + n) % n) * n + (x + n) % n;
  const nok = (say, r0, r1, f) => { for(let i = 0; i < say; i++){ const x = r() * n | 0, z = r() * n | 0, q = r0 + Math.pow(r(), 2) * (r1 - r0), k = Math.ceil(q * 1.5); for(let b = -k; b <= k; b++) for(let a = -k; a <= k; a++) h[at(x + a, z + b)] += f(Math.hypot(a, b) / q, q); } };
  nok(150, 5, 17, (d, q) => d < 1 ? -(1 - d * d) * q * .34 : d < 1.5 ? (1.5 - d) * q * .12 : 0); nok(520, 2, 6, (d, q) => d < 1 ? Math.sqrt(1 - d * d) * q * .6 : 0); nok(2600, 1, 2.4, (d, q) => d < 1 ? (1 - d) * q * (r() < .5 ? -.5 : .5) : 0);
  for(let i = 0; i < h.length; i++) h[i] += (r() - .5) * .5;
  const v = new Uint8Array(n * n * 4); for(let z = 0; z < n; z++) for(let x = 0; x < n; x++){ const i = at(x, z), c = y => Math.max(0, Math.min(255, y)); v[i * 4] = c(128 + (h[at(x + 1, z)] - h[at(x - 1, z)]) * 34); v[i * 4 + 1] = c(128 + (h[at(x, z + 1)] - h[at(x, z - 1)]) * 34); v[i * 4 + 2] = c(150 + h[i] * 16); v[i * 4 + 3] = 120 + r() * 80; }
  const t = new THREE.DataTexture(v, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; })();

/* toz penceresi: oyuncunun çevresi, adresi dünya hücresinin kalanı olan (kayarak dolan) doku. R toz, G ayak/teker izi */
let PN = 1024, pen, penTex, penC = null; const kutu = [];
function penKur(n){ PN = n; pen = new Uint8Array(n * n * 2); if(penTex) penTex.dispose(); penTex = new THREE.DataTexture(pen, n, n, THREE.RGFormat); penTex.wrapS = penTex.wrapT = THREE.RepeatWrapping; penTex.magFilter = penTex.minFilter = THREE.LinearFilter; penTex.internalFormat = 'RG8'; penTex.unpackAlignment = 1; penTex.needsUpdate = true; U.uPen.value = penTex; U.uPB.value = n * D.HUC; penC = null; }
function penYaz(x0, z0, w, h, iz){ for(let b = z0; b < z0 + h; b++){ const cz = D.mod(b, D.CZ), tz = (cz / D.KN | 0) * D.TX, kz = (cz % D.KN) * D.KN, pz = D.mod(b, PN) * PN; for(let a = x0; a < x0 + w; a++){ const cx = D.mod(a, D.CX), k = D.karo[tz + (cx >> 7)], i = (pz + D.mod(a, PN)) * 2; pen[i] = k ? k[kz + (cx & 127)] : 255; if(iz || !pen[i]) pen[i + 1] = 0; } } }
const yari = () => PN / 2 - 4;
// dünya (sarılmamış) hücre dikdörtgenini pencereye alır ve yüklenecekler listesine koyar
function kirlet(x0, z0, w, h, iz){ const c = penC; if(!c) return; const y = yari(), a0 = Math.max(x0, c[0] - y), a1 = Math.min(x0 + w, c[0] + y), b0 = Math.max(z0, c[1] - y), b1 = Math.min(z0 + h, c[1] + y); if(a1 <= a0 || b1 <= b0) return; if(iz !== 2) penYaz(a0, b0, a1 - a0, b1 - b0, iz); kutu.push([a0, b0, a1 - a0, b1 - b0]); }
// dunya.js sarılmış ya da taşmış hücre verebilir: oyuncuya en yakın kopyaya çevir
D.degisti = (x0, z0, w, h) => { if(!penC) return; const mx = x0 + w / 2, mz = z0 + h / 2, X = penC[0] + D.dx(D.wx(penC[0] * .125), D.wx(mx * .125)) * 8, Z = penC[1] + D.dz(D.wz(penC[1] * .125), D.wz(mz * .125)) * 8; kirlet(Math.round(X - w / 2), Math.round(Z - h / 2), w, h, 0); };
// teker / ayak izi
G.iz = (x, z, r, g = 150) => { if(!penC) return; const X = G.P.x + D.dx(G.P.x, x), Z = G.P.z + D.dz(G.P.z, z), n = Math.ceil(r * 8), cx = Math.round(X * 8), cz = Math.round(Z * 8), y = yari(); if(Math.abs(cx - penC[0]) > y - n || Math.abs(cz - penC[1]) > y - n) return; let d = 0; for(let b = -n; b <= n; b++) for(let a = -n; a <= n; a++) if(a * a + b * b <= r * r * 64){ const i = (D.mod(cz + b, PN) * PN + D.mod(cx + a, PN)) * 2; if(pen[i] && pen[i + 1] < g){ pen[i + 1] = g; d = 1; } } if(d) kirlet(cx - n, cz - n, n * 2 + 1, n * 2 + 1, 2); };
function penKay(){ const cx = Math.round(G.P.x / 2) * 16, cz = Math.round(G.P.z / 2) * 16, y = yari(); if(penC && penC[0] === cx && penC[1] === cz) return; const e = penC; penC = [cx, cz]; U.uPC.value.set(cx * .125, cz * .125);
  if(!e || Math.abs(e[0] - cx) > y || Math.abs(e[1] - cz) > y){ penYaz(cx - PN / 2, cz - PN / 2, PN, PN, 1); penTex.needsUpdate = true; kutu.length = 0; return; }
  const X = cx - e[0], Z = cz - e[1]; if(X) kirlet(X > 0 ? e[0] + y : cx - y, cz - y, Math.abs(X), 2 * y, 1); if(Z) kirlet(cx - y, Z > 0 ? e[1] + y : cz - y, 2 * y, Math.abs(Z), 1); }
function penYukle(){ if(!kutu.length) return; const p = ren.properties.get(penTex); if(!p.__webglTexture || penTex.version !== p.__version){ kutu.length = 0; penTex.needsUpdate = true; return; }
  const gl = ren.getContext(); ren.state.activeTexture(gl.TEXTURE0); ren.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, PN);
  for(const [x, z, w, h] of kutu){ for(let b = 0; b < h;){ const tz = D.mod(z + b, PN), bh = Math.min(h - b, PN - tz); for(let a = 0; a < w;){ const tx = D.mod(x + a, PN), bw = Math.min(w - a, PN - tx); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, tx); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, tz); gl.texSubImage2D(gl.TEXTURE_2D, 0, tx, tz, bw, bh, gl.RG, gl.UNSIGNED_BYTE, pen); a += bw; } b += bh; } }
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); kutu.length = 0; }

/* ---------- zemin malzemesi ---------- */
var U = G.U = {uY:{value:yTex}, uH:{value:hTex}, uPen:{value:null}, uDet:{value:detTex}, uPC:{value:new THREE.Vector2()}, uPB:{value:128}, uAk:{value:new THREE.Vector2(-1, -1)}, uGun:{value:new V3(0, 1, 0)}, uGece:{value:0}, uParla:{value:0}};
const ORT = `
uniform sampler2D uY, uH, uPen, uDet; uniform vec2 uPC, uAk; uniform float uPB, uGece, uParla; uniform vec3 uGun;
vec4 yukB(vec2 w){ vec2 p = w / 2., i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f; vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w2 = (1. + 3. * f + 3. * f2 - 3. * f3) / 6., w3 = f3 / 6., g0 = w0 + w1, g1 = w2 + w3, S = vec2(${D.AX}., ${D.AZ}.);
  vec2 a = (i - .5 + w1 / g0) / S, b = (i + 1.5 + w3 / g1) / S; return (texture2D(uY, a) * g0.x + texture2D(uY, vec2(b.x, a.y)) * g1.x) * g0.y + (texture2D(uY, vec2(a.x, b.y)) * g0.x + texture2D(uY, b) * g1.x) * g1.y; }
// altıgen: xy merkeze uzaklık (ölçekli), zw sektör no
vec4 alti(vec2 p){ float j0 = floor(p.y / 12.); vec4 e = vec4(1e3, 1e3, 0., 0.); for(int k = 0; k < 2; k++){ float j = j0 + float(k), o = mod(j, 2.) * 7., i = floor((p.x - o) / 14. + .5); vec2 d = vec2(p.x - o - i * 14., (p.y - j * 12.) * ${(12.1243557 / 12).toFixed(7)}); if(dot(d, d) < dot(e.xy, e.xy)) e = vec4(d, i, j); } return e; }
vec4 hexB(vec2 id){ return texture2D(uH, (id + .5) / vec2(${D.NX}., ${D.NZ}.)); }
float icte(vec2 w){ vec2 d = abs(w - uPC); return step(max(d.x, d.y), uPB * .5 - 1.); }
float tozu(vec2 w){ return icte(w) > .5 ? texture2D(uPen, w / uPB).r : 1. - hexB(alti(w).zw).r; }
`;
const seviye = []; let duzey = G.AYAR.orta;
function zeminMat(sv){ const m = new THREE.MeshStandardMaterial({roughness:1, metalness:0}), u = {uS:{value:1}, uO:{value:new THREE.Vector2()}, uN:{value:1}, uIc:{value:new THREE.Vector4(0, 0, -1, -1)}}; m.defines = {...m.defines}; if(duzey.det) m.defines.DETAY = 1; m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uS, uN; uniform vec2 uO; varying vec2 vW; varying vec2 vEg;' + ORT)
      .replace('#include <beginnormal_vertex>', `vec2 gp = position.xz; float kn = max(abs(gp.x), abs(gp.y)) / uN, mo = clamp((kn - .78) / .16, 0., 1.); gp -= mod(gp, 2.) * mo; vec2 W = uO + gp * uS; vec4 yb = yukB(W); vW = W; vEg = yb.zw; vec3 objectNormal = normalize(vec3(-yb.z, 1., -yb.w));`)
      .replace('#include <begin_vertex>', `float tz = icte(W) > .5 ? texture2D(uPen, W / uPB).r : 1. - hexB(alti(W).zw).r; vec3 transformed = vec3(W.x, yb.x + yb.y + tz * ${G.KALIN.toFixed(3)}, W.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uIc; varying vec2 vW; varying vec2 vEg;' + ORT)
      .replace('#include <clipping_planes_fragment>', 'if(vW.x > uIc.x && vW.x < uIc.z && vW.y > uIc.y && vW.y < uIc.w) discard;')
      .replace('#include <map_fragment>', `
        vec4 hx = alti(vW), hb = hexB(hx.zw); float ic = icte(vW), uz = length(vViewPosition); vec2 pk = ic > .5 ? texture2D(uPen, vW / uPB).rg : vec2(1. - hb.r, 0.); float T = smoothstep(.3, .7, pk.x);
        vec4 d1 = texture2D(uDet, vW / 3.7), d2 = texture2D(uDet, vW.yx / 23.3);
        #ifdef DETAY
          vec4 d3 = texture2D(uDet, vW / 1.31 + .37);
        #else
          vec4 d3 = vec4(.5, .5, .6, .6);
        #endif
        vec2 kg = vec2(0.); float ao = 0., gl = 0.;
        if(ic > .5 && uz < 60.){ float e = .1; float a = texture2D(uPen, (vW + vec2(e, 0.)) / uPB).r, b = texture2D(uPen, (vW - vec2(e, 0.)) / uPB).r, c = texture2D(uPen, (vW + vec2(0., e)) / uPB).r, d = texture2D(uPen, (vW - vec2(0., e)) / uPB).r; kg = vec2(a - b, c - d) * ${(.13 / .2).toFixed(3)} * 1.5;
          float g = .42; ao = (texture2D(uPen, (vW + vec2(g, g)) / uPB).r + texture2D(uPen, (vW + vec2(-g, g)) / uPB).r + texture2D(uPen, (vW + vec2(g, -g)) / uPB).r + texture2D(uPen, (vW - vec2(g, g)) / uPB).r) * .25 * (1. - T);
          #ifdef DETAY
          vec2 sd = uGun.xz / max(.12, uGun.y) * ${G.KALIN.toFixed(3)}; sd *= min(1., 1.1 / max(.001, length(sd))); gl = max(max(texture2D(uPen, (vW + sd * .3) / uPB).r - .3, texture2D(uPen, (vW + sd * .6) / uPB).r - .6) , texture2D(uPen, (vW + sd * .9) / uPB).r - .9 + .1) - T; gl = smoothstep(0., .35, gl) * step(0., uGun.y);
          #endif
        }
        float buy = .5 + .5 * sin(d2.z * 9.); vec3 tem = vec3(.60, .60, .655) * (.93 + .1 * d2.w + .03 * d3.w), tzr = vec3(.285, .28, .32) * (.62 + .5 * d1.z + .16 * d2.z) * (.9 + .16 * d3.z);
        diffuseColor.rgb = mix(tem, tzr, T); diffuseColor.rgb *= 1. - ao * .5; diffuseColor.rgb *= 1. - gl * .62; diffuseColor.rgb *= 1. - pk.y * .34 * T;
        float kes = smoothstep(.05, .4, length(kg)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .262, .30), kes * .55 * step(.02, T));
        vec2 ah = abs(hx.xy); float ke = 7. - max(ah.x, ah.x * .5 + ah.y * .8660254), ks = min(length(ah - vec2(0., 8.083)), length(ah - vec2(7., 4.0415))); float ak = 1. - step(.5, abs(mod(hx.z, ${D.NX}.) - uAk.x) + abs(mod(hx.w, ${D.NZ}.) - uAk.y)); float kal = .05 + uz * .0016, cz = 1. - smoothstep(kal, kal + .02 + uz * .0015, ke); float gor = max(ak, 1. - smoothstep(1.3, 1.7, ks));`)
      .replace('#include <normal_fragment_maps>', `
        vec2 dn = ((d1.xy - .5) * .95 + (d3.xy - .5) * .5) * T * (1. - smoothstep(14., 70., uz) * .75) + (d2.xy - .5) * (.12 + .3 * T) ; vec3 wn = normalize(vec3(-vEg.x - kg.x - dn.x, 1., -vEg.y - kg.y - dn.y)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `
        vec3 cr = hb.r > .5 ? mix(vec3(.75, .8, .85), vec3(.3, .95, .72), ak) : mix(vec3(.85, .85, .8), vec3(1., .62, .1), ak); float cg = cz * gor * (1. - smoothstep(50., 90., uz)) * (hb.r > .5 && ak < .5 ? .45 : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, cr, cg * .75); totalEmissiveRadiance += cr * cg * mix(.1, .28, uGece); totalEmissiveRadiance += vec3(.25, .9, .65) * uParla * ak * hb.r * .5;`);
  }; return m; }
function zeminKur(){ for(const s of seviye){ sah.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); } seviye.length = 0; const {n, s, kat} = duzey, y = n / 2;
  const geo = del => { const p = new Float32Array((n + 1) * (n + 1) * 3), ix = []; for(let b = 0, k = 0; b <= n; b++) for(let a = 0; a <= n; a++){ p[k++] = a - y; p[k++] = 0; p[k++] = b - y; } const q = y / 2 - 3; for(let b = 0; b < n; b++) for(let a = 0; a < n; a++){ if(del && a - y >= -q && a - y < q && b - y >= -q && b - y < q) continue; const i = b * (n + 1) + a; ix.push(i, i + n + 1, i + 1, i + 1, i + n + 1, i + n + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g; };
  const g0 = geo(false), g1 = geo(true); for(let l = 0; l < kat; l++){ const m = new THREE.Mesh(l ? g1 : g0, zeminMat(l)); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; sah.add(m); seviye.push({m, u:m.material.userData.u, s:s * 2 ** l}); m.material.userData.u.uS.value = s * 2 ** l; m.material.userData.u.uN.value = y; } }
function zeminYer(){ let on = null; const y = duzey.n / 2; for(const s of seviye){ const k = s.s * 2, x = Math.round(G.P.x / k) * k, z = Math.round(G.P.z / k) * k; s.u.uO.value.set(x, z); if(on) s.u.uIc.value.set(on[0], on[1], on[2], on[3]); const r = y * s.s; on = [x - r + k, z - r + k, x + r - k, z + r - k]; } }

/* ---------- gökyüzü ---------- */
const gkG = new THREE.Group(); gkG.renderOrder = -10; sah.add(gkG);
{ const n0 = 512, m0 = 256, v = new Uint16Array(n0 * m0 * 4), r = D.rasgele(9), gr = [4, 8, 16, 32, 64].map(k => { const a = new Float32Array(k * (k + 1)); for(let i = 0; i < a.length; i++) a[i] = r(); return (u, w) => { u *= k; w *= k * .5; const i = Math.floor(u), j = Math.floor(w); let f = u - i, t = w - j; f = f * f * (3 - 2 * f); t = t * t * (3 - 2 * t); const q = (p, o) => a[(o % (k + 1)) * k + p % k]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - t) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * t; }; });
  for(let j = 0; j < m0; j++) for(let i = 0; i < n0; i++){ const u = i / n0, w = j / m0, b = gr[0](u, w) * .4 + gr[1](u, w) * .28 + gr[2](u, w) * .17 + gr[3](u, w) * .1 + gr[4](u, w) * .05, kus = Math.exp(-Math.pow((w - .5 - Math.sin(u * 6.283 + .6) * .17) * 5.2, 2)), k = Math.pow(Math.max(0, b - .34) * 2.1, 2) * (.25 + kus * .9), o = (j * n0 + i) * 4; v[o] = yarim(.0012 + k * .018); v[o + 1] = yarim(.0016 + k * .048); v[o + 2] = yarim(.0045 + k * .19); v[o + 3] = yarim(1); }
  const t = new THREE.DataTexture(v, n0, m0, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; const m = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.MeshBasicMaterial({map:t, side:THREE.BackSide, depthWrite:false, toneMapped:false})); m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace(EG, ''); }; m.frustumCulled = false; m.renderOrder = -10; gkG.add(m); G.gokM = m;
  const n = 2600, p = new Float32Array(n * 3), b = new Float32Array(n); for(let i = 0; i < n; i++){ const a = r() * 6.283, y = r() * 2 - 1, q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 560, y * 560, Math.sin(a) * q * 560], i * 3); b[i] = Math.pow(r(), 6) * 2.4 + .5; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('b', new THREE.BufferAttribute(b, 1));
  G.yildiz = new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{k:{value:1}, o:{value:1}}, vertexShader:'attribute float b; varying float vB; uniform float o; void main(){ vB = b; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = (1.1 + b * .9) * o; }', fragmentShader:'varying float vB; uniform float k; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.85, .92, 1.) * min(1.4, vB) * smoothstep(1., .2, d) * k, 1.); }'});
  const q = new THREE.Points(g, G.yildiz); q.frustumCulled = false; q.renderOrder = -9; gkG.add(q); }
// Dünya: gürültüyle çizilmiş kıta ve bulutlar
{ const n = 512, m = 256, c = document.createElement('canvas'); c.width = n; c.height = m; const x = c.getContext('2d'), im = x.createImageData(n, m), r = D.rasgele(31), gr = [5, 10, 20, 40].map(k => { const a = new Float32Array(k * (k + 1)); for(let i = 0; i < a.length; i++) a[i] = r(); return (u, v) => { u = u * k; v = v * k * .5; const i = Math.floor(u), j = Math.floor(v); let f = u - i, t = v - j; f = f * f * (3 - 2 * f); t = t * t * (3 - 2 * t); const q = (p, o) => a[(o % (k + 1)) * k + D.mod(p, k)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - t) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * t; }; });
  for(let j = 0; j < m; j++) for(let i = 0; i < n; i++){ const u = i / n, v = j / m, l = gr[0](u, v) * .5 + gr[1](u, v) * .28 + gr[2](u, v) * .14 + gr[3](u, v) * .08, b = gr[1](u + .4, v) * .4 + gr[2](u + .2, v * 1.3) * .35 + gr[3](u, v * 2) * .25, k = Math.abs(v - .5) * 2; let C = l > .54 ? (k > .75 ? [225, 232, 236] : l > .63 ? [128, 112, 74] : [62, 104, 58]) : l > .51 ? [40, 112, 150] : [14, 52, 118]; if(k > .88) C = [232, 238, 242]; const s = Math.min(1, Math.max(0, (b - .5) * 5)); const o = (j * n + i) * 4; for(let q = 0; q < 3; q++) im.data[o + q] = C[q] + (250 - C[q]) * s; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping;
  const e = new THREE.Mesh(new THREE.SphereGeometry(26, 40, 28), new THREE.ShaderMaterial({depthWrite:false, uniforms:{t:{value:t}, g:{value:new V3(1, 0, 0)}, s:{value:0}}, vertexShader:'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader:'uniform sampler2D t; uniform vec3 g; uniform float s; varying vec2 vU; varying vec3 vN, vV; void main(){ vec3 c = pow(texture2D(t, vec2(vU.x + s, vU.y)).rgb, vec3(2.2)); float l = smoothstep(-.12, .75, dot(vN, g)), f = pow(1. - max(0., dot(vN, vV)), 2.2); vec3 r = c * (l * 1.15 + .012) + vec3(.16, .42, 1.) * f * (l * .95 + .03); gl_FragColor = vec4(pow(r, vec3(1. / 2.2)), 1.); }'}));
  e.position.set(150, 190, -430).setLength(470); e.renderOrder = -8; e.frustumCulled = false; gkG.add(e); G.dunya = e; }
const isik = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.16, 'rgba(255,246,226,.95)'); g.addColorStop(.22, 'rgba(255,226,176,.4)'); g.addColorStop(.5, 'rgba(255,206,150,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const gunes = new THREE.Sprite(new THREE.SpriteMaterial({map:isik, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false, fog:false})); gunes.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace(EG, ''); }; gunes.scale.set(120, 120, 1); gunes.renderOrder = -7; gkG.add(gunes);
G.yumusak = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

/* ---------- parçacıklar: süpürülen topaklar ve toz bulutu ---------- */
const PM = 420, topG = new THREE.IcosahedronGeometry(1, 0), topM = new THREE.InstancedMesh(topG, new THREE.MeshStandardMaterial({color:R('#8b8893'), roughness:1, flatShading:true}), PM); topM.frustumCulled = false; topM.castShadow = true; topM.receiveShadow = true; topM.renderOrder = 2; sah.add(topM);
const top_ = Array.from({length:PM}, () => ({t:0})); let topI = 0; const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), vv = new V3(), ss = new V3();
G.topak = (x, y, z, vx, vy, vz, b, o = 1) => { const p = top_[topI = (topI + 1) % duzey.parca]; Object.assign(p, {x, y, z, vx, vy, vz, b, t:o * (.8 + Math.random() * .7), T:1, r:Math.random() * 6, s:Math.random() * 8 - 4}); };
const BN = 160, bP = new Float32Array(BN * 3), bA = new Float32Array(BN * 2), bul = Array.from({length:BN}, () => ({t:0})); let bI = 0; const bG = new THREE.BufferGeometry(); bG.setAttribute('position', new THREE.BufferAttribute(bP, 3)); bG.setAttribute('a', new THREE.BufferAttribute(bA, 2));
const bM = new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{t:{value:G.yumusak}, c:{value:new THREE.Color(1, 1, 1)}, o:{value:400}}, vertexShader:`attribute vec2 a; varying float vA; uniform float o; void main(){ vA = a.y; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); ${EG} gl_Position = projectionMatrix * mvPosition; gl_PointSize = a.x * o / max(.3, -mvPosition.z); }`, fragmentShader:'uniform sampler2D t; uniform vec3 c; varying float vA; void main(){ float k = texture2D(t, gl_PointCoord).a * vA; if(k < .004) discard; gl_FragColor = vec4(c, k); }'});
const bPt = new THREE.Points(bG, bM); bPt.frustumCulled = false; bPt.renderOrder = 20; sah.add(bPt);
G.bulut = (x, y, z, vx, vy, vz, b, s = 1, a = .5) => { const p = bul[bI = (bI + 1) % (duzey.parca > 100 ? BN : 60)]; Object.assign(p, {x, y, z, vx, vy, vz, b, t:s, T:s, a}); };
function parcacik(dt){ let n = 0; for(let i = 0; i < PM; i++){ const p = top_[i]; if(p.t > 0){ p.t -= dt; p.vy -= 3.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const y = D.yuk(p.x, p.z) + p.b * .5; if(p.y < y){ p.y = y; p.vy *= -.25; p.vx *= .7; p.vz *= .7; p.s *= .6; } p.r += p.s * dt; const b = p.b * Math.min(1, p.t * 3.5); eu.set(p.r, p.r * 1.3, 0); G.yerV(vv, p.x, p.y, p.z); topM.setMatrixAt(n++, m4.compose(vv, qt.setFromEuler(eu), ss.set(b, b * .8, b))); } } topM.count = n; topM.instanceMatrix.needsUpdate = true;
  for(let i = 0; i < BN; i++){ const p = bul[i]; if(p.t > 0){ p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 1.5; p.vz *= 1 - dt * 1.5; const k = 1 - Math.max(0, p.t) / p.T; G.yerV(vv, p.x, p.y, p.z); bP[i * 3] = vv.x; bP[i * 3 + 1] = vv.y; bP[i * 3 + 2] = vv.z; bA[i * 2] = p.b * (.5 + k * 1.3); bA[i * 2 + 1] = p.a * (1 - k) * Math.min(1, k * 8); } else bA[i * 2 + 1] = 0; } bG.attributes.position.needsUpdate = bG.attributes.a.needsUpdate = true; }
G.yerV = (v, x, y, z) => v.set(G.P.x + D.dx(G.P.x, x), y, G.P.z + D.dz(G.P.z, z));

/* ---------- ayar ve kare ---------- */
G.boyut = () => { const w = innerWidth, h = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, duzey.pr) * (G.olcek || 1)); ren.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix(); bM.uniforms.o.value = h * ren.getPixelRatio() / (2 * Math.tan(kam.fov * Math.PI / 360)); G.yildiz.uniforms.o.value = ren.getPixelRatio() * Math.max(1, h / 700); };
G.duzey = k => { duzey = G.AYAR[k] || G.AYAR.orta; G.kalite = k; ren.shadowMap.enabled = gun.castShadow = !!duzey.golge; if(duzey.golge){ gun.shadow.mapSize.set(duzey.golge, duzey.golge); if(gun.shadow.map){ gun.shadow.map.dispose(); gun.shadow.map = null; } } penKur(duzey.pen); zeminKur(); sah.traverse(o => { if(o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); }); G.boyut(); };
G.gunYon = new V3(); let gp = 1;
G.kare = (dt, icerde) => { const g = F.gunes(), y = g.y; G.gunYon.set(Math.cos(g.a) * .9, y, .42).normalize(); const k = Math.min(1, Math.max(0, (y + .05) * 6)); G.gunduz = k; U.uGun.value.copy(G.gunYon); U.uGece.value = 1 - k;
  const gz = G.gozluk ? 1 : 0; gun.intensity = 1.75 * k; gun.visible = k > .001; gok.intensity = (.28 + .08 * k) + gz * .75; gok.color.copy(R(gz ? '#b6ffc4' : k > .5 ? '#c9ccff' : '#8a97c8')); ren.toneMappingExposure = 1 - gp * .3; gp += ((icerde ? 1 : 0) - gp) * Math.min(1, dt * 6); ic.intensity = gp * 1.5;
  const X = kam.position, tx = 84 / (duzey.golge || 1024), sx = Math.round(G.P.x / tx) * tx, sz = Math.round(G.P.z / tx) * tx; gun.target.position.set(sx, D.yuk(G.P.x, G.P.z), sz); gun.position.copy(gun.target.position).addScaledVector(G.gunYon, 130);
  gkG.position.copy(X); gunes.position.copy(G.gunYon).multiplyScalar(500); gunes.visible = y > -.12; G.dunya.material.uniforms.g.value.copy(G.gunYon); G.dunya.material.uniforms.s.value += dt * .0012; G.yildiz.uniforms.k.value = 1 - k * .45; bM.uniforms.c.value.setScalar(.2 + .7 * k);
  penKay(); penYukle(); zeminYer(); parcacik(dt); };
G.penSifirla = () => { penC = null; };
})();
