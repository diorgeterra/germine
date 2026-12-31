// 🏡 Vale dos lotes em 3D isométrico — Diga, Ordene, Germine! · criado por Diorge Terra
// Cada jogador tem um lote grande que cresce com as expansões, o ramo, as construções e as máquinas.
import * as THREE from 'three';
import { GLTFLoader } from './loaders/GLTFLoader.js';
import { mergeGeometries } from './loaders/BufferGeometryUtils.js';
import { KIT, kload, kmat, kmesh, Bicho, KM, KS, KWET, swayU, nightU, blinkU } from './kit.js';
export const loadKit = () => Promise.all([kload('kit'), kload('kit_bichos')]);
const KBL = kmat({ side: THREE.DoubleSide, blink: 1 });

const ZS = 36, FS = ZS * 3 + 6, GAP = 30, PITCH = FS + GAP, COLS = 4;
const SLOT = [5, 1, 2, 4, 6, 8, 9, 0, 3, 7, 11, 13, 14, 12, 15]; // jogador i -> lote (0..15); o 10 é o centro do vale
const ZORD = [[1, 1], [2, 1], [1, 0], [1, 2], [2, 0], [2, 2], [0, 1], [0, 0], [0, 2]];
const ZLV = [1, 1, 3, 4, 5, 6, 7, 9, 11];
const slotXY = s => [(s % COLS) * PITCH, ((s / COLS) | 0) * PITCH];
const SL = {}, ROWS = 10, farmXY = i => slotXY(SL[i] != null ? SL[i] : SLOT[i % SLOT.length]);

/* ---------- construtor de geometria única por fazenda (cores por vértice) ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
class GB {
  constructor() { this.g = []; }
  add(geo, col, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    if (geo.index) geo = geo.toNonIndexed();
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); geo.applyMatrix4(_m);
    if (geo.attributes.uv) geo.deleteAttribute('uv');
    if (!geo.attributes.normal) geo.computeVertexNormals();
    _c.set(col); const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(geo); return this;
  }
  box(w, h, d, col, x, y, z, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), col, x, y + h / 2, z, ry); }
  cyl(rt, rb, h, col, x, y, z, seg = 8, ry = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y + h / 2, z, ry); }
  cone(r, h, col, x, y, z, seg = 7, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg), col, x, y + h / 2, z, ry); }
  ball(r, col, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.IcosahedronGeometry(r, 0), col, x, y, z, 0, sx, sy, sz); }
  gable(w, h, d, col, x, y, z, ry = 0) { return this.add(prism(w, h, d), col, x, y, z, ry); }
  hip(w, h, d, col, x, y, z, ry = 0) { return this.add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), col, x, y + h / 2, z, ry + Math.PI / 4, w, h, d); }
  mesh(mat) { if (!this.g.length) return null; const g = mergeGeometries(this.g, false); this.g.forEach(x => x.dispose()); this.g = []; const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; }
}
function prism(w, h, d) {
  const x = w / 2, z = d / 2, v = [-x, 0, z, x, 0, z, x, h, 0, -x, 0, z, x, h, 0, -x, h, 0, x, 0, -z, -x, 0, -z, -x, h, 0, x, 0, -z, -x, h, 0, x, h, 0, -x, 0, -z, -x, 0, z, -x, h, 0, x, 0, z, x, 0, -z, x, h, 0];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
const rr = seed => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

/* ---------- peças ---------- */
function tree(g, x, z, s, r, fruit) {
  g.cyl(.45 * s, .65 * s, 3 * s, '#7a5230', x, 0, z, 6);
  if (r() < .5) { g.cone(3 * s, 6 * s, r() < .5 ? '#3f7a34' : '#4c8a3a', x, 2.2 * s, z); g.cone(2.2 * s, 4.5 * s, '#5a9a44', x, 5 * s, z); }
  else { g.ball(3.1 * s, r() < .5 ? '#5d9a3f' : '#4f8c3a', x, 5 * s, z, 1, .9, 1); if (fruit) for (let i = 0; i < 5; i++) g.ball(.5 * s, '#e9874a', x + (r() - .5) * 4 * s, 4 * s + r() * 3 * s, z + (r() - .5) * 4 * s); }
}
function fenceLine(g, x0, z0, x1, z1, col = '#a87a4a', h = 2.2) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 6)), ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) { const t = i / n; g.box(.5, h, .5, shade(col, .8), x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t); }
  g.box(L, .3, .25, col, (x0 + x1) / 2, h * .45, (z0 + z1) / 2, ry); g.box(L, .3, .25, col, (x0 + x1) / 2, h * .85, (z0 + z1) / 2, ry);
}
function pen(g, cx, cz, w, d, col) { const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2; fenceLine(g, x0, z0, x1, z0, col); fenceLine(g, x1, z0, x1, z1, col); fenceLine(g, x0, z1, x0 + w * .4, z1, col); fenceLine(g, x0 + w * .6, z1, x1, z1, col); fenceLine(g, x0, z0, x0, z1, col); }
function house(g, x, z, lv, col) {
  const roof = shade(col, .75), wall = '#f1e4c6', trim = '#fbf6ea';
  if (lv < 3) { g.box(13, 7, 10, wall, x, 0, z); g.gable(14.5, 5, 11.5, roof, x, 7, z); g.box(2.4, 4, .4, '#7a4e2a', x, 0, z + 5.1); g.box(2, 2, .3, '#9fd3ef', x - 4, 3, z + 5.1); g.box(2, 2, .3, '#9fd3ef', x + 4, 3, z + 5.1); g.box(1.2, 4, 1.2, '#8a5e36', x + 4, 9, z - 2); return; }
  if (lv < 6) { g.box(17, 8, 12, wall, x, 0, z); g.gable(18.5, 6, 13.5, roof, x, 8, z); g.box(17, .5, 4, '#b88a5a', x, 0, z + 8); for (const o of [-8, 8]) g.box(.6, 6, .6, trim, x + o, 0, z + 9.6); g.box(18, .5, 5, roof, x, 6, z + 8);
    g.box(2.6, 4.4, .4, '#7a4e2a', x, 0, z + 6.1); for (const o of [-5, 5]) g.box(2.4, 2.4, .3, '#9fd3ef', x + o, 3, z + 6.1); g.box(1.6, 6, 1.6, '#9a6a3a', x + 5, 10, z - 2); return; }
  g.box(20, 14, 13, wall, x, 0, z); g.hip(22, 7, 15, roof, x, 14, z); g.box(20, .5, 5, '#b88a5a', x, 0, z + 9); for (const o of [-9, 0, 9]) g.box(.7, 6.5, .7, trim, x + o, 0, z + 11); g.box(21, .6, 6, roof, x, 6.5, z + 9);
  g.box(3, 5, .4, '#7a4e2a', x, 0, z + 6.6); for (const o of [-6, 6]) { g.box(2.6, 2.6, .3, '#9fd3ef', x + o, 2.6, z + 6.6); g.box(2.6, 2.6, .3, '#9fd3ef', x + o, 9, z + 6.6); } g.box(2.6, 2.6, .3, '#9fd3ef', x, 9, z + 6.6); g.box(1.8, 6, 1.8, '#9a6a3a', x + 6, 17, z - 3);
}
function houseModern(g, x, z, lv, col, era) {
  const fl = era >= 2 ? (lv >= 6 ? 3 : 2) : 1, h = 6.5 * fl;
  g.box(18, h, 12, '#f4f4f2', x, 0, z); for (let f = 0; f < fl; f++) g.box(18.2, 2.4, 12.2, '#2f4a5e', x, 2.2 + f * 6.5, z);
  g.box(19.5, .6, 13.5, shade(col, .7), x, h, z); for (let i = -1; i <= 1; i++) g.box(4.2, .3, 3, '#24407a', x + i * 5, h + .7, z - 2, 0);
  g.box(3, 5, .3, '#3b3f45', x, 0, z + 6.1); g.box(20, .3, 6, '#cfd6dc', x, 0, z + 9);
  if (era >= 2) { g.cyl(.25, .25, 4, '#9aa3ad', x + 7, h, z - 4, 6); g.ball(.6, '#7fe0ff', x + 7, h + 4.2, z - 4); }
}
function robot(g) { g.box(1.6, 1.9, 1.2, '#cfd6dc', 0, .9, 0); g.box(1.2, 1, 1, '#3b3f45', 0, 2.9, 0); g.box(.9, .25, .1, '#4ff0ff', 0, 3.1, .55); g.cyl(.08, .08, .8, '#9aa3ad', 0, 3.9, 0, 5); g.ball(.18, '#ff5a4f', 0, 4.7, 0); g.box(.4, .9, .4, '#5a6470', -.5, 0, 0); g.box(.4, .9, .4, '#5a6470', .5, 0, 0); }
function dune(g, x, z, s, r) { g.ball(9 * s, '#e2c48e', x, -3 * s, z, 1.6, .55, 1); g.ball(6 * s, '#ead2a0', x + 4 * s, -1.5 * s, z - 3 * s, 1.4, .5, 1); }
function barn(g, x, z, big) { const s = big ? 1.25 : 1; g.box(14 * s, 9 * s, 12 * s, '#b8432c', x, 0, z); g.gable(15 * s, 6 * s, 13 * s, '#5a3a2a', x, 9 * s, z, Math.PI / 2); g.box(5 * s, 6 * s, .4, '#f3ead8', x, 0, z + 6 * s + .1); g.box(5.4 * s, .5, .5, '#f3ead8', x, 6 * s, z + 6 * s + .2); }
function silo(g, x, z) { g.cyl(3.4, 3.4, 16, '#c9ccd1', x, 0, z, 12); g.add(new THREE.SphereGeometry(3.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#9aa3ad', x, 16, z); }
function shed(g, x, z, w, d, h, wall, roof) { g.box(w, h, d, wall, x, 0, z); g.gable(w + 1, h * .45, d + 1, roof, x, h, z); }
function tractor(g, x, z, ry, col = '#c8362a') {
  const R = (dx, dz) => [x + Math.cos(ry) * dx + Math.sin(ry) * dz, z - Math.sin(ry) * dx + Math.cos(ry) * dz];
  let [a, b] = R(0, 0); g.box(5, 2.4, 2.8, col, a, 1.2, b, ry); [a, b] = R(-1.2, 0); g.box(2.2, 2.6, 2.6, '#2e3a46', a, 3.6, b, ry);
  for (const [dx, dz, r] of [[-1.6, 1.7, 1.6], [-1.6, -1.7, 1.6], [1.8, 1.5, 1], [1.8, -1.5, 1]]) { [a, b] = R(dx, dz); g.add(new THREE.CylinderGeometry(r, r, .9, 10), '#222', a, r, b, ry, 1, 1, 1, Math.PI / 2); }
}
function cropField(g, cx, cz, w, d, kind, r) {
  g.box(w, .4, d, '#7a5232', cx, 0, cz);
  const rows = Math.floor(d / 2.2), col = kind === 'trigo' ? '#e2c25a' : kind === 'soja' ? '#6aa24a' : kind === 'milho' ? '#4f8f3a' : '#6aa24a';
  for (let i = 0; i < rows; i++) { const z = cz - d / 2 + 1.1 + i * 2.2; if (kind === 'milho') { for (let j = 0; j < w / 2.4; j++) { const x = cx - w / 2 + 1.2 + j * 2.4; g.cyl(.2, .3, 4, col, x, .4, z, 5); g.ball(.5, '#e9c84a', x + .4, 3, z); } }
    else g.box(w - 1, kind === 'trigo' ? 1.8 : 1.4, 1.1, i % 2 ? col : shade(col, .9), cx, .4, z); }
}
const CROP = { alface: ['#7cc46a', null], rucula: ['#4f8a3a', null], cenoura: ['#5f9a3a', '#e8812a'], pepino: ['#4f8a3a', '#2f6a2a'], brocolis: ['#2f6a3a', '#3f7a3a'], pimentao: ['#4f8a3a', '#d9402b'], tomate: ['#4f8a3a', '#d9402b'], batata: ['#5f9a3a', '#b98a4a'], cebola: ['#8ab85a', '#e9e0c9'], trigo: ['#d9c05a', '#e8cf6a'], soja: ['#5f9a3a', '#8ab85a'], berinjela: ['#4f8a3a', '#5a2a6a'], abobora: ['#4f8a3a', '#e8812a'], morango: ['#4f8a3a', '#e03a4a'], milho: ['#4f8f3a', '#e9c84a'], couve: ['#3f7a34', null], repolho: ['#8ac46a', null] };
const KIND = { alface: 'r', rucula: 'r', couve: 'r', repolho: 'r', brocolis: 'r', acafrao: 'r', tomate: 'e', pimentao: 'e', pepino: 'e', berinjela: 'e', baunilha: 'e', cenoura: 't', batata: 't', cebola: 't', beterraba: 't', milho: 'm', trigo: 'w', soja: 'b', morango: 'a', abobora: 'a', melancia: 'a', shiitake: 'c', pitaia: 'e', jabuticaba: 'e' };
const XCOL = { shiitake: ['#8a5a3a', '#c98a5a'], pitaia: ['#3f8a4a', '#e83a8a'], jabuticaba: ['#3f7a34', '#3a1a4a'], baunilha: ['#5a9a4a', '#f6e7a0'], acafrao: ['#6a9a5a', '#b06ad9'], melancia: ['#4f8a3a', '#2f7a3a'], beterraba: ['#5f9a3a', '#a02a5a'] };
function cropPlant(g, k, st, x, z) {
  const [leaf, fr] = CROP[k] || XCOL[k] || ['#5f9a3a', '#e9c84a'], y = .8, lt = shade(leaf, 1.25), dk = shade(leaf, .8);
  if (st <= 0) { g.cone(.16, .7, lt, x - .2, y, z, 4); g.cone(.16, .7, leaf, x + .2, y, z, 4); return; }
  const s = [0, .6, .85, 1.1][st], K = KIND[k] || 'b';
  if (K === 'r') { for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(new THREE.SphereGeometry(.75 * s, 5, 4), i % 2 ? leaf : lt, x + Math.cos(a) * .55 * s, y + .42 * s, z + Math.sin(a) * .55 * s, -a, .75, .7, 1.05); } g.ball(.6 * s, fr || shade(leaf, 1.45), x, y + .75 * s, z, 1, .85, 1); }
  else if (K === 'e') { g.box(.14, 3 * s, .14, '#a87a4a', x, y, z); for (let i = 0; i < 3; i++) g.ball((.8 - i * .14) * s, i % 2 ? lt : leaf, x + (i % 2 ? .15 : -.15), y + (.6 + i * .85) * s, z, 1, .8, 1); if (st >= 3) for (let i = 0; i < 5; i++) g.ball(.3, fr, x + Math.cos(i * 1.9) * .72, y + .6 + i * .42, z + Math.sin(i * 1.9) * .72); else if (st === 2) for (let i = 0; i < 3; i++) g.ball(.14, '#ffe27a', x + Math.cos(i * 2.1) * .65, y + .7 + i * .5, z + Math.sin(i * 2.1) * .65); }
  else if (K === 't') { for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(new THREE.ConeGeometry(.2 * s, 1.7 * s, 4), i % 2 ? leaf : lt, x + Math.cos(a) * .3 * s, y + .9 * s, z + Math.sin(a) * .3 * s, 0, 1, 1, 1, Math.sin(a) * .4, -Math.cos(a) * .4); } if (st >= 3) g.ball(.52, fr, x, y + .12, z, 1, .75, 1); }
  else if (K === 'm') { g.cyl(.12, .17, 3.6 * s, leaf, x, y, z, 5); for (let i = 0; i < 4; i++) { const a = i * 1.9; g.add(new THREE.ConeGeometry(.22, 1.9 * s, 4), i % 2 ? leaf : lt, x + Math.cos(a) * .55 * s, y + (.9 + i * .55) * s, z + Math.sin(a) * .55 * s, 0, 1, 1, 1, Math.sin(a) * .9, -Math.cos(a) * .9); } if (st >= 3) { g.ball(.36, fr, x + .4, y + 2, z, .8, 1.8, .8); g.cone(.25, .8, '#e8d39a', x, y + 3.9, z, 5); } }
  else if (K === 'w') { const c = st >= 3 ? '#e8c65a' : leaf; for (let i = 0; i < 6; i++) { const a = i * 1.05, dx = Math.cos(a) * .55, dz = Math.sin(a) * .55; g.box(.1, 2.3 * s, .1, st >= 3 ? '#d9b84a' : '#9aba5a', x + dx, y, z + dz); if (st >= 2) g.ball(.22, c, x + dx, y + 2.4 * s, z + dz, .8, 1.9, .8); } }
  else if (K === 'a') { g.ball(.95 * s, leaf, x, y + .3 * s, z, 1.15, .5, 1.15); g.ball(.55 * s, lt, x + .4, y + .5 * s, z - .3, 1.1, .5, 1.1); if (st >= 3) { const big = k === 'morango' ? .3 : .85; for (let i = 0; i < (k === 'morango' ? 4 : 1); i++) g.ball(big, fr, x + Math.cos(i * 1.7) * .7, y + big * .7, z + Math.sin(i * 1.7) * .7 + .2, 1, .85, 1); } }
  else if (K === 'c') { for (let i = 0; i < 3; i++) { const a = i * 2.1; g.cyl(.14, .18, .8 * s, '#efe0c4', x + Math.cos(a) * .5, y, z + Math.sin(a) * .5, 5); g.ball(.5 * s, fr, x + Math.cos(a) * .5, y + .85 * s, z + Math.sin(a) * .5, 1, .55, 1); } }
  else { g.ball(.95 * s, leaf, x, y + .6 * s, z, 1, .8, 1); g.ball(.6 * s, lt, x + .3, y + 1 * s, z + .1, 1, .8, 1); if (st >= 3 && fr) for (let i = 0; i < 4; i++) g.ball(.28, fr, x + Math.cos(i * 1.6) * .85, y + .7, z + Math.sin(i * 1.6) * .85); }
}

/* ---------- texturas de emoji e placas ---------- */
const TEX = {};
function emoTex(t, bubble) { const key = t + (bubble ? '*' : ''); if (TEX[key]) return TEX[key]; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  if (bubble) { x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(48, 44, 40, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#5a9e4b'; x.lineWidth = 6; x.stroke(); x.beginPath(); x.moveTo(38, 80); x.lineTo(48, 94); x.lineTo(58, 80); x.fill(); }
  x.font = (bubble ? 52 : 72) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, bubble ? 46 : 52);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return TEX[key] = tx; }
function sprite(tex, s) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false })); m.scale.set(s, s, 1); return m; }
function labelTex(text, col) { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d');
  x.fillStyle = '#3b2412e6'; x.beginPath(); x.roundRect(4, 8, 504, 96, 26); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(56, 56, 30, 0, 7); x.fill();
  x.fillStyle = '#fbf3df'; x.font = 'bold 44px Nunito, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText(text.slice(0, 22), 100, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ---------- bichos (modelos do Blender) ---------- */
const GL = new GLTFLoader(), GLB = {};
function glb(n) { return GLB[n] || (GLB[n] = new Promise((ok, no) => GL.load('js3d/models/' + n + '.json', g => ok(g.scene), undefined, no))); }
const HIP = { vaca: 1.7, cavalo: 2.7, porco: .85, ovelha: 1, cabra: 1.45, galinha: .42, galo: .42, pato: .4, cao: .9 };
function animal(n, s) { const g = new THREE.Group(), kg = KIT['an_' + n]; if (kg) { const mt = kmat({ side: THREE.DoubleSide, walk: HIP[n] || .3 }), m = kg.userData.R ? new Bicho(kg) : new THREE.Mesh(kg, mt); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); g.userData.w = mt.userData.w; g.userData.mt = mt; return g; } glb(n).then(sc => { const o = sc.clone(true); o.scale.setScalar(s); g.add(o); }).catch(() => {}); return g; }

