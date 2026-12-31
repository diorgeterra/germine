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
export const CORPO = (() => {
// 🍗 Corpo do personagem: fome, energia, força e peso — criado por Diorge Terra
let X = null, S = null; const G = () => X.G, P = () => X.H.P(), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const V = p => { p = p || P(); return p.vit = p.vit || { fo: 85, en: 90, kg: 70 }; };
const forca = () => { const g = P().gym; return Math.min(100, 12 + ((g && g.f) || 0)); };
function init(ctx) { X = ctx; S = { en0: null, gn: null, av: 0, h: '', t: 0, body: '' }; }
// comer: s = segundos de energia que a comida dá
function come(s, p) { const v = V(p); const cheio = v.fo > 88; v.fo = cl(v.fo + 8 + s * .45, 0, 100); v.ag = cl((v.ag == null ? 80 : v.ag) + 16, 0, 100); v.en = cl(v.en + 4 + s * .16, 0, 100); v.kg = cl(v.kg + (cheio ? .45 : .08), 48, 118); return cheio; }
const podeCorrer = () => { const v = V(); return v.en > 4 && v.fo > 3; };
const passo = () => { if (!S) return 1; const v = V(); return (v.fo < 4 ? .72 : v.fo < 20 ? .9 : 1) * (v.en < 5 ? .78 : 1) * (v.kg > 96 ? .92 : 1); };
function descansa(n) { const v = V(); v.en = cl(v.en + n, 0, 100); }
function step(dt) { if (!S || G().pausa) return; const g = G(), c = g.car, v = V(), pe = c.mode === 'foot', and = pe && Math.abs(c.v) > 1, cor = pe && Math.abs(c.v) > 8, pose = g.meW && g.meW.pose, sen = pose === 'sit' || c.x < -73900 && c.x > -74100 && !and;
  if (S.en0 != null && (c.en || 0) - S.en0 > 4) { if (come(c.en - S.en0)) X.toast('😮‍💨 Barriga cheia! Comer demais aumenta o peso.', 1800); } S.en0 = c.en || 0;
  const gm = P().gym; if (gm) { if (S.gn != null && gm.n > S.gn) { const k = gm.n - S.gn; v.en = cl(v.en - 9 * k, 0, 100); v.fo = cl(v.fo - 6 * k, 0, 100); v.kg = cl(v.kg - .22 * k, 48, 118); } S.gn = gm.n; }
  v.fo = cl(v.fo - dt * (.028 + (cor ? .05 : and ? .012 : 0)), 0, 100); const boost = (c.en || 0) > 0; v.en = cl(v.en + dt * (c.nado ? -.3 : cor ? boost ? -.05 : -.34 : and ? -.02 : sen ? 1.1 : pe ? .5 : .1) * (v.fo < 4 ? (cor || and ? 1.6 : .3) : 1), 0, 100); if (cor) v.kg = cl(v.kg - dt * .0022, 48, 118); if (v.fo <= 0) v.kg = cl(v.kg - dt * .0006, 48, 118);
  if (v.ag == null) v.ag = 85; const arL = X.arLigado && X.arLigado(); v.ag = cl(v.ag - dt * (.034 + (cor ? .07 : and ? .02 : 0)) * (arL ? .6 : 1), 0, 100); if (v.ag < 4 && !v.off && (P().lv || 1) >= 3 && v.sa != null) v.sa = cl(v.sa - dt * .1, 0, 100); if (v.ag < 14 && G().t - (S.sd || -99) > 100) { S.sd = G().t; X.toast('💧 Que sede! Beba água: da mochila, de um posto, mercado ou da geladeira de casa.', 3000); }
  if (g.correr && !podeCorrer()) { g.correr = false; X.toast(v.fo < 4 ? '🍽️ Com fome não dá para correr. Coma alguma coisa.' : '😮‍💨 Sem fôlego! Pare um pouco para descansar.', 2200); }
  if ((S.av -= dt) <= 0) { S.av = 90; if (v.fo < 15) X.toast('🍗 Sua barriga está roncando. Coma algo da mochila, de casa ou de um restaurante.', 2800); else if (v.en < 12) X.toast('⚡ Você está cansado. Sente, durma em casa ou coma algo.', 2400); }
  corpo(v); if ((S.t -= dt) <= 0) { S.t = .4; hud(v, pe); } }
function corpo(v) { const w = G().meW; if (!w || !w.L || !w.L.corpo) return; const L = w.L, f = /mulher|magra|gorda|moca/.test(L.corpo), b = v.kg > 95 ? 1 : v.kg < 54 ? -1 : 0, base = L._b || (/^(homem|mulher)$/.test(L.corpo) ? L.corpo : ''); if (!base) return; L._b = base; const n = b > 0 ? f ? 'gorda' : 'gordo' : b < 0 ? f ? 'magra' : 'magro' : base; if (L.corpo !== n) { L.corpo = n; X.GE.veste(w); } }
function hud(v, pe) { const u = G().ui; if (!u || !u.root) return; let e = S.el; if (!e || !e.isConnected) { const h = u.root.querySelector('.w3hud'); if (!h) return; e = S.el = document.createElement('button'); e.className = 'w3vit'; e.setAttribute('aria-label', 'Saúde do personagem'); e.addEventListener('click', q => { q.stopPropagation(); painel(); }); h.insertBefore(e, h.querySelector('.w3clk')); if (!document.getElementById('vitCSS')) { const s = document.createElement('style'); s.id = 'vitCSS'; s.textContent = '.w3vit{display:block;width:132px;margin:0 0 5px;padding:5px 7px;border:0;border-radius:11px;background:#0009;color:#fff;font:800 11px Nunito,Arial,sans-serif;pointer-events:auto;text-align:left}.w3vit span{display:grid;grid-template-columns:17px 1fr 22px;align-items:center;gap:4px;height:14px}.w3vit i{display:block;height:7px;border-radius:4px;background:#ffffff33;overflow:hidden;position:relative}.w3vit i i{height:100%;background:var(--c)}.w3vit em{font-style:normal;text-align:right;font-size:10px}.w3ui.pevit .w3spd,.w3ui.pevit .w3hp,.w3ui.pevit .w3fuel,.w3ui.pevit .w3nit{display:none!important}.w3ui.carvit .w3vit{display:none}'; document.head.append(s); } S.h = ''; }
  const cor = q => q > 50 ? '#5fd36a' : q > 22 ? '#f2c230' : '#ff5a4a', fo = v.fo, sa = v.off || v.sa == null ? 100 : v.sa, L = [['❤️', sa, cor(sa), Math.round(sa)], ['🍗', fo, cor(fo), Math.round(fo)], ['💧', v.ag == null ? 80 : v.ag, cor(v.ag == null ? 80 : v.ag), Math.round(v.ag == null ? 80 : v.ag)], ['💤', v.so == null ? 90 : v.so, cor(v.so == null ? 90 : v.so), Math.round(v.so == null ? 90 : v.so)], ['⚡', v.en, cor(v.en), Math.round(v.en)], ['💪', forca(), '#6ec8ff', Math.round(forca())], ['⚖️', cl((v.kg - 45) / 75 * 100, 3, 100), v.kg > 95 || v.kg < 54 ? '#f2a030' : '#5fd36a', Math.round(v.kg)]]; const baixo = fo < 22 || v.en < 15 || sa < 60 || v.ag < 20 || v.so < 25; u.root.classList.toggle('pevit', pe); u.root.classList.toggle('carvit', !pe && !baixo); const h = (pe ? L : L.slice(0, 5)).map(([a, b, c, n]) => `<span>${a}<i><i style="width:${b.toFixed(0)}%;--c:${c}"></i></i><em>${n}</em></span>`).join(''); if (h !== S.h) { S.h = h; e.innerHTML = h; } }
function painel() { const v = V(), g = P().gym || { f: 0, c: 0, r: 0 }, li = (e, n, val, d) => `<div class="pc"><b>${e} ${n}: ${val}</b><small>${d}</small></div>`; X.panel(`<h3>🧍 Seu personagem</h3>${li('🍗', 'Alimentação', Math.round(v.fo) + ' de 100', 'Cai com o tempo e mais rápido correndo. Coma da mochila, da geladeira ou em restaurantes. Vazia, você anda devagar.')}${li('⚡', 'Energia', Math.round(v.en) + ' de 100', 'Correr e nadar gastam. Ficar parado, sentar, dormir em casa e comer recuperam.')}${li('💪', 'Força', Math.round(forca()) + ' de 100', 'Cresce na academia. Quanto mais forte, mais longe você arremessa as coisas.')}${li('⚖️', 'Peso', v.kg.toFixed(1).replace('.', ',') + ' kg', 'Comer de barriga cheia aumenta. Treinar e correr diminuem. O corpo do personagem acompanha.')}<div class="pc"><button data-a="ab" data-x="sd|ver">🏥 Saúde, remédio e plano</button></div><div class="pc"><button data-a="ab" data-x="cpgps">🏋️ Ir para a academia</button></div>`); }
function cmd(x) { if (x !== 'cpgps') return false; const p = G().pads.find(q => q.ab === 'uent' && q.lj === 'gym'); X.panel(null); if (p) X.gpsGo({ x: p.x, z: p.z, n: p.name, e: '🏋️' }); return true; }
const fecha = () => { S = null; };

function bebe(n) { const v = V(); v.ag = cl((v.ag == null ? 80 : v.ag) + n, 0, 100); }

/* ---------- sono: boceja, pesca e dorme ---------- */
const SO = v => v.so == null ? 90 : v.so; function cafe(n) { const v = V(); v.so = cl(SO(v) + n, 0, 100); }
function sono(dt) { if (!S || G().pausa) return; const v = V(), g = G(), c = g.car, n = X.DNr ? X.DNr() : .5, noite = n < .22 || n > .86; if (S.zz) return zz(dt); v.so = cl(SO(v) - dt * (noite ? .062 : .036), 0, 100); const s = v.so; let e = S.pal; if ((P().lv || 1) < 3 || v.off) { if (e) e.style.opacity = 0; return; } if (s < 24) { if (!e || !e.isConnected) { e = S.pal = document.createElement('div'); e.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1;background:linear-gradient(#000 0,#000c 16%,#0000 40%,#0000 60%,#000c 84%,#000 100%);background-size:100% 100%;opacity:0'; g.ui.root.append(e); } const f = Math.pow(Math.max(0, Math.sin(g.t * (s < 9 ? .55 : .32))), 6); e.style.opacity = f * (s < 9 ? .95 : .6); if (g.t - (S.bz || -99) > 110) { S.bz = g.t; X.toast(s < 9 ? '😴 Você está quase dormindo em pé. Durma em casa, no hotel ou no carro parado!' : '🥱 Que sono! Um café ajuda, mas o bom mesmo é dormir.', 3200); } if (s < 9 && !c.mode && Math.abs(c.v) > 15 && f > .6) c.h += Math.sin(g.t * 1.7) * dt * .1; } else if (e) e.style.opacity = 0; }
const ondeDorme = () => { const c = G().car, v = V(); if (S.zz) return null; if (X.tenda && X.tenda()) return ['tenda', '⛺ Dormir na barraca']; if (SO(v) > 72) return null; if (c.x < -45900 && c.x > -46100 && c.z > -30600 && c.z < -26000) return ['hotel', '🛏️ Dormir no seu hotel']; if (c.x < -20000) return null; const p = G().pads.find(q => q.kind === 'farm' && q.name === 'Sua fazenda'); if (p && Math.hypot(p.x - c.x, p.z - c.z) < 40) return ['casa', '🛏️ Dormir em casa']; if (!c.mode && Math.abs(c.v) < 1 && SO(v) < 40) return ['carro', '😴 Cochilar no banco do carro']; return null; };
const peSono = () => { if (!S || G().camOv) return ''; const o = ondeDorme(); return o ? `<button class="alt" data-a="ab" data-x="cpdorme">${o[1]}</button>` : ''; };
function dorme() { const o = ondeDorme(); if (!o) return; const e = document.createElement('div'); e.style.cssText = 'position:absolute;inset:0;z-index:30;background:#05070f;color:#dfe8ff;display:grid;place-items:center;font:900 30px Nunito,Arial,sans-serif;opacity:0;transition:opacity .9s;pointer-events:auto'; e.textContent = '💤 Zzz…'; G().ui.root.append(e); requestAnimationFrame(() => { e.style.opacity = 1; }); S.zz = { t: 0, e, o: o[0] }; G().car.v = 0; }
function zz(dt) { const z = S.zz, v = V(); G().car.v = 0; z.t += dt; if (z.t > 3.6 && !z.f) { z.f = 1; const c = z.o === 'carro'; v.so = c ? Math.max(SO(v), 62) : 100; v.en = c ? Math.max(v.en, 75) : 100; if (v.sa != null && !c) v.sa = cl(v.sa + (z.o === 'hotel' ? 18 : 10), 0, 100); v.fo = cl(v.fo - 8, 0, 100); v.ag = cl((v.ag == null ? 80 : v.ag) - 10, 0, 100); z.e.style.opacity = 0; X.toast(c ? '🥱 Um cochilo já ajuda.' : z.o === 'hotel' ? '🏨 Que cama boa! Você acordou novo em folha.' : '🌅 Dormiu bem! Você está descansado.', 2600); X.H.save(); } if (z.t > 4.8) { z.e.remove(); S.zz = null; G().placeH = null; } }
return { V, forca, init, come, podeCorrer, passo, descansa, step, painel, cmd, fecha, bebe, cafe, sono, ondeDorme, peSono, dorme }; })();
