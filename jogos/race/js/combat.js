// Batalha: Arenas (mesa, chão gigante, andares), vidas em bolinhas, itens, corações, moedas, caixas que quebram,
// dano por direção (porta, capô, para-choque, rodas e cacos), faíscas, fumaça e fogo leves.
// Race Maker ecaR — criado por Diorge Terra
import * as THREE from 'three';
import * as DMG from './damage.js';
import AU from './audio.js';
import * as WD from './world.js';
import * as P from './props.js';
import * as TX from './tex.js';
import { CAR_L, CAR_W } from '../../../js3d/car.js';

const W = WD.W;
export const CB = { on: false, boxes: [], shots: [], mines: [], debris: [], hearts: [], crates: [], fx: null, ramps: [], plats: [], arena: null, toast: () => { }, G: null, rule: 'derby', up: {} };
export const ITEMS = { missil: { e: '🚀', n: 'Míssil' }, mina: { e: '💣', n: 'Mina' }, escudo: { e: '🛡️', n: 'Campo de força' }, turbo: { e: '⚡', n: 'Turbo' }, metralhadora: { e: '🔫', n: 'Metralhadora' }, tiro: { e: '🎯', n: 'Tiro' }, portal: { e: '🌀', n: 'Arma portal' }, minaT: { e: '⏱️', n: 'Mina temporária' }, invis: { e: '👻', n: 'Invisível' }, disfarce: { e: '🎭', n: 'Virar objeto' } };
const ROLL = ['missil', 'missil', 'mina', 'escudo', 'turbo', 'metralhadora', 'metralhadora', 'tiro', 'portal', 'minaT', 'invis', 'disfarce'];
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- as arenas ---------- */
// ramps: [x, z, ângulo de subida, comprimento, largura, altura]; plats: [x, z, largura(x), fundo(z), altura]
export const ARENAS = {
  a0: { name: 'Arena do Tampo', theme: 'quarto', floor: 'mesa', AX: 118, AZ: 74, size: 'média',
    ramps: [[0, -48, 0, 18, 16, 4.2], [0, 48, Math.PI, 18, 16, 4.2], [-82, 0, Math.PI / 2, 18, 16, 4.2], [82, 0, -Math.PI / 2, 18, 16, 4.2], [-14, 0, 0, 16, 18, 3.4], [14, 0, Math.PI, 16, 18, 3.4]],
    obs: [[-55, -30, 6], [55, 30, 6], [-55, 34, 4], [58, -34, 4]], crates: [[-30, -55], [30, 55], [-100, 60], [100, -60], [40, -12], [-40, 12]], spawns: [[-84, -46], [84, 46], [-84, 46], [84, -46]] },
  a1: { name: 'Arena de Natal', theme: 'natal', floor: 'mesa', AX: 118, AZ: 74, size: 'média', copy: 'a0' },
  a2: { name: 'Arena Gigante do Quarto', theme: 'quarto', floor: 'chao', AX: 250, AZ: 170, size: 'gigante',
    ramps: [[0, -110, 0, 22, 20, 5.5], [0, 110, Math.PI, 22, 20, 5.5], [-170, 0, Math.PI / 2, 22, 20, 5.5], [170, 0, -Math.PI / 2, 22, 20, 5.5], [-90, -60, .7, 18, 16, 4.5], [90, 60, Math.PI + .7, 18, 16, 4.5], [90, -60, Math.PI - .7, 18, 16, 4.5], [-90, 60, -.7, 18, 16, 4.5], [-16, 0, 0, 18, 20, 4], [16, 0, Math.PI, 18, 20, 4]],
    obs: [[-150, -110, 9, 'tenis'], [160, 115, 9, 'tenis'], [-40, 70, 7], [50, -75, 7], [150, -40, 5], [-150, 40, 5], [0, 150, 6], [0, -150, 6]],
    crates: [[-200, -140], [200, 140], [-200, 140], [200, -140], [-60, -130], [60, 130], [-120, 0], [120, 0], [0, -60], [0, 60], [-60, 20], [60, -20], [210, 20], [-210, -20]],
    spawns: [[-200, -120], [200, 120], [-200, 120], [200, -120]] },
  a3: { name: 'Arena de Andares', theme: 'quarto', floor: 'chao', AX: 175, AZ: 125, size: 'grande',
    plats: [[-95, 0, 70, 70, 7], [95, 0, 70, 70, 7], [0, -82, 60, 34, 12]],
    ramps: [[-48, 20, Math.PI, 26, 18, 7], [48, -20, 0, 26, 18, 7], [-95, -52, Math.PI / 2, 20, 18, 7], [95, 52, -Math.PI / 2, 20, 18, 7], [-48, -82, 0, 22, 18, 12], [0, 40, 0, 16, 18, 3.6], [0, 70, Math.PI, 16, 18, 3.6]],
    obs: [[0, 0, 7], [-150, 95, 6], [150, -95, 6]], crates: [[-95, 0], [95, 0], [0, -82], [-140, -90], [140, 90], [-30, 95], [30, 95], [150, 100], [-150, -100]],
    spawns: [[-140, 95], [140, -95], [-140, -95], [140, 95]] },
};
{ const A = ARENAS.a0, sx = 190 / 118, sz = 125 / 74; A.AX = 190; A.AZ = 125; A.ramps = A.ramps.map(r => [r[0] * sx, r[1] * sz, r[2], r[3] * 1.2, r[4] * 1.2, r[5] * 1.15]); A.obs = A.obs.map(o => [o[0] * sx, o[1] * sz, o[2] * 1.2]); A.crates = A.crates.map(c => [c[0] * sx, c[1] * sz]); A.spawns = A.spawns.map(c => [c[0] * sx, c[1] * sz]); }
ARENAS.a1 = Object.assign({}, ARENAS.a0, { name: 'Arena de Natal', theme: 'natal' });
ARENAS.a4 = { name: 'Estádio Gigante', theme: 'quarto', floor: 'chao', AX: 300, AZ: 205, size: 'estádio', many: true,
  ramps: [[0, -140, 0, 24, 22, 6], [0, 140, Math.PI, 24, 22, 6], [-210, 0, Math.PI / 2, 24, 22, 6], [210, 0, -Math.PI / 2, 24, 22, 6], [-120, -90, .7, 20, 18, 5], [120, 90, Math.PI + .7, 20, 18, 5], [120, -90, Math.PI - .7, 20, 18, 5], [-120, 90, -.7, 20, 18, 5], [-20, 0, 0, 20, 22, 4.5], [20, 0, Math.PI, 20, 22, 4.5]],
  plats: [[-200, -130, 60, 50, 8], [200, 130, 60, 50, 8]], obs: [[-60, 60, 8], [60, -60, 8], [180, -150, 9, 'tenis'], [-180, 150, 9, 'tenis']],
  crates: [[-250, -170], [250, 170], [-250, 170], [250, -170], [-80, -160], [80, 160], [-150, 0], [150, 0], [0, -80], [0, 80], [-40, 30], [40, -30], [260, 20], [-260, -20], [100, 40], [-100, -40]],
  spawns: [[-240, -150], [240, 150], [-240, 150], [240, -150]] };
ARENAS.a4.ramps.push([-200, -100, Math.PI / 2, 22, 18, 8], [200, 100, -Math.PI / 2, 22, 18, 8]);
export const arenaOf = id => ARENAS[id] || null;

/* ---------- partículas leves ---------- */
function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function pool(n, add, size) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); pos.fill(-999);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: add ? 1 : .55, sizeAttenuation: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return { pts, n, pos, col, v: new Float32Array(n * 3), life: new Float32Array(n), max: new Float32Array(n), c0: new Float32Array(n * 3), i: 0, grav: add ? -60 : 6 };
}
function emit(P0, x, y, z, vx, vy, vz, life, r, g, b) { const i = P0.i; P0.i = (P0.i + 1) % P0.n; P0.pos[i * 3] = x; P0.pos[i * 3 + 1] = y; P0.pos[i * 3 + 2] = z; P0.v[i * 3] = vx; P0.v[i * 3 + 1] = vy; P0.v[i * 3 + 2] = vz; P0.life[i] = life; P0.max[i] = life; P0.c0[i * 3] = r; P0.c0[i * 3 + 1] = g; P0.c0[i * 3 + 2] = b; }
function stepPool(P0, dt) {
  for (let i = 0; i < P0.n; i++) { if (P0.life[i] <= 0) continue; P0.life[i] -= dt; const k = i * 3; if (P0.life[i] <= 0) { P0.pos[k + 1] = -999; continue; }
    P0.v[k + 1] += P0.grav * dt; P0.pos[k] += P0.v[k] * dt; P0.pos[k + 1] += P0.v[k + 1] * dt; P0.pos[k + 2] += P0.v[k + 2] * dt; if (P0.pos[k + 1] < .1 && P0.grav < 0) { P0.pos[k + 1] = .1; P0.v[k + 1] *= -.3; P0.v[k] *= .6; P0.v[k + 2] *= .6; }
    const f = P0.life[i] / P0.max[i]; P0.col[k] = P0.c0[k] * f; P0.col[k + 1] = P0.c0[k + 1] * f; P0.col[k + 2] = P0.c0[k + 2] * f; }
  P0.pts.geometry.attributes.position.needsUpdate = true; P0.pts.geometry.attributes.color.needsUpdate = true;
}
export function sparks(x, y, z, n = 14, pw = 1) { const F = CB.fx; if (!F) return; for (let k = 0; k < n; k++) emit(F.sp, x, y, z, rnd(-25, 25) * pw, rnd(8, 30) * pw, rnd(-25, 25) * pw, rnd(.25, .6), 1, rnd(.6, .9), .3); }
export function boom(x, y, z, big = 1) { const F = CB.fx; if (!F) return; for (let k = 0; k < 40 * big; k++) emit(F.sp, x, y + 1, z, rnd(-30, 30) * big, rnd(5, 45) * big, rnd(-30, 30) * big, rnd(.3, .9), 1, rnd(.3, .7), .1); for (let k = 0; k < 14 * big; k++) emit(F.sm, x + rnd(-2, 2), y + rnd(1, 3), z + rnd(-2, 2), rnd(-4, 4), rnd(4, 10), rnd(-4, 4), rnd(1.2, 2.4), .25, .23, .22); AU.sfx('boom', big); }
function smoke(x, y, z, dark) { const F = CB.fx; if (!F) return; const c = dark ? .12 : .45; emit(F.sm, x + rnd(-.6, .6), y, z + rnd(-.6, .6), rnd(-1.5, 1.5), rnd(4, 8), rnd(-1.5, 1.5), rnd(.9, 1.6), c, c * .95, c * .9); }
function fire(x, y, z) { const F = CB.fx; if (!F) return; emit(F.sp, x + rnd(-.8, .8), y, z + rnd(-.8, .8), rnd(-2, 2), rnd(6, 14), rnd(-2, 2), rnd(.2, .45), 1, rnd(.35, .6), .05); }
function glitter(x, y, z, r, g, b, n = 10) { const F = CB.fx; if (!F) return; for (let k = 0; k < n; k++) emit(F.sp, x, y, z, rnd(-10, 10), rnd(6, 18), rnd(-10, 10), rnd(.3, .6), r, g, b); }

/* ---------- peças: caixa de item, míssil, mina, escudo, coração, moeda, caixa de papelão ---------- */
let boxGeo, boxMat, rocketM;
function boxMesh() {
  if (!boxGeo) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#ffcf3a'); gr.addColorStop(.5, '#ff6a2a'); gr.addColorStop(1, '#c43cff'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 8; g.strokeRect(6, 6, 116, 116); g.fillStyle = '#fff'; g.font = 'bold 86px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; boxGeo = new THREE.BoxGeometry(2.6, 2.6, 2.6); boxMat = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .45, transparent: true, opacity: .92, roughness: .3 }); }
  const m = new THREE.Mesh(boxGeo, boxMat); m.castShadow = true; return m;
}
function rocket() { if (!rocketM) rocketM = { b: new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: .8, roughness: .3 }), r: new THREE.MeshStandardMaterial({ color: '#e0302a', roughness: .4 }) };
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 2.2, 10), rocketM.b); b.rotation.z = Math.PI / 2; g.add(b); const n = new THREE.Mesh(new THREE.ConeGeometry(.32, .8, 10), rocketM.r); n.rotation.z = -Math.PI / 2; n.position.x = 1.5; g.add(n);
  [0, 1, 2].forEach(k => { const f = new THREE.Mesh(new THREE.BoxGeometry(.5, .05, .8), rocketM.r); f.position.x = -.9; f.rotation.x = k * Math.PI / 3; g.add(f); }); return g; }
function mineMesh() { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(.9, 14, 10), new THREE.MeshStandardMaterial({ color: '#222', metalness: .6, roughness: .4 })); s.position.y = .7; g.add(s);
  const l = new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), new THREE.MeshStandardMaterial({ color: '#f22', emissive: '#f22', emissiveIntensity: 2 })); l.position.y = 1.55; g.add(l); g.userData.led = l; return g; }
function shieldMesh() { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'uniform float t;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float f=pow(1.-abs(dot(vN,vV)),2.2);float h=.5+.5*sin(vP.y*18.+t*6.)*sin(vP.x*14.-t*4.);gl_FragColor=vec4(vec3(.35,.85,1.)*(f*1.4+h*.12),f*.9+.08);}' }));
  m.scale.set(CAR_L * .78, 2.4, CAR_W * 1.05); return m; }
