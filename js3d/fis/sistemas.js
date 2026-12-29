// ⚙️ Oficina — transmissão (engrenagens, eixos), fios e forças de voo.
// Criado por Diorge Terra
// Peça na ficha: [tipo, x, y, z, cor, virada]. virada: 0 frente, 1 cima, 2 esquerda, 3 trás, 4 baixo, 5 direita.
// Fios na ficha: f: [[i, j], ...] (índices das peças). Sem fios, o motor move as rodas sozinho; hélice e bateria precisam ser ligadas.
const S2 = Math.SQRT1_2;
export const VIRA = [{ x: 0, y: 0, z: 0, w: 1 }, { x: -S2, y: 0, z: 0, w: S2 }, { x: 0, y: S2, z: 0, w: S2 }, { x: 0, y: 1, z: 0, w: 0 }, { x: S2, y: 0, z: 0, w: S2 }, { x: 0, y: -S2, z: 0, w: S2 }, { x: 0, y: 0, z: S2, w: S2 }];
export const VIRADAS = ['para a frente', 'para cima', 'para a esquerda', 'para trás', 'para baixo', 'para a direita', 'em pé, de lado'];
export const DIRS = [[0, 0, 1], [0, 1, 0], [1, 0, 0], [0, 0, -1], [0, -1, 0], [-1, 0, 0], [0, 0, 1]];
export const ROT_MOTOR = 30; // giros por segundo do motor em marcha plena (1.800 rpm)
export const vir = (P, x) => P.ax === 1 ? 1 : P.ax === 0 ? 2 : (x[5] | 0), eixo = (P, x) => [2, 1, 0][vir(P, x) % 3];
const fonte = P => P.kw, cons = P => (P.roda && !P.trem) || P.D || P.mf || P.hn || P.lam, mec = P => P.T || P.hn || P.lam || P.eixo || P.ang || (P.kw && !P.bat) || (P.roda && !P.trem) || P.D;
const porta = (P, x, f) => P.ang || P.kw ? true : P.roda ? f === 0 : eixo(P, x) === f; // face por onde a peça passa o giro
const classe = P => P.roda ? 'r' : P.cauda ? 'c' : P.D ? 'h' : 'm';

