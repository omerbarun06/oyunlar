'use strict';
// Bütün sesler burada üretilir; ses dosyası yoktur.
(() => {
const S = globalThis.SES = {}; let c = null, ana, muz, gur, sup, sF, arac, aF, aO, jet, son = {}, nt = 0;
const ac = () => { if(c){ if(c.state === 'suspended') c.resume(); return; } const K = globalThis.AudioContext || globalThis.webkitAudioContext; if(!K) return; try{ c = new K(); }catch(e){ return; }
  const k = c.createDynamicsCompressor(); k.connect(c.destination); ana = c.createGain(); ana.connect(k); muz = c.createGain(); muz.connect(k); S.duzey();
  gur = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = gur.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const dongu = (tip, f, q) => { const s = c.createBufferSource(); s.buffer = gur; s.loop = true; const b = c.createBiquadFilter(); b.type = tip; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(ana); s.start(); return [g, b]; };
  [sup, sF] = dongu('bandpass', 2600, .7); [jet] = dongu('lowpass', 700, .5);
  arac = c.createGain(); arac.gain.value = 0; aF = c.createBiquadFilter(); aF.type = 'lowpass'; aF.frequency.value = 420; aF.connect(arac); arac.connect(ana); aO = [1, 1.5, 2.02].map((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = 50 * m; g.gain.value = [.5, .3, .2][i]; o.connect(g); g.connect(aF); o.start(); return [o, m]; }); };
S.ac = ac; S.duzey = () => { if(!c) return; ana.gain.value = Math.pow(O.ayar.ses / 100, 1.6) * .9; muz.gain.value = Math.pow(O.ayar.muzik / 100, 1.6) * .5; };
S.sus = () => { if(!c) return; const t = c.currentTime; for(const g of [sup, jet, arac]) g.gain.setTargetAtTime(0, t, .05); };
const not = (f, t, s, v, tip = 'sine', f2, h = ana) => { if(!c) return; const a = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f, a); if(f2) o.frequency.exponentialRampToValueAtTime(f2, a + s); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + Math.min(.012, s / 4)); g.gain.exponentialRampToValueAtTime(.0004, a + s); o.connect(g); g.connect(h); o.start(a); o.stop(a + s + .02); };
const his = (t, s, v, f, f2, q = 1, tip = 'bandpass') => { if(!c) return; const a = c.currentTime + t, b = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); b.buffer = gur; l.type = tip; l.Q.value = q; l.frequency.setValueAtTime(f, a); if(f2) l.frequency.exponentialRampToValueAtTime(f2, a + s); g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0004, a + s); b.connect(l); l.connect(g); g.connect(ana); b.start(a, Math.random()); b.stop(a + s + .02); };
const ara = (k, ms, f) => { const t = performance.now(); if(t - (son[k] || 0) < ms) return; son[k] = t; f(); };
S.klik = () => { not(880, 0, .06, .12, 'triangle'); };
S.hata = () => { not(170, 0, .14, .16, 'square'); not(130, .09, .16, .14, 'square'); };
S.zip = () => his(0, .22, .16, 500, 1700, .8);
S.adim = (v = .4, ic) => ic ? (not(150, 0, .07, .16 * v, 'triangle', 80), his(0, .04, .16 * v, 2400)) : his(0, .13, .4 * v, 620, 240, .6, 'lowpass');
S.bosalt = () => { his(0, .5, .22, 900, 300, .8); not(300, 0, .18, .08, 'sine', 180); };
S.akis = () => ara('akis', 90, () => his(0, .14, .13, 1200 + Math.random() * 700, 700, .9));
S.dolu = () => { not(330, 0, .12, .14, 'triangle'); not(247, .12, .22, .14, 'triangle'); };
S.para = () => ara('para', 60, () => { not(1318, 0, .1, .12, 'triangle'); not(1760, .07, .22, .12, 'triangle'); });
S.firlat = () => { his(0, 1.5, .5, 180, 2600, .7); not(70, 0, .9, .4, 'sine', 34); setTimeout(S.para, 350); };
S.carp = (v = 1) => { not(90, 0, .25, .35 * v, 'sine', 38); his(0, .25, .3 * v, 400, 120, .7, 'lowpass'); };
S.kapi = () => { his(0, .4, .13, 700, 2400, 2); not(110, .28, .1, .12, 'triangle'); };
S.kur = () => { for(const t of [0, .12, .24]){ not(220 + t * 400, t, .08, .16, 'square', 160); his(t, .05, .24, 3000); } not(660, .36, .2, .1, 'triangle'); };
S.kaldir = () => { his(0, .25, .25, 1800, 300); not(330, 0, .2, .12, 'triangle', 130); };
S.gorev = () => [523, 659, 784].forEach((f, i) => not(f, i * .09, .3, .12, 'triangle'));
S.sektor = () => [523, 659, 784, 1046, 1318].forEach((f, i) => not(f, i * .075, .5, .13, 'triangle'));
S.isin = () => { not(200, 0, .6, .16, 'sine', 1400); his(0, .6, .14, 400, 4000, 2); };
S.son = () => [392, 523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { not(f, i * .2, 1.6, .12, 'triangle'); not(f / 2, i * .2, 2, .08); });
// sakin, kendi kendine üreyen fon müziği
const AK = [[110, 165, 247, 330], [87.3, 175, 262, 330], [130.8, 196, 247, 392], [98, 147, 247, 294]]; let ai = 0;
S.kare = (dt, d) => { if(!c) return; const t = c.currentTime; sup.gain.setTargetAtTime(d.sup * .3 + d.asup * .16, t, .03); sF.frequency.setTargetAtTime(1900 + d.sup * 1500 + Math.sin(t * 19) * 350 * d.sup, t, .04); jet.gain.setTargetAtTime(d.jet ? .4 : 0, t, .05); arac.gain.setTargetAtTime(d.arac ? .1 + Math.min(.08, d.arac * .06) : 0, t, .08); for(const [o, m] of aO) o.frequency.setTargetAtTime((42 + d.arac * 52) * m, t, .08); aF.frequency.setTargetAtTime(300 + d.arac * 500, t, .1);
  if(t > nt && O.ayar.muzik > 0){ nt = t + 9; const a = AK[ai++ % AK.length]; a.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i > 1 ? 'sine' : 'triangle'; o.frequency.value = f * (1 + (Math.random() - .5) * .003); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + 3.5); g.gain.linearRampToValueAtTime(0, t + 11); o.connect(g); g.connect(muz); o.start(t); o.stop(t + 11.1); }); for(let i = 0; i < 4; i++) if(Math.random() < .7) not(a[1 + (Math.random() * 3 | 0)] * 2, 1 + i * 2 + Math.random(), 2.6, .05, 'sine', null, muz); } };
})();