let heartGeo, heartMat;
function heartMesh() { if (!heartGeo) { const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-.2, -.7, -1.2, -.2, -1.2, .4); s.bezierCurveTo(-1.2, 1.1, -.4, 1.3, 0, .7); s.bezierCurveTo(.4, 1.3, 1.2, 1.1, 1.2, .4); s.bezierCurveTo(1.2, -.2, .2, -.7, 0, -1);
  heartGeo = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .2, bevelSize: .15, bevelSegments: 3 }); heartGeo.center(); heartMat = new THREE.MeshStandardMaterial({ color: '#ff2a4a', emissive: '#ff1a3a', emissiveIntensity: .6, roughness: .3 }); }
  const m = new THREE.Mesh(heartGeo, heartMat); m.scale.setScalar(1.3); m.castShadow = true; return m; }
let crateMat;
function crateMesh(nat) { if (!crateMat) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c49a62'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 40; i++) g.fillRect(0, i * 3.2, 128, 1); g.fillStyle = '#d9b47c'; g.fillRect(56, 0, 16, 128); g.strokeStyle = '#6b4a2b'; g.lineWidth = 3; g.strokeRect(2, 2, 124, 124); g.fillStyle = '#6b4a2b'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('FRÁGIL', 64, 100); g.fillText('🪙', 64, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; crateMat = new THREE.MeshStandardMaterial({ map: t, roughness: .85 }); }
  const m = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), crateMat); m.position.y = 2.5; m.castShadow = true; m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g; }
// moedas: um InstancedMesh só (leve), giram e voam até o carrinho quando chegam perto
const COINS = { n: 420, mesh: null, list: [], free: [] };
function coinSetup() {
  if (!COINS.mesh) { const g = new THREE.CylinderGeometry(1, 1, .28, 20); g.rotateX(Math.PI / 2); COINS.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#ffcc33', emissive: '#ffaa00', emissiveIntensity: .55, metalness: .9, roughness: .25 }), COINS.n); COINS.mesh.frustumCulled = false; COINS.mesh.castShadow = false; }
  COINS.list = []; COINS.free = []; for (let i = COINS.n - 1; i >= 0; i--) COINS.free.push(i); const M = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < COINS.n; i++) COINS.mesh.setMatrixAt(i, M); COINS.mesh.instanceMatrix.needsUpdate = true;
  if (!COINS.mesh.parent) W.scene.add(COINS.mesh);
}
function addCoin(x, z, opt = {}) { const i = COINS.free.pop(); if (i == null) return; COINS.list.push({ i, x, y: opt.y ?? 1.6, z, vx: opt.vx || 0, vy: opt.vy || 0, vz: opt.vz || 0, fly: !!opt.vy, re: opt.re ?? 14, t: 0, to: null, ph: Math.random() * 6, gone: false, tmp: !!opt.tmp }); }
export function coinLine(x0, z0, x1, z1, n) { for (let k = 0; k < n; k++) { const t = n > 1 ? k / (n - 1) : .5; addCoin(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); } }
function coinBurst(x, z, n, y = 2) { for (let k = 0; k < n; k++) addCoin(x, z, { y, vx: rnd(-14, 14), vy: rnd(14, 26), vz: rnd(-14, 14), re: -1, tmp: true }); }

