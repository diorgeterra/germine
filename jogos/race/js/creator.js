// Race Maker ecaR — criar o carrinho do zero (criado por Diorge Terra)
// Escolha um modelo ou desenhe o contorno com a caneta de curvas; desenhe os vidros (lado, frente e traseira),
// ponha as rodas e pinte. O desenho vira uma "foto" de lado e passa pelo mesmo escaneamento de contorno das fotos.
import { penPath, drawPen } from './garage.js';

const GW = 1000, GH = 400, GROUND = 370;
// [x, y, curva] do canto traseiro de baixo, por cima, até o canto dianteiro de baixo; rodas [x, raio]; vidros; largura
const T = {
  sedan: ['Sedã', { top: [[60, 340, 0], [52, 265, 1], [80, 222, 1], [275, 205, 0], [370, 140, 1], [480, 122, 1], [600, 126, 1], [690, 198, 0], [870, 212, 1], [945, 240, 1], [955, 300, 1], [940, 340, 0]], wh: [[220, 60], [790, 60]], gl: [[[300, 200, 0], [385, 148, 1], [470, 134, 0], [470, 200, 0]], [[490, 134, 0], [590, 138, 1], [662, 198, 0], [490, 200, 0]]], wf: .42, col: '#2f6fd8' }],
  hatch: ['Hatch', { top: [[70, 340, 0], [62, 255, 1], [90, 150, 1], [200, 118, 1], [420, 112, 1], [560, 125, 1], [680, 200, 0], [860, 215, 1], [935, 245, 1], [945, 300, 1], [930, 340, 0]], wh: [[230, 60], [770, 60]], gl: [[[112, 170, 0], [200, 135, 1], [330, 130, 0], [330, 200, 0], [106, 200, 0]], [[350, 130, 0], [540, 134, 1], [645, 200, 0], [350, 200, 0]]], wf: .44, col: '#e8402a' }],
  esportivo: ['Esportivo', { top: [[50, 330, 0], [45, 262, 1], [90, 236, 0], [300, 212, 1], [420, 166, 1], [560, 160, 1], [680, 216, 0], [900, 250, 1], [960, 282, 1], [962, 322, 0]], wh: [[210, 62], [800, 58]], gl: [[[330, 208, 0], [430, 174, 1], [540, 170, 1], [640, 214, 0]]], wf: .46, col: '#ffcc1a', sill: 335 }],
  suv: ['SUV', { top: [[60, 335, 0], [52, 180, 1], [80, 110, 1], [300, 95, 1], [560, 98, 1], [660, 165, 0], [860, 190, 1], [945, 220, 1], [950, 300, 1], [935, 335, 0]], wh: [[230, 68], [780, 68]], gl: [[[92, 125, 0], [290, 110, 0], [290, 175, 0], [86, 175, 0]], [[305, 110, 0], [540, 113, 1], [632, 175, 0], [305, 175, 0]]], wf: .46, col: '#3a3f47', sill: 330 }],
  picape: ['Picape', { top: [[60, 340, 0], [55, 215, 0], [440, 212, 0], [455, 130, 1], [530, 112, 1], [620, 118, 0], [700, 205, 0], [880, 220, 1], [945, 250, 1], [950, 310, 1], [935, 340, 0]], wh: [[220, 66], [790, 66]], gl: [[[470, 140, 1], [535, 124, 1], [602, 128, 0], [670, 205, 0], [470, 205, 0]]], wf: .45, col: '#c8202a', sill: 335, deep: [[[64, 205, 0], [446, 205, 0], [446, 285, 0], [64, 285, 0]]] }],
  jipe: ['Jipe', { top: [[60, 330, 0], [55, 200, 1], [90, 175, 0], [560, 172, 0], [600, 95, 0], [625, 95, 0], [650, 175, 0], [900, 185, 1], [950, 215, 1], [955, 300, 1], [940, 330, 0]], wh: [[230, 74], [790, 74]], gl: [[[602, 102, 0], [622, 102, 0], [640, 168, 0], [610, 168, 0]]], wf: .5, col: '#5a6b3a', sill: 318, deep: [[[80, 168, 0], [585, 168, 0], [585, 262, 0], [80, 262, 0]]] }],
  bombeiros: ['Bombeiros', { top: [[40, 330, 0], [40, 105, 0], [640, 105, 0], [650, 125, 0], [700, 112, 1], [850, 110, 1], [905, 150, 1], [955, 210, 1], [960, 320, 0]], wh: [[170, 62], [310, 62], [820, 62]], gl: [[[712, 132, 1], [838, 128, 1], [880, 192, 0], [712, 192, 0]]], wf: .44, col: '#d8232a', col2: null, stripe: '#f2f2f2', sill: 320, raised: [{ n: [[90, 100, 0], [700, 100, 0], [700, 76, 0], [90, 76, 0]], w: .34, c: '#c9ccd2', metal: true }] }],
  kombi: ['Kombi', { top: [[70, 335, 0], [60, 140, 1], [90, 80, 1], [300, 70, 1], [750, 70, 1], [900, 90, 1], [935, 160, 1], [945, 300, 1], [930, 335, 0]], wh: [[230, 62], [790, 62]], gl: [[[110, 100, 0], [300, 95, 0], [300, 170, 0], [100, 170, 0]], [[320, 95, 0], [560, 95, 0], [560, 170, 0], [320, 170, 0]], [[580, 95, 0], [880, 102, 1], [915, 170, 0], [580, 170, 0]]], wf: .44, col: '#7fc7c0', col2: '#f4efe2', sill: 335 }],
  onibus: ['Ônibus', { top: [[30, 330, 0], [25, 90, 1], [50, 50, 1], [500, 45, 1], [930, 50, 1], [968, 90, 1], [972, 320, 0]], wh: [[180, 55], [800, 55]], gl: [0, 1, 2, 3, 4].map(i => [[60 + i * 172, 70, 0], [215 + i * 172, 70, 0], [215 + i * 172, 165, 0], [60 + i * 172, 165, 0]]), wf: .4, col: '#ffb000', sill: 320 }],
  caminhao: ['Caminhão', { top: [[40, 330, 0], [40, 95, 0], [640, 95, 0], [650, 125, 0], [700, 112, 1], [850, 110, 1], [905, 150, 1], [955, 210, 1], [960, 320, 0]], wh: [[170, 62], [310, 62], [820, 62]], gl: [[[712, 132, 1], [838, 128, 1], [880, 192, 0], [712, 192, 0]]], wf: .44, col: '#f2f2f2', sill: 320 }],
  f1: ['Fórmula 1', { top: [[30, 300, 0], [30, 190, 0], [110, 190, 0], [120, 262, 0], [330, 255, 1], [410, 216, 1], [470, 206, 0], [600, 240, 1], [850, 268, 1], [975, 290, 1], [980, 320, 0]], wh: [[200, 70], [800, 62]], gl: [[[470, 206, 0], [505, 192, 0], [545, 214, 0], [480, 222, 0]]], wf: .5, col: '#d8232a', sill: 318 }],
  buggy: ['Buggy', { top: [[60, 320, 0], [60, 240, 1], [140, 210, 1], [330, 200, 0], [400, 122, 0], [425, 122, 0], [560, 200, 0], [760, 210, 1], [900, 225, 1], [950, 262, 1], [950, 312, 0]], wh: [[220, 78], [800, 74]], gl: [], wf: .5, col: '#ff7a1a', sill: 315 }],
};
const COLS = ['#2f6fd8', '#d8232a', '#ffcc1a', '#3ab54a', '#ff7a1a', '#7a3ad8', '#f2f2f2', '#2a2b2f', '#7fc7c0', '#ff5fa2', '#8a5a2b', '#9aa0a8'];

