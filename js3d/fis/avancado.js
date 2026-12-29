// 🚀 Oficina — barcos e submarinos, garras de dedos, molas, lançadores, lança-gancho, portas, rodas de montar, motores fortes e aerodinâmica.
// Criado por Diorge Terra
// Ajuste da peça: 7º número da ficha (x[6]). Modo da roda na direção: 8º número (x[7]).
import { PECAS, C, caixa, centro, tam, encosta, bate, gira, mundoP, local, balanco } from './oficina.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), v3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z), mul = (a, s) => v3(a.x * s, a.y * s, a.z * s), sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.hypot(a.x, a.y, a.z), G = 9.81;
export const NOVAS = {
  // ferro: monte o esqueleto e cubra com placas
  ferro1:    { n: 'Ferro curto 40 cm', t: [1, 1, 1], m: 12, r: 950, cor: '#5b6670', g: 1, fer: 1 },
  ferro2:    { n: 'Ferro 80 cm',   t: [1, 1, 2], m: 20,  r: 950,  cor: '#5b6670', g: 1, fer: 1 },
  ferro4:    { n: 'Ferro 1,6 m',   t: [1, 1, 4], m: 38,  r: 980,  cor: '#5b6670', g: 1, fer: 1 },
  ferro8:    { n: 'Ferro 3,2 m',   t: [1, 1, 8], m: 74,  r: 980,  cor: '#5b6670', g: 1, fer: 1 },
  chapaF:    { n: 'Placa de ferro', t: [2, 1, 2], m: 40, r: 900,  cor: '#9aa5ae', g: 1, cha: 1 },
  chapaG:    { n: 'Placa de ferro grande', t: [4, 1, 4], m: 150, r: 1100, cor: '#9aa5ae', g: 1, cha: 1 },
  blinda:    { n: 'Blindagem grossa', t: [2, 1, 2], m: 170, r: 3000, cor: '#5c6a3e', g: 1, cha: 1 },
  // portas que abrem
  portaD:    { n: 'Porta que abre', t: [1, 4, 3], m: 30, r: 300,  cor: '#d8402f', abre: 1, aj: { n: 'Como abre', op: ['De lado', 'Correndo para trás', 'Asa de gaivota'], pad: 0 } },
  tampaT:    { n: 'Tampa traseira', t: [6, 3, 1], m: 40, r: 320,  cor: '#d8402f', abre: 2, aj: { n: 'Como abre', op: ['Para cima', 'Rampa para baixo'], pad: 0 } },
  capo:      { n: 'Capô que abre', t: [4, 1, 4], m: 26,  r: 280,  cor: '#d8402f', abre: 3 },
  // água
  casco:     { n: 'Casco de barco', t: [6, 2, 4], m: 230, r: 900, cor: '#f2f2ee', vol: .5, naut: 1 },
  cascoP:    { n: 'Proa',          t: [6, 2, 4], m: 170, r: 900,  cor: '#f2f2ee', vol: .34, naut: 1, proa: 1, aer: .3 },
  boia:      { n: 'Flutuador',     t: [2, 2, 4], m: 26,  r: 420,  cor: '#e87a24', vol: .8, naut: 1, g: 1 },
  cabBarco:  { n: 'Cabine de lancha', t: [4, 3, 4], m: 130, r: 1e9, cor: '#2f6fc8', cab: 1, vol: .1 },
  motorPopa: { n: 'Motor de popa', t: [2, 4, 2], m: 110, r: 620,  cor: '#33383d', nav: 130 },
  heliceN:   { n: 'Hélice de barco', t: [2, 2, 1], m: 40, r: 520, cor: '#e8c341', hn: 1 },
  lemeN:     { n: 'Leme de barco', t: [1, 3, 2], m: 28,  r: 480,  cor: '#d8402f', lemN: 1 },
  quilha:    { n: 'Quilha',        t: [1, 2, 6], m: 420, r: 1200, cor: '#33383d', quil: 1 },
  vela:      { n: 'Mastro com vela', t: [1, 12, 6], m: 60, r: 380, cor: '#f2f2ee', vela: 1 },
  cabSub:    { n: 'Cabine de submarino', t: [4, 4, 6], m: 4650, r: 1e9, cor: '#e8c341', cab: 1, vol: .75, naut: 1 },
  cascoS:    { n: 'Casco de submarino', t: [4, 4, 6], m: 4650, r: 2600, cor: '#e8c341', vol: .75, naut: 1 },
  pontaS:    { n: 'Ponta de submarino', t: [4, 4, 3], m: 1300, r: 2200, cor: '#e8c341', vol: .5, naut: 1, proa: 1, g: 1, aer: .3 },
  lastro:    { n: 'Tanque de lastro', t: [4, 2, 4], m: 160, r: 1400, cor: '#2f6fc8', vol: 1, las: 2000 },
  perisc:    { n: 'Periscópio',    t: [1, 5, 1], m: 24,  r: 400,  cor: '#8d979f' },
  // garras e ímã
  garraD:    { n: 'Garra de dedos', t: [2, 2, 2], m: 80, r: 1200, cor: '#e8c341', garra: 1, ded: 420, g: 1, aj: { n: 'Dedos', min: 2, max: 8, pad: 4 } },
  garraDG:   { n: 'Garra de dedos grande', t: [4, 3, 4], m: 300, r: 1800, cor: '#e8c341', garra: 1, ded: 1500, g: 1, aj: { n: 'Dedos', min: 3, max: 10, pad: 6 } },
  ima:       { n: 'Eletroímã',     t: [4, 1, 4], m: 260, r: 1500, cor: '#d8402f', garra: 1, ima: 2.6, g: 1 },
  // molas e lançadores
  mola:      { n: 'Mola',          t: [2, 2, 2], m: 24,  r: 1400, cor: '#d8402f', art: 'mola', auto: 1, curso: .34, forca: 3e5, g: 1, aj: { n: 'Dureza', min: 1, max: 9, pad: 4 } },
  lancador:  { n: 'Pistão lançador', t: [2, 2, 4], m: 130, r: 1900, cor: '#d8402f', art: 'lanca', auto: 1, curso: 1.44, forca: 4e5, g: 1, aj: { n: 'Força', min: 1, max: 10, pad: 5 } },
  bracoC:    { n: 'Braço de catapulta', t: [2, 2, 2], m: 90, r: 2200, cor: '#d8402f', art: 'cata', auto: 1, forca: 4e5, g: 1, aj: { n: 'Força', min: 1, max: 10, pad: 5 } },
  arpeu:     { n: 'Lança-gancho',  t: [2, 2, 3], m: 60,  r: 1300, cor: '#33383d', arp: 32, g: 1 },
  // direção e eixos
  volante:   { n: 'Volante',       t: [2, 2, 1], m: 6,   r: 260,  cor: '#22262a', vol9: 1 },
  caixaD:    { n: 'Caixa de direção', t: [2, 1, 2], m: 20, r: 700, cor: '#59636d', cxd: 1, aj: { n: 'Quanto vira', op: ['Suave, 25°', 'Normal, 33°', 'Esperta, 42°', 'Drift, 52°'], pad: 2 } },
  eixoL:     { n: 'Eixo longo',    t: [2, 2, 4], m: 26,  r: 700,  cor: '#aab4bd', eixo: 1, g: 1 },
  difer:     { n: 'Diferencial',   t: [2, 2, 2], m: 38,  r: 900,  cor: '#59636d', ang: 1, dif: 1 },
  // rodas de montar: pneu e aro à escolha
  rodaO:     { n: 'Roda de bicicleta', t: [1, 4, 4], m: 9, r: 190, cor: '#c9d0d6', roda: .8 },
  rodaMt:    { n: 'Roda de montar média', t: [2, 4, 4], m: 70, r: 560, cor: '#c9d0d6', roda: .8, mt: 1 },
  rodaMtG:   { n: 'Roda de montar grande', t: [2, 6, 6], m: 150, r: 760, cor: '#c9d0d6', roda: 1.2, mt: 1 },
  rodaMM:    { n: 'Roda de carro monstro', t: [3, 8, 8], m: 310, r: 1200, cor: '#e87a24', roda: 1.6, mt: 1 },
  selim:     { n: 'Selim com piloto', t: [2, 4, 2], m: 92, r: 1e9, cor: '#33383d', cab: 1 },
  girosc:    { n: 'Giroscópio',    t: [2, 2, 2], m: 60,  r: 700,  cor: '#2f6fc8', estab: 1, giro2: 1 },
  // força
  motorV8:   { n: 'Motor V8',      t: [2, 3, 4], m: 360, r: 900,  cor: '#d8402f', kw: 420, quente: 1 },
  motorX:    { n: 'Motor monstro', t: [4, 3, 4], m: 820, r: 1200, cor: '#8a4fb0', kw: 1100, quente: 1 },
  bateriaG:  { n: 'Bateria grande', t: [4, 1, 4], m: 300, r: 700, cor: '#2f8f3e', kw: 260, bat: 34 },
  turbo:     { n: 'Turbina (turbo)', t: [1, 1, 2], m: 16, r: 420, cor: '#c9d0d6', turb: .35, g: 1 },
  nitro:     { n: 'Garrafa de nitro', t: [1, 1, 3], m: 18, r: 420, cor: '#2f6fc8', nit: 5, g: 1 },
  radiador:  { n: 'Radiador',      t: [4, 2, 1], m: 18,  r: 300,  cor: '#59636d', rad: 1, g: 1 },
  // aerodinâmica
  nariz:     { n: 'Bico aerodinâmico', t: [6, 2, 4], m: 34, r: 300, cor: '#d8402f', aer: .22 },
  rabeta:    { n: 'Traseira afilada', t: [6, 2, 4], m: 30, r: 300, cor: '#d8402f', aer: .3, rab: 1 },
  spoiler:   { n: 'Lâmina dianteira', t: [6, 1, 2], m: 10, r: 240, cor: '#22262a', S: 1.1, camb: -.9, lim: 40 },
  difusor:   { n: 'Difusor',       t: [6, 1, 3], m: 14,  r: 260,  cor: '#22262a', S: 1.2, camb: -.8, lim: 40 },
};
export const PNEUS = [ // nome, aderência, massa, enche de ar?, o que faz
  ['Rua', 1, 1, 1, 'Equilibrado, anda em tudo.'], ['Lama', 1.18, 1.2, 1, 'Cravos altos: sobe barranco e puxa peso.'], ['Corrida', 1.42, .8, 1, 'Liso e grudento: curva rápida, mas fura fácil.'], ['Monstro', 1.28, 1.35, 1, 'Gomos gigantes para passar por cima.'],
  ['Neve com pregos', 1.3, 1.15, 1, 'Pregos de aço que não deixam escorregar.'], ['Maciço', .92, 1.7, 0, 'Borracha cheia: nunca fura.'], ['Pás', .85, 1.1, 0, 'Também empurra na água, como um barco a vapor.']];
