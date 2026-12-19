'use strict';
const $ = id => document.getElementById(id);
if(!window.THREE){ $('mStory').textContent = 'Oyunun 3D kitaplığı yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.'; $('bPlay').remove(); throw new Error('three.js yok'); }

/* Takım oyununda TK oda bilgisidir (oda.js), NET ortak oyunu yürütür (takim.js). Tek kişilikte ikisi de boştur. */
const TK = typeof ODA !== 'undefined' && ODA.aktif ? ODA : null, NET = TK && window.AG || null, uydu = () => !!NET && !NET.host;

/* ================== VERİ ================== */
const BOLGE = [
  {h:'A', ad:'Acil Hatlar', renk:0xff4658, cevap:'Ambulans ve itfaiye hatları açıldı.'},
  {h:'E', ad:'Evler',       renk:0xff8f2a, cevap:'Mahallelerde pencereler aydınlandı.'},
  {h:'O', ad:'Okullar',     renk:0xffdc3d, cevap:'Sınıflar yeniden birbirini görüyor.'},
  {h:'H', ad:'Haberleşme',  renk:0x3fdc74, cevap:'Bekleyen mesajlar yerine ulaştı.'},
  {h:'U', ad:'Ulaşım',      renk:0x2fb9ff, cevap:'Raylar ve trafik ışıkları çalışıyor.'},
  {h:'M', ad:'Medya',       renk:0xb565ff, cevap:'Yayınlar yeniden başladı.'},
  {h:'S', ad:'Sanayi',      renk:0x2fe0cf, cevap:'Fabrikaların makineleri döndü.'},
  {h:'Ç', ad:'Çarşı',       renk:0xff6fc0, cevap:'Dükkânlar kepenk açtı.'},
];
const NB = BOLGE.length, DOLAP = 10, PORT = 24, NR = NB*DOLAP, N = NR*PORT, CAP = TK ? TK.cap : 375, BP = DOLAP*PORT, BK = BP*CAP, RT = TK && TK.rakip ? TK.t : -1, TOPLAM = N*CAP/(RT < 0 ? 1 : 2);   // 8 x 10 x 24 port x 375 = 720.000 kablo
// rakabette (RT: takım 0 ya da 1) salonun yarısı, yani dört semt bizim; öbür yarısı yalnız görüntüdür
const benim = b => RT < 0 || b>>2 === RT, rakipN = () => RT < 0 ? 0 : REG.reduce((a,R,b) => a+(benim(b) ? 0 : R.n),0), kalanOran = () => RT < 0 ? (TOPLAM-S.kablo)/TOPLAM : 1-(S.kablo+rakipN())/(2*TOPLAM);
const TUR = [ {ad:'Bakır', pay:1, r:.030}, {ad:'Zırhlı', pay:2.5, r:.040}, {ad:'Fiber', pay:7, r:.026}, {ad:'Omurga', pay:25, r:.062} ];
const UP = [
  {id:'bot',   g:0, ad:'Hafif Botlar',    max:8,  c:60,   k:3,   d:'Yürüme hızı %10 artar.'},
  {id:'aski',  g:0, ad:'Kablo Askısı',    max:7,  c:150,  k:5,   d:'Aynı anda bir kablo daha taşırsın.'},
  {id:'tutam', g:0, ad:'Kalın Tutam',     max:9,  c:600,  k:22,   d:'Her kablo iki katı hat taşır; sen de örümcekler de.'},
  {id:'demet', g:0, ad:'Yığın Kancası',   max:6,  c:2500, k:5,   d:'Kablo alırken aynı renkten bir kablo daha gelir.', req:['aski',1]},
  {id:'yag',   g:0, ad:'Düğüm Yağı',      max:5,  c:300,  k:3.8, d:'Düğümler %40 daha hızlı çözülür.'},
  {id:'makara',g:0, ad:'Kablo Makarası',  max:3,  c:800,  k:6,   d:'Arkandan sürünen kablolar seni daha az yavaşlatır.'},
  {id:'isik',  g:0, ad:'Dolap Feneri',    max:1,  c:350,  k:1,   d:'Elindeki kabloların yeri uzaktan ışık sütunuyla görünür.'},
  {id:'uc',    g:0, ad:'Akıllı Uç',       max:1,  c:1e6, k:1, d:'İlk ucu taktığın kablonun öbür ucu panele kendisi gider.'},
  {id:'bant',  g:1, ad:'Bant Genişliği',  max:24, c:120,  k:3.9, d:'Bütün kablolar %25 daha çok sinyal taşır.'},
  {id:'prim',  g:1, ad:'Bağlantı Primi',  max:8,  c:900,  k:12,   d:'Takılan her kablonun ödülü %50 artar.'},
  {id:'ritim', g:1, ad:'Ritim',           max:5,  c:700,  k:5,   d:'Art arda takışların ödülü ve süresi artar.'},
  {id:'bag',   g:1, ad:'Kablo Bağı',      max:5,  c:1500, k:6,   d:'Kabloları daha hızlı düzenlersin; düzenli dolabın ek geliri %10 artar.'},
  {id:'sig',   g:1, ad:'Sağlam Sigorta',  max:4,  c:5000, k:7,   d:'Dolaplar daha seyrek arızalanır.'},
  {id:'cam',   g:1, ad:'Cam Çekirdek',    max:6,  c:1e8,  k:80,  d:'Bütün gelir iki katına çıkar.'},
  {id:'or',    g:2, ad:'Kablo Örümceği',  max:10, c:25000, k:9, d:'Kabloları kendi başına taşıyıp takan bir robot daha.'},
  {id:'motor', g:2, ad:'Örümcek Motoru',  max:6,  c:100000, k:12,  d:'Örümcekler %25 daha hızlı yürür.', req:['or',1]},
  {id:'sirt',  g:2, ad:'Geniş Sırt',      max:5,  c:400000, k:16, d:'Örümcekler bir kablo daha taşır.', req:['or',2]},
  {id:'cene',  g:2, ad:'Çözücü Çene',     max:1,  c:90000, k:1,  d:'Örümcekler düğümlü kabloları da çözer.', req:['or',1]},
  {id:'duz',   g:2, ad:'Düzenci Kol',     max:1,  c:800000, k:1, d:'Boştaki örümcekler dağınık dolapları düzenler.', req:['or',2]},
  {id:'usta',  g:2, ad:'Bakım Örümceği',  max:2,  c:600000, k:40, d:'1: arızaları onarır. 2: hasarlı dolapları da tamir eder.', req:['or',2]},
  {id:'tup',   g:2, ad:'Hava Tüpü',       max:8,  c:3e6, k:5, d:'Yığından bir bölgeye kablo üfleyen bir boru hattı kurar.', req:['or',1]},
  {id:'komp',  g:2, ad:'Kompresör',       max:8,  c:1.5e7, k:11,  d:'Hava tüpleri iki katı hızlanır.', req:['tup',1]},
  {id:'fan',   g:3, ad:'Güçlü Fan',       max:5,  c:6000,  k:6,  d:'Dolap soğutucuları %20 daha çok ısı atar.'},
  {id:'macun', g:3, ad:'Termal Macun',    max:5,  c:4000,  k:6,  d:'Dolaplar %15 daha yavaş ısınır.'},
  {id:'filtre',g:3, ad:'Toz Filtresi',    max:4,  c:8000,  k:7,  d:'Soğutucular %40 daha geç tozlanır.'},
  {id:'hava',  g:3, ad:'Basınçlı Hava',   max:3,  c:20000, k:8,  d:'Temizlerken çevredeki soğutucuların tozu da gider.'},
  {id:'gozluk',g:3, ad:'Termal Gözlük',   max:1,  c:10000, k:1,  d:'T tuşuyla sıcak dolapları duvarların ardından bile görürsün.'},
  {id:'kguc',  g:3, ad:'Soğuk Gaz',       max:5,  c:100000, k:6, d:'Salon klimaları %30 daha güçlü üfler.'},
  {id:'priz',  g:3, ad:'Güç Hattı',       max:3,  c:80000, k:12, d:'Her koridora bir klima daha kurabilirsin.'},
  {id:'temiz', g:3, ad:'Temizlikçi Örümcek', max:1, c:500000, k:1, d:'Örümcekler tozlanan soğutucuları temizler.', req:['or',1]},
];
const UPI = Object.fromEntries(UP.map(u => [u.id, u]));
const HEDEF = [[5,'İlk selam'],[25,'Kısa mesajlar geçiyor'],[100,'Sesli aramalar açıldı'],[400,'Haritalar yükleniyor'],[1500,'Fotoğraflar açılıyor'],[5000,'Müzik çalmaya başladı'],[15000,'Görüntülü görüşme mümkün'],[40000,'Mahalleler çevrimiçi'],[90000,'Canlı yayınlar başladı'],[180000,'Şehrin dörtte biri çevrimiçi'],[360000,'Şehrin yarısı çevrimiçi'],[540000,'Son semtler'],[TOPLAM,RT < 0 ? 'Bütün şehir çevrimiçi' : 'Yarışı kazan']].map(([n,t],i,a) => [i < a.length-1 ? Math.max(i+1,Math.round(n*CAP/(RT < 0 ? 375 : 750))) : n, t]);

const fmt = v => { v = Math.floor(v*10)/10;
  if(v < 100 && v % 1) return v.toLocaleString('tr', {maximumFractionDigits:1});
  if(v < 1e4) return Math.floor(v).toLocaleString('tr');
  const [d, s] = v < 1e6 ? [1e3,' bin'] : v < 1e9 ? [1e6,' mn'] : v < 1e12 ? [1e9,' mr'] : v < 1e15 ? [1e12,' tn'] : [1e15,' kt'];
  const x = v/d; return (Math.floor(x*(x < 100 ? 10 : 1))/(x < 100 ? 10 : 1)).toLocaleString('tr') + s; };
const tam = v => Math.floor(v).toLocaleString('tr');
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
const clamp = (v,a,b) => v < a ? a : v > b ? b : v, TAU = Math.PI*2;
const angd = (a,b) => { let d = (a-b) % TAU; if(d > Math.PI) d -= TAU; if(d < -Math.PI) d += TAU; return d; };

/* ================== KAYIT ================== */
let USER = null, S = null;
const saveKey = () => 'kordugum.save.' + HESAP.ukey(USER);
const cnt = new Uint16Array(N), duzgun = new Uint8Array(N);   // portlardaki kablo sayısı, düzenlenmiş mi
function yeni(){ return {v:2, sinyal:0, toplam:0, kablo:0, port:'', duz:'', fan:'', tamir:'', klima:[], depoK:0, up:{}, sure:0, bitti:0, goster:'', ses:.7, hassas:1, t:Date.now()}; }
const say = (v,d) => Number.isFinite(+v) && +v >= 0 ? +v : d;
function portYaz(){ const b = new Uint8Array(cnt.buffer); let s = ''; for(let i = 0; i < b.length; i += 4096) s += String.fromCharCode.apply(null, b.subarray(i, i+4096)); return btoa(s); }
function portOku(h){ cnt.fill(0); try{ const s = atob(h); if(s.length !== N*2) return; const b = new Uint8Array(cnt.buffer); for(let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); }catch(e){} for(let i = 0; i < N; i++) if(cnt[i] > CAP) cnt[i] = CAP; }
function load(){
  const s = yeni(); let ham = null; cnt.fill(0); duzgun.fill(0);
  try{ ham = localStorage.getItem(saveKey()); }catch(e){ return s; }
  if(!ham) return s;
  let d; try{ d = JSON.parse(ham); }catch(e){ d = null; }
  if(!d || typeof d !== 'object'){ try{ localStorage.setItem('kordugum.bozuk', ham); }catch(e){} return s; }   // okunamayan kaydı silme, kenara koy
  for(const k of ['sinyal','toplam','sure','bitti','hassas','ses','t','depoK']) s[k] = say(d[k], s[k]);
  for(const u of UP) s.up[u.id] = clamp(Math.floor(say(d.up && d.up[u.id], 0)), 0, u.max);
  if(d.v === 2){
    portOku(typeof d.port === 'string' ? d.port : ''); for(const k of ['fan','tamir','goster']) if(typeof d[k] === 'string' && /^[01]*$/.test(d[k])) s[k] = d[k];
    if(typeof d.duz === 'string') for(let i = 0; i < N; i++) duzgun[i] = d.duz[i>>2] ? parseInt(d.duz[i>>2],16) >> (i&3) & 1 : 0;
    if(Array.isArray(d.klima)) s.klima = d.klima.filter(k => k && [k.x,k.z,k.y,k.b].every(Number.isFinite) && k.b >= 0 && k.b < NB).map(k => ({x:k.x, z:k.z, y:k.y, b:Math.floor(k.b), f:k.f ? 1 : 0}));
  } else {                                                       // eski salonlardan gelen kayıt: yedeği saklanır, kazanılanlar yeni salona taşınır
    try{ localStorage.setItem('kordugum.eski.' + HESAP.ukey(USER), ham); }catch(e){}
    let n = Math.min(Math.floor(say(d.adet,0)), 12000), i = 0; while(n > 0){ const b = i%NB, p = Math.floor(i/NB), x = b*BP + p; if(p >= BP){ i = 0; continue; } const e = Math.min(n, 5, CAP-cnt[x]); cnt[x] += e; n -= e; i++; }
    s.bitti = 0; s.tasindi = say(d.adet,0) > 0; }
  return s;
}
function save(){
  if(window.__nosave || !USER || !S || TK) return;                 // takım oyununun durumu odada saklanır
  S.port = portYaz(); let h = ''; for(let i = 0; i < N; i += 4) h += (duzgun[i] | duzgun[i+1]<<1 | duzgun[i+2]<<2 | duzgun[i+3]<<3).toString(16); S.duz = h;
  S.fan = FAN.map(f => f.on ? 1 : 0).join(''); S.tamir = RAF.map(r => r.bozuk && !r.hasar ? 1 : 0).join(''); S.klima = KL.map(k => ({x:+k.x.toFixed(2), z:+k.z.toFixed(2), y:+k.y.toFixed(3), b:k.b, f:k.fis ? 1 : 0})); S.t = Date.now(); delete S.tasindi;
  try{ localStorage.setItem(saveKey(), JSON.stringify(S)); }catch(e){}
}
const lv = id => S.up[id] || 0, cost = u => Math.round(u.c*Math.pow(u.k, lv(u.id)));
const TUTAM = () => Math.pow(2, lv('tutam'));                    // elle tutulan bir kablo kaç hat taşır

/* ================== SAHNE ================== */
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
let PR = Math.min(devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(PR); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement); const canvas = renderer.domElement;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a121c); scene.fog = new THREE.Fog(0x0a121c, 30, 95);
const cam = new THREE.PerspectiveCamera(72, 1, .05, 120); cam.rotation.order = 'YXZ'; scene.add(cam);
const hemi = new THREE.HemisphereLight(0xb9d4ee, 0x39404e, .85); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dc, 1.05); sun.position.set(9, 30, 12); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left:-18, right:18, top:18, bottom:-18, near:4, far:55}); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(sun);
let sehir = null;
function resize(){ renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth/innerHeight; cam.updateProjectionMatrix(); if(sehir){ sehir.cam.aspect = cam.aspect; sehir.cam.updateProjectionMatrix(); } }
addEventListener('resize', resize); resize();

const lin = h => new THREE.Color(h).convertSRGBToLinear(), V = (x,y,z) => new THREE.Vector3(x,y,z), css = h => '#' + h.toString(16).padStart(6, '0');
function ctex(w, h, draw, rep){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if(rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const yazi = (g, b, w = 700) => { g.font = w + ' ' + b + 'px system-ui,sans-serif'; };
const ZERO = new THREE.Matrix4().makeScale(0,0,0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _p = V(), _s = V();
const mat4 = (x,y,z,sx=1,sy=1,sz=1,ry=0) => new THREE.Matrix4().compose(V(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)), V(sx,sy,sz));
const kutu = new THREE.BoxGeometry(1,1,1);
function toplu(geo, mat, ms, renkler){ const m = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((a,i) => { m.setMatrixAt(i,a); if(renkler) m.setColorAt(i, renkler[i]); }); m.frustumCulled = false; scene.add(m); return m; }

const ALT = 35, HR = ALT/Math.cos(Math.PI/8), WH = 12, TRAY = 4.05, DH = 6.2, DR = 13.6, RSIRA = 3.3, RILK = 21.4, RARA = 2.15, PANR = 33.6, GIRIS = 18.4;
const REG = BOLGE.map((B, b) => { const al = b*TAU/NB; return {al, d:V(Math.cos(al),0,Math.sin(al)), yan:V(-Math.sin(al),0,Math.cos(al))}; });
const yer = (b, r, t, y = 0) => { const R = REG[b]; return V(R.d.x*r + R.yan.x*t, y, R.d.z*r + R.yan.z*t); };
const bolgede = (x, z) => { let b = Math.round(Math.atan2(z,x)/(TAU/NB)); b = (b+NB)%NB; const R = REG[b]; return {b, r:x*R.d.x+z*R.d.z, t:x*R.yan.x+z*R.yan.z}; };
const DON = REG.map(R => Math.atan2(-R.d.x, -R.d.z));            // merkeze bakan yön

/* --- salon --- */
{
  const fl = ctex(512, 512, (g,w) => { g.fillStyle = '#56626f'; g.fillRect(0,0,w,w);
    for(let y = 0; y < 2; y++) for(let x = 0; x < 2; x++){ const X = x*256, Y = y*256; g.fillStyle = (x+y)%2 ? '#5d6a76' : '#515d69'; g.fillRect(X+3, Y+3, 250, 250); g.strokeStyle = 'rgba(255,255,255,.06)'; g.strokeRect(X+8,Y+8,240,240); if(x === y){ g.fillStyle = '#2d363f'; for(let a = 0; a < 9; a++) for(let b = 0; b < 5; b++) g.fillRect(X+26+a*23, Y+30+b*42, 13, 26); } }
  }, [18,18]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(84, 84), new THREE.MeshPhongMaterial({map:fl, shininess:70, specular:0x161d24})); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
  const wt = ctex(512, 512, (g,w) => { g.fillStyle = '#3d4a59'; g.fillRect(0,0,w,w); g.strokeStyle = '#2a3542'; g.lineWidth = 5; for(const [x,y,a,b] of [[0,0,256,300],[256,0,256,300],[0,300,512,212]]) g.strokeRect(x,y,a,b); g.fillStyle = '#e0a23e'; g.fillRect(0,330,w,6); });
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(32, 1);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, WH, 8, 1, true), new THREE.MeshLambertMaterial({map:wt, side:THREE.BackSide})); wall.position.y = WH/2; wall.rotation.y = TAU/16; scene.add(wall);
  const roof = new THREE.Mesh(new THREE.CircleGeometry(HR+1, 8), new THREE.MeshLambertMaterial({color:lin(0x1b2530)})); roof.rotation.x = Math.PI/2; roof.position.y = WH; scene.add(roof);
  const metal = new THREE.MeshPhongMaterial({color:lin(0x3a4857), shininess:40}), koyu = new THREE.MeshPhongMaterial({color:lin(0x2b3642), shininess:30});
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, WH, 24), new THREE.MeshPhongMaterial({color:lin(0x4a5a6b), shininess:40})); core.position.y = WH/2; core.castShadow = true; scene.add(core);
  const kirisler = [], direkler = [], kolon = [];
  for(let i = 0; i < NB; i++){ const a = (i+.5)*TAU/NB, c = Math.cos(a), s = Math.sin(a);
    kirisler.push(mat4(c*18.5, WH-.6, s*18.5, 33, .7, .5, -a)); direkler.push(mat4(c*19.6, WH/2, s*19.6)); kolon.push(mat4(c*36.6, WH/2, s*36.6)); }
  toplu(kutu, koyu, kirisler); toplu(new THREE.CylinderGeometry(.55,.75,WH,12), metal, direkler).castShadow = true; toplu(new THREE.CylinderGeometry(1,1.2,WH,12), koyu, kolon);
  for(const [r,y] of [[17.5,WH-1.1],[9,WH-1.1]]){ const h = new THREE.Mesh(new THREE.TorusGeometry(r,.22,8,64), koyu); h.rotation.x = Math.PI/2; h.position.y = y; scene.add(h); }
  // yığının çevresinde sarı-siyah güvenlik halkası
  const sari = ctex(256, 32, (g,w,h) => { for(let x = -h; x < w; x += 32){ g.fillStyle = (x/32|0)%2 ? '#11161c' : '#e0a23e'; g.beginPath(); g.moveTo(x,0); g.lineTo(x+32,0); g.lineTo(x+32+h,h); g.lineTo(x+h,h); g.fill(); } }, [1,1]);
  const hk = []; for(let i = 0; i < 64; i++){ const a = i*TAU/64; hk.push(mat4(Math.cos(a)*15.6, .012, Math.sin(a)*15.6, 1.54, 1, .22, Math.PI/2-a)); } toplu(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), new THREE.MeshLambertMaterial({map:sari}), hk);
}
/* --- merkez göstergesi --- */
const coreCv = document.createElement('canvas'); coreCv.width = 2048; coreCv.height = 256; const coreTex = new THREE.CanvasTexture(coreCv); coreTex.encoding = THREE.sRGBEncoding;
{ const m = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 2.4, 48, 1, true), new THREE.MeshBasicMaterial({map:coreTex})); m.position.y = 8.9; scene.add(m);
  for(const y of [7.6, 10.2]){ const h = new THREE.Mesh(new THREE.TorusGeometry(3.3,.12,8,48), new THREE.MeshPhongMaterial({color:lin(0x2b3642)})); h.rotation.x = Math.PI/2; h.position.y = y; scene.add(h); } }