// pontos com curva automática (curva 0 = canto; 1 ou 2 = mais redondo)
function smoothNodes(pts, closed) {
  return pts.map((p, i) => { const k = p[2] || 0; if (!k) return { x: p[0], y: p[1], hx: 0, hy: 0 };
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length]; if (!closed && (i === 0 || i === pts.length - 1)) return { x: p[0], y: p[1], hx: 0, hy: 0 };
    return { x: p[0], y: p[1], hx: (b[0] - a[0]) * .17 * k, hy: (b[1] - a[1]) * .17 * k }; });
}
function fromTemplate(key) {
  const t = T[key][1], sill = t.sill || 345, pts = t.top.slice();
  [...t.wh].sort((a, b) => b[0] - a[0]).forEach(([x, r]) => { const top = GROUND - 2 * r - 12; if (top >= sill - 8) return; pts.push([x + r * 1.18, sill, 0], [x, top, 2.2], [x - r * 1.18, sill, 0]); });
  return { tpl: key, body: { n: smoothNodes(pts, true), closed: true }, glass: t.gl.map(g => ({ n: smoothNodes(g, true), closed: true })), front: null, rear: null,
    wheels: t.wh.map(([x, r]) => ({ x, y: GROUND - r, r })), col: t.col, col2: t.col2 || null, stripe: t.stripe || null, rim: '#c9ccd2', lights: true, wf: t.wf,
    roof: null, lightsS: [], lightsF: null, lightsK: null, deep: (t.deep || []).map(g => ({ n: smoothNodes(g, true), closed: true, w: .82 })), raised: (t.raised || []).map(r => ({ n: smoothNodes(r.n, true), closed: true, w: r.w, c: r.c, z: 0, metal: !!r.metal })) };
}
const blank = () => ({ tpl: 'livre', roof: null, lightsS: [], lightsF: null, lightsK: null, deep: [], raised: [], body: { n: [], closed: false }, glass: [], front: null, rear: null, wheels: [{ x: 230, y: GROUND - 60, r: 60 }, { x: 770, y: GROUND - 60, r: 60 }], col: '#2f6fd8', col2: null, stripe: null, rim: '#c9ccd2', lights: true, wf: .44 });

/* ---------- desenhar a "foto" ---------- */
const bbox = n => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; n.forEach(q => { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }); return { x0, y0, x1, y1 }; };
// simetria: desenhos marcados com "sym" ganham uma cópia espelhada no eixo escolhido daquela vista
export function axisOf(D, v) { if (D.axis && D.axis[v] != null) return D.axis[v]; if (v === 'lado') { if (!D.body || !D.body.n.length) return GW / 2; const b = bbox(D.body.n); return (b.x0 + b.x1) / 2; } return .5; }
export const mirrorPath = (p, a, h) => Object.assign({}, p, { mirrored: true, n: p.n.map(q => h ? { x: q.x, y: 2 * a - q.y, hx: q.hx, hy: -q.hy } : { x: 2 * a - q.x, y: q.y, hx: -q.hx, hy: q.hy }) });
const closedP = (a, D, v) => { const L = (a || []).filter(p => p.closed && p.n.length > 2); if (!D) return L; const ax = axisOf(D, v), h = v === 'teto'; return L.concat(L.filter(p => p.sym).map(p => mirrorPath(p, ax, h))); };
const scaleN = (n, sx, sy, ox = 0, oy = 0) => n.map(q => ({ x: ox + q.x * sx, y: oy + q.y * sy, hx: q.hx * sx, hy: q.hy * sy }));
const LCOL = [['#fff3c4', 'Branco'], ['#ffb21a', 'Âmbar'], ['#e0202a', 'Vermelho'], ['#38d8ff', 'Azul neon']];

/* ---------- desenhar a "foto" ---------- */
function paintSide(D, c, preview) {
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (!D.body.closed || D.body.n.length < 3) return;
  const B = bbox(D.body.n);
  g.save(); penPath(g, D.body.n, true); g.fillStyle = D.col; g.fill(); g.clip();
  if (D.col2) { g.fillStyle = D.col2; g.fillRect(0, 0, GW, B.y0 + (B.y1 - B.y0) * .45); }
  if (D.stripe) { g.fillStyle = D.stripe; const y = B.y0 + (B.y1 - B.y0) * .62; g.fillRect(0, y, GW, (B.y1 - B.y0) * .07); }
  const sh = g.createLinearGradient(0, B.y0, 0, B.y1); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(.82, 'rgba(0,0,0,.08)'); sh.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = sh; g.fillRect(0, 0, GW, GH);
  closedP(D.glass, D, 'lado').forEach(p => { penPath(g, p.n, true); g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke(); });
  const L = closedP(D.lightsS, D, 'lado');
  if (L.length) L.forEach(p => { penPath(g, p.n, true); g.fillStyle = p.c || '#fff3c4'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(); });
  else if (D.lights) autoSideLights(D, B).forEach(([x, y, w, h, col]) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); });
  g.restore();
  closedP(D.glass, D, 'lado').forEach(p => { penPath(g, p.n, true); const gb = bbox(p.n), gg = g.createLinearGradient(gb.x0, gb.y0, gb.x1, gb.y1); gg.addColorStop(0, '#2a3a48'); gg.addColorStop(.5, '#5d7a8e'); gg.addColorStop(1, '#1e2833'); g.fillStyle = gg; g.fill(); });
  D.wheels.forEach(w => { g.fillStyle = '#121212'; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.fill(); g.fillStyle = D.rim; g.beginPath(); g.arc(w.x, w.y, w.r * .6, 0, 7); g.fill(); g.fillStyle = '#2a2a2a'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.beginPath(); g.arc(w.x + Math.cos(a) * w.r * .36, w.y + Math.sin(a) * w.r * .36, w.r * .1, 0, 7); g.fill(); } g.fillStyle = '#777'; g.beginPath(); g.arc(w.x, w.y, w.r * .14, 0, 7); g.fill(); });
  if (preview) paintParts(g, D);
}
function paintParts(g, D) { // só no editor: partes fundas (hachura) e elevadas (peça na cor)
  {
    closedP(D.deep, D, 'lado').forEach(p => { g.save(); penPath(g, p.n, true); g.clip(); g.fillStyle = 'rgba(20,10,40,.45)'; g.fillRect(0, 0, 4000, 4000); g.strokeStyle = 'rgba(200,150,255,.7)'; g.lineWidth = 3; for (let x = -1200; x < GW; x += 16) { g.beginPath(); g.moveTo(x, 1200); g.lineTo(x + 1200, 0); g.stroke(); } g.restore(); });
    closedP(D.raised, D, 'lado').forEach(p => { penPath(g, p.n, true); g.fillStyle = p.c || '#c9ccd2'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke(); });
  }
}
function autoSideLights(D, B) { const yL = B.y0 + (B.y1 - B.y0) * .55; return [[B.x1 - 18, yL, 14, 10, '#fff3c4'], [B.x0 + 10, yL - 9, 8, 13, '#e0202a']]; }
function cropOf(D) { const allN = D.body.n.concat(D.wheels.map(w => ({ x: w.x - w.r, y: w.y - w.r })), D.wheels.map(w => ({ x: w.x + w.r, y: w.y + w.r }))), B = bbox(allN);
  const x0 = Math.max(0, Math.floor(B.x0) - 1), y0 = Math.max(0, Math.floor(B.y0) - 1); return { x0, y0, w: Math.min(GW, Math.ceil(B.x1) + 1) - x0, h: Math.min(GH, Math.ceil(B.y1) + 1) - y0 }; }