export const AROS = [ // nome, massa, resistência
  ['Aço', 1, 1], ['Liga leve', .7, .9], ['Raios esportivos', .75, .85], ['Blindado', 1.5, 1.7], ['Dourado', .9, 1]];
export const aj = (P, x) => x[6] ?? (P.mt ? 0 : P.aj ? P.aj.pad : 0), rodaDe = x => { const v = x[6] | 0; return { pn: PNEUS[v % 10] ? v % 10 : 0, ar: AROS[(v / 10 | 0) % 10] ? (v / 10 | 0) % 10 : 0 }; };
export const MODO_RODA = ['Automática', 'Vira junto com o volante', 'Fixa', 'Vira ao contrário (atrás)'];
export function massaP(P, x) { if (!P.mt) return P.m; const { pn, ar } = rodaDe(x); return Math.round(P.m * (.6 * PNEUS[pn][2] + .4 * AROS[ar][1])); }
export const boiaDe = P => { const b = P.t[0] * P.t[1] * P.t[2] * C ** 3; return P.vol ? b * P.vol * (P.las || P.naut ? 1 : 1) : P.mad ? Math.min(b, P.m / 560) : P.roda && !P.dura ? Math.min(b * .5, P.m / 700) : Math.min(b * .5, P.m / 5200); };

