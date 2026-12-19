'use strict';
/* Fener Filosu - görüntü motoru: gökyüzü, gemiler, yaratıklar, efektler ve ekran işleme.
   Hazır görsel dosyası yoktur; her şey burada kodla üretilir. */
const MOTOR = (() => {
  const T = THREE, V3 = T.Vector3;
  const C = (r, g, b) => new T.Color(r, g, b), hex = h => new T.Color(h).convertSRGBToLinear();
  const dokunmatik = matchMedia('(pointer:coarse)').matches;

  /* ---------- ortak gürültü ---------- */
  const GURULTU = `
  precision highp sampler3D; uniform sampler3D N3;
  float gur(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return texture(N3,(i+f+.5)/32.).r; }
  float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<OKT;i++){ s+=a*gur(p); p=p*2.03+vec3(17.1,9.2,5.7); a*=.5; } return s; }
  float sirt(vec3 p){ float a=.5,s=0.; for(int i=0;i<OKT;i++){ float n=1.-abs(gur(p)*2.-1.); s+=a*n*n; p=p*2.07+vec3(3.1,7.7,1.3); a*=.5; } return s; }`;

  // aynı gürültünün JS karşılığı (kaya biçimleri için)
  const kar = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function gurJ(x, y, z){ const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(kar(i, j, k), kar(i + 1, j, k), u), L(kar(i, j + 1, k), kar(i + 1, j + 1, k), u), v), L(L(kar(i, j, k + 1), kar(i + 1, j, k + 1), u), L(kar(i, j + 1, k + 1), kar(i + 1, j + 1, k + 1), u), v), w); }

  const N3 = (() => { const n = 32, a = new Uint16Array(n * n * n); for(let i = 0; i < a.length; i++) a[i] = T.DataUtils.toHalfFloat(Math.random()); const t = new T.DataTexture3D(a, n, n, n); t.format = T.RedFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return {value: t}; })();

  /* ---------- çizici ---------- */
  let rend, sahne, kam, kalite = 1, hdr = true, samples = 4, genis = 1, yuksek = 1, oran = 1;
  const zaman = {value: 0}, gunes = {value: new V3(.5, .6, .35).normalize()};
  let gunesI, dolguI, yariI, fenerI; const patI = [];

  function baslat(kanvas){
    rend = new T.WebGLRenderer({canvas: kanvas, antialias: false, powerPreference: 'high-performance', stencil: false});
    if(!rend.capabilities.isWebGL2) throw new Error('WebGL2 yok');
    hdr = !!rend.extensions.get('EXT_color_buffer_float');
    rend.autoClear = true; rend.setClearColor(0, 1); rend.info.autoReset = false;
    sahne = new T.Scene(); kam = new T.PerspectiveCamera(42, 1, 1, 2200);
    gunesI = new T.DirectionalLight(0xffffff, 3); dolguI = new T.DirectionalLight(0xffffff, 1); yariI = new T.HemisphereLight(0xffffff, 0x000000, .5);
    fenerI = new T.PointLight(0xffc070, 5, 60, 1.6); fenerI.position.set(0, 9, 0);
    sahne.add(gunesI, gunesI.target, dolguI, dolguI.target, yariI, fenerI);
    for(let i = 0; i < 2; i++){ const p = new T.PointLight(0xff8040, 0, 38, 1.8); p.position.y = 5; sahne.add(p); patI.push({p, g: 0}); }
    efektKur(); parcacikKur(); mermiKur(); molozKur(); isleKur();
  }
  function boyut(){
    genis = innerWidth; yuksek = innerHeight;
    oran = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt((dokunmatik ? [.4e6, .75e6, 1.3e6] : [.6e6, 1.1e6, 1.9e6])[kalite] / (genis * yuksek)));
    rend.setPixelRatio(oran); rend.setSize(genis, yuksek, false);
    kam.aspect = genis / yuksek; kam.updateProjectionMatrix(); isleBoyut(Math.floor(genis * oran), Math.floor(yuksek * oran));
  }

  /* ---------- ekran işleme: parlama, şok dalgası, renk ---------- */
  let hAna, hA = [], hB = [], isSahne, isKam, isMesh, mAsagi, mYukari, mSon;
  const dalga = [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 9, 0)), dalgaBilgi = [0, 1, 2, 3].map(() => ({t: 9, x: 0, z: 0, g: 0}));
  const TAMV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
  function isleKur(){
    isSahne = new T.Scene(); isKam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); isMesh = new T.Mesh(new T.PlaneGeometry(2, 2)); isMesh.frustumCulled = false; isSahne.add(isMesh);
    const ort = {depthTest: false, depthWrite: false, toneMapped: false, vertexShader: TAMV};
    mAsagi = new T.ShaderMaterial({...ort, uniforms: {t: {value: null}, p: {value: new T.Vector2()}, esik: {value: 0}}, fragmentShader: `
      varying vec2 u; uniform sampler2D t; uniform vec2 p; uniform float esik;
      vec3 a(float x,float y){ return min(texture2D(t,u+p*vec2(x,y)).rgb,vec3(24.)); }
      void main(){ vec3 c=a(0.,0.)*.25+(a(-1.,-1.)+a(1.,-1.)+a(-1.,1.)+a(1.,1.))*.125+(a(-2.,0.)+a(2.,0.)+a(0.,-2.)+a(0.,2.))*.0625;
        if(esik>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(esik*.55,esik*1.5,l); } gl_FragColor=vec4(c,1.); }`});
    mYukari = new T.ShaderMaterial({...ort, uniforms: {t: {value: null}, b: {value: null}, p: {value: new T.Vector2()}, k: {value: .85}}, fragmentShader: `
      varying vec2 u; uniform sampler2D t,b; uniform vec2 p; uniform float k;
      vec3 a(float x,float y){ return texture2D(b,u+p*vec2(x,y)).rgb; }
      void main(){ vec3 c=a(0.,0.)*4.+(a(-1.,0.)+a(1.,0.)+a(0.,-1.)+a(0.,1.))*2.+a(-1.,-1.)+a(1.,-1.)+a(-1.,1.)+a(1.,1.);
        gl_FragColor=vec4(texture2D(t,u).rgb+c/16.*k,1.); }`});
    mSon = new T.ShaderMaterial({...ort, uniforms: {t: {value: null}, b: {value: null}, pk: {value: new T.Vector2()}, z: zaman, en: {value: 1}, d: {value: dalga}, kar: {value: 0}, yara: {value: 0}, poz: {value: 1}, golge: {value: C(1, 1, 1)}}, fragmentShader: `
      varying vec2 u; uniform sampler2D t,b; uniform float z,en,kar,yara,poz; uniform vec4 d[4]; uniform vec3 golge;
      uniform vec2 pk; vec3 S(vec2 p){ vec3 k=texture2D(t,p).rgb; return k/(1.+max(k.r,max(k.g,k.b))); }
      // kenar yumuşatma (FXAA): çoklu örneklemeden çok daha ucuz
      vec3 yumusat(vec2 p){ const vec3 L=vec3(.3,.59,.11); vec3 m=S(p); float a=dot(S(p+vec2(-1.,-1.)*pk),L), b=dot(S(p+vec2(1.,-1.)*pk),L), c=dot(S(p+vec2(-1.,1.)*pk),L), e=dot(S(p+pk),L), o=dot(m,L), mn=min(o,min(min(a,b),min(c,e))), mx=max(o,max(max(a,b),max(c,e)));
        if(mx-mn>max(.03,mx*.12)){ vec2 y=vec2(-((a+b)-(c+e)),(a+c)-(b+e)); y=clamp(y/(min(abs(y.x),abs(y.y))+max((a+b+c+e)*.03,.008)),-8.,8.)*pk; vec3 i=.5*(S(p-y/6.)+S(p+y/6.)), g=i*.5+.25*(S(p-y*.5)+S(p+y*.5)); float l=dot(g,L); m=l<mn||l>mx?i:g; } return m/max(.02,1.-max(m.r,max(m.g,m.b))); }
      float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 q=u;
        for(int i=0;i<4;i++){ vec2 f=u-d[i].xy; f.x*=en; float m=length(f), k=m-d[i].z; float w=exp(-k*k*900.)*d[i].w; vec2 y=f/max(m,.001); y.x/=en; q-=y*w*.045; }
        vec2 m=q-.5; float uz=dot(m,m); vec2 s=m*uz*(.0035+yara*.04);
        vec3 c=pk.x>0.&&yara<.02?yumusat(q):vec3(texture2D(t,q+s).r,texture2D(t,q).g,texture2D(t,q-s).b);
        c+=texture2D(b,q).rgb*.34; c*=poz;
        c*=mix(1.,.35,smoothstep(.12,.62,uz)*(.75+kar)); c*=1.-kar*.55;
        c=aces(c*1.05); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=mix(c*golge,c,smoothstep(0.,.5,l));
        c=pow(c,vec3(1./2.2)); c=mix(c,vec3(.75,.08,.05),yara*smoothstep(.12,.5,uz)*.75);
        c+=(r(u*917.+fract(z))-.5)*.022; gl_FragColor=vec4(c,1.); }`});
  }
  function isleBoyut(w, h){
    [hAna, ...hA, ...hB].forEach(x => x && x.dispose()); hA = []; hB = [];
    const ay = {type: hdr ? T.HalfFloatType : T.UnsignedByteType, format: hdr ? T.RGBFormat : T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false};
    samples = kalite < 2 ? 0 : 2;
    const A = {...ay, depthBuffer: true}, hafif = r => { if(hdr){ r.texture.internalFormat = 'R11F_G11F_B10F'; Object.defineProperty(r.texture, 'format', {get: () => T.RGBFormat, set(){}}); } return r; };   // piksel başına 4 bayt; r128 biçimi RGBA'ya çevirmesin
    if(samples){ hAna = new T.WebGLMultisampleRenderTarget(w, h, A); hAna.samples = samples; } else hAna = new T.WebGLRenderTarget(w, h, A); hafif(hAna); mSon.uniforms.pk.value.set(samples ? 0 : 1 / w, samples ? 0 : 1 / h); w >>= 1; h >>= 1;
    for(let i = 0; i < 5; i++){ w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); hA.push(hafif(new T.WebGLRenderTarget(w, h, ay))); hB.push(hafif(new T.WebGLRenderTarget(w, h, ay))); }
    mSon.uniforms.en.value = genis / yuksek;
  }
  const gecis = (m, hedef) => { isMesh.material = m; rend.setRenderTarget(hedef); rend.render(isSahne, isKam); };
  const _v = new V3();
  function ciz(dt){
    zaman.value += dt;
    for(let i = 0; i < 4; i++){ const b = dalgaBilgi[i]; b.t += dt; _v.set(b.x, 0, b.z).project(kam); const k = b.t / .7; dalga[i].set(_v.x * .5 + .5, _v.y * .5 + .5, k * .34 * b.g, k < 1 ? (1 - k) * Math.min(1.4, b.g) : 0); }
    for(const l of patI){ l.g = Math.max(0, l.g - dt * 3.2); l.p.intensity = l.g * l.g * 14; }
    mSon.uniforms.yara.value *= Math.exp(-dt * 3);
    gok.position.copy(kam.position); gokM.uniforms.kay.value.set(kam.position.z * .0011, 0, -kam.position.x * .0011);
    efektYaz(); mermiYaz(); molozYaz(dt); parcacikYaz();
    rend.info.reset(); rend.setRenderTarget(hAna); rend.render(sahne, kam);
    let on = hAna; mAsagi.uniforms.esik.value = .95;
    for(const h of hA){ mAsagi.uniforms.t.value = on.texture; mAsagi.uniforms.p.value.set(1 / on.width, 1 / on.height); gecis(mAsagi, h); on = h; mAsagi.uniforms.esik.value = 0; }
    for(let i = hA.length - 2; i >= 0; i--){ mYukari.uniforms.t.value = hA[i].texture; mYukari.uniforms.b.value = on.texture; mYukari.uniforms.p.value.set(1 / on.width, 1 / on.height); gecis(mYukari, hB[i]); on = hB[i]; }
    mSon.uniforms.t.value = hAna.texture; mSon.uniforms.b.value = on.texture; gecis(mSon, null);
  }

  /* ---------- dokular ---------- */
  function kanvas(w, h, f, srgb = true){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if(srgb) t.encoding = T.sRGBEncoding; return t; }
  let tohum = 7; const rs = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  // gövde kaplaması: levhalar, perçinler, aşınma. Aynı düzen renk, pürüz ve kabartma için ayrı çizilir.
  function kaplama(){
    tohum = 11; const N = 1024, lev = [];
    const bol = (x, y, w, h, d) => { if(d > 0 && (w > 60 || h > 60) && rs() > .08){ if(w > h * (.7 + rs() * .6)){ const k = w * (.3 + rs() * .4); bol(x, y, k, h, d - 1); bol(x + k, y, w - k, h, d - 1); } else { const k = h * (.3 + rs() * .4); bol(x, y, w, k, d - 1); bol(x, y + k, w, h - k, d - 1); } } else lev.push([x, y, w, h, rs(), rs()]); };
    bol(0, 0, N, N, 7);
    const cizik = []; for(let i = 0; i < 420; i++) cizik.push([rs() * N, rs() * N, rs() * 34 + 4, rs() * 6.3, rs()]);
    const renk = kanvas(N, N, g => { for(const [x, y, w, h, a, b] of lev){ const l = 120 + a * 110; g.fillStyle = `rgb(${l},${l},${l + 3})`; g.fillRect(x, y, w, h);
        const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(20,16,12,.22)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(22,20,24,.85)'; g.lineWidth = 5; g.strokeRect(x, y, w, h);
        if(b > .82 && w > 40 && h > 24){ g.fillStyle = 'rgba(30,28,32,.75)'; for(let k = 6; k < h - 8; k += 8) g.fillRect(x + 8, y + k, w - 16, 3); } }
      for(const [x, y, l, a, o] of cizik){ g.strokeStyle = `rgba(${o > .5 ? '255,250,240' : '40,32,26'},${.1 + o * .18})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
    const kab = kanvas(N, N, g => { g.fillStyle = '#999'; g.fillRect(0, 0, N, N); for(const [x, y, w, h, a, b] of lev){ const l = 130 + a * 60 | 0; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(x, y, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(x, y, w, h);
        g.fillStyle = '#eee'; if(w > 30 && h > 30) for(const [i, j] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]){ g.beginPath(); g.arc(x + i, y + j, 2, 0, 7); g.fill(); }
        if(b > .82 && w > 40 && h > 24){ g.fillStyle = '#222'; for(let k = 6; k < h - 8; k += 8) g.fillRect(x + 8, y + k, w - 16, 4); } } }, false);
    const pur = kanvas(N, N, g => { for(const [x, y, w, h, a, b] of lev){ const l = 85 + b * 110 | 0; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(x, y, w, h); } for(const [x, y, l, a, o] of cizik){ g.strokeStyle = `rgba(230,230,230,${o * .4})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }, false);
    return {renk, kab, pur};
  }
  const tasKab = () => kanvas(512, 512, (g, N) => { const d = g.createImageData(N, N); for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ let s = 0, a = .5, f = 8; const A = x / N * 6.2832, B = y / N * 6.2832;
      for(let o = 0; o < 4; o++){ s += a * gurJ(Math.cos(A) * f * .4 + 9, Math.sin(A) * f * .4 + Math.cos(B) * f * .4 + 20, Math.sin(B) * f * .4 + 5); a *= .5; f *= 2.1; } const i = (y * N + x) * 4, l = s * 270; d.data[i] = d.data[i + 1] = d.data[i + 2] = l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, false);

  /* ---------- biçim kurucu ---------- */
  // Kur: parçaları tek geometride birleştirir. Işıklı parçalar ayrı tutulur (parlamaya gider).
  class Kur {
    constructor(uvk = .11){ this.p = []; this.n = []; this.u = []; this.c = []; this.k = uvk; }
    ekle(g, renk, {x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx, sy, sz, ayna} = {}){
      const m = new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new V3(sx || s, sy || s, sz || s));
      const tek = M => { const q = (g.index ? g.toNonIndexed() : g.clone()); q.applyMatrix4(M); const P = q.attributes.position, N = q.attributes.normal, ters = M.determinant() < 0;
        for(let i = 0; i < P.count; i += 3) for(const j of ters ? [i, i + 2, i + 1] : [i, i + 1, i + 2]){ const X = P.getX(j), Y = P.getY(j), Z = P.getZ(j); this.p.push(X, Y, Z); this.n.push(N.getX(j), N.getY(j), N.getZ(j));
          const ny = Math.abs(N.getY(i)); this.u.push((ny > .4 ? X : Y + X * .3) * this.k + .5, Z * this.k + .5); this.c.push(renk.r, renk.g, renk.b); } };
      tek(m); if(ayna) tek(new T.Matrix4().makeScale(-1, 1, 1).multiply(m)); return this;
    }
    geo(){ const g = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3)); g.computeBoundingSphere(); return g; }
  }
  // halkalardan yüzey: her halka aynı sayıda noktadan oluşur, dikişte normal süreklidir
  function ag(halka){
    const n = halka[0].length, p = [], ix = []; halka.forEach(h => h.forEach(q => p.push(...q)));
    for(let i = 0; i < halka.length - 1; i++) for(let j = 0; j < n; j++){ const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; ix.push(a, c, b, b, c, d); }
    for(const [s, t] of [[0, 1], [halka.length - 1, 0]]){ const o = halka[s].reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n, a[2] + q[2] / n], [0, 0, 0]), k = p.length / 3; p.push(...o); for(let j = 0; j < n; j++){ const a = s * n + j, b = s * n + (j + 1) % n; t ? ix.push(k, a, b) : ix.push(k, b, a); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  // gövde: [z, genişlik, yükseklik, y, köşelilik]
  const govde = (kes, n = 20) => ag(kes.map(([z, w, h, y = 0, k = 1]) => Array.from({length: n}, (_, i) => { const a = -i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** k * w, y + Math.sign(s) * Math.abs(s) ** k * h, z]; })));
  // kanat: [x, zön, zarka, y, kalınlık]
  const PRF = [[0, 0], [.12, .8], [.35, 1], [.7, .55], [1, .06], [1, -.06], [.7, -.4], [.35, -.7], [.12, -.55]];
  const kanat = kes => ag(kes.map(([x, a, b, y, t]) => PRF.map(([u, v]) => [x, y + v * t, a + (b - a) * u])));
  const kutu = (w, h, d) => new T.BoxGeometry(w, h, d), sil = (a, b, h, n = 18) => new T.CylinderGeometry(a, b, h, n), tor = (r, k, n = 48, a = Math.PI * 2) => new T.TorusGeometry(r, k, 10, n, a);

  let kap, mGovde, mIsik, tKaya, mKaya;
  function malzemeKur(){
    kap = kaplama(); tKaya = tasKab();
    mGovde = new T.MeshStandardMaterial({vertexColors: true, map: kap.renk, bumpMap: kap.kab, bumpScale: .035, roughnessMap: kap.pur, roughness: .85, metalness: .62, envMapIntensity: 1.15});
    mIsik = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
    mKaya = new T.MeshStandardMaterial({map: tKaya, bumpMap: tKaya, bumpScale: .12, roughness: .92, metalness: .1, color: 0xb9aca0});
  }

  const KEMIK = hex('#e9e1d0'), KOYU = hex('#2b2a33'), PIRINC = hex('#c98f3c'), KIREMIT = hex('#b5432c'), PETROL = hex('#1f6a72'), LACI = hex('#33476e'), CAM = C(.02, .03, .05);
  const KEH = C(3.4, 1.5, .4), BEYAZ = C(4, 3.6, 3), TURK = C(.6, 3.6, 4.2), KIRM = C(5, .7, .35);
  function silahlik(k, i, x, y, z, s = 1){ k.ekle(sil(.16, .2, 1.5), KOYU, {x, y, z, rx: Math.PI / 2, s, ayna: 1}).ekle(sil(.09, .09, 1.6), PIRINC, {x, y, z: z + 1.1 * s, rx: Math.PI / 2, s, ayna: 1}); i.ekle(sil(.07, .07, .08), KEH, {x, y, z: z + 1.92 * s, rx: Math.PI / 2, s, ayna: 1}); }
  function motorP(k, i, x, y, z, r, ayna = 1){ k.ekle(govde([[-1.5, r * .82, r * .82], [-1.1, r, r], [.1, r * 1.12, r * 1.12], [1.3, r * .72, r * .72], [1.7, r * .3, r * .3]]), KOYU, {x, y, z, ayna}).ekle(tor(r * .92, r * .12, 24), PIRINC, {x, y, z: z - 1.45, ayna}).ekle(tor(r * 1.08, r * .07, 24), KEMIK, {x, y, z: z + .2, ayna}); i.ekle(new T.CircleGeometry(r * .78, 20), KEH, {x, y, z: z - 1.5, ry: Math.PI, ayna}); }

  const GEMI = [
    function kirlangic(k, i){
      k.ekle(govde([[-3.1, .28, .24], [-2.4, .62, .5], [-.8, .86, .62], [1, .74, .52, .02], [2.6, .42, .32, -.04], [3.9, .13, .11, -.1], [4.3, .03, .03, -.12]]), KEMIK);
      k.ekle(govde([[-2.2, .3, .2], [-1, .46, .3], [.9, .36, .26], [1.5, .1, .1]]), PETROL, {y: .46});
      k.ekle(govde([[-.5, .05, .04], [.1, .3, .25], [1, .3, .24], [1.9, .05, .04]]), CAM, {y: .5, z: .5});
      k.ekle(kanat([[.5, 1.1, -1.6, 0, .24], [1.6, .75, -1.5, .12, .17], [2.8, -.3, -1.9, .2, .11], [3.9, -1.9, -2.9, .12, .07], [4.7, -3.6, -3.9, -.08, .02]]), KEMIK, {ayna: 1});
      k.ekle(kanat([[1.2, .98, .52, .12, .16], [2.8, -.12, -.5, .24, .11], [3.95, -1.78, -2.05, .16, .07]]), PETROL, {y: .03, ayna: 1});
      k.ekle(kanat([[.15, -2, -3.1, .1, .14], [.8, -2.9, -4, .16, .1], [1.5, -4.6, -5.2, .14, .03]]), PIRINC, {ayna: 1});
      motorP(k, i, .78, 0, -1.7, .4); silahlik(k, i, 1.65, -.02, .6, .75);
      i.ekle(kutu(.05, .05, .9), KEH, {x: .5, y: .5, z: -.6, ayna: 1}).ekle(new T.SphereGeometry(.09, 8, 6), TURK, {x: 4.6, y: 0, z: -3.6, ayna: 1});
    },
    function sahin(k, i){
      k.ekle(govde([[-3, .6, .42], [-2, 1.05, .66, 0, .8], [0, 1.2, .74, 0, .8], [1.8, .86, .55, 0, .85], [3.2, .46, .32, -.06], [4.2, .2, .22, -.2], [4.7, .05, .08, -.42]]), KIREMIT);
      k.ekle(govde([[-2.6, .5, .3], [-1, .68, .42], [1, .56, .36], [2.4, .18, .14]]), KEMIK, {y: .52});
      k.ekle(govde([[-.6, .06, .05], [.1, .36, .3], [1.1, .34, .28], [2.1, .05, .05]]), CAM, {y: .72, z: .5});
      k.ekle(kanat([[.8, 1.9, -2.2, 0, .34], [2.2, 1, -2.5, -.06, .25], [3.8, -.5, -2.9, -.16, .16], [5, -2, -3.4, -.3, .05]]), KIREMIT, {ayna: 1});
      for(let j = 0; j < 4; j++) k.ekle(kanat([[0, .5, -.75, 0, .09], [.9, -.25, -1.35, -.05, .02]]), j % 2 ? KEMIK : PIRINC, {x: 4.1 + j * .16 - .5, y: -.2, z: -1.7 - j * .62, ayna: 1});
      k.ekle(kanat([[1.4, 1.46, .9, .04, .25], [3.8, -.36, -.8, -.13, .16]]), KEMIK, {y: .03, ayna: 1});
      k.ekle(kanat([[0, -1.4, -3.1, 0, .13], [1.5, -2.7, -3.7, 0, .05]]), KIREMIT, {x: .7, y: .4, rz: 1.1, ayna: 1});
      motorP(k, i, 1.15, .05, -2, .56); silahlik(k, i, 2.5, -.12, .8); silahlik(k, i, .62, -.4, 2.4, .7);
      i.ekle(kutu(.06, .06, 1.3), KEH, {x: .66, y: .66, z: -.9, ayna: 1}).ekle(new T.SphereGeometry(.1, 8, 6), KIRM, {x: 4.95, y: -.28, z: -2.5, ayna: 1});
    },
    function albatros(k, i){
      k.ekle(govde([[-4, .8, .6, .05, .7], [-3, 1.5, .95, 0, .65], [0, 1.65, 1.05, 0, .65], [2.4, 1.3, .82, 0, .7], [4, .85, .52, -.08, .8], [4.9, .4, .24, -.16]]), LACI);
      k.ekle(govde([[-3.2, .8, .5, 0, .7], [-1, 1.05, .62, 0, .7], [1.2, .9, .5, 0, .7], [2.8, .4, .2]]), KEMIK, {y: .72});
      k.ekle(govde([[-.5, .1, .06], [.1, .5, .34], [.9, .48, .3], [1.7, .1, .06]]), CAM, {y: 1.02, z: 1.1});
      k.ekle(kanat([[1.2, 1.5, -2.2, .1, .5], [3, 1.1, -1.7, .36, .34], [5, .1, -1.8, .42, .2], [6.8, -1.2, -2.3, .2, .05]]), LACI, {ayna: 1});
      k.ekle(kanat([[1.7, 1.16, .5, .22, .42], [5, -.02, -.42, .46, .19]]), PIRINC, {y: .04, ayna: 1});
      k.ekle(kanat([[.5, -3, -4.6, .2, .2], [2.6, -3.9, -5, .5, .06]]), KEMIK, {ayna: 1});
      k.ekle(tor(1.15, .12, 40), PIRINC, {y: 1.1, z: -1.5, rx: Math.PI / 2}).ekle(sil(.75, .95, .35, 24), KOYU, {y: 1.15, z: -1.5});
      motorP(k, i, 2.5, .3, -1.6, .58); motorP(k, i, .85, .05, -3.6, .6); silahlik(k, i, 4.2, .2, .3, 1.05); silahlik(k, i, 1.15, -.3, 3.2, .9);
      i.ekle(sil(.5, .5, .1, 24), TURK, {y: 1.34, z: -1.5}).ekle(new T.SphereGeometry(.12, 8, 6), TURK, {x: 6.6, y: .22, z: -1.7, ayna: 1}).ekle(kutu(.06, .06, 1.7), KEH, {x: 1.1, y: 1, z: -.4, ayna: 1});
    }];
  const IZNOKTA = [[[.78, -3.2]], [[1.15, -3.5]], [[2.5, -3.1], [.85, -5.1]]];
  const gemiGeo = [];
  function gemi(tur, olcek = 1){
    if(!gemiGeo[tur]){ const k = new Kur(), i = new Kur(); GEMI[tur](k, i); gemiGeo[tur] = [k.geo(), i.geo()]; }
    const g = new T.Group(), ic = new T.Group(); ic.add(new T.Mesh(gemiGeo[tur][0], mGovde), new T.Mesh(gemiGeo[tur][1], mIsik));
    const alev = []; for(const [x, z] of IZNOKTA[tur]) for(const s of [-1, 1]){ const a = new T.Mesh(alevGeo(), mAlev); a.position.set(x * s, .05, z + .1); ic.add(a); alev.push(a); }
    g.add(ic); g.scale.setScalar(olcek); g.userData = {ic, alev, iz: IZNOKTA[tur].flatMap(([x, z]) => [[-x, z], [x, z]])}; return g;
  }
  let _ag; const alevGeo = () => _ag || (_ag = (() => { const g = new T.ConeGeometry(.46, 3.4, 16, 6, true); g.translate(0, -1.7, 0); g.rotateX(Math.PI / 2); g.scale(1, 1, 1); return g; })());
  const mAlev = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {z: zaman}, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec2 u; varying vec3 n,v; uniform float z; void main(){ float y=clamp(1.-u.y,0.,1.); float f=pow(clamp(abs(dot(normalize(n+1e-5),normalize(v))),.001,1.),1.4); float d=.8+.2*sin(y*34.+z*60.); vec3 c=mix(vec3(6.,3.6,1.6),vec3(3.2,.9,.16),smoothstep(0.,.5,y)); gl_FragColor=vec4(c*f*d*pow(max(1.-y,.0001),1.6)*.55,1.); }'});

  /* ---------- güveler ---------- */
  // kanat deseni: damarlar, toz, göz benekleri. İkinci doku yalnızca ışıyan yerleri taşır.
  function kanatDoku(ana, ikinci, goz, parlak){
    const ciz = isik => (g, N) => { const oz = [.12 * N, .5 * N]; tohum = 23;
      g.fillStyle = isik ? '#000' : ana; g.fillRect(0, 0, N, N);
      if(!isik){ const r = g.createRadialGradient(oz[0], oz[1], 0, oz[0], oz[1], N); r.addColorStop(0, 'rgba(0,0,0,.65)'); r.addColorStop(.3, 'rgba(0,0,0,0)'); r.addColorStop(.75, ikinci); r.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = r; g.fillRect(0, 0, N, N); }
      for(let i = 0; i < 26; i++){ const a = -1.35 + i / 25 * 2.7; g.strokeStyle = isik ? `rgba(${parlak},.5)` : 'rgba(0,0,0,.5)'; g.lineWidth = isik ? 1.6 : 3; g.beginPath(); g.moveTo(...oz); g.quadraticCurveTo(oz[0] + Math.cos(a * .7) * N * .4, oz[1] + Math.sin(a * .8) * N * .4, oz[0] + Math.cos(a) * N, oz[1] + Math.sin(a) * N); g.stroke(); }
      for(const r of [.5, .66, .8]){ g.strokeStyle = isik ? `rgba(${parlak},${r > .7 ? .6 : .25})` : 'rgba(0,0,0,.35)'; g.lineWidth = isik ? 3 : 8; g.beginPath(); for(let a = -1.5; a < 1.5; a += .03){ const R = N * (r + Math.sin(a * 22) * .014); g.lineTo(oz[0] + Math.cos(a) * R, oz[1] + Math.sin(a) * R); } g.stroke(); }
      for(const [x, y, s] of [[.62, .24, 1], [.56, .76, .8]]){ const X = x * N, Y = y * N, R = .105 * N * s; for(const [k, c] of isik ? [[1.25, `rgba(${goz},.25)`], [1, `rgba(${goz},1)`], [.72, '#000'], [.34, `rgba(${goz},1)`]] : [[1.5, 'rgba(0,0,0,.6)'], [1, `rgb(${goz})`], [.72, '#050308'], [.3, '#fff']]){ g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, R * k, R * k * .82, .3, 0, 7); g.fill(); } }
      for(let i = 0; i < 900; i++){ g.fillStyle = isik ? `rgba(${parlak},${rs() * .5})` : `rgba(255,240,220,${rs() * .16})`; g.fillRect(rs() * N, rs() * N, 2, 2); } };
    return [kanvas(512, 512, ciz(false)), kanvas(512, 512, ciz(true))];
  }
  function kanatGeo(don, gen, boy){                            // kök x=0; u uzaklık, v ön-arka
    const G = 18, D = 14, p = [], u = [], ix = [];
    for(let i = 0; i <= G; i++) for(let j = 0; j <= D; j++){ const s = i / G, t = j / D, [on, ark] = don(s); const z = on + (ark - on) * t; p.push(s * gen, Math.sin(s * 2.4) * .22 * gen * .3 + Math.sin(t * Math.PI) * .1 - .12 * s, z * boy); u.push(.12 + s * .88, .5 - z * .5); }
    for(let i = 0; i < G; i++) for(let j = 0; j < D; j++){ const a = i * (D + 1) + j, b = a + 1, c = a + D + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const dalgali = (s, n, g) => Math.abs(Math.sin(s * n)) * g;
  const TURLER = {
    pervane: {kanat: ['#6b4a3a', 'rgba(190,120,70,.6)', '255,150,60', '255,170,90'], gen: 1.9, boy: 1.5, hiz: 26, govde: '#4a3328', olcek: 1,
      don: s => [.25 + .75 * Math.sin(s * 1.9), -.25 - .75 * Math.sin(s * 2.4 + .2) + .1]},
    mizrak: {kanat: ['#31405c', 'rgba(90,150,190,.6)', '120,230,255', '120,210,255'], gen: 2.6, boy: 1.9, hiz: 19, govde: '#26334c', olcek: 1,
      don: s => [.5 - s * 1.1, -.5 - s * .55 + .35 * s * s * s]},
    kabuk: {kanat: ['#3a2a20', 'rgba(160,90,40,.5)', '255,120,50', '255,130,60'], gen: 2.1, boy: 1.6, hiz: 34, govde: '#3d2317', olcek: 1.5,
      don: s => [.1 + .5 * Math.sin(s * 2.6), -.6 - .5 * Math.sin(s * 2.6)]},
    dokumaci: {kanat: ['#2f5a48', 'rgba(140,210,120,.55)', '200,255,120', '170,255,140'], gen: 3.4, boy: 2.4, hiz: 9, govde: '#234236', olcek: 1.1,
      don: s => [.35 + .5 * Math.sin(s * 2.2), -.3 - s * 1.25 + dalgali(s, 9, .12)]},
    ortu: {kanat: ['#33214a', 'rgba(130,60,170,.55)', '255,90,190', '230,110,255'], gen: 3.6, boy: 2.7, hiz: 7, govde: '#20142f', olcek: 1.25,
      don: s => [.3 + .7 * Math.sin(s * 1.75), -.35 - .7 * Math.sin(s * 2.3) - dalgali(s, 8, .1)]},
    isikyiyen: {kanat: ['#241018', 'rgba(170,40,30,.6)', '255,70,30', '255,110,50'], gen: 4.2, boy: 3.3, hiz: 3.1, govde: '#1a0c12', olcek: 4.2,
      don: s => [.3 + .78 * Math.sin(s * 1.7), -.35 - .75 * Math.sin(s * 2.1) - dalgali(s, 11, .12)]}};
  const guveOnb = {};
  function guveHazirla(tur){
    const t = TURLER[tur]; if(guveOnb[tur]) return guveOnb[tur];
    const [d, e] = kanatDoku(...t.kanat), G = hex(t.govde), k = new Kur(.3), i = new Kur(), goz = new T.Color(`rgb(${t.kanat[2]})`).convertSRGBToLinear().multiplyScalar(5);
    const kil = G.clone().multiplyScalar(1.9), L = tur === 'mizrak' ? 1.5 : tur === 'dokumaci' ? 1.7 : 1;
    const kes = []; for(let n = 0; n <= 16; n++){ const s = n / 16, bog = 1 - .16 * Math.abs(Math.sin(n * 1.57)); kes.push([(-2.1 + s * 1.9) * L, (.1 + .42 * Math.sin(s * 2.6)) * bog, (.1 + .38 * Math.sin(s * 2.6)) * bog, .02]); }
    k.ekle(govde(kes), G).ekle(govde([[-.35, .42, .4], [.1, .62, .56], [.6, .52, .46], [.95, .2, .2]]), kil).ekle(new T.SphereGeometry(.36, 16, 12), G, {z: 1.12, y: .04});
    for(let n = 0; n < 26; n++){ const a = n / 26 * Math.PI * 2; k.ekle(new T.ConeGeometry(.07, .55, 5), kil, {x: Math.cos(a) * .5, y: Math.sin(a) * .42, z: .55, rx: Math.PI / 2 * .8 * Math.cos(a * 3), rz: a - Math.PI / 2}); }
    i.ekle(new T.SphereGeometry(.17, 12, 10), goz, {x: .25, y: .16, z: 1.27, ayna: 1});
    for(let n = 0; n < 7; n++){ const s = n / 7; k.ekle(sil(.02, .035, .34, 5), kil, {x: .16 + s * .85, y: .24 + s * .1, z: 1.35 + s * 1 - s * s * .3, rx: 1.15, rz: -.7, ayna: 1}).ekle(sil(.01, .02, .4 * (1 - s * .6), 4), kil, {x: .22 + s * .95, y: .26, z: 1.3 + s * .95, rx: .5, rz: -1.5, ayna: 1}); }
    if(tur === 'kabuk') k.ekle(govde([[-2.1, .12, .1], [-1.6, .62, .5, .1], [-.5, .86, .72, .14], [.5, .74, .6, .12], [1, .2, .2, .1]]), hex('#8a4a22'), {x: .42, rz: -.28, ayna: 1}).ekle(new T.ConeGeometry(.2, 1.5, 12), hex('#c98f3c'), {z: 1.8, y: .22, rx: 1.3});
    if(tur === 'mizrak') k.ekle(new T.ConeGeometry(.13, 2.2, 10), hex('#9fb8cc'), {z: 2.3, rx: Math.PI / 2});
    if(tur === 'isikyiyen'){ for(let n = 0; n < 5; n++) k.ekle(new T.ConeGeometry(.1, 1 - n * .1, 8), hex('#6b2a1c'), {x: .3 + n * .05, y: .42, z: .5 - n * .5, rx: -.5, rz: -.4, ayna: 1}); for(let n = 0; n < 6; n++) i.ekle(tor(.3 - n * .02, .035, 24), goz.clone().multiplyScalar(.6), {z: -.3 - n * .27, y: .04}); i.ekle(new T.SphereGeometry(.09, 8, 8), goz, {x: .12, y: .32, z: 1.3, ayna: 1}); }
    const mk = new T.MeshStandardMaterial({map: d, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: tur === 'isikyiyen' ? 2.6 : 1.9, side: T.DoubleSide, roughness: .62, metalness: .15, bumpMap: d, bumpScale: .03, envMapIntensity: .8});
    const ms = new T.MeshStandardMaterial({vertexColors: true, roughness: .8, metalness: tur === 'kabuk' ? .6 : .12, bumpMap: kap.kab, bumpScale: .02, envMapIntensity: tur === 'kabuk' ? 1.6 : .9});
    const on = kanatGeo(t.don, t.gen, t.boy), arka = kanatGeo(s => { const [a, b] = t.don(s); return [a * .5 - .35, b * .85 - .55]; }, t.gen * .72, t.boy);
    return guveOnb[tur] = {t, g: k.geo(), i: i.geo(), mk, ms, on, arka, sol: [on.clone().scale(-1, 1, 1), arka.clone().scale(-1, 1, 1)]};
  }
  function guve(tur){
    const h = guveHazirla(tur), g = new T.Group(), ic = new T.Group(), k = []; let mk = h.mk, ms = h.ms, saydam = null;
    if(tur === 'ortu'){ mk = mk.clone(); ms = ms.clone(); mk.transparent = ms.transparent = true; saydam = [mk, ms]; }
    ic.add(new T.Mesh(h.g, ms), new T.Mesh(h.i, mIsik));
    for(const s of [1, -1]){ const w = new T.Group(), a = new T.Mesh(s > 0 ? h.on : h.sol[0], mk), b = new T.Mesh(s > 0 ? h.arka : h.sol[1], mk); b.position.y = -.08; w.add(a, b); w.position.set(.28 * s, .22, .2); ic.add(w); k.push(w); }
    g.add(ic); g.scale.setScalar(h.t.olcek); g.userData = {ic, kanat: k, hiz: h.t.hiz, faz: Math.random() * 9, saydam, olcek: h.t.olcek}; return g;
  }
  function kanatCirp(g, t){ const u = g.userData, f = t * u.hiz + u.faz, a = Math.sin(f) * .55 + .12; u.kanat[0].rotation.z = a; u.kanat[1].rotation.z = -a; u.kanat[0].rotation.y = Math.cos(f) * .1; u.kanat[1].rotation.y = -Math.cos(f) * .1; u.ic.position.y = -Math.sin(f) * .16; }
  // koza: ipek sarılı dev yuva
  function koza(){
    const k = new Kur(.12), i = new Kur(), ip = hex('#8d7f72'), kes = [];
    for(let n = 0; n <= 40; n++){ const s = n / 40, r = Math.sin(s * Math.PI) ** .62 * 7.4; kes.push([0, r, 0, s]); }
    const N = 64, hal = kes.map(([, r, , s]) => Array.from({length: N}, (_, j) => { const a = -j / N * Math.PI * 2, b = 1 + .1 * Math.sin(a * 7 + s * 34) + .16 * gurJ(Math.cos(a) * 3 + 5, s * 8, Math.sin(a) * 3 + 5); return [Math.cos(a) * r * b, (s - .5) * 13, Math.sin(a) * r * b]; }));
    k.ekle(ag(hal), ip);
    for(let n = 0; n < 11; n++){ const a = n / 11 * Math.PI * 2; tohum = 40 + n; k.ekle(new T.TubeGeometry(new T.CatmullRomCurve3([0, 1, 2, 3, 4].map(q => new V3(Math.cos(a + q * .12 * (n % 2 ? 1 : -1)) * (6 + q * 3.4), -1 + Math.sin(q * 1.4 + n) * 1.6, Math.sin(a + q * .12 * (n % 2 ? 1 : -1)) * (6 + q * 3.4)))), 26, .42 - .02 * (n % 4), 7), ip); }
    for(let n = 0; n < 22; n++){ const a = n * 2.4, y = -3 + (n * 1.7) % 8; i.ekle(new T.SphereGeometry(.35 + (n % 4) * .14, 12, 10), C(5, .9, .3), {x: Math.cos(a) * Math.sqrt(Math.max(0, 1 - (y / 6.6) ** 2)) * 7.9, y, z: Math.sin(a) * Math.sqrt(Math.max(0, 1 - (y / 6.6) ** 2)) * 7.9}); }
    const g = new T.Group(), ic = new T.Group(), m = new T.MeshStandardMaterial({vertexColors: true, map: tKaya, bumpMap: tKaya, bumpScale: .3, roughness: .7, metalness: .05, emissive: 0x30060a, emissiveIntensity: 1}); ic.add(new T.Mesh(k.geo(), m), new T.Mesh(i.geo(), mIsik.clone())); g.add(ic); g.userData = {ic, kozaM: ic.children[1].material, olcek: 1}; return g;
  }

  /* ---------- fener ---------- */
  let fener, huzmeM;
  function fenerKur(){
    const k = new Kur(.09), i = new Kur(); const TAS = hex('#d8cfbe');
    k.ekle(sil(9, 8, 1.4, 12), TAS, {y: -3}).ekle(sil(10.4, 10.4, .4, 12), KOYU, {y: -2.6}).ekle(tor(11.6, .3, 72), PIRINC, {y: -2.6, rx: Math.PI / 2});
    for(let n = 0; n < 6; n++){ const a = n / 6 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); k.ekle(kutu(1.5, .7, 8), TAS, {x: x * 13, y: -2.8, z: z * 13, ry: -a + Math.PI / 2}).ekle(kutu(2.6, 1.1, 2.4), KOYU, {x: x * 17, y: -2.8, z: z * 17, ry: -a + Math.PI / 2}).ekle(kutu(2, .5, 2), KIREMIT, {x: x * 17, y: -2.1, z: z * 17, ry: -a + Math.PI / 2}); i.ekle(kutu(.18, .12, 6), KEH, {x: x * 13, y: -2.38, z: z * 13, ry: -a + Math.PI / 2}).ekle(new T.SphereGeometry(.22, 10, 8), TURK, {x: x * 18.2, y: -1.9, z: z * 18.2}); }
    for(let n = 0; n < 6; n++) k.ekle(sil(3.6 - n * .28, 3.88 - n * .28, 1.62, 28), n % 2 ? KIREMIT : KEMIK, {y: -1.7 + n * 1.6});
    k.ekle(sil(3.6, 3, .5, 28), KOYU, {y: 7.5}).ekle(tor(3.4, .12, 48), PIRINC, {y: 8.1, rx: Math.PI / 2}).ekle(new T.ConeGeometry(2.6, 1.7, 28), KIREMIT, {y: 12.2}).ekle(new T.SphereGeometry(.4, 12, 10), PIRINC, {y: 13.2});
    for(let n = 0; n < 8; n++){ const a = n / 8 * Math.PI * 2; k.ekle(sil(.09, .09, 3.4, 6), PIRINC, {x: Math.cos(a) * 2.1, y: 9.6, z: Math.sin(a) * 2.1}); }
    i.ekle(new T.SphereGeometry(1.25, 24, 18), C(9, 5.4, 2.2), {y: 9.6});
    fener = new T.Group(); fener.add(new T.Mesh(k.geo(), mGovde), new T.Mesh(i.geo(), mIsik));
    const hal = [1, 2].map(n => { const m = new T.Mesh(new Kur().ekle(tor(14 + n * 5.5, .16, 120), PIRINC).ekle(tor(14 + n * 5.5, .42, 8, .5), KOYU).ekle(tor(14 + n * 5.5, .42, 8, .5), KOYU, {rz: Math.PI}).geo(), mGovde); m.position.y = -3; fener.add(m); return m; });
    huzmeM = new T.ShaderMaterial({transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {N3, z: zaman, g: {value: 1}, renk: {value: C(1, .62, .24)}}, vertexShader: 'varying vec2 p; varying float y; void main(){ p=position.xz; y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `#define OKT 2\n${GURULTU} varying vec2 p; varying float y; uniform float z,g; uniform vec3 renk; void main(){ float r=length(p), a=abs(atan(p.x,abs(p.y))); float w=exp(-a*a*95.)+.35*exp(-a*a*900.); float f=exp(-r*.018)*smoothstep(1.,7.,r)*smoothstep(96.,60.,r); float n=.45+.9*fbm(vec3(p*.07,z*.12)); gl_FragColor=vec4(renk*w*f*n*g*2.1,1.); }`});
    const huz = new T.Group(); for(let n = 0; n < 1; n++){ const pg = new T.PlaneGeometry(90, 192); pg.rotateX(-Math.PI / 2); const m = new T.Mesh(pg, huzmeM); m.position.y = 1; m.renderOrder = 5; huz.add(m); } fener.add(huz);
    fener.userData = {hal, huz}; sahne.add(fener); return fener;
  }
  function fenerOyna(a, dt, guc, mavi){ const u = fener.userData; u.huz.rotation.y = a; u.hal[0].rotation.set(Math.PI / 2 + Math.sin(zaman.value * .3) * .12, Math.cos(zaman.value * .23) * .1, zaman.value * .1); u.hal[1].rotation.set(Math.PI / 2 + Math.cos(zaman.value * .2) * .16, Math.sin(zaman.value * .27) * .12, -zaman.value * .07);
    huzmeM.uniforms.g.value += (guc - huzmeM.uniforms.g.value) * Math.min(1, dt * 2); fenerI.intensity = 2 + guc * 3; }

  /* ---------- gökyüzü ve bölge ---------- */
  let gok, gokM, bolge, gokKup, pmrem, cevre;
  const tamSahne = new T.Scene(), kure = new T.SphereGeometry(1, 64, 40);
  const bulutsuM = new T.ShaderMaterial({side: T.BackSide, depthTest: false, uniforms: {N3, a: {value: C(1, 1, 1)}, b: {value: C(1, 1, 1)}, c: {value: C(1, 1, 1)}, t: {value: 1}, gun: gunes}, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `#define OKT 7\n${GURULTU}
    varying vec3 d; uniform vec3 a,b,c,gun; uniform float t;
    void main(){ vec3 p=normalize(d)*1.9+t; vec3 w=vec3(fbm(p+3.1),fbm(p+7.7),fbm(p+13.3)); vec3 q=p+(w-.5)*2.6; float n=fbm(q*1.3), r=sirt(q*1.1+4.), k=fbm(q*2.6+9.);
      float yog=smoothstep(.38,.78,n); vec3 s=a*.05;
      s+=mix(a,b,smoothstep(.3,.65,w.x))*yog*yog*1.1; s+=b*pow(r,3.2)*yog*1.7; s+=c*pow(smoothstep(.5,.86,fbm(q*1.8+21.)),2.)*2.2*yog;
      s+=c*pow(r,9.)*3.*smoothstep(.45,.7,n);
      s*=mix(.12,1.,smoothstep(.62,.36,k*smoothstep(.2,.7,w.z)*1.45));                       // karanlık toz şeritleri
      float g=max(0.,dot(normalize(d),gun)); s+=mix(c,vec3(1.),.4)*(pow(g,900.)*30.+pow(g,24.)*.35);
      gl_FragColor=vec4(s,1.); }`});
  const YILDIZV = 'attribute float s; attribute vec3 color; varying vec3 c; uniform float z,k; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); c=color*(.75+.25*sin(z*(1.+s)+position.x*9.)); gl_Position=projectionMatrix*m; gl_PointSize=max(1.4,s*k*300./-m.z); }';
  const YILDIZF = 'varying vec3 c; void main(){ vec2 p=gl_PointCoord-.5; float r=length(p); float h=exp(-r*r*60.)+exp(-abs(p.x)*40.)*exp(-abs(p.y)*9.)*.25+exp(-abs(p.y)*40.)*exp(-abs(p.x)*9.)*.25; gl_FragColor=vec4(c*h*smoothstep(.5,.3,r),1.); }';
  function yildiz(n, alan, y0, y1, buy, par){ const p = [], s = [], c = []; for(let i = 0; i < n; i++){ p.push((Math.random() - .5) * alan, y0 + Math.random() * (y1 - y0), (Math.random() - .5) * alan); const b = Math.random() ** 5; s.push(.5 + b * buy); const r = Math.random(), l = (.35 + b * 3) * par; c.push(...(r < .25 ? [l, l * .72, l * .5] : r < .5 ? [l * .6, l * .8, l] : [l, l * .96, l * .9])); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 1)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const m = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {z: zaman, k: {value: 5}}, vertexShader: YILDIZV, fragmentShader: YILDIZF})); m.frustumCulled = false; return m; }
  function pisir(w, h, frag, un){ const r = new T.WebGLRenderTarget(w, h, {generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false}); r.texture.wrapS = T.RepeatWrapping; r.texture.anisotropy = 8; const m = new T.ShaderMaterial({depthTest: false, vertexShader: TAMV, uniforms: {N3, ...un}, fragmentShader: `#define OKT 7\n${GURULTU}\nvarying vec2 u; ${frag}`}); gecis(m, r); m.dispose(); return r; }
  const KONUM = 'vec3 nok(){ float b=u.x*6.28318, e=(u.y-.5)*3.14159; return vec3(cos(e)*cos(b),sin(e),cos(e)*sin(b)); }';
  const GEZEGEN = {
    mercan: `uniform vec3 a,b,c; ${KONUM} void main(){ vec3 p=nok()*2.2+5.; float n=fbm(p+fbm(p*1.6)*1.3), k=smoothstep(.47,.53,n); vec3 s=mix(a*(.35+.9*n),mix(b,c,smoothstep(.5,.72,n+.2*(gur(p*9.)-.5))),k); s*=.75+.5*gur(p*22.); float bl=smoothstep(.5,.78,fbm(p*1.9+vec3(0.,40.,0.)+fbm(p*4.)*.8)); s=mix(s,vec3(.8,.8,.78),bl*.62); gl_FragColor=vec4(sqrt(s),k*(1.-bl)); }`,
    buz: `uniform vec3 a,b,c; ${KONUM} void main(){ vec3 p=nok(); float w=fbm(p*3.+7.)*.5; float y=p.y*7.+w*3.+fbm(vec3(p.x*2.,p.y*16.,p.z*2.))*1.6; float s1=.5+.5*sin(y), s2=.5+.5*sin(y*2.7+1.3); vec3 s=mix(a,b,s1); s=mix(s,c,s2*s2*.6); float g=smoothstep(.1,.0,length((p-normalize(vec3(.75,-.35,.6)))*vec3(1.,2.1,1.))-.17); s=mix(s,c*1.15,g*.8); s*=.82+.36*fbm(vec3(p.xz*5.,p.y*30.)); gl_FragColor=vec4(sqrt(s),0.); }`,
    kor: `uniform vec3 a,b,c; ${KONUM} void main(){ vec3 p=nok()*2.4+3.; vec3 q=p+fbm(p*2.)*.7; float r=sirt(q*1.25), n=fbm(p*4.); vec3 s=a*(.25+n*.9); float l=smoothstep(.66,.86,r)*smoothstep(.3,.6,fbm(p*.9+9.)+.12); s=mix(s,b,l*.7); gl_FragColor=vec4(sqrt(s),l); }`};
  const gezM = (doku, tur, atm) => new T.ShaderMaterial({uniforms: {d: {value: doku}, gun: gunes, atm: {value: atm}, z: zaman, tur: {value: tur}}, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 u; varying vec3 n,v; uniform sampler2D d; uniform vec3 gun,atm; uniform float z,tur; void main(){ vec4 t=texture2D(d,u); vec3 s=t.rgb*t.rgb; vec3 N=normalize(n), V=normalize(v); vec2 e=vec2(1./1024.,0.); float b=texture2D(d,u+e).g-texture2D(d,u-e).g; float l=dot(N,gun)+b*1.6*(1.-step(1.5,tur)*step(tur,2.5)); float g=smoothstep(-.12,.75,l);
      vec3 c=s*(g*.62+.006); if(tur<1.5) c+=pow(max(0.,dot(reflect(-gun,N),V)),26.)*(1.-t.a)*.22*g; if(tur>2.5) c+=vec3(3.2,.62,.09)*t.a*(1.+.35*sin(z*.8+u.x*60.)); float f=pow(1.-max(0.,dot(N,V)),2.6); c+=atm*f*(smoothstep(-.35,.5,l)*.6+.02); gl_FragColor=vec4(c*.55,1.); }`});
  const haleM = (atm, g) => new T.ShaderMaterial({side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {gun: gunes, atm: {value: atm}, g: {value: g}}, vertexShader: 'varying vec3 n,v; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 n,v; uniform vec3 gun,atm; uniform float g; void main(){ float f=max(0.,-dot(normalize(n),normalize(v))); gl_FragColor=vec4(atm*.5*pow(f*1.7,4.)*(smoothstep(-.4,.6,dot(normalize(n),gun))+g),1.); }'});
  function kaya(t, n){ const g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, v = new V3(), kr = Array.from({length: 9}, (_, i) => new V3(kar(i, t, 1) - .5, kar(i, t, 2) - .5, kar(i, t, 3) - .5).normalize()), an = [];
    for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).normalize(); an.push(v.toArray().map(q => Math.round(q * 999)).join()); const o = t * 13.7; let r = .45 + .75 * gurJ(v.x * 1.1 + o, v.y * 1.1 + 9, v.z * 1.1 + 4) + .22 * Math.abs(gurJ(v.x * 2.9 + o, v.y * 2.9, v.z * 2.9) * 2 - 1) + .1 * gurJ(v.x * 7 + o, v.y * 7, v.z * 7); kr.forEach((k, m) => { const d = v.distanceTo(k) / (.18 + .07 * (m % 4)); if(d < 1.3) r += d < 1 ? (d * d - 1) * .13 + .03 : (1.3 - d) * .1; }); p.setXYZ(i, v.x * r * 1.25, v.y * r * .8, v.z * r); }
    g.computeVertexNormals(); const N = g.attributes.normal, top = {}; an.forEach((a, i) => { (top[a] = top[a] || new V3()).add(v.fromBufferAttribute(N, i)); }); an.forEach((a, i) => { v.copy(top[a]).normalize(); N.setXYZ(i, v.x, v.y, v.z); }); return g; }
  let kayaG; const dondurulen = [];
  const BOLGE = [
    {gok: ['#0e6f7c', '#e0684f', '#ffd9a0'], t: 3.2, gun: ['#ffe2bd', 2.5, [.55, .5, .45]], dolgu: ['#3fb8c9', 1.1], gez: 'mercan', gr: ['#0a4a5c', '#b9603f', '#e2b27a'], atm: C(.35, .95, 1.15), yer: [-46, -92, -52], r: 52, kaya: '#6f6660', golge: C(.82, 1.02, 1.1)},
    {gok: ['#1f3f86', '#7fb7d9', '#f4f1ff'], t: 11.6, gun: ['#dcecff', 2.5, [-.6, .45, .4]], dolgu: ['#ffb27a', .8], gez: 'buz', gr: ['#5f86ad', '#cfdfea', '#e6b98f'], atm: C(.55, .85, 1.3), yer: [58, -104, -40], r: 56, kaya: '#75808f', golge: C(.86, .97, 1.14), halka: 1},
    {gok: ['#4c0f1c', '#d8481c', '#ffc35c'], t: 23.9, gun: ['#ffbf8c', 2.6, [.35, .4, -.7]], dolgu: ['#8a3cc0', 1.2], gez: 'kor', gr: ['#33221f', '#ff5a1c', '#ffb050'], atm: C(1.5, .42, .12), yer: [-38, -98, 30], r: 58, kaya: '#5a423c', golge: C(1.12, .93, .95)}];
  function bolgeKur(no, ek = {}){
    const B = {...BOLGE[no], ...ek}, mob = dokunmatik || kalite === 0; dondurulen.length = 0;
    if(bolge){ sahne.remove(bolge); bolge.traverse(o => { if(o.geometry && !kayaG.includes(o.geometry) && o.geometry !== kure) o.geometry.dispose(); if(o.material && o.material !== mKaya) o.material.dispose(); }); (bolge.userData.rt || []).forEach(r => r.dispose()); }
    gunes.value.set(...B.gun[2]).normalize(); gunesI.color.copy(hex(B.gun[0])); gunesI.intensity = B.gun[1]; gunesI.position.copy(gunes.value).multiplyScalar(100);
    dolguI.color.copy(hex(B.dolgu[0])); dolguI.intensity = B.dolgu[1]; dolguI.position.set(-gunes.value.x, .25, -gunes.value.z).multiplyScalar(100); yariI.color.copy(hex(B.gok[2])); yariI.groundColor.copy(hex(B.gok[0])); yariI.intensity = .45;
    // bulutsu bir kez küp haritaya çizilir; hem arka plan hem metal yansıması olur
    if(gokKup) gokKup.dispose(); gokKup = new T.WebGLCubeRenderTarget(mob ? 512 : 1024, {type: hdr ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, generateMipmaps: false, minFilter: T.LinearFilter});
    ['a', 'b', 'c'].forEach((h, i) => bulutsuM.uniforms[h].value.copy(hex(B.gok[i]))); bulutsuM.uniforms.t.value = B.t;
    const ks = new T.Scene(), km = new T.Mesh(kure, bulutsuM); km.scale.setScalar(50); ks.add(km); new T.CubeCamera(.1, 100, gokKup).update(rend, ks);
    pmrem = pmrem || new T.PMREMGenerator(rend); const eski = cevre; cevre = pmrem.fromCubemap(gokKup.texture); sahne.environment = cevre.texture; if(eski) eski.dispose();
    if(!gok){ gokM = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: false, uniforms: {isik: {value: 1}, k: {value: null}, kay: {value: new V3()}}, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; uniform samplerCube k; uniform vec3 kay; uniform float isik; void main(){ vec3 q=normalize(d); q+=cross(kay,q); vec3 c=textureCube(k,q).rgb; gl_FragColor=vec4(c*isik,1.); }'}); gok = new T.Mesh(kure, gokM); gok.scale.setScalar(900); gok.renderOrder = -10; gok.frustumCulled = false; sahne.add(gok); }
    gokM.uniforms.k.value = gokKup.texture; mSon.uniforms.golge.value.copy(B.golge);
    bolge = new T.Group(); bolge.add(yildiz(mob ? 1400 : 3200, 900, -330, -120, 2.6, 1), yildiz(mob ? 260 : 600, 460, -60, -12, .8, .45));
    const un = {a: {value: hex(B.gr[0])}, b: {value: hex(B.gr[1])}, c: {value: hex(B.gr[2])}}, rt = pisir(mob ? 1024 : 2048, mob ? 512 : 1024, GEZEGEN[B.gez], un);
    const gz = new T.Mesh(kure, gezM(rt.texture, no + 1, B.atm)); gz.position.set(...B.yer); gz.scale.setScalar(B.r); gz.rotation.set(.35, 0, .25); const hl = new T.Mesh(kure, haleM(B.atm, no === 2 ? .5 : .03)); hl.position.copy(gz.position); hl.scale.setScalar(B.r * 1.13); bolge.add(hl, gz); dondurulen.push([gz, .012]);
    if(B.halka){ const hg = new T.RingGeometry(1.35, 2.35, 160, 1), hm = new T.ShaderMaterial({side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: {N3, gun: gunes, m: {value: gz.position}, R: {value: B.r}}, vertexShader: 'varying vec3 p,w; void main(){ p=position; vec4 q=modelMatrix*vec4(position,1.); w=mat3(modelMatrix)*position; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `#define OKT 4\n${GURULTU} varying vec3 p,w; uniform vec3 gun,m; uniform float R; void main(){ float r=length(p.xy); float b=fbm(vec3(r*22.,0.,0.))*.8+fbm(vec3(r*90.,3.,1.))*.5; float a=smoothstep(1.35,1.42,r)*smoothstep(2.35,2.2,r)*smoothstep(.35,.8,b); a*=1.-smoothstep(.02,.0,abs(r-1.92)-.02)*.9; vec3 o=w; float t=dot(o,gun); float g=t<0.?smoothstep(R*.94,R*1.04,length(o-gun*t)):1.; gl_FragColor=vec4(mix(vec3(.75,.62,.5),vec3(.8,.9,1.),b)*(.02+g*.2),a*.8); }`}); const h = new T.Mesh(hg, hm); h.position.copy(gz.position); h.rotation.set(1.15, .35, 0); h.scale.setScalar(B.r); bolge.add(h); }
    // kayalar: aşağıda süs, oyun düzleminde engel
    kayaG = kayaG || [0, 1, 2, 3].flatMap(t => [kaya(t, 9), kaya(t, 16)]); mKaya.color.copy(hex(B.kaya)); const engel = []; tohum = 91 + Math.round(B.t * 37); const mt = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), kr = new T.Color();
    kayaG.forEach((g, i) => { const duz = 0, n = i % 2 ? (mob ? 5 : 9) : mob ? 14 : 24, im = new T.InstancedMesh(g, mKaya, n); for(let j = 0; j < n; j++){ const a = duz ? (i * 1.5 + j * 4) / 12 * 6.283 + rs() * .4 : rs() * 6.283, d = duz ? 46 + rs() * 76 : 14 + rs() * 170, s = duz ? 3 + rs() * 2.6 : .5 + rs() ** 3 * 6, x = Math.cos(a) * d, z = Math.sin(a) * d, y = -34 - s * 2 - rs() * 70, k = .42 * Math.exp((y + 26) * .016); e.set(rs() * 6, rs() * 6, rs() * 6); im.setMatrixAt(j, mt.compose(new V3(x, y, z), q.setFromEuler(e), new V3(s, s, s))); im.setColorAt(j, kr.setRGB(k, k, k)); if(duz) engel.push({x, z, r: s * .95}); } im.frustumCulled = false; bolge.add(im); });
    bolge.userData.rt = [rt]; sahne.add(bolge); return {engel, yaricap: 140};
  }

  /* ---------- efekt levhaları ---------- */
  // tür: 0 ateş topu, 1 yer halkası, 2 parıltı, 3 uyarı çizgisi, 4 kalkan, 5 cevher kristali parıltısı
  const EN = 260, ef = []; let efM, efA, efB, efC;
  function efektKur(){
    const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(2, 2); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv);
    const at = n => { const a = new T.InstancedBufferAttribute(new Float32Array(EN * n), n); a.setUsage(T.DynamicDrawUsage); return a; }; g.setAttribute('A', efA = at(4)); g.setAttribute('B', efB = at(4)); g.setAttribute('D', efC = at(4));
    efM = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: {N3, z: zaman}, vertexShader: `
      attribute vec4 A,B,D; varying vec2 u; varying vec4 b,d; void main(){ u=uv*2.-1.; b=B; d=D; vec3 w=A.xyz; float t=D.w;
        if(t>.5&&t<1.5){ w.xz+=position.xy*A.w; } else if(t>2.5&&t<3.5){ float c=cos(D.y),s=sin(D.y); vec2 q=vec2(position.x*D.z,(position.y*.5+.5)*A.w); w.xz+=vec2(c*q.x+s*q.y,-s*q.x+c*q.y); }
        else { vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); w+=(x*position.x+y*position.y)*A.w; }
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `#define OKT 4\n${GURULTU}
      varying vec2 u; varying vec4 b,d; uniform float z; void main(){ float t=d.w, k=d.x, r=length(u); vec3 c=vec3(0.);
        if(t<.5){ if(r>1.) discard; float y=sqrt(max(0.,1.-r*r)); float n=fbm(vec3(u*2.1,y*1.8)+vec3(d.y*17.,d.y*5.,k*1.8)); float m=smoothstep(k*1.05-.1,k*1.05+.3,n*1.35*(1.-r*.45)); float s=n*1.7*(1.-k)*(1.-r*.35); vec3 a=mix(vec3(1.6,.14,.02),vec3(5.,1.5,.25),smoothstep(.2,.6,s)); a=mix(a,vec3(9.,6.5,4.),smoothstep(.62,1.05,s)); c=a*m*smoothstep(1.,.7,r)*pow(1.-k,.8)*mix(vec3(1.),b.rgb,b.a); }
        else if(t<1.5){ float w=exp(-pow((r-.86)*16.,2.))+exp(-pow((r-.86)*5.,2.))*.25*step(r,.95); c=b.rgb*w*b.a*(1.-k)*(1.-k)*step(r,1.); }
        else if(t<2.5){ float h=exp(-r*r*9.)+.5*exp(-r*r*60.); c=b.rgb*h*b.a*smoothstep(1.,.6,r); }
        else if(t<3.5){ float w=exp(-u.x*u.x*7.); c=b.rgb*w*b.a*(.6+.4*sin(u.y*40.-z*30.)); }
        else { if(r>1.) discard; vec2 h=u*5.5; h.x*=1.1547; h.y+=mod(floor(h.x),2.)*.5; vec2 f=abs(fract(h)-.5); float e=smoothstep(.36,.5,max(f.x*1.5+f.y,f.y*2.)*.5+.02); float y=pow(r,5.); vec2 v=vec2(sin(d.y),cos(d.y)); float i=smoothstep(-.3,1.,dot(normalize(u+.0001),v)); c=b.rgb*(y*.9+e*.5*(.2+r))*b.a*(.25+i)*(1.-k)*smoothstep(1.,.95,r); }
        gl_FragColor=vec4(c,1.); }`})); efM.frustumCulled = false; efM.renderOrder = 6; sahne.add(efM);
  }
  const efYaz = (i, e) => { efA.setXYZW(i, e.x, e.y, e.z, e.s); efB.setXYZW(i, e.r, e.g, e.b, e.a); efC.setXYZW(i, e.k, e.p, e.w || 0, e.t); };
  const efKalici = [], anlik = [];
  const efekt = (t, x, y, z, s, renk, a, omur, ek = {}) => { if(efKalici.length < EN - 70) efKalici.push({t, x, y, z, s0: s, s, r: renk.r, g: renk.g, b: renk.b, a, a0: a, om: omur, ya: 0, k: 0, p: Math.random(), buyu: 0, ...ek}); };
  const parilti = (x, y, z, s, renk, a) => anlik.push({t: 2, x, y, z, s, r: renk.r, g: renk.g, b: renk.b, a, k: 0, p: 0});
  const cizgi = (x, z, aci, boy, en, renk, a) => anlik.push({t: 3, x, y: .3, z, s: boy, r: renk.r, g: renk.g, b: renk.b, a, k: 0, p: aci, w: en});
  function efektYurut(dt){ for(let i = efKalici.length - 1; i >= 0; i--){ const e = efKalici[i]; e.ya += dt; e.k = e.ya / e.om; if(e.k >= 1){ efKalici[i] = efKalici[efKalici.length - 1]; efKalici.pop(); continue; } e.s = e.s0 * (1 + e.buyu * (1 - (1 - e.k) ** 3)); if(e.t === 2) e.a = e.a0 * (1 - e.k) ** 2; if(e.bag){ e.x = e.bag.x; e.z = e.bag.z; } } }
  function efektYaz(){ let n = 0; for(const L of [efKalici, anlik]) for(const e of L) if(n < EN) efYaz(n++, e); efM.geometry.instanceCount = n; efA.needsUpdate = efB.needsUpdate = efC.needsUpdate = true; anlik.length = 0; }

  /* ---------- parçacıklar (hareketi ekran kartı hesaplar) ---------- */
  const PN = 5000; let pG, pP, pV, pC, pL, pi = 0, pAz = PN, pCok = -1;
  function parcacikKur(){ pG = new T.BufferGeometry(); const a = n => { const b = new T.BufferAttribute(new Float32Array(PN * n), n); b.setUsage(T.DynamicDrawUsage); return b; }; pG.setAttribute('position', pP = a(3)); pG.setAttribute('v', pV = a(3)); pG.setAttribute('c', pC = a(3)); pG.setAttribute('l', pL = a(4)); pL.array.fill(-99);
    const m = new T.Points(pG, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {z: zaman, k: {value: 1}}, vertexShader: `attribute vec3 v,c; attribute vec4 l; varying vec3 r; uniform float z,k; void main(){ float t=z-l.x, y=t/l.y; if(y<0.||y>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; } vec3 p=position+v*(1.-exp(-l.w*t))/l.w; vec4 m=viewMatrix*vec4(p,1.); r=c*pow(1.-y,1.5); gl_Position=projectionMatrix*m; gl_PointSize=l.z*k*(1.-y*.6)/-m.z; }`, fragmentShader: 'varying vec3 r; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(r*(exp(-d*d*28.)+exp(-d*d*160.)*1.5)*smoothstep(.5,.35,d),1.); }'})); m.frustumCulled = false; m.renderOrder = 7; sahne.add(m); parcacikKur.m = m; }
  function parca(x, y, z, vx, vy, vz, renk, par, boy, omur, sur = 2){ const i = pi; pi = (pi + 1) % PN; pP.setXYZ(i, x, y, z); pV.setXYZ(i, vx, vy, vz); pC.setXYZ(i, renk.r * par, renk.g * par, renk.b * par); pL.setXYZW(i, zaman.value, omur, boy, sur); pAz = Math.min(pAz, i); pCok = Math.max(pCok, i); }
  function parcacikYaz(){ parcacikKur.m.material.uniforms.k.value = yuksek * oran * 1.3; if(pCok >= pAz) for(const a of [pP, pV, pC, pL]){ a.updateRange.offset = pAz * a.itemSize; a.updateRange.count = (pCok - pAz + 1) * a.itemSize; a.needsUpdate = true; } pAz = PN; pCok = -1; }

  /* ---------- mermiler ---------- */
  const MN = 520; let mrM, mrA, mrB; const mermiCiz = [];
  function mermiKur(){ const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(2, 2); g.index = p.index; g.setAttribute('position', p.attributes.position); const at = () => { const a = new T.InstancedBufferAttribute(new Float32Array(MN * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; }; g.setAttribute('A', mrA = at()); g.setAttribute('B', mrB = at());
    mrM = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'attribute vec4 A,B; varying vec2 u; varying vec3 c; varying float o; void main(){ u=position.xy; c=B.rgb; float w=B.w<0.?-B.w*1.45:.42; o=B.w<0.?1.:B.w/w; vec2 q=vec2(u.x*w,u.y*(B.w<0.?w:B.w)); float k=cos(A.z),s=sin(A.z); vec3 p=vec3(A.x+k*q.x+s*q.y,.35,A.y-s*q.x+k*q.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'varying vec2 u; varying vec3 c; varying float o; void main(){ vec2 p=vec2(u.x,max(0.,abs(u.y)*o-(o-1.))); float r=length(p); float kuy=o>1.5?smoothstep(-1.,.7,u.y):1.; float h=exp(-r*r*5.)*smoothstep(1.,.6,r); vec3 ok=c*h*1.6+vec3(5.)*exp(-r*r*26.), top=c*(h*.5+3.6*exp(-pow((r-.46)*9.,2.))+2.6*exp(-r*r*40.)); gl_FragColor=vec4((o>1.01?ok:top)*kuy,1.); }'})); mrM.frustumCulled = false; mrM.renderOrder = 8; sahne.add(mrM); }
  function mermiYaz(){ const n = Math.min(MN, mermiCiz.length); for(let i = 0; i < n; i++){ const m = mermiCiz[i]; mrA.setXYZW(i, m.x, m.z, m.a, 0); mrB.setXYZW(i, m.r.r, m.r.g, m.r.b, m.boy); } mrM.geometry.instanceCount = n; mrA.needsUpdate = mrB.needsUpdate = true; mermiCiz.length = 0; }

  /* ---------- enkaz ve kristaller ---------- */
  const DN = 150; let dM, krM; const moloz = [], kristal = [], _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new V3(), _p = new V3(), _c = new T.Color();
  function molozKur(){ const g = new T.TetrahedronGeometry(.5, 1); g.scale(1, .45, 1.5); dM = new T.InstancedMesh(g, new T.MeshStandardMaterial({color: 0xffffff, roughness: .5, metalness: .6}), DN); dM.frustumCulled = false; dM.count = 0; for(let i = 0; i < DN; i++) dM.setColorAt(i, _c); sahne.add(dM);
    const k = new T.OctahedronGeometry(.8, 0); k.scale(.62, 1.5, .62); krM = new T.InstancedMesh(k, new T.MeshStandardMaterial({color: 0x9ff2e2, emissive: 0x27c9a8, emissiveIntensity: 1.6, roughness: .08, metalness: .1, flatShading: true, envMapIntensity: 3}), 40); krM.frustumCulled = false; krM.count = 0; sahne.add(krM); }
  function molozEkle(x, z, n, renk, h){ for(let i = 0; i < n && moloz.length < DN; i++){ const a = Math.random() * 6.283, v = h * (.3 + Math.random()); moloz.push({x, y: 0, z, vx: Math.cos(a) * v, vy: (Math.random() - .6) * h * .6, vz: Math.sin(a) * v, rx: Math.random() * 6, ry: Math.random() * 6, w: (Math.random() - .5) * 14, s: .3 + Math.random() * .9, om: 1.2 + Math.random() * 1.6, t: 0, renk}); } }
  function molozYaz(dt){ for(let i = moloz.length - 1; i >= 0; i--){ const m = moloz[i]; m.t += dt; if(m.t > m.om){ moloz[i] = moloz[moloz.length - 1]; moloz.pop(); } }
    moloz.forEach((m, i) => { m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.rx += m.w * dt; const s = m.s * Math.min(1, (m.om - m.t) * 2); dM.setMatrixAt(i, _m.compose(_p.set(m.x, m.y, m.z), _q.setFromEuler(_e.set(m.rx, m.ry + m.rx * .6, 0)), _s.setScalar(s))); dM.setColorAt(i, m.renk); }); dM.count = moloz.length; dM.instanceMatrix.needsUpdate = true; dM.instanceColor.needsUpdate = true;
    const n = Math.min(40, kristal.length); for(let i = 0; i < n; i++){ const k = kristal[i]; krM.setMatrixAt(i, _m.compose(_p.set(k.x, .4 + Math.sin(zaman.value * 1.6 + k.x) * .4, k.z), _q.setFromEuler(_e.set(.3, zaman.value + k.z, .2)), _s.setScalar(k.s || 1))); } krM.count = n; krM.instanceMatrix.needsUpdate = true; kristal.length = 0;
    for(const [o, h] of dondurulen) o.rotation.y += h * dt; }

  /* ---------- motor izi ---------- */
  const mIz = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {}, vertexShader: 'attribute vec2 k; attribute vec3 c; varying vec2 u; varying vec3 r; void main(){ u=k; r=c; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying vec3 r; void main(){ float y=1.-u.y; gl_FragColor=vec4(r*exp(-u.x*u.x*4.)*y*y*.9,1.); }'});
  class Iz {
    constructor(renk, en, N = 26){ this.N = N; this.en = en; this.n = []; const g = new T.BufferGeometry(), k = [], c = [], ix = []; for(let i = 0; i < N; i++){ k.push(-1, i / (N - 1), 1, i / (N - 1)); c.push(renk.r, renk.g, renk.b, renk.r, renk.g, renk.b); if(i < N - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      g.setAttribute('position', this.p = new T.BufferAttribute(new Float32Array(N * 6), 3)); this.p.setUsage(T.DynamicDrawUsage); g.setAttribute('k', new T.Float32BufferAttribute(k, 2)); g.setAttribute('c', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); this.m = new T.Mesh(g, mIz); this.m.frustumCulled = false; this.m.renderOrder = 4; sahne.add(this.m); this.t = 0; }
    sifirla(){ this.n.length = 0; }
    yurut(x, z, dt){ const n = this.n; if(!n.length) for(let i = 0; i < this.N; i++) n.push([x, z]); this.t += dt; n[0] = [x, z]; while(this.t > .018){ this.t -= .018; n.unshift([x, z]); n.length = this.N; }
      for(let i = 0; i < this.N; i++){ const a = n[Math.max(0, i - 1)], b = n[Math.min(this.N - 1, i + 1)]; let dx = a[0] - b[0], dz = a[1] - b[1]; const l = Math.hypot(dx, dz) || 1, w = this.en * (1 - i / this.N * .7) * Math.min(1, l * 4); dx = dx / l * w; dz = dz / l * w; this.p.setXYZ(i * 2, n[i][0] - dz, 0, n[i][1] + dx); this.p.setXYZ(i * 2 + 1, n[i][0] + dz, 0, n[i][1] - dx); } this.p.needsUpdate = true; }
    sil(){ sahne.remove(this.m); this.m.geometry.dispose(); }
  }

  /* ---------- birleşik efektler ---------- */
  const ATES = C(1, .45, .14), AK = C(1, .85, .65); let dI = 0, pI = 0;
  function sok(x, z, g){ const b = dalgaBilgi[dI = (dI + 1) % 4]; b.t = 0; b.x = x; b.z = z; b.g = g; }
  function patla(x, z, b, renk = ATES, katki = 0){
    const n = Math.min(90, 10 + b * 13 | 0); for(let i = 0; i < n; i++){ const a = Math.random() * 6.283, e = (Math.random() - .5) * 1.8, h = b * (4 + Math.random() * 13); parca(x, 0, z, Math.cos(a) * Math.cos(e) * h, Math.sin(e) * h, Math.sin(a) * Math.cos(e) * h, Math.random() < .3 ? AK : renk, 3 + Math.random() * 4, .4 + Math.random() * .6, .4 + Math.random() * .9 + b * .08, 2.6); }
    const ek = {buyu: .9}; for(let i = 0; i < Math.min(6, 1 + b); i++) efekt(0, x + (Math.random() - .5) * b * 1.8, .5, z + (Math.random() - .5) * b * 1.8, b * (1.1 + Math.random() * .7), renk, katki, .5 + Math.random() * .45 + b * .07, ek);
    efekt(2, x, .5, z, b * 5, AK, 2.2, .22); efekt(1, x, .1, z, b * 1.6, renk, 3.2, .55 + b * .05, {buyu: 2.6});
    const l = patI[pI = (pI + 1) % 2]; l.p.position.set(x, 4, z); l.p.color.copy(renk); l.g = Math.min(1.6, .5 + b * .2); if(b > 1.6) sok(x, z, Math.min(2.4, b * .5));
  }
  function kivilcim(x, z, a, renk, n = 5){ for(let i = 0; i < n; i++){ const q = a + (Math.random() - .5) * 2, h = 8 + Math.random() * 18; parca(x, .4, z, Math.sin(q) * h, (Math.random() - .3) * 9, Math.cos(q) * h, renk, 3.5, .34, .18 + Math.random() * .25, 4); } efekt(2, x, .6, z, 1.5, renk, 1.2, .12); }

  /* ---------- uzay düzeni: yeni gövdeler, boyalar, düşmanlar, yapılar ---------- */
  const CELIK = hex('#8d97a6'), GECE = hex('#1b2230'), ALTIN = hex('#d9a441'), MOR = hex('#6a4bb0'), YESIL = hex('#3f7f5a');
  const MAVI = C(.5, 1.8, 5), MORI = C(3.2, .8, 5), YSL = C(.7, 4.2, 1.2);
  GEMI.push(
    function orak(k, i){                                    // öne kıvrılan hilal kanat
      k.ekle(govde([[-3.2, .3, .3], [-2, .8, .55], [0, .95, .62], [1.6, .6, .42], [2.8, .16, .14]]), CELIK).ekle(govde([[-1, .06, .05], [-.2, .4, .34], [.9, .34, .28], [1.7, .05, .05]]), CAM, {y: .46, z: .3});
      k.ekle(kanat([[.5, 1, -1.8, 0, .34], [1.9, .5, -1.6, .08, .3], [3.3, 1.2, -.7, .14, .24], [4.3, 2.8, 1.1, .1, .18], [4.5, 4.7, 3.4, 0, .11], [3.7, 6.3, 5.6, -.1, .03]]), PETROL, {ayna: 1});
      k.ekle(kanat([[1.2, .72, .2, .16, .2], [3.3, 1.24, .6, .28, .16], [4.35, 2.86, 2.1, .2, .12], [4.5, 4.7, 4.1, .08, .06]]), ALTIN, {y: .05, ayna: 1});
      k.ekle(kanat([[.3, -1.8, -3, .1, .16], [1.7, -3, -4.4, .5, .05]]), PETROL, {ayna: 1}); for(let j = 0; j < 5; j++) k.ekle(new T.ConeGeometry(.1, .9 - j * .1, 6), ALTIN, {x: 2 + j * .55, y: .1, z: -1.7 + j * .42, rx: -1.8, ayna: 1});
      motorP(k, i, .9, 0, -2.1, .46); silahlik(k, i, 2.4, .05, 1.2, .8); i.ekle(kutu(.06, .05, 1.1), TURK, {x: .62, y: .5, z: -.6, ayna: 1}).ekle(new T.SphereGeometry(.13, 8, 6), TURK, {x: 3.75, y: -.1, z: 5.9, ayna: 1}).ekle(new T.SphereGeometry(.12, 8, 6), TURK, {x: 4.45, y: .1, z: 1, ayna: 1}); },
    function catal(k, i){                                   // üç dişli, geniş omuz
      k.ekle(govde([[-3.6, .5, .4], [-2.2, 1.1, .7, 0, .75], [.4, 1, .66, 0, .75], [2.6, .5, .4], [5, .16, .16], [5.9, .03, .03]]), KEMIK).ekle(govde([[-.4, .06, .05], [.3, .4, .34], [1.3, .34, .28], [2.2, .05, .05]]), CAM, {y: .6, z: .5}).ekle(govde([[-3, .4, .3], [-1.2, .6, .42], [.2, .3, .2]]), MOR, {y: .6});
      k.ekle(kanat([[.8, 1, -2.4, 0, .4], [2.4, .3, -2.6, .1, .32], [3.4, .2, -2.8, .16, .3]]), MOR, {ayna: 1}).ekle(govde([[-3.6, .24, .24], [-2.6, .5, .42], [.6, .46, .4], [2.6, .24, .2], [4.6, .05, .05]]), KEMIK, {x: 3.5, y: .15, ayna: 1}).ekle(govde([[-1.6, .12, .1], [.4, .24, .2], [1.8, .08, .06]]), ALTIN, {x: 3.5, y: .5, ayna: 1});
      k.ekle(kanat([[.2, -.6, -2.4, 0, .22], [1.5, -2.2, -3.8, .1, .1], [2.5, -4.4, -5, .05, .02]]), MOR, {x: 3.5, y: .15, ayna: 1}).ekle(kanat([[0, -1.6, -3.4, 0, .14], [1.5, -3.2, -4.2, 0, .04]]), MOR, {x: .6, y: .7, rz: 1.15, ayna: 1});
      motorP(k, i, .9, .05, -2.6, .5); motorP(k, i, 3.5, .15, -2.4, .4); silahlik(k, i, 2.3, -.15, 1, .9); i.ekle(kutu(.07, .05, 1.6), MORI, {x: .7, y: .78, z: -1, ayna: 1}).ekle(new T.SphereGeometry(.13, 8, 6), MORI, {x: 3.5, y: .15, z: 4.6, ayna: 1}); },
    function hale(k, i){                                    // gövdeyi saran kırık halka
      k.ekle(govde([[-3.4, .4, .34], [-2, 1, .7], [.6, 1.1, .72], [2.4, .7, .48], [4.2, .2, .16], [5, .03, .03]]), GECE).ekle(govde([[-2.4, .4, .3], [-.6, .74, .46], [1.2, .4, .24]]), ALTIN, {y: .5}).ekle(govde([[-.4, .06, .05], [.4, .42, .34], [1.4, .34, .28], [2.2, .05, .05]]), CAM, {y: .58, z: .7});
      for(const [a, b] of [[-.15, 1.25], [1.75, 1.15]]) k.ekle(new T.TorusGeometry(4.5, .34, 10, 34, b), a ? GECE : ALTIN, {rx: Math.PI / 2, ry: 0, rz: a - .55, z: -.4, ayna: 1}).ekle(new T.TorusGeometry(4.95, .12, 8, 34, b), ALTIN, {rx: Math.PI / 2, rz: a - .55, z: -.4, ayna: 1});
      k.ekle(kanat([[.8, .8, -1.8, 0, .36], [2.6, .2, -1.5, .1, .26], [4.3, -.1, -1, .05, .2]]), GECE, {ayna: 1}); for(let j = 0; j < 4; j++) k.ekle(new T.ConeGeometry(.2, 2.4 - j * .3, 6), ALTIN, {x: 4.6 - j * .5, y: 0, z: 2.6 + j * .95, rx: 1.45, rz: -.25, ayna: 1});
      motorP(k, i, .95, .02, -2.4, .52); motorP(k, i, 2.7, .05, -2.3, .4); silahlik(k, i, 1.7, -.2, 1.4, 1); i.ekle(new T.TorusGeometry(4.5, .1, 6, 60, 2.2), MAVI, {rx: Math.PI / 2, rz: -.5, y: .32, z: -.4, ayna: 1}).ekle(sil(.36, .36, .1, 20), MAVI, {y: .98, z: -.6}); });
  IZNOKTA.push([[.9, -3.6]], [[.9, -4.1], [3.5, -3.8]], [[.95, -3.9], [2.7, -3.7]]);
  const BOYA = [null, {}, {}, {}, {}, {}], ANA = [KEMIK, KIREMIT, PETROL, LACI, CELIK, MOR, GECE, ALTIN, PIRINC];
  [['#d8dde6', '#2f5f9e', '#2f5f9e', '#24467a', '#9fb0c8', '#2f5f9e', '#1b2230', '#6fb7e8', '#6f8aa8'], ['#efe2b8', '#b98a1e', '#8a6414', '#7a5a18', '#d9bd6a', '#a87c1c', '#33280f', '#ffd873', '#b98a1e'], ['#d9cfe8', '#6b3fb0', '#4c2a88', '#43287a', '#a894cc', '#7a48c4', '#1f1533', '#d08cff', '#7a5aa8'], ['#cfe6da', '#2f8a66', '#1f6a4e', '#1d5a48', '#8fbfa8', '#2f8a66', '#12251e', '#7dffb8', '#4f8a70'], ['#b9a8a4', '#7a1414', '#5a0f12', '#4a1014', '#8a6a66', '#7a1414', '#1c0c0e', '#ff5a3c', '#7a4030']].forEach((r, n) => BOYA[n + 1] = r.map(hex));
  const boyaGeo = {};
  function boyali(tur, b){ const an = tur + '/' + b; if(boyaGeo[an]) return boyaGeo[an]; const g = gemiGeo[tur][0].clone(), c = g.attributes.color; for(let i = 0; i < c.count; i++){ const j = ANA.findIndex(a => Math.abs(a.r - c.getX(i)) + Math.abs(a.g - c.getY(i)) + Math.abs(a.b - c.getZ(i)) < .004); if(j >= 0){ const r = BOYA[b][j]; c.setXYZ(i, r.r, r.g, r.b); } } return boyaGeo[an] = g; }
  function gemiB(tur, olcek, b){ const g = gemi(tur, olcek); if(b) g.userData.ic.children[0].geometry = boyali(tur, b); return g; }
  let mKal; const dronGeo = () => dronGeo.g || (dronGeo.g = (() => { const k = new Kur(), i = new Kur(); k.ekle(govde([[-.7, .2, .16], [0, .42, .3], [.7, .12, .1]], 10), CELIK).ekle(kanat([[.2, .3, -.5, 0, .1], [1, -.3, -.8, .1, .03]]), ALTIN, {ayna: 1}); i.ekle(new T.SphereGeometry(.16, 8, 6), TURK, {z: -.7}); return [k.geo(), i.geo()]; })());
  const dron = () => { const g = new T.Group(), [a, b] = dronGeo(); g.add(new T.Mesh(a, mGovde), new T.Mesh(b, mIsik)); return g; };

  // düşman makineleri
  const PAS = hex('#6b4a38'), KAN = hex('#7a1d1a'), ZEHIR = hex('#4d6b3a'), KUM = hex('#a08458');
  const YAR = {
    sonda(k, i){ k.ekle(new T.SphereGeometry(1, 20, 14), CELIK, {s: 1}).ekle(tor(1.45, .16, 28), KIREMIT, {rx: Math.PI / 2}); for(let n = 0; n < 3; n++){ const a = n * 2.094; k.ekle(kutu(.24, .2, 1.5), KOYU, {x: Math.sin(a) * 1.5, z: Math.cos(a) * 1.5, ry: a}).ekle(new T.ConeGeometry(.2, 1.1, 8), CELIK, {x: Math.sin(a) * 2.6, z: Math.cos(a) * 2.6, rx: Math.PI / 2 * Math.cos(a), rz: -Math.PI / 2 * Math.sin(a)}); } i.ekle(new T.SphereGeometry(.45, 14, 10), KIRM, {y: .72, z: .3}).ekle(tor(1.45, .05, 28), KIRM, {rx: Math.PI / 2, y: .16}); },
    kiskac(k, i){ k.ekle(govde([[-2.4, .2, .2], [-1.4, 1, .6], [.3, 1.3, .75], [1.3, .7, .45], [1.8, .1, .1]]), ZEHIR).ekle(govde([[-1.8, .3, .2], [-.4, .7, .4], [.9, .2, .1]]), KUM, {y: .5}).ekle(kanat([[.9, .9, -.6, 0, .34], [2.2, 1.3, .1, .1, .3], [2.8, 2.8, 1.5, .1, .22], [2.2, 4.2, 3.2, 0, .12], [1.2, 4.7, 4.4, -.05, .03]]), ZEHIR, {ayna: 1}).ekle(kanat([[.7, -.9, -1.9, 0, .2], [2.3, -2.2, -3, .2, .05]]), KUM, {ayna: 1}); i.ekle(new T.SphereGeometry(.2, 10, 8), YSL, {x: .42, y: .42, z: 1.1, ayna: 1}).ekle(sil(.3, .4, .1, 14), YSL, {z: -2.3, rx: Math.PI / 2}); },
    delici(k, i){ k.ekle(govde([[-3, .5, .5], [-1.6, .9, .8], [.6, .7, .6], [2, .5, .45]]), CELIK); for(let n = 0; n < 5; n++) k.ekle(new T.ConeGeometry(.62 - n * .11, .9, 8), n % 2 ? KOYU : PIRINC, {z: 2.2 + n * .62, rx: Math.PI / 2, ry: n * .4}); for(const a of [.5, 2.1, 3.7, 5.3]) k.ekle(kanat([[.7, .4, -2, 0, .2], [2.5, -1.4, -3.1, 0, .1], [3.2, -3.4, -4, 0, .02]]), LACI, {rz: a}); i.ekle(tor(.86, .08, 24), MAVI, {z: .2}).ekle(tor(.95, .08, 24), MAVI, {z: -1.4}).ekle(new T.CircleGeometry(.46, 16), MAVI, {z: -3.05, ry: Math.PI}); },
    dikenli(k, i){ k.ekle(new T.IcosahedronGeometry(2, 1), PAS); tohum = 77; for(let n = 0; n < 34; n++){ const y = 1 - 2 * (n + .5) / 34, a = n * 2.4, r = Math.sqrt(1 - y * y), v = new V3(Math.cos(a) * r, y, Math.sin(a) * r), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), v)), b = 1.3 + rs() * 1.3; k.ekle(new T.ConeGeometry(.22, b, 6), n % 3 ? KOYU : PIRINC, {x: v.x * (2 + b * .4), y: v.y * (2 + b * .4), z: v.z * (2 + b * .4), rx: e.x, ry: e.y, rz: e.z}); } for(const a of [0, 1.57, 3.14, 4.71]) i.ekle(new T.SphereGeometry(.42, 12, 9), KEH, {x: Math.cos(a + .6) * 1.7, y: .9, z: Math.sin(a + .6) * 1.7}); },
    burc(k, i){ k.ekle(sil(3, 3.6, 1.6, 8), LACI).ekle(sil(2, 2.6, 1, 8), CELIK, {y: 1.2}).ekle(sil(.9, 1.2, 1.4, 12), KOYU, {y: 2}); for(let n = 0; n < 4; n++){ const a = n * 1.571 + .785, x = Math.sin(a), z = Math.cos(a); k.ekle(kutu(1.4, .9, 3.4), KOYU, {x: x * 4.2, z: z * 4.2, ry: a}).ekle(sil(.9, 1.1, 1.2, 10), LACI, {x: x * 5.9, z: z * 5.9}).ekle(sil(.16, .16, 2.4, 8), PIRINC, {x: x * 5.9 + .35, y: .5, z: z * 5.9 + 1.3, rx: Math.PI / 2}).ekle(sil(.16, .16, 2.4, 8), PIRINC, {x: x * 5.9 - .35, y: .5, z: z * 5.9 + 1.3, rx: Math.PI / 2}); i.ekle(sil(.4, .4, .1, 14), MAVI, {x: x * 5.9, y: .65, z: z * 5.9}); } i.ekle(new T.SphereGeometry(.62, 14, 10), MAVI, {y: 2.8}).ekle(tor(2.75, .07, 40), MAVI, {y: .86, rx: Math.PI / 2}); },
    golge(k, i){ k.ekle(govde([[-4.6, .1, .1], [-2.6, 1.2, .7], [0, 1.7, 1, 0, .8], [2.6, .9, .6], [4.8, .1, .1]]), GECE).ekle(kanat([[1, 1.8, -2.4, 0, .5], [3, 1.6, -1.6, .3, .36], [5.2, 2.8, .4, .5, .22], [6.6, 5.6, 3.6, .3, .1], [6.4, 7.8, 6.9, 0, .02]]), GECE, {ayna: 1}).ekle(kanat([[.9, -1.8, -3.4, 0, .3], [3.4, -3.6, -5.2, .3, .12], [5, -6.6, -7.4, .1, .02]]), MOR, {ayna: 1}); for(let n = 0; n < 6; n++) k.ekle(new T.ConeGeometry(.14, 1.1, 6), MOR, {y: .9, z: 2 - n * .9, rx: -.7}); i.ekle(new T.SphereGeometry(.26, 10, 8), MORI, {x: .6, y: .6, z: 2.5, ayna: 1}).ekle(kutu(.1, .08, 3), MORI, {x: 2.4, y: .46, z: -.2, ry: .5, ayna: 1}).ekle(new T.SphereGeometry(.2, 8, 6), MORI, {x: 6.4, y: 0, z: 7.2, ayna: 1}); },
    korsan(k, i){ k.ekle(govde([[-2.8, .5, .4], [-1.4, 1, .6, 0, .7], [.8, .8, .5, 0, .7], [2.4, .4, .3], [3.6, .05, .05]]), KAN).ekle(kanat([[.7, .9, -1.8, 0, .3], [2.2, .2, -2.6, -.1, .22], [3.6, .9, -2.2, -.2, .14], [4.2, 2.6, -.6, -.2, .03]]), KOYU, {ayna: 1}).ekle(kanat([[.4, -1.2, -2.8, 0, .12], [1.6, -2.8, -3.8, 0, .03]]), KAN, {rz: 1, x: .4, y: .3, ayna: 1}).ekle(govde([[-.3, .05, .05], [.3, .3, .26], [1, .26, .2], [1.5, .04, .04]]), CAM, {y: .44, z: .4}); motorP(k, i, .7, 0, -1.5, .4); silahlik(k, i, 2.1, -.1, .4, .8); i.ekle(kutu(.06, .05, 1), KIRM, {x: .55, y: .5, z: -.7, ayna: 1}); },
    kamikaze(k, i){ i.ekle(new T.IcosahedronGeometry(.9, 1), C(3.4, .25, .2)); k.ekle(tor(1.5, .16, 26), KOYU, {rx: Math.PI / 2}).ekle(tor(1.5, .16, 26), KAN, {}).ekle(tor(1.5, .16, 26), KOYU, {ry: Math.PI / 2}); for(let n = 0; n < 6; n++){ const a = n * 1.047; k.ekle(new T.ConeGeometry(.2, .8, 6), KAN, {x: Math.cos(a) * 1.9, z: Math.sin(a) * 1.9, rz: -Math.PI / 2 * Math.cos(a), rx: Math.PI / 2 * Math.sin(a)}); } },
    komutan(k, i){ k.ekle(govde([[-7, 1.2, 1], [-5, 2.2, 1.4, 0, .6], [0, 2.4, 1.5, 0, .6], [4, 1.7, 1.1, 0, .7], [7.6, .9, .7], [9.4, .2, .2]]), KAN).ekle(govde([[-5.6, 1, .7, 0, .6], [-2, 1.5, .9, 0, .6], [1.6, 1, .6, 0, .7], [3.6, .3, .2]]), KOYU, {y: 1.3}).ekle(sil(.8, 1.1, 1.6, 8), PIRINC, {y: 2.4, z: -3}).ekle(kanat([[1.8, 3, -4, 0, .8], [4.6, 1.6, -4.2, .2, .6], [7.4, 2.4, -3.2, .3, .4], [9.4, 5.6, .2, .2, .2], [9.6, 8.6, 6, 0, .03]]), KAN, {ayna: 1}).ekle(kanat([[1.6, -4, -7, 0, .5], [5, -6.4, -9, .4, .2], [7, -9.6, -11, .2, .03]]), KOYU, {ayna: 1}); for(let n = 0; n < 6; n++) k.ekle(new T.ConeGeometry(.3, 2, 6), PIRINC, {x: 3 + n * 1.05, y: .5, z: 2 + Math.max(0, n - 2) * 1.1, rx: 1.4, ayna: 1}); motorP(k, i, 1.4, .1, -5.4, .95); motorP(k, i, 4.2, .2, -3.6, .7); silahlik(k, i, 5.6, 0, 1.6, 1.7); silahlik(k, i, 2.6, -.4, 4, 1.5); i.ekle(kutu(.12, .08, 4), KIRM, {x: 1.5, y: 1.7, z: -1, ayna: 1}).ekle(sil(.5, .5, .12, 18), KIRM, {y: 3.2, z: -3}); },
    karakol(k, i){ tohum = 1234; k.ekle(new T.IcosahedronGeometry(8, 2), PAS); for(let n = 0; n < 120; n++){ const a = rs() * 6.283, d = 7 + rs() * 9, w = .6 + rs() * 2.6, h = .5 + rs() * 2.4, l = 1.4 + rs() * 5; k.ekle(n % 5 ? kutu(w, h, l) : sil(w * .5, w * .6, l, 8), [KOYU, PAS, KAN, CELIK, KOYU, KUM][n % 6], {x: Math.cos(a) * d, y: (rs() - .5) * 7 * (1 - d / 22), z: Math.sin(a) * d, rx: (rs() - .5) * .7, ry: -a + Math.PI / 2 + (rs() - .5) * .8, rz: (rs() - .5) * .7}); } for(let n = 0; n < 14; n++){ const a = n / 14 * 6.283 + rs() * .2, l = 5 + rs() * 6; k.ekle(new T.ConeGeometry(.8, l, 6), KOYU, {x: Math.cos(a) * (14 + l * .3), z: Math.sin(a) * (14 + l * .3), rz: -Math.PI / 2 * Math.cos(a), rx: Math.PI / 2 * Math.sin(a)}); } k.ekle(tor(6.4, .6, 40), PIRINC, {y: 4.4, rx: Math.PI / 2}); i.ekle(new T.SphereGeometry(3.4, 24, 16), C(3, .35, .12), {y: 5}); for(let n = 0; n < 30; n++){ const a = rs() * 6.283, d = 8 + rs() * 7; i.ekle(kutu(.3, .2, .9), n % 3 ? KEH : KIRM, {x: Math.cos(a) * d, y: 3.2 - d * .12 + rs(), z: Math.sin(a) * d, ry: a}); } }};
  const yarGeo = {};
  function yaratik(ad, olcek = 1, lord){ if(!yarGeo[ad]){ const k = new Kur(), i = new Kur(); YAR[ad](k, i); yarGeo[ad] = [k.geo(), i.geo()]; } const an = ad + '+'; if(lord && !yarGeo[an]){ const g = yarGeo[ad][0].clone(), c = g.attributes.color; for(let i = 0; i < c.count; i++){ const l = c.getX(i) * .3 + c.getY(i) * .5 + c.getZ(i) * .2; c.setXYZ(i, l * 2.1 + .03, l * .42, l * .32); } yarGeo[an] = [g, yarGeo[ad][1]]; }
    const [a, b] = yarGeo[lord ? an : ad], g = new T.Group(), ic = new T.Group(); ic.add(new T.Mesh(a, mGovde), new T.Mesh(b, mIsik)); g.add(ic); g.scale.setScalar(olcek); g.userData = {ic}; return g; }

  // geçit halkası ve üs
  const mGirdap = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {N3, z: zaman, g: {value: 1}}, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `#define OKT 3\n${GURULTU} varying vec2 p; uniform float z; void main(){ float r=length(p)/7.6, a=atan(p.y,p.x); float s=a+3.2*log(r+.12)-z*.9; float n=fbm(vec3(cos(s)*1.6,sin(s)*1.6,r*2.6-z*.35)); float k=smoothstep(.34,.8,n)*smoothstep(1.,.82,r); vec3 c=mix(vec3(.1,.5,1.3),vec3(.7,2.2,3.2),n)*k*.75+vec3(.5,1.6,2.4)*exp(-r*r*16.)*.6; gl_FragColor=vec4(c,1.); }`});
  function gecit(){ if(!gecit.g){ const k = new Kur(), i = new Kur(); k.ekle(tor(8.6, .75, 72), KOYU).ekle(tor(9.7, .3, 72), PIRINC).ekle(tor(7.6, .22, 72), PIRINC); for(let n = 0; n < 24; n++){ const a = n / 24 * 6.283; k.ekle(kutu(1.5, n % 2 ? 2 : 2.7, n % 2 ? 1.8 : 2.3), n % 4 ? KOYU : KIREMIT, {x: Math.cos(a) * 9, y: Math.sin(a) * 9, rz: a + Math.PI / 2}); if(n % 2) i.ekle(kutu(.8, .16, .16), n % 4 === 1 ? KEH : TURK, {x: Math.cos(a) * 8, y: Math.sin(a) * 8, z: .95, rz: a + Math.PI / 2}); } gecit.g = [k.geo(), i.geo(), new T.CircleGeometry(7.6, 48)]; }
    const g = new T.Group(), d = new T.Group(); d.add(new T.Mesh(gecit.g[0], mGovde), new T.Mesh(gecit.g[1], mIsik)); const m = new T.Mesh(gecit.g[2], mGirdap); m.renderOrder = 3; d.add(m); d.rotation.x = -1.08; d.position.y = -5; g.add(d); g.userData = {d}; return g; }
  function ussu(){ const k = new Kur(), i = new Kur(); tohum = 99; const T2 = KIREMIT;
    k.ekle(tor(24, 2.5, 96), T2, {rx: Math.PI / 2}).ekle(tor(24, .6, 96), KEMIK, {rx: Math.PI / 2, y: 2.3}).ekle(tor(26.6, .5, 96), KOYU, {rx: Math.PI / 2}).ekle(tor(21.2, .5, 96), KOYU, {rx: Math.PI / 2, y: .6});
    for(let n = 0; n < 32; n++){ const a = n / 32 * 6.283, x = Math.cos(a), z = Math.sin(a); k.ekle(kutu(2.2 + rs(), 1.2 + rs() * 1.6, 3.4), [KOYU, KEMIK, CELIK][n % 3], {x: x * 24, y: 2.4, z: z * 24, ry: -a}); i.ekle(kutu(.3, .2, 1.4), n % 4 ? KEH : TURK, {x: x * 26.4, y: 1.4, z: z * 26.4, ry: -a}).ekle(kutu(.5, .16, .5), n % 3 ? TURK : KEH, {x: x * 22.4, y: 2.4, z: z * 22.4, ry: -a}); }
    for(let n = 0; n < 6; n++){ const a = n * 1.047, x = Math.cos(a), z = Math.sin(a); k.ekle(kutu(14, 1.8, 2.4), CELIK, {x: x * 15, z: z * 15, ry: -a}).ekle(kutu(12, .5, 3.4), KOYU, {x: x * 15, y: -.8, z: z * 15, ry: -a}); if(n % 2){ k.ekle(kutu(12, 1.4, 2.2), CELIK, {x: x * 32, z: z * 32, ry: -a}).ekle(sil(7, 6.4, 1.4, 8), KOYU, {x: x * 41, z: z * 41, ry: -a + .39}).ekle(sil(5.6, 5.6, .3, 8), CELIK, {x: x * 41, y: .9, z: z * 41, ry: -a + .39}).ekle(tor(4, .18, 40), PIRINC, {x: x * 41, y: 1.15, z: z * 41, rx: Math.PI / 2}); for(let q = 0; q < 8; q++) i.ekle(new T.SphereGeometry(.22, 8, 6), q % 2 ? KIRM : TURK, {x: x * 41 + Math.cos(q * .785) * 6.2, y: 1, z: z * 41 + Math.sin(q * .785) * 6.2}); } }
    for(let n = 0; n < 5; n++) k.ekle(sil(8.4 - n * 1.5, 9.2 - n * 1.5, 2.6, 10), n % 2 ? KOYU : T2, {y: n * 2.4 - 1}); for(let n = 0; n < 42; n++){ const a = rs() * 6.283, d = 2 + rs() * 6.5, h = 2 + rs() * (10 - d); k.ekle(n % 3 ? kutu(.6 + rs(), h, .6 + rs()) : sil(.3 + rs() * .4, .5, h, 8), [CELIK, KOYU, T2, KEMIK][n % 4], {x: Math.cos(a) * d, y: 7 - d * .8 + h * .3, z: Math.sin(a) * d}); if(n % 2) i.ekle(kutu(.24, .5, .24), n % 4 ? KEH : TURK, {x: Math.cos(a) * d * 1.06, y: 7.4 - d * .7, z: Math.sin(a) * d * 1.06}); }
    k.ekle(sil(.4, 1.3, 9, 12), KEMIK, {y: 14}).ekle(tor(2.2, .2, 32), PIRINC, {y: 15, rx: Math.PI / 2}); i.ekle(new T.SphereGeometry(1.1, 18, 12), C(7, 4.2, 1.8), {y: 19});
    const g = new T.Group(), d = new T.Group(); d.add(new T.Mesh(k.geo(), mGovde), new T.Mesh(i.geo(), mIsik)); d.position.y = -14; g.add(d); g.userData = {d}; return g; }

  // hedef kilidi: dönen kırmızı yaylar
  function kilit(){ const g = new T.Group(), mk = () => new T.MeshBasicMaterial({color: C(4, .3, .25), transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false}); const a = new T.Group(), b = new T.Group(); for(let n = 0; n < 3; n++){ const m = new T.Mesh(new T.RingGeometry(.95, 1, 40, 1, n * 2.094, 1.5), mk()); a.add(m); } for(let n = 0; n < 4; n++){ const m = new T.Mesh(new T.RingGeometry(1.06, 1.1, 30, 1, n * 1.571, .9), mk()); b.add(m); } g.add(a, b); g.rotation.x = -Math.PI / 2; g.renderOrder = 9; a.children.concat(b.children).forEach(m => m.renderOrder = 9); g.visible = false; sahne.add(g); g.userData = {a, b}; return g; }
  // yakın toz: hız duygusu verir, oyuncuyla birlikte döşenir
  let toz; const TOZ = 150; function tozKur(){ const p = [], s = [], c = []; tohum = 5; for(let i = 0; i < 46; i++){ const x = rs() * TOZ, z = rs() * TOZ, y = -6 - rs() * 34, b = .3 + rs() * .6, l = .5 + rs() * .9; for(let a = -1; a < 2; a++) for(let d = -1; d < 2; d++){ p.push(x + a * TOZ, y, z + d * TOZ); s.push(b); c.push(l, l * .95, l * .85); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 1)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); toz = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {z: zaman, k: {value: 4}}, vertexShader: YILDIZV, fragmentShader: YILDIZF})); toz.frustumCulled = false; sahne.add(toz); }
  function izle(x, z){ if(bolge) bolge.position.set(x * .88, 0, z * .88); if(!toz) tozKur(); toz.position.set(Math.floor(x / TOZ) * TOZ, 0, Math.floor(z / TOZ) * TOZ); fenerI.position.set(x, 12, z + 6); }

  // menü görselleri: bir modeli saydam zemine çizip resim adresi döndürür
  let rsS; function resim(g, W = 440, H = 300, egim = .95, don = .6){
    if(!rsS){ rsS = new T.Scene(); const l = new T.DirectionalLight(0xfff0dc, 3.2), m = new T.DirectionalLight(0x6fb8ff, 1.6); l.position.set(4, 8, 5); m.position.set(-6, 2, -5); rsS.add(l, m, new T.HemisphereLight(0xffffff, 0x223044, .7)); }
    rsS.environment = sahne.environment; const t = new T.Group(); t.add(g); g.rotation.y = don; rsS.add(t); t.updateMatrixWorld(true); const b = new T.Box3().setFromObject(t), c = b.getCenter(new V3()), s = b.getBoundingSphere(new T.Sphere()).radius;
    const k = new T.PerspectiveCamera(26, W / H, .1, 900), d = s * 2.95; k.position.set(c.x, c.y + Math.sin(egim) * d, c.z + Math.cos(egim) * d); k.lookAt(c); const w2 = W * 2, h2 = H * 2, rt = new T.WebGLRenderTarget(w2, h2); rt.texture.encoding = T.sRGBEncoding;
    const tm = rend.toneMapping; rend.toneMapping = T.ACESFilmicToneMapping; rend.setClearColor(0, 0); rend.setRenderTarget(rt); rend.clear(); rend.render(rsS, k); const px = new Uint8Array(w2 * h2 * 4); rend.readRenderTargetPixels(rt, 0, 0, w2, h2, px); rend.setRenderTarget(null); rend.setClearColor(0, 1); rend.toneMapping = tm; rt.dispose(); rsS.remove(t);
    const a = document.createElement('canvas'); a.width = w2; a.height = h2; const x = a.getContext('2d'), im = x.createImageData(w2, h2); for(let y = 0; y < h2; y++) im.data.set(px.subarray((h2 - 1 - y) * w2 * 4, (h2 - y) * w2 * 4), y * w2 * 4); x.putImageData(im, 0, 0);
    const e = document.createElement('canvas'); e.width = W; e.height = H; const y = e.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, W, H); return e.toDataURL('image/png'); }

  return {gemiB, dron, yaratik, gecit, ussu, kilit, izle, resim, baslat, malzemeKur, boyut, ciz, bolgeKur, fenerKur, fenerOyna, gemi, guve, koza, kanatCirp, guveHazirla, Iz, efekt, parilti, cizgi, efektYurut, parca, mermiCiz, kristal, molozEkle, patla, kivilcim, sok, C, hex, KEH, TURK,
    get sahne(){ return sahne; }, get kam(){ return kam; }, get rend(){ return rend; }, dokunmatik, zaman,
    kaliteAyar(k){ kalite = k; if(rend) boyut(); }, get kalite(){ return kalite; }, get olcu(){ return [genis, yuksek]; },
    ekran(k){ Object.entries(k).forEach(([a, v]) => mSon.uniforms[a].value = v); }, gokIsik(v){ gokM.uniforms.isik.value = v; }, yara(v){ mSon.uniforms.yara.value = Math.min(1, mSon.uniforms.yara.value + v); }};
})();