// frente / traseira geradas a partir do lado (altura, cintura e teto)
function sideInfo(D, crop) {
  const B = bbox(D.body.n), gl = closedP(D.glass, D, 'lado'), gy = gl.length ? bbox([].concat(...gl.map(p => p.n))) : null;
  const roof = B.y0, sill = Math.max(...D.body.n.map(q => q.y)), belt = gy ? gy.y1 : roof + (sill - roof) * .45;
  return { roof: (roof - crop.y0) / crop.h, belt: (belt - crop.y0) / crop.h, sill: (sill - crop.y0) / crop.h };
}
function defaultEndGlass(I, rear) { const t = I.roof + .06, b = I.belt - .015; if (b - t < .05) return []; const wt = rear ? .3 : .27, wb = rear ? .4 : .43; return [{ closed: true, n: [{ x: .5 - wt, y: t, hx: 0, hy: 0 }, { x: .5, y: t - .012, hx: .12, hy: 0 }, { x: .5 + wt, y: t, hx: 0, hy: 0 }, { x: .5 + wb, y: b, hx: 0, hy: 0 }, { x: .5, y: b + .01, hx: -.15, hy: 0 }, { x: .5 - wb, y: b, hx: 0, hy: 0 }] }]; }
function paintEnd(D, I, rear, c, m, m2) {
  const w = c.width, h = c.height, g = c.getContext('2d'); g.clearRect(0, 0, w, h);
  const Y = v => v * h, X = u => u * w, rf = Y(I.roof), bt = Y(I.belt), sl = Y(I.sill);
  g.fillStyle = '#121212'; [[.02, .17], [.81, .17]].forEach(([u, ww]) => { g.beginPath(); g.roundRect(X(u), sl - (h - sl) * .4, X(ww), h - sl + (h - sl) * .4, 8); g.fill(); });
  g.save(); g.beginPath(); g.roundRect(X(.03), bt - (sl - bt) * .05, X(.94), sl - bt + (sl - bt) * .05, Math.min(30, (sl - bt) * .4)); g.moveTo(X(.06), bt + 2); g.bezierCurveTo(X(.08), rf + (bt - rf) * .3, X(.12), rf, X(.25), rf); g.lineTo(X(.75), rf); g.bezierCurveTo(X(.88), rf, X(.92), rf + (bt - rf) * .3, X(.94), bt + 2); g.closePath();
  g.fillStyle = D.col; g.fill(); g.clip();
  if (D.col2) { g.fillStyle = D.col2; g.fillRect(0, 0, w, rf + (sl - rf) * .45); }
  const sh = g.createLinearGradient(0, rf, 0, sl); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  const ly = bt + (sl - bt) * .32, mg2 = m2.getContext('2d'); mg2.fillStyle = '#000'; mg2.fillRect(0, 0, w, h); mg2.fillStyle = '#ff0000';
  if (!rear) { g.fillStyle = '#18191c'; g.beginPath(); g.roundRect(X(.3), ly - (sl - bt) * .05, X(.4), (sl - bt) * .32, 10); g.fill(); }
  else { g.fillStyle = '#f4f4f4'; g.beginPath(); g.roundRect(X(.37), ly + (sl - bt) * .25, X(.26), (sl - bt) * .2, 4); g.fill(); }
  const LL = closedP(rear ? D.lightsK : D.lightsF, D, rear ? 'tras' : 'frente');
  if (LL.length) LL.forEach(p => { const n = scaleN(p.n, w, h); penPath(g, n, true); g.fillStyle = p.c || (rear ? '#e0202a' : '#fff3c4'); g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(); penPath(mg2, n, true); mg2.fill(); });
  else if (D.lights) { const sh2 = (fn) => { fn(g); fn(mg2); };
    if (!rear) [.17, .83].forEach(u => { g.fillStyle = '#fff3c4'; [g, mg2].forEach(x => { x.beginPath(); x.ellipse(X(u), ly + (sl - bt) * .08, X(.08), (sl - bt) * .13, 0, 0, 7); x.fill(); }); });
    else [.14, .86].forEach(u => { g.fillStyle = '#e0202a'; [g, mg2].forEach(x => { x.beginPath(); x.roundRect(X(u) - X(.07), ly - (sl - bt) * .06, X(.14), (sl - bt) * .26, 6); x.fill(); }); }); }
  g.restore();
  const gls = (rear ? D.rear : D.front) || defaultEndGlass(I, rear), mg = m.getContext('2d'); mg.fillStyle = '#000'; mg.fillRect(0, 0, w, h);
  closedP(gls, D, rear ? 'tras' : 'frente').forEach(p => { const n = scaleN(p.n, w, h); penPath(g, n, true); g.fillStyle = '#2a3a48'; g.fill(); penPath(mg, n, true); mg.fillStyle = '#ff0000'; mg.fill(); });
}
// vista de cima (frente para cima), com teto solar / vidro no teto
const roofToImg = (n, fw, cw) => n.map(q => ({ x: (1 - q.y) * fw, y: (1 - q.x) * cw, hx: -q.hy * fw, hy: -q.hx * cw }));
function paintTop(D, crop, fw, top, mt) {
  const cw = crop.w, g = top.getContext('2d'), r = fw * .3, Bb = bbox(D.body.n), fx = (Bb.x1 - crop.x0) / cw, rx = (Bb.x0 - crop.x0) / cw, y0t = (1 - fx) * cw, y1t = (1 - rx) * cw;
  g.clearRect(0, 0, fw, cw); g.beginPath(); g.roundRect(fw * .02, y0t, fw * .96, y1t - y0t, [r, r, r * .7, r * .7]); g.fillStyle = D.col; g.fill(); g.save(); g.clip();
  if (D.col2) { const gl = closedP(D.glass, D, 'lado'); if (gl.length) { const gb = bbox([].concat(...gl.map(p => p.n))); g.fillStyle = D.col2; g.fillRect(0, (1 - (gb.x1 - crop.x0) / cw) * cw, fw, (gb.x1 - gb.x0) / cw * cw); } }
  if (D.stripe) { g.fillStyle = D.stripe; g.fillRect(fw * .44, 0, fw * .12, cw); }
  const sh = g.createLinearGradient(0, 0, fw, 0); sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(.5, 'rgba(0,0,0,.22)'); sh.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = sh; g.fillRect(0, 0, fw, cw); g.restore();
  const m = mt.getContext('2d'); m.fillStyle = '#000'; m.fillRect(0, 0, fw, cw);
  closedP(D.roof, D, 'teto').forEach(p => { const n = roofToImg(p.n, fw, cw); penPath(g, n, true); g.fillStyle = '#2a3a48'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke(); penPath(m, n, true); m.fillStyle = '#ff0000'; m.fill(); });
}
// resultado final: imagens recortadas na medida do carrinho
export function render(D) {
  const c = document.createElement('canvas'); c.width = GW; c.height = GH; paintSide(D, c);
  const crop = cropOf(D), { x0, y0, w: cw, h: ch } = crop;
  const cut = src => { const o = document.createElement('canvas'); o.width = cw; o.height = ch; o.getContext('2d').drawImage(src, x0, y0, cw, ch, 0, 0, cw, ch); return o; };
  const side = cut(c), mk = document.createElement('canvas'); mk.width = GW; mk.height = GH; const mg = mk.getContext('2d'); mg.fillStyle = '#000'; mg.fillRect(0, 0, GW, GH); mg.fillStyle = '#ff0000';
  closedP(D.glass, D, 'lado').forEach(p => { penPath(mg, p.n, true); mg.fill(); });
  const m2 = document.createElement('canvas'); m2.width = GW; m2.height = GH; const g2 = m2.getContext('2d'); g2.fillStyle = '#000'; g2.fillRect(0, 0, GW, GH); g2.fillStyle = '#ff0000';
  const LS = closedP(D.lightsS, D, 'lado'); if (D.body.closed) { g2.save(); penPath(g2, D.body.n, true); g2.clip(); if (LS.length) LS.forEach(p => { penPath(g2, p.n, true); g2.fill(); }); else if (D.lights) autoSideLights(D, bbox(D.body.n)).forEach(([x, y, w, h]) => { g2.beginPath(); g2.ellipse(x, y, w, h, 0, 0, 7); g2.fill(); }); g2.restore(); }
  const mask = cut(mk), I = sideInfo(D, crop), fw = Math.max(40, Math.round(cw * D.wf)), ends = {};
  ['frente', 'tras'].forEach(k => { const e = document.createElement('canvas'), em = document.createElement('canvas'), e2 = document.createElement('canvas'); e.width = em.width = e2.width = fw; e.height = em.height = e2.height = ch; paintEnd(D, I, k === 'tras', e, em, e2); ends[k] = e; ends['m_' + k] = em; ends['m2_' + k] = e2; });
  const top = document.createElement('canvas'), mt = document.createElement('canvas'); top.width = mt.width = fw; top.height = mt.height = cw; paintTop(D, crop, fw, top, mt); ends.topo = top; ends.m_topo = mt;
  const wmarks = D.wheels.slice().sort((a, b) => a.x - b.x).map(w => ({ u: +((w.x - x0) / cw).toFixed(4), v: +(1 - (w.y - y0) / ch).toFixed(4), r: +(w.r / cw).toFixed(4) }));
  const gN = [].concat(...closedP(D.glass, D, 'lado').map(p => p.n)), cab = gN.length ? { u: +((gN.reduce((a, q) => a + q.x, 0) / gN.length - x0) / cw).toFixed(3) } : null;
  const nrm = n => n.map(q => ({ x: +((q.x - x0) / cw).toFixed(4), y: +(1 - (q.y - y0) / ch).toFixed(4), hx: +(q.hx / cw).toFixed(4), hy: +(-q.hy / ch).toFixed(4) }));
  const deep = closedP(D.deep, D, 'lado').map(p => ({ n: nrm(p.n), w: p.w ?? .82 })), extr = closedP(D.raised, D, 'lado').map(p => ({ n: nrm(p.n), w: p.w ?? .3, c: p.c || '#c9ccd2', z: p.z || 0, metal: !!p.metal }));
  return { side, mask: closedP(D.glass, D, 'lado').length ? mask : null, m2side: cut(m2), ends, wmarks, cabin: cab, info: I, deep, extr, crop, fw };
}

