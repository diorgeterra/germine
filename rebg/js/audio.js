/* =========================================================
   REDI ELOU BLU GRIM — som: jardim ao entardecer, koto e madeira
   Tudo sintetizado na hora (Web Audio), sem arquivos.
   ========================================================= */
(function () {
  'use strict';
  const A = { ctx: null, on: { amb: true, mus: true, sfx: true }, vol: .8 };
  window.AU = A;
  let C, master, busAmb, busMus, busSfx, rev;
  const now = () => C.currentTime;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function impulse(sec, decay) {
    const len = Math.floor(C.sampleRate * sec), b = C.createBuffer(2, len, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  function noiseBuf(sec, brown) {
    const b = C.createBuffer(1, Math.floor(C.sampleRate * sec), C.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    return b;
  }
  A.init = function () {
    try {
      if (!C) {
        C = A.ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = C.createGain(); master.gain.value = A.vol; master.connect(C.destination);
        rev = C.createConvolver(); rev.buffer = impulse(2.6, 3); const rg = C.createGain(); rg.gain.value = .28; rev.connect(rg); rg.connect(master);
        busAmb = C.createGain(); busMus = C.createGain(); busSfx = C.createGain();
        busAmb.gain.value = A.on.amb ? .55 : 0; busMus.gain.value = A.on.mus ? .5 : 0; busSfx.gain.value = A.on.sfx ? .9 : 0;
        [busAmb, busMus, busSfx].forEach(b => b.connect(master)); busMus.connect(rev); busAmb.connect(rev);
        startAmb(); startMusic();
      }
      if (C.state === 'suspended') C.resume().catch(() => { });
    } catch (e) { }
  };
  A.set = function (k, v) { A.on[k] = v; if (!C) return; const b = { amb: busAmb, mus: busMus, sfx: busSfx }[k], val = v ? { amb: .55, mus: .5, sfx: .9 }[k] : 0; b.gain.setTargetAtTime(val, now(), .3); };
  A.setVol = function (v) { A.vol = v; if (master) master.gain.setTargetAtTime(v, now(), .1); };
  A.duck = function (on) { if (!busMus) return; busMus.gain.setTargetAtTime(on ? .15 : (A.on.mus ? .5 : 0), now(), .4); };

  /* ---------- blocos de som ---------- */
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function noise(dur, vol, type, f, q, dest, t0, fEnd) {
    const t = t0 || now(), s = C.createBufferSource(); s.buffer = noiseBuf(dur + .05);
    const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur); fl.Q.value = q || 1;
    const g = C.createGain(); env(g, t, .004, vol, dur); s.connect(fl); fl.connect(g); g.connect(dest || busSfx); s.start(t); s.stop(t + dur + .1);
  }
  function tone(f, dur, vol, type, dest, t0, fEnd, att) {
    att = att || .005; const t = t0 || now(), o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
    env(g, t, att, vol, dur); o.connect(g); g.connect(dest || busSfx); o.start(t); o.stop(t + dur + att + .1);
  }
  // corda dedilhada (koto): harmônicos com decaimento e leve queda de afinação no ataque
  function koto(f, t, vol, dest) {
    const out = C.createGain(); out.gain.value = vol; out.connect(dest || busMus);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + 1.2); lp.connect(out);
    [1, 2, 3, 4.02, 5.03].forEach((h, k) => {
      const o = C.createOscillator(), g = C.createGain(); o.type = k ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f * h * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * h, t + .05);
      const dec = 2.6 / (1 + k * .9); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5 / (1 + k * 1.3), t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dec);
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + dec + .1);
    });
    const s = C.createBufferSource(); s.buffer = noiseBuf(.05); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 4; bp.Q.value = 2; const ng = C.createGain(); env(ng, t, .002, .25, .04); s.connect(bp); bp.connect(ng); ng.connect(out); s.start(t); s.stop(t + .08);
  }
  // flauta shakuhachi: seno suave com sopro e vibrato lento
  function shaku(f, t, dur, vol) {
    const o = C.createOscillator(), g = C.createGain(), lf = C.createOscillator(), lg = C.createGain();
    o.type = 'sine'; o.frequency.value = f; lf.frequency.value = 4.6; lg.gain.value = f * .008; lf.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .5); g.gain.setValueAtTime(vol, t + dur - .8); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(busMus); o.start(t); o.stop(t + dur + .1); lf.start(t); lf.stop(t + dur + .1);
    const s = C.createBufferSource(); s.buffer = noiseBuf(dur); const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 1.2; const ng = C.createGain(); ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(vol * .35, t + .3); ng.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(bp); bp.connect(ng); ng.connect(busMus); s.start(t); s.stop(t + dur);
  }

  /* ---------- ambiente: vento, água, pássaros e o shishi-odoshi ---------- */
  function startAmb() {
    const wind = C.createBufferSource(); wind.buffer = noiseBuf(8, true); wind.loop = true;
    const wf = C.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420; const wg = C.createGain(); wg.gain.value = .35;
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .07; lg.gain.value = .18; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
    wind.connect(wf); wf.connect(wg); wg.connect(busAmb); wind.start();
    const water = C.createBufferSource(); water.buffer = noiseBuf(6); water.loop = true;
    const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = .8; const wg2 = C.createGain(); wg2.gain.value = .045;
    water.connect(bp); bp.connect(wg2); wg2.connect(busAmb); water.start();
    const loop = () => {
      const t = now();
      if (Math.random() < .5) { for (let i = 0; i < 6; i++) tone(rnd(1800, 3600), .04, .012, 'sine', busAmb, t + i * rnd(.03, .09)); } // gotas
      if (Math.random() < .16 && !/yokai|halloween|inverno|natal/.test(TH)) bird(t + rnd(0, 1));
      if (Math.random() < .35) themeAmb(t);
      setTimeout(loop, rnd(900, 2400));
    };
    setTimeout(loop, 1500);
    const sozu = () => { A.sozu(); setTimeout(sozu, rnd(24000, 42000)); };
    setTimeout(sozu, 9000);
  }
  function bird(t) { // uguisu: nota longa e um floreio
    const o = C.createOscillator(), g = C.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(1500, t); o.frequency.linearRampToValueAtTime(1550, t + .5); o.frequency.exponentialRampToValueAtTime(2600, t + .62); o.frequency.exponentialRampToValueAtTime(1900, t + .74); o.frequency.exponentialRampToValueAtTime(3000, t + .82);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.03, t + .1); g.gain.setValueAtTime(.03, t + .7); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
    o.connect(g); g.connect(busAmb); o.start(t); o.stop(t + 1);
  }
  A.sozu = function () { if (!C) return; const t = now(); noise(.06, .5, 'bandpass', 900, 3, busAmb, t); tone(320, .25, .2, 'triangle', busAmb, t, 260); tone(180, .4, .12, 'sine', busAmb, t + .01); noise(.9, .05, 'bandpass', 2200, 1, busAmb, t + .2); };

  /* ---------- música por tema ---------- */
  let TH = 'outono';
  const SCALES = {
    in: [146.83, 155.56, 196, 220, 233.08],      // Ré, Mi♭, Sol, Lá, Si♭ (miyako-bushi)
    yo: [146.83, 164.81, 196, 220, 246.94],      // Ré, Mi, Sol, Lá, Si (alegre)
    maj: [196, 220, 246.94, 293.66, 329.63],     // pentatônica maior em Sol
    dim: [146.83, 155.56, 207.65, 220, 277.18],  // sombria
  };
  let SC_ = SCALES.in;
  const note = k => SC_[((k % 5) + 5) % 5] * Math.pow(2, Math.floor(k / 5));
  const MUS = {
    outono: { sc: 'in', gap: [4200, 7600], ph: [3, 6], shaku: .22, vol: .18 },
    primavera: { sc: 'yo', gap: [3400, 6000], ph: [4, 7], shaku: .12, vol: .17 },
    verao: { sc: 'yo', gap: [3200, 5600], ph: [4, 7], shaku: .08, vol: .16 },
    inverno: { sc: 'in', gap: [6000, 9500], ph: [2, 4], shaku: .3, vol: .14, low: 1 },
    yokai: { sc: 'dim', gap: [5200, 8800], ph: [2, 4], shaku: .45, vol: .15, low: 1 },
    natal: { sc: 'maj', gap: [3600, 5200], ph: [5, 8], shaku: 0, vol: .13, bell: 1 },
    halloween: { sc: 'dim', gap: [4200, 7000], ph: [3, 5], shaku: .2, vol: .14, box: 1 },
    carnaval: { sc: 'maj', gap: [2600, 3600], ph: [6, 9], shaku: 0, vol: .12, samba: 1 },
    pascoa: { sc: 'maj', gap: [3600, 5600], ph: [4, 7], shaku: 0, vol: .14, box: 1 },
  };
  A.setTheme = function (n) { TH = MUS[n] ? n : 'outono'; SC_ = SCALES[MUS[TH].sc]; };
  function bell(f, t, vol, dest) { // sino / caixinha de música
    [1, 2.76, 5.4].forEach((h, k) => tone(f * h, 2.2 / (1 + k), vol / (1 + k * 1.8), 'sine', dest || busMus, t));
  }
  function startMusic() {
    let step = 0, k = 5;
    const loop = () => {
      const M = MUS[TH];
      if (C.state === 'running' && A.on.mus) {
        const t = now() + .05, phrase = M.ph[0] + Math.floor(Math.random() * (M.ph[1] - M.ph[0] + 1));
        for (let i = 0; i < phrase; i++) {
          k += Math.random() < .5 ? -1 : 1 + (Math.random() < .2 ? 1 : 0); k = Math.max(M.low ? 0 : 2, Math.min(M.low ? 9 : 12, k));
          const tt = t + i * (M.samba ? .3 : rnd(.32, .62));
          if (M.bell || M.box) bell(note(k + 5), tt, M.vol * (M.box && TH === 'halloween' ? .5 : .45));
          if (!M.box || Math.random() < .4) koto(note(k), tt, M.vol);
        }
        if (step % 2 === 0) koto(note(k - 5), t, M.vol * .7);
        if (Math.random() < M.shaku) shaku(note(k + (M.low ? 0 : 5)), t + rnd(1, 2.5), rnd(2.5, 4), .05);
        step++;
      }
      setTimeout(loop, rnd(M.gap[0], M.gap[1]));
    };
    setTimeout(loop, 2500);
    // batucada (carnaval) e guizos (natal), agendados à frente do relógio
    let next = 0, s16 = 0;
    setInterval(() => {
      if (!C || C.state !== 'running') return; const M = MUS[TH];
      if (!A.on.mus || !(M.samba || M.bell)) { next = 0; return; }
      const bpm = M.samba ? 96 : 84, dur = 60 / bpm / 4;
      if (next < now()) next = now() + .05;
      while (next < now() + .3) {
        const b = s16 % 16, t = next;
        if (M.samba) {
          if (b % 8 === 4) { tone(58, .4, .55, 'sine', busMus, t, 40); } else if (b % 8 === 0) tone(64, .25, .25, 'sine', busMus, t, 48); // surdo
          noise(.03, b % 2 ? .05 : .09, 'highpass', 6500, .7, busMus, t); // ganzá
          if ([0, 3, 6, 10, 12].includes(b)) { tone(820, .05, .07, 'triangle', busMus, t); noise(.03, .08, 'bandpass', 3800, 4, busMus, t); } // tamborim
          if (b === 14 && Math.random() < .35) { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(760, t + .12); o.frequency.exponentialRampToValueAtTime(420, t + .26); env(g, t, .01, .05, .26); o.connect(g); g.connect(busMus); o.start(t); o.stop(t + .35); } // cuíca
        } else if (b % 2 === 0) { noise(.06, b % 4 === 0 ? .05 : .03, 'highpass', 7000, 1, busMus, t); if (b % 4 === 0) tone(5200, .08, .008, 'sine', busMus, t); } // guizos
        s16++; next += dur;
      }
    }, 90);
  }
  // sons de ambiente próprios de cada tema
  function themeAmb(t) {
    switch (TH) {
      case 'verao': for (let i = 0; i < 3; i++) noise(rnd(.6, 1.4), .025, 'bandpass', rnd(4200, 6000), 8, busAmb, t + i * .5); if (Math.random() < .3) bell(note(12) * 2, t + 1, .03, busAmb); break; // cigarras e fūrin
      case 'yokai': case 'halloween': for (let i = 0; i < 4; i++) tone(rnd(3800, 4400), .05, .01, 'sine', busAmb, t + i * .11); if (Math.random() < .25) { tone(330, .5, .04, 'sine', busAmb, t + .3, 300); tone(290, .7, .04, 'sine', busAmb, t + .9, 260); } break; // grilos e coruja
      case 'inverno': case 'natal': if (Math.random() < .18) { tone(110, 6, .06, 'sine', busAmb, t, 108); tone(277, 4, .015, 'sine', busAmb, t); } break; // sino do templo ao longe
      case 'carnaval': if (Math.random() < .15) { tone(2400, .12, .03, 'sine', busAmb, t); tone(2400, .25, .03, 'sine', busAmb, t + .18); } break; // apito
      case 'primavera': case 'pascoa': if (Math.random() < .3) bird(t + rnd(0, 1)); break;
    }
  }
  A._themeAmb = t => themeAmb(t);

  /* ---------- efeitos ---------- */
  A.sfx = function (k, x) {
    if (!C || !A.on.sfx) return; const t = now();
    switch (k) {
      case 'place': noise(.05, .55, 'bandpass', 2300, 1.4, null, t); tone(190, .12, .25, 'triangle', null, t, 120); noise(.12, .12, 'lowpass', 600, .7, null, t + .01); break;
      case 'stack': noise(.04, .4, 'bandpass', 2800, 2, null, t); noise(.04, .3, 'bandpass', 2400, 2, null, t + .07); break;
      case 'lift': noise(.18, .06, 'highpass', 1500, .7, null, t, 3500); break;
      case 'flip': noise(.22, .12, 'bandpass', 1200, .8, null, t, 3200); break;
      case 'throw': noise(.25, .08, 'highpass', 900, .7, null, t, 2500); break;
      case 'dice': { const v = Math.max(.15, x || 1); noise(.04, .5 * v, 'bandpass', 3200, 2.5, null, t); tone(420, .06, .12 * v, 'triangle', null, t, 300); break; }
      case 'tap': noise(.03, .25, 'bandpass', 1800, 3, null, t); tone(660, .08, .05, 'sine', null, t); break;
      case 'ui': koto(note(8), t, .14, busSfx); break;
      case 'good': [0, 2, 4, 7].forEach((d, i) => tone(note(10 + d) * 2, 1.8, .05, 'sine', busSfx, t + i * .07)); tone(note(14) * 4, 2.4, .02, 'sine', busSfx, t + .3); break; // fūrin (sino de vento)
      case 'bad': tone(70, .9, .45, 'sine', null, t, 45); noise(.3, .35, 'lowpass', 260, 1, null, t); koto(note(1), t + .05, .2, busSfx); koto(note(2), t + .08, .16, busSfx); break; // taiko
      case 'convert': [0, 3, 5].forEach((d, i) => koto(note(7 + d), t + i * .09, .2, busSfx)); break;
      case 'skip': koto(note(4), t, .16, busSfx); koto(note(3), t + .2, .14, busSfx); break;
      case 'out': tone(98, 3, .25, 'sine', null, t, 92); tone(196.5, 2.4, .08, 'sine', null, t); tone(293, 2, .04, 'sine', null, t); break; // gongo
      case 'turn': koto(note(9), t, .12, busSfx); break;
      case 'win': [0, 1, 2, 3, 4, 5, 7, 9].forEach((d, i) => koto(note(5 + d), t + i * .13, .22, busSfx)); tone(65, 1.2, .4, 'sine', null, t + 1.1, 45); tone(65, 1.2, .4, 'sine', null, t + 1.5, 45); break;
      case 'yokai': noise(.8, .08, 'bandpass', 500, 1.5, null, t, 1500); tone(220, .8, .04, 'sine', null, t, 330); break;
      case 'bite': noise(.06, .5, 'lowpass', 900, 1, null, t); tone(120, .15, .3, 'triangle', null, t, 60); noise(.05, .4, 'lowpass', 700, 1, null, t + .12); break;
      case 'poof': noise(.6, .2, 'bandpass', 1800, .6, null, t, 400); [0, 4, 7].forEach((d, i) => tone(note(10 + d) * 2, 1, .04, 'sine', null, t + i * .05)); break;
      case 'melt': for (let i = 0; i < 5; i++) tone(rnd(1500, 2600), .06, .03, 'sine', null, t + i * .09, 900); break;
      case 'snow': noise(1.2, .12, 'lowpass', 1200, .5, null, t, 300); break;
      case 'item': [0, 2, 4].forEach((d, i) => koto(note(8 + d), t + i * .07, .18, busSfx)); break;
      case 'door': noise(1.4, .08, 'bandpass', 700, .6, null, t, 400); break;
      case 'open': A.sozu(); setTimeout(() => { if (C) [0, 2, 4, 5, 7].forEach((d, i) => koto(note(3 + d), now() + i * .22, .2)); }, 500); break;
    }
  };
})();