/* ---------- montar o veículo ---------- */
export function comeca(v) { const ps = v.pecas; v.av = { abre: ps.filter(k => k.P.abre), las: ps.filter(k => k.P.las), arp: ps.filter(k => k.P.arp), lan: ps.filter(k => k.P.art === 'lanca' || k.P.art === 'cata'), mol: ps.filter(k => k.P.art === 'mola'), nit: ps.filter(k => k.P.nit), hn: ps.filter(k => k.P.hn), popa: ps.filter(k => k.P.nav), lem: ps.filter(k => k.P.lemN), vela: ps.filter(k => k.P.vela), quil: ps.filter(k => k.P.quil), ded: ps.filter(k => k.P.ded) }; for (const k of ps) { k.bv = boiaDe(k.P); if (k.P.las) k.lq = 0; if (k.P.nit) k.gas = k.P.nit; if (k.P.ded) k.ab = 0; } v.porta = 0; v.portaQ = 0; v.calor = 0; v.nitro = 0; v.molha = 0; v.prof = null; v.temN = ps.some(k => k.P.naut || k.P.hn || k.P.nav || k.P.vela); v.fluta = ps.reduce((s, k) => s + k.bv, 0) * 1000 / Math.max(1, ps.reduce((s, k) => s + k.P.m, 0)); }
/* potência: turbo, calor e nitro */
export function forcaX(v, k) { if (!v.av) return 1; const T = v.turbos ?? (v.turbos = v.pecas.filter(q => q.P.turb && q.preso).length); let f = 1 + Math.min(.7, T * .35) * (k.P.bat ? 0 : 1); if (v.nitro > 0 && !k.P.bat) f *= 1.7; if (k.P.quente) f *= 1 - .4 * cl((v.calor - .6) / .4, 0, 1); return f; }
export const giraMax = v => { const k = v.pecas.find(q => q.P.cxd && q.preso); return k ? [.44, .58, .73, .91][aj(k.P, k.x)] : .58; };
export function rodaCfg(v, k) { // aderência, direção e pneu de cada roda
  let atr = 1; if (k.P.mt) { const { pn } = rodaDe(k.x); atr = PNEUS[pn][1]; k.seco = !PNEUS[pn][3]; k.pas = pn === 6; } if (v.pecas.some(q => q.P.dif && q.preso)) atr *= 1.12; const md = k.x[7] | 0; return { atr, md };
}
/* ---------- a cada passo ---------- */
export function passoAv(v, dt) {
  const a = v.av, c = v.ctl, M = v.M; if (!a) return; v.porta += cl(v.portaQ - v.porta, -dt * 1.4, dt * 1.4);
  if (v.nitro > 0) { v.nitro -= dt; const k = a.nit.find(q => q.gas > 0); if (k) { k.gas = Math.max(0, k.gas - dt); M.ouve('nitro', { p: mundoP(v.chassi.body, k.c), d: gira(v.chassi.body.rotation(), v3(0, 0, -9)) }); } }
  if (v.pecas.some(k => k.P.quente)) { const uso = Math.abs(c.acel || 0) + (c.motor || 0), rad = v.rads ?? (v.rads = v.pecas.filter(k => k.P.rad && k.preso).length); v.calor = cl(v.calor + dt * (uso > .1 ? .05 * (v.nitro > 0 ? 2 : 1) : -.04) - dt * rad * .06 * (1 + Math.min(1, Math.abs(v.vel) / 15)) - (v.molha > .2 ? dt * .2 : 0), 0, 1); if (v.calor > .92 && !v.avC) { v.avC = 1; M.ouve('quente', { v }); } if (v.calor < .5) v.avC = 0; }
  for (const k of a.mol) if (k.jt && k.placa) { if (k.jtC !== k.jt) { k.jtC = k.jt; const m = Math.max(80, v.massa() / a.mol.length); const kk = m * (18 + aj(k.P, k.x) ** 2 * 7); k.jt.setMotorMaxForce(9e6); k.jt.configureMotorPosition(0, kk, 2 * .22 * Math.sqrt(kk * m)); } const A = juntaA(v, k); const e = eixoL(k); k.ang = cl(dot(local(A, k.placa.body.translation()), e), -P0(k), P0(k)); }
  for (const k of a.lan) if (k.jt && k.preso) lanca(v, k, dt); for (const k of a.ded) { const q = k.garra ? 1 : k.quer ? 1 : 0; k.ab += cl(q - k.ab, -dt * 2.2, dt * 2.2); }
  for (const k of a.arp) if (k.gch) arpeu(v, k, dt); agua(v, dt);
}
const P0 = k => k.P.curso, juntaA = (v, k) => { for (const [i, a] of v.G.js) if (i === k.i) return (a ? v.mem.get(a) : v.chassi).body; return v.chassi.body; }, eixoL = k => k.d;
/* pistão lançador e braço de catapulta: segura para armar, solta para lançar */
function lanca(v, k, dt) { const M = v.M, F = aj(k.P, k.x), cata = k.P.art === 'cata', c = v.ctl; k.ten ??= 0; if (k.t1 > 0) { k.t1 -= dt; const hi = cata ? 1.75 : k.P.curso; k.ang = cl(k.ang + (cata ? 1.6 + F * .62 : 3.5 + F * 1.15) * (.4 + .6 * k.te) * dt, -9, hi); k.jt.setMotorMaxForce((cata ? 9e4 : 1.2e5) + F * (cata ? 9e4 : 1.1e5)); k.jt.configureMotorPosition(k.ang, 9e6, 3e5); const A = juntaA(v, k), sol = cata ? dot(gira(A.rotation(), k.d), gira(k.placa.body.rotation(), k.d)) < .5 : k.ang > hi * .7; if (sol) for (const g of v.pecas) if (g.garra && g.preso && g.ent === k.placa) { const c = g.peso; v.solteGarra(g); v.M.ouve('voou', { v, c }); } if (k.t1 <= 0 || cata && k.ang >= hi && k.t1 < .4) { k.te = 0; k.t1 = 0; } k.placa.body.wakeUp(); return; }
  if (c.tens) k.ten = Math.min(1, k.ten + dt / 1.3); const alvo = cata ? -.06 * k.ten : 0; k.ang += cl(alvo - k.ang, -dt * (cata ? .7 : .8), dt * (cata ? .7 : .8)); k.jt.setMotorMaxForce(k.P.forca); k.jt.configureMotorPosition(k.ang, 3e6, 3e5); }