/* ---------- kit 3D modelado no Blender (blender/kit_fazenda.py) ---------- */
let SEA = 0; const SG = {};
function seaGeo(n) { // copa das árvores muda com a estação; ipês florescem no inverno e na primavera
  const g = KIT[n]; if (!g || !/^arv/.test(n) || !SEA) return g; const k = n + SEA; if (SG[k]) return SG[k]; const o = g.clone(), c = o.attributes.color.array, ip = n === 'arv1' && SEA > 1, t = SEA === 1 ? (n === 'arv0' ? [1.9, .82, .12] : [2.1, .5, .1]) : ip ? (SEA === 2 ? [2.1, .62, 1.35] : [2.5, 1.75, .16]) : SEA === 2 ? [.72, .86, .32] : [.42, 1.12, .2];
  for (let i = 0; i < c.length; i += 3) if (c[i + 1] > c[i] * 1.15) { const l = c[i + 1]; c[i] = l * t[0]; c[i + 1] = l * t[1]; c[i + 2] = l * t[2]; } o.userData.kit = 1; return (SG[k] = o); }
class KL { // lista de peças -> uma malha instanciada por modelo
  constructor() { this.l = {}; }
  put(n, x, y, z, ry = 0, s = 1, tint) { (this.l[n] || (this.l[n] = [])).push([x, y, z, ry, s, tint]); return this; }
  into(G) { const o = new THREE.Object3D(), c = new THREE.Color(); for (const n in this.l) { const g = seaGeo(n); if (!g) continue; const L = this.l[n], sw = /^(arv|maca|pinho|arb|tufo|flor|en_gira|fu_pal)/.test(n), m = new THREE.InstancedMesh(g, /^(na_|ju_fog)/.test(n) ? KBL : sw ? KS : KM, L.length); L.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[3], 0); o.scale.setScalar(q[4]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q[5] || '#ffffff').multiplyScalar(n === 'pinho' ? 1.9 : 1)); }); m.castShadow = !/^(tufo|flor)/.test(n); m.receiveShadow = true; m.computeBoundingSphere(); G.add(m); } } }
const CG = {}; // 6 plantas por canteiro juntas numa geometria só
function cropGeo(k, st) { const n = st <= 0 ? 'c_muda' : 'c_' + k + '_' + (st >= 3 ? 3 : 2), src = KIT[n]; if (!src) return null; const key = n + (st === 1 ? 's' : ''); if (CG[key]) return CG[key]; const L = [], r = rr(k.length * 77 + st), big = /abobora|melancia/.test(k) && st > 1;
  for (const [a, b] of big ? [[-1.7, -.9], [1.5, -.8], [-.1, 1]] : [[-2.1, -1.2], [0, -1.2], [2.1, -1.2], [-2.1, 1.2], [0, 1.2], [2.1, 1.2]]) { const g = src.clone(), q = (st === 1 ? .68 : 1) * (.94 + r() * .14) * (big ? 1.25 : 1.12); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(a, 0, b), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(q, q, q))); L.push(g); }
  const m = mergeGeometries(L); m.userData.kit = 1; return (CG[key] = m); }
/* chão do lote pintado: gramado com lâminas, terra batida, caminho e mata */
const GTX = {};
function lotTex(nz, sand, land, sv) { const key = nz + (sand ? 's' : '') + (land ? 'L' : '') + (sv ? 'N' : ''); if (GTX[key]) return GTX[key]; const N = 2048, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rr(41), U = N / FS, P = v => (v + FS / 2) * U;
  const gr = sand ? ['#d6bc82', '#c9ad70', '#e2cb96', '#bfa568'] : ['#86bd4c', '#78b043', '#97cb58', '#6ba43c'], wd = sand ? '#c7a765' : '#5b8f39';
  x.fillStyle = gr[0]; x.fillRect(0, 0, N, N);
  const blob = (px, pz, R, col, a) => { const g = x.createRadialGradient(px, pz, 0, px, pz, R); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(px - R, pz - R, R * 2, R * 2); x.globalAlpha = 1; };
  for (let i = 0; i < 260; i++) blob(r() * N, r() * N, 60 + r() * 170, gr[1 + (r() * 3 | 0)], .35);
  ZORD.forEach(([row, col], k) => { if (k < nz) return; const cx = P((col - 1) * ZS), cz = P((row - 1) * ZS), H = ZS * U / 2; for (let i = 0; i < 46; i++) blob(cx + (r() - .5) * H * 1.7, cz + (r() - .5) * H * 1.7, H * (.35 + r() * .3), wd, .5); });
  // lâminas de grama
  for (let i = 0; i < 52000; i++) { const px = r() * N, pz = r() * N, h = 5 + r() * 10; x.strokeStyle = r() < .5 ? (sand ? '#b3965866' : '#4f8a2e55') : (sand ? '#f0dcae66' : '#c0e67a55'); x.lineWidth = 1.2 + r(); x.beginPath(); x.moveTo(px, pz); x.lineTo(px + (r() - .5) * 7, pz - h); x.stroke(); }
  // terra: borda irregular em três camadas
  const dirt = pts => { for (const [w, col, a] of [[1.5, sand ? '#a88748' : '#5f8a35', .35], [.75, '#b98e58', .9], [0, '#d2aa72', 1]]) { x.globalAlpha = a; x.fillStyle = col; for (const [px, pz, R] of pts) { x.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const an = i / n * 6.283, q = (R + w) * U * (.93 + .14 * Math.sin(an * 3 + px * 1.7 + pz)); x[i ? 'lineTo' : 'moveTo'](P(px) + Math.cos(an) * q, P(pz) + Math.sin(an) * q); } x.fill(); } } x.globalAlpha = 1; };
  const path = []; if (!sv) for (let z = 1; z < FS / 2; z += 1.1) path.push([Math.sin(z * .16) * .7, z, 2.7 + Math.sin(z * .7) * .25]); if (land && !sv) { for (let z = -FS / 2; z < 1; z += 1.1) path.push([Math.sin(z * .16) * .7, z, 2.6]); for (let q = 6; q < FS / 2; q += 1.1) path.push([q, Math.sin(q * .2), 2.1], [-q, Math.sin(q * .2), 2.1]); } else for (let t = 0; t <= 1; t += .08) { path.push([-8 + 8 * t, .5 + Math.sin(t * 3) * 1, 2.1]); path.push([10 - 10 * t, 1.5 + t, 2.6]); path.push([11 * t, 12.5, 1.9]); } if (!land) path.push([10, 0, 4.2], [-8, 0, 2.8]); dirt(path);
  for (let i = 0; i < (path.length ? 2600 : 0); i++) { const p = path[r() * path.length | 0], a = r() * 6.28, d = r() * p[2] * .95, px = P(p[0] + Math.cos(a) * d), pz = P(p[1] + Math.sin(a) * d), q = 1 + r() * 4.5; x.fillStyle = ['#b98f5c', '#e6c593', '#c29a66', '#a88458'][r() * 4 | 0]; x.beginPath(); x.ellipse(px, pz, q * 1.4, q, 0, 0, 7); x.fill(); }
  x.lineCap = 'round'; for (const o of sv ? [] : [-1.15, 1.15]) { x.strokeStyle = '#a57c4a77'; x.lineWidth = .55 * U; x.beginPath(); for (let z = 4; z < FS / 2; z += 1) x[z > 4 ? 'lineTo' : 'moveTo'](P(Math.sin(z * .16) * .7 + o), P(z)); x.stroke(); }
  // florzinhas no gramado
  if (!sand) for (let i = 0; i < 900; i++) { const px = r() * N, pz = r() * N; x.fillStyle = ['#ffffff', '#ffe27a', '#ffd0e4'][r() * 3 | 0]; x.globalAlpha = .75; x.beginPath(); x.arc(px, pz, 1.6 + r() * 1.6, 0, 7); x.fill(); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const ks = Object.keys(GTX); if (ks.length > 4) { GTX[ks[0]].dispose(); delete GTX[ks[0]]; } return (GTX[key] = t); }