/* --- bölgelerin arasındaki köşeler: her biri farklı, yön bulmaya yarar --- */
const ENGEL = [];
{ const mt = (c, o = {}) => new THREE.MeshPhongMaterial({color:lin(c), shininess:30, ...o}), isikM = c => new THREE.MeshBasicMaterial({color:lin(c)});
  const koy = (g, geo, m, x, y, z, sx=1, sy=1, sz=1, ry=0) => { const o = new THREE.Mesh(geo, m); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.rotation.y = ry; g.add(o); return o; }, sil = (a,b,h) => new THREE.CylinderGeometry(a,b,h,20);
  const yap = [
    g => { const m = mt(0xd8a02e); koy(g,kutu,m,0,1.1,0,4.2,2.2,2); koy(g,kutu,mt(0x20272f),0,1.2,1.02,3.4,1.2,.06); for(const x of [-1.2,0,1.2]) koy(g,sil(.32,.32,.05).rotateX(Math.PI/2),isikM(x ? 0x45ffb0 : 0xffb545),x,1.35,1.08); koy(g,sil(.25,.25,3),mt(0x555f6a),1.5,3.2,-.4); },      // jeneratör
    g => { for(let i = 0; i < 6; i++) koy(g,kutu,mt(0x2f6fb0),-1.8+(i%3)*1.8,.7+Math.floor(i/3)*1.45,0,1.5,1.25,1.3); for(let i = 0; i < 6; i++) koy(g,kutu,isikM(0x58d6ff),-1.8+(i%3)*1.8,.95+Math.floor(i/3)*1.45,.67,1,.1,.03); },               // pil duvarı
    g => { for(const x of [-1.5,1.5]){ koy(g,sil(1.2,1.2,3.6),mt(0x7fa7bf,{shininess:90}),x,1.9,0); koy(g,new THREE.SphereGeometry(1.2,18,10),mt(0x7fa7bf,{shininess:90}),x,3.7,0); } koy(g,sil(.14,.14,3).rotateZ(Math.PI/2),mt(0xd8433c),0,1,1.1); },           // su tankları
    g => { koy(g,kutu,mt(0x8a5a34),0,1,0,4.4,.14,1.5); for(const x of [-2,2]) koy(g,kutu,mt(0x3a444f),x,.5,0,.14,1,1.3); koy(g,kutu,mt(0xc23b36),-1.3,1.35,0,1.1,.55,.7); koy(g,kutu,mt(0x20272f),.8,1.55,-.2,1.2,.85,.08); koy(g,kutu,isikM(0x6ff0c8),.8,1.55,-.15,1.08,.72,.02); koy(g,kutu,mt(0x4a5664),0,2.6,-.75,4.4,1.5,.1); for(let i = 0; i < 5; i++) koy(g,kutu,mt([0xe0a23e,0xd8433c,0x2f9fd8][i%3]),-1.7+i*.85,2.6,-.66,.14,.8,.06); },   // tamir tezgâhı
    g => { for(let i = 0; i < 5; i++){ const x = [-1.8,-.9,.1,1.2,2][i], h = [1.6,2.4,1.9,2.6,1.5][i]; koy(g,sil(.45,.32,.8),mt(0xb5653f),x,.4,(i%2)*.7); for(let k = 0; k < 5; k++) koy(g,new THREE.ConeGeometry(.5,h,5),mt(0x3f9f58),x+Math.cos(k*1.26)*.22,.8+h/2,(i%2)*.7+Math.sin(k*1.26)*.22).rotation.set(Math.sin(k*1.26)*.3,0,-Math.cos(k*1.26)*.3); } },                    // saksılar
    g => { for(const [x,y,z,s,c] of [[-1.4,.75,0,1.5,0xa9773f],[.3,.6,.3,1.2,0xb98a52],[1.7,.8,-.1,1.6,0x96683a],[-1.1,2,0,1,0xb98a52],[1.6,2.1,0,1,0xa9773f]]) koy(g,kutu,mt(c),x,y,z,s,s,s,(x*7)%1*.4); },                                                              // kasalar
    g => { koy(g,kutu,mt(0xd8433c),-1.5,1.2,0,1.4,2.4,1.1); koy(g,kutu,isikM(0xffe8c0),-1.6,1.45,.56,.9,1.4,.02); koy(g,kutu,mt(0x3d6fb0),1,.45,0,2.6,.5,1); koy(g,kutu,mt(0x3d6fb0),1,1,-.42,2.6,.8,.22); koy(g,kutu,mt(0x335d94),-.35,.75,0,.22,.6,1); koy(g,kutu,mt(0x335d94),2.35,.75,0,.22,.6,1); },                             // mola köşesi
    g => { for(let i = 0; i < 4; i++){ const o = koy(g,new THREE.TorusGeometry(.95,.3,10,28),mt([0xff8f2a,0x2fb9ff,0x3fdc74,0xb565ff][i]),-1.9+i*1.25,1.25,0); o.rotation.y = Math.PI/2; koy(g,sil(.75,.75,.5).rotateZ(Math.PI/2),mt(0x8a5a34),-1.9+i*1.25,1.25,0); } koy(g,sil(.09,.09,5.2).rotateZ(Math.PI/2),mt(0x9aa5b1),0,1.25,0); for(const x of [-2.5,2.5]) koy(g,kutu,mt(0x3a444f),x,.7,0,.15,1.4,1.2); },  // kablo makaraları
  ];
  yap.forEach((f,i) => { const a = (i+.5)*TAU/NB, g = new THREE.Group(); g.position.set(Math.cos(a)*28.5,0,Math.sin(a)*28.5); g.rotation.y = Math.atan2(-Math.cos(a),-Math.sin(a)); f(g); g.traverse(o => { if(o.isMesh) o.castShadow = true; }); scene.add(g); ENGEL.push([g.position.x, g.position.z, 2.9]); }); }

/* --- koridorlar: giriş takı, zemin ışığı, tavan lambası, tepsiler, pencere, panel --- */
const gecM = [], lambaM = [], tepM = [], tepK = [];
const simge = (g, b, x, y, s, c) => { g.save(); g.translate(x,y); g.scale(s,s); g.fillStyle = g.strokeStyle = c; g.lineWidth = .16; g.lineCap = g.lineJoin = 'round'; const B = (a,b2,c2,d) => g.fillRect(a,b2,c2,d), L = (...p) => { g.beginPath(); p.forEach((q,i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
  [() => { B(-.2,-.7,.4,1.4); B(-.7,-.2,1.4,.4); }, () => { L([-.8,0],[0,-.7],[.8,0]); B(-.5,0,1,.65); }, () => { g.beginPath(); g.moveTo(-.9,-.2); g.lineTo(0,-.6); g.lineTo(.9,-.2); g.lineTo(0,.2); g.fill(); B(-.45,.15,.9,.35); }, () => { B(-.8,-.6,1.6,.95); g.beginPath(); g.moveTo(-.4,.3); g.lineTo(-.5,.75); g.lineTo(.1,.3); g.fill(); },
   () => { B(-.35,-.8,.7,1.6); g.fillStyle = '#05080c'; for(const y2 of [-.5,0,.5]){ g.beginPath(); g.arc(0,y2,.17,0,TAU); g.fill(); } }, () => { g.beginPath(); g.moveTo(-.5,-.7); g.lineTo(.75,0); g.lineTo(-.5,.7); g.fill(); }, () => { B(-.8,0,1.6,.7); g.beginPath(); g.moveTo(-.8,0); g.lineTo(-.3,-.45); g.lineTo(-.3,0); g.lineTo(.2,-.45); g.lineTo(.2,0); g.fill(); B(.45,-.75,.25,.8); }, () => { B(-.7,-.1,1.4,.8); for(let i = 0; i < 4; i++){ g.beginPath(); g.arc(-.6+i*.4,-.1,.2,0,Math.PI); g.fill(); } B(-.8,-.5,1.6,.4); }][b](); g.restore(); };
BOLGE.forEach((B, b) => { const R = REG[b], c = lin(B.renk);
  for(const s of [-1,1]){ gecM.push(mat4(...yer(b,GIRIS+.6,s*3.3,1.9).toArray(), .5,3.8,.5,DON[b])); tepM.push(mat4(...yer(b,27.2,s*1.75,TRAY-.07).toArray(), 1.35,.05,13.2,DON[b])); for(let k = 0; k < 7; k++) tepK.push(mat4(...yer(b,21+k*2,s*1.75,TRAY+1.4).toArray(), .04,2.9,.04)); }
  gecM.push(mat4(...yer(b,GIRIS+.6,0,4.2).toArray(), 7.6,1.3,.5,DON[b]));
  const tab = new THREE.Mesh(new THREE.PlaneGeometry(7.2,1.15), new THREE.MeshBasicMaterial({map:ctex(1152,184,(g,w,h) => { g.fillStyle = css(B.renk); g.fillRect(0,0,w,h); g.fillStyle = '#05080c'; g.fillRect(8,8,w-16,h-16); simge(g,b,110,h/2,62,css(B.renk)); g.fillStyle = css(B.renk); g.textBaseline = 'middle'; yazi(g,130,800); g.fillText(B.h,215,h/2+8); g.fillStyle = '#f2f7fb'; yazi(g,92); g.fillText(B.ad,345,h/2+6); })})); tab.position.copy(yer(b,GIRIS+.33,0,4.2)); tab.rotation.y = DON[b]; tab.visible = !TK; scene.add(tab);
  R.yol = new THREE.Mesh(new THREE.PlaneGeometry(13.4,4.4), new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:.06, blending:THREE.AdditiveBlending, depthWrite:false})); R.yol.rotation.set(-Math.PI/2,0,-R.al); R.yol.position.copy(yer(b,26.3,0,.02)); R.yol.visible = !TK; scene.add(R.yol);
  R.kenar = new THREE.MeshBasicMaterial({color:0x222b35}); for(const s of [-1,1]){ const k = new THREE.Mesh(kutu, R.kenar); k.scale.set(13.6,.03,.07); k.rotation.y = -R.al; k.position.copy(yer(b,26.3,s*2.45,.02)); k.visible = !TK; scene.add(k); }
  R.lamba = new THREE.MeshBasicMaterial({color:0x2a333d}); for(let k = 0; k < 4; k++){ const l = new THREE.Mesh(kutu, R.lamba); l.scale.set(2.2,.08,.3); l.rotation.y = -R.al; l.position.copy(yer(b,21.5+k*3.2,0,7.4)); scene.add(l); const a = new THREE.Mesh(kutu, new THREE.MeshLambertMaterial({color:0x10161d})); a.scale.set(2.3,.14,.4); a.rotation.y = -R.al; a.position.copy(yer(b,21.5+k*3.2,0,7.5)); scene.add(a); }
  // şehir penceresi
  const cv = R.cv = document.createElement('canvas'); cv.width = 1024; cv.height = 420; R.tex = new THREE.CanvasTexture(cv); R.tex.encoding = THREE.sRGBEncoding; R.tex.anisotropy = 4;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(13,5.33), new THREE.MeshBasicMaterial({map:R.tex, fog:false})); scr.position.copy(yer(b,34.6,0,7.3)); scr.rotation.y = DON[b]; scene.add(scr);
  const cer = new THREE.Mesh(kutu, new THREE.MeshPhongMaterial({color:lin(0x222b36)})); cer.scale.set(13.5,5.8,.3); cer.position.copy(yer(b,34.8,0,7.3)); cer.rotation.y = DON[b]; scene.add(cer);
  // bağlantı paneli: kablonun öbür ucu buraya takılır
  const pb = new THREE.Mesh(kutu, cer.material); pb.scale.set(5.6,2.9,.5); pb.position.copy(yer(b,PANR+.28,0,1.55)); pb.rotation.y = DON[b]; scene.add(pb);
  const pc = R.pcv = document.createElement('canvas'); pc.width = 1024; pc.height = 512; R.ptex = new THREE.CanvasTexture(pc); R.ptex.encoding = THREE.sRGBEncoding; R.ptex.anisotropy = 4;
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.7), new THREE.MeshBasicMaterial({map:R.ptex})); pf.position.copy(yer(b,PANR+.02,0,1.55)); pf.rotation.y = DON[b]; scene.add(pf); R.panel = yer(b,PANR,0,1.5); });
{ const gec = new THREE.MeshPhongMaterial({color:lin(0x2d3845), shininess:40}); const tm = new THREE.MeshPhongMaterial({color:lin(0x5d6d7d), side:THREE.DoubleSide});
  if(!TK){ toplu(kutu, gec, gecM).castShadow = true; toplu(kutu, tm, tepM); toplu(kutu, gec, tepK); }
  else { const h = new THREE.Mesh(new THREE.RingGeometry(28.1,31.2,96).rotateX(-Math.PI/2), tm); h.position.y = 5.03; scene.add(h); const a = []; for(let i = 0; i < 48; i++){ const w = (i>>1)*TAU/24+.06, r = i%2 ? 31.15 : 28.15; a.push(mat4(Math.cos(w)*r,(WH+5)/2,Math.sin(w)*r,.05,WH-5,.05)); } toplu(kutu, gec, a); } }   // takım salonunda kablolar dolapların üstünden, tavandaki halka tepsiden dolaşır

/* --- katı cisimler: dolaplar, klimalar, köşe eşyaları, direkler. Oyuncu, örümcek ve kablolar içlerinden geçemez --- */
const DX = .9, DZ = .4, ONU = 1.5, KATI = [], KONUM = Array(NR).fill(null);          // KONUM: dolapların salondaki yeri
const kutuK = (x,z,ry,hx,hz,h) => ({x, z, ry, c:Math.cos(ry), s:Math.sin(ry), hx, hz, h}), silK = (x,z,R,h) => ({x, z, R, h});
for(let i = 0; i < NB; i++){ const a = (i+.5)*TAU/NB, c = Math.cos(a), n = Math.sin(a); KATI.push(kutuK(c*28.5,n*28.5,Math.atan2(-c,-n),2.55,1.15,[3.1,2.9,4.9,3.4,3.5,2.9,2.5,2.4][i]), silK(c*19.6,n*19.6,.72,WH)); ENGEL.push([c*19.6,n*19.6,1.1]);
  const p = yer(i,PANR+.28,0); KATI.push(kutuK(p.x,p.z,DON[i],2.8,.25,3)); if(!TK) for(const t of [-1,1]){ const q = yer(i,GIRIS+.6,t*3.3); KATI.push(kutuK(q.x,q.z,DON[i],.25,.25,3.8)); } }
KATI.push(silK(0,0,2.3,WH));
const varsayilan = ri => { const b = Math.floor(ri/DOLAP), k = ri%DOLAP, t = k < 5 ? -1 : 1, p = yer(b,RILK+(k%5)*RARA,t*RSIRA), Y = REG[b].yan; return kutuK(p.x,p.z,Math.atan2(-t*Y.x,-t*Y.z),DX,DZ,3); };
const konumCoz = v => { const a = String(v).split(',').map(Number); return a.length === 3 && a.every(Number.isFinite) && Math.hypot(a[0],a[1]) < 3700 ? Object.assign(kutuK(a[0]/100,a[1]/100,a[2]*Math.PI/180,DX,DZ,3),{t:String(v)}) : null; };
for(let i = 0; i < NR; i++) KONUM[i] = TK && RT < 0 ? TK.yer[i] != null ? konumCoz(TK.yer[i]) : null : varsayilan(i);
// aynı semtin birbirine değen dolapları bir küme olur; küme büyüdükçe sinyal artar
function kumeler(K){ const n = Array(NR).fill(0), g = new Set(); for(let i = 0; i < NR; i++) if(K[i] && !g.has(i)){ const q = [i]; g.add(i); for(let a = 0; a < q.length; a++){ const b = Math.floor(q[a]/DOLAP)*DOLAP; for(let j = b; j < b+DOLAP; j++) if(K[j] && !g.has(j) && Math.hypot(K[j].x-K[q[a]].x,K[j].z-K[q[a]].z) < 2.6){ g.add(j); q.push(j); } } for(const j of q) n[j] = q.length; } return n; }
const kumePay = n => 1+.03*Math.max(0,n-1);
// yürüyüş ızgarası: takım salonunda örümcekler yolu buradan bulur, yerleştirirken yolun kapanmadığına buradan bakılır
const IZ = .4, GN = 176, gi = v => Math.floor(v/IZ)+GN/2, gk = (x,z) => clamp(gi(z),0,GN-1)*GN+clamp(gi(x),0,GN-1), gx = c => (c%GN-GN/2+.5)*IZ, gz = c => (Math.floor(c/GN)-GN/2+.5)*IZ;
function izgara(ek, ic, yiksiz){ const G = new Uint8Array(GN*GN), boya = (K,m) => { const u = (K.R || Math.hypot(K.hx,K.hz))+m, a = gi(K.x-u), b = gi(K.x+u), c = gi(K.z-u), d = gi(K.z+u); for(let z = Math.max(0,c); z <= Math.min(GN-1,d); z++) for(let x = Math.max(0,a); x <= Math.min(GN-1,b); x++){ const dx = gx(z*GN+x)-K.x, dz = gz(z*GN+x)-K.z; if(K.R ? dx*dx+dz*dz < (K.R+m)**2 : Math.abs(dx*K.c-dz*K.s) < K.hx+m && Math.abs(dx*K.s+dz*K.c) < K.hz+m) G[z*GN+x] = 1; } };
  for(let c = 0; c < GN*GN; c++){ const x = gx(c), z = gz(c), L = bolgede(x,z); if(L.r > ALT-.5 || x*x+z*z < ic*ic) G[c] = 1; } for(const K of KATI) if(!yiksiz || !K.yik) boya(K,.3); for(const K of KONUM) if(K) boya(K,.3); for(const k of KL) boya(k.kati,.25); if(ek) boya(ek,.3); return G; }
const KOM = [1,-1,GN,-GN,GN+1,GN-1,-GN+1,-GN-1]; function yayil(G, bas){ const D = new Uint16Array(GN*GN), q = new Int32Array(GN*GN); let a = 0, b = 0; for(const c of bas) if(!D[c]){ D[c] = 1; q[b++] = c; } while(a < b){ const c = q[a++]; for(let k = 0; k < 8; k++){ const n = c+KOM[k]; if(n < 0 || n >= GN*GN || D[n] || G[n] || (k > 3 && (G[c+(KOM[k] > 0 ? GN : -GN)] || G[c+((KOM[k]+GN*2)%GN === 1 ? 1 : -1)]))) continue; D[n] = D[c]+1; q[b++] = n; } } return D; }
const yakinHucre = (G,x,z,m = 2) => { const o = [], c = gk(x,z); for(let a = -m; a <= m; a++) for(let b = -m; b <= m; b++){ const n = c+a*GN+b; if(n >= 0 && n < GN*GN && !G[n]) o.push(n); } return o; };
const onNokta = (K, u) => V(K.x+K.s*u,0,K.z+K.c*u);