/* ---------- cenário das arenas ---------- */
function matTex(nat, big) { const c = document.createElement('canvas'); c.width = 1024; c.height = 680; const g = c.getContext('2d'); g.fillStyle = nat ? '#7a1e24' : '#2f6b4f'; g.fillRect(0, 0, 1024, 680);
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; for (let x = 0; x < 1024; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 680); g.stroke(); } for (let y = 0; y < 680; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; for (let x = 0; x < 1024; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 680); g.stroke(); } for (let y = 0; y < 680; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = 'rgba(255,230,120,.75)'; g.lineWidth = 10; g.beginPath(); g.arc(512, 340, 120, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,230,120,.85)'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText('ARENA ecaR', 512, 358);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(0,0,0,${rnd(.05, .18)})`; g.lineWidth = rnd(1, 3); const x = rnd(0, 1024), y = rnd(0, 680), a = rnd(0, 6.3), l = rnd(10, 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function rugTex() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#3c4f8a'; g.fillRect(0, 0, 512, 512); const cols = ['#e8c35a', '#c8463a', '#f2ead6', '#2a8a7a'];
  for (let r = 0; r < 8; r++) { g.strokeStyle = cols[r % 4]; g.lineWidth = 10; g.strokeRect(20 + r * 28, 20 + r * 28, 472 - r * 56, 472 - r * 56); } for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${rnd(0, .12)})`; g.fillRect(rnd(0, 512), rnd(0, 512), 2, 2); }
  g.fillStyle = 'rgba(255,230,120,.9)'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('ARENA ecaR', 256, 268); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function rampMesh(len, wid, h, col) { const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, h); s.lineTo(len / 2, 0); s.lineTo(-len / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: wid, bevelEnabled: false }); g.translate(0, 0, -wid / 2);
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 128, 64); x.fillStyle = '#111'; for (let i = -2; i < 8; i++) { x.beginPath(); x.moveTo(i * 24, 64); x.lineTo(i * 24 + 12, 64); x.lineTo(i * 24 + 44, 0); x.lineTo(i * 24 + 32, 0); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: '#6b4a2b', roughness: .8 }), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })]); m.castShadow = true; m.receiveShadow = true; return m; }
// arena feita pelo jogador: tamanho + rampas, andares, caixas, objetos, obstáculos, caixas ❓ e corações nos lugares escolhidos
export const ASIZES = { media: { n: 'Média (mesa)', AX: 190, AZ: 125, floor: 'mesa' }, grande: { n: 'Grande', AX: 175, AZ: 125, floor: 'chao' }, gigante: { n: 'Gigante', AX: 250, AZ: 170, floor: 'chao' }, estadio: { n: 'Estádio', AX: 300, AZ: 205, floor: 'chao' } };
export function customArena(t) { const S = ASIZES[t.size] || ASIZES.grande, C = t.custom || {}; return Object.assign({ name: t.name, theme: t.theme || 'quarto', floor: S.floor, AX: S.AX, AZ: S.AZ, ramps: C.ramps || [], plats: C.plats || [], obs: C.obs || [], crates: C.crates || [], objList: C.objs || [], boxList: C.boxes || null, heartList: C.hearts || null, custom: true, spawns: [[-.8, -.75], [.8, .75], [-.8, .75], [.8, -.75]].map(([x, z]) => [x * S.AX, z * S.AZ]) }); }
export function buildArena(id) {
  const A = typeof id === 'object' ? customArena(id) : ARENAS[id] || ARENAS.a0, nat = A.theme === 'natal', big = A.floor === 'chao'; WD.setRoom(A.theme); const g = new THREE.Group(); W.root.add(g); W.trackG = g; const { AX, AZ } = A;
  if (W.roomG) W.roomG.visible = !big;
  if (big) { // chão do quarto: tábuas de madeira e um tapete enorme
    const wd = TX.wood(false); wd.map.repeat.set(6, 4); wd.map.wrapS = wd.map.wrapT = THREE.RepeatWrapping; if (wd.rough) { wd.rough.repeat.set(6, 4); wd.rough.wrapS = wd.rough.wrapT = THREE.RepeatWrapping; }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(AX * 2 + 260, AZ * 2 + 200), new THREE.MeshStandardMaterial({ map: wd.map, roughnessMap: wd.rough, roughness: .6, color: '#c9a27a' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.05; fl.receiveShadow = true; g.add(fl);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(AX * 2, AZ * 2), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: .95 })); rug.rotation.x = -Math.PI / 2; rug.position.y = .03; rug.receiveShadow = true; g.add(rug);
  } else { const mat = new THREE.Mesh(new THREE.BoxGeometry(AX * 2 + 8, .3, AZ * 2 + 8), new THREE.MeshStandardMaterial({ map: matTex(nat), roughness: .85 })); mat.position.y = .05; mat.receiveShadow = true; g.add(mat); }
  // muralha
  const cols = nat ? ['#8a1f26', '#1f5a32', '#c9a23a', '#ececec'] : ['#2d5a8a', '#8a2d2d', '#2d8a4a', '#c98a1c', '#5b3a8a'], bw = big ? 34 : 22, bh = big ? 11 : 6;
  let k = 0; for (const [x0, z0, x1, z1] of [[-AX, -AZ, AX, -AZ], [AX, -AZ, AX, AZ], [AX, AZ, -AX, AZ], [-AX, AZ, -AX, -AZ]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / bw), ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, b = P.book(bw, big ? 10 : 7, bh + (k % 3) * 1.5, cols[k++ % cols.length]); b.position.set(x0 + (x1 - x0) * t + Math.sin(ang) * 5, 0, z0 + (z1 - z0) * t - Math.cos(ang) * 5); b.rotation.y = -ang; g.add(b); }
  }
  // andares: pilhas de livros grandes, com rampa para subir
  CB.plats = (A.plats || []).map(([x, z, w, d, h], i) => { const st = new THREE.Group(); let y = 0, j = 0; while (y < h - .1) { const hh = Math.min(3.5, h - y), b = P.book(w + (j % 2 ? -2 : 0), d + (j % 2 ? 0 : -2), hh, cols[(i * 3 + j) % cols.length]); b.position.y = y; b.rotation.y = (j % 2 ? .03 : -.02); st.add(b); y += hh; j++; } st.position.set(x, 0, z); g.add(st); return { x, z, w, d, h }; });
  W.colliders = (A.obs || []).map(([x, z, r, kind], i) => { let o; if (kind === 'tenis') { o = P.sneaker(); o.scale.setScalar(1.6); } else if (r > 5) { o = nat ? P.gift(8, '#2a4fa0', '#e0b84a') : P.tapeRoll(); if (!nat) o.scale.setScalar(r / 4.6); } else o = nat ? P.ornament(3, '#d9b24a') : P.eraser(i % 3); o.position.set(x, o.position.y, z); o.rotation.y = rnd(0, 6.3); g.add(o); return { x, z, r }; });
  W.decoPos = []; CB.objs = [];
  if (A.custom) (A.objList || []).forEach(([x, z, kind, ry]) => { const o = propMesh(kind || 'cubo'); o.position.set(x, 0, z); o.rotation.y = ry || 0; g.add(o); const r = o.userData.r; W.colliders.push({ x, z, r }); CB.objs.push({ x, z, r, kind, m: o }); });
  else if (A.many || A.floor === 'chao') { const n = A.many ? 46 : 18, seed = id.charCodeAt(1); let rs = seed * 9301 + 49297; const rr = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < n; k++) { const kind = PROPS[k % PROPS.length], x = (rr() - .5) * A.AX * 1.7, z = (rr() - .5) * A.AZ * 1.7; if (CB.ramps.some(r => Math.hypot(r.x - x, r.z - z) < 22) || (A.plats || []).some(p => Math.abs(p[0] - x) < p[2] / 2 + 8 && Math.abs(p[1] - z) < p[3] / 2 + 8) || (A.spawns || []).some(p => Math.hypot(p[0] - x, p[1] - z) < 30) || (A.ramps || []).some(r => Math.hypot(r[0] - x, r[1] - z) < 24)) continue;
      const o = propMesh(kind); o.position.set(x, 0, z); o.rotation.y = rr() * 6.3; g.add(o); const r = o.userData.r; W.colliders.push({ x, z, r }); CB.objs.push({ x, z, r, kind, m: o }); } }
  if (A.crowd !== false) buildCrowd(g, A, nat);
  CB.ramps = []; (A.ramps || []).forEach(([x, z, ang, len, wid, h]) => { const m = rampMesh(len, wid, h, nat ? '#f2f2f2' : '#ffd21a'); m.position.set(x, .2, z); m.rotation.y = -ang; g.add(m); CB.ramps.push({ x, z, c: Math.cos(ang), s: Math.sin(ang), len, wid, h }); });
  // sombra cobre a arena gigante
  const sc = W.sun.shadow.camera, ext = Math.max(WD.DX + 15, AX + 30); Object.assign(sc, { left: -ext, right: ext, top: Math.max(WD.DZ + 15, AZ + 30), bottom: -Math.max(WD.DZ + 15, AZ + 30) }); sc.updateProjectionMatrix();
  W.track = null; CB.arena = A; CB.arenaId = typeof id === 'object' ? 'custom' : id; return A;
}
export function resetTrack() { CB.crowd = null; CB.objs = []; CB.arena = null; CB.ramps = []; CB.plats = []; if (W.roomG) W.roomG.visible = true; const sc = W.sun.shadow.camera; Object.assign(sc, { left: -WD.DX - 15, right: WD.DX + 15, top: WD.DZ + 15, bottom: -WD.DZ - 15 }); sc.updateProjectionMatrix(); }
// altura do chão: rampas e andares (só sobe no andar quem chega pela rampa)
export function groundAt(x, z, cy = 0) {
  let y = 0; for (const r of CB.ramps) { const dx = x - r.x, dz = z - r.z, a = dx * r.c + dz * r.s, b = -dx * r.s + dz * r.c; if (Math.abs(a) < r.len / 2 && Math.abs(b) < r.wid / 2) y = Math.max(y, (a / r.len + .5) * r.h); }
  for (const p of CB.plats) if (Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2 && cy > p.h - 1.6) y = Math.max(y, p.h);
  return y;
}
// paredes dos andares para quem está embaixo
export function platPush(c, onHit) {
  for (const p of CB.plats) { const hx = p.w / 2 + CAR_W * .6, hz = p.d / 2 + CAR_W * .6, dx = c.x - p.x, dz = c.z - p.z; if (Math.abs(dx) >= hx || Math.abs(dz) >= hz || (c.jy || 0) > p.h - 1.6) continue;
    // a rampa encostada no andar não é parede
    if (CB.ramps.some(r => { const ax = c.x - r.x, az = c.z - r.z, a = ax * r.c + az * r.s, b = -ax * r.s + az * r.c; return Math.abs(a) < r.len / 2 + 3 && Math.abs(b) < r.wid / 2 && Math.abs(r.h - p.h) < .5; })) continue;
    const ox = hx - Math.abs(dx), oz = hz - Math.abs(dz); if (ox < oz) c.x += Math.sign(dx || 1) * ox; else c.z += Math.sign(dz || 1) * oz; onHit && onHit(); }
}
// rampa atravessando a pista (modo Destruir nas pistas de corrida)
function deskRamp(i) { const T = W.track, q = T.S[i % T.N], ang = Math.atan2(q.t.z, q.t.x), len = 16, h = 3.6; const m = rampMesh(len, WD.ROAD_W * .92, h, '#ffd21a'); m.position.set(q.p.x, .1, q.p.z); m.rotation.y = -ang; W.trackG.add(m); CB.rampMs.push(m); CB.ramps.push({ x: q.p.x, z: q.p.z, c: Math.cos(ang), s: Math.sin(ang), len, wid: WD.ROAD_W * .92, h }); }
CB.rampMs = [];

/* ---------- liga/desliga ---------- */
// rule: 'derby' (4 vidas), 'subita' (1 vida, sem corações), 'pontos' (renasce, ganha quem chegar aos pontos), 'corrida' (pista com itens)
export function setup(G, kind, opts = {}) {
  clear(); CB.G = G; CB.on = true; CB.kind = kind; CB.rule = opts.rule || (kind === 'arena' ? 'derby' : 'corrida'); CB.toast = opts.toast || CB.toast; CB.up = opts.up || {}; CB.inv = opts.inv || {}; CB.onSpend = opts.onSpend || (() => { }); CB.target = opts.target || 5;
  if (!CB.fx) CB.fx = { sp: pool(600, true, 1.1), sm: pool(300, false, 4.2) }; W.scene.add(CB.fx.sp.pts, CB.fx.sm.pts); coinSetup();
  if (kind === 'arena') { const A = CB.arena, s = A.AX / 118;
    const bx = [[-.76, -.74], [.76, .74], [-.76, .74], [.76, -.74], [-.25, -.27], [.25, .27], [-.25, .3], [.25, -.3], [0, -.86], [0, .86], [-.88, 0], [.88, 0]]; if (A.boxList) A.boxList.forEach(([x, z]) => addBox(x, z)); else bx.forEach(([x, z]) => addBox(x * A.AX, z * A.AZ)); if (s > 1.6 && !A.boxList) [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5]].forEach(([x, z]) => addBox(x * A.AX, z * A.AZ));
    (A.plats || []).forEach(([x, z, w, d, h]) => { const b = boxMesh(); b.position.set(x, h + 2.2, z); W.scene.add(b); CB.boxes.push({ m: b, x, z, t: 0, y0: h + 2.2, h }); });
    if (CB.rule !== 'subita') { if (A.heartList) A.heartList.forEach(([x, z]) => addHeart(x, z)); else [[-.6, 0], [.6, 0], [0, -.55], [0, .55]].forEach(([x, z]) => addHeart(x * A.AX, z * A.AZ)); }
    (A.crates || []).forEach(([x, z]) => addCrate(x, z, groundAt(x, z, 99)));
    for (let k = 0; k < (s > 1.6 ? 12 : 7); k++) { const a = rnd(0, 6.3), r = rnd(.25, .8), x = Math.cos(a) * A.AX * r, z = Math.sin(a) * A.AZ * r, b = rnd(0, 6.3), L = rnd(18, 40); coinLine(x, z, x + Math.cos(b) * L, z + Math.sin(b) * L, Math.round(L / 4)); }
    (A.plats || []).forEach(([x, z, w, d, h]) => { for (let k = 0; k < 6; k++) addCoin(x - w * .3 + k * w * .12, z, { y: h + 1.6 }); });
  } else if (W.track) { const T = W.track, N = T.N, hw = WD.ROAD_W / 2;
    [.18, .5, .8].forEach(f => { const q = T.S[Math.floor(N * f)]; [-.6, 0, .6].forEach(l => addBox(q.p.x + q.n.x * l * hw, q.p.z + q.n.z * l * hw)); });
    [.33, .66].forEach(f => { const q = T.S[Math.floor(N * f)]; addHeart(q.p.x, q.p.z); });
    // moedas em fila, trocando de faixa como no Subway Surfers
    for (let s0 = 0; s0 < N; s0 += Math.round(N / 9)) { const lane = [-.55, 0, .55][Math.floor(Math.random() * 3)]; for (let k = 0; k < 8; k++) { const q = T.S[(s0 + 20 + k * 4) % N]; addCoin(q.p.x + q.n.x * lane * hw, q.p.z + q.n.z * lane * hw); } }
    [.1, .42, .58, .9].forEach(f => { const q = T.S[Math.floor(N * f)]; addCrate(q.p.x + q.n.x * rnd(-.5, .5) * hw, q.p.z + q.n.z * rnd(-.5, .5) * hw, 0); });
    if (opts.ramp != null) deskRamp(opts.ramp); }
  modeSetup(opts);
}
export function clear() {
  modeClear(); CB.on = false; [...CB.boxes, ...CB.shots, ...CB.mines, ...CB.hearts, ...CB.crates].forEach(o => o.m && o.m.parent && o.m.parent.remove(o.m)); CB.debris.forEach(d => d.m.parent && d.m.parent.remove(d.m));
  CB.boxes = []; CB.shots = []; CB.mines = []; CB.debris = []; CB.hearts = []; CB.crates = [];
  CB.rampMs.forEach(m => m.parent && m.parent.remove(m)); CB.rampMs = []; if (!CB.arena) CB.ramps = [];
  if (CB.fx) [CB.fx.sp, CB.fx.sm].forEach(P0 => { P0.life.fill(0); P0.pos.fill(-999); P0.pts.parent && P0.pts.parent.remove(P0.pts); });
  if (COINS.mesh) { COINS.list = []; COINS.mesh.parent && COINS.mesh.parent.remove(COINS.mesh); }
}
function addBox(x, z) { const m = boxMesh(); const y0 = groundAt(x, z, 99) + 2.2; m.position.set(x, y0, z); W.scene.add(m); CB.boxes.push({ m, x, z, t: 0, y0, h: y0 - 2.2 }); }
function addHeart(x, z, tmp) { const m = heartMesh(); const y0 = groundAt(x, z, 99) + 2.4; m.position.set(x, y0, z); W.scene.add(m); CB.hearts.push({ m, x, z, t: 0, y0, tmp }); if (tmp) glitter(x, y0, z, 1, .2, .35, 20); }
function addCrate(x, z, y) { const m = crateMesh(); m.position.set(x, y || 0, z); m.rotation.y = rnd(0, 6.3); W.scene.add(m); CB.crates.push({ m, x, z, y: y || 0, hp: 1, r: 3.2 }); }
function breakCrate(cr, by) {
  if (cr.broken) return; cr.broken = true; cr.m.parent && cr.m.parent.remove(cr.m); AU.sfx('crunch', .7); glitter(cr.x, cr.y + 3, cr.z, 1, .85, .4, 14);
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(rnd(1.2, 2.4), .25, rnd(1.2, 2.4)), crateMat); s.position.set(cr.x + rnd(-1.5, 1.5), cr.y + rnd(1, 4), cr.z + rnd(-1.5, 1.5)); s.castShadow = true; W.scene.add(s); CB.debris.push({ m: s, v: new THREE.Vector3(rnd(-15, 15), rnd(10, 24), rnd(-15, 15)), w: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)), life: 3.5, floor: cr.y }); }
  coinBurst(cr.x, cr.z, 8, cr.y + 2.5); if (Math.random() < .14 && CB.rule !== 'subita') { addHeart(cr.x, cr.z, true); if (by && by.me) CB.toast('❤️ Coração raro dentro da caixa!', 1400); } else if (by && by.me) CB.toast('Quebrou! +moedas 🪙', 900);
}
export function crateHits(c) { // carrinho veloz quebra a caixa; devagar, ela segura
  for (const cr of CB.crates) { if (cr.broken || Math.abs((c.jy || 0) - cr.y) > 4) continue; const dx = c.x - cr.x, dz = c.z - cr.z, d = Math.hypot(dx, dz), m = cr.r + CAR_W * .6; if (d >= m) continue;
    if (Math.abs(c.v) > 22) { breakCrate(cr, c); c.v *= .75; } else if (d > .001) { c.x += dx / d * (m - d); c.z += dz / d * (m - d); c.v *= .5; } }
}

/* ---------- cada carrinho ---------- */
export function carInit(c) {
  const lives = CB.rule === 'subita' ? 1 : CB.rule === 'derby' ? 4 + (c.me ? Math.min(2, CB.up.vida || 0) : 0) : CB.rule === 'equipes' ? 3 + (c.me ? Math.min(2, CB.up.vida || 0) : 0) : 0;
  Object.assign(c, { hp: 100, item: null, shield: 0, dead: 0, out: false, lost: [], jy: 0, jv: 0, gy: 0, hitT: 0, wob: 0, kills: 0, itemT: 0, rollT: 0, coins: 0, pts: 0, lives, stage: 0, air: false });
  c.dims = c.obj.userData.dims || { L: CAR_L, W: CAR_W, H: 2.3 }; c.col = carColor(c); orbs(c); modeCarInit(c);
  c.bag = []; c.sel = 0;
  if (!c.me && CB.rule !== 'corrida' && CB.rule !== 'camaleao' && Math.random() < .6) { c.bag = [['missil', 'mina', 'escudo'][Math.floor(Math.random() * 3)]]; c.item = c.bag[0]; weaponOn(c); }
}
// as vidas: bolinhas brilhantes girando em cima do carrinho
function orbs(c) {
  if (c.orbG) { c.orbG.parent && c.orbG.parent.remove(c.orbG); c.orbG = null; } if (!c.lives) return;
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#7ff0ff', emissive: '#3fd8ff', emissiveIntensity: 1.6, roughness: .2 }); g.position.y = (c.dims.H || 2.3) + 1.6;
  for (let i = 0; i < c.lives; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 8), m); const a = i / c.lives * Math.PI * 2; o.position.set(Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7); g.add(o); }
  c.obj.add(g); c.orbG = g;
}
function shieldOn(c, t) { c.shield = t; if (!c.shieldM) { c.shieldM = shieldMesh(); c.shieldM.position.y = (c.dims.H || 2.3) * .5; c.obj.add(c.shieldM); } c.shieldM.visible = true; AU.sfx('shield'); }
function weaponOn(c) {
  if (c.weap) { c.weap.parent && c.weap.parent.remove(c.weap); c.weap = null; }
  if (c.item !== 'missil' && c.item !== 'mina') return; const g = new THREE.Group(); if (c.item === 'missil') { const r = rocket(); r.scale.setScalar(.7); g.add(r); const rail = new THREE.Mesh(new THREE.BoxGeometry(1.8, .2, .9), new THREE.MeshStandardMaterial({ color: '#333', metalness: .7 })); rail.position.y = -.35; g.add(rail); } else { const mm = mineMesh(); mm.scale.setScalar(.55); mm.position.set(-1.6, -.4, 0); g.add(mm); }
  g.position.set(-.2, (c.dims.H || 2.3) + .35, 0); c.obj.add(g); c.weap = g;
}
function detach(c, o, kick = 1) {
  if (!o || !o.parent) return; o.updateWorldMatrix(true, false); const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(); o.matrixWorld.decompose(wp, wq, ws);
  c.lost.push({ o, parent: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); o.parent.remove(o);
  o.position.copy(wp); o.quaternion.copy(wq); o.scale.copy(ws); W.scene.add(o);
  CB.debris.push({ m: o, v: new THREE.Vector3(Math.cos(c.h) * c.v * .4 + rnd(-12, 12) * kick, rnd(10, 22) * kick, Math.sin(c.h) * c.v * .4 + rnd(-12, 12) * kick), w: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)), life: 7, keep: true });
  sparks(wp.x, wp.y, wp.z, 10); AU.sfx('clank');
}
// peças que voam conforme o lado da pancada: porta (lado), capô (frente), tampa (trás), para-choques e cacos
const partMats = {};
function panel(c, where, kick = 1) {
  const L = c.dims.L || CAR_L, Wd = c.dims.W || CAR_W, H = c.dims.H || 2.3, col = c.col || '#9a9aa0', mat = partMats[col] || (partMats[col] = new THREE.MeshStandardMaterial({ color: col, metalness: .6, roughness: .35 }));
  let geo, lx = 0, lz = 0, ly = H * .5;
  if (where === 'porta_e' || where === 'porta_d') { geo = new THREE.BoxGeometry(L * .3, H * .42, .16); lz = (where === 'porta_d' ? 1 : -1) * Wd / 2; }
  else if (where === 'capo') { geo = new THREE.BoxGeometry(L * .28, .14, Wd * .8); lx = L * .3; ly = H * .62; }
  else if (where === 'tampa') { geo = new THREE.BoxGeometry(L * .22, .14, Wd * .8); lx = -L * .32; ly = H * .62; }
  else if (where === 'pc_f' || where === 'pc_t') { geo = new THREE.BoxGeometry(.5, .7, Wd * .95); lx = (where === 'pc_f' ? 1 : -1) * L / 2; ly = .8; }
  else { geo = new THREE.TetrahedronGeometry(rnd(.35, .7)); lx = rnd(-L / 2, L / 2); lz = rnd(-Wd / 2, Wd / 2); ly = rnd(.5, H); }
  const ch = Math.cos(c.h), sh = Math.sin(c.h), x = c.x + ch * lx - sh * lz, z = c.z + sh * lx + ch * lz, m = new THREE.Mesh(geo, where === 'caco' && Math.random() < .5 ? (partMats.glass || (partMats.glass = new THREE.MeshStandardMaterial({ color: '#9fd6ff', metalness: .2, roughness: .05, transparent: true, opacity: .7 }))) : mat);
  m.position.set(x, ly + (c.jy || 0), z); m.rotation.y = -c.h; m.castShadow = true; W.scene.add(m);
  const ox = ch * lx - sh * lz, oz = sh * lx + ch * lz, ol = Math.hypot(ox, oz) || 1;
  CB.debris.push({ m, v: new THREE.Vector3(ox / ol * 14 * kick + Math.cos(c.h) * c.v * .35 + rnd(-5, 5), rnd(8, 20) * kick, oz / ol * 14 * kick + Math.sin(c.h) * c.v * .35 + rnd(-5, 5)), w: new THREE.Vector3(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7)), life: where === 'caco' ? 3 : 7 });
  sparks(x, ly, z, 8); if (where !== 'caco') AU.sfx('clank');
}
function carColor(c) { let col = null; c.obj.traverse(o => { if (!col && o.isMesh && o.material && o.material.color && o.material.metalness > .3 && !o.material.map) col = '#' + o.material.color.getHexString(); }); return col || '#9a9aa0'; }
function burnt(c, on) { c.obj.traverse(o => { if (!o.isMesh || o === c.shieldM || (c.orbG && o.parent === c.orbG)) return; if (on) { if (!o.userData.mat0) o.userData.mat0 = o.material; o.material = CB.burntM || (CB.burntM = new THREE.MeshStandardMaterial({ color: '#1d1a18', roughness: .9, metalness: .2 })); } else if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; } }); }
export function repair(c) { DMG.reset(c); c.lost.forEach(l => { const d = CB.debris.findIndex(x => x.m === l.o); if (d >= 0) CB.debris.splice(d, 1); if (l.o.parent) l.o.parent.remove(l.o); l.o.position.copy(l.p); l.o.quaternion.copy(l.q); l.o.scale.copy(l.s); l.parent.add(l.o); if (l.wheel && c.obj.userData.wheels.indexOf(l.o) < 0) c.obj.userData.wheels.push(l.o); }); c.lost = []; burnt(c, false); Object.assign(c, { hp: 100, dead: 0, wob: 0, stage: 0, hits: {} }); }
// lado da pancada no carrinho, a partir de um ponto do mundo
function sideOf(c, px, pz) { const dx = px - c.x, dz = pz - c.z, a = dx * Math.cos(c.h) + dz * Math.sin(c.h), b = -dx * Math.sin(c.h) + dz * Math.cos(c.h); if (Math.abs(a) * .55 > Math.abs(b)) return a > 0 ? 'f' : 't'; return b > 0 ? 'd' : 'e'; }

export function damage(c, amt, from, at, force) {
  if (!CB.on || c.dead > 0 || c.out || c.hp <= 0 || c.blink > 0) return 0;
  if (CB.net && !force) { // online: quem bate manda o dano; o dono do carrinho aplica
    if (from && from.net) return 0;
    if (c.net) { if (c.shield > 0) return 0; if (from && from.obj && !(CB.teams && from.team === c.team)) CB.net.emit({ t: c.net, d: Math.round(amt * 10) / 10, by: CB.net.keyOf(from), at: at ? [Math.round(at[0]), Math.round(at[1])] : null }); sparks(c.x, 2, c.z, 6); return amt; } }
  if (from && from.obj && from !== c && (CB.noPvP || (CB.teams && from.team === c.team))) return 0;
  if (c.shield > 0) { sparks(c.x, 2, c.z, 8); return 0; }
  if (c.me) amt *= 1 - .15 * Math.min(3, CB.up.blind || 0);
  c.hp = Math.max(0, c.hp - amt); c.hitT = .35; c.lastHit = from || null; c.hits = c.hits || {}; c._lastAmt = amt;
  if (at && amt > 4) DMG.hitWorld(c, at[0], at[1], Math.min(1, amt / 35));
  // peças conforme o lado e a força do golpe
  const sd = at ? sideOf(c, at[0], at[1]) : ['f', 't', 'e', 'd'][Math.floor(Math.random() * 4)]; c.hits[sd] = (c.hits[sd] || 0) + amt;
  if (amt > 8) for (let k = 0; k < Math.min(4, Math.floor(amt / 10)); k++) panel(c, 'caco', .8);
  const once = (k, fn) => { c.hits['_' + k] || (c.hits['_' + k] = 1, fn()); };
  if (sd === 'f' && c.hits.f > 18) once('pcf', () => panel(c, 'pc_f')); if (sd === 'f' && c.hits.f > 40) once('capo', () => panel(c, 'capo', 1.2));
  if (sd === 't' && c.hits.t > 18) once('pct', () => panel(c, 'pc_t')); if (sd === 't' && c.hits.t > 40) once('tampa', () => panel(c, 'tampa', 1.2));
  if (sd === 'e' && c.hits.e > 22) once('pe', () => panel(c, 'porta_e', 1.2)); if (sd === 'd' && c.hits.d > 22) once('pd', () => panel(c, 'porta_d', 1.2));
  const st = c.hp < 30 ? 2 : c.hp < 55 ? 1 : 0;
  while (c.stage < st) { c.stage++; const ws = c.obj.userData.wheels || []; if (ws.length > 2) { const w = ws[Math.floor(Math.random() * ws.length)]; ws.splice(ws.indexOf(w), 1); detach(c, w); c.lost[c.lost.length - 1].wheel = true; c.wob = c.stage * .5; } }
  if (c.weap && amt >= 18) { const it = c.item; detach(c, c.weap, .8); c.weap = null; dropSel(c); if (c.me) CB.toast(`Sua arma caiu! (${ITEMS[it] ? ITEMS[it].n : ''})`, 1400); }
  if (c.me) { CB.G.shake = Math.min(1.2, .3 + amt / 60); if (CB.vib !== false && navigator.vibrate) try { navigator.vibrate(40); } catch (e) { } }
  if (c.hp <= 0) explode(c);
  return amt;
}
function explode(c) {
  // pancada violenta parte o carrinho ao meio
  if ((c._lastAmt || 0) >= 20 || Math.random() < .35) { if (DMG.split(c) && c.me) CB.toast('💥 PARTIU AO MEIO!', 1500); }
  boom(c.x, c.jy || 0, c.z, 1.3); burnt(c, true); c.v *= .2; c.flip = 0; c.flipDir = Math.random() < .5 ? 1 : -1;
  (c.obj.userData.wheels || []).slice().forEach(w => { if (Math.random() < .5) { const ws = c.obj.userData.wheels; ws.splice(ws.indexOf(w), 1); detach(c, w, 1.4); c.lost[c.lost.length - 1].wheel = true; } });
  ['porta_e', 'porta_d', 'capo'].forEach(p => Math.random() < .6 && panel(c, p, 1.5));
  if (c.weap) { detach(c, c.weap, 1.2); c.weap = null; } c.bag = []; c.item = null; if (c.shieldM) c.shieldM.visible = false; c.shield = 0;
  const k = c.lastHit && c.lastHit !== c ? c.lastHit : null;
  if (k && k.net && CB.net) { CB.net.emit({ t: k.net, k: 1, v: c.name }); killStreak(k, c); }
  else if (k) { killStreak(k, c); k.kills = (k.kills || 0) + 1; k.pts = (k.pts || 0) + 1; const steal = Math.floor((c.coins || 0) * .2); c.coins -= steal; k.coins = (k.coins || 0) + steal + 10; for (let i = 0; i < Math.min(14, steal + 4); i++) addCoin(c.x, c.z, { y: 2, vx: rnd(-8, 8), vy: rnd(14, 22), vz: rnd(-8, 8), re: -1, tmp: true, deco: true }); if (k.me) CB.toast(`Você destruiu ${c.name}! 💥 +${steal + 10} 🪙`, 1700); }
  if (c.lives) { c.lives--; if (c.orbG && c.orbG.children.length) { const o = c.orbG.children[c.orbG.children.length - 1]; c.orbG.remove(o); glitter(c.x, (c.dims.H || 2.3) + 2, c.z, .4, .9, 1, 16); } }
  const last = CB.rule === 'subita' || ((CB.rule === 'derby' || CB.rule === 'equipes') && c.lives <= 0);
  if (last) { cheer(1); announce(`${c.name} ELIMINADO`, null, c.me ? '#ff5a5a' : '#fff'); }
  if (last) { c.out = true; c.outT = CB.G.raceT; if (c.orbG) c.orbG.visible = false; if (c.me) CB.toast('Seu carrinho foi destruído!', 2000); }
  else { c.dead = 2.4; if (c.me) CB.toast(CB.rule === 'derby' ? `Destruído! Restam ${c.lives} vida(s)` : 'Destruído! Voltando…', 1800); }
}
// trombada: quem bate de frente machuca mais o outro; campo de força protege e machuca o outro
export function ram(a, b, nx, nz) {
  if (!CB.on) return; const va = [Math.cos(a.h) * a.v, Math.sin(a.h) * a.v], vb = [Math.cos(b.h) * b.v, Math.sin(b.h) * b.v], rel = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz; if (rel < 14) return;
  const fa = Math.max(0, Math.cos(a.h) * nx + Math.sin(a.h) * nz), fb = Math.max(0, -(Math.cos(b.h) * nx + Math.sin(b.h) * nz)), base = (rel - 12) * .42;
  const da = base * (b.shield > 0 ? 1.6 : 1) * (.35 + .65 * (1 - fa)), db = base * (a.shield > 0 ? 1.6 : 1) * (.35 + .65 * (1 - fb)); const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  damage(a, da, b, [mx, mz]); damage(b, db, a, [mx, mz]); sparks(mx, 1.2, mz, Math.min(30, 6 + rel * .4)); if (rel > 22) AU.sfx('crunch', Math.min(1, rel / 60));
}
export function wallHit(c, speed) { if (!CB.on || speed < 38) return; damage(c, (speed - 32) * .12, null, [c.x + Math.cos(c.h) * 4, c.z + Math.sin(c.h) * 4]); sparks(c.x + Math.cos(c.h) * 3, 1, c.z + Math.sin(c.h) * 3, 8); }

/* ---------- usar item (da caixa ou do estoque comprado na loja) ---------- */
export function useItem(c, it0) {
  if (!CB.on || c.dead > 0 || c.out || c.rollT > 0) return false; const it = it0 || c.item; if (!it) return false; if (!it0) { dropSel(c); weaponOn(c); } const fx = Math.cos(c.h), fz = Math.sin(c.h), y0 = c.jy || 0;
  if (it === 'missil') { const m = rocket(); m.position.set(c.x + fx * 5, 1.6 + y0, c.z + fz * 5); W.scene.add(m); CB.shots.push({ m, x: m.position.x, z: m.position.z, y: m.position.y, h: c.h, v: Math.max(130, c.v + 90), life: 3, own: c, tgt: pickTarget(c) }); AU.sfx('missile'); }
  if (it === 'mina') { const m = mineMesh(); m.position.set(c.x - fx * 5.5, y0, c.z - fz * 5.5); W.scene.add(m); CB.mines.push({ m, x: m.position.x, z: m.position.z, y: y0, arm: .7, own: c, life: 40 }); AU.sfx('place'); }
  if (it === 'escudo') shieldOn(c, 6);
  if (it === 'turbo') { c.turboT = Math.max(c.turboT || 0, 1.6); c.v = Math.max(c.v, 95); AU.sfx('turbo'); }
  if (it === 'minaT') { const m = mineMesh(); m.scale.setScalar(.8); m.position.set(c.x - fx * 5.5, y0, c.z - fz * 5.5); W.scene.add(m); CB.mines.push({ m, x: m.position.x, z: m.position.z, y: y0, arm: .5, own: c, life: 10, temp: true }); AU.sfx('place'); }
  if (it === 'metralhadora') { c.burst = { n: 16, t: 0 }; }
  if (it === 'tiro') fireBullet(c, 18, 270, .02);
  if (it === 'portal') firePortal(c);
  if (it === 'invis') { c.invisT = 6; AU.sfx('invis'); glitter(c.x, 2, c.z, .6, .8, 1, 20); }
  if (it === 'disfarce') { disguise(c, true); c.disgT = 8; AU.sfx('invis'); }
  if (CB.net && (c.me || c.bot) && ['missil', 'mina', 'minaT', 'metralhadora', 'tiro', 'portal'].includes(it)) CB.net.emit({ fx: it, by: CB.net.keyOf(c) });
  if (c.me) CB.toast(ITEMS[it].e + ' ' + ITEMS[it].n + '!', 900); return true;
}
export function useInv(c, it) { if (!(CB.inv[it] > 0)) return; if (useItem(c, it)) { CB.inv[it]--; CB.onSpend(); } }
function pickTarget(c) { let best = null, bs = -1e9; for (const o of CB.G.cars) { if (o === c || o.out || o.dead > 0 || hidden(o) || (CB.teams && o.team === c.team) || CB.noPvP) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), fr = (dx * Math.cos(c.h) + dz * Math.sin(c.h)) / (d || 1), s = fr * 2 - d / 60; if (fr > .3 && d < 160 && s > bs) { bs = s; best = o; } } return best; }
function blast(x, z, y, r, dmg, own) { for (const a of CB.aliens) if (!a.dead && Math.hypot(a.x - x, a.z - z) < r + 2) hitAlien(a, 40, own); for (const c of CB.G.cars) { if (c.out || c.dead > 0) continue; const d = Math.hypot(c.x - x, c.z - z); if (d < r) damage(c, dmg * (1 - d / r * .6), own, [x, z]); } for (const cr of CB.crates) if (!cr.broken && Math.hypot(cr.x - x, cr.z - z) < r + 2) breakCrate(cr, own); }

/* ---------- passo do mundo ---------- */
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(1, 1, 1), YA = new THREE.Vector3(0, 1, 0);
export function step(dt) {
  if (!CB.fx) return; stepPool(CB.fx.sp, dt); stepPool(CB.fx.sm, dt);
  for (let i = CB.debris.length - 1; i >= 0; i--) { const d = CB.debris[i]; d.life -= dt; d.v.y -= 70 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
    const fl = (d.floor || 0) + .4; if (d.m.position.y < fl) { d.m.position.y = fl; d.v.y *= -.35; d.v.x *= .7; d.v.z *= .7; d.w.multiplyScalar(.7); }
    if (d.life <= 0 && !d.keep) { d.m.parent && d.m.parent.remove(d.m); CB.debris.splice(i, 1); } }
  if (CB.debris.length > 50) { const d = CB.debris.find(x => !x.keep); if (d) { d.m.parent && d.m.parent.remove(d.m); CB.debris.splice(CB.debris.indexOf(d), 1); } }
  if (!CB.on) return; const G = CB.G, cars = G.cars.filter(c => !c.net);
  // moedas
  if (COINS.mesh) { const mag = 3.2 + (CB.up.ima ? 7 : 0);
    for (let k = COINS.list.length - 1; k >= 0; k--) { const q = COINS.list[k];
      if (q.gone) { if (q.re < 0) { COINS.mesh.setMatrixAt(q.i, M4.makeScale(0, 0, 0)); COINS.free.push(q.i); COINS.list.splice(k, 1); continue; } q.t -= dt; if (q.t > 0) { COINS.mesh.setMatrixAt(q.i, M4.makeScale(0, 0, 0)); continue; } q.gone = false; q.to = null; }
      if (q.fly) { q.vy -= 60 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const fy = groundAt(q.x, q.z, q.y) + 1.4; if (q.y < fy) { q.y = fy; q.vy = 0; q.vx *= .5; q.vz *= .5; if (Math.abs(q.vx) + Math.abs(q.vz) < 1) q.fly = false; } }
      if (q.to) { const c = q.to, tx = c.x, ty = (c.jy || 0) + 1.5, tz = c.z; q.x += (tx - q.x) * Math.min(1, dt * 14); q.y += (ty - q.y) * Math.min(1, dt * 14); q.z += (tz - q.z) * Math.min(1, dt * 14);
        if (Math.hypot(tx - q.x, tz - q.z) < 1) { c.coins = (c.coins || 0) + 1; if (c.me) AU.sfx('coin'); q.gone = true; q.t = q.re; } }
      else if (!q.fly || q.vy < 0) for (const c of cars) { if (c.out || c.dead > 0) continue; const r = c.me ? mag : 3.2; if (Math.abs(c.x - q.x) < r && Math.abs(c.z - q.z) < r && Math.abs((c.jy || 0) + 1.5 - q.y) < 4) { q.to = c; break; } }
      Q.setFromAxisAngle(YA, G.t * 4 + q.ph); V3.set(q.x, q.y + Math.sin(G.t * 3 + q.ph) * .25, q.z); COINS.mesh.setMatrixAt(q.i, M4.compose(V3, Q, S3)); }
    COINS.mesh.instanceMatrix.needsUpdate = true; }
  // caixas de item e corações
  for (const b of CB.boxes) { b.m.rotation.y += dt * 1.6; b.m.rotation.x = Math.sin(G.t * 1.3 + b.x) * .3; b.m.position.y = b.y0 + Math.sin(G.t * 2 + b.z) * .4; if (b.t > 0) { b.t -= dt; b.m.visible = b.t <= 0; continue; }
    for (const c of cars) { if ((c.bag || []).length >= CB.bagMax || c.dead > 0 || c.out || c.rollT > 0) continue; if (Math.hypot(c.x - b.x, c.z - b.z) < 3.6 && Math.abs((c.jy || 0) - b.h) < 4) { b.t = 5; b.m.visible = false; sparks(b.x, b.y0, b.z, 10); c.rollT = .9; if (c.me) AU.sfx('roll'); break; } } }
  for (const h of CB.hearts) { h.m.rotation.y += dt * 2; h.m.position.y = h.y0 + Math.sin(G.t * 2.4 + h.x) * .4; if (h.t > 0) { h.t -= dt; h.m.visible = h.t <= 0; continue; }
    for (const c of cars) { if (c.dead > 0 || c.out || c.hp >= 100) continue; if (Math.hypot(c.x - h.x, c.z - h.z) < 3.6 && Math.abs((c.jy || 0) + 2.4 - h.y0) < 4) { c.hp = Math.min(100, c.hp + (h.tmp ? 45 : 30)); h.t = h.tmp ? 1e9 : 14; h.m.visible = false; glitter(h.x, h.y0, h.z, 1, .2, .35, 16); if (c.me) { AU.sfx('heal'); CB.toast('❤️ +30 de vida', 900); } break; } } }
  for (const c of cars) { if (c.rollT > 0) { c.rollT -= dt; if (c.me) G.rollShow = ROLL[Math.floor(G.t * 14) % ROLL.length]; if (c.rollT <= 0) { const p2 = c.hp < 45 ? ['escudo', 'escudo', 'invis', 'disfarce', 'portal', 'missil'] : ROLL; giveItem(c, p2[Math.floor(Math.random() * p2.length)]); if (c.me) { AU.sfx('item'); G.rollShow = null; } } } }
  // mísseis
  for (let i = CB.shots.length - 1; i >= 0; i--) { const s = CB.shots[i]; s.life -= dt; if (s.tgt && !s.tgt.out && !(s.tgt.dead > 0)) { let d = Math.atan2(s.tgt.z - s.z, s.tgt.x - s.x) - s.h; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; s.h += THREE.MathUtils.clamp(d, -3.2 * dt, 3.2 * dt); s.y += ((s.tgt.jy || 0) + 1.6 - s.y) * Math.min(1, dt * 3); }
    s.x += Math.cos(s.h) * s.v * dt; s.z += Math.sin(s.h) * s.v * dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.y = -s.h; smoke(s.x - Math.cos(s.h) * 1.5, s.y, s.z - Math.sin(s.h) * 1.5); fire(s.x - Math.cos(s.h) * 1.5, s.y, s.z - Math.sin(s.h) * 1.5);
    let hit = null; for (const c of cars) { if (c === s.own && s.life > 2.7) continue; if (c.out || c.dead > 0) continue; if (Math.hypot(c.x - s.x, c.z - s.z) < 3.4 && Math.abs((c.jy || 0) + 1.6 - s.y) < 4) { hit = c; break; } }
    const A = CB.arena, wall = A ? (Math.abs(s.x) > A.AX - 2 || Math.abs(s.z) > A.AZ - 2 || CB.plats.some(p => Math.abs(s.x - p.x) < p.w / 2 && Math.abs(s.z - p.z) < p.d / 2 && s.y < p.h)) : W.colliders && W.colliders.some(o => Math.hypot(o.x - s.x, o.z - s.z) < o.r);
    const crate = CB.crates.find(cr => !cr.broken && Math.hypot(cr.x - s.x, cr.z - s.z) < cr.r);
    if (hit || wall || crate || s.life <= 0) { boom(s.x, s.y - 1.6, s.z, .8); if (hit) { const dmg = damage(hit, 40, s.own, [s.x - Math.cos(s.h) * 3, s.z - Math.sin(s.h) * 3]); if (dmg) { hit.v *= .25; if (!hit.flip && hit.hp > 0) { hit.flip = 0; hit.flipDir = Math.random() < .5 ? 1 : -1; } } } blast(s.x, s.z, s.y, 7, 12, s.own); s.m.parent && s.m.parent.remove(s.m); CB.shots.splice(i, 1); } }
  // minas
  for (let i = CB.mines.length - 1; i >= 0; i--) { const m = CB.mines[i]; m.arm -= dt; m.life -= dt; m.m.userData.led.material.emissiveIntensity = m.arm > 0 ? .3 : 1 + Math.sin(G.t * (m.temp ? 30 - m.life * 2 : 12)) * 1.2;
    let hit = null; if (m.arm <= 0) for (const c of cars) { if (c.out || c.dead > 0 || Math.abs((c.jy || 0) - m.y) > 2) continue; if (Math.hypot(c.x - m.x, c.z - m.z) < 3.6) { hit = c; break; } }
    for (const s of CB.shots) if (Math.hypot(s.x - m.x, s.z - m.z) < 2.5) { s.life = 0; hit = hit || true; }
    if (hit || m.life <= 0) { boom(m.x, m.y, m.z, 1); if (hit && hit !== true) { damage(hit, 34, m.own, [m.x, m.z]); hit.v *= .3; if (hit.hp > 0 && !hit.flip) { hit.flip = 0; hit.flipDir = 1; } } blast(m.x, m.z, m.y, 8, 10, m.own); m.m.parent && m.m.parent.remove(m.m); CB.mines.splice(i, 1); } }
  stepModes(dt, cars);
  // carrinhos: bolinhas de vida, fumaça, fogo, escudo, robôs usando itens, voltar depois de destruído
  for (const c of cars) {
    if (c.orbG) { c.orbG.rotation.y += dt * 2.2; c.orbG.position.y = (c.dims.H || 2.3) + 1.6 + Math.sin(G.t * 3) * .15; }
    if (c.hitT > 0) c.hitT -= dt;
    if (c.shield > 0) { c.shield -= dt; if (c.shieldM) { c.shieldM.material.uniforms.t.value = G.t; c.shieldM.visible = c.shield > 1.2 || Math.floor(c.shield * 8) % 2 === 0; } if (c.shield <= 0 && c.shieldM) c.shieldM.visible = false; }
    const y = (c.jy || 0) + (c.dims.H || 2.3) * .8;
    if ((c.hp < 50 || c.out) && Math.random() < dt * (c.out ? 5 : c.hp < 25 ? 14 : 6)) smoke(c.x - Math.cos(c.h) * 1.5, y, c.z - Math.sin(c.h) * 1.5, c.hp < 25 || c.out);
    if ((c.hp < 25 && c.hp > 0 || c.dead > 0) && Math.random() < dt * 18) fire(c.x, y - .4, c.z);
    if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { CB.onRespawn && CB.onRespawn(c); repair(c); c.blink = 1.8; if (c.me) AU.sfx('respawn'); } }
    if (!c.me && c.item && !c.out && !(c.dead > 0)) { c.itemT = (c.itemT || 0) + dt; const tgt = pickTarget(c), close = tgt && Math.hypot(tgt.x - c.x, tgt.z - c.z);
      const behind = cars.some(o => o !== c && !o.out && Math.hypot(o.x - c.x, o.z - c.z) < 30 && ((o.x - c.x) * Math.cos(c.h) + (o.z - c.z) * Math.sin(c.h)) < 0);
      const threat = CB.shots.some(s => s.tgt === c && Math.hypot(s.x - c.x, s.z - c.z) < 45);
      if ((c.item === 'missil' && tgt && close < 90) || (c.item === 'mina' && behind) || (c.item === 'escudo' && (threat || c.hp < 50)) || (c.item === 'turbo' && Math.random() < dt * .5) || ((c.item === 'metralhadora' || c.item === 'tiro') && tgt && close < 70) || (c.item === 'portal' && Math.random() < dt * .3) || (c.item === 'minaT' && behind) || ((c.item === 'invis' || c.item === 'disfarce') && (threat || c.hp < 60)) || c.itemT > 9) { useItem(c); c.itemT = 0; } }
  }
}
// rampa e andar: sobe no embalo, voa e cai
export function jump(c, dt) {
  const gy = groundAt(c.x, c.z, c.jy || 0), prev = c.gy || 0; c.gy = gy;
  if (c.air) { c.jv -= 110 * dt; c.jy += c.jv * dt; if (c.jy <= gy) { const hard = -c.jv; c.jy = gy; c.air = false; c.jv = 0; if (hard > 25) { AU.sfx('land'); sparks(c.x, gy + .3, c.z, 6, .6); if (c.me) CB.G.shake = .5; if (hard > 70 && CB.on) damage(c, (hard - 70) * .25, null, null); } } return true; }
  const climb = (gy - prev) / Math.max(dt, 1e-3);
  if (prev > .8 && gy < prev - .5) { c.air = true; c.jv = c.v > 20 ? Math.max(8, c.lastClimb || 0) * 1.15 : 0; c.jy = prev; if (c.me && c.v > 20) AU.sfx('whoosh'); return true; }
  c.lastClimb = climb > 0 ? climb : (c.lastClimb || 0) * .9; c.jy = gy; return false;
}

/* =================================================================================================
   v2.4 — estádio com torcida, locutor, armas de tiro, gancho, invisível, disfarce, aliens, equipes e caça ao camaleão
   ================================================================================================= */
CB.aliens = []; CB.objs = []; CB.ph = null; CB.done = false;
const PROPS = ['livro', 'cubo', 'bola', 'borracha', 'fita', 'copo', 'dado', 'lapis'];
// objetos da fase (servem de esconderijo para o camaleão)
function propMesh(kind) {
  let o, r = 4; const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 });
  if (kind === 'livro') { o = P.book(14, 20, 4, ['#2d5a8a', '#8a2d2d', '#2d8a4a', '#c98a1c'][Math.floor(Math.random() * 4)]); r = 9; }
  else if (kind === 'cubo') { o = P.cube(['#e8453c', '#2f7be0', '#f2c230', '#3cb85a'][Math.floor(Math.random() * 4)], 6); r = 4.5; }
  else if (kind === 'bola') { o = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 14), std(['#ff6a2a', '#2a8aff', '#ffd23a'][Math.floor(Math.random() * 3)])); m.position.y = 4; m.castShadow = true; o.add(m); r = 4.5; }
  else if (kind === 'borracha') { o = P.eraser(Math.floor(Math.random() * 3)); o.scale.setScalar(1.8); r = 4; }
  else if (kind === 'fita') { o = P.tapeRoll(); r = 5; }
  else if (kind === 'copo') { o = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 8, 20, 1, true), new THREE.MeshStandardMaterial({ color: ['#e8453c', '#f2f2f2', '#2a8aff'][Math.floor(Math.random() * 3)], roughness: .4, side: THREE.DoubleSide })); m.position.y = 4; m.castShadow = true; o.add(m); r = 3.8; }
  else if (kind === 'dado') { o = new THREE.Group(); const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c22'; [[16, 16], [48, 48], [32, 32], [48, 16], [16, 48]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.MeshStandardMaterial({ map: t, roughness: .3 })); m.position.y = 2.5; m.castShadow = true; o.add(m); r = 3.8; }
  else { o = P.pencil(22, Math.floor(Math.random() * 5)); r = 3; }
  o.userData.r = r; o.userData.kind = kind; return o;
}
// arquibancada cheia de torcida, com bandeiras
function buildCrowd(g, A, nat) {
  const s = A.AX / 118, rows = 4, step = 3.2 * Math.max(1, s * .8), gap = Math.max(6, 8 * s), ox = A.AX + gap, oz = A.AZ + gap, tierH = 2.6 * Math.max(1, s * .7), tierD = 4.5 * Math.max(1, s * .6);
  const standM = new THREE.MeshStandardMaterial({ color: nat ? '#5a2a2a' : '#4a5568', roughness: .8 });
  for (let r = 0; r < rows; r++) { const y = r * tierH, d = r * tierD; [[0, -(oz + d), (ox + d) * 2, tierD], [0, oz + d, (ox + d) * 2, tierD], [-(ox + d), 0, tierD, (oz + d) * 2], [ox + d, 0, tierD, (oz + d) * 2]].forEach(([x, z, w, dd]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w + tierD, tierH, dd), standM); b.position.set(x, y + tierH / 2, z); b.receiveShadow = true; g.add(b); }); }
  // torcedores: um InstancedMesh só (corpo + cabeça)
  const body = new THREE.CylinderGeometry(.7, .9, 2.4, 6), head = new THREE.SphereGeometry(.65, 6, 4); head.translate(0, 1.7, 0);
  const geo = mergeGeo([body, head]); const sc = Math.max(1, s * .75); const pos = [];
  for (let r = 0; r < rows; r++) { const y = r * tierH + tierH + 1.2 * sc, d = r * tierD + tierD * .3;
    for (let x = -ox - d; x <= ox + d; x += step * sc) { pos.push([x, y, -(oz + d)], [x, y, oz + d]); } for (let z = -oz - d; z <= oz + d; z += step * sc) { pos.push([-(ox + d), y, z], [ox + d, y, z]); } }
  const n = Math.min(pos.length, 1600), mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .8 }), n), cols = ['#e8453c', '#2f7be0', '#f2c230', '#3cb85a', '#ffffff', '#ff8a2a', '#b05aff', '#1b1b1b'], col = new THREE.Color();
  const M = new THREE.Matrix4(), ph = new Float32Array(n), base = []; for (let i = 0; i < n; i++) { const p = pos[Math.floor(i * pos.length / n)]; base.push(p); ph[i] = Math.random() * 6.3; M.makeScale(sc, sc, sc).setPosition(p[0] + rnd(-.6, .6), p[1], p[2] + rnd(-.6, .6)); mesh.setMatrixAt(i, M); mesh.setColorAt(i, col.set(cols[i % cols.length])); }
  mesh.instanceColor.needsUpdate = true; g.add(mesh);
  // bandeiras nos cantos e no meio
  const flags = []; const fc = ['#ffd23a', '#e8453c', '#2f7be0', '#3cb85a'];
  [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([fx, fz], i) => { const x = fx * (ox + tierD * rows + 2), z = fz * (oz + tierD * rows + 2), H = 18 * Math.max(1, s * .7);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, H, 8), new THREE.MeshStandardMaterial({ color: '#ddd', metalness: .8, roughness: .3 })); pole.position.set(x, H / 2, z); g.add(pole);
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x2 = c.getContext('2d'); x2.fillStyle = fc[i % 4]; x2.fillRect(0, 0, 128, 80); x2.fillStyle = '#1b1612'; x2.font = 'bold 30px Arial'; x2.textAlign = 'center'; x2.fillText('ecaR', 64, 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const fg = new THREE.PlaneGeometry(10, 6, 10, 1); fg.translate(5, 0, 0); const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .7 })); f.position.set(x, H - 3, z); f.rotation.y = Math.atan2(z, -x); f.scale.setScalar(Math.max(1, s * .7)); g.add(f); flags.push(f); });
  CB.crowd = { mesh, base, ph, n, sc, flags, cheer: .3 };
}
function mergeGeo(list) { // junta geometrias simples sem depender de utilitários extras
  const pos = [], nor = [], idx = []; let off = 0; for (const g0 of list) { const g = g0.index ? g0 : g0; const P0 = g.attributes.position, N0 = g.attributes.normal; for (let i = 0; i < P0.count; i++) { pos.push(P0.getX(i), P0.getY(i), P0.getZ(i)); nor.push(N0.getX(i), N0.getY(i), N0.getZ(i)); } const I = g.index.array; for (let i = 0; i < I.length; i++) idx.push(I[i] + off); off += P0.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out;
}
function stepCrowd(dt, t) {
  const C = CB.crowd; if (!C) return; C.cheer = Math.max(.25, C.cheer - dt * .35); const M = new THREE.Matrix4(); const amp = C.cheer * 1.6 * C.sc;
  for (let i = 0; i < C.n; i += 1) { const p = C.base[i], j = Math.max(0, Math.sin(t * (6 + (i % 5)) + C.ph[i])) * amp; M.makeScale(C.sc, C.sc, C.sc).setPosition(p[0], p[1] + j, p[2]); C.mesh.setMatrixAt(i, M); }
  C.mesh.instanceMatrix.needsUpdate = true; C.flags.forEach((f, i) => { f.rotation.x = Math.sin(t * 3 + i) * .15; f.scale.x = Math.max(1, C.sc * .9) * (1 + Math.sin(t * 5 + i) * .06); });
}
export function cheer(v = .7) { if (CB.crowd) CB.crowd.cheer = Math.max(CB.crowd.cheer, v); AU.sfx('cheer', v); }
// locutor: texto grande na tela e voz (quando o aparelho tem voz)
export function announce(txt, voice, color) {
  const el = document.getElementById('ann'); if (el) { el.textContent = txt; el.style.color = color || '#ffd23a'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  if (voice && CB.voice && window.speechSynthesis) { try { const u = new SpeechSynthesisUtterance(voice); u.lang = 'en-US'; u.rate = 1; u.pitch = .7; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } }
}
function killStreak(k, v) {
  const t = CB.G.raceT; k.streak = t - (k.lastK ?? -99) < 5 ? (k.streak || 1) + 1 : 1; k.lastK = t;
  const first = !CB.firstBlood; CB.firstBlood = true;
  const L = first ? ['FIRST BLOOD', 'First blood!'] : [['KILL!', 'Kill!'], ['DOUBLE KILL', 'Double kill!'], ['TRIPLE KILL', 'Triple kill!'], ['MULTI KILL', 'Multi kill!'], ['MONSTER KILL', 'Monster kill!']][Math.min(4, k.streak - 1)];
  announce(`${L[0]} · ${k.name}`, L[1], k.me ? '#ffd23a' : '#ffffff'); cheer(Math.min(1, .6 + k.streak * .15));
}
// escondido (invisível ou disfarçado): robôs não veem
export function hidden(c) { return c.invisT > 0 || c.disg; }
function disguise(c, on, kind) {
  if (on) { if (c.disgM) c.disgM.parent && c.disgM.parent.remove(c.disgM); const k = kind || PROPS[Math.floor(Math.random() * 6)]; c.disgM = propMesh(k); c.disgM.scale.multiplyScalar(.7); W.scene.add(c.disgM); c.disg = k; c.obj.visible = false; glitter(c.x, 2, c.z, .8, .6, 1, 18); }
  else { if (c.disgM) { c.disgM.parent && c.disgM.parent.remove(c.disgM); c.disgM = null; } c.disg = null; glitter(c.x, 2, c.z, .8, .6, 1, 12); }
}
/* ---------- tiros: metralhadora e tiro comum (balinhas luminosas) ---------- */
const BUL = { mesh: null, list: [], n: 160 };
function bulletPool() { if (!BUL.mesh) { const g = new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(.18, 1.6, 2, 6) : new THREE.CylinderGeometry(.2, .2, 1.8, 6); g.rotateZ(Math.PI / 2); BUL.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffe27a' }), BUL.n); BUL.mesh.frustumCulled = false; }
  BUL.list = []; const M = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < BUL.n; i++) BUL.mesh.setMatrixAt(i, M); if (!BUL.mesh.parent) W.scene.add(BUL.mesh); }
export function fireBullet(c, dmg, spd, spread) {
  if (BUL.list.length >= BUL.n) return; const t = pickTarget(c); let h = c.h; if (t) { let d = Math.atan2(t.z - c.z, t.x - c.x) - c.h; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < .35) h += d; }
  if (CB.rule === 'camaleao' && c.me) h = c.h; h += rnd(-spread, spread); const L = (c.dims.L || CAR_L) / 2 + 1;
  BUL.list.push({ x: c.x + Math.cos(c.h) * L, y: (c.jy || 0) + 1.6, z: c.z + Math.sin(c.h) * L, h, v: spd + Math.max(0, c.v), life: .7, own: c, dmg }); AU.sfx(dmg < 10 ? 'mg' : 'shot');
}
function stepBullets(dt, cars) {
  if (!BUL.mesh) return; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
  for (let i = BUL.list.length - 1; i >= 0; i--) { const b = BUL.list[i]; b.life -= dt; b.x += Math.cos(b.h) * b.v * dt; b.z += Math.sin(b.h) * b.v * dt; let hit = false;
    for (const c of cars) { if (c === b.own || c.out || c.dead > 0) continue; if (Math.hypot(c.x - b.x, c.z - b.z) < 2.6 && Math.abs((c.jy || 0) + 1.5 - b.y) < 3) { if (CB.rule === 'camaleao') phHit(c, b.own); else { damage(c, b.dmg, b.own, [b.x, b.z]); } sparks(b.x, b.y, b.z, 5); hit = true; break; } }
    if (!hit) for (const a of CB.aliens) { if (!a.dead && Math.hypot(a.x - b.x, a.z - b.z) < 2.8) { hitAlien(a, b.dmg * 1.3, b.own); hit = true; break; } }
    if (!hit) for (const cr of CB.crates) if (!cr.broken && Math.hypot(cr.x - b.x, cr.z - b.z) < cr.r) { breakCrate(cr, b.own); hit = true; break; }
    if (!hit) for (const o of CB.objs) if (Math.hypot(o.x - b.x, o.z - b.z) < o.r) { sparks(b.x, b.y, b.z, 4); if (CB.rule === 'camaleao') { o.m.position.y = 1.2; o.bounce = .4; } hit = true; break; }
    const A = CB.arena; if (A && (Math.abs(b.x) > A.AX || Math.abs(b.z) > A.AZ)) hit = true;
    if (hit || b.life <= 0) { BUL.list.splice(i, 1); continue; } }
  for (let i = 0; i < BUL.n; i++) { const b = BUL.list[i]; if (b) { Q.setFromAxisAngle(Y, -b.h); V.set(b.x, b.y, b.z); M.compose(V, Q, S); } else M.makeScale(0, 0, 0); BUL.mesh.setMatrixAt(i, M); } BUL.mesh.instanceMatrix.needsUpdate = true;
  for (const o of CB.objs) if (o.bounce > 0) { o.bounce -= dt; o.m.position.y = Math.max(0, o.bounce * 3); }
}
/* ---------- arma portal: atira um portal e o carrinho aparece lá ---------- */
function firePortal(c) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.6, .35, 10, 24), new THREE.MeshBasicMaterial({ color: '#b05aff' })); m.position.set(c.x, (c.jy || 0) + 2, c.z); W.scene.add(m); CB.portals = CB.portals || []; CB.portals.push({ m, x: c.x, z: c.z, h: c.h, life: .75, own: c }); AU.sfx('portal'); }
function stepPortals(dt) { if (!CB.portals) return; const A = CB.arena;
  for (let i = CB.portals.length - 1; i >= 0; i--) { const p = CB.portals[i]; p.life -= dt; const nx = p.x + Math.cos(p.h) * 170 * dt, nz = p.z + Math.sin(p.h) * 170 * dt;
    const wall = A ? (Math.abs(nx) > A.AX - 8 || Math.abs(nz) > A.AZ - 8) : false, blocked = wall || (W.colliders || []).some(o => Math.hypot(o.x - nx, o.z - nz) < o.r + 3);
    if (!blocked) { p.x = nx; p.z = nz; } p.m.position.set(p.x, 2, p.z); p.m.rotation.y += dt * 8; p.m.rotation.x = Math.PI / 2; glitter(p.x, 2, p.z, .7, .4, 1, 2);
    if (blocked || p.life <= 0) { const c = p.own; glitter(c.x, 2, c.z, .7, .4, 1, 24); c.x = p.x; c.z = p.z; c.blink = .4; glitter(c.x, 2, c.z, .7, .4, 1, 30); AU.sfx('portal'); if (c.me) CB.G.shake = .4; p.m.parent && p.m.parent.remove(p.m); CB.portals.splice(i, 1); } } }
/* ---------- mini gancho: soco, espada ou laser ---------- */
const HOOKS = { soco: { e: '🥊', n: 'Soco', cd: 1.1, r: 9 }, espada: { e: '🗡️', n: 'Espada', cd: 1.3, r: 11 }, laser: { e: '🔦', n: 'Laser', cd: 2.2, r: 42 } };
export { HOOKS };
function hookMesh(c, att) {
  if (c.hookM) c.hookM.parent && c.hookM.parent.remove(c.hookM); const g = new THREE.Group(), L = c.dims.L || CAR_L, H = c.dims.H || 2.3, met = new THREE.MeshStandardMaterial({ color: '#3a3d44', metalness: .8, roughness: .3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(.8, .5, .8), met); g.add(base); const arm = new THREE.Group(); arm.position.set(.3, .3, 0); g.add(arm);
  const a1 = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 2.2, 8), met); a1.rotation.z = -Math.PI / 2.6; a1.position.set(.8, .5, 0); arm.add(a1);
  let tip; if (att === 'soco') { tip = new THREE.Mesh(new THREE.SphereGeometry(.65, 12, 8), new THREE.MeshStandardMaterial({ color: '#d8262a', roughness: .5 })); }
  else if (att === 'espada') { tip = new THREE.Group(); const bl = new THREE.Mesh(new THREE.BoxGeometry(3.2, .5, .08), new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 1, roughness: .1 })); bl.position.x = 1.6; tip.add(bl); const gd = new THREE.Mesh(new THREE.BoxGeometry(.2, .9, .3), new THREE.MeshStandardMaterial({ color: '#c9a23a', metalness: .8 })); tip.add(gd); }
  else { tip = new THREE.Mesh(new THREE.CylinderGeometry(.3, .45, 1, 10), new THREE.MeshStandardMaterial({ color: '#222', emissive: '#ff2040', emissiveIntensity: 1.5 })); tip.rotation.z = Math.PI / 2; }
  tip.position.set(1.9, .9, 0); arm.add(tip); g.position.set(L * .32, H * .72, 0); c.obj.add(g); c.hookM = g; c.hookArm = arm; c.hookAtt = att;
}
export function useHook(c) {
  if (!CB.on || !c.hookAtt || c.dead > 0 || c.out || (c.hookCd || 0) > 0) return; const H = HOOKS[c.hookAtt]; c.hookCd = H.cd; c.hookAnim = .3; const fx = Math.cos(c.h), fz = Math.sin(c.h);
  if (c.hookAtt === 'laser') { AU.sfx('laser'); let best = null, bd = H.r; const test = (o, x, z) => { const dx = x - c.x, dz = z - c.z, a = dx * fx + dz * fz, b = Math.abs(-dx * fz + dz * fx); if (a > 0 && a < bd && b < 2.6) { bd = a; best = o; } };
    CB.G.cars.forEach(o => { if (o !== c && !o.out && !(o.dead > 0)) test(o, o.x, o.z); }); CB.aliens.forEach(a => !a.dead && test(a, a.x, a.z)); CB.crates.forEach(cr => !cr.broken && test(cr, cr.x, cr.z));
    const len = best ? bd : H.r, beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, len, 6), new THREE.MeshBasicMaterial({ color: '#ff2a4a', transparent: true, opacity: .9, blending: THREE.AdditiveBlending })); beam.rotation.z = Math.PI / 2; beam.rotation.y = -c.h; beam.position.set(c.x + fx * len / 2, (c.jy || 0) + 2.2, c.z + fz * len / 2); W.scene.add(beam); CB.beams = CB.beams || []; CB.beams.push({ m: beam, t: .25 });
    if (best) { if (best.alien) hitAlien(best, 30, c); else if (best.obj) { if (CB.rule === 'camaleao') phHit(best, c); else damage(best, 24, c, [c.x + fx * bd, c.z + fz * bd]); } else breakCrate(best, c); sparks(c.x + fx * bd, 2, c.z + fz * bd, 12); } return; }
  AU.sfx(c.hookAtt === 'soco' ? 'punch' : 'sword');
  const hitT = (o, x, z, cb) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), dot = (dx * fx + dz * fz) / (d || 1); if (d < H.r && dot > (c.hookAtt === 'espada' ? .1 : .55)) cb(dx / (d || 1), dz / (d || 1)); };
  CB.G.cars.forEach(o => { if (o === c || o.out || o.dead > 0) return; hitT(o, o.x, o.z, (nx, nz) => { if (CB.rule === 'camaleao') { phHit(o, c); return; } const dm = damage(o, c.hookAtt === 'soco' ? 18 : 24, c, [o.x - nx * 2, o.z - nz * 2]); if (dm || o.shield > 0) { o.x += nx * 4; o.z += nz * 4; o.v *= .4; if (c.hookAtt === 'soco' && !o.flip && Math.random() < .35) { o.flip = 0; o.flipDir = 1; } } sparks(o.x, 2, o.z, 12); }); });
  CB.aliens.forEach(a => !a.dead && hitT(a, a.x, a.z, () => hitAlien(a, 40, c))); CB.crates.forEach(cr => !cr.broken && hitT(cr, cr.x, cr.z, () => breakCrate(cr, c)));
}
/* ---------- aliens: vários, quem destruir mais ganha ---------- */
let alienGeo;
// alien monstro: lata enferrujada com tentáculos e uma boca de dentes que solta a mandíbula de dentro (como no filme)
let canTex;
function alienMesh() {
  if (!canTex) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#6d7a5a'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + Math.random() * 80 | 0},${50 + Math.random() * 30 | 0},20,${Math.random() * .35})`; g.fillRect(Math.random() * 256, Math.random() * 128, 2 + Math.random() * 8, 2 + Math.random() * 6); }
    g.fillStyle = '#c9b25a'; g.fillRect(0, 44, 256, 40); g.fillStyle = '#3a2a1a'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('☣ XENO ☣', 128, 74); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, i * 22 + 6); g.lineTo(256, i * 22 + 6); g.stroke(); }
    canTex = new THREE.CanvasTexture(c); canTex.colorSpace = THREE.SRGBColorSpace; canTex.wrapS = THREE.RepeatWrapping; }
  const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ map: canTex, metalness: .7, roughness: .45 }), slime = new THREE.MeshStandardMaterial({ color: '#2b3a24', roughness: .25, metalness: .2, emissive: '#0e1a08' }), gum = new THREE.MeshStandardMaterial({ color: '#7a1626', roughness: .35, emissive: '#2a0008' }), tooth = new THREE.MeshStandardMaterial({ color: '#e8e2c8', roughness: .3 });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 3.6, 18, 1, true), metal); can.position.y = 2.6; g.add(can);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.95, .18, 8, 24), new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 1, roughness: .3 })); rim.rotation.x = Math.PI / 2; rim.position.y = 4.4; g.add(rim);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(2.1, 18), metal); bot.rotation.x = Math.PI / 2; bot.position.y = .8; g.add(bot);
  // boca: gengiva vermelha, anel de dentes e a mandíbula de dentro que sai
  const mouth = new THREE.Group(); mouth.position.y = 4.3; g.add(mouth); const gm = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, .4, 18), gum); mouth.add(gm);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, t = new THREE.Mesh(new THREE.ConeGeometry(.16, .7, 6), tooth); t.position.set(Math.cos(a) * 1.5, .45, Math.sin(a) * 1.5); t.rotation.z = Math.cos(a) * .5; t.rotation.x = -Math.sin(a) * .5; mouth.add(t); }
  const inner = new THREE.Group(); const neck = new THREE.Mesh(new THREE.CylinderGeometry(.42, .55, 1.6, 10), slime); neck.position.y = .8; inner.add(neck); const jaw = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), slime); jaw.scale.set(1, .8, 1); jaw.position.y = 1.7; inner.add(jaw);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, t = new THREE.Mesh(new THREE.ConeGeometry(.08, .35, 5), tooth); t.position.set(Math.cos(a) * .32, 2.05, Math.sin(a) * .32); inner.add(t); }
  inner.position.y = -1.2; mouth.add(inner);
  // olhos brilhando dentro da lata
  [-1, 1].forEach(k => { const e = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffef5a', emissive: '#ffcc00', emissiveIntensity: 2.2 })); e.position.set(1.55, 3.6, k * .7); g.add(e); });
  // tentáculos (segmentos que ondulam)
  const tents = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, root = new THREE.Group(); root.position.set(Math.cos(a) * 1.7, 1.1 + (i % 2) * 1.4, Math.sin(a) * 1.7); root.rotation.y = -a; g.add(root); let par = root; const segs = [];
    for (let k = 0; k < 5; k++) { const sg = new THREE.Group(); sg.position.x = k ? .75 : 0; const r0 = .32 - k * .05, m = new THREE.Mesh(new THREE.CylinderGeometry(r0 * .8, r0, .8, 7), slime); m.rotation.z = -Math.PI / 2; m.position.x = .4; sg.add(m); par.add(sg); par = sg; segs.push(sg); }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.14, 6, 5), gum); tip.position.x = .85; par.add(tip); tents.push(segs); }
  g.userData = { mouth, inner, tents }; g.scale.setScalar(.95); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function spawnAlien() { const A = CB.arena; if (!A) return; const side = Math.floor(Math.random() * 4), x = side < 2 ? rnd(-A.AX, A.AX) * .9 : (side === 2 ? -1 : 1) * A.AX * .9, z = side >= 2 ? rnd(-A.AZ, A.AZ) * .9 : (side === 0 ? -1 : 1) * A.AZ * .9;
  const m = alienMesh(); m.position.set(x, 0, z); W.scene.add(m); CB.aliens.push({ m, x, z, hp: 20, alien: true, ph: Math.random() * 6, sp: rnd(16, 26), dead: false }); glitter(x, 3, z, .4, 1, .4, 14); }