/* ================= a cena ================= */
export function createFarm3D(host, H) {
  const mob = matchMedia('(pointer:coarse)').matches;
  const ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let PR = Math.min(devicePixelRatio || 1, mob ? 1.75 : 2); ren.setPixelRatio(PR); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; let shDirty = true, shT = 0, shX = 1e9, shZ = 1e9;
  host.appendChild(ren.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe3f2'); scene.fog = new THREE.Fog('#bfe3f2', 900, 1700);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
  scene.add(new THREE.HemisphereLight('#dcefff', '#9a8a5a', 1.75));
  const sun = new THREE.DirectionalLight('#ffe6b8', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const SC = sun.shadow.camera; SC.left = -150; SC.right = 150; SC.top = 150; SC.bottom = -150; SC.near = 10; SC.far = 900; sun.shadow.bias = -.0008; sun.shadow.normalBias = .12; scene.add(sun, sun.target);
  const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const GLASS = new THREE.MeshLambertMaterial({ color: '#cfeaf5', transparent: true, opacity: .45, depthWrite: false });
  const WATER = new THREE.MeshLambertMaterial({ color: '#4aa3d8', transparent: true, opacity: .85 });
  const DOME = new THREE.MeshLambertMaterial({ color: '#bfe8ff', transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide });

  let WKG = null, wkMake = null; const HITS = []; let GROUND = null, GRASS = null;
  /* chão do vale: grama com textura e estradas de terra entre os lotes */
  const W0 = -PITCH * .5 - 60, W1 = PITCH * (COLS - .5) + 60, Z1 = PITCH * (ROWS - .5) + 60;
  { const tl = new THREE.TextureLoader(), gt = tl.load('img/tex/grama.webp'); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(40, 40); gt.colorSpace = THREE.SRGBColorSpace;
    GRASS = gt; const gm = GROUND = new THREE.Mesh(new THREE.PlaneGeometry(W1 - W0 + 900, Z1 - W0 + 900), new THREE.MeshLambertMaterial({ map: gt, color: '#b7d98a' })); gm.rotation.x = -Math.PI / 2; gm.position.set((W0 + W1) / 2, -.05, (W0 + Z1) / 2); gm.receiveShadow = true; scene.add(gm);
    const g = new GB(), r = rr(77), tt = tl.load('img/tex/areia.webp'); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(1, 46); tt.colorSpace = THREE.SRGBColorSpace; const rm = new THREE.MeshLambertMaterial({ map: tt, color: '#fff0c8' });
    for (let i = 0; i <= ROWS; i++) { const p = (i - .5) * PITCH; for (const v of [0, 1]) { if (!v && i > COLS) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(GAP * .5, v ? W1 - W0 : Z1 - W0), rm); m.rotation.set(-Math.PI / 2, 0, v * Math.PI / 2); m.position.set(v ? (W0 + W1) / 2 : p, .06 + v * .03, v ? p : (W0 + Z1) / 2); m.receiveShadow = true; scene.add(m); } }
    const WK = new KL(); for (let i = 0; i <= ROWS; i++) for (let j = 0; j < 100; j++) for (const v of [0, 1]) { if (!v && i > COLS) continue; const a = W0 + r() * ((v ? W1 : Z1) - W0), o = (i - .5) * PITCH + (r() < .5 ? -1 : 1) * (8.4 + r() * 3.2); if (Math.abs(((a / PITCH + .5) % 1 + 1) % 1) < .09 || Math.abs(((a / PITCH + .5) % 1 + 1) % 1) > .91) continue; const n = ['tufo', 'tufo', 'tufo', 'flor0', 'arb', 'flor1', 'pedra'][r() * 7 | 0]; WK.put(n, v ? a : o, 0, v ? o : a, r() * 6, n === 'pedra' ? .4 + r() * .4 : n === 'arb' ? .7 + r() * .5 : 1 + r() * .5); }
    for (let i = 0; i < 320; i++) { const x = W0 - 60 + r() * (W1 - W0 + 120), z = W0 - 60 + r() * (Z1 - W0 + 120); if (x > W0 + 30 && x < W1 - 30 && z > W0 + 30 && z < Z1 - 30) continue; WK.put(['arv0', 'arv1', 'pinho'][r() * 3 | 0], x, 0, z, r() * 6, 1.1 + r() * .6); } wkMake = () => { if (WKG) { scene.remove(WKG); WKG.traverse(m => m.isInstancedMesh && m.dispose()); } WKG = new THREE.Group(); scene.add(WKG); const o = {}; for (const n in WK.l) for (const q of WK.l[n]) { const c = Math.floor((q[0] - W0) / 210) + '_' + Math.floor((q[2] - W0) / 210); (o[c] || (o[c] = new KL())).put(n, ...q); } for (const c in o) o[c].into(WKG); shDirty = true; }; wkMake();
    // centro do vale (lote 10): loja de ração, casa agrícola e posto
    const [cx, cz] = slotXY(10); g.box(FS, .2, FS, '#d9c69a', cx, 0, cz);
    shed(g, cx - 30, cz - 25, 26, 16, 9, '#e9d6a8', '#7a4e2a'); shed(g, cx + 28, cz - 25, 22, 14, 8, '#cfe0c0', '#3d6b35'); g.box(18, 7, 10, '#f2f2f2', cx + 25, 0, cz + 28); g.box(26, .8, 14, '#d9402b', cx + 25, 9, cz + 28); for (const o of [-10, 10]) g.box(.8, 9, .8, '#cccccc', cx + 25 + o, 0, cz + 34);
    shed(g, cx - 28, cz + 26, 24, 14, 10, '#e2e6ea', '#8da2b3'); g.cyl(1.4, 1.6, 14, '#9aa3ad', cx - 36, 0, cz + 22, 8);
    for (let i = 0; i < 6; i++) tree(g, cx - 50 + i * 20, cz, 1.1, r);
    scene.add(g.mesh(MAT));
    for (const [t, x, z, act] of [['🏪', cx - 30, cz - 25, 'forn'], ['🌱', cx + 28, cz - 25, 'forn'], ['⛽', cx + 25, cz + 28, 'forn'], ['🏭', cx - 28, cz + 26, 'forn']]) { const s = sprite(emoTex(t, true), 9); s.position.set(x, 22, z); scene.add(s); hitBox(scene, x, z, 26, 18, 14, { t: act }); }
    const lb = sprite(labelTex('Centro do vale', '#e0a020'), 1); lb.scale.set(44, 9.6, 1); lb.position.set(cx, 30, cz + 10); scene.add(lb);
  }
  function hitBox(par, x, z, w, d, h, ud) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.visible = false; m.position.set(x, h / 2, z); m.userData = ud; par.add(m); HITS.push(m); return m; }

  /* ---------- fazendas ---------- */
  const F = {};
  const LAGO = new THREE.ShaderMaterial({ uniforms: { t: swayU, n: nightU }, vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*instanceMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: 'uniform float t,n; varying vec3 w; void main(){ float a=sin(w.x*1.1+t*1.1)+sin(w.z*1.5-t*.8+w.x*.5)+sin((w.x+w.z)*2.3+t*1.7)*.6; vec3 c=mix(vec3(.05,.36,.55),vec3(.16,.62,.78),.5+a*.16); c+=smoothstep(1.7,2.3,a)*.5; c*=1.-n*.55; gl_FragColor=vec4(c,1.); }' });
  const DSZ = { fonte: .85, coreto: .9, lago: .95, balanco: .85, estatua: .9 };
  function clearFarm(f) { f.dr = null; if (!f.g) return; f.an.forEach(a => a.o.userData.mt && a.o.userData.mt.dispose()); scene.remove(f.g); f.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.kit) o.geometry.dispose(); if (o.material && o.material !== KM && o.material !== KS && o.material !== KWET && o.material !== MAT && o.material !== GLASS && o.material !== WATER && o.material !== LAGO) { if (o.material.map && !Object.values(TEX).includes(o.material.map) && !Object.values(GTX).includes(o.material.map)) o.material.map.dispose(); o.material.dispose(); } }); for (let i = HITS.length - 1; i >= 0; i--) if (HITS[i].userData.fi === f.d.i && !HITS[i].userData.pl) HITS.splice(i, 1); f.an = []; f.spin = []; f.bob = []; }
  /* ---------- fazenda arrumável: cada construção é um item com lugar próprio ---------- */
  const CV = 4.8, qr = r => (r || 0) * Math.PI / 2, nzD = d => Math.max(3, Math.min(9, (d.z || 2) + 1)), offL = d => { const [ox, oz] = farmXY(d.i); return (d.lands || []).map(q => { const [a, b] = slotXY(q); return [a - ox, b - oz]; }); };
  const MP = [[-20, 6], [-24, -12], [20, 8], [-17, 12], [24, -6], [-4, 8], [4, -22], [-16, -22], [18, -22], [-24, 2], [24, 14], [-10, 16], [0, -24]];
  function dentro(d, x, z, w, h, LO) { const E = FS / 2 - 1.2, a = w / 2, b = h / 2, L = [[0, 0], ...LO], cab = (u, v, A, B) => Math.abs(x - u) + a <= A && Math.abs(z - v) + b <= B; let ok = L.some(([u, v]) => cab(u, v, E, E)); if (!ok) for (let i = 0; i < L.length && !ok; i++) for (let j = i + 1; j < L.length && !ok; j++) { const [u, v] = L[i], [p, q] = L[j]; if (v === q && Math.abs(u - p) === PITCH) ok = cab((u + p) / 2, v, E + PITCH / 2, E); else if (u === p && Math.abs(v - q) === PITCH) ok = cab(u, (v + q) / 2, E, E + PITCH / 2); } if (!ok) return 0;
    if (Math.abs(x) - a < E && Math.abs(z) - b < E) { for (let k = nzD(d); k < 9; k++) { const [row, col] = ZORD[k], cx = (col - 1) * ZS, cz = (row - 1) * ZS; if (Math.abs(x - cx) < ZS / 2 + a - .5 && Math.abs(z - cz) < ZS / 2 + b - .5) return 0; } } return 1; }
  const bate = (p, q, f = .6) => Math.abs(p.x - q.x) < (p.w + q.w) / 2 - f && Math.abs(p.z - q.z) < (p.h + q.h) / 2 - f, NU = { galpao: 'Galinheiro', curral: 'Curral', baia: 'Chiqueiro', aprisco: 'Aprisco', estufa: 'Estufa' }, NM3 = { silo: 'Silo', tanque: 'Tanque de leite', trator2: 'Trator', fabracao: 'Fábrica de ração', queijaria: 'Queijaria', comedouro: 'Comedouro', classif: 'Classificador de ovos', ordenha: 'Ordenha', envase: 'Envase de leite', irrig: 'Irrigação', embal: 'Embaladora', balanca: 'Balança', tosq: 'Tosquiadeira', solar: 'Placas solares', barco: 'Barco' };
  const EXT = { silo: ['Silo', 7.5, 7.5, 16, 1], celeiro: ['Celeiro', 13, 14, 14, 1], moinho: ['Moinho', 8, 8, 16, 0], poco: ['Poço', 5, 5, 6, 1], maca: ['Macieira', 5, 5, 9, 1] };
  function itens(d) {
    const M = d.lay && d.lay.m || {}, sand = (d.era || 0) >= 3, fut = (d.era || 0) >= 2, X3 = !!KIT.fu_casa, full = d.me || d.v, L = [], LO = offL(d), nz = nzD(d), tam = [d.lv < 4 ? 'casa0' : d.lv < 8 ? 'casa1' : 'casa2'][0], hn = KIT[tam] ? tam : 'casa0';
    const add = (id, n, x, z, w, h, rot, ud, H9, dr) => { const m = M[id], o = { id, n, x, z, w, h, rot, ud, H9, dr, r: 0, dx: x, dz: z }; if (m) { o.x = m[0]; o.z = m[1]; o.r = rot ? m[2] | 0 : 0; o.mv = 1; } L.push(o); return o; };
    add('casa', 'Casa', -8.8, -8.4, 18, 14, 1, { t: 'house' }, 12, (K, g, G, f, x, z, a) => { if (fut && X3) K.put('fu_casa', x, .3, z, a, .92); else if (sand) houseModern(g, x, z, d.lv, d.col, d.era); else K.put(full ? hn : 'casa0', x, .3, z, a, full ? 1 : 1.1); });
    add('celeiro', 'Celeiro', 10.6, -9, 13, 14, 1, { t: 'barn' }, 14, (K, g, G, f, x, z, a) => K.put(fut && X3 ? 'fu_celeiro' : 'celeiro', x, .3, z, a, 1));
    if (d.lv >= 4 && !d.m.silo) add('silo0', 'Silo', 21, -13, 7.5, 7.5, 1, { t: 'barn' }, 16, (K, g, G, f, x, z, a) => K.put('silo', x, .3, z, a, .95));
    if (full) add('moinho', 'Moinho', -15.5, -18.5, 8, 8, 0, { t: 'nada' }, 16, (K, g, G, f, x, z) => { K.put('moinho', x, .3, z, 0, 1); const ct = kmesh('cata'); ct.position.set(x, 15.5, z + 1.9); G.add(ct); f.spin.push(ct); });
    add('quadro', 'Quadro de pedidos', 11.6, 11.4, 8, 4, 0, { t: 'ob' }, 8, (K, g, G, f, x, z) => { K.put('quadro', x, .3, z, 0, 1); for (let i = 0; i < Math.min(4, d.ob); i++) K.put('papel', x - 2.2 + i * 1.5, 3.95 + (i % 2) * .16, z + .32, (i % 2 - .5) * .1, 1); if (d.me && d.ob) { const sp = sprite(emoTex('📋', true), 5.4); sp.position.set(x, 11, z); G.add(sp); f.bob.push(sp); } });
    if (d.truck) add('camin', 'Caminhonete', -12.5, 11, 5, 8, 1, { t: 'nada' }, 5, (K, g, G, f, x, z, a) => K.put('caminhonete', x, .3, z, .25 + a, .82));
    if (!sand && !d.out) { add('poco', 'Poço', -15.4, 4.6, 5, 5, 1, { t: 'nada' }, 6, (K, g, G, f, x, z, a) => K.put('poco', x, .3, z, .3 + a, .92)); add('fardo', 'Fardos', 18.4, -1.5, 5, 5, 1, { t: 'nada' }, 4, (K, g, G, f, x, z, a) => K.put('fardo', x, .3, z, .2 + a, .95)); add('maca1', 'Macieira', 17.2, 6.2, 5, 5, 1, { t: 'nada' }, 9, (K, g, G, f, x, z, a) => K.put('maca', x, .3, z, 1 + a, .86)); add('maca2', 'Macieira', -19.5, -4, 5, 5, 1, { t: 'nada' }, 9, (K, g, G, f, x, z, a) => K.put('maca', x, .3, z, 2 + a, .8)); }
    if (d.dog) add('cao', 'Casinha do cachorro', -18, 2, 4, 4, 0, { t: 'nada' }, 4, (K, g, G, f, x, z) => { g.box(3, 2.2, 3, '#a87a4a', x, 0, z); g.gable(3.6, 1.6, 3.6, '#7a3a2a', x, 2.2, z); addAnimal(G, f, 'cao', x + 7, z + 5, 12, 9); });
    const old2 = Object.entries(d.a || {}).filter(([, n]) => n > 0); if (old2.length) add('piq', 'Piquete', -27, -26, 17, 13, 0, { t: 'nada' }, 4, (K, g, G, f, x, z) => { pen(g, x, z, 16, 12, '#a87a4a'); let c = 0; for (const [k, n] of old2) for (let j = 0; j < Math.min(2, n) && c < 6; j++, c++) addAnimal(G, f, k, x, z, 13, 9); });
    const slots = []; for (let k = 2; k < nz; k++) { const [row, col] = ZORD[k], x = (col - 1) * ZS, z = (row - 1) * ZS; slots.push([x, z - 8.5], [x, z + 8.5]); } for (const [a, b] of LO) for (const z of [-42, -20, 16, 40]) slots.push([a - 36, b + z], [a + 36, b + z]);
    let j = 0; const US = []; for (const k in d.u) for (let q = 0; q < d.u[k]; q++, j++) { const uid = 'u_' + k + '_' + q, ex = d.lay && d.lay.x && d.lay.x[uid]; if (ex) j--; const sl = ex ? null : slots[j]; if (!sl && !M[uid]) continue; US.push(add('u_' + k + '_' + q, NU[k] || 'Lavoura de ' + k, sl ? sl[0] : 0, sl ? sl[1] : 0, 32, 15, 0, { t: 'unit', k }, 8, (K, g, G, f, x, z, a, r, warm) => unit(g, G, f, k, x, z, d, r, K, warm))); }
    Object.keys(d.m).filter(k => d.m[k] && k !== 'domo').forEach((k, j) => { const p = MP[j]; if (!p) return; const s8 = k === 'silo'; add('m_' + k, NM3[k] || 'Máquina', p[0], p[1], s8 ? 7.5 : 7, s8 ? 7.5 : 7, 0, { t: 'mq', k }, s8 ? 16 : 8, (K, g, G, f, x, z) => { machine(g, G, f, k, x, z, K); if (k === 'barco') { g.box(7, .8, 2.6, '#e9e0d0', x, 0, z + 5); g.cyl(.15, .15, 7, '#7a5230', x, .8, z + 5, 5); } }); });
    (d.lay && d.lay.e || []).forEach((q, i) => { const B = EXT[q.k]; if (!B) return; L.push({ id: 'e' + i, n: B[0], x: q.x, z: q.z, w: B[1], h: B[2], rot: B[4], r: q.r || 0, mv: 1, dx: q.x, dz: q.z, ud: { t: 'nada' }, H9: B[3], dr: (K, g, G, f, x, z, a) => { K.put(q.k, x, .3, z, a, q.k === 'maca' ? .86 : 1); if (q.k === 'moinho') { const ct = kmesh('cata'); ct.position.set(x, 15.5, z + 1.9); G.add(ct); f.spin.push(ct); } } }); });
    if (X3) (d.deco || []).forEach((q, i) => { const A = q.k === 'agua', o = { id: 'd' + i, n: A ? 'Lago' : 'Enfeite', x: q.x, z: q.z, w: A ? 13 : 5, h: A ? 13 : 5, rot: !A, r: 0, mv: 1, agua: A, dx: q.x, dz: q.z, ud: { t: 'deco', i }, H9: A ? 2 : 5, dr: (K, g, G, f, x, z, a) => { if (A) { const m = new THREE.Mesh(new THREE.CircleGeometry(6.5, 26).rotateX(-Math.PI / 2), WATER); m.position.set(x, .5, z); if (f.pv) G.add(m); } else K.put('en_' + q.k, x, .3, z, (q.r || 0) + a, DSZ[q.k] || 1); } }; L.push(o); });
    const np = d.plots.length, cap = d.me ? np + 1 : np, fim = d.me ? 24 * (1 + LO.length) : 24; for (let i = 0; i < cap; i++) { if (i >= fim && !M['c' + i]) continue; const [x, z] = plXZ(i); add('c' + i, 'Canteiro', x, z, 6.8, 5.7, 0, null, 2, null).pl = i; }
    // quem ainda está no lugar de sempre sai da frente do que foi mudado
    const fix = L.filter(o => o.mv), tent = (o, x, z) => { const q = { x, z, w: o.w, h: o.h }; return dentro(d, x, z, o.w, o.h, LO) && !fix.some(p => bate(q, p)); };
    if (fix.some(o => M[o.id] || o.id[0] === 'e')) for (const o of L) { if (o.mv) continue; if (!fix.some(p => bate(o, p))) continue; let ok = 0; if (US.includes(o)) for (const [x, z] of slots) if (!US.some(u => u !== o && bate({ x, z, w: 32, h: 15 }, u)) && tent(o, x, z)) { o.x = x; o.z = z; ok = 1; break; } for (let q = 4; q < 110 && !ok; q += 4) for (let a = 0; a < 16 && !ok; a++) { const x = Math.round(o.dx + Math.cos(a * .393) * q), z = Math.round(o.dz + Math.sin(a * .393) * q); if (tent(o, x, z) && !L.some(p => p !== o && bate({ x, z, w: o.w, h: o.h }, p))) { o.x = x; o.z = z; ok = 1; } } fix.push(o); }
    const bv = slots.find(([x, z]) => !L.some(o => bate({ x, z, w: 30, h: 14 }, o))); return { L, slots, bv, nu: US.length, LO };
  }
  /* estradas e conexões: quadradinhos que se emendam sozinhos */
  const VIA = { t: ['#d2a468', '#a87c48'], p: ['#c4bfb2', '#8f8a7e'], a: ['#50545c', '#e9e0c0'] };
  function vias(g, K, d) { const st = d.lay && d.lay.st || {}, cn = d.lay && d.lay.cn || {}, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const c in st) { const v = VIA[st[c]]; if (!v) continue; const [a, b] = c.split(',').map(Number), x = a * CV, z = b * CV, viz = D4.map(([u, w]) => !!st[(a + u) + ',' + (b + w)]); g.box(CV - .3, .1, CV - .3, v[1], x, .3, z); g.box(CV - 1.1, .16, CV - 1.1, v[0], x, .3, z); D4.forEach(([u, w], i) => { if (!viz[i]) return; const m = CV / 2 - .4; g.box(u ? .8 : CV - .3, .1, u ? CV - .3 : .8, v[1], x + u * m, .3, z + w * m); g.box(u ? 1.3 : CV - 1.1, .16, u ? CV - 1.1 : 1.3, v[0], x + u * (m - .15), .3, z + w * (m - .15)); });
      const h = ((a * 73 + b * 151) % 7 + 7) % 7; if (st[c] === 'p') for (const [u, w, q] of [[-1, -.9, .9], [.9, -1, .82], [-.9, 1, .86], [1, .8, .94]]) g.box(1.55, .1, 1.45, shade(v[0], q + h * .015), x + u, .42, z + w); else if (st[c] === 't') for (const [u, w] of [[-1.1 + h * .1, .6], [.8, -1 + h * .2]]) g.box(.5, .06, .4, '#b98a52', x + u, .45, z + w, h); else { const ho = viz[0] || viz[1], ve = viz[2] || viz[3]; if (ho !== ve) g.box(ho ? 1.6 : .22, .05, ho ? .22 : 1.6, '#ffd34a', x, .45, z); } }
    for (const c in cn) { const k = cn[c], [a, b] = c.split(',').map(Number), x = a * CV, z = b * CV; let V = D4.filter(([u, w]) => cn[(a + u) + ',' + (b + w)] === k); const so = !V.length; if (so) V = [[1, 0], [-1, 0]];
      if (k === 'c') { g.box(.5, 2.3, .5, '#86602f', x, .2, z); for (const [u, w] of V) for (const y of [1, 1.9]) g.box(u ? CV / 2 : .25, .28, u ? .25 : CV / 2, '#b98350', x + u * CV / 4, y, z + w * CV / 4); }
      else if (k === 'n') { g.ball(.62, '#2f78b8', x, .95, z); for (const [u, w] of V) g.add(new THREE.CylinderGeometry(.4, .4, CV / 2, 8), '#3f9be0', x + u * CV / 4, .95, z + w * CV / 4, 0, 1, 1, 1, w ? Math.PI / 2 : 0, u ? Math.PI / 2 : 0); g.box(.3, .8, .3, '#7a8a9a', x, .2, z); }
      else if (k === 'e') { g.box(1.9, .25, 1.9, '#2b2e33', x, 1.2, z); for (const [u, w] of V) { g.box(u ? CV / 2 : 1.7, .22, u ? 1.7 : CV / 2, '#2b2e33', x + u * CV / 4, 1.22, z + w * CV / 4); for (const o of [-1, 1]) g.box(u ? CV / 2 - .9 : .22, .5, u ? .22 : CV / 2 - .9, '#f0b429', x + u * (CV / 4 + .45) + (u ? 0 : o * .95), 1.1, z + w * (CV / 4 + .45) + (u ? o * .95 : 0)); } for (const o of [-.7, .7]) g.box(.25, 1.1, .25, '#7a8a9a', x + o, .2, z + o); if (((a + b) % 3 + 3) % 3 === 0) g.box(.9, .7, .9, '#c98a4a', x, 1.45, z); }
      else if (k === 'f') { g.cyl(.18, .24, 5.6, '#7a5230', x, .2, z, 6); g.box(1.6, .18, .18, '#7a5230', x, 5.3, z); for (const [u, w] of so ? [] : V) g.box(u ? CV / 2 : .07, .07, u ? .07 : CV / 2, '#23262b', x + u * CV / 4, 5.5, z + w * CV / 4); } } }
  // produção ligada ao celeiro ou ao silo por estrada, esteira, cano ou fio
  function ligadas(d, IT) { const st = d.lay && d.lay.st || {}, cn = d.lay && d.lay.cn || {}, tem = c => st[c] || cn[c] && cn[c] !== 'c', toca = o => { const L = []; for (let a = Math.floor((o.x - o.w / 2 - 2.6) / CV); a <= Math.ceil((o.x + o.w / 2 + 2.6) / CV); a++) for (let b = Math.floor((o.z - o.h / 2 - 2.6) / CV); b <= Math.ceil((o.z + o.h / 2 + 2.6) / CV); b++) if (tem(a + ',' + b) && Math.abs(a * CV - o.x) < o.w / 2 + 4 && Math.abs(b * CV - o.z) < o.h / 2 + 4) L.push(a + ',' + b); return L; }, V = new Set(), Q = []; for (const o of IT) if (o.id === 'celeiro' || o.id === 'silo0' || o.id === 'm_silo') for (const c of toca(o)) if (!V.has(c)) { V.add(c); Q.push(c); }
    while (Q.length) { const [a, b] = Q.pop().split(',').map(Number); for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = (a + u) + ',' + (b + w); if (tem(c) && !V.has(c)) { V.add(c); Q.push(c); } } } return IT.filter(o => o.ud && o.ud.t === 'unit' && toca(o).some(c => V.has(c))).map(o => o.id); }
  function buildFarm(d, old) {
    const f = F[d.i] || (F[d.i] = { an: [], spin: [], bob: [] }); clearFarm(f); f.d = d;
    const [ox, oz] = farmXY(d.i), G = new THREE.Group(); G.position.set(ox, 0, oz); f.g = G; scene.add(G);
    const g = new GB(), r = rr(d.i * 131 + 7), hb = (x, z, w, dd, h, ud) => hitBox(G, x, z, w, dd, h, Object.assign({ fi: d.i }, ud));
    const zc = (row, col) => [(col - 1) * ZS, (row - 1) * ZS], nz = Math.max(3, Math.min(9, (d.z || 2) + 1)), own = [d.slot].concat(d.lands || []), LO = (d.lands || []).map(q => { const [a, b] = slotXY(q); return [a - ox, b - oz]; });
    // chão do lote
    const sand = (d.era || 0) >= 3, K = new KL(), full = d.me || d.v, warm = n => { if (!KIT[n]) { kload('kit_' + n).then(() => { if (F[d.i] === f) f.d = Object.assign({}, f.d, { sig: '' }); }); return false; } return true; };
    g.box(FS, .3, FS, d.out ? '#9a9a6a' : sand ? '#cdb27a' : '#7fb648', 0, 0, 0);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(FS, FS), new THREE.MeshLambertMaterial({ map: lotTex(nz, sand, false, !!(d.lay && d.lay.st)), color: d.out ? '#b8b08a' : '#ffffff' })); gp.rotation.x = -Math.PI / 2; gp.position.y = .32; gp.receiveShadow = true; G.add(gp);
    ZORD.forEach(([row, col], k) => { const [x, z] = zc(row, col); if (k < nz) return; const next = k === nz;
      if (sand) dune(g, x + (r() - .5) * 8, z + (r() - .5) * 8, .9 + r() * .4, r);
      else { const spots = [[-11, -11], [1, -12], [12, -9], [-12, 1], [11, 3], [-9, 12], [3, 12], [13, 13], [0, 0]]; spots.forEach(([a, b], q) => { if (next && q > 7 || r() < .16) return; const n = ['arv0', 'pinho', 'arv1', 'pinho', 'arv0'][r() * 5 | 0]; K.put(n, x + a + (r() - .5) * 6, .3, z + b + (r() - .5) * 6, r() * 6, .82 + r() * .42, ['#ffffff', '#f0ffd8', '#e4f2d0'][r() * 3 | 0]); }); }
      for (let i = 0; i < 3; i++) K.put('pedra', x + (r() - .5) * 28, .2, z + (r() - .5) * 28, r() * 6, .7 + r() * .7); if (!sand) for (let i = 0; i < 14; i++) K.put(['tufo', 'tufo', 'arb', 'arbf', 'flor2'][r() * 5 | 0], x + (r() - .5) * 33, .3, z + (r() - .5) * 33, r() * 6, .8 + r() * .5);
      if (d.me && next) { const sp = sprite(emoTex('🔒', true), 6.4); sp.position.set(x, 12, z); G.add(sp); f.bob.push(sp); }
      hb(x, z, ZS - 2, ZS - 2, 3, { t: 'lock', lv: ZLV[k], zi: k }); });
    // cerca, porteira
    const IA = itens(d), vago = (x, z, m = 1.5) => !IA.L.some(o => (o.pl == null || o.pl < d.plots.length) && Math.abs(o.x - x) < o.w / 2 + m && Math.abs(o.z - z) < o.h / 2 + m); const e = FS / 2 - 1, GM = () => new THREE.MeshLambertMaterial({ map: lotTex(9, sand, true, !!(d.lay && d.lay.st)) });
    own.forEach((sl, n) => { const [lx, lz] = n ? LO[n - 1] : [0, 0], has = q => own.includes(q), cx = sl % COLS, JOIN = { w: cx > 0 && has(sl - 1), e: cx < COLS - 1 && has(sl + 1), n: has(sl - COLS), s: has(sl + COLS) };
      for (let i = 0; i < 18; i++) { const a = -e + 3.05 + i * 6.1; if (!JOIN.n) K.put('cerca', lx + a, .25, lz - e, 0, 1.015); if (!JOIN.w) K.put('cerca', lx - e, .25, lz + a, Math.PI / 2, 1.015); if (!JOIN.e) K.put('cerca', lx + e, .25, lz + a, Math.PI / 2, 1.015); if (!JOIN.s && (n || Math.abs(a) > 8.2)) K.put('cerca', lx + a, .25, lz + e, 0, 1.015); }
      if (!n && !JOIN.s) K.put('porteira', 0, .25, e, 0, .98);
      for (const h of [1, 0]) if (h ? JOIN.e : JOIN.s) { const pg = new THREE.PlaneGeometry(h ? GAP + 1 : FS, h ? FS : GAP + 1), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) h ? uv.setX(i, uv.getX(i) * .26 + .7) : uv.setY(i, uv.getY(i) * .26 + .04); const m = new THREE.Mesh(pg, GM()); m.rotation.x = -Math.PI / 2; m.position.set(lx + (h ? PITCH / 2 : 0), .34, lz + (h ? 0 : PITCH / 2)); m.receiveShadow = true; G.add(m);
          for (let i = 0; i < 5; i++) for (const q of [-e, e]) { const o = PITCH / 2 - 12.2 + i * 6.1; h ? K.put('cerca', lx + o, .25, lz + q, 0, 1.015) : K.put('cerca', lx + q, .25, lz + o, Math.PI / 2, 1.015); }
          for (let i = 0; i < 26; i++) { const u = PITCH / 2 + (r() - .5) * 26, v = (r() - .5) * 100; if (Math.abs(v) < 5 || !vago(lx + (h ? u : v), lz + (h ? v : u))) continue; K.put(i % 5 ? 'tufo' : i % 10 ? 'flor0' : 'arb', lx + (h ? u : v), .3, lz + (h ? v : u), r() * 6, .8 + r() * .4); } }
      if (n) { g.box(FS, .3, FS, sand ? '#cdb27a' : '#7fb648', lx, 0, lz); const m = new THREE.Mesh(new THREE.PlaneGeometry(FS, FS), GM()); m.rotation.x = -Math.PI / 2; m.position.set(lx, .32, lz); m.receiveShadow = true; G.add(m);
        if (!sand) { for (const [a, b, q] of [[-14, -48, 'arv0'], [12, -47, 'maca'], [-11, -34, 'maca'], [13, -32, 'maca'], [-13, -20, 'maca'], [12, -18, 'maca'], [-50, -50, 'arv1'], [50, -50, 'arv0'], [-50, 48, 'pinho'], [50, 49, 'arv1']]) if (vago(lx + a, lz + b, 3)) K.put(q, lx + a, .3, lz + b, r() * 6, .95); if (vago(lx - 12, lz - 6, 3)) K.put('poco', lx - 12, .3, lz - 6, 1, .92); if (vago(lx + 12, lz + 8, 3)) K.put('fardo', lx + 12, .3, lz + 8, .5, 1); if (vago(lx + 11, lz - 6, 4)) K.put('trator', lx + 11, .3, lz - 6, -.5, 1);
          for (let i = 0; i < 90; i++) { const a = (r() - .5) * 106, b = (r() - .5) * 106; if (Math.abs(a) < 5 || Math.abs(b) < 4 || (Math.abs(a) < 18 && b > 17 && b < 54) || !vago(lx + a, lz + b)) continue; K.put(i % 8 ? 'tufo' : 'flor1', lx + a, .3, lz + b, r() * 6, .8 + r() * .4); } } } });
    // casa, celeiro, silo, máquinas e produção: cada um no lugar que o dono escolheu
    const hl = d.lv < 4 ? 'casa0' : d.lv < 8 ? 'casa1' : 'casa2', hn = KIT[hl] ? hl : 'casa0'; if (full && !sand) warm(hl);
    const fut = (d.era || 0) >= 2, X3 = !!KIT.fu_casa; if (!X3) kload('kit_extra').then(() => { if (F[d.i] === f) f.d = Object.assign({}, f.d, { sig: '' }); });
    f.it = {}; for (const o of IA.L) f.it[o.id] = o; for (const o of IA.L) { if (!o.dr || f.pega === o.id) continue; o.dr(K, g, G, f, o.x, o.z, qr(o.r), r, warm); const v = o.r % 2; hb(o.x, o.z, v ? o.h : o.w, v ? o.w : o.h, o.H9, Object.assign({ id: o.id }, o.ud)); } vias(g, K, d); const casaP = !(d.lay && d.lay.m && d.lay.m.casa); if (d.me && H.lig) H.lig(ligadas(d, IA.L));
    if (sand && X3) { const q = rr(d.i * 31 + 9); for (let i = 0; i < 26; i++) { const x = (q() - .5) * (FS - 10), z = (q() - .5) * (FS - 10); if (Math.abs(x) < 20 && z > -20) continue; K.put(i % 3 ? 'fu_cacto' : 'fu_palmeira', x, .3, z, q() * 6, .7 + q() * .5); } for (const [a, b] of [[-17, 3], [17, 4], [17, -1]]) K.put('fu_palmeira', a, .3, b, a, .95); }
    if (fut && X3 && d.me) for (let i = 0; i < 3; i++) { const m = kmesh('fu_drone'); m.scale.setScalar(.8); G.add(m); f.dr = f.dr || []; f.dr.push({ m, p: i * 2.1 }); }
    // festas do calendário e enfeites do jogador
    if (X3 && d.me && d.fes === 'natal') { K.put('na_arvore', -6.6, .3, 8.4, 0, .74); K.put('na_treno', 8, .3, 5.4, 2.7, .62); if (!fut) K.put('na_luz' + hl.slice(-1), f.it.casa.x, .3, f.it.casa.z, qr(f.it.casa.r)); if (hn !== hl) K.l['na_luz' + hl.slice(-1)] = []; hb(-6.6, 8.4, 6, 6, 9, { t: 'gift' }); }
    if (X3 && d.me && d.fes === 'junina') { K.put('ju_fogueira', -7, .3, 9, 0, .9); for (const [a, b, c] of [[-8, 5, 0], [8, 5, 0], [0, 17.6, 0]]) K.put('ju_band', a, .3, b, c, .95); hb(-7, 9, 6, 6, 5, { t: 'gift' }); }
    if (d.gift && d.fes) { const sp = sprite(emoTex('🎁', true), 5.4); sp.position.set(-6.6, d.fes === 'natal' ? 13 : 8, 8.4); G.add(sp); f.bob.push(sp); }
    { const A = (d.deco || []).filter((q, i) => q.k === 'agua' && f.pega !== 'd' + i); if (A.length) { const dc = (r, y, mt, sg) => { const im = new THREE.InstancedMesh(new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), mt, A.length), o = new THREE.Object3D(); A.forEach((q, i) => { o.position.set(q.x, y + i * .0015, q.z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; im.renderOrder = sg; G.add(im); }; dc(7.9, .37, new THREE.MeshLambertMaterial({ color: '#8fae5a' }), 0); dc(7.3, .41, new THREE.MeshLambertMaterial({ color: '#e0c890' }), 0); dc(6.5, .47, LAGO, 0); A.forEach((q, i) => { for (let j = 0; j < 9; j++) { const a = j * .7 + i, x = q.x + Math.cos(a) * 7.7, z = q.z + Math.sin(a) * 7.7; if (A.some(w => w !== q && Math.hypot(w.x - x, w.z - z) < 7.4)) continue; K.put(['tufo', 'pedra', 'tufo', 'flor0', 'tufo'][j % 5], x, .3, z, a, j % 5 === 1 ? .55 : 1.1); } }); const sp = sprite(emoTex('🎣', true), 5); sp.position.set(A[0].x, 7, A[0].z); G.add(sp); if (d.me) f.bob.push(sp); } }
    if (!sand && !d.out) { const q = rr(d.i * 17 + 3), FL = ['flor0', 'flor1', 'flor2']; 
      if (casaP) for (const [a, b, c] of [[-14.6, -1.4, 'arbf'], [-4.6, -1.2, 'arb'], [-2.4, -2, 'flor1'], [-12.6, -1, 'flor0'], [-10.6, -.8, 'flor1'], [16.6, -1, 'arb'], [5, -1.4, 'arbf']]) K.put(c, a, .3, b, q() * 6, .75);
      for (let i = 0; i < (full ? 190 : 50); i++) { const x = (q() - .5) * (FS - 6), z = (q() - .5) * (FS - 6), cc = Math.round(x / ZS) + 1, cr = Math.round(z / ZS) + 1, k = ZORD.findIndex(o => o[0] === cr && o[1] === cc); if (k < 0 || k >= nz || (Math.abs(x) < 4.2 && z > -1) || (k === 1 && Math.abs(x) < 17.8) || (Math.abs(x) < 17 && z > -17 && z < 3)) continue; K.put(i % 9 ? 'tufo' : FL[i % 3], x, .3, z, q() * 6, .75 + q() * .5); } }
    // canteiros (área da frente)
    const np = d.plots.length;
    if (d.me) { syncMe(d); if (PG) PG.position.set(ox, 0, oz); }
    else for (let i = 0; i < np; i++) { if (!f.it['c' + i]) continue; const { x, z } = f.it['c' + i], pl = d.plots[i]; K.put('canteiro', x, .3, z); if (pl.k) { const cg = cropGeo(pl.k, pl.s); if (cg) { const m = new THREE.Mesh(cg, KM); m.position.set(x, 1.05, z); G.add(m); } } hb(x, z, 6.6, 5.4, 2, { t: 'plot', i }); }
    // construções de produção (2 por área aberta, da 3ª em diante)
    if (d.me && IA.bv && IA.nu < IA.slots.length) { const [x, z] = IA.bv, sp = sprite(emoTex('🔨', true), 5.4); sp.position.set(x, 7, z); G.add(sp); f.bob.push(sp); K.put('fardo', x + 9, .3, z, 1, .5); hb(x, z, 28, 14, 3, { t: 'build' }); }
    if (d.m.domo) { const dm = new THREE.Mesh(new THREE.SphereGeometry(FS * .52, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), DOME); dm.scale.y = .45; G.add(dm); }
    if ((d.era || 0) >= 2) for (let j = 0; j < (d.me ? 2 : 1); j++) { const rg = new GB(); robot(rg); const o = new THREE.Group(); o.add(rg.mesh(MAT)); G.add(o); f.an.push({ o, cx: 0, cz: 6, w: 50, d: 40, x: (r() - .5) * 30, z: 6 + (r() - .5) * 20, tx: 0, tz: 0, wt: r() * 2, sp: 3 }); }
    if (d.out) { const sp = sprite(emoTex('🏚️', true), 10); sp.position.set(0, 22, 0); G.add(sp); }
    K.into(G); const m = g.mesh(MAT); if (m) G.add(m);
    // placa com o nome
    const lb = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex((d.me ? '⭐ ' : '') + d.name + ' · Nv ' + d.lv, d.col), depthWrite: false })); lb.scale.set(26, 5.7, 1); lb.position.set(0, 12.6, FS / 2 + 1); lb.visible = !d.me; G.add(lb);
    f.lb = lb;
  }
  /* ---------- meus canteiros: cada um é separado, para crescer, balançar e ser colhido com o dedo ---------- */
  const PLO = [], plXZ = i0 => { const L = i0 >= 24 ? PLO[(i0 / 24 | 0) - 1] : null, i = i0 % 24, q = plXZ0(i); return L ? [q[0] + L[0], q[1] + L[1]] : q; }, plXZ0 = i => [[-12.9, -6.1, 6.1, 12.9][i % 4], 21.5 + ((i / 4) | 0) * 5.75];
  let PG = null; const PLT = [];
  function syncMe(d) { if (!PG) { PG = new THREE.Group(); scene.add(PG); }
    const [ox, oz] = farmXY(d.i); PG.position.set(ox, 0, oz); PG.visible = !d.out; PLO.length = 0; for (const q of d.lands || []) { const [a, b] = slotXY(q); PLO.push([a - ox, b - oz]); } const CAP = 24 * (1 + PLO.length);
    const n = d.plots.length, want = n + (n < CAP ? 1 : 0), IP = {}; if (d.lay && d.lay.m) for (const o of itens(d).L) if (o.pl != null) IP[o.pl] = [o.x, o.z];
    while (PLT.length > want) { const p = PLT.pop(); PG.remove(p.g); const hi = HITS.indexOf(p.hit); if (hi >= 0) HITS.splice(hi, 1); }
    for (let i = 0; i < want; i++) { const [x, z] = IP[i] || (i < CAP ? plXZ(i) : [1e6, 1e6]), pl = d.plots[i] || { nw: 1 }, sg = pl.nw ? 'new' : (pl.k || '-') + (pl.s || 0) + (pl.r ? 'r' : ''); let p = PLT[i]; if (p && (p.x !== x || p.z !== z)) { p.x = x; p.z = z; p.g.position.set(x, 0, z); }
      if (!p) { const g = new THREE.Group(); g.position.set(x, 0, z); PG.add(g); p = PLT[i] = { g, x, z, sig: '' }; p.hit = hitBox(g, 0, 0, 7.2, 5.8, 2.4, { fi: d.i, t: 'plot', i, pl: 1, id: 'c' + i }); }
      p.hit.userData.t = pl.nw ? 'new' : 'plot'; p.hit.userData.st = pl.nw ? '' : pl.r ? 'r' : pl.k ? 'g' : 'e';
      if (pl.w && p.w !== undefined && p.w !== pl.w) burst(ox + x, 2.5, oz + z, ['#6fc8ff', '#bfeaff'], 9, true); p.w = pl.w || 0;
      if (p.sig === sg) continue; const was = p.sig, wasR = was.endsWith('r'); p.sig = sg; shDirty = true;
      for (const m of [p.soil, p.crop, p.sp]) if (m) p.g.remove(m); p.soil = p.crop = p.sp = null;
      if (pl.nw) { p.soil = kmesh('canteiro'); p.soil.material = p.nm || (p.nm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .38, color: '#e6ffc8' })); p.soil.castShadow = false; p.soil.position.y = .3; p.g.add(p.soil); p.sp = sprite(emoTex('➕', true), 4); p.sp.position.set(0, 3.6, 0); p.g.add(p.sp); continue; }
      p.soil = kmesh('canteiro', pl.k ? KWET : KM); p.soil.position.y = .3; p.g.add(p.soil);
      if (pl.k) { const cg = cropGeo(pl.k, pl.r ? 3 : pl.s); if (cg) { p.crop = new THREE.Mesh(cg, KM); p.crop.castShadow = p.crop.receiveShadow = true; p.crop.position.y = 1.05; p.g.add(p.crop); } p.pt = 0; if (was) burst(ox + x, 1.5, oz + z, ['#8a5a34', '#a8d86a'], 5); }
      if (pl.r) { p.sp = sprite(emoTex(pl.e, true), 3); p.sp.position.set(0, 5.6, 0); p.g.add(p.sp); burst(ox + x, 4, oz + z, ['#ffe27a', '#ffffff'], 6); }
      if (wasR && !pl.k) { burst(ox + x, 2, oz + z, ['#7cc46a', '#a8e07a', '#ffe27a'], 14); if (H.got) { const q = project(ox + x, 3, oz + z); H.got(i, q[0], q[1]); } } } }
  // 🤖 o robô anda de canteiro em canteiro quando está trabalhando e descansa ao lado quando não está
  const RB = { n: 0, g: null, tr: 0, x: null, z: 0, i: 0, w: 0, h: 0 };
  function roboStep(t, dt) { const g = RB.g; if (!g || !PG || !PLT.length) return; if (g.parent !== PG) PG.add(g); if (RB.tr && PLT[RB.i % PLT.length].x > 9e5) { RB.i++; return; } const p0 = PLT[0], casa = [p0.x - 7.5, p0.z - 6]; if (RB.x == null) { RB.x = casa[0]; RB.z = casa[1]; } const p = RB.tr ? PLT[RB.i % PLT.length] : null, a = p ? [p.x + (RB.i % 2 ? 1.6 : -1.6), p.z + 3.4] : casa, dx = a[0] - RB.x, dz = a[1] - RB.z, l = Math.hypot(dx, dz); if (l > .15) { const v = Math.min(l, [0, 4, 6, 9][RB.n] * dt); RB.x += dx / l * v; RB.z += dz / l * v; let q = Math.atan2(dx, dz) - RB.h; q = Math.atan2(Math.sin(q), Math.cos(q)); RB.h += q * Math.min(1, dt * 6); } else if (p) { let q = Math.PI - RB.h; q = Math.atan2(Math.sin(q), Math.cos(q)); RB.h += q * Math.min(1, dt * 6); if ((RB.w += dt) > [0, 2.4, 1.5, .8][RB.n]) { RB.w = 0; RB.i++; } } const an = l > .15 || p; g.position.set(RB.x, .3 + (an ? Math.abs(Math.sin(t / 90)) * .08 : Math.sin(t / 700) * .03), RB.z); g.rotation.set(p && l <= .15 ? Math.sin(t / 130) * .09 : 0, RB.h, 0); }
  function plotStep(t, dt) { for (let i = 0; i < PLT.length; i++) { const p = PLT[i]; if (p.crop) { p.pt = Math.min(1, (p.pt || 0) + dt * 2.2); const u = p.pt, e = u >= 1 ? 1 : 1 + Math.pow(2, -9 * u) * Math.sin((u * 9 - .75) * 2.1) * -1; p.crop.scale.set(1, Math.max(.05, e), 1); p.crop.rotation.z = Math.sin(t / 620 + i * .8) * .035; p.crop.rotation.x = Math.sin(t / 810 + i) * .02; } if (p.sp) p.sp.position.y = (p.crop ? 5.6 : 3.6) + Math.sin(t / 260 + i) * .3; } }
  const BG = new THREE.IcosahedronGeometry(.42, 0), BM = {};
  function burst(x, y, z, cols, n, rain) { if (C.zoom < .5 || FX.length > 160) return; for (let i = 0; i < n; i++) { const c = cols[i % cols.length], m = new THREE.Mesh(BG, BM[c] || (BM[c] = new THREE.MeshBasicMaterial({ color: c }))); const a = Math.random() * 6.28, v = 3 + Math.random() * 6; m.position.set(x + (rain ? (Math.random() - .5) * 5 : 0), y + (rain ? 4 : 0), z + (rain ? (Math.random() - .5) * 4 : 0)); scene.add(m); FX.push({ s: m, t: 0, k: 'bit', vx: rain ? 0 : Math.cos(a) * v, vz: rain ? 0 : Math.sin(a) * v, vy: rain ? -2 : 7 + Math.random() * 7 }); } }
  function project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), r = host.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
  /* ---------- vida no ar: borboletas e sombras de nuvem ---------- */
  const BF = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ color: ['#ffb03a', '#ff6a9a', '#7ac8ff', '#fff2a0'][i % 4], side: THREE.DoubleSide }), wg = new THREE.PlaneGeometry(1, 1.1).translate(.5, 0, 0), a = new THREE.Mesh(wg, mt), b = new THREE.Mesh(wg, mt); a.rotation.x = b.rotation.x = -Math.PI / 2; const L = new THREE.Group(), Rr = new THREE.Group(); L.add(a); Rr.add(b); Rr.scale.x = -1; g.add(L, Rr); scene.add(g); BF.push({ g, L, R: Rr, s: i * 7.3 }); }
  const CLD = []; { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (const [a, b, q] of [[64, 64, 44], [36, 70, 30], [92, 68, 32]]) { const gr = x.createRadialGradient(a, b, 0, a, b, q); gr.addColorStop(0, 'rgba(20,50,30,.5)'); gr.addColorStop(1, 'rgba(20,50,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); } const tx = new THREE.CanvasTexture(c), mt = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .3, depthWrite: false, depthTest: false }); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 75), mt); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; scene.add(m); CLD.push(m); } }
  function airStep(t) { const [ox, oz] = farmXY(H.view()), on = !MOON.on && ERA < 3 && C.zoom > .6; BF.forEach((b, i) => { b.g.visible = on; if (!on) return; const u = t / 1000 + b.s; b.g.position.set(ox - 12 + Math.sin(u * .31 + i) * 24, 4 + Math.sin(u * 1.7) * 1.6, oz + 4 + Math.cos(u * .23 + i * 2) * 20); b.g.rotation.y = u * .5; const f = Math.abs(Math.sin(u * 11)) * 1.1; b.L.rotation.z = f; b.R.rotation.z = -f; }); CLD.forEach((m, i) => { m.visible = !MOON.on; m.position.set(ox - 170 + ((t / 230 + i * 130) % 340), 12, oz - 50 + i * 45); }); }
  function unit(g, G, f, k, x, z, d, r, K, warm) {
    if (k === 'galpao' && warm('galinheiro')) { K.put('galinheiro', x - 5, .3, z - 3, 0, .95); pen(g, x + 10, z + 1, 11, 12, '#b98350'); K.put('tufo', x + 13, .3, z + 4); for (let i = 0; i < 6; i++) addAnimal(G, f, i ? 'galinha' : 'galo', x + 9, z + 1, 9, 10); }
    else if (k === 'galpao') { g.box(30, .2, 14, '#c9b48a', x, .3, z); shed(g, x - 4, z - 2, 20, 7, 4.5, '#f3ead8', '#9a3a2a'); pen(g, x + 9, z + 1, 10, 10, '#d9d0bb'); for (let i = 0; i < 3; i++) addAnimal(G, f, 'galinha', x + 9, z + 1, 8, 8); }
    else if (k === 'curral') { pen(g, x + 2, z, 26, 13, '#8a5e36'); K.put('abrigo', x - 9, .3, z - 2.5, 0, .95); K.put('fardo', x + 13.5, .3, z - 4.5, 1, .6); for (let i = 0; i < 3; i++) addAnimal(G, f, 'vaca', x + 3, z, 20, 9); }
    else if (k === 'baia') { g.box(26, .3, 12, '#8a7a6a', x, .3, z); for (let i = 0; i < 4; i++) g.box(.4, 1.6, 12, '#cfcfcf', x - 12 + i * 8, 0, z); g.box(28, .4, 5, '#9a3a2a', x, 4.5, z - 4); for (let i = 0; i < 3; i++) addAnimal(G, f, 'porco', x, z + 1, 20, 7); }
    else if (k === 'aprisco') { pen(g, x + 3, z, 24, 13, '#c9a063'); K.put('abrigo', x - 10, .3, z - 2, 0, .9); for (let i = 0; i < 3; i++) addAnimal(G, f, 'ovelha', x + 4, z, 18, 9); }
    else if (k === 'estufa') { const gl = new THREE.Mesh(new THREE.BoxGeometry(26, 8, 12), GLASS); gl.position.set(x, 4.3, z); G.add(gl); const rf = new THREE.Mesh(prism(27, 3.5, 13), GLASS); rf.position.set(x, 8.3, z); G.add(rf); g.box(26, .3, 12, '#6b4325', x, .3, z); for (let i = 0; i < 4; i++) { g.box(23, 1.4, 1.2, '#5fa84a', x, .5, z - 4.2 + i * 2.8); } }
    else cropField(g, x, z, 30, 13, k, r);
  }
  function machine(g, G, f, k, x, z, K) {
    if (k === 'silo') K.put('silo', x, .3, z, 0, .95);
    else if (k === 'tanque') { g.add(new THREE.CylinderGeometry(2.2, 2.2, 7, 12), '#d7dde3', x, 3, z, 0, 1, 1, 1, 0, Math.PI / 2); g.box(.5, 1, .5, '#8a8f96', x - 2, 0, z); g.box(.5, 1, .5, '#8a8f96', x + 2, 0, z); }
    else if (k === 'trator2') K.put('trator', x, .3, z, -.6, 1);
    else if (k === 'fabracao') { g.box(9, 7, 7, '#d7cdb8', x, 0, z); g.gable(10, 2.5, 8, '#6f8597', x, 7, z); g.cyl(.7, .9, 13, '#8a8f96', x + 3, 0, z - 2, 8); const s = sprite(emoTex('💨'), 4); s.position.set(x + 3, 15, z - 2); G.add(s); f.bob.push(s); }
    else if (k === 'queijaria') shed(g, x, z, 7, 6, 5, '#f6e08a', '#9a6a3a');
    else { shed(g, x, z, 6, 5, 4, '#e9e0d0', '#7a8a9a'); }
    const s = sprite(emoTex(({ silo: '🏗️', tanque: '🛢️', trator2: '🚜', fabracao: '🏭', queijaria: '🧀', comedouro: '🪣', classif: '🥚', ordenha: '🥛', envase: '🍼', irrig: '💧', embal: '🗃️', balanca: '⚖️', tosq: '✂️' })[k] || '🔧', true), 4.2); s.position.set(x, k === 'silo' ? 22 : 10, z); G.add(s);
  }
  const SZ = { galinha: .72, galo: .78, cao: .8, pato: .7, vaca: .82, porco: .7, ovelha: .7, cabra: .7, cavalo: .8 };
  function addAnimal(G, f, k, cx, cz, w, d) { const o = animal(k, SZ[k] || .7), a = { o, cx, cz, w, d, x: cx + (Math.random() - .5) * w, z: cz + (Math.random() - .5) * d, tx: 0, tz: 0, wt: Math.random() * 3, sp: k === 'galinha' || k === 'pato' ? 2.4 : 1.2 }; o.position.set(a.x, .3, a.z); G.add(o); f.an.push(a); }

  /* ---------- decoração de cada era: carros voadores, dunas, barcos de areia, naves e porto espacial ---------- */
  let ERA = -1, DEC = null; const FLY = [];
  function eraDecor(e) { if (e === ERA) return; ERA = e; if (DEC) { scene.remove(DEC); DEC.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } FLY.length = 0; DEC = new THREE.Group(); scene.add(DEC);
    const sand = e >= 3; if (GROUND) GROUND.material.color.set(sand ? '#f0d49a' : '#b7d98a'); scene.background.set(sand ? '#f3d9a8' : e >= 4 ? '#e9c79a' : '#bfe3f2'); scene.fog.color.copy(scene.background);
    const g = new GB(), r = rr(500 + e), [cx, cz] = slotXY(10);
    if (sand) for (let i = 0; i < 46; i++) { const x = W0 - 60 + r() * (W1 - W0 + 120), z = W0 - 60 + r() * (W1 - W0 + 120); let ok = true; for (let s2 = 0; s2 < 16; s2++) { const [ax, az] = slotXY(s2); if (Math.abs(x - ax) < FS / 2 + 8 && Math.abs(z - az) < FS / 2 + 8) ok = false; } if (ok) dune(g, x, z, 1.6 + r() * 1.6, r); }
    if (e >= 1) { for (const [a, b, h] of [[-40, 40, 24], [40, -42, 30]]) { g.box(14, h, 14, '#e9eef2', cx + a, 0, cz + b); for (let y = 3; y < h; y += 4) g.box(14.2, 1.6, 14.2, '#2f4a5e', cx + a, y, cz + b); } }
    if (e >= 2) for (const [a, b, h, w] of [[0, 46, e >= 4 ? 110 : 60, e >= 4 ? 22 : 14], [-46, -4, e >= 4 ? 90 : 48, e >= 4 ? 20 : 12]]) { g.box(w, h, w, '#d7dee5', cx + a, 0, cz + b); for (let y = 4; y < h; y += 5) g.box(w + .3, 2.2, w + .3, e >= 4 ? '#3a2f5e' : '#2f4a5e', cx + a, y, cz + b); if (e >= 4) for (let y = 12; y < h; y += 22) g.box(w + 6, 1.2, w + 6, '#ff7a3c', cx + a, y, cz + b); }
    if (e >= 4) { g.cyl(14, 16, 1.5, '#8a8f96', cx + 10, 0, cz - 2, 16); g.cyl(2.6, 3, 26, '#eef1f4', cx + 10, 1.5, cz - 2, 12); g.cone(2.6, 7, '#d9402b', cx + 10, 27.5, cz - 2, 12); for (const a of [0, 2.1, 4.2]) g.add(new THREE.BoxGeometry(.6, 6, 3), '#d9402b', cx + 10 + Math.cos(a) * 3, 4, cz - 2 + Math.sin(a) * 3, -a); }
    const m = g.mesh(MAT); if (m) DEC.add(m);
    if (e >= 2) for (let i = 0; i < 10; i++) { const c = new GB(); c.add(new THREE.CapsuleGeometry(1.4, 3.6, 3, 8), ['#e9eef2', '#2a2f36', '#c8362a', '#3d6bb0'][i % 4], 0, 0, 0, 0, 1, .8, 1, 0, Math.PI / 2); c.box(2.2, .5, 1.4, '#9fe9ff', .6, .9, 0); c.ball(.8, '#4ff0ff', 0, -1.2, 0, 2.2, .3, 1.2); const o = c.mesh(MAT); o.castShadow = false; DEC.add(o); FLY.push({ o, k: 'car', r: 120 + r() * 260, a: r() * 6.28, sp: (.08 + r() * .12) * (r() < .5 ? 1 : -1), y: 22 + r() * 26, cx: PITCH * 1.5, cz: PITCH * 1.5 }); }
    if (sand) for (let i = 0; i < 4; i++) { const c = new GB(); c.box(7, .8, 2.6, '#e9e0d0', 0, .4, 0); c.cyl(.15, .15, 8, '#7a5230', 0, 1.2, 0, 5); c.add(new THREE.ConeGeometry(2.6, 7, 3), ['#f2c14e', '#d9402b', '#3d6bb0', '#5a9e4b'][i], .6, 5.5, 0, Math.PI / 2, .2, 1, 1); const o = c.mesh(MAT); DEC.add(o); FLY.push({ o, k: 'boat', r: PITCH * 2.4 + i * 30, a: i * 1.6, sp: .05 + i * .01, y: .3, cx: PITCH * 1.5, cz: PITCH * 1.5 }); }
    if (e >= 4) for (let i = 0; i < 3; i++) { const c = new GB(); c.add(new THREE.ConeGeometry(4, 16, 3), '#cfd6dc', 0, 0, 0, 0, 1, .35, 1, Math.PI / 2, 0); c.box(10, .6, 3, '#8a8f96', -2, 0, 0); c.ball(1.2, '#4ff0ff', -8, 0, 0, 1, .6, .6); const o = c.mesh(MAT); o.castShadow = false; DEC.add(o); FLY.push({ o, k: 'ship', r: 500 + i * 120, a: i * 2.1, sp: .05 + i * .02, y: 90 + i * 25, cx: PITCH * 1.5, cz: PITCH * 1.5 }); }
    shDirty = true; }
  function flyStep(t, dt) { for (const f of FLY) { f.a += f.sp * dt; const x = f.cx + Math.cos(f.a) * f.r, z = f.cz + Math.sin(f.a) * f.r; f.o.position.set(x, f.y + (f.k === 'car' ? Math.sin(t / 700 + f.r) * 2 : 0), z); f.o.rotation.y = -f.a + (f.sp > 0 ? -Math.PI / 2 : Math.PI / 2); } }
  /* ---------- 🌙 base na Lua ---------- */
  const MOON = { on: false, g: null, x: -9000, z: 0, sig: '' };
  function moonBuild(lu) { const sig = JSON.stringify(lu); if (MOON.g && MOON.sig === sig) return; MOON.sig = sig; if (MOON.g) { scene.remove(MOON.g); MOON.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const G = new THREE.Group(); G.position.set(MOON.x, 0, MOON.z); MOON.g = G; scene.add(G); const g = new GB(), r = rr(42);
    g.box(900, .4, 900, '#8f8f95', 0, -.4, 0); for (let i = 0; i < 70; i++) { const x = (r() - .5) * 600, z = (r() - .5) * 600, s = 2 + r() * 9; if (Math.hypot(x, z) < 70) continue; g.add(new THREE.TorusGeometry(s, s * .25, 5, 16), '#7d7d83', x, .2, z, 0, 1, 1, 1, Math.PI / 2); g.cyl(s * .9, s * .9, .1, '#6e6e74', x, .05, z, 14); }
    for (let i = 0; i < 40; i++) g.ball(1 + r() * 3, '#a3a3a9', (r() - .5) * 500, .5, (r() - .5) * 500, 1, .6, 1);
    const pos = [[-24, -10], [0, -14], [24, -10], [-26, 16], [0, 20], [26, 16], [-48, 0], [48, 0], [-40, 34], [40, 34]]; let j = 0;
    g.cyl(9, 10, 6, '#e9eef2', 0, 0, 0, 16); g.add(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#dfe6ec', 0, 6, 0);
    for (const k in lu) for (let n = 0; n < lu[k] && j < pos.length; n++, j++) { const [x, z] = pos[j];
      if (k === 'estlua') { g.cyl(7, 7, .5, '#5a4a3a', x, 0, z, 16); for (let i = 0; i < 6; i++) g.ball(.9, '#5fa84a', x + Math.cos(i) * 4, 1.2, z + Math.sin(i) * 4); const dm = new THREE.Mesh(new THREE.SphereGeometry(7.5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), DOME); dm.position.set(x, 0, z); G.add(dm); }
      else if (k === 'mina') { g.box(6, 3, 6, '#8a8f96', x, 0, z); g.cyl(.6, .6, 14, '#d9a040', x, 3, z, 6); g.box(8, .6, .6, '#d9a040', x, 14, z); }
      else if (k === 'gelo') { g.cyl(3, 3, 7, '#cfe8f5', x, 0, z, 12); g.box(6, 2, 4, '#8a8f96', x + 4, 0, z); }
      else { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { g.box(.3, 1.6, .3, '#8a8f96', x + a * 4, 0, z + b * 3); g.add(new THREE.BoxGeometry(3.6, .2, 2.6), '#24407a', x + a * 4, 1.8, z + b * 3, 0, 1, 1, 1, -.4); } } }
    // 🚀 base do Dig Ore: foguete, torre de perfuração e cratera de mineração
    { const bx = 62, bz = -30; g.cyl(12, 13, 1, '#6e6e74', bx, 0, bz, 16); g.cyl(2.4, 2.8, 18, '#eef1f4', bx, 1, bz, 12); g.cone(2.4, 6, '#e0702a', bx, 19, bz, 12); for (const a of [0, 2.1, 4.2]) g.add(new THREE.BoxGeometry(.5, 5, 2.6), '#e0702a', bx + Math.cos(a) * 2.6, 3.5, bz + Math.sin(a) * 2.6, -a);
      g.box(5, 2, 5, '#8a8f96', bx - 14, 0, bz + 6); for (const o of [-1.6, 1.6]) g.box(.5, 16, .5, '#d9a040', bx - 14 + o, 2, bz + 6); g.box(4, .5, .5, '#d9a040', bx - 14, 17, bz + 6); g.cyl(.4, .1, 4, '#9aa3ad', bx - 14, 2, bz + 6, 6);
      g.add(new THREE.TorusGeometry(7, 1.6, 6, 20), '#5e5e64', bx + 4, .4, bz + 20, 0, 1, 1, 1, Math.PI / 2); for (let i = 0; i < 6; i++) g.ball(.7, ['#7fe0ff', '#b67fff', '#7fff9a'][i % 3], bx + 4 + Math.cos(i) * 4, .8, bz + 20 + Math.sin(i) * 4); }
    const m = g.mesh(MAT); G.add(m);
    if (!MOON.hb) { MOON.hb = 1; const s2 = sprite(emoTex('🎮', true), 9); s2.position.set(MOON.x + 62, 30, -30); scene.add(s2); const hbx = new THREE.Mesh(new THREE.BoxGeometry(44, 24, 44), new THREE.MeshBasicMaterial()); hbx.visible = false; hbx.position.set(MOON.x + 58, 12, -24); hbx.userData = { t: 'digore' }; scene.add(hbx); HITS.push(hbx); }
    const ea = sprite(emoTex('🌍'), 60); ea.position.set(-160, 140, -300); G.add(ea);
    const st = new THREE.BufferGeometry(), sv = []; for (let i = 0; i < 900; i++) { const a = r() * 6.28, b = r() * 1.4, R = 900; sv.push(Math.cos(a) * Math.cos(b) * R, Math.sin(b) * R * .8 + 60, Math.sin(a) * Math.cos(b) * R); } st.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3)); G.add(new THREE.Points(st, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false })));
    const rv = new GB(); rv.box(4, 1.4, 3, '#e9eef2', 0, 1, 0); for (const [a, b] of [[-1.4, 1.6], [-1.4, -1.6], [1.4, 1.6], [1.4, -1.6]]) rv.add(new THREE.CylinderGeometry(.7, .7, .5, 8), '#333', a, .7, b, 0, 1, 1, 1, Math.PI / 2); rv.box(.2, 2, .2, '#9aa3ad', 1, 2.4, 0); MOON.rover = rv.mesh(MAT); G.add(MOON.rover); shDirty = true; }
  function moonSet(on, lu) { if (on) moonBuild(lu || {}); if (on === MOON.on) return; MOON.on = on; scene.background.set(on ? '#05060c' : (ERA >= 3 ? '#f3d9a8' : '#bfe3f2')); scene.fog.far = on ? 6000 : 1700; scene.fog.color.copy(scene.background);
    if (on) { C.gx = MOON.x; C.gz = MOON.z + 6; C.gzoom = 1.1; C.ov = false; } else focus(H.view()); shDirty = true; }
  /* ---------- efeitos: colheita subindo e caminhão de entrega ---------- */
  const FX = [];
  function pop(x, z, e) { const s = sprite(emoTex(e), 5); s.position.set(x, 4, z); scene.add(s); FX.push({ s, t: 0, k: 'pop' }); }
  function truck(i) { const [ox, oz] = farmXY(i), g = new GB(); g.box(5, 2.4, 2.6, '#e0a020', 0, .8, 0); g.box(2, 2, 2.6, '#cfe8f5', 3, .8, 0); for (const [a, b] of [[-1.6, 1.4], [-1.6, -1.4], [2.4, 1.4], [2.4, -1.4]]) g.add(new THREE.CylinderGeometry(.7, .7, .5, 8), '#222', a, .7, b, 0, 1, 1, 1, Math.PI / 2);
    const m = kmesh('caminhonete'); m.position.set(ox, .3, oz + 12); m.rotation.y = -Math.PI / 2; m.scale.setScalar(.85); scene.add(m); FX.push({ s: m, t: 0, k: 'truck', z0: oz + 12 }); }

  /* ---------- fazendeiro ---------- */
  const farmer = new THREE.Group(); { const m = kmesh('fazendeiro'); m.scale.setScalar(.72); farmer.add(m); }
  scene.add(farmer); const FM = { x: 0, z: 0, tx: 0, tz: 0, set: false };

  /* ---------- câmera isométrica ---------- */
  const C = { x: 0, z: 0, gx: 0, gz: 0, zoom: 1, gzoom: 1, ang: Math.PI / 4, gang: Math.PI / 4, el: .64, ov: false };
  let VW = 1, VH = 1;
  function camUpd() { const d = 800, h = 150 / C.zoom, w = h * VW / VH;
    cam.left = -w / 2; cam.right = w / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.updateProjectionMatrix();
    cam.position.set(C.x + Math.sin(C.ang) * Math.cos(C.el) * d, Math.sin(C.el) * d, C.z + Math.cos(C.ang) * Math.cos(C.el) * d); cam.lookAt(C.x, 0, C.z);
    sun.position.set(C.x + 250, 270, C.z + 20); sun.target.position.set(C.x, 0, C.z); const sh = Math.min(260, 82 / C.zoom + 14); SC.left = -sh; SC.right = sh; SC.top = sh; SC.bottom = -sh; SC.updateProjectionMatrix(); }
  function resize() { const r = host.getBoundingClientRect(); VW = Math.max(50, r.width); VH = Math.max(50, r.height); ren.setSize(VW, VH, false); camUpd(); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  function focus(i, inst) { const [x, z] = farmXY(i), tall = VH > VW * 1.2, mine = i === H.me(); C.gx = x + (mine ? (tall ? -2.5 : 2) : 0); C.gz = z + (mine ? (tall ? 15.5 : 13) : 4); C.gzoom = mine ? (tall ? 1.62 : 1.75) : 1.15; C.ov = false; if (inst) { C.x = C.gx; C.z = C.gz; C.zoom = C.gzoom; } }
  function overview() { if (C.ov) { focus(H.view()); return; } C.ov = true; C.gx = PITCH * 1.5; C.gz = PITCH * 2.3; C.gzoom = .24; }

  /* ---------- toque: arrastar, pinçar e tocar ---------- */
  let paint = null, LG9 = 0, mid = null; const PT = new Map(); let drag = null, pinch = 0, moved = 0, t0 = 0;
  const cv = ren.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); PT.set(e.pointerId, [e.clientX, e.clientY]); if (PT.size === 1) { drag = [e.clientX, e.clientY]; moved = 0; t0 = performance.now(); if (ED.on && edDown(e)) { paint = null; return; } if (ED.on) { paint = null; return; } const h = hitAt(e); clearTimeout(LG9); if (h && h.id && h.fi === H.me() && H.view() === H.me() && H.longo) { const q = { clientX: e.clientX, clientY: e.clientY }; LG9 = setTimeout(() => { if (PT.size !== 1 || moved > 8 || ED.on || paint && paint.on || !H.longo()) return; paint = null; if (edDown(q)) pega(); }, 560); } paint = h && h.pl && h.t === 'plot' && H.view() === H.me() && H.paint ? { m: h.st, s: new Set(), a: h.i, on: false } : null; } else if (paint && !paint.on) paint = null; if (PT.size === 2) { if (ED.act) edUp(true); const [a, b] = [...PT.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => { if (!PT.has(e.pointerId)) return; PT.set(e.pointerId, [e.clientX, e.clientY]); if (ED.act && PT.size === 1) { edMove(e); return; }
    if (PT.size === 2) { const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { C.gzoom = C.zoom = Math.max(.22, Math.min(3, C.zoom * d / pinch)); } pinch = d; moved = 99; clearTimeout(LG9); const M2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (mid) { const upp = (150 / C.zoom) / VH, ca = Math.cos(C.ang), sa = Math.sin(C.ang), mx = -(M2[0] - mid[0]) * upp, mz = -(M2[1] - mid[1]) * upp / Math.sin(C.el); C.x += mx * ca + mz * sa; C.z += -mx * sa + mz * ca; C.gx = C.x; C.gz = C.z; } mid = M2; return; }
    if (paint && PT.size === 1) { moved += Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]); drag = [e.clientX, e.clientY]; if (moved < 8) return; const go = i => { if (paint.s.has(i)) return; paint.s.add(i); H.paint(i, paint.m, e.clientX, e.clientY, paint.s.size); }; if (!paint.on) { paint.on = true; go(paint.a); } const h = hitAt(e); if (h && h.pl && h.t === 'plot' && h.st === paint.m) go(h.i); return; }
    if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
    const upp = (150 / C.zoom) / VH, ca = Math.cos(C.ang), sa = Math.sin(C.ang);
    const mx = -dx * upp, mz = -dy * upp / Math.sin(C.el);
    C.x += mx * ca + mz * sa; C.z += -mx * sa + mz * ca; if (!MOON.on) { C.x = Math.max(W0, Math.min(W1, C.x)); C.z = Math.max(W0, Math.min(Z1, C.z)); } else { C.x = Math.max(MOON.x - 300, Math.min(MOON.x + 300, C.x)); C.z = Math.max(-300, Math.min(300, C.z)); } C.gx = C.x; C.gz = C.z; });
  const up = e => { const was = PT.has(e.pointerId); PT.delete(e.pointerId); if (PT.size < 2) { pinch = 0; mid = null; } if (!PT.size) clearTimeout(LG9); if (!was) return; if (ED.act && !PT.size) { edUp(e.type === 'pointercancel'); drag = null; return; } if (ED.on) { if (!PT.size) { if (moved < 10 && ED.sel) { ED.sel = null; marca(); if (H.sel) H.sel(null); } else if (moved < 10 && ED.t === 'mv') { const u = hitAt(e); if (!u || u.t !== 'lock' && u.t !== 'plot') tap(e, 1); } drag = null; } return; } if (PT.size === 0) { if (paint && paint.on) { if (H.paintEnd) H.paintEnd(paint.s.size, paint.m); } else if (moved < 10 && performance.now() - t0 < 600) tap(e); drag = null; paint = null; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); C.gzoom = Math.max(.22, Math.min(3, C.gzoom * (e.deltaY > 0 ? .88 : 1.14))); }, { passive: false });
  /* ---------- ✏️ arrumar a fazenda ---------- */
  const ED = { on: false, t: 'mv', act: 0, id: null, o: null, G: null, sel: null, cs: null, ok: 0 }, chaoE = e => { const q = cv.getBoundingClientRect(); NV.set((e.clientX - q.left) / q.width * 2 - 1, -(e.clientY - q.top) / q.height * 2 + 1); RC.setFromCamera(NV, cam); if (!RC.ray.intersectPlane(PL, V3)) return null; const [ox, oz] = farmXY(H.me()); return [V3.x - ox, V3.z - oz]; };
  const PVm = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .45, depthWrite: false }), VD = PVm('#4be06a'), VM = PVm('#ff4a3a'), AZ = PVm('#ffd34a'); let SEL = null, CELG = null;
  function solta() { if (ED.G) { scene.remove(ED.G); ED.G.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.kit) o.geometry.dispose(); }); ED.G = null; } }
  function marca() { if (SEL) { scene.remove(SEL); SEL.geometry.dispose(); SEL = null; } const f = F[H.me()], o = ED.on && ED.sel && f && f.it && f.it[ED.sel]; if (!o) { ED.sel = null; return; } const [ox, oz] = farmXY(H.me()), v = o.r % 2; SEL = new THREE.Mesh(new THREE.PlaneGeometry((v ? o.h : o.w) + 1.4, (v ? o.w : o.h) + 1.4).rotateX(-Math.PI / 2), AZ); SEL.position.set(ox + o.x, .62, oz + o.z); scene.add(SEL); }
  function edWhy(o, x, z, r) { const d = F[H.me()].d, v = r % 2, q = { x, z, w: v ? o.h : o.w, h: v ? o.w : o.h }; if (!dentro(d, x, z, q.w, q.h, offL(d))) return 'Só cabe dentro da sua fazenda, fora da mata fechada.'; const it = F[H.me()].it; for (const i in it) { const p = it[i]; if (i === o.id || o.agua && p.agua || p.pl != null && p.pl >= d.plots.length) continue; const pv = p.r % 2; if (bate(q, { x: p.x, z: p.z, w: pv ? p.h : p.w, h: pv ? p.w : p.h })) return 'Aqui já tem: ' + p.n + '.'; } return ''; }
  function edPoe(x, z) { const o = ED.o; let q = Math.round(x), w = Math.round(z), y = edWhy(o, q, w, o.r); if (y) busca: for (let r = 1; r < 9; r++) for (let i = 0, n = 6 + r * 4; i < n; i++) { const A = i / n * Math.PI * 2, a = Math.round(x + Math.cos(A) * r), b = Math.round(z + Math.sin(A) * r); if (!edWhy(o, a, b, o.r)) { q = a; w = b; y = ''; break busca; } } // encaixa no vão mais perto
    ED.ok = !y; ED.why = y; ED.x = q; ED.z = w; const [ox, oz] = farmXY(H.me()); ED.G.position.set(ox + q, .6, oz + w); ED.b.material = y ? VM : VD; if (o.pl != null) { const p = PLT[o.pl]; p.g.position.set(q, .6, w); } }
  function edDown(e) { const p = chaoE(e); if (!p) return false; if (ED.t !== 'mv') { ED.cs = new Set(); ED.act = 1; edTinta(p); return true; } const h = hitAt(e); if (!h || h.fi !== H.me() || !h.id) return false; const f = F[H.me()], o = f.it[h.id]; if (!o || o.pl != null && o.pl >= f.d.plots.length) return false; ED.o = o; ED.act = 2; ED.dx = o.x - p[0]; ED.dz = o.z - p[1]; ED.mx = e.clientX; ED.my = e.clientY; ED.pego = 0; return true; }
  function pega() { const o = ED.o, f = F[H.me()], d = f.d, v = o.r % 2; ED.pego = 1; ED.G = new THREE.Group(); scene.add(ED.G); ED.b = new THREE.Mesh(new THREE.PlaneGeometry((v ? o.h : o.w) + .8, (v ? o.w : o.h) + .8).rotateX(-Math.PI / 2), VD); ED.b.position.y = .1; ED.G.add(ED.b); if (SEL) SEL.visible = false; if (o.dr) { const K = new KL(), g = new GB(), G = new THREE.Group(), f2 = { an: [], spin: [], bob: [], pv: 1 }; G.position.y = .8; o.dr(K, g, G, f2, 0, 0, qr(o.r), rr(5), () => true); K.into(G); const m = g.mesh(MAT); if (m) G.add(m); ED.G.add(G); f.pega = o.id; buildFarm(d, d); shDirty = true; } edPoe(o.x, o.z); if (H.vib) H.vib(12); }
  function edMove(e) { const p = chaoE(e); if (!p) return; if (ED.act === 1) { edTinta(p); return; } if (!ED.pego) { if (Math.hypot(e.clientX - ED.mx, e.clientY - ED.my) < 9) return; pega(); } edPoe(p[0] + ED.dx, p[1] + ED.dz); const q = cv.getBoundingClientRect(), bx = (e.clientX - q.left) / q.width, by = (e.clientY - q.top) / q.height, u = (bx < .08 ? -1 : bx > .92 ? 1 : 0) * 1.4, w = (by < .14 ? -1 : by > .82 ? 1 : 0) * 1.6; if (u || w) { const ca = Math.cos(C.ang), sa = Math.sin(C.ang); C.x += u * ca + w * sa; C.z += -u * sa + w * ca; C.gx = C.x; C.gz = C.z; } }
  function edUp(cancela) { const a = ED.act; ED.act = 0; if (a === 1) { const L = [...(ED.cs || [])]; ED.cs = null; if (CELG) { scene.remove(CELG); CELG = null; } if (L.length && !cancela) H.lay(ED.t === 'h' ? `hz|${L.join(';')}` : ED.t === 'x' ? `del|${L.join(';')}` : `pt|${ED.t}|${L.join(';')}`); return; } const o = ED.o, f = F[H.me()]; ED.o = null; if (!o) return; if (!ED.pego) { ED.sel = o.id; marca(); if (H.sel) H.sel(o); return; } solta(); f.pega = null; f.d = Object.assign({}, f.d, { sig: '' }); if (o.pl != null) { const p = PLT[o.pl]; if (p) { p.g.position.set(o.x, 0, o.z); } } if (ED.ok && !cancela) { ED.sel = o.id; H.lay(`mv|${o.id}|${ED.x}|${ED.z}|${o.r}`); } else { if (!cancela && H.nao) H.nao(ED.why); lastPoll = 0; update(true); } marca(); const n = f.it && f.it[ED.sel]; if (H.sel) H.sel(n || null); }
  function edTinta(p) { if (ED.t === 'h') { const [x, z] = hxz(...hcel(p[0], p[1])), c = x + ',' + z; if (ED.cs.has(c) || edWhy({ id: '', w: HX, h: 5.7 }, x, z, 0)) return; ED.cs.add(c); if (!CELG) { CELG = new THREE.Group(); scene.add(CELG); } const [ox, oz] = farmXY(H.me()), m = new THREE.Mesh(new THREE.PlaneGeometry(HX - .4, HZ - .4).rotateX(-Math.PI / 2), VD); m.position.set(ox + x, .66, oz + z); CELG.add(m); if (H.vib) H.vib(4); return; }
    const a = Math.round(p[0] / CV), b = Math.round(p[1] / CV), c = a + ',' + b; if (ED.cs.has(c)) return; const d = F[H.me()].d, x = a * CV, z = b * CV; if (ED.t !== 'x' && !dentro(d, x, z, 3.6, 3.6, offL(d)) && !vao(d, x, z)) return; if (ED.t !== 'x') { const it = F[H.me()].it; for (const i in it) { const o = it[i], v = o.r % 2; if (o.pl != null && o.pl >= d.plots.length) continue; if (Math.abs(o.x - x) < (v ? o.h : o.w) / 2 + .4 && Math.abs(o.z - z) < (v ? o.w : o.h) / 2 + .4) return; } } ED.cs.add(c); if (!CELG) { CELG = new THREE.Group(); scene.add(CELG); } const [ox, oz] = farmXY(H.me()), m = new THREE.Mesh(CEG, ED.t === 'x' ? VM : VD); m.position.set(ox + x, .66, oz + z); CELG.add(m); if (H.vib) H.vib(4); }
  const CEG = new THREE.PlaneGeometry(CV - .3, CV - .3).rotateX(-Math.PI / 2), vao = (d, x, z) => { const L = [[0, 0], ...offL(d)]; return L.some(([a, b]) => L.some(([u, w]) => Math.abs(a - u) + Math.abs(b - w) === PITCH && (b === w ? Math.abs(z - b) < FS / 2 - 2 && (x - a) * (x - u) < 0 && Math.abs(x - (a + u) / 2) < PITCH / 2 : Math.abs(x - a) < FS / 2 - 2 && (z - b) * (z - w) < 0))); };
  const RC = new THREE.Raycaster(), NV = new THREE.Vector2(), PL = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V3 = new THREE.Vector3();
  function decoWhy(x, z, d, kk) { const LW = kk === 'agua' ? 5 : 0; const nz = Math.max(3, Math.min(9, (d.z || 2) + 1)), E = FS / 2 - 3; let own = Math.abs(x) < E && Math.abs(z) < E; const home = own; if (home) { const k = ZORD.findIndex(o => o[0] === Math.round(z / ZS) + 1 && o[1] === Math.round(x / ZS) + 1); if (k >= nz) return 'Esta área ainda está com mata. Compre-a primeiro.'; }
    else own = !!dentro(d, x, z, 4, 4, offL(d)); if (!own) return 'Escolha um lugar dentro da sua fazenda.';
    { const it = F[d.i] && F[d.i].it || {}, q = { x, z, w: kk === 'agua' ? 13 : 4, h: kk === 'agua' ? 13 : 4 }; for (const i in it) { const o = it[i]; if (o.pl == null && !o.agua && o.ud.t !== 'deco' && bate(q, o)) return 'Aqui fica: ' + o.n + '.'; } if (!(d.lay && d.lay.st) && home && Math.abs(x) < 4.5 && z > 0) return 'Deixe o caminho livre para o caminhão.'; }
    for (const p of PLT) if (Math.abs(p.x - x) < 5.4 + LW && Math.abs(p.z - z) < 4.9 + LW) return 'Tem um canteiro aqui.'; if ((d.deco || []).some(q => Math.hypot(q.x - x, q.z - z) < (q.k === 'agua' ? (kk === 'agua' ? 4 : 9.5) : kk === 'agua' ? 9.5 : 4.5))) return 'Já tem um enfeite aqui.'; return ''; }
  function hitAt(e) { const r = cv.getBoundingClientRect(); NV.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); RC.setFromCamera(NV, cam); const h = RC.intersectObjects(HITS, false)[0]; return h && h.object.userData; }
  function tap(e, so) { const r = cv.getBoundingClientRect(); NV.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); RC.setFromCamera(NV, cam);
    const h = RC.intersectObjects(HITS, false)[0]; RC.ray.intersectPlane(PL, V3);
    const me = H.me(); if (F[me]) { const [ox, oz] = farmXY(me); if (Math.abs(V3.x - ox) < FS / 2 && Math.abs(V3.z - oz) < FS / 2) { FM.tx = V3.x; FM.tz = V3.z; } if (H.placing && H.placing()) { H.place(+(V3.x - ox).toFixed(1), +(V3.z - oz).toFixed(1), decoWhy(V3.x - ox, V3.z - oz, F[me].d, H.placing())); return; } }
    const u = h && h.object.userData; const solto = q => !q || q.fi === me && (q.t === 'build' || (q.t === 'unit' || q.t === 'nada') && !edWhy({ id: '', w: 3, h: 3 }, V3.x - farmXY(me)[0], V3.z - farmXY(me)[1], 0)); if (F[me] && F[me].it && H.vazio && !MOON.on && H.view() === me && solto(u)) { const [ox, oz] = farmXY(me), x = V3.x - ox, z = V3.z - oz; if (dentro(F[me].d, x, z, 1, 1, offL(F[me].d))) { H.vazio(x, z); return; } }
    if (H.vazio) H.vazio(null); if (h && !so) H.tap(u, e.clientX, e.clientY); }
  /* o lugar livre mais perto do toque onde cabe algo deste tamanho */
  function cabe(w, h, x, z, R = 12) { if (!F[H.me()] || !F[H.me()].it) return null; const o = { id: '', w, h }, X = Math.round(x), Z = Math.round(z); if (!edWhy(o, X, Z, 0)) return [X, Z]; for (let r = 1; r <= R; r += r > 14 ? 3 : 1) for (let i = 0, n = 8 + Math.min(40, r * 4); i < n; i++) { const A = i / n * Math.PI * 2, a = Math.round(x + Math.cos(A) * r), b = Math.round(z + Math.sin(A) * r); if (!edWhy(o, a, b, 0)) return [a, b]; } return null; }
  const HX = 6.8, HZ = 5.75, hcel = (x, z) => [Math.round((x - .7) / HX), Math.round((z - 21.5) / HZ)], hxz = (a, b) => [+(a * HX + .7).toFixed(2), +(b * HZ + 21.5).toFixed(2)];
  /* n x m canteiros emendados perto do ponto */
  function bloco(x, z, n, m) { const [a0, b0] = hcel(x, z); let best = null; for (let da = -n; da <= 1; da++) for (let db = -m; db <= 1; db++) { const L = []; for (let i = 0; i < n * m; i++) { const q = hxz(a0 + da + i % n, b0 + db + (i / n | 0)); if (edWhy({ id: '', w: HX, h: 5.7 }, q[0], q[1], 0)) break; L.push(q); } if (L.length < n * m) continue; const D = Math.hypot(da + (n - 1) / 2, db + (m - 1) / 2); if (!best || D < best.D) best = { D, L }; } return best && best.L; }
  let MRC = null; function marcaV(L, w, h) { if (MRC) { scene.remove(MRC); MRC.traverse(o => o.geometry && o.geometry.dispose()); MRC = null; } if (!L) return; const [ox, oz] = farmXY(H.me()); MRC = new THREE.Group(); for (const [x, z] of L) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w - .4, h - .4).rotateX(-Math.PI / 2), VD); m.position.set(ox + x, .64, oz + z); MRC.add(m); } scene.add(MRC); }

  /* ---------- atualização a partir do jogo ---------- */
  let lastPoll = 0, act = true;
  function update(force) { const now = performance.now(); if (!force && now - lastPoll < 350) return; lastPoll = now;
    const fs = H.farms(), vw = H.view(); let built = 0; for (const d of fs) SL[d.i] = d.slot; landSync(); for (const d of fs) if (d.i === vw && !d.me) { d.v = 1; d.sig += 'v'; } const order = fs.slice().sort((a, b) => (b.me - a.me) || (dist(a) - dist(b)));
    const mine = order.find(d => d.me); if (mine && F[mine.i]) syncMe(mine);
    for (const d of order) { const f = F[d.i]; if (f && f.d.sig === d.sig) continue; if (built && !d.me && f) break; const old = f && f.d; if (old && d.obDone > old.obDone) truck(d.i); buildFarm(d, old); built++; shDirty = true; if (!force && built >= 2) break; }
    const md = fs.find(d => d.me); if (md) { WX = md.wx || 'sol'; NOI = !!md.noi; if (md.sea !== SEA) { SEA = md.sea || 0; wkMake(); for (const id in F) F[id].d.sig = ''; LSIG = ''; } eraDecor(md.era || 0); moonSet(!!md.lua, md.lu); }
    const me = H.me(); if (!FM.set && F[me]) { const [ox, oz] = farmXY(me); FM.x = FM.tx = ox - 9; FM.z = FM.tz = oz + 4; FM.set = true; } }

  /* lotes livres à venda */
  let LG = null, LSIG = '';
  function landSync() { const o = H.land && H.land(); if (!o) return; const sg = JSON.stringify([o, ERA >= 3]); if (sg === LSIG) return; LSIG = sg; if (LG) { scene.remove(LG); LG.traverse(m => { if (m.isInstancedMesh) m.dispose(); else if (m.isSprite) { if (!Object.values(TEX).includes(m.material.map)) m.material.map.dispose(); m.material.dispose(); } }); } for (let i = HITS.length - 1; i >= 0; i--) if (HITS[i].userData.t === 'land') HITS.splice(i, 1);
    LG = new THREE.Group(); scene.add(LG); const K = new KL(), sand = ERA >= 3; for (const [s2, pr] of o) { const [x, z] = slotXY(s2), r = rr(s2 * 91 + 5); if (!sand) for (let i = 0; i < 46; i++) { const a = (r() - .5) * 104, b = (r() - .5) * 104; if (Math.abs(a) < 14 && Math.abs(b) < 14) continue; K.put(['arv0', 'pinho', 'arv1', 'arbf', 'pedra', 'tufo', 'flor2'][r() * 7 | 0], x + a, 0, z + b, r() * 6, .9 + r() * .6); }
      K.put('quadro', x, 0, z, Math.PI / 4, 1.7); const lb = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(pr ? 'À venda · ' + pr + ' moedas' : 'Terra livre', pr ? '#5aa648' : '#a87a4a'), depthWrite: false })); lb.scale.set(34, 7.4, 1); lb.position.set(x, 17, z); LG.add(lb); hitBox(LG, x, z, FS, FS, 4, { t: 'land', s: s2 }); } K.into(LG); shDirty = true; }
  /* tempo: chuva, neve, nublado e a noite do relógio do jogador */
  let WX = 'sol', NOI = false, NK = 0, RN = null; const HL = scene.children.find(o => o.isHemisphereLight), cD = new THREE.Color('#ffe6b8'), cN = new THREE.Color('#8fb0ff'), hD = new THREE.Color('#dcefff'), hN = new THREE.Color('#6f8fd8');
  function wxStep3(t, dt) { const wet = WX === 'chuva', snow = WX === 'neve', gray = wet || snow ? .42 : WX === 'nublado' || WX === 'neblina' ? .2 : 0; NK += ((NOI ? 1 : 0) - NK) * Math.min(1, dt * 1.5); sun.intensity = 3.1 * (1 - gray) * (1 - NK * .62); sun.color.copy(cD).lerp(cN, NK); HL.intensity = 1.75 * (1 - gray * .25) * (1 - NK * .38); HL.color.copy(hD).lerp(hN, NK); nightU.value = Math.max(NK, gray * .6); blinkU.value = t / 1000;
    if (!wet && !snow) { if (RN) RN.visible = false; return; } const N = 420;
    if (!RN || RN.userData.k !== WX) { if (RN) scene.remove(RN); const g = new THREE.BufferGeometry(), p = new Float32Array(N * 6), v = []; for (let i = 0; i < N; i++) v.push([Math.random(), Math.random(), Math.random()]); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); RN = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: snow ? '#ffffff' : '#d4ecff', transparent: true, opacity: snow ? .95 : .55 })); RN.frustumCulled = false; RN.userData = { k: WX, v }; scene.add(RN); }
    RN.visible = !MOON.on; const p = RN.geometry.attributes.position, W = 150 / C.zoom, H2 = 70, sp = snow ? .16 : 1.5, L = snow ? .55 : 3.4; RN.userData.v.forEach((q, i) => { const y = ((q[1] - t / 1000 * sp * (.8 + q[0] * .4)) % 1 + 1) % 1 * H2, x = C.x + (q[0] - .5) * W * 1.5 + (snow ? Math.sin(t / 900 + i) * 2 : y * .18), z = C.z + (q[2] - .5) * W * 1.5; p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x + L * .15, y + L, z); }); p.needsUpdate = true; }
  function dist(d) { const [x, z] = farmXY(d.i); return Math.hypot(x - C.x, z - C.z); }
  /* ---------- laço de desenho ---------- */
  let last = performance.now(), raf = 0;
  let lastIn = 0, fpsN = 0, fpsT = 0;
  function loop(t) { raf = requestAnimationFrame(loop); if (!act || document.hidden) return; const w3 = document.getElementById('w3d'); if (w3 && !w3.hidden) return;
    const moving = Math.abs(C.gx - C.x) + Math.abs(C.gz - C.z) + Math.abs(C.gzoom - C.zoom) * 50 + Math.abs(C.gang - C.ang) * 50 > .05 || PT.size > 0 || FX.length > 0 || Math.hypot(FM.tx - FM.x, FM.tz - FM.z) > .4;
    if (moving) lastIn = t; const cap = t - lastIn < 1500 ? 16 : 40; if (t - last < cap - 2) return;
    const dt = Math.min(.08, (t - last) / 1000); last = t;
    fpsN++; if (!fpsT) fpsT = t; if (t - fpsT > 3000) { const fps = fpsN * 1000 / (t - fpsT); if (fps < 18 && PR > .75) { PR = Math.max(.75, PR - .25); ren.setPixelRatio(PR); resize(); } else if (fps > 28 && PR < Math.min(devicePixelRatio || 1, mob ? 1.75 : 2)) { PR += .25; ren.setPixelRatio(PR); resize(); } fpsN = 0; fpsT = t; }
    const k = 1 - Math.pow(.002, dt); C.x += (C.gx - C.x) * k; C.z += (C.gz - C.z) * k; C.zoom += (C.gzoom - C.zoom) * k; C.ang += (C.gang - C.ang) * k; camUpd();
    const near = (f) => { const [ox, oz] = farmXY(f.d.i); return Math.abs(ox - C.x) < 200 / C.zoom && Math.abs(oz - C.z) < 200 / C.zoom; };
    for (const id in F) { const f = F[id], vis = near(f), z = C.zoom > .5;
      for (const a of f.an) { a.o.visible = vis && z; if (!a.o.visible) continue; const w = a.o.userData.w; if (a.wt > 0) { a.wt -= dt; if (w) w.a.value *= .8; continue; } if (w) { w.a.value += (.42 - w.a.value) * .2; w.t.value += dt * (a.sp > 2 ? 15 : 7); } if (!a.tx || Math.hypot(a.tx - a.x, a.tz - a.z) < .3) { a.tx = a.cx + (Math.random() - .5) * a.w; a.tz = a.cz + (Math.random() - .5) * a.d; a.wt = Math.random() * 3; continue; }
        const dx = a.tx - a.x, dz = a.tz - a.z, l = Math.hypot(dx, dz); a.x += dx / l * a.sp * dt; a.z += dz / l * a.sp * dt; a.o.position.set(a.x, .3 + (KIT['an_vaca'] ? 0 : Math.abs(Math.sin(t / 140)) * .15), a.z); { const h = Math.atan2(dx, dz) - Math.PI / 2; let q = (h - a.o.rotation.y + Math.PI) % (Math.PI * 2); if (q < 0) q += Math.PI * 2; a.o.rotation.y += (q - Math.PI) * Math.min(1, dt * 7); } }
      for (const s of f.bob) if (vis) s.position.y += Math.sin(t / 300 + s.id) * .02; }
    const dx = FM.tx - FM.x, dz = FM.tz - FM.z, l = Math.hypot(dx, dz); if (l > .4) { const sp = Math.min(l, 18 * dt); FM.x += dx / l * sp; FM.z += dz / l * sp; farmer.rotation.y = Math.atan2(dx, dz); }
    farmer.position.set(FM.x, .3 + (l > .4 ? Math.abs(Math.sin(t / 110)) * .5 : 0), FM.z); farmer.visible = FM.set && C.zoom > .4;
    swayU.value = t / 1000; for (const id in F) for (const m of F[id].spin) if (m.parent && near(F[id])) m.rotation.z += dt * 1.1;
    wxStep3(t, dt); for (const id in F) if (F[id].dr) for (const q of F[id].dr) { const u = t / 2600 + q.p; q.m.position.set(Math.sin(u) * 20, 13 + Math.sin(u * 2.3) * 1.5, 26 + Math.cos(u * .8) * 16); q.m.rotation.y = u; }
    roboStep(t, dt); plotStep(t, dt); airStep(t); flyStep(t / 1000, dt); if (MOON.on && MOON.rover) { const a = t / 6000; MOON.rover.position.set(Math.cos(a) * 34, 0, Math.sin(a) * 34); MOON.rover.rotation.y = -a; }
    for (let i = FX.length - 1; i >= 0; i--) { const x = FX[i]; x.t += dt; if (x.k === 'bit') { x.vy -= 26 * dt; x.s.position.x += x.vx * dt; x.s.position.y += x.vy * dt; x.s.position.z += x.vz * dt; x.s.scale.setScalar(Math.max(.01, 1 - x.t / .8)); if (x.t > .8) { scene.remove(x.s); FX.splice(i, 1); } continue; } if (x.k === 'pop') { x.s.position.y += dt * 9; x.s.material.opacity = Math.max(0, 1 - x.t / 1.3); x.s.material.transparent = true; if (x.t > 1.3) { scene.remove(x.s); x.s.material.dispose(); FX.splice(i, 1); } }
      else { x.s.position.z = x.z0 + x.t * x.t * 14; if (x.t > 4) { scene.remove(x.s); x.s.geometry.dispose(); FX.splice(i, 1); } } }
    if (Math.hypot(C.x - shX, C.z - shZ) > 6) shDirty = true; if (shDirty && t - shT > 250) { ren.shadowMap.needsUpdate = true; shDirty = false; shT = t; shX = C.x; shZ = C.z; }
    ren.render(scene, cam); }
  raf = requestAnimationFrame(loop);
  return {
    update, focus, overview, syncMe,
    cabe, bloco, marcaV, arruma(b, t) { if (t) ED.t = t; if (b === ED.on) { marca(); return; } ED.on = b; if (!b) { ED.act = 0; solta(); ED.sel = null; } marca(); if (b) { C.gzoom = Math.min(C.gzoom, VH > VW * 1.2 ? 1.05 : 1.2); } },
    gira() { const f = F[H.me()], o = f && f.it && f.it[ED.sel]; if (!o || !o.rot) return 'Este não gira.'; const r = (o.r + 1) % 4, y = edWhy(o, o.x, o.z, r); if (y) return y; H.lay(`mv|${o.id}|${o.x}|${o.z}|${r}`); marca(); return ''; },
    marca, itens: () => { const f = F[H.me()]; return f && f.it; }, tela(x, z) { const [ox, oz] = farmXY(H.me()); return project(ox + x, .5, oz + z); },
    plotXY(i) { const p = PLT[i]; if (!p || !PG) return null; return project(PG.position.x + p.x, 1.5, PG.position.z + p.z); },
    robo(n, tr) { RB.tr = tr; if (n === RB.n) return; RB.n = n; if (RB.g) { RB.g.parent && RB.g.parent.remove(RB.g); RB.g = null; } if (n) kload('kit_extra').then(() => { if (RB.n !== n) return; RB.g = new THREE.Group(); const m = kmesh('rb_' + n); m.castShadow = true; RB.g.add(m); RB.g.scale.setScalar([0, 1.25, 1.35, 1.5][n]); }).catch(() => { }); },
    goSlot(q) { const [x, z] = slotXY(q); C.ov = false; C.gx = x; C.gz = z; C.gzoom = .95; },
    party() { const [ox, oz] = farmXY(H.me()); for (let j = 0; j < 4; j++) burst(ox - 20 + j * 10, 8, oz, ['#ff5a7a', '#ffd34a', '#5ac8ff', '#7ce07a', '#b98aff'], 12); },
    rotate() { C.gang += Math.PI / 2; },
    active(b) { if (b && !act) last = performance.now(); act = b; },
    farmerTo(x, z) { FM.tx = x; FM.tz = z; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); ren.dispose(); host.innerHTML = ''; },
    debug: () => ({ C, F, scene, ren, HITS, cam })
  };
}