/* --- soğutucular, dolaplar --- */
const RAF = [], FAN = [], KL = [], rackMat = new THREE.MeshPhongMaterial({color:lin(0x222b36), shininess:35});
const portX = i => ((i%PORT)%4 - 1.5)*.38, portY = i => 1.98 - Math.floor((i%PORT)/4)*.29, portPos = new Float32Array(N*3), portTur = new Uint8Array(N);
const etiket = i => BOLGE[Math.floor(i/BP)].h + (Math.floor(i%BP/PORT)+1) + '-' + (i%PORT+1), rafAd = r => BOLGE[r.b].h + (r.k+1), rafOf = i => RAF[Math.floor(i/PORT)], P = i => V(portPos[i*3], portPos[i*3+1], portPos[i*3+2]);
{ const r = mulberry(4242); for(let i = 0; i < N; i++){ const u = r(); portTur[i] = u < .62 ? 0 : u < .87 ? 1 : u < .975 ? 2 : 3; } }
const tapeMat = new THREE.MeshBasicMaterial({side:THREE.DoubleSide, map:ctex(512,150,(c,w,h) => { for(let x = -h; x < w+h; x += 52){ c.fillStyle = (x/52|0)%2 ? '#111' : '#ffb300'; c.beginPath(); c.moveTo(x,0); c.lineTo(x+52,0); c.lineTo(x+52-h,h); c.lineTo(x-h,h); c.fill(); } c.fillStyle = '#111'; c.fillRect(110,34,292,82); c.fillStyle = '#ffcf4a'; yazi(c,62,900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HASARLI',w/2,h/2+3); })}), tapeGeo = new THREE.PlaneGeometry(1.95,.42);
const hazeGeo = new THREE.BoxGeometry(1.98,2.96,.98), faceGeo = new THREE.PlaneGeometry(1.7,2.7);
const ledM = new THREE.InstancedMesh(new THREE.CircleGeometry(.034,10), new THREE.MeshBasicMaterial(), N), rafM = [], lampaM = [], barM = [], barBg = [];
for(let b = 0; b < NB; b++) for(let k = 0; k < DOLAP; k++){ const B = BOLGE[b], s = k < 5 ? -1 : 1, r = RILK + (k%5)*RARA, g = new THREE.Group(), KY = KONUM[b*DOLAP+k] || varsayilan(b*DOLAP+k); g.position.set(KY.x,0,KY.z); g.rotation.y = KY.ry; g.updateMatrixWorld(true);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshLambertMaterial({emissive:0xffffff, emissiveIntensity:.42, map:ctex(306,486,(c,w,h) => { c.fillStyle = '#0d1219'; c.fillRect(0,0,w,h); c.fillStyle = css(B.renk); c.fillRect(0,0,w,9); yazi(c,66,800); c.textBaseline = 'middle'; c.fillText(B.h+(k+1),15,47); yazi(c,23,600); c.fillStyle = '#c9d6e1'; c.textAlign = 'right'; c.fillText(B.ad,w-14,50); c.textAlign = 'center';
    for(let p = 0; p < PORT; p++){ const x = w/2+portX(p)/1.7*w, y = h-(portY(p)-.05)/2.7*h; c.strokeStyle = '#4c5b69'; c.lineWidth = 3; c.strokeRect(x-13,y-11,26,22); c.fillStyle = '#04070b'; c.fillRect(x-11,y-9,22,18); c.fillStyle = '#b7c5d1'; yazi(c,17); c.fillText(p+1,x-24,y); } })})); face.material.emissiveMap = face.material.map; face.position.set(0,1.4,.405); g.add(face);
  const tape = new THREE.Group(); for(const z of [.13,-.13]){ const t = new THREE.Mesh(tapeGeo,tapeMat); t.rotation.z = z; t.position.z = .43+(z > 0 ? .004 : 0); tape.add(t); } tape.position.y = 1.45; tape.visible = false; g.add(tape);
  const haze = new THREE.Mesh(hazeGeo, new THREE.MeshBasicMaterial({color:0xff3a1a, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false})); haze.position.y = 1.4; haze.visible = false; haze.renderOrder = 5; g.add(haze);
  scene.add(g); const ri = RAF.length, W = g.matrixWorld, ic = (x,y,z,sx,sy,sz) => mat4(x,y,z,sx,sy,sz).premultiply(W);
  rafM.push(ic(0,1.4,0,1.8,2.8,.8)); lampaM.push(ic(0,2.85,.34,1.5,.07,.07)); barBg.push(ic(.865,1.43,.415,.1,2.55,.03)); barM.push(W);
  for(const sx of [-.45,.45]) FAN.push({ri, on:false, toz:0, bot:false, w:ic(sx,2.8,-.04,1,1,1), pos:V(sx,2.95,-.04).applyMatrix4(W), don:0});
  RAF.push({b, k, s, ri, el:!benim(b), r, g, W, face, tape, haze, hasar:false, bozuk:false, isi:0, sicak:false, ariza:0, fis:-1, bot:false, n:0, pay:0, acik:0, duz:0, tam:false, sog:0, pos:g.position.clone(), on:onNokta(KY,TK ? 1.05 : 1.35), kPay:1});
  for(let p = 0; p < PORT; p++){ const i = ri*PORT+p; V(portX(p),portY(p),.42).applyMatrix4(W).toArray(portPos,i*3); ledM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(portX(p)+.1,portY(p)+.085,.412).premultiply(W)); ledM.setColorAt(i, new THREE.Color(0x1c242d)); } }
ledM.frustumCulled = false; scene.add(ledM); const rafGov = toplu(kutu, new THREE.MeshPhongMaterial({shininess:35}), rafM, RAF.map(r => lin(0x2a3440).lerp(lin(BOLGE[r.b].renk), .3))); rafGov.castShadow = true; const barGov = toplu(kutu, rackMat, barBg);
const lampM = toplu(kutu, new THREE.MeshBasicMaterial(), lampaM, RAF.map(() => new THREE.Color(0x333c46))), isiM = toplu(new THREE.BoxGeometry(.06,1,.04).translate(0,.5,0), new THREE.MeshBasicMaterial(), barM.map(() => ZERO), RAF.map(() => new THREE.Color(0x45ffb0)));
const bagM = toplu(kutu, new THREE.MeshLambertMaterial({color:0xf2f5f8}), Array(NR*2).fill(ZERO));                                                         // düzenli dolapların kablo bağları
const fanGov = toplu(new THREE.BoxGeometry(.64,.2,.64).translate(0,.1,0), new THREE.MeshPhongMaterial({color:lin(0x8b98a6), shininess:70}), FAN.map(() => ZERO)), fanDel = toplu(new THREE.CylinderGeometry(.28,.28,.01,24).translate(0,.2,0), new THREE.MeshBasicMaterial({color:0x05080c}), FAN.map(() => ZERO));
function birlestir(gs){ const pos = [], nor = [], ix = []; let o = 0; for(const g of gs){ pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for(const i of g.index.array) ix.push(i+o); o += g.attributes.position.count; } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3)); m.setIndex(ix); return m; }
const kanatG = birlestir([0,1,2].map(i => new THREE.BoxGeometry(.25,.014,.1).rotateX(.35).translate(.14,.215,0).rotateY(i*TAU/3))), fanKan = toplu(kanatG, new THREE.MeshPhongMaterial({shininess:40}), FAN.map(() => ZERO), FAN.map(() => new THREE.Color(0xc9d3dc)));
function fanKoy(j){ const m = FAN[j].on && KONUM[FAN[j].ri] ? FAN[j].w : ZERO; fanGov.setMatrixAt(j,m); fanDel.setMatrixAt(j,m); fanKan.setMatrixAt(j,m); fanGov.instanceMatrix.needsUpdate = fanDel.instanceMatrix.needsUpdate = fanKan.instanceMatrix.needsUpdate = true; }

// takım oyununda dolap konur, kaldırılır, taşınır: ona bağlı her şey birlikte gider
const YOK = V(0,-60,0); function rafTasi(ri){ const r = RAF[ri], K = KONUM[ri], g = r.g, w = r.W, ic = (x,y,z,sx,sy,sz) => K ? mat4(x,y,z,sx,sy,sz).premultiply(w) : ZERO; g.visible = !!K; if(K){ g.position.set(K.x,0,K.z); g.rotation.y = K.ry; } else g.position.copy(YOK); g.updateMatrixWorld(true);
  r.pos.copy(g.position); r.on = K ? onNokta(K,1.05) : YOK.clone(); rafGov.setMatrixAt(ri,ic(0,1.4,0,1.8,2.8,.8)); lampM.setMatrixAt(ri,ic(0,2.85,.34,1.5,.07,.07)); barGov.setMatrixAt(ri,ic(.865,1.43,.415,.1,2.55,.03));
  FAN.forEach((f,j) => { if(f.ri !== ri) return; const sx = j%2 ? .45 : -.45; f.w = mat4(sx,2.8,-.04).premultiply(w); f.pos.set(sx,2.95,-.04).applyMatrix4(w); fanKoy(j); });
  for(let p = 0; p < PORT; p++){ const i = ri*PORT+p; V(portX(p),portY(p),.42).applyMatrix4(w).toArray(portPos,i*3); ledM.setMatrixAt(i,K ? new THREE.Matrix4().makeTranslation(portX(p)+.1,portY(p)+.085,.412).premultiply(w) : ZERO); if(cnt[i]) layTidy(i,tB[i*TN*TRD] > 1e8 ? uT.value : tB[i*TN*TRD]); } bagGoster(r);
  for(const m of [rafGov,lampM,barGov,ledM]) m.instanceMatrix.needsUpdate = true; }
function dolapDegisti(){ kumeler(KONUM).forEach((n,i) => { RAF[i].kPay = kumePay(n); }); KL.forEach(klimaEtki); for(const b of bots) b.hdf = null; for(const h of held) if(h.i >= 0 && !h.uc && !KONUM[rafOf(h.i).ri]){ const i = siraPort(h.b,ayrilan()); if(i >= 0) h.i = i; } recalc(); heldChanged(); shDirty = true; }

/* --- hava tüpleri: yığından koridora kapsül üfler --- */
const tupMat = new THREE.MeshPhongMaterial({color:lin(0x9fd8ee), transparent:true, opacity:.26, shininess:110, specular:0xffffff, depthWrite:false, side:THREE.DoubleSide}), kapM = new THREE.InstancedMesh(new THREE.SphereGeometry(.17,10,8), new THREE.MeshBasicMaterial(), NB*8); kapM.frustumCulled = false; scene.add(kapM);
const TUP = BOLGE.map((B,b) => { const e = new THREE.CatmullRomCurve3([yer(b,11.5,3.5,.4),yer(b,14.3,4.3,1.2),yer(b,15.6,4.6,5.6),yer(b,19,3.4,6.4),yer(b,26,0,6.3),yer(b,31.5,0,6.2)]), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TubeGeometry(e,60,.24,12), tupMat));
  for(const t of [0,.22,.45,.7,1]){ const p = e.getPoint(t), h = new THREE.Mesh(new THREE.TorusGeometry(.26,.05,8,20), new THREE.MeshPhongMaterial({color:lin(B.renk)})); h.position.copy(p); h.lookAt(p.clone().add(e.getTangent(t))); g.add(h); }
  const k = new THREE.Mesh(new THREE.CylinderGeometry(.75,.9,1.1,18), new THREE.MeshPhongMaterial({color:lin(0xe0a23e), shininess:50})); k.position.copy(yer(b,15.7,5.7,.55)); g.add(k); g.visible = false; scene.add(g); for(let i = 0; i < 8; i++) kapM.setColorAt(b*8+i, lin(B.renk)); return {e, g, bir:0}; });

/* ================== KABLO GEOMETRİSİ ================== */
const _t = V(), _n = V(), _b = V();
function tube(c, co, n, r, rad, pos, nor, o){ _n.set(0,1,0);                       // merkez çizgisi c boyunca boru köşeleri yazar
  for(let i = 0; i < n; i++){ const a = co + Math.max(0,i-1)*3, b = co + Math.min(n-1,i+1)*3;
    _t.set(c[b]-c[a], c[b+1]-c[a+1], c[b+2]-c[a+2]); if(_t.lengthSq() < 1e-10) _t.set(0,0,1); _t.normalize(); _n.addScaledVector(_t, -_n.dot(_t)); if(_n.lengthSq() < 1e-4){ _n.set(_t.y,_t.z,_t.x); _n.addScaledVector(_t, -_n.dot(_t)); } _n.normalize(); _b.crossVectors(_t,_n);
    for(let k = 0; k < rad; k++){ const an = k/rad*TAU, cs = Math.cos(an), sn = Math.sin(an), j = o + (i*rad+k)*3, x = _n.x*cs+_b.x*sn, y = _n.y*cs+_b.y*sn, z = _n.z*cs+_b.z*sn; nor[j] = x; nor[j+1] = y; nor[j+2] = z; pos[j] = c[co+i*3]+x*r; pos[j+1] = c[co+i*3+1]+y*r; pos[j+2] = c[co+i*3+2]+z*r; } } }
function tubeIndex(count, n, rad){ const ix = new Uint32Array(count*(n-1)*rad*6); let q = 0; for(let c = 0; c < count; c++){ const o = c*n*rad; for(let i = 0; i < n-1; i++) for(let k = 0; k < rad; k++){ const a = o+i*rad+k, b = o+i*rad+(k+1)%rad, d = a+rad, e = b+rad; ix[q++]=a; ix[q++]=b; ix[q++]=d; ix[q++]=b; ix[q++]=e; ix[q++]=d; } } return ix; }
function catmull(pts, n, out, o){ const m = pts.length-1; for(let i = 0; i < n; i++){ const u = i/(n-1)*m, k = Math.min(m-1, Math.floor(u)), t = u-k, a = pts[Math.max(0,k-1)], b = pts[k], c = pts[k+1], d = pts[Math.min(m,k+2)], t2 = t*t, t3 = t2*t; for(let q = 0; q < 3; q++) out[o+i*3+q] = .5*(2*b[q] + (c[q]-a[q])*t + (2*a[q]-5*b[q]+4*c[q]-d[q])*t2 + (3*b[q]-a[q]-3*c[q]+d[q])*t3); } }
function bspline(pts, n, out, o){ const p = [pts[0],pts[0],...pts,pts[pts.length-1],pts[pts.length-1]], m = p.length-3; for(let i = 0; i < n; i++){ const u = i/(n-1)*m, k = Math.min(m-1, Math.floor(u)), t = u-k, w = 1-t, t2 = t*t, t3 = t2*t; for(let q = 0; q < 3; q++) out[o+i*3+q] = (w*w*w*p[k][q] + (3*t3-6*t2+4)*p[k+1][q] + (-3*t3+3*t2+3*t+1)*p[k+2][q] + t3*p[k+3][q])/6; } }

/* --- yığın: görünen kablolar bir kuyruktur; alınanın yerine yığının altından yenisi çıkar --- */
const HC = 900, HN = 54, HRD = 4, hVS = HN*HRD, hV = HC*hVS, hc = new Float32Array(HC*HN*3), gone = new Uint8Array(HC), knot = new Uint8Array(HC), busy = new Uint8Array(HC), hB = new Uint8Array(HC), hK = new Uint8Array(HC), hGeri = new Float32Array(HC), plugR = new Float32Array(HC), plugA = new Float32Array(HC);
const col = Array.from({length:HC}, () => new THREE.Color()), uH = {value:1}, uT = {value:0}, heapGeo = new THREE.BufferGeometry();
const hPos = new Float32Array(hV*3), hNor = new Float32Array(hV*3), hCol = new Float32Array(hV*3), hAo = new Float32Array(hV), hCy = new Float32Array(hV), hHide = new Uint8Array(hV);
for(const [n,a,s] of [['position',hPos,3],['normal',hNor,3],['color',hCol,3],['cy',hCy,1],['hid',hHide,1]]) heapGeo.setAttribute(n, new THREE.BufferAttribute(a,s)); heapGeo.setIndex(new THREE.BufferAttribute(tubeIndex(HC,HN,HRD),1));
function heapShader(s){ s.uniforms.uH = uH; s.vertexShader = 'attribute float cy; attribute float hid; uniform float uH;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, position.y + cy*(uH-1.0), position.z); if(hid > 0.5) transformed = vec3(0.0,-5.0,0.0);'); }
const heapMat = new THREE.MeshPhongMaterial({vertexColors:true, shininess:55, specular:0x3a3a3a}); heapMat.onBeforeCompile = heapShader;
const heap = new THREE.Mesh(heapGeo, heapMat); heap.castShadow = heap.receiveShadow = true; heap.frustumCulled = false; heap.customDepthMaterial = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}); heap.customDepthMaterial.onBeforeCompile = heapShader; scene.add(heap);
// yığının gövdesi: kabloların altındaki dolgu
const dolgu = new THREE.Mesh(new THREE.LatheGeometry(Array.from({length:25},(_,i) => new THREE.Vector2(Math.max(.001,1-i/24), 1-Math.pow(1-i/24,2))),64), new THREE.MeshLambertMaterial({map:ctex(2048,1024,(g,w,h) => { g.fillStyle = '#0c1015'; g.fillRect(0,0,w,h); const r = mulberry(9); g.lineWidth = 4; for(let i = 0; i < 5200; i++){ g.strokeStyle = css(BOLGE[Math.floor(r()*NB)].renk); g.globalAlpha = .12+.5*Math.pow(i/5200,2); const x = r()*w, y = r()*h; g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+r()*160-80,y+r()*70-35,x+r()*220-110,y+r()*90-45,x+r()*280-140,y+r()*110-55); g.stroke(); } })})); dolgu.receiveShadow = true; scene.add(dolgu);

const plugGeo = birlestir([[.12,.10,.17,.0],[.075,.065,.12,-.14]].map(([x,y,z,o]) => new THREE.BoxGeometry(x,y,z).translate(0,0,o))), tipGeo = new THREE.BoxGeometry(.088,.07,.08).translate(0,0,.122);
const plugMat = new THREE.MeshPhongMaterial({shininess:60, specular:0x444444}), tipMat = new THREE.MeshPhongMaterial({color:lin(0xe8dcc0), shininess:90, emissive:0x2a251c});
const plugs = new THREE.InstancedMesh(plugGeo, plugMat, HC), tips = new THREE.InstancedMesh(tipGeo, tipMat, HC), pFis = new THREE.InstancedMesh(plugGeo, plugMat, N), knots = new THREE.InstancedMesh(new THREE.TorusKnotGeometry(.1,.034,40,6,2,3), new THREE.MeshPhongMaterial({shininess:50}), HC);
for(const m of [plugs,tips,knots,pFis]){ m.frustumCulled = false; scene.add(m); } plugs.castShadow = true; for(let i = 0; i < N; i++) pFis.setColorAt(i, _c.set(0xffffff)); const ONE = V(1.2,1.2,1.2);
const plugWorld = (i, out) => out.set(hc[i*HN*3], hc[i*HN*3+1]*uH.value+.05, hc[i*HN*3+2]);
function placePlug(i){ if(gone[i]){ plugs.setMatrixAt(i,ZERO); tips.setMatrixAt(i,ZERO); knots.setMatrixAt(i,ZERO); return; }
  const o = i*HN*3; plugWorld(i,_p); _m.compose(_p, _q.setFromEuler(_e.set(.12, Math.atan2(hc[o]-hc[o+6], hc[o+2]-hc[o+8]), 0, 'YXZ')), ONE); plugs.setMatrixAt(i,_m); tips.setMatrixAt(i,_m);
  if(knot[i]){ _p.set(hc[o+6], hc[o+7]*uH.value+.1, hc[o+8]); _m.compose(_p,_q,ONE); knots.setMatrixAt(i,_m); } else knots.setMatrixAt(i,ZERO); }
let plugDirty = true, hideDirty = true, hLo = 1e9, hHi = 0;
function setGone(i, g){ gone[i] = g; hHide.fill(g, i*hVS, (i+1)*hVS); placePlug(i); plugDirty = hideDirty = true; }
const kacGorunur = () => { const k = TOPLAM-S.kablo; return k <= 0 ? 0 : Math.max(Math.min(24,k), Math.ceil((RT < 0 ? HC : HC*2/3)*Math.pow(k/TOPLAM,.6))); };
const bolgeKalan = b => { let n = 0; if(!benim(b)) return 0; for(let k = 0; k < DOLAP; k++){ const r = RAF[b*DOLAP+k]; if(!r.hasar) n += PORT*CAP-r.n; } return n; };
// yığının bir yarısı bizim, öbür yarısı rakibin: her üç uçtan biri rakip tarafta durur, ona dokunulmaz
const hEl = i => RT >= 0 && i%3 === 2;
function boya(i){                                              // yuvaya yeni bir kablo: bölgesi, türü ve rengi seçilir
  let T = 0; const a = []; for(let b = 0; b < NB; b++){ const k = REG[b].kal > 0 ? Math.sqrt(REG[b].kal) : 0; a.push(T += k); } const u = Math.random()*T; let b = a.findIndex(x => u < x); if(b < 0) b = Math.floor(Math.random()*NB); if(RT >= 0) b = (hEl(i) ? 1-RT : RT)*4+b%4;
  hB[i] = b; const v = Math.random(); hK[i] = v < .62 ? 0 : v < .87 ? 1 : v < .975 ? 2 : 3; knot[i] = Math.random() < .2 ? 1 : 0; const hsl = {}; _c.setHex(BOLGE[b].renk).getHSL(hsl);
  col[i].setHSL((hsl.h+(Math.random()-.5)*.03+1)%1, clamp(hsl.s*(.85+Math.random()*.15),0,1), clamp(hsl.l*(.8+Math.random()*.35),0,.8)).convertSRGBToLinear();
  const c = col[i]; for(let k = 0; k < HN; k++){ const se = hK[i] === 1 && k%4 < 1 ? .45 : hK[i] === 2 ? 1.5 : 1; for(let v2 = 0; v2 < HRD; v2++){ const j = (i*HN+k)*HRD+v2, q = hAo[j]*se; hCol[j*3] = c.r*q; hCol[j*3+1] = c.g*q; hCol[j*3+2] = c.b*q; } }
  plugs.setColorAt(i,c); knots.setColorAt(i,c); if(plugs.instanceColor) plugs.instanceColor.needsUpdate = knots.instanceColor.needsUpdate = true; hLo = Math.min(hLo,i*hVS); hHi = Math.max(hHi,(i+1)*hVS); }
function buildHeap(){ const rnd = mulberry(7930), pts = [], dome = r => Math.max(0, 1-Math.pow(r/DR,2))*DH;
  for(let i = 0; i < HC; i++){ let a = rnd()*TAU, r = Math.sqrt(72+rnd()*(190-72)); if(RT >= 0) a = TAU*(3/16+(hEl(i) ? 1-RT : RT)/2)+(a/TAU-.5)*Math.PI*.9; plugA[i] = a; plugR[i] = r; const lay = .45+.6*Math.pow(rnd(),.6), rr = .036; pts.length = 0; const put = (r,a,y) => pts.push([Math.cos(a)*r, Math.max(rr,y), Math.sin(a)*r]);
    put(r,a,dome(r)*1.02+.04); put(r-.3,a+(rnd()-.5)*.03,dome(r-.3)*1.02+.07); let dir = rnd() < .5 ? -1 : 1; const n = 7+Math.floor(rnd()*3);
    for(let k = 0; k < n; k++){ a += dir*(.15+rnd()*.42); if(rnd() < .25) dir = -dir; r = clamp(r+(rnd()-.55)*6.5, 3, 13.8); put(r,a,dome(r)*(lay > .8 || rnd() < .5 ? .97+rnd()*.07 : lay*(.85+rnd()*.25))+(rnd() < .25 ? rnd()*.6 : 0)+rr); } put(2.3,a,.3+rnd()*4.6);
    bspline(pts,HN,hc,i*HN*3); for(let k = 0; k < HN; k++) if(hc[(i*HN+k)*3+1] < rr) hc[(i*HN+k)*3+1] = rr; tube(hc,i*HN*3,HN,rr,HRD,hPos,hNor,i*hVS*3);
    for(let k = 0; k < HN; k++){ const q = i*HN+k, y = hc[q*3+1], top = dome(Math.hypot(hc[q*3],hc[q*3+2])); for(let v = 0; v < HRD; v++){ hCy[q*HRD+v] = y; hAo[q*HRD+v] = clamp(.22+.78*(y+.12)/(top+.14),.22,1); } } } }

/* --- takılı kablolar: panel → tavan tepsisi → dolap. Önce dağınık sarkar, düzenleyince hizalanır --- */
const TN = 34, TRD = 5, tV = N*TN*TRD, tc = new Float32Array(TN*3), tGeo = new THREE.BufferGeometry(), tPos = new Float32Array(tV*3), tNor = new Float32Array(tV*3), tCol = new Float32Array(tV*3), tA = new Float32Array(tV), tB = new Float32Array(tV).fill(1e9);
for(const [n,a,s] of [['position',tPos,3],['normal',tNor,3],['color',tCol,3],['aT',tA,1],['aB',tB,1]]) tGeo.setAttribute(n, new THREE.BufferAttribute(a,s)); tGeo.setIndex(new THREE.BufferAttribute(tubeIndex(N,TN,TRD),1));
const tMat = new THREE.MeshPhongMaterial({vertexColors:true, shininess:50, specular:0x333333});
tMat.onBeforeCompile = s => { s.uniforms.uT = uT;
  s.vertexShader = 'attribute float aT; attribute float aB; varying float vT; varying float vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vB = aB; if(aB > 1e8) transformed = vec3(0.0,-5.0,0.0);');
  s.fragmentShader = 'uniform float uT; varying float vT; varying float vB;\n' + s.fragmentShader.replace('void main() {', 'void main() { float bs = (uT - vB)/0.8; if(1.0 - vT > bs) discard;')
    .replace('#include <emissivemap_fragment>', 'float w = fract(vT*1.2 - uT*0.28 + fract(vB*7.31)); totalEmissiveRadiance += diffuseColor.rgb*(0.16 + 1.9*smoothstep(0.94, 0.985, w)*(1.0 - smoothstep(0.985, 1.0, w)) + 1.6*(1.0 - smoothstep(0.0, 2.2, bs)));'); };
