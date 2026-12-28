/* =========================================================
   ICONIZADOS — som da vila de Salém: vento nas árvores secas,
   fogueira estalando, grilos e coruja à noite, passarinhos de
   manhã, uivo distante e uma caixinha de música em ré menor.
   Tudo sintetizado na hora. Criado por Diorge Terra.
   ========================================================= */
(function () {
  'use strict';
  const A = { ctx: null, on: { amb: true, mus: true, sfx: true }, vol: .8 };
  window.AU = A;
  let C, master, busAmb, busMus, busSfx, rev;
  const now = () => C.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
  function impulse(sec, decay) { const len = Math.floor(C.sampleRate * sec), b = C.createBuffer(2, len, C.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); } return b; }
  const NB = {};
  function noiseBuf(sec, brown) { const k = sec + (brown ? 'b' : 'w'); if (NB[k]) return NB[k]; const b = C.createBuffer(1, Math.floor(C.sampleRate * sec), C.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return NB[k] = b; }
  A.init = function () {
    try {
      if (!C) {
        C = A.ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = C.createGain(); master.gain.value = A.vol; master.connect(C.destination);
        rev = C.createConvolver(); rev.buffer = impulse(1.6, 3.2); const rg = C.createGain(); rg.gain.value = .22; rev.connect(rg); rg.connect(master);
        busAmb = C.createGain(); busMus = C.createGain(); busSfx = C.createGain();
        busAmb.gain.value = A.on.amb ? .5 : 0; busMus.gain.value = A.on.mus ? .42 : 0; busSfx.gain.value = A.on.sfx ? .9 : 0;
        [busAmb, busMus, busSfx].forEach(b => b.connect(master)); busMus.connect(rev); busSfx.connect(rev);
        startAmb(); startMusic();
      }
      if (C.state === 'suspended') C.resume().catch(() => { });
    } catch (e) { }
  };
  A.set = function (k, v) { A.on[k] = v; if (!C) return; const b = { amb: busAmb, mus: busMus, sfx: busSfx }[k], val = v ? { amb: .5, mus: .42, sfx: .9 }[k] : 0; b.gain.setTargetAtTime(val, now(), .3); };
  A.setVol = function (v) { A.vol = v; if (master) master.gain.setTargetAtTime(v, now(), .1); };
  A.duck = function (on) { if (busMus) busMus.gain.setTargetAtTime(on ? .14 : (A.on.mus ? .42 : 0), now(), .4); };

  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function noise(dur, vol, type, f, q, dest, t0, fEnd) { const t = t0 || now(), s = C.createBufferSource(); s.buffer = noiseBuf(2); const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur); fl.Q.value = q || 1; const g = C.createGain(); env(g, t, .004, vol, dur); s.connect(fl); fl.connect(g); g.connect(dest || busSfx); s.start(t, Math.random()); s.stop(t + dur + .1); }
  function tone(f, dur, vol, type, dest, t0, fEnd, att) { att = att || .005; const t = t0 || now(), o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t + dur); env(g, t, att, vol, dur); o.connect(g); g.connect(dest || busSfx); o.start(t); o.stop(t + dur + att + .1); }
  // corda de violão (Karplus-Strong pré-calculado)
  const KS = {};
  function ksBuf(f) { const k = Math.round(f); if (KS[k]) return KS[k]; const sr = C.sampleRate, n = Math.floor(sr * 2.6), b = C.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.max(2, Math.round(sr / f)), buf = new Float32Array(P); for (let i = 0; i < P; i++) buf[i] = Math.random() * 2 - 1; let idx = 0; for (let i = 0; i < n; i++) { const a = buf[idx], nx = buf[(idx + 1) % P]; d[i] = a; buf[idx] = (a + nx) * .4985; idx = (idx + 1) % P; } return KS[k] = b; }
  function pluck(f, t, vol, dest, bright) { const s = C.createBufferSource(); s.buffer = ksBuf(f); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = bright || 3200; const g = C.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4); s.connect(lp); lp.connect(g); g.connect(dest || busMus); s.start(t); s.stop(t + 2.5); }
  // caixinha de música / cravo suave
  function bellNote(f, t, vol, dest) { [1, 2, 3.01].forEach((h, i) => tone(f * h, 1.8 / (1 + i), vol / (1 + i * 2.5), 'sine', dest || busMus, t)); }
  /* ---------- ambiente que muda com a hora ---------- */
  A.time = 'tarde';
  function startAmb() {
    const wind = C.createBufferSource(); wind.buffer = noiseBuf(8, true); wind.loop = true; const wf = C.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .6; const wg = C.createGain(); wg.gain.value = .3;
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .07; lg.gain.value = .22; lfo.connect(lg); lg.connect(wg.gain); const lf2 = C.createOscillator(), l2 = C.createGain(); lf2.frequency.value = .11; l2.gain.value = 160; lf2.connect(l2); l2.connect(wf.frequency);
    lfo.start(); lf2.start(); wind.connect(wf); wf.connect(wg); wg.connect(busAmb); wind.start();
    // fogueira: chiado grave contínuo
    const fire = C.createBufferSource(); fire.buffer = noiseBuf(8, true); fire.loop = true; const ff = C.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 700; const fgn = C.createGain(); fgn.gain.value = .12; fire.connect(ff); ff.connect(fgn); fgn.connect(busAmb); fire.start(); A.fireG = fgn;
    let tick = 0;
    const loop = () => {
      const t = now(), night = A.time === 'noite', morning = A.time === 'manha';
      if (C.state === 'running') {
        for (let i = 0; i < 6; i++) if (Math.random() < .6) noise(.015, rnd(.03, .1), 'bandpass', rnd(1800, 5000), 3, busAmb, t + rnd(0, 1)); // estalos
        if (night && Math.random() < .8) for (let i = 0; i < 3; i++) tone(rnd(4300, 4600), .035, .007, 'sine', busAmb, t + .15 + i * .08); // grilos
        if (morning && Math.random() < .35) { const b = rnd(2600, 3600); for (let i = 0; i < 3; i++) tone(b * rnd(.95, 1.15), .07, .018, 'sine', busAmb, t + i * .11, b * rnd(1.1, 1.3)); } // passarinho
        if (!night && tick % 23 === 11) { tone(rnd(700, 900), .25, .04, 'sawtooth', busAmb, t, 500); tone(rnd(700, 900), .2, .03, 'sawtooth', busAmb, t + .35, 480); } // corvo
        if (night && tick % 27 === 5) { tone(390, .35, .05, 'sine', busAmb, t, 360); tone(390, .6, .05, 'sine', busAmb, t + .5, 340); } // coruja
        if (night && tick % 61 === 30) A.sfx('howl', .5);
        if (tick % 47 === 20) noise(1, .05, 'bandpass', 280, 6, busAmb, t, 200); // rangido de madeira
      }
      tick++; setTimeout(loop, 1000);
    };
    setTimeout(loop, 800);
  }
  A.setTime = function (k) { A.time = k; if (A.fireG) A.fireG.gain.setTargetAtTime(k === 'noite' ? .2 : .1, now(), 1); };

  /* ---------- música: caixinha de música + cordas graves em ré menor, devagar ---------- */
  const mid = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[38, [62, 65, 69]], [34, [62, 65, 70]], [36, [60, 64, 67]], [33, [61, 64, 69]], [38, [62, 65, 69]], [41, [60, 65, 69]], [43, [62, 67, 70]], [33, [61, 64, 67]]];
  const MEL = [74, 72, 69, 70, 69, 67, 65, 64, 65, 67, 69, 62];
  function pad(f, t, dur, vol) { const o = C.createOscillator(), o2 = C.createOscillator(), g = C.createGain(), lp = C.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.004; lp.type = 'lowpass'; lp.frequency.value = 480; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .35); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(busMus); [o, o2].forEach(x => { x.start(t); x.stop(t + dur + .1); }); }
  function startMusic() {
    let bar = 0, next = 0, m = 0;
    setInterval(() => {
      if (!C || C.state !== 'running' || !A.on.mus) { next = 0; return; }
      const tense = A.mood === 'tense', beat = 60 / (tense ? 92 : 70); if (next < now()) next = now() + .1;
      while (next < now() + .6) {
        const [root, ch] = CH[bar % CH.length], t = next;
        pad(mid(root), t, beat * 4.2, .05); pad(mid(root + 12), t, beat * 4.2, .025);
        [0, 1, 2, 1, 2, 0].forEach((k, i) => { if (Math.random() < .85) bellNote(mid(ch[k] + 12), t + i * beat * 4 / 6 + rnd(0, .01), .05); });
        if (bar % 4 >= 2) { bellNote(mid(MEL[m % MEL.length] + 12), t + beat * .5, .06); bellNote(mid(MEL[(m + 1) % MEL.length] + 12), t + beat * 2.5, .05); m += 2; }
        if (tense) for (let i = 0; i < 4; i++) tone(55, .12, .12, 'sine', busMus, t + i * beat, 40); // batida de coração
        bar++; next += beat * 4;
      }
    }, 200);
  }
  A.mood = 'calm';

  /* ---------- efeitos ---------- */
  A.sfx = function (k, x) {
    if (!C || !A.on.sfx) return; const t = now();
    switch (k) {
      case 'tap': noise(.02, .22, 'bandpass', 1400, 4, null, t); tone(320, .06, .08, 'sine', null, t, 260); break; // toque de madeira
      case 'ui': bellNote(mid(74), t, .1, busSfx); bellNote(mid(81), t + .07, .07, busSfx); break;
      case 'card': noise(.18, .14, 'bandpass', 2600, 1.2, null, t, 1200); break; // papel deslizando
      case 'deal': for (let i = 0; i < Math.min(12, x || 6); i++) noise(.12, .1, 'bandpass', rnd(2000, 3200), 1.4, null, t + i * .09, 1200); break;
      case 'pick': noise(.03, .3, 'bandpass', 2000, 3, null, t); bellNote(mid(81), t, .08, busSfx); break;
      case 'bubble': for (let i = 0; i < 9; i++) { const f = rnd(180, 420); tone(f, .09, .09, 'sine', null, t + i * rnd(.06, .14), f * 2.2); } break;
      case 'poof': noise(.6, .3, 'lowpass', 2400, .7, null, t, 200); tone(90, .5, .2, 'sine', null, t, 40); bellNote(mid(86), t + .05, .08, busSfx); break;
      case 'whoosh': noise(1.1, .25, 'bandpass', 300, 1, null, t, 2400); noise(.8, .1, 'highpass', 4000, 1, null, t + .3); break;
      case 'vote': tone(140, .12, .35, 'sine', null, t, 70); noise(.05, .3, 'lowpass', 1200, 1, null, t); break; // carimbo de cera
      case 'tick': noise(.02, .25, 'bandpass', 2600, 6, null, t); break;
      case 'bell': for (let i = 0; i < (x || 3); i++) [1, 2.4, 3.9, 5.4].forEach((h, j) => tone(330 * h, 2.4, .12 / (1 + j * 1.6), 'sine', null, t + i * .9)); break; // sino da igreja
      case 'drum': for (let i = 0; i < 16; i++) { tone(90, .09, .1 + i * .012, 'sine', null, t + i * .09, 55); noise(.05, .06 + i * .006, 'lowpass', 600, 1, null, t + i * .09); } break;
      case 'caught': [62, 65, 69, 74].forEach((m, i) => { bellNote(mid(m + 12), t + i * .06, .12, busSfx); pad(mid(m), t, 2.4, .05); }); tone(110, .5, .3, 'sine', null, t, 55); break;
      case 'escape': { [74, 77, 81, 86, 89].forEach((m, i) => bellNote(mid(m), t + i * .07, .1, busSfx)); for (let i = 0; i < 5; i++) tone(rnd(500, 700), .1, .05, 'triangle', null, t + .5 + i * .12, rnd(800, 1000)); break; } // risadinha de bruxa
      case 'point': [69, 74, 78].forEach((m, i) => bellNote(mid(m + 12), t + i * .06, .09, busSfx)); break;
      case 'howl': { const o = C.createOscillator(), g = C.createGain(), lp = C.createBiquadFilter(), v = x || 1; o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(560, t + .9); o.frequency.setValueAtTime(560, t + 1.9); o.frequency.linearRampToValueAtTime(420, t + 3.2); lp.type = 'bandpass'; lp.frequency.value = 900; lp.Q.value = 3; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07 * v, t + .6); g.gain.setValueAtTime(.07 * v, t + 2.4); g.gain.exponentialRampToValueAtTime(.0001, t + 3.3); o.connect(lp); lp.connect(g); g.connect(busAmb); g.connect(rev); o.start(t); o.stop(t + 3.4); break; }
      case 'win': { const s = [[38, [62, 65, 69, 74]], [34, [62, 65, 70, 74]], [36, [64, 67, 72, 76]], [38, [62, 66, 69, 74, 78]]]; s.forEach(([r, ns], i) => { const tt = t + i * .55; pad(mid(r), tt, 1.2, .07); ns.forEach((m, j) => bellNote(mid(m + 12), tt + j * .05, .1, busSfx)); }); A.sfx('bell', 2); break; }
      case 'lose': bellNote(mid(62), t, .1, busSfx); bellNote(mid(57), t + .2, .1, busSfx); break;
      case 'steps': for (let i = 0; i < 6; i++) { noise(.08, .16, 'lowpass', 420, 1, null, t + i * .4); tone(60, .08, .12, 'sine', null, t + i * .4, 45); } break;
      case 'page': noise(.25, .14, 'bandpass', 3400, .9, null, t, 1800); break;
    }
  };
})();