export function dispara(v) { let n = 0; for (const k of v.av.lan) if (k.jt && k.preso && !(k.t1 > 0)) { k.te = Math.max(.25, k.ten || 0); k.ten = 0; k.t1 = k.P.art === 'cata' ? 1.1 : .5; n++; v.M.ouve('lancou', { p: mundoP(k.ent.body, k.c), f: k.te }); } return n; }
/* lança-gancho: prende no chão, em parede ou carga e recolhe */
export function atiraGancho(v) { let r = null; for (const k of v.av.arp) { if (!k.preso) continue; if (k.gch) { k.gch = null; r = 'soltou'; continue; } const M = v.M, R = M.R, b = k.ent.body, o = mundoP(b, add(k.c, mul(k.d, k.P.t[2] * C / 2))), up = gira(b.rotation(), v3(0, 1, 0)), d0 = gira(b.rotation(), k.d); let h = null; for (const e of [0, .12, .25, .4, .6, .85, -.12, -.3]) { let d = add(mul(d0, Math.cos(e)), mul(up, Math.sin(e))); const q = M.w.castRay(new R.Ray(o, d), k.P.arp, true, undefined, 0x00040005); if (q) { const t = q.timeOfImpact ?? q.toi; if (t > .4) { h = { p: add(o, mul(d, t)), c: q.collider }; break; } } } if (!h) { r = r || 'longe'; continue; } const rb = h.c.parent(), dyn = rb && rb.isDynamic(); k.gch = { b: dyn ? rb : null, p: dyn ? local(rb, h.p) : h.p, L: len(sub(h.p, o)) + .1, t: 0 }; r = 'prendeu'; M.ouve('gancho', { p: h.p }); } return r; }
export const pontaG = k => k.gch.b ? (k.gch.b.isValid() ? mundoP(k.gch.b, k.gch.p) : null) : k.gch.p;
function arpeu(v, k, dt) { const g = k.gch, b = k.ent.body, a = mundoP(b, add(k.c, mul(k.d, k.P.t[2] * C / 2))), p = pontaG(k); if (!p) { k.gch = null; return; } g.t += dt; const d = sub(p, a), l = len(d) || 1, u = mul(d, 1 / l), cb = v.ctl.cabo || 0; g.L = cl(g.L + cb * 3.2 * dt, .6, k.P.arp + 4); if (l > g.L) { const va = b.velocityAtPoint(a), vb = g.b ? g.b.velocityAtPoint(p) : v3(), m = Math.min(v.massa(), g.b ? Math.max(20, g.b.mass()) : 1e9), rel = dot(sub(va, vb), u), F = cl((l - g.L) * m * 26 - rel * m * 6, 0, 9e4); b.applyImpulseAtPoint(mul(u, F * dt), a, true); if (g.b) g.b.applyImpulseAtPoint(mul(u, -F * dt), p, true); if (l > g.L + 6) k.gch = null; } }

