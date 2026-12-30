// Som: rodinhas de plástico rolando no papel, motorzinho de brinquedo, batidas, largada, chegada,
// clima do quarto (relógio, passarinhos) e musiquinha leve; no Natal, sininhos. Pista de Mesa — criado por Diorge Terra
const A = { on: { amb: true, mus: true, sfx: true }, theme: 'quarto' };
let C = null, bus = {};
const rnd = (a, b) => a + Math.random() * (b - a), now = () => C.currentTime;
A.init = function () {
  if (C) { if (C.state === 'suspended') C.resume(); return; }
  try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const master = C.createGain(); master.gain.value = .9; const comp = C.createDynamicsCompressor(); master.connect(comp); comp.connect(C.destination);
  ['amb', 'mus', 'sfx'].forEach(k => { bus[k] = C.createGain(); bus[k].gain.value = A.on[k] ? ({ amb: .5, mus: .32, sfx: .9 })[k] : 0; bus[k].connect(master); });
  const rv = C.createConvolver(), len = C.sampleRate * 1.2, b = C.createBuffer(2, len, C.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); } rv.buffer = b; const rg = C.createGain(); rg.gain.value = .18; rv.connect(rg); rg.connect(master); bus.rev = rv;
  startEngine(); startAmb(); startMusic(); if (window.SONS) SONS.abre();
};
A.suspend = () => { if (C && C.state === 'running') C.suspend(); };
A.set = (k, v) => { A.on[k] = v; if (bus[k]) bus[k].gain.setTargetAtTime(v ? ({ amb: .5, mus: .32, sfx: .9 })[k] : 0, now(), .1); };
const noiseBuf = (() => { let nb; return () => { if (nb) return nb; nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; }; })();
function tone(f, d, v, type, t, f2, dest) { const o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dest || bus.sfx); o.start(t); o.stop(t + d + .05); }
function noise(d, v, type, f, q, t, dest) { const s = C.createBufferSource(); s.buffer = noiseBuf(); const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(g); g.connect(dest || bus.sfx); s.start(t, Math.random()); s.stop(t + d + .05); }
// ================= MOTOR =================
// Como nos jogos de corrida (loops de RPM fixos cruzados + parâmetros RPM, marcha e carga):
// cada tipo de motor ganha 3 loops sintetizados (marcha-lenta, meio e alto giro) com o pulso de cada cilindro,
// formantes do escapamento e irregularidade do V8. O jogo calcula RPM pela velocidade e pela marcha
// (troca sozinho, com corte de giro), e soma turbo assobiando, alívio "psshh", estalos na desaceleração,
// cantar de pneu e vento. O elétrico não tem marcha: assobio do motor + chiado do inversor.
const EP = {
  l4: { cyl: 4, idle: 900, red: 7400, f: [[190, 1], [560, .55], [1500, .22]], tau: .007, grit: .45, odd: 0, vol: .85, turbo: .9, pops: .5 },
  v6: { cyl: 6, idle: 800, red: 7000, f: [[150, 1], [430, .6], [1250, .25]], tau: .008, grit: .35, odd: .04, vol: 1, turbo: .6, pops: .3 },
  v8: { cyl: 8, idle: 700, red: 6600, f: [[95, 1], [260, .8], [820, .3]], tau: .011, grit: .6, odd: .32, vol: 1.2, turbo: .15, pops: .9 },
  rotativo: { cyl: 4, idle: 1100, red: 9200, f: [[260, 1], [760, .7], [2100, .4]], tau: .005, grit: .75, odd: .08, vol: .95, turbo: .7, pops: 1 },
};
const REF = [1100, 3200, 6200];
let eng = null, ek = 'v6', epow = .5; A.boost = 0;
// um loop com vários ciclos do motor (4 tempos = 2 voltas do virabrequim), circular e sem emenda
function engLoop(P, rpm) {
  const sr = C.sampleRate, cyc = 2 * 60 / rpm, nC = Math.max(4, Math.round(.12 / cyc)), len = Math.round(cyc * nC * sr), b = C.createBuffer(1, len, sr), d = b.getChannelData(0);
  const tau = P.tau * Math.sqrt(1100 / rpm) * 1.6, tl = Math.round(tau * 6 * sr);
  for (let c = 0; c < nC; c++) for (let k = 0; k < P.cyl; k++) {
    const irr = P.odd ? (k % 2 ? 1 : -1) * P.odd * .35 : 0, t0 = Math.round((c + (k + irr * .5) / P.cyl) * cyc * sr), a = .75 + Math.random() * .4 + (k % 2 ? P.odd : 0);
    for (let i = 0; i < tl; i++) { const t = i / sr, e = Math.exp(-t / tau); let v = 0; for (const [f, g] of P.f) v += g * Math.sin(2 * Math.PI * f * t * (1 + (k % 3) * .015)); v += (Math.random() * 2 - 1) * .5 * Math.exp(-t / (tau * .35)); d[(t0 + i) % len] += v * e * a; }
  }
  let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= m || 1;
  return b;
}
function shaper(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * (1 + k * 4)) / Math.tanh(1 + k * 4); } return c; }
function startEngine() {
  const out = C.createGain(); out.gain.value = 0; out.connect(bus.sfx);
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .8; const body = C.createBiquadFilter(); body.type = 'peaking'; body.Q.value = 1.2; body.gain.value = 5;
  const ws = C.createWaveShaper(); ws.oversample = '2x'; const pre = C.createGain(); pre.connect(ws); ws.connect(body); body.connect(lp); lp.connect(out);
  const cut = C.createGain(); cut.connect(pre); // corte na troca de marcha / limitador
  const lay = REF.map(() => { const g = C.createGain(); g.gain.value = 0; g.connect(cut); return { g, src: null }; });
  // admissão (ar entrando) e turbo
  const nz = () => { const s = C.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; s.start(); return s; };
  const inF = C.createBiquadFilter(); inF.type = 'bandpass'; inF.Q.value = 1.4; const inG = C.createGain(); inG.gain.value = 0; nz().connect(inF); inF.connect(inG); inG.connect(out);
  const tb = C.createOscillator(); tb.type = 'sine'; const tbG = C.createGain(); tbG.gain.value = 0; tb.connect(tbG); tbG.connect(bus.sfx); tb.start();
  // elétrico
  const e1 = C.createOscillator(), e2 = C.createOscillator(), e3 = C.createOscillator(); e1.type = 'sine'; e2.type = 'triangle'; e3.type = 'sine'; const eG = C.createGain(); eG.gain.value = 0; const e2g = C.createGain(); e2g.gain.value = .25; const e3g = C.createGain(); e3g.gain.value = .06;
  e1.connect(eG); e2.connect(e2g); e2g.connect(eG); e3.connect(e3g); e3g.connect(eG); eG.connect(bus.sfx); [e1, e2, e3].forEach(o => o.start());
  // pneu cantando, vento e rodar no chão
  const sqF = C.createBiquadFilter(); sqF.type = 'bandpass'; sqF.frequency.value = 1750; sqF.Q.value = 7; const sqG = C.createGain(); sqG.gain.value = 0; nz().connect(sqF); sqF.connect(sqG); sqG.connect(bus.sfx);
  const wF = C.createBiquadFilter(); wF.type = 'lowpass'; wF.frequency.value = 650; const wG = C.createGain(); wG.gain.value = 0; nz().connect(wF); wF.connect(wG); wG.connect(bus.sfx);
  const rF = C.createBiquadFilter(); rF.type = 'bandpass'; rF.frequency.value = 260; rF.Q.value = .6; const rG = C.createGain(); rG.gain.value = 0; nz().connect(rF); rF.connect(rG); rG.connect(bus.sfx);
  eng = { nx: [sqF, wF, rF, e1, e2g, e3g], out, lp, body, ws, pre, cut, lay, inF, inG, tb, tbG, e1, e2, e3, eG, sqG, sqF, wG, rG, rF, rpm: 800, gear: 0, boost: 0, gas: 0, shiftT: 0, popT: 0, revT: 0, built: null };
  buildEngine();
}
// troca os chiados do pneu, do vento, do asfalto e do elétrico pelos sons do banco
function reais() { const B = window.SONS; if (!B || eng.real) return; eng.real = 1; const p = (g, k, v) => { const n = B.laco(C, g, k, v); return n; };
  eng.nx.forEach(n => { try { n.disconnect(); } catch (e) { } }); p(eng.sqG, 'c/pneu_cantando', 2.5); p(eng.wG, 'c/vento_velocidade', 2.5); eng.rod = p(eng.rG, 'c/rodagem', 2.5); eng.ele = p(eng.eG, 'c/motor_eletrico', 5); }
