// Carrinho 3D feito das fotos: a forma sai dos contornos (lado, cima, frente) e as fotos viram a pintura,
// projetadas no modelo de todos os lados — dá para girar 360°, ver de cima, de baixo (se capotar), de perto e de longe.
// Pista de Mesa — criado por Diorge Terra
import * as THREE from 'three';
import { CAR_L } from '../../../js3d/car.js';
import { getCached } from './library.js';

// as 6 fotos (a de lado é a única obrigatória)
export const VIEWS = [
  { k: 'lado_dir', n: 'Lado direito', tip: 'Câmera na altura do carrinho, com a frente dele virada para a direita.', need: true },
  { k: 'topo', n: 'De cima', tip: 'Câmera bem em cima, com a frente do carrinho virada para cima da tela.' },
  { k: 'frente', n: 'Frente', tip: 'Câmera na altura do carrinho, olhando de frente para ele.' },
  { k: 'tras', n: 'Traseira', tip: 'Câmera na altura do carrinho, olhando a traseira.' },
  { k: 'baixo', n: 'Por baixo', tip: 'Vire o carrinho de rodas para cima e fotografe com a frente virada para cima da tela.' },
];
// cada carrinho novo começa com uma cópia limpa (nada de peças ou marcas de outro carrinho)
// carrinhos antigos ganham a forma nova: quadrada nas pontas, reta, simétrica e lisa
export function migrateParams(p) { if (!p || (p.fmt || 0) >= 4) return p; const q = Object.assign({}, p); q.relief = 0; q.polish = Math.min(q.polish ?? .5, .6); q.sym = true; q.boxy = Math.max(q.boxy ?? 0, .85); q.glassGeo = q.glassGeo ?? true; q.fmt = 4; return q; }
export const freshParams = extra => Object.assign(JSON.parse(JSON.stringify(DEFAULT_PARAMS)), extra ? migrateParams(JSON.parse(JSON.stringify(extra))) : {});
export const STRUCTS = { fechada: ['Fechada', 'Carroceria inteira, com vidros'], armacao: ['Armação sem vidros', 'Aberta nas janelas, com chapa grossa'], gaiola: ['Gaiola tubular', 'Armação + tubos de proteção'], conversivel: ['Conversível', 'Sem teto acima da linha da cintura'], esqueleto: ['Esqueleto de metal', 'Metal cru, sem vidros, estilo fábrica'] };
export const DEFAULT_PARAMS = { sw: 1, sh: 1, smooth: 3, shine: .45, wf: null, wr: null, wrad: null, topRot: 0, topFlip: false, color: null, sculpt: [], sym: true, relief: 0, polish: .5, boxy: .85, glassGeo: true, fmt: 4, axles: null, track: 1, wb: 1, wstyle: 'normal', engine: 'v6', turbo: 'turbo', glass: 'fume', glassColor: null, rim: 'foto', wmarks: null, parts: [], cabin: null, interior: '#3a2a22', struct: 'fechada', thick: .07, align: {}, hull: null };
// vidros: cor e jeito (fumê, escuro, colorido, transparente ou aberto mostrando o interior)
export const GLASS = { fume: ['Fumê', '#1e2833', 0], escuro: ['Escuro', '#07090c', 0], azul: ['Azul', '#1f4f8a', 0], verde: ['Verde', '#1f6a4a', 0], ambar: ['Âmbar', '#b8761c', 0], transparente: ['Transparente', '#9fc4d8', 1], aberto: ['Aberto', '#000000', 2] };
export const RIMS = { foto: 'Da foto', raios5: '5 raios clássica', estrela: 'Estrela 6 raios', vazada: '5 raios vazados', turbina: 'Turbina', prato: 'Prato fundo', duplo: '5 raios duplos', esportiva: 'Esportiva 10', raiada: 'Raiada', disco: 'Disco cromado', offroad: 'Off-road' };
export const TIRES = { liso: 'Pneu liso', faixa: 'Faixa vermelha', letras: 'Letras brancas', faixab: 'Faixa branca' };