const tidy = new THREE.Mesh(tGeo,tMat); tidy.frustumCulled = false; scene.add(tidy);
const chaikin = p => { const o = [p[0]]; for(let i = 0; i < p.length-1; i++){ const a = p[i], b = p[i+1]; o.push([0,1,2].map(q => a[q]*.75+b[q]*.25), [0,1,2].map(q => a[q]*.25+b[q]*.75)); } o.push(p[p.length-1]); return o; };
let tLo = 1e9, tHi = 0; const portRenk = i => { const b = Math.floor(i/BP), hsl = {}; _c.setHex(BOLGE[b].renk).getHSL(hsl); return _c.setHSL((hsl.h+((i*37%100)/100-.5)*.04+1)%1, hsl.s*.92, clamp(hsl.l*(.82+(i*53%100)/100*.3),0,.8)).convertSRGBToLinear(); };
const kalinlik = i => TUR[portTur[i]].r*(.42+.8*Math.sqrt(cnt[i]/CAP));
function layTidy(i, born){
  const raf = rafOf(i); if(!KONUM[raf.ri]){ tB.fill(1e9,i*TN*TRD,(i+1)*TN*TRD); tLo = Math.min(tLo,i*TN*TRD); tHi = Math.max(tHi,(i+1)*TN*TRD); fisKoy(i); return; }
  const q = (raf.k%5)*PORT+i%PORT, b = raf.b, w = raf.s*(1.75+(q%30-14.5)*.04), y = TRAY+Math.floor(q/30)*.05, at = (r,t,y) => yer(b,r,t,y).toArray(), loc = (x,y,z) => V(x,y,z).applyMatrix4(raf.W).toArray(), px = portX(i), py = portY(i), z = .47+(i%PORT>>2)*.014, u = k => ((i*97+k*61)%100)/100-.5;
  const son = duzgun[i] ? [loc(px+.1,TK ? 4.9 : y-.1,.95), loc(px+.11,3,z+.05), loc(px+.11,py+.22,z+.03), loc(px,py+.02,.66), loc(px,py,.5)]
    : [loc(clamp(px+u(1)*1.2,-.88,.88),TK ? 4.85 : y-.15,.95), loc(clamp(px+u(2)*1.7,-.88,.88),2.7,.76+u(3)*.26), loc(clamp(px+u(4)*1.9,-.88,.88),Math.max(.25,py-.15+u(5)*1.1),.78+u(6)*.26), loc(px+u(7)*.4,py-.25,.74), loc(px,py,.5)];
  const ornek = (p, n, o) => { for(let k = 0; k < n; k++){ const f = k/(n-1)*(p.length-1), j = Math.min(p.length-2,Math.floor(f)), t = f-j; for(let a = 0; a < 3; a++) tc[(o+k)*3+a] = p[j][a]*(1-t)+p[j+1][a]*t; } };
  if(!TK) ornek(chaikin(chaikin([at(PANR-.02,(q%30-14.5)*.16,.5+Math.floor(q/30)*.6), at(PANR-.45,(q%30-14.5)*.13,2.6), at(PANR-.5,w,y), at(raf.r+1.1,w,y), ...son])),TN,0);
  else {                                                       // panel → halka tepsi → dolabın üstü → önünden aşağı
    const Q = i%BP, hr = 28.45+(b%4)*.72+(Q%16)*.036, hy = (b > 3 ? 5.6 : 5.1)+Math.floor(Q/16)*.028, T = son[0], al = REG[b].al, pa = (r,a,y) => [Math.cos(a)*r,y,Math.sin(a)*r], hp = ((i*37)%PORT-11.5)*.03; let th = Math.atan2(T[2],T[0]), tr = Math.hypot(T[0],T[2]), yol = [];
    if(tr < 21.4){ const ka = (Math.floor(((th+TAU)%TAU)/(TAU/NB))+.5)*TAU/NB, d = angd(th,ka); if(Math.abs(d)*19.6 < 1.2){ th = ka+(d < 0 ? -1 : 1)*1.3/19.6; yol = [pa(21.6,th,4.95), pa(Math.min(18.2,tr+.2),th,4.95)]; } }   // direğin yanından dolaş
    const da = angd(th,al), n = clamp(Math.ceil(Math.abs(da)/.27),1,11), kay = (P,g) => [P[0]-Math.sin(th)*g,P[1],P[2]+Math.cos(th)*g];
    ornek(chaikin([at(PANR-.02,(Q%30-14.5)*.16,.5+Math.floor(Q/30)*.28), at(PANR-.45,(Q%30-14.5)*.1,2.9), at(PANR-.7,(Q%16-7.5)*.05,hy), pa(hr,al,hy)]),6,0);
    for(let k = 1; k <= n; k++) pa(hr,al+da*k/n,hy).forEach((v,a) => { tc[(5+k)*3+a] = v; }); ornek(chaikin(chaikin([pa(hr,th,hy), kay(pa(hr+(tr > hr ? .9 : -.9),th,4.97),hp), ...yol.map(P => kay(P,hp)), ...son])).slice(1),TN-6-n,6+n); }
  const o = i*TN*TRD, c = portRenk(i); tube(tc,0,TN,kalinlik(i),TRD,tPos,tNor,o*3);
  for(let k = 0; k < TN; k++) for(let v = 0; v < TRD; v++){ const j = o+k*TRD+v; tA[j] = k/(TN-1); tB[j] = born; tCol[j*3] = c.r; tCol[j*3+1] = c.g; tCol[j*3+2] = c.b; }
  tLo = Math.min(tLo,o); tHi = Math.max(tHi,o+TN*TRD); fisKoy(i); }
function fisKoy(i, cik = 0){ if(!cnt[i] || !KONUM[rafOf(i).ri]) pFis.setMatrixAt(i,ZERO); else { _m.compose(_p.set(portX(i),portY(i)-cik*.16,.5+cik*.22), _q.setFromEuler(_e.set(cik*.9,Math.PI,0)), _s.set(1,1,1)).premultiply(rafOf(i).W); pFis.setMatrixAt(i,_m); pFis.setColorAt(i,portRenk(i)); if(pFis.instanceColor) pFis.instanceColor.needsUpdate = true; } pFis.instanceMatrix.needsUpdate = true; }

/* ================== HALAT: çekince öbür ucu yığından çıkan kablo ================== */
const RN = 18, RS = 40, RL = 9; let heapFill = 1; const ropes = [];
// düğümü katı cismin dışına iter; geldiği yüzden geri çıkar ki öbür tarafa geçemesin. Kablo çok gerilirse cismin üstünden atlar.
const _it = [0,0,0]; function katiIt(K, px, py, pz, ox, oy, oz, m, gergin){ if(py >= K.h+m) return false; const dx = px-K.x, dz = pz-K.z; let ic;
  if(K.R){ const R = K.R+m, d = Math.hypot(dx,dz); if(d >= R) return false; const f = R/(d||1e-4); _it[0] = dx*f-dx; _it[1] = 0; _it[2] = dz*f-dz; return true; }
  const lx = dx*K.c-dz*K.s, lz = dx*K.s+dz*K.c, ax = K.hx+m, az = K.hz+m; if(Math.abs(lx) >= ax || Math.abs(lz) >= az) return false;
  if(gergin || oy >= K.h+m-.01){ _it[0] = _it[2] = 0; _it[1] = K.h+m-py; return true; }
  const ex = ox-K.x, ez = oz-K.z, qx = ex*K.c-ez*K.s, qz = ex*K.s+ez*K.c, dX = Math.abs(qx) >= ax-.002, dZ = Math.abs(qz) >= az-.002; let X = dX === dZ ? ax-Math.abs(lx) < az-Math.abs(lz) : dX, u = 0, w = 0;
  if(X) u = (dX ? Math.sign(qx) : Math.sign(lx)||1)*ax-lx; else w = (dZ ? Math.sign(qz) : Math.sign(lz)||1)*az-lz; _it[0] = u*K.c+w*K.s; _it[1] = 0; _it[2] = -u*K.s+w*K.c; return true; }
const _yk = []; function yakinKati(x){ let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for(let k = 0; k < RN*3; k += 3){ a = Math.min(a,x[k]); b = Math.max(b,x[k]); c = Math.min(c,x[k+2]); d = Math.max(d,x[k+2]); } _yk.length = 0; const bak = K => { if(!K) return; const u = (K.R || K.hx+K.hz)+.4; if(K.x > a-u && K.x < b+u && K.z > c-u && K.z < d+u) _yk.push(K); }; KATI.forEach(bak); KONUM.forEach(bak); for(const k of KL) bak(k.kati); return _yk; }
const heapY = (x,z) => { const r = x*x+z*z; return r < DR*DR ? (1-r/(DR*DR))*DH*uH.value*.96 : 0; };
class Rope{
  constructor(){ this.x = new Float32Array(RN*3); this.o = new Float32Array(RN*3); this.c = new Float32Array(RS*3); this.pts = Array.from({length:RN}, () => [0,0,0]); const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(RS*5*3); this.n = new Float32Array(RS*5*3);
    g.setAttribute('position', new THREE.BufferAttribute(this.p,3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n,3)); g.setIndex(new THREE.BufferAttribute(tubeIndex(1,RS,5),1)); this.mat = new THREE.MeshPhongMaterial({shininess:55, specular:0x3a3a3a}); this.mesh = new THREE.Mesh(g,this.mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.uc = new THREE.Group(); this.uc.add(new THREE.Mesh(plugGeo,this.mat), new THREE.Mesh(tipGeo,tipMat)); this.uc.scale.setScalar(1.35); this.hal = new THREE.Mesh(new THREE.RingGeometry(.2,.27,28).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, depthWrite:false})); scene.add(this.uc,this.hal); this.stop(); }
  basla(renk, r){ this.mat.color.copy(renk); this.hal.material.color.copy(renk); this.r = r; this.mesh.visible = true; this.bagli = null; this.a = null; this.sure = 0; this.ses = false; }
  start(i){ this.basla(col[i], TUR[hK[i]].r); this.takili = true; for(let k = 0; k < RN; k++){ const s = (i*HN+Math.round(k/(RN-1)*(HN-1)*.8))*3; this.x[k*3] = hc[s]; this.x[k*3+1] = hc[s+1]*uH.value; this.x[k*3+2] = hc[s+2]; } this.o.set(this.x); }
  serbest(p, q){ this.takili = false; for(let k = 0; k < RN; k++) for(let a = 0; a < 3; a++) this.x[k*3+a] = p.getComponent(a)+(q.getComponent(a)-p.getComponent(a))*k/(RN-1); this.o.set(this.x); }
  // A ucu: h (el) ya da port; B ucu: yığında sıkışık, yerde serbest ya da elde (e2)
  step(h, e2, dt){ const x = this.x, o = this.o, g = 9*dt*dt, e = (RN-1)*3; this.sure += dt; const A = h || this.a, son = this.takili || e2 ? RN-1 : RN;
    for(let k = 1; k < son; k++) for(let q = 0; q < 3; q++){ const j = k*3+q, v = (x[j]-o[j])*.9; o[j] = x[j]; x[j] += v-(q === 1 ? g : 0); }
    x[0] = A.x; x[1] = A.y; x[2] = A.z; if(e2){ x[e] = e2.x; x[e+1] = e2.y; x[e+2] = e2.z; }
    const uz = Math.hypot(A.x-x[e], A.y-x[e+1], A.z-x[e+2]); let cikti = false; if(this.takili && this.sure > .3 && uz > RL*.8){ this.takili = false; this.ses = true; cikti = true; }
    const L = (this.takili ? uz*1.05+.8 : e2 ? Math.max(RL, uz*1.04) : RL)/(RN-1), sabit = !!(this.takili || e2);
    const yk = yakinKati(x), m = this.r+.05; for(let it = 0; it < 7; it++){ if(yk.length && it === 4) this.carp(yk,m,son); for(let k = 0; k < RN-1; k++){ const a = k*3, b = a+3, dx = x[b]-x[a], dy = x[b+1]-x[a+1], dz = x[b+2]-x[a+2], l = Math.hypot(dx,dy,dz)||1e-6, f = (l-L)/l, wa = k === 0 ? 0 : k === RN-2 && sabit ? 1 : .5, wb = k === RN-2 && sabit ? 0 : k === 0 ? 1 : .5; x[a] += dx*f*wa; x[a+1] += dy*f*wa; x[a+2] += dz*f*wa; x[b] -= dx*f*wb; x[b+1] -= dy*f*wb; x[b+2] -= dz*f*wb; } }
    if(yk.length){ let u = 0; for(let k = 0; k < e; k += 3) u += Math.hypot(x[k+3]-x[k],x[k+4]-x[k+1],x[k+5]-x[k+2]); const ger = u/(L*(RN-1)); this.gergin = ger > (this.gergin ? 1.06 : 1.3); this.carp(yk,m,son); this.carp(yk,m,son); } else this.gergin = false;
    for(let k = 1; k < son; k++){ const j = k*3, y = this.r+heapY(x[j],x[j+2]); if(x[j+1] < y){ x[j+1] = y; o[j] += (x[j]-o[j])*.35; o[j+2] += (x[j+2]-o[j+2])*.35; } }
    for(let k = 0; k < RN; k++){ const p = this.pts[k]; p[0] = x[k*3]; p[1] = x[k*3+1]; p[2] = x[k*3+2]; } catmull(this.pts,RS,this.c,0); tube(this.c,0,RS,this.r,5,this.p,this.n,0); this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
    const v = !this.takili && !e2; this.uc.visible = this.hal.visible = v; if(v){ this.uc.position.set(x[e],x[e+1]+.05,x[e+2]); this.uc.rotation.y = Math.atan2(x[e]-x[e-3],x[e+2]-x[e-1]); this.hal.position.set(x[e],x[e+1]+.02,x[e+2]); this.hal.scale.setScalar(1+.25*Math.sin(uT.value*6)); } return cikti; }
  carp(yk, m, son){ const x = this.x, o = this.o; for(const K of yk){ for(let k = 1; k < son; k++){ const j = k*3; if(katiIt(K,x[j],x[j+1],x[j+2],o[j],o[j+1],o[j+2],m,this.gergin)){ x[j] += _it[0]; x[j+1] += _it[1]; x[j+2] += _it[2]; o[j+1] += (x[j+1]-o[j+1])*.35; } }
      for(let k = 0; k < RN-1; k++) for(const f of [.5,.25,.75]){ const j = k*3, i = j+3, g = 1-f; if(!katiIt(K,x[j]*g+x[i]*f,x[j+1]*g+x[i+1]*f,x[j+2]*g+x[i+2]*f,o[j]*g+o[i]*f,o[j+1]*g+o[i+1]*f,o[j+2]*g+o[i+2]*f,m*.8,this.gergin)) continue; const a = k > 0, b = k+1 < son, c = a && b ? 1 : 1/(a ? g : f); if(a){ x[j] += _it[0]*c; x[j+1] += _it[1]*c; x[j+2] += _it[2]*c; } if(b){ x[i] += _it[0]*c; x[i+1] += _it[1]*c; x[i+2] += _it[2]*c; } } } }
  ucYer(out){ const e = (RN-1)*3; return out.set(this.x[e],this.x[e+1]+.08,this.x[e+2]); }
  stop(){ this.mesh.visible = this.uc.visible = this.hal.visible = false; } }
const getRope = () => { const r = ropes.find(r => !r.mesh.visible); if(r) return r; ropes.push(new Rope()); return ropes[ropes.length-1]; };

/* ================== SES ================== */
let AC = null, master = null, noiseB = null, hum = null;
function audioOn(){ if(AC){ if(AC.state === 'suspended') AC.resume(); return; } try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ return; }
  master = AC.createGain(); master.gain.value = S.ses; master.connect(AC.destination); noiseB = AC.createBuffer(1,AC.sampleRate,AC.sampleRate); const d = noiseB.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
  hum = AC.createGain(); hum.gain.value = .05; hum.connect(master); const n = AC.createBufferSource(); n.buffer = noiseB; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 190; n.connect(f); f.connect(hum); n.start();
  [[98,.10],[146.8,.07],[220,.035]].forEach(([fr,v],i) => { const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); o.frequency.value = fr; g.gain.value = v; l.frequency.value = .05+i*.031; lg.gain.value = v*.7; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(hum); o.start(); l.start(); }); }
function noise(dur, type, f0, f1, vol, t = 0){ if(!AC) return; const T = AC.currentTime+t, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseB; s.loop = true; f.type = type; f.Q.value = 1.2; f.frequency.setValueAtTime(f0,T); f.frequency.exponentialRampToValueAtTime(f1,T+dur); g.gain.setValueAtTime(vol,T); g.gain.exponentialRampToValueAtTime(.0008,T+dur); s.connect(f); f.connect(g); g.connect(master); s.start(T,Math.random()*.5); s.stop(T+dur+.02); }
function tone(fr, dur, vol, type = 'sine', t = 0){ if(!AC) return; const T = AC.currentTime+t, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(.0001,T); g.gain.exponentialRampToValueAtTime(vol,T+.008); g.gain.exponentialRampToValueAtTime(.0005,T+dur); o.connect(g); g.connect(master); o.start(T); o.stop(T+dur+.03); }
const GAM = [0,2,4,7,9], nota = n => 293.66*Math.pow(2,(GAM[n%5]+12*Math.floor(n/5))/12);
const ses = { al(){ noise(.22,'bandpass',500,1700,.22); tone(180,.07,.1,'triangle'); }, uc(){ noise(.18,'bandpass',300,1500,.28); tone(nota(2),.18,.08,'triangle',.05); tone(nota(5),.25,.07,'triangle',.12); },
  tak(n, vol = 1){ noise(.035,'highpass',2600,4200,.35*vol); noise(.05,'bandpass',900,500,.4*vol,.03); tone(nota(Math.min(n,14)),.75,.13*vol,'sine',.04); tone(nota(Math.min(n,14))*2,.4,.035*vol,'sine',.04); },
  birak(){ noise(.14,'lowpass',900,200,.3); }, cozul(){ noise(.07,'bandpass',500+Math.random()*700,300,.1); }, coz(){ noise(.2,'bandpass',700,2400,.25); tone(440,.2,.09,'triangle'); }, adim(){ noise(.07,'lowpass',420,140,.12); }, satin(){ [0,2,4].forEach((n,i) => tone(nota(n+3),.3,.09,'triangle',i*.07)); }, yok(){ tone(140,.12,.08,'triangle'); },
  ariza(){ [0,.18].forEach(t => tone(330,.13,.06,'square',t)); }, onar(){ noise(.1,'highpass',2000,5000,.2); [4,7].forEach((n,i) => tone(nota(n),.4,.1,'sine',i*.09)); }, duzen(){ noise(.3,'bandpass',900,3000,.18); [0,2,4,7].forEach((n,i) => tone(nota(n),.5,.07,'sine',i*.05)); }, dolap(){ [0,2,4,5].forEach((n,i) => tone(nota(n),.9,.08,'triangle',i*.08)); }, bolge(){ [0,2,4,5,7,9,10].forEach((n,i) => { tone(nota(n),2,.09,'sine',i*.12); tone(nota(n)/2,2.4,.06,'triangle',i*.12); }); },
  semt(b){ noise(2.6,'bandpass',700,1300,.16,.1); noise(2.2,'bandpass',1500,1100,.1,.3); [0,2,4,7,9].forEach((n,i) => { tone(nota(n+b%5),1.6,.1,'triangle',i*.11); tone(nota(n+b%5)/2,2.2,.06,'sine',i*.11); }); }, patla(){ noise(.5,'lowpass',500,90,.3); noise(.5,'highpass',3000,6000,.05,.12); } };
/* gösteri müziği: yavaş bir akor dizisi */
let muzikT = null; function muzik(ac){ clearInterval(muzikT); muzikT = null; if(!ac) return; let k = 0; const A = [[0,4,7],[-3,0,4],[5,9,12],[7,11,14]], cal = () => { if(!AC) return; const c = A[k++%4]; c.forEach(n => { tone(146.83*Math.pow(2,n/12),2.6,.05,'triangle'); }); for(let i = 0; i < 8; i++) tone(293.66*Math.pow(2,(c[i%3]+(i > 4 ? 12 : 0))/12),.7,.045,'sine',i*.3); }; cal(); muzikT = setInterval(cal,2400); }

/* ================== OYUN DURUMU ================== */
const pl = {x:0, z:17, yaw:0, pitch:-.05, bob:0, step:0};
let held = [], yerde = [], bots = [], phase = 'menu', target = null, pressing = false, tik = false, shake = 0, sureli = 0, sureliK = '', combo = 0, comboT = 0, faultT = 80, gevT = 50, gelir = 0, hTarget = 1, saveT = 0, elKlima = null, termal = false, isiUyari = false, ucIpucu = 0;
const YERMAX = 14, regTam = b => REG[b].n >= BK, regDone = () => REG.reduce((a,R,b) => a+(R.n >= BK && benim(b)),0);
const bantC = () => Math.pow(1.25,lv('bant'))*Math.pow(2,lv('cam'))*Math.pow(1.15,regDone()), cap = () => 1+lv('aski');
const rafGelir = r => r.pay*.06*(1+(r.n ? r.duz/Math.max(1,r.acik) : 0)*(.25+.1*lv('bag')))*(r.tam ? 1.2 : 1)*r.kPay;
function recalc(){ let g = 0; for(const r of RAF) if(!r.el && !r.ariza && !r.sicak) g += rafGelir(r); gelir = g*bantC(); }
const heapLimit = () => Math.max(3.2, DR*Math.sqrt(Math.max(0,1-.7/(DH*uH.value)))), heapH = () => .09+.91*Math.pow(Math.max(0,kalanOran()),.55);
const yuzde = () => S.kablo/TOPLAM*100, yuzdeY = () => { const p = yuzde(); return '%' + (p >= 100 ? '100' : p < 1 ? p.toLocaleString('tr',{maximumFractionDigits:3}) : (Math.floor(p*100)/100).toLocaleString('tr')); };
function rebuild(){
  held.forEach(h => h.rope.stop()); yerde.forEach(h => h.rope.stop()); held = []; yerde = []; tB.fill(1e9); S.kablo = 0; REG.forEach(R => { R.n = 0; });
  const rnd = mulberry(338); RAF.forEach((r,ri) => { r.n = r.pay = r.acik = r.duz = 0; r.ariza = 0; r.isi = 0; r.sicak = r.bozuk = r.tam = false; r.bot = false; }); for(let b = 0; b < NB; b++){ const a = 2+Math.floor(rnd()*3), c = 6+Math.floor(rnd()*4); RAF[b*DOLAP+a].bozuk = RAF[b*DOLAP+c].bozuk = true; }
  for(let i = 0; i < N; i++){ const r = rafOf(i), c = cnt[i]; if(c){ r.n += c; r.pay += c*TUR[portTur[i]].pay; r.acik++; r.duz += duzgun[i]; } else duzgun[i] = 0; }
  RAF.forEach((r,ri) => { r.tam = r.n >= PORT*CAP; r.hasar = r.bozuk && S.tamir[ri] !== '1' && !r.n; REG[r.b].n += r.n; if(!r.el) S.kablo += r.n; hasarGoster(r); bagGoster(r); }); for(let i = 0; i < N; i++) if(cnt[i]) layTidy(i,-10-Math.random()*9); else pFis.setMatrixAt(i,ZERO); pFis.instanceMatrix.needsUpdate = true; tLo = 0; tHi = tV;
  FAN.forEach((f,j) => { f.on = S.fan[j] === '1'; f.toz = 0; f.bot = false; fanKoy(j); }); KL.forEach(k => scene.remove(k.g)); KL.length = 0; S.klima.forEach(k => { if(!TK){ const L = bolgede(k.x,k.z); if(Math.abs(L.t) > 1.85){ const p = yer(L.b,L.r,Math.sign(L.t)*1.85); k.x = p.x; k.z = p.z; } } klimaYap(k.x,k.z,k.y,k.b,k.f,k.id); });
  REG.forEach((R,b) => { R.kal = bolgeKalan(b); }); const g = kacGorunur(); for(let i = 0, n = 0; i < HC; i++){ gone[i] = hEl(i) ? 0 : n++ < g ? 0 : 1; hGeri[i] = 0; busy[i] = 0; boya(i); } hHide.fill(0); for(let i = 0; i < HC; i++) if(gone[i]) hHide.fill(1,i*hVS,(i+1)*hVS);
  uH.value = hTarget = heapH(); for(let i = 0; i < HC; i++) placePlug(i); plugDirty = hideDirty = true; for(let i = 0; i < N; i++) led(i); for(let b = 0; b < NB; b++){ drawCity(b); drawPanel(b); } drawCore(); dolguAyar(); recalc(); syncBots(); }