function buildEngine() {
  if (!eng) return; reais(); const P = EP[ek]; eng.lay.forEach(l => { if (l.src) { try { l.src.stop(); } catch (e) { } l.src.disconnect(); l.src = null; } });
  if (!P) { eng.built = 'eletrico'; return; }
  if (window.SONS) { const kk = ek, nm = kk === 'l4' ? '4cil' : kk; eng.lay.forEach((l, i) => { const k = 'c/motor_' + nm + '_' + ['lenta', 'media', 'alta'][i]; SONS.pega(k).then(b => { if (ek !== kk || l.src) return; const s = C.createBufferSource(), v = C.createGain(); v.gain.value = SONS.v[k]; s.buffer = b; s.loop = true; s.connect(v); v.connect(l.g); s.start(0, Math.random()); l.src = s; }).catch(() => { }); }); eng.ws.curve = shaper(.02); eng.body.frequency.value = P.f[0][0] * 1.6; eng.built = ek; return; }
  eng.lay.forEach((l, i) => { const s = C.createBufferSource(); s.buffer = engLoop(P, REF[i]); s.loop = true; s.connect(l.g); s.start(); l.src = s; });
  eng.ws.curve = shaper(P.grit * (.7 + epow * .6)); eng.body.frequency.value = P.f[0][0] * 1.6; eng.built = ek;
}
// tipo de motor + potência (0 a 1): mais potente = mais grave, mais alto e mais áspero
A.setEngine = (k, power) => { const nk = EP[k] || k === 'eletrico' ? k : 'v6'; const np = power == null ? epow : Math.max(0, Math.min(1, power)); if (nk === ek && Math.abs(np - epow) < .05 && eng && eng.built === nk) return; ek = nk; epow = np; if (eng) buildEngine(); };
A.rev = () => { if (eng) eng.revT = .7; };
const GEAR = [.2, .36, .52, .68, .84, 1.02];
// chamado todo quadro: velocidade 0..1, ligado, superfície e { gas, brk, slip }
A.engine = function (speed01, on, surface, ctl = {}) {
  if (!eng) return; const t = now(), s = Math.max(0, Math.min(1.25, speed01)), E = eng, P = EP[ek], el = !P, dt = .016;
  const gas = on ? (ctl.gas != null ? (ctl.gas ? 1 : 0) : 1) : 0; E.revT = Math.max(0, E.revT - dt);
  const g01 = Math.max(gas, E.revT > 0 ? 1 : 0); E.gas += (g01 - E.gas) * .25;
  // pneu, vento e rodar
  E.sqG.gain.setTargetAtTime(on ? Math.min(.16, (ctl.slip || 0) * .2) * Math.min(1, s * 3) : 0, t, .05);
  E.wG.gain.setTargetAtTime(on ? s * s * .09 : 0, t, .15); E.rG.gain.setTargetAtTime(on ? .03 + s * .07 : 0, t, .1); if (E.rod) E.rod.f(.7 + s * .6); E.rF.frequency.setTargetAtTime(180 + s * 500 + (surface === 'grama' ? -80 : 0), t, .1);
  if (el) {
    const f = 140 + s * 2300 * (1 + A.boost * .15);
    if (E.ele) E.ele.f(f / 620); E.e1.frequency.setTargetAtTime(f, t, .06); E.e2.frequency.setTargetAtTime(f * 2.02, t, .06); E.e3.frequency.setTargetAtTime(3800 + s * 300, t, .2);
    E.eG.gain.setTargetAtTime(on ? (.012 + E.gas * .04 + s * .02) * (.8 + epow * .5) : 0, t, .08); E.out.gain.setTargetAtTime(0, t, .05); E.tbG.gain.setTargetAtTime(0, t, .05); return;
  }
  E.eG.gain.setTargetAtTime(0, t, .05);
  // câmbio automático: sobe no corte, reduz quando cai o giro
  let g = E.gear; const top = GEAR[g], prev = g ? GEAR[g - 1] : 0;
  if (s > top * .97 && g < GEAR.length - 1 && gas) { E.gear++; E.shiftT = .11; E.cut.gain.cancelScheduledValues(t); E.cut.gain.setValueAtTime(.25, t); E.cut.gain.linearRampToValueAtTime(1, t + .14); if (P.pops > .4 && Math.random() < P.pops) A.sfx('pop'); }
  else if (g > 0 && s < prev * .85) { E.gear--; if (!gas) A.sfx('pop', .4); }
  g = E.gear; const lo = g ? GEAR[g - 1] * .55 : 0, frac = Math.max(0, Math.min(1.04, (s - lo) / (GEAR[g] - lo)));
  let target = s < .02 ? P.idle + E.gas * .55 * (P.red - P.idle) : P.idle + frac * (P.red - P.idle);
  if (!on) target = 0;
  E.rpm += (target - E.rpm) * (target > E.rpm ? .18 : .09);
  const rpm = Math.max(P.idle * .9, E.rpm), lim = gas && rpm > P.red * .985;
  if (lim) { E.cut.gain.setTargetAtTime(Math.random() < .5 ? .3 : 1, t, .01); }
  else if (E.shiftT <= 0) E.cut.gain.setTargetAtTime(1, t, .03); E.shiftT -= dt;
  // mistura dos 3 loops pelo giro
  const w = REF.map(r => Math.max(0, 1 - Math.abs(Math.log2(rpm / r)) / 1.35)), ws = w.reduce((a, b) => a + b, 0) || 1;
  E.lay.forEach((l, i) => { l.g.gain.setTargetAtTime(w[i] / ws, t, .04); if (l.src) l.src.playbackRate.setTargetAtTime(rpm / REF[i], t, .03); });
  const load = .25 + E.gas * .75, r01 = (rpm - P.idle) / (P.red - P.idle);
  E.lp.frequency.setTargetAtTime(500 + load * 2600 + r01 * 2200, t, .05); E.pre.gain.setTargetAtTime(.5 + load * .7, t, .05);
  E.out.gain.setTargetAtTime(on ? (.05 + load * .07 + r01 * .04) * P.vol * (.8 + epow * .5) : 0, t, .06);
  E.inF.frequency.setTargetAtTime(400 + r01 * 2400, t, .05); E.inG.gain.setTargetAtTime(on ? E.gas * r01 * .03 : 0, t, .05);
  // turbo enche com giro e acelerador; soltando o pé, "psshh"
  const tb = P.turbo + A.boost * .6, nb = gas ? Math.min(1, E.boost + (r01 > .35 ? .02 : .004)) : E.boost * .9;
  if (E.boost > .55 && !gas && E.gasWas && tb > .4) A.sfx('bov', E.boost);
  E.gasWas = gas; E.boost = nb;
  E.tb.frequency.setTargetAtTime(1800 + E.boost * 3800, t, .05); E.tbG.gain.setTargetAtTime(on ? E.boost * .012 * tb : 0, t, .08);
  // estalos do escapamento na desaceleração em giro alto
  E.popT -= dt; if (on && !gas && r01 > .45 && E.popT <= 0 && Math.random() < P.pops * .25) { E.popT = .06 + Math.random() * .12; A.sfx('pop', .5 + Math.random() * .5); }
};
// sons de verdade (snd/banco.js); o que não estiver lá continua feito na hora
const NM = {"tap":"i/toque_mundo","ui":"i/abrir_painel","join":"i/entrou","check":"i/ponto_ok","lap":"i/ponto_ok","win":"i/vitoria","lose":"i/derrota","item":"i/item","title":"i/titulo","tick":"i/tique","coin":"m/moeda","buy":"m/compra","pickup":"m/apanhar","place":"m/colocar","rustle":"m/folhas","pour":"m/despejar","heal":"m/cura","squeak":"m/mola","chirp":"m/passarinho","cheer":"m/torcida","whistle":"m/apito","camera":"m/foto","snap":"m/obturador","thunder":"m/trovao","pass":"m/passou_perto","whoosh":"m/vulto","land":"m/pouso","respawn":"m/renasce","portal":"m/portal","siren":"c/sirene","bump":"c/batida_leve","crunch":"c/batida_forte","clank":"c/peca_metal","skid":"c/freada","pop":"c/estouro_escape","bov":"c/alivio_turbo","turbo":"c/turbo","nitro":"c/nitro","boom":"q/explosao","missile":"q/foguete","shot":"q/rifle_curto","mg":"d/metralhadora","alien":"d/inseto","splash":"m/queda_na_agua"}, FIXO = /^(ui|join|check|lap|win|lose|item|title|coin|buy|heal|respawn|portal|siren)$/;
const banco = (k, x) => { const B = window.SONS, d = bus.sfx, V = 1 / .81; if (!B) return false; const u = .94 + Math.random() * .12;
  if (k === 'horn') return B.toca(C, d, 'c/buzina', V, x || 1); if (k === 'latido') return B.toca(C, d, 'm/latido', V, (x || 1) * u); if (k === 'nota') return B.toca(C, d, 'i/nota', V, Math.pow(2, (x || 0) / 12)); if (k === 'beep') return B.toca(C, d, 'i/bipe', V, x ? 1.5 : .75);
  return NM[k] ? B.toca(C, d, NM[k], V * (x == null ? 1 : Math.min(1.5, x / (k === 'boom' || k === 'bov' ? 1 : .6))), FIXO.test(k) ? 1 : u) : false; };