function hitAlien(a, dmg, by) { if (a.dead) return; a.hp -= dmg; sparks(a.x, 2, a.z, 6); if (a.hp > 0) return; a.dead = true; a.m.parent && a.m.parent.remove(a.m); glitter(a.x, 2, a.z, .4, 1, .3, 26); AU.sfx('alien');
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.TetrahedronGeometry(rnd(.4, .8)), new THREE.MeshStandardMaterial({ color: '#59e05a' })); s.position.set(a.x, 2, a.z); W.scene.add(s); CB.debris.push({ m: s, v: new THREE.Vector3(rnd(-14, 14), rnd(10, 20), rnd(-14, 14)), w: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)), life: 2 }); }
  if (by && by.obj) { by.pts = (by.pts || 0) + 1; by.kills = (by.kills || 0) + 1; by.coins = (by.coins || 0) + 3; if (by.me) { const n = by.pts; if (n % 5 === 0) { announce(`${n} ALIENS!`, n % 10 === 0 ? 'Rampage!' : 'Killing spree!'); cheer(.8); } } } }
function stepAliens(dt, cars) { const G = CB.G; CB.alT = (CB.alT || 0) - dt; const alive = CB.aliens.filter(a => !a.dead).length, cap = Math.min(26, 10 + Math.floor(G.raceT / 8));
  if (CB.alT <= 0 && alive < cap) { spawnAlien(); CB.alT = 1.1; }
  for (const a of CB.aliens) { if (a.dead) continue; let t = null, bd = 1e9; for (const c of cars) { if (c.out || c.dead > 0 || hidden(c)) continue; const d = Math.hypot(c.x - a.x, c.z - a.z); if (d < bd) { bd = d; t = c; } }
    if (t) { const h = Math.atan2(t.z - a.z, t.x - a.x); a.x += Math.cos(h) * a.sp * dt; a.z += Math.sin(h) * a.sp * dt; a.m.rotation.y = -h;
      if (bd < 3.8) { if (Math.abs(t.v) > 28) { hitAlien(a, 99, t); t.v *= .85; } else { damage(t, 9, null, [a.x, a.z]); a.x -= Math.cos(h) * 6; a.z -= Math.sin(h) * 6; } } }
    a.m.position.set(a.x, Math.abs(Math.sin(G.t * 5 + a.ph)) * .9, a.z); const U = a.m.userData; if (U.tents) { U.tents.forEach((segs, i) => segs.forEach((sg, k) => { sg.rotation.z = Math.sin(G.t * 5 + a.ph + i * 1.3 + k * .7) * .45 - .15; sg.rotation.y = Math.cos(G.t * 3 + i + k) * .25; }));
      const near = t && bd < 14, open = near ? (Math.sin(G.t * 9 + a.ph) > .3 ? 1 : 0) : 0; U.inner.position.y += ((open ? .9 : -1.2) - U.inner.position.y) * Math.min(1, dt * 12); U.mouth.rotation.y += dt * .5; } }
  CB.aliens = CB.aliens.filter(a => !a.dead || false); }