/* ---------- leitura dos contornos ---------- */
function pixels(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return { c, d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; }
function rotImg(img, q, flip) { // gira em passos de 90° e espelha (para a foto de cima)
  if (!q && !flip) return img; const c = document.createElement('canvas'), sw = q % 2; c.width = sw ? img.height : img.width; c.height = sw ? img.width : img.height; const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.rotate(q * Math.PI / 2); if (flip) g.scale(-1, 1); g.drawImage(img, -img.width / 2, -img.height / 2); return c;
}
function mirror(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.translate(img.width, 0); g.scale(-1, 1); g.drawImage(img, 0, 0); return c; }
// colunas da foto de lado: topo e base do carrinho em cada ponto do comprimento
function sideProfile(P, n) {
  const top = [], bot = [], A = (x, y) => P.d[(y * P.w + x) * 4 + 3];
  for (let i = 0; i < n; i++) {
    const xc = (i + .5) / n * P.w; let st = 0, sb = 0, c = 0;
    for (const dx of [-1, 0, 1]) { const x = Math.min(P.w - 1, Math.max(0, Math.round(xc + dx * Math.max(1, P.w / n / 2)))); let a = -1, b = -1;
      for (let y = 0; y < P.h; y++) if (A(x, y) > 120) { if (a < 0) a = y; b = y; }
      if (a < 0) continue; const ta = a + 1 - A(x, a) / 255, tb = b + A(x, b) / 255; st += ta; sb += tb; c++; } // borda com precisão de fração de pixel
    top.push(c ? 1 - st / c / P.h : null); bot.push(c ? 1 - sb / c / P.h : null);
  }
  return { top: fillGaps(top, .5), bot: fillGaps(bot, 0) };
}
// foto de frente: onde ficam os pneus (bitola e largura do pneu), lidos nas linhas de baixo
function frontTrack(P) {
  const rows = [], A = (x, y) => P.d[(y * P.w + x) * 4 + 3];
  for (let y = Math.floor(P.h * .9); y < P.h - 1; y++) { const runs = []; let r0 = -1; for (let x = 0; x < P.w; x++) { const on = A(x, y) > 120; if (on && r0 < 0) r0 = x; if ((!on || x === P.w - 1) && r0 >= 0) { runs.push([r0, x]); r0 = -1; } } if (runs.length >= 2) { const a = runs[0], b = runs[runs.length - 1]; if (b[0] - a[1] > P.w * .2) rows.push({ inset: (a[0] + (P.w - 1 - b[1])) / 2 / P.w, tw: ((a[1] - a[0]) + (b[1] - b[0])) / 2 / P.w }); } }
  if (rows.length < 2) return null; const m = k => rows.reduce((s, r) => s + r[k], 0) / rows.length; return { inset: m('inset'), tw: m('tw') };
}
// linhas da foto de cima: largura e centro em cada ponto do comprimento (frente no alto da imagem)
function topProfile(P, n) {
  const hw = [], zc = [];
  for (let i = 0; i < n; i++) {
    const y = Math.min(P.h - 1, Math.round((1 - (i + .5) / n) * P.h)); let a = -1, b = -1;
    for (let x = 0; x < P.w; x++) if (P.d[(y * P.w + x) * 4 + 3] > 120) { if (a < 0) a = x; b = x; }
    hw.push(a < 0 ? null : (b - a + 1) / P.w / 2); zc.push(a < 0 ? null : ((a + b + 1) / 2) / P.w - .5);
  }
  return { hw: fillGaps(hw, .02), zc: fillGaps(zc, 0) };
}
// foto de frente: quanto da largura existe em cada altura (seção transversal)
function frontShape(P, n) {
  const f = []; let mx = 0;
  for (let j = 0; j < n; j++) { const y = Math.min(P.h - 1, Math.round((1 - (j + .5) / n) * P.h)); let a = -1, b = -1; for (let x = 0; x < P.w; x++) if (P.d[(y * P.w + x) * 4 + 3] > 120) { if (a < 0) a = x; b = x; } const v = a < 0 ? 0 : (b - a + 1) / P.w; f.push(v); if (v > mx) mx = v; }
  return smooth(f.map(v => Math.max(.12, v / (mx || 1))), 3);
}
// foto de frente/traseira: em cada coluna (de um lado ao outro), até onde vai o teto e onde começa a parte de baixo
function frontCols(P, n) {
  const t = [], b = [], A = (x, y) => P.d[(y * P.w + x) * 4 + 3];
  for (let k = 0; k < n; k++) { const x = Math.min(P.w - 1, Math.round((k + .5) / n * P.w)); let a = -1, c = -1; for (let y = 0; y < P.h; y++) if (A(x, y) > 120) { if (a < 0) a = y; c = y; } t.push(a < 0 ? null : 1 - a / P.h); b.push(c < 0 ? null : 1 - c / P.h); }
  return { t: smooth(fillGaps(t, 0), 2), b: smooth(fillGaps(b, 0), 2) };
}
// linhas retas: simplifica o contorno em poucos segmentos (Douglas-Peucker) e volta a amostrar — capô, teto e para-brisa ficam retos
function straighten(a, eps, k) { const n = a.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const rec = (i0, i1) => { let md = 0, mi = -1; const x0 = i0, y0 = a[i0], dx = i1 - i0, dy = a[i1] - y0, L = Math.hypot(dx / n, dy) || 1; for (let i = i0 + 1; i < i1; i++) { const d = Math.abs((dy * (i - x0) - dx * (a[i] - y0)) / n) / L; if (d > md) { md = d; mi = i; } } if (md > eps && mi > 0) { keep[mi] = 1; rec(i0, mi); rec(mi, i1); } };
  rec(0, n - 1); const out = a.slice(); let last = 0; for (let i = 1; i < n; i++) if (keep[i]) { for (let j = last + 1; j < i; j++) out[j] = a[last] + (a[i] - a[last]) * (j - last) / (i - last); last = i; }
  return a.map((v, i) => v + (out[i] - v) * k); }
function fillGaps(a, def) { const n = a.length; let last = null; for (let i = 0; i < n; i++) { if (a[i] == null) { let j = i; while (j < n && a[j] == null) j++; const nx = j < n ? a[j] : (last ?? def); for (let k = i; k < j; k++) a[k] = last == null ? nx : last + (nx - last) * (k - i + 1) / (j - i + 1); i = j - 1; } else last = a[i]; } return a; }
function smooth(a, it) { for (let k = 0; k < it; k++) a = a.map((v, i) => (a[Math.max(0, i - 1)] + v * 2 + a[Math.min(a.length - 1, i + 1)]) / 4); return a; }
function avgColor(P) { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < P.d.length; i += 16) if (P.d[i + 3] > 200) { r += P.d[i]; g += P.d[i + 1]; b += P.d[i + 2]; n++; } return n ? `rgb(${r / n | 0},${g / n | 0},${b / n | 0})` : '#777'; }
// rodas: onde a base encosta no chão, na metade da frente e na de trás
function findWheels(bot) {
  const n = bot.length, half = n >> 1; const lo = (a, b) => { let m = 1e9, i0 = a; for (let i = a; i < b; i++) if (bot[i] < m) { m = bot[i]; i0 = i; } let s = 0, c = 0; for (let i = a; i < b; i++) if (bot[i] < m + .03) { s += i; c++; } return (s / c + .5) / n; };
  return { wr: lo(Math.round(n * .05), half), wf: lo(half, Math.round(n * .95)) };
}
// textura sem buracos: o fundo recebe as cores vizinhas borradas (a projeção nunca pega "vazio")
function padded(img, avg) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d');
  g.fillStyle = avg; g.fillRect(0, 0, c.width, c.height);
  [24, 12, 5].forEach(b => { g.filter = `blur(${b}px)`; g.drawImage(img, 0, 0); g.drawImage(img, 0, 0); }); g.filter = 'none'; g.drawImage(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/* ---------- monta o carrinho ---------- */
export function buildCar(imgs, params = {}) {
  const prm = Object.assign({}, DEFAULT_PARAMS, migrateParams(params));
  const BX0 = Math.max(0, Math.min(1, prm.boxy ?? 0));
  const side = imgs.lado_dir || (imgs.lado_esq && mirror(imgs.lado_esq)); if (!side) return null;
  const left = imgs.lado_esq || mirror(side);
  const top = imgs.topo ? rotImg(imgs.topo, prm.topRot || 0, prm.topFlip) : null;
  const bottom = imgs.baixo ? rotImg(imgs.baixo, prm.topRot || 0, prm.topFlip) : null;
  const S = pixels(side), L = CAR_L;
  const HU = prm.hull && prm.hull.hz && prm.hull.hz.length ? prm.hull : null; // forma esculpida pelo vídeo 360°
  const H = (HU ? L * HU.hl : L * S.h / S.w) * prm.sh;
  const wImg = top || bottom, both = top && bottom;
  let W = wImg ? L * wImg.width / wImg.height : imgs.frente ? H * imgs.frente.width / imgs.frente.height : L * .42;
  if (HU) W = L * HU.wl; W = Math.min(L * .75, Math.max(L * .28, W)) * prm.sw;
  const NS = 160, NJ = 36, sym = prm.sym !== false;
  const rsH = a => Array.from({ length: NS }, (_, i) => { const f = (i + .5) / NS * a.length - .5, k = Math.max(0, Math.min(a.length - 1, Math.floor(f))), k2 = Math.min(a.length - 1, k + 1), t = Math.max(0, Math.min(1, f - k)); return a[k] * (1 - t) + a[k2] * t; });
  const sp = HU ? { top: rsH(HU.top), bot: rsH(HU.bot) } : sideProfile(S, NS), tp = wImg ? topProfile(pixels(wImg), NS) : null, bp = both ? topProfile(pixels(bottom), NS) : null;
  // foto de baixo + foto de cima: a parte de baixo do carrinho ganha a largura da foto de baixo
  const rB = bp && !HU ? smooth(bp.hw.map((v, i) => Math.max(.6, Math.min(1.3, v / Math.max(.02, tp.hw[i])))), prm.smooth + 4) : null;
  const fcF = imgs.frente ? frontCols(pixels(imgs.frente), 48) : null, fcK = imgs.tras ? frontCols(pixels(imgs.tras), 48) : null;
  const ftF = imgs.frente ? frontShape(pixels(imgs.frente), 40) : null, ftK = imgs.tras ? frontShape(pixels(imgs.tras), 40) : null, ft = ftF || ftK;
  // frente e traseira: cada ponta do carrinho usa a forma da própria foto, misturando no meio
  const hzAt = (u, yn) => { const fi = Math.max(0, Math.min(HU.ns - 1.001, u * HU.ns - .5)), fj = Math.max(0, Math.min(HU.nj - 1.001, yn * HU.nj - .5)), i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j, g = (ii, jj) => HU.hz[ii * HU.nj + jj]; return 2 * ((g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b); };
  const fshU = (u, yn) => { if (HU) return Math.max(.04, hzAt(u, yn)); if (!ftF || !ftK) return fsh(yn); const k = Math.min(39, Math.max(0, Math.floor(yn * 40))), m = Math.min(1, Math.max(0, (u - .3) / .4)); return ftK[k] * (1 - m) + ftF[k] * m; };
  const fsh = yn => { if (ft) { const k = Math.min(39, Math.max(0, Math.floor(yn * 40))); return ft[k]; } const t = (yn - .42) / .62; return Math.max(.18, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3)), 1 / 3)); };
  let topA = smooth(sp.top, prm.smooth + 1), botA = smooth(sp.bot, prm.smooth);
  let hwA = HU ? new Array(NS).fill(.5) : tp ? smooth(tp.hw, prm.smooth + 4) : Array.from({ length: NS }, (_, i) => { const u = (i + .5) / NS; return .5 * Math.pow(Math.sin(Math.PI / 2 * Math.min(1, Math.min(u, 1 - u) * 6)), .25); });
  const zcA = tp && !sym ? smooth(tp.zc, 3) : new Array(NS).fill(0); // simetria: o carrinho fica igual dos dois lados
  // pontas arredondadas: os últimos anéis fecham aos poucos (sem "aba" solta no para-choque)
  for (let e = 0; e < 4; e++) { const k = [.45, .7, .86, .95][e] + (1 - [.45, .7, .86, .95][e]) * BX0 * .9; [e, NS - 1 - e].forEach(i => { const mid = (topA[i] + botA[i]) / 2; hwA[i] *= k; topA[i] = mid + (topA[i] - mid) * (.6 + .4 * k); botA[i] = mid + (botA[i] - mid) * (.6 + .4 * k); }); }
  // tira o serrilhado do recorte também entre as linhas do contorno
  topA = smooth(topA, 1); botA = smooth(botA, 1); hwA = smooth(hwA, 1);
  const BX = BX0;
  if (BX > 0) { const srt = hwA.slice().sort((a, b) => a - b), hm = srt[Math.floor(srt.length * .8)]; hwA = hwA.map((v, i) => { const e = Math.min(i, NS - 1 - i) / NS; return e < .18 ? v + (Math.max(v, hm * .92) - v) * BX : v; }); }
  if (BX > 0) { topA = smooth(straighten(topA, .018, BX), 1); botA = smooth(straighten(botA, .025, BX), 1); hwA = smooth(straighten(hwA, .012, BX), 1); }
  const auto = findWheels(botA), wf = prm.wf ?? auto.wf, wr = prm.wr ?? auto.wr, Hraw = L * S.h / S.w;
  const wm = (prm.wmarks || []).filter(m => m && m.r > .005);
  const rW = Math.max(.25, prm.wrad ? prm.wrad * L : wm.length ? Math.min(...wm.map(m => m.r)) * L : Math.min(Hraw * .42, L * .085));
  // rodas decididas antes da carroceria: a lataria ganha a caixa de roda certinha em volta de cada pneu
  const st = prm.wstyle || 'normal', lift = rW * (st === 'grande' ? .32 : 0), rimK = prm.rim || 'foto', tireW = st === 'larga' ? 1.7 : st === 'grande' ? 1.25 : rimK === 'offroad' ? 1.35 : 1;
  let axles = (prm.axles && prm.axles.length ? prm.axles : [{ u: wf, drive: false, steer: true }, { u: wr, drive: true, steer: false }]).map(a => Object.assign({}, a));
  if (wm.length) { const used = new Set(); axles.forEach(a => { let bi = -1, bd = .12; wm.forEach((m, i) => { if (!used.has(i) && Math.abs(m.u - a.u) < bd) { bd = Math.abs(m.u - a.u); bi = i; } }); if (bi >= 0) { used.add(bi); const m = wm[bi]; a.u = m.u; a.mr = m.r * L; a.mv = m.v; } }); }
  const trk = imgs.frente ? frontTrack(pixels(imgs.frente)) : null;
  // entre-eixos: aproxima/afasta os eixos do meio do carrinho
  const WB = prm.wb ?? 1; if (WB !== 1) axles.forEach(A => { A.u = .5 + (A.u - .5) * WB; });
  axles.forEach(A => { A.u = Math.min(.97, Math.max(.03, A.u)); const i = Math.min(NS - 1, Math.max(0, Math.floor(A.u * NS))); A.rr = (A.mr || rW) * (st === 'grande' ? 1.32 : 1) * (A.sz || 1);
    A.ww = trk ? Math.max(.3, Math.min(W * .3, trk.tw * W)) * (st === 'larga' ? 1.4 : 1) : Math.max(.3, W * .16) * tireW;
    A.zo = trk ? W / 2 - trk.inset * W : hwA[i] * W * fsh(Math.min(.95, A.rr / H)) - .02; if (st === 'larga') A.zo += A.ww * .25; A.zo = Math.max(A.ww * .7, A.zo * (prm.track ?? 1) * (A.tw ?? 1)); }); // bitola (geral e por eixo)
  const clr = rW * .45 / H; botA = botA.map(v => Math.max(v, clr)); botA = smooth(botA, 2);
  if (BX > 0) { const mid = botA.slice(Math.floor(NS * .2), Math.floor(NS * .8)).sort((x, y) => x - y), bl = Math.max(clr, mid[mid.length >> 1]); botA = botA.map(v => v + (bl - v) * BX * .9); } // fundo reto: a carroceria fica nivelada nas rodas
  // anéis ao longo do comprimento
  // seção de carro de verdade: caixa da carroceria (lados retos, cantos arredondados) até a cintura e a cabine mais estreita em cima
  let tMx0 = 0; for (const v of topA) tMx0 = Math.max(tMx0, v); const bm0 = botA[NS >> 1], beltN = bm0 + (tMx0 - bm0) * .55;
  const avgF = (a, i0, i1) => { let s0 = 0; for (let k = i0; k <= i1; k++) s0 += a[k]; return s0 / (i1 - i0 + 1); };
  const cabK = ft ? Math.max(.62, Math.min(.95, avgF(ft, 32, 36) / Math.max(.2, avgF(ft, 12, 18)))) : .8;
  const crossW = (yn, tn, bn) => { const yb = Math.min(beltN, tn); if (yn <= yb) { const s0 = (yn - bn) / Math.max(.01, yb - bn); let w = 1; if (s0 < .3) { const q = (.3 - s0) / .3; w -= .14 * (1 - Math.sqrt(Math.max(0, 1 - q * q))); } if (tn - yb < .06 && s0 > .62) { const q = (s0 - .62) / .38; w -= .3 * (1 - Math.sqrt(Math.max(0, 1 - q * q))); } return w; }
    const t = (yn - yb) / Math.max(.01, tn - yb); let w = .95 - (.95 - cabK) * t; if (t > .7) { const q = (t - .7) / .3; w *= 1 - .42 * (1 - Math.sqrt(Math.max(0, 1 - q * q))); } return w; };
  const secW = (i, y) => { const u = (i + .5) / NS, f = fshU(u, y / H); return BX > 0 && !HU ? f * (1 - BX) + crossW(y / H, topA[i], botA[i]) * BX : f; };
  const R = NJ * 2 + 2, rings = [];
  const xs = i => -L / 2 + (i + .5) / NS * L;
  for (let i = 0; i < NS; i++) {
    const x = xs(i), y0 = botA[i] * H, y1 = Math.max(y0 + .05, topA[i] * H), hw = hwA[i] * W, zc = zcA[i] * W;
    const ring = [];
    const bw = j => { if (!rB) return 1; const t = j / NJ, s2 = t * t * (3 - 2 * t); return rB[i] + (1 - rB[i]) * s2; };
    for (let j = 0; j <= NJ; j++) { const y = y0 + (y1 - y0) * j / NJ; ring.push([x, y, zc + hw * bw(j) * secW(i, y)]); }
    for (let j = NJ; j >= 0; j--) { const y = y0 + (y1 - y0) * j / NJ; ring.push([x, y, zc - hw * bw(j) * secW(i, y)]); }
    rings.push(ring);
  }
  // contorno de frente e de trás: o teto e o capô seguem a curva vista de frente (cantos arredondados de verdade)
  [fcF, fcK].forEach(C => { if (!C) return; ['t', 'b'].forEach(k => { const a = C[k], n = a.length; C[k] = a.map((v, i) => (v + a[n - 1 - i]) / 2); }); }); // simétrico
  if (!HU && BX < .5 && (fcF || fcK)) { const Hm = H * Math.max(...topA), col = (C, zn) => { const f = Math.min(47, Math.max(0, zn * 48)), a = Math.floor(f), b = Math.min(47, a + 1), t = f - a; return [C.t[a] * (1 - t) + C.t[b] * t, C.b[a] * (1 - t) + C.b[b] * t]; };
    rings.forEach((r, i) => { const u = (i + .5) / NS, m = fcF && fcK ? Math.min(1, Math.max(0, (u - .3) / .4)) : fcF ? 1 : 0; r.forEach(p => { const zn = p[2] / W + .5; let tt = 0; if (fcF) tt += col(fcF, 1 - zn)[0] * m; if (fcK) tt += col(fcK, zn)[0] * (1 - m); const ym = tt * Hm; if (p[1] > ym) p[1] = Math.max(r[0][1] + .02, ym + (p[1] - ym) * .12); }); }); }
  // alisa ao longo do comprimento: tira a "trama ondulada" que vinha do serrilhado da foto
  for (let it = 0; it < 2 + Math.floor((prm.smooth || 0) / 2); it++) { const prev = rings.map(r => r.map(p => p.slice())); for (let i = 1; i < NS - 1; i++) for (let j = 0; j < R; j++) for (const k of [1, 2]) rings[i][j][k] = prev[i][j][k] * .5 + (prev[i - 1][j][k] + prev[i + 1][j][k]) * .25; }
  // pontas arredondadas (nariz e traseira em cúpula, sem tampa quadrada)
  const dome = (ri, dir) => { const r = rings[ri]; let cx = 0, cy = 0, cz = 0; r.forEach(p => { cx += p[0]; cy += p[1]; cz += p[2]; }); cx /= R; cy /= R; cz /= R; const out = []; [0, 1, 2].forEach(n => { const kz = [.8, .55, .28][n] * (1 - BX0) + [.97, .9, .62][n] * BX0, ky = (.88 + .12 * [.8, .55, .28][n]) * (1 - BX0) + [.985, .95, .8][n] * BX0, off = [.006, .012, .016][n] * (1 - BX0) + [.003, .006, .008][n] * BX0; out.push(r.map(p => [p[0] + dir * L * off, cy + (p[1] - cy) * ky, cz + (p[2] - cz) * kz])); }); return out; };
  const front = dome(NS - 1, 1), back = dome(0, -1); rings.push(...front); rings.unshift(...back.reverse());
  // caixas de roda: a lateral recua em volta de cada pneu (o pneu encaixa por dentro da lataria)
  axles.forEach(A => { const xa = -L / 2 + A.u * L, ya = A.rr - lift, Rr = A.rr * 1.1, inner = A.zo - A.ww * 1.06; rings.forEach(r => r.forEach(p => { const dx = p[0] - xa, dy = p[1] - ya; if (dx * dx + dy * dy < Rr * Rr && Math.abs(p[2]) > inner) { const f = Math.min(1, (Rr - Math.hypot(dx, dy)) / (A.rr * .12)); p[2] = Math.sign(p[2]) * (Math.abs(p[2]) + (inner - Math.abs(p[2])) * f); } })); });
  const pos = [], idx = [], NR = rings.length; rings.forEach(r => r.forEach(p => pos.push(...p)));
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R, c = (i + 1) * R + j, d = (i + 1) * R + (j + 1) % R; idx.push(a, c, b, b, c, d); }
  // tampas da frente e de trás (viradas para fora: antes ficavam do avesso e pareciam um quadrado vazado)
  [[0, -1], [NR - 1, 1]].forEach(([i, s]) => { let cx = 0, cy = 0, cz = 0; for (let j = 0; j < R; j++) { cx += pos[(i * R + j) * 3]; cy += pos[(i * R + j) * 3 + 1]; cz += pos[(i * R + j) * 3 + 2]; } const ci = pos.length / 3; pos.push(cx / R + s * .02, cy / R, cz / R); for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; s > 0 ? idx.push(b, a, ci) : idx.push(a, b, ci); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  geo.setAttribute('pos0', new THREE.Float32BufferAttribute(pos.slice(), 3)); // a pintura acompanha a superfície quando ela é esculpida
  geo.setAttribute('gloss', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(prm.shine), 1));
  geo.computeVertexNormals();
  // vidros que fazem sentido: janelas laterais na cabine (acima da cintura, entre as colunas), para-brisa e vidro traseiro inclinados
  { const Pg = geo.attributes.position, Ng = geo.attributes.normal, n = Pg.count, gw = new Float32Array(n), cabT = beltN + (tMx0 - beltN) * .5; let c0 = -1, c1 = -1; for (let i = 0; i < NS; i++) if (topA[i] > cabT) { if (c0 < 0) c0 = i; c1 = i; }
    if (c0 >= 0) { const u0 = (c0 + .5) / NS, u1 = (c1 + .5) / NS, um = (u0 + u1) / 2, longCab = u1 - u0 > .26;
      for (let v = 0; v < n; v++) { const x = Pg.getX(v), y = Pg.getY(v), z = Pg.getZ(v), nx = Ng.getX(v), ny = Ng.getY(v), nz = Ng.getZ(v), u = (x + L / 2) / L, yn = y / H, i = Math.min(NS - 1, Math.max(0, Math.floor(u * NS))), tn = topA[i];
        if (yn < beltN + .035 || ny > .93 || tn < beltN + .07) continue;
        if (Math.abs(nz) > .5 && yn < tn - .055 && u > u0 + .015 && u < u1 - .015 && !(longCab && Math.abs(u - um) < .014)) gw[v] = 1;
        else if (ny > .12 && Math.abs(nx) > .22 && Math.abs(z) < W * .34 && yn < tn - .012 && ((nx > 0 && u > um) || (nx < 0 && u < um))) gw[v] = 1; } }
    geo.setAttribute('gw', new THREE.Float32BufferAttribute(gw, 1)); }
  // volume pintado na foto: mais volumoso cresce, mais rebaixado afunda (a pintura acompanha pelo pos0)
  const m2S = imgs.m2_lado_dir || (imgs.m2_lado_esq && mirror(imgs.m2_lado_esq)), m2T = top && imgs.m2_topo ? rotImg(imgs.m2_topo, prm.topRot || 0, prm.topFlip) : null;
  if (m2S || m2T) {
    const rd = im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.filter = 'blur(' + Math.max(2, im.width / 90) + 'px)'; g.drawImage(im, 0, 0); return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; };
    const sd = m2S && rd(m2S), td = m2T && rd(m2T), Pp = geo.attributes.position, Nn = geo.attributes.normal, smp = (M, u, v, ch) => { const x = Math.min(M.w - 1, Math.max(0, Math.round(u * (M.w - 1)))), y = Math.min(M.h - 1, Math.max(0, Math.round((1 - v) * (M.h - 1)))); return M.d[(y * M.w + x) * 4 + ch] / 255; };
    for (let i = 0; i < Pp.count; i++) {
      const x = Pp.getX(i), y = Pp.getY(i), z = Pp.getZ(i), nx = Nn.getX(i), ny = Nn.getY(i), nz = Nn.getZ(i), ux = (x + L / 2) / L, vy = y / H; let up = 0, dn = 0, wt = 0;
      if (sd) { const ws = Math.abs(nz) + .3; up += smp(sd, ux, vy, 1) * ws; dn += smp(sd, ux, vy, 2) * ws; wt += ws; }
      if (td && ny > 0) { const ws = ny * 1.5, uz = (z + W / 2) / W; up += smp(td, uz, ux, 1) * ws; dn += smp(td, uz, ux, 2) * ws; wt += ws; }
      const amt = wt ? (up - dn) / wt * W * .22 : 0; if (amt) Pp.setXYZ(i, x + nx * amt, y + ny * amt, z + nz * amt);
    }
    geo.computeVertexNormals();
  }
  // partes fundas desenhadas (caçamba, banheira de jipe, pá de trator): o teto daquela área desce até o fundo
  if ((prm.deep || []).length) {
    const RW = 256, RH = 160, cv = document.createElement('canvas'); cv.width = RW; cv.height = RH; const cg = cv.getContext('2d', { willReadFrequently: true });
    const Pp = geo.attributes.position, Nn = geo.attributes.normal, NB = 160, maxZ = new Float32Array(NB);
    for (let i = 0; i < Pp.count; i++) { const b = Math.max(0, Math.min(NB - 1, Math.floor((Pp.getX(i) + L / 2) / L * NB))); maxZ[b] = Math.max(maxZ[b], Math.abs(Pp.getZ(i))); }
    prm.deep.forEach(dp => { if (!dp.n || dp.n.length < 3) return; cg.clearRect(0, 0, RW, RH); cg.fillStyle = '#fff'; cg.beginPath(); const n = dp.n, P = q => [q.x * RW, (1 - q.y) * RH];
      cg.moveTo(...P(n[0])); for (let i = 0; i < n.length; i++) { const a = n[i], b = n[(i + 1) % n.length]; cg.bezierCurveTo(a.x * RW + a.hx * RW, (1 - a.y) * RH - a.hy * RH, b.x * RW - b.hx * RW, (1 - b.y) * RH + b.hy * RH, ...P(b)); } cg.fill();
      const d = cg.getImageData(0, 0, RW, RH).data, col = new Float32Array(RW).fill(-1), colTop = new Float32Array(RW).fill(-1);
      for (let x = 0; x < RW; x++) for (let y = 0; y < RH; y++) if (d[(y * RW + x) * 4 + 3] > 127) { const v = 1 - y / RH; if (col[x] < 0 || v < col[x]) col[x] = v; if (v > colTop[x]) colTop[x] = v; }
      const wIn = Math.max(.2, Math.min(.95, dp.w ?? .8));
      for (let i = 0; i < Pp.count; i++) { const x = Pp.getX(i), y = Pp.getY(i), z = Pp.getZ(i), ux = (x + L / 2) / L, cx = Math.round(ux * (RW - 1)); if (cx < 0 || cx >= RW || col[cx] < 0) continue;
        const vy = y / H, b = Math.max(0, Math.min(NB - 1, Math.floor(ux * NB))), mz = maxZ[b] || 1; if (Nn.getY(i) < .2 || vy < col[cx] + .01 || vy > colTop[cx] + .08 || Math.abs(z) > mz * wIn) continue;
        Pp.setY(i, col[cx] * H); }
    });
    geo.computeVertexNormals();
  }
  // relevo pela luz e sombra da foto (como um "LiDAR" de brinquedo): o que é escuro afunda, o que brilha sobe
  if ((prm.relief || 0) > .01) {
    const det = im => { const w = 256, h = Math.max(8, Math.round(256 * im.height / im.width)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.filter = 'blur(2.5px)'; g.drawImage(im, 0, 0, w, h); const a = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.filter = 'blur(14px)'; g.drawImage(im, 0, 0, w, h); const b = g.getImageData(0, 0, w, h).data; const out = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const la = a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11, lb = b[i * 4] * .3 + b[i * 4 + 1] * .59 + b[i * 4 + 2] * .11; { const v = (la - lb) / 45; out[i] = a[i * 4 + 3] > 200 && b[i * 4 + 3] > 200 ? Math.max(-1, Math.min(1, Math.sign(v) * Math.max(0, Math.abs(v) - .18))) : 0; } } return { d: out, w, h }; };
    const DS = det(side), DT = top ? det(top) : null, DB = bottom ? det(bottom) : null, DF = imgs.frente ? det(imgs.frente) : null, DK = imgs.tras ? det(imgs.tras) : null, Pp = geo.attributes.position, Nn = geo.attributes.normal, P0 = geo.attributes.pos0, k = (prm.relief || 0) * W * .035;
    const sm = (M, u, v) => { const x = Math.min(M.w - 1, Math.max(0, Math.round(u * (M.w - 1)))), y = Math.min(M.h - 1, Math.max(0, Math.round((1 - v) * (M.h - 1)))); return M.d[y * M.w + x]; };
    for (let i = 0; i < Pp.count; i++) { const nx = Nn.getX(i), ny = Nn.getY(i), nz = Nn.getZ(i), ux = (P0.getX(i) + L / 2) / L, vy = P0.getY(i) / H, uz = (P0.getZ(i) + W / 2) / W; let h = sm(DS, ux, vy) * Math.pow(Math.abs(nz), 1.5); if (DT && ny > 0) h += sm(DT, uz, ux) * Math.pow(ny, 1.5); if (DB && ny < 0) h += sm(DB, 1 - uz, ux) * Math.pow(-ny, 1.5); if (DF && nx > 0) h += sm(DF, 1 - uz, vy) * Math.pow(nx, 1.5); if (DK && nx < 0) h += sm(DK, uz, vy) * Math.pow(-nx, 1.5); if (h) Pp.setXYZ(i, Pp.getX(i) + nx * h * k, Pp.getY(i) + ny * h * k, Pp.getZ(i) + nz * h * k); }
    geo.computeVertexNormals();
  }
  // lapidar a lataria: alisamento que não encolhe (Taubin) — tira o efeito enrugado/amassado
  if ((prm.polish || 0) > 0) {
    const Pp = geo.attributes.position, n = Pp.count, I = geo.index.array, nb = Array.from({ length: n }, () => new Set());
    for (let k = 0; k < I.length; k += 3) { const a = I[k], b = I[k + 1], c = I[k + 2]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    const NB = nb.map(x => [...x]), arr = Pp.array, tmp = new Float32Array(arr.length);
    const pass = f => { for (let i = 0; i < n; i++) { const L = NB[i]; if (!L.length) { tmp[i * 3] = arr[i * 3]; tmp[i * 3 + 1] = arr[i * 3 + 1]; tmp[i * 3 + 2] = arr[i * 3 + 2]; continue; } let x = 0, y = 0, z = 0; for (const j of L) { x += arr[j * 3]; y += arr[j * 3 + 1]; z += arr[j * 3 + 2]; } const m = L.length; tmp[i * 3] = arr[i * 3] + f * (x / m - arr[i * 3]); tmp[i * 3 + 1] = arr[i * 3 + 1] + f * (y / m - arr[i * 3 + 1]); tmp[i * 3 + 2] = arr[i * 3 + 2] + f * (z / m - arr[i * 3 + 2]); } arr.set(tmp); };
    for (let it = 0; it < Math.round(prm.polish * 4); it++) { pass(.5); pass(-.53); }
    Pp.needsUpdate = true; geo.computeVertexNormals();
  }
  // pintura: as fotos projetadas de seis direções e misturadas pela inclinação da superfície
  const avg = prm.color || avgColor(S), base = new THREE.Color(avg);
  const stk = (k, img) => STICKERS.bake ? STICKERS.bake(k, img, prm.stickers) : img;
  const tex = { R: padded(stk('lado_dir', side), avg), L: padded(stk('lado_esq', left), avg), T: top ? padded(stk('topo', top), avg) : null, B: bottom ? padded(bottom, avg) : null, F: imgs.frente ? padded(stk('frente', imgs.frente), avg) : null, K: imgs.tras ? padded(stk('tras', imgs.tras), avg) : null };
  const empty = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); empty.needsUpdate = true;
  const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true;
  // máscaras desenhadas na foto: R = vidro, G = vazado, B = caixa de roda (vira sombra escura atrás da roda 3D)
  // todas as marcas da foto num só "atlas" (6 quadros): lado dir., lado esq., cima, frente, trás e farol/volume.
  // Os quadros são levemente borrados: a borda do vidro e do vazado fica lisa, sem serrilhado.
  // frente/trás: vidro (R) e vazado (G) da marca principal + farol/lanterna (vai para o B)
  const fbMask = (a, b) => { if (!a && !b) return null; const im = a || b, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); if (a) g.drawImage(a, 0, 0, c.width, c.height);
    if (b) { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(b, 0, 0, c.width, c.height); const bd = tg.getImageData(0, 0, c.width, c.height).data, o = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < bd.length; i += 4) o.data[i + 2] = bd[i]; g.putImageData(o, 0, 0); }
    return c; };
  const TW = 768, TH = 384, atlas = document.createElement('canvas'); atlas.width = TW * 3; atlas.height = TH * 2; const ag = atlas.getContext('2d'); ag.fillStyle = '#000'; ag.fillRect(0, 0, atlas.width, atlas.height);
  const tile = (t, src, marks) => { if (!src && !(marks && marks.length)) return 0; const x0 = (t % 3) * TW, y0 = (1 - Math.floor(t / 3)) * TH; ag.save(); ag.beginPath(); ag.rect(x0, y0, TW, TH); ag.clip(); ag.filter = 'blur(2.5px)'; if (src) ag.drawImage(src, x0, y0, TW, TH);
    if (marks) { ag.globalCompositeOperation = 'lighter'; ag.fillStyle = '#0000ff'; marks.forEach(m => { ag.beginPath(); ag.ellipse(x0 + m.u * TW, y0 + (1 - m.v) * TH, m.r * TW * 1.1, m.r * side.width / side.height * TH * 1.1, 0, 0, 7); ag.fill(); }); }
    ag.restore(); return 1; };
  const sR = imgs.m_lado_dir || (imgs.m_lado_esq && mirror(imgs.m_lado_esq)), hmR = tile(0, sR, wm), hmL = tile(1, imgs.m_lado_esq || null, imgs.m_lado_esq ? wm.map(m => ({ u: 1 - m.u, v: m.v, r: m.r })) : null);
  const hmT = top && imgs.m_topo ? tile(2, rotImg(imgs.m_topo, prm.topRot || 0, prm.topFlip)) : 0, hmF = tile(3, fbMask(imgs.m_frente, imgs.m2_frente)), hmK = tile(4, fbMask(imgs.m_tras, imgs.m2_tras)), hm2 = tile(5, m2S || null);
  const anyM = hmR || hmL || hmT || hmF || hmK || hm2, mA = anyM ? new THREE.CanvasTexture(atlas) : null; if (mA) { mA.generateMipmaps = false; mA.minFilter = THREE.LinearFilter; }
  const GL = GLASS[prm.glass] || GLASS.fume, gMode = GL[2] === 0 && prm.glassSee ? 1 : GL[2], see = gMode > 0 || !!prm.hasOpen;
  const U = { uL: { value: L }, uW: { value: W }, uH: { value: H }, uBase: { value: base }, uBottom: { value: new THREE.Color('#2a2a2d') } };
  ['R', 'L', 'T', 'B', 'F', 'K'].forEach(k => { U['t' + k] = { value: tex[k] || empty }; U['h' + k] = { value: tex[k] ? 1 : 0 }; });
  Object.assign(U, { mA: { value: mA || none }, hmR: { value: hmR }, hmL: { value: hmL }, hmT: { value: hmT }, hmF: { value: hmF }, hmK: { value: hmK }, hm2: { value: hm2 }, uGlass: { value: new THREE.Color(prm.glassColor || GL[1]) }, uGMode: { value: gMode } });
  // linha da cintura e cabine (onde ficam os vidros), lidas do contorno de lado
  let tMax = 0; for (let i = 0; i < NS; i++) tMax = Math.max(tMax, topA[i]);
  const bMid = botA[NS >> 1], belt = bMid + (tMax - bMid) * .55; let c0 = -1, c1 = -1; for (let i = 0; i < NS; i++) if (topA[i] > belt + (tMax - belt) * .55) { if (c0 < 0) c0 = i; c1 = i; }
  const cab = { u0: (Math.max(0, c0) + .5) / NS, u1: (Math.max(0, c1) + .5) / NS, belt, roof: tMax };
  const SK = { fechada: 0, armacao: 1, gaiola: 2, conversivel: 3, esqueleto: 4 }[prm.struct] || 0;
  const seeAll = see || SK > 0;
  // alinhamento de cada foto (mover, tamanho, girar, espelhar), feito direto no 3D
  const AL = prm.align || {}, alv = (k, neg) => { const a = AL[k] || {}; return [new THREE.Vector4((a.ox || 0) * (neg ? -1 : 1), a.oy || 0, a.sx || 1, a.sy || 1), new THREE.Vector2((a.r || 0) * (neg ? -1 : 1), a.f ? 1 : 0)]; };
  const AV = [alv('lado_dir'), imgs.lado_esq ? alv('lado_esq') : alv('lado_dir', true), alv('topo'), alv('baixo'), alv('frente'), alv('tras')];
  Object.assign(U, { uAl: { value: AV.map(a => a[0]) }, uAm: { value: AV.map(a => a[1]) }, uStruct: { value: SK }, uWin: { value: new THREE.Vector4(cab.u0, cab.u1, cab.belt, cab.roof) }, uMetal: { value: SK === 4 ? 1 : 0 }, uGeo: { value: prm.glassGeo !== false && !HU ? 1 : 0 } });
  const makeMat = (inner, skin) => {
    const UU = Object.assign({}, U, { uInner: { value: inner === 2 ? 2 : inner ? 1 : 0 }, uSkin: { value: skin ? 1 : 0 }, uSideN: { value: prm.made ? 1 : 0 }, uGA: { value: prm.glass === 'transparente' ? .26 : prm.glass === 'aberto' ? 0 : .58 } });
    const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: .2, roughness: .5, clearcoat: 1, clearcoatRoughness: .1, side: seeAll || skin ? THREE.DoubleSide : THREE.FrontSide });
    m.userData.U = UU;
    if (skin) Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    m.customProgramCacheKey = () => skin ? 'carglass' : 'carbody';
    m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, UU);
    sh.vertexShader = 'attribute vec3 pos0; attribute float gloss; attribute float gw; varying vec3 vPL; varying vec3 vNL; varying float vGl; varying float vGw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPL = pos0; vNL = normal; vGl = gloss; vGw = gw;');
    sh.fragmentShader = `varying vec3 vPL; varying vec3 vNL; varying float vGl; varying float vGw; uniform float uGeo; uniform float uL,uW,uH,hR,hL,hT,hB,hF,hK; uniform vec3 uBase,uBottom,uGlass; uniform float hmR,hmL,hmT,hmF,hmK,hm2,uGMode,uInner,uStruct,uMetal,uSkin,uGA,uSideN; uniform vec4 uWin; uniform vec4 uAl[6]; uniform vec2 uAm[6]; uniform sampler2D tR,tL,tT,tB,tF,tK,mA;
vec3 tileS(float t, vec2 uv) { uv = clamp(uv, .004, .996); return texture2D(mA, (vec2(mod(t, 3.), floor(t / 3.)) + uv) / vec2(3., 2.)).rgb; }
vec2 xf(vec2 uv, vec4 a, vec2 b) { uv -= .5; uv -= a.xy; uv /= a.zw; float c = cos(b.x), s = sin(b.x); uv = vec2(c * uv.x + s * uv.y, -s * uv.x + c * uv.y); if (b.y > .5) uv.x = -uv.x; return uv + .5; }
` +
      sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
      vec3 nn = uInner > .5 && uInner < 1.5 ? -normalize(vNL) : normalize(vNL); vec3 p = vPL;
      float ux = clamp((p.x + uL*.5)/uL, 0., 1.), vy = clamp(p.y/uH, 0., 1.), uz = clamp((p.z + uW*.5)/uW, 0., 1.);
      vec2 cR = xf(vec2(ux, vy), uAl[0], uAm[0]), cL = xf(vec2(1.-ux, vy), uAl[1], uAm[1]), cT = xf(vec2(uz, ux), uAl[2], uAm[2]), cB = xf(vec2(1.-uz, ux), uAl[3], uAm[3]), cF = xf(vec2(1.-uz, vy), uAl[4], uAm[4]), cK = xf(vec2(uz, vy), uAl[5], uAm[5]);
      // estrutura: janelas abertas (armação/gaiola/esqueleto) ou teto cortado (conversível)
      float inU = smoothstep(uWin.x, uWin.x + .03, ux) * (1. - smoothstep(uWin.y - .03, uWin.y, ux)), inY = smoothstep(uWin.z + .03, uWin.z + .06, vy) * (1. - smoothstep(uWin.w - .07, uWin.w - .04, vy));
      float midU = (uWin.x + uWin.y) * .5, pil = 1. - smoothstep(.018, .03, abs(ux - midU));
      float winS = inU * inY * step(.35, abs(nn.z)) * (1. - pil);
      float inUw = smoothstep(uWin.x - .1, uWin.x - .06, ux) * (1. - smoothstep(uWin.y + .06, uWin.y + .1, ux));
      float winF = step(.3, abs(nn.x)) * step(nn.y, .85) * inY * inUw * (1. - smoothstep(.36, .42, abs(uz - .5)));
      if (uStruct > .5 && uStruct < 2.5 || uStruct > 3.5) { if (max(winS, winF) > .5) discard; }
      if (uStruct > 2.5 && uStruct < 3.5 && vy > uWin.z + .05 && ux > uWin.x - .06 && ux < uWin.y + .06) discard;
      float wR = pow(max(nn.z,0.),2.)*hR, wL = pow(max(-nn.z,0.),2.)*hL, wT = pow(max(nn.y,0.),2.)*hT, wB = pow(max(-nn.y,0.),2.)*hB, wF = pow(max(nn.x,0.),2.)*hF, wK = pow(max(-nn.x,0.),2.)*hK;
      float upB = hT < .5 ? pow(max(nn.y,0.), 1.5) : 0.;
      if (hF < .5) { float fx = max(nn.x,0.); wR += fx*.5*step(0.,p.z); wL += fx*.5*step(p.z,0.); }
      if (hK < .5) { float kx = max(-nn.x,0.); wR += kx*.5*step(0.,p.z); wL += kx*.5*step(p.z,0.); }
      vec3 acc = vec3(0.); float ws = 0.;
      acc += texture2D(tR, cR).rgb*wR; ws += wR;
      acc += texture2D(tL, cL).rgb*wL; ws += wL;
      acc += texture2D(tT, cT).rgb*wT; ws += wT;
      acc += texture2D(tB, cB).rgb*wB; ws += wB;
      acc += texture2D(tF, cF).rgb*wF; ws += wF;
      acc += texture2D(tK, cK).rgb*wK; ws += wK;
      acc += uBase*upB*1.6; ws += upB*1.6;
      float under = max(-nn.y,0.)*(1.-hB);
      vec3 col = ws > .001 ? acc/ws : uBase; col = mix(col, uBottom, under*under);
      vec3 mS = vec3(0.);
      if (p.z < 0. && hmL > .5) mS = tileS(1., cL); else if (hmR > .5) mS = tileS(0., cR);
      vec3 mk = mS; float opX = mS.g; if (uSideN > .5) mk.r *= smoothstep(.2, .45, abs(nn.z)); float fa = hm2 > .5 ? tileS(5., cR).r * (1. - step(.75, nn.y)) : 0.;
      if (hmT > .5) { vec3 tq = tileS(2., cT); mk = mix(mk, tq, smoothstep(.5, .85, nn.y)); opX = max(opX * (1. - smoothstep(.6, .9, nn.y)), tq.g * smoothstep(.3, .6, nn.y)); }
      if (hmF > .5) { vec3 f = tileS(3., cF); float wf = smoothstep(.45, .8, nn.x); mk.rg = mix(mk.rg, f.rg, wf); fa = max(fa, f.b * wf); opX = max(opX * (1. - wf), f.g * smoothstep(.2, .5, nn.x)); }
      if (hmK > .5) { vec3 f = tileS(4., cK); float wk = smoothstep(.45, .8, -nn.x); mk.rg = mix(mk.rg, f.rg, wk); fa = max(fa, f.b * wk); opX = max(opX * (1. - wk), f.g * smoothstep(.2, .5, -nn.x)); }
      float gGl = uGeo > .5 ? smoothstep(.35, .65, vGw) : smoothstep(.38, .62, mk.r), gOp = opX, gAr = smoothstep(.3, .7, mS.b) * (1. - step(.7, abs(nn.y))) * (1. - smoothstep(.45, .8, abs(nn.x)));
      if (gOp > .5) discard;
      // casca de vidro: vidro liso e transparente + borracha da janela (borda suave, sem serrilhado)
      float gEw = fwidth(gGl) * 1.6 + .002, gIn = smoothstep(.5 - gEw * .5, .5 + gEw, gGl), gSeal = (1. - smoothstep(0., gEw * 1.3, abs(gGl - .5))) * step(.02, gGl);
      if (uSkin > .5) { if (gGl < .02 || gl_FrontFacing == false && uGA < .01) discard; }
      if (uSkin < .5 && gGl > .5 && (uGMode > .5 || uStruct > .5)) discard;
      if (uSkin > .5) col = mix(uGlass * .75 + vec3(.04), vec3(.025), gSeal); else
      col = mix(col, uGlass + col * .12, gGl * .88); col = mix(col, vec3(.035), gAr * .9);
      float gFa = smoothstep(.3, .7, fa); vec3 lampC = clamp(col * 1.25 + .18, 0., 1.); col = mix(col, lampC, gFa * .8);
      col = mix(col, vec3(.72, .74, .77) + (col - vec3(dot(col, vec3(.33)))) * .1, uMetal * .9);
      if (uInner > 1.5) col = col * .78; else if (uInner > .5) col = mix(col * .5, vec3(.16, .16, .17), .45);
      if (!gl_FrontFacing && uSkin < .5 && uInner < 1.5) col = vec3(.05, .045, .04);
      vec4 diffuseColor = vec4(col, uSkin > .5 ? max(gIn * uGA, gSeal * .95) : opacity);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += lampC * gFa * 1.4;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.82, .1, vGl), .03, gGl); if (uSkin > .5) roughnessFactor = mix(.04, .5, gSeal); roughnessFactor = mix(roughnessFactor, .9, gAr); roughnessFactor = mix(roughnessFactor, .32, uMetal);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(.28 * vGl * (1. - gGl), .9, uMetal);')
      .replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = max(vGl, gGl) * (1. - uMetal * .7);'));
    };
    return m;
  };
  const mat = makeMat(false);
  const g = new THREE.Group(), body = new THREE.Mesh(geo, mat); body.castShadow = true; body.receiveShadow = true; g.add(body);
  g.userData.body = body; body.userData.dims = { L, W, H };
  (prm.extr || []).forEach(e => { if (!e.n || e.n.length < 3) return; const sh = new THREE.Shape(), n = e.n, PX = q => [-L / 2 + q.x * L, q.y * H];
    sh.moveTo(...PX(n[0])); for (let i = 0; i < n.length; i++) { const a = n[i], b = n[(i + 1) % n.length]; sh.bezierCurveTo(-L / 2 + (a.x + a.hx) * L, (a.y + a.hy) * H, -L / 2 + (b.x - b.hx) * L, (b.y - b.hy) * H, ...PX(b)); }
    const dz = Math.max(.05, (e.w ?? .3) * W), bv = Math.min(dz * .2, W * .03), eg = new THREE.ExtrudeGeometry(sh, { depth: dz - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .8, bevelSegments: 3, curveSegments: 14 }); eg.translate(0, 0, -(dz - bv * 2) / 2);
    const em = new THREE.MeshPhysicalMaterial({ color: e.c || '#c9ccd2', metalness: e.metal ? .8 : .2, roughness: .35, clearcoat: .6 });
    const zs = Math.abs(e.z || 0) > .02 ? [1, -1] : [0]; zs.forEach(k => { const me = new THREE.Mesh(eg, em); me.position.z = k * (e.z || 0) * W / 2; me.castShadow = true; me.userData.extr = true; body.add(me); }); });
  if (gMode > 0 && SK === 0) { const sk = new THREE.Mesh(geo, makeMat(false, true)); sk.renderOrder = 2; sk.raycast = () => { }; sk.userData.glassSkin = true; body.add(sk); body.userData.skin = sk; }
  (prm.sculpt || []).forEach(d => { applyDab(body, d, true); if (sym && Math.abs(d.p[2]) > .03) applyDab(body, mirrorDab(d), true); }); if ((prm.sculpt || []).length) geo.computeVertexNormals();
  // chapa com espessura: uma segunda casca por dentro (não fica fina como papel quando abre janela ou vazado)
  if (seeAll) {
    const t = Math.max(.02, (prm.thick ?? .08) * W), ig = new THREE.BufferGeometry(), P0 = geo.attributes.position, N0 = geo.attributes.normal, ip = new Float32Array(P0.count * 3);
    geo.computeBoundingBox(); const bb = geo.boundingBox, yc = (bb.min.y + bb.max.y) / 2, kx = Math.max(.6, 1 - 2 * t / L), ky = Math.max(.6, 1 - 2 * t / Math.max(.1, bb.max.y - bb.min.y)), kz = Math.max(.5, 1 - 2 * t / W);
    // casca de dentro encolhida para o meio (nunca atravessa a lataria nas quinas)
    for (let i = 0; i < P0.count; i++) { ip[i * 3] = P0.getX(i) * kx; ip[i * 3 + 1] = yc + (P0.getY(i) - yc) * ky; ip[i * 3 + 2] = P0.getZ(i) * kz; }
    const I = geo.index.array, ri = new Uint32Array(I.length); for (let k = 0; k < I.length; k += 3) { ri[k] = I[k]; ri[k + 1] = I[k + 2]; ri[k + 2] = I[k + 1]; }
    ig.setAttribute('position', new THREE.BufferAttribute(ip, 3)); ig.setAttribute('pos0', geo.attributes.pos0); ig.setAttribute('gloss', geo.attributes.gloss); ig.setIndex(new THREE.BufferAttribute(ri, 1)); ig.computeVertexNormals();
    const inner = new THREE.Mesh(ig, makeMat(true)); inner.castShadow = true; inner.receiveShadow = true; inner.raycast = () => { }; body.add(inner); body.userData.inner = inner;
    // espessura da chapa: camadas entre a casca de fora e a de dentro formam a "parede" na beira dos vazados e janelas
    const NL = Math.max(3, Math.min(8, Math.round(t / (W * .012)))), em = makeMat(2);
    for (let l = 1; l <= NL; l++) { const f = l / (NL + 1), lp = new Float32Array(P0.count * 3); for (let i = 0; i < lp.length; i++) lp[i] = P0.array[i] + (ip[i] - P0.array[i]) * f;
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('normal', geo.attributes.normal); lg.setAttribute('pos0', geo.attributes.pos0); lg.setAttribute('gloss', geo.attributes.gloss); lg.setIndex(geo.index);
      const lm = new THREE.Mesh(lg, em); lm.raycast = () => { }; lm.userData.edgeLayer = true; body.add(lm); }
  }
  // gaiola tubular por cima da armação
  const cageG = new THREE.Group(); g.add(cageG);
  if (SK === 2) {
    const tubeM = new THREE.MeshStandardMaterial({ color: '#b9bcc2', metalness: .9, roughness: .3 }), rT = W * .035, yB = cab.belt * H, yR = cab.roof * H - rT * 1.5;
    const zAt = (u, y) => { const i = Math.min(NS - 1, Math.max(0, Math.floor(u * NS))); return hwA[i] * W * fshU(u, y / H) * .86; }, X = u => -L / 2 + u * L, u0 = cab.u0, u1 = cab.u1, um = (u0 + u1) / 2, du = u1 - u0;
    const tube = (a, b) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rT, d.length(), 10), tubeM); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; cageG.add(m); };
    const V3 = (u, y, s) => new THREE.Vector3(X(u), y, s * zAt(u, y));
    [-1, 1].forEach(s => { const aT = V3(u1 - du * .18, yR, s), cT = V3(u0 + du * .15, yR, s); tube(V3(u1, yB, s), aT); tube(V3(u0, yB, s), cT); tube(aT, cT); tube(V3(um, yB, s), V3(um, yR, s)); tube(V3(u0 + du * .08, yB, s), V3(um, (yB + yR) / 2, s)); tube(V3(um, (yB + yR) / 2, s), V3(u1 - du * .06, yB, s)); tube(V3(u0, yB, s), V3(u1, yB, s)); });
    [u1 - du * .18, um, u0 + du * .15].forEach(u => tube(V3(u, yR, 1), V3(u, yR, -1)));
  }
  // rodas de verdade (giram): a face de cada roda é recortada da própria foto de lado
  const wheelTex = (img, u, mir, A) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g2 = c.getContext('2d'); const r0 = (A && A.mr) || rW, pxR = r0 / L * img.width, cx = (mir ? 1 - u : u) * img.width, cy = A && A.mv != null ? img.height * (1 - A.mv) : img.height * (1 - rW / Hraw); g2.beginPath(); g2.arc(64, 64, 64, 0, 7); g2.clip(); g2.fillStyle = '#151515'; g2.fillRect(0, 0, 128, 128); g2.drawImage(img, cx - pxR, cy - pxR, pxR * 2, pxR * 2, 0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tire = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .6 }), wheels = [];
  body.position.y = lift; cageG.position.y = lift;
  axles.forEach((A, ai) => [1, -1].forEach(s => {
    const u = A.u, x = -L / 2 + u * L, rr = A.rr, wWidth = A.ww;
    const w = new THREE.Group(); w.position.set(x, rr, s * (A.zo - wWidth / 2)); // pneu encostado por dentro da lataria
    const libW = prm.libWheel && getCached(prm.libWheel);
    if (libW) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, wWidth * .96, 32), tire); tr.rotation.x = Math.PI / 2; tr.castShadow = true; w.add(tr); const lw = libW.clone(true), k = rr * 2 * .84; lw.scale.set(k, k, (s > 0 ? 1 : -1) * Math.max(wWidth * 1.02, k * libW.userData.t) / libW.userData.t); w.add(lw); w.userData = { steer: !!A.steer, drive: !!A.drive, axle: ai, side: s, r: rr }; g.add(w); wheels.push(w); return; }
    const tk = prm.tire || 'liso', side_ = tk === 'liso' ? tire : new THREE.MeshStandardMaterial({ map: tireTex(tk), roughness: .6 }); const t = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, wWidth, 32), [tire, side_, side_]); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
    const fromPhoto = rimK === 'foto' && (A.mr || (ai < 2 && !A.added)); // rodas originais: face recortada da foto; as outras ganham calota
    const face = new THREE.Mesh(new THREE.CircleGeometry(rr * (fromPhoto ? .995 : rimK === 'offroad' ? .62 : .74), 28), new THREE.MeshStandardMaterial({ map: fromPhoto ? wheelTex(s > 0 ? side : left, u, s < 0, A) : rimTex(rimK === 'foto' ? 'raios5' : rimK), roughness: .35, metalness: fromPhoto ? .3 : .85 }));
    face.position.z = s * (wWidth / 2 + .01); if (s < 0) face.rotation.y = Math.PI; w.add(face);
    w.userData = { steer: !!A.steer, drive: !!A.drive, axle: ai, side: s, r: rr };
    g.add(w); wheels.push(w);
    // roda para fora da lataria: semieixo e braço de suspensão ligando ao carrinho
    const inn = A.zo - wWidth, bodyZ = W * .36; if (inn > bodyZ + .05) { const len = inn - bodyZ + .1, ax = new THREE.Mesh(new THREE.CylinderGeometry(rr * .12, rr * .12, len, 10), new THREE.MeshStandardMaterial({ color: '#3a3d42', metalness: .8, roughness: .35 })); ax.rotation.x = Math.PI / 2; ax.position.set(x, rr, s * (bodyZ + len / 2 - .05)); ax.castShadow = true; g.add(ax);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(rr * .28, rr * .1, len), new THREE.MeshStandardMaterial({ color: '#1e2024', metalness: .6, roughness: .5 })); arm.position.set(x, rr * .55, s * (bodyZ + len / 2 - .05)); arm.rotation.x = s * Math.atan2(rr * .35, len); g.add(arm); }
  }));
  // interior (bancos, volante, painel) aparece pelos vidros transparentes, abertos ou vazados
  const topAt = u => { const i = Math.min(NS - 1, Math.max(0, Math.floor(u * NS))); return topA[i] * H + lift; }, botAt = u => { const i = Math.min(NS - 1, Math.max(0, Math.floor(u * NS))); return botA[i] * H + lift; };
  if (seeAll) g.add(interior(Object.assign({}, prm, { cabin: prm.cabin || { u: (cab.u0 + cab.u1) / 2 } }), L, W, H, topAt, botAt, lift));
  // peças: motor exposto, aerofólio, step, cubo, bola, cilindro (com escultura própria)
  const parts = []; (prm.parts || []).forEach((P, pi) => { const m = makePart(P, { L, W, H, rW, avg, rim: rimK, topAt }); if (!m) return; m.userData.part = pi; g.add(m); parts.push(m); if (P.mirror) { const m2 = makePart(Object.assign({}, P, { w: -P.w, ry: -(P.ry || 0), _mz: true }), { L, W, H, rW, avg, rim: rimK, topAt }); m2.userData.part = pi; m2.userData.mirror = true; g.add(m2); parts.push(m2); } });
  // ímã: cada peça gruda na lataria (raio do lado de fora até encostar)
  if (parts.length) { geo.computeBoundingSphere(); g.updateMatrixWorld(true); const rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3();
    const hit = () => { rc.set(o, d); const h = rc.intersectObject(body, false)[0]; return h ? h.point : null; };
    parts.forEach(m => { const P = prm.parts[m.userData.part]; if (!P || P.snap === false) return; const k = P.k, p = m.position, side = Math.sign(p.z || (m.userData.mirror ? -1 : 1));
      if (SNAP_TOP.has(k)) { o.set(p.x, H * 4, p.z); d.set(0, -1, 0); const h = hit(); if (h) p.y = h.y - .02; }
      else if (SNAP_SIDE.has(k)) { for (const yy of [p.y, p.y - H * .12, p.y - H * .25, H * .5]) { o.set(p.x, yy, side * W * 3); d.set(0, 0, -side); const h = hit(); if (h) { p.y = yy; p.z = h.z - side * .03; break; } } }
      else if (SNAP_END.has(k)) { const sx = P.u >= .5 ? 1 : -1; for (const yy of [p.y, p.y - H * .1, H * .4]) { o.set(sx * L * 3, yy, p.z); d.set(-sx, 0, 0); const h = hit(); if (h) { p.y = yy; p.x = h.x + sx * (k === 'parachoque' || k === 'quebramato' ? .05 : -.03); break; } } if (sx < 0 && (k === 'parachoque' || k === 'quebramato')) m.rotation.y += Math.PI; } }); }
  g.userData.parts = parts; g.userData.topAt = topAt;
  g.userData.U = U; g.userData.wheels = wheels; g.userData.kind = 'photo3d'; g.userData.dims = { L, W, H: H + lift, wf, wr, rW: rW + lift }; g.userData.auto = auto; g.userData.axles = axles;
  const r = new THREE.Group(); r.add(g); r.userData.wheels = wheels; r.userData.kind = 'photo3d'; r.userData.inner = g; r.userData.dims = g.userData.dims; r.userData.parts = parts;
  return r;
}