/* ---------- editor ---------- */
let S = null;
const MODES = [['body', '🚗 Carroceria', '#ff7a1a'], ['glass', '🪟 Vidros', '#00b4ff'], ['lights', '💡 Faróis', '#ffd23a'], ['deep', '⬇ Parte funda', '#b070ff'], ['raised', '⬆ Parte elevada', '#3ce07a'], ['wheels', '🛞 Rodas', '#ff7a1a'], ['paint', '🎨 Pintura', '#fff']];
const VIEWS = { glass: [['lado', 'Lado'], ['frente', 'Frente (para-brisa)'], ['tras', 'Traseira'], ['teto', 'Teto']], lights: [['lado', 'Lado'], ['frente', 'Frente'], ['tras', 'Traseira']] };
export function openCreator(o) {
  const X = o.X, AU = o.AU, $ = id => document.getElementById(id);
  const PT = o.parts || null; let PW = GW, PH = GH, OX = 0, OY = 0, CW = GW, CH = GH;
  // modo peças: a foto fica com espaço em volta (dá para desenhar acima do teto, ex.: escada do bombeiro)
  if (PT) { PW = 840; PH = Math.max(100, Math.round(PW * PT.img.height / PT.img.width)); OX = 80; OY = Math.round(PH * .7); CW = PW + OX * 2; CH = PH + OY + Math.round(PH * .12); }
  S = { D: PT ? Object.assign(blank(), { body: { n: [{ x: OX, y: OY, hx: 0, hy: 0 }, { x: OX + PW, y: OY, hx: 0, hy: 0 }, { x: OX + PW, y: OY + PH, hx: 0, hy: 0 }], closed: true },
      deep: (PT.deep || []).map(d => ({ n: d.n.map(q => ({ x: OX + q.x * PW, y: OY + (1 - q.y) * PH, hx: q.hx * PW, hy: -q.hy * PH })), closed: true, w: d.w })),
      raised: (PT.extr || []).map(d => ({ n: d.n.map(q => ({ x: OX + q.x * PW, y: OY + (1 - q.y) * PH, hx: q.hx * PW, hy: -q.hy * PH })), closed: true, w: d.w, c: d.c, z: d.z, metal: d.metal })) }) : o.design ? JSON.parse(JSON.stringify(o.design)) : fromTemplate('sedan'), mode: 'body', view: 'lado', hist: [], act: null, sel: null, cur: null, lastTap: 0, z: 1, px: 0, py: 0, pan: false, pts: new Map(), tool: 'caneta', pen: 'retas' };
  const ens = () => { S.D.symOn = Object.assign({ lado: false, frente: true, tras: true, teto: true }, S.D.symOn || {}); S.D.axis = S.D.axis || {}; ['lightsS', 'deep', 'raised'].forEach(k => S.D[k] = S.D[k] || []); }; ens();
  ['lightsS', 'deep', 'raised'].forEach(k => S.D[k] = S.D[k] || []); window.MK_ = () => S;
  let host = $('pMake'); if (!host) { host = document.createElement('div'); host.id = 'pMake'; host.className = 'panel'; host.style.zIndex = 72; host.innerHTML = '<div class="box" id="mkBox" style="width:min(980px,100%)"></div>'; document.body.appendChild(host); }
  const box = $('mkBox');
  const MM = PT ? MODES.filter(m => m[0] === 'deep' || m[0] === 'raised') : MODES;
  box.innerHTML = `<h2>${PT ? '⬇⬆ Partes fundas e elevadas' : '✏️ Criar meu carrinho'}</h2>
    ${PT ? '' : `<div class="glbl">Modelo</div><div class="seg mkT" id="mkT">${Object.entries(T).map(([k, v]) => `<button data-t="${k}">${v[0]}</button>`).join('')}<button data-t="livre">✒️ Em branco</button></div>`}
    <div class="seg" id="mkM" style="margin-top:8px">${MM.map(m => `<button data-m="${m[0]}">${m[1]}</button>`).join('')}</div>
    <div class="seg" id="mkV" style="margin-top:6px"></div>
    <p id="mkTip" class="gp" style="margin:6px 0"></p>
    <div id="mkStage" style="position:relative;border-radius:14px;overflow:hidden;background:repeating-conic-gradient(#efe7d8 0 25%,#fff 0 50%) 0 0/20px 20px;touch-action:none;height:min(58vh,64vw)"><canvas id="mkCv" style="position:absolute;left:0;top:0;transform-origin:0 0;touch-action:none"></canvas>
      <div class="mkZ"><button id="mkZi" aria-label="Aproximar">＋</button><button id="mkZo" aria-label="Afastar">－</button><button id="mkZr" aria-label="Ver tudo">⤢</button><button id="mkPan" aria-label="Mover a imagem">✋</button></div></div>
    <div id="mkTools" class="grow" style="flex-wrap:wrap;margin:6px 0"></div>
    <div class="row"><button class="btn" id="mkX">Cancelar</button><button class="btn" id="mkU">↶ Desfazer</button><button class="btn p" id="mkOk">${PT ? 'Aplicar no 3D ✓' : 'Gerar 3D ✓'}</button></div>`;
  X.panel('pMake');
  const cv = $('mkCv'), stage = $('mkStage'), g = cv.getContext('2d'), pre = document.createElement('canvas');
  const snap = () => { S.hist.push(JSON.stringify(S.D)); if (S.hist.length > 60) S.hist.shift(); };
  const isNorm = () => (S.mode === 'glass' || S.mode === 'lights') && S.view !== 'lado';
  const coll = () => { const D = S.D, v = S.view;
    if (S.mode === 'body') return [D.body]; if (S.mode === 'deep') return D.deep; if (S.mode === 'raised') return D.raised;
    if (S.mode === 'glass') { if (v === 'lado') return D.glass; if (v === 'teto') return D.roof || (D.roof = []); const k = v === 'frente' ? 'front' : 'rear'; if (!D[k]) D[k] = defaultEndGlass(render(D).info, v === 'tras'); return D[k]; }
    if (S.mode === 'lights') { if (v === 'lado') return D.lightsS; const k = v === 'frente' ? 'lightsF' : 'lightsK'; return D[k] || (D[k] = []); }
    return []; };
  const modeCol = () => (MODES.find(m => m[0] === S.mode) || [0, 0, '#fff'])[2];
  const apply = () => { cv.style.transform = `translate(${S.px}px,${S.py}px) scale(${S.base * S.z})`; };
  const fit = () => { const vw = stage.clientWidth, vh = stage.clientHeight; if (vw < 20 || vh < 20 || !cv.width) { setTimeout(fit, 60); return; } const s0 = Math.min(vw / cv.width, vh / cv.height) * .96; S.base = s0; S.z = 1; S.px = (vw - cv.width * s0) / 2; S.py = (vh - cv.height * s0) / 2; apply(); };
  try { const ro = new ResizeObserver(() => { if (!S.z || S.z === 1) fit(); }); ro.observe(stage); } catch (e) { }
  const zoomAt = (f, cx, cy) => { const s0 = S.base * S.z; S.z = Math.max(.6, Math.min(8, S.z * f)); const s1 = S.base * S.z; S.px = cx - (cx - S.px) * s1 / s0; S.py = cy - (cy - S.py) * s1 / s0; apply(); };
  let lastDims = '';
  const draw = () => { ens();
    let W0 = PT ? CW : GW, H0 = PT ? CH : GH, r = null; if (isNorm()) { r = render(S.D); if (S.view === 'teto') { W0 = GW; H0 = Math.round(GW * r.fw / r.crop.w); } else { W0 = Math.round(GH * r.fw / r.crop.h); H0 = GH; } }
    if (cv.width !== W0 || cv.height !== H0) { cv.width = W0; cv.height = H0; } const dk = W0 + 'x' + H0; if (dk !== lastDims) { lastDims = dk; requestAnimationFrame(fit); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W0, H0);
    if (!isNorm()) {
      if (PT) { g.strokeStyle = 'rgba(0,0,0,.2)'; g.setLineDash([8, 8]); g.strokeRect(OX, OY, PW, PH); g.setLineDash([]); g.drawImage(PT.img, OX, OY, PW, PH); paintParts(g, S.D); }
      else { pre.width = GW; pre.height = GH; paintSide(S.D, pre, true);
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.setLineDash([10, 8]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(GW, GROUND); g.stroke(); g.setLineDash([]); g.drawImage(pre, 0, 0); }
      const sc = S.base * S.z || 1;
      if (S.mode === 'body') drawPen(g, S.D.body.n, GW, '#ff7a1a', sc, S.D.body.closed);
      else if (S.mode === 'wheels') S.D.wheels.forEach(w => { g.lineWidth = 4; g.strokeStyle = '#ff7a1a'; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(w.x, w.y, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w.x + w.r, w.y, 9, 0, 7); g.fill(); });
      else if (S.mode !== 'paint') { coll().forEach((p, i) => drawPen(g, p.n, GW, i === S.sel || i === S.cur ? modeCol() : 'rgba(255,255,255,.75)', sc, p.closed)); symOverlay(1, 1, sc); }
      if (S.act && S.act.pencil) pencilOverlay(sc);
    } else {
      const sc = S.base * S.z || 1;
      if (S.view === 'teto') { g.setTransform(0, -H0 / r.fw, -W0 / r.crop.w, 0, W0, H0); g.drawImage(r.ends.topo, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); }
      else { const e = r.ends[S.view]; g.drawImage(e, 0, 0, W0, H0); }
      coll().forEach((p, i) => drawPen(g, scaleN(p.n, W0, H0), W0, i === S.sel || i === S.cur ? modeCol() : 'rgba(255,255,255,.75)', sc, p.closed)); symOverlay(W0, H0, sc);
      if (S.act && S.act.pencil) pencilOverlay(sc);
    }
  };
  const tips = { body: 'Caneta de curvas: toque para pôr pontos e segure-arraste para curvar. Toque no primeiro ponto para fechar. Arraste um ponto ou a bolinha da alça para corrigir; toque duas vezes para tirar. Use ＋ para dar zoom.',
    glass: 'Desenhe cada vidro e feche no primeiro ponto: a borda fica lisa. Frente = para-brisa, Traseira = vidro de trás, Teto = teto solar ou teto de vidro.',
    lights: 'Contorne os faróis e lanternas com a caneta (dá para fazer o desenho de um Viper ou de um Porsche). Escolha a cor de cada um: eles acendem no 3D.',
    deep: 'Contorne de lado a parte funda (caçamba de picape, banheira de jipe, pá de trator): o 3D afunda ali até a linha de baixo do desenho, deixando as bordas.',
    raised: 'Contorne de lado uma parte elevada (escada do bombeiro, rack, aerofólio, santantônio): ela vira uma peça 3D com a largura que você escolher.',
    wheels: 'Toque para pôr uma roda, arraste o meio para mover e a bolinha da borda para o tamanho. Toque duas vezes para tirar.', paint: 'Escolha as cores do seu carrinho.' };
  const sw = (attr, list, cur) => list.map(c => `<button class="gsw2${cur === c ? ' on' : ''}" data-${attr}="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('');
  const symView = () => S.view; const symOn = () => (ens(), true) && S.mode !== 'body' && S.mode !== 'wheels' && S.mode !== 'paint' && !!S.D.symOn[symView()];
  // eixo da simetria (linha tracejada com bolinha para arrastar) e cópias espelhadas em tracejado
  const symOverlay = (W0, H0, sc) => { const v = symView(), h = v === 'teto', a = axisOf(S.D, v), A = isNorm() ? a * (h ? H0 : W0) : a, cw = cv.width, ch = cv.height;
    coll().forEach(p => { if (!p.sym || p.n.length < 2) return; const m = mirrorPath(p, a, h), n = isNorm() ? scaleN(m.n, W0, H0) : m.n; g.save(); g.setLineDash([8 / sc, 6 / sc]); g.lineWidth = 2.5 / sc; g.strokeStyle = modeCol(); penPath(g, n, p.closed); g.stroke(); if (p.closed) { g.globalAlpha = .25; g.fillStyle = modeCol(); g.fill(); } g.restore(); });
    if (!symOn()) return; g.save(); g.setLineDash([10 / sc, 8 / sc]); g.lineWidth = 2 / sc; g.strokeStyle = '#ff3cac'; g.beginPath(); if (h) { g.moveTo(0, A); g.lineTo(cw, A); } else { g.moveTo(A, 0); g.lineTo(A, ch); } g.stroke(); g.setLineDash([]);
    const hx = h ? 24 / sc : A, hy = h ? A : 24 / sc; g.fillStyle = '#ff3cac'; g.strokeStyle = '#fff'; g.beginPath(); g.arc(hx, hy, 11 / sc, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `bold ${13 / sc}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⇔', hx, hy); g.restore(); };
  const pencilOverlay = sc => { const P = S.act.pencil; g.save(); g.lineWidth = 3 / sc; g.strokeStyle = modeCol(); g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); g.restore(); };
  // lápis: o traço do dedo vira pontos da caneta (retas: cantos; curvas: alças suaves)
  const rdp = (pts, eps) => { if (pts.length < 3) return pts; let dm = 0, k = 0; const [a, b] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((b[1] - a[1]) * pts[i][0] - (b[0] - a[0]) * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (d > dm) { dm = d; k = i; } }
    if (dm > eps) { const l = rdp(pts.slice(0, k + 1), eps), r = rdp(pts.slice(k), eps); return l.slice(0, -1).concat(r); } return [a, b]; };
  const pencilDone = () => { const raw = S.act.pencil, k = cv.width / cv.getBoundingClientRect().width; if (raw.length < 6) return;
    let P = rdp(raw, (S.pen === 'retas' ? 9 : 4) * k); if (P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 40 * k) P.pop();
    if (S.pen === 'retas') for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m = ((ang % 90) + 90) % 90; if (m < 7 || m > 83) { if (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])) b[1] = a[1]; else b[0] = a[0]; } }
    if (P.length < 3) { X.toast('Traço curto demais.'); return; }
    const nm = isNorm(), sx = nm ? cv.width : 1, sy = nm ? cv.height : 1, n = P.map((q, i) => { const a = P[(i - 1 + P.length) % P.length], b = P[(i + 1) % P.length], cu = S.pen === 'curvas'; return { x: q[0] / sx, y: q[1] / sy, hx: cu ? (b[0] - a[0]) * .17 / sx : 0, hy: cu ? (b[1] - a[1]) * .17 / sy : 0 }; });
    snap(); if (S.mode === 'body') { S.D.body = { n, closed: true }; }
    else { const np = { n, closed: true, sym: symOn() }; if (S.mode === 'lights') np.c = S.view === 'tras' ? '#e0202a' : '#fff3c4'; if (S.mode === 'deep') np.w = .82; if (S.mode === 'raised') Object.assign(np, { w: .3, c: '#c9ccd2', z: 0 }); const L = coll(); L.push(np); S.sel = L.length - 1; S.cur = null; }
    AU.sfx('place'); X.toast(S.pen === 'retas' ? 'Pronto! Linhas retas — ajuste os pontos com a ✒️ caneta.' : 'Pronto! Curvas suaves — ajuste os pontos com a ✒️ caneta.'); tools(); };
  const tools = () => {
    const tb = $('mkTools'), P = coll(), sp = S.sel != null ? P[S.sel] : null; let h = '';
    if (S.mode === 'body') h = `<button class="gbtn" id="tbClr">🗑 Apagar contorno</button>`;
    if (['glass', 'lights', 'deep', 'raised'].includes(S.mode)) h = `<button class="gbtn p" id="tbNew">＋ Novo</button><button class="gbtn" id="tbDel">🗑 Tirar o selecionado</button>
      <button class="gbtn${symOn() ? ' p' : ''}" id="tbSym">⚖ Simetria ${symOn() ? 'ligada' : 'desligada'}</button>${sp ? `<button class="gbtn${sp.sym ? ' p' : ''}" id="tbSym1">⇔ Espelhar este ${sp.sym ? '✓' : ''}</button>` : ''}${symOn() ? '<button class="gbtn" id="tbSymC">⊕ Centro no meio</button>' : ''}`;
    if (['body', 'glass', 'lights', 'deep', 'raised'].includes(S.mode)) h = `<div class="grow" style="width:100%;gap:6px"><button class="gbtn${S.tool === 'caneta' ? ' p' : ''}" data-tool="caneta">✒️ Caneta</button><button class="gbtn${S.tool === 'lapis' ? ' p' : ''}" data-tool="lapis">✏️ Lápis</button>${S.tool === 'lapis' ? `<button class="gbtn${S.pen === 'retas' ? ' p' : ''}" data-pen="retas">📏 Retas</button><button class="gbtn${S.pen === 'curvas' ? ' p' : ''}" data-pen="curvas">〰 Curvas</button>` : ''}</div>` + h;
    if (S.mode === 'lights') h += sp ? `<div class="glbl" style="width:100%">Cor da luz</div>${LCOL.map(([c, n]) => `<button class="gbtn${sp.c === c ? ' p' : ''}" data-lc="${c}"><i class="gsw" style="background:${c}"></i>${n}</button>`).join('')}` : `<button class="gbtn${S.D.lights ? ' p' : ''}" id="tbL">💡 Faróis automáticos ${S.D.lights ? '✓' : ''}</button>`;
    if (S.mode === 'deep' && sp) h += `<label class="glbl" style="width:100%">Largura da parte funda (as bordas que sobram) <input type="range" id="tbDw" min=".3" max=".95" step=".01" value="${sp.w ?? .82}"></label>`;
    if (S.mode === 'raised' && sp) h += `<label class="glbl" style="width:100%">Largura da peça <input type="range" id="tbRw" min=".05" max="1" step=".01" value="${sp.w ?? .3}"></label><label class="glbl" style="width:100%">Afastar do meio (faz um par, um de cada lado) <input type="range" id="tbRz" min="0" max=".9" step=".01" value="${sp.z || 0}"></label>
      <div class="glbl" style="width:100%">Cor da peça</div>${sw('rc', ['#c9ccd2', '#2a2b2f', '#d8232a', '#ffcc1a', '#f2f2f2', '#2f6fd8', '#8a5a2b', S.D.col], sp.c)}<button class="gbtn${sp.metal ? ' p' : ''}" id="tbMt">✨ Metal ${sp.metal ? '✓' : ''}</button>`;
    if (S.mode === 'paint') h = `<div class="glbl" style="width:100%">Cor</div>${sw('c', COLS, S.D.col)}<label class="gbtn">🎨 outra<input type="color" id="tbCc" value="${S.D.col}" style="width:30px;height:24px"></label>
      <div class="glbl" style="width:100%">Teto de outra cor</div><button class="gbtn${!S.D.col2 ? ' p' : ''}" data-c2="">nenhum</button>${sw('c2', ['#f4efe2', '#2a2b2f', '#f2f2f2', '#d8232a'], S.D.col2)}
      <div class="glbl" style="width:100%">Faixa</div><button class="gbtn${!S.D.stripe ? ' p' : ''}" data-st="">nenhuma</button>${sw('st', ['#f2f2f2', '#111111', '#d8232a', '#ffcc1a', '#2f6fd8'], S.D.stripe)}
      <div class="glbl" style="width:100%">Aro das rodas</div>${sw('rim', ['#c9ccd2', '#222222', '#e0b84a', '#f2f2f2', '#d8232a'], S.D.rim)}
      <label class="glbl" style="width:100%">Largura do carrinho <input type="range" id="tbW" min=".3" max=".6" step=".01" value="${S.D.wf}"></label>`;
    tb.innerHTML = h;
    const on = (id, f) => { const e = $(id); if (e) e.onclick = f; }, inp = (id, f) => { const e = $(id); if (e) { e.onpointerdown = () => snap(); e.oninput = () => { f(+e.value); draw(); }; } };
    tb.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { S.tool = b.dataset.tool; AU.sfx('tap'); X.toast(S.tool === 'lapis' ? 'Lápis: desenhe com o dedo. Escolha Retas ou Curvas.' : 'Caneta: toque para pôr pontos e arraste para curvar.'); tools(); });
    tb.querySelectorAll('[data-pen]').forEach(b => b.onclick = () => { S.pen = b.dataset.pen; AU.sfx('tap'); tools(); });
    on('tbSym', () => { const v = symView(); S.D.symOn[v] = !S.D.symOn[v]; if (sp) sp.sym = S.D.symOn[v]; AU.sfx('tap'); tools(); draw(); });
    on('tbSym1', () => { snap(); sp.sym = !sp.sym; AU.sfx('tap'); tools(); draw(); });
    on('tbSymC', () => { snap(); delete S.D.axis[symView()]; AU.sfx('tap'); draw(); });
    on('tbClr', () => { snap(); S.D.body = { n: [], closed: false }; AU.sfx('place'); draw(); });
    on('tbNew', () => { S.cur = null; S.sel = null; AU.sfx('tap'); X.toast('Toque na imagem para começar.'); tools(); draw(); });
    on('tbDel', () => { const P2 = coll(); if (S.sel == null || !P2[S.sel]) { X.toast('Toque num desenho para selecionar.'); return; } snap(); P2.splice(S.sel, 1); S.sel = null; S.cur = null; tools(); draw(); });
    on('tbL', () => { S.D.lights = !S.D.lights; tools(); draw(); });
    on('tbMt', () => { snap(); sp.metal = !sp.metal; tools(); });
    tb.querySelectorAll('[data-lc]').forEach(b => b.onclick = () => { snap(); sp.c = b.dataset.lc; tools(); draw(); });
    tb.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => { snap(); sp.c = b.dataset.rc; tools(); draw(); });
    tb.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { snap(); S.D.col = b.dataset.c; tools(); draw(); });
    tb.querySelectorAll('[data-c2]').forEach(b => b.onclick = () => { snap(); S.D.col2 = b.dataset.c2 || null; tools(); draw(); });
    tb.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { snap(); S.D.stripe = b.dataset.st || null; tools(); draw(); });
    tb.querySelectorAll('[data-rim]').forEach(b => b.onclick = () => { snap(); S.D.rim = b.dataset.rim; tools(); draw(); });
    inp('tbDw', v => sp.w = v); inp('tbRw', v => sp.w = v); inp('tbRz', v => sp.z = v); inp('tbW', v => S.D.wf = v);
    const cc = $('tbCc'); if (cc) cc.oninput = e => { S.D.col = e.target.value; draw(); };
  };
  const setMode = m => { S.mode = m; S.sel = null; S.cur = null; if (!VIEWS[m] || !VIEWS[m].some(v => v[0] === S.view)) S.view = 'lado';
    box.querySelectorAll('#mkM button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    $('mkV').innerHTML = VIEWS[m] ? VIEWS[m].map(([k, n]) => `<button data-v="${k}" class="${S.view === k ? 'on' : ''}">${n}</button>`).join('') : '';
    $('mkV').querySelectorAll('button').forEach(b => b.onclick = () => { if (!S.D.body.closed) { X.toast('Feche o contorno da carroceria primeiro.'); return; } S.view = b.dataset.v; AU.sfx('tap'); setMode(S.mode); });
    $('mkTip').textContent = tips[m]; tools(); draw(); };
  box.querySelectorAll('#mkM button').forEach(b => b.onclick = () => { AU.sfx('tap'); if (b.dataset.m !== 'body' && b.dataset.m !== 'wheels' && b.dataset.m !== 'paint' && !S.D.body.closed) { X.toast('Feche o contorno da carroceria primeiro.'); return; } setMode(b.dataset.m); });
  if (!PT) box.querySelectorAll('#mkT button').forEach(b => b.onclick = () => { snap(); AU.sfx('ui'); S.D = b.dataset.t === 'livre' ? blank() : fromTemplate(b.dataset.t); setMode(b.dataset.t === 'livre' ? 'body' : S.mode); });
  $('mkZi').onclick = () => zoomAt(1.4, stage.clientWidth / 2, stage.clientHeight / 2); $('mkZo').onclick = () => zoomAt(1 / 1.4, stage.clientWidth / 2, stage.clientHeight / 2);
  $('mkZr').onclick = () => fit(); $('mkPan').onclick = () => { S.pan = !S.pan; $('mkPan').classList.toggle('on', S.pan); AU.sfx('tap'); };
  stage.onwheel = e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); };
  // toque/arraste na imagem (um dedo desenha; dois dedos dão zoom e arrastam)
  const P0 = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height, cv.width / r.width]; };
  let pinch = null;
  stage.onpointerdown = e => { if (e.target && e.target.closest && e.target.closest('.mkZ')) return; try { stage.setPointerCapture(e.pointerId); } catch (x) { } S.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (S.pts.size === 2) { if (S.act && S.act.fresh) { const u = S.hist.pop(); if (u) S.D = JSON.parse(u); } S.act = null; const a = [...S.pts.values()]; pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m: [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2] }; draw(); return; }
    if (S.pts.size > 2) return;
    if (S.pan) { S.act = { pan: [e.clientX, e.clientY] }; return; }
    const [x, y, k] = P0(e), R = 15 * k, now = performance.now(), dbl = now - S.lastTap < 320; S.lastTap = now;
    if (S.mode === 'paint') return;
    if (S.mode === 'wheels') { const W = S.D.wheels, i = W.findIndex(w => Math.hypot(w.x + w.r - x, w.y - y) < R), j = W.findIndex(w => Math.hypot(w.x - x, w.y - y) < w.r);
      snap(); if (i >= 0) { S.act = { rs: W[i] }; return; } if (j >= 0) { if (dbl) { W.splice(j, 1); draw(); AU.sfx('place'); return; } S.act = { mv: W[j], dx: W[j].x - x, dy: W[j].y - y }; return; }
      if (W.length >= 6) { X.toast('Até 6 rodas.'); S.hist.pop(); return; } const w = { x, y: GROUND - 60, r: 60 }; W.push(w); S.act = { mv: w, dx: 0, dy: 0, fresh: true }; AU.sfx('place'); draw(); return; }
    const nm = isNorm(), sx = nm ? cv.width : 1, sy = nm ? cv.height : 1, toL = q => ({ x: q.x * sx, y: q.y * sy }), px = [x / sx, y / sy], P = coll();
    if (symOn()) { const v = symView(), h = v === 'teto', a = axisOf(S.D, v), A = nm ? a * (h ? cv.height : cv.width) : a, hx = h ? 24 * k : A, hy = h ? A : 24 * k; if (Math.hypot(hx - x, hy - y) < R * 1.4) { snap(); S.act = { axis: v, h }; return; } }
    if (S.tool === 'lapis') { S.act = { pencil: [[x, y]] }; return; }
    // alças (bolinhas brancas) do desenho selecionado
    for (let pi = 0; pi < P.length; pi++) { if (S.mode !== 'body' && pi !== S.sel && pi !== S.cur) continue;
      for (const q of P[pi].n) for (const s of [1, -1]) { if (!q.hx && !q.hy) continue; const L = toL({ x: q.x + s * q.hx, y: q.y + s * q.hy }); if (Math.hypot(L.x - x, L.y - y) < R * .8) { snap(); S.act = { h: q, s, sx, sy }; return; } } }
    // pontos
    for (let pi = 0; pi < P.length; pi++) { const p = P[pi]; for (let ni = 0; ni < p.n.length; ni++) { const q = p.n[ni], L = toL(q); if (Math.hypot(L.x - x, L.y - y) > R) continue;
      if (!p.closed && ni === 0 && p.n.length >= 3 && (S.mode === 'body' || pi === S.cur)) { snap(); p.closed = true; S.cur = null; S.sel = pi; AU.sfx('place'); X.toast('Fechado! Arraste os pontos e as alças para acertar.'); tools(); draw(); return; }
      snap(); if (dbl) { p.n.splice(ni, 1); if (p.n.length < 3) p.closed = false; draw(); AU.sfx('place'); return; } const ch = S.sel !== pi; S.sel = pi; S.act = { n: q, dx: q.x - px[0], dy: q.y - px[1] }; if (ch) tools(); draw(); return; } }
    // ponto novo
    snap(); let p;
    if (S.mode === 'body') { p = S.D.body; if (p.closed) { S.hist.pop(); X.toast('Arraste os pontos para mudar, ou 🗑 para desenhar de novo.'); return; } }
    else { if (S.cur == null || !P[S.cur] || P[S.cur].closed) { const np = { n: [], closed: false, sym: symOn() }; if (S.mode === 'lights') np.c = S.view === 'tras' ? '#e0202a' : '#fff3c4'; if (S.mode === 'deep') np.w = .82; if (S.mode === 'raised') Object.assign(np, { w: .3, c: '#c9ccd2', z: 0 }); P.push(np); S.cur = P.length - 1; } p = P[S.cur]; if (S.sel !== S.cur) { S.sel = S.cur; tools(); } }
    const q = { x: px[0], y: px[1], hx: 0, hy: 0 }; p.n.push(q); S.act = { nh: q, sx, sy, fresh: true }; AU.sfx('tap'); draw(); };
  stage.onpointermove = e => { if (!S.pts.has(e.pointerId)) return; const old = S.pts.get(e.pointerId); S.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (S.pts.size === 2 && pinch) { const a = [...S.pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2], r = stage.getBoundingClientRect(); S.px += m[0] - pinch.m[0]; S.py += m[1] - pinch.m[1]; zoomAt(d / Math.max(1, pinch.d), m[0] - r.left, m[1] - r.top); pinch = { d, m }; return; }
    const A = S.act; if (!A) return; if (A.pan) { S.px += e.clientX - old[0]; S.py += e.clientY - old[1]; apply(); return; }
    const [x, y] = P0(e), nm = isNorm(), px = [x / (nm ? cv.width : 1), y / (nm ? cv.height : 1)]; A.fresh = false;
    if (A.rs) A.rs.r = Math.max(18, Math.min(150, Math.hypot(x - A.rs.x, y - A.rs.y)));
    else if (A.mv) { A.mv.x = x + A.dx; A.mv.y = y + A.dy; }
    else if (A.n) { A.n.x = px[0] + A.dx; A.n.y = px[1] + A.dy; }
    else if (A.axis) { const nm2 = isNorm(); S.D.axis[A.axis] = A.h ? (nm2 ? y / cv.height : y) : (nm2 ? x / cv.width : x); }
    else if (A.pencil) { const L = A.pencil[A.pencil.length - 1]; if (Math.hypot(L[0] - x, L[1] - y) > 2) A.pencil.push([x, y]); }
    else if (A.nh) { A.nh.hx = px[0] - A.nh.x; A.nh.hy = px[1] - A.nh.y; }
    else if (A.h) { A.h.hx = (px[0] - A.h.x) * A.s; A.h.hy = (px[1] - A.h.y) * A.s; }
    draw(); };
  stage.onpointerup = stage.onpointercancel = e => { if (S.act && S.act.pencil && S.pts.size === 1) { pencilDone(); S.act = null; draw(); } S.pts.delete(e.pointerId); if (S.pts.size < 2) pinch = null; if (!S.pts.size) S.act = null; };
  $('mkU').onclick = () => { const u = S.hist.pop(); if (!u) { X.toast('Nada para desfazer.'); return; } S.D = JSON.parse(u); S.cur = null; AU.sfx('tap'); tools(); draw(); };
  $('mkX').onclick = () => { X.panel('pMake', false); };
  $('mkOk').onclick = () => {
    if (PT) { const nrm = n => n.map(q => ({ x: +((q.x - OX) / PW).toFixed(4), y: +(1 - (q.y - OY) / PH).toFixed(4), hx: +(q.hx / PW).toFixed(4), hy: +(-q.hy / PH).toFixed(4) }));
      X.panel('pMake', false); AU.sfx('ui'); o.onDone({ deep: closedP(S.D.deep, S.D, 'lado').map(p => ({ n: nrm(p.n), w: p.w ?? .82 })), extr: closedP(S.D.raised, S.D, 'lado').map(p => ({ n: nrm(p.n), w: p.w ?? .3, c: p.c || '#c9ccd2', z: p.z || 0, metal: !!p.metal })) }); return; }
    const D = S.D; if (!D.body.closed || D.body.n.length < 3) { X.toast('Feche o contorno da carroceria (toque no primeiro ponto).'); setMode('body'); return; }
    if (D.wheels.length < 2) { X.toast('Ponha pelo menos 2 rodas.'); setMode('wheels'); return; }
    X.panel('pMake', false); AU.sfx('ui'); o.onDone(render(D), JSON.parse(JSON.stringify(D)));
  };
  setMode(PT ? (PT.mode || 'deep') : 'body'); requestAnimationFrame(fit); setTimeout(() => { try { stage.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }, 120);
}
export const TEMPLATES = T;