A.sfx = function (k, x) {
  if (!C || !A.on.sfx) return; if (banco(k, x)) return; const t = now();
  switch (k) {
    case 'tap': noise(.04, .2, 'bandpass', 2200, 3, t); tone(660, .05, .05, 'sine', t); break;
    case 'vidro': for (const q of [0, .05, .1, .17]) tone(2400 + Math.random() * 2600, .16, .1, 'triangle', t + q); noise(.4, .3, 'highpass', 5000, 1, t); break;
    case 'ui': tone(880, .09, .08, 'triangle', t); tone(1320, .12, .06, 'triangle', t + .06); break;
    case 'bump': { const v = Math.min(1, x || .6); tone(140, .12, .35 * v, 'sine', t, 70); noise(.08, .3 * v, 'bandpass', 1800, 2, t); noise(.05, .2 * v, 'highpass', 4000, 1, t); break; } // plástico batendo em lápis
    case 'skid': noise(.3, .08 * (x || 1), 'bandpass', 3200, 6, t); break;
    case 'beep': tone(x ? 1320 : 660, x ? .5 : .22, .22, 'square', t); break;
    case 'lap': [784, 988, 1175].forEach((f, i) => tone(f, .18, .12, 'triangle', t + i * .08)); break;
    case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .3, .14, 'triangle', t + i * .11)); noise(1.2, .06, 'highpass', 6000, 1, t + .4); break;
    case 'lose': [523, 466, 392].forEach((f, i) => tone(f, .3, .12, 'triangle', t + i * .16)); break;
    case 'whoosh': noise(.9, .2, 'bandpass', 500, 1, t); break;
    case 'snap': noise(.03, .4, 'highpass', 3000, 1, t); tone(1800, .03, .08, 'sine', t); break; // obturador
    case 'place': tone(220, .1, .25, 'sine', t, 140); noise(.05, .2, 'lowpass', 1200, 1, t); break;
    case 'draw': noise(.06, .05, 'bandpass', 4200, 4, t); break;
    case 'turbo': noise(1.1, .28, 'bandpass', 900, 1.5, t); tone(220, .9, .08, 'sawtooth', t, 880); noise(.5, .12, 'highpass', 5000, 1, t + .1); break; // pshhh + assobio
    case 'pad': tone(520, .25, .1, 'square', t, 1040); noise(.3, .12, 'bandpass', 1800, 2, t); break; // rampa de velocidade
    case 'fall': tone(700, .8, .1, 'sine', t, 120); break;
    case 'respawn': [660, 880, 1320].forEach((f, i) => tone(f, .1, .07, 'triangle', t + i * .07)); break;
    case 'land': tone(110, .15, .3, 'sine', t, 60); noise(.1, .25, 'lowpass', 900, 1, t); break;
    case 'boom': { const v = Math.min(1.2, x || 1); noise(1.1, .5 * v, 'lowpass', 700, 1, t); tone(90, .7, .4 * v, 'sine', t, 35); noise(.25, .3 * v, 'bandpass', 2400, 1, t); break; }
    case 'missile': noise(.6, .18, 'bandpass', 1400, 2, t); tone(420, .5, .06, 'sawtooth', t, 900); break;
    case 'item': [880, 1175, 1568].forEach((f, i) => tone(f, .09, .08, 'square', t + i * .05)); break;
    case 'roll': for (let i = 0; i < 8; i++) tone(500 + i * 90, .04, .05, 'square', t + i * .05); break;
    case 'shield': tone(300, .6, .12, 'sine', t, 900); tone(600, .6, .06, 'triangle', t + .05, 1800); break;
    case 'crunch': { const v = Math.min(1, x || .6); noise(.25, .45 * v, 'bandpass', 1200, 1.5, t); noise(.15, .3 * v, 'highpass', 4000, 1, t + .03); tone(160, .12, .3 * v, 'square', t, 70); break; }
    case 'clank': tone(1600, .12, .07, 'triangle', t, 900); tone(2400, .08, .05, 'triangle', t + .07, 1500); break;
    case 'coin': tone(1568 + Math.random() * 200, .07, .05, 'square', t); tone(2093, .09, .04, 'square', t + .05); break;
    case 'pour': for (let i = 0; i < 8; i++) { noise(.09, .14, 'bandpass', 500 + Math.random() * 500, 3, t + i * .09); tone(200 + i * 30, .06, .03, 'sine', t + i * .09); } break;
    case 'heal': [523, 784, 1047].forEach((f, i) => tone(f, .14, .08, 'sine', t + i * .07)); break;
    case 'buy': tone(1046, .08, .08, 'triangle', t); tone(1568, .14, .08, 'triangle', t + .07); noise(.08, .1, 'highpass', 6000, 1, t + .05); break;
    case 'shot': noise(.06, .3, 'bandpass', 1800, 1.2, t); tone(220, .05, .12, 'square', t, 90); break;
    case 'mg': noise(.035, .2, 'bandpass', 2400, 1.5, t); tone(300, .03, .06, 'square', t, 120); break;
    case 'laser': tone(1800, .35, .09, 'sawtooth', t, 300); tone(900, .35, .06, 'square', t, 200); break;
    case 'punch': noise(.12, .45, 'lowpass', 600, 1, t); tone(120, .12, .35, 'sine', t, 50); break;
    case 'sword': noise(.25, .25, 'highpass', 3000, 1, t); tone(2400, .2, .05, 'triangle', t, 4800); break;
    case 'portal': tone(200, .5, .12, 'sine', t, 1600); tone(400, .5, .08, 'triangle', t + .05, 3200); noise(.4, .08, 'bandpass', 3000, 3, t); break;
    case 'whistle': tone(1600, .18, .14, 'sine', t, 2400); tone(2400, .25, .14, 'sine', t + .2, 1400); break;
    case 'alien': tone(900, .2, .1, 'square', t, 200); noise(.15, .2, 'bandpass', 1200, 2, t); break;
    case 'cheer': { const v = Math.min(1, x || .6); noise(1.6, .22 * v, 'bandpass', 900, .6, t); noise(1.2, .14 * v, 'bandpass', 1900, .8, t + .1); noise(.9, .1 * v, 'highpass', 3000, 1, t + .2); break; }
    case 'invis': tone(1200, .4, .08, 'sine', t, 300); tone(600, .4, .06, 'sine', t + .1, 150); break;
    case 'pop': { const v = x || .7; noise(.05, .25 * v, 'lowpass', 900, 1, t); noise(.03, .18 * v, 'bandpass', 2600, 2, t + .01); break; }
    case 'bov': noise(.5, .1 * (x || 1), 'bandpass', 2400, 1.2, t); noise(.4, .06, 'highpass', 5000, 1, t + .03); break;
    case 'pass': { const v = Math.min(1, x || .8); const s = C.createBufferSource(); s.buffer = noiseBuf(); const f = C.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(380, t + .55); const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32 * v, t + .18); g.gain.exponentialRampToValueAtTime(.0001, t + .7); s.connect(f); f.connect(g); g.connect(bus.sfx); s.start(t); s.stop(t + .8); tone(320, .5, .05 * v, 'sawtooth', t, 180); break; }
    case 'pickup': [988, 1319, 1760, 2349].forEach((f, i) => tone(f, .12, .07, 'triangle', t + i * .045)); noise(.2, .05, 'highpass', 7000, 1, t); break;
    case 'nitro': noise(1.4, .3, 'bandpass', 700, .8, t); noise(1.2, .15, 'highpass', 4000, 1, t + .05); tone(110, 1.2, .12, 'sawtooth', t, 220); break;
    case 'check': [659, 880, 1319, 1760].forEach((f, i) => tone(f, .2, .1, 'triangle', t + i * .07)); noise(.6, .05, 'highpass', 6000, 1, t + .2); break;
    case 'siren': for (let i = 0; i < 4; i++) { tone(760, .22, .05, 'square', t + i * .5); tone(980, .22, .05, 'square', t + i * .5 + .25); } break;
    case 'horn': tone(392 * (x || 1), .45, .07, 'square', t); tone(494 * (x || 1), .45, .05, 'square', t); break;
    case 'thunder': noise(3, .4, 'lowpass', 220, 1, t); noise(.6, .3, 'lowpass', 900, 1, t + .1); break;
    case 'chirp': { const v = x || .5; for (let i = 0; i < 3; i++) tone(2600 + i * 120, .07, .05 * v, 'triangle', t + i * .11, 3400); break; }
    case 'rustle': { const v = x || .4; noise(.22, .07 * v, 'highpass', 3200, 1, t); noise(.16, .05 * v, 'bandpass', 1800, 1.5, t + .08); break; }
    case 'squeak': { const v = x || .5; tone(1900, .06, .05 * v, 'square', t, 2600); tone(2100, .05, .04 * v, 'square', t + .08, 2900); break; }
    case 'latido': for (const d of [0, .2]) { tone(520 * (x || 1), .1, .1, 'sawtooth', t + d, 210 * (x || 1)); tone(300 * (x || 1), .09, .08, 'square', t + d + .01, 150 * (x || 1)); } break; case 'camera': tone(2400, .03, .06, 'square', t); tone(1500, .05, .05, 'square', t + .07); break; case 'nota': tone(523.25 * Math.pow(2, (x || 0) / 12), .22, .08, 'triangle', t); break;
    case 'join': tone(784, .12, .09, 'triangle', t); tone(1175, .16, .08, 'triangle', t + .08); break;
  }
};
A.setTheme = t => { A.theme = t; };
let rainG = null; A.env = { bio: 'campo', rain: 0 };
// clima e paisagem da estrada (modo Aventura)
A.weather = (rain, bio) => { A.env.rain = rain; if (bio) A.env.bio = bio; if (!C) return; if (window.SONS) { if (!rainG && rain) { rainG = C.createGain(); rainG.gain.value = 0; rainG.connect(bus.amb); SONS.laco(C, rainG, 'a/chuva', 1 / .45 / .35); } if (rainG) rainG.gain.setTargetAtTime(rain * .35, now(), .5); return; } if (!rainG) { const s = C.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = C.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200; const f2 = C.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 7000; rainG = C.createGain(); rainG.gain.value = 0; s.connect(f); f.connect(f2); f2.connect(rainG); rainG.connect(bus.amb); s.start(); } rainG.gain.setTargetAtTime(rain * .35, now(), .5); };
// o que se ouve em volta no mundo: grilos à noite, mar perto da praia, trem passando, bichos e passos
const LV = {}; A.noite = false;
A.volta = (n, v) => { if (!C || !window.SONS) return; let l = LV[n]; if (!l) { if (v < .02) return; l = LV[n] = SONS.laco(C, n === 'trem' ? bus.sfx : bus.amb, 'n/' + n, 0); if (!l) return; } l.g((n === 'trem' ? 1.23 : 2.2) * v, .4); };
A.vivo = (k, v = 1, r) => { if (C && A.on.sfx && window.SONS && v > .03) SONS.toca(C, bus.sfx, k, v * 1.23, r || rnd(.93, 1.07)); };
A.cala = () => { for (const n in LV) if (LV[n]) LV[n].g(0, .2); };
// quarto: relógio, passarinhos lá fora, carro passando na rua; natal: sininhos
function startAmb() {
  const air = C.createBufferSource(); air.buffer = noiseBuf(); air.loop = true; const af = C.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 300; const ag = C.createGain(); ag.gain.value = .05; air.connect(af); af.connect(ag); ag.connect(bus.amb); air.start();
  let k = 0;
  setInterval(() => {
    if (!C || C.state !== 'running') return; const t = now(); k++;
    if (A.theme !== 'estrada') noise(.015, .05, 'bandpass', 3500, 8, t); // tique-taque
    if (A.theme === 'estrada') { const b = A.env.bio; if (A.env.rain > .5 && Math.random() < .03) A.sfx('thunder'); if ((b === 'campo' || b === 'serra') && A.env.rain < .3 && Math.random() < .35) { if (window.SONS) { if (!A.noite) SONS.toca(C, bus.amb, 'a/passaro_' + (1 + Math.floor(Math.random() * 3)), 3, rnd(.94, 1.06)); return; } const f = rnd(2600, 3600); for (let i = 0; i < 4; i++) tone(f * rnd(.9, 1.15), .07, .014, 'sine', t + .15 + i * .11, f * 1.25, bus.amb); } if (b === 'cidade' && Math.random() < .12) A.sfx('horn', rnd(.8, 1.2)); return; }
    if (A.theme === 'natal') { if (k % 3 === 0) [2093, 2637, 3136].forEach((f, i) => tone(f * rnd(.98, 1.02), .6, .015, 'sine', t + i * .09, null, bus.amb)); }
    else if (Math.random() < .25) { const b = rnd(2800, 3800); for (let i = 0; i < 3; i++) tone(b * rnd(.95, 1.1), .06, .012, 'sine', t + .2 + i * .1, b * 1.2, bus.amb); }
    if (k % 41 === 13) noise(3, .03, 'lowpass', 400, 1, t); // carro passando lá fora
  }, 1000);
}
// musiquinha: violão/marimba leve em dó maior; no Natal, "jingle" com sininhos
function startMusic() {
  const beat = 60 / 112; let next = 0, bar = 0;
  const prog = [[48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [59, 62, 67]]], mid = m => 440 * Math.pow(2, (m - 69) / 12);
  const mel = [76, 74, 72, 74, 76, 76, 76, 0, 74, 74, 74, 0, 76, 79, 79, 0];
  setInterval(() => {
    if (!C || C.state !== 'running' || !A.on.mus) { next = 0; return; } if (next < now()) next = now() + .1;
    while (next < now() + .5) {
      const [r, ch] = prog[bar % 4], t = next, nat = A.theme === 'natal';
      tone(mid(r), beat * 1.8, .09, 'triangle', t, null, bus.mus); tone(mid(r + 7), beat * 1.8, .06, 'triangle', t + beat * 2, null, bus.mus);
      for (let i = 0; i < 8; i++) { const m = ch[[0, 1, 2, 1, 2, 1, 0, 2][i]] + 12; tone(mid(m), .25, .035, 'sine', t + i * beat / 2, null, bus.mus); }
      if (nat) for (let i = 0; i < 4; i++) { const m = mel[(bar * 4 + i) % 16]; if (m) { tone(mid(m + 12), .5, .03, 'sine', t + i * beat, null, bus.mus); noise(.12, .02, 'highpass', 7000, 1, t + i * beat, bus.mus); } }
      noise(.04, .025, 'highpass', 6000, 1, t + beat, bus.mus); noise(.04, .025, 'highpass', 6000, 1, t + beat * 3, bus.mus);
      bar++; next += beat * 4;
    }
  }, 150);
}
export default A;