/* ---------- caça ao camaleão: um vira objeto, assobia de tempos em tempos; os outros atiram para achar ---------- */
function phStart(r) { const G = CB.G, cars = G.cars.filter(c => !c.net), A = CB.arena; const hider = cars[r % cars.length]; CB.ph = { round: r, hider, t: CB.phDur, wt: 4, hits: 0, rounds: cars.length };
  cars.forEach((c, i) => { c.phHits = 0; if (c.disg) disguise(c, false); c.obj.visible = true; c.bag = []; c.item = null; if (c !== hider) giveItem(c, 'tiro'); const sp = A.spawns[i % 4]; Object.assign(c, { x: sp[0], z: sp[1], h: Math.atan2(-sp[1], -sp[0]), v: 0 }); });
  const o = CB.objs.length ? CB.objs[Math.floor(Math.random() * CB.objs.length)] : null, kind = o ? o.kind : PROPS[0];
  if (o) { const a = rnd(0, 6.3); hider.x = o.x + Math.cos(a) * (o.r + 7); hider.z = o.z + Math.sin(a) * (o.r + 7); } disguise(hider, true, kind);
  CB.phHideT = 0; announce(hider.me ? 'VOCÊ É O CAMALEÃO 🦎' : `CAMALEÃO: ${hider.name}`, null, '#7ff0a0');
  CB.toast(hider.me ? 'Você virou um objeto! Fique parado perto dos outros objetos. Você assobia a cada 9 s.' : 'Ache o camaleão: ele virou um objeto. Escute o assobio e atire (🎯) nos objetos suspeitos!', 3600); }