const dolguAyar = () => { const k = uH.value; dolgu.scale.set(DR*.965, DH*k*.9, DR*.965); dolgu.visible = heap.visible = kalanOran() > 0; };
function led(i){ const r = rafOf(i), f = cnt[i]/CAP; if(r.fis === i) _c.set(0xff3b2f); else if(!cnt[i]) _c.set(0x26303a); else if(r.sicak) _c.set(0xff3b2f); else if(r.ariza) _c.set(0xff9a1f); else if(f >= 1) _c.setHex(BOLGE[r.b].renk); else _c.set(0x1d7a58).lerp(_s2.set(0x6fffc4),f); ledM.setColorAt(i,_c.convertSRGBToLinear()); ledM.instanceColor.needsUpdate = true; } const _s2 = new THREE.Color();
const rafLed = r => { for(let p = 0; p < PORT; p++) led(r.ri*PORT+p); lamp(r); };
function lamp(r, c){ lampM.setColorAt(r.ri, _c.set(c != null ? c : r.hasar ? 0x5a1010 : r.sicak ? 0xff2a1a : r.ariza ? 0xffa01f : r.tam ? BOLGE[r.b].renk : 0x333c46).convertSRGBToLinear()); lampM.instanceColor.needsUpdate = true; }
function hasarGoster(r){ r.tape.visible = r.hasar; r.face.material.emissiveIntensity = r.hasar ? .07 : .42; lamp(r); }
function bagGoster(r){ const t = r.acik > 5 && r.duz === r.acik; for(const q of [0,1]) bagM.setMatrixAt(r.ri*2+q, t ? mat4(.1,[2.45,.9][q],.56,1.34,.06,.09).premultiply(r.W) : ZERO); bagM.instanceMatrix.needsUpdate = true; }
/* koridor sonundaki şehir penceresi: her bölgenin silueti farklıdır */
function drawCity(b){ const R = REG[b], g = R.cv.getContext('2d'), B = BOLGE[b], f = R.n/BK, rnd = mulberry(b*97+5), W = 1024, H = 420, c = css(B.renk), K = '#04080f'; R.cizildi = Math.floor(f*400);
  const sky = g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#070d18'); sky.addColorStop(1,f >= 1 ? '#3a5f88' : '#13243a'); g.fillStyle = sky; g.fillRect(0,0,W,H); g.fillStyle = 'rgba(255,255,255,.5)'; for(let i = 0; i < 50; i++) g.fillRect(rnd()*W,rnd()*190,2,2);
  const win = [], blok = (x,w,h) => { g.fillStyle = K; g.fillRect(x,H-h,w,h); for(let wx = x+9; wx < x+w-13; wx += 16) for(let wy = H-h+14; wy < H-16; wy += 23) win.push([wx,wy,rnd()]); }, dol = (...p) => { g.fillStyle = K; g.beginPath(); p.forEach((q,i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.fill(); }, on = t => f > t ? c : '#1b2431';
  let x = 0; while(x < W){ const w = 50+rnd()*60; blok(x,w-6,40+rnd()*70); x += w; }
  [() => { blok(360,300,215); blok(280,80,130); blok(660,90,150); g.fillStyle = on(.02); g.fillRect(494,222,32,84); g.fillRect(468,248,84,32); }, () => { for(let i = 0; i < 7; i++){ const X = 40+i*140; blok(X,100,105); dol([X-14,H-105],[X+50,H-170],[X+114,H-105]); } }, () => { blok(250,520,150); dol([430,H-150],[512,H-215],[594,H-150]); g.fillStyle = on(.02); g.beginPath(); g.arc(512,H-172,18,0,TAU); g.fill(); g.fillStyle = K; g.fillRect(800,H-230,6,230); g.fillStyle = on(.05); g.fillRect(806,H-230,62,38); }, () => { dol([490,H],[508,130],[516,130],[534,H]); g.strokeStyle = on(.02); g.lineWidth = 6; for(let i = 1; i < 5; i++){ g.globalAlpha = 1-i*.18; g.beginPath(); g.arc(512,130,i*34,-.7,.7); g.moveTo(512-Math.cos(.7)*i*34,130-Math.sin(.7)*i*34); g.arc(512,130,i*34,Math.PI+.7,Math.PI-.7,true); g.stroke(); } g.globalAlpha = 1; blok(200,120,180); blok(700,120,160); },
   () => { g.fillStyle = '#0d1520'; g.fillRect(0,H-120,W,16); for(let i = 0; i < 9; i++) g.fillRect(40+i*120,H-104,14,104); for(let i = 0; i < 5; i++){ g.fillStyle = '#1a2635'; g.fillRect(230+i*112,H-168,104,46); g.fillStyle = on(.03+i*.05); for(let k = 0; k < 4; k++) g.fillRect(238+i*112+k*24,H-158,17,18); } }, () => { g.fillStyle = K; g.beginPath(); g.ellipse(512,H-20,290,130,0,Math.PI,TAU); g.fill(); g.globalAlpha = .28; for(const s of [-1,1]) for(const a of [.2,.6]){ g.fillStyle = on(.02); g.beginPath(); g.moveTo(512+s*230,H-70); g.lineTo(512+s*230-s*Math.sin(a)*360-40,30); g.lineTo(512+s*230-s*Math.sin(a)*360+40,30); g.fill(); } g.globalAlpha = 1; },
   () => { for(let i = 0; i < 5; i++) dol([180+i*130,H-90],[180+i*130,H-170],[310+i*130,H-90]); blok(180,650,100); g.fillStyle = K; for(let i = 0; i < 3; i++) g.fillRect(250+i*70,130,32,260); g.fillStyle = f > .02 ? 'rgba(220,232,240,.4)' : 'rgba(0,0,0,0)'; for(let i = 0; i < 9; i++){ g.beginPath(); g.arc(266+(i%3)*70+Math.floor(i/3)*26,122-Math.floor(i/3)*36,16+Math.floor(i/3)*9,0,TAU); g.fill(); } }, () => { for(let i = 0; i < 6; i++){ blok(90+i*142,124,130); for(let k = 0; k < 5; k++){ g.fillStyle = f > i*.04 ? (k%2 ? '#eef4f9' : c) : (k%2 ? '#26313f' : '#1a2431'); g.fillRect(84+i*142+k*27,H-76,27,24); } } }][b]();
  win.sort((a,b) => a[2]-b[2]); const n = Math.round(Math.pow(f,.5)*win.length); win.forEach((w,i) => { g.fillStyle = i < n ? (w[2]*7%1 < .75 ? '#ffd98a' : c) : '#141c28'; g.fillRect(w[0],w[1],9,13); });
  g.fillStyle = 'rgba(4,8,14,.72)'; g.fillRect(0,0,W,96); g.fillStyle = c; yazi(g,80,800); g.textBaseline = 'middle'; g.fillText(B.h,28,50); g.fillStyle = '#eef4f9'; yazi(g,50); g.fillText(B.ad,108,50); g.textAlign = 'right'; yazi(g,42); g.fillText(f >= 1 ? 'çevrimiçi' : tam(R.n)+' / '+tam(BK),W-28,50); g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0,94,W,8); g.fillStyle = c; g.fillRect(0,94,W*f,8);
  R.tex.needsUpdate = true; R.yol.material.opacity = .05+.16*Math.pow(f,.4); R.kenar.color.setHex(B.renk).convertSRGBToLinear().multiplyScalar(R.n ? .25+.75*Math.pow(f,.4) : .06); R.lamba.color.set(0xf4f8ff).convertSRGBToLinear().multiplyScalar(R.n ? .35+.65*Math.pow(f,.3) : .05); }
function drawPanel(b){ const R = REG[b], c = R.pcv.getContext('2d'), B = BOLGE[b]; c.fillStyle = '#0b1118'; c.fillRect(0,0,1024,512); c.fillStyle = css(B.renk); c.fillRect(0,0,1024,12); simge(c,b,66,66,34,css(B.renk)); c.fillStyle = '#eaf1f7'; c.textBaseline = 'middle'; yazi(c,46,800); c.fillText('Bağlantı paneli',124,66); c.textAlign = 'right'; yazi(c,38); c.fillStyle = '#9fb0bf'; c.fillText(tam(R.n)+' hat',1000,66); c.textAlign = 'left';
  for(let i = 0; i < BP; i++){ const x = 24+(i%30)*32.8, y = 130+Math.floor(i/30)*46, f = cnt[b*BP+i]/CAP; c.fillStyle = '#04070b'; c.fillRect(x,y,27,36); if(f > 0){ c.fillStyle = css(B.renk); c.globalAlpha = .45+.55*f; const h = Math.max(5,28*f); c.fillRect(x+4,y+32-h,19,h); c.globalAlpha = 1; } } R.ptex.needsUpdate = true; R.pn = R.n; }
function drawCore(){ const g = coreCv.getContext('2d'); g.fillStyle = '#07111a'; g.fillRect(0,0,2048,256); g.textAlign = 'center'; g.textBaseline = 'middle'; for(let i = 0; i < 4; i++){ g.fillStyle = '#6ff0c8'; yazi(g,120,800); g.fillText(yuzdeY(),256+i*512,96); g.fillStyle = '#9fc4d8'; yazi(g,44,700); g.fillText(tam(S.kablo)+' kablo',256+i*512,196); } coreTex.needsUpdate = true; hemi.intensity = .85+.4*yuzde()/100; drawCore.n = S.kablo; }

/* --- kablo ekleme: dolu port taşarsa yanındakine, o da dolarsa bölgenin sıradaki dolabına geçer --- */
function siraPort(b, dolu){ let y = -1; if(!benim(b)) return -1; for(let k = 0; k < DOLAP; k++){ const r = RAF[b*DOLAP+k]; if(r.hasar || r.tam || !KONUM[r.ri]) continue; let en = -1, ea = 1e9; for(let p = 0; p < PORT; p++){ const i = r.ri*PORT+p; if(cnt[i] < CAP && !(dolu && dolu.has(i)) && cnt[i] < ea){ ea = cnt[i]; en = i; } } if(en >= 0){ y = en; break; } } return y; }
function ekle(i, n, kim){ const r0 = rafOf(i); let gercek = 0, pay = 0; const b0 = r0.b;
  while(n > 0 && i >= 0){ const r = rafOf(i), e = Math.min(n, CAP-cnt[i]); if(e > 0){ const ilk = !cnt[i], es = kalinlik(i); cnt[i] += e; n -= e; gercek += e; pay += e*TUR[portTur[i]].pay; r.n += e; r.pay += e*TUR[portTur[i]].pay; REG[r.b].n += e; REG[r.b].kal -= e; S.kablo += e;
      if(ilk){ r.acik++; duzgun[i] = 0; bagGoster(r); } if(ilk || kalinlik(i)-es > .006 || cnt[i] === CAP) layTidy(i, ilk ? uT.value : tB[i*TN*TRD]); led(i); if(r.n >= PORT*CAP && !r.tam){ r.tam = true; rafBitti.push(r); lamp(r); } }
    if(n > 0){ i = siraPort(r.b); if(i < 0) for(let b = 0; b < NB && i < 0; b++) i = siraPort((b0+b)%NB); } }
  return [gercek,pay]; }
const rafBitti = [];
// sabotaj: dolabın bir sırasını (dört port) söker, sigortasını attırır; sökülen hat sayısını döndürür
function kopar(ri, sira){ const r = RAF[ri]; let n = 0; for(let p = sira*4; p < sira*4+4; p++){ const i = ri*PORT+p, c = cnt[i]; if(!c) continue; n += c; r.pay -= c*TUR[portTur[i]].pay; r.acik--; r.duz -= duzgun[i]; cnt[i] = 0; duzgun[i] = 0; if(r.fis === i) r.fis = -1; tB.fill(1e9,i*TN*TRD,(i+1)*TN*TRD); tLo = Math.min(tLo,i*TN*TRD); tHi = Math.max(tHi,(i+1)*TN*TRD); fisKoy(i); led(i); }
  if(n){ r.n -= n; r.ariza = 1; r.bot = false; const R = REG[r.b]; R.n -= n; R.kal = bolgeKalan(r.b); R.kirli = R.pkirli = true; S.kablo -= n; bagGoster(r); rafLed(r); hTarget = heapH(); recalc(); ses.ariza(); } return n; }
// dolabın bütün kablolarını söker. Sökülenler kaybolmaz: o semte elle takılan her kablo, sökülenlerden bir portluğunu da geri takar.
function sok(ri){ const r = RAF[ri], n = r.n; if(!n) return; for(let p = 0; p < PORT; p++){ const i = ri*PORT+p; if(!cnt[i]) continue; cnt[i] = 0; duzgun[i] = 0; tB.fill(1e9,i*TN*TRD,(i+1)*TN*TRD); tLo = Math.min(tLo,i*TN*TRD); tHi = Math.max(tHi,(i+1)*TN*TRD); fisKoy(i); }
  r.n = r.pay = r.acik = r.duz = 0; r.tam = r.sicak = false; r.ariza = 0; r.fis = -1; const R = REG[r.b]; R.n -= n; R.kal = bolgeKalan(r.b); R.kirli = R.pkirli = true; S.kablo -= n; S.iade[r.b] += n; bagGoster(r); rafLed(r); hTarget = heapH(); dolguAyar(); recalc(); }
function connect(i, n, kim, carpU){ const once = S.kablo, r = rafOf(i), b = r.b, bOnce = REG.map(R => R.n >= BK); let carp = 1;
  if(kim === 'el'){ combo = comboT > 0 ? combo+1 : 0; comboT = 6+lv('ritim'); carp = 1+Math.min(combo,12)*.1*(1+lv('ritim')*.6); ses.tak(combo); } else if(kim === 'bot'){ const d = Math.hypot(r.pos.x-pl.x,r.pos.z-pl.z); if(d < 14) ses.tak(Math.floor(Math.random()*6),.4*(1-d/14)); } else if(kim === 'uzak') carp = carpU;
  const deger = pay => pay*4*bantC()*carp*Math.pow(1.5,lv('prim')); if(kim === 'el' && uydu()){ NET.iste(['t',i,n,+carp.toFixed(2)]); return deger(n*TUR[portTur[i]].pay); }
  if(TK && (kim === 'el' || kim === 'uzak') && S.iade[b] > 0){ let bos = -n; for(let k = 0; k < DOLAP; k++){ const q = RAF[b*DOLAP+k]; if(KONUM[q.ri] && !q.hasar) bos += PORT*CAP-q.n; } const e = clamp(Math.min(S.iade[b],CAP),0,Math.max(0,bos)); S.iade[b] -= e; n += e; }
  const [g,pay] = ekle(i,n,kim), yeniK = g ? clamp((S.kablo-Math.max(once,S.tepe || 0))/g,0,1) : 0, odul = deger(pay)*yeniK; kazan(odul); hTarget = heapH(); recalc();
  if(Math.floor(REG[b].n/BK*400) !== REG[b].cizildi || REG[b].n >= BK) REG[b].kirli = true; REG[b].pkirli = true; bildirim(once,bOnce); saveT = Math.min(saveT,3); return odul; }
function bildirim(once0, bOnce){ const once = Math.max(once0,S.tepe || 0), yeni_ = S.kablo > once; S.tepe = Math.max(once,S.kablo); const hed = HEDEF.find(h => once < h[0] && S.kablo >= h[0]), yeniB = REG.findIndex((R,j) => benim(j) && !bOnce[j] && R.n >= BK);
  if(S.kablo >= TOPLAM){ if(once < TOPLAM) bitir(); } else if(yeniB >= 0) bolgeBitti(yeniB); else if(hed){ ses.dolap(); if(!uydu()) kazan(gelir*40); toast(hed[1],'Ödül: '+fmt(gelir*40)+' sinyal',4); } else if(rafBitti.length){ const q = rafBitti[0]; ses.dolap(); if(!uydu() && yeni_) kazan(gelir*20); toast(rafAd(q)+' dolabı doldu','Bu dolabın geliri %20 arttı.',3); } rafBitti.length = 0; }
function kazan(v){ S.sinyal += v; S.toplam += v; }
function bolgeBitti(b){ ses.bolge(); toast(BOLGE[b].ad+' çevrimiçi',BOLGE[b].cevap+' Bütün gelir %15 arttı.',6); REG[b].kirli = true; const g = (S.goster || '0'.repeat(NB)).split(''); if(g[b] !== '1'){ g[b] = '1'; S.goster = g.join(''); if(RT < 0){ bekleyen = {tur:'bolge', b}; bekT = 1.6; } } }
let bekleyen = null, bekT = 0; function bitir(){ if(RT >= 0){ S.bitti = 1; return; } const ilk = !S.bitti || !!NET; S.bitti = 1; ses.bolge(); toast('Bütün şehir çevrimiçi',tam(TOPLAM)+' kablonun hepsi yerinde.',6); S.goster = '1'.repeat(NB); held.forEach(h => h.rope.stop()); yerde.forEach(h => h.rope.stop()); held = []; yerde = []; heldChanged(); if(ilk){ bekleyen = {tur:'final'}; bekT = 2.4; } for(let i = 0; i < HC; i++) if(!gone[i]) setGone(i,1); dolguAyar(); save(); }

/* --- elle taşıma --- */
function ayrilan(){ const a = [...held,...yerde].filter(h => h.i >= 0).map(h => h.i); return new Set(NET ? a.concat(NET.tutulan()) : a); }
function take(s){ const b = hB[s]; let i = siraPort(b,ayrilan()); if(i < 0) i = siraPort(b); if(i < 0 && TK){ const a = [...Array(DOLAP).keys()].map(k => RAF[b*DOLAP+k]).filter(r => !KONUM[r.ri]), r = a.find(r => !r.hasar) || a[0]; if(r) i = r.ri*PORT; } if(i < 0) return null; setGone(s,1); busy[s] = 1; const rope = getRope(); rope.start(s); return {s, i, b, n:TUTAM(), rope, uc:0, renk:col[s].clone()}; }
function yuvaBitti(s){ busy[s] = 0; knot[s] = 0; hGeri[s] = 1.2+Math.random()*2; }     // yuva boşaldı: birazdan yeni kablo çıkar
function giveBack(h){ h.rope.stop(); if(h.klima){ h.klima.tut = false; return; } busy[h.s] = 0; knot[h.s] = 0; hGeri[h.s] = 0; setGone(h.s,0); }
function yuvaTick(dt){ let g = 0; for(let s = 0; s < HC; s++) if(!gone[s] && !hEl(s)) g++; const ist = kacGorunur(); for(let s = 0; s < HC && g < ist; s++) if(hGeri[s] > 0 && (hGeri[s] -= dt) <= 0){ if(S.kablo >= TOPLAM) return; boya(s); setGone(s,0); g++; }
  if(g > ist+3) for(let s = HC-1; s >= 0 && g > ist; s--) if(hEl(s)) continue; else if(!gone[s] && !busy[s]){ setGone(s,1); hGeri[s] = 0; g--; } else if(gone[s] && hGeri[s] < 0) hGeri[s] = 0;
  if(RT >= 0){ const k = Math.pow(Math.max(0,1-rakipN()/TOPLAM),.6); for(let s = 2; s < HC; s += 3){ const y = s/HC < k ? 0 : 1; if(gone[s] !== y) setGone(s,y); } }
  if(g < ist-2) for(let s = 0; s < HC && g < ist; s++) if(gone[s] && !hEl(s) && !busy[s] && !(hGeri[s] > 0)){ boya(s); setGone(s,0); g++; } }
function bolgeRenkle(){ for(let s = 0; s < HC; s++) if(!gone[s] && !busy[s] && !hEl(s) && REG[hB[s]].kal <= 0){ boya(s); placePlug(s); plugDirty = true; } }

/* ================== ÖRÜMCEKLER ================== */
function yolBul(x, z, tx, tz){ const G = izgara(null,heapLimit()+.45); let h = yakinHucre(G,tx,tz,1); if(!h.length) h = yakinHucre(G,tx,tz,4); const D = yayil(G,h), b = yakinHucre(G,x,z,1).concat(yakinHucre(G,x,z,4)).filter(c => D[c]); if(!b.length) return []; let c = b[0]; const y = [c]; while(D[c] > 1){ let en = c; for(const k of KOM){ const n = c+k; if(n >= 0 && n < GN*GN && D[n] && D[n] < D[en]) en = n; } if(en === c) break; c = en; y.push(c); }
  const acik = (a,b) => { const X = gx(a), Z = gz(a), dx = gx(b)-X, dz = gz(b)-Z, n = Math.ceil(Math.hypot(dx,dz)/.15); for(let i = 0; i <= n; i++) if(G[gk(X+dx*i/n,Z+dz*i/n)]) return false; return true; }, o = []; let i = 0; while(i < y.length-1){ let j = Math.min(y.length-1,i+60); while(j > i+1 && !acik(y[i],y[j])) j--; i = j; o.push([gx(y[i]),gz(y[i])]); } return o; }
class Bot{
  constructor(n){ this.n = n; const g = this.g = new THREE.Group(), m = new THREE.MeshPhongMaterial({color:lin([0xdfe7ee,0xffd27a,0x9fe0ff][n%3]), shininess:80}), k = new THREE.MeshPhongMaterial({color:lin(0x2a333d)}), b = new THREE.Mesh(new THREE.SphereGeometry(.27,18,12),m); b.scale.set(1,.62,1.2); b.position.y = .42; g.add(b);
    this.eye = new THREE.Mesh(new THREE.SphereGeometry(.085,10,8), new THREE.MeshBasicMaterial({color:0x6ff0c8})); this.eye.position.set(0,.46,.3); g.add(this.eye); this.legs = []; for(let i = 0; i < 6; i++){ const s = i%2 ? 1 : -1, l = new THREE.Group(); l.position.set(s*.2,.42,(Math.floor(i/2)-1)*.2); const up = new THREE.Mesh(new THREE.BoxGeometry(.34,.045,.045),k), dn = new THREE.Mesh(new THREE.BoxGeometry(.045,.5,.045),k); up.position.x = s*.15; up.rotation.z = s*.5; dn.position.set(s*.33,-.16,0); dn.rotation.z = s*.18; l.add(up,dn); g.add(l); this.legs.push(l); }
    const a = RT < 0 ? n*2.4 : TAU*(3/16+RT/2)+(n%7-3)*.3; this.x = Math.cos(a)*15.5; this.z = Math.sin(a)*15.5; this.yaw = 0; this.ph = n; this.load = []; this.st = 'ara'; this.w = n*.2; this.hz = 0; scene.add(g); }
  yuru(gx, gz, dt){ const dx = gx-this.x, dz = gz-this.z, d = Math.hypot(dx,dz), v = 2.3*(1+.25*lv('motor'))*dt; if(d < .1+v) return true; this.x += dx/d*Math.min(v,d); this.z += dz/d*Math.min(v,d); this.yaw += angd(Math.atan2(dx,dz),this.yaw)*Math.min(1,dt*7); this.ph += v*5; return false; }
  yolGit(tx, tz, dt){ const h = Math.round(tx*4)+','+Math.round(tz*4); if(this.hdf !== h){ this.hdf = h; this.yol = yolBul(this.x,this.z,tx,tz); } const y = this.yol; if(y.length && this.yuru(y[0][0],y[0][1],dt)) y.shift(); return !y.length && this.yuru(tx,tz,dt); }
  git(tx, tz, b, dt){ if(TK) return this.yolGit(tx,tz,dt); const L = bolgede(this.x,this.z), r = Math.hypot(this.x,this.z); if(L.r > 18.2 && L.b !== b){ const p = Math.abs(L.t) > .6 && L.r > 20 ? yer(L.b,L.r-.8,0) : yer(L.b,16.6,0); this.yuru(p.x,p.z,dt); return false; }
    if(b >= 0){ const a = Math.atan2(this.z,this.x), da = angd(REG[b].al,a); if(L.r <= 18.2 && Math.abs(da) > .11){ const na = a+Math.sign(da)*Math.min(.3,Math.abs(da)); this.yuru(Math.cos(na)*16.5,Math.sin(na)*16.5,dt); return false; } }
    else { const a = Math.atan2(this.z,this.x), da = angd(Math.atan2(tz,tx),a); if(Math.abs(da) > .4){ const na = a+Math.sign(da)*.3, R = Math.max(heapLimit()+1.4,Math.min(16.5,r)); this.yuru(Math.cos(na)*R,Math.sin(na)*R,dt); return false; } } return this.yuru(tx,tz,dt); }
  pick(b){ let best = -1, bd = 1e9; const var_ = TK ? REG.map((R,q) => siraPort(q) >= 0) : null; const ok = lv('cene') > 0, a = Math.atan2(this.z,this.x); for(let i = 0; i < HC; i++){ if(gone[i] || busy[i] || hEl(i) || (knot[i] && !ok) || (b != null && hB[i] !== b) || REG[hB[i]].kal <= 0 || (var_ && !var_[hB[i]])) continue; const d = Math.abs(angd(plugA[i],a))*9+Math.abs(plugR[i]-13)*.6; if(d < bd){ bd = d; best = i; } } return best; }
  upd(dt){ this.w -= dt; const is = (pos, b, sure, f) => { if(this.git(pos.x,pos.z,b,dt)){ if(!this.hz){ this.hz = 1; this.w = sure; } else if(this.w <= 0){ this.hz = 0; f(); } } };
    if(this.st === 'ara'){ if(this.w <= 0){ let r;
        if(lv('usta') && (r = RAF.find(r => r.ariza && !r.bot && !r.el))){ r.bot = true; this.tgt = r; this.st = 'onar'; } else if(lv('usta') > 1 && (r = RAF.find(r => r.hasar && !r.bot && !r.el && KONUM[r.ri]))){ r.bot = true; this.tgt = r; this.st = 'tamir'; }
        else if(lv('temiz') && (r = FAN.find(f => f.on && f.toz > .55 && !f.bot && KONUM[f.ri]))){ r.bot = true; this.tgt = r; this.st = 'temiz'; } else if(lv('duz') && (r = RAF.find(r => r.acik > 7 && r.duz < r.acik-4 && !r.bot && !r.el))){ r.bot = true; this.tgt = r; this.st = 'duz'; }
        else { const i = this.pick(); if(i < 0) this.w = 1; else { this.want = i; busy[i] = 1; this.st = 'al'; this.hz = 0; } } } }
    else if(this.st === 'al'){ const i = this.want, R = Math.max(heapLimit()+1.1,plugR[i]+.3); is({x:Math.cos(plugA[i])*R,z:Math.sin(plugA[i])*R},-1,knot[i] ? 1.6 : .35,() => { const h = take(i); this.want = null; if(h) this.load.push(h); else busy[i] = 0; const n = this.load.length && this.load.length < 1+lv('sirt') ? this.pick(this.load[0].b) : -1; if(n >= 0){ this.want = n; busy[n] = 1; } else this.st = this.load.length ? 'tak' : 'ara'; }); }
    else if(this.st === 'tak'){ const h0 = this.load[0]; if(!KONUM[rafOf(h0.i).ri]){ const i = siraPort(h0.b); if(i < 0){ this.load.forEach(giveBack); this.load = []; this.st = 'ara'; return; } h0.i = i; this.hz = 0; } const r = rafOf(h0.i); is(r.on,r.b,.45,() => { const h = this.load.shift(); h.rope.stop(); yuvaBitti(h.s); connect(h.i,h.n,'bot'); if(!this.load.length) this.st = 'ara'; }); }
    else { const t = this.tgt, r = this.st === 'temiz' ? RAF[t.ri] : t; if(!KONUM[r.ri]){ t.bot = false; this.st = 'ara'; this.hz = 0; return; } is(r.on,r.b,{onar:1.3,tamir:4,temiz:.9,duz:1.4}[this.st],() => { if(this.st === 'onar'){ if(t.ariza) onar(t,true); } else if(this.st === 'tamir'){ if(t.hasar) tamirEt(t); } else if(this.st === 'temiz') temizle(t,true); else duzenle(t,true); t.bot = false; this.st = 'ara'; }); }
    this.g.position.set(this.x,Math.abs(Math.sin(this.ph*2))*.02,this.z); this.g.rotation.y = this.yaw; this.legs.forEach((l,i) => { l.rotation.y = Math.sin(this.ph*2+(i%2 ? 0 : Math.PI)+Math.floor(i/2)*2)*.3; }); this.eye.material.color.setHex(this.load.length ? BOLGE[this.load[0].b].renk : 0x6ff0c8);
    const yakin = Math.hypot(this.x-pl.x,this.z-pl.z) < 22; this.load.forEach((h,k) => { h.rope.mesh.material.visible = yakin; if(yakin) h.rope.step(_p.set(this.x,.68+k*.09,this.z),null,dt); h.rope.uc.visible = h.rope.hal.visible = false; }); } }
function syncBots(){ while(bots.length < lv('or')) bots.push(new Bot(bots.length)); TUP.forEach((t,b) => { t.g.visible = b < lv('tup'); }); }
function tupTick(dt){ const hiz = 1.2*Math.pow(2,lv('komp')); TUP.forEach((t,b) => { const ti = RT < 0 ? b : b-RT*4, on = ti >= 0 && ti < lv('tup') && REG.some(R => R.kal > 0); if(on && !uydu()){ t.bir += hiz*dt; if(t.bir >= Math.max(1,hiz*.5)){ let i = siraPort(b); for(let q = 0; q < NB && i < 0; q++) i = siraPort(q); const n = Math.floor(t.bir); t.bir -= n; if(i >= 0) connect(i,n,'tup'); } }
    for(let k = 0; k < 8; k++){ const f = (uT.value*(.16+.03*lv('komp'))+k/8)%1; if(on){ t.e.getPoint(f,_p); _m.makeTranslation(_p.x,_p.y,_p.z); kapM.setMatrixAt(b*8+k,_m); } else kapM.setMatrixAt(b*8+k,ZERO); } }); kapM.instanceMatrix.needsUpdate = true; }

/* ================== ARIZALAR ================== */
function arizaTick(dt){ if((faultT -= dt) < 0){ faultT = (95+Math.random()*70)*(1+.5*lv('sig')); const a = RAF.filter(r => r.acik >= 6 && !r.ariza && !r.hasar && !r.el); if(a.length && RAF.filter(r => r.ariza && !r.el).length < 3){ const r = a[Math.floor(Math.random()*a.length)]; r.ariza = 1; r.bot = false; rafLed(r); recalc(); ses.ariza(); } }
  if((gevT -= dt) < 0){ gevT = (60+Math.random()*60)*(1+.4*lv('sig')); const a = RAF.filter(r => r.acik >= 4 && !r.ariza && !r.hasar && !r.el); if(a.length){ const r = a[Math.floor(Math.random()*a.length)], q = []; for(let p = 0; p < PORT; p++) if(cnt[r.ri*PORT+p]) q.push(r.ri*PORT+p); r.ariza = 2; r.bot = false; r.fis = q[Math.floor(Math.random()*q.length)]; fisKoy(r.fis,1); rafLed(r); recalc(); ses.birak(); } } }
function onar(r, byBot){ if(!byBot && uydu()) NET.iste(['o',r.ri]); if(r.fis >= 0){ const i = r.fis; r.fis = -1; fisKoy(i); } r.ariza = 0; r.bot = false; rafLed(r); recalc(); const o = Math.max(40,gelir*12); kazan(o); if(!byBot){ ses.onar(); pop('+'+fmt(o)); } }
function tamirEt(r, uzak){ if(!uzak && uydu()){ NET.iste(['h',r.ri]); return; } r.hasar = false; r.bot = false; hasarGoster(r); REG[r.b].kal = bolgeKalan(r.b); ses.dolap(); kazan(Math.max(200,gelir*25)); toast(rafAd(r)+' tamir edildi','Artık kablo alabilir.',3); saveT = Math.min(saveT,1.5); }
function duzenle(r, byBot){ if(!byBot && uydu()) NET.iste(['z',r.ri]); for(let p = 0; p < PORT; p++){ const i = r.ri*PORT+p; if(cnt[i] && !duzgun[i]){ duzgun[i] = 1; layTidy(i,byBot ? tB[i*TN*TRD] : uT.value-.45+p*.02); } } r.duz = r.acik; bagGoster(r); recalc(); if(!byBot){ ses.duzen(); pop('Düzenlendi: gelir +%'+Math.round(25+10*lv('bag'))); } saveT = Math.min(saveT,2); }
/* devre kartı bulmacası: parçaları döndür, akım soldan sağa geçsin */
const DK = {en:5, boy:3}; let devre = null;
function devreAc(r){ const {en,boy} = DK, h = Array.from({length:en*boy}, () => ({t:Math.random() < .5 ? 'I' : 'L', d:Math.floor(Math.random()*4)})), y0 = Math.floor(Math.random()*boy); let y = y0; // yol: her sütunda düz ya da kıvrılarak ilerler
  for(let x = 0; x < en; x++){ const y2 = x === en-1 || Math.random() < .35 ? y : Math.floor(Math.random()*boy); if(y2 === y) h[y*en+x].t = 'I'; else { h[y*en+x].t = 'L'; h[y2*en+x].t = 'L'; for(let k = Math.min(y,y2)+1; k < Math.max(y,y2); k++) h[k*en+x].t = 'I'; } y = y2; }
  devre = {r, h, y0, y1:y}; if(devreYol().ok) for(const p of h) p.d++; setPhase('devre'); devreCiz(); }
const YON = [[0,-1],[1,0],[0,1],[-1,0]], acik = p => p.t === 'I' ? [(p.d+1)%4,(p.d+3)%4] : [p.d%4,(p.d+1)%4];
function devreYol(){ const {en,boy} = DK; let x = 0, y = devre.y0, gel = 3; const g = new Set(); for(let n = 0; n < 40; n++){ if(x < 0 || y < 0 || x >= en || y >= boy || g.has(y*en+x)) return {g, ok:x === en && y === devre.y1 && gel === 3}; const a = acik(devre.h[y*en+x]); if(!a.includes(gel)) return {g, ok:false}; g.add(y*en+x); const c = a[0] === gel ? a[1] : a[0]; x += YON[c][0]; y += YON[c][1]; gel = (c+2)%4; } return {g, ok:false}; }
function devreCiz(){ const {en,boy} = DK, Y = devreYol(), B = BOLGE[devre.r.b], c = css(B.renk); $('dT').textContent = rafAd(devre.r)+' devre kartı'; let s = `<rect x="0" y="${devre.y0*80+32}" width="40" height="16" fill="${c}"/><rect x="${40+en*80}" y="${devre.y1*80+32}" width="40" height="16" fill="${Y.ok ? c : '#3a4653'}"/>`;
  devre.h.forEach((p,i) => { const x = 40+(i%en)*80, y = Math.floor(i/en)*80, k = Y.g.has(i) ? c : '#546272', yol = p.t === 'I' ? 'M0 40H80' : 'M40 0V40H80'; s += `<g class="pr" data-i="${i}" transform="translate(${x} ${y})"><rect x="3" y="3" width="74" height="74" rx="9" fill="#16202b" stroke="#2c3947"/><g transform="rotate(${p.d%4*90} 40 40)"><path d="${yol}" fill="none" stroke="${k}" stroke-width="15" stroke-linejoin="round"/></g><circle cx="40" cy="40" r="5" fill="#0b1118"/></g>`; }); $('dS').innerHTML = s;
  if(Y.ok && !devre.ok){ devre.ok = true; ses.onar(); const r = devre.r; setTimeout(() => { if(phase === 'devre'){ if(r.hasar) tamirEt(r); setPhase('play'); } },650); } }
$('dS').onclick = e => { const g = e.target.closest('.pr'); if(!g || !devre || devre.ok) return; devre.h[+g.dataset.i].d++; ses.cozul(); tone(260+Math.random()*60,.06,.05,'triangle'); devreCiz(); }; $('dX').onclick = () => setPhase('play');

/* ================== ISI, SOĞUTUCU, KLİMA ================== */
const fanN = () => FAN.reduce((a,f) => a+f.on,0), bosYuva = r => FAN.findIndex(f => f.ri === r.ri && !f.on), fanFiyat = () => Math.round(400*Math.pow(1.075,fanN())), klimaN = () => KL.length+S.depoK, klimaFiyat = () => Math.round(15000*Math.pow(1.6,klimaN())), klimaMax = () => 1+lv('priz');
const SOGUK = new THREE.Color(0x45ffb0), SICAK = new THREE.Color(0xff3b2f), TOZ = new THREE.Color(0x6b5a44), TEMIZ = new THREE.Color(0xc9d3dc), MAVI = new THREE.Color(0x2a6cff);
function isiTick(dt){ const mac = Math.pow(.85,lv('macun')), guc = 1+.2*lv('fan'), tz = Math.pow(.6,lv('filtre')), kg = 1+.3*lv('kguc'); for(const r of RAF) r.sog = .0035;
  FAN.forEach((f,j) => { if(!f.on) return; f.toz = Math.min(1,f.toz+dt/320*tz); RAF[f.ri].sog += .0075*guc*(1-.8*f.toz); f.don += dt*16*(1-.75*f.toz); if(Math.hypot(f.pos.x-pl.x,f.pos.z-pl.z) < 16){ _m.makeRotationY(f.don).premultiply(f.w); fanKan.setMatrixAt(j,_m); fanKan.instanceMatrix.needsUpdate = true; } });
  for(const k of KL) if(k.fis) for(const q of k.et) RAF[q[0]].sog += q[1]*.011*kg;
  for(const r of RAF){ if(r.el) continue; const yuk = r.sicak || r.ariza ? 0 : r.n/(PORT*CAP), dz = r.acik ? r.duz/r.acik : 0; r.isi = clamp(r.isi+(.021*Math.pow(yuk,.8)*mac*(1-.2*dz)-r.sog-(r.sicak ? .008 : 0))*dt,0,1);
    if(uydu()); else if(!r.sicak && r.isi >= 1){ r.sicak = true; rafLed(r); recalc(); ses.ariza(); toast(rafAd(r)+' aşırı ısındı','Soğuyana kadar gelir vermez. Soğutucu tak ya da klima çevir.',4); } else if(r.sicak && r.isi < .45){ r.sicak = false; rafLed(r); recalc(); }
    if(!isiUyari && r.isi > .5){ isiUyari = true; toast('Dolaplar ısınıyor','Dolaba bakıp E ile soğutucu tak. Atölyede salon kliması da var.',7); }
    const h = Math.max(.001,r.isi*2.5); if(KONUM[r.ri]) _m.makeScale(1,h,1).setPosition(.865,.18,.43).premultiply(r.W); else _m.copy(ZERO); isiM.setMatrixAt(r.ri,_m); isiM.setColorAt(r.ri,_c.copy(SOGUK).lerp(SICAK,clamp((r.isi-.3)/.6,0,1)).convertSRGBToLinear());
    if(termal){ r.haze.visible = true; r.haze.material.depthTest = false; r.haze.material.color.copy(MAVI).lerp(SICAK,clamp(r.isi*1.15,0,1)).convertSRGBToLinear(); r.haze.material.opacity = .6; r.haze.material.blending = THREE.NormalBlending; } else { const o = r.sicak ? .2+.12*Math.sin(uT.value*8) : clamp((r.isi-.7)/.3,0,1)*.16; r.haze.visible = o > .005; r.haze.material.depthTest = true; r.haze.material.blending = THREE.AdditiveBlending; r.haze.material.color.setHex(0xff3a1a); r.haze.material.opacity = o; } }
  isiM.instanceMatrix.needsUpdate = isiM.instanceColor.needsUpdate = true; if((isiTick.t = (isiTick.t||0)-dt) < 0){ isiTick.t = .5; FAN.forEach((f,j) => { if(f.on) fanKan.setColorAt(j,_c.copy(TEMIZ).lerp(TOZ,f.toz)); }); fanKan.instanceColor.needsUpdate = true; } }
function fanTak(r, uzak){ const j = bosYuva(r), c = fanFiyat(); if(NET && !uzak && j >= 0 && !NET.harcar(true)){ NET.oner('f'+r.ri); return false; } if(j < 0 || S.sinyal < c){ if(!uzak) ses.yok(); return false; } if(!uzak && uydu()){ NET.iste(['f',r.ri]); ses.satin(); return true; } S.sinyal -= c; FAN[j].on = true; FAN[j].toz = 0; fanKoy(j); if(!uzak){ ses.satin(); pop('Soğutucu takıldı'); } saveT = Math.min(saveT,1.5); return true; }
function temizle(f, byBot){ if(!byBot && uydu()) NET.iste(['c',FAN.indexOf(f)]); const R = byBot ? 3 : [.1,3,6,14][lv('hava')]; let n = 0; for(const q of FAN) if(q.on && (q === f || q.ri === f.ri || q.pos.distanceTo(f.pos) < R)){ if(q.toz > .3) n++; q.toz = 0; } if(!byBot){ const o = Math.max(20,gelir*2*Math.max(1,n)); kazan(o); noise(.5,'highpass',1200,5000,.25); ses.onar(); pop('+'+fmt(o)); } }
function klimaModel(seffaf){ const g = new THREE.Group(), m = (c,o = {}) => new THREE.MeshPhongMaterial({color:lin(c), shininess:60, transparent:seffaf, opacity:seffaf ? .45 : 1, ...o}), k = (mt,x,y,z,sx,sy,sz) => { const q = new THREE.Mesh(kutu,mt); q.position.set(x,y,z); q.scale.set(sx,sy,sz); g.add(q); return q; }, go = m(0xe6edf2), ko = m(0x26303a), mv = m(0x39b4e8);
  k(go,0,.98,0,1.05,1.7,.72); k(ko,0,1.22,.365,.86,.95,.02); for(let i = 0; i < 6; i++) k(go,0,.84+i*.15,.385,.84,.035,.05).rotation.x = -.5; k(mv,0,.42,.366,.86,.16,.02); k(ko,0,1.87,0,.6,.1,.4); for(const x of [-.4,.4]) for(const z of [-.25,.25]){ const t = new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.06,12).rotateZ(Math.PI/2),ko); t.position.set(x,.08,z); g.add(t); } g.lamba = k(new THREE.MeshBasicMaterial({color:0xff5040}),.36,1.75,.366,.08,.08,.02); return g; }
