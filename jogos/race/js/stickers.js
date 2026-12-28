// Race Maker ecaR — biblioteca de adesivos (criado por Diorge Terra)
// Adesivos prontos (desenhados aqui) + os que o jogador importa: a IA recorta o fundo e guarda no aparelho.
// No carrinho, cada adesivo é pintado em cima da foto daquele lado (vira parte da pintura do 3D).
import { STICKERS } from './carbuild.js';

const DBN = 'rmk_stickers', ST = 'stk';
const cache = new Map(); // id -> canvas
let list = []; // [{id, name, user}]
const idb = () => new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, fn) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(ST, mode), s = t.objectStore(ST), r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const toCanvas = im => { const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0); return c; };

/* ---------- adesivos prontos ---------- */
function mk(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; draw(x, w, h); return c; }
const star = (x, cx, cy, R, r, n = 5) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); };
const outline = (x, fill, stroke, lw) => { x.lineWidth = lw; x.strokeStyle = stroke; x.stroke(); x.fillStyle = fill; x.fill(); };
const BUILTIN = {
  chamas: ['Chamas', () => mk(512, 200, (x, w, h) => { const grd = x.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#ffe14a'); grd.addColorStop(.45, '#ff8a1a'); grd.addColorStop(1, '#d8232a');
    x.beginPath(); x.moveTo(8, h * .5); const tips = [[.25, .08], [.33, .45], [.48, .02], [.55, .42], [.72, .12], [.78, .45], [.98, .3], [.82, .62], [.99, .78], [.7, .7], [.6, .95], [.47, .66], [.33, .92], [.26, .62], [.12, .8]];
    let px = 8, py = h * .5; tips.forEach(([u, v]) => { const nx = u * w, ny = v * h; x.quadraticCurveTo((px + nx) / 2 + 10, (py + ny) / 2 - 8, nx, ny); px = nx; py = ny; }); x.quadraticCurveTo(40, h * .7, 8, h * .5); x.closePath(); outline(x, grd, '#1a0a05', 10); })],
  raio: ['Raio', () => mk(220, 320, (x) => { x.beginPath(); [[130, 8], [40, 175], [105, 175], [70, 312], [185, 120], [118, 120], [168, 8]].forEach(p => x.lineTo(p[0], p[1])); x.closePath(); outline(x, '#ffd23a', '#202020', 12); })],
  estrela: ['Estrela', () => mk(300, 300, (x) => { star(x, 150, 158, 138, 58); outline(x, '#ffd23a', '#7a4a00', 12); star(x, 150, 158, 80, 34); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill(); })],
  numero: ['Número 7', () => mk(300, 300, (x) => { x.beginPath(); x.arc(150, 150, 138, 0, 7); outline(x, '#ffffff', '#111', 14); x.fillStyle = '#d8232a'; x.font = '900 210px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7', 152, 162); })],
  bandeira: ['Quadriculada', () => mk(360, 240, (x) => { x.save(); x.beginPath(); x.moveTo(10, 20); x.bezierCurveTo(120, -10, 240, 60, 350, 20); x.lineTo(350, 220); x.bezierCurveTo(240, 260, 120, 190, 10, 220); x.closePath(); x.clip(); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 40, j * 40, 40, 40); } x.restore(); x.lineWidth = 8; x.strokeStyle = '#111'; x.stroke(); })],
  faixas: ['Faixas', () => mk(600, 120, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 14, 600, 36); x.fillStyle = '#d8232a'; x.fillRect(0, 70, 600, 36); })],
  coracao: ['Coração', () => mk(300, 280, (x) => { x.beginPath(); x.moveTo(150, 260); x.bezierCurveTo(20, 170, 0, 70, 70, 30); x.bezierCurveTo(115, 5, 145, 40, 150, 70); x.bezierCurveTo(155, 40, 185, 5, 230, 30); x.bezierCurveTo(300, 70, 280, 170, 150, 260); outline(x, '#ff3b6b', '#5a0a1e', 12); })],
  sorriso: ['Sorriso', () => mk(300, 300, (x) => { x.beginPath(); x.arc(150, 150, 138, 0, 7); outline(x, '#ffd23a', '#3a2a00', 12); x.fillStyle = '#3a2a00'; [105, 195].forEach(cx => { x.beginPath(); x.ellipse(cx, 115, 16, 26, 0, 0, 7); x.fill(); }); x.lineWidth = 16; x.strokeStyle = '#3a2a00'; x.beginPath(); x.arc(150, 160, 78, .25, Math.PI - .25); x.stroke(); })],
  marca: ['Race Maker', () => mk(560, 150, (x) => { x.beginPath(); x.roundRect(6, 6, 548, 138, 30); outline(x, '#111', '#ffd23a', 10); x.font = 'italic 900 64px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd23a'; x.fillText('RACE MAKER', 280, 66); x.font = 'italic 700 30px Arial'; x.fillStyle = '#fff'; x.fillText('ecaR', 280, 116); })],
  turbo: ['Turbo', () => mk(420, 150, (x) => { x.save(); x.transform(1, 0, -.25, 1, 30, 0); x.beginPath(); x.roundRect(10, 10, 380, 130, 18); outline(x, '#1f6ad8', '#0a1a3a', 10); x.restore(); x.font = 'italic 900 84px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = '#0a1a3a'; x.strokeText('TURBO', 212, 80); x.fillStyle = '#fff'; x.fillText('TURBO', 212, 80); })],
  pata: ['Pata', () => mk(280, 300, (x) => { x.fillStyle = '#2a2a2a'; x.beginPath(); x.ellipse(140, 200, 78, 66, 0, 0, 7); x.fill(); [[48, 105, -.4], [104, 58, -.1], [176, 58, .1], [232, 105, .4]].forEach(([cx, cy, a]) => { x.beginPath(); x.ellipse(cx, cy, 30, 40, a, 0, 7); x.fill(); }); })],
  tribal: ['Tribal', () => mk(560, 180, (x) => { x.beginPath(); x.moveTo(10, 150); x.bezierCurveTo(140, 140, 200, 20, 330, 30); x.bezierCurveTo(260, 60, 250, 110, 300, 120); x.bezierCurveTo(380, 130, 460, 40, 550, 20); x.bezierCurveTo(470, 90, 420, 170, 300, 165); x.bezierCurveTo(230, 160, 220, 110, 250, 80); x.bezierCurveTo(170, 110, 140, 165, 10, 150); x.closePath(); outline(x, '#111', '#111', 2); })],
};

export async function init() {
  if (init.p) return init.p;
  init.p = (async () => {
    list = Object.entries(BUILTIN).map(([k, v]) => { cache.set('b:' + k, v[1]()); return { id: 'b:' + k, name: v[0] }; });
    try { const rows = await tx('readonly', s => s.getAll()); for (const r of rows || []) { try { cache.set(r.id, toCanvas(await loadImg(r.data))); list.push({ id: r.id, name: r.name || 'Meu adesivo', user: true }); } catch (e) { } } } catch (e) { console.warn('adesivos', e); }
  })();
  return init.p;
}
export const all = () => list.slice();
export const get = id => cache.get(id);
const th = new Map();
export function thumb(id) { if (th.has(id)) return th.get(id); const c = cache.get(id); if (!c) return ''; const t = document.createElement('canvas'), k = Math.min(1, 96 / Math.max(c.width, c.height)); t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); const u = t.toDataURL('image/png'); th.set(id, u); return u; }

// guarda um adesivo novo (canvas já recortado)
export async function add(canvas, name) {
  const M = 384, s = Math.min(1, M / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(canvas.width * s)); c.height = Math.max(1, Math.round(canvas.height * s));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, c.width, c.height);
  const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), row = { id, name: name || 'Meu adesivo', data: c.toDataURL('image/png') };
  await tx('readwrite', s => s.put(row)); cache.set(id, c); list.push({ id, name: row.name, user: true }); return id;
}
export async function remove(id) { if (!id.startsWith('u')) return; await tx('readwrite', s => s.delete(id)); cache.delete(id); list = list.filter(x => x.id !== id); }

// pinta os adesivos daquele lado em cima da foto (só onde há carrinho, nunca no fundo)
function bake(k, img, stk) {
  if (!stk || !stk.length) return img;
  const mine = stk.filter(a => (a.k === k || (a.k === 'lados' && (k === 'lado_dir' || k === 'lado_esq'))) && cache.has(a.id)); if (!mine.length) return img;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  g.globalCompositeOperation = 'source-atop'; g.imageSmoothingQuality = 'high';
  mine.forEach(a => { const s = cache.get(a.id), sw = a.s * w, sh = sw * s.height / s.width, flipL = a.k === 'lados' && k === 'lado_esq';
    g.save(); g.translate((flipL ? 1 - a.u : a.u) * w, a.v * h); g.rotate((flipL ? -1 : 1) * (a.r || 0)); g.scale(a.f ? -1 : 1, 1); g.globalAlpha = a.o ?? 1; g.drawImage(s, -sw / 2, -sh / 2, sw, sh); g.restore(); });
  return c;
}
STICKERS.bake = bake;
STICKERS.ready = init;