function phHit(c, by) { const P2 = CB.ph; if (!P2 || c !== P2.hider || !by || by === c) return; P2.hits++; sparks(c.x, 2, c.z, 14); if (c.disgM) { c.disgM.position.y = 1.5; } AU.sfx('crunch', .6);
  if (P2.hits >= 3) { by.pts = (by.pts || 0) + 25; by.kills = (by.kills || 0) + 1; announce(`${by.name} ACHOU O CAMALEÃO!`, 'Gotcha!'); cheer(1); phEnd(); } else if (by.me) CB.toast(`Acertou! (${P2.hits}/3)`, 900); }
function phEnd() { const P2 = CB.ph; if (!P2) return; P2.hider.pts = (P2.hider.pts || 0) + Math.round(CB.phDur - Math.max(0, P2.t)); disguise(P2.hider, false); P2.hider.obj.visible = true; const nx = P2.round + 1; if (nx >= P2.rounds) { CB.ph = null; CB.done = true; return; } CB.ph = null; setTimeout(() => CB.on && phStart(nx), 1800); }
function stepPH(dt, cars) { const P2 = CB.ph; if (!P2) return; const hd = P2.hider; P2.t -= dt; P2.wt -= dt;
  if (P2.wt <= 0) { P2.wt = 9; AU.sfx('whistle'); const ring = new THREE.Mesh(new THREE.TorusGeometry(2, .3, 8, 30), new THREE.MeshBasicMaterial({ color: '#7ff0a0', transparent: true, opacity: .9 })); ring.rotation.x = Math.PI / 2; ring.position.set(hd.x, 1, hd.z); W.scene.add(ring); CB.rings = CB.rings || []; CB.rings.push({ m: ring, t: 1.4 }); CB.phLast = [hd.x + rnd(-14, 14), hd.z + rnd(-14, 14)]; if (!hd.me) CB.toast('🎵 Assobio! O camaleão está por ali…', 1300); }
  if (P2.t <= 0) { hd.pts = (hd.pts || 0) + 10; announce(`${hd.name} SOBREVIVEU!`, 'Survived!', '#7ff0a0'); cheer(.8); phEnd(); return; }
  // robôs caçadores: vão até o último assobio e atiram nos objetos perto
  for (const c of cars) { if (c === hd || c.me) continue; const tg = CB.phLast || [0, 0]; c.botTgt = tg; c.shotT = (c.shotT || 0) - dt;
    if (c.shotT <= 0 && Math.hypot(tg[0] - c.x, tg[1] - c.z) < 45) { const near = CB.objs.concat([{ x: hd.x, z: hd.z }]).filter(o => Math.hypot(o.x - c.x, o.z - c.z) < 40); if (near.length) { const o = near[Math.floor(Math.random() * near.length)]; c.h = Math.atan2(o.z - c.z, o.x - c.x); fireBullet(c, 1, 260, .05); } c.shotT = rnd(.6, 1.4); } }
  if (!hd.me) { hd.v = 0; } }