// ks: [{ i, x, P, c, preso }], face(a, b): eixo da face em que encostam, ou -1
export function rede(ks, fios, on, face, caixa) {
  const vivos = ks.filter(k => k.preso !== false), por = new Map(vivos.map(k => [k.i, k])), ms = vivos.filter(k => mec(k.P)), viz = new Map(ms.map(k => [k, []])), c = new Map(), giro = new Map(), trav = [];
  for (let a = 0; a < ms.length; a++) for (let b = a + 1; b < ms.length; b++) {
    const A = ms[a], B = ms[b], f = face(A.x, B.x); if (f < 0) continue; let r = 0;
    if (A.P.T && B.P.T && f !== eixo(A.P, A.x)) { const e = eixo(A.P, A.x), p = caixa(A.x), q = caixa(B.x); if (e === eixo(B.P, B.x) && p.a[e] === q.a[e]) r = -1; } // dente com dente: inverte e muda a velocidade
    else if (porta(A.P, A.x, f) && porta(B.P, B.x, f) && !(A.P.kw && B.P.roda) && !(A.P.roda && B.P.kw)) r = 1;                                                                                          // mesmo eixo
    if (r) { viz.get(A).push([B, r < 0 ? -A.P.T / B.P.T : 1, r < 0]); viz.get(B).push([A, r < 0 ? -B.P.T / A.P.T : 1, r < 0]); }
  }
  const liga = (k, s, r, ef) => { if (!c.has(k)) c.set(k, []); c.get(k).push({ s, r, ef }); }, angs = ms.some(k => k.P.ang), fontes = vivos.filter(k => fonte(k.P));
  for (const m of fontes) { if (m.P.bat) continue; const R = new Map([[m, { r: 1, ef: 1, fase: 0 }]]), fl = [m]; let ruim = false;
    while (fl.length) { const a = fl.shift(), A = R.get(a); if (a !== m && (a.P.kw || (a.P.D && !a.P.T) || a.P.roda)) continue;
      for (const [b, g, dente] of viz.get(a)) { const r = A.r * g, o = R.get(b); if (o) { if (Math.abs(Math.abs(o.r) - Math.abs(r)) > 1e-3 || (!angs && Math.sign(o.r) !== Math.sign(r))) ruim = !b.P.kw || ruim; continue; }
        let fase = A.fase; if (dente) { const e = eixo(a.P, a.x), dx = e === 0 ? -(b.c.z - a.c.z) : b.c.x - a.c.x, dy = e === 1 ? -(b.c.z - a.c.z) : b.c.y - a.c.y, t = Math.atan2(dy, dx), u = (t - A.fase) * a.P.T / 6.2832; fase = t + Math.PI - 6.2832 / b.P.T * (.5 - u); }
        R.set(b, { r, ef: A.ef * (dente ? .98 : 1), fase }); fl.push(b); } }
    if (ruim) { trav.push(m); continue; } for (const [k, v] of R) { if (k !== m && cons(k.P)) liga(k, m, v.r, v.ef); if (!giro.has(k)) giro.set(k, { r: v.r, fase: v.fase, m }); }
  }
  const temMec = { r: 0, h: 0, m: 0, c: 0 }; for (const k of c.keys()) temMec[classe(k.P)] = 1; const ganha = (k, m) => !(c.get(k) || []).some(z => z.s === m);
  if (fios.length) { const g = new Map(); for (const [a, b] of fios) if (por.has(a) && por.has(b)) { (g.get(a) || g.set(a, []).get(a)).push(b); (g.get(b) || g.set(b, []).get(b)).push(a); }
    for (const m of fontes) { const ok = new Set([m.i]), fl = [m.i]; while (fl.length) { const i = fl.pop(), k = por.get(i); if (k.P.chave && !on[k.P.chave]) continue; if (k !== m && cons(k.P) && ganha(k, m)) liga(k, m, null, .85); for (const j of g.get(i) || []) if (!ok.has(j)) { ok.add(j); fl.push(j); } } }
  } // roda é a única que o motor move sozinho (tem câmbio embutido); hélice, rotor e bateria precisam de contato, engrenagem ou fio
  if (!vivos.some(k => k.P.roda && c.has(k))) for (const m of fontes) if (!trav.includes(m) && !m.P.bat) for (const k of vivos) if (k.P.roda && cons(k.P)) liga(k, m, null, 1);
  for (const k of vivos) if ((k.P.hn || k.P.lam) && !c.has(k)) for (const m of fontes) if (!trav.includes(m) && !m.P.bat) liga(k, m, null, .9); // hélice de barco também se liga sozinha ao motor
  for (const k of vivos) if (k.P.mf && !c.has(k)) c.set(k, []);
  return { c, giro, trav, sem: vivos.filter(k => cons(k.P) && !c.has(k) && !(k.P.roda && temMec.r)) };
}

/* ---------- hélices ---------- */
export function helice(P, D, kw, r, lift, V, rho) { // P em W; devolve giros/s, empuxo máximo das pás e o permitido pela potência
  const A = Math.PI * D * D / 4, Kp = (lift ? .012 : .04) * rho * D ** 5, W = Math.max(1, kw * 1000); let n;
  if (r == null) n = Math.min(210 / Math.PI / D, Math.cbrt(W / Kp)); else { const q = Math.max(.01, Math.abs(r)); n = Math.min(ROT_MOTOR * q, Math.sqrt(1.4 * W / (ROT_MOTOR * q * Kp)), Math.cbrt(W / Kp)); }
  const pot = W * (lift ? .7 : .75); let T = Math.pow(pot * Math.sqrt(2 * rho * A), 2 / 3), vi = 0; V = Math.max(0, V); for (let i = 0; i < 6; i++) { vi = -V / 2 + Math.sqrt(V * V / 4 + T / (2 * rho * A)); T = (T + pot / Math.max(.5, V + vi)) / 2; }
  return { n, Tp: T, vi, A };
}
export const pas = (D, n, lift, V, rho) => { const tip = Math.PI * D * n, k = tip > 290 ? Math.max(.25, 1 - (tip - 290) / 150) : 1; return Math.max(0, rho * n * n * D ** 4 * (lift ? .075 : .16 * (1 - Math.max(0, V) / Math.max(1, n * D * 1.1))) * k); };

/* ---------- asa: sustentação, arrasto e estol ---------- */
export function asa(al, d, camb) { const a = 5 / 1, st = .27; let cl = a * al + camb + d * 2.2; const aa = Math.abs(al); if (aa > st) { const t = Math.min(1, (aa - st) / .12), pl = 1.1 * Math.sin(2 * al); cl = cl * (1 - t) + pl * t; } cl = Math.max(-1.7, Math.min(1.7, cl)); return { cl, cd: .018 + cl * cl * .055 * (aa > st ? .5 : 1) + (aa > st ? 1.7 * Math.sin(al) ** 2 : 0) + Math.abs(d) * .04, estol: aa > st }; }