function klimaYap(x, z, y, b, fis, id){ const g = klimaModel(false); g.position.set(x,0,z); g.rotation.y = y; g.traverse(o => { if(o.isMesh) o.castShadow = true; }); scene.add(g); const k = {g, id:id || Math.random().toString(36).slice(2,8), x, z, y, b, fis:!!fis, tut:false, pos:V(x,1,z), et:[], kati:kutuK(x,z,y,.54,.38,1.95)}; KL.push(k); klimaEtki(k); return k; }
function klimaEtki(k){ k.et = []; const fx = Math.sin(k.y), fz = Math.cos(k.y); for(const r of RAF){ if(!KONUM[r.ri]) continue; const dx = r.pos.x-k.x, dz = r.pos.z-k.z, d = Math.hypot(dx,dz), c = (dx*fx+dz*fz)/(d||1); if(d < 8.5 && c > .25) k.et.push([r.ri,clamp(1.25-d/9,.3,1)*clamp(c*1.4,.4,1)]); } k.g.lamba.material.color.setHex(k.fis ? 0x45ffb0 : 0xff5040); }
// iki dikdörtgen üst üste mi (ayıran eksen)
function ortus(A, B, pay = 0){ const dx = B.x-A.x, dz = B.z-A.z, c = A.c*B.c+A.s*B.s, s = A.s*B.c-A.c*B.s, C = Math.abs(c), N_ = Math.abs(s); return Math.abs(dx*A.c-dz*A.s) < A.hx+B.hx*C+B.hz*N_+pay && Math.abs(dx*A.s+dz*A.c) < A.hz+B.hx*N_+B.hz*C+pay && Math.abs(dx*B.c-dz*B.s) < B.hx+A.hx*C+A.hz*N_+pay && Math.abs(dx*B.s+dz*B.c) < B.hz+A.hx*N_+A.hz*C+pay; }
const onKutu = K => { const p = onNokta(K,DZ+ONU/2); return kutuK(p.x,p.z,K.ry,DX-.02,ONU/2-.02,1); };
// bir cisim başka bir cisme ya da bir dolabın önündeki boşluğa giriyor mu
function cakisma(K, pay = 0, haric = -1){ const dis = (Q,m) => { const dx = Q.x-K.x, dz = Q.z-K.z, lx = Math.max(0,Math.abs(dx*K.c-dz*K.s)-K.hx), lz = Math.max(0,Math.abs(dx*K.s+dz*K.c)-K.hz); return Math.hypot(lx,lz) < Q.R+m; }; for(const Q of KATI) if(Q.R ? dis(Q,.1) : ortus(K,Q,.05)) return true; for(const k of KL) if(ortus(K,k.kati,.05)) return true; for(let i = 0; i < NR; i++) if(KONUM[i] && i !== haric && (ortus(K,KONUM[i],.02) || (pay && ortus(K,onKutu(KONUM[i]),pay === 1 ? -.45 : 0)))) return true; return false; }
const hayalet = klimaModel(true); hayalet.visible = false; scene.add(hayalet);
function klimaHayalet(){ if(!elKlima){ hayalet.visible = false; return; } const d = 2.4, x = pl.x-Math.sin(pl.yaw)*d, z = pl.z-Math.cos(pl.yaw)*d, L = bolgede(x,z); elKlima.x = x; elKlima.z = z; elKlima.b = L.b; elKlima.y = pl.yaw+Math.PI+elKlima.don; const ic = TK ? Math.hypot(x,z) > 17.2 && L.r < 32.2 && benim(L.b) && !cakisma(kutuK(x,z,elKlima.y,.54,.38,2),1) : L.r > 19.4 && L.r < 32.6 && Math.abs(L.t) < 1.85, dolu = KL.filter(k => k.b === L.b).length >= klimaMax(); elKlima.ok = ic && !dolu; elKlima.neden = !ic ? (TK ? 'Boş bir yere koy' : 'Bir koridorun içine koy') : dolu ? (TK ? 'Bu bölümün güç hattı dolu' : 'Bu koridorun güç hattı dolu') : ''; hayalet.visible = true; hayalet.position.set(x,0,z); hayalet.rotation.y = elKlima.y; const c = elKlima.ok ? 0x45ffb0 : 0xff5040; hayalet.traverse(o => { if(o.isMesh && o.material.emissive) o.material.emissive.setHex(c).multiplyScalar(.25); }); }
function klimaKoy(){ if(!elKlima.ok){ ses.yok(); return; } if(NET){ const e = elKlima; elKlima = null; klimaHayalet(); ses.birak(); NET.yap(['y',+e.x.toFixed(2),+e.z.toFixed(2),+e.y.toFixed(3),e.b]); pop('Fişini al, panele tak'); heldChanged(); return; } const k = klimaYap(elKlima.x,elKlima.z,elKlima.y,elKlima.b,0); S.depoK--; elKlima = null; klimaHayalet(); ses.birak(); ses.satin(); fisAl(k); heldChanged(); saveT = Math.min(saveT,1.5); }
function fisAl(k){ if(held.length >= cap()+1){ ses.yok(); return; } const rope = getRope(); rope.basla(lin(0x39b4e8),.035); const ar = onNokta(k.kati,-.5).setY(.4); rope.serbest(ar,V(pl.x,1,pl.z)); rope.a = ar; k.tut = true; held.push({klima:k, b:k.b, i:-1, uc:1, rope, n:0, renk:lin(0x39b4e8)}); ses.al(); heldChanged(); }
function klimaAl(k){ const h = [...held,...yerde].find(h => h.klima === k); if(h){ h.rope.stop(); held = held.filter(q => q !== h); yerde = yerde.filter(q => q !== h); } if(NET) NET.yap(['a',k.id]); else { scene.remove(k.g); KL.splice(KL.indexOf(k),1); S.depoK++; } elKlima = {don:0}; ses.al(); heldChanged(); }
// soğuk hava parçacıkları
const PN = 360, pP = new Float32Array(PN*3).fill(-50), pY = new Float32Array(PN), pK = new Array(PN).fill(null), pG = new THREE.BufferGeometry(); pG.setAttribute('position', new THREE.BufferAttribute(pP,3)); const hava = new THREE.Points(pG, new THREE.PointsMaterial({color:lin(0xa8e4ff), size:.11, transparent:true, opacity:.55, depthWrite:false, blending:THREE.AdditiveBlending})); hava.frustumCulled = false; scene.add(hava); let pi_ = 0;
function havaTick(dt){ for(const k of KL) if(k.fis && Math.hypot(k.x-pl.x,k.z-pl.z) < 20) for(let q = 0; q < 2; q++) if(Math.random() < dt*22){ const j = pi_++%PN; pK[j] = [k.y+(Math.random()-.5)*.7, 2.6+Math.random()]; pY[j] = 2.3; pP[j*3] = k.x+Math.sin(k.y)*.45+Math.cos(k.y)*(Math.random()-.5)*.8; pP[j*3+1] = .9+Math.random()*.8; pP[j*3+2] = k.z+Math.cos(k.y)*.45-Math.sin(k.y)*(Math.random()-.5)*.8; } for(let j = 0; j < PN; j++) if(pY[j] > 0){ pY[j] -= dt; const [a,v] = pK[j]; pP[j*3] += Math.sin(a)*v*dt; pP[j*3+2] += Math.cos(a)*v*dt; pP[j*3+1] += .1*dt; if(pY[j] <= 0) pP[j*3+1] = -50; } pG.attributes.position.needsUpdate = true; }