function stepHook(dt, cars) { for (const c of cars) { if (c.hookCd > 0) c.hookCd -= dt; if (c.hookArm) { c.hookAnim = Math.max(0, (c.hookAnim || 0) - dt); const k = c.hookAnim > 0 ? Math.sin(c.hookAnim / .3 * Math.PI) : 0; c.hookArm.position.x = .3 + k * 2.2; c.hookArm.rotation.z = c.hookAtt === 'espada' ? Math.sin((c.hookAnim || 0) * 20) * .9 * (k > 0 ? 1 : 0) : 0; }
    if (!c.me && c.hookAtt && !c.out && !(c.dead > 0) && !(c.hookCd > 0)) { const t = pickTarget(c); if (t && Math.hypot(t.x - c.x, t.z - c.z) < HOOKS[c.hookAtt].r * .9) useHook(c); else if (CB.rule === 'aliens') { const a = CB.aliens.find(a => !a.dead && Math.hypot(a.x - c.x, a.z - c.z) < HOOKS[c.hookAtt].r * .8); if (a) useHook(c); } } } }
function modeSetup(opts) {
  const r = CB.rule; CB.teams = r === 'equipes'; CB.noPvP = r === 'aliens' || r === 'camaleao'; CB.aliens = []; CB.done = false; CB.ph = null; CB.firstBlood = false; CB.alT = 1.5; CB.portals = []; CB.beams = []; CB.rings = []; CB.voice = opts.voice !== false; CB.phDur = 40; bulletPool();
  if (r === 'camaleao') { CB.boxes.forEach(b => { b.m.parent && b.m.parent.remove(b.m); }); CB.boxes = []; CB.hearts.forEach(h => h.m.parent && h.m.parent.remove(h.m)); CB.hearts = []; }
}
function modeCarInit(c) {
  const i = CB.G.cars.indexOf(c); c.team = CB.teams ? (i % 2 === 0 ? 0 : 1) : null; if (c.me && CB.teams) c.team = 0;
  if (CB.teams) { if (c.teamM) c.teamM.parent && c.teamM.parent.remove(c.teamM); const ring = new THREE.Mesh(new THREE.TorusGeometry((c.dims.L || CAR_L) * .62, .22, 8, 28), new THREE.MeshBasicMaterial({ color: c.team === 0 ? '#2f8cff' : '#ff3a3a' })); ring.rotation.x = Math.PI / 2; ring.scale.y = .55; ring.position.y = .3; c.obj.add(ring); c.teamM = ring; if (c.orbG) c.orbG.children.forEach(o => o.material = new THREE.MeshStandardMaterial({ color: c.team === 0 ? '#7fb8ff' : '#ff8a8a', emissive: c.team === 0 ? '#2f8cff' : '#ff3a3a', emissiveIntensity: 1.6 })); }
  const att = c.me ? (CB.up.gancho ? CB.up.hookAtt || 'soco' : null) : (CB.rule !== 'corrida' && Math.random() < .5 ? ['soco', 'espada', 'laser'][Math.floor(Math.random() * 3)] : null);
  if (att) hookMesh(c, att); else { if (c.hookM) c.hookM.parent && c.hookM.parent.remove(c.hookM); c.hookAtt = null; c.hookM = null; }
  c.invisT = 0; c.disgT = 0; if (c.disg) disguise(c, false);
}
function modeClear() { CB.aliens.forEach(a => a.m.parent && a.m.parent.remove(a.m)); CB.aliens = []; (CB.portals || []).forEach(p => p.m.parent && p.m.parent.remove(p.m)); (CB.beams || []).forEach(p => p.m.parent && p.m.parent.remove(p.m)); (CB.rings || []).forEach(p => p.m.parent && p.m.parent.remove(p.m)); CB.portals = []; CB.beams = []; CB.rings = []; BUL.list = []; if (BUL.mesh) BUL.mesh.parent && BUL.mesh.parent.remove(BUL.mesh); if (CB.G) CB.G.cars.forEach(c => { if (c.disg) disguise(c, false); }); CB.ph = null; }
export function startModes() { if (CB.rule === 'camaleao') phStart(0); }
function stepModes(dt, cars) {
  const G = CB.G; stepCrowd(dt, G.t); stepBullets(dt, cars); stepPortals(dt); stepHook(dt, cars);
  for (const b of CB.beams || []) { b.t -= dt; b.m.material.opacity = Math.max(0, b.t * 4); if (b.t <= 0) b.m.parent && b.m.parent.remove(b.m); } CB.beams = (CB.beams || []).filter(b => b.t > 0);
  for (const r of CB.rings || []) { r.t -= dt; const k = 1.4 - r.t; r.m.scale.setScalar(1 + k * 8); r.m.material.opacity = Math.max(0, r.t / 1.4); if (r.t <= 0) r.m.parent && r.m.parent.remove(r.m); } CB.rings = (CB.rings || []).filter(r => r.t > 0);
  for (const c of cars) {
    if (c.burst && c.burst.n > 0) { c.burst.t -= dt; if (c.burst.t <= 0) { fireBullet(c, 6, 240, .07); c.burst.n--; c.burst.t = .07; } }
    if (c.invisT > 0) { c.invisT -= dt; if (Math.random() < dt * 10) glitter(c.x, 1.5, c.z, .6, .8, 1, 1); }
    if (c.disgT > 0) { c.disgT -= dt; if (c.disgT <= 0 && (!CB.ph || CB.ph.hider !== c)) disguise(c, false); }
    if (c.invisT > 0 && !c.me && !c.disgM) c.obj.visible = false; else if (c.invisT > 0 && c.me) c.obj.visible = Math.floor(G.t * 6) % 3 !== 0;
    if (c.disgM) { c.disgM.position.x = c.x; c.disgM.position.z = c.z; c.disgM.position.y = Math.max(0, c.disgM.position.y - dt * 6) + (c.jy || 0) * 0; c.disgM.rotation.y = -c.h; c.obj.visible = false; }
  }
  if (CB.rule === 'aliens') stepAliens(dt, cars);
  if (CB.rule === 'camaleao') stepPH(dt, cars);
}

