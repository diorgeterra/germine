// 🎡 Parques de diversões de "Diga, Ordene, Germine!": catálogo, grade, pistas, filas, notas (inspiradas no RollerCoaster Tycoon) e o gerador procedural por semente.
// Usado pelo construtor (2D) e pelo mundo 3D. Diga, Ordene, Germine! — criado por Diorge Terra
export const CS = 16, HS = 5;                       // tamanho de um quadradinho do parque e de um degrau de altura
export const gridN = size => 10 + 4 * (size - 1);   // 10×10, 14×14, 18×18
export const LANDP = [250, 220, 380];                 // terreno inicial e as 2 ampliações
// k, nome, emoji, tipo, largura × fundo, custo, Empolgação/Intensidade/Enjoo, lugares por volta, duração da volta (s), manutenção/dia, preço inicial
export const CAT = {
  caminho: { n: 'Caminho', e: '🟫', kind: 'path', w: 1, h: 1, cost: 2 },
  fila: { n: 'Fila (organizador)', e: '🚧', kind: 'queue', w: 1, h: 1, cost: 3 },
  arvore: { n: 'Árvore', e: '🌳', kind: 'deco', w: 1, h: 1, cost: 4 },
  flores: { n: 'Canteiro de flores', e: '🌷', kind: 'deco', w: 1, h: 1, cost: 3 },
  banco: { n: 'Banco', e: '🪑', kind: 'deco', w: 1, h: 1, cost: 3 },
  roda: { n: 'Roda-gigante', e: '🎡', kind: 'flat', w: 3, h: 3, cost: 320, E: 2.6, I: .6, N: .4, cap: 20, cyc: 45, up: 4, pr: 3, mv: [30, 10, 5] },
  viking: { n: 'Barco viking', e: '🏴‍☠️', kind: 'flat', w: 4, h: 2, cost: 380, E: 4.1, I: 5.6, N: 4.1, cap: 20, cyc: 35, up: 5, pr: 4, mv: [50, 30, 10] },
  carrossel: { n: 'Carrossel', e: '🎠', kind: 'flat', w: 2, h: 2, cost: 180, E: 2.1, I: .5, N: .3, cap: 12, cyc: 30, up: 2, pr: 2, mv: [45, 25, 25] },
  batebate: { n: 'Carrinho bate-bate', e: '🚗', kind: 'flat', w: 3, h: 3, cost: 300, E: 3.4, I: 2.2, N: 1.4, cap: 10, cyc: 45, up: 4, pr: 3, mv: [50, 30, 25] },
  toboga: { n: 'Tobogã', e: '🛝', kind: 'flat', w: 2, h: 3, cost: 340, E: 3.8, I: 4.1, N: 2.6, cap: 8, cyc: 25, up: 4, pr: 3, mv: [50, 30, 10] },
  montanha: { n: 'Montanha-russa', e: '🎢', kind: 'track', cost: 260, per: 9, cap: 24, cyc: 60, up: 6, pr: 5, mv: [51, 32, 10] },
  kart: { n: 'Mini kart', e: '🏎️', kind: 'track', cost: 160, per: 5, cap: 6, cyc: 60, up: 3, pr: 4, mv: [50, 30, 10] },
  hotdog: { n: 'Barraca de hot dog', e: '🌭', kind: 'stall', w: 1, h: 1, cost: 70, pr: 2, p: .35, up: 1, col: '#e8781e' },
  bebidas: { n: 'Barraca de bebidas', e: '🥤', kind: 'stall', w: 1, h: 1, cost: 60, pr: 2, p: .4, up: 1, col: '#2b8fd1' },
  baloes: { n: 'Barraca de balões', e: '🎈', kind: 'stall', w: 1, h: 1, cost: 55, pr: 2, p: .18, up: 1, col: '#e0302a' },
  sorvete: { n: 'Sorveteria', e: '🍦', kind: 'stall', w: 1, h: 1, cost: 60, pr: 2, p: .25, up: 1, col: '#7fd0e8' },
  pipoca: { n: 'Pipoca', e: '🍿', kind: 'stall', w: 1, h: 1, cost: 50, pr: 1, p: .3, up: 1, col: '#f2c230' },
};
export const PIECES = { S: ['⬆️', 'Reta'], L: ['↩️', 'Curva à esquerda'], R: ['↪️', 'Curva à direita'], U: ['⤴️', 'Subida (corrente)'], D: ['⤵️', 'Descida'], O: ['➰', 'Looping'] };
export const DV = [[0, 1], [1, 0], [0, -1], [-1, 0]];   // 0 = para dentro do parque (+v), 1 = direita (+u), 2 = para o portão, 3 = esquerda
export const key = (u, v) => u + ',' + v;
export function inside(P, u, v) { const N = gridN(P.size); return u >= -N / 2 && u < N / 2 && v >= 0 && v < N; }
// pegada de um brinquedo com rotação r (a frente aponta para r); entrada e saída na fileira da frente
export function foot(it) {
  const c = CAT[it.t]; if (!c) return null;
  if (c.kind === 'track') { const st = stationCells(it), d = it.r, lf = it.sd ? (d + 1) % 4 : (d + 3) % 4, en = [st[0][0] + DV[lf][0], st[0][1] + DV[lf][1]], ex = [st[2][0] + DV[lf][0], st[2][1] + DV[lf][1]]; return { cells: trackCells(it).map(c => [c.u, c.v]), en, ex }; }
  const W = it.r % 2 ? c.h : c.w, Hh = it.r % 2 ? c.w : c.h, cells = []; for (let i = 0; i < W; i++) for (let j = 0; j < Hh; j++) cells.push([it.u + i, it.v + j]);
  if (c.kind !== 'flat') return { cells };
  let fr = []; if (it.r === 0) for (let i = 0; i < W; i++) fr.push([it.u + i, it.v + Hh]); else if (it.r === 2) for (let i = 0; i < W; i++) fr.push([it.u + i, it.v - 1]); else if (it.r === 1) for (let j = 0; j < Hh; j++) fr.push([it.u + W, it.v + j]); else for (let j = 0; j < Hh; j++) fr.push([it.u - 1, it.v + j]);
  return { cells, en: fr[0], ex: fr[fr.length - 1], W, H: Hh };
}
export function stationCells(it) { const d = DV[it.r]; return [0, 1, 2].map(k => [it.u + d[0] * k, it.v + d[1] * k]); }
// percorre a pista: estação (3 retas) + peças; devolve cada quadradinho com altura e direção
export function trackCells(it) {
  const out = []; let u = it.u, v = it.v, d = it.r, h = 0;
  for (let k = 0; k < 3; k++) { out.push({ u, v, h, d, p: 'E', h1: 0 }); u += DV[d][0]; v += DV[d][1]; }
  for (const p of (it.tr || [])) {
    const h0 = h; if (p === 'U') h = Math.min(6, h + 1); if (p === 'D') h = Math.max(0, h - 1);
    const d0 = d; if (p === 'L') d = (d + 3) % 4; if (p === 'R') d = (d + 1) % 4;
    out.push({ u, v, h: h0, h1: h, d: d0, d1: d, p });
    if (p === 'O') { u += DV[d][0]; v += DV[d][1]; out.push({ u, v, h, h1: h, d, d1: d, p: 'o' }); }
    u += DV[d][0]; v += DV[d][1];
  }
  return out;
}
// entrada e saída sempre do lado de fora do circuito (se a pista gira para a esquerda, o lado de dentro é a esquerda)
export function fixSide(P, idx) { const it = P.items[idx], c = trackCells(it); let A = 0; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; A += a.u * b.v - b.u * a.v; }
  const want = A > 0 ? 1 : 0; for (const sd of [want, 1 - want]) { it.sd = sd; if (!canPlace(P, it, idx)) return true; } it.sd = want; return false; }