/* ================== ELDEKİLER VE İŞARETLER ================== */
const hand = new THREE.Group(); cam.add(hand); hand.position.set(.34,-.3,-.62);
const vPlugs = []; for(let i = 0; i < 9; i++){ const g = new THREE.Group(), m = new THREE.MeshPhongMaterial({shininess:60, specular:0x444444}); g.add(new THREE.Mesh(plugGeo,m), new THREE.Mesh(tipGeo,tipMat)); g.m = m; g.visible = false; hand.add(g); vPlugs.push(g); }
const glove = new THREE.Group(); { const m = new THREE.MeshPhongMaterial({color:lin(0x33424f), shininess:20}), m2 = new THREE.MeshPhongMaterial({color:lin(0xe0a23e)}), s = (x,y,z,a,b,c,mm = m) => { const e = new THREE.Mesh(new THREE.SphereGeometry(1,14,10),mm); e.position.set(x,y,z); e.scale.set(a,b,c); glove.add(e); }; s(.01,-.09,.06,.085,.07,.10); for(let i = 0; i < 4; i++) s(-.055,-.055-i*.004,-.015+i*.036,.045,.026,.021); s(.06,-.035,-.01,.026,.028,.06); s(.035,-.15,.17,.065,.065,.09,m2); s(.055,-.21,.3,.07,.075,.16); } hand.add(glove); hand.traverse(o => { o.frustumCulled = false; });
const marks = [], beams = []; for(let i = 0; i < 9; i++){ const r = new THREE.Mesh(new THREE.RingGeometry(.085,.125,24), new THREE.MeshBasicMaterial({transparent:true, depthTest:false, side:THREE.DoubleSide})); r.visible = false; r.renderOrder = 6; scene.add(r); marks.push(r); const b = new THREE.Mesh(new THREE.CylinderGeometry(.5,.75,5.6,20,1,true), new THREE.MeshBasicMaterial({transparent:true, opacity:.28, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false})); b.visible = false; scene.add(b); beams.push(b); }
const hi = new THREE.Mesh(new THREE.BoxGeometry(.22,.2,.44), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:.4, depthTest:false})); hi.visible = false; hi.renderOrder = 4; scene.add(hi);
function heldChanged(){
  $('held').innerHTML = held.map(h => { const B = BOLGE[h.b]; return h.klima ? `<div style="--c:#39b4e8"><small>${B.ad} paneline</small><b>Klima fişi</b></div>` : `<div style="--c:${css(B.renk)}"><small>${h.uc ? 'öbür ucu: '+B.ad+' paneli' : B.ad+(h.n > 1 ? ' · '+tam(h.n)+' hat' : '')}</small><b>${etiket(h.i)}</b></div>`; }).join('');
  vPlugs.forEach((g,k) => { g.visible = k < held.length; if(g.visible){ g.m.color.copy(held[k].renk); const t = held.length > 1 ? k/(held.length-1)-.5 : 0; g.position.set(t*.22-.01,.02-Math.abs(t)*.05+(k%2)*.025,-.07); g.rotation.set(.95,Math.PI-t*.8,0,'YXZ'); } }); glove.visible = held.length > 0;
  const yy = new Map(); for(const h of held) if(h.uc) yy.set('p'+h.b,[REG[h.b].panel,h.klima ? 0x39b4e8 : BOLGE[h.b].renk]); else { const r = rafOf(h.i); yy.set(r.ri,[!KONUM[r.ri] && NET.paletYer(r.ri) || r.pos,BOLGE[r.b].renk]); } const Y = [...yy.values()]; beams.forEach((b,k) => { b.visible = lv('isik') > 0 && k < Y.length; if(b.visible){ b.position.set(Y[k][0].x,5.4,Y[k][0].z); b.material.color.setHex(Y[k][1]); } });
  marks.forEach((m,k) => { m.visible = k < held.length; if(m.visible){ const h = held[k]; if(h.uc){ m.position.copy(REG[h.b].panel); m.rotation.y = DON[h.b]; m.position.add(_p.copy(REG[h.b].yan).multiplyScalar((k-(held.length-1)/2)*.4)); m.userData.s = 1.8; } else { const r = rafOf(h.i), q = !KONUM[r.ri] && NET.paletYer(r.ri); if(q){ m.position.copy(q); m.rotation.y = Math.atan2(q.x,q.z); m.userData.s = 3; } else { m.position.copy(P(h.i)); m.rotation.y = r.g.rotation.y; m.userData.s = 1; } } m.material.color.setHex(h.klima ? 0x39b4e8 : BOLGE[h.b].renk); } }); }

/* ================== HEDEFLEME VE ELLE İŞ ================== */
const _d = V(), _v = V(), rayDist = p => { _v.copy(p).sub(cam.position); const t = _v.dot(_d); return t <= 0 ? [1e9,1e9] : [Math.sqrt(Math.max(0,_v.lengthSq()-t*t)), _v.length()]; };
// bakılan panel: düzlem üstündeki nokta panelin içinde mi
function panelde(){ for(let b = 0; b < NB; b++){ const R = REG[b], c = _d.dot(R.d); if(c < .2) continue; const u = (PANR-cam.position.dot(R.d))/c; if(u > 0 && u < 5.5){ _v.copy(cam.position).addScaledVector(_d,u); if(Math.abs(_v.dot(R.yan)) < 2.9 && _v.y > 0 && _v.y < 3.3) return b; } } return -1; }
function bakilanRaf(max = 4.2, elin = false){ let en = null, ed = max; for(const r of RAF){ if(r.el !== elin || Math.hypot(r.pos.x-cam.position.x,r.pos.z-cam.position.z) > max+1) continue; const K = KONUM[r.ri]; if(!K) continue; const c = -(_d.x*K.s+_d.z*K.c); if(c < .15) continue; const u = ((cam.position.x-K.x)*K.s+(cam.position.z-K.z)*K.c-DZ)/c; if(u <= 0 || u > ed) continue; _v.copy(cam.position).addScaledVector(_d,u); if(Math.abs((_v.x-K.x)*K.c-(_v.z-K.z)*K.s) < .95 && _v.y > 0 && _v.y < 3.2){ en = r; ed = u; } } return en; }
function aim(){ cam.getWorldDirection(_d); let best = null, bs = 1e9; if(elKlima) return {t:'koy'}; if(RT >= 0){ const q = NET.hedef(); if(q || NET.yabanci) return q; }
  for(const h of held){ if(h.uc) continue; const r = rafOf(h.i); if(r.hasar || !KONUM[r.ri]) continue; const [m,d] = rayDist(P(h.i)); if(d < 3.8 && m < .5 && m < bs){ bs = m; best = {t:'tak', h}; } } if(best) return best;
  if(held.some(h => h.uc)){ const b = panelde(), h = held.find(h => h.uc && h.b === b); if(h) return {t:'panel', h}; }
  if(held.length < cap()+1) for(const h of yerde){ const [m,d] = rayDist(h.rope.ucYer(_p)); if(d < 4.5 && m < .45 && m < bs && !h.rope.takili){ bs = m; best = {t:'uc', h}; } } if(best) return best;
  for(const r of RAF) if(r.fis >= 0 && !r.el){ const [m,d] = rayDist(P(r.fis)); if(d < 4 && m < .4) return {t:'fis', r}; }
  for(const f of FAN){ if(!f.on || f.toz < .35 || !KONUM[f.ri]) continue; const [m,d] = rayDist(f.pos); if(d < 4.8 && m < .4 && m < bs){ bs = m; best = {t:'temiz', f}; } } if(best) return best;
  for(const k of KL){ const [m,d] = rayDist(k.pos); if(d < 3.6 && m < .65) return {t:'klima', k}; }
  const r = bakilanRaf(); if(r){ if(r.hasar) return {t:'tamir', r}; if(r.ariza === 1) return {t:'onar', r}; if(r.acik > r.duz) return {t:'duz', r}; return {t:'raf', r}; }
  if(NET){ const i = NET.palet(); if(i >= 0) return {t:'palet', i}; }
  for(let i = 0; i < HC; i++){ if(gone[i] || busy[i] || hEl(i)) continue; plugWorld(i,_p); const [m,d] = rayDist(_p); if(d > 5) continue; const s = m/d+d*.004; if(m/d < .085 && s < bs){ bs = s; best = {t:'al', s:i}; } } return best; }
function grab(s){ if(held.length >= cap()){ ses.yok(); return; } const h = take(s); if(!h){ boya(s); placePlug(s); plugDirty = true; ses.yok(); return; } held.push(h); ses.al(); const b = hB[s], o = plugWorld(s,V()); let ek = lv('demet'); if(ek){ const c = []; for(let j = 0; j < HC; j++) if(hB[j] === b && !hEl(j) && !gone[j] && !busy[j] && !knot[j]){ const d = plugWorld(j,_p).distanceTo(o); if(d < 11) c.push([d,j]); } c.sort((a,b) => a[0]-b[0]); for(const [,j] of c){ if(!ek-- || held.length >= cap()) break; const q = take(j); if(q) held.push(q); } } heldChanged(); }
function dropLast(){ if(elKlima){ elKlima = null; klimaHayalet(); ses.birak(); heldChanged(); return; } const h = held.pop(); if(!h) return; if(h.uc){ h.rope.takili = false; yerde.push(h); } else giveBack(h); ses.birak(); heldChanged(); }
function ilkUc(h){ if(yerde.length >= YERMAX){ ses.yok(); pop('Önce yerdeki uçları panele tak'); return; } held.splice(held.indexOf(h),1); if(lv('uc')){ bagla(h); return; } h.uc = 1; h.rope.a = P(h.i); h.rope.takili = h.rope.takili && false; yerde.push(h); ses.tak(0,.6); pop('1. uç takıldı, öbür ucu yerde'); heldChanged(); }
function bagla(h){ h.rope.stop(); if(h.klima){ if(NET) NET.yap(['p',h.klima.id]); h.klima.fis = true; h.klima.tut = false; klimaEtki(h.klima); ses.onar(); tone(90,1.4,.12,'sine'); pop('Klima çalışıyor'); saveT = Math.min(saveT,1.5); } else { yuvaBitti(h.s); const o = connect(h.i,h.n,'el'); pop(o >= .1 ? '+'+fmt(o) : 'Takıldı'); } heldChanged(); }
const PNL = TK ? 'duvardaki' : 'koridor sonundaki'; let repT = 0, birKez = false;
function surdur(k, dt, sure, f, tikla = 6){ if(sureliK !== k){ sureliK = k; sureli = 0; } const e = sureli; sureli += dt/sure; if(Math.floor(e*tikla) !== Math.floor(sureli*tikla)) ses.cozul(); if(sureli >= 1){ sureli = 0; pressing = false; f(); return 0; } return sureli; }
function act(dt){ target = aim(); const T = target; repT -= dt; let halka = 0;
  if((pressing || tik) && T){                                  // tik: bir kareden kısa süren tıklama da sayılır
    if(T.t === 'tak' && repT <= 0){ ilkUc(T.h); repT = .18; } else if(T.t === 'panel' && repT <= 0){ held.splice(held.indexOf(T.h),1); bagla(T.h); repT = .18; }
    else if(T.t === 'uc' && repT <= 0){ yerde.splice(yerde.indexOf(T.h),1); held.push(T.h); ses.al(); heldChanged(); repT = .18; }
    else if(T.t === 'al' && knot[T.s]){ if(held.length < cap()) halka = surdur('d'+T.s,dt*(1+Math.min(2,shake*.05)),1.4/Math.pow(1.4,lv('yag')),() => { knot[T.s] = 0; ses.coz(); grab(T.s); }); else if(repT <= 0){ ses.yok(); repT = .5; } }
    else if(T.t === 'al' && repT <= 0){ grab(T.s); repT = .3; }
    else if(T.t === 'palet'){ if(!birKez){ birKez = true; NET.paletAl(T.i); if(NET.tasi) return; } }
    else if(T.rk) halka = NET.rkYap(T,dt);
    else if(T.t === 'onar') halka = surdur('o'+T.r.ri,dt,1,() => onar(T.r)); else if(T.t === 'fis' && repT <= 0){ onar(T.r); repT = .3; }
    else if(T.t === 'temiz') halka = surdur('t',dt,.7,() => temizle(T.f)); else if(T.t === 'duz') halka = surdur('z'+T.r.ri,dt,1.6/(1+.35*lv('bag')),() => duzenle(T.r),10);
    else if(T.t === 'tamir' && !birKez){ birKez = true; tik = false; devreAc(T.r); return; } else if(T.t === 'koy' && !birKez){ birKez = true; klimaKoy(); } else if(T.t === 'klima' && !birKez && !T.k.fis && !T.k.tut){ birKez = true; fisAl(T.k); } }
  if(NET){ halka = NET.fTut(dt) || halka; if(NET.tasi) return; } tik = false; if(!pressing){ sureli = 0; birKez = false; } shake *= Math.pow(.02,dt); $('ring').classList.toggle('hide',!halka); if(halka) $('ring').lastElementChild.style.strokeDashoffset = 163.4*(1-Math.min(1,halka));
  let s = ''; hi.visible = false; const fanY = r => { const j = bosYuva(r), c = fanFiyat(); return j < 0 ? '' : `<small><kbd>E</kbd> soğutucu tak · ${fmt(c)} sinyal${S.sinyal < c ? ' (yetersiz)' : ''}</small>`; }, tasiY = r => TK && RT < 0 ? `<small><kbd>F</kbd> ${r.n ? 'basılı tut: kablolarını sök' : 'dolabı taşı'}</small>` : '';
  if(T){ const B = T.r ? BOLGE[T.r.b] : T.h ? BOLGE[T.h.b] : T.s != null ? BOLGE[hB[T.s]] : null;
    if(T.t === 'al'){ s = `<span style="color:${css(B.renk)}">${B.ad}</span> kablosu<small>${held.length >= cap() ? 'Elin dolu: önce tak ya da sağ tıkla bırak' : knot[T.s] ? 'Düğümlü: basılı tut, fareyi salla' : (TUTAM() > 1 ? tam(TUTAM())+' hatlık tutam' : 'Sol tıkla çek')}</small>`; plugWorld(T.s,hi.position); const o = T.s*HN*3; hi.rotation.y = Math.atan2(hc[o]-hc[o+6],hc[o+2]-hc[o+8]); hi.visible = true; }
    else if(T.t === 'tak') s = `${etiket(T.h.i)} portuna tak<small>${cnt[T.h.i]} / ${CAP} hat</small>`; else if(T.t === 'panel') s = `${T.h.klima ? 'Klima fişini' : etiket(T.h.i)+' öbür ucunu'} tak`; else if(T.t === 'uc'){ s = T.h.klima ? 'Klima fişi<small>Al, '+PNL+' panele tak</small>' : `${etiket(T.h.i)} öbür ucu<small>Al, ${PNL} panele tak</small>`; }
    else if(T.rk) s = NET.rkYazi(T);
    else if(T.t === 'palet') s = NET.paletYazi(T.i);
    else if(T.t === 'fis') s = 'Gevşek fiş<small>Tıkla, yerine otursun</small>'; else if(T.t === 'temiz') s = 'Soğutucu tozlandı<small>Temizlemek için basılı tut</small>'; else if(T.t === 'onar') s = 'Sigorta attı<small>Onarmak için basılı tut</small>';
    else if(T.t === 'tamir') s = `${rafAd(T.r)} hasarlı<small>Tıkla, devre kartını tamir et</small>${tasiY(T.r)}`; else if(T.t === 'duz') s = `${rafAd(T.r)} kabloları dağınık<small>Düzenlemek için basılı tut</small>${fanY(T.r)}${tasiY(T.r)}`; else if(T.t === 'raf') s = `${rafAd(T.r)} · ${tam(T.r.n)} / ${tam(PORT*CAP)} hat${fanY(T.r)}${tasiY(T.r)}`;
    else if(T.t === 'klima') s = `Salon kliması<small>${T.k.fis ? 'Çalışıyor' : 'Fişi takılı değil: tıkla, fişini al'} · <kbd>E</kbd> yerinden al</small>`; else if(T.t === 'koy' && elKlima) s = `${elKlima.ok ? 'Sol tıkla yerleştir' : elKlima.neden}<small><kbd>R</kbd> döndür · sağ tık vazgeç</small>`; }
  if(s !== act.s) $('tip').innerHTML = act.s = s; $('cross').classList.toggle('on',!!T); }
function eTusu(){ const T = target; if(!T) return; if(T.r && ['raf','duz','onar'].includes(T.t)) fanTak(T.r); else if(T.t === 'klima') klimaAl(T.k); else { const r = bakilanRaf(); if(r && !r.hasar) fanTak(r); } }
let popT = 0; function pop(t){ popT = 1.3; const r = $('rhythm'); r.style.opacity = 1; r.firstElementChild.textContent = t+(combo > 0 && t[0] === '+' ? '   ritim '+(combo+1) : ''); }
let toastT = 0; function toast(a, b, s){ $('toast').children[0].textContent = a; $('toast').children[1].textContent = b; $('toast').style.opacity = 1; toastT = s; }