/* ---------- mochila: junta vários itens e escolhe qual usar ---------- */
CB.bagMax = 3;
export function giveItem(c, it) { c.bag = c.bag || []; if (c.bag.length >= CB.bagMax) return false; c.bag.push(it); if (c.bag.length === 1) c.sel = 0; c.item = c.bag[c.sel || 0] || null; weaponOn(c); return true; }
function dropSel(c) { c.bag = c.bag || []; const i = Math.min(c.sel || 0, c.bag.length - 1); if (i >= 0) c.bag.splice(i, 1); c.sel = Math.max(0, Math.min(c.sel || 0, c.bag.length - 1)); c.item = c.bag[c.sel] || null; }
export function selectItem(c, i) { if (!c.bag || !c.bag[i]) return; c.sel = i; c.item = c.bag[i]; weaponOn(c); }

// marcas do editor de arena (caixas ❓ e corações aparecem paradas)
export function editorMarks(t) { const C = t.custom || {}; (C.boxes || []).forEach(([x, z]) => { const m = boxMesh(); m.position.set(x, groundAt(x, z, 99) + 2.2, z); W.trackG.add(m); }); (C.hearts || []).forEach(([x, z]) => { const m = heartMesh(); m.position.set(x, groundAt(x, z, 99) + 2.4, z); W.trackG.add(m); }); (C.crates || []).forEach(([x, z]) => { const m = crateMesh(); m.position.set(x, groundAt(x, z, 99), z); W.trackG.add(m); }); }
export { PROPS };

/* ---------- batalha online: efeitos dos outros e estado dos carrinhos de fora ---------- */
// arma de quem está em outro celular: aparece aqui só como imagem (o dano quem calcula é o celular dele)
export function netFx(e, c) { if (!c || !CB.on) return; const save = c.item; c.item = null;
  if (e.fx === 'metralhadora') { for (let i = 0; i < 12; i++) setTimeout(() => CB.on && fireBullet(c, 6, 240, .07), i * 70); }
  else if (e.fx === 'missil' || e.fx === 'mina' || e.fx === 'minaT' || e.fx === 'tiro' || e.fx === 'portal') { const was = CB.net; CB.net = null; const it = e.fx; c.rollT = 0; const d = c.dead, o = c.out; c.dead = 0; c.out = false; useItem(c, it); c.dead = d; c.out = o; CB.net = was; if (it === 'portal') { CB.portals.pop(); } }
  c.item = save; }
export function netDamage(c, amt, from, at) { const prev = c.lastHit; const r = damage(c, amt, from || null, at, true); if (from) c.lastHit = from; return r; }
// estado que vem de fora: vida, bolinhas, fora do jogo, escudo, escondido, pontos
export function netApply(c, s) { if (!CB.on || s.length < 18) return; c.hp = s[11]; if (s[12] !== c.lives) { c.lives = s[12]; orbs(c); } const out = !!s[13], dead = !!s[14];
  if ((out || dead) && !c._burnt) { c._burnt = true; boom(c.x, 0, c.z, 1); burnt(c, true); } else if (!out && !dead && c._burnt) { c._burnt = false; burnt(c, false); }
  c.out = out; c.dead = dead ? .5 : 0; if (s[15] && !(c.shield > 0)) shieldOn(c, 1); c.shield = s[15] ? Math.max(c.shield, .3) : 0; c.invisT = s[16] === 1 ? 1 : 0; c.kills = s[17]; c.pts = s[18]; if (s[16] === 2 && !c.disg) disguise(c, true); else if (s[16] !== 2 && c.disg) disguise(c, false); if (c.invisT) c.obj.visible = false; }
export function netExtra(c) { return [Math.round(c.hp ?? 100), c.lives | 0, c.out ? 1 : 0, c.dead > 0 ? 1 : 0, c.shield > 0 ? 1 : 0, c.disg ? 2 : c.invisT > 0 ? 1 : 0, c.kills | 0, c.pts | 0]; }
export { killStreak as netStreak };