/* ---------- água: empuxo, arrasto, hélice, leme, vela e lastro ---------- */
function agua(v, dt) {
  const M = v.M; v.molha = 0; if (!M.nivel || v.trilho) return; const b = v.chassi.body, t = b.translation(), nv = M.nivel(t.x, t.z); v.nv = nv; if (nv == null || t.y - nv > 14) { v.sub = 0; return; }
  const m = v.massa(), q = b.rotation(), qi = v3(-q.x, -q.y, -q.z); let sv = 0, tv = 0, F = 0, hb = 0; const u = gira(q, v3(0, 1, 0)), f = gira(q, v3(0, 0, 1)), l = gira(q, v3(1, 0, 0)); const by = [Math.abs(l.y), Math.abs(u.y), Math.abs(f.y)];
  for (const k of v.pecas) { if (!k.preso || !k.ent.body.isValid()) continue; const eb = k.ent.body, p = mundoP(eb, k.c), h = Math.max(.12, (k.t[0] * by[0] + k.t[1] * by[1] + k.t[2] * by[2]) * C / 2), s = k.sm = cl((nv - p.y + h) / (2 * h), 0, 1); tv += k.bv; if (!s) continue; const e = 1000 * G * k.bv * s * (k.P.naut ? 1 - k.dano * .5 : 1); sv += k.bv * s; F += e; hb = Math.max(hb, nv - p.y); if (k.P.naut) { const qa = [0, 0, 0, 0].map((_, i) => mundoP(eb, v3(k.c.x + (i & 1 ? .3 : -.3) * k.t[0] * C, k.c.y, k.c.z + (i & 2 ? .3 : -.3) * k.t[2] * C))), ss = qa.map(o => cl((nv - o.y + h) / (2 * h), 0, 1)), S = ss[0] + ss[1] + ss[2] + ss[3]; if (S) qa.forEach((o, i) => { if (ss[i]) eb.applyImpulseAtPoint(v3(0, e * ss[i] / S * dt, 0), o, true); }); } else eb.applyImpulseAtPoint(v3(0, e * dt, 0), p, true); }
  v.molha = tv ? sv / tv : 0; v.sub = v.molha > .97 ? 1 : 0; if (!sv) { lastros(v, 0, m, F, dt); return; }
  const fs = cl(v.molha * (v.temN ? 3 : 1.6), 0, 1), vel = b.linvel(), vf = dot(vel, f), vl = dot(vel, l), vu = dot(vel, u), w = b.angvel(), I = v.I || v3(m, m, m), proa = v.pecas.some(k => k.P.proa && k.preso), naut = v.pecas.some(k => k.P.naut && k.preso), cf = naut ? proa ? .017 : .034 : .16, ql = v.av.quil.filter(k => k.preso).length, cLat = (naut ? .34 : .3) + ql * .4;
  const ar = (x, c, li) => -cl(x * Math.abs(x) * c + x * li, -Math.abs(x) / dt * .5, Math.abs(x) / dt * .5); b.applyImpulse(mul(add(add(mul(f, ar(vf, cf, .05)), mul(l, ar(vl, cLat, .5))), mul(u, ar(vu, .6, v.av.las.length ? .5 : 1.4))), m * fs * dt), true);
  const wl = gira({ x: qi.x, y: qi.y, z: qi.z, w: q.w }, w); b.applyTorqueImpulse(gira(q, v3(-wl.x * I.x * 1.6 * fs * dt, -wl.y * I.y * 1.5 * fs * dt, -wl.z * I.z * (1.8 + ql) * fs * dt)), true);
  /* quem empurra */
  const c = v.ctl, ac = c.freio ? 0 : c.acel || (c.motor || 0); let T = 0; const com = v.com || v3(), dir = cl(v.dir / .5, -1, 1), eb = (Fv, p) => b.applyImpulseAtPoint(mul(gira(q, Fv), dt), mundoP(b, p), true);
  for (const k of v.av.hn) { if (!k.preso) continue; const kw = v.kwDe(k), ok = k.sm > .3, th = ok && ac ? Math.min(kw * 560 / (Math.abs(vf) + 2), kw * 130) * ac : 0; k.nn = (k.nn || 0) + ((kw && ac ? ac * 9 : 0) - (k.nn || 0)) * Math.min(1, dt * 2); T += th; if (th) eb(v3(0, 0, th * (ac < 0 ? .6 : 1)), k.c); if (th && Math.random() < .3) M.ouve('bolha', { p: mundoP(b, k.c), f: Math.abs(ac) }); }
  for (const k of v.av.popa) { if (!k.preso) continue; const p = v3(k.c.x, k.c.y - k.P.t[1] * C * .42, k.c.z), wp = mundoP(b, p), ok = wp.y < nv + .05, kw = k.P.nav * (1 - k.dano * .6), th = ok && ac ? Math.min(kw * 560 / (Math.abs(vf) + 2), kw * 130) * ac * (ac < 0 ? .5 : 1) : 0; k.nn = (k.nn || 0) + ((ac ? ac * 11 : 0) - (k.nn || 0)) * Math.min(1, dt * 2); k.vir = -dir * .55; T += th; if (th) eb(v3(Math.sin(k.vir) * th, 0, Math.cos(k.vir) * th), v3(p.x, com.y - .1, p.z)); if (th && Math.random() < .3) M.ouve('bolha', { p: wp, f: Math.abs(ac) }); }
  if (v.R) for (const k of v.R) if (k.pas && k.preso && ac) { const kw = Math.min(60, v.kwDe(k)); const th = Math.min(kw * 400 / (Math.abs(vf) + 2), kw * 90) * ac; T += th; eb(v3(0, 0, th), v3(k.c.x, com.y, k.c.z)); }
  if (!v.av.hn.length && !v.av.popa.length && v.R && ac && naut) { const th = m * .35 * ac; eb(v3(0, 0, th), com); } // só com rodas, bate água e anda bem devagar
  for (const k of v.av.lem) if (k.preso && k.sm > .1) { k.vir = -dir * .6; const Fz = -dir * k.sm * (Math.min(14, Math.abs(vf)) * vf * 60 + .3 * T); eb(v3(Fz * Math.sign((com.z - k.c.z) || 1), 0, 0), v3(k.c.x, com.y, k.c.z)); }
  if (dir && !v.av.lem.some(k => k.preso) && !v.av.popa.length && naut) b.applyTorqueImpulse(mul(u, dir * I.y * .16 * cl(Math.abs(vf), 0, 4) * Math.sign(vf || 1) * dt), true);
  for (const k of v.av.vela) if (k.preso) { const vt = M.vento || v3(2, 0, 1), wv = Math.hypot(vt.x, vt.z) + 2, rel = Math.abs((vt.x * f.x + vt.z * f.z) / (wv || 1)), th = 260 * wv * (.45 + .55 * rel) * (c.freio ? 0 : 1); if (u.y > .5) eb(v3(0, 0, th), com); }
  lastros(v, fs, m, F, dt);
  if (v.av.las.length && v.molha > .5 || naut && u.y < .8) { const k = v.av.las.length ? 7 : 2; b.applyTorqueImpulse(mul(v3(-u.z, 0, u.x), k * Math.max(I.x, I.z) * dt), true); }
}
function lastros(v, fs, m, F, dt) { const L = v.av.las.filter(k => k.preso); if (!L.length) return; const c = v.ctl, b = v.chassi.body, y = b.translation().y, vy = b.linvel().y, cap = L.reduce((s, k) => s + k.P.las, 0), q0 = L.reduce((s, k) => s + k.lq, 0), d = c.sobe || 0;
  if (d < 0 && fs) { v.prof = y; v.fundo = 1; } else if (d > 0 && v.prof != null) { v.prof = y; if (v.molha < .8) v.prof = null; } let q; if (v.prof == null) q = 0; else { const vq = d ? d * 1.5 : cl((v.prof - y) * .7, -.8, .8), tot = v.pecas.reduce((s, k) => s + (k.preso ? k.bv : 0), 0) * 1000, seca = m - q0; q = tot - seca - (vq - vy) * m * .16; if (v.molha > .9) b.applyImpulse(v3(0, cl((vq - vy) * m * 2.4, -m * 1.6, m * 1.6) * dt, 0), true); }
  q = cl(q, 0, cap); v.faltaL = v.prof != null && q >= cap - 1 && v.molha < .97; const nq = q0 + cl(q - q0, -cap * .28 * dt, cap * .28 * dt); v.lastro = nq / cap; for (const k of L) k.lq = nq * k.P.las / cap; if ((v.tl = (v.tl || 0) + dt) > .15) { v.tl = 0; for (const k of L) k.col.setMass(k.P.m + k.lq); if (Math.abs(q - q0) > 20) v.M.ouve('bolha', { p: mundoP(b, L[0].c), f: .6 }); } }