export function trackEnd(it) { const c = trackCells(it), l = c[c.length - 1]; const d = l.d1 != null ? l.d1 : l.d; return { u: l.u + DV[d][0], v: l.v + DV[d][1], d, h: l.h1 != null ? l.h1 : l.h }; }
export function closed(it) { const e = trackEnd(it); return (it.tr || []).length >= 4 && e.u === it.u && e.v === it.v && e.d === it.r && e.h === 0; }
// mapa de ocupação: o que está em cada quadradinho
export function occ(P, skip) {
  const M = new Map(); M.set(key(0, 0), { t: 'portao' });
  (P.items || []).forEach((it, i) => { if (i === skip) return; const c = CAT[it.t]; if (!c) return; const f = foot(it); if (!f) return;
    f.cells.forEach(([u, v]) => M.set(key(u, v), { t: it.t, i, kind: c.kind }));
    if (f.en) { M.set(key(...f.en), { t: 'entrada', i, kind: 'booth' }); M.set(key(...f.ex), { t: 'saida', i, kind: 'booth' }); } });
  return M;
}
export function canPlace(P, it, skip) {
  const f = foot(it); if (!f) return 'Item desconhecido'; const M = occ(P, skip), all = f.cells.concat(f.en ? [f.en, f.ex] : []);
  for (const [u, v] of all) { if (!inside(P, u, v)) return 'Não cabe no terreno: amplie o parque'; if (M.has(key(u, v))) return 'Tem algo no caminho'; }
  const seen = new Set(); for (const [u, v] of all) { const k = key(u, v); if (seen.has(k)) return 'A pista cruza com ela mesma'; seen.add(k); }
  return '';
}
// fila ligada à entrada do brinquedo: sai da entrada e segue pelos quadradinhos de fila encostados
export function queueChain(P, i, M) {
  M = M || occ(P); const it = P.items[i], f = foot(it); if (!f || !f.en) return [];
  const ch = []; let cur = f.en; const seen = new Set([key(...cur)]);
  for (let n = 0; n < 60; n++) { let nx = null; for (const [du, dv] of DV) { const k = key(cur[0] + du, cur[1] + dv), o = M.get(k); if (o && o.t === 'fila' && !seen.has(k)) { nx = [cur[0] + du, cur[1] + dv]; break; } } if (!nx) break; ch.push(nx); seen.add(key(...nx)); cur = nx; }
  return ch;
}
// caminhos ligados ao portão (busca em largura)
export function walkable(P, M) {
  M = M || occ(P); const R = new Set([key(0, 0)]), Q = [[0, 0]];
  while (Q.length) { const [u, v] = Q.shift(); for (const [du, dv] of DV) { const k = key(u + du, v + dv), o = M.get(k); if (o && o.t === 'caminho' && !R.has(k)) { R.add(k); Q.push([u + du, v + dv]); } } }
  return R;
}
const touches = (R, c) => c && DV.some(([du, dv]) => R.has(key(c[0] + du, c[1] + dv)));
// um brinquedo funciona se: está pronto, a pista fecha, a ponta da fila (ou a entrada) e a saída encostam num caminho ligado ao portão
export function status(P, i, M, R) {
  M = M || occ(P); R = R || walkable(P, M); const it = P.items[i], c = CAT[it.t];
  if (c.kind === 'stall') return touches(R, [it.u, it.v]) ? 'ok' : 'Encoste a barraca num caminho';
  if (c.kind !== 'flat' && c.kind !== 'track') return 'ok';
  if (c.kind === 'track' && !closed(it)) return 'Pista aberta: feche o circuito';
  const f = foot(it), ch = queueChain(P, i, M), tip = ch.length ? ch[ch.length - 1] : f.en;
  if (!touches(R, tip)) return ch.length ? 'A ponta da fila não chega num caminho' : 'Ligue a entrada a um caminho (com fila)';
  if (!touches(R, f.ex)) return 'Ligue a saída a um caminho';
  return 'ok';
}
// notas no estilo do RollerCoaster Tycoon: Empolgação, Intensidade e Enjoo
export function rate(it) {
  const c = CAT[it.t]; if (c.kind === 'flat') return { E: c.E, I: c.I, N: c.N };
  const cells = trackCells(it), tr = it.tr || [], len = cells.length * CS + tr.filter(p => p === 'O').length * 50;
  let maxH = 0, drops = 0, maxDrop = 0, run = 0, turns = 0, loops = 0, inv = 0;
  cells.forEach(k => { maxH = Math.max(maxH, k.h, k.h1 || 0); });
  tr.forEach((p, i) => { if (p === 'D') run++; else { if (run) { drops++; maxDrop = Math.max(maxDrop, run); } run = 0; } if (p === 'L' || p === 'R') turns++; if (p === 'O') { loops++; inv++; } });
  if (run) { drops++; maxDrop = Math.max(maxDrop, run); }
  let E, I, N;
  if (it.t === 'kart') { E = 1.3 + Math.min(2.6, len / 260) + Math.min(1.6, turns * .09); I = .9 + turns * .07; N = .3 + turns * .03; }
  else { E = 1.4 + Math.min(2.4, len / 330) + drops * .3 + maxDrop * .32 + loops * .85 + Math.min(1.2, turns * .06) + maxH * .12; I = 1.1 + maxDrop * .62 + loops * 1.15 + turns * .09 + len / 1200; N = .5 + loops * .85 + turns * .05 + maxDrop * .22; if (I > 9) E *= .5; }
  const r2 = x => Math.round(x * 100) / 100; return { E: r2(E), I: r2(I), N: r2(N), len: Math.round(len / 2), maxH: maxH * HS, drops, loops, turns };
}
export const word = x => x < 2 ? 'baixa' : x < 4 ? 'média' : x < 6 ? 'alta' : x < 9 ? 'muito alta' : 'extrema';
// valor do brinquedo (quanto o visitante aceita pagar): como no RCT, Empolgação, Intensidade e Enjoo vezes os pesos do brinquedo
export function value(it) { const c = CAT[it.t], r = it.rt || rate(it), m = c.mv || [40, 20, 10]; return Math.max(1, Math.round((r.E * m[0] + r.I * m[1] + r.N * m[2]) / 50)); }
// fecha a pista sozinho: desce até o chão e procura o caminho de volta à estação (busca em largura em retas e curvas)
export function autoClose(P, idx) {
  const it = P.items[idx], tr = (it.tr || []).slice(), M = occ(P, idx);
  const test = Object.assign({}, it, { tr });
  for (let k = 0; k < 8 && trackEnd(test).h > 0; k++) tr.push('D');
  const used = new Set(trackCells(test).map(c => key(c.u, c.v))), e = trackEnd(test), goal = key(it.u, it.v);
  const free = (u, v) => inside(P, u, v) && !M.has(key(u, v)) && !used.has(key(u, v)) && !(it.u === u && it.v === v);
  const Q = [[e.u, e.v, e.d, []]], seen = new Set([e.u + ',' + e.v + ',' + e.d]);
  while (Q.length) { const [u, v, d, path] = Q.shift(); if (path.length > 70) continue;
    for (const p of ['S', 'L', 'R']) { const nd = p === 'L' ? (d + 3) % 4 : p === 'R' ? (d + 1) % 4 : d, nu = u + DV[nd][0], nv = v + DV[nd][1];
      if (!free(u, v)) continue;
      if (key(nu, nv) === goal && nd === it.r) return tr.concat(path, [p]);
      const sk = nu + ',' + nv + ',' + nd; if (seen.has(sk) || !inside(P, nu, nv)) continue; seen.add(sk); Q.push([nu, nv, nd, path.concat([p])]); } }
  return null;
}
// sorteador com semente (mulberry32): a mesma semente sempre gera o mesmo parque
export function seeded(seed) { let h = 1779033703 ^ String(seed).length; for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } let a = h >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// parque procedural: avenida central, anel de caminhos, brinquedos com fila de frente para o caminho, barracas, árvores e uma montanha-russa nos fundos
export function generate(seed, size = 1, budget = 1e9) {
  const R = seeded(seed), N = gridN(size), P = { size, items: [], seed: String(seed) }, add = it => { const e = canPlace(P, it); if (e) return false; const c = CAT[it.t]; if (c.cost > budget) return false; budget -= c.cost; P.items.push(it); return true; };
  const hu = N / 2, ring = Math.max(3, Math.floor(N * .3)), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (let v = 1; v <= N - 4; v++) add({ t: 'caminho', u: 0, v });
  for (let u = -ring; u <= ring; u++) { add({ t: 'caminho', u, v: 3 }); add({ t: 'caminho', u, v: N - 4 }); }
  for (let v = 3; v <= N - 4; v++) { add({ t: 'caminho', u: -ring, v }); add({ t: 'caminho', u: ring, v }); }
  // montanha-russa (ou kart) nos fundos: um oval de 2 fileiras com subida, curvas no alto, descida e looping; entrada e saída de frente para o anel de caminhos
  { const tk = R() < .65 ? 'montanha' : 'kart', u0 = Math.min(ring, hu - 2), uEnd = -hu + Math.floor(R() * 2), v0 = N - 2, nb = (u0 - 3) - uEnd, nt = u0 - uEnd;
    if (nb >= 2) { const tr = [], hL = tk === 'kart' ? 0 : Math.min(4, nb - 1, 1 + Math.floor(R() * 3) + size);
      for (let k = 0; k < nb; k++) tr.push(k < hL ? 'U' : 'S'); tr.push('R', 'R');
      const top = []; for (let k = 0; k < hL; k++) top.push('D'); let rest = nt - hL; if (tk !== 'kart' && rest >= 3 && R() < .8) { top.push('O'); rest -= 2; } while (rest-- > 0) top.push(tk === 'kart' && R() < .0 ? 'S' : 'S'); tr.push(...top, 'R', 'R');
      const it = { t: tk, u: u0, v: v0, r: 3, tr, pr: CAT[tk].pr }; P.items.push(it); const idx = P.items.length - 1;
      if (!closed(it) || !fixSide(P, idx)) P.items.pop(); else { const c = CAT[tk]; budget -= c.cost + c.per * tr.length; it.rt = rate(it); } } }
  const flats = mix(['roda', 'viking', 'carrossel', 'batebate', 'toboga']).slice(0, 2 + size), stalls = mix(['hotdog', 'bebidas', 'baloes', 'sorvete', 'pipoca']).slice(0, 2 + size);
  // brinquedos: tenta em volta do anel com a frente (entrada) virada para o caminho, deixando uma fila
  for (const t of flats) { const cand = []; for (let u = -hu; u < hu; u++) for (let v = 1; v < N - 1; v++) for (let r = 0; r < 4; r++) cand.push([u, v, r]); mix(cand);
    for (const [u, v, r] of cand) { const it = { t, u, v, r, pr: CAT[t].pr }; if (canPlace(P, it)) continue;
      const f = foot(it), M = occ(P), Rr = walkable(P, M); let q = null;
      for (const L of [2, 1]) { const fr = DV[r]; const cells = []; for (let k = 1; k <= L; k++) cells.push([f.en[0] + fr[0] * k, f.en[1] + fr[1] * k]); const tip = cells[cells.length - 1];
        if (cells.every(([a, b]) => inside(P, a, b) && !M.has(key(a, b))) && touches(Rr, tip) && touches(Rr, f.ex) && !cells.some(([a, b]) => a === f.ex[0] && b === f.ex[1])) { q = cells; break; } }
      if (q && add(it)) { q.forEach(([a, b]) => add({ t: 'fila', u: a, v: b })); break; } } }
  for (const t of stalls) for (let tries = 0; tries < 80; tries++) { const u = Math.floor(R() * N) - hu, v = 1 + Math.floor(R() * (N - 2)), M = occ(P), Rr = walkable(P, M); if (M.has(key(u, v)) || !touches(Rr, [u, v])) continue; if (add({ t, u, v, r: 0, pr: CAT[t].pr })) break; }
  // árvores e canteiros nos cantos vazios
  const M = occ(P); for (let n = 0; n < N * 2.2; n++) { const u = Math.floor(R() * N) - hu, v = 1 + Math.floor(R() * (N - 1)); if (M.has(key(u, v)) || !inside(P, u, v)) continue; const t = R() < .7 ? 'arvore' : R() < .5 ? 'flores' : 'banco'; if (add({ t, u, v, r: 0 })) M.set(key(u, v), 1); }
  P.items.forEach(it => { if (CAT[it.t].kind === 'flat') it.rt = rate(it); });
  return P;
}
export function itemCost(it) { const c = CAT[it.t]; return c.cost + (c.per || 0) * ((it.tr || []).length); }
// nota do parque (0 a 100): soma da empolgação dos brinquedos que funcionam, variedade, barracas e paisagismo; penaliza brinquedo fora do ar
export function parkRating(P) {
  const M = occ(P), R = walkable(P, M); let E = 0, kinds = new Set(), st = 0, deco = 0, bad = 0;
  P.items.forEach((it, i) => { const c = CAT[it.t]; if (c.kind === 'deco') deco++; else if (c.kind === 'stall') { if (status(P, i, M, R) === 'ok') st++; } else if (c.kind === 'flat' || c.kind === 'track') { if (status(P, i, M, R) === 'ok') { E += (it.rt || rate(it)).E; kinds.add(it.t); } else bad++; } });
  return Math.round(Math.max(0, Math.min(100, 10 + E * 3 + kinds.size * 3 + Math.min(10, st * 2) + Math.min(8, deco * .5) - bad * 6)));
}
// onde fica o terreno de cada parque no mapa (o portão de frente para a estrada)
export function sites(L) {
  const out = [{ id: 'main', ax: L.B.x[2] + 30, az: L.B.z[0], f: [1, 0] }];
  for (let i = 0; i < L.nC; i++) { const c = L.city(i), side = -c.sd, zc = c.zc + (i === 4 ? -430 : 60); let ext = side > 0 ? -1e9 : 1e9; for (let z = zc - 150; z <= zc + 150; z += 10) { const x = L.hx(z); ext = side > 0 ? Math.max(ext, x) : Math.min(ext, x); }
    out.push({ id: 'c' + i, ci: i, ax: ext + side * (L.T / 2 + 14), az: zc, f: [side, 0] }); }
  return out;
}
// de quadradinho do parque para o mundo: f = para dentro do parque, r = direita
export function toWorld(s, u, v) { const f = s.f, r = [f[1], -f[0]]; const x = (u + .5) * CS, z = (v + .5) * CS; return [s.ax + r[0] * x + f[0] * z, s.az + r[1] * x + f[1] * z]; }
export const rotY = s => Math.atan2(s.f[0], s.f[1]);
