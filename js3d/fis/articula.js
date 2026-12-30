// 🦾 Oficina — articulações, pistões, guincho, garra, programação e areia.
// Criado por Diorge Terra
// Uma articulação tem dois lados: a base (onde ela está presa) e a saída (a face para onde ela aponta).
// Tudo que encosta só na saída vira um "membro": um corpo próprio, preso à base por uma junta com motor.
// Programa na ficha:
//   a: [[peça, modo, mín, máx, velocidade, atraso, canal], ...]   c: { canal: nome }
//   q: [[nome, quando, [[canal ou comando, valor, junto], ...]], ...]
import { PECAS, CARGAS, C, caixa, encosta, gira, mundoP, local } from './oficina.js';
import { vir, DIRS, VIRA } from './sistemas.js';
import * as AV from './avancado.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z), mul = (a, s) => v3(a.x * s, a.y * s, a.z * s), sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z), len = a => Math.hypot(a.x, a.y, a.z);
const cross = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x), QI = { x: 0, y: 0, z: 0, w: 1 };

export const MODOS = ['Segurar o botão', 'Liga e desliga', 'Quando a máquina anda', 'Junto com a direção', 'Sempre mexendo'];
export const QUANDO = ['Botão na tela', 'Quando começar a andar', 'Quando der ré', 'Quando parar', 'Quando chegar perto de uma carga', 'Quando tocar numa peça'];
export const CMD = { 90: 'Esperar', 91: 'Garra ou gancho', 92: 'Cabo do guincho', 93: 'Caçamba', 94: 'Pá sobe e desce', 95: 'Pá tomba' };
const FAIXA = { sobe: [-90, 170], lado: [-120, 120], giro: [-170, 170], estica: [0, 100], mastro: [0, 100], gira9: [0, 240] };
export const faixa = P => FAIXA[P.art], linear = P => P.art === 'estica' || P.art === 'mastro' || P.art === 'mola' || P.art === 'lanca';
const BASE = { sobe: [-45, 80], lado: [-60, 60], giro: [-170, 170], estica: [0, 100], mastro: [0, 100], gira9: [0, 40] };
export const saida = p => PECAS[p[0]].art === 'mastro' ? 0 : vir(PECAS[p[0]], p);