export const vMax = kwTon => cl(24 + (kwTon - 70) * .09, 24, 52); // força por tonelada dá velocidade: de 86 a 187 km/h
export const fundoDe = v => v.nv == null ? 0 : Math.max(0, v.nv - v.chassi.body.translation().y);

/* ---------- botões (iguais na Oficina e no mundo) ---------- */
export function botoesAv(v) { const L = [], a = v.av; if (!a) return L; if (a.abre.some(k => k.preso)) L.push(['avP', v.portaQ ? '🚪 Fechar' : '🚪 Abrir', () => { v.portaQ = v.portaQ ? 0 : 1; }]); if (a.lan.some(k => k.preso)) L.push(['avT', '💪 Armar', 'tens', 1], ['avL', '🚀 Lançar', () => { dispara(v); }]); if (a.arp.some(k => k.preso)) { const g = a.arp.some(k => k.gch); L.push(['avG', g ? '🪝 Soltar gancho' : '🪝 Lançar gancho', () => atiraGancho(v)]); if (g) L.push(['avR', '⬆ Recolher', 'cabo', -1], ['avS', '⬇ Dar corda', 'cabo', 1]); } if (a.las.some(k => k.preso)) L.push(['avD', '⬇ Mergulhar', 'sobe', -1], ['avU', '⬆ Emergir', 'sobe', 1]); if (a.nit.some(k => k.preso)) { const g = a.nit.reduce((s, k) => s + (k.preso ? k.gas : 0), 0); L.push(['avN', g > .1 ? `🔥 Nitro ${Math.ceil(g)} s` : '🔥 Nitro vazio', () => { if (g > .1) v.nitro = Math.min(g, 2.5); }]); } return L; }

/* ---------- cobrir o esqueleto com placas ---------- */
export function cobre(f, cor) { // tenta forrar por fora com placas grandes e depois pequenas
  const base = f.p.filter(p => PECAS[p[0]].fer || PECAS[p[0]].cha); if (!base.some(p => PECAS[p[0]].fer)) return []; let a = [99, 99, 99], b = [-99, -99, -99]; for (const p of base) { if (!PECAS[p[0]].fer) continue; const q = caixa(p); for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], q.a[i]); b[i] = Math.max(b[i], q.b[i]); } } const N = [], cabe = p => !f.p.some(q => bate(p, q)) && !N.some(q => bate(p, q)), ferro = base.filter(p => PECAS[p[0]].fer);
  const lados = [[1, b[1], 0], [0, b[0], 6], [0, a[0] - 1, 6], [2, b[2], 1], [2, a[2] - 1, 4]]; for (const [tp, s] of [['chapaG', 4], ['chapaF', 2]]) for (const [ex, pos, vr] of lados) { const [i, j] = [0, 1, 2].filter(x => x !== ex); for (let x = a[i]; x + s <= b[i]; x += s) for (let y = a[j]; y + s <= b[j]; y += s) { const o = [0, 0, 0]; o[ex] = pos; o[i] = x; o[j] = y; const q = [tp, ...o, cor || null, vr]; if (cabe(q) && ferro.some(z => encosta(z, q))) N.push(q); } } return N.slice(0, Math.max(0, 200 - f.p.length)); }

/* ---------- avaliação do projeto: notas e o que melhorar ---------- */
export function cxDe(ps) { // de 0,16 (gota) a 0,34 (tijolo), olhando o que recebe o vento na frente e atrás
  const F = new Map(), T = new Map(); for (const p of ps) { const P = PECAS[p[0]]; if (P.roda || P.D || P.S || P.T) continue; const q = caixa(p); for (let x = q.a[0]; x < q.b[0]; x++) for (let y = q.a[1]; y < q.b[1]; y++) { const k = x + ',' + y, f = F.get(k), t = T.get(k); if (!f || q.b[2] > f[0]) F.set(k, [q.b[2], P, p]); if (!t || q.a[2] < t[0]) T.set(k, [q.a[2], P, p]); } } const nota = (M, tr) => { let s = 0; for (const [, P, p] of M.values()) s += P.aer && (!P.g || ((p[5] | 0) === (tr ? 3 : 0))) && (!!P.rab === !!tr || P.g) ? P.aer : P.cab ? .75 : p[0] === 'cunha' || p[0] === 'bico' || p[0] === 'cauda' ? .3 : 1; return M.size ? s / M.size : 1; }; const a = nota(F, 0), b = nota(T, 1); return { cx: .12 + .15 * a + .07 * b, area: F.size * C * C, fr: a, tr: b }; }
