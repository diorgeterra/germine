// js3d/brinquedos.js
import { THREE, KIT, kload, kmesh, KM, kmat, palco, ui, Lote, clear, Povo, CAMISA, emoji, texto, relva } from "./palco.js";

// js3d/trilho.js
var CEL = 4;
var SUB = [-1.5, -0.5, 0, 0.5, 1.5];
var DX = [1, 0, -1, 0];
var DZ = [0, 1, 0, -1];
var G = 9.8;
var PEC = { reta: { n: "Reta", e: "⬆️", c: 8 }, sobe: { n: "Subir", e: "↗️", c: 10 }, desce: { n: "Descer", e: "↘️", c: 10 }, esq: { n: "Curva esq.", e: "↰", c: 14 }, dir: { n: "Curva dir.", e: "↱", c: 14 }, esqG: { n: "Curva larga esq.", e: "⤺", c: 20 }, dirG: { n: "Curva larga dir.", e: "⤻", c: 20 }, loop: { n: "Looping", e: "➰", c: 60 }, para: { n: "Parafuso", e: "🌀", c: 55 }, est: { n: "Estação", e: "🚉", c: 12 } };
function anda(q, k) {
  const { x, z, d, h, s } = q, r = SUB[s + 2];
  if (k === "est" || k === "reta") return k === "est" && s ? null : { x: x + DX[d], z: z + DZ[d], d, h: h + r, s };
  if (k === "sobe" || k === "desce") {
    const n = s + (k === "sobe" ? 1 : -1);
    if (n > 2 || n < -2) return null;
    return { x: x + DX[d], z: z + DZ[d], d, h: h + (r + SUB[n + 2]) / 2, s: n };
  }
  if (/^(esq|dir)/.test(k)) {
    if (Math.abs(s) > 1) return null;
    const R = k.endsWith("G") ? 2.5 : 1.5, t = k[0] === "e" ? 3 : 1, nd = (d + t) % 4;
    return { x: x + DX[d] * R + DX[nd] * R, z: z + DZ[d] * R + DZ[nd] * R, d: nd, h: h + Math.sign(s) * (R > 2 ? 2 : 1), s };
  }
  if (k === "loop") {
    if (s) return null;
    const n = (d + 1) % 4;
    return { x: x + DX[d] * 2 + DX[n], z: z + DZ[d] * 2 + DZ[n], d, h, s };
  }
  if (k === "para") {
    if (s) return null;
    return { x: x + DX[d] * 4, z: z + DZ[d] * 4, d, h, s };
  }
  return null;
}
function pontos(q, k) {
  const o = [], { x, z, d, h, s } = q, n = anda(q, k), fx = DX[d], fz = DZ[d];
  if (!n) return o;
  const N2 = /esq|dir/.test(k) ? k.endsWith("G") ? 14 : 10 : k === "loop" ? 40 : k === "para" ? 34 : 5;
  for (let i = 1; i <= N2; i++) {
    const t = i / N2;
    if (/esq|dir/.test(k)) {
      const R = k.endsWith("G") ? 2.5 : 1.5, sg = k[0] === "e" ? 3 : 1, nd = (d + sg) % 4, a = t * Math.PI / 2, bk = Math.sin(t * Math.PI) * 0.62;
      o.push([x + fx * Math.sin(a) * R + DX[nd] * (1 - Math.cos(a)) * R, h + (n.h - h) * t, z + fz * Math.sin(a) * R + DZ[nd] * (1 - Math.cos(a)) * R, (DX[nd] * Math.cos(a) - fx * Math.sin(a)) * bk, 1, (DZ[nd] * Math.cos(a) - fz * Math.sin(a)) * bk]);
    } else if (k === "loop") {
      const a = t * Math.PI * 2, R = 1.75, l = (d + 1) % 4, e = t * t * (3 - 2 * t), f = 2 * t + Math.sin(a) * R;
      o.push([x + fx * f + DX[l] * e, h + (1 - Math.cos(a)) * R, z + fz * f + DZ[l] * e, -fx * Math.sin(a), Math.cos(a), -fz * Math.sin(a)]);
    } else if (k === "para") {
      const a = t * Math.PI * 2, R = 0.28, l = (d + 1) % 4;
      o.push([x + fx * t * 4 + DX[l] * Math.sin(a) * R, h + (1 - Math.cos(a)) * R, z + fz * t * 4 + DZ[l] * Math.sin(a) * R, -DX[l] * Math.sin(a), Math.cos(a), -DZ[l] * Math.sin(a)]);
    } else {
      const r0 = SUB[s + 2], r1 = SUB[n.s + 2];
      o.push([x + fx * t, h + r0 * t + (r1 - r0) * t * t / 2, z + fz * t, 0, 1, 0]);
    }
  }
  return o;
}
var NEST = 5;
function monta(co) {
  let q = { x: co.x, z: co.z, d: co.d, h: 0.45, s: 0 };
  const P = [[q.x, q.h, q.z, 0, 1, 0]], K = [0], S = [q], L = Array(NEST).fill("est").concat(co.p.map((a) => a[0]));
  for (let i = 0; i < L.length; i++) {
    const o = pontos(q, L[i]);
    for (const a of o) {
      P.push(a);
      K.push(i);
    }
    q = anda(q, L[i]);
    S.push(q);
  }
  return { P, K, L, S, fim: q };
}
function fechado(co) {
  const m = monta(co).fim;
  return co.p.length > 4 && m.x === co.x && m.z === co.z && m.d === co.d && Math.abs(m.h - 0.45) < 0.01 && m.s === 0;
}
function ocupa(q, k) {
  const o = [];
  for (const a of pontos(q, k)) o.push([Math.floor(a[0] - DX[q.d] * 0.01), Math.floor(a[2] - DZ[q.d] * 0.01), a[1]]);
  return o;
}
function mapa(co, upto) {
  const M = /* @__PURE__ */ new Map();
  let q = { x: co.x, z: co.z, d: co.d, h: 0.45, s: 0 };
  const L = Array(NEST).fill("est").concat(co.p.map((a) => a[0]));
  L.forEach((k, i) => {
    if (upto != null && i >= upto) return;
    for (const [x, z, h] of ocupa(q, k)) {
      const c = x + "," + z;
      (M.get(c) || M.set(c, []).get(c)).push([h, i]);
    }
    q = anda(q, k);
  });
  return M;
}
function cabe(q, k, M, blk, N2, i, mn = 0.35) {
  const n = anda(q, k);
  if (!n || n.h < mn || n.h > 16) return "alto";
  for (const [x, z, h] of ocupa(q, k)) {
    if (x < 1 || z < 1 || x >= N2 - 1 || z >= N2 - 1) return "fora";
    if (h < mn - 0.05) return "chão";
    const b = blk(x, z);
    if (b && h < b && h > -0.8) return "prédio";
    const m = M.get(x + "," + z);
    if (m) {
      for (const [y, j] of m) if (Math.abs(y - h) < 1.05 && (i == null || i - j > 1)) return "trilho";
    }
  }
  return "";
}
function completa(co, blk, N2) {
  const st = monta(co).fim, mn = st.h < 0.35 ? -5 : 0.35, M = mapa(co), goal = { x: co.x, z: co.z, d: co.d, h: 0.45 }, key = (q) => q.x + "|" + q.z + "|" + q.d + "|" + q.h.toFixed(2) + "|" + q.s, open = [], best = /* @__PURE__ */ new Map();
  const hf = (q) => {
    const ax = co.x - DX[co.d] * 2, az = co.z - DZ[co.d] * 2;
    return Math.abs(q.x - ax) + Math.abs(q.z - az) + Math.max(0, Math.abs(q.h - 0.45) - 1) * 0.75 + (q.d === co.d ? 0 : 2);
  };
  const push = (n) => {
    let i = open.length;
    open.push(n);
    while (i) {
      const p = i - 1 >> 1;
      if (open[p].f <= n.f) break;
      open[i] = open[p];
      i = p;
    }
    open[i] = n;
  }, pop = () => {
    const r = open[0], e = open.pop();
    if (open.length) {
      let i = 0;
      for (; ; ) {
        let c = i * 2 + 1;
        if (c >= open.length) break;
        if (c + 1 < open.length && open[c + 1].f < open[c].f) c++;
        if (open[c].f >= e.f) break;
        open[i] = open[c];
        i = c;
      }
      open[i] = e;
    }
    return r;
  };
  push({ q: st, g: 0, f: hf(st) * 1.6, p: null, k: null, n: 0 });
  let it = 0;
  const base = NEST + co.p.length;
  while (open.length && it++ < 42e3) {
    const c = pop(), q = c.q;
    if (q.x === goal.x && q.z === goal.z && q.d === goal.d && Math.abs(q.h - goal.h) < 0.01 && q.s === 0 && c.n) {
      const o = [];
      for (let e = c; e.p; e = e.p) o.unshift(e.k);
      let br = 0;
      return o.reverse().map((k) => {
        const f = br < 5 && k === "reta" ? (br++, 2) : mn < 0 && k === "sobe" ? 1 : 0;
        return [k, f];
      }).reverse();
    }
    const kk = key(q);
    if (best.has(kk) && best.get(kk) <= c.g) continue;
    best.set(kk, c.g);
    for (const k of ["reta", "desce", "sobe", "esq", "dir", "esqG", "dirG"]) {
      const n = anda(q, k);
      if (!n) continue;
      const at = n.x === goal.x && n.z === goal.z && n.d === goal.d && Math.abs(n.h - goal.h) < 0.01;
      if (cabe(q, k, M, blk, N2, base + c.n, mn)) {
        if (!at) continue;
        const oc = ocupa(q, k);
        if (oc.some(([x, z, h]) => {
          const m = M.get(x + "," + z);
          return m && m.some(([y, j]) => Math.abs(y - h) < 1.05 && j > 1 && base + c.n - j > 1);
        })) continue;
      }
      const g = c.g + (/G/.test(k) ? 4 : /esq|dir/.test(k) ? 2.6 : 1) + (n.s > 0 ? 0.6 : 0) + (Math.abs(n.s) === 2 ? 0.3 : 0);
      if (best.has(key(n)) && best.get(key(n)) <= g) continue;
      push({ q: n, g, f: g + hf(n) * 1.6, p: c, k, n: c.n + 1 });
    }
  }
  return null;
}
function curva(co) {
  const { P, K } = monta(co), O = [];
  const ch = (i) => {
    const j = i - NEST;
    return j >= 0 && co.p[j] && co.p[j][1] === 1;
  }, br = (i) => {
    const j = i - NEST;
    return j >= 0 && co.p[j] && co.p[j][1] === 2;
  };
  let acc = 0, len = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * CEL;
    while (acc < L) {
      const t = acc / L;
      O.push({ x: (a[0] + (b[0] - a[0]) * t) * CEL, y: (a[1] + (b[1] - a[1]) * t) * CEL, z: (a[2] + (b[2] - a[2]) * t) * CEL, u: [a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t, a[5] + (b[5] - a[5]) * t], k: K[i + 1], c: ch(K[i + 1]) ? 1 : 0, b: br(K[i + 1]) ? 1 : 0, e: K[i + 1] < NEST ? 1 : 0 });
      acc += 0.5;
    }
    acc -= L;
    len += L;
  }
  return { O, len };
}
function suave(O, ring) {
  const n = O.length, g = (i, k) => O[ring ? (i + n) % n : Math.max(0, Math.min(n - 1, i))][k];
  for (let r = 0; r < 3; r++) {
    const Y = O.map((o, i) => o.e && !(ring && (i < 3 || false)) ? o.y : (g(i - 2, "y") + g(i - 1, "y") * 2 + o.y * 3 + g(i + 1, "y") * 2 + g(i + 2, "y")) / 9), X = O.map((o, i) => (g(i - 1, "x") + o.x * 2 + g(i + 1, "x")) / 4), Z = O.map((o, i) => (g(i - 1, "z") + o.z * 2 + g(i + 1, "z")) / 4);
    O.forEach((o, i) => {
      o.y = Y[i];
      if (i && i < n - 1 || ring) {
        o.x = X[i];
        o.z = Z[i];
      }
    });
  }
  O.forEach((o, i) => {
    const a = O[ring ? (i - 1 + n) % n : Math.max(0, i - 1)], b = O[ring ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z, l = Math.hypot(tx, ty, tz) || 1;
    tx /= l;
    ty /= l;
    tz /= l;
    o.t = [tx, ty, tz];
    let [ux, uy, uz] = o.u;
    const dp = ux * tx + uy * ty + uz * tz;
    ux -= dp * tx;
    uy -= dp * ty;
    uz -= dp * tz;
    l = Math.hypot(ux, uy, uz) || 1;
    o.u = [ux / l, uy / l, uz / l];
  });
  return O;
}
function testa(co) {
  const { O } = curva(co);
  suave(O, true);
  const n = O.length, V = new Float32Array(n), ds = 0.5;
  let v = 5, fail = null, mxV = 0, gMax = 1, gMin = 1, lat = 0, air = 0, drops = 0, big = 0, top = O[0].y, inv = 0, was = false, T = 0;
  for (let i = 0; i < n; i++) {
    const o = O[i], p = O[(i + 1) % n], w = O[(i + 2) % n];
    if (o.e) v = i < n * 0.5 ? Math.max(v, 5) : v;
    let v2 = v * v - 2 * G * (p.y - o.y) - v2f(v) * ds;
    if (o.c) {
      v2 = Math.max(v2, 24);
    }
    if (o.b) v2 = Math.min(v2, Math.max(36, v2 - 2 * 9 * ds));
    if (o.e) v2 = Math.max(v2, 25);
    if (v2 < 1.4) {
      fail = { i, k: o.k - NEST, x: o.x, y: o.y, z: o.z };
      break;
    }
    v = Math.sqrt(v2);
    V[i] = v;
    T += ds / v;
    mxV = Math.max(mxV, v);
    const cx = (w.t[0] - o.t[0]) / (2 * ds), cy = (w.t[1] - o.t[1]) / (2 * ds), cz = (w.t[2] - o.t[2]) / (2 * ds), kg = 0.4 / G, ax = cx * v2 * kg, ay = cy * v2 * kg + 1, az = cz * v2 * kg, gu = ax * o.u[0] + ay * o.u[1] + az * o.u[2], sx = o.t[1] * o.u[2] - o.t[2] * o.u[1], sy = o.t[2] * o.u[0] - o.t[0] * o.u[2], sz = o.t[0] * o.u[1] - o.t[1] * o.u[0];
    o.g = gu;
    gMax = Math.max(gMax, gu);
    gMin = Math.min(gMin, gu);
    lat = Math.max(lat, Math.abs(ax * sx + ay * sy + az * sz));
    if (gu < 0.25) air += ds / v;
    if (p.y > o.y) {
      if (top - o.y > 4) {
        drops++;
        big = Math.max(big, top - o.y);
      }
      top = p.y;
    }
    const iv = o.u[1] < -0.5;
    if (iv && !was) inv++;
    was = iv;
  }
  if (top - O[n - 1].y > 4) {
    drops++;
    big = Math.max(big, top - O[n - 1].y);
  }
  const r = { O, V, n, fail, mxV: mxV * 3.6, gMax, gMin, lat, air, drops, big, inv, T, len: n * ds };
  if (!fail) {
    r.ex = Math.max(0.5, Math.min(10, 0.9 + r.mxV / 34 + big / 11 + drops * 0.32 + inv * 0.7 + Math.min(2, air * 0.45) + Math.min(1.6, r.len / 420) - Math.max(0, gMax - 5.5) * 0.6 - Math.max(0, lat - 2.8) * 0.7));
    r.int = Math.min(15, 0.6 + r.mxV / 26 + Math.max(0, gMax - 1.5) * 0.95 + lat * 0.75 + inv * 0.55 + Math.max(0, -gMin) * 0.8);
    r.nau = Math.min(12, 0.4 + inv * 0.6 + lat * 0.7 + r.T / 45 + Math.max(0, gMax - 3) * 0.4);
    r.perigo = gMax > 7.5 || lat > 4.6 || gMin < -2.6;
  }
  return r;
}
function v2f(v) {
  return 0.3 + v * v * 24e-4;
}
var PRONTAS = { mansa: { n: "Minhoquinha", d: "Baixinha, para crianças", p: "sobe:1 reta:1 reta:1 reta:1 desce:1 esqG desce sobe reta esqG reta desce sobe sobe desce reta desce sobe reta" }, classica: { n: "Trem da Serra", d: "Clássica, com várias descidas", p: "sobe:1 reta:1 reta:1 reta:1 reta:1 reta:1 reta:1 reta:1 reta:1 reta:1 desce:1 reta esqG desce desce reta sobe sobe sobe reta desce desce sobe reta esqG reta sobe desce desce sobe reta" }, radical: { n: "Dragão do Vale", d: "Alta e rápida, com looping e parafuso", p: "sobe:1 sobe:1 reta:1 reta:1 reta:1 reta:1 desce:1 desce:1 esqG desce desce reta sobe sobe reta loop reta reta reta reta reta reta para reta esqG reta reta reta" } };
var lerPronta = (s) => s.split(" ").map((a) => {
  const [k, c] = a.split(":");
  return [k, +c || 0];
});

// js3d/brinquedos.js
import * as VS from "./visitantes.js";
import { NOVAS, monta as montaA, terreno, caminhos, tinge, PISO, CORES, D4 } from "./atracoes.js";
var N = 48;
var OFF = -N / 2 * CEL;
var C4 = CEL;
var wx = (c) => c * C4 + OFF;
var ck = (x, z) => x + "," + z;
var BR = { carr: { n: "Carrossel", e: "🎠", c: 180, w: 3, d: 4, h: 3, cap: 12, t: 14, pr: 2, ex: 3, sh: 2 }, xic: { n: "Xícaras malucas", e: "☕", c: 240, w: 3, d: 4, h: 2, cap: 12, t: 13, pr: 2, ex: 4, sh: 2 }, roda: { n: "Roda-gigante", e: "🎡", c: 420, w: 5, d: 3, h: 6.4, cap: 24, t: 26, pr: 3, ex: 5, sh: 2 }, barco: { n: "Barco viking", e: "🏴‍☠️", c: 380, w: 4, d: 4, h: 4, cap: 15, t: 15, pr: 3, ex: 5.5, sh: 3 }, bate: { n: "Bate-bate", e: "🚗", c: 460, w: 5, d: 5, h: 2, cap: 10, t: 22, pr: 3, ex: 6, sh: 1.6 }, torre: { n: "Torre de queda", e: "🗼", c: 620, w: 2, d: 4, h: 7.2, cap: 12, t: 15, pr: 4, ex: 7, sh: 2.6 }, cast: { n: "Castelo assombrado", e: "👻", c: 520, w: 3, d: 4, h: 4, cap: 12, t: 18, pr: 3, ex: 6, sh: 2 }, ...NOVAS };
var LJ = { pip: { n: "Pipoca", e: "🍿", c: 60, pr: 1, q: "fome" }, ham: { n: "Hambúrguer", e: "🍔", c: 90, pr: 2, q: "fome" }, sor: { n: "Sorvete", e: "🍦", c: 70, pr: 1, q: "fome" }, lim: { n: "Limonada", e: "🥤", c: 60, pr: 1, q: "sede" }, bal: { n: "Balões", e: "🎈", c: 60, pr: 2, q: "lem" }, lem: { n: "Lembranças", e: "🧸", c: 110, pr: 4, q: "lem" }, ban: { n: "Banheiro", e: "🚻", c: 80, pr: 0, q: "xixi" }, info: { n: "Informações", e: "ℹ️", c: 50, pr: 0, q: "mapa" } };
var DC = { arv0: ["Árvore", "🌳", 8, 1.1], maca: ["Macieira", "🍎", 10, 1], pinho: ["Pinheiro", "🌲", 8, 1], fu_palmeira: ["Palmeira", "🌴", 12, 1], arbf: ["Arbusto florido", "🌺", 5, 1], flor1: ["Flores", "🌷", 4, 1.6], en_banco: ["Banco", "🪑", 10, 0.8], en_lampiao: ["Lampião", "🏮", 14, 0.9], en_fonte: ["Fonte", "⛲", 60, 0.9], en_estatua: ["Estátua", "🐓", 80, 0.8] };
var novo = () => ({ v: 1, ent: 2, pa: Object.fromEntries([...Array(9)].flatMap((_, i) => [[ck(23, 46 - i), 1], [ck(24, 46 - i), 1]])), it: [], co: [], seq: 1, est: 0, vis: 0, tot: 0, mec: 0, lim: 0, ani: 0, gua: 0 });
function nota(K) {
  let a = 0;
  for (const i of K.it) if (BR[i.k] && !i.q) a += BR[i.k].ex;
  for (const c of K.co) if (c.ok) a += c.ex * 1.6;
  const lj = K.it.filter((i) => LJ[i.k]).length, dc = K.it.filter((i) => DC[i.k]).length, v = Math.min(150, a ? 6 + a * 3.1 + Math.min(20, lj * 3) + Math.min(24, dc * 0.8) : 4), pr = Math.max(0.25, 1.15 - (K.ent || 0) * 0.05);
  return { vis: Math.round(v * pr), est: Math.round(v * pr * (1.1 + (K.ent || 0) * 0.28 + Math.min(1.2, lj * 0.16)) - K.it.length * 0.6 - K.co.length * 5 - (K.mec + K.lim + (K.ani || 0) + (K.gua || 0)) * 4) };
}
async function abre(H) {
  let sub = null;
  const K = H.st;
  N = K.N || 48;
  OFF = -N / 2 * C4;
  const U = ui({ t: "🎡 " + (K.n || "Meu parque"), close: () => fecha(), panClose: () => {
    SEL = null;
  } });
  U.msg("🎡 Montando o parque…");
  await Promise.all(["kit", "kit_parque", "kit_extra"].map(kload));
  U.msg("");
  let TOOL = null, GH = null, SEL = null, CO = null, RIDE = null, dirty = 1, live = true, secM = 0;
  const opt = { d: 130, min: 34, max: 330 + (N - 48) * 5, lim: N * 2 + 4, fog: 380 + (N - 48) * 6, sky: "#a9d8f2", tap: (g, e, rc) => tap(g, e, rc), paint: (a, g) => paint(a, g), drag: (dx, dy) => {
    LK.y -= dx * 6e-3;
    LK.p = Math.max(-1.1, Math.min(1.1, LK.p - dy * 5e-3));
  } };
  const LK = { y: 0, p: 0 };
  const P = palco(U.view, opt), S = P.scene;
  P.C.tz = P.C.z = -OFF - 44;
  const G2 = new THREE.Group(), GA = new THREE.Group(), GC = new THREE.Group(), GB = new THREE.Group(), GP = new THREE.Group();
  S.add(G2, GA, GC, GB, GP);
  const povo = new Povo(S, 180), OCC = /* @__PURE__ */ new Map(), RUN = {}, AG = [], blk = (x, z) => {
    const o = OCC.get(ck(x, z));
    return o ? o.h : 0;
  };
  const TX = /* @__PURE__ */ new Map();
  {
    const L = new Lote();
    for (let i = 0; i <= N; i += 1.5) for (const v of [0, 1, 2, 3]) {
      const a = wx(i) + 3;
      if (v === 1 && Math.abs(a) < 11 || a > -OFF - 2) continue;
      L.put("cerca", v < 2 ? a : v === 2 ? OFF : -OFF, 0, v < 2 ? v ? -OFF : OFF : a, v < 2 ? 0 : Math.PI / 2, 1);
    }
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.28, d = -OFF * 1.42 + 16 + Math.random() * 150;
      L.put(["arv0", "arv1", "pinho"][i % 3], Math.cos(a) * d, 0, Math.sin(a) * d, a * 9, 1 + Math.random() * 0.7);
    }
    L.put("pq_portal", 0, 0, -OFF - 1, 0, 1);
    L.into(S);
    const t = texto(K.n || "Parque do " + H.nome, "#8a4ac0");
    t.position.set(0, 21, -OFF);
    t.scale.set(26, 5.7, 1);
    S.add(t);
  }
  const TE = terreno(S, K, { ck, N, OFF, preso: (x, z) => {
    const k = ck(x, z), o = OCC.get(k);
    return !!(K.pa[k] && K.pa[k] !== 3 && !K.ag[k] || K.pi && K.pi[k] || o && (o.c || !DC[o.i.k]));
  } }), BRU = { m: "sobe", r: 1 };
  let VD = false, PIN = null, TR1 = 1;
  const CM = caminhos(S, K, { ck, wx, alt: (x, z) => TE.alt(x, z), agua: (k) => !!K.ag[k] }), celas = (o) => o.p ? estC(o) : foot(o.k, o.x, o.z, o.r).o, ladoDe = (o, k) => {
    if (!k) return -1;
    const [x, z] = k.split(",").map(Number), S0 = new Set(celas(o).map(([a, b]) => ck(a, b)));
    return D4.findIndex(([a, b]) => S0.has(ck(x + a, z + b)));
  }, donos = () => [...K.it.filter((i) => BR[i.k]), ...K.co], portas = () => donos().filter((o) => o.en || o.sa).map((o) => ({ en: o.en, sa: o.sa, lado: ladoDe(o, o.en), ladoS: ladoDe(o, o.sa) }));
  const foot = (k, x, z, r) => {
    const b = BR[k], w = b ? r % 2 ? b.d : b.w : 1, d = b ? r % 2 ? b.w : b.d : 1, o = [];
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) o.push([x + i, z + j]);
    return { o, cx: wx(x) + w * 2, cz: wx(z) + d * 2, w, d };
  };
  function refaz() {
    OCC.clear();
    for (const i of K.it) for (const [a, b] of foot(i.k, i.x, i.z, i.r).o) OCC.set(ck(a, b), { h: (BR[i.k] || {}).h || (LJ[i.k] ? 2.4 : 2), i });
    for (const c2 of K.co) {
      let q2 = { x: c2.x, z: c2.z, d: c2.d };
      for (let i = 0; i < NEST; i++) {
        const x = Math.floor(q2.x + DX[q2.d] * 0.5), z = Math.floor(q2.z + DZ[q2.d] * 0.5);
        OCC.set(ck(x, z), { h: 0, c: c2 });
        q2.x += DX[q2.d];
        q2.z += DZ[q2.d];
      }
    }
    TE.refaz();
    clear(G2);
    clear(GA);
    for (const k in RUN) if (!K.it.some((i) => i.id === +k)) delete RUN[k];
    const L = new Lote(), pc = Object.keys(K.pa).filter((k) => K.pa[k] !== 3 && !K.ag[k]);
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 0.16, 4), new THREE.MeshLambertMaterial({ color: "#ffffff" }), pc.length || 1), o = new THREE.Object3D(), c = new THREE.Color();
    pc.forEach((k, i) => {
      const [x, z] = k.split(",").map(Number);
      o.position.set(wx(x) + 2, 0.05, wx(z) + 2);
      o.updateMatrix();
      pm.setMatrixAt(i, o.matrix);
      pm.setColorAt(i, c.set(K.pa[k] === 2 ? (x + z) % 2 ? "#8fb8dc" : "#7fa9d0" : (x + z) % 2 ? "#e2c9a0" : "#d6ba8e"));
    });
    pm.count = pc.length;
    pm.receiveShadow = true;
    G2.add(pm);
    for (const i of K.it) {
      const f = foot(i.k, i.x, i.z, i.r), ry = -i.r * Math.PI / 2;
      if (BR[i.k]) mont(i, f, ry);
      else if (LJ[i.k]) L.put("pq_" + i.k, f.cx, 0.1, f.cz, ry, 1);
      else L.put(i.k, f.cx, 0.05 + TE.alt(f.cx, f.cz), f.cz, i.r * 1.57 + i.id % 7 * 0.3 * (/arv|pin|maca|flor|arb/.test(i.k) ? 1 : 0), DC[i.k][3]);
    }
    L.into(G2);
    DM.clear();
    CM.desenha(portas());
    dirty = 0;
    const q = nota(K);
    K.est = q.est;
    K.vis = q.vis;
    H.save();
  }
  function mont(i, f, ry) {
    const b = BR[i.k], g = new THREE.Group();
    g.position.set(f.cx, 0.05, f.cz);
    g.rotation.y = ry;
    const m = new THREE.Group();
    m.position.z = -b.sh;
    g.add(m);
    GA.add(g);
    const old = RUN[i.id], R = RUN[i.id] = Object.assign(old || { q: [], on: [], st: 0, t: 0, a: 0, v: 0 }, { g, m, i, b });
    const add = (n, y = 0) => {
      const q = kmesh(n);
      q.position.y = y;
      m.add(q);
      return q;
    };
    if (NOVAS[i.k]) {
      const c = Math.cos(ry), s = Math.sin(ry);
      R.at = montaA(i.k, m, { pico() {
        const q = TE.pico(i.x + 1, i.z + 1, 16);
        if (!q) return null;
        const dx = wx(q[0]) + 2 - f.cx, dz = wx(q[1]) + 2 - f.cz;
        return { x: dx * c - dz * s, y: q[2], z: dx * s + dz * c + b.sh };
      } });
      R.at.gente(R.on.length);
      if (i.k === "tele" && !TE.pico(i.x + 1, i.z + 1, 16)) i.sm = 1;
      else delete i.sm;
    }
    if (i.k === "carr") {
      add("pq_carr_b");
      R.r = add("pq_carr_t");
    }
    if (i.k === "xic") {
      add("pq_xic_b");
      R.r = add("pq_xic_t");
    }
    if (i.k === "roda") {
      add("pq_roda_b");
      R.r = add("pq_roda_r", 12.6);
      R.cb = [];
      for (let j = 0; j < 12; j++) {
        const c = new THREE.Mesh(tint("pq_cabine", CAMISA[j % 6]), KM);
        c.castShadow = true;
        m.add(c);
        R.cb.push(c);
      }
    }
    if (i.k === "barco") {
      add("pq_barco_b");
      R.r = add("pq_barco_s", 11);
    }
    if (i.k === "torre") {
      add("pq_torre_b");
      R.r = add("pq_torre_c", 1);
    }
    if (i.k === "cast") add("pq_castelo");
    if (i.k === "bate") {
      add("pq_pista");
      R.cars = R.cars || [...Array(8)].map((_, j) => ({ x: -7 + j % 4 * 4.6, z: j < 4 ? -3.4 : 3.4, a: j * 1.3, v: 0, tx: 0, tz: 0, bx: 0, bz: 0 }));
      R.cars.forEach((c, j) => {
        c.m = new THREE.Group();
        const a = new THREE.Mesh(tint("pq_bate", CAMISA[j % CAMISA.length]), KM), d = kmesh("pq_bon");
        a.castShadow = true;
        c.m.add(a, d);
        c.d = d;
        m.add(c.m);
      });
    }
    if (i.cor) tinge(m, i.cor);
    if (i.off && !i.q) {
      const s = emoji("⏸️", 5);
      s.position.y = b.h * 4 + 3;
      g.add(s);
    }
    if (i.q) {
      const s = emoji("🔧", 5);
      s.position.y = b.h * 4 + 3;
      g.add(s);
    }
  }
  const TT = {};
  function tint(n, col) {
    const k = n + col;
    if (TT[k]) return TT[k];
    const g = KIT[n].clone(), c = g.attributes.color.array, m = g.attributes.aM.array, t = new THREE.Color(col);
    for (let i = 0; i < m.length; i++) if (m[i] > 200) {
      const l = Math.min(1.2, (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2]) / 2.6);
      c[i * 3] = t.r * l;
      c[i * 3 + 1] = t.g * l;
      c[i * 3 + 2] = t.b * l;
    }
    g.userData.kit = 1;
    return TT[k] = g;
  }
  const CR = {};
  function trilho(c, sel) {
    if (CR[c.id]) {
      GC.remove(CR[c.id].g);
      clear(CR[c.id].g);
    }
    const g = new THREE.Group();
    g.position.set(OFF, 0, OFF);
    GC.add(g);
    const ok = fechado(c), { O } = curva(c);
    suave(O, ok);
    const n = O.length, pos = [], idx = [], wood = c.st === "mad", mk = (off, dn, r) => {
      const b = pos.length / 3;
      for (let i = 0; i < n + (ok ? 1 : 0); i++) {
        const o = O[i % n], [ux, uy, uz] = o.u, [tx, ty, tz] = o.t, sx = ty * uz - tz * uy, sy = tz * ux - tx * uz, sz = tx * uy - ty * ux;
        for (const [p, q2] of [[-r, -r], [r, -r], [r, r], [-r, r]]) pos.push(o.x + sx * (off + p) + ux * (dn + q2), o.y + sy * (off + p) + uy * (dn + q2), o.z + sz * (off + p) + uz * (dn + q2));
        if (i) for (let q2 = 0; q2 < 4; q2++) {
          const a = b + (i - 1) * 4 + q2, d = b + (i - 1) * 4 + (q2 + 1) % 4;
          idx.push(a, d, a + 4, d, d + 4, a + 4);
        }
      }
    };
    mk(-0.7, 0, 0.13);
    mk(0.7, 0, 0.13);
    if (!wood) mk(0, -0.55, 0.24);
    const ge = new THREE.BufferGeometry();
    ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    ge.setIndex(idx);
    ge.computeVertexNormals();
    const rail = new THREE.Mesh(ge, new THREE.MeshLambertMaterial({ color: sel ? "#ffd34a" : c.c1 || "#e0402f", side: THREE.DoubleSide }));
    rail.castShadow = true;
    g.add(rail);
    const st = 3, nt = Math.ceil(n / st), tm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: "#ffffff" }), nt), M = new THREE.Matrix4(), v = (x, y, z) => new THREE.Vector3(x, y, z), cc = new THREE.Color();
    for (let j = 0; j < nt; j++) {
      const o = O[j * st], [ux, uy, uz] = o.u, [tx, ty, tz] = o.t, U0 = v(ux, uy, uz), T0 = v(tx, ty, tz), S0 = v().crossVectors(T0, U0);
      M.makeBasis(S0.multiplyScalar(wood ? 2.5 : 1.7), U0.clone().multiplyScalar(0.14), T0.multiplyScalar(0.34));
      M.setPosition(o.x - ux * 0.22, o.y - uy * 0.22, o.z - uz * 0.22);
      tm.setMatrixAt(j, M);
      tm.setColorAt(j, cc.set(o.b ? "#3a7ad0" : o.c ? "#3a3f46" : wood ? "#a8713f" : c.c2 || "#e8eef4"));
    }
    tm.castShadow = true;
    g.add(tm);
    const sp2 = [];
    const alt = /* @__PURE__ */ new Map();
    O.forEach((o, i) => {
      const k = Math.round(o.x / 2) + "," + Math.round(o.z / 2);
      (alt.get(k) || alt.set(k, []).get(k)).push(o.y);
    });
    for (let i = 0; i < n; i += wood ? 6 : 12) {
      const o = O[i];
      const gy = TE.alt(o.x + OFF, o.z + OFF);
      if (o.u[1] < 0.5 || o.y < gy + 1.4 || o.e) continue;
      const k = Math.round(o.x / 2) + "," + Math.round(o.z / 2);
      if (alt.get(k).some((y) => y < o.y - 3)) continue;
      const sx = o.t[2], sz = -o.t[0], l = Math.hypot(sx, sz) || 1;
      if (wood) {
        for (const q2 of [-1, 1]) sp2.push([o.x + sx / l * q2 * 1.1, o.y - 0.3, o.z + sz / l * q2 * 1.1, 0.2, o.x + sx / l * q2 * (1.1 + o.y * 0.07), gy, o.z + sz / l * q2 * (1.1 + o.y * 0.07)]);
        for (let y = gy + 2; y < o.y - 1; y += 3) sp2.push([o.x + sx / l * 1.2, y + 2.6, o.z + sz / l * 1.2, 0.13, o.x - sx / l * 1.3, y, o.z - sz / l * 1.3]);
      } else {
        sp2.push([o.x, o.y - 0.7, o.z, 0.26, o.x, gy, o.z]);
        if (o.y > gy + 12) for (const q2 of [-1, 1]) sp2.push([o.x, o.y * 0.62, o.z, 0.18, o.x + sx / l * q2 * o.y * 0.2, gy, o.z + sz / l * q2 * o.y * 0.2]);
      }
    }
    const sm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshLambertMaterial({ color: wood ? "#b07a45" : c.c2 || "#e8eef4" }), sp2.length || 1), qt = new THREE.Quaternion(), Y = v(0, 1, 0);
    sp2.forEach((s, j) => {
      const a = v(s[0], s[1], s[2]), b = v(s[4], s[5], s[6]), d = a.clone().sub(b), L2 = d.length();
      qt.setFromUnitVectors(Y, d.normalize());
      M.compose(a.add(b).multiplyScalar(0.5), qt, v(s[3], L2, s[3]));
      sm.setMatrixAt(j, M);
    });
    sm.count = sp2.length;
    sm.castShadow = true;
    g.add(sm);
    {
      let was = null;
      const pe = new THREE.TorusGeometry(2.5, 0.55, 6, 12, Math.PI), pm = new THREE.MeshLambertMaterial({ color: "#8f8478", flatShading: true });
      for (let i = 0; i < n; i += 2) {
        const o = O[i], d = o.y + 1.2 < TE.alt(o.x + OFF, o.z + OFF);
        if (was !== null && d !== was && !o.e) {
          const a = new THREE.Mesh(pe, pm);
          a.position.set(o.x, o.y - 0.4, o.z);
          a.rotation.y = Math.atan2(o.t[0], o.t[2]);
          a.castShadow = true;
          g.add(a);
        }
        was = d;
      }
    }
    let q = { x: c.x, z: c.z };
    const L = new Lote();
    for (let i = 0; i < NEST; i++) {
      L.put("pq_est", (q.x + DX[c.d] * 0.5) * C4, 0, (q.z + DZ[c.d] * 0.5) * C4, -c.d * Math.PI / 2, 1);
      q.x += DX[c.d];
      q.z += DZ[c.d];
    }
    L.into(g);
    const old = CR[c.id] || {};
    const R = CR[c.id] = { g, O, c, ok, s: 0, v: 0, st: 0, t: 0, q: old.q || [], on: old.on || [], car: [] };
    if (ok) {
      const T = testa(c);
      R.T = T;
      R.V = T.V;
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(tint(i ? "pq_vag1" : "pq_vag0", c.c3 || "#2f7fc8"), KM);
        m.castShadow = true;
        m.matrixAutoUpdate = false;
        g.add(m);
        R.car.push(m);
      }
      R.s = NEST * C4 / 0.5 - 4;
      poe(R);
    }
    if (sel) seta(c);
    return R;
  }
  function quadro(R, s) {
    const n = R.O.length, i = (s % n + n) % n, a = R.O[i | 0], b = R.O[((i | 0) + 1) % n], f = i % 1, l = (p, q) => p + (q - p) * f;
    return { x: l(a.x, b.x), y: l(a.y, b.y), z: l(a.z, b.z), t: a.t.map((v, j) => l(v, b.t[j])), u: a.u.map((v, j) => l(v, b.u[j])) };
  }
  function poe(R) {
    const M = new THREE.Matrix4();
    R.car.forEach((m, i) => {
      const q = quadro(R, R.s - i * 6.4), T = new THREE.Vector3(...q.t).normalize(), Up = new THREE.Vector3(...q.u).normalize(), Z = new THREE.Vector3().crossVectors(T, Up);
      M.makeBasis(T, Up, Z);
      M.setPosition(q.x + Up.x * 0.1, q.y + Up.y * 0.1, q.z + Up.z * 0.1);
      m.matrix.copy(M);
      m.matrixWorldNeedsUpdate = true;
    });
  }
  const SETA = new THREE.Group();
  {
    const m = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.4, 4).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#4aff6a" }));
    m.position.x = 2.6;
    SETA.add(m);
    S.add(SETA);
    SETA.visible = false;
  }
  function seta(c) {
    const q = monta(c).fim;
    SETA.position.set(wx(q.x), q.h * C4 + 0.4, wx(q.z));
    SETA.rotation.set(0, -q.d * Math.PI / 2, 0);
    SETA.visible = !fechado(c);
    P.C.tx = wx(q.x);
    P.C.tz = wx(q.z);
  }
  const blkC = (c) => (x, z) => {
    const o = OCC.get(ck(x, z));
    return o && o.c !== c ? o.h || 1.3 : 0;
  };
  function outros(c, M) {
    for (const o of K.co) if (o !== c) for (const [k, v] of mapa(o)) (M.get(k) || M.set(k, []).get(k)).push(...v.map(([h]) => [h, -99]));
    return M;
  }
  function peca(k) {
    const c = CO, q = monta(c).fim;
    if (fechado(c)) return U.msg("O circuito já está fechado. Teste ou desfaça um trecho.", 2500);
    const w = cabe(q, k, outros(c, mapa(c)), blkC(c), N, NEST + c.p.length, -5);
    if (w) {
      H.sfx("bad");
      return U.msg({ alto: "Alto ou baixo demais aqui.", fora: "Fim do terreno.", "chão": "Muito perto do chão.", "prédio": "Tem uma construção no caminho.", trilho: "Bate em outro trilho." }[w], 2200);
    }
    const v = PEC[k].c;
    if (!H.pay(v, "Parque")) return U.msg("Falta dinheiro para este trecho.", 2200);
    c.p.push([k, c.chain && k !== "loop" && k !== "para" ? 1 : 0]);
    c.ok = false;
    H.sfx("click");
    trilho(c, true);
    constr();
    if (fechado(c)) {
      U.msg("🎉 Circuito fechado! Agora toque em Testar.", 4e3);
      H.sfx("good");
    }
  }
  function constr() {
    const c = CO, f = fechado(c), q = monta(c).fim, vd = q.h < 0.4 || q.h * 4 < TE.alt(wx(q.x), wx(q.z));
    if (vd !== VD) TE.vidro(VD = vd);
    const sum = c.p.reduce((a, p) => a + PEC[p[0]].c, 0);
    U.bar.className = "pal-bar pal-b2";
    U.bar.innerHTML = `<div class="pr"><button data-c="esqG">⤺<small>larga</small></button><button data-c="esq">↰<small>curva</small></button><button data-c="desce">↘️<small>descer</small></button><button data-c="reta">⬆️<small>reta</small></button><button data-c="sobe">↗️<small>subir</small></button><button data-c="dir">↱<small>curva</small></button><button data-c="dirG">⤻<small>larga</small></button></div><div class="pr"><button data-c="loop">➰<small>looping</small></button><button data-c="para">🌀<small>parafuso</small></button><button data-x="chain" class="${c.chain ? "on" : ""}">⛓️<small>puxar</small></button><button data-x="freio">🛑<small>freio</small></button><button data-x="undo">↩️<small>desfazer</small></button><button data-x="auto" class="go">🏁<small>fechar</small></button><button data-x="teste" class="go">▶️<small>testar</small></button></div>`;
    U.sub(`${c.n} · altura ${Math.round(q.h * 4)} m · ${c.p.length} trechos · 💰${sum}${f ? " · fechado ✅" : ""}`);
    U.side.innerHTML = '<button data-x="giraC">🔄</button><button data-x="fimC">✅</button>';
  }
  function testar(c) {
    if (!fechado(c)) return U.msg("Feche o circuito primeiro: toque em 🏁 para completar sozinho.", 3500);
    const T = testa(c);
    if (T.fail) {
      P.C.tx = T.fail.x + OFF;
      P.C.tz = T.fail.z + OFF;
      c.ok = false;
      H.sfx("bad");
      const m = emoji("❌", 7);
      m.position.set(T.fail.x + OFF, T.fail.y + 6, T.fail.z + OFF);
      S.add(m);
      setTimeout(() => S.remove(m), 6e3);
      return U.msg("O trem parou neste ponto: faltou velocidade. Use ⛓️ corrente na subida, ou deixe a primeira descida mais alta.", 7e3);
    }
    c.ex = +T.ex.toFixed(1);
    c.int = +T.int.toFixed(1);
    c.nau = +T.nau.toFixed(1);
    c.vm = Math.round(T.mxV);
    c.len = Math.round(T.len);
    c.inv = T.inv;
    c.big = Math.round(T.big);
    c.dur = T.T;
    c.per = T.perigo;
    c.ok = !T.perigo;
    H.sfx(c.ok ? "title" : "bad");
    H.xp(c.ok && !c.xp ? 40 : 0);
    c.xp = 1;
    const R = trilho(c, false);
    SETA.visible = false;
    CO = null;
    TOOL = null;
    barra();
    passeio(R, true);
    setTimeout(() => cartao(c), 400);
    dirty = 1;
  }
  const bars = (v, m, c) => `<i class="nb"><i style="width:${Math.min(100, v / m * 100)}%;background:${c}"></i></i>`;
  function cartao(c) {
    const adj = (v) => v < 3 ? "baixa" : v < 6 ? "média" : v < 8 ? "alta" : "muito alta";
    U.panel(`<h3>🎢 ${H.esc(c.n)}</h3>${c.per ? '<p class="pw">⚠️ As forças estão perigosas: ninguém pode entrar. Use curvas largas ⤺ depois das descidas, ou freios 🛑.</p>' : ""}${c.ex ? `<div class="nt"><span>Emoção</span>${bars(c.ex, 10, "#3d9a4a")}<b>${c.ex} (${adj(c.ex)})</b><span>Intensidade</span>${bars(c.int, 12, "#f2a03a")}<b>${c.int} (${adj(c.int)})</b><span>Enjoo</span>${bars(c.nau, 10, "#8a4ac0")}<b>${c.nau} (${adj(c.nau)})</b></div><p>🚄 ${c.vm} km/h · 📏 ${c.len} m · ⬇️ maior queda ${c.big} m · 🔃 ${c.inv} inversões</p>` : "<p>Ainda não testada.</p>"}<div class="pln"><span>Ingresso</span><button data-x="pr|co|${c.id}|-1">−</button><b>💰${c.pr}</b><button data-x="pr|co|${c.id}|1">+</button></div><div class="cs">${["#e0402f", "#2f7fc8", "#ffd34a", "#3d9a4a", "#8a4ac0", "#2a2d31"].map((q) => `<button style="background:${q}" data-x="cor|${c.id}|${q}" aria-label="Cor do trilho"></button>`).join("")}</div>${extras("co", c)}<div class="pb"><button data-x="anda|co|${c.id}" ${c.ok ? "" : "disabled"}>🎢 Andar agora</button><button data-x="edita|${c.id}">🛠️ Editar trilho</button><button data-x="vende|co|${c.id}" class="r">🗑️ Demolir</button></div>`);
  }
  function solta(R) {
    if (R) for (const a of R.q) a.des2 = 2;
  }
  function marcaP() {
    clear(GB);
    if (!PIN) return;
    const S0 = new Set(celas(PIN.o).map(([x, z]) => ck(x, z))), L = /* @__PURE__ */ new Set();
    for (const [x, z] of celas(PIN.o)) for (const [a, b] of D4) {
      const k = ck(x + a, z + b);
      if (!S0.has(k) && !OCC.has(k) && !K.te[k] && !K.ag[k] && K.pa[k] !== 3 && x + a > 0 && z + b > 0 && x + a < N - 1 && z + b < N - 1) L.add(k);
    }
    PIN.L = L;
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(3.7, 0.3, 3.7), new THREE.MeshBasicMaterial({ color: "#4aff6a", transparent: true, opacity: 0.6 }), L.size || 1), o = new THREE.Object3D();
    [...L].forEach((k, i) => {
      const [x, z] = k.split(",").map(Number);
      o.position.set(wx(x) + 2, 0.35, wx(z) + 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.count = L.size;
    GB.add(m);
  }
  function poePorta(k) {
    const { o, k: q } = PIN;
    if (!PIN.L.has(k)) {
      PIN = null;
      clear(GB);
      return;
    }
    if (q === "en" && o.sa === k) delete o.sa;
    if (q === "sa" && o.en === k) delete o.en;
    o[q] = k;
    if (!K.pa[k]) K.pa[k] = q === "en" ? 2 : 1;
    delete K.pi[k];
    PIN = null;
    clear(GB);
    refaz();
    H.sfx("good");
    TR1 = q === "en" ? 2 : 1;
    TOOL = "cam";
    barra();
    U.msg(q === "en" ? "🟢 Entrada pronta! Agora arraste a 🚧 fila daqui até a calçada." : "🔴 Saída pronta! Ligue na calçada.", 4500);
  }
  const extras = (t, o) => {
    const L = CM.fila(o.en);
    return `<div class="pln"><span>⚡ Velocidade <small>mais emoção e mais enjoo</small></span><button data-x="vel|${t}|${o.id}|-1">−</button><b>${Math.round((o.ve || 1) * 100)}%</b><button data-x="vel|${t}|${o.id}|1">+</button></div>${t === "it" ? `<div class="cs">${CORES.map((q, i) => `<button style="background:${q[1]};${(o.cor || 0) === i ? "outline:4px solid #3b2412" : ""}" data-x="corb|${o.id}|${i}" aria-label="${q[0]}"></button>`).join("")}</div>` : ""}<div class="pb"><button data-x="porta|${t}|${o.id}|en">🟢 ${o.en ? "Mudar entrada" : "Pôr entrada"}</button><button data-x="porta|${t}|${o.id}|sa">🔴 ${o.sa ? "Mudar saída" : "Pôr saída"}</button><button data-x="liga|${t}|${o.id}">${o.off ? "▶️ Ligar" : "⏸️ Desligar"}</button></div>${o.en && K.pa[o.en] ? `<p class="mut">🚧 Fila com ${L.length} quadrados: cabem ${CM.cabeFila(o.en)} pessoas.</p>` : ""}`;
  };
  function camin() {
    const bt = (v, e, n, d) => `<button class="it ${TR1 === v ? "on" : ""}" data-x="cm|${v}"><span>${e}</span><b>${n}</b><small>${d}</small></button>`;
    U.panel(`<h3>🛣️ Caminhos</h3><p>Escolha e arraste o dedo no chão.</p><div class="ig">${bt(1, "🛣️", "Calçada", "💰2 · na água vira ponte") + bt(2, "🚧", "Fila", "💰3 · só para quem espera") + bt(3, "🌉", "Passarela", "💰6 · alta, passa por cima")}</div><h3>🧱 Piso para os brinquedos</h3><p>É enfeite: os visitantes não andam nele. Dá para construir em cima. 💰1.</p><div class="ig">${Object.entries(PISO).map(([k, q]) => bt(k, q[1], q[0], "💰1")).join("")}</div><p class="mut">💡 Dica: os brinquedos também podem ser construídos por cima da calçada. Ela some ali e o povo desvia.</p>`);
  }
  function terr() {
    TOOL = "ter";
    U.panel(`<h3>⛰️ Terreno</h3><p>Escolha e arraste o dedo no chão. 💰1 por quadrado.</p><div class="ig">${[["sobe", "🔼", "Subir"], ["desce", "🔽", "Cavar"], ["monte", "🏔️", "Montanha"], ["agua", "💧", "Lago"], ["plano", "▭", "Aplainar"]].map(([k, e, n]) => `<button class="it ${BRU.m === k ? "on" : ""}" data-x="tm|${k}"><span>${e}</span><b>${n}</b></button>`).join("")}</div><div class="pln"><span>Tamanho do pincel</span><button data-x="tr|-1">−</button><b>${BRU.r * 2 + 1}</b><button data-x="tr|1">+</button></div><p class="mut">🎢 A montanha-russa atravessa montanhas e desce no subsolo: vira túnel sozinha. 🛣️ Calçada sobre a água vira ponte.</p><h3>🏞️ Área do parque</h3><p>Hoje: ${N} × ${N} quadrados.</p>${N < 96 ? `<button class="pbb" data-x="mais">Comprar terreno vizinho 💰${N === 48 ? "1⁠.⁠500" : "4⁠.⁠000"}</button>` : '<p class="mut">Área máxima.</p>'}`);
  }
  function cresce() {
    const c = N === 48 ? 1500 : 4e3;
    if (!H.pay(c, "Parque")) return U.msg("Falta dinheiro.", 2e3);
    const n = N + 24, mv = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => {
      const [x, z] = k.split(",").map(Number);
      return [ck(x + 12, z + 24), v];
    }));
    K.pa = mv(K.pa);
    K.te = mv(K.te);
    K.ag = mv(K.ag);
    K.pi = mv(K.pi);
    const mk = (k) => {
      const [x, z] = k.split(",").map(Number);
      return ck(x + 12, z + 24);
    };
    for (const i of [...K.it, ...K.co]) {
      i.x += 12;
      i.z += 24;
      if (i.en) i.en = mk(i.en);
      if (i.sa) i.sa = mk(i.sa);
    }
    K.N = n;
    H.sfx("title");
    H.save();
    live = false;
    removeEventListener("keydown", kd);
    removeEventListener("keyup", kd);
    P.close();
    U.close();
    abre(H).then((r) => {
      sub = r;
    });
  }
  function barra() {
    if (VD) TE.vidro(VD = false);
    U.bar.className = "pal-bar";
    U.bar.innerHTML = [["ver", "👆", "Ver"], ["cam", "🛣️", "Chão"], ["rus", "🎢", "Russa"], ["bri", "🎠", "Atrações"], ["loj", "🍔", "Lojas"], ["dec", "🌳", "Jardim"], ["ter", "⛰️", "Terreno"], ["del", "🧹", "Apagar"]].map(([k, e, n]) => `<button data-t="${k}" style="flex:1 0 38px;min-width:0;padding-left:0;padding-right:0" class="${(TOOL || "ver") === k ? "on" : ""}">${e}<small style="font-size:10px;letter-spacing:-.2px">${n}</small></button>`).join("");
    U.side.innerHTML = '<button data-x="gira">🔄</button><button data-x="ger">📊</button><button data-x="ajuda">❓</button>';
  }
  function lista(t) {
    const it = (o, k, pre) => `<button class="it" data-x="${pre}|${k}"><span>${o.e || o[1]}</span><b>${o.n || o[0]}</b><small>💰${o.c || o[2]}</small></button>`;
    if (t === "bri") U.panel('<h3>🎠 Brinquedos</h3><p>Dá para andar em todos. 🦢🌊 pedem um lago de 5 × 5 e 🚠 pede uma montanha por perto: crie em ⛰️ Terreno.</p><div class="ig">' + Object.keys(BR).map((k) => it(BR[k], k, "novo")).join("") + "</div>");
    if (t === "loj") U.panel('<h3>🍔 Lojas e serviços</h3><div class="ig">' + Object.keys(LJ).map((k) => it(LJ[k], k, "novo")).join("") + "</div>");
    if (t === "dec") U.panel('<h3>🌳 Jardim</h3><p>Um parque bonito atrai mais gente.</p><div class="ig">' + Object.keys(DC).map((k) => it(DC[k], k, "novo")).join("") + "</div>");
    if (t === "rus") U.panel(`<h3>🎢 Montanha-russa</h3><p>Construa a sua, trecho por trecho, ou parta de um modelo pronto e edite.</p><div class="ig"><button class="it" data-x="rnovo|aco"><span>🏗️</span><b>Do zero, de aço</b><small>💰120</small></button><button class="it" data-x="rnovo|mad"><span>🪵</span><b>Do zero, de madeira</b><small>💰100</small></button>${Object.keys(PRONTAS).map((k) => {
      const c = lerPronta(PRONTAS[k].p).reduce((a, p) => a + PEC[p[0]].c, 160);
      return `<button class="it" data-x="rpronta|${k}"><span>${{ mansa: "🐛", classica: "🚂", radical: "🐉" }[k]}</span><b>${PRONTAS[k].n}</b><small>${PRONTAS[k].d}<br>💰${c}</small></button>`;
    }).join("")}</div>${K.co.length ? '<h3>As suas</h3><div class="ig">' + K.co.map((c) => `<button class="it" data-x="abreco|${c.id}"><span>🎢</span><b>${H.esc(c.n)}</b><small>${c.ok ? "aberta" : "em obras"}</small></button>`).join("") + "</div>" : ""}`);
  }
  function fantasma() {
    clear(GB);
    if (!GH) return;
    const f = GH.k === "rus" ? null : foot(GH.k, GH.x, GH.z, GH.r), ok = GH.ok = podeGH();
    const cel = f ? f.o : [...Array(NEST)].map((_, i) => [Math.floor(GH.x + DX[GH.r] * (i + 0.5)), Math.floor(GH.z + 0 + DZ[GH.r] * (i + 0.5))]);
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(3.8, 0.3, 3.8), new THREE.MeshBasicMaterial({ color: ok ? "#4aff6a" : "#ff4a3a", transparent: true, opacity: 0.55 }), cel.length), o = new THREE.Object3D();
    cel.forEach(([x, z], i) => {
      o.position.set(wx(x) + 2, 0.3, wx(z) + 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    GB.add(m);
    if (f) {
      const a = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff" })), r = -GH.r * Math.PI / 2, L = f.w > 1 ? (GH.r % 2 ? f.w : f.d) * 2 + 2 : 3.6;
      a.position.set(f.cx + Math.sin(r) * L, 1, f.cz + Math.cos(r) * L);
      a.rotation.y = r;
      GB.add(a);
      const n = BR[GH.k] ? { carr: ["pq_carr_b", "pq_carr_t"], xic: ["pq_xic_b", "pq_xic_t"], roda: ["pq_roda_b", "pq_roda_r"], barco: ["pq_barco_b"], torre: ["pq_torre_b"], cast: ["pq_castelo"], bate: ["pq_pista"] }[GH.k] : [LJ[GH.k] ? "pq_" + GH.k : GH.k];
      n.forEach((q, i) => {
        const e = kmesh(q);
        const z = BR[GH.k] ? BR[GH.k].sh : 0;
        e.position.set(f.cx - Math.sin(r) * z, q === "pq_roda_r" ? 12.6 : 0.2, f.cz - Math.cos(r) * z);
        e.rotation.y = r;
        GB.add(e);
      });
    }
    U.bar.className = "pal-bar";
    U.bar.innerHTML = `<button data-x="ggira">🔄<small>Girar</small></button><button data-x="gok" class="go" ${ok ? "" : "disabled"}>✅<small>${ok ? "Construir 💰" + GH.c : "Não cabe"}</small></button><button data-x="gx" class="r">✕<small>Cancelar</small></button>`;
  }
  function podeGH() {
    if (GH.k === "rus") {
      let q = { x: GH.x, z: GH.z, d: GH.r, h: 0.45, s: 0 };
      for (let i = 0; i < NEST; i++) {
        const x = Math.floor(q.x + DX[q.d] * 0.5), z = Math.floor(q.z + DZ[q.d] * 0.5);
        if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1 || OCC.has(ck(x, z)) || K.pa[ck(x, z)] && z >= N - 4 || K.te[ck(x, z)] || K.ag[ck(x, z)]) return false;
        q.x += DX[q.d];
        q.z += DZ[q.d];
      }
      return true;
    }
    const M = K.co.map((c) => mapa(c)), h = (BR[GH.k] || {}).h || 2.4;
    return foot(GH.k, GH.x, GH.z, GH.r).o.every(([x, z]) => x >= 1 && z >= 1 && x < N - 1 && z < N - 1 && !OCC.has(ck(x, z)) && !(K.pa[ck(x, z)] && (DC[GH.k] || z >= N - 4)) && !M.some((m) => (m.get(ck(x, z)) || []).some(([y]) => y < h + 0.3 && y > -0.9)) && (DC[GH.k] ? !K.ag[ck(x, z)] : BR[GH.k] && BR[GH.k].ag ? K.ag[ck(x, z)] : !K.ag[ck(x, z)] && !K.te[ck(x, z)])) && (GH.k !== "tele" || !!TE.pico(GH.x + 1, GH.z + 1, 16));
  }
  function pegar(k, c) {
    const [w, h] = P.size(), g = P.ground(w / 2, h * 0.42) || { x: 0, z: 0 };
    GH = { k, c, r: 0, x: Math.floor((g.x - OFF) / 4), z: Math.floor((g.z - OFF) / 4) };
    if (k === "rus") alinha();
    U.panel("");
    TOOL = "novo";
    U.msg("Toque no terreno para escolher o lugar.", 3500);
    fantasma();
  }
  function alinha() {
    GH.x = Math.floor(GH.x) + (GH.r % 2 ? 0.5 : 0);
    GH.z = Math.floor(GH.z) + (GH.r % 2 ? 0 : 0.5);
  }
  let lastC = "", und = 0;
  function paint(a, g) {
    if (RIDE || PIN || U.pan.innerHTML && TOOL === "cam" || !(TOOL === "cam" || TOOL === "del" || TOOL === "ter" && !U.pan.innerHTML)) return false;
    if (a === "up" || a === "cancel") {
      if (und) {
        und = 0;
        refaz();
      }
      lastC = "";
      return false;
    }
    const x = Math.floor((g.x - OFF) / 4), z = Math.floor((g.z - OFF) / 4), k = ck(x, z);
    if (k === lastC) return true;
    lastC = k;
    if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) return true;
    if (TOOL === "ter") {
      const v0 = { te: { ...K.te }, ag: { ...K.ag } }, n = TE.pinta(x, z, BRU.m, BRU.m === "monte" ? Math.max(3, BRU.r) : BRU.r);
      if (n && !H.pay(n, "Parque", 1)) {
        K.te = v0.te;
        K.ag = v0.ag;
        U.msg("Falta dinheiro.", 1500);
        return true;
      }
      if (n) {
        und = 1;
        TE.refaz();
        H.sfx("tick");
      } else if (a === "down") U.msg("Aqui tem trilha ou construção. Apague antes.", 1800);
      return true;
    }
    if (TOOL === "cam") {
      const o1 = OCC.get(k);
      if (PISO[TR1]) {
        if (K.pi[k] === TR1 || K.pa[k] || K.ag[k] || K.te[k] || o1 && o1.c) return true;
        if (!H.pay(1, "Parque")) return true;
        K.pi[k] = TR1;
        und = 1;
        H.sfx("tick");
        refaz();
        return true;
      }
      if (K.pa[k] === TR1 || o1 && !(o1.c && TR1 === 3) || K.pa[k] && z >= N - 3 || TR1 === 2 && K.ag[k]) return true;
      if (TR1 === 3) {
        if (K.te[k] > 1) {
          if (a === "down") U.msg("A montanha aqui é alta demais para a passarela.", 2e3);
          return true;
        }
        if (K.co.some((c) => (mapa(c).get(k) || []).some(([y]) => y * 4 > 1.9 && y * 4 < 8.6))) {
          U.msg("O trilho passa bem nesta altura.", 1600);
          return true;
        }
        if (!H.pay(6, "Parque")) {
          U.msg("Falta dinheiro.", 1500);
          return true;
        }
        K.pa[k] = 3;
        delete K.pi[k];
        und = 1;
        H.sfx("tick");
        refaz();
        return true;
      }
      if (K.te[k]) {
        if (a === "down") U.msg("A trilha precisa de chão plano. Use ⛰️ Terreno, Aplainar.", 2400);
        return true;
      }
      if (K.co.some((c) => (mapa(c).get(k) || []).some(([y]) => y < 0.9 && y > -0.9))) return true;
      if (!H.pay(TR1 === 2 ? 3 : 2, "Parque")) {
        U.msg("Falta dinheiro.", 1500);
        return true;
      }
      K.pa[k] = TR1;
      delete K.pi[k];
      und = 1;
      H.sfx("tick");
      refaz();
    } else {
      if (K.pa[k] && z < N - 2) {
        delete K.pa[k];
        und = 1;
        refaz();
        H.sfx("tick");
      } else if (K.pi[k] && !OCC.has(k)) {
        delete K.pi[k];
        und = 1;
        refaz();
        H.sfx("tick");
      } else {
        const o = OCC.get(k);
        if (o && o.i && a === "down") {
          const c = (BR[o.i.k] || LJ[o.i.k] || { c: DC[o.i.k] && DC[o.i.k][2] }).c;
          K.it = K.it.filter((i) => i !== o.i);
          H.earn(Math.round(c * 0.5), "Parque");
          H.sfx("tick");
          refaz();
        } else if (o && o.c && a === "down") cartao(o.c);
      }
    }
    return true;
  }
  function tap(g, e, rc) {
    if (RIDE || !g) return;
    const x = Math.floor((g.x - OFF) / 4), z = Math.floor((g.z - OFF) / 4);
    if (PIN) return poePorta(ck(x, z));
    if (GH) {
      GH.x = x;
      GH.z = z;
      if (GH.k === "rus") alinha();
      else {
        const f = BR[GH.k];
        if (f) {
          GH.x = x - (f.w >> 1);
          GH.z = z - (f.d >> 1);
        }
      }
      fantasma();
      return;
    }
    if (CO) return;
    let bs = 7, bg = null;
    for (const a of AG) {
      if (a.hide) continue;
      const q = P.project(a.x, 1.4, a.z), r = P.ren.domElement.getBoundingClientRect(), d = Math.hypot(q[0] + r.left - e.clientX, q[1] + r.top - e.clientY);
      if (d < 16 && d < bs * 3) {
        bs = d / 3;
        bg = a;
      }
    }
    const o = OCC.get(ck(x, z));
    let hc = null;
    if (!o && !bg) {
      const hit = rc.intersectObjects(GC.children, true)[0];
      if (hit) for (const id in CR) {
        let m = hit.object;
        while (m) {
          if (m === CR[id].g) hc = CR[id].c;
          m = m.parent;
        }
      }
      const h2 = rc.intersectObjects(GA.children, true)[0];
      if (h2) for (const id in RUN) {
        let m = h2.object;
        while (m) {
          if (m === RUN[id].g) {
            ficha(RUN[id].i);
            return;
          }
          m = m.parent;
        }
      }
    }
    if (bg && !(o && o.i)) {
      SEL = bg;
      pessoa();
      return;
    }
    if (hc || o && o.c) {
      cartao(hc || o.c);
      return;
    }
    if (o && o.i) ficha(o.i);
  }
  const VI = VS.cria(S, K, H, { wx, ck, N, OFF, BR, LJ, DC, alt: (x, z) => CM.altura(x, z, OFF), refaz: () => {
    dirty = 1;
  }, msg: (t) => {
    if (!RIDE && !CO) U.msg(t, 2200);
  } });
  function pessoa() {
    const a = SEL;
    if (!a) return;
    if (a.eq) return;
    const h = VS.HUMOR[VS.humor(a)], f = VS.falta(K, a, BR, LJ, DC);
    a.falta = f[0];
    const ln = (n, v, c) => `<span>${n}</span>${bars(v, 10, c)}<b>${Math.round(v)}</b>`;
    U.panel(`<h3>${h[0]} ${a.n}</h3><p><b>${h[1]}</b>${a.cr ? " · criança" : ""}</p><p class="fala">“${VS.pensa(a, K, LJ)}”</p><div class="nt">${ln("Alegria", a.fe, "#3d9a4a") + ln("Fome", Math.min(10, a.fo), "#f2a03a") + ln("Sede", Math.min(10, a.sd), "#2f7fc8") + ln("Banheiro", Math.min(10, a.xi), "#8a6ac0") + ln("Enjoo", a.en || 0, "#9ab03a") + ln("Cansaço", a.ca || 0, "#8a8f98")}</div><p>💵 Tem 💰${a.bo} no bolso e já gastou 💰${a.gs}.<br>🎠 Foi em ${a.nr} brinquedos. Prefere ${a.gosta === "radical" ? "os radicais" : a.gosta === "calmo" ? "os calmos" : "de tudo um pouco"}.${a.vom ? "<br>🤮 Já passou mal hoje." : ""}${f[1] ? `<br>🔎 Sente falta de: <b>${f[1]}</b>` : ""}</p>`);
  }
  function ficha(i) {
    const b = BR[i.k] || LJ[i.k], R = RUN[i.id];
    if (!b) return U.panel(`<h3>${DC[i.k][1]} ${DC[i.k][0]}</h3><div class="pb"><button data-x="vende|it|${i.id}" class="r">🗑️ Remover</button></div>`);
    U.panel(`<h3>${b.e} ${b.n}</h3>${i.q ? `<p class="pw">🔧 Quebrou e está desligado. ${K.mec ? "O mecânico está a caminho." : "Volta sozinho em uns 2 minutos, ou conserte já."}</p>` : ""}<p>${BR[i.k] ? `Fila: ${R ? R.q.length : 0} · leva ${b.cap} por vez · emoção ${b.ex}` : "Atende quem passar pelo caminho ao lado."} · rendeu 💰${Math.round(i.tot || 0)}</p>${acesso(i).length ? "" : '<p class="pw">Sem caminho encostado: ninguém chega aqui.</p>'}<div class="pln"><span>${BR[i.k] ? "Ingresso" : "Preço"}</span><button data-x="pr|it|${i.id}|-1">−</button><b>💰${i.pr}</b><button data-x="pr|it|${i.id}|1">+</button></div>${BR[i.k] ? extras("it", i) : ""}<div class="pb">${BR[i.k] ? `<button data-x="anda|it|${i.id}" ${i.q ? "disabled" : ""}>${b.e} Andar agora</button>` : ""}${i.q ? `<button data-x="conserta|${i.id}">🔧 Consertar 💰${Math.round(b.c * 0.1)}</button>` : ""}<button data-x="vende|it|${i.id}" class="r">🗑️ Demolir (+💰${Math.round(b.c * 0.5)})</button></div>`);
  }
  function gerencia() {
    const q = nota(K);
    U.panel(`<h3>📊 Gerência do parque</h3><p>👥 ${AG.length} visitantes agora · até ${q.vis} com as atrações de hoje<br>💰 Rende cerca de <b>${q.est}</b> por dia quando você está fora · total ${Math.round(K.tot)}</p><div class="pln"><span>Entrada do parque</span><button data-x="ent|-1">−</button><b>💰${K.ent}</b><button data-x="ent|1">+</button></div>${(() => {
      const z = VI.resumo(AG);
      return AG.length ? `<p><b>Como estão:</b> ${z.c.map(([k, n]) => `${VS.HUMOR[k][0]} ${n}`).join(" · ")}</p>${z.f.length ? `<p><b>Sentem falta de:</b> ${z.f.slice(0, 3).map((q2) => q2[0]).join(", ")}</p>` : ""}${VI.LX.length ? `<p>🧹 Sujeira no chão: ${VI.LX.length}${K.lim ? "" : ". Contrate um faxineiro!"}</p>` : ""}` : "";
    })()}${Object.entries(VS.EQUIPE).map(([k, e]) => `<div class="pln"><span>${e[0]} ${e[1]} <small>${e[2]}</small></span><button data-x="eq|${k}|-1">−</button><b>${K[k] || 0}</b><button data-x="eq|${k}|1">+</button></div>`).join("")}<p class="mut">Cada funcionário custa 💰4 por dia.</p><button class="pbb" data-x="nome">✏️ Mudar o nome do parque</button>`);
  }
  U.bar.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t || t.disabled) return;
    if (t.dataset.c) return peca(t.dataset.c);
    if (t.dataset.x) return acao(t.dataset.x);
    if (t.dataset.t) {
      const k = t.dataset.t;
      H.sfx("click");
      TOOL = k;
      if (k === "ter") terr();
      else if (["bri", "loj", "dec", "rus"].includes(k)) {
        TOOL = null;
        lista(k);
      } else U.panel("");
      if (k === "cam") camin();
      if (k === "del") U.msg("Arraste sobre caminhos, ou toque numa construção para demolir.", 3500);
      barra();
    }
  });
  U.side.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (t) acao(t.dataset.x);
  });
  U.pan.addEventListener("click", (e) => {
    const t = e.target.closest("[data-x]");
    if (t && !t.disabled) acao(t.dataset.x);
  });
  function acao(x) {
    const [a, b, c, d] = x.split("|"), it = (id) => K.it.find((i) => i.id === +id), co = (id) => K.co.find((i) => i.id === +id);
    if (a === "gira" || a === "giraC") P.C.ta += Math.PI / 4;
    else if (a === "ger") gerencia();
    else if (a === "ajuda") ajuda();
    else if (a === "tm") {
      BRU.m = b;
      U.panel("");
      TOOL = "ter";
      barra();
      U.msg({ sobe: "Arraste para subir o chão.", desce: "Arraste para cavar.", monte: "Toque para criar uma montanha.", agua: "Arraste para fazer o lago.", plano: "Arraste para deixar plano." }[b], 2600);
    } else if (a === "tr") {
      BRU.r = Math.max(0, Math.min(5, BRU.r + +b));
      terr();
    } else if (a === "mais") cresce();
    else if (a === "cm") {
      TR1 = PISO[b] ? b : +b;
      U.panel("");
      TOOL = "cam";
      barra();
      U.msg(TR1 === 2 ? "Comece colado na 🟢 entrada do brinquedo e arraste até a calçada." : TR1 === 3 ? "Arraste a passarela de uma calçada até outra. Ela sobe e desce sozinha." : PISO[b] ? "Arraste para forrar o chão." : "Arraste o dedo para fazer a calçada.", 3500);
    } else if (a === "porta") {
      const o = b === "co" ? co(c) : it(c);
      PIN = { o, k: d };
      U.panel("");
      marcaP();
      U.msg(d === "en" ? "Toque num quadrado verde para pôr a 🟢 entrada." : "Toque num quadrado verde para pôr a 🔴 saída.", 5e3);
    } else if (a === "corb") {
      const o = it(b);
      o.cor = +c;
      refaz();
      ficha(o);
    } else if (a === "vel") {
      const o = b === "co" ? co(c) : it(c);
      o.ve = Math.round(Math.max(0.5, Math.min(1.8, (o.ve || 1) + +d * 0.1)) * 10) / 10;
      b === "co" ? cartao(o) : ficha(o);
      H.save();
    } else if (a === "liga") {
      const o = b === "co" ? co(c) : it(c);
      o.off = o.off ? 0 : 1;
      const R = b === "co" ? CR[c] : RUN[c];
      if (o.off) solta(R);
      refaz();
      b === "co" ? cartao(o) : ficha(o);
      U.msg(o.off ? "⏸️ Desligado: ninguém entra até você ligar." : "▶️ Funcionando de novo!", 2e3);
    } else if (a === "novo") pegar(b, (BR[b] || LJ[b] || { c: DC[b][2] }).c);
    else if (a === "ggira") {
      GH.r = (GH.r + 1) % 4;
      if (GH.k === "rus") {
        GH.x = Math.floor(GH.x);
        GH.z = Math.floor(GH.z);
        alinha();
      }
      fantasma();
    } else if (a === "gx") {
      GH = null;
      clear(GB);
      TOOL = null;
      barra();
    } else if (a === "gok") {
      if (!GH.ok) return;
      if (!H.pay(GH.c, "Parque")) return U.msg("Falta dinheiro.", 2e3);
      H.sfx("good");
      if (GH.k === "rus") {
        const co0 = { id: K.seq++, n: GH.nm || "Montanha " + (K.co.length + 1), x: GH.x, z: GH.z, d: GH.r, p: [], pr: 4, st: GH.st, c1: GH.st === "mad" ? "#c8362a" : ["#e0402f", "#2f7fc8", "#8a4ac0"][K.co.length % 3], c2: "#e8eef4", c3: ["#ffd34a", "#2f7fc8", "#e0402f"][K.co.length % 3], chain: false };
        K.co.push(co0);
        for (const [x2, z] of estC(co0)) {
          delete K.pa[ck(x2, z)];
          delete K.pi[ck(x2, z)];
        }
        refaz();
        if (GH.pt) {
          let q = monta(co0).fim, stop = 0;
          const M = lerPronta(PRONTAS[GH.pt].p);
          for (const [k, ch] of M) {
            if (cabe(q, k, outros(co0, mapa(co0)), blkC(co0), N, NEST + co0.p.length)) {
              stop = 1;
              break;
            }
            co0.p.push([k, ch]);
            q = anda(q, k);
          }
          const r = !stop && completa(co0, blkC(co0), N);
          if (r) co0.p.push(...r);
          GH = null;
          clear(GB);
          trilho(co0, !r);
          if (r) {
            testar(co0);
            return;
          }
          CO = co0;
          constr();
          U.msg("Faltou espaço para o modelo inteiro. Continue daqui: escolha os trechos ou toque em 🏁.", 6e3);
          return;
        }
        GH = null;
        clear(GB);
        CO = co0;
        co0.chain = true;
        trilho(co0, true);
        constr();
        U.msg("A estação está pronta. Comece subindo ↗️ com a corrente ⛓️ ligada!", 5e3);
        return;
      }
      const n = { id: K.seq++, k: GH.k, x: GH.x, z: GH.z, r: GH.r, pr: (BR[GH.k] || LJ[GH.k] || {}).pr || 0 };
      K.it.push(n);
      if (!DC[n.k]) for (const [x2, z] of foot(n.k, n.x, n.z, n.r).o) delete K.pa[ck(x2, z)];
      H.xp(BR[GH.k] ? 12 : LJ[GH.k] ? 5 : 1);
      refaz();
      const f = foot(n.k, n.x, n.z, n.r);
      po(f.cx, 6, f.cz, "−💰" + GH.c, "r");
      if (DC[GH.k]) {
        GH.r = (GH.r + 1) % 4;
        GH.x++;
        fantasma();
      } else {
        const sem = !acesso(n).length;
        GH = null;
        clear(GB);
        TOOL = sem ? "cam" : null;
        barra();
        if (sem) U.msg("Agora ligue com um caminho 🛣️ para os visitantes chegarem.", 4500);
      }
    } else if (a === "rnovo") {
      pegar("rus", b === "mad" ? 100 : 120);
      GH.st = b;
    } else if (a === "rpronta") {
      pegar("rus", 160 + lerPronta(PRONTAS[b].p).reduce((q, p) => q + PEC[p[0]].c, 0));
      GH.pt = b;
      GH.nm = PRONTAS[b].n;
      GH.st = b === "classica" ? "mad" : "aco";
      U.msg("Deixe bastante espaço livre em volta da estação.", 4e3);
      fantasma();
    } else if (a === "abreco") cartao(co(b));
    else if (a === "edita") {
      CO = co(b);
      CO.ok = false;
      CO.chain = false;
      if (fechado(CO)) while (CO.p.length && fechado(CO)) CO.p.pop();
      U.panel("");
      trilho(CO, true);
      constr();
    } else if (a === "chain") {
      CO.chain = !CO.chain;
      constr();
      U.msg(CO.chain ? "⛓️ Corrente ligada: puxa o trem na subida." : "Corrente desligada.", 1600);
    } else if (a === "freio") {
      const l = CO.p[CO.p.length - 1];
      if (l) {
        l[1] = l[1] === 2 ? 0 : 2;
        trilho(CO, true);
        U.msg(l[1] ? "🛑 Freio no último trecho." : "Freio retirado.", 1600);
      }
    } else if (a === "undo") {
      const l = CO.p.pop();
      if (l) {
        H.earn(Math.round(PEC[l[0]].c * 0.8), "Parque", 1);
        trilho(CO, true);
        constr();
      }
    } else if (a === "auto") {
      if (fechado(CO)) return;
      const MM = blkC(CO), M2 = /* @__PURE__ */ new Map();
      for (const o of K.co) if (o !== CO) for (const [k, v2] of mapa(o)) M2.set(k, Math.max(M2.get(k) || 0, ...v2.map((q) => q[0] + 1.1)));
      const r = completa(CO, (x2, z) => Math.max(MM(x2, z), M2.get(ck(x2, z)) || 0), N);
      if (!r) return U.msg("Daqui não achei caminho até a estação. Desfaça alguns trechos ou vire para o lado dela.", 4500);
      const v = r.reduce((q, p) => q + PEC[p[0]].c, 0);
      if (!H.pay(v, "Parque")) return U.msg(`Fechar custa 💰${v}.`, 2500);
      CO.p.push(...r);
      trilho(CO, true);
      constr();
      H.sfx("good");
      U.msg("🏁 Circuito fechado! Toque em ▶️ para testar.", 3500);
    } else if (a === "teste") testar(CO);
    else if (a === "fimC") {
      trilho(CO, false);
      SETA.visible = false;
      if (fechado(CO) && !CO.ok) {
        testar(CO);
        return;
      }
      CO = null;
      TOOL = null;
      barra();
      dirty = 1;
    } else if (a === "pr") {
      const o = b === "co" ? co(c) : it(c);
      o.pr = Math.max(0, Math.min(20, o.pr + +d));
      b === "co" ? cartao(o) : ficha(o);
      H.save();
    } else if (a === "cor") {
      const o = co(b);
      o.c1 = c;
      trilho(o, false);
      H.save();
    } else if (a === "vende") {
      if (b === "co") {
        const o = co(c), v = Math.round(o.p.reduce((q, p) => q + PEC[p[0]].c, 60) * 0.5);
        K.co = K.co.filter((i) => i !== o);
        GC.remove(CR[o.id].g);
        clear(CR[o.id].g);
        delete CR[o.id];
        if (CO === o) CO = null;
        H.earn(v, "Parque");
      } else {
        const o = it(c);
        K.it = K.it.filter((i) => i !== o);
        H.earn(Math.round((BR[o.k] || LJ[o.k] || { c: DC[o.k][2] }).c * 0.5), "Parque");
      }
      U.panel("");
      refaz();
    } else if (a === "conserta") {
      const o = it(b), v = Math.round(BR[o.k].c * 0.1);
      if (H.pay(v, "Parque")) {
        o.q = 0;
        refaz();
        ficha(o);
        H.sfx("good");
      }
    } else if (a === "ent") {
      K.ent = Math.max(0, Math.min(15, K.ent + +b));
      gerencia();
      H.save();
    } else if (a === "eq") {
      K[b] = Math.max(0, Math.min(5, (K[b] || 0) + +c));
      gerencia();
      H.save();
    } else if (a === "nome") {
      U.panel(`<h3>✏️ Nome do parque</h3><input id="pqN" maxlength="24" value="${H.esc(K.n || "")}" placeholder="Parque do Vale"><div class="pb"><button data-x="nomeok">Salvar</button></div>`);
    } else if (a === "nomeok") {
      K.n = document.getElementById("pqN").value.trim().slice(0, 24);
      U.el.querySelector(".pal-t b").textContent = "🎡 " + (K.n || "Meu parque");
      U.panel("");
      H.save();
    } else if (a === "anda") {
      U.panel("");
      passeio(b === "co" ? CR[c] : RUN[c]);
    } else if (a === "sai") sai();
    else if (a === "vista") {
      RIDE.vw = (RIDE.vw + 1) % 3;
      LK.y = LK.p = 0;
      U.msg(["👀 Primeira pessoa: arraste para olhar em volta", "🎥 Câmera de fora", "🚁 Câmera aérea"][RIDE.vw], 1800);
    }
  }
  function ajuda() {
    U.panel("<h3>🎡 Como montar o parque</h3><ol><li><b>🛣️ Chão:</b> calçada, 🚧 fila, 🌉 passarela, ponte e piso. Os visitantes só andam na calçada e na passarela.</li><li><b>Filas:</b> toque no brinquedo, escolha 🟢 entrada e 🔴 saída e arraste a fila até a calçada.</li><li><b>🎠 Atrações</b> e <b>🍔 Lojas:</b> encoste num caminho. A seta branca mostra a frente.</li><li><b>🎢 Montanha-russa:</b> coloque a estação, suba com ⛓️, desça, faça curvas. 🏁 fecha o circuito sozinho e ▶️ testa.</li><li><b>Andar:</b> toque num brinquedo e escolha “Andar agora”. 🎥 troca a câmera, e arrastar o dedo olha em volta.</li><li><b>Visitantes:</b> toque numa pessoa para ver humor, enjoo, dinheiro e do que sente falta. Quem come e vai logo num brinquedo radical passa mal. Em 📊 Gerência você contrata faxineiros, animadores, guardas e mecânicos.</li></ol>");
  }
  const NOM = ["Ana", "Beto", "Caio", "Duda", "Eva", "Fábio", "Gil", "Helena", "Ivo", "Júlia", "Kátia", "Léo", "Malu", "Nando", "Olga", "Pedro", "Rita", "Saulo", "Tina", "Vera"];
  const DM = /* @__PURE__ */ new Map(), rnd = Math.random;
  function acesso(i) {
    const p0 = CM.acesso(i.en);
    if (p0) return p0;
    const o = [];
    for (const [x, z] of i.p ? estC(i) : foot(i.k, i.x, i.z, i.r).o) for (let d = 0; d < 4; d++) {
      const k = ck(x + DX[d], z + DZ[d]);
      if (CM.livre(k)) o.push(k);
    }
    return o;
  }
  function estC(c) {
    return [...Array(NEST)].map((_, i) => [Math.floor(c.x + DX[c.d] * (i + 0.5)), Math.floor(c.z + DZ[c.d] * (i + 0.5))]);
  }
  function mapaD(id, src) {
    if (DM.has(id)) return DM.get(id);
    const m = /* @__PURE__ */ new Map();
    let f = src.filter((k) => CM.livre(k));
    f.forEach((k) => m.set(k, 0));
    while (f.length) {
      const n = [];
      for (const k of f) {
        const [x, z] = k.split(",").map(Number), v = m.get(k) + 1;
        for (let d = 0; d < 4; d++) {
          const q = ck(x + DX[d], z + DZ[d]);
          if (CM.livre(q) && !m.has(q)) {
            m.set(q, v);
            n.push(q);
          }
        }
      }
      f = n;
    }
    DM.set(id, m);
    return m;
  }
  const alvo = (i) => (i.p ? "c" : "i") + i.id;
  function nasce2() {
    const a = { n: NOM[rnd() * NOM.length | 0], x: (rnd() - 0.5) * 5, z: -OFF - 3, col: CAMISA[rnd() * CAMISA.length | 0], ph: rnd() * 6, sc: 0.92 + rnd() * 0.2 - (rnd() < 0.25 ? 0.3 : 0), fe: 6, fo: rnd() * 5, sd: rnd() * 5, xi: rnd() * 3, nr: 0, gs: K.ent, st: "anda", vis: {}, dm: null, tm: 0, sp: 3.4 + rnd() * 1.6, ox: (rnd() - 0.5) * 2.4, oz: (rnd() - 0.5) * 2.4 };
    VS.nasce(a);
    AG.push(a);
    ganha(K.ent, a.x, 8, a.z);
  }
  function ganha(v, x, y, z) {
    if (v <= 0) return;
    H.earn(v, "Parque", 1);
    K.tot += v;
    secM += v;
    if (!RIDE && P.C.d < 190) po(x, y, z, "+💰" + v);
  }
  function po(x, y, z, t, c) {
    const q = P.project(x, y, z);
    if (q[2]) U.pop(q[0], q[1], t, c);
  }
  function escolhe(a) {
    let o = [];
    const add = (i, w) => {
      const src = acesso(i);
      if (src.length) o.push([i, w]);
    };
    const need = a.xi > 6 ? "xixi" : a.fo > 6 ? "fome" : a.sd > 6 ? "sede" : null;
    if (need) K.it.forEach((i) => LJ[i.k] && LJ[i.k].q === need && add(i, i.pr > LJ[i.k].pr * 2.5 ? 0.1 : 1));
    if (!o.length) {
      K.it.forEach((i) => {
        if (BR[i.k] && !i.q && !i.off) add(i, BR[i.k].ex * (a.vis[i.id] ? 0.3 : 1) * Math.max(0.05, 1.3 - i.pr / (BR[i.k].ex * 1.5)) * (RUN[i.id] && RUN[i.id].q.length > 18 ? 0.1 : 1));
        else if (LJ[i.k] && LJ[i.k].q === "lem") add(i, 0.5);
      });
      K.co.forEach((c) => c.ok && !c.off && add(c, c.ex * 2.2 * (a.vis["c" + c.id] ? 0.35 : 1) * Math.max(0.05, 1.4 - c.pr / (c.ex * 1.8)) * (CR[c.id].q.length > 22 ? 0.08 : 1)));
    }
    if (!o.length) return null;
    let s = o.reduce((q, i) => q + i[1], 0) * rnd();
    for (const [i, w] of o) if ((s -= w) <= 0) return i;
    return o[0][0];
  }
  function agente(a, dt) {
    a.fo += dt * 0.035;
    a.sd += dt * 0.045;
    a.xi += dt * 0.018;
    a.tm += dt;
    if (a.st === "fila" || a.st === "anda!") {
      a.mv = 0;
      if (a.des2) {
        for (const L of [RUN, CR]) for (const id in L) {
          const q = L[id].q.indexOf(a);
          if (q >= 0) L[id].q.splice(q, 1);
        }
        a.st = "anda";
        a.al = null;
        a.tg = null;
        a.y = 0;
        if (a.des2 < 2) {
          a.rv = 5;
          a.fe -= 1;
        }
        a.des2 = 0;
      }
      return;
    }
    if (a.des > 0) {
      a.mv = 0;
      return;
    }
    const cx = Math.floor((a.x - OFF) / 4), cz = Math.floor((a.z - OFF) / 4), k = ck(cx, cz);
    a.mv = 1;
    if (a.st === "anda") {
      if (!a.al || a.rt <= 0) {
        a.al = a.fe < 1.5 || a.tm > 240 ? "sai" : escolhe(a) || "passeia";
        a.rt = 14 + rnd() * 10;
      }
      a.rt -= dt;
      if (!a.tg) {
        if (cz >= N - 1 || !CM.livre(k)) {
          if (a.al === "sai" && cz >= N - 2) {
            a.fim = 1;
            return;
          }
          let b = null, bd = 1e9;
          if (cz >= N - 2) b = [cx < N / 2 ? N / 2 - 1 : N / 2, N - 3];
          else for (const q in K.pa) {
            if (!CM.livre(q)) continue;
            const [x, z] = q.split(",").map(Number), d = Math.hypot(x - cx, z - cz);
            if (d < bd) {
              bd = d;
              b = [x, z];
            }
          }
          if (b) a.tg = b;
          else {
            a.fim = 1;
            return;
          }
        } else {
          const m = a.al === "sai" ? mapaD("sai", [ck(N / 2 - 1, N - 2), ck(N / 2, N - 2)]) : a.al === "passeia" ? null : mapaD(alvo(a.al), acesso(a.al));
          const v = m && m.get(k);
          if (m && v === 0) {
            if (a.al === "sai") {
              a.fim = 1;
              return;
            }
            chega(a);
            return;
          }
          let bs = null;
          if (m && v != null) {
            for (let d = 0; d < 4; d++) {
              const q = m.get(ck(cx + DX[d], cz + DZ[d]));
              if (q != null && q < v && (!bs || rnd() < 0.5)) bs = [cx + DX[d], cz + DZ[d]];
            }
          } else {
            const o = [];
            for (let d = 0; d < 4; d++) if (CM.livre(ck(cx + DX[d], cz + DZ[d])) && ck(cx + DX[d], cz + DZ[d]) !== a.pv) o.push([cx + DX[d], cz + DZ[d]]);
            bs = o[rnd() * o.length | 0] || null;
            if (m) a.al = null;
            if (!bs) {
              a.pv = "";
              a.fe -= dt;
              a.mv = 0;
              return;
            }
          }
          a.pv = k;
          a.tg = bs;
        }
      }
      const tx = wx(a.tg[0]) + 2 + a.ox * 0.6, tz = wx(a.tg[1]) + 2 + a.oz * 0.6, dx = tx - a.x, dz = tz - a.z, l = Math.hypot(dx, dz);
      if (l < 0.5) a.tg = null;
      else {
        a.x += dx / l * a.sp * dt;
        a.z += dz / l * a.sp * dt;
        a.ry = Math.atan2(dx, dz);
      }
    }
    a.y = CM.altura(a.x, a.z, OFF);
  }
  function chega(a) {
    const i = a.al;
    a.al = null;
    a.tg = null;
    if (i.p) {
      const R = CR[i.id];
      if (!R || !i.ok || i.off || R.q.length >= CM.cabeFila(i.en)) {
        a.fe -= 0.2;
        return;
      }
      R.q.push(a);
      a.st = "fila";
      return;
    }
    if (BR[i.k]) {
      const R = RUN[i.id];
      if (!R || i.q || i.off || R.q.length >= CM.cabeFila(i.en)) {
        a.fe -= 0.2;
        return;
      }
      R.q.push(a);
      a.st = "fila";
      return;
    }
    const l = LJ[i.k];
    if (!l) return;
    if (a.bo < i.pr) {
      a.fe -= 0.3;
      return;
    }
    if (i.pr > l.pr * 3) {
      a.fe -= 0.6;
      return;
    }
    a.gs += i.pr;
    a.bo -= i.pr;
    VS.comeu(a, i.k, VI.X);
    i.tot = (i.tot || 0) + i.pr;
    ganha(i.pr, a.x, 5, a.z);
    a.fe = Math.min(10, a.fe + 0.6);
    if (l.q === "fome") a.fo = 0;
    if (l.q === "sede") {
      a.sd = 0;
      a.xi += 2;
    }
    if (l.q === "xixi") a.xi = 0;
    a.rt = 0;
  }
  function posFila(R, a, j) {
    const o = R.c || R.i, L = o.en && CM.lugar(o.en, ladoDe(o, o.en), j);
    if (L) {
      const dx = L[0] - a.x, dz = L[1] - a.z, l = Math.hypot(dx, dz), v = Math.min(l, 0.11);
      a.y = 0.12;
      if (l > 0.15) {
        a.x += dx / l * v;
        a.z += dz / l * v;
        a.ry = Math.atan2(dx, dz);
        a.mv = 1;
      } else {
        a.ry = L[2];
        a.mv = 0;
      }
      return;
    }
    if (R.c) {
      const c2 = R.c, d = c2.d, n = (d + 1) % 4, u = 18 - j % 14 * 1.25, s2 = 2.4 + Math.floor(j / 14) * -0.8;
      a.x = OFF + c2.x * C4 + DX[d] * u + DX[n] * s2;
      a.z = OFF + c2.z * C4 + DZ[d] * u + DZ[n] * s2;
      a.y = 1.65;
      a.ry = Math.atan2(-DX[n], -DZ[n]);
      return;
    }
    const nv = NOVAS[R.i.k], w = nv ? nv.w * 4 - 5 : { torre: 6, roda: 9.6, barco: 9.6, cast: 7.6, bate: 12 }[R.i.k] || 9.6, y0 = nv ? nv.d * 2 - 2.2 + nv.sh : { torre: 4, roda: 2.6, barco: 3.8, cast: 4.4, bate: 7.2 }[R.i.k] || 6, pr = Math.floor(w / 1.2) + 1, r = Math.floor(j / pr), q = j % pr, lx = (r % 2 ? 1 : -1) * (w / 2 - q * 1.2), lz = y0 + 0.6 + Math.min(2, r) * 1.05 - R.b.sh, an = -R.i.r * Math.PI / 2, c = Math.cos(an), s = Math.sin(an);
    a.x = R.g.position.x + lx * c + lz * s;
    a.z = R.g.position.z - lx * s + lz * c;
    a.y = 0.15;
    a.ry = an + Math.PI;
  }
  function sobe(R, cap, pr, o) {
    const L = R.q.splice(0, cap);
    for (const a of L) {
      a.st = "anda!";
      a.hide = true;
      a.gs += pr;
      a.bo = Math.max(0, a.bo - pr);
    }
    R.on = L;
    const v = L.length * pr;
    o.tot = (o.tot || 0) + v;
    if (L[0]) ganha(v, L[0].x, 6, L[0].z);
  }
  function desce(R, ex, id, nau) {
    const o1 = R.c || R.i, src = o1.sa && CM.livre(o1.sa) ? [o1.sa] : acesso(o1);
    for (const a of R.on) {
      a.st = "anda";
      a.hide = false;
      a.y = 0;
      a.nr++;
      a.vis[id] = 1;
      a.fe = Math.min(10, a.fe + ex * 0.3 - (nau > 7 ? 1.2 : 0));
      VS.desceu(a, R.i ? R.i.k : "co", R.c ? nau : null, ex, VI.X, R.i && R.i.ve || 1);
      a.al = null;
      a.tg = null;
      if (src.length) {
        const [x, z] = src[rnd() * src.length | 0].split(",").map(Number);
        a.x = wx(x) + 2;
        a.z = wx(z) + 2;
      }
    }
    R.on = [];
  }
  function brinca(R, dt, t) {
    const i = R.i, b = R.b, me = RIDE && RIDE.R === R;
    if (i.q && !me) {
      i.qt = (i.qt || 0) + dt;
      if (i.qt > 120) {
        i.q = 0;
        i.qt = 0;
        refaz();
        U.msg(`${b.e} ${b.n} voltou a funcionar.`, 2200);
      }
      return;
    }
    if (i.off && !me && R.st === 0) return;
    const ve = i.ve || 1;
    dt *= ve;
    R.t += dt;
    if (R.st === 0) {
      if (me || R.q.length >= Math.min(4, b.cap) || R.q.length && R.t > 6) {
        sobe(R, b.cap, i.pr, i);
        R.st = 1;
        R.t = 0;
      }
    } else if (R.t > b.t && !me) {
      desce(R, b.ex * (0.6 + 0.4 * ve), i.id, 2);
      R.st = 0;
      R.t = 0;
      if (rnd() < 6e-3 && !K.mec || rnd() < 15e-4 * ve) {
        i.q = 1;
        i.qt = 0;
        solta(R);
        refaz();
        if (!RIDE && !CO) U.msg(`🔧 ${b.n} quebrou e foi desligado para conserto.`, 2600);
        return;
      }
    }
    if (R.at) {
      const on2 = R.st === 1, u2 = me ? Math.min(1, R.t / 3) : on2 ? Math.min(1, R.t / 3, (b.t - R.t) / 3) : 0;
      R.at.passo(dt, t, Math.max(0, u2), on2 || me, me && RIDE.vw < 2);
      if (R.gn !== R.on.length + (me ? 0.5 : 0)) {
        R.gn = R.on.length + (me ? 0.5 : 0);
        R.at.gente(me ? Math.max(3, R.on.length) : R.on.length);
      }
      return;
    }
    const on = R.st === 1, u = me ? Math.min(1, R.t / 3) : on ? Math.min(1, R.t / 3, (b.t - R.t) / 3) : 0;
    if (i.k === "carr") {
      R.a += dt * 0.8 * u;
      R.r.rotation.y = R.a;
    }
    if (i.k === "xic") {
      R.a += dt * 1.5 * u;
      R.r.rotation.y = R.a;
    }
    if (i.k === "roda") {
      R.a += dt * (me ? 0.2 : 0.34) * (on ? u : 0);
      R.r.rotation.z = R.a;
      R.cb.forEach((c, j) => {
        const a = R.a + j * Math.PI / 6;
        c.position.set(Math.cos(a) * 10, 12.6 + Math.sin(a) * 10, 0);
        c.rotation.z = Math.sin(t * 1.3 + j) * 0.05 * (on ? 1 : 0.3);
      });
    }
    if (i.k === "barco") {
      R.am = (R.am || 0) + ((on ? 1.12 * u : 0) - (R.am || 0)) * dt * 0.7;
      R.a = Math.sin(R.t * 1.35) * R.am;
      R.r.rotation.z = R.a;
    }
    if (i.k === "torre") {
      const c = R.t % 13;
      R.y = !on ? 1 : c < 6 ? 1 + c / 6 * 21 : c < 7.6 ? 22 : c < 8.8 ? Math.max(3, 22 - 9.8 * (c - 7.6) ** 2 * 1.35) : c < 9.8 ? 3 + Math.sin((c - 8.8) * 6) * 2 * (9.8 - c) : 3 - (c - 9.8) / 3.2 * 2;
      R.r.position.y += (R.y - R.r.position.y) * Math.min(1, dt * 25);
    }
    if (i.k === "bate") bate(R, dt, on || me, me);
  }
  function bate(R, dt, on, me) {
    R.cars.forEach((c, j) => {
      c.d.visible = on && (j > 0 || !me || RIDE.vw > 0);
      let w = 0, acc = 0;
      if (on) {
        if (me && j === 0) {
          w = -JOY.x * 2.6;
          acc = JOY.y * 13;
        } else {
          c.tw = (c.tw || 0) - dt;
          if (c.tw <= 0) {
            c.tw = 1 + rnd() * 2.2;
            const o = R.cars[me && rnd() < 0.45 ? 0 : rnd() * 8 | 0];
            c.tx = o === c ? (rnd() - 0.5) * 15 : o.x;
            c.tz = o === c ? (rnd() - 0.5) * 9 : o.z;
          }
          let da = Math.atan2(-(c.tz - c.z), c.tx - c.x) - c.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          w = Math.max(-2.2, Math.min(2.2, da * 2.4));
          acc = 8;
        }
      }
      c.a += w * dt;
      c.v += acc * dt;
      c.v *= 1 - dt * 1.6;
      c.v = Math.max(-3, Math.min(6.4, c.v));
      c.bx *= 1 - dt * 3;
      c.bz *= 1 - dt * 3;
      c.x += (Math.cos(c.a) * c.v + c.bx) * dt;
      c.z += (-Math.sin(c.a) * c.v + c.bz) * dt;
      for (const [k, l] of [["x", 7.9], ["z", 4.9]]) if (Math.abs(c[k]) > l) {
        c[k] = Math.sign(c[k]) * l;
        const f = Math.abs(c.v);
        c.v *= -0.45;
        c[k === "x" ? "bx" : "bz"] = -Math.sign(c[k]) * f * 0.7;
        if (me && j === 0 && f > 2.5) baque(f);
      }
    });
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
      const p = R.cars[a], q = R.cars[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01;
      if (d < 2.8) {
        const nx = dx / d, nz = dz / d, o = (2.8 - d) / 2;
        p.x -= nx * o;
        p.z -= nz * o;
        q.x += nx * o;
        q.z += nz * o;
        const f = Math.abs(p.v) + Math.abs(q.v);
        if (f > 1.5) {
          p.bx -= nx * f * 0.75;
          p.bz -= nz * f * 0.75;
          q.bx += nx * f * 0.75;
          q.bz += nz * f * 0.75;
          p.v *= 0.3;
          q.v *= 0.3;
          if (me && a === 0) {
            baque(f);
            RIDE.pts = (RIDE.pts || 0) + 1;
            U.msg(`💥 ${RIDE.pts} batida${RIDE.pts > 1 ? "s" : ""}!`, 900);
          }
        }
      }
    }
    R.cars.forEach((c) => {
      c.m.position.set(c.x, 0.3, c.z);
      c.m.rotation.y = c.a;
    });
  }
  let SHK = 0;
  function baque(f) {
    SHK = Math.min(0.5, f * 0.06);
    H.sfx("clack");
    H.vib(25);
  }
  const JOY = { x: 0, y: 0 };
  function trem(R, dt) {
    if (!R.ok || R.c === CO) return;
    const c = R.c, me = RIDE && RIDE.R === R, n = R.O.length, ve = c.ve || 1, s0 = NEST * 8 - 4;
    R.t += dt;
    if (R.st === 0) {
      if (c.off && !me) return;
      if (me ? R.t > 1.6 : c.ok && (R.q.length > 7 || R.q.length && R.t > 7)) {
        if (c.ok) sobe(R, 16, c.pr, c);
        R.st = 1;
        R.t = 0;
        R.dist = 0;
        H.sfxPos && 0;
      }
    } else {
      const v = ve * Math.max(2.2, R.V[Math.floor((R.s % n + n) % n)] || 5), ac = Math.min(1, 0.35 + R.t * 0.5), rest = n - R.dist, br = rest < 46 ? Math.max(0.12, rest / 46) : 1, d = v * dt * 2 * ac * br;
      R.vel = v * ac * br;
      R.s += d;
      R.dist += d;
      if (R.dist >= n - 0.5) {
        R.s = s0;
        R.st = 0;
        R.t = 0;
        R.vel = 0;
        desce(R, (c.ex || 3) * (0.6 + 0.4 * ve), "c" + c.id, (c.nau || 0) * ve);
        if (me) {
          if (RIDE.tst) {
            sai();
            if (c.ok) U.msg(`🎉 ${c.n} aberta ao público!`, 4e3);
          } else U.msg("🔁 Mais uma volta! Toque em Sair para descer.", 2500);
        }
      }
    }
    poe(R);
  }
  function passeio(R, tst) {
    if (!R) return;
    RIDE = { R, vw: tst ? 1 : 0, tst, t: 0 };
    LK.y = LK.p = 0;
    opt.noPan = true;
    if (R.c) {
      R.s = NEST * 8 - 4;
      R.st = 0;
      R.t = 0;
    } else {
      R.st = 1;
      R.t = 0;
      if (R.i.k === "cast") susto();
    }
    U.el.classList.add("ride");
    U.bar.className = "pal-bar";
    U.bar.innerHTML = '<button data-x="vista">🎥<small>Câmera</small></button><button data-x="sai" class="r">🚪<small>Sair</small></button>';
    U.side.innerHTML = "";
    if (R.i && R.i.k === "bate") joy();
    U.msg(tst ? "▶️ Testando…" : "Arraste o dedo para olhar em volta.", 2600);
    P.C.free = camR;
  }
  function sai() {
    if (!RIDE) return;
    const R = RIDE.R;
    if (R.i) {
      desce(R, R.b.ex, R.i.id, 0);
      R.st = 0;
      R.t = 0;
    }
    if (SU) {
      S.remove(SU);
      clear(SU);
      SU = null;
    }
    RIDE = null;
    opt.noPan = false;
    P.C.free = null;
    P.cam.fov = 32;
    P.cam.near = 1;
    P.cam.updateProjectionMatrix();
    U.el.classList.remove("ride");
    const j = U.el.querySelector(".joy");
    if (j) j.remove();
    JOY.x = JOY.y = 0;
    barra();
  }
  function joy() {
    const j = document.createElement("div");
    j.className = "joy";
    j.innerHTML = "<i></i>";
    U.el.append(j);
    const k = j.firstChild;
    let id = null;
    const mv = (e) => {
      const r = j.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = -(e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      JOY.x = x;
      JOY.y = y;
      k.style.transform = `translate(${x * 38}px,${-y * 38}px)`;
    };
    j.onpointerdown = (e) => {
      id = e.pointerId;
      j.setPointerCapture(id);
      mv(e);
    };
    j.onpointermove = (e) => {
      if (e.pointerId === id) mv(e);
    };
    j.onpointerup = j.onpointercancel = () => {
      id = null;
      JOY.x = JOY.y = 0;
      k.style.transform = "";
    };
  }
  const kd = (e) => {
    if (!RIDE) return;
    const v = e.type === "keydown" ? 1 : 0;
    if (/^(ArrowUp|w)$/.test(e.key)) JOY.y = v;
    if (/^(ArrowDown|s)$/.test(e.key)) JOY.y = -v;
    if (/^(ArrowLeft|a)$/.test(e.key)) JOY.x = -v;
    if (/^(ArrowRight|d)$/.test(e.key)) JOY.x = v;
  };
  addEventListener("keydown", kd);
  addEventListener("keyup", kd);
  const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cp = v3(), cl = v3(), cu = v3(0, 1, 0);
  function camR(cam, dt, t) {
    const R = RIDE.R, w = RIDE.vw;
    let p = v3(), f = v3(1, 0, 0), u = v3(0, 1, 0), dist = 26, sm = 1;
    if (R.c) {
      const q = quadro(R, R.s + 1.5);
      f.set(...q.t).normalize();
      u.set(...q.u).normalize();
      p.set(q.x + OFF, q.y, q.z + OFF).addScaledVector(u, 2.7);
      if (cam.fov !== 74 && w === 0) {
        cam.fov = 74;
        cam.near = 0.3;
      }
      dist = 34;
    } else {
      const m = R.m;
      m.updateWorldMatrix(true, true);
      if (R.at) {
        p.setFromMatrixPosition(R.at.seat.matrixWorld);
        f.set(0, 0, 1).transformDirection(R.at.seat.matrixWorld);
        u.set(0, 1, 0).transformDirection(R.at.seat.matrixWorld);
        dist = R.at.dist;
      }
      const k = R.i.k, L = (o, x, y, z) => v3(x, y, z).applyMatrix4(o.matrixWorld), D = (o, x, y, z) => v3(x, y, z).transformDirection(o.matrixWorld);
      if (k === "carr") {
        const a = 0;
        p = L(R.r, 4.2, 3.7 + Math.sin(t * 2.4) * 0.3, 0);
        f = D(R.r, 0, 0, 1).multiplyScalar(-1);
      } else if (k === "xic") {
        p = L(R.r, 3.6, 3.1, 0);
        const c0 = L(R.r, 0, 3.1, 0), a = Math.sin(t * 0.9) * 0.9, dx = p.x - c0.x, dz = p.z - c0.z, l = Math.hypot(dx, dz) || 1;
        f = v3((dx * Math.cos(a) - dz * Math.sin(a)) / l, -0.05, (dx * Math.sin(a) + dz * Math.cos(a)) / l);
      } else if (k === "roda") {
        const c = R.cb[RIDE.cb = RIDE.cb == null ? R.cb.reduce((b, c2, j) => c2.position.y < R.cb[b].position.y ? j : b, 0) : RIDE.cb];
        p = L(m, c.position.x, c.position.y - 1.12, 0.55);
        f = D(m, 0, -0.12, 1);
        dist = 40;
      } else if (k === "barco") {
        p = L(R.r, -4.3, -5.2, 0);
        f = D(R.r, 1, -0.12, 0);
        u = D(R.r, 0, 1, 0);
        dist = 34;
      } else if (k === "torre") {
        p = L(R.r, 0, 1.3, 2.9);
        f = D(R.r, 0, -0.25, 1);
        dist = 42;
      } else if (k === "bate") {
        const c = R.cars[0];
        p = L(m, c.x - Math.cos(c.a) * 0.3, 2.5, c.z + Math.sin(c.a) * 0.3);
        f = D(m, Math.cos(c.a), -0.1, -Math.sin(c.a));
        dist = 15;
      } else if (k === "cast") {
        const q = susto1(dt);
        p = q[0];
        f = q[1];
      }
    }
    if (w === 0 || R.i && R.i.k === "cast") {
      const s = v3().crossVectors(f, u).normalize(), g = f.clone().applyAxisAngle(u, LK.y).applyAxisAngle(s, LK.p);
      cp.copy(p);
      cam.position.copy(p);
      if (SHK > 0.01) {
        cam.position.x += (rnd() - 0.5) * SHK;
        cam.position.y += (rnd() - 0.5) * SHK;
        SHK *= 0.86;
      }
      cam.up.copy(u);
      cam.lookAt(p.x + g.x, p.y + g.y, p.z + g.z);
      if (cam.fov !== 74) {
        cam.fov = 74;
        cam.near = 0.3;
      }
    } else if (w === 1) {
      const a = Math.atan2(f.x, f.z) + Math.PI + LK.y + 0.35, e = 0.34 - LK.p * 0.5, q = v3(p.x + Math.sin(a) * Math.cos(e) * dist * 0.6, Math.max(2, p.y + Math.sin(e) * dist * 0.6), p.z + Math.cos(a) * Math.cos(e) * dist * 0.6);
      if (!RIDE.c1) RIDE.c1 = q.clone();
      RIDE.c1.lerp(q, Math.min(1, dt * 3));
      cam.position.copy(RIDE.c1);
      cam.up.set(0, 1, 0);
      cam.lookAt(p);
      if (cam.fov !== 50) {
        cam.fov = 50;
        cam.near = 1;
      }
    } else {
      const a = t * 0.12 + LK.y;
      cam.position.set(p.x + Math.sin(a) * dist * 1.7, p.y + dist * 1.1, p.z + Math.cos(a) * dist * 1.7);
      cam.up.set(0, 1, 0);
      cam.lookAt(p);
      if (cam.fov !== 42) {
        cam.fov = 42;
        cam.near = 1;
      }
    }
    cam.updateProjectionMatrix();
    U.sub(R.c ? `🚄 ${Math.round((R.vel || 0) * 3.6)} km/h · ⬆️ ${Math.max(0, Math.round(p.y - 2))} m` : R.b.e + " " + R.b.n + (R.i.k === "roda" || R.i.k === "torre" ? ` · ⬆️ ${Math.max(0, Math.round(p.y))} m` : ""));
  }
  let SU = null, SX = 0;
  function susto() {
    SU = new THREE.Group();
    SU.position.set(3e3, 0, 0);
    S.add(SU);
    SX = 0;
    const b = (w, h, d, x, y, z, c, em) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c, emissive: em || "#000000" }));
      m.position.set(x, y, z);
      SU.add(m);
      return m;
    };
    for (let i = 0; i < 34; i++) {
      b(6, 8, 0.6, i * 6, 4, -4.5, i % 2 ? "#3a2a4a" : "#32243f", "#0a0612");
      b(6, 8, 0.6, i * 6, 4, 4.5, i % 2 ? "#32243f" : "#3a2a4a", "#0a0612");
      b(6, 0.4, 10, i * 6, 8, 0, "#1a1024");
      b(6, 0.4, 10, i * 6, -0.2, 0, "#241a2c");
      if (i % 2) {
        const v = b(0.5, 0.9, 0.5, i * 6, 4.4, i % 4 === 1 ? 4 : -4, "#ffb03a", "#ff8a1a");
      }
    }
    SU.g = [];
    for (let i = 0; i < 9; i++) {
      const e = emoji(["👻", "💀", "🦇", "🕷️", "🎃", "🧟", "👹", "🧛", "👁️"][i], 0.1);
      e.material.map = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const x = c.getContext("2d");
        x.font = "104px sans-serif";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillText(["👻", "💀", "🦇", "🕷️", "🎃", "🧟", "👹", "🧛", "👁️"][i], 64, 70);
        const q = new THREE.CanvasTexture(c);
        q.colorSpace = THREE.SRGBColorSpace;
        return q;
      })();
      e.position.set(22 + i * 19, 3, (i % 3 - 1) * 2.4);
      SU.add(e);
      SU.g.push(e);
    }
  }
  function susto1(dt) {
    SX += dt * 6;
    if (SX > 190) SX = 0;
    for (const e of SU.g) {
      const d = e.position.x - SX;
      if (d < 13 && d > 0) {
        if (!e.on) {
          e.on = 1;
          H.sfx("bad");
          H.vib(30);
        }
        e.scale.setScalar(Math.min(6, (13 - d) * 1.1));
        e.position.y = 2.6 + Math.sin(d * 2) * 0.5;
      } else {
        e.scale.setScalar(0.1);
        e.on = 0;
      }
    }
    return [v3(3e3 + SX, 2.6, Math.sin(SX * 0.12) * 0.8), v3(1, Math.sin(SX * 0.3) * 0.04, Math.sin(SX * 0.2) * 0.15).normalize()];
  }
  let sp = 0, se = 0, sv = 0;
  P.on((dt, t) => {
    if (dirty) refaz();
    U.money(H.money());
    const q = nota(K);
    sp += dt;
    if (sp > 0.55 && AG.length < q.vis && K.pa[ck(N / 2 - 1, N - 3)]) {
      sp = 0;
      nasce2();
    }
    for (const a of AG) agente(a, dt);
    for (let i = AG.length - 1; i >= 0; i--) if (AG[i].fim) {
      if (SEL === AG[i]) SEL = null;
      AG.splice(i, 1);
    }
    for (const id in RUN) {
      const R = RUN[id];
      R.q.forEach((a, j) => posFila(R, a, j));
      brinca(R, dt, t);
    }
    for (const id in CR) {
      const R = CR[id];
      R.q.forEach((a, j) => posFila(R, a, j));
      trem(R, dt);
    }
    VI.passo(dt, AG, RUN, P.C);
    TE.passo(t);
    povo.draw(AG.concat(VI.EQ), t);
    if (SETA.visible) SETA.children[0].position.x = 2.6 + Math.sin(t * 5) * 0.5;
    se += dt;
    if (se > 1) {
      se = 0;
      if (!RIDE && !CO) U.sub(`👥 ${AG.length} visitantes · 😊 ${AG.length ? Math.round(AG.reduce((s, a) => s + a.fe, 0) / AG.length * 10) : 0}%`);
    }
    sv += dt;
    if (sv > 8) {
      sv = 0;
      H.save();
    }
  });
  function fecha() {
    if (sub) return sub.fecha();
    if (RIDE) return sai();
    if (CO) {
      acao("fimC");
      return;
    }
    if (GH) {
      acao("gx");
      return;
    }
    live = false;
    removeEventListener("keydown", kd);
    removeEventListener("keyup", kd);
    H.save();
    P.close();
    U.close();
    H.fim();
  }
  refaz();
  for (const c of K.co) trilho(c, false);
  barra();
  if (!K.it.length && !K.co.length) ajuda();
  return { fecha, dbg: { CM, poePorta, marcaP, refaz, paint, set tool(v) {
    TOOL = v;
  }, set tr1(v) {
    TR1 = v;
  }, TE, BRU, cresce, get sub() {
    return sub;
  }, VI, VS, pessoa, sel: (a) => {
    SEL = a;
    pessoa();
  }, gerencia, K, AG, RUN, CR, P, acao, pegar, tap, U, get RIDE() {
    return RIDE;
  }, get GH() {
    return GH;
  }, fantasma, passeio } };
}
export {
  BR,
  DC,
  LJ,
  abre,
  nota,
  novo
};
