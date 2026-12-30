// 🗺️ Geografia da região de "Diga, Ordene, Germine!": usada pelo mundo 3D e pelo mapa 2D (mesmas posições nos dois).
// Diga, Ordene, Germine! — criado por Diorge Terra
export const T = 40;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);
export function layout(D) {
  const H0 = D.rows * T, rodX0 = D.roadX[2] * T + T / 2, rodZ0 = H0, sp = 900, zc0 = H0 + 720, nC = D.nC || 10;
  const citiesZ = Array.from({ length: nC }, (_, i) => zc0 + i * sp), forestZ0 = zc0 + (nC - 1) * sp + 700, rodZ1 = forestZ0 + 1900;
  const hx = z => { const z1 = rodZ0 + 120; if (z <= z1) return rodX0; const k = clamp((z - z1) / 400, 0, 1); let x = rodX0 + Math.sin((z - z1) / 700) * 170 * k;
    if (z > forestZ0) { const f = clamp((z - forestZ0) / 300, 0, 1); x += Math.sin((z - forestZ0) / 240) * 80 * f; } return x; };
  const rod = []; for (let z = H0; z <= rodZ1; z += 20) rod.push([hx(z), z]); const rodDirtI = Math.round((forestZ0 - H0) / 20);
  const zR = D.farmRow * T + T / 2, hw = []; for (let x = 0; x >= -2600; x -= 20) { const k = clamp((-x - 120) / 300, 0, 1); hw.push([x, zR + Math.sin((x + 120) / 260) * 70 * k]); }
  const city = i => { const sd = i % 2 ? 1 : -1, zc = citiesZ[i], x0 = hx(zc); return { sd, zc, x0, xb: x0 + sd * 330, xc: x0 + sd * 190 }; };
  // reserva e lago
  const resZ = rodZ1 + 120, resX = hx(rodZ1), lake = { x: resX - 90, z: resZ + 70, r: 60 };
  // rio: nasce no cais da cidade, desce a oeste da rodovia passando pelas cidades e deságua no lago da reserva
  const rz0 = H0 + 110, rEnd = lake.z - 20, rx0 = -430, bend0 = rodZ1 - 260;
  const rxBase = z => rx0 + Math.sin((z - rz0) / 650) * 70 - clamp((z - rz0) / 300, 0, 1) * 0;
  const rx = z => { const b = rxBase(z); if (z < bend0) return b; const t = smooth(clamp((z - bend0) / (rEnd - bend0), 0, 1)); return b + (lake.x - 40 - b) * t; };
  const river = []; for (let z = rz0; z <= rEnd; z += 20) river.push([rx(z), z]);
  const docks = []; // cais: na cidade e nas cidades do lado oeste (pares)
  docks.push({ id: 'main', n: 'Cais da cidade', x: rx(rz0 + 40) + 26, z: rz0 + 40 });
  for (let i = 0; i < nC; i += 2) { const c = city(i), z = c.zc; docks.push({ id: 'c' + i, ci: i, n: 'Cais', x: rx(z) + 28, z, road: [c.xb, rx(z) + 22] }); }
  docks.push({ id: 'res', n: 'Cais da reserva', x: lake.x + 40, z: lake.z - 50 });
  const postoSpot = at => {
    if (at === 'main') { const z = H0 + 70; return { x: hx(z), z, sd: -1 }; }
    if (at === 'mainE') { const z = H0 + 178; return { x: hx(z), z, sd: -1 }; }
    if (at === 'farm') { const [x, z] = hw[17]; return { x, z, sd: 0 }; }
    if (at === 'reserva') { const z = rodZ1 + 60; return { x: hx(rodZ1), z, sd: 1, plaza: true }; }
    const n = +at.slice(1), zc = citiesZ[n]; if (zc == null) return null;
    if (at[0] === 'c') { const z = zc - 110, sd = -1; return { x: hx(z), z, sd }; }
    const z = zc + sp / 2 + 80; return { x: hx(z), z, sd: -1 };
  };
  // lugares na saída sul da cidade (lojas de motos e bicicletas, companhia de luz, heliponto)
  const south = { motos: { z: H0 + 300, sd: -1 }, bikes: { z: H0 + 400, sd: 1 }, luz: { z: H0 + 540, sd: -1 }, heli: { z: H0 + 560, sd: 1 } };
  Object.values(south).forEach(o => { o.x = hx(o.z) + o.sd * (T / 2 + 40); o.px = hx(o.z) + o.sd * (T / 2 + 2); });
  const capAir = (() => { const c = city(4); return { x: c.x0 - c.sd * 260, z: c.zc + 60 }; })(); // pista de pouso de Nova Aurora (do outro lado da rodovia)
  // 🏡 Bairro Jardim Germine: quarteirões longos a leste da rodovia, ao sul da cidade
  const bz = [H0 + 250, H0 + 470, H0 + 690], bx = [480, 790, 1100];
  const B = { streets: [{ v: false, c: bz[0], a: rodX0, b: bx[2] + 34 }, { v: false, c: bz[1], a: bx[0], b: bx[2] }, { v: false, c: bz[2], a: bx[0], b: bx[2] }].concat(bx.map(x => ({ v: true, c: x, a: bz[0], b: bz[2] }))), lots: [], shops: [], z: bz, x: bx };
  const SH = ['fruteira', 'floricultura', 'padaria', 'supermercado', 'sorveteria', 'cinema'];
  SH.forEach((k, i) => B.shops.push({ k, x: 540 + i * 95, z: bz[0] - 42, door: [540 + i * 95, bz[0] - 22] }));
  let id = 0; const lotRow = (z, side, x0, x1) => { for (let x = x0; x <= x1; x += 46) B.lots.push({ id: id++, x, z: z + side * 40, door: [x, z + side * 22] }); };
  lotRow(bz[1], -1, 515, 760); lotRow(bz[1], 1, 515, 1065); lotRow(bz[2], -1, 515, 1065); lotRow(bz[0], 1, 515, 760);
  B.stadium = { x: 945, z: (bz[0] + bz[1]) / 2, r: 78 }; B.praca = { x: 640, z: bz[2] + 70 }; B.bus = { x: 587, z: bz[0] - 27 };
  return { B, T, H0, rodX0, rodZ0, sp, zc0, nC, citiesZ, forestZ0, rodZ1, rodDirtI, hx, rod, hw, zR, city, resX, resZ, lake, river, rx, rz0, rEnd, docks, postoSpot, south, capAir };
}
// semáforos: ciclo de 16 s; cada cruzamento tem um atraso diferente
export function light(t, ix, iz, vertical) {
  const ph = ((t + (ix * 3 + iz * 5) % 16) % 16 + 16) % 16, v = ph < 6.5 ? 'g' : ph < 8 ? 'y' : 'r', h = ph >= 8 && ph < 14.5 ? 'g' : ph >= 14.5 ? 'y' : 'r';
  return vertical ? v : h;
}
// hora do dia: um dia inteiro a cada 8 minutos
export const tod = () => globalThis.__tod != null ? globalThis.__tod : ((Date.now() / 1000) / 480 + .3 + (globalThis.__tdz || 0)) % 1;
export function dayK(t) { const e = Math.sin((t - .25) * Math.PI * 2); return clamp(e * 2.2 + .35, 0, 1); }
export const clock = t => { const m = Math.floor(t * 1440); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const W = { t: 0 };
// Ficha técnica do carrinho: motor, turbo, rodas (tração e direção) e como isso muda o jeito de andar.
// Race Maker ecaR — criado por Diorge Terra
export const ENGINES = {
  l4: { n: '4 cilindros', ic: '🔧', d: 'Leve e esperto', maxv: .93, acc: 1.02 },
  v6: { n: 'V6', ic: '⚙️', d: 'Equilibrado', maxv: 1, acc: 1.06 },
  v8: { n: 'V8', ic: '🔥', d: 'Muita força, pesado nas curvas', maxv: 1.09, acc: 1.14, grip: -.06 },
  rotativo: { n: 'Rotativo', ic: '🌀', d: 'Gira alto, chega longe', maxv: 1.07, acc: 1 },
  eletrico: { n: 'Elétrico', ic: '⚡', d: 'Arrancada instantânea', maxv: .97, acc: 1.4 },
};
export const TURBOS = {
  nenhum: { n: 'Sem turbo', mult: 0, dur: 0, rech: 1 },
  turbo: { n: 'Turbo', mult: 1.32, dur: 2.2, rech: 6 },
  biturbo: { n: 'Biturbo', mult: 1.45, dur: 2.6, rech: 8 },
  nitro: { n: 'Nitro', mult: 1.62, dur: 1.6, rech: 10 },
};
export const WSTYLES = {
  normal: { n: 'Normais', grip: 1, maxv: 1, acc: 1, off: .6 },
  larga: { n: 'Largas', grip: 1.25, maxv: .97, acc: 1, off: .55 },
  grande: { n: 'Grandes', grip: .95, maxv: .98, acc: .95, off: .9 },
};
// demo (carrinhos de exemplo): 2 eixos fixos, frente u=.82, trás u=.18
export const defaultAxles = (wf = .82, wr = .18) => [{ u: wf, drive: false, steer: true }, { u: wr, drive: true, steer: false }];
export function driveName(axles) {
  const d = axles.filter(a => a.drive), f = d.some(a => a.u >= .5), r = d.some(a => a.u < .5);
  return f && r ? '4x4 (todas puxam)' : f ? 'Tração dianteira' : r ? 'Tração traseira' : 'Sem tração';
}
export function carStats(p = {}) {
  const E = ENGINES[p.engine] || ENGINES.v6, T = TURBOS[p.turbo] || TURBOS.turbo, S = WSTYLES[p.wstyle] || WSTYLES.normal;
  const ax = p.axles && p.axles.length ? p.axles : defaultAxles();
  const d = ax.filter(a => a.drive), f = d.some(a => a.u >= .5), r = d.some(a => a.u < .5);
  const sf = ax.some(a => a.steer && a.u >= .5), sr = ax.some(a => a.steer && a.u < .5);
  const awd = f && r, nd = d.length || 1, wing = (p.parts || []).some(x => x.k === 'aerofolio') ? 1.08 : 1;
  return {
    maxv: E.maxv * S.maxv * (1 + Math.min(.06, (nd - 1) * .02)), acc: E.acc * S.acc * (awd ? 1.08 : 1),
    grip: (1 + (E.grip || 0)) * S.grip * (awd ? 1.1 : 1) * wing * (1 + Math.min(.25, ((p.track ?? 1) - 1) * .35)),
    turn: (sf && sr ? 1.35 : sf || sr ? 1 : .55) * (f && !r ? .92 : 1) * (1 - ((p.wb ?? 1) - 1) * .45),
    drift: r && !f ? 1.6 : awd ? .8 : .6, off: S.off, turbo: T, drive: awd ? 'awd' : f ? 'fwd' : 'rwd',
  };
}
// rodas dos carrinhos de exemplo: estilo e quem vira/puxa
export function styleToyWheels(obj, p = {}) {
  const ws = obj.userData.wheels || [], st = p.wstyle || 'normal', ax = p.axles && p.axles.length ? p.axles : defaultAxles();
  const inner = obj.children[0];
  ws.forEach((w, k) => {
    const front = k < 2; const A = ax[front ? 0 : 1] || ax[0];
    w.userData = Object.assign(w.userData || {}, { steer: !!A.steer, drive: !!A.drive, axle: front ? 0 : 1 });
    if (w.userData.y0 == null) w.userData.y0 = w.position.y;
    w.scale.set(st === 'grande' ? 1.3 : 1, st === 'grande' ? 1.3 : 1, st === 'larga' ? 1.6 : st === 'grande' ? 1.2 : 1);
    w.position.y = w.userData.y0 * (st === 'grande' ? 1.3 : 1);
  });
  // carroceria sobe junto com as rodas grandes
  if (inner) inner.children.forEach(c => { if (ws.includes(c)) return; if (c.userData.y0 == null) c.userData.y0 = c.position.y; c.position.y = c.userData.y0 + (st === 'grande' ? .58 * .3 : 0); });
  obj.userData.axles = ax;
  return obj;
}