const _rims = {};
export function rimTex(kind = 'raios5') {
  if (_rims[kind]) return _rims[kind]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), C = 64;
  const disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(C, C, r, 0, 7); x.fill(); };
  if (kind === 'esportiva') { disc(64, '#2a2c31'); x.strokeStyle = '#e8e9ec'; x.lineWidth = 7; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; x.beginPath(); x.moveTo(C + Math.cos(a) * 12, C + Math.sin(a) * 12); x.lineTo(C + Math.cos(a + .18) * 60, C + Math.sin(a + .18) * 60); x.stroke(); } x.lineWidth = 4; x.beginPath(); x.arc(C, C, 60, 0, 7); x.stroke(); disc(13, '#c8202a'); }
  else if (kind === 'offroad') { disc(64, '#3a3d42'); x.strokeStyle = '#1b1c1f'; x.lineWidth = 6; x.beginPath(); x.arc(C, C, 54, 0, 7); x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; disc(0, '#000'); x.fillStyle = '#16171a'; x.beginPath(); x.arc(C + Math.cos(a) * 34, C + Math.sin(a) * 34, 11, 0, 7); x.fill(); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; x.fillStyle = '#c9ccd2'; x.beginPath(); x.arc(C + Math.cos(a) * 58, C + Math.sin(a) * 58, 3, 0, 7); x.fill(); } disc(14, '#c9ccd2'); }
  else if (kind === 'raiada') { disc(64, '#d8d8dc'); x.strokeStyle = '#8c8e93'; x.lineWidth = 1.6; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; x.beginPath(); x.moveTo(C + Math.cos(a) * 14, C + Math.sin(a) * 14); x.lineTo(C + Math.cos(a + .5) * 60, C + Math.sin(a + .5) * 60); x.stroke(); } x.lineWidth = 6; x.strokeStyle = '#eceef2'; x.beginPath(); x.arc(C, C, 60, 0, 7); x.stroke(); disc(14, '#f0d080'); }
  else if (kind === 'disco') { const gr = x.createRadialGradient(50, 46, 4, C, C, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, '#c9ccd2'); gr.addColorStop(1, '#7e8187'); x.fillStyle = gr; x.beginPath(); x.arc(C, C, 64, 0, 7); x.fill(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; x.fillStyle = '#55585e'; x.beginPath(); x.arc(C + Math.cos(a) * 20, C + Math.sin(a) * 20, 4, 0, 7); x.fill(); } }
  else if (kind === 'estrela') { const gr = x.createRadialGradient(54, 50, 4, C, C, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#9a9da3'); disc(64, '#1b1b1e'); x.fillStyle = gr; x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 - Math.PI / 2, r = i % 2 ? 22 : 60; x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } x.fill(); x.strokeStyle = '#d8d8dc'; x.lineWidth = 6; x.beginPath(); x.arc(C, C, 60, 0, 7); x.stroke(); disc(10, '#555'); }
  else if (kind === 'vazada') { disc(64, '#e6e7ea'); x.fillStyle = '#121214'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; x.beginPath(); x.moveTo(C + Math.cos(a - .2) * 22, C + Math.sin(a - .2) * 22); x.lineTo(C + Math.cos(a - .42) * 54, C + Math.sin(a - .42) * 54); x.arc(C, C, 54, a - .42, a + .42); x.lineTo(C + Math.cos(a + .2) * 22, C + Math.sin(a + .2) * 22); x.closePath(); x.fill(); } disc(9, '#888'); }
  else if (kind === 'turbina') { disc(64, '#2a2c30'); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; x.fillStyle = i % 2 ? '#d8d9dd' : '#b9bcc2'; x.beginPath(); x.moveTo(C, C); x.arc(C, C, 58, a, a + .3); x.closePath(); x.fill(); } x.strokeStyle = '#e8e9ec'; x.lineWidth = 6; x.beginPath(); x.arc(C, C, 60, 0, 7); x.stroke(); disc(14, '#f2c230'); }
  else if (kind === 'prato') { const gr = x.createRadialGradient(C, C, 10, C, C, 64); gr.addColorStop(0, '#6a6d73'); gr.addColorStop(.55, '#f4f5f7'); gr.addColorStop(.62, '#8e9197'); gr.addColorStop(1, '#ffffff'); x.fillStyle = gr; x.beginPath(); x.arc(C, C, 64, 0, 7); x.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; x.fillStyle = '#3b3d42'; x.beginPath(); x.arc(C + Math.cos(a) * 20, C + Math.sin(a) * 20, 3.5, 0, 7); x.fill(); } disc(10, '#c8202a'); }
  else if (kind === 'duplo') { disc(64, '#141416'); x.strokeStyle = '#e6e7ea'; x.lineWidth = 5; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; [-.12, .12].forEach(o => { x.beginPath(); x.moveTo(C + Math.cos(a) * 14, C + Math.sin(a) * 14); x.lineTo(C + Math.cos(a + o) * 58, C + Math.sin(a + o) * 58); x.stroke(); }); } x.lineWidth = 5; x.beginPath(); x.arc(C, C, 59, 0, 7); x.stroke(); disc(12, '#e6e7ea'); }
  else { disc(64, '#d8d8dc'); x.fillStyle = '#1b1b1e'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3; x.beginPath(); x.moveTo(C + Math.cos(a) * 20, C + Math.sin(a) * 20); x.arc(C, C, 54, a, a + .75); x.closePath(); x.fill(); } disc(12, '#999'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; _rims[kind] = t; return t;
}
const _tires = {};
export function tireTex(kind) { // lateral do pneu: faixa vermelha, letras brancas, faixa branca
  if (_tires[kind]) return _tires[kind]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#131313'; x.fillRect(0, 0, 256, 256);
  if (kind === 'faixa' || kind === 'faixab') { x.strokeStyle = kind === 'faixa' ? '#d8232a' : '#f2f2f2'; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke(); }
  if (kind === 'letras') { x.fillStyle = '#f2f2f2'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; const txt = 'RACE MAKER  ·  ecaR  ·  '; for (let rep = 0; rep < 2; rep++) for (let i = 0; i < txt.length; i++) { const a = (rep + i / txt.length) * Math.PI - Math.PI; x.save(); x.translate(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); x.rotate(a + Math.PI / 2); x.fillText(txt[i], 0, 0); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; _tires[kind] = t; return t;
}
export const STICKERS = {}; // stickers.js põe aqui o "bake" (adesivos pintados nas fotos)
export const INTERIORS = { classico: ['Clássico', 'bancos inteiriços, painel simples'], esportivo: ['Esportivo', 'bancos concha com faixas'], luxo: ['Luxo', 'couro, madeira e banco de trás'], corrida: ['Corrida', 'banco único, cinto e santantônio'], vazio: ['Vazio', 'sem nada dentro'] };
function interior(prm, L, W, H, topAt, botAt, lift) {
  const g = new THREE.Group(), st = prm.intStyle || 'classico'; if (st === 'vazio') return g;
  const cu = prm.cabin ? prm.cabin.u : .45, x0 = -L / 2 + cu * L, floor = Math.max(botAt(cu) + .1, H * .22 + lift), roof = topAt(cu);
  const ic = new THREE.Color(prm.interior || '#3a2a22'), acc = new THREE.Color(prm.intAcc || (st === 'esportivo' ? '#d8232a' : st === 'luxo' ? '#6b3a1c' : st === 'corrida' ? '#ff7a1a' : '#888888'));
  const mat = new THREE.MeshStandardMaterial({ color: ic, roughness: st === 'luxo' ? .45 : .8 }), dark = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .7 }), am = new THREE.MeshStandardMaterial({ color: acc, roughness: st === 'luxo' ? .35 : .6, metalness: st === 'corrida' ? .5 : 0 });
  const box = (sx, sy, sz, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); if (ry) o.rotation.z = ry; g.add(o); return o; };
  box(L * .5, .08, W * .7, dark, x0, floor, 0);
  const sh = Math.max(.3, (roof - floor) * .62), sw = st === 'corrida' ? W * .3 : W * .26, seats = st === 'corrida' ? [0] : [-1, 1];
  const seat = (z, xo, wide) => { const ww = wide ? W * .6 : sw, sg = new THREE.Group(); sg.position.set(x0 + xo, floor + .04, z); g.add(sg);
    const add = (sx, sy, sz, m, x, y, zz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, zz); sg.add(o); return o; };
    add(L * .09, sh * .25, ww, mat, 0, sh * .13, 0); const back = add(L * .035, sh * .8, ww, mat, -L * .045, sh * .45, 0); back.rotation.z = -.12;
    if (st === 'esportivo' || st === 'corrida') { [-1, 1].forEach(k => { add(L * .05, sh * .55, ww * .14, am, -L * .035, sh * .5, k * ww * .45); add(L * .08, sh * .12, ww * .14, am, 0, sh * .3, k * ww * .45); }); add(L * .036, sh * .8, ww * .16, am, -L * .043, sh * .46, 0).rotation.z = -.12; }
    if (st === 'luxo') { add(L * .04, sh * .22, ww * .5, mat, -L * .05, sh * .95, 0); for (let i = -1; i <= 1; i++) add(L * .037, sh * .7, .02, am, -L * .043, sh * .45, i * ww * .25).rotation.z = -.12; }
    if (st === 'corrida') { [-1, 1].forEach(k => add(L * .006, sh * .7, ww * .08, am, -L * .02, sh * .55, k * ww * .22).rotation.z = .5); add(L * .03, sh * .3, ww * .7, mat, -L * .05, sh * .95, 0); } };
  seats.forEach(k => seat(k * W * .17, 0)); if (st === 'luxo') seat(0, -L * .16, true);
  const dm = st === 'luxo' ? am : dark; box(L * .06, sh * .3, W * .7, dm, x0 + L * .12, floor + sh * .45, 0);
  if (st === 'luxo') box(L * .065, sh * .06, W * .72, dark, x0 + L * .12, floor + sh * .62, 0);
  if (st !== 'classico') { const gm = new THREE.MeshStandardMaterial({ color: '#1d2a33', emissive: st === 'corrida' ? '#ff5a10' : '#36c8ff', emissiveIntensity: .6 }); box(L * .01, sh * .1, W * .16, gm, x0 + L * .09, floor + sh * .62, W * (st === 'corrida' ? 0 : .19)); }
  const wz = st === 'corrida' ? 0 : W * .19, wh = new THREE.Mesh(new THREE.TorusGeometry(sh * (st === 'classico' ? .19 : .15), .035, 8, 24), st === 'luxo' ? am : dark); wh.position.set(x0 + L * .085, floor + sh * .55, wz); wh.rotation.y = Math.PI / 2; wh.rotation.x = .4; g.add(wh);
  if (st === 'esportivo' || st === 'corrida') { const hub = new THREE.Mesh(new THREE.CylinderGeometry(sh * .05, sh * .05, .04, 12), am); hub.position.copy(wh.position); hub.rotation.z = Math.PI / 2; g.add(hub); }
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, sh * .3, 8), dark); lever.position.set(x0 + L * .05, floor + sh * .2, 0); lever.rotation.z = -.3; g.add(lever); const knob = new THREE.Mesh(new THREE.SphereGeometry(sh * .05, 10, 8), am); knob.position.set(x0 + L * .05 - Math.sin(.3) * sh * .15, floor + sh * .34, 0); g.add(knob);
  if (st === 'corrida') { // santantônio (gaiola interna)
    const tm = new THREE.MeshStandardMaterial({ color: acc, metalness: .7, roughness: .3 }), r = .035, top = roof - .12, xb = x0 - L * .09;
    const tube = (a, b) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), tm); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z), zz = W * .3;
    [-1, 1].forEach(k => { tube(V(xb, floor, k * zz), V(xb, top, k * zz)); tube(V(xb, top, k * zz), V(x0 + L * .14, floor + sh * .5, k * zz)); }); tube(V(xb, top, -zz), V(xb, top, zz)); tube(V(xb, top, -zz), V(xb, floor + sh * .3, zz));
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g;
}
// peças acrescentadas: posição normalizada (u ao longo do carro, v altura, w lado), tamanho e giro
const SNAP_TOP = new Set(['aerofolio', 'arma', 'motor', 'cubo', 'bola', 'cilindro', 'lib']), SNAP_SIDE = new Set(['retrovisor', 'escape', 'canhao']), SNAP_END = new Set(['farol', 'lanterna', 'step', 'parachoque', 'quebramato']);
export const PARTS = { motor: 'Motor exposto', aerofolio: 'Aerofólio', retrovisor: 'Retrovisor', lanterna: 'Lanterna', step: 'Step (roda extra)', escape: 'Escapamento', farol: 'Farol', cubo: 'Cubo', bola: 'Bola', cilindro: 'Cilindro', arma: 'Lança-mísseis', canhao: 'Metralhadora', parachoque: 'Para-choque', quebramato: 'Quebra-mato' };
const unitGeo = { cubo: () => new THREE.BoxGeometry(1, 1, 1, 10, 10, 10), bola: () => new THREE.SphereGeometry(.5, 36, 24), cilindro: () => new THREE.CylinderGeometry(.5, .5, 1, 32, 10) };
export function partDefaults(k, ctx) {
  const d = { k, u: .5, v: 1.05, w: 0, s: 1, ry: 0, rx: 0, c: null, sculpt: [], mirror: false };
  if (k === 'motor') Object.assign(d, { u: .76, v: .92, s: 1 });
  if (k === 'aerofolio') Object.assign(d, { u: .07, v: 1.2, s: 1 });
  if (k === 'step') Object.assign(d, { u: -.03, v: .55, s: 1, ry: 90 });
  if (k === 'escape') Object.assign(d, { u: .45, v: .2, w: .52, s: 1, mirror: true });
  if (k === 'retrovisor') Object.assign(d, { u: .6, v: .78, w: .52, s: 1, mirror: true });
  if (k === 'lanterna') Object.assign(d, { u: .015, v: .62, w: .32, s: 1, ry: 180, mirror: true, c: '#e0202a' });
  if (k === 'farol') Object.assign(d, { u: .98, v: .5, w: .3, s: .5, mirror: true, c: '#fff3c4' });
  if (k === 'arma') Object.assign(d, { u: .42, v: 1.02, s: 1 });
  if (k === 'parachoque') Object.assign(d, { u: .99, v: .3, s: 1, c: '#2a2b2f' });
  if (k === 'quebramato') Object.assign(d, { u: .99, v: .32, s: 1, c: '#f2c230' });
  if (k === 'canhao') Object.assign(d, { u: .72, v: .82, w: .5, s: 1, mirror: true });
  if (k === 'bola' || k === 'cubo' || k === 'cilindro') Object.assign(d, { u: .5, v: 1.15, s: 1 });
  return d;
}
function shinyPart(geo, col) {
  geo.setAttribute('gloss', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(.6), 1));
  const m = new THREE.MeshPhysicalMaterial({ color: col, metalness: .15, roughness: .4, clearcoat: .8 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float gloss; varying float vGl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGl = gloss;'); sh.fragmentShader = 'varying float vGl;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.85, .08, vGl);'); };
  const me = new THREE.Mesh(geo, m); me.castShadow = true; me.userData.dims = { L: 1, W: 1, H: 1 }; me.userData.sculptable = true; return me;
}
export function makePart(P, C) {
  const { L, W, H, rW, avg, rim } = C, g = new THREE.Group(), chrome = new THREE.MeshStandardMaterial({ color: '#dfe1e6', metalness: 1, roughness: .16 }), black = new THREE.MeshStandardMaterial({ color: '#16171a', roughness: .5, metalness: .3 });
  const col = P.c || avg, base = W * .42;
  if (unitGeo[P.k]) { const me = shinyPart(unitGeo[P.k](), col); me.scale.setScalar(base); (P.sculpt || []).forEach(d => applyDab(me, d, true)); if ((P.sculpt || []).length) me.geometry.computeVertexNormals(); g.add(me); g.userData.mesh = me; }
  else if (P.k === 'motor') { // bloco V8 com compressor cromado e entrada de ar
    const s = W * .55, blk = new THREE.Mesh(new THREE.BoxGeometry(s * 1.1, s * .35, s * .62), new THREE.MeshStandardMaterial({ color: '#3a3d44', metalness: .7, roughness: .35 })); blk.position.y = s * .17; g.add(blk);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(s * .7, s * .26, s * .42), chrome); bl.position.y = s * .47; g.add(bl);
    const sc = new THREE.Mesh(new THREE.BoxGeometry(s * .36, s * .26, s * .5), black); sc.position.set(s * .05, s * .72, 0); g.add(sc);
    for (let i = 0; i < 4; i++) [-1, 1].forEach(k => { const c = new THREE.Mesh(new THREE.CylinderGeometry(s * .055, s * .065, s * .22, 12), chrome); c.position.set(-s * .36 + i * s * .24, s * .38, k * s * .27); c.rotation.x = k * .5; g.add(c); });
    [-1, 1].forEach(k => { const pipe = new THREE.Mesh(new THREE.CylinderGeometry(s * .05, s * .05, s * 1.0, 10), chrome); pipe.rotation.z = Math.PI / 2; pipe.position.set(-s * .2, s * .12, k * s * .4); g.add(pipe); });
  } else if (P.k === 'aerofolio') {
    const span = W * 1.05, ch = L * .13, wing = new THREE.Mesh(new THREE.BoxGeometry(ch, L * .018, span), new THREE.MeshPhysicalMaterial({ color: col, roughness: .3, clearcoat: 1 })); wing.rotation.z = .12; wing.position.y = L * .1; g.add(wing);
    [-1, 1].forEach(k => { const ep = new THREE.Mesh(new THREE.BoxGeometry(ch * 1.1, L * .06, .06), black); ep.position.set(0, L * .1, k * span / 2); g.add(ep); const st = new THREE.Mesh(new THREE.BoxGeometry(ch * .25, L * .1, .1), black); st.position.set(0, L * .05, k * span * .3); g.add(st); });
  } else if (P.k === 'step') {
    const r = rW * 1.05, t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .7, 28), black); t.rotation.x = Math.PI / 2; g.add(t);
    [-1, 1].forEach(k => { const f = new THREE.Mesh(new THREE.CircleGeometry(r * .72, 24), new THREE.MeshStandardMaterial({ map: rimTex(rim === 'foto' ? 'raios5' : rim), metalness: .85, roughness: .3 })); f.position.z = k * (r * .35 + .01); if (k < 0) f.rotation.y = Math.PI; g.add(f); });
    g.position.y = r;
  } else if (P.k === 'escape') {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, L * .45, 14), chrome); p.rotation.z = Math.PI / 2; g.add(p); const tip = new THREE.Mesh(new THREE.CylinderGeometry(.18, .13, .3, 14), chrome); tip.rotation.z = Math.PI / 2; tip.position.x = -L * .24; g.add(tip);
  } else if (P.k === 'farol') {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(.32, .38, .3, 20), chrome); f.rotation.z = Math.PI / 2; g.add(f); const lens = new THREE.Mesh(new THREE.CircleGeometry(.3, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .8 })); lens.position.x = .16; lens.rotation.y = Math.PI / 2; g.add(lens);
  } else if (P.k === 'lib') {
    const base = getCached(P.id); if (!base) return null; const o = base.clone(true); o.scale.setScalar(W * .45); g.add(o);
  } else if (P.k === 'retrovisor') {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.12, .1, .45), black); arm.position.z = .2; g.add(arm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 10), new THREE.MeshPhysicalMaterial({ color: col, roughness: .3, clearcoat: 1 })); head.scale.set(.55, .75, 1); head.position.z = .5; g.add(head);
    const glass_ = new THREE.Mesh(new THREE.CircleGeometry(.2, 16), chrome); glass_.position.set(-.16, 0, .5); glass_.rotation.y = -Math.PI / 2; glass_.scale.set(1, .7, 1); g.add(glass_);
  } else if (P.k === 'arma') { // lança-mísseis no teto: base giratória e 4 tubos com mísseis vermelhos
    const s = W * .42, gun = new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: .8, roughness: .35 }), red = new THREE.MeshStandardMaterial({ color: '#d8262a', roughness: .4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(s * .35, s * .42, s * .14, 18), gun); base.position.y = s * .07; g.add(base);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(s * .95, s * .42, s * .62), gun); pod.position.y = s * .38; pod.rotation.z = .12; g.add(pod);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(s * .09, s * .09, s * .2, 12), red); t.rotation.z = Math.PI / 2; t.position.set(s * .5, s * .3 + i * s * .2 + .03, (j - .5) * s * .28); g.add(t); const cn = new THREE.Mesh(new THREE.ConeGeometry(s * .09, s * .14, 12), red); cn.rotation.z = -Math.PI / 2; cn.position.set(s * .66, s * .3 + i * s * .2 + .03, (j - .5) * s * .28); g.add(cn); }
  } else if (P.k === 'parachoque') { // barra inteira na frente (ou atrás), com pontas arredondadas
    const h = H * .2, dpt = L * .045, wd = W * 1.02, mat = new THREE.MeshPhysicalMaterial({ color: col, roughness: .35, metalness: .4, clearcoat: .6 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(dpt, h, wd - h), mat); b.position.x = dpt / 2; g.add(b); [-1, 1].forEach(k2 => { const c = new THREE.Mesh(new THREE.CylinderGeometry(h / 2, h / 2, dpt, 16), mat); c.rotation.z = Math.PI / 2; c.position.set(dpt / 2, 0, k2 * (wd - h) / 2); c.scale.set(1, 1, 1); g.add(c); });
  } else if (P.k === 'quebramato') { // quebra-mato de tubo (como o amarelo das picapes)
    const r = W * .035, mat = new THREE.MeshStandardMaterial({ color: col, roughness: .4, metalness: .3 }), hh = H * .42, wd = W * .9;
    const tube = (a, b2) => { const dd = b2.clone().sub(a), m2 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dd.length(), 10), mat); m2.position.copy(a).add(b2).multiplyScalar(.5); m2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()); g.add(m2); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z), f = L * .05;
    [-1, 1].forEach(k2 => { tube(V(0, -hh * .3, k2 * wd / 2), V(f, hh * .5, k2 * wd / 2)); tube(V(0, -hh * .3, k2 * wd * .22), V(f, hh * .6, k2 * wd * .22)); });
    tube(V(f, hh * .5, -wd / 2), V(f, hh * .5, wd / 2)); tube(V(f, hh * .05, -wd / 2), V(f, hh * .05, wd / 2)); tube(V(f, hh * .6, -wd * .22), V(f, hh * .6, wd * .22));
  } else if (P.k === 'canhao') { // metralhadora lateral: cano duplo cromado
    const s = W * .3, gun = new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: .8, roughness: .35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(s * .7, s * .28, s * .3), gun); g.add(body);
    [-1, 1].forEach(k => { const b = new THREE.Mesh(new THREE.CylinderGeometry(s * .05, s * .05, s * .9, 10), chrome); b.rotation.z = Math.PI / 2; b.position.set(s * .7, k * s * .07, 0); g.add(b); });
  } else if (P.k === 'lanterna') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(.12, .3, .6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .9, roughness: .3 })); g.add(b);
  } else return null;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const inner = new THREE.Group(); inner.add(g); g.scale.setScalar(P.s || 1);
  inner.position.set(-L / 2 + P.u * L, P.v * H, (P.w || 0) * W); inner.rotation.set((P.rx || 0) * Math.PI / 180, (P.ry || 0) * Math.PI / 180, 0, 'YXZ');
  if (P._mz) inner.scale.z = -1;
  inner.userData.mesh = g.userData.mesh || null; return inner;
}
export const mirrorDab = d => Object.assign({}, d, { p: [d.p[0], d.p[1], -d.p[2]], n: [d.n[0], d.n[1], -d.n[2]] });
/* ---------- escultura tipo massinha: puxar, empurrar, quadrado, furar, alisar; e pincel de brilho ---------- */
// cada toque vira um "dab" guardado em coordenadas normalizadas (acompanha largura/altura)
export function applyDab(body, d, noNormals) {
  const geo = body.geometry, P = geo.attributes.position, G = geo.attributes.gloss, { L, W, H } = body.userData.dims;
  const c = new THREE.Vector3(d.p[0] * L, d.p[1] * H, d.p[2] * W), n = new THREE.Vector3(...d.n).normalize();
  const R = d.r * L, s = d.s, v = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  t1.copy(Math.abs(n.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).cross(n).normalize(); t2.copy(n).cross(t1);
  if (d.t === 'smooth') { smoothAround(geo, c, R, s); if (!noNormals) geo.computeVertexNormals(); return; }
  for (let i = 0; i < P.count; i++) {
    v.set(P.getX(i), P.getY(i), P.getZ(i)); const dv = v.clone().sub(c), dist = dv.length();
    if (d.t === 'flat') {
      const a = Math.abs(dv.dot(t1)), b = Math.abs(dv.dot(t2)), h = Math.abs(dv.dot(n)); if (a > R || b > R || h > R * 1.5) continue;
      const edge = Math.min(1, (R - Math.max(a, b)) / (R * .15)); v.addScaledVector(n, -s * R * .28 * edge);
    } else if (d.t === 'gloss' || d.t === 'matte') {
      if (dist > R || !G) continue; const f = Math.pow(1 - (dist / R) ** 2, 2); const g0 = G.getX(i); G.setX(i, g0 + ((d.t === 'gloss' ? 1 : 0) - g0) * Math.min(1, f * s)); continue;
    } else {
      const RR = d.t === 'hole' ? R * .55 : R; if (dist > RR) continue;
      const f = d.t === 'hole' ? Math.pow(1 - dist / RR, .6) : Math.pow(1 - (dist / RR) ** 2, 2);
      const amt = (d.t === 'pull' ? 1 : -1) * (d.t === 'hole' ? 2.2 : 1) * s * RR * .3 * f; v.addScaledVector(n, amt);
    }
    P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true; if (G) G.needsUpdate = true; if (!noNormals && d.t !== 'gloss' && d.t !== 'matte') geo.computeVertexNormals();
}
let _nb = new WeakMap();
function neighbors(geo) {
  if (_nb.has(geo)) return _nb.get(geo); const I = geo.index.array, n = geo.attributes.position.count, nb = Array.from({ length: n }, () => new Set());
  for (let k = 0; k < I.length; k += 3) { const a = I[k], b = I[k + 1], c = I[k + 2]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const out = nb.map(s => [...s]); _nb.set(geo, out); return out;
}
function smoothAround(geo, c, R, s) {
  const P = geo.attributes.position, nb = neighbors(geo), v = new THREE.Vector3(), upd = [];
  for (let i = 0; i < P.count; i++) { v.set(P.getX(i), P.getY(i), P.getZ(i)); const d = v.distanceTo(c); if (d > R) continue; let x = 0, y = 0, z = 0; nb[i].forEach(j => { x += P.getX(j); y += P.getY(j); z += P.getZ(j); }); const k = nb[i].length || 1, f = Math.pow(1 - (d / R) ** 2, 2) * Math.min(1, s); upd.push([i, v.x + (x / k - v.x) * f, v.y + (y / k - v.y) * f, v.z + (z / k - v.z) * f]); }
  upd.forEach(([i, x, y, z]) => P.setXYZ(i, x, y, z)); P.needsUpdate = true;
}