/* ================== GİRDİ ================== */
const keys = {}; let locked = false, freeLook = false, mx = null;
function wantLock(){ if(locked) return; freeLook = !canvas.requestPointerLock; if(freeLook) return; try{ const p = canvas.requestPointerLock(); if(p && p.catch) p.catch(() => { freeLook = true; }); }catch(e){ freeLook = true; } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if(locked) freeLook = false; if(was && !locked && phase === 'play') setPhase('menu'); }); document.addEventListener('pointerlockerror', () => { freeLook = true; });
addEventListener('mousemove', e => { if(phase !== 'play') return; const dx = e.movementX || 0, dy = e.movementY || 0; if((!locked && !freeLook) || Math.abs(dx) > 400 || Math.abs(dy) > 400) return; if(freeLook) mx = e.clientX/innerWidth; const k = .0021*S.hassas; pl.yaw -= dx*k; pl.pitch = clamp(pl.pitch-dy*k,-1.45,1.45); if(pressing) shake = Math.min(60,shake+Math.hypot(dx,dy)*.25); });
canvas.addEventListener('mousedown', e => { if(phase !== 'play') return; if(!locked && !freeLook) wantLock(); if(e.button === 0) pressing = tik = true; if(e.button === 2){ if(NET && NET.tasi) NET.birak(); else if(!(RT >= 0 && NET.calBirak())) dropLast(); } });
addEventListener('mouseup', e => { if(e.button === 0) pressing = false; }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if(phase !== 'play') return; if(elKlima) elKlima.don += Math.sign(e.deltaY)*Math.PI/12; if(NET && NET.tasi) NET.cevir(Math.sign(e.deltaY)); }, {passive:true});
addEventListener('keydown', e => { if(e.code === 'Tab'){ e.preventDefault(); if(e.repeat) return; if(phase === 'play') setPhase('shop'); else if(phase === 'shop' || phase === 'devre') setPhase('play'); return; }
  if(phase === 'sehir'){ if(['Escape','Space','Enter'].includes(e.code)){ e.preventDefault(); sehirGec(); } return; } if(e.code === 'Escape'){ if(phase === 'devre') setPhase('play'); else if(phase === 'shop' || (phase === 'play' && !locked)) setPhase('menu'); return; }
  if(phase === 'play'){ if(/^(Key[WASD]|Arrow|Space)/.test(e.code)) e.preventDefault(); if(!e.repeat){ if(NET && NET.tus(e.code)) return; if(e.code === 'KeyE') eTusu(); if(e.code === 'KeyR' && elKlima) elKlima.don += Math.PI/4; if(e.code === 'KeyT' && lv('gozluk')){ termal = !termal; tone(termal ? 700 : 400,.15,.06); } if(e.code === 'KeyK' && S.depoK > 0 && !elKlima){ elKlima = {don:0}; heldChanged(); } } } keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for(const k in keys) keys[k] = false; pressing = false; if(phase === 'play') setPhase('menu'); }); document.addEventListener('visibilitychange', () => { if(document.hidden){ if(phase === 'play') setPhase('menu'); save(); } }); addEventListener('pagehide',save);

/* ================== EKRANLAR ================== */
function setPhase(p){ const once = phase; phase = p; pressing = tik = false; for(const k in keys) keys[k] = false; for(const [id,q] of [['menu','menu'],['shop','shop'],['devre','devre'],['show','sehir'],['hud','play']]) $(id).classList.toggle('hide',p !== q); if(p !== 'sehir') muzik(false);
  if(p === 'play'){ audioOn(); wantLock(); $('away').classList.add('hide'); } else if(document.pointerLockElement) document.exitPointerLock();
  if(p === 'menu' && NET) NET.menu(); else if(p === 'menu'){ const bas = S && !S.kablo; $('mT').textContent = once === 'play' || once === 'shop' ? 'Duraklatıldı' : 'Kördüğüm'; $('mStory').classList.toggle('hide',!bas); $('bPlay').textContent = bas ? 'Başla' : 'Devam et'; $('bSehir').classList.toggle('hide',bas); $('bSehir').textContent = S.bitti ? 'Bitiş gösterisini izle' : 'Şehre bak'; save(); } if(p === 'shop') renderShop(); if(AC && hum) hum.gain.setTargetAtTime(p === 'menu' || p === 'sehir' ? 0 : .05,AC.currentTime,.2); }
function sehirAc(tur, b){ audioOn(); if(!sehir){ sehir = sehirKur(BOLGE.map(B => B.renk),BOLGE.map(B => B.ad),ses); resize(); } const o = REG.map(R => Math.pow(R.n/BK,.6)); sehirTur = tur; sehir.basla(tur,o,b); $('son').classList.add('hide'); setPhase('sehir'); muzik(tur !== 'bak'); $('shG').textContent = tur === 'final' ? 'Geç' : tur === 'bak' ? 'Geri dön' : 'Salona dön'; if(tur === 'bak'){ $('shA').textContent = yuzdeY()+' çevrimiçi'; $('shB').textContent = regDone()+' / '+NB+' semt tamamlandı'; } }
let sehirTur = ''; function sehirGec(){ if(sehirTur === 'final' && !sehir.gecildi && $('son').classList.contains('hide')){ sehir.gecildi = true; sehir.gec(); } else sehirKapat(); }
function sehirKapat(){ sehir.gecildi = false; setPhase(sehirTur === 'bolge' ? 'play' : 'menu'); if(phase === 'play' && !document.hasFocus()) setPhase('menu'); }
function sehirKare(dt){ sehir.guncelle(dt); if(sehirTur !== 'bak'){ if($('shA').textContent !== sehir.yazi) $('shA').textContent = sehir.yazi; if($('shB').textContent !== sehir.alt) $('shB').textContent = sehir.alt; } renderer.render(sehir.scene,sehir.cam);
  if(sehir.bitti){ if(sehirTur === 'final' && $('son').classList.contains('hide')){ const s = Math.floor(S.sure), sa = Math.floor(s/3600); $('sonT').textContent = `${tam(TOPLAM)} kablo · ${sa ? sa+' sa ' : ''}${Math.floor(s/60)%60} dk · ${fmt(S.toplam)} sinyal · ${FAN.filter(f => f.on).length} soğutucu · ${KL.length} klima`; $('son').classList.remove('hide'); $('shG').textContent = 'Menüye dön'; sehir.bitti = false; sehir.basla('bak',REG.map(() => 1)); } else if(sehirTur !== 'final') sehirKapat(); } }
const GRP = ['Sen','Hat','Otomasyon','Soğutma'];
$('cols').innerHTML = GRP.map((g,i) => `<div><h3>${g}</h3>${i === 3 ? '<button class="up" id="kSat"><div class="t"><span>Salon kliması</span><em></em></div><div class="d"></div></button>' : ''}${UP.filter(u => u.g === i).map(u => `<button class="up" data-u="${u.id}"><div class="t"><span>${u.ad}</span><em></em></div><div class="d"></div><div class="l"></div></button>`).join('')}</div>`).join('');
const kilit = u => u.req && lv(u.req[0]) < u.req[1], alinir = u => lv(u.id) < u.max && !kilit(u) && S.sinyal >= cost(u), klimaAlinir = () => S.sinyal >= klimaFiyat() && klimaN() < NB*klimaMax();
function renderShop(){ $('sMoney').textContent = fmt(S.sinyal)+' sinyal'; const yz = (el,q,t) => { const x = el.querySelector(q); if(x.textContent !== t) x.textContent = t; };
  for(const el of document.querySelectorAll('.up[data-u]')){ const u = UPI[el.dataset.u], l = lv(u.id), k = kilit(u), can = alinir(u); el.classList.toggle('can',can); el.classList.toggle('no',!can); el.classList.toggle('kil',!!k); el.setAttribute('aria-disabled',!can); yz(el,'em',l >= u.max ? 'Tamam' : k ? 'Kilitli' : fmt(cost(u))); yz(el,'.d',k && l < u.max ? `Önce ${UPI[u.req[0]].ad} ${u.req[1]}. seviye.` : u.d); yz(el,'.l',u.max > 1 ? `Seviye ${l} / ${u.max}` : ''); }
  const el = $('kSat'), can = klimaAlinir(); el.classList.toggle('can',can); el.classList.toggle('no',!can); yz(el,'em',klimaN() >= NB*klimaMax() ? 'Dolu' : fmt(klimaFiyat())); yz(el,'.d',`${TK ? 'Salona' : 'Koridora'} kur, dolaplara çevir, fişini panele tak. Kurulu ${KL.length}${S.depoK ? ', depoda '+S.depoK : ''}.`); if(NET) NET.atolye(); }
$('cols').onclick = e => { const el = e.target.closest('.up'); if(!el) return; if(NET){ NET.satin(el.id === 'kSat' ? 'K' : el.dataset.u); return; } if(el.id === 'kSat'){ if(!klimaAlinir()){ ses.yok(); return; } S.sinyal -= klimaFiyat(); S.depoK++; ses.satin(); save(); elKlima = {don:0}; setPhase('play'); return; } const u = UPI[el.dataset.u]; if(!alinir(u)){ ses.yok(); return; } S.sinyal -= cost(u); S.up[u.id] = lv(u.id)+1; ses.satin(); recalc(); syncBots(); heldChanged(); renderShop(); save(); };
$('bShopX').onclick = () => setPhase('play'); $('bPlay').onclick = () => { if(S) setPhase('play'); }; $('bSehir').onclick = () => { if(S) sehirAc(S.bitti ? 'final' : 'bak'); }; $('shG').onclick = sehirGec;
$('rVol').oninput = e => { S.ses = +e.target.value; if(master) master.gain.value = S.ses; }; $('rSens').oninput = e => { S.hassas = +e.target.value; }; $('rVol').onchange = $('rSens').onchange = save;

/* ================== DÖNGÜ ================== */
let hudT = 0, dispM = 0; $('bolgeler').innerHTML = BOLGE.map(B => `<i style="--c:${css(B.renk)}"><u></u></i>`).join('');
function hud(dt){ dispM += (S.sinyal-dispM)*Math.min(1,dt*10); if(Math.abs(S.sinyal-dispM) < 1) dispM = S.sinyal; comboT = Math.max(0,comboT-dt); popT -= dt; if(comboT <= 0 && combo) combo = 0; $('rhythm').lastElementChild.style.transform = `scaleX(${comboT/(6+lv('ritim'))})`; if(popT <= 0 && comboT <= 0) $('rhythm').style.opacity = 0; if(toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  if((hudT -= dt) > 0) return; hudT = .12; $('wallet').children[0].textContent = fmt(dispM); $('wallet').children[1].textContent = fmt(gelir)+' sinyal / sn';
  const bR = RAF.filter(r => !r.el), ar = bR.filter(r => r.ariza === 1), gv = bR.filter(r => r.ariza === 2), sc = bR.filter(r => r.sicak), tz = FAN.filter(f => f.on && f.toz > .6 && KONUM[f.ri]).length, li = (a,s) => a.length ? a.slice(0,3).map(rafAd).join(', ')+(a.length > 3 ? ' +'+(a.length-3) : '')+' '+s : ''; $('warn').innerHTML = [li(ar,'sigortası attı'),li(gv,'fişi gevşedi'),li(sc,'aşırı ısındı'),tz ? tz+' soğutucu tozlu' : ''].filter(Boolean).map(t => `<div>${t}</div>`).join('');
  const k = HEDEF.findIndex(h => S.kablo < h[0]), lo = k > 0 ? HEDEF[k-1][0] : 0; $('goal').querySelector('.bar i').style.width = k < 0 ? '100%' : (S.kablo-lo)/(HEDEF[k][0]-lo)*100+'%'; $('sayac').textContent = tam(S.kablo)+' / '+tam(TOPLAM)+' kablo · '+yuzdeY(); [...$('bolgeler').children].forEach((e,b) => { e.firstChild.style.width = Math.pow(REG[b].n/BK,.5)*100+'%'; });
  const u = held.find(h => h.uc), a = held.find(h => !h.uc), y = yerde[0]; let t; if(elKlima) t = 'Klimayı '+(TK ? 'boş bir yere' : 'bir koridora')+' koy, dolaplara çevir'; else if(u) t = TK ? `${BOLGE[u.b].ad} panelini bul, öbür ucu tak` : `${BOLGE[u.b].ad} koridorunun sonundaki panele tak`; else if(S.kablo < 4 && a) t = a.rope.takili ? 'Çekerek yürü: öbür ucu yığından çıksın' : TK ? `${BOLGE[a.b].ad} dolabında ${etiket(a.i)} portuna tak` : `${BOLGE[a.b].ad} koridorunda ${etiket(a.i)} portuna tak`; else if(S.kablo < 4 && y) t = 'Yerdeki parlayan ucu al, '+(TK ? 'duvardaki' : 'koridor sonundaki')+' panele tak'; else if(S.kablo < 4) t = 'Yığına yaklaş, bir fişe bak ve sol tıkla'; else t = k < 0 ? 'Bütün şehir çevrimiçi' : `${HEDEF[k][1]}: ${tam(HEDEF[k][0]-S.kablo)} kablo kaldı`; if(!elKlima && !u && !a && y && S.kablo >= 4 && yerde.length > 5) t += ` · yerde ${yerde.length} uç bekliyor`; $('gorev').textContent = NET && NET.yerMetin() || t;
  const c = UP.filter(alinir).length; $('keys').innerHTML = `<div><kbd>Tab</kbd><span class="${c ? 'new' : ''}">Atölye${c ? ': '+c+' geliştirme alınabilir' : ''}</span></div>${S.depoK && !elKlima ? `<div><kbd>K</kbd>Klimayı al (${S.depoK})</div>` : ''}${lv('gozluk') ? `<div><kbd>T</kbd>Termal gözlük${termal ? ' açık' : ''}</div>` : ''}`; }
function carpis(){ let r = Math.hypot(pl.x,pl.z)||1; const lo = heapLimit(); if(r < lo && kalanOran() > 0){ pl.x *= lo/r; pl.z *= lo/r; } else if(r < 3){ pl.x *= 3/r; pl.z *= 3/r; }
  for(const [x,z,R] of ENGEL){ const dx = pl.x-x, dz = pl.z-z, d = Math.hypot(dx,dz); if(d < R){ pl.x = x+dx/d*R; pl.z = z+dz/d*R; } } for(const k of KL){ const dx = pl.x-k.x, dz = pl.z-k.z, d = Math.hypot(dx,dz)||1; if(d < .75){ pl.x = k.x+dx/d*.75; pl.z = k.z+dz/d*.75; } }
  if(TK) for(const K of [...KONUM,...KATI.filter(K => K.yik || K.tel),...(RT < 0 ? [] : NET.engel())]) if(K && katiIt(K,pl.x,1,pl.z,carpis.x ?? pl.x,1,carpis.z ?? pl.z,.42,false)){ pl.x += _it[0]; pl.z += _it[2]; } carpis.x = pl.x; carpis.z = pl.z;
  const L = bolgede(pl.x,pl.z), t = Math.abs(L.t), s = Math.sign(L.t)||1; let nr = L.r, nt = t; if(!TK && L.r > RILK-1.25 && L.r < RILK+4*RARA+1.25 && t > 2.55 && t < 4.1){ const a = t-2.55, b = 4.1-t, c = L.r-(RILK-1.25), m = Math.min(a,b,c); if(m === a) nt = 2.55; else if(m === b) nt = 4.1; else nr = RILK-1.25; } nr = Math.min(nr,t < 3.2 ? PANR-.75 : ALT-1); if(nr !== L.r || nt !== t){ const p = yer(L.b,nr,nt*s); pl.x = p.x; pl.z = p.z; } }
function move(dt){ if(freeLook && mx != null){ if(mx < .06) pl.yaw += dt*1.8; if(mx > .94) pl.yaw -= dt*1.8; } let f = (keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0), s = (keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0); const l = Math.hypot(f,s), yuk = Math.min(.45,held.length*.05*Math.pow(.6,lv('makara')));
  const v = 5*(1+.1*lv('bot'))*(1-yuk), sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw); let tx = 0, tz = 0; if(l){ f /= l; s /= l; tx = (-sy*f+cy*s)*v; tz = (-cy*f-sy*s)*v; } const k = Math.min(1,dt*12); pl.vx = (pl.vx||0)+(tx-(pl.vx||0))*k; pl.vz = (pl.vz||0)+(tz-(pl.vz||0))*k; pl.x += pl.vx*dt; pl.z += pl.vz*dt; carpis();
  const sp = Math.hypot(pl.vx,pl.vz); pl.bob += sp*dt*1.8; if(Math.floor(pl.bob/Math.PI) !== pl.step){ pl.step = Math.floor(pl.bob/Math.PI); if(sp > 1) ses.adim(); } cam.position.set(pl.x,1.68+Math.sin(pl.bob*2)*.018*Math.min(1,sp/4),pl.z); cam.rotation.set(pl.pitch,pl.yaw,0); hand.position.set(.34+Math.sin(pl.bob)*.008,-.3+Math.abs(Math.cos(pl.bob))*.01,-.62); cam.updateMatrixWorld(true); }
function simule(dt){ uT.value += dt; kazan(gelir*dt); if(!uydu()){ S.sure += dt; arizaTick(dt); } isiTick(dt); tupTick(dt); havaTick(dt); yuvaTick(dt); for(const b of bots) if(uydu()) NET.botTik(b,dt); else b.upd(dt); }
let last = 0, shDirty = true, shT = -1e4, frames = 0, fpsT = 0, cizT = 0;
function loop(now){ requestAnimationFrame(loop); const raw = (now-last)/1000; last = now; const dt = Math.min(.05,raw); if(!S) return; if(NET) NET.tik(Math.min(.25,raw)); if(phase === 'sehir'){ if(NET) simule(Math.min(.25,raw)); sehirKare(dt); return; }
  if(phase !== 'menu' || NET){                                 // atölyede zaman akar, menüde durur; takım oyunu hiç durmaz
    simule(NET ? Math.min(.25,raw) : dt); if(phase === 'play' && NET && NET.sahne(dt)){ act.s = null; target = null; tik = false; } else if(phase === 'play'){ move(dt); if(NET && NET.tasi){ act.s = null; target = null; NET.yerTik(dt); } else { act(dt); klimaHayalet(); } } else if((renderShop.t = (renderShop.t||0)-dt) < 0 && phase === 'shop'){ renderShop.t = .25; renderShop(); }
    held.forEach((h,k) => { hand.localToWorld(_p.set(vPlugs[k].position.x*.8+.01,-.1,.06)); const c = h.uc ? h.rope.step(null,_p,dt) : h.rope.step(_p,null,dt); if(c){ ses.uc(); if(ucIpucu++ < 6) pop('Öbür ucu açığa çıktı'); } }); for(const h of yerde) if(h.rope.sure < 3 || Math.hypot(h.rope.x[51]-pl.x,h.rope.x[53]-pl.z) < 12) h.rope.step(null,null,dt);
    hud(dt); if((saveT -= dt) <= 0){ saveT = 12; save(); } const pu = .5+.5*Math.sin(uT.value*6); marks.forEach(m => { if(m.visible){ m.material.opacity = .55+.45*pu; m.scale.setScalar((m.userData.s||1)*(1+.22*pu)); } }); beams.forEach(b => { if(b.visible) b.material.opacity = (.2+.12*pu)*clamp((Math.hypot(b.position.x-pl.x,b.position.z-pl.z)-3)/4,0,1); }); RAF.forEach(r => { if(r.ariza || r.hasar) lamp(r,r.ariza ? (pu > .5 ? 0xffa01f : 0x402000) : Math.random() < .08 ? 0xfff0a0 : 0x5a1010); });
    if((cizT -= dt) < 0){ cizT = .25; let is = 0; REG.forEach((R,b) => { if(R.kirli && !is){ R.kirli = false; drawCity(b); is = 1; } else if(R.pkirli && !is && Math.abs(R.n-R.pn) > 0){ R.pkirli = false; drawPanel(b); is = 1; } }); if(drawCore.n !== S.kablo) drawCore(); if(REG.some(R => R.kal <= 0)) bolgeRenkle(); }
    if(bekleyen && (bekT -= dt) < 0){ const b = bekleyen; bekleyen = null; sehirAc(b.tur,b.b); return; } }
  else if(!S.kablo || S.bitti){ const a = now*.00005; cam.position.set(Math.cos(a)*17.5,5.4,Math.sin(a)*17.5); cam.lookAt(Math.cos(a+2.6)*6,S.bitti ? 3.5 : 2.6,Math.sin(a+2.6)*6); hand.visible = false; } if(phase !== 'menu') hand.visible = !(NET && NET.sahnede);
  if(Math.abs(uH.value-hTarget) > .0006){ uH.value += (hTarget-uH.value)*Math.min(1,dt*2.5); for(let i = 0; i < HC; i++) if(!gone[i]) placePlug(i); plugDirty = true; dolguAyar(); }
  if(plugDirty){ plugs.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = knots.instanceMatrix.needsUpdate = true; plugDirty = false; shDirty = true; }
  if(tHi){ for(const k in tGeo.attributes){ const a = tGeo.attributes[k]; a.updateRange = {offset:tLo*a.itemSize, count:(tHi-tLo)*a.itemSize}; a.needsUpdate = true; } tLo = 1e9; tHi = 0; } if(hHi){ const a = heapGeo.attributes.color; a.updateRange = {offset:hLo*3, count:(hHi-hLo)*3}; a.needsUpdate = true; hLo = 1e9; hHi = 0; }
  if(shDirty && now-shT > 900){ shDirty = false; shT = now; renderer.shadowMap.needsUpdate = true; } if(hideDirty){ heapGeo.attributes.hid.needsUpdate = true; hideDirty = false; }
  renderer.render(scene,cam);
  if(phase === 'play' && raw < .5 && uT.value > 5){ frames++; fpsT += raw; if(fpsT > 3){ if(frames/fpsT < 42 && PR > .7){ PR = Math.max(.7,PR*.8); renderer.setPixelRatio(PR); resize(); } frames = fpsT = 0; } } }

HESAP.ready.then(() => { USER = HESAP.current() || 'misafir'; S = NET ? NET.baslangic(load()) : load(); const tas = S.tasindi; buildHeap(); rebuild(); if(NET) NET.kur(); heldChanged(); pl.yaw = Math.PI*.25*(1+(TK ? TK.k : 0)); pl.x = Math.sin(pl.yaw)*16.8; pl.z = Math.cos(pl.yaw)*16.8; if(RT >= 0) NET.basYer();
  const gecen = NET ? 0 : clamp((Date.now()-S.t)/1000,0,2*3600), uzak = gecen > 120 && !tas ? gelir*gecen*.1 : 0;       // sen yokken: 2 saate kadar gelirin onda biri
  if(uzak >= 1) kazan(uzak); if(uzak >= 1 || tas && !NET){ $('away').textContent = tas ? `Yeni büyük salona geçtin: ${tam(S.kablo)} kablon, sinyalin ve geliştirmelerin seninle geldi.` : `Sen yokken hatlar çalıştı: +${fmt(uzak)} sinyal`; $('away').classList.remove('hide'); }
  dispM = S.sinyal; $('rVol').value = S.ses; $('rSens').value = S.hassas; move(0); setPhase('menu'); if(!NET) $('mT').textContent = 'Kördüğüm'; requestAnimationFrame(loop); });