/* ---------- quem mexe com quem ---------- */
const naSaida = (p, q) => { if (!PECAS[p[0]].art) return false; const d = DIRS[saida(p)], k = d.findIndex(v => v), A = caixa(p), B = caixa(q); return d[k] > 0 ? B.a[k] === A.b[k] : B.b[k] === A.a[k]; };
export function grupos(ps, raiz = 0, ok = null) { // cada peça tem dois nós: base (i) e saída (n+i)
  const n = ps.length, pai = Array.from({ length: n * 2 }, (_, i) => i), ac = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; }, vale = i => !ok || ok.has(i);
  for (let i = 0; i < n; i++) if (!PECAS[ps[i][0]].art) pai[ac(n + i)] = ac(i);
  for (let i = 0; i < n; i++) if (vale(i)) for (let j = i + 1; j < n; j++) if (vale(j) && encosta(ps[i], ps[j])) pai[ac(naSaida(ps[i], ps[j]) ? n + i : i)] = ac(naSaida(ps[j], ps[i]) ? n + j : j);
  const num = new Map([[ac(raiz), 0]]), g = [], js = [], trava = [], vazia = []; for (let i = 0; i < n; i++) { const r = ac(i); if (!num.has(r)) num.set(r, num.size); g[i] = num.get(r); }
  for (let i = 0; i < n; i++) if (vale(i) && PECAS[ps[i][0]].art) { const a = ac(i), b = ac(n + i); if (a === b) trava.push(i); else if (!num.has(b)) vazia.push(i); else js.push([i, num.get(a), num.get(b)]); }
  return { g, js, trava, vazia, n: num.size };
}
/* ---------- programa: completa o que falta e limpa o que vem de fora ---------- */
const it = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
export function progDe(f) { // uma linha por articulação; pares espelhados nascem no mesmo canal
  const L = [], A = new Map((f.a || []).map(x => [x[0], x])), us = new Set((f.a || []).map(x => x[6])); let c = 0;
  f.p.forEach((p, i) => { const P = PECAS[p[0]]; if (!P.art || P.auto) return; let x = A.get(i); if (!x) { const e = L.find(y => { const q = f.p[y[0]]; return q[0] === p[0] && q[2] === p[2] && q[3] === p[3] && q[1] !== p[1]; }); let k; if (e) k = e[6]; else { while (us.has(c) && c < 11) c++; k = c; us.add(k); } const b = BASE[P.art]; x = [i, e ? e[1] : P.art === 'gira9' ? 1 : 0, e ? e[2] : b[0], e ? e[3] : b[1], e ? e[4] : 2, e ? e[5] : 0, k]; } L.push([...x]); });
  return L;
}
export function limpaProg(f, p) {
  const o = {}, n = p.length, vi = new Set(); if (Array.isArray(f.a)) { const a = f.a.slice(0, 60).filter(x => Array.isArray(x) && it(x[0], 0, n - 1, -1) >= 0 && PECAS[p[x[0]][0]].art && !PECAS[p[x[0]][0]].auto && !vi.has(x[0]) && vi.add(x[0])).map(x => { const F = faixa(PECAS[p[x[0]][0]]), a = it(x[2], F[0], F[1], F[0]), b = it(x[3], F[0], F[1], F[1]); return [x[0], it(x[1], 0, 4, 0), Math.min(a, b), Math.max(a, b), it(x[4], 1, 300, 2), it(x[5], 0, 3, 0), it(x[6], 0, 11, 0)]; }); if (a.length) o.a = a; }
  if (f.c && typeof f.c === 'object') { const c = {}; for (let i = 0; i < 12; i++) if (typeof f.c[i] === 'string') { const s = f.c[i].replace(/[<>&"']/g, '').trim().slice(0, 14); if (s) c[i] = s; } if (Object.keys(c).length) o.c = c; }
  if (Array.isArray(f.q)) { const q = f.q.slice(0, 6).filter(x => Array.isArray(x) && Array.isArray(x[2])).map((x, i) => [String(x[0] || 'Programa ' + (i + 1)).replace(/[<>&"']/g, '').slice(0, 18), it(x[1], 0, 5, 0), x[2].slice(0, 16).filter(s => Array.isArray(s) && (it(s[0], 0, 11, -1) >= 0 || CMD[s[0]])).map(s => [s[0], it(s[1], -200, 200, 0), s[2] ? 1 : 0]), ...(it(x[3], 0, n - 1, -1) >= 0 ? [x[3]] : [])]); if (q.length) o.q = q; }
  return o;
}
export const nomeCanal = (f, k) => (f.c && f.c[k]) || 'Junta ' + (k + 1);

/* ---------- corpo dos membros e juntas ---------- */
export function eixoDe(k) { // eixo e sentido: positivo levanta, avança ou abre para fora
  const d = v3(...DIRS[saida(k.x)]), P = k.P; if (P.art === 'giro' || P.art === 'gira9') return d; if (P.art === 'estica' || P.art === 'mola' || P.art === 'lanca') return d; if (P.art === 'mastro') return v3(0, 1, 0);
  if (P.art === 'sobe' || P.art === 'cata') return cross(d, d.y ? v3(0, 0, 1) : v3(0, 1, 0)); return d.x ? cross(d, v3(0, 0, 1)) : d.z ? v3(0, 1, 0) : cross(d, v3(k.c.x < -.05 ? -1 : 1, 0, 0));
}
export function membro(v, k) { // corpo em que a peça mora
  const g = v.G.g[k.i]; if (!g) return v.chassi; let e = v.mem.get(g); if (e && v.M.ents.has(e)) return e;
  let b = v.chassi.body; for (const [i, a, c] of v.G.js) { const o = a === g ? c : c === g ? a : -1; if (o < 0) continue; const x = o ? v.mem.get(o) : v.chassi; if (x && x.body && x.body.isValid()) { b = x.body; break; } }
  e = v.M.ent({ tipo: 'membro', v, g, pecas: new Set(), body: v.M.corpo({ ...b.translation() }, { ...b.rotation() }, { ...b.linvel() }, { ...b.angvel() }) }); e.body.setLinearDamping(.05); e.body.setAngularDamping(.4); v.mem.set(g, e); return e;
}
export function juntas(v) {
  const M = v.M, R = M.R; for (const [i, a, b] of v.G.js) { const k = v.porI.get(i); if (!k || !k.preso || k.jt && k.jt.isValid()) continue; const A = a ? v.mem.get(a) : v.chassi, B = b ? v.mem.get(b) : v.chassi; if (!A || !B || !M.ents.has(A) || !M.ents.has(B)) continue; const P = k.P, e = eixoDe(k); let j;
    if (linear(P)) { j = M.w.createImpulseJoint(R.JointData.prismatic(k.c, k.c, e), A.body, B.body, true); j.setLimits(P.art === 'mola' ? -P.curso : -.01, P.curso + .01); } else { j = M.w.createImpulseJoint(R.JointData.revolute(k.c, k.c, e), A.body, B.body, true); }
    j.setContactsEnabled(false); j.configureMotorModel(R.MotorModel.ForceBased); j.setMotorMaxForce(P.forca); k.kk = P.dura || 3e6; k.dd = k.kk * .1; k.jt = j; k.placa = B; k.ang = 0; k.alvo = null; B.rev++; j.configureMotorPosition(0, k.kk, k.dd); }
}
export const soltaJunta = (v, k) => { if (k.jt) { if (k.jt.isValid()) v.M.w.removeImpulseJoint(k.jt, true); k.jt = null; if (k.placa) k.placa.rev++; k.placa = null; } };

/* ---------- a cada passo ---------- */
export function comecaProg(v) { v.pg = new Map(progDe(v.ficha).map(x => [x[0], x])); v.arts = v.pecas.filter(k => k.P.art); v.lig = {}; v.can = {}; v.fi = 0; v.seqs = (v.ficha.q || []).map(q => ({ n: q[0], w: q[1], p: q[2], k: q[3], i: -1 })); v.andou = 0; v.res = v.pecas.filter(k => k.P.areia); }
const alvoDe = (P, x) => linear(P) ? x / 100 * P.curso : x * RAD;
export function passoArt(v, dt) {
  if (!v.ctls || v.ctlN !== v.pecas.length + v.faltam * 99) { v.ctls = AV.controles(v); v.ctlN = v.pecas.length + v.faltam * 99; } if (v.ctls.size) AV.moveAlav(v, dt); if ((v.tEn = (v.tEn || 0) - dt) <= 0) { v.tEn = .3; for (const k of v.arts) if (k.P.ele) k.temE = AV.energia(v, k); }
  const c = v.ctl, ar = c.arts || {}, M = v.M; const mv = c.acel || (v.voa ? 0 : 0); v.fi += mv * dt;
  for (const k of v.arts) { if (!k.jt || !k.preso || k.P.auto || k.P.ele && !k.temE) continue; const [, modo, mi, ma, ve, at, cn] = v.pg.get(k.i) || [0, 0, -45, 80, 2, 0, 0], P = k.P; if (P.art === 'gira9') { const m = v.can[cn], s = modo === 0 ? (ar[cn] ? (v.can[cn] = null, ar[cn]) : m || 0) : modo === 1 ? (m != null ? m : v.lig[cn] ? 1 : 0) : modo === 2 ? mv : modo === 3 ? (c.dir || 0) : 1, w = s * ma * Math.PI / 30 * (at > 1 ? -1 : 1); k.vg = (k.vg || 0) + cl(w - (k.vg || 0), -dt * 8, dt * 8); k.ang = 0; k.falta = 0; if (k.vg) k.zz = M.t; k.jt.configureMotorVelocity(k.vg, P.forca * .6); if (Math.abs(k.vg) > .01) k.placa.body.wakeUp(); continue; }
    const lo = alvoDe(P, mi), hi = alvoDe(P, ma), vel = ve > 5 ? Math.max(.01, hi - lo) / (ve / 10) : (linear(P) ? .35 : .45) * ve * (P.ele ? 2 : 1), fr = ve > 5 ? Math.PI * 10 / ve : ve * 1.5; let t = null, vm = vel;
    const ct9 = v.ctls.get(k); if (ct9) { const x = AV.valorCtl(v, ct9[0], k, dt), F0 = faixa(P); t = linear(P) ? lo + (hi - lo) * (x + 1) / 2 : x > 0 ? x * Math.max(hi, 0) : -x * Math.min(lo, 0); vm = 2.4; const a0 = k.ang; k.ang += cl(t - k.ang, -vm * dt, vm * dt); k.falta = Math.abs(t - k.ang); if (k.ang !== a0) k.zz = M.t; k.jt.configureMotorPosition(k.ang, k.kk, k.dd); k.placa.body.wakeUp(); continue; }
    if (v.can[cn] != null) t = lo + (hi - lo) * v.can[cn];
    if (modo === 0) { if (ar[cn]) { v.can[cn] = null; t = ar[cn] > 0 ? hi : lo; k.alvo = null; } else if (t == null) t = k.ang; }
    else if (modo === 1) { if (t == null) t = v.lig[cn] ? hi : lo; }
    else if (modo === 2) { const m = mv ? 1 : 0; k.amp = (k.amp || 0) + cl(m - (k.amp || 0), -dt * 3, dt * 3); t = cl(0, lo, hi) * (1 - k.amp) + ((lo + hi) / 2 + (hi - lo) / 2 * Math.sin(v.fi * fr + at * Math.PI / 2)) * k.amp; vm = 9; }
    else if (modo === 3) { t = c.dir > 0 ? hi * c.dir : c.dir < 0 ? -lo * c.dir : cl(0, lo, hi); }
    else if (modo === 4) { t = (lo + hi) / 2 + (hi - lo) / 2 * Math.sin(M.t * fr + at * Math.PI / 2); vm = 9; }
    const F = faixa(P); t = cl(t, alvoDe(P, F[0]), alvoDe(P, F[1])); const a0 = k.ang; k.ang += cl(t - k.ang, -vm * dt, vm * dt); k.falta = Math.abs(t - k.ang); if (k.ang !== a0) k.zz = M.t; k.jt.configureMotorPosition(k.ang, k.kk, k.dd); k.placa.body.wakeUp();
  }
  for (const k of v.pecas) if (k.P.cabo && k.preso) guincho(v, k, dt); prog(v, dt); if (v.estab === undefined || v.sujoE !== v.pecas.length) { v.sujoE = v.pecas.length; v.estab = v.pecas.filter(k => k.P.estab); } if (v.estab.length && v.estab.some(k => k.preso)) equilibra(v, dt); for (const k of v.res) if (k.preso) areia(v, k, dt);
}
function equilibra(v, dt) { // estabilizador: segura a máquina em pé e ajuda a virar quem anda com pernas
  const b = v.chassi.body, q = b.rotation(), u = gira(q, v3(0, 1, 0)), w = b.angvel(), m = v.massa(), I = m * .9, n = v.estab.filter(k => k.preso).length, lim = m * 9.81 * (v.estab.some(k => k.preso && k.P.giro2) ? 3 : .8) * Math.min(2, n); const gi = v.estab.some(k => k.preso && k.P.giro2), f = gi && gira(q, v3(1, 0, 0)), vl = gi ? v.vel : 0, inc = gi && v.vc ? cl(vl * w.y / 9.81, -.6, .6) : 0, alvo = gi ? v3(f.x * inc, 1, f.z * inc) : v3(0, 1, 0); let t = add(mul(cross(u, alvo), I * 40), mul(v3(w.x, 0, w.z), -I * 9)); const s = len(t); if (s > lim) t = mul(t, lim / s);
  if ((!v.vc || v.R.length < 2) && !v.voa && !v.molha) t.y = I * 4 * ((v.ctl.dir || 0) * .9 - w.y); b.applyTorqueImpulse(mul(t, dt), true);
}

/* ---------- programas: uma ação depois da outra ---------- */
export function toca(v, i) { const s = v.seqs[i]; if (!s) return; if (s.i >= 0) { s.i = -1; return; } s.i = 0; s.t = 0; s.ini = 0; }
function faz(v, [c, x]) { if (c < 12) v.can[c] = cl(x, 0, 100) / 100; else if (c === 91) pega(v, x > 0 ? 1 : 0); else if (c === 92) v.compAlvo = cl(x, 0, 100) / 100; else if (c === 93) v.cacAlvo = cl(x, 0, 100) / 100 * .92; else if (c === 94) v.paAlvo = -.7 + cl(x, 0, 100) / 100 * 1.85; else if (c === 95) v.toAlvo = -.5 + cl(x, 0, 100) / 100 * 1.6; }
function pronto(v, [c, x], t) { if (c === 90) return t > x / 10; if (t < .15) return false; if (t > 14) return true; if (c < 12) return !v.arts.some(k => k.jt && (v.pg.get(k.i) || [])[6] === c && k.falta > .02); if (c === 92) return v.compAlvo == null; if (c === 93) return v.cacAlvo == null; if (c === 94) return v.paAlvo == null; if (c === 95) return v.toAlvo == null; return t > .35; }
function prog(v, dt) {
  const a = v.ctl.acel > 0 ? 1 : v.ctl.acel < 0 ? 2 : 3; let perto = 0; if (v.seqs.some(s => s.w === 4)) perto = cargaPerto(v) ? 1 : 0;
  v.seqs.forEach((s, i) => { if (s.i < 0 && v.M.t > .5 && (s.w === a && v.andou !== a && v.andou || s.w === 4 && perto && !v.perto)) toca(v, i); if (s.i < 0) return; let g = 0; while (s.i >= 0 && s.i < s.p.length && g++ < 20) { let f = s.i; while (f < s.p.length - 1 && s.p[f][2]) f++; if (!s.ini) { s.ini = 1; s.t = 0; for (let j = s.i; j <= f; j++) faz(v, s.p[j]); } else s.t += dt; let ok = true; for (let j = s.i; j <= f; j++) if (!pronto(v, s.p[j], s.t)) ok = false; if (!ok) break; s.i = f + 1; s.ini = 0; } if (s.i >= s.p.length) { s.i = -1; s.fim = v.M.t; } });
  v.andou = a; v.perto = perto;
  for (const k of v.pecas) { if (!k.js) continue; if (k.P.acao === 'cacamba' && v.cacAlvo != null) { k.ang += cl(v.cacAlvo - k.ang, -.42 * dt, .42 * dt); if (Math.abs(v.cacAlvo - k.ang) < .01 || v.ctl.cacamba) v.cacAlvo = null; } if (k.P.acao === 'pa') { if (v.paAlvo != null) { k.ang += cl(v.paAlvo - k.ang, -.5 * dt, .5 * dt); if (Math.abs(v.paAlvo - k.ang) < .01 || v.ctl.pa) v.paAlvo = null; } if (v.toAlvo != null) { k.tomba += cl(v.toAlvo - k.tomba, -1.1 * dt, 1.1 * dt); if (Math.abs(v.toAlvo - k.tomba) < .01 || v.ctl.tomba) v.toAlvo = null; } } }
}
/* tocar numa peça: começa o programa dela, ou liga e desliga a junta */
export function toqueP(v, i) { let r = 0; v.seqs.forEach((s, j) => { if (s.w === 5 && s.k === i && s.p.length) { toca(v, j); r = s.n; } }); if (r) return r; const k = v.porI.get(i), x = k && k.P.art && v.pg.get(i); if (x && x[1] === 1) { v.lig[x[6]] = !v.lig[x[6]]; v.can[x[6]] = null; return nomeCanal(v.ficha, x[6]) + (v.lig[x[6]] ? ' ligado' : ' desligado'); } return ''; }
export const tempoDe = (P, x) => x[4] > 5 ? x[4] : Math.round(Math.max(.6, (alvoDe(P, x[3]) - alvoDe(P, x[2])) / ((linear(P) ? .35 : .45) * x[4])) * 10);
export { alvoDe }; export const rodando = v => v.seqs && v.seqs.some(s => s.i >= 0);

/* ---------- pegar e soltar: garra, garfo e guincho ---------- */
const pontoG = k => mundoP(k.ent.body, add(k.c, mul(k.d, k.P.t[2] * C / 2 + (k.P.garfo ? -.5 : .45)))), alt = D => D.t ? D.t[1] / 2 : D.cil ? D.cil[0] : D.pedra * .85;
const maisPerto = (M, p, r) => { let m = null, md = r; for (const e of M.ents) if (e.tipo === 'carga') { const D = CARGAS[e.carga], raio = D.t ? Math.min(D.t[0], D.t[2]) / 2 : .5, d = Math.max(0, len(sub(e.body.translation(), p)) - raio); if (d < md) { md = d; m = e; } } return m; };
const cargaPerto = v => v.pecas.some(k => k.preso && (k.P.garra || k.P.cabo) && !k.peso && maisPerto(v.M, k.P.cabo ? pontaCabo(k) : pontoG(k), 1.1));
const IMA = /tambor|conteiner|lixeira|ibc|pregos/; export const AVISO = { longe: 'Chegue mais perto da carga.', nmetal: 'O ímã só pega coisas de metal: tambor, contêiner, lixeira, caixa de pregos.', pesado: 'Pesado demais para esta garra. Ponha mais dedos em 🔧 Ajustar, ou use a garra grande.' };
export function garraEm(v, k) { // aperta a carga onde ela está; o garfo puxa a carga para cima dele
  const M = v.M; if (k.garra) { v.solteGarra(k); return 'soltou'; } const m = maisPerto(M, pontoG(k), k.P.garfo ? 1.3 : k.P.ima || k.P.ded > 900 ? 1.7 : 1.1); if (!m) return 'longe'; if (k.P.ima && !IMA.test(m.carga)) return 'nmetal'; if (k.P.ded && m.body.mass() > k.P.ded * (k.x[6] ?? k.P.aj.pad)) return 'pesado'; const a = k.ent.body, b = m.body, D = CARGAS[m.carga];
  if (k.P.ima) { const p = mundoP(a, add(k.c, mul(k.d, k.P.t[2] * C / 2 + alt(D)))); b.setTranslation(p, true); }
  if (k.P.garfo) { const hz = D.t ? D.t[2] / 2 : D.cil ? D.cil[0] : D.pedra, no = v3(k.c.x, k.c.y - k.P.t[1] * C / 2 + .14 + alt(D), k.c.z - k.P.t[2] * C / 2 + .16 + hz); b.setTranslation(mundoP(a, no), true); b.setRotation(a.rotation(), true); }
  b.setLinvel(a.linvel(), true); b.setAngvel(v3(), true); const p = local(a, b.translation()), qa = a.rotation(), qb = b.rotation(), q = qm({ x: -qa.x, y: -qa.y, z: -qa.z, w: qa.w }, qb); k.garra = M.w.createImpulseJoint(M.R.JointData.fixed(p, q, v3(), QI), a, b, true); k.garra.setContactsEnabled(false); k.peso = m; return 'pegou'; }
const qm = (a, b) => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
export const pegam = v => v.pecas.filter(k => k.preso && (k.P.garra || k.P.cabo));
export function pega(v, quer = null) { let r = null; for (const k of pegam(v)) { if (quer != null && !!k.peso === !!quer) continue; const x = k.P.cabo ? caboEm(v, k) : garraEm(v, k); if (!AVISO[x] || !r || r === 'longe') r = x; } if (quer != null && !pegam(v).length) { const p = v.pas; if (p && !!p.garra !== !!quer) r = v.garra(); } return r; }

/* guincho: o cabo tem comprimento, o gancho pende e balança */
const saiCabo = k => add(k.c, v3(0, -k.P.t[1] * C / 2, 0)); export const pontaCabo = k => k.peso && k.peso.body.isValid() ? mundoP(k.peso.body, k.po) : k.gc && k.gc.body.isValid() ? k.gc.body.translation() : mundoP(k.ent.body, saiCabo(k));
const corda = (v, k, b, p) => { if (k.cb && k.cb.isValid()) v.M.w.removeImpulseJoint(k.cb, true); k.cb = v.M.w.createImpulseJoint(v.M.R.JointData.rope(k.comp, saiCabo(k), p), k.ent.body, b, true); k.cb.setContactsEnabled(true); k.compJ = k.comp; };
export function guincho(v, k, dt) {
  const M = v.M; if (k.comp == null) k.comp = 1.2; if (k.peso && !M.ents.has(k.peso)) { k.peso = null; k.cb = null; }
  if (!k.peso && (!k.gc || !M.ents.has(k.gc))) { const p = mundoP(k.ent.body, add(saiCabo(k), v3(0, -Math.min(k.comp, 1) * .9, 0))), e = k.gc = M.ent({ tipo: 'gancho', v, k, body: M.corpo(p, QI, { ...k.ent.body.linvel() }) }); e.body.setLinearDamping(.35); e.body.setAngularDamping(2); M.col(M.R.ColliderDesc.ball(.14).setMass(26).setFriction(.6), e.body, e, 0x00040005, 1e9); k.cb = null; }
  let d = v.ctl.cabo || 0; if (d) v.compAlvo = null; const mx = k.P.cabo; if (v.compAlvo != null) { const a = .5 + (mx - .5) * v.compAlvo; d = cl((a - k.comp) * 6, -1, 1); if (Math.abs(a - k.comp) < .04) { v.compAlvo = null; d = 0; } } if (d) { const pr = len(sub(pontaCabo(k), mundoP(k.ent.body, saiCabo(k)))); if (d > 0 && k.comp > pr + .5) d = 0, v.compAlvo = v.compAlvo != null ? null : v.compAlvo; k.comp = cl(k.comp + d * 1.5 * dt, .5, mx); k.gt = (k.gt || 0) + d * dt * 7; } // cabo não desenrola à toa no chão
  if (!k.cb || !k.cb.isValid() || Math.abs(k.comp - k.compJ) > .008) { const b = k.peso ? k.peso.body : k.gc.body; corda(v, k, b, k.peso ? k.po : v3(0, .12, 0)); b.wakeUp(); }
}
export function caboEm(v, k) { const M = v.M; if (k.peso) { soltaCabo(v, k); return 'soltou'; } const m = maisPerto(M, pontaCabo(k), 1.3); if (!m) return 'longe'; k.po = v3(0, alt(CARGAS[m.carga]), 0); k.comp = cl(len(sub(mundoP(m.body, k.po), mundoP(k.ent.body, saiCabo(k)))) + .02, .5, k.P.cabo + 1); if (k.gc) { M.tira(k.gc); k.gc = null; } k.cb = null; k.peso = m; corda(v, k, m.body, k.po); m.body.wakeUp(); return 'pegou'; }
export function soltaCabo(v, k) { if (k.cb && k.cb.isValid()) v.M.w.removeImpulseJoint(k.cb, true); k.cb = null; k.peso = null; }
export function tiraCabo(v, k) { soltaCabo(v, k); if (k.gc) { v.M.tira(k.gc); k.gc = null; } }

/* ---------- areia, terra e brita ---------- */
export const SOLTOS = { areia: ['Areia', '#d9b878'], terra: ['Terra', '#7a5234'], brita: ['Brita', '#8f979d'], lixo: ['Lixo', '#5f6b4a'] };
export const raioM = m => Math.cbrt(3 * m.kg / 1600 / (Math.PI * .62)), altM = m => raioM(m) * .62;
export function monte(M, x, z, kg, tipo = 'areia') { let m = null, md = 1e9; for (const q of M.montes) { const d = Math.hypot(q.x - x, q.z - z); if (!q.rem && q.tipo === tipo && d < Math.max(1.4, raioM(q) * .9) && d < md) { md = d; m = q; } } if (m) { const t = kg / (m.kg + kg); m.x += (x - m.x) * t; m.z += (z - m.z) * t; m.kg += kg; } else { m = { x, z, kg, tipo, cor: SOLTOS[tipo][1], id: M.idM = (M.idM || 0) + 1 }; M.montes.push(m); if (M.montes.length > 24) { M.montes.sort((a, b) => b.kg - a.kg); M.montes.pop(); } } M.revM = (M.revM || 0) + 1; return m; }
const chaoM = (M, x, z) => M.chaoEm ? M.chaoEm(x, z) : 0;
export const altEm = (M, m, x, z) => { const r = raioM(m), d = Math.hypot(x - m.x, z - m.z); return d > r ? -99 : chaoM(M, m.x, m.z) + altM(m) * (1 - d / r); };
function lugarAr(k) { // onde o material fica: corpo, centro, tamanho, beirada por onde cai
  if (k.lar) { k.lar.b = k.P.acao ? k.es && k.es[k.P.acao === 'pa' ? 1 : 0] : k.ent; return k.lar; } const P = k.P, t = P.t; let L; if (P.acao === 'cacamba') { const X = k.cx; L = { c: v3(X.c.x, X.y0 + .08, X.c.z), W: X.W, L: X.L, H: X.H, boca: v3(X.c.x, X.y0 + .2, X.c.z - X.L / 2 - .15), lim: .86 }; } else if (P.acao === 'pa') { const X = k.cx; L = { c: v3(k.c.x, X.y - .46, X.zf + X.L + .5), W: 1.9, L: .85, H: .5, boca: v3(k.c.x, X.y - .45, X.zf + X.L + 1.05), lim: .84 }; } else L = { c: v3(k.c.x, k.c.y - t[1] * C / 2 + .08, k.c.z), W: t[0] * C * .94, L: t[2] * C * .9, H: t[1] * C * .7, boca: v3(k.c.x, k.c.y - t[1] * C / 2 + .1, k.c.z + t[2] * C / 2 + .1), lim: .7 };
  k.lar = L; L.b = P.acao ? k.es && k.es[P.acao === 'pa' ? 1 : 0] : k.ent; return L;
}
const pesa = k => { const L = lugarAr(k); if (!L.b) return; const b = L.b.body; if (!k.colA || !k.colA.isValid()) { k.colA = k.v.M.w.createCollider(k.v.M.R.ColliderDesc.cuboid(L.W * .3, .02, L.L * .3).setTranslation(L.c.x, L.c.y + .15, L.c.z).setSensor(true).setDensity(0).setCollisionGroups(0), b); } k.colA.setMass(Math.max(.01, k.areia.q)); };
export function despeja(M, p, kg, tipo, de) { // cai no recipiente que estiver embaixo; se não houver, faz monte no chão
  for (const v of M.veics) for (const k of v.pecas) { if (!k.preso || k === de) continue; if (k.areia) { const L = lugarAr(k); if (!L.b) continue; const l = local(L.b.body, p); if (Math.abs(l.x - L.c.x) < L.W / 2 + .25 && Math.abs(l.z - L.c.z) < L.L / 2 + .2 && l.y > L.c.y - .1 && l.y < L.c.y + 6 && k.areia.q < k.areia.max && (k.areia.q < 1 || k.areia.tipo === tipo)) { const q = Math.min(kg, k.areia.max - k.areia.q); k.areia.q += q; k.areia.tipo = tipo; k.areia.t = M.t; pesa(k); kg -= q; if (kg < .01) return k; } }
    else if (k.gran && (k.gran.alvo < 1 || k.gran.solto === tipo)) { const l = local(k.ent.body, p), t = k.P.t; if (Math.abs(l.x - k.c.x) < t[0] * C / 2 && Math.abs(l.z - k.c.z) < t[2] * C / 2 && l.y > k.c.y && l.y < k.c.y + 6) { const g = k.gran, q = Math.min(kg, g.max - g.alvo); g.solto = tipo; g.k = ''; g.cor = SOLTOS[tipo][1]; g.alvo += q; g.q = g.alvo; k.col.setMass(k.P.m + g.q); kg -= q; if (kg < .01) return k; } } }
  if (kg > .01) monte(M, p.x, p.z, kg, tipo); return null;
}
function areia(v, k, dt) {
  const M = v.M, A = k.areia || (k.areia = { q: 0, max: k.P.areia, tipo: 'areia' }), L = lugarAr(k); if (!L.b || !L.b.body.isValid()) return; const b = L.b.body, u = gira(b.rotation(), v3(0, 1, 0)).y; A.caindo = 0;
  if (u < L.lim && A.q > 0) { const q = Math.min(A.q, A.max * .45 * dt + 30 * dt), p = mundoP(b, L.boca), R1 = () => Math.random() - .5; A.q -= q; if (A.q < .5) A.q = 0; A.caindo = 1; despeja(M, add(p, v3(R1() * .5, 0, R1() * .5)), q, A.tipo, k); if (((M.t * 60) | 0) % 12 === 0 || !A.q) pesa(k); M.ouve('areia', { p, tipo: A.tipo, W: L.W }); }
  else if (k.P.acao !== 'cacamba' && u > .55 && A.q < A.max) { const p = mundoP(b, add(L.c, v3(0, 0, L.L * .35))); for (const m of M.montes) if (!m.rem && (A.q < 1 || A.tipo === m.tipo) && p.y < altEm(M, m, p.x, p.z) + .12) { const q = Math.min(m.kg, A.max - A.q, A.max * .7 * dt); m.kg -= q; A.q += q; A.tipo = m.tipo; M.revM = (M.revM || 0) + 1; if (((M.t * 60) | 0) % 10 === 0 || A.q >= A.max) pesa(k); if (m.kg < 8) M.montes = M.montes.filter(x => x !== m); M.ouve('areia', { p, tipo: A.tipo, W: .5, pega: 1 }); break; } }
}
export const kgAreia = v => v.res ? v.res.reduce((s, k) => s + (k.preso && k.areia ? k.areia.q : 0), 0) : 0;

export function solta1(M, e, dt) { // lixeira: vira e o que está dentro cai
  if (e.solto0 == null) e.solto0 = CARGAS[e.carga].solto[1]; if (e.solto0 <= 0) return; const b = e.body; if (gira(b.rotation(), v3(0, 1, 0)).y > -.72) return; const D = CARGAS[e.carga], q = Math.min(e.solto0, 110 * dt), p = mundoP(b, v3(0, D.t[1] / 2, 0)); e.solto0 -= q; e.c.setMass(D.m + e.solto0); despeja(M, p, q, D.solto[0]); M.ouve('areia', { p, tipo: D.solto[0], W: .6 });
}

/* ---------- botões de comando (iguais na Oficina e no mundo) ---------- */
export function botoes(v) { // [id, texto, campo, valor] para segurar, ou [id, texto, função] para tocar
  const L = []; if (!v || !v.arts) return L; const m = new Map(); for (const k of v.arts) if (k.preso && k.jt) { const x = v.pg.get(k.i); if (x && x[1] < 2 && !m.has(x[6]) && !(v.ctls && v.ctls.get(k)) && !(k.P.ele && k.temE === false)) m.set(x[6], [x, k]); }
  v.seqs.forEach((s, i) => { if (s.p.length) L.push(['sq' + i, `${s.i >= 0 ? '⏹' : '▶'} ${s.n}`, () => toca(v, i)]); });
  for (const [c, [x, k]] of [...m].sort((a, b) => a[0] - b[0])) { const n = nomeCanal(v.ficha, c), [a, b] = linear(k.P) ? k.P.art === 'mastro' ? ['⬆', '⬇'] : ['⇥', '⇤'] : k.P.art === 'sobe' ? ['⬆', '⬇'] : ['↺', '↻']; if (x[1]) L.push(['lg' + c, `${v.lig[c] ? '◉' : '○'} ${n}`, () => { v.lig[c] = !v.lig[c]; v.can[c] = null; }]); else L.push(['cS' + c, `${a} ${n}`, 'c' + c, 1], ['cD' + c, `${b} ${n}`, 'c' + c, -1]); }
  if (v.pecas.some(k => k.preso && k.P.cabo)) L.push(['cbD', '⬇ Cabo', 'cabo', 1], ['cbS', '⬆ Cabo', 'cabo', -1]);
  const g = pegam(v); if (g.length) { const p = g.some(k => k.peso); L.push(['peg', `${p ? '✋ Soltar' : '🤏 Pegar'}`, () => pega(v, p ? 0 : 1)]); } return L.concat(v.av ? AV.botoesAv(v) : []);
}
export function comanda(v, h) { const c = v.ctl, a = c.arts || (c.arts = {}); for (let i = 0; i < 12; i++) a[i] = h['c' + i] || 0; c.cabo = h.cabo || 0; c.tens = h.tens || 0; c.bsu = h.bsu || 0; c.infl = h.infl || 0; const al = c.alav || (c.alav = {}); for (const k in al) al[k] = 0; for (const k in h) if (k[0] === 'a' && k[1] === 'l' && h[k]) al[+k.slice(2)] = h[k]; if (!v.voa) c.sobe = h.sobe || 0; }
export const placasDe = e => e.v && e.v.arts ? e.v.arts.filter(k => k.jt && k.placa === e) : null;