export function avalia(f, rd) {
  const ps = f.p, P = ps.map(p => PECAS[p[0]]), tem = q => P.some(q), conta = q => P.filter(q).length, b = balanco(f), R = [], N0 = v => Math.round(v).toLocaleString('pt-BR'), nota = (e, n, v, t, d) => R.push({ e, n, v: cl(Math.round(v), 0, 10), t, d }), m = b.m, fl = ps.reduce((s, p) => s + boiaDe(PECAS[p[0]]), 0) * 1000 / m, barco = tem(q => q.naut), rodas = ps.filter(p => PECAS[p[0]].roda && !PECAS[p[0]].trem);
  let kw = P.reduce((s, q) => s + (q.kw || 0) + (q.nav || 0), 0) * (1 + Math.min(.7, conta(q => q.turb) * .35)); const cv = kw * 1.36, cvt = cv / (m / 1000), quente = tem(q => q.quente) && !tem(q => q.rad);
  if (!f.reboque && (kw || rodas.length)) nota('🐎', 'Força', cvt / 22, kw ? `${N0(cv)} cv para ${N0(m)} kg` : 'Sem motor', !kw ? 'Ponha um motor ou uma bateria.' : cvt < 40 ? (tem(q => q.turb) ? 'Troque por um motor maior: V8 ou Monstro.' : 'Encoste uma Turbina no motor: cada uma dá mais 35%.') : cvt > 260 ? 'Força sobrando: capriche na aderência, com pneu de corrida e aerofólio.' : quente ? 'O motor esquenta. Ponha um Radiador, de preferência na frente.' : 'Boa relação entre força e peso.');
  if (rodas.length) { const at = rodas.reduce((s, p) => s + (PECAS[p[0]].mt ? PNEUS[rodaDe(p).pn][1] : 1), 0) / rodas.length, xs = rodas.map(p => centro(p).x), zs = rodas.map(p => centro(p).z), larg = Math.max(...xs) - Math.min(...xs), y0 = Math.min(...rodas.map(p => caixa(p).a[1])) * C, alt = b.c.y - y0, tomba = larg / 2 / Math.max(.2, alt), fino = larg < .5, est = tem(q => q.estab);
    nota('🛞', 'Aderência', 4.5 + (at - .85) * 9 + Math.min(2, rodas.length / 4) + (tem(q => q.dif) ? 1 : 0), `${rodas.length} ${rodas.length > 1 ? 'rodas' : 'roda'}, pneus ${at > 1.3 ? 'grudentos' : at > 1.1 ? 'fortes' : 'comuns'}`, at < 1.1 ? 'Use a Roda de montar e escolha pneu de Lama, Corrida ou Monstro em 🔧 Ajustar.' : tem(q => q.dif) ? 'Pneus e diferencial ajudando bem.' : 'Um Diferencial entre os eixos melhora mais 12%.');
    nota('⚖️', 'Estabilidade', fino ? est ? 8 : 1 : tomba * 7, fino ? 'Equilíbrio em linha' : `Peso a ${alt.toFixed(1).replace('.', ',')} m do chão, ${larg.toFixed(1).replace('.', ',')} m entre as rodas`, fino ? est ? 'O giroscópio segura em pé. Incline com calma nas curvas.' : 'Moto e monociclo caem parados: ponha um Giroscópio.' : tomba < .9 ? 'Pode tombar em curva. Afaste as rodas ou baixe o motor e a carga.' : b.frente != null && (b.frente < .25 || b.frente > .78) ? `Peso demais ${b.frente > .5 ? 'na frente' : 'atrás'}. Mude um motor ou Contrapeso de lugar.` : 'Bem plantado no chão.');
    const dr = rodas.some(p => (p[7] | 0) === 3), vz = Math.max(...zs) - Math.min(...zs); if (!f.reboque) nota('🎡', 'Direção', fino && vz < .3 ? 6 : (tem(q => q.cxd) ? 8.5 : 6) + (dr ? 1.5 : 0) - Math.max(0, vz - 5) * .5, dr ? 'Vira na frente e atrás' : 'Vira na frente', tem(q => q.cxd) ? dr ? 'Faz curva fechada, ótimo para manobrar.' : 'Quer curva mais fechada? Em 🔧 Ajustar, deixe as rodas de trás ao contrário.' : 'Com uma Caixa de direção você escolhe o quanto as rodas viram.'); }
  if (barco || tem(q => q.las)) { const las = P.reduce((s, q) => s + (q.las || 0), 0), sobra = (fl - 1) * m; nota('🌊', 'Flutuação', las ? (sobra < las && sobra > 0 ? 9 : 4) : fl > 1.25 ? 6 + Math.min(4, (fl - 1.25) * 2) : fl > 1 ? 4 : 1, las ? `Lastro de ${N0(las)} kg, precisa de ${N0(Math.max(0, sobra))} kg para afundar` : fl > 1 ? `Aguenta mais ${N0(sobra)} kg` : `Afunda: faltam ${N0(-sobra)} kg de empuxo`, las ? sobra > las ? 'Leve demais para mergulhar. Ponha mais um Tanque de lastro.' : sobra <= 0 ? 'Pesado demais: não volta à tona. Tire peso ou ponha mais casco.' : 'Mergulha e volta à tona.' : fl <= 1 ? 'Ponha mais Casco ou Flutuadores embaixo.' : tem(q => q.proa) ? 'Flutua bem.' : 'Uma Proa na frente corta a água e quase dobra a velocidade.'); if (!tem(q => q.hn || q.nav || q.vela)) nota('⚙️', 'Empurrão na água', 0, 'Sem hélice', 'Ponha um Motor de popa, ou uma Hélice de barco com motor, ou uma Vela.'); else if (tem(q => q.hn) && !tem(q => q.lemN || q.nav)) nota('⚙️', 'Leme', 3, 'Sem leme', 'Um Leme de barco atrás faz curvas bem melhores.'); }
  if (!f.reboque && (rodas.length || tem(q => q.D)) && !tem(q => q.D && q.ax === 1)) { const A = cxDe(ps), vm = kw ? Math.min(vMax(kw / (m / 1000)), Math.cbrt(kw * 800 / (.6 * A.cx * Math.max(1, A.area)))) * 3.6 : 0; nota('🌬️', 'Aerodinâmica', (.34 - A.cx) / .018, `Arrasto ${(A.cx * 2).toFixed(2).replace('.', ',')}${vm ? `, máxima perto de ${N0(vm)} km/h` : ''}`, A.fr > .6 ? 'A frente é reta e empurra o ar. Use Bico aerodinâmico, Cunha ou Proa.' : A.tr > .6 ? 'Uma Traseira afilada tira o vácuo que puxa para trás.' : tem(q => q.S && q.camb < 0) ? 'Limpo no vento e com pressão no chão.' : 'Limpo no vento. Um Aerofólio ajuda a grudar nas curvas.'); }
  const fer = conta(q => q.fer), cha = conta(q => q.cha), fr = P.filter(q => q.r < 300 && !q.S).length; nota('🛡️', 'Estrutura', 5 + (fer > 5 ? 2 : 0) + (cha > 3 ? 2 : 0) - fr / P.length * 6 + (tem(q => q.amort) ? 1 : 0), `${ps.length} peças${fer ? `, ${fer} de ferro` : ''}${cha ? `, ${cha} placas` : ''}`, fer && !cha ? 'O esqueleto está pronto: toque em 🛡️ Cobrir para forrar com placas de ferro.' : !tem(q => q.amort) && rodas.length ? 'Um Para-choque absorve a primeira batida.' : fr / P.length > .4 ? 'Muita peça frágil. Troque por Ferro e Placa de ferro.' : 'Aguenta bem pancada.');
  const md = R.reduce((s, r) => s + r.v, 0) / (R.length || 1); return { R, media: md, m, cv, flut: fl, pior: [...R].sort((a, b) => a.v - b.v)[0] };
}
/* ---------- dicas novas ---------- */
export function dicasAv(ps, tem, d, f) {
  const m = ps.reduce((s, k) => s + k.P.m, 0), fl = ps.reduce((s, k) => s + boiaDe(k.P), 0) * 1000, i0 = q => { const k = tem(q)[0]; return k ? k.i : null; };
  if (tem(P => P.naut).length && !f.reboque) { if (fl < m) d(1, i0(P => P.naut), `Ainda afunda: pesa ${Math.round(m)} kg e o casco segura ${Math.round(fl)} kg. Ponha mais Casco ou Flutuadores.`, 'agF'); if (!tem(P => P.hn || P.nav || P.vela).length) d(1, i0(P => P.naut), 'Falta quem empurre na água: Motor de popa, Hélice de barco com motor, ou Vela.', 'agE'); if (tem(P => P.hn).length && !tem(P => P.lemN || P.nav).length) d(2, i0(P => P.hn), 'Ponha um Leme de barco atrás para fazer curvas.', 'agL'); if (tem(P => P.cab && P.naut).length && !tem(P => P.las).length) d(1, i0(P => P.cab), 'Para mergulhar, o submarino precisa de Tanque de lastro: ele enche de água e desce.', 'agS'); const las = tem(P => P.las).reduce((s, k) => s + k.P.las, 0); if (las && fl - m > las) d(1, i0(P => P.las), `Leve demais para mergulhar: faltam ${Math.round((fl - m - las) / 100) * 100} kg. Ponha mais um Tanque de lastro ou um Contrapeso.`, 'agM'); }
  if (tem(P => P.hn).length && !tem(P => P.kw).length) d(1, i0(P => P.hn), 'A Hélice de barco precisa de um motor ou de uma bateria com fio.', 'agK');
  if (tem(P => P.quente).length && !tem(P => P.rad).length) d(2, i0(P => P.quente), 'Este motor esquenta e perde força. Ponha um Radiador.', 'qRad'); if (tem(P => P.turb || P.nit).length && !tem(P => P.kw && !P.bat).length) d(1, i0(P => P.turb || P.nit), 'Turbina e nitro só funcionam com motor a combustão.', 'qTur');
  if (tem(P => P.ded).length && !tem(P => P.art).length && !tem(P => P.las).length) d(2, i0(P => P.ded), 'A Garra de dedos rende mais na ponta de uma Articulação ou de um Pistão.', 'gDed'); if (tem(P => P.fer).length > 5 && !tem(P => P.cha).length) d(2, i0(P => P.fer), 'Esqueleto pronto! Toque em 🛡️ Cobrir para forrar com placas de ferro.', 'fCob');
  const r = tem(P => P.roda && !P.trem); if (r.length && r.length < 3 && !f.reboque && !tem(P => P.estab).length && !tem(P => P.naut || P.camb > 0).length) d(1, r[0].i, 'Com uma ou duas rodas a máquina cai. Ponha um Giroscópio.', 'mGir');
  if (tem(P => P.art === 'cata').length && !tem((P, t) => t === 'concha' || t === 'cesto' || P.garra).length) d(2, i0(P => P.art === 'cata'), 'Ponha uma Concha na ponta do braço para segurar o que vai voar.', 'cCon'); if (tem((P, t) => P.mt && 1).some(k => k.x[6] == null)) d(3, tem(P => P.mt)[0].i, 'Em 🔧 Ajustar você escolhe o pneu e o aro desta roda.', 'mPne');
}
/* carga solta na água: a leve boia, a pesada afunda devagar */
export function cargasAgua(M, dt) { if (!M.nivel) return; for (const e of M.ents) { if (e.tipo !== 'carga' && e.tipo !== 'destroco') continue; const b = e.body, t = b.translation(), nv = M.nivel(t.x, t.z); if (nv == null || t.y > nv + 1.2) continue; const m = b.mass(), s = cl((nv - t.y + .5), 0, 1); if (!s) continue; const leve = e.tipo === 'destroco' ? .8 : /caixa|tora|galao|tambor|feno|lixeira/.test(e.carga) ? 1.7 : .6, v = b.linvel(); b.applyImpulse(v3(-v.x * m * s * dt * 1.2, (G * leve * s - v.y * 2 * s) * m * dt, -v.z * m * s * dt * 1.2), true); const w = b.angvel(); b.setAngvel(v3(w.x * (1 - dt * s), w.y * (1 - dt * s), w.z * (1 - dt * s)), false); } }
