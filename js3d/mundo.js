// 🌎 Mundo 3D de "Diga, Ordene, Germine!": a cidade, a estrada e as fazendas do vale, para dirigir de verdade.
// Usa o carrinho, a física de batida (amassados e faíscas), o som de motor e o asfalto do Race Maker ecaR.
// Diga, Ordene, Germine! · Race Maker ecaR — criado por Diorge Terra
import * as RG9 from './regiao.js';
import { KIT, kload, KM, KCAR, LUZ, LUZG, luzU, KS, kmesh, nightU, swayU, tinted, CASAS, casaR } from './kit.js';
import * as THREE from 'three';
import { W } from './geo.js';
import { toyCar, CAR_L, CAR_W } from './car.js';
import { carStats } from './geo.js';
import AU from './audio.js';
import * as DMG from './damage.js';
import * as DN from './geo.js';
import * as PQ from './parque.js';
import { GLTFLoader } from './loaders/GLTFLoader.js';
import * as VIS from './visual.js';
import * as AB from './aberto.js';
import * as GE from './gente.js';
import { mergeGeometries } from './loaders/BufferGeometryUtils.js';

const T = 40;                                   // um terreno da cidade = 40 unidades (o carrinho tem 7,4)
const MAXV = 82, ACC = 72, BRK = 150;            // mesmas constantes do modo Aventura do Race Maker
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
const MATS = {}; const mat = (k, o) => MATS[k] || (MATS[k] = std(o));
const GEOS = {}; const geo = (k, f) => GEOS[k] || (GEOS[k] = f());

let H = null, G = null;          // host (o jogo) e o estado do mundo
const keep = { car: null };      // posição do carro entre uma visita e outra

/* ---------------- texturas (canvas) ---------------- */
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// asfalto do Race Maker: grão, trilha dos pneus, faixas brancas nas bordas e faixa dupla amarela no meio
const asphaltTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#6d7076'; g.fillRect(0, 0, w, h); for (let k = 0; k < 6000; k++) { const v = 88 + Math.random() * 46 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.45)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.fillStyle = 'rgba(60,62,68,.22)'; [.2, .32, .68, .8].forEach(f => g.fillRect(f * w - 7, 0, 14, h));
  g.fillStyle = '#eceae0'; [.04, .96].forEach(f => g.fillRect(f * w - 3, 0, 6, h));
  g.fillStyle = '#f2c230'; [.485, .515].forEach(f => g.fillRect(f * w - 2, 0, 4, h));
}, true);
const dirtTex = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9c7a4e'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${70 + Math.random() * 40 | 0},${40 + Math.random() * 30 | 0},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, true);
const grassTex = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = ['#7fae4b', '#9aa64e', '#9aa982', '#78b44a'][SEASON] || '#7fae4b'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(70,120,40,.35)' : 'rgba(160,200,90,.3)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); } }, true);
const windowsTex = (lit = .35) => canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 22) for (let x = 8; x < w; x += 20) { g.fillStyle = Math.random() < lit ? '#ffe7a8' : '#3c4656'; g.fillRect(x, y, 12, 14); } }, true);
const zebraTex = () => canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#3b3c3f'; g.fillRect(0, 0, w, h); g.fillStyle = '#eceae0'; for (let x = 4; x < w; x += 16) g.fillRect(x, 2, 9, h - 4); });
const padTex = (txt, col = '#f2c230') => canvasTex(512, 200, (c, w, h) => { c.fillStyle = '#4e4e4e'; c.fillRect(0, 0, w, h); c.fillStyle = col; for (let x = -40; x < w; x += 40) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 20, h); c.lineTo(x + 60, 0); c.lineTo(x + 40, 0); c.fill(); } c.fillStyle = '#222'; c.fillRect(26, 26, w - 52, h - 52); c.fillStyle = '#fff'; c.font = 'bold 54px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 2); });
function labelTex(emoji, name, sub) {
  return canvasTex(512, sub ? 200 : 150, (g, w, h) => {
    g.fillStyle = 'rgba(251,243,223,.95)'; g.strokeStyle = '#3b2412'; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.stroke();
    g.font = '72px serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(emoji, 26, 76);
    g.fillStyle = '#2e1d10'; g.font = '800 46px Arial'; let nm = name; while (g.measureText(nm).width > w - 140 && nm.length > 4) nm = nm.slice(0, -2) + '…'; g.fillText(nm, 118, 78);
    if (sub) { g.font = '700 34px Arial'; g.fillStyle = '#7a4e2a'; g.fillText(sub, 30, 150); }
  });
}
function label(parent, x, y, z, emoji, name, sub, s = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(emoji, name, sub), depthWrite: false }));
  sp.scale.set(30 * s, (sub ? 11.7 : 8.8) * s, 1); sp.position.set(x, y, z); sp.renderOrder = 5; parent.add(sp); return sp;
}

/* ---------------- peças básicas ---------------- */
function box(parent, w, h, d, color, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || mat('c' + color + (o.rough || ''), { color, roughness: o.rough || .8 }));
  m.position.set(x, y + h / 2, z); m.castShadow = o.shadow !== false; m.receiveShadow = true; if (o.ry) m.rotation.y = o.ry; parent.add(m); return m;
}
function gable(parent, w, h, d, color, x, y, z, ry = 0) { // telhado de duas águas (prisma)
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 1, 0); s.lineTo(0, h); s.lineTo(w / 2 + 1, 0); s.lineTo(-w / 2 - 1, 0);
  const gm = new THREE.ExtrudeGeometry(s, { depth: d + 2, bevelEnabled: false }); gm.translate(0, 0, -(d + 2) / 2);
  const m = new THREE.Mesh(gm, mat('r' + color, { color, roughness: .7, flatShading: true })); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; parent.add(m); return m;
}
function hip(parent, w, h, d, color, x, y, z) { const m = new THREE.Mesh(geo('hip', () => new THREE.ConeGeometry(.72, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0)), mat('r' + color, { color, roughness: .7, flatShading: true })); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
function tree(parent, x, z, s = 1, col) {
  if (!col || KIT.arv0) { if (G.ftrees && parent === G.root) G.ftrees.push({ x, z, h: 0, s, city: 1 }); return treeV(parent, x, z, s); }
  const t = new THREE.Mesh(geo('trunk', () => new THREE.CylinderGeometry(.6, .9, 9, 6).translate(0, 4.5, 0)), mat('trunk', { color: '#6b4a2e' })); t.position.set(x, 0, z); t.scale.setScalar(s); t.castShadow = true; parent.add(t);
  const c = new THREE.Mesh(geo('crown', () => new THREE.IcosahedronGeometry(1, 1)), mat('crown' + (col || ''), { color: col || '#4b8a35', flatShading: true })); c.position.set(x, 9 * s, z); c.scale.setScalar(4.2 * s); c.castShadow = true; parent.add(c);
  G.circ.push({ x, z, r: 1.3 * s }); if (G.ftrees) G.ftrees.push({ x, z, h: 0, s, city: 1 });
}
function lamp(parent, x, z, ry) {
  ipKind('lamp', () => [[new THREE.CylinderGeometry(.35, .5, 15, 6).translate(0, 7.5, 0), mat('lamp', { color: '#5a5f66', metalness: .5, roughness: .4 })], [new THREE.BoxGeometry(5, .4, .4).translate(2.5, 15, 0), mat('lamp')], [new THREE.BoxGeometry(1.8, .5, 1.1).translate(4.8, 14.7, 0), mat('lampH', { color: '#fff7d6', emissive: '#ffd88a', emissiveIntensity: .25 })]], 900);
  ipAdd('lamp', x, z, ry, { r: 1, tip: 1, heavy: 1 });
  if (G.lamps) G.lamps.push({ x, z, city: G.D && x > -10 && x < G.D.CN * T + 10 && z > -10 && z < G.D.rows * T + 10 });
}
/* objetos instanciados que caem ou voam quando o carro bate (postes, bancos de praça, hidrantes) */
const IP = { kinds: {} }, _ipM = new THREE.Matrix4(), _ipQ = new THREE.Quaternion(), _ipQ2 = new THREE.Quaternion(), _ipV = new THREE.Vector3(), _ipS = new THREE.Vector3(1, 1, 1), _ipA = new THREE.Vector3(), _ipY = new THREE.Vector3(0, 1, 0);
function ipKind(k, parts, max) { if (IP.kinds[k]) return IP.kinds[k]; const K = { ms: parts().map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, max); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; G.root.add(im); return im; }), n: 0, max }; return IP.kinds[k] = K; }
function ipSet(e) { const K = IP.kinds[e.k]; _ipQ.setFromAxisAngle(_ipY, e.ry || 0);
  if (e.ang) { _ipA.set(e.ax, 0, e.az).normalize(); _ipQ2.setFromAxisAngle(_ipA, e.ang); _ipQ.premultiply(_ipQ2); }
  if (e.rx || e.rz) { _ipQ2.setFromEuler(new THREE.Euler(e.rx || 0, 0, e.rz || 0)); _ipQ.premultiply(_ipQ2); }
  _ipM.compose(_ipV.set(e.x, e.y || 0, e.z), _ipQ, _ipS); K.ms.forEach(im => { im.setMatrixAt(e.i, _ipM); im.instanceMatrix.needsUpdate = true; }); }
function ipAdd(k, x, z, ry, o = {}) { const K = IP.kinds[k]; if (!K || K.n >= K.max) return null; const e = Object.assign({ k, i: K.n++, ip: 1, x, z, x0: x, z0: z, ry, ry0: ry, y: 0, vx: 0, vy: 0, vz: 0, fly: 0, r: 1.2 }, o); K.ms.forEach(im => im.count = K.n); ipSet(e); G.props.push(e); return e; }
function bench(x, z, ry) {
  ipKind('bench', () => { const w = mat('benchW', { color: '#a8743f' }), f = mat('benchF', { color: '#3b3f45', metalness: .4, roughness: .5 });
    const seat = mergeGeometries([new THREE.BoxGeometry(5.2, .3, 1.5).translate(0, 1.5, 0), new THREE.BoxGeometry(5.2, 1.1, .25).translate(0, 2.4, -.7)]);
    const legs = mergeGeometries([new THREE.BoxGeometry(.3, 1.5, 1.4).translate(-2.2, .75, 0), new THREE.BoxGeometry(.3, 1.5, 1.4).translate(2.2, .75, 0), new THREE.BoxGeometry(.3, 2.6, .25).translate(-2.2, 1.3, -.7), new THREE.BoxGeometry(.3, 2.6, .25).translate(2.2, 1.3, -.7)]);
    return [[seat, w], [legs, f]]; }, 700);
  return ipAdd('bench', x, z, ry, { r: 1.8 });
}
function hydrant(x, z) {
  ipKind('hyd', () => [[mergeGeometries([new THREE.CylinderGeometry(.45, .55, 1.8, 8).translate(0, .9, 0), new THREE.SphereGeometry(.48, 8, 5).translate(0, 1.8, 0), new THREE.CylinderGeometry(.18, .18, 1.4, 6).rotateZ(Math.PI / 2).translate(0, 1.2, 0)]), mat('hyd', { color: '#d9402b', roughness: .5 })]], 500);
  return ipAdd('hyd', x, z, 0, { r: 1 });
}

// pessoa presa a um objeto (moto, jet, brinquedo): segue o pai, com o corpo inteiro
function person(parent, col, pose, o = {}) { const g = new THREE.Group(); g.userData.noMerge = true; parent.add(g); if (!GE.cheio()) { const a = GE.cria(col, Object.assign({ corpo: Math.random() < .5 ? 'homem' : 'mulher' }, o)); a.par = g; a.pose = pose || null; g.userData.gente = a; } return g; }
function cow(parent, x, z, ry) { const g = new THREE.Group(); box(g, 5, 2.6, 2.4, '#f4f1ea', 0, 1.6, 0); box(g, 2, 1.2, 2.5, '#2b2b2b', .6, 3, 0, { shadow: false }); box(g, 1.6, 1.6, 1.6, '#f4f1ea', 3, 2.6, 0); [[-1.8, -.8], [-1.8, .8], [1.8, -.8], [1.8, .8]].forEach(([a, b]) => box(g, .5, 1.6, .5, '#2b2b2b', a, 0, b)); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); G.circ.push({ x, z, r: 2.6 }); return g; }
function chicken(parent, x, z) { const g = new THREE.Group(); box(g, 1.2, 1, 1, '#ffffff', 0, .5, 0); box(g, .5, .6, .5, '#ffffff', .6, 1.2, 0); box(g, .3, .3, .2, '#d9402b', .7, 1.8, 0); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; parent.add(g); G.chickens.push({ o: g, x, z, ph: Math.random() * 6 }); }

/* ---------------- estradas ---------------- */
// fita de asfalto seguindo pontos (estrada da roça, ponte)
function ribbon(parent, pts, width, material, y = .06, uvLen = T) {
  if (G && G.ribs && pts.length > 1) G.ribs.push({ pts, w: width });
  const pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    pos.push(pts[i][0] + nx * width / 2, y, pts[i][1] + nz * width / 2, pts[i][0] - nx * width / 2, y, pts[i][1] - nz * width / 2); uv.push(0, acc / uvLen, 1, acc / uvLen);
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; parent.add(m); return m;
}
function straight(parent, x0, z0, x1, z1, material, y = .06) { return ribbon(parent, [[x0, z0], [x1, z1]], T, material, y); }

/* ---------------- montagem do mundo ---------------- */
function lotCenter(l) { return [l.x * T + T / 2, l.y * T + T / 2]; }
function roadSideOf(l, D) { // de que lado do terreno passa uma rua (porta e faixa de parar viradas para ela)
  const R = (x, y) => D.roadX.includes(x) || (D.roadY.includes(y) && x >= 0 && x < D.CN);
  if (R(l.x, l.y + 1)) return [0, 1]; if (R(l.x, l.y - 1)) return [0, -1]; if (R(l.x + 1, l.y)) return [1, 0]; if (R(l.x - 1, l.y)) return [-1, 0]; return [0, 1];
}
const ABX = () => ({ DNl: (a, b, c, d) => DN.light(a, b, c, d), CXo: t => AB.cxOlha(t), agNada: (c, dt, I, S) => AB.agNada(c, dt, I, S), agSaiu: () => AB.agSaiu(), agY: (x, z) => AB.agY(x, z), agDesce: () => AB.agDesce(1), agCai: () => AB.agCai(), ppBuz: () => AB.ppBuz(), pessoa: person, glb, restoreVehicle, tod9: () => DN.tod(), K, servico: k => truckModel(k), frota: (k, c) => frotaModel(k, c), FR9, modeloServ: k => modeloServ(k), abreGps: () => gpsOpen(), achaB: (n, v) => acha(normB(n), normB(v)), listaG: i => G.gpsList && G.gpsList[i], trabPar: () => { const m = H.M && H.M(), j = m && m.jobPar; if (!j || G.mis) return null; const J = H.jobs()[j.k], pad = G.pads.find(p => p.job === j.k && (p.key || '') === j.key) || G.pads.find(p => p.job === j.k); return J && pad ? { k: j.k, pad, e: J.e, n: J.n } : null; }, trabVolta: () => { const m = H.M && H.M(), j = m && m.jobPar; if (!j) return; const pad = G.pads.find(p => p.job === j.k && (p.key || '') === j.key) || G.pads.find(p => p.job === j.k); if (!pad) return; if (Math.hypot(pad.x - G.car.x, pad.z - G.car.z) < 60 && G.car.mode !== 'foot') startMission(j.k, pad); else { gpsGo({ x: pad.x, z: pad.z, n: pad.name || 'Trabalho', e: '💼' }); toast('💼 Siga a rota até o local do trabalho e comece de novo.', 2800); } }, railAt: s => railAt(s), DMG, KS, batProps, arvG: () => [GEOS.frT, GEOS.frC, GEOS.frP], lamp: (p, x, z, r) => lamp(p, x, z, r), tod: () => DN.tod(), viaja: () => AB.CD.viajando(), render: () => desenhaTudo(), alvos: () => gpsTargets(), rota: (x0, z0, x1, z1, so) => rotaP(x0, z0, x1, z1, so), moto: (c, t) => motoModel(c, t), arriveAt: (x, z, t) => arriveAt(x, z, t), abreMapa: () => { gpsOpen(); }, andares: (p, n, c) => { kfloors(p, n, (G.D && G.D.era) || 0, 0, 0, c); }, carroT, naRua, aVista, dados: () => G.D || H.data(), ponteH, arco, vadeia: AB.vadeia, levaMercado: (c, o, p) => AB.MO.mercado(c, o, p), LE: AB.LE, VO: AB.VO, mochila: (i, c) => AB.MO.ganha(i, 1, c), gente: () => CRW.a, conserta: () => { try { DMG.reset(G.car); } catch (e) { } }, balao: c => c ? carBalloon(c) : carBalloonOff(), get G() { return G; }, get H() { return H; }, W, AU, keep, KTR, OCEAN, box, gable, hip, label, sign, solid, ribbon, straight, std, mat, padTex, canvasTex, walker, carroDe: (k, c) => (Object.prototype.hasOwnProperty.call(KIND, k) ? KIND[k] : KIND.carro).m(c), mdl, mulb, blocked, near, inWater, roadAt, buildGraph, nearestNode, gpsGo, gpsOff, teleport, footOn, footOff, swapVehicle, endRide, arriveAt, panel, toast, emit, drawBigMap, hx, crash, terrainH: (x, z) => terrainH(x, z), ter: () => TER.g ? [TER.X0, TER.Z0, TER.X1, TER.Z1] : null, GE, corPes: (a, cam, cal) => { if (!a.L) return; const L = a.L, k = H.look(); if (cam) { L.cam = cam; L.est = 0; delete k.cam; } if (cal) { L.cal = cal; delete k.cal; } GE.veste(a); return; const P = CRW.P; if (!P || a.i == null) return; const set = (m, k, c) => { m.setColorAt(k, _cc.set(c)); m.instanceColor.needsUpdate = true; }; const c1 = cam || (G.D.me.col || '#d9402b'); set(P.torso, a.i, c1); for (const s of [0, 1]) { set(P.uarm, a.i * 2 + s, c1); if (cal) { set(P.uleg, a.i * 2 + s, cal); set(P.lleg, a.i * 2 + s, cal); } } }, camera: () => W.cam, remede: () => { const c = G.car, n = makeCar(G.D); G.root.remove(n.obj); if (c.mode === 'foot' && G.parked) G.parked.st = n.st; else c.st = n.st; const f = c.fuel; c.tankL = n.tankL; c.autU = n.autU; c.fuel = f; } });
function build(D) { CASAS.length = 0;
  const root = new THREE.Group(); G.root = root; W.scene.add(root);
  crowdInit(root);
  G.farmAn = []; G.farmFish = []; G.ftrees = []; G.fauna = []; G.flatZones = []; G.vilaDoors = {}; G.mg = null; G.inside = null; G.targets = null; G.dancers = null; G.inPpl = []; G.zooPpl = []; G.zooAn = []; G.lzLots = {}; G.faunaT = 0; G.trainRide = null; G.busRide = null; G.taxi = null; G.camOv = null; TER.ok = false;
  G.ribs = []; G.signs = []; G.merged = 0; G.mT0 = 0; IP.kinds = {}; G.aabb = []; G.circ = []; G.pads = []; G.props = []; G.anim = []; G.chickens = []; G.roadsAx = []; G.lines = []; G.viasG = []; G.graph = null; G.gsig = null; G.lamps = []; G.water = []; G.bins = []; G.blds = []; G.tiles = new Map();
  const asp = std({ map: asphaltTex(), roughness: .8 }); asp.map.repeat.set(1, 1);
  const aspH = std({ map: asphaltTex(), roughness: .8 });
  const plain = mat('plainAsp', { color: '#6d7076', roughness: .85 });
  const W0 = D.CN * T, H0 = D.rows * T;
  // chão: grama em volta, mar a leste, a outra margem
  const gt = grassTex(); gt.repeat.set(60, 60);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ map: gt, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(-1200, -.05, H0 / 2); ground.receiveShadow = true; ground.userData.noMerge = 1; G.chaoG = ground; root.add(ground);
  const seaX0 = W0 + 8, seaX1 = W0 + 150;
  const seaZ1 = H0 + 80, seaL = seaZ1 + 2000; const sea = new THREE.Mesh(new THREE.PlaneGeometry(seaX1 - seaX0, seaL), std({ color: '#4fa3d8', roughness: .15, metalness: .2, transparent: true, opacity: .92 })); sea.rotation.x = -Math.PI / 2; sea.position.set((seaX0 + seaX1) / 2, .12, seaZ1 - seaL / 2); root.add(sea); G.sea = sea;
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(10, seaL), mat('sand', { color: '#e8d6a6' })); sand.rotation.x = -Math.PI / 2; sand.position.set(W0 + 4, .03, seaZ1 - seaL / 2);
  const sand2 = new THREE.Mesh(new THREE.PlaneGeometry(seaX1 - seaX0 + 10, 12), mat('sand')); sand2.rotation.x = -Math.PI / 2; sand2.position.set((seaX0 + seaX1) / 2, .04, seaZ1 + 5); root.add(sand2); root.add(sand);
  G.water.push({ x0: seaX0, x1: seaX1, z0: -2000, z1: seaZ1 });
  // calçada/base da cidade
  const base = new THREE.Mesh(new THREE.BoxGeometry(W0, .3, H0), mat('walk', { color: '#c9c4b6' })); base.position.set(W0 / 2, .0, H0 / 2); base.receiveShadow = true; root.add(base);
  // ruas: verticais e horizontais (com faixa de pedestre nos cruzamentos)
    D.roadX.forEach(cx => { straight(root, cx * T + T / 2, 0, cx * T + T / 2, H0, asp, .17); G.roadsAx.push({ v: true, c: cx * T + T / 2, a: 0, b: H0 }); });
  D.roadY.forEach(cy => { if (D.newRoad && cy === D.newRoad.y && D.newRoad.open === false) return; straight(root, 0, cy * T + T / 2, W0, cy * T + T / 2, aspH, .19); G.roadsAx.push({ v: false, c: cy * T + T / 2, a: 0, b: W0 }); });
  const zm = std({ map: zebraTex() });
  D.roadX.forEach(cx => D.roadY.forEach(cy => { if (D.newRoad && cy === D.newRoad.y && D.newRoad.open === false) return; const x = cx * T + T / 2, z = cy * T + T / 2; const p = new THREE.Mesh(new THREE.PlaneGeometry(T, T), plain); p.rotation.x = -Math.PI / 2; p.position.set(x, .22, z); p.receiveShadow = true; root.add(p);
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([a, b]) => { const zb = new THREE.Mesh(geo('zeb', () => new THREE.PlaneGeometry(T * .8, 5)), zm); zb.rotation.set(-Math.PI / 2, 0, a ? Math.PI / 2 : 0); zb.position.set(x + a * (T / 2 + 3), .2, z + b * (T / 2 + 3)); root.add(zb); }); }));
  // rua nova em obra: terra batida e cones (dá para passar, mas os cones voam)
  if (D.newRoad && D.newRoad.open === false) { const dm = std({ map: dirtTex() }); const z = D.newRoad.y * T + T / 2; straight(root, 0, z, W0, z, dm, .18); G.roadsAx.push({ v: false, c: z, a: 0, b: W0, dirt: true }); for (let x = 10; x < W0; x += 26) cone(root, x, z + (x % 52 ? -8 : 8)); }
  // estrada da roça: sai da cidade pela rua da linha 6 e vai até as fazendas do vale
  const zR = D.farmRow * T + T / 2; G.zR = zR; const hw = [];
  for (let x = 0; x >= -2600; x -= 20) { const k = clamp((-x - 120) / 300, 0, 1); hw.push([x, zR + Math.sin((x + 120) / 260) * 70 * k]); }
  const am = std({ map: asphaltTex(), roughness: .8 }); ribbon(root, hw, T, am, .08); G.hw = hw;
  for (let i = 4; i < hw.length; i += 6) { const [x, z] = hw[i]; lamp(root, x, z - T / 2 - 5, Math.PI / 2); }
  sign(root, -60, zR - T / 2 - 10, '🏡 Fazendas do vale ←', '#1f6b3a');
  sign(root, -40, zR + T / 2 + 10, '🏙️ Cidade →', '#2a6fd1');
  // cidade: cada terreno
  for (const l of D.lots) buildLot(root, l, D);
  // postes nas esquinas e lixeiras (que voam se baterem)
  D.roadX.forEach(cx => D.roadY.forEach(cy => { const x = cx * T + T / 2, z = cy * T + T / 2; if ((cx + cy) % 2) lamp(root, x + T / 2 + 2.5, z + T / 2 + 2.5, Math.PI / 4); else bin(root, x - T / 2 - 3, z + T / 2 + 3); if ((cx * 3 + cy) % 3 === 0) bench(x - T / 2 - 4, z - T / 2 - 9, Math.PI / 2); if ((cx + cy * 2) % 4 === 1) hydrant(x + T / 2 + 3, z - T / 2 - 3); }));
  // ponte para a outra margem, aeroporto, trilhos
  bridge(root, D); airport(root, D); rails(root, D); semaforos(root, D); streetSigns(root, D);
  // fazendas ao longo da estrada da roça
  D.farms.forEach((f, i) => farm(root, f, i));
  aterro(root, D); raceStart(root, D); playerRoads(root, D); fxInit(root);
  regiao(root, D);
  try { grassDetail(root, D); } catch (e) { console.warn(e); }
  // pessoas na calçada
  G.ppl = []; const cols = ['#d9402b', '#4a7fc1', '#e0a020', '#8a5bb0', '#2f8f6f', '#c7782a'];
  for (let i = 0; i < Math.min(80, 44 + Math.floor(D.pop / 12)); i++) { const LX = G.roadsAx.filter(q => !q.dirt && !q.nowalk && !q.far), ax = LX[Math.floor(Math.random() * LX.length)]; if (!ax) break; const o = walker(root, cols[i % cols.length]); G.ppl.push({ o, ax, p: ax.a + Math.random() * (ax.b - ax.a), d: Math.random() < .5 ? 1 : -1, side: Math.random() < .5 ? -1 : 1, v: 3 + Math.random() * 3, hop: 0 }); }
  // trânsito
  G.traf = []; const nc = Math.min(30, 14 + Math.floor(D.pop / 40)); const VC = ['#c8202a', '#2b5fb8', '#f2f2f2', '#1b1b1f', '#7a8088', '#e8781e', '#2f9a4c', '#f2c230', '#6a3fa0'];
  const axes = G.roadsAx.filter(a => !a.dirt && !a.far);
  for (let i = 0; i < nc; i++) { const ax = axes[i % axes.length], o = carroT(); root.add(o); G.traf.push({ o, ax, p: ax.a + 20 + Math.random() * (ax.b - ax.a - 40), d: Math.random() < .5 ? 1 : -1, v: 26 + Math.random() * 14, vt: 30, h: 0, bumpT: 0, spin: 0 }); }
  try { bairroTraffic(root); } catch (e) { console.warn(e); }
  try { jogosBuild(root, D); } catch (e) { console.warn('jogos', e); }
  try { AB.build(root, D, ABX()); } catch (e) { console.warn('aberto', e); }
  try { terrainInit(root, D); } catch (e) { console.warn('relevo', e); }
  for (let i = KTR.length; i--;) if (naRua(KTR[i][1], KTR[i][2], 1.5) || ponteH(KTR[i][1], KTR[i][2]) != null) KTR.splice(i, 1); G.circ = G.circ.filter(c => c.r > 3.2 || c.x < -20000 || !naRua(c.x, c.z, -1.5) || c.ab);
  try { ktreeFlush(root); } catch (e) { console.warn('arvores', e); }
  try { fixSigns(); } catch (e) { console.warn('placas', e); }
  try { eraCity(root, D); } catch (e) { console.warn('era', e); }
  try { birdsInit(root); } catch (e) { console.warn('passaros', e); }
  try { VIS.init(root, G, { MATS, W, DN, T, SEASON, terrainH, roadAt, inWater: (x, z) => inWater(x, z) || naRua(x, z, 1.6) || AB.MC.dentro(x, z) || AB.CM.dentro(x, z) }); } catch (e) { console.warn('visual', e); }
  buildGrid();
}
function sign(parent, x, z, txt, bg) { const g = new THREE.Group(); g.position.set(x, 0, z); const p = new THREE.Mesh(geo('sp', () => new THREE.CylinderGeometry(.35, .35, 9, 6).translate(0, 4.5, 0)), mat('lamp')); g.add(p); const b = new THREE.Mesh(new THREE.PlaneGeometry(22, 6), std({ map: canvasTex(512, 140, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff'; c.font = 'bold 54px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 3); }), side: THREE.DoubleSide })); b.position.y = 10; b.material.side = THREE.FrontSide; g.add(b); const b2 = new THREE.Mesh(b.geometry, b.material); b2.position.set(0, 10, -.06); b2.rotation.y = Math.PI; g.add(b2); parent.add(g); const pr = { o: g, x, z, x0: x, z0: z, r: 1.2, y: 0, vx: 0, vz: 0, vy: 0, fly: 0, tip: 1, ry: 0 }; G.props.push(pr); G.signs.push({ g, p: pr }); }
function cone(parent, x, z) { const m = new THREE.Mesh(geo('cone', () => new THREE.ConeGeometry(1.1, 3, 10).translate(0, 1.5, 0)), mat('cone', { color: '#e9874a' })); m.position.set(x, .2, z); m.castShadow = true; parent.add(m); G.props.push({ o: m, x, z, x0: x, z0: z, r: 1.3, vy: 0, vx: 0, vz: 0, y: .2, fly: 0 }); }
function bin(parent, x, z) { const m = new THREE.Mesh(geo('bin', () => new THREE.CylinderGeometry(1.2, 1, 3.2, 10).translate(0, 1.6, 0)), mat('bin', { color: '#2f8f6f' })); m.position.set(x, .2, z); m.castShadow = true; parent.add(m); const pr = { o: m, x, z, x0: x, z0: z, r: 1.4, vy: 0, vx: 0, vz: 0, y: .2, fly: 0 }; G.props.push(pr); G.bins.push(pr); }
function solid(x, z, w, d, pad = 0) { G.aabb.push({ x0: x - w / 2 - pad, x1: x + w / 2 + pad, z0: z - d / 2 - pad, z1: z + d / 2 + pad }); }
function stopPad(parent, l, D, txt, col, kind, extra) {
  const [cx, cz] = lotCenter(l), [sx, sz] = roadSideOf(l, D), px = cx + sx * (T / 2 + 9), pz = cz + sz * (T / 2 + 9);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx ? 10 : 26, sx ? 26 : 10), std({ map: padTex(txt, col) })); m.rotation.x = -Math.PI / 2; if (sx) { m.geometry = new THREE.PlaneGeometry(26, 10); m.rotation.z = sx > 0 ? Math.PI / 2 : -Math.PI / 2; } else if (sz < 0) m.rotation.z = Math.PI; m.position.set(px, .3, pz); parent.add(m);
  G.pads.push(Object.assign({ x: px, z: pz, r: 13, key: l.x + ',' + l.y, kind: kind || 'lot', name: l.name, emoji: l.emoji }, extra || {}));
}
/* ---------- cada tipo de terreno ---------- */
function buildLot(root, l, D) {
  const g = new THREE.Group(), [cx, cz] = lotCenter(l), [sx, sz] = roadSideOf(l, D), face = Math.atan2(sx, sz); g.position.set(cx, .15, cz); root.add(g);
  const lawn = new THREE.Mesh(geo('lawn', () => new THREE.BoxGeometry(T - 7, .3, T - 7)), mat('lawn' + (l.t === 'vazio' && l.o < 0 && !l.res ? 'v' : ''), { color: l.t === 'vazio' && l.o < 0 && !l.res ? '#a9cf7a' : '#86b852' })); lawn.position.y = .15; lawn.receiveShadow = true; g.add(lawn);
  const cons = l.cons, pr = cons ? clamp(l.prog, .06, 1) : 1;
  if (AB.CM.tem(l, H.P && H.P())) return;
  const inner = new THREE.Group(); inner.rotation.y = face; g.add(inner);   // "frente" do prédio virada para a rua (+z local)
  const S = (w, h, d, col, x = 0, y = 0, z = 0) => box(inner, w, h * pr, d, col, x, y * pr + .3, z);
  let fw = 0, fd = 0, hh = 0;
  const kk = pr >= 1 ? kitLot(inner, l) : null;
  if (kk) { fw = kk.w; fd = kk.d; hh = kk.h; if (l.t === 'prefeitura') { const fl = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), std({ color: l.mayorCol || '#5f8a3a', side: THREE.DoubleSide })); fl.position.set(-8.5, 29, 6); inner.add(fl); box(inner, .3, 13, .3, '#5a5f66', -11, 18, 6); G.anim.push(t => { fl.rotation.y = Math.sin(t * 3) * .2; }); } }
  else if (l.t === 'vazio') {
    if (l.res) { const e = l.resEmoji || '🏗️'; label(g, 0, 10, 0, e, l.resName || 'Obra', l.resSub, .8); box(inner, .4, 6, .4, '#8c6644', -6, .3, 4); box(inner, .4, 6, .4, '#8c6644', 6, .3, 4); box(inner, 14, 4, .4, '#f4ead8', 0, 5, 4); }
    else if (l.o < 0) { box(inner, .5, 6, .5, '#8c6644', 0, .3, 10); box(inner, 6, 3, .4, '#e9874a', 0, 5, 10); }
    else { for (let k = -1; k <= 1; k += 2) box(inner, T - 9, 1.6, .4, '#f7f4ee', 0, .3, k * (T / 2 - 5)); }
  } else if (l.t === 'casa') { const c = l.col || '#e9d6b0'; S(20, 11, 16, c, 0, 0, -2); if (pr >= 1) { gable(inner, 20, 7, 16, '#a8432a', 0, 11.3, -2); box(inner, 3, 6, .3, '#6b3a22', 0, .3, 6.1); box(inner, 3, 3, .3, '#bfe4f7', -6, 5, 6.1, { shadow: false }); box(inner, 3, 3, .3, '#bfe4f7', 6, 5, 6.1, { shadow: false }); } fw = 20; fd = 16; hh = 18; }
  else if (l.t === 'loja') { const c = l.col || '#cfe0c4'; S(26, 14, 22, c, 0, 0, -3); if (pr >= 1) { const aw = new THREE.Mesh(new THREE.BoxGeometry(26, .6, 5), std({ map: canvasTex(128, 32, (q, w, h) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#fff' : '#d9402b'; q.fillRect(i * 16, 0, 16, h); } }) })); aw.position.set(0, 9, 10); aw.rotation.x = .25; inner.add(aw); box(inner, 18, 6, .3, '#bfe4f7', 0, .8, 8.1, { shadow: false }); } fw = 26; fd = 22; hh = 14; }
  else if (l.t === 'predio') { const ER = (G.D && G.D.era) || 0, c = ER >= 2 ? ['#cfd9e2', '#9fb3c4', '#e6ecef', '#7f93a6'][(l.x + l.y) % 4] : (l.col || '#b0bec5'), h = (60 + ((l.x * 7 + l.y * 3) % 30)) * [1, 1.25, 1.9, 2.1, 2.8][ER], wv = (l.x + l.y) % 3; if (!G.winT) G.winT = [windowsTex(), windowsTex(.25), windowsTex(.45)]; const bg = new THREE.BoxGeometry(28, h * pr, 28), uv = bg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 2, uv.getY(q) * Math.round(h / 12)); const m = new THREE.Mesh(bg, MATS['pr' + c + wv] || (MATS['pr' + c + wv] = std({ color: c, map: G.winT[wv], roughness: .5, metalness: .15 }))); m.position.y = h * pr / 2 + .3; m.castShadow = true; m.receiveShadow = true; inner.add(m); fw = 28; fd = 28; hh = h; }
  else if (l.t === 'hipodromo') {
    const tr = new THREE.Mesh(new THREE.RingGeometry(10, 16, 40), mat('hipT', { color: '#c9a56e', side: THREE.DoubleSide })); tr.rotation.x = -Math.PI / 2; tr.scale.set(1, .7, 1); tr.position.y = .4; inner.add(tr);
    box(inner, 30, 7, 4, '#f4f1ea', 0, .3, -15); box(inner, 30, 1, 5, '#d9402b', 0, 7.3, -15);
    const horse = new THREE.Group(); box(horse, 3.4, 1.6, 1.2, '#8a4f1a', 0, 2, 0); box(horse, 1, 1.6, .8, '#8a4f1a', 1.8, 3, 0); [[-1.2, -.4], [-1.2, .4], [1.2, -.4], [1.2, .4]].forEach(([a, b]) => box(horse, .35, 2, .35, '#5a3010', a, 0, b)); inner.add(horse); G.anim.push(t => { const a = t * .8; horse.position.set(Math.cos(a) * 13, .3, Math.sin(a) * 13 * .7); horse.rotation.y = -a - Math.PI / 2; });
    solid(cx, cz - sz * 15, sx ? 4 : 30, sx ? 30 : 4);
  } else if (l.t === 'praca') {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, 1.4, 24), mat('stone', { color: '#cfc7b4' })); f.position.y = 1; g.add(f); const w = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.3, .3, 24), mat('pool', { color: '#5fb4e8', roughness: .1 })); w.position.y = 1.6; g.add(w);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(.2, .6, 6, 8), std({ color: '#bfe4f7', transparent: true, opacity: .7 })); jet.position.y = 4.5; g.add(jet); G.anim.push(t => { jet.scale.y = .8 + Math.abs(Math.sin(t * 3)) * .4; });
    G.circ.push({ x: cx, z: cz, r: 6.6 }); [[-12, -12], [12, -11], [-11, 12]].forEach(([a, b]) => tree(root, cx + a, cz + b, 1)); [[0, -9.5, 0], [9.5, 0, -Math.PI / 2], [0, 9.5, Math.PI], [-9.5, 0, Math.PI / 2]].forEach(([a, b, r]) => bench(cx + a, cz + b, r));
  } else if (l.t === 'parque') { [[-11, -11], [10, -12], [-12, 10], [11, 11], [0, 0]].forEach(([a, b], i) => tree(root, cx + a, cz + b, i === 4 ? 1.3 : 1, i % 2 ? '#3f7a2c' : '#4b8a35')); [[-5, 6, Math.PI], [6, -4, 0], [-6, -6, Math.PI / 2]].forEach(([a, b, r]) => bench(cx + a, cz + b, r)); }
  else if (l.t === 'cha') {
    // casa de chá japonesa (Edo): dois andares, telhados largos e curvos, lanternas vermelhas e jardim de pedras
    S(24, 9, 20, '#f4ead8', 0, 0, -2); if (pr >= 1) { pagodaRoof(inner, 34, 28, 9.3, -2); box(inner, 16, 7, 13, '#f4ead8', 0, 12, -2); pagodaRoof(inner, 24, 20, 19.3, -2); box(inner, 6, 6, .3, '#6b3a22', 0, .3, 8.2);
      [-6, 6].forEach(a => { const ln = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), std({ color: '#d9402b', emissive: '#ff5030', emissiveIntensity: .5 })); ln.scale.y = 1.4; ln.position.set(a, 7, 9.5); inner.add(ln); });
      const tor = new THREE.Group(); box(tor, .9, 10, .9, '#c8301e', -6, 0, 0); box(tor, .9, 10, .9, '#c8301e', 6, 0, 0); box(tor, 16, 1, 1.4, '#c8301e', 0, 9.6, 0); box(tor, 13, .6, 1, '#1b1b1b', 0, 8, 0); tor.position.set(0, .3, 16); inner.add(tor); }
    fw = 24; fd = 20; hh = 26;
  } else if (l.t === 'taverna') { S(24, 12, 20, '#8a5e36', 0, 0, -2); if (pr >= 1) { gable(inner, 24, 9, 20, '#4a2e1a', 0, 12.3, -2); for (let k = -10; k <= 10; k += 5) box(inner, .6, 12, .3, '#4a2e1a', k, .3, 8.1, { shadow: false }); box(inner, 4, 7, .3, '#3b2412', 0, .3, 8.2); const sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), std({ map: canvasTex(128, 96, (q, w, h) => { q.fillStyle = '#e0a020'; q.fillRect(0, 0, w, h); q.font = '64px serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('🍺', w / 2, h / 2 + 4); }) })); sg.position.set(8, 9, 10); inner.add(sg); const bar = new THREE.Mesh(geo('barrel', () => new THREE.CylinderGeometry(1.4, 1.4, 3, 12)), mat('barrel', { color: '#7a4e2a' })); bar.position.set(-9, 1.8, 10); inner.add(bar); } fw = 24; fd = 20; hh = 21; }
  else if (l.t === 'oficina') { S(30, 13, 22, '#9aa7ad', 0, 0, -3); if (pr >= 1) { box(inner, 32, 1.2, 24, '#c8202a', 0, 13.3, -3); const door = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), std({ map: canvasTex(128, 64, (q, w, h) => { q.fillStyle = '#2b3038'; q.fillRect(0, 0, w, h); q.strokeStyle = '#6b7680'; q.lineWidth = 3; for (let y = 6; y < h; y += 8) { q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); } }) })); door.position.set(0, 4.8, 8.05); inner.add(door);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(24, 5), std({ map: canvasTex(512, 110, (q, w, h) => { q.fillStyle = '#c8202a'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = 'bold 64px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('MECÂNICA 🔧', w / 2, h / 2 + 4); }) })); sg.position.set(0, 16.6, 8.2); inner.add(sg); } fw = 30; fd = 22; hh = 16; }
  else if (l.civic) { const h = Math.max(14, (l.h || 30) * .55), c = l.cHex || '#e9dcc0', r = l.rHex || '#7a4e2a'; S(26, h, 24, c, 0, 0, -2); if (pr >= 1) { hip(inner, 30, 8, 28, r, 0, h + .3, -2); box(inner, 5, 7, .3, '#6b3a22', 0, .3, 10.2); for (let k = -1; k <= 1; k += 2) for (let y = 4; y < h - 3; y += 6) box(inner, 3, 2.5, .3, '#bfe4f7', k * 8, y, 10.2, { shadow: false });
      if (l.t === 'hospital') { box(inner, 6, 1.6, .3, '#d9402b', 0, h - 4, 10.3, { shadow: false }); box(inner, 1.6, 6, .3, '#d9402b', 0, h - 6.2, 10.3, { shadow: false }); }
      if (l.t === 'prefeitura' || l.t === 'banco' || l.t === 'bolsa') for (let k = -9; k <= 9; k += 4.5) { const col = new THREE.Mesh(geo('col', () => new THREE.CylinderGeometry(.8, .9, 1, 10).translate(0, .5, 0)), mat('colW', { color: '#f7f2e6' })); col.scale.y = h * .8; col.position.set(k, .3, 12.5); inner.add(col); }
      if (l.t === 'prefeitura') { const fl = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), std({ color: l.mayorCol || '#5f8a3a', side: THREE.DoubleSide })); fl.position.set(2.5, h + 16, -2); inner.add(fl); box(inner, .3, 10, .3, '#5a5f66', 0, h + 8, -2); G.anim.push(t => { fl.rotation.y = Math.sin(t * 3) * .2; }); }
      if (l.t === 'bombeiros') box(inner, 14, 8, .3, '#b0281a', 0, .3, 10.25);
    } fw = 26; fd = 24; hh = h + 8; }
  else if (l.t === 'proj') projModel(root, g, inner, l, pr, cx, cz, sx, sz);
  if (fw) { const ax = sx ? fd : fw, az = sx ? fw : fd; solid(cx - sx * 2, cz - sz * 2, ax, az); }
  if (l.label) label(g, 0, Math.max(hh, 18) + 12, 0, l.emoji, l.name, cons ? `🏗️ obra ${Math.round(pr * 100)}%` : l.sub, 1);
  if (cons) scaffold(g, l.big ? 34 : 30, (hh || 40) * pr + 6, l);
  if (l.ownCol) { box(g, .3, 12, .3, '#5a5f66', T / 2 - 6, .3, T / 2 - 6); const fl = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.6), std({ color: l.ownCol, side: THREE.DoubleSide })); fl.position.set(T / 2 - 4, 11, T / 2 - 6); g.add(fl); }
  const JOBAT = { bombeiros: 'bombeiro', hospital: 'ambulancia', distribuidora: 'entregas', praca: 'taxi', prefeitura: 'estrada' };
  if (l.enter) stopPad(root, l, D, l.padTxt || 'PARE AQUI', l.padCol, l.t === 'oficina' ? 'oficina' : l.t === 'cha' ? 'cha' : 'lot', JOBAT[l.t] ? { job: JOBAT[l.t] } : null);
  else if (cons) stopPad(root, l, D, '🏗️ AJUDAR NA OBRA', '#e0a020', 'obra', { name: (l.name || 'Obra') + ' (em obras)', emoji: '🏗️', job: 'obra' });
  const price = D.lotSale && D.lotSale[l.x + ',' + l.y]; if (price != null) stopPad(root, l, D, '🏷️ À VENDA', '#5fd36a', 'sale', { price, name: 'Terreno à venda', emoji: '🏷️' });
  if (fw && !cons) G.blds.push({ x: cx, z: cz, h: hh || 20, r: Math.max(fw, fd) / 2 });
}
function pagodaRoof(parent, w, d, y, z) { const m = new THREE.Mesh(geo('pag', () => { const gm = new THREE.ConeGeometry(.72, .35, 4, 1, true).rotateY(Math.PI / 4); const pa = gm.attributes.position; for (let i = 0; i < pa.count; i++) { const yy = pa.getY(i); if (yy < 0) { pa.setY(i, yy + .06); } } gm.translate(0, .17, 0); gm.computeVertexNormals(); return gm; }), mat('pagR', { color: '#3b3b44', roughness: .6, side: THREE.DoubleSide, flatShading: true })); m.scale.set(w, 14, d); m.position.set(0, y, z); m.castShadow = true; parent.add(m); const tip = new THREE.Mesh(new THREE.BoxGeometry(w * .2, .6, d * .2), mat('pagT', { color: '#a8432a' })); tip.position.set(0, y + 5, z); parent.add(tip); }
function scaffold(g, w, h, l) {
  const m = mat('scaf', { color: '#c98a1a', metalness: .3, roughness: .5 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.5, h, .5), m); p.position.set(a * w / 2, h / 2, b * w / 2); g.add(p); }
  for (let y = 6; y < h; y += 7) for (const r of [0, 1]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(r ? .4 : w, .4, r ? w : .4), m); bar.position.set(0, y, 0); [-1, 1].forEach(s => { const b2 = bar.clone(); if (r) b2.position.x = s * w / 2; else b2.position.z = s * w / 2; g.add(b2); }); }
  // guindaste girando
  const cr = new THREE.Group(); cr.position.set(w / 2 + 3, 0, -w / 2 - 3); g.add(cr); const ym = mat('crane', { color: '#e0a020' });
  const mast = new THREE.Mesh(new THREE.BoxGeometry(1.4, h + 22, 1.4), ym); mast.position.y = (h + 22) / 2; cr.add(mast); const jib = new THREE.Group(); jib.position.y = h + 22; cr.add(jib);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 1), ym); arm.position.x = -10; jib.add(arm); const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), mat('crC', { color: '#5b6b78' })); cab.position.set(2, -1, 0); jib.add(cab);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat('crH', { color: '#8a2414' })); hook.position.set(-18, -12, 0); jib.add(hook);
  const ph = (l.x * 13 + l.y * 7) % 6; G.anim.push(t => { jib.rotation.y = Math.sin(t * .25 + ph) * 1.2; hook.position.y = -10 - Math.sin(t * .7 + ph) * 4; });
  for (let i = 0; i < 4; i++) cone(G.root, g.position.x + (i - 1.5) * 7, g.position.z + w / 2 + 3);
}
function projModel(root, g, inner, l, pr, cx, cz, sx, sz) {
  const k = l.pk, S = (w, h, d, col, x = 0, y = 0, z = 0) => box(inner, w, h * pr, d, col, x, y * pr + .3, z);
  let fw = 28, fd = 26, h = 30;
  if (k === 'parque') { [[-11, -11], [10, -12], [-12, 10], [11, 11], [0, 0]].forEach(([a, b], i) => tree(root, cx + a, cz + b, (i === 4 ? 1.3 : 1) * Math.max(.3, pr))); fw = 0; }
  else if (k === 'cinema') { S(28, 22, 24, '#8a5bb0'); if (pr >= 1) { const mq = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 1), std({ map: canvasTex(256, 48, (q, w, hh) => { q.fillStyle = '#1b1b1f'; q.fillRect(0, 0, w, hh); q.fillStyle = '#ffd76a'; q.font = 'bold 34px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('CINEMA 🎬', w / 2, hh / 2 + 2); }), emissive: '#ffffff', emissiveIntensity: .2 })); mq.position.set(0, 16, 12.6); inner.add(mq); } h = 22; }
  else if (k === 'supermercado') { S(32, 12, 26, '#2f8f6f'); if (pr >= 1) box(inner, 26, 5, .3, '#bfe4f7', 0, .8, 13.1, { shadow: false }); fw = 32; h = 12; }
  else if (k === 'museu') { S(28, 18, 22, '#efe0bf', 0, 0, -2); if (pr >= 1) { gable(inner, 28, 7, 24, '#d8c8a8', 0, 18.3, -1); for (let a = -11; a <= 11; a += 4.4) { const col = new THREE.Mesh(geo('col', () => new THREE.CylinderGeometry(.8, .9, 1, 10).translate(0, .5, 0)), mat('colW', { color: '#f7f2e6' })); col.scale.y = 18; col.position.set(a, .3, 10.5); inner.add(col); } } h = 25; }
  else if (k === 'estadio') { const st = new THREE.Mesh(new THREE.CylinderGeometry(18, 19, 10 * pr, 32, 1, true), std({ color: '#cfd8dc', side: THREE.DoubleSide })); st.position.y = 5 * pr; st.scale.z = .8; g.add(st); const f = new THREE.Mesh(new THREE.CircleGeometry(15, 32), mat('pitch', { color: '#4f9a3a' })); f.rotation.x = -Math.PI / 2; f.scale.y = .8; f.position.y = .5; g.add(f); G.circ.push({ x: cx, z: cz, r: 18 }); fw = 0; h = 10; }
  else if (k === 'doca') { S(18, 12, 24, '#7a8a99', -6); const pier = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 10), mat('pier', { color: '#8c6644' })); pier.position.set(cx + T / 2 + 30, .8, cz); root.add(pier); if (pr >= 1) { const ship = new THREE.Group(); box(ship, 30, 6, 10, '#d9402b', 0, -2, 0); box(ship, 10, 6, 8, '#fbf3df', -6, 4, 0); box(ship, 2, 6, 2, '#1b1b1f', -6, 10, 0); ship.position.set(cx + T / 2 + 40, 0, cz + 14); root.add(ship); G.anim.push(t => { ship.position.y = Math.sin(t) * .4; ship.rotation.x = Math.sin(t * .8) * .02; }); for (let i = 0; i < 6; i++) box(root, 4, 4, 4, ['#2b5fb8', '#c8202a', '#e0a020'][i % 3], cx + T / 2 + 12 + i * 6, 1.3, cz); } fw = 18; h = 12; }
  else if (k === 'ponte') { S(14, 10, 14, '#b0bec5'); fw = 14; fd = 14; h = 10; }
  else if (k === 'shopping') { const m = new THREE.Mesh(new THREE.BoxGeometry(32, 26 * pr, 30), std({ color: '#8fb8d6', roughness: .1, metalness: .4 })); m.position.y = 13 * pr + .3; m.castShadow = true; inner.add(m); fw = 32; fd = 30; h = 26; }
  else if (k === 'estacao') { S(26, 12, 18, '#a8432a', 0, 0, -4); if (pr >= 1) gable(inner, 26, 7, 18, '#5a3820', 0, 12.3, -4); h = 19; }
  else if (k === 'cassino') { S(28, 30, 26, '#5a3a80'); if (pr >= 1) { const lights = []; for (let y = 6; y < 30; y += 6) { const strip = new THREE.Mesh(new THREE.BoxGeometry(28.4, .8, 26.4), std({ color: '#ffd76a', emissive: '#ffd76a', emissiveIntensity: 1 })); strip.position.y = y; inner.add(strip); lights.push(strip); } G.anim.push(t => lights.forEach((s, i) => { s.material.emissive.set((Math.floor(t * 4) + i) % 2 ? '#ff6ec7' : '#ffd76a'); })); } h = 32; }
  if (fw) solid(cx, cz, Math.abs(sx) ? fd : fw, Math.abs(sx) ? fw : fd);
  l.hhh = h;
}
// pontes em arco: carros e gente por cima, barcos por baixo
const PARC = 13; function ponteH(x, z) { const b = G && G.bridge; if (b && x >= b.x0 && x <= b.x1 && z > b.z0 - 3 && z < b.z1 + 3) return .2 + (1 - Math.cos(clamp((x - b.x0) / b.L, 0, 1) * Math.PI * 2)) / 2 * PARC; return AB.ponteAlt(x, z); }
const baixo = () => { const c = G && G.car; return !!(c && (c.mode === 'boat' || c.nado)); };
export function arco(root, x0, x1, z, w, f, cor = '#a8a19a', pista = null, guarda = '#c9ccd0') { const n = Math.max(8, Math.round((x1 - x0) / 9)), P = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, f(x)]; }); for (let i = 0; i < n; i++) { const [a, ya] = P[i], [b, yb] = P[i + 1], L = Math.hypot(b - a, yb - ya) + .15, r = Math.atan2(yb - ya, b - a), t = (y, h, d, m, zz = 0, sh = true) => { const q = new THREE.Mesh(new THREE.BoxGeometry(L, h, d), m); q.position.set((a + b) / 2, (ya + yb) / 2 + y, z + zz); q.rotation.z = r; q.castShadow = sh; q.receiveShadow = true; root.add(q); }; t(-.75, 1.3, w, mat('pte' + cor, { color: cor })); if (pista) t(-.06, .12, w - 2.5, pista, 0, false); for (const s of [-1, 1]) { t(1.5, .5, .5, mat('gde' + guarda, { color: guarda }), s * (w / 2 - .4)); const q = new THREE.Mesh(geo('gdp', () => new THREE.BoxGeometry(.5, 1.8, .5)), mat('gde' + guarda, { color: guarda })); q.position.set(a, ya + .7, z + s * (w / 2 - .4)); root.add(q); } } return P; }
function bridge(root, D) {
  const b = D.bridge; if (!b) return; const z = b.row * T + T / 2, x0 = D.CN * T, len = (150 + 30) * b.pr; G.bridge = { x0, x1: x0 + len, L: 180, z0: z - T * .39, z1: z + T * .39, done: b.pr >= 1 };
  const f = x => ponteH(x, z); arco(root, x0, x0 + len, z, T * .8, f, '#a8a19a', mat('pteA', { color: '#5a5e64', roughness: .9 })); for (const x of [x0 + 12, x0 + 40, x0 + 140, x0 + 168]) if (x < x0 + len) { const h = f(x) + 9; box(root, 4, h, T * .7, '#8a8580', x, -10, z); } [-1, 1].forEach(s => G.aabb.push({ x0, x1: x0 + len, z0: z + s * T * .4 - .5, z1: z + s * T * .4 + .5 }));
  if (b.pr >= 1) { const am = std({ map: asphaltTex() }); const far = new THREE.Mesh(new THREE.PlaneGeometry(600, 4000), std({ map: (() => { const t = grassTex(); t.repeat.set(8, 50); return t; })() })); far.rotation.x = -Math.PI / 2; far.position.set(x0 + 180 + 300, .02, D.rows * T / 2); root.add(far); straight(root, x0 + len, z, x0 + len + 400, z, am, .08); G.roadsAx.push({ v: false, c: z, a: x0, b: x0 + len + 400, nowalk: true }); for (let i = 0; i < 12; i++) tree(root, x0 + len + 30 + Math.random() * 360, z + (Math.random() < .5 ? -1 : 1) * (30 + Math.random() * 120), 1 + Math.random() * .6); }
}
function airport(root, D) {
  const a = D.air; if (!a) return; const x0 = 13 * T, z0 = 1 * T, pr = clamp(a.pr, .05, 1);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.6, 50 * pr, 12), mat('twr', { color: '#f4f1ea' })); tw.position.set(x0 + 2 * T - 8, 25 * pr, z0 + 2 * T - 8); tw.castShadow = true; root.add(tw);
  if (pr >= 1) { const top = new THREE.Mesh(new THREE.CylinderGeometry(5, 4, 6, 12), std({ color: '#4a7fc1', roughness: .1, metalness: .5 })); top.position.set(x0 + 2 * T - 8, 53, z0 + 2 * T - 8); root.add(top); }
  G.circ.push({ x: x0 + 2 * T - 8, z: z0 + 2 * T - 8, r: 3 });
  if (pr >= 1) { label(root, x0 + T, 66, z0 + T, '🗼', 'Torre de controle', 'o aeroporto fica logo ao norte', 1); return; }
  // pista ao norte da cidade, em obras
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(400 * pr, 60), std({ map: canvasTex(512, 64, (q, w, h) => { q.fillStyle = '#4a4b4e'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; for (let x = 10; x < w; x += 40) q.fillRect(x, h / 2 - 2, 22, 4); q.fillRect(0, 3, w, 2); q.fillRect(0, h - 5, w, 2); }) })); rw.rotation.x = -Math.PI / 2; rw.position.set(185 + 200 * pr, .1, -215); root.add(rw);
  if (pr >= 1) { const pl = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.4, 34, 14).rotateZ(Math.PI / 2), mat('plane', { color: '#f4f1ea' })); pl.add(body); const wg = new THREE.Mesh(new THREE.BoxGeometry(8, .6, 40), mat('plane')); pl.add(wg); const tl = new THREE.Mesh(new THREE.BoxGeometry(5, 8, .6), mat('planeT', { color: '#2b5fb8' })); tl.position.set(-15, 4, 0); pl.add(tl); pl.position.set(x0 - 100, 3.2, -80); root.add(pl);
    G.anim.push(t => { const k = (t % 24) / 24; if (k < .55) { pl.position.set(x0 - 100 + k / .55 * 300, 3.2 + Math.max(0, k - .35) * 120, -80); pl.rotation.z = k > .35 ? .18 : 0; } else { const q = (k - .55) / .45; pl.position.set(x0 + 200 + q * 900, 27 + q * 260, -80 - q * 300); pl.rotation.z = .18; } }); }
  label(root, x0 + T, 40, z0 + T, '✈️', 'Aeroporto', a.pr >= 1 ? 'exportação aberta' : `🏗️ obra ${Math.round(pr * 100)}%`, 1.1);
}
function rails(root, D) { if (!D.station) return; const x = D.station.x * T + T / 2; for (const o of [-3, 3]) box(root, .6, .5, 700, '#6b4a2e', x + o, .1, -352, { shadow: false }); for (let z = -700; z < -4; z += 6) box(root, 9, .3, 1.2, '#5a3820', x, 0, z, { shadow: false }); }

/* ---------- fazendas do vale ---------- */
const CROP = { tomate: '#d9402b', batata: '#a07a4a', cebola: '#a85fb0', agua: '#5fb4e8', adubo: '#6b4a2e', terra: '#8c6644' };
function farm(root, f, i) {
  const hw = G.hw, idx = Math.min(hw.length - 2, 10 + i * 8), [rx, rz] = hw[idx], side = i % 2 ? 1 : -1, fx = rx, fz = rz + side * (T / 2 + 80);
  const g = new THREE.Group(); g.position.set(fx, 0, fz); root.add(g); try { farmLife(g, f, side); } catch (e) { console.warn(e); }
  const dm = std({ map: dirtTex() }); ribbon(root, [[rx, rz + side * T / 2], [fx, fz - side * 26]], 14, dm, .07);
  // cerca do terreno
  const fm = mat('fence', { color: '#f7f4ee', roughness: .6 }); const S = 118;
  [[0, -S / 2, S, .4], [0, S / 2, S, .4], [-S / 2, 0, .4, S], [S / 2, 0, .4, S]].forEach(([x, z, w, d], j) => { const gap = (side < 0 && j === 1) || (side > 0 && j === 0); if (gap) { [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 9, 1.6, d), fm); m.position.set(x + s * (w / 4 + 4.5), 2.2, z); g.add(m); G.aabb.push({ x0: fx + x + s * (w / 4 + 4.5) - (w / 2 - 9) / 2, x1: fx + x + s * (w / 4 + 4.5) + (w / 2 - 9) / 2, z0: fz + z - .4, z1: fz + z + .4 }); }); return; } const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), fm); m.position.set(x, 2.2, z); g.add(m); G.aabb.push({ x0: fx + x - w / 2 - .2, x1: fx + x + w / 2 + .2, z0: fz + z - d / 2 - .2, z1: fz + z + d / 2 + .2 }); });
  // casa (telhado na cor do jogador), celeiro e silo
  const KF = !!KIT.casa0; if (KF) { const r0 = side > 0 ? 0 : Math.PI; casaM(kput(g, 'cid_casa' + i % 5, -30, 0, -side * 30, r0, 1), 'cid_casa' + i % 5); solid(fx - 30, fz - side * 30, 21, 17); kput(g, 'celeiro', 28, 0, -side * 32, r0, 1.6); solid(fx + 28, fz - side * 32, 20, 22); kput(g, 'silo', 46, 0, -side * 40, 0, 1.3); G.circ.push({ x: fx + 46, z: fz - side * 40, r: 4.6 }); kput(g, 'poco', -8, 0, -side * 24, 0, 1.3); kput(g, 'fardo', 10, 0, -side * 20, 1, 1.2); kput(g, 'trator', 14, 0, -side * 42, .7, 1.3); }
  const hx = -30, hz = -side * 30; if (!KF) { box(g, 20, 11, 16, '#f4ead8', hx, 0, hz); gable(g, 20, 7, 16, f.col, hx, 11, hz); box(g, 3, 6, .3, '#6b3a22', hx, 0, hz + side * -8.2 * -1 * 1); solid(fx + hx, fz + hz, 21, 17);
  box(g, 24, 14, 18, '#a8352a', 28, 0, -side * 32); gable(g, 24, 8, 18, '#5a2a1a', 28, 14, -side * 32, Math.PI / 2 * 0); box(g, 8, 10, .3, '#f4ead8', 28, 0, -side * 32 + side * 9.2); solid(fx + 28, fz - side * 32, 25, 19);
  if (f.b.silo || f.b.moinho || true) { const si = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 22, 16), mat('silo', { color: '#c9ccd0', metalness: .5, roughness: .4 })); si.position.set(46, 11, -side * 40); si.castShadow = true; g.add(si); const dome = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('silo')); dome.position.set(46, 22, -side * 40); g.add(dome); G.circ.push({ x: fx + 46, z: fz - side * 40, r: 4.3 }); } }
  // hortas do jogador: fileiras na cor de cada planta
  let row = 0; const plants = Object.entries(f.plant || {}).filter(([, n]) => n > 0);
  if (!plants.length) plants.push(['terra', 1]);
  const XS = [-52, -43, -34, -25, -16, 16, 25];
  plants.forEach(([k, n]) => { for (let j = 0; j < Math.min(6, n); j++) { if (row >= XS.length) return; const px = XS[row], pz = side * 26; const bed = new THREE.Mesh(new THREE.BoxGeometry(7, .6, 34), mat('bed', { color: '#6b4a2e' })); bed.position.set(px, .3, pz); g.add(bed); for (let q = -14; q <= 14; q += 4) { const pl = new THREE.Mesh(geo('plant', () => new THREE.SphereGeometry(1.2, 8, 6)), mat('crop' + k, { color: CROP[k] || '#5a9a3a' })); pl.position.set(px, 1.4, pz + q); g.add(pl); const lf = new THREE.Mesh(geo('leaf', () => new THREE.ConeGeometry(1.3, 1.6, 6)), mat('leaf', { color: '#4b8a35' })); lf.position.set(px, 2.3, pz + q); g.add(lf); } row++; } });
  // investimentos e animais
  const B = f.b || {};
  if (B.estufa) { const e = new THREE.Mesh(new THREE.BoxGeometry(22, 9, 14), std({ color: '#cfe8f5', transparent: true, opacity: .45, roughness: .05 })); e.position.set(42, 4.5, side * 20); g.add(e); solid(fx + 42, fz + side * 20, 22, 14); }
  if (B.pomar) for (let a = 0; a < 6; a++) tree(root, fx + 34 + (a % 3) * 9, fz + side * (48 - Math.floor(a / 3) * 9), .8, '#3f7a2c');
  if (B.apiario) for (let a = 0; a < 3; a++) box(g, 2.4, 2.4, 2.4, '#f2c230', -50 + a * 4, 0, -side * 50);
  if (B.solar) for (let a = 0; a < 3; a++) { const p = new THREE.Mesh(new THREE.BoxGeometry(7, .3, 4), std({ color: '#1f3a6b', metalness: .6, roughness: .2 })); p.position.set(-22 + a * 8, 3, -side * 52); p.rotation.x = side * .4; g.add(p); }
  if (B.moinho) { const m = new THREE.Group(); box(m, 3, 20, 3, '#f4ead8', 0, 0, 0); const bl = new THREE.Group(); bl.position.set(0, 20, 2); m.add(bl); for (let a = 0; a < 4; a++) { const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 10, .3), mat('blade', { color: '#f7f4ee' })); b2.position.y = 5; const piv = new THREE.Group(); piv.rotation.z = a * Math.PI / 2; piv.add(b2); bl.add(piv); } m.position.set(-52, 0, -side * 20); g.add(m); G.anim.push(t => bl.rotation.z = t * 1.5); G.circ.push({ x: fx - 52, z: fz - side * 20, r: 2.4 }); }
  if (B.caixa) { const c = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 6, 14), mat('cx', { color: '#4a7fc1' })); c.position.set(6, 16, -side * 50); g.add(c); [[-3, -3], [3, -3], [3, 3], [-3, 3]].forEach(([a, b]) => box(g, .5, 13, .5, '#5a5f66', 6 + a, 0, -side * 50 + b)); G.circ.push({ x: fx + 6, z: fz - side * 50, r: 4.4 }); }
  if (B.curral || B.ordenha) for (let a = 0; a < 3; a++) cow(g, 8 + a * 8, -side * 8 + (a % 2) * 5, a);
  if (B.galinheiro) { box(g, 8, 6, 6, '#c96a4a', -10, 0, -side * 6); gable(g, 8, 3, 6, '#6b3a22', -10, 6, -side * 6); for (let a = 0; a < 5; a++) chicken(g, -14 + a * 2.5, -side * 12); }
  if (B.trator) { const tr = new THREE.Group(); box(tr, 6, 3, 4, '#2f9a4c', 0, 1.4, 0); box(tr, 3, 3, 3.6, '#2f9a4c', -1, 4.4, 0); [[-2, 2.2, 2.2], [-2, -2.2, 2.2], [2.4, 2.2, 1.3], [2.4, -2.2, 1.3]].forEach(([a, b, r]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14).rotateX(Math.PI / 2), mat('tire', { color: '#151515' })); w.position.set(a, r, b); tr.add(w); }); tr.position.set(52, 0, -side * 8); g.add(tr); G.circ.push({ x: fx + 52, z: fz - side * 8, r: 4 }); }
  if (f.dog) { const d = new THREE.Group(); box(d, 3, 1.6, 1.2, '#c7782a', 0, 1.2, 0); box(d, 1.2, 1.2, 1.2, '#c7782a', 1.8, 2.2, 0); [[-1, -.4], [-1, .4], [1, -.4], [1, .4]].forEach(([a, b]) => box(d, .4, 1.2, .4, '#8a4f1a', a, 0, b)); d.position.set(hx + 10, 0, hz + side * -12 * -1); g.add(d); G.anim.push(t => { d.position.x = hx + 10 + Math.sin(t * 1.3) * 6; d.rotation.y = Math.cos(t * 1.3) > 0 ? 0 : Math.PI; }); }
  label(root, fx + hx, 34, fz + hz, f.me ? '🏡' : '🌾', f.me ? 'Sua fazenda' : 'Fazenda de ' + f.name, f.lost ? 'tomada pelo banco' : f.sub, 1.1);
  // faixa de parar no terreiro
  const px = fx, pz = fz - side * 6; const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex(f.me ? '🏡 ENTRAR' : '👋 VISITAR', f.me ? '#5f8a3a' : '#f2c230') })); m.rotation.x = -Math.PI / 2; m.position.set(px, .3, pz); root.add(m);
  G.pads.push({ x: px, z: pz, r: 13, kind: 'farm', pi: f.pi, name: f.me ? 'Sua fazenda' : 'Fazenda de ' + f.name, emoji: f.me ? '🏡' : '🌾' });
  if (f.me) G.myFarm = { x: px, z: pz, side };
}

/* ---------------- grade de colisão ---------------- */
const GC = 40;
function buildGrid() { const M = new Map(); const add = (k, o) => { let a = M.get(k); if (!a) M.set(k, a = []); a.push(o); };
  G.aabb.forEach(b => { for (let i = Math.floor(b.x0 / GC); i <= Math.floor(b.x1 / GC); i++) for (let j = Math.floor(b.z0 / GC); j <= Math.floor(b.z1 / GC); j++) add(i + ',' + j, { b }); });
  G.circ.forEach(c => add(Math.floor(c.x / GC) + ',' + Math.floor(c.z / GC), { c })); G.grid = M; }
function near(x, z) { const out = [], seen = new Set(); const cx = Math.floor(x / GC), cz = Math.floor(z / GC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = G.grid.get((cx + i) + ',' + (cz + j)); if (a) for (const o of a) { const k = o.b || o.c; if (!seen.has(k)) { seen.add(k); out.push(o); } } } return AB.LU.czPerto(x, z, AB.ntPerto(x, z, AB.FA.perto(x, z, AB.HT.perto(x, z, AB.CT.perto(x, z, AB.CM.perto(x, z, AB.OE.perto(x, z, AB.LE.near(x, z, out)))))))); }

/* ---------------- o carro do jogador ---------------- */
function pickupModel(color) { // caminhonete no estilo das miniaturas de metal
  const r = new THREE.Group(), g = new THREE.Group(); r.add(g); const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 1, roughness: .15 }), glass = new THREE.MeshPhysicalMaterial({ color: '#141a24', metalness: .3, roughness: .04, clearcoat: 1 });
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  b(8.2, 1, 3.2, paint, 0, 1.1, 0); b(3.2, 1.5, 3.1, paint, 1.2, 2.2, 0); b(2.6, .9, 2.9, glass, 1.0, 3.25, 0); b(2.8, .2, 3.0, paint, 1.0, 3.8, 0); b(4, .9, .25, paint, -2.1, 2.05, 1.5); b(4, .9, .25, paint, -2.1, 2.05, -1.5); b(.25, .9, 3.2, paint, -4.05, 2.05, 0); b(.2, .35, 3.3, chrome, 4.15, 1.0, 0); b(.2, .35, 3.3, chrome, -4.15, 1.0, 0);
  [-1, 1].forEach(k => { const h = new THREE.Mesh(new THREE.CircleGeometry(.22, 12), new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3c4', emissiveIntensity: .6 })); h.position.set(4.11, 1.4, k * 1.05); h.rotation.y = Math.PI / 2; g.add(h); });
  return wheels(r, g, [[2.6, 1], [2.6, -1], [-2.5, 1], [-2.5, -1]], .75, 1.55);
}
function jeepModel(color) {
  const r = new THREE.Group(), g = new THREE.Group(); r.add(g); const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .3, roughness: .5, clearcoat: .6 });
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  b(7, 1.6, 3.3, paint, 0, 1.6, 0); b(3.4, 1.6, 3.2, new THREE.MeshPhysicalMaterial({ color: '#141a24', roughness: .05 }), -.6, 3.2, 0); b(3.6, .2, 3.4, paint, -.6, 4.05, 0); b(.6, 1.6, 1.6, new THREE.MeshStandardMaterial({ color: '#151515' }), -3.7, 2.2, 0);
  return wheels(r, g, [[2.3, 1], [2.3, -1], [-2.3, 1], [-2.3, -1]], .95, 1.75);
}
function wheels(r, g, list, rad, zoff) {
  const tire = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .55 }), chrome = new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 1, roughness: .15 }); g.userData.wheels = [];
  list.forEach(([wx, k]) => { const w = new THREE.Group(); w.position.set(wx, rad, k * zoff); const t = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, .6, 20), tire); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t); const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * .6, rad * .6, .62, 16), chrome); rim.rotation.x = Math.PI / 2; w.add(rim); w.userData.r = rad; g.add(w); g.userData.wheels.push(w); });
  r.userData.wheels = g.userData.wheels; r.userData.kind = '3d'; return r;
}
Object.keys(AB.CN).forEach(k => setTimeout(() => { KIND[k] = { m: () => AB.carW(AB.CN[k]), maxv: { compacto: .95, familiar: .98, cabine: .96, trilha: 1.05, cupe: 1.42 }[k], acc: { compacto: 1.02, familiar: 1, cabine: 1, trilha: 1.12, cupe: 1.38 }[k], off: { cabine: .95, trilha: 1 }[k] }; }));
setTimeout(() => { KIND.meucarro = { m: () => AB.carW(H.meuCarro()), maxv: 1.05, acc: 1.1 }; });
const KIND = { alug: { m: c => carK('hatch', c), maxv: .9, acc: .95 }, alugs: { m: c => carK('suv', c), maxv: .94, acc: 1, off: .92 }, aluge: { m: c => carK('esp', c), maxv: 1.14, acc: 1.15 }, velho: { m: fuscaModel, maxv: .76, acc: .78, off: .8 }, caminhonete: { m: c => carK('pick', c), maxv: .86, acc: .92, off: .8 }, carro: { m: c => carK('hatch', c), maxv: .92, acc: 1 }, esportivo: { m: c => carK('esp', c), maxv: 1.12, acc: 1.12 }, jipe: { m: c => carK('suv', c), maxv: .9, acc: .95, off: .95 }, compa: { m: c => carK('compa', c), maxv: .86, acc: .9 }, caipira: { m: c => carK('caipira', c), maxv: .84, acc: .9, off: .85 }, perua: { m: c => carK('perua', c), maxv: .80, acc: .84, off: .8 }, epoca: { m: c => carK('antigo', c), maxv: .88, acc: .92 }, cupecl: { m: c => carK('cupe', c), maxv: 1.1, acc: 1.12 }, moto: { m: motoModel, maxv: 1.0, acc: 1.25, off: .7 }, motoesp: { m: c => motoModel(c, 'motoe'), maxv: 1.22, acc: 1.4, off: .6 }, bike: { m: bikeModel, maxv: .42, acc: .7, off: .85 }, mtb: { m: bikeModel, maxv: .5, acc: .8, off: 1 }, seda: { m: c => carK('seda', c), maxv: 1.08, acc: 1.05 }, super: { m: c => carK('esp', c), maxv: 1.32, acc: 1.3 }, eco: { m: c => carK('hatch', c), maxv: .98, acc: 1.18 }, raio: { m: c => carK('esp', c), maxv: 1.26, acc: 1.4 } };
function kitCar(n, col, [xs, w, r], s = 1.7) { const o = new THREE.Group(), g = new THREE.Group(); if (!KIT[n]) return toyCar(col, '#f2f2f2', '7'); const b = new THREE.Mesh(tinted(n, col), KCAR); b.castShadow = true; g.add(b); g.scale.setScalar(s); o.add(g); const W4 = []; for (const x of [xs[1], xs[0]]) for (const z of [w, -w]) { const m = new THREE.Mesh(KIT.cs_roda || KIT.cr_roda, KM); m.position.set(x, r, z * .955); m.scale.setScalar(r / .36); m.castShadow = true; m.rotation.order = 'YXZ'; m.userData.r = r * s; g.add(m); W4.push(m); } o.userData = { wheels: W4, kind: '3d', dm: 1 }; return o; }
const KCS = { seda: ['cs_seda', [[-1.38, 1.4], .88, .33]], hatch: ['cs_hatch', [[-1.12, 1.18], .86, .32]], suv: ['cs_suv', [[-1.32, 1.36], .94, .39]], pick: ['cs_picape', [[-1.62, 1.62], .93, .4]], esp: ['cs_esporte', [[-1.36, 1.42], .93, .35]] };
const carK = (k, c) => AB.CB.carro(k, c) || kitCar(KCS[k][0], c, KCS[k][1]); let TRF = 0; const carroT = col => { const n = TRF++, g = AB.LE.carroM(n); g.userData.nm = n; return g; };
function fuscaModel(col) { const nv = AB.CB.carro('fusca', col); if (nv) return nv; const g = new THREE.Group(), o = mdl('fusca', 1.85); o.rotation.y = 0; g.add(o); g.userData.wheels = []; return g; }
function makeCar(D) {
  const me = D.me; let k = KIND[me.carSel] || KIND.carro, obj = null; if (me.rc && H.raceCar) { try { obj = H.raceCar(me.rc.id); } catch (e) { console.warn('race', e); } if (obj) k = { maxv: me.rc.v * 1.02, acc: me.rc.a, off: Math.max(.6, me.rc.off || .6) }; } if (!obj) obj = k.m(AB.MC.cor(me.carSel) || me.paint || me.col); obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
  (obj.userData.wheels || []).forEach((w, i) => { w.userData = Object.assign(w.userData || {}, { steer: i < 2, r: w.userData && w.userData.r || .58 }); });
  G.root.add(obj);
  const st = carStats({ engine: me.engine || 'v6', turbo: me.rc && me.rc.tu && me.rc.tu !== 'nenhum' ? me.rc.tu : me.turbo || 'nenhum' }), lv = me.motor || 0;
  const c = { obj, me: true, x: 0, z: 0, h: 0, v: 0, vs: 0, steer: 0, hp: me.hp == null ? 100 : me.hp, lost: [], turboT: 0, turboC: 1, fuel: me.nofuel ? null : me.fuel == null ? 1 : me.fuel, bike: !!me.nofuel, tankL: me.tank || 50, autU: (me.aut || 60) * 100, ev: !!me.ev,
    st: { maxv: st.maxv * k.maxv * (1 + lv * .06), acc: st.acc * k.acc * (1 + lv * .1), turn: st.turn, grip: st.grip, drift: st.drift, off: k.off || st.off, turbo: Object.assign({}, st.turbo) } }; try { AB.prepara(c, me); } catch (e) { console.warn('preparo', e); }
  AU.setEngine(me.engine || 'v6', .35 + lv * .2);
  return c;
}
function startPos(D) {
  if (D.startAt === 'farm' && G.myFarm) return { x: G.myFarm.x, z: G.myFarm.z, h: G.myFarm.side * Math.PI / 2 };
  if (keep.car) return keep.car;
  if (D.wp) { const d = (() => { try { return AB.LE.desl(); } catch (e) { return 0; } })(), [x, z0, h] = D.wp, z = z0 + d; if (!inWater(x, z) && !(G.aabb || []).some(b => x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2)) return { x, z, h }; }
  if (G.myFarm) return { x: G.myFarm.x, z: G.myFarm.z, h: G.myFarm.side * Math.PI / 2 };
  const o = G.pads.find(p => p.kind === 'oficina'); if (o) return { x: o.x, z: o.z, h: 0 };
  return { x: -20, z: G.zR, h: 0 };
}

/* ---------------- física (do modo Aventura, adaptada para andar livre) ---------------- */
const roadAt = (x, z) => { const ab = AB.roadAt(x, z); if (ab) return ab; if (G.patio) for (const q of G.patio) if (Math.abs(x - q[0]) < q[2] && Math.abs(z - q[1]) < q[3]) return 'asfalto';
  for (const a of G.roadsAx) { const along = a.v ? z : x, across = a.v ? x : z; if (along >= a.a - T / 2 && along <= a.b + T / 2 && Math.abs(across - a.c) <= T / 2) return a.dirt ? 'terra' : 'asfalto'; }
  if (x >= 0 && x <= G.D.CN * T && z >= 0 && z <= G.D.rows * T) return 'calcada';
  if (G.tiles.has(Math.floor(x / T) + ',' + Math.floor(z / T))) return 'asfalto';
  if (G.rod && z > G.rodZ0 - 10) { const i = rodAt(z); if (i >= 0 && Math.abs(G.rod[i][0] - x) < (i >= G.rodDirtI ? T * .4 : T / 2) + 2) return i >= G.rodDirtI ? 'terra' : 'asfalto'; }
  const hw = G.hw; if (x < 20) { const i = clamp(Math.round(-x / 20), 0, hw.length - 1); if (Math.abs(hw[i][1] - z) < T / 2 + 2) return 'asfalto'; }
  return 'grama';
};
function stepCar(c, dt, I) {
  if (c.mode === 'maq' && AB.MQ.passo(c, dt, I)) return; if (AB.CG.passo(c, dt, I) || AB.FT.passo(c, dt, I) || AB.FR.passo(c, dt, I)) return; if (AB.SD.ocupado() || AB.CM.ocupado()) { c.v = 0; c.vs = 0; return; } if (AB.CB.passo(c) || AB.VG.passo(c)) return; if (AB.MC.passo(c, dt, I)) return; if (c.mode === 'foot') return footStep(c, dt, I); if (c.mode === 'fly' && AB.VO.passoVoo(c, dt, I)) return;
  const st = c.st, surf = c.mode ? 'asfalto' : roadAt(c.x, c.z), off = surf === 'grama' || surf === 'terra' || surf === 'areia', grip0 = surf === 'grama' ? .8 : surf === 'terra' ? .85 : 1;
  const mf = AB.MC.fatores(c), vmax = mf.v * MAXV * st.maxv * (c.x > 300 && !c.mode && AB.LE.livre(c.x, c.z) ? 1.3 : 1) * (c.turboT > 0 ? st.turbo.mult || 1.3 : 1) * (off ? st.off : 1) * (c.hp < 30 ? .85 : 1) * (c.hp <= 0 ? 0 : 1);
  if (I.nitro && c.turboC >= 1 && !(c.turboT > 0) && st.turbo.mult && c.hp > 0) { c.turboT = st.turbo.dur; c.turboC = 0; AU.sfx('turbo'); toast('NITRO! 🔥', 800); G.fovK = 1; }
  if (c.turboT > 0) { c.turboT -= dt; if (c.turboT < 0) c.turboT = 0; } else c.turboC = Math.min(1, c.turboC + dt / (st.turbo.rech || 8));
  const dry = !G.own && c.fuel != null && c.fuel <= 0; if (dry && I.gas && Math.random() < .02) AU.sfx('tap');
  if (I.gas && c.hp > 0 && !dry) c.v += ACC * mf.a * st.acc * (c.turboT > 0 ? 1.7 : 1) * dt * Math.max(0, 1 - c.v / Math.max(1, vmax));
  else if (I.brk) { if (c.v > 1) c.v -= BRK * mf.b * (.8 + grip0 * .2) * dt; else c.v = Math.max(-18, c.v - 34 * dt); }
  else c.v -= c.v * .6 * dt;
  if (c.v > vmax) c.v -= (c.v - vmax) * 2 * dt;
  c.steer = lerp(c.steer, I.steer, Math.min(1, dt * 7));
  const sp = Math.abs(c.v), w = c.steer * 1.85 * st.turn * clamp(sp / 14, 0, 1) * (1 - .38 * clamp(sp / MAXV, 0, 1)) * Math.sign(c.v || 1);
  c.h += w * dt + mf.p * clamp(c.v / 40, -1, 1) * dt * .9;
  // derrapagem: a traseira escorrega na curva rápida (mais no freio de mão, na grama e na terra)
  const grip = mf.g * st.grip * grip0 * (I.hand ? .35 : 1);
  c.vs += w * c.v * .045 * st.drift * dt * 60 * (I.hand ? 1.6 : .55) * dt;
  c.vs *= Math.exp(-dt * 7 * grip);
  c.slip = Math.abs(c.vs) * .06 + (I.brk && c.v > 20 ? .5 : 0) + (I.hand && sp > 15 ? .8 : 0);
  const fx = Math.cos(c.h), fz = Math.sin(c.h);
  let vx = fx * c.v - fz * c.vs, vz = fz * c.v + fx * c.vs;
  let nx = c.x + vx * dt, nz = c.z + vz * dt;
  if (c.mode === 'boat') { if (inWater(nx, nz) && !boatAllowed(nx, nz)) { if (Math.abs(c.v) > 6) toast('⚠️ Mar agitado demais para este barco: compre um maior no Mercado do Peixe', 1400); c.v *= -.3; c.vs = 0; c.surf = 'agua'; return; } if (inWater(nx, nz)) { c.x = nx; c.z = nz; } else { if (Math.abs(c.v) > 8) { AU.sfx('bump', .4); toast('🏞️ Margem! Vire o barco', 800); } c.v *= -.25; c.vs = 0; } c.surf = 'agua'; return; }
  if (c.mode === 'fly') { c.x = clamp(nx, AB.OE.pronto() ? -19300 : -3400, G.D.CN * T + 3700); c.z = clamp(nz, c.x < -3400 ? -6500 : -1200, (G.rodZ1 || 3000) + 700); c.surf = 'ar'; return; }
  // mar: não deixa entrar (a não ser em cima da ponte)
  if (0) for (const wt of G.water) { const onBridge = G.bridge && nz > G.bridge.z0 && nz < G.bridge.z1 && nx < G.bridge.x1 + 2; if (nx > wt.x0 && nx < wt.x1 && nz > wt.z0 && nz < wt.z1 && !onBridge) { if (G.bridge && !G.bridge.done && nz > G.bridge.z0 && nz < G.bridge.z1 && nx >= G.bridge.x1) { nx = G.bridge.x1 - .1; } else nx = wt.x0 - .1; if (Math.abs(c.v) > 6) { splash(nx, nz); c.v *= -.2; } } }
  c.x = nx; c.z = nz;
  // colisões com prédios, árvores, postes...
  const R = CAR_L * .42; let hit = null;
  for (const o of near(c.x, c.z)) {
    let px, pz; if (o.b) { px = clamp(c.x, o.b.x0, o.b.x1); pz = clamp(c.z, o.b.z0, o.b.z1); } else { const dx = c.x - o.c.x, dz = c.z - o.c.z, d = Math.hypot(dx, dz) || 1; px = o.c.x + dx / d * o.c.r; pz = o.c.z + dz / d * o.c.r; }
    let dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz);
    const inside = o.b ? (c.x > o.b.x0 && c.x < o.b.x1 && c.z > o.b.z0 && c.z < o.b.z1) : Math.hypot(c.x - o.c.x, c.z - o.c.z) < o.c.r;
    if (!inside && d >= R) continue;
    if (inside || d < 1e-4) { if (o.b) { const e = [c.x - o.b.x0, o.b.x1 - c.x, c.z - o.b.z0, o.b.z1 - c.z], m = Math.min(...e), k = e.indexOf(m); dx = [-1, 1, 0, 0][k]; dz = [0, 0, -1, 1][k]; d = -m; } else { dx = c.x - o.c.x; dz = c.z - o.c.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; d = -1; } } else { dx /= d; dz /= d; }
    const pen = R - d; c.x += dx * pen; c.z += dz * pen;
    const vn = vx * dx + vz * dz; if (vn < 0) { vx -= 1.25 * vn * dx; vz -= 1.25 * vn * dz; vx *= .8; vz *= .8; if (!hit || -vn > hit.k) hit = { k: -vn, nx: dx, nz: dz, b: o.b }; }
  }
  if (hit) { c.v = vx * fx + vz * fz; c.vs = -vx * fz + vz * fx; crash(c, hit); }
  // coisas que voam (cones, lixeiras) e pessoas pulando
  batProps(c, vx, vz, sp, R);
  // limites do mapa
  if (c.x > -20000) { c.x = clamp(c.x, AB.OE.pronto() ? -19300 : -3500, c.x > 19800 ? 37100 : AB.LE.X1 - 40); if (c.x > -3500 && c.x < 19800) c.z = clamp(c.z, -900, Math.max(G.D.rows * T + 900, (G.rodZ1 || 0) + 900)); }
  c.surf = surf; AB.CB.ladeira(c, dt);
}
function batProps(c, vx, vz, sp, R) {
  for (const p of G.props) if (!p.fly && Math.hypot(p.x - c.x, p.z - c.z) < p.r + R && sp > 4) { if (c.mode !== 'foot') try { AB.MC.bagunca(p, sp); } catch (e) { } if (p.ip || p.tip) { const d = Math.hypot(vx, vz) || 1; p.fly = .001; p.ax = vz / d; p.az = -vx / d; p.ang = 0; p.av = 2 + sp * .06; if (p.tip) { p.vx = vx * .15; p.vz = vz * .15; } else { p.vx = vx * .8 + (Math.random() - .5) * 6; p.vz = vz * .8 + (Math.random() - .5) * 6; p.vy = 8 + sp * .2; p.spin = (Math.random() - .5) * 12; } if (p.heavy) { c.v *= .7; G.shake = Math.max(G.shake, .35); AU.sfx('crunch', .7); } else AU.sfx('bump', .6); continue; } p.fly = 1; p.vx = vx * .9 + (Math.random() - .5) * 8; p.vz = vz * .9 + (Math.random() - .5) * 8; p.vy = 12 + sp * .25; p.spin = (Math.random() - .5) * 14; AU.sfx('bump', .5); }
}
function crash(c, h) {
  if (c.mode === 'maq') return;
  if (c.mode === 'foot') { G.shake = Math.max(G.shake, .4); return; }
  if (h.k < 10 || G.t - (c.obT || 0) < .3) return; c.obT = G.t;
  const k = Math.min(1, Math.pow(h.k / 95, 1.3)), dmg = h.k * (h.k < 22 ? .05 : h.k < 45 ? .12 : .22); c.hp = Math.max(0, c.hp - dmg);
  // lado da pancada no espaço do carrinho (de onde veio o obstáculo)
  const dx = -h.nx, dz = -h.nz, lx = dx * Math.cos(c.h) + dz * Math.sin(c.h), lz = -dx * Math.sin(c.h) + dz * Math.cos(c.h);
  if (c.obj) DMG.dent(c, new THREE.Vector3(lx, 0, lz), k);
  DMG.spark(c.x - h.nx * 3, 1.5, c.z - h.nz * 3, 10 + Math.round(k * 24), 0, 0, 1 + k);
  AU.sfx(h.k > 40 ? 'crunch' : 'bump', h.k > 40 ? 1 : .6); G.shake = Math.max(G.shake, Math.min(1, h.k / 50)); if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) { }
  try { AB.MC.batida(c, h, lx, lz); } catch (e) { console.warn('mecanica', e); }
  try { AB.SD.bate(h.k * (AB.CB.cintoOk() ? .94 : 1.25)); } catch (e) { console.warn('saude', e); }
  try { AB.MQ.batida(c, h, lx); } catch (e) { console.warn('batida', e); }
  
  if (c.hp <= 0 && !c.broke) { c.broke = true; AU.sfx('lose'); }
  if (h.k > 55) { c.spinT = .6; }
}
function splash(x, z) { for (let i = 0; i < 3; i++) DMG.spark(x, 1, z, 4, 0, 0, .6); AU.sfx('whoosh'); toast('🌊 Opa, aí é o mar!', 900); }

/* ---------------- trânsito, pessoas, objetos ---------------- */
// trânsito da cidade: cada carro anda na faixa da direita e, no cruzamento, segue uma curva de verdade (arco), com seta de direção nas rodas
const FXA = () => T * .23, ptAx = (ax, p, d) => { const o = d * FXA(); return ax.v ? [ax.c - o, p] : [p, ax.c + o]; }, dirAx = (ax, d) => ax.v ? [0, d] : [d, 0];
function escolhe(t) { // olha o próximo cruzamento e decide para onde ir
  const ax = t.ax, al = t.p; let b = null, bd = 1e9; for (const q of G.roadsAx) { if (q === ax || q.v === ax.v || q.dirt || (q.far && !(ax.bairro && q.bairro))) continue; if (ax.c < q.a - T / 2 || ax.c > q.b + T / 2) continue; const d = (q.c - al) * t.d; if (d > T * .44 && d < bd) { bd = d; b = q; } }
  if (!b) { t.nx = null; return; } const op = [], fr = t.d > 0 ? ax.b - b.c : b.c - ax.a; if (fr > T * .8) op.push(['r'], ['r'], ['r']); if (b.b - ax.c > T * .8) op.push(['v', 1], ['v', 1]); if (ax.c - b.a > T * .8) op.push(['v', -1], ['v', -1]); t.nx = { q: b, o: op.length ? op[Math.random() * op.length | 0] : null }; }
function arcoT(t, p1, dir1, fim) { const h = dirAx(t.ax, t.d), a = [t.x, t.z], cr = Math.abs(h[0] * dir1[1] - h[1] * dir1[0]) > .5; let P; if (cr) { const c = t.ax.v ? [a[0], p1[1]] : [p1[0], a[1]]; const kr = G.rotM && t.nx && t.nx.q && h[0] * dir1[1] - h[1] * dir1[0] < 0 && G.rotM.has((t.ax.v ? t.ax.c : t.nx.q.c) + ',' + (t.ax.v ? t.nx.q.c : t.ax.c)) ? 1.05 : .62; P = [a, [lerp(a[0], c[0], kr), lerp(a[1], c[1], kr)], [lerp(p1[0], c[0], kr), lerp(p1[1], c[1], kr)], p1]; } else { const k = 13; P = [a, [a[0] + h[0] * k, a[1] + h[1] * k], [p1[0] - dir1[0] * k, p1[1] - dir1[1] * k], p1]; } let L = 0, u = a; for (let i = 1; i <= 8; i++) { const q = bz(P, i / 8); L += Math.hypot(q[0] - u[0], q[1] - u[1]); u = q; } t.arc = { P, L, s: 0, fim, r: cr ? 15 : 8 }; }
const bz = (P, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]]; };
function trafficStep(dt) {
  const me = G.car, long = me.x < -20000;
  for (const t of G.traf) {
    if (t.x == null) { const q = ptAx(t.ax, t.p, t.d), h = dirAx(t.ax, t.d); t.x = q[0]; t.z = q[1]; t.h = Math.atan2(h[1], h[0]); escolhe(t); } if (long || t.solto) continue;
    const fx = Math.cos(t.h), fz = Math.sin(t.h); let block = false, dev = 0;
    const ahead = (px, pz, D) => { const ddx = px - t.x, ddz = pz - t.z, along = ddx * fx + ddz * fz; return along > 0 && along < D && Math.abs(-ddx * fz + ddz * fx) < 4.4; };
    if (!t.arc && trafLightBlock(t, t.ax, t.x, t.z)) block = true;
    if (AB.cxOlha(t) || t.dor > G.t) { block = true; if (ahead(me.x, me.z, 20) && Math.random() < dt * .4) AU.sfx('horn', .9 + Math.random() * .2); }
    const dc = t.nx && !t.arc ? (t.nx.q.c - t.p) * t.d : 1e9; if (t.nx && dc < 46 && t.nx.o && t.nx.o[0] === 'v') dev = 1; const vm = t.arc ? t.arc.r : dev ? 15 : t.vt;
    t.v = lerp(t.v, block ? 0 : vm, Math.min(1, dt * (block ? 4 : t.v > vm ? 2.6 : 1))); if (t.spin > 0) { t.spin -= dt; t.v = 0; } if (t.re > 0) { t.re -= dt; t.v = -4; } if (t.par) t.v = 0;
    let nh = t.h; const h0 = t.h;
    if (t.arc) { const a = t.arc; a.s = Math.max(0, a.s + t.v * dt); const u = Math.min(1, a.s / a.L), p = bz(a.P, u), q = bz(a.P, Math.min(1, u + .03)), r = bz(a.P, Math.max(0, u - .03)); t.x = p[0]; t.z = p[1]; nh = Math.atan2(q[1] - r[1], q[0] - r[0]); if (u >= 1) { t.ax = a.fim[0]; t.p = a.fim[1]; t.d = a.fim[2]; t.arc = null; escolhe(t); } }
    else { t.p += t.d * t.v * dt; const q = ptAx(t.ax, t.p, t.d), h = dirAx(t.ax, t.d); t.x = q[0]; t.z = q[1]; nh = Math.atan2(h[1], h[0]);
      const n = t.nx, R = T * .42; if (n && (n.q.c - t.p) * t.d <= R) { if (n.o && n.o[0] === 'v') { const d2 = n.o[1], p2 = t.ax.c + d2 * R; arcoT(t, ptAx(n.q, p2, d2), dirAx(n.q, d2), [n.q, p2, d2]); } else if (n.o) { if ((n.q.c - t.p) * t.d < 0) escolhe(t); } else { arcoT(t, ptAx(t.ax, t.p, -t.d), dirAx(t.ax, -t.d), [t.ax, t.p, -t.d]); } }
      if (!t.arc && (t.d > 0 ? t.p > t.ax.b - 14 : t.p < t.ax.a + 14)) { t.p = clamp(t.p, t.ax.a + 8, t.ax.b - 8); arcoT(t, ptAx(t.ax, t.p, -t.d), dirAx(t.ax, -t.d), [t.ax, t.p, -t.d]); } }
    t.h = lerpAng(t.h, nh, Math.min(1, dt * 12)); const gd = Math.atan2(Math.sin(t.h - h0), Math.cos(t.h - h0)) / Math.max(dt, .001); t.gd = lerp(t.gd || 0, clamp(gd * 6 / Math.max(6, t.v), -.5, .5), Math.min(1, dt * 8));
    t.o.position.set(t.x, .3, t.z); t.o.rotation.set(0, -t.h + (t.spin > 0 ? t.spin * 6 : 0), 0);
    if (!t.w) t.w = t.o.userData.wheels || []; for (const w of t.w) { w.rotation.z -= t.v * dt / .58; if (w.position.x > 0) w.rotation.y = -t.gd; }
    // batida com o jogador
    const dx = me.x - t.x, dz = me.z - t.z, d = Math.hypot(dx, dz);
    if (0 && d < CAR_L * .8) { const nx = dx / (d || 1), nz = dz / (d || 1), pen = CAR_L * .8 - d; me.x += nx * pen; me.z += nz * pen; const vx = Math.cos(me.h) * me.v - Math.sin(me.h) * me.vs, vz = Math.sin(me.h) * me.v + Math.cos(me.h) * me.vs, vn = vx * nx + vz * nz; if (vn < 0) { me.v *= .55; crash(me, { k: -vn, nx, nz }); if (-vn > 18) { t.spin = .8; DMG.hitWorld({ obj: t.o, v: 0 }, me.x, me.z, Math.min(1, -vn / 70)); AU.sfx('horn', .8); } } }
  }
}
const lerpAng = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };
// está à vista da câmera? (nada aparece nem some na frente do jogador)
const _vv = new THREE.Vector3(); function aVista(x, z, longe = 260) { const c = W.cam; if (!c) return false; const dx = x - c.position.x, dz = z - c.position.z, d = Math.hypot(dx, dz); if (d > longe) return false; if (d < 14) return true; c.getWorldDirection(_vv); const l = Math.hypot(_vv.x, _vv.z); if (l < .35) return true; return (dx * _vv.x + dz * _vv.z) / d / l > .42; }
function pplStep(dt) {
  const me = G.car;
  for (const p of G.ppl) { if (p.fer) continue;
    const ax = p.ax, off = p.side * (T / 2 + 2); p.p += p.hal > G.t ? 0 : p.d * p.v * dt; if (p.p < ax.a + 2 || p.p > ax.b - 2) p.d *= -1;
    let x = ax.v ? ax.c + off : p.p, z = ax.v ? p.p : ax.c + off;
    const d = Math.hypot(me.x - x, me.z - z); if (d > 130 && me.x > -20000 && me.mode !== 'fly' && Math.random() < dt * 4 && !aVista(x, z, 300)) { const L = (G.axP = G.axP || G.roadsAx.filter(q => !q.dirt && !q.nowalk && !q.far)); for (let k = 0; k < 5; k++) { const q = L[Math.random() * L.length | 0], u = (q.v ? me.z : me.x) + (Math.random() < .5 ? -1 : 1) * (40 + Math.random() * 240); if (!q || Math.abs((q.v ? me.x : me.z) - q.c) > 240 || u < q.a + 4 || u > q.b - 4) continue; const sd = Math.random() < .5 ? -1 : 1, xx = q.v ? q.c + sd * (T / 2 + 2) : u, zz = q.v ? u : q.c + sd * (T / 2 + 2); if (Math.hypot(xx - me.x, zz - me.z) < 30 || aVista(xx, zz, 250)) continue; p.ax = q; p.p = u; p.side = sd; p.h = null; break; } continue; } if (d < 9 && Math.abs(me.v) > 6 && p.hop <= 0) { p.hop = .6; if (Math.random() < .3) AU.sfx('tap'); }
    if (p.hop > 0) p.hop -= dt; const y = p.hop > 0 ? Math.sin((.6 - p.hop) / .6 * Math.PI) * 3 : 0;
    p.o.position.set(x, .3 + y, z); { const hh = ax.v ? (p.d > 0 ? 0 : Math.PI) : (p.d > 0 ? Math.PI / 2 : -Math.PI / 2); p.h = p.h == null ? hh : lerpAng(p.h, hh, Math.min(1, dt * 7)); p.o.rotation.y = p.h; }
  }
  for (const c of G.chickens) { c.o.position.x = c.x + Math.sin(G.t * .7 + c.ph) * 2; c.o.position.y = Math.abs(Math.sin(G.t * 6 + c.ph)) * .3; }
}
function propTip(p, dt) { p.fly += dt;
  if (p.tip) { p.av = (p.av || 3) + 14 * dt; p.ang = Math.min(Math.PI / 2 - .05, (p.ang || 0) + p.av * dt); if (p.ang >= Math.PI / 2 - .05 && p.av > 0) { p.av = -p.av * .25; if (Math.abs(p.av) < .6) p.av = 0; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.pow(.05, dt); p.vz *= Math.pow(.05, dt); }
  else { p.vy -= 40 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < 0) { p.y = 0; p.vy *= -.3; p.vx *= .55; p.vz *= .55; p.spin *= .5; } p.rx = (p.rx || 0) + p.spin * dt; p.rz = (p.rz || 0) + p.spin * .6 * dt; }
  if (p.fly > 25) { p.fly = 0; p.x = p.x0; p.z = p.z0; p.y = 0; p.ang = 0; p.av = 0; p.rx = 0; p.rz = 0; }
  if (p.ip) ipSet(p); else { p.o.position.set(p.x, p.y || 0, p.z); if (p.ang) { _ipA.set(p.ax, 0, p.az).normalize(); p.o.quaternion.setFromAxisAngle(_ipA, p.ang); } else p.o.quaternion.identity(); } }
function propsStep(dt) { for (const p of G.props) { if (!p.fly) continue; if (p.ip || p.tip) { propTip(p, dt); continue; } p.fly += dt; p.vy -= 40 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < .2) { p.y = .2; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } p.o.position.set(p.x, p.y, p.z); p.o.rotation.x += p.spin * dt; p.o.rotation.z += p.spin * .7 * dt; if (p.fly > 9) { p.fly = 0; p.x = p.x0; p.z = p.z0; p.y = .2; p.o.position.set(p.x, p.y, p.z); p.o.rotation.set(0, 0, 0); } } }

/* ---------------- interface (HUD, controles, minimapa) ---------------- */
const I = { gas: false, brk: false, steer: 0, nitro: false, hand: false }, K = {};
// aviso da pesca: no meio da tela, longe do botão de puxar, sem fundo
function avisaP(msg, ms) { toast(msg, ms); G.ui.toast.classList.add('pesc'); }
const DPES = ['Quanto mais fundo o mar, maiores e mais raros os peixes.', 'Barco maior chega ao alto-mar, onde mora o marlim.', 'Espadarte e peixe-lua só no mar profundo, com o pesqueiro oceânico.', 'O tamanho varia: insista no mesmo lugar até vir um grande.', 'Porão cheio perde peixe. Venda nas docas antes de ir mais longe.']; let nDP = 0;
function toast(msg, ms = 1500) { const el = G.ui.toast; el.classList.remove('pesc'); el.textContent = msg; el.hidden = false; clearTimeout(G.toastT); G.toastT = setTimeout(() => el.hidden = true, ms); }
function makeUI(el) {
  const ui = document.createElement('div'); ui.className = 'w3ui'; ui.innerHTML = `
  <div class="w3top"><button class="w3b" data-a="sair" aria-label="Sair">✕</button><button class="w3b" data-a="phone" aria-label="Celular">📱</button><button class="w3b" data-a="ab" data-x="mrlista" aria-label="Moradores">👥</button><button class="w3b" data-a="ab" data-x="rd|abre" aria-label="Porteira, a rede social">💬</button><button class="w3b" data-a="menu" aria-label="Menu do jogo">⚙️</button><button class="w3b" data-a="cam" aria-label="Trocar câmera">🎥</button><button class="w3b" data-a="farm" aria-label="Ir para a sua fazenda">🏡</button><button class="w3b" data-a="city" aria-label="Ir para a oficina na cidade">🏙️</button><button class="w3b" data-a="foot" aria-label="Descer do carro e andar a pé">🚶</button><button class="w3b" data-a="ab" data-x="mq" aria-label="Oficina de engenhocas">🛠️</button></div><button class="w3b w3gpsb" data-a="gps">🧭 GPS</button>
  <div class="w3hud"><div class="w3spd"><b>0</b><small>km/h</small></div><div class="w3hp"><i></i></div><div class="w3nit"><i></i></div><div class="w3fuel"><span>⛽</span><div><i></i></div></div><div class="w3clk"></div></div><div class="w3nav" hidden></div>
  <div class="w3gps" hidden><div class="gh"><b>🧭 Para onde vamos?</b><button data-a="gpsoff" class="gx">Cancelar rota</button><button data-a="gpsx" class="gx">✕ Fechar</button></div><canvas width="720" height="840"></canvas><div class="gmh"><button data-a="bmz" data-i="-1">−</button><span><b>Toque ou segure</b> no mapa para construir, ampliar ou ir até lá</span><button data-a="bmz" data-i="1">+</button><button data-a="bmz" data-i="0">🎯</button></div><input class="gq" type="search" placeholder="🔎 Procurar: prefeitura, posto, loja, bairro…" aria-label="Procurar lugar"><div class="gb"><input class="gbn" maxlength="22" placeholder="Nome para este lugar (bairro)" aria-label="Nome do bairro"><button data-a="bairro" class="gx">🏷️ Nomear aqui</button></div><div class="gl"></div></div>
  <canvas class="w3map" width="150" height="150" aria-label="Mapa"></canvas>
  <div class="w3mis" hidden></div><div class="w3place" hidden></div>
  <div class="w3toast" hidden></div>
  <div class="w3pad w3l"><button data-k="left" aria-label="Virar à esquerda">◀</button><button data-k="right" aria-label="Virar à direita">▶</button></div>
  <div class="w3pad w3r"><button data-k="brk" aria-label="Freio e ré">▼</button><button data-k="gas" class="w3g" aria-label="Acelerar">▲</button></div><button data-k="nitro" class="w3n" aria-label="Nitro">🔥</button>
  <p class="w3help">Setas ou WASD · Espaço = freio de mão · N = nitro · C = câmera</p>`;
  el.appendChild(ui);
  const st = document.createElement('style'); st.textContent = `.w3toast.pesc{top:50%!important;bottom:auto!important;background:none!important;white-space:pre-line!important;max-width:84vw;color:#fff;text-shadow:0 0 3px #1c0f05,0 0 3px #1c0f05,0 0 6px #1c0f05,0 1px 10px #1c0f05}.w3ui{position:absolute;inset:0;pointer-events:none;font-family:Nunito,system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
  .w3ui button{pointer-events:auto;touch-action:none}.w3top{position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:140px;display:flex;flex-wrap:wrap;gap:5px}.w3top .w3b{min-width:42px;padding:8px 10px}
  .w3b{background:#3b2412e6;color:#fbf3df;border:2px solid #fbf3df55;border-radius:999px;padding:8px 12px;font:800 14px Nunito,system-ui;min-height:40px}
  .w3ui:has(.w3mis:not([hidden])) .w3hud>*:not(.w3spd){display:none!important}.w3ui.voa .w3hud,.w3ui.voa .w3gpsb,.w3ui.voa .w3n,.w3ui.vfala .w3top,.vfala .w3hud,.vfala .w3map,.vfala .w3gpsb,.vfala .w3pad,.vfala .w3n,.vfala .w3place,.vfala .w3mi,.vfala .w3dog,.vfala .w3ami,.vfala .mc-mini,.vfala .w3nav,.vfala .w3help,.viaj .w3pad,.viaj .w3n,.viaj .mc-mini,.viaj .w3mi,.viaj .w3help,.ved .w3top,.ved .w3hud,.ved .w3map,.ved .w3gpsb,.ved .w3pad,.ved .w3n,.ved .w3place,.ved .w3mis,.ved .w3mi,.ved .mc-mini,.ved .w3nav,.ved .w3help{display:none!important}.cbb{position:absolute;right:8px;top:calc(50% - 160px);display:grid;grid-auto-flow:column;grid-template-rows:repeat(6,46px);direction:rtl;gap:7px;z-index:6;pointer-events:auto}.cbb button{width:46px;height:46px;min-height:46px;border:0;border-radius:15px;background:#14181dcc;font-size:21px;padding:0;color:#fff}.cbb button.on{background:#f2c230}.w3mi.so{display:none!important}.dntr .w3mi{bottom:auto;top:176px;max-width:calc(100% - 200px)}.dntr .w3mi.so{display:none}.dntr .w3spd,.dntr .w3hp,.dntr .w3fuel{display:none!important}.ofoc .cbb{display:none!important}.ofoc .w3pad,.ofoc .w3n,.ofoc .mc-mini,.ofoc .w3mi,.ofoc .w3help,.ofoc .w3nav,.ofoc .w3gpsb,.ofoc .w3hud,.ofoc .w3map,.ofoc .w3top{display:none!important}.ofoc .w3place{top:auto;bottom:calc(26px + env(safe-area-inset-bottom))}.vcab .w3hp,.vcab .w3fuel,.vcab .w3spd,.vcab .w3nit,.vcab .w3gpsb,.vcab .w3help,.vsent .w3pad,.vsent .w3n,.vsent .mc-mini{display:none!important}.vcab .w3place{top:auto;bottom:calc(200px + env(safe-area-inset-bottom));max-width:96%}.vfala .w3pan{max-height:50vh;bottom:calc(12px + env(safe-area-inset-bottom))}.viaj .w3place{top:auto;bottom:calc(16px + env(safe-area-inset-bottom))}.vsent .w3place{bottom:calc(14px + env(safe-area-inset-bottom))}.vcab .w3place button{font-size:12.5px;padding:8px 11px;min-height:40px}.vcab .w3place button[disabled]{flex-basis:100%;background:#0b1c2ccc;color:#fff;border-color:#ffffff40;box-shadow:none;opacity:1;min-height:0;padding:6px 10px}.vpas .w3pad,.w3ui.voa .w3help{display:none!important}.w3n.cor{background:#2f8a4a!important;border-color:#fff!important}.w3toast{white-space:normal!important;width:max-content;overflow:visible!important;line-height:1.25;text-align:center}.w3ui.voa .w3toast{top:auto!important;bottom:calc(210px + env(safe-area-inset-bottom))!important}.w3hud{position:absolute;left:12px;top:calc(106px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:6px}.w3spd{background:#0008;border-radius:12px;padding:4px 10px;display:flex;align-items:baseline;gap:4px}.w3spd b{font:900 22px 'Russo One',Nunito,system-ui;font-variant-numeric:tabular-nums}.w3spd small{opacity:.8}
  .w3hp,.w3nit{width:120px;height:9px;background:#0008;border-radius:9px;overflow:hidden}.w3hp i{display:block;height:100%;background:#5fd36a;width:100%}.w3nit i{display:block;height:100%;background:#ff7a1a;width:100%}
  .w3map{position:absolute;right:10px;top:calc(10px + env(safe-area-inset-top));width:124px;height:124px;border-radius:14px;background:#2e4a22cc;border:2px solid #fbf3df88}
  .w3grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:44vh;overflow-y:auto;touch-action:pan-y;width:min(94vw,560px)}.w3grid button{font-size:13px!important;padding:6px 8px!important;touch-action:pan-y!important}.w3place{position:absolute;left:50%;top:calc(222px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:max-content;max-width:94vw;max-height:46vh;overflow-y:auto;pointer-events:auto}.w3place button{background:#f2c230;color:#2e1d10;border:3px solid #3b2412;border-radius:14px;padding:10px 14px;font:900 15px Nunito,system-ui;box-shadow:0 4px 0 #3b2412}
  .w3place button.alt{background:#fbf3df}.w3place button.job{background:#6ec8ff}.w3place button.red{background:#e0302a;color:#fff}.w3place button[disabled]{opacity:.85}
  .w3mis{position:absolute;left:10px;right:10px;top:calc(140px + env(safe-area-inset-top));margin:0 auto;max-width:420px;background:#0b2a3acc;border:2px solid #6ec8ff;border-radius:14px;padding:8px 12px;font:800 15px Nunito,system-ui;text-align:center}.w3mis small{display:block;font-weight:700;opacity:.85;font-size:13px}.w3mis .bar{height:7px;background:#ffffff33;border-radius:7px;margin-top:6px;overflow:hidden}.w3mis .bar i{display:block;height:100%;background:#6ec8ff}.w3toast{position:absolute;left:50%;top:17%;transform:translateX(-50%);background:#000a;padding:8px 14px;border-radius:12px;font:900 18px Nunito,system-ui;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}
  .w3pad{position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));display:flex;gap:10px;align-items:flex-end}.w3l{left:14px}.w3r{right:14px}
  .w3pad button{width:76px;height:76px;border-radius:50%;background:#ffffff2e;border:3px solid #ffffff99;color:#fff;font:900 28px system-ui;backdrop-filter:blur(3px)}.w3pad button.on{background:#ffffff77}.w3pad .w3g{width:90px;height:90px;background:#5f8a3a99}.w3n{position:absolute;right:24px;bottom:calc(126px + env(safe-area-inset-bottom));width:60px;height:60px;border-radius:50%;background:#ff7a1a66;border:3px solid #ffffff99;color:#fff;font:900 24px system-ui}.w3n.on{background:#ff7a1acc}@media (max-width:380px){.w3pad button{width:66px;height:66px}.w3pad .w3g{width:78px;height:78px}}
  .w3place[hidden],.w3mis[hidden],.w3toast[hidden],.w3gps[hidden],.w3nav[hidden]{display:none}
  .w3clk{font:900 13px Nunito;background:#0008;border-radius:9px;padding:2px 8px;align-self:flex-start}.w3gpsb{position:absolute;right:10px;top:calc(142px + env(safe-area-inset-top));width:124px;background:#06303ce6;border-color:#29d3ff}.w3fuel{display:flex;align-items:center;gap:4px;font-size:13px}.w3fuel div{width:100px;height:9px;background:#0008;border-radius:9px;overflow:hidden}.w3fuel i{display:block;height:100%;background:#f2c230;width:100%}
  .w3nav{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(112px + env(safe-area-inset-bottom));background:#06303ccc;border:2px solid #29d3ff;border-radius:999px;padding:6px 14px;font:900 14px Nunito,system-ui;white-space:nowrap;max-width:70vw;overflow:hidden;text-overflow:ellipsis}
  .w3pan{position:absolute;left:8px;right:8px;bottom:calc(140px + env(safe-area-inset-bottom));max-height:62vh;overflow:auto;background:#1b120bf2;border:2px solid #fbf3df66;border-radius:18px;padding:10px;pointer-events:auto;z-index:6;color:#fbf3df;font-family:Nunito,Arial,sans-serif}.w3pan .ph{display:flex;justify-content:flex-end}.w3pan h3{margin:2px 0 4px;font-size:17px}.w3pan .pm{font-size:12px;opacity:.85;margin:2px 0 8px}.w3pan .pc{background:#3a2a1c;border-radius:12px;padding:8px;margin:6px 0;display:flex;flex-direction:column;gap:5px}.w3pan .pc small{opacity:.8;font-size:12px}.w3pan .pc{flex:1 1 100%;box-sizing:border-box}.w3pan h3,.w3pan .pm{flex:1 1 100%}.w3pan .pc button{flex:none;min-height:46px;border:0;border-radius:10px;padding:9px;font-weight:800;background:#f2c230;color:#2b1d14;font-family:inherit}.w3pan .pc button.alt2{background:#6ec8ff}.w3pan .pc button.dim{opacity:.55}.w3pan .gx{background:#fbf3df;border:0;border-radius:10px;padding:6px 10px;font-weight:800}.w3gps{position:absolute;inset:calc(8px + env(safe-area-inset-top)) 8px calc(8px + env(safe-area-inset-bottom));background:#1b120bf2;border:2px solid #fbf3df66;border-radius:18px;display:flex;flex-direction:column;gap:8px;padding:10px;pointer-events:auto;overflow:hidden;z-index:5}
  .w3gps .gh{display:flex;gap:6px;align-items:center}.w3gps .gh b{flex:1;font:900 17px Nunito}.w3gps .gx{background:#fbf3df;color:#2e1d10;border:0;border-radius:999px;padding:8px 12px;font:800 13px Nunito}
  .w3gps canvas{height:46vh;width:100%;border-radius:12px;background:#6f9a46;touch-action:none;flex:0 0 auto}.w3gps .gmh{display:flex;gap:6px;align-items:center;justify-content:center;color:#fbf3df;font-size:12px;flex:0 0 auto}.w3gps .gmh button{background:#3a2a1c;color:#fff;border:1px solid #fbf3df55;border-radius:10px;min-width:38px;height:32px;font-size:18px}.gmcw:empty{display:none}.gmc{background:#3a2a1c;border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:5px}.gmc .gh b{font-size:15px}.w3map{cursor:pointer;pointer-events:auto}.w3gps .gl{overflow-y:auto;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;padding-bottom:6px;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.w3gps .gl button,.w3gps .gl .gi{touch-action:pan-y;flex:0 0 auto}.w3gps .gi[hidden],.w3gps h4[hidden]{display:none}.w3gps .gq,.w3gps .gbn{width:100%;padding:10px 12px;border-radius:12px;border:0;font:700 15px Nunito;background:#fbf3df;color:#2e1d10}.w3gps .gb{display:flex;gap:6px}.w3gps .gmcw{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}.w3gps .gmcw:empty{display:none}.w3gps .gmc,.w3gps .gmc button,.w3gps .gmcw *{touch-action:pan-y!important}.w3gps:has(.gmc) .gl,.w3gps:has(.gmc) .gq,.w3gps:has(.gmc) .gb{display:none}.w3gps:has(.gmc) canvas{height:32vh}.w3pan{touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.w3pan button,.w3pan *{touch-action:pan-y!important}.w3gps .gb .gbn{flex:1}.w3gps h4{margin:8px 0 2px;font:900 14px Nunito;color:#f2c230}
  .w3gps .gi{display:flex;align-items:center;gap:8px;text-align:left;background:#fbf3df;color:#2e1d10;border:0;border-radius:12px;padding:9px 11px;font:700 14px Nunito;min-height:44px}.w3gps .gi b{flex:1}.w3gps .gi small{opacity:.7;font-weight:800}.w3gps .gi.dim{opacity:.6}.w3help{position:absolute;bottom:4px;left:0;right:0;text-align:center;font:700 11px Nunito;opacity:.7;margin:0}@media (hover:none){.w3help{display:none}}`;
  el.appendChild(st);
  const q = s => ui.querySelector(s);
  G.ui = { root: ui, spd: q('.w3spd b'), hp: q('.w3hp i'), nit: q('.w3nit i'), fuel: q('.w3fuel i'), fuelI: q('.w3fuel span'), clk: q('.w3clk'), nav: q('.w3nav'), gps: q('.w3gps'), map: q('.w3map'), place: q('.w3place'), toast: q('.w3toast'), nb: q('.w3n'), mis: q('.w3mis') };
  G.ui.nb.addEventListener('click', () => { if (G.car.mode === 'foot') { G.correr = !G.correr; toast(G.correr ? '🏃 Correndo' : '🚶 Andando', 700); } }); mapTouch(); ui.querySelectorAll('[data-k]').forEach(b => { const k = b.dataset.k, on = v => e => { e.preventDefault(); K['t' + k] = v; b.classList.toggle('on', v); }; b.addEventListener('pointerdown', on(true)); ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, on(false))); });
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; AU.sfx('ui');
    if (a === 'sair') H.close(); else if (a === 'cam') AB.CB.troca(); else if ((a === 'farm' || a === 'city') && G.mis) toast('Termine ou desista do trabalho primeiro', 1300); else if (a === 'farm' && G.myFarm) AB.CD.viaja({ x: G.myFarm.x, z: G.myFarm.z, n: 'sua fazenda', e: '🏡' }); else if (a === 'city') { const o = G.pads.find(p => p.kind === 'oficina') || { x: 20, z: G.zR }; AB.CD.viaja({ x: o.x, z: o.z, n: 'o centro da cidade', e: '🏙️' }); }
    else act(a, b.dataset.i, b.dataset.x); });
  G.onKey = e => { const d = e.type === 'keydown'; const m = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brk', KeyS: 'brk', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: G.car && G.car.mode === 'foot' ? 'x9' : 'hand', KeyN: 'nitro', ShiftLeft: 'nitro' }[e.code]; if (m) { K[m] = d; e.preventDefault(); } if (d && e.code === 'KeyC') AB.CB.troca(); if (d && e.code === 'Enter') { const b = G.ui.place.querySelector('button'); b && b.click(); } };
  addEventListener('keydown', G.onKey); addEventListener('keyup', G.onKey);
}
function teleport(x, z, h) { const c = G.car; c.x = x; c.z = z; c.h = h; c.v = 0; c.vs = 0; c.air = false; c.y = null; c.vy = 0; if (x > -20000) G.cp.set(x - Math.cos(h) * 20, terrainH(x, z) + 9, z - Math.sin(h) * 20); else G.cp.set(x - Math.cos(h) * 11, 6, z - Math.sin(h) * 11); AU.sfx('respawn'); }
function act(a, i, x) {
  if (a === 'busff') { if (G.busRide) G.busRide.sp = G.busRide.sp > 100 ? 60 : 180; return; }
  if (transAct(a, i, x)) return;
  if (G.car.mode === 'foot' && ['job', 'rjob', 'ride', 'fill', 'galao', 'tow', 'repair'].includes(a)) footOff(true);
  const c = G.car;
  if (a === 'ab') { AB.act(x, i); return; } if (a === 'gps') { gpsOpen(); return; }
  if (a === 'treta') { if (H.treta) H.treta(); return; }
  if (a === 'xg') { if (H.game) H.game(x); return; }
  if (a === 'phone') { if (H.phone) H.phone('home'); return; } if (a === 'menu') { if (H.menu) H.menu(); return; }
  if (a === 'guincho') { const r = towCall(+(x || 0)); if (!r.ok) { toast(r.msg, 2200); if (r.need && H.phone) H.phone('banco', { need: r.need, from: 'o guincho' }); } G.placeH = null; return; }
  if (a === 'guinchos') { if (H.phone) H.phone('sos'); return; }
  if (a === 'panx') { panel(null); return; } if (a === 'dlo') { dealerPanel(x); return; } if (a === 'ago') { agencyPanel(x); return; }
  if (a === 'j2') { const [k, tw] = x.split('|'); startJob2(k, tw); return; }
  if (a === 'dl') { const [id, k, how] = x.split('|'), r = H.dealerAct(id, k, how); toast(r.msg || '', 2600); AU.sfx(r.ok ? 'buy' : 'lose'); if (r.ok && r.rebuild) { panel(null); const c = G.car; keep.car = { x: c.x, z: c.z, h: c.h }; setTimeout(() => H.reopen(), 900); } else if (r.ok) dealerPanel(id); return; }
  if (a === 'lz') { lzEnter(x); return; } if (a === 'lzout') { lzExit(); return; } if (a === 'mgx') { if (G.mg && G.mg.k === 'jogo') matchEnd(false); else { if (G.mg && G.mg.ball) G.root.remove(G.mg.ball); G.mg = null; } G.camOv = null; if (G.meW) G.meW.visible = G.car.mode === 'foot'; return; }
  if (a === 'mgg') { golfHit(x); return; } if (a === 'mgr') { rallyHit(); return; }
  if (a === 'dance') { if (G.meW) { G.meW.pose = G.meW.pose === 'dance' ? null : 'dance'; if (G.meW.pose) toast('💃 Mandando ver na pista!', 1200); } G.placeH = null; return; }
  if (a === 'tiro') { if (pay(10)) shootStart(); return; }
  if (a === 'mallbuy') { if (pay(5)) { const it = ['🍦 um sorvete de morango', '🧢 um boné novo', '🎧 fones de ouvido', '🍔 um lanche', '🎲 um jogo de tabuleiro', '🌸 um perfume', '📖 um livro de aventura', '🧸 um ursinho'][+x] || '🛍️ uma lembrancinha'; AB.MO.ganha({ 0: 'sorvete', 3: 'burger', 6: 'livro', 7: 'urso' }[+x] || 'presente'); } return; }
  if (a === 'bmz') { const V = G.bm; if (!V) return; const k = +i; if (k === 0) { V.cx = G.car.x; V.cz = G.car.z; V.s = V.s0 * 4; } else V.s = clamp(V.s * (k > 0 ? 1.6 : 1 / 1.6), V.s0 * .8, V.s0 * 40); drawBigMap(); return; }
  if (a === 'bairro') { const inp = G.ui.gps.querySelector('.gbn'), n = (inp.value || '').trim().slice(0, 22); if (!n) { toast('Digite o nome do bairro', 1200); inp.focus(); return; } const r = H.addBairro ? H.addBairro({ n, x: Math.round(c.x), z: Math.round(c.z) }) : null; if (r && r.ok) { (G.D.bairros = G.D.bairros || []).push({ n, x: c.x, z: c.z }); label(G.root, c.x, 18, c.z, '🏘️', n, 'bairro', 1.1); inp.value = ''; AU.sfx('coin'); toast('🏘️ Bairro ' + n + ' criado! Já aparece no GPS', 1800); gpsOpen(); } else toast((r && r.msg) || 'Não deu para nomear aqui', 1500); return; } if (a === 'gpsx') { G.ui.gps.hidden = true; G.gpsPanel = false; return; } if (a === 'gpsoff') { gpsOff(); G.ui.gps.hidden = true; G.gpsPanel = false; toast('🧭 Rota cancelada', 900); return; }
  if (a === 'gpsgo') { const t = G.gpsList[+i]; if (t && AB.CD.escolhendo()) { AB.act('cdpt|' + t.x + ',' + t.z + '|' + i); return; } if (t) { gpsGo(t); drawBigMap(); G.ui.gps.hidden = true; G.gpsPanel = false; } return; }
  if (a === 'fill') { const p = G.pads[+i], inf = H.posto(p.id), q = Math.round((1 - c.fuel) * c.tankL), cost = inf.mine ? 0 : Math.ceil(q * inf.price); if (H.charge(cost, inf.t === 'ev' ? 'Recarga elétrica' : 'Combustível')) { c.fuel = 1; G.fw1 = G.fw2 = G.fw3 = 0; H.saveCar({ fuel: 1 }); H.postoSale && H.postoSale(p.id, cost); AU.sfx(c.ev ? 'heal' : 'pour'); toast(c.ev ? `🔋 Bateria cheia! ${cost ? '−💰' + cost : ''}` : `⛽ Tanque cheio! ${cost ? '−💰' + cost : ''}`, 1600); } else toast('Falta dinheiro (💰' + cost + ')', 1500); G.placeH = null; return; }
  if (a === 'galao') { const cost = 8; if (H.charge(cost, c.ev ? 'Carga de emergência' : 'Galão de gasolina')) { c.fuel = Math.min(1, c.fuel + .15); G.fw3 = 0; AU.sfx('pour'); toast(c.ev ? '🔋 Carga de emergência: +15%' : '🛢️ Galão: +15% no tanque. Vá a um posto!', 2000); } else toast('Falta dinheiro (💰8)', 1400); G.placeH = null; return; }
  if (a === 'ride') { startRide(x, G.pads[+i]); return; } if (a === 'land') { rideLand(x); return; }
  if (a === 'multa') { const m = H.payFines(); toast(m, 2200); AU.sfx('coin'); G.placeH = null; return; }
  if (a === 'foot') { if (G.car.mode === 'foot') { if (AB.LU.dentro() || AB.LU.caindo()) { toast('Saia primeiro para pegar o carro.', 1200); return; } footOff(); } else if (!AB.LU.pula()) footOn(); return; }
  if (a === 'fs') { const [op, arg] = String(x).split('|'); const r = H.fishAct(op, arg); toast(r.msg || '', 2200); AU.sfx(r.ok ? 'coin' : 'lose'); fishRefresh(); G.placeH = null; return; }
  if (a === 'boatgo') { startOwnBoat(G.pads[+i]); return; }
  if (a === 'vara') { rodStart(); return; } if (a === 'puxar') { rodPull(); return; } if (a === 'rodx') { rodEnd(); return; }
  if (a === 'netset') { const c2 = G.car, zn = fishZone(c2.x, c2.z); const r = H.fishAct('netSet', { x: c2.x, z: c2.z, zone: zn }); toast(r.msg || '', 2200); AU.sfx(r.ok ? 'join' : 'lose'); if (r.ok) emit(c2.x, .6, c2.z, 12, '#bfe8ff', 0, 4, 0, 5, .6); fishRefresh(); G.placeH = null; return; }
  if (a === 'netget') { const r = H.fishAct('netGet', +x); toast(r.msg || '', 2400); AU.sfx(r.ok ? 'coin' : 'lose'); fishRefresh(); G.placeH = null; return; }
  if (a === 'fland') { endRide(G.fdock.x, G.fdock.z + 14, Math.PI / 2); toast('⚓ Barco na doca. Venda o peixe no Mercado do Peixe!', 2000); return; }
  if (a === 'pk') { const p = G.pads[+i]; if (p) pkAct(p, x); G.placeH = null; return; }
  if (a === 'pkx') { pkRideEnd('Você saiu do brinquedo.'); return; }
  if (a === 'rjob') { startRegMission(G.pads[+i]); G.placeH = null; return; }
  if (a === 'garagem') { H.saveCar({ hp: c.hp, fuel: c.fuel }); keep.car = { x: c.x, z: c.z, h: c.h }; H.garagem(); return; }
  if (a === 'rg') { const p = G.pads[+i], r = p.kind === 'posto' ? H.postoAct(p.id, x) : p.kind === 'shop' ? H.shopAct(x) : p.kind === 'export' ? H.exportAct() : p.kind === 'blot' ? H.bairroAct('lot', p.id, x) : p.kind === 'bshop' ? H.bairroAct('shop', p.k, x) : p.kind === 'vila' ? H.vilaAct(p.vid, x) : (p.kind === 'obra' || p.kind === 'lazer' || p.kind === 'mallshop') ? H.distAct(p.lk || 'shopping', x) : H.regAct(p.ci, x); toast(r.msg || '', 2600); AU.sfx(r.ok ? 'buy' : 'lose'); if (r.ok && r.rebuild) { keep.car = { x: c.x, z: c.z, h: c.h }; H.saveCar({ hp: c.hp, fuel: c.fuel }); setTimeout(() => H.reopen(), 900); } G.placeH = null; return; }
  if (a === 'enter') { const p = G.pads[+i]; if (!p) return; keep.car = { x: c.x, z: c.z, h: c.h }; H.saveCar({ hp: c.hp }); H.enter(p); }
  else if (a === 'repair') { const cost = Math.ceil((100 - c.hp) / 4); if (H.charge(cost, 'Conserto do carro')) { c.hp = 100; c.broke = false; DMG.reset(c); AU.sfx('heal'); toast('🔧 Carro novo em folha! −💰' + cost, 1600); H.saveCar({ hp: 100 }); } else toast('Sem dinheiro para o conserto (💰' + cost + ')', 1600); }
  else if (a === 'tow') { const cost = 15 + Math.ceil((100 - c.hp) / 4); if (H.charge(cost, 'Guincho e conserto')) { const o = G.pads.find(p => p.kind === 'oficina'); if (o) teleport(o.x, o.z, 0); c.hp = 100; c.broke = false; DMG.reset(c); AU.sfx('siren'); toast('🚨 O guincho levou e consertou: −💰' + cost, 1800); H.saveCar({ hp: 100 }); } else toast('Sem dinheiro para o guincho (💰' + cost + ')', 1600); }
  else if (a === 'nao') { G.dismiss = +i; }
  else if (a === 'buy') { const p = G.pads[+i], r = H.buyLot(p.key); toast(r.msg || '', 2600); if (r.ok) { AU.sfx('buy'); keep.car = { x: c.x, z: c.z, h: c.h }; setTimeout(() => H.reopen(), 900); } else AU.sfx('lose'); }
  else if (a === 'job') { const p = G.pads[+i]; startMission(p.job, p); }
  else if (a === 'quit') endMission(false);
  else if (a === 'undo') roadUndo();
  else if (a === 'demo') { G.mis.demo = !G.mis.demo; G.placeH = ''; toast(G.mis.demo ? '🧨 Modo demolir: passe por cima das suas estradas para tirar' : '🛣️ Modo asfaltar', 1600); }
  else if (a === 'fim') endMission(true);
  if (G) G.placeH = null;
}
function hudStep() {
  const c = G.car, u = G.ui; u.spd.textContent = Math.round(Math.abs(c.v) * (c.mode === 'maq' ? 2.057 : 1.6)); u.hp.style.width = c.hp + '%'; u.hp.style.background = c.hp > 60 ? '#5fd36a' : c.hp > 30 ? '#f2c230' : '#e0302a';
  u.nit.parentNode.style.display = c.st.turbo.mult ? '' : 'none'; { const pe = c.mode === 'foot'; u.nb.style.display = pe || c.st.turbo.mult ? '' : 'none'; const tx = pe ? '🏃' : '🔥'; if (u.nb.textContent !== tx) { u.nb.textContent = tx; u.nb.setAttribute('aria-label', pe ? 'Correr' : 'Nitro'); } u.nb.classList.toggle('cor', pe && !!G.correr); } u.nit.style.width = (c.turboT > 0 ? c.turboT / c.st.turbo.dur : c.turboC) * 100 + '%';
  if (u.fuel) { u.fuel.parentNode.parentNode.style.display = c.fuel == null && !G.own ? 'none' : ''; const f = G.own || c.fuel == null ? 1 : c.fuel; u.fuel.style.width = f * 100 + '%'; u.fuel.style.background = f > .25 ? (c.ev ? '#2fb86a' : '#f2c230') : f > .1 ? '#e8781e' : '#e0302a'; u.fuelI.textContent = c.ev ? '🔋' : '⛽'; }
  const nv = G.gps && G.gps.left != null ? `🧭 ${G.gps.dst.e || ''} ${G.gps.dst.n} · ${km(G.gps.left)}` : ''; if (nv !== G.navH) { G.navH = nv; u.nav.textContent = nv; u.nav.hidden = !nv; }
  // faixa de parar
  let h = ''; const slow = Math.abs(c.v) < 9;
  const pi = G.pads.findIndex(p => Math.hypot(p.x - c.x, p.z - c.z) < p.r);
  if (pi < 0) G.dismiss = -1;
  const abh = AB.hud(); if (abh) { h = abh; }
  else if (G.mg) { h = G.mg.btns(); }
  else if (G.pkRide) { h = pkRideBtns(); }
  else if (G.trainRide || G.busRide || G.taxi) { h = rideHud(); }
  else if (G.ride) { h = rideBtns(); }
  else if (G.vara && G.car.mode === 'foot') { h = footBtns(); }
  else if (G.mis) { h = AB.FT.operando() ? AB.FT.pe() : AB.FT.pe() + (G.mis.btns ? G.mis.btns() : ''); }
  else if (pi >= 0 && slow && G.dismiss !== pi) { const p = G.pads[pi];
    if (p.kind === 'ab') h = AB.padBtns(p, pi);
    else if (p.kind.startsWith('pk')) h = pkBtns(p, pi);
    else if (['fishmk', 'fishdock', 'feiraP'].includes(p.kind)) h = fishPadBtns(p, pi);
    else if (['trem', 'bus', 'feiraAn'].includes(p.kind)) h = transBtns(p, pi);
    else if (['posto', 'regcity', 'regjob', 'cais', 'heli', 'aero', 'shop', 'export', 'blot', 'bshop', 'vila', 'treta', 'xgame'].includes(p.kind)) h = regBtns(p, pi);
    else if (['obra', 'lazer', 'isair', 'mallshop', 'pista', 'tiro', 'zooinfo'].includes(p.kind)) h = lzBtns(p, pi);
    else if (p.kind === 'conc') h = `<button class="job" data-a="dlo" data-x="${p.did}">${p.emoji} Ver os carros · ${p.name}</button>`;
    else if (p.kind === 'agencia') h = `<button class="job" data-a="ago" data-x="${p.town}">💼 Agência de empregos: ver trabalhos</button>`;
    else if (p.kind === 'sale') h = `<button data-a="buy" data-i="${pi}">🏷️ Comprar este terreno · 💰${p.price}</button><button class="alt" data-a="nao" data-i="${pi}">Agora não</button>`;
    else {
      if (p.kind === 'farm' && G.myFarm && Math.hypot(p.x - G.myFarm.x, p.z - G.myFarm.z) < 6) h += `<button data-a="garagem">🚗 Abrir a garagem</button>`; else if (p.kind === 'farm') h += `<button class="job" data-a="ab" data-x="vzcasa|${p.pi}">🏡 Visitar a casa</button>`;
      if (p.kind !== 'job') h += `<button data-a="enter" data-i="${pi}">${p.emoji || '🚪'} Entrar: ${p.name}</button>`;
      if (p.job) { const J = H.jobs()[p.job], inf = H.jobInfo(p.job, p.key); h += inf.ok ? `<button class="job" data-a="job" data-i="${pi}">💼 Trabalhar: ${J.e} ${J.n}</button>` : `<button class="alt" disabled>${J.e} ${inf.why}</button>`; }
      if (p.key === '8,7') { const f = H.fines(); if (f.total) h += `<button class="red" data-a="multa">🧾 Pagar ${f.n} multa${f.n > 1 ? 's' : ''} · 💰${f.total}</button>`; }
      h += `<button class="alt" data-a="nao" data-i="${pi}">Agora não</button>`;
    } }
  else if (pi >= 0 && !G.mis && G.dismiss !== pi) h = `<button class="alt" disabled>Pare em cima da faixa</button>`;
  if (pi >= 0 && slow && G.dismiss !== pi && h && !abh && !G.mis && !G.mg && !G.ride && !G.pkRide) h = AB.extra(G.pads[pi]) + h; if (!abh && !G.mis && !G.pkRide && !G.trainRide && !G.busRide) { const e = AB.pe(); if (e) h = e + h; }
  if ((!h || (c.mode === 'foot' && pi < 0 && !abh)) && c.mode === 'foot' && !G.mis && !G.pkRide && !G.trainRide && !G.busRide && !G.mg && !AB.CG.oc()) { const f = footBtns(); if (!h.includes(f)) h = h + f; }
  if (!abh && !AB.CG.oc() && c.mode === 'foot' && pi >= 0 && G.parked && Math.hypot(G.parked.x - c.x, G.parked.z - c.z) < 14 && !G.mis && !h.includes('data-a="foot"')) h = `<button data-a="foot">🚗 Entrar no carro</button>` + h;
  if (!G.mis && c.mode !== 'foot' && !G.own && (c.fuel != null && c.fuel <= 0.001) && !AB.MC.parado() && !AB.MC.ocupado()) { const tl = towList(), b0 = tl.find(t => t.ok);
    if (b0) h += `<button class="red" data-a="guincho" data-x="${tl.indexOf(b0)}">🚨 Guincho: ${b0.n.replace('Guincho ', '').replace(/^· |^de /, '')} · ${b0.km} · 💰${b0.pr}</button>`;
    h += `<button class="alt" data-a="guinchos">📱 Ver outros guinchos</button>`;
    if (c.hp > 0) h += `<button data-a="galao">${c.ev ? '🔋 Carga de emergência' : '🛢️ Pedir galão'} (💰8 · +15%)</button>`; }
  // missão: texto, cronômetro
  const mt = G.mis ? G.mis.text() : ''; if (mt !== G.misH) { G.misH = mt; u.mis.innerHTML = mt; u.mis.hidden = !mt; }
  h += AB.MQ.hudCarro();
  if (h !== G.placeH) { G.placeH = h; u.place.innerHTML = h; u.place.hidden = !h; }
  // minimapa
  { const m = u.map, g = m.getContext('2d'), S0 = 150, c = G.foco || G.car, voa = (G.ui.root.classList.toggle('voa', AB.VO.voando()), G.ui.root.classList.toggle('vcab', !!G.foco && !G.ed), G.ui.root.classList.toggle('ved', !!G.ed), G.ui.root.classList.toggle('viaj', AB.CD.viajando()), G.ui.root.classList.toggle('vsent', !!(G.foco && AB.LU.sentado())), AB.VO.voando() || !!G.foco), sc = voa ? .07 : .28, cx = c.x, cz = c.z; g.clearRect(0, 0, S0, S0); g.save(); g.translate(S0 / 2, S0 / 2); g.rotate(-c.h - Math.PI / 2); g.scale(sc, sc); g.translate(-cx, -cz);
  { try { const B = AB.LE.MB, R0 = AB.LE.mapaRelevo(); g.drawImage(R0, B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0); } catch (e) { console.warn(e); } }
  try { AB.OE.mapa(g, x => x, z => z, 1); } catch (e) { console.warn(e); }
  g.fillStyle = '#4fa3d8'; g.fillRect(G.D.CN * T + 8, -3000, 142, 3080 + G.D.rows * T); if (G.forestZ0 && !voa) { g.fillStyle = '#3f6a2a'; g.fillRect(-3000, G.forestZ0 - 150, 7000, 4000); } g.fillStyle = '#c9c4b6'; g.fillRect(0, 0, G.D.CN * T, G.D.rows * T);
  g.strokeStyle = '#6d7076'; g.lineWidth = T; G.roadsAx.forEach(a => { g.beginPath(); if (a.v) { g.moveTo(a.c, a.a); g.lineTo(a.c, a.b); } else { g.moveTo(a.a, a.c); g.lineTo(a.b, a.c); } g.stroke(); });
  if (G.riverPts) { g.save(); g.strokeStyle = '#3f93cf'; g.lineWidth = 32; g.beginPath(); G.riverPts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); g.restore(); }
  { const P = AB.OE.pistaMapa(); if (P) { g.save(); g.strokeStyle = '#a07a50'; g.lineWidth = 24; g.beginPath(); P.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); g.restore(); } }
  [G.hw].concat(G.lines || []).forEach(pl => { g.beginPath(); pl.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); });
  if (G.gps) { g.strokeStyle = '#29d3ff'; g.lineWidth = 16; g.beginPath(); G.gps.pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); }
  G.pads.forEach(p => { if (p.kind === 'sale') return; if (p.nogps) return; g.fillStyle = p.kind === 'ab' ? '#ff8ad8' : p.kind === 'farm' ? '#7fdc5a' : p.kind === 'posto' ? '#e0302a' : (p.job || p.kind === 'regjob') ? '#6ec8ff' : '#f2c230'; g.beginPath(); g.arc(p.x, p.z, 14, 0, 7); g.fill(); });
  g.fillStyle = '#6d7076'; G.tiles.forEach((m, k) => { const [a, b] = k.split(',').map(Number); g.fillRect(a * T, b * T, T, T); });
  const tg = G.mis && G.mis.cur && G.mis.cur(); if (tg) { g.fillStyle = '#ff3b3b'; g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(tg.x, tg.z, 30, 0, 7); g.fill(); g.stroke(); }
  if (voa) { AB.LE.AER.forEach(a => { g.fillStyle = '#29d3ff'; g.strokeStyle = '#fff'; g.lineWidth = 20; g.beginPath(); g.arc(a.x, a.z, 75, 0, 7); g.fill(); g.stroke(); }); const v = AB.VO.alvo(); if (v) { g.strokeStyle = '#ff3b3b'; g.lineWidth = 26; g.setLineDash([80, 60]); g.beginPath(); g.moveTo(c.x, c.z); g.lineTo(v.x, v.z); g.stroke(); g.setLineDash([]); } }
  g.restore(); if (AB.VO.mini(g, S0)) return; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(S0 / 2, S0 / 2 - 9); g.lineTo(S0 / 2 + 6, S0 / 2 + 7); g.lineTo(S0 / 2 - 6, S0 / 2 + 7); g.closePath(); g.fill(); g.stroke();
  }
}


/* ---------------- partículas (água, lixo, fumaça) ---------------- */
function fxInit(root) { const n = 500, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, vertexColors: true, transparent: true, depthWrite: false, alphaTest: .03, map: MATS.fxT || (MATS.fxT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 3, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })()) })); pts.frustumCulled = false; root.add(pts); G.fx = { pts, n, p: Array.from({ length: n }, () => ({ t: 0 })), k: 0 }; }
const FXC = new THREE.Color();
function emit(x, y, z, n, col, vx = 0, vy = 6, vz = 0, spread = 6, life = .9, grav = 30) { const F = G.fx; for (let i = 0; i < n; i++) { const p = F.p[F.k = (F.k + 1) % F.n]; FXC.set(col); Object.assign(p, { x, y, z, vx: vx + (Math.random() - .5) * spread, vy: vy + Math.random() * spread * .5, vz: vz + (Math.random() - .5) * spread, t: life * (.6 + Math.random() * .6), r: FXC.r, g: FXC.g, b: FXC.b, gr: grav }); } }
function fxStep(dt) { const F = G.fx; if (!F) return; const pa = F.pts.geometry.attributes.position, ca = F.pts.geometry.attributes.color;
  F.p.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .2) { p.y = .2; p.vy *= -.2; } pa.setXYZ(i, p.x, p.y, p.z); ca.setXYZ(i, p.r, p.g, p.b); } else pa.setXYZ(i, 0, -999, 0); });
  pa.needsUpdate = true; ca.needsUpdate = true; }

/* ---------------- lugares de trabalho ---------------- */
function aterro(root, D) {
  const ax = -120, az = G.zR + T / 2 + 66; G.aterro = { x: ax, z: az };
  const dm = std({ map: dirtTex() }); ribbon(root, [[ax, G.zR + T / 2], [ax, az - 30]], 16, dm, .07);
  [[-28, 8, 16, '#7a6248'], [6, 24, 20, '#8a7a62'], [30, 4, 14, '#6b5a44']].forEach(([a, b, r, c]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, r * .7, 9), mat('mnd' + c, { color: c, flatShading: true })); m.position.set(ax + a, r * .35, az + b); m.castShadow = true; root.add(m); G.circ.push({ x: ax + a, z: az + b, r: r * .85 }); });
  box(root, 14, 7, 10, '#c9c4b6', ax + 34, 0, az - 18); hip(root, 16, 4, 12, '#5b6b78', ax + 34, 7, az - 18); solid(ax + 34, az - 18, 14, 10);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(geo('bag', () => new THREE.SphereGeometry(1.2, 8, 6)), mat('bag', { color: '#2b2b2b', roughness: .5 })); m.position.set(ax - 10 + Math.random() * 30, .9, az + 12 + Math.random() * 20); root.add(m); }
  label(root, ax, 26, az, '🗑️', 'Aterro sanitário', 'coleta de 3 em 3 dias', 1);
  const px = ax, pz = G.zR + T / 2 + 14; const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🗑️ ATERRO', '#6ec8ff') })); m.rotation.x = -Math.PI / 2; m.position.set(px, .3, pz); root.add(m);
  G.pads.push({ x: px, z: pz, r: 13, kind: 'job', job: 'lixo', name: 'Aterro sanitário', emoji: '🗑️' });
}
function raceRoute(D) { const B = D.roadY[D.roadY.length - 1] * T + T / 2, R0 = D.roadX[D.roadX.length - 1] * T + T / 2, L0 = D.roadX[0] * T + T / 2, Tp = D.roadY[0] * T + T / 2; return [[L0 + 80, Tp], [R0, Tp], [R0, B], [L0, B], [L0, Tp], [L0 + 80, Tp]]; }
function raceStart(root, D) {
  const rt = raceRoute(D), [x, z] = rt[0];
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(4, T), std({ map: canvasTex(32, 256, (q, w, h) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 16; b++) { q.fillStyle = (a + b) % 2 ? '#111' : '#f4f4f4'; q.fillRect(a * 16, b * 16, 16, 16); } }) })); cl.rotation.x = -Math.PI / 2; cl.position.set(x, .3, z); root.add(cl);
  [-1, 1].forEach(sd => box(root, 1.2, 18, 1.2, '#e0302a', x, 0, z + sd * (T / 2 + 2)));
  const ban = new THREE.Mesh(new THREE.BoxGeometry(1, 4, T + 6), std({ map: canvasTex(512, 64, (q, w, h) => { q.fillStyle = '#111'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = 'bold 44px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('🏁 CORRIDA DE RUA', w / 2, h / 2 + 2); }) })); ban.position.set(x, 17, z); root.add(ban);
  const px = x - 26, pz = z - 11, m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🏁 LARGADA', '#6ec8ff') })); m.rotation.x = -Math.PI / 2; m.position.set(px, .32, pz); root.add(m);
  G.pads.push({ x: px, z: pz, r: 13, kind: 'job', job: 'corrida', name: 'Corrida de rua', emoji: '🏁' });
}
/* estradas do jogador (ficam salvas no jogo) e bairros que nascem ao lado delas */
let tileMat = null;
function tileOk(tx, tz) { const D = G.D; if (tx >= 0 && tx < D.CN && tz >= 0 && tz < D.rows) return false; if (tx >= D.CN) return false; return true; }
function layTileMesh(tx, tz) { tileMat = tileMat || std({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6d7076'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { const v = 40 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }), roughness: .85 });
  const m = new THREE.Mesh(geo('tile', () => new THREE.PlaneGeometry(T + .5, T + .5)), tileMat); m.rotation.x = -Math.PI / 2; m.position.set(tx * T + T / 2, .11, tz * T + T / 2); m.receiveShadow = true; G.root.add(m); G.tiles.set(tx + ',' + tz, m); }
function playerRoads(root, D) {
  const hs = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }, used = new Set();
  (D.roads || []).forEach(r => layTileMesh(r.x, r.z));
  (D.roads || []).forEach(r => { if (D.dayN - r.d < 12 || hs(r.x, r.z) > .42) return; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const nx = r.x + a, nz = r.z + b, k = nx + ',' + nz; if (G.tiles.has(k) || used.has(k) || !tileOk(nx, nz)) continue; used.add(k);
    const c = ['#e9d6b0', '#f2c6a0', '#cfe0c4', '#d8c8e8', '#f4e3a1'][Math.floor(hs(nx, nz) * 5)], x = nx * T + T / 2, z = nz * T + T / 2; box(root, 18, 10, 15, c, x, 0, z); gable(root, 18, 6, 15, '#a8432a', x, 10, z); solid(x, z, 18, 15); if (hs(nz, nx) < .5) tree(root, x + 14, z + 12, .9); break; } });
}

/* ---------------- veículos de trabalho ---------------- */
/* frota do Blender: corpo numa malha só, rodas separadas e a parte que se mexe (balão, caçamba, rolo) */
const FR9 = { entregas: ['#2f7f6a', [[3.3, 0], [-2.9, 1]]], lixo: ['#2f9a4c', [[3.3, 0], [-2.3, 1], [-4.45, 1]]], bombeiro: ['#c8202a', [[3.3, 0], [-2.9, 1]]], ambulancia: ['#f4f4f4', [[3.3, 0], [-2.9, 1]]], obra: ['#e8781e', [[3.3, 0], [-2.5, 1], [-4.75, 1]]], estrada: ['#f2b81e', [[-3, 1]]], carga: ['#1f5fa8', [[5.1, 0], [.2, 1], [-7.4, 1], [-9.6, 1]]], betoneira: ['#d8432a', [[3.3, 0], [-2.5, 1], [-4.75, 1]]], pipa: ['#2f86c8', [[3.3, 0], [-2.9, 1]]], tanque: ['#c8202a', [[3.3, 0], [-2.5, 1], [-4.75, 1]]], frigo: ['#2a8fc0', [[3.3, 0], [-2.9, 1]]], toras: ['#2f6b3f', [[3.3, 0], [-2.5, 1], [-4.75, 1]]], guincho: ['#f2a01e', [[3.3, 0], [-2.9, 1]]], munck: ['#4a5f8a', [[3.3, 0], [-2.5, 1], [-4.75, 1]]], cegonha: ['#8a2f3a', [[5.1, 0], [.4, 1], [-6.9, 1], [-9.1, 1]]], graos: ['#3f8a3a', [[3.3, 0], [-2.5, 1], [-4.75, 1]]], boiada: ['#b5562a', [[3.3, 0], [-2.5, 1], [-4.75, 1]]] };
function frotaModel(kind, cor) { const F = FR9[kind]; if (!F || !KIT['cm_' + kind] || !KIT.cm_r) return null; const col = cor || F[0], r = new THREE.Group(), g = new THREE.Group(), W4 = [], M = (n, t) => { const m = new THREE.Mesh(t ? tinted(n, col) : KIT[n], t ? KCAR : KM); m.castShadow = true; m.userData.noMerge = true; return m; }; r.add(g); g.add(M('cm_' + kind, 1)); r.userData = { wheels: W4, kind: '3d', cm: kind, corC: col }; const roda = (x, s, n, y = 1.05, z = n === 'cm_rd' ? 1.42 : 1.60) => { const w = new THREE.Group(), m = M(n); if (s < 0) m.rotation.y = Math.PI; w.add(m); w.position.set(x, y, s * z); w.rotation.order = 'YXZ'; w.userData.r = y; g.add(w); W4.push(w); }; F[1].forEach(([x, d]) => { roda(x, 1, d ? 'cm_rd' : 'cm_r'); roda(x, -1, d ? 'cm_rd' : 'cm_r'); });
  if (kind === 'estrada') { const w = new THREE.Group(); w.add(M('cm_rolo')); w.position.set(3.38, 1.55, 0); w.userData.r = 1.55; g.add(w); W4.push(w); }
  if (kind === 'obra') { const c = new THREE.Group(), q = M('cm_obra_c', 1); q.position.set(0, 0, 0); c.add(q); c.position.set(-5.9, 1.72, 0); g.add(c); r.userData.cacamba = c; const sand = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(2.9, 1.0, 1.55), std({ color: '#c9a56e' })); sand.position.set(3.1, 1.75, 0); sand.visible = false; c.add(sand); r.userData.cargo = sand; }
  if (kind === 'munck' && KIT.cm_munck_x) { const q = M('cm_munck_x'); g.add(q); r.userData.cargo = q; }
  if (kind === 'betoneira') { const c = new THREE.Group(), q = M('cm_balao', 1); c.position.set(-1.95, 3.95, 0); c.rotation.z = -.2; c.add(q); g.add(c); r.userData.balao = q; if (G && G.anim) G.anim.push(t => { q.rotation.x = t * 1.3; }); }
  if (kind === 'cegonha') { r.userData.carros = []; const CC = ['#c8202a', '#f2f2f2', '#2b5fb8', '#f2c230', '#1b1b1f', '#2f9a4c'], KK = ['hatch', 'seda', 'suv', 'hatch', 'fusca']; [[-1.4, 2.28], [-5.4, 2.28], [1.2, 5.34], [-3.0, 5.28], [-7.2, 5.22]].forEach(([x, y], i) => { const o = AB.CB.rua(KK[i], CC[i]); if (!o) return; o.scale.setScalar(.80); o.position.set(x, y, 0); g.add(o); r.userData.carros.push(o); }); }
  if (kind === 'bombeiro' && KIT.cm_bb_l1) { const N = (n, t, pai, x = 0, y = 0, z = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); if (n) q.add(M('cm_bb_' + n, t)); pai.add(q); return q; }; const torre = N('giro', 1, g, -4.2, 4.46), braco = N(null, 0, torre, 0, 1), l1 = N('l1', 1, braco), l2 = N('l2', 0, l1, .05, .06), l3 = N('l3', 0, l2, .05, .06), l4 = N('l4', 0, l3, .05, .06), cesta = N('cesta', 0, l4, 7.95, .25), bico = N('bico', 0, cesta, 1.36, .38);
    const saps = [[-4.95, 1], [-4.95, -1], [1.42, 1], [1.42, -1]].map(([x, s]) => { const q = N('sap', 0, g, x, .55, s * .30); if (s < 0) q.rotation.y = Math.PI; q.userData.s = s; return q; }), am = new THREE.MeshStandardMaterial({ color: '#3aa6e0', emissive: '#1c6fa8', emissiveIntensity: .35, roughness: .2 }), nivel = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.34, 1.36, .02).translate(0, .68, 0), am); m.position.set(.68, 2.66, s * 1.885); m.userData.noMerge = true; g.add(m); return m; }); r.userData.bb = { torre, braco, L: [l2, l3, l4], cesta, bico, saps, nivel }; }
  if (/bombeiro|ambulancia/.test(kind)) { const L = kind === 'bombeiro' ? [4.0, 4.80, .68, '#ff2020', '#ff6a6a'] : [1.6, 5.04, .70, '#ff2020', '#2a62ff'], P2 = [-1, 1].map((s, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.56, .34, 1.12), std({ color: L[3 + i], emissive: L[3 + i], emissiveIntensity: .3 })); m.position.set(L[0], L[1] - .02, s * L[2]); m.userData.noMerge = true; g.add(m); return m; }); if (G && G.anim) G.anim.push(t => { const on = Math.floor(t * 5) % 2; P2[0].material.emissiveIntensity = on ? 1.4 : .1; P2[1].material.emissiveIntensity = on ? .1 : 1.4; }); }
  return r; }
function truckModel(kind, cor) { { const n = frotaModel(kind, cor); if (n) return n; }
  if (kind === 'barco') return boatModel('#f4f4f4'); if (kind === 'heli') return heliModel(); if (kind === 'aviao') return planeModel();
  if (kind === 'taxi') { const nv = AB.CB.carro('seda', '#f2c230'); if (nv) { nv.add(AB.CB.sinal('taxi')); return nv; } const o = toyCar('#f2c230', '#1b1b1f', 'T'); const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, .8, 1.8), std({ map: canvasTex(128, 64, (q, w, h) => { q.fillStyle = '#1b1b1f'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2c230'; q.font = 'bold 34px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('TÁXI', w / 2, h / 2 + 2); }), emissive: '#ffffff', emissiveIntensity: .25 })); s.position.set(-.3, 2.6, 0); s.rotation.y = Math.PI / 2; o.children[0].add(s); return o; }
  const CL = { lixo: ['#2f9a4c', '#e8e2d0'], bombeiro: ['#c8202a', '#e8e8e8'], ambulancia: ['#f4f4f4', '#d9402b'], entregas: ['#8a5e36', '#f2ead8'], obra: ['#e8781e', '#c9a56e'], estrada: ['#f2c230', '#3b3c3f'] }[kind];
  const r = new THREE.Group(), g = new THREE.Group(); r.add(g); const paint = new THREE.MeshPhysicalMaterial({ color: CL[0], metalness: .4, roughness: .35, clearcoat: .8 }), p2 = new THREE.MeshPhysicalMaterial({ color: CL[1], metalness: .2, roughness: .5, clearcoat: .5 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: .6 }), glass = new THREE.MeshPhysicalMaterial({ color: '#141a24', roughness: .05, clearcoat: 1 }), chrome = new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 1, roughness: .15 });
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  b(10, .8, 3.6, dark, 0, 1.3, 0); b(3, 3.2, 3.6, paint, 3.4, 3.2, 0); b(.2, 1.5, 3.2, glass, 4.95, 3.8, 0); b(.3, .6, 3.8, chrome, 5.05, 1.6, 0);
  let lights = null;
  if (kind === 'lixo') { b(6.6, 3.8, 3.8, paint, -1.6, 3.6, 0); b(.6, 3.4, 3.6, p2, -5.1, 3.4, 0); b(6.6, .3, 3.9, p2, -1.6, 5.6, 0); }
  else if (kind === 'bombeiro') { b(6.6, 2.8, 3.7, paint, -1.6, 3.0, 0); [-.9, .9].forEach(z => b(7.4, .25, .25, chrome, -1.2, 4.7, z)); for (let x = -4.6; x < 2.4; x += 1) b(.2, .2, 1.8, chrome, x, 4.7, 0); b(1.4, .7, 3.6, p2, -1.6, 4.6, 0); lights = [b(.8, .45, 1.3, std({ color: '#ff2020', emissive: '#ff2020', emissiveIntensity: 1 }), 3.4, 5.05, -.7), b(.8, .45, 1.3, std({ color: '#ff8080', emissive: '#ff3030', emissiveIntensity: .3 }), 3.4, 5.05, .7)]; }
  else if (kind === 'ambulancia') { b(6.4, 3.8, 3.8, paint, -1.7, 3.5, 0); b(6.45, .5, 3.85, p2, -1.7, 3.2, 0); const cr = std({ color: '#d9402b' }); [-1, 1].forEach(sd => { const c1 = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .5), cr), c2 = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1.8), cr); [c1, c2].forEach(c => { c.position.set(-1.7, 4.6, sd * 1.92); if (sd < 0) c.rotation.y = Math.PI; g.add(c); }); }); lights = [b(.8, .45, 1.3, std({ color: '#ff2020', emissive: '#ff2020', emissiveIntensity: 1 }), 3.4, 5.05, -.7), b(.8, .45, 1.3, std({ color: '#2060ff', emissive: '#2060ff', emissiveIntensity: .3 }), 3.4, 5.05, .7)]; }
  else if (kind === 'entregas') { const bx = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 3.8), [p2, p2, p2, p2, std({ map: canvasTex(256, 128, (q, w, h) => { q.fillStyle = '#f2ead8'; q.fillRect(0, 0, w, h); q.fillStyle = '#8a5e36'; q.font = 'bold 40px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('📦 ENTREGAS', w / 2, h / 2 + 2); }) }), std({ map: canvasTex(256, 128, (q, w, h) => { q.fillStyle = '#f2ead8'; q.fillRect(0, 0, w, h); q.fillStyle = '#8a5e36'; q.font = 'bold 40px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('📦 ENTREGAS', w / 2, h / 2 + 2); }) })]); bx.position.set(-1.6, 3.6, 0); bx.castShadow = true; g.add(bx); }
  else if (kind === 'obra') { b(6.4, 2.2, 3.8, paint, -1.6, 2.8, 0); const sand = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.6, 8), std({ color: CL[1] })); sand.position.set(-1.6, 4.5, 0); sand.visible = false; g.add(sand); r.userData.cargo = sand; }
  else if (kind === 'estrada') { b(5, 2.6, 3.4, paint, -1.4, 2.6, 0); const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 4, 18).rotateX(Math.PI / 2), mat('drum', { color: '#8a8f96', metalness: .7, roughness: .3 })); drum.position.set(4.2, 1.7, 0); g.add(drum); b(1, 1.6, 3.6, paint, 4.2, 3.6, 0); }
  const o = wheels(r, g, kind === 'estrada' ? [[-3, 1], [-3, -1], [-3.01, 1], [-3.01, -1]] : [[3.3, 1], [3.3, -1], [-2.8, 1], [-2.8, -1]], 1.05, 1.9);
  if (lights) G.anim.push(t => { const on = Math.floor(t * 5) % 2; lights[0].material.emissiveIntensity = on ? 1.2 : .1; lights[1].material.emissiveIntensity = on ? .1 : 1.2; });
  return o;
}
function bugueModel() { const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 }), la = M('#ff8a1f'), pr = M('#1d1f23'), br = M('#f4f0e4'), b = (w, h, d, x, y, z, m, rz = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.rotation.z = rz; g.add(q); return q; }, tubo = (a, c) => { const v = new THREE.Vector3(...a), u = new THREE.Vector3(...c), q = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, v.distanceTo(u), 8), br); q.position.copy(v).lerp(u, .5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.clone().sub(v).normalize()); g.add(q); };
  b(5.6, .35, 2.5, 0, 1.05, 0, pr); b(2.3, .7, 2.3, 2, 1.55, 0, la, -.2); b(1.5, .8, 2.2, -2.3, 1.6, 0, la, .12); b(2.4, .55, .25, -.2, 1.45, 1.3, la); b(2.4, .55, .25, -.2, 1.45, -1.3, la); [-.6, .6].forEach(z => { b(.9, .25, .85, -.5, 1.45, z, pr); b(.25, 1.3, .85, -1.05, 2, z, pr, .18); const f = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffe9a0', emissiveIntensity: .5 })); f.position.set(3.05, 1.6, z * 1.3); g.add(f); b(.12, .25, .5, -3.05, 1.75, z * 1.3, new THREE.MeshStandardMaterial({ color: '#e0202a', emissive: '#a01018' })); });
  for (const z of [-1.2, 1.2]) { tubo([1, 1.6, z], [.4, 3.3, z]); tubo([.4, 3.3, z], [-1.5, 3.3, z]); tubo([-1.5, 3.3, z], [-1.7, 1.5, z]); tubo([-1.5, 3.3, z], [-2.9, 1.9, z]); } tubo([.4, 3.3, -1.2], [.4, 3.3, 1.2]); tubo([-1.5, 3.3, -1.2], [-1.5, 3.3, 1.2]); b(.8, .7, 1.2, -2.9, 1.5, 0, M('#8a9096')); g.userData.wheels = [];
  [[2.1, .85], [-2, 1]].forEach(([x, r0]) => [-1, 1].forEach(k => { const w = new THREE.Group(); w.position.set(x, r0, k * 1.65); const t = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, .75, 18).rotateX(Math.PI / 2), pr), a = new THREE.Mesh(new THREE.CylinderGeometry(r0 * .5, r0 * .5, .8, 10).rotateX(Math.PI / 2), br); w.add(t, a); for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(r0 * 1.9, .12, .82), pr); q.rotation.z = i * Math.PI / 5; w.add(q); } w.userData.r = r0; g.add(w); g.userData.wheels.push(w); })); const p = person(g, G.D.me.col || '#ffd34a'); p.scale.multiplyScalar(.8); p.position.set(-.55, .9, -.6); p.rotation.y = Math.PI / 2; const o = new THREE.Group(); g.scale.setScalar(1.25); o.add(g); o.userData = { wheels: g.userData.wheels }; return o; }
function jetModel(cj = '#ff4a5a') { const g = new THREE.Group(), m = new THREE.Mesh(tinted('pa_jet', cj), KM), p = person(g, G.D.me.col || '#ffd34a'); p.position.set(-.8, 1.3, 0); p.rotation.y = Math.PI / 2; m.position.y = .5; g.add(m); g.userData.wheels = []; return g; }
const modeloServ = kind => kind === 'onibus' ? AB.onibusM(G.obLi || 0) : kind === 'jet' ? jetModel() : kind === 'neve' ? jetModel('#4ac0ff') : kind === 'motoent' ? AB.ET.motoBau() : kind === 'bugue' ? bugueModel() : kind === 'entrega' ? kitCar('cs_entrega', '#f2a03a', [[-1.7, 1.7], .92, .37], 1.75) : FR9[kind] && KIT['cm_' + kind] ? truckModel(kind) : kind === 'carga' ? AB.VO.solto('cr_cont', '#2f6fc8', 1.75) : AB.VO.modelo(kind) ? AB.VO.modelo(kind) : truckModel(kind);
function swapVehicle(kind) {
  const c = G.car; G.own = { k: kind, obj: c.obj, st: c.st, hp: c.hp, broke: c.broke, lost: c.lost }; G.root.remove(c.obj);
  const o = modeloServ(kind); if (kind === 'onibus') o.userData.wheels = []; o.traverse(m => { if (m.isMesh) m.castShadow = true; }); (o.userData.wheels || []).forEach((w, i) => { w.userData = Object.assign(w.userData || {}, { steer: i < 2 && kind !== 'estrada', r: w.userData && w.userData.r || .58 }); }); G.root.add(o);
const taxi = kind === 'taxi' || kind === 'motoent'; c.obj = o; c.hp = 100; c.broke = false; c.lost = [];
  c.st = { maxv: taxi ? .95 : kind === 'estrada' ? .45 : .74, acc: taxi ? 1 : .8, turn: taxi ? 1 : .85, grip: 1.05, drift: .5, off: kind === 'estrada' ? 1 : .7, turbo: { mult: 0, dur: 0, rech: 1 } };
  AU.setEngine(taxi ? 'l4' : 'v8', taxi ? .4 : .25);
}
function restoreVehicle() { const c = G.car, o = G.own; if (!o) return; c.mode = null; c.alt = 0; G.root.remove(c.obj); Object.assign(c, { obj: o.obj, st: o.st, hp: o.hp, broke: o.broke, lost: o.lost }); G.root.add(o.obj); G.own = null; AU.setEngine(G.D.me.engine || 'v6', .35 + (G.D.me.motor || 0) * .2); }

/* ---------------- missões ---------------- */
function roadSpot(far, from) { const axes = G.roadsAx.filter(a => !a.dirt && !a.nowalk && !a.far && a.b - a.a > 100); for (let k = 0; k < 40; k++) { const a = axes[Math.floor(Math.random() * axes.length)], p = a.a + 30 + Math.random() * (a.b - a.a - 60), sd = Math.random() < .5 ? -1 : 1, x = a.v ? a.c + sd * (T / 2 - 5) : p, z = a.v ? p : a.c + sd * (T / 2 - 5); if (!from || Math.hypot(x - from.x, z - from.z) > (far || 0)) return { x, z }; } return { x: 60, z: 60 }; }
function beacon() { if (G.bcn) return G.bcn; const g = new THREE.Group(); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 70, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#6ec8ff', transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false })); cyl.position.y = 35; g.add(cyl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(8, 10, 32), new THREE.MeshBasicMaterial({ color: '#6ec8ff', transparent: true, opacity: .8, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .4; g.add(ring);
  const ar = new THREE.Mesh(new THREE.ConeGeometry(1, 3, 4).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe066' })); G.root.add(ar); g.userData = { cyl, ring, ar }; G.root.add(g); G.bcn = g; return g; }
function setTarget(tg) { const b = beacon(); b.visible = !!tg; b.userData.ar.visible = !!tg; if (!tg) return; b.position.set(tg.x, terrainH(tg.x, tg.z), tg.z); const s = (tg.r || 12) / 10; b.userData.ring.scale.set(s, s, 1); b.userData.cyl.material.color.set(tg.col || '#6ec8ff'); b.userData.ring.material.color.set(tg.col || '#6ec8ff'); }
function person2(x, z, lying, col) { const o = person(G.root, col || '#4a7fc1'); o.position.set(x, lying ? 1 : .3, z); if (lying) o.rotation.z = Math.PI / 2; G.mis.extra.push(o); return o; }
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function startMission(k, pad) {
  const inf = H.jobInfo(k, pad && pad.key); if (!inf.ok) { toast(inf.why, 2000); return; }
  const c = G.car, J = H.jobs()[k]; G.mis = { k, J, pad, t: 0, i: 0, list: [], extra: [], hidden: [], hold: 0, pay: 0, n: 0, txt: '' };
  const M = G.mis, home = { x: pad.x, z: pad.z, r: 14 };
  M.cur = () => M.list[M.i]; M.btns = () => `<button class="red" data-a="quit">✕ Desistir</button>`;
  M.text = () => `<b>${J.e} ${J.n}</b><small>${M.txt}${M.k !== 'estrada' ? ' · ⏱ ' + fmt(M.t) : ''}</small>`;
  const done = (ok, msg) => { M.finish = { ok, msg }; };
  if (k === 'lixo') {
    swapVehicle('lixo'); const bins = G.bins.slice().sort(() => Math.random() - .5).slice(0, 5); M.bags = 0;
    bins.forEach(bn => M.list.push({ x: bn.x, z: bn.z, r: 11, e: '🗑️', txt: 'Pare ao lado da lixeira marcada', done: () => { bn.o.visible = false; M.hidden.push(bn); M.bags++; AU.sfx('clank'); emit(bn.x, 3, bn.z, 14, '#5a4a32', 0, 8, 0, 6); toast(`🗑️ Lixo recolhido (${M.bags}/5)`, 1000); } }));
    M.list.push({ ...home, e: '🏔️', txt: 'Leve o lixo até o aterro', done: () => { const pay = 25 + (M.t < 180 ? 10 : 0); done(true, H.jobPay('lixo', pay, 'Coleta de lixo concluída') + (M.t < 180 ? ' (bônus de rapidez)' : '')); } });
  } else if (k === 'bombeiro') {
    swapVehicle('bombeiro'); AU.sfx('siren'); AB.FT.incendio(M, home, v => done(true, H.jobPay('bombeiro', 24 + v, 'Incêndio apagado')));
  } else if (k === 'ambulancia') {
    swapVehicle('ambulancia'); AU.sfx('siren'); M.saved = 0; M.n = 0;
    const next = () => { M.n++; const s = roadSpot(160, c), pp = person2(s.x, s.z, true, '#d9402b'); M.pt0 = M.t;
      M.list.push({ x: s.x, z: s.z, r: 11, col: '#ff5a5a', e: '🤕', txt: `Pessoa ${M.n}/3 precisa de socorro`, limit: 75, done: () => { pp.visible = false; AU.sfx('pickup'); toast('🚑 Paciente a bordo! Corra para o hospital', 1500); } });
      M.list.push({ ...home, e: '🏥', txt: 'Leve o paciente ao hospital', limit: 75, done: () => { M.saved++; AB.SD.abate(); AU.sfx('heal'); toast(`🏥 Paciente entregue (${M.saved})`, 1200); if (M.n < 3) next(); else done(M.saved >= 2, M.saved >= 2 ? H.jobPay('ambulancia', 0, 'Plantão') : 'Plantão não contou: socorra pelo menos 2 pessoas.'); } }); };
    M.next = next; next();
  } else if (k === 'entregas') {
    swapVehicle('entregas'); const dests = G.pads.filter(p => p.kind === 'lot' && p !== pad && Math.hypot(p.x - pad.x, p.z - pad.z) > 80).sort(() => Math.random() - .5).slice(0, 3); M.lt = 0;
    dests.forEach((d, i) => M.list.push({ x: d.x, z: d.z, r: 13, e: '📦', txt: `Entrega ${i + 1}/3: ${d.name}`, done: () => { const v = 9 + (M.t - M.lt < 45 ? 4 : 0); M.pay += v; M.lt = M.t; AU.sfx('coin'); toast(`📦 Entregue em ${d.name}: +💰${v}`, 1300); if (i === dests.length - 1) done(true, H.jobPay('entregas', M.pay, `${dests.length} entregas feitas`)); } }));
  } else if (k === 'taxi') {
    swapVehicle('taxi'); M.n = 0;
    const ride = () => { M.n++; const s = roadSpot(120, c), pp = person2(s.x, s.z, false, ['#8a5bb0', '#2f8f6f', '#c7782a'][M.n % 3]); G.anim.push(t => { pp.rotation.y = Math.sin(t * 3) * .4; });
      M.list.push({ x: s.x, z: s.z, r: 11, e: '🙋', txt: `Passageiro ${M.n}/3 esperando`, done: () => { pp.visible = false; AU.sfx('pickup'); const d = roadSpot(260, s); M.list.push({ x: d.x, z: d.z, r: 12, e: '📍', txt: `Leve o passageiro ${M.n}/3 ao destino`, done: () => { const v = 5 + Math.round(Math.hypot(d.x - s.x, d.z - s.z) / 40); M.pay += v; AU.sfx('coin'); toast(`🚕 Corrida paga: +💰${v}`, 1300); if (M.n < 3) ride(); else done(true, H.jobPay('taxi', M.pay, '3 corridas de táxi')); } }); } }); };
    ride();
  } else if (k === 'obra') {
    swapVehicle('obra'); const cons = G.pads.find(p => p.key === '11,7') || G.pads.find(p => /onstrutora/.test(p.name || '')); M.trips = 0;
    for (let i = 0; i < 2; i++) { M.list.push({ x: cons.x, z: cons.z, r: 13, e: '🧱', txt: `Viagem ${i + 1}/2: busque material na Construtora`, done: () => { if (c.obj.userData.cargo) c.obj.userData.cargo.visible = true; AU.sfx('clank'); toast('🧱 Material carregado', 1000); } });
      M.list.push({ ...home, e: '🏗️', txt: `Viagem ${i + 1}/2: leve o material até a obra`, done: () => { if (c.obj.userData.cargo) c.obj.userData.cargo.visible = false; H.helpBuild(pad.key); M.trips++; const m = H.jobPay('obra', 12, 'Ajuda na obra', pad.key); AU.sfx('coin'); toast(`🏗️ Obra 1 dia mais rápida! ${m}`, 1500); if (i === 1) done(true, '2 viagens: a obra adiantou 2 dias.'); } }); }
  } else if (k === 'eletricista') {
    swapVehicle('obra'); eletricista(M, home, done);
  } else if (k === 'estrada') {
    swapVehicle('estrada'); M.laid = []; M.demo = false; M.cnt = 0;
    M.btns = () => `<button class="alt" data-a="undo">↩️ Desfazer</button><button class="alt" data-a="demo">${M.demo ? '🛣️ Voltar a asfaltar' : '🧨 Demolir'}</button><button class="job" data-a="fim">✔ Terminar</button>`;
    M.text = () => `<b>🛣️ Construir estradas</b><small>${M.demo ? 'Demolindo: passe por cima das estradas que você fez' : 'Dirija fora da cidade: o rolo asfalta por onde passa'} · trechos hoje: ${M.cnt}${inf.note ? '<br>' + inf.note : ''}</small>`;
    if (G.myFarm) teleport(-60, G.zR + T, Math.PI); toast('🛣️ Asfalte fora da cidade. A estrada fica no jogo para sempre.', 2600);
  } else if (k === 'corrida') {
    if (!H.charge(10, 'Inscrição na corrida de rua')) { toast('A inscrição custa 💰10', 1500); G.mis = null; return; }
    const rt = raceRoute(G.D), seg = []; let L = 0; for (let i = 0; i < rt.length - 1; i++) { const l = Math.hypot(rt[i + 1][0] - rt[i][0], rt[i + 1][1] - rt[i][1]); seg.push({ a: rt[i], b: rt[i + 1], s0: L, l }); L += l; } M.L = L; M.seg = seg; M.laps = 2;
    const posAt = s => { s = ((s % L) + L) % L; const q = seg.find(q => s <= q.s0 + q.l) || seg[seg.length - 1], f = (s - q.s0) / q.l; return [q.a[0] + (q.b[0] - q.a[0]) * f, q.a[1] + (q.b[1] - q.a[1]) * f, Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]), Math.min(s - q.s0, q.s0 + q.l - s)]; };
    M.posAt = posAt; M.racers = [];
    const RC = [['#2b5fb8', '#f2f2f2', '7'], ['#2f9a4c', '#f2c230', '23'], ['#6a3fa0', '#ff6ec7', '88']];
    RC.forEach(([a, b2, n], i) => { const o = AB.CB.rua('esp', a) || toyCar(a, b2, n); G.root.add(o); M.extra.push(o); M.racers.push({ o, s: -14 - i * 12, lat: [-9, 0, 9][i], sk: .83 + Math.random() * .17, v: 0, fin: 0, name: ['Bolota', 'Faísca', 'Tufão'][i] }); });
    const [sx, sz, sh] = posAt(-6); teleport(sx, sz + 9, sh); G.cp.set(sx - 25, 10, sz + 9);
    for (let lap = 0; lap < 2; lap++) for (let i = 1; i < rt.length; i++) { const [x, z] = rt[i], last = lap === 1 && i === rt.length - 1; M.list.push({ x, z, r: 30, pass: true, e: last ? '🏁' : '🚩', col: last ? '#ffffff' : '#ffe066', txt: `Volta ${lap + 1}/2 · posição ${'{pos}'}`, done: () => { AU.sfx(last ? 'lap' : 'check'); if (last) { const rank = 1 + M.racers.filter(r => r.fin).length, prize = [60, 25, 10][rank - 1] || 0; done(rank <= 3, `${rank}º lugar! ${H.jobPay('corrida', prize, `Corrida de rua: ${rank}º lugar`) || 'sem prêmio desta vez'}`); } } }); }
    M.freeze = 3.2; M.cd = 4; M.btns = () => M.freeze > 0 ? '' : `<button class="red" data-a="quit">✕ Desistir</button>`;
  }
  G.placeH = ''; setTarget(M.cur()); AU.sfx('join'); if (k !== 'estrada' && k !== 'corrida') toast(`${J.e} ${J.n}: siga a luz azul e a seta amarela`, 2000);
}
function missionStep(dt) {
  const M = G.mis; if (!M) return; const c = G.car; M.t += dt;
  if (M.finish) { const f = M.finish; endMission(f.ok); toast((f.ok ? '✅ ' : '⚠️ ') + (f.msg || 'Trabalho concluído'), 3200); return; }
  if (c.hp <= 0) { endMission(false); toast('🚨 O veículo de trabalho quebrou. Trabalho perdido.', 2600); return; }
  if (M.k === 'estrada') { roadStep(dt); return; }
  if (M.k === 'corrida') raceStep(dt);
  const tg = M.cur(); setTarget(tg); if (!tg) return;
  if (tg.passo) { M.txt = tg.txt; if (!tg.passo(dt, tg)) return; M.i++; tg.done && tg.done(); setTarget(M.cur()); return; }
  M.txt = tg.txt.replace('{pos}', M.k === 'corrida' ? racePos() + 'º de 4' : '');
  if (tg.limit) { const left = tg.limit - (M.t - (M.pt0 || 0)); M.txt += ` · ⏳ ${Math.max(0, Math.ceil(left))}s`; if (left <= 0) { toast('😓 Demorou demais: outra ambulância socorreu essa pessoa', 2000); while (M.cur() && M.cur().limit) M.i++; if (M.n < 3) M.next(); else M.finish = { ok: M.saved >= 2, msg: M.saved >= 2 ? H.jobPay('ambulancia', 0, 'Plantão') : 'Plantão não contou: socorra pelo menos 2 pessoas.' }; return; } }
  const ar = G.bcn.userData.ar, dx = tg.x - c.x, dz = tg.z - c.z, d = Math.hypot(dx, dz); ar.position.set(c.x + dx / (d || 1) * 7, 4.5 + Math.sin(G.t * 4) * .3, c.z + dz / (d || 1) * 7); ar.rotation.y = -Math.atan2(dz, dx);
  G.bcn.userData.ring.rotation.z += dt;
  const slow = Math.abs(c.v) < (tg.hold ? 6 : 9);
  if (d < tg.r && (tg.pass || slow)) {
    if (tg.hold) { M.hold += dt; tg.tick && tg.tick(dt, M.hold / tg.hold); M.txt = `${tg.txt} · ${Math.round(M.hold / tg.hold * 100)}%`; if (M.hold < tg.hold) return; M.hold = 0; }
    M.i++; if (M.list[M.i] && M.list[M.i].limit && !(M.list[M.i - 1] && M.list[M.i - 1].limit)) M.pt0 = M.t; tg.done && tg.done(); setTarget(M.cur());
  } else if (tg.hold && d < tg.r) M.txt = tg.txt + ' · pare o caminhão';
}
function endMission(ok, silent) {
  const M = G.mis; if (!M) return; try { const m = H.M && H.M(); if (m) { if (ok) { if (m.jobPar && m.jobPar.k === M.k) delete m.jobPar; } else if (!['corrida', 'estrada'].includes(M.k)) m.jobPar = { k: M.k, key: M.pad && M.pad.key || '' }; } } catch (e) { } G.mis = null; M.extra.forEach(o => o.parent && o.parent.remove(o)); M.hidden.forEach(b => b.o.visible = true);
  restoreVehicle(); setTarget(null); G.placeH = ''; G.misH = null; if (G.ui) { G.ui.mis.hidden = true; }
  if (!silent && !ok && !M.finish) toast('Trabalho cancelado', 1200);
}
/* corrida */
function raceStep(dt) {
  const M = G.mis, c = G.car;
  if (M.freeze > 0) { const n = Math.ceil(M.freeze); if (n !== M.cd) { M.cd = n; AU.sfx('beep'); toast(n > 3 ? 'Prepare-se…' : String(n), 700); } M.racers.forEach(r => place2(r)); return; }
  if (M.cd > 0) { M.cd = 0; AU.sfx('beep', 1); toast('VALENDO! 🏁', 900); }
  M.racers.forEach(r => { if (r.fin) { r.v *= .96; } else { const [, , , dc] = M.posAt(r.s), corner = dc < 34 ? .55 + dc / 34 * .45 : 1, tv = MAXV * .86 * r.sk * corner * (.96 + Math.sin(G.t * .7 + r.lat) * .04); r.v += (tv - r.v) * Math.min(1, dt * (tv > r.v ? 1.2 : 4)); }
    r.s += r.v * dt; if (!r.fin && r.s >= M.L * M.laps) { r.fin = G.t; } place2(r);
    const dx = c.x - r.x, dz = c.z - r.z, d = Math.hypot(dx, dz); if (d < CAR_L * .8) { const nx = dx / (d || 1), nz = dz / (d || 1); c.x += nx * (CAR_L * .8 - d); c.z += nz * (CAR_L * .8 - d); if (Math.abs(c.v) > 15 && G.t - (r.bt || 0) > .5) { r.bt = G.t; AU.sfx('bump', .5); r.v *= .85; c.v *= .9; } } });
}
function place2(r) { const M = G.mis, [x, z, h] = M.posAt(r.s), nx = -Math.sin(h), nz = Math.cos(h); r.x = x + nx * r.lat; r.z = z + nz * r.lat; r.o.position.set(r.x, .3, r.z); r.o.rotation.set(0, -h, 0); (r.o.userData.wheels || []).forEach(w => w.rotation.z -= r.v * .016 / .58); }
function racePos() { const M = G.mis, c = G.car; const me = M.i * 1000 - (M.cur() ? Math.hypot(M.cur().x - c.x, M.cur().z - c.z) : 0); let pos = 1; const nCp = M.list.length / 2;
  M.racers.forEach(r => { const lap = Math.floor(r.s / M.L), sm = ((r.s % M.L) + M.L) % M.L; let k = 0; M.seg.forEach((q, i) => { if (sm >= q.s0 + q.l) k = i + 1; }); const nxt = M.seg[Math.min(k, M.seg.length - 1)], rem = Math.max(0, nxt.s0 + nxt.l - sm); const sc = (lap * nCp + k) * 1000 - rem; if (r.fin || sc > me) pos++; }); return pos; }
/* estradas */
function roadStep(dt) {
  const M = G.mis, c = G.car, tx = Math.floor(c.x / T), tz = Math.floor(c.z / T), k = tx + ',' + tz; if (Math.abs(c.v) < 2 || k === M.lastK) return; M.lastK = k;
  if (M.demo) { if (G.tiles.has(k)) { const m = G.tiles.get(k); G.root.remove(m); G.tiles.delete(k); const r = H.delRoad(tx, tz); AU.sfx('crunch', .5); emit(c.x, 1, c.z, 16, '#6d7076', 0, 10, 0, 10); toast('🧨 Trecho demolido ' + (r || ''), 900); M.cnt = Math.max(0, M.cnt - 1); } return; }
  if (!tileOk(tx, tz) || G.tiles.has(k)) return; if (G.D.CN * T + 4 < (tx + 1) * T) return;
  layTileMesh(tx, tz); const msg = H.addRoad(tx, tz); M.laid.push(k); M.cnt++; AU.sfx('place'); emit(c.x, 1, c.z, 10, '#8a8a8a', 0, 6, 0, 8); if (msg) toast('🛣️ ' + msg, 700); else if (msg === '') toast('🛣️ Trecho feito (verba de hoje acabou)', 900);
}
function roadUndo() { const M = G.mis; if (!M || M.k !== 'estrada') return; const k = M.laid.pop(); if (!k) { toast('Nada para desfazer', 900); return; } const [tx, tz] = k.split(',').map(Number), m = G.tiles.get(k); if (m) { G.root.remove(m); G.tiles.delete(k); } const r = H.delRoad(tx, tz); M.cnt = Math.max(0, M.cnt - 1); M.lastK = Math.floor(G.car.x / T) + ',' + Math.floor(G.car.z / T); AU.sfx('ui'); toast('↩️ Desfeito ' + (r || ''), 900); }

/* ================= REGIÃO: rodovia, 10 cidades, postos, floresta e reserva ================= */
function hx(z) { return G.L.hx(z); }
function rodAt(z) { const i = Math.round((z - G.rodZ0) / 20); return G.rod && i >= 0 && i < G.rod.length ? i : -1; }
const CITYCOL = [['#e9d6b0', '#a8432a'], ['#cfe0c4', '#6a3fa0'], ['#d8c8e8', '#5a3820'], ['#f4e3a1', '#2b5fb8'], ['#f2c6a0', '#7a4e2a'], ['#e8e2d0', '#2f8f6f'], ['#c9d8e8', '#8a2414'], ['#f0e0e0', '#3b3b44'], ['#e0e8c0', '#a8432a'], ['#d8d0c0', '#2e5a2a']];
function regiao(root, D) {
  const R = D.reg; if (!R) return; G.far = []; G.lines = G.lines || [];
  G.L = DN.layout({ rows: D.rows, roadX: D.roadX, CN: D.CN, farmRow: D.farmRow, nC: R.cities.length });
  const H0 = D.rows * T; G.rodX0 = D.roadX[2] * T + T / 2; G.rodZ0 = H0;
  const nC = R.cities.length, sp = 900, zc0 = H0 + 720; G.citiesZ = R.cities.map((c, i) => zc0 + i * sp);
  G.forestZ0 = zc0 + (nC - 1) * sp + 700; G.rodZ1 = G.forestZ0 + 1900;
  const pts = []; for (let z = H0; z <= G.rodZ1; z += 20) pts.push([hx(z), z]); G.rod = pts; G.rodDirtI = Math.round((G.forestZ0 - H0) / 20);
  // chão da região e chão da floresta
  const L = G.rodZ1 - H0 + 1400, gt = grassTex(); gt.repeat.set(24, 24 * L / 3600);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(3600, L), std({ map: gt, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(G.rodX0, -.07, H0 + L / 2 - 200); gr.receiveShadow = true; root.add(gr);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3600, G.rodZ1 - G.forestZ0 + 900), mat('forestG', { color: '#4f7a33', roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(G.rodX0, -.04, (G.forestZ0 + G.rodZ1 + 700) / 2); fl.receiveShadow = true; root.add(fl);
  // asfalto até a floresta, depois estrada de terra
  ribbon(root, pts.slice(0, G.rodDirtI + 1), T, std({ map: asphaltTex(), roughness: .8 }), .09);
  ribbon(root, pts.slice(G.rodDirtI), T * .8, std({ map: dirtTex() }), .08);
  for (let i = 6; i < G.rodDirtI; i += 14) { const [x, z] = pts[i]; lamp(root, x + T / 2 + 5, z, Math.PI); }
  G.lines.push(pts);
  sign(root, G.rodX0 - T / 2 - 12, H0 + 40, '🛣️ Rodovia das 10 cidades ↓', '#1f6b3a');
  sign(root, G.rodX0 + T / 2 + 12, G.forestZ0 - 60, '🌲 Floresta · Reserva a 19 km', '#2e5a2a');
  R.cities.forEach((ci, i) => regCity(root, D, ci, i, G.citiesZ[i]));
  try { vilasBuild(root, D); } catch (e) { console.warn('vilas', e); }
  try { lazerBuild(root, D); } catch (e) { console.warn('lazer', e); }
  // outdoors com propaganda entre as cidades
  const ads = D.ads || []; for (let i = 0; i < nC; i++) { const z = G.citiesZ[i] + sp / 2 - 160, sd = i % 2 ? -1 : 1; if (ads.length) billboard(root, hx(z) + sd * (T / 2 + 30), z, ads[i % ads.length], sd); }
  if (ads.length) billboard(root, G.rodX0 - T / 2 - 34, H0 + 300, ads[(nC) % ads.length], -1);
  (R.postos || []).forEach(p => posto(root, D, p));
  rio(root, D); places(root, D); kmSigns(root, D);
  (D.bairros || []).forEach(b => label(root, b.x, 18, b.z, '🏘️', b.n, 'bairro', 1.1));
  try { bairroBuild(root, D); } catch (e) { console.warn('bairro', e); }
  try { parkBuildAll(root, D); } catch (e) { console.warn('parques', e); }
  try { pesca(root, D); } catch (e) { console.warn('pesca', e); }
  try { trilhos(root, D); } catch (e) { console.warn('trem', e); }
  try { busStops(root, D); } catch (e) { console.warn('onibus', e); }
  try { feiraAnimais(root); } catch (e) { console.warn('feira animais', e); }
  floresta(root, D); reserva(root, D);
  // trânsito na rodovia
  G.hwTraf = []; const VC = ['#c8202a', '#2b5fb8', '#f2f2f2', '#e8781e', '#2f9a4c', '#6a3fa0', '#1b1b1f', '#f2c230'];
  for (let i = 0; i < 22; i++) { const kind = i % 4 === 0 ? 'truck' : i % 5 === 1 ? 'moto' : 'car', o = kind === 'truck' ? truckModel(['entregas', 'betoneira', 'obra', 'frigo', 'toras', 'tanque', 'graos', 'boiada', 'lixo', 'munck', 'pipa', 'guincho'][(i / 4 | 0) * 5 % 12]) : kind === 'moto' ? motoModel(VC[i % 8], ['moto', 'motoe', 'scoo'][i % 3]) : carroT(); root.add(o);
    const vt = kind === 'truck' ? 34 + Math.random() * 8 : kind === 'moto' ? 52 + Math.random() * 12 : 46 + Math.random() * 14; G.hwTraf.push({ o, kind, s: 200 + i * (G.rodDirtI * 20 - 300) / 22, d: i % 2 ? 1 : -1, v: vt * .8, vt, spin: 0, x: 0, z: 0 }); }
}
function billboard(root, x, z, txt, sd) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = sd > 0 ? -Math.PI / 2 + .5 : Math.PI / 2 - .5;
  [-9, 9].forEach(o => { const p = new THREE.Mesh(geo('bbP', () => new THREE.CylinderGeometry(.6, .6, 16, 6).translate(0, 8, 0)), mat('lamp')); p.position.x = o; g.add(p); });
  const [a, b] = String(txt).split('|'); const pl = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), std({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .15, map: canvasTex(640, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b1a0e'); gr.addColorStop(1, '#7a2a1a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2c230'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#f2c230'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.fillText('📣 PROPAGANDA', w / 2, 46); c.fillStyle = '#fff'; c.font = 'bold 50px Arial'; let t = a || ''; while (c.measureText(t).width > w - 40 && t.length > 4) t = t.slice(0, -2) + '…'; c.fillText(t, w / 2, 130);
    if (b) { c.font = '600 34px Arial'; c.fillStyle = '#ffe7a8'; let t2 = b; while (c.measureText(t2).width > w - 40 && t2.length > 4) t2 = t2.slice(0, -2) + '…'; c.fillText(t2, w / 2, 200); } }) }));
  pl.material.side = THREE.FrontSide; pl.position.y = 20; g.add(pl); const pl2 = new THREE.Mesh(pl.geometry, pl.material); pl2.position.set(0, 20, -.06); pl2.rotation.y = Math.PI; g.add(pl2); root.add(g); G.circ.push({ x, z, r: 6 });
 G.signs.push({ g, c: G.circ[G.circ.length - 1] });}
function regCity(root, D, ci, i, zc) {
  const sd = i % 2 ? 1 : -1, x0 = hx(zc), g = new THREE.Group(); root.add(g); G.far.push({ g, z: zc });
  const asp = mat('regAsp', { color: '#6d7076', roughness: .85 }), xb = x0 + sd * 330, xc = x0 + sd * 190;
  // calçada, rua principal e rua cruzada
  const base = new THREE.Mesh(new THREE.BoxGeometry(300, .3, 300), mat('walk')); base.position.set(x0 + sd * 190, 0, zc); base.receiveShadow = true; g.add(base);
  ribbon(g, [[x0, zc], [xb, zc]], T, asp, .2); G.roadsAx.push({ v: false, c: zc, a: Math.min(x0, xb), b: Math.max(x0, xb), far: true });
  ribbon(g, [[xc, zc - 150], [xc, zc + 150]], T, asp, .21); G.roadsAx.push({ v: true, c: xc, a: zc - 150, b: zc + 150, far: true });
  const CKM = ['ca_colonial', 'ca_sobrado', 'ca_loja0', 'ca_fazenda', 'ca_geminada', 'ca_loja1', 'ca_moderna', 'ca_chale', 'ca_loja3'], TOM8 = ['#f6e2b8', '#f2b8a0', '#bcd8ec', '#cfe8c0', '#f7d06a', '#e8a8b8', '#f4f1ea', '#d8c4ec']; const [wall, roof] = CITYCOL[i % CITYCOL.length], n = clamp(5 + ci.lvl * 2, 5, 16);
  const slots = []; [70, 120, 260, 310].forEach(u => [-1, 1].forEach(s => slots.push([x0 + sd * u, zc + s * (T / 2 + 18)])));
  [-110, -60, 60, 110].forEach(v => [-1, 1].forEach(s => slots.push([xc + s * (T / 2 + 18), zc + v])));
  const hs = (a) => { const x = Math.sin(a * 91.7 + i * 13.3) * 43758.5; return x - Math.floor(x); };
  slots.forEach(([x, z], k) => {
    if (ci.mineLote === k || ci.mineLoja === k || ci.minePredio === k) { shopOrLot(g, x, z, ci, k, sd); return; }
    if (k >= n) { if (k < n + 3) { const f = box(g, 22, .4, 22, '#9c7a4e', x, .1, z, { shadow: false }); } return; }
    const tall = hs(k) < ci.lvl / 12, h = tall ? 30 + hs(k + 7) * 40 : 12 + hs(k + 3) * 10, w = 24, d = 22;
    if (KIT.ca_apto0) { const n = tall ? 'ca_apto' + Math.floor(hs(k + 5) * 3) : i % 10 === 3 && hs(k + 2) < .6 ? 'ca_praia' : CKM[Math.floor(hs(k + 9) * CKM.length)], m = new THREE.Mesh(tinted(n, TOM8[Math.floor(hs(k + 13) * 8)]), KM); const paraZ = Math.abs(z - zc) < 60; m.position.set(x, .16, z); m.rotation.y = paraZ ? (z > zc ? Math.PI : 0) : (x > xc ? -Math.PI / 2 : Math.PI / 2); m.scale.setScalar(2.3); m.castShadow = m.receiveShadow = true; m.userData.noMerge = true; g.add(m); casaR(n, x, .16, z, m.rotation.y, 2.3); solid(x, z, 19, 19); return; }
    box(g, w, h, d, wall, x, 0, z); if (tall) { const wm = new THREE.Mesh(new THREE.BoxGeometry(w + .2, h - 4, d + .2), std({ map: windowsTex(.4), transparent: true, opacity: .9 })); wm.position.set(x, h / 2, z); g.add(wm); } else gable(g, w, 6, d, roof, x, h, z);
    solid(x, z, w, d);
  });
  // praça com fonte e a marca da cidade
  const px = xb - sd * 40, pz = zc + (T / 2 + 40);
  landmark(g, ci, px, pz, sd);
  if (ci.k === 'porto') { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🚢 EXPORTAR', '#2fb86a') })); m.rotation.x = -Math.PI / 2; m.position.set(px, .36, zc - 8); g.add(m); G.pads.push({ x: px, z: zc - 8, r: 13, kind: 'export', name: 'Exportadora do Porto', emoji: '🚢' }); }
  label(g, xc, 70, zc, ci.e, ci.n, `nível ${ci.lvl} · ${ci.pop} hab.`, 2.4);
  sign(g, x0 - sd * (T / 2 + 10), zc - 170, `📍 ${ci.n}`, '#2a6fd1');
  // faixa da prefeitura (negócios) e faixa da atividade da cidade
  const p1 = [x0 + sd * 80, zc + 8]; const m1 = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🏛️ PREFEITURA', '#f2c230') })); m1.rotation.x = -Math.PI / 2; m1.position.set(p1[0], .34, p1[1]); g.add(m1);
  G.pads.push({ x: p1[0], z: p1[1], r: 13, kind: 'regcity', ci: i, name: 'Prefeitura de ' + ci.n, emoji: '🏛️', cityName: ci.n, cityE: ci.e });
  const p2 = [xc - sd * 8, zc + 120]; const m2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 26), std({ map: padTex(ci.job.e + ' ' + ci.job.short, '#6ec8ff') })); m2.rotation.x = -Math.PI / 2; m2.rotation.z = Math.PI / 2; m2.position.set(p2[0], .35, p2[1]); g.add(m2);
  G.pads.push({ x: p2[0], z: p2[1], r: 13, kind: 'regjob', ci: i, name: ci.job.n + ' · ' + ci.n, emoji: ci.job.e });
}

/* ================= 🏘️ CIDADES NOVAS: vilas que crescem rua por rua, a metrópole Monte Claro e Poeira Seca (velho oeste) ================= */
function vilaGeo(v, L) {
  const zt = L.citiesZ[v.ci] + 450, hx0 = L.hx(zt), d = v.t === 'metro' ? 120 : v.t === 'oeste' ? 100 : 110, Rn = v.t === 'metro' ? 3 : 2;
  const tx = hx0 + (v.t === 'metro' ? 1550 : v.t === 'oeste' ? 3050 : 1150), span = (Rn + .5) * d, lines = [{ v: false, k: 0 }, { v: true, k: 0 }];
  for (let r = 1; r <= Rn; r++) [-r, r].forEach(k => { lines.push({ v: false, k }); lines.push({ v: true, k }); });
  return { zt, hx0, tx, d, span, lines: lines.map(l => ({ v: l.v, c: l.v ? tx + l.k * d : zt + l.k * d, a: (l.v ? zt : tx) - span, b: (l.v ? zt : tx) + span })) };
}
const TXTM = {};
function txtModel(name, w, ok2) { const g = new THREE.Group();
  (TXTM[name] || (TXTM[name] = fetch('treta/modelos/' + name + '.txt').then(r => r.text()).then(tx => new Promise((ok, no) => { const x = atob(tx.trim()), a = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) a[i] = x.charCodeAt(i); const cib = self.createImageBitmap; try { self.createImageBitmap = undefined; GLL.parse(a.buffer, '', gl => ok(gl.scene), no); } finally { self.createImageBitmap = cib; } }))))
    .then(sc => { const o = sc.clone(true), bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), k = w / Math.max(sz.x, sz.z, .01); o.scale.setScalar(k); o.position.y = -bb.min.y * k; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.add(o); ok2 && ok2(g); })
    .catch(e => { console.warn('modelo treta', name, e); box(g, w, w * .6, w * .7, '#8a5a32', 0, 0, 0); });
  return g; }
function vilasBuild(root, D) {
  const L = G.L; (D.vilas || []).forEach((v, vi) => { const geo0 = vilaGeo(v, L), { zt, hx0, tx, d, span, lines } = geo0, g = new THREE.Group(); root.add(g); G.far.push({ g, z: zt, span: 400 });
    const W2 = v.t === 'oeste', M2 = v.t === 'metro', mg = W2 ? 560 : 170, _fz = G.flatZones.push([tx - span - mg, zt - span - mg, tx + span + mg, zt + span + mg]), asp = W2 ? mat('vDirt', { color: '#b8935a', roughness: 1 }) : mat('regAsp', { color: '#6d7076', roughness: .85 }), plan = mat('vPlan', { color: '#a88a5a', roughness: 1 });
    const hs = (a) => { const x = Math.sin(a * 91.7 + vi * 13.3) * 43758.5; return x - Math.floor(x); };
    // chão da cidade
    const gr = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 80, .3, span * 2 + 80), W2 ? mat('vSand', { color: '#d9b98a', roughness: 1 }) : M2 ? mat('walk') : mat('vGrass', { color: '#86b05a', roughness: 1 })); gr.position.set(tx, -.05, zt); gr.receiveShadow = true; g.add(gr);
    // estrada até a rodovia
    const x0 = hx0 + T / 2, x1 = tx - span; ribbon(g, [[x0, zt], [x1, zt]], T, asp, .2); G.roadsAx.push({ v: false, c: zt, a: x0, b: tx + span, far: true, dirt: W2 });
    sign(g, x0 + 30, zt - T / 2 - 8, `${v.e} ${v.n} →`, W2 ? '#8a4a1e' : '#2a6fd1');
    const built = lines.slice(0, v.ruas);
    lines.forEach((l, k) => { if (k >= v.ruas + 1) return; const pts = l.v ? [[l.c, l.a], [l.c, l.b]] : [[l.a, l.c], [l.b, l.c]];
      if (k < v.ruas) { ribbon(g, pts, T * .8, asp, .22); G.roadsAx.push({ v: l.v, c: l.c, a: l.a, b: l.b, far: true, dirt: W2 }); }
      else { ribbon(g, pts, T * .8, plan, .12); const mx = l.v ? l.c : tx + (k % 2 ? -1 : 1) * d * .5, mz = l.v ? zt + d * .5 : l.c; const pm = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), std({ map: padTex('🚧 RUA PLANEJADA', '#f2a22a') })); pm.rotation.x = -Math.PI / 2; if (l.v) pm.rotation.z = Math.PI / 2; pm.position.set(mx, .3, mz); g.add(pm); } });
    // lotes ao longo das ruas abertas
    const slots = []; built.forEach((l, k) => { for (let u = l.a + 30; u <= l.b - 30; u += M2 ? 54 : 44) { if (built.some(o => o.v !== l.v && Math.abs(o.c - u) < 30)) continue; [-1, 1].forEach(sd => { const off = T * .4 + (M2 ? 22 : 16); const x = l.v ? l.c + sd * off : u, z = l.v ? u : l.c + sd * off; if (Math.abs(x - tx) > span + 5 || Math.abs(z - zt) > span + 5) return; if (slots.some(q => Math.abs(q.x - x) < 30 && Math.abs(q.z - z) < 30)) return; if (built.some(o => o !== l && (o.v ? Math.abs(x - o.c) < T * .4 + 14 && z > o.a && z < o.b : Math.abs(z - o.c) < T * .4 + 14 && x > o.a && x < o.b))) return; slots.push({ x, z, ry: l.v ? (sd > 0 ? -Math.PI / 2 : Math.PI / 2) : (sd > 0 ? Math.PI : 0), door: l.v ? [l.c + sd * T * .25, z] : [x, l.c + sd * T * .25] }); }); } });
    if (W2) { const rv = [[tx + d * .5, zt - T * .4 - 30], [tx - d * .5, zt - T * .4 - 26], [tx - d * .5, zt + T * .4 + 24], [tx + d * 1.5, zt + d * .55]]; for (let i = slots.length - 1; i >= 0; i--) if (rv.some(([x, z]) => Math.hypot(slots[i].x - x, slots[i].z - z) < 36)) slots.splice(i, 1); }
    slots.sort((a, b) => Math.hypot(a.x - tx, a.z - zt) - Math.hypot(b.x - tx, b.z - zt));
    const cityPad = slots.shift(), shopSlot = v.loja ? slots.shift() : null, nB = Math.min(slots.length, Math.floor(v.pop / (M2 ? 16 : W2 ? 4 : 5)) + (W2 ? 4 : 2));
    const HC = ['#f2e2c4', '#e8c8a0', '#cfe0c4', '#d8c8e8', '#f4e3a1', '#c9d8e8', '#f0d0c0'], RC2 = ['#a8432a', '#7a4e2a', '#2f8f6f', '#5a3820', '#2b5fb8'];
    const WC = ['#8a5a32', '#a06a3a', '#7a4a28', '#b08050', '#6b4325'];
    const TV9 = ['#f6e2b8', '#f2b8a0', '#bcd8ec', '#cfe8c0', '#f7d06a', '#e8a8b8', '#f4f1ea', '#d8c4ec'];
    slots.slice(0, nB).forEach((sl, k) => { const r = hs(k + 1); const VK9 = (n, s9, w9) => { const m = kput(g, n, sl.x, .1, sl.z, sl.ry, s9); if (!m) return false; if (!W2) m.geometry = tinted(n, TV9[Math.floor(hs(k + 17) * 8)]); m.userData.noMerge = true; casaM(m, n); solid(sl.x, sl.z, w9, w9); return true; };
      if (M2 && KIT.ca_apto0) { const q = hs(k + 9) * (1 + v.lvl * .08); if (VK9(q > .78 ? 'ca_torre' + (k % 3) : 'ca_apto' + (q > .5 ? 2 : q > .25 ? 1 : 0), q > .78 ? 1.9 : 2.5, 24)) return; }
      else if (!W2 && KIT.ca_colonial) { const L9 = ['ca_colonial', 'ca_chale', 'ca_fazenda', 'ca_sobrado', 'ca_moderna', 'ca_colonial']; if (VK9(L9[Math.floor(hs(k + 5) * 6)], 2.15, 17)) return; }
      if (M2) { const h = 30 + hs(k + 9) * (40 + v.lvl * 14), w = 30, dd = 28; box(g, w, h, dd, ['#c9ccd2', '#a8b4c4', '#d8d2c4', '#8a96a8'][k % 4], sl.x, 0, sl.z); const wm = new THREE.Mesh(new THREE.BoxGeometry(w + .2, h - 4, dd + .2), std({ map: windowsTex(.4), transparent: true, opacity: .9 })); wm.position.set(sl.x, h / 2, sl.z); g.add(wm); solid(sl.x, sl.z, w, dd); }
      else if (W2) { const w = 18, dd = 16, h = 11.4, o = new THREE.Group(); o.position.set(sl.x, 0, sl.z); o.rotation.y = sl.ry; g.add(o); const nw = AB.LU.oesteM(k % 5), mw = kput(o, nw, 0, 0, 0); mw.userData.noMerge = true; casaM(mw, nw); CASAS[CASAS.length - 1].lt = k % 8; const sg = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, 3), std({ map: padTex(['ARMAZÉM', 'XERIFE', 'BARBEIRO', 'HOTEL', 'FERREIRO', 'CORREIO', 'BANCO', 'ESTÁBULO'][k % 8], '#c8a060') })); sg.position.set(0, h + 2.2, dd / 2 + .7); o.add(sg); solid(sl.x, sl.z, w + 4, dd + 4); }
      else { const w = 15 + r * 6, dd = 13, h = 7 + r * 4, rot = sl.ry; box(g, w, h, dd, HC[k % HC.length], sl.x, 0, sl.z, { ry: rot }); gable(g, w, 4.5, dd, RC2[k % RC2.length], sl.x, h, sl.z, rot + Math.PI / 2); solid(sl.x, sl.z, w, w); if (r > .6) tree(g, sl.x + 12, sl.z + 10, .6); } });
    slots.slice(nB, nB + 4).forEach(sl => box(g, 18, .3, 18, '#9c7a4e', sl.x, .05, sl.z, { shadow: false }));
    // prefeitura e loja do jogador
    if (cityPad) { const hb = W2 ? 12 : 14; box(g, 26, hb, 20, W2 ? '#c8a070' : '#f4f1ea', cityPad.x, 0, cityPad.z, { ry: cityPad.ry }); if (!W2) hip(g, 30, 7, 24, '#2b5fb8', cityPad.x, hb, cityPad.z); solid(cityPad.x, cityPad.z, 26, 26);
      const px = cityPad.x + Math.sin(cityPad.ry) * 0 + (Math.abs(Math.sin(cityPad.ry)) > .5 ? -Math.sign(Math.sin(cityPad.ry)) * 20 : 0), pz = cityPad.z + (Math.abs(Math.sin(cityPad.ry)) > .5 ? 0 : Math.cos(cityPad.ry) * 20);
      const m1 = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🏛️ PREFEITURA', '#f2c230') })); m1.rotation.x = -Math.PI / 2; m1.position.set(px, .34, pz); g.add(m1);
      G.pads.push({ x: px, z: pz, r: 13, kind: 'vila', vid: vi, name: 'Prefeitura de ' + v.n, emoji: v.e, cityName: v.n }); }
    if (shopSlot) { box(g, 22, 10, 18, '#2fb86a', shopSlot.x, 0, shopSlot.z, { ry: shopSlot.ry }); const sg = new THREE.Mesh(new THREE.PlaneGeometry(20, 4), std({ map: padTex('🏪 SUA LOJA', '#2fb86a') })); sg.position.set(shopSlot.x, 12.5, shopSlot.z); sg.rotation.y = shopSlot.ry; g.add(sg); solid(shopSlot.x, shopSlot.z, 22, 22); }
    label(g, tx, M2 ? 170 : 60, zt, v.e, v.n, `nível ${v.lvl} · ${v.pop} hab. · ${v.ruas}/${v.max} ruas`, M2 ? 3 : 2.2);
    if (W2) oesteExtras(g, geo0, v);
    G.vilaDoors[v.k] = slots.slice(0, nB).map(sl => sl.door).filter(Boolean); try { townExtras(g, v, geo0); } catch (e) { console.warn('town extras', e); }
  });
}
function oesteExtras(g, P, v) {
  const { tx, zt, span, d } = P, hs = a => { const x = Math.sin(a * 41.3) * 9731.7; return x - Math.floor(x); };
  // saloon da Treta, banco, cadeia e caixa d'água (modelos realistas do Fazendo Fazenda a Treta, feitos no Blender)
  const sx = tx + d * .5, sz = zt - T * .4 - 30;
  const sal = txtModel('saloon', 34); sal.position.set(sx, 0, sz); g.add(sal); solid(sx, sz, 34, 26);
  const bn = txtModel('banco', 26); bn.position.set(tx - d * .5, 0, zt - T * .4 - 26); g.add(bn); solid(tx - d * .5, zt - T * .4 - 26, 26, 22);
  const cd = txtModel('cadeia', 24); cd.position.set(tx - d * .5, 0, zt + T * .4 + 24); cd.rotation.y = Math.PI; g.add(cd); solid(tx - d * .5, zt + T * .4 + 24, 24, 20);
  const cx2 = tx + d * 1.5, cz2 = zt + d * .55, ca = txtModel('caixadagua', 12); ca.position.set(cx2, 0, cz2); g.add(ca); G.circ.push({ x: cx2, z: cz2, r: 5 });
  const m1 = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), std({ map: padTex('🤠 SALOON · TRETA', '#c8642a') })); m1.rotation.x = -Math.PI / 2; m1.position.set(sx, .34, zt - T * .4 - 6); g.add(m1);
  G.pads.push({ x: sx, z: zt - T * .4 - 6, r: 13, kind: 'treta', name: 'Saloon da Treta', emoji: '🤠' });
  label(g, sx, 34, sz, '🤠', 'Saloon', 'jogue Fazendo Fazenda a Treta', 1.3);
  // moinho, cactos, pedras vermelhas e bolas de feno rolando
  const wx = tx - span + 40, wz = zt + span - 40; box(g, 2, 22, 2, '#6b4325', wx, 0, wz); const blades = new THREE.Group(); blades.position.set(wx, 22, wz + 1.4); g.add(blades); for (let i = 0; i < 8; i++) { const b = box(blades, 1.2, 7, .3, '#d8d0c0', 0, 0, 0, { shadow: false }); b.geometry.translate(0, 0, 0); b.rotation.z = i / 8 * 6.283; b.position.set(Math.sin(i / 8 * 6.283) * -3.5, Math.cos(i / 8 * 6.283) * 3.5 - 3.5, 0); } G.anim.push(t => { blades.rotation.z = t * 1.2; }); G.circ.push({ x: wx, z: wz, r: 2 });
  const cm = mat('cacto', { color: '#4f8a3a', roughness: .8 });
  for (let i = 0; i < 46; i++) { const a = hs(i) * 6.283, r = span + 40 + hs(i + 50) * 380, x = tx + Math.cos(a) * r, z = zt + Math.sin(a) * r; if (Math.abs(z - zt) < T) continue; const c = new THREE.Group(); c.position.set(x, G.terrainH ? 0 : 0, z); g.add(c); const s2 = .8 + hs(i + 9) * .9;
    const tr = new THREE.Mesh(geo('cT', () => new THREE.CylinderGeometry(1, 1.1, 9, 8).translate(0, 4.5, 0)), cm); tr.scale.setScalar(s2); c.add(tr); [-1, 1].forEach(sd => { if (hs(i + sd * 3) < .3) return; const arm = new THREE.Mesh(geo('cA', () => new THREE.CylinderGeometry(.7, .7, 4, 7).translate(0, 2, 0)), cm); arm.scale.setScalar(s2); arm.position.set(sd * 2 * s2, 3.5 * s2, 0); c.add(arm); const el = new THREE.Mesh(geo('cE', () => new THREE.CylinderGeometry(.7, .7, 2.4, 7).rotateZ(Math.PI / 2)), cm); el.scale.setScalar(s2); el.position.set(sd * 1.2 * s2, 3.5 * s2, 0); c.add(el); }); G.circ.push({ x, z, r: 1.3 * s2 }); }
  for (let i = 0; i < 18; i++) { const a = hs(i + 200) * 6.283, r = span + 120 + hs(i + 300) * 420, x = tx + Math.cos(a) * r, z = zt + Math.sin(a) * r, s2 = 4 + hs(i + 7) * 10; const m = new THREE.Mesh(geo('mesa', () => new THREE.CylinderGeometry(.8, 1, 1, 7).translate(0, .5, 0)), mat('mesaR', { color: '#b8643a', roughness: 1, flatShading: true })); m.scale.set(s2 * 1.6, s2 * 1.4, s2 * 1.3); m.position.set(x, 0, z); g.add(m); G.circ.push({ x, z, r: s2 * 1.4 }); }
  const tm = mat('feno', { color: '#b89a5a', roughness: 1, flatShading: true }); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(geo('feno', () => new THREE.IcosahedronGeometry(1.4, 0)), tm); g.add(b); const st = { a: hs(i + 70) * 6.283, r0: 40 + hs(i + 80) * span, sp: 6 + hs(i) * 8 };
    G.anim.push(t => { const L2 = span + 300, rr = 20 + (st.r0 + t * st.sp) % L2; const x = tx + Math.cos(st.a) * rr, z = zt + Math.sin(st.a) * rr; b.position.set(x, 1.4 + Math.abs(Math.sin(rr * .4)) * 1.2, z); b.rotation.x = t * st.sp * .7; }); }
}

/* ================= 🎡 DISTRITO DE LAZER DE MONTE CLARO: obras financiadas pelo jogador, shopping, cassino, balada, tiro, estádio, golfe, vôlei, tênis e zoológico ================= */
const LZ = { shopping: ['N', 230], cassino: ['N', 120], slots: ['N', 110], balada: ['N', 120], armas: ['N', 120], estadio: ['S', 270], golfe: ['S', 240], volei: ['S', 120], tenis: ['S', 120] };
const IX = -30000, IZ = -30000; // salas internas (longe do mundo): shopping, balada e clube de tiro
function lazerBuild(root, D) {
  const v = (D.vilas || []).find(q => q.k === 'monteclaro'); if (!v || !D.dist) return; const P0 = vilaGeo(v, G.L), { zt, hx0, tx, span } = P0, g = new THREE.Group(); root.add(g); G.far.push({ g, z: zt, span: 500 });
  const info = {}; D.dist.forEach(q => { info[q.k] = q; }); G.lzInfo = info;
  const xs = hx0 + 300, xe = tx - span - 20, zN = zt - T / 2 - 16, zS = zt + T / 2 + 16, DEP = 180;
  G.flatZones.push([xs - 60, zN - DEP - 60, xe + 40, zS + DEP + 60]);
  const zoo = { x: tx, z: zt + span + 260, w: 440, d: 360 }; G.flatZones.push([zoo.x - zoo.w / 2 - 60, zoo.z - zoo.d / 2 - 100, zoo.x + zoo.w / 2 + 60, zoo.z + zoo.d / 2 + 60]);
  const asp = mat('regAsp', { color: '#6d7076', roughness: .85 }); ribbon(g, [[tx, zt + span], [tx, zoo.z - zoo.d / 2]], T * .8, asp, .21); G.roadsAx.push({ v: true, c: tx, a: zt + span - 4, b: zoo.z - zoo.d / 2 + 4, far: true });
  const cur = { N: xs, S: xs }; G.lzLots = {};
  Object.keys(LZ).forEach(k => { const [sd, w] = LZ[k], x0 = cur[sd]; cur[sd] += w + 20; const side = sd === 'N' ? -1 : 1, cx = x0 + w / 2, cz = (side < 0 ? zN : zS) + side * DEP / 2, fz = side < 0 ? zN : zS;
    const L = { k, cx, cz, w, d: DEP, side, fz, px: cx, pz: fz - side * 4 }; G.lzLots[k] = L; lzLot(g, L, info[k]); });
  lzLot(g, { k: 'zoo', cx: zoo.x, cz: zoo.z, w: zoo.w, d: zoo.d, side: 1, fz: zoo.z - zoo.d / 2, px: zoo.x + 30, pz: zoo.z - zoo.d / 2 - 6, zoo: 1 }, info.zoo);
  label(g, (xs + xe) / 2, 40, zt, '🎡', 'Distrito de Lazer', 'obras de Monte Claro: ajude a construir', 1.8);
  lzInteriors(root, info);
}
function lzLot(g, L, inf) {
  if (!inf) return; const { cx, cz, w, d, side, fz } = L; G.lzLots[L.k] = L;
  const pad = (txt, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), std({ map: padTex(txt, col) })); m.rotation.x = -Math.PI / 2; m.position.set(L.px, .35, L.pz); g.add(m); };
  if (inf.st !== 'pronto') {
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(w - 6, d - 6), mat('lzDirt', { color: '#a88a5a', roughness: 1 })); lot.rotation.x = -Math.PI / 2; lot.position.set(cx, .15, cz); lot.receiveShadow = true; g.add(lot);
    [[0, -d / 2, w, .4], [0, d / 2, w, .4], [-w / 2, 0, .4, d], [w / 2, 0, .4, d]].forEach(([dx, dz, a, b]) => box(g, a, 2, b, '#f2a22a', cx + dx, 0, cz + dz, { shadow: false }));
    const bb = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), std({ map: labelTex(inf.e, inf.n, inf.st === 'obra' ? `🏗️ em obra · pronto no dia ${inf.until}` : `ajude a construir · 💰${inf.fund}/${inf.goal}`), side: THREE.DoubleSide })); bb.position.set(cx, 14, fz + side * 12); g.add(bb); box(g, .8, 8, .8, '#5a3820', cx - 14, 0, fz + side * 12); box(g, .8, 8, .8, '#5a3820', cx + 14, 0, fz + side * 12);
    if (inf.st === 'obra') { const sc = new THREE.Group(); sc.position.set(cx, 0, cz); g.add(sc); scaffold(sc, Math.min(w, d) * .6, 28, {}); }
    pad(inf.st === 'obra' ? '🏗️ EM OBRA' : '🏗️ AJUDE A OBRA', '#f2a22a'); G.pads.push({ x: L.px, z: L.pz, r: 13, kind: 'obra', lk: L.k, name: inf.n, emoji: inf.e }); return;
  }
  pad(inf.e + ' ' + inf.n.split(' ')[0].toUpperCase(), '#2fb86a'); G.pads.push({ x: L.px, z: L.pz, r: 13, kind: 'lazer', lk: L.k, name: inf.n, emoji: inf.e });
  const fr = (h) => fz + side * (h || 30); // frente do prédio
  const B = (bw, bh, bd, col, opt) => { const b = box(g, bw, bh, bd, col, cx, 0, cz + side * 6, opt); solid(cx, cz + side * 6, bw, bd); return b; };
  const sign = (txt, col, y, ww = 40) => { const s2 = new THREE.Mesh(new THREE.PlaneGeometry(ww, ww / 4), std({ map: padTex(txt, col), emissive: '#ffffff', emissiveIntensity: .25, emissiveMap: padTex(txt, col) })); s2.position.set(cx, y, cz + side * 6 - side * (d - 40) / 2 - side * .8); if (side > 0) s2.rotation.y = Math.PI; g.add(s2); };
  const k = L.k;
  if (k === 'shopping') { B(w - 30, 26, d - 40, '#e8e2d6'); box(g, w - 26, 2, d - 36, '#2fb86a', cx, 26, cz + side * 6, { shadow: false }); const gl = new THREE.Mesh(new THREE.BoxGeometry(w - 60, 10, 1), std({ color: '#8ac8ef', transparent: true, opacity: .7, metalness: .4 })); gl.position.set(cx, 12, cz + side * 6 - side * (d - 40) / 2 - side * .6); g.add(gl); sign('🛍️ SHOPPING MONTE CLARO', '#2fb86a', 22, 70);
    const ramp = box(g, 26, .6, 30, '#5a5f66', cx - w / 2 + 40, 0, fz + side * 22, { shadow: false }); const pg = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), std({ map: padTex('🅿️ GARAGEM', '#2b5fb8') })); pg.rotation.x = -Math.PI / 2; pg.position.set(cx - w / 2 + 40, .7, fz + side * 14); g.add(pg); }
  else if (k === 'cassino') { B(w - 20, 22, d - 50, '#2b1d3a'); box(g, w - 16, 3, d - 46, '#f2c230', cx, 22, cz + side * 6, { shadow: false }); sign('🎰 CASSINO ROYAL', '#a8242a', 17, 60); for (let i = 0; i < 6; i++) box(g, 1.2, 14, 1.2, '#f2c230', cx - w / 2 + 16 + i * (w - 32) / 5, 0, fr(20), { shadow: false }); }
  else if (k === 'slots') { B(w - 20, 16, d - 60, '#3a1d5a'); sign('🎰 CAÇA-NÍQUEIS', '#d86ab8', 13, 52); }
  else if (k === 'balada') { B(w - 20, 18, d - 60, '#141420'); sign('🪩 BALADA NEON', '#2fd3ff', 14, 52); const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(4, 1), std({ color: '#dfe6ee', metalness: .9, roughness: .15, flatShading: true })); ball.position.set(cx, 24, cz + side * 6); g.add(ball); G.anim.push(t => { ball.rotation.y = t; }); }
  else if (k === 'armas') { B(w - 20, 14, d - 60, '#5a5f45'); sign('🎯 CLUBE DE TIRO', '#c8202a', 11, 52); }
  else if (k === 'estadio') { const ring = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 - 10, w / 2 - 4, 22, 32, 1, true), std({ color: '#d8d2c4', side: THREE.DoubleSide })); ring.scale.z = .62; ring.position.set(cx, 11, cz + side * 6); g.add(ring);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(w - 90, d - 90), std({ map: canvasTex(256, 160, (c, W2, H2) => { c.fillStyle = '#3f9a3a'; c.fillRect(0, 0, W2, H2); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#47a842' : '#3f9a3a'; c.fillRect(i * W2 / 8, 0, W2 / 8, H2); } c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(6, 6, W2 - 12, H2 - 12); c.beginPath(); c.moveTo(W2 / 2, 6); c.lineTo(W2 / 2, H2 - 6); c.stroke(); c.beginPath(); c.arc(W2 / 2, H2 / 2, 22, 0, 7); c.stroke(); c.strokeRect(6, H2 / 2 - 30, 30, 60); c.strokeRect(W2 - 36, H2 / 2 - 30, 30, 60); }) }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(cx, .3, cz + side * 6); g.add(pitch); L.pitch = { x: cx, z: cz + side * 6, w: w - 90, d: d - 90 };
    for (let a = 0; a < 6.28; a += .09) { const r = w / 2 - 8; G.circ.push({ x: cx + Math.cos(a) * r, z: cz + side * 6 + Math.sin(a) * r * .62, r: 4 }); } sign('🏟️ ARENA MONTE CLARO', '#2b5fb8', 26, 64); }
  else if (k === 'golfe') { const gr = new THREE.Mesh(new THREE.PlaneGeometry(w - 16, d - 16), mat('golfG', { color: '#5fbf4a', roughness: .9 })); gr.rotation.x = -Math.PI / 2; gr.position.set(cx, .25, cz); g.add(gr);
    const hole = { x: cx + w / 2 - 50, z: cz + side * 30 }, tee = { x: cx - w / 2 + 40, z: cz - side * 30 }; L.hole = hole; L.tee = tee;
    const gn = new THREE.Mesh(new THREE.CircleGeometry(22, 24), mat('golfGreen', { color: '#7fdc5a' })); gn.rotation.x = -Math.PI / 2; gn.position.set(hole.x, .3, hole.z); g.add(gn); box(g, .3, 9, .3, '#f4f4f0', hole.x, 0, hole.z, { shadow: false }); box(g, 3.5, 2, .1, '#d9302a', hole.x + 1.8, 7, hole.z, { shadow: false });
    const sand = new THREE.Mesh(new THREE.CircleGeometry(12, 16), mat('golfSand', { color: '#e8d6a0' })); sand.rotation.x = -Math.PI / 2; sand.position.set(cx + 10, .28, cz); g.add(sand); for (let i = 0; i < 6; i++) tree(g, cx - w / 2 + 30 + i * 36, cz + side * (d / 2 - 14), .7); }
  else if (k === 'volei' || k === 'tenis') { const cw = k === 'tenis' ? 36 : 30, cd = k === 'tenis' ? 78 : 60, ct = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), mat('court' + k, { color: k === 'tenis' ? '#c86a3a' : '#e8c890' })); ct.rotation.x = -Math.PI / 2; ct.position.set(cx, .3, cz); g.add(ct);
    const ln = (x, z, a, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b), mat('cline', { color: '#ffffff' })); m.rotation.x = -Math.PI / 2; m.position.set(x, .34, z); g.add(m); }; ln(cx, cz - cd / 2, cw, .4); ln(cx, cz + cd / 2, cw, .4); ln(cx - cw / 2, cz, .4, cd); ln(cx + cw / 2, cz, .4, cd);
    box(g, cw + 4, k === 'volei' ? 1.2 : 1.4, .1, '#f4f4f0', cx, k === 'volei' ? 4.8 : 1.4, cz, { shadow: false }); [-1, 1].forEach(s2 => box(g, .35, k === 'volei' ? 6.2 : 3, .35, '#5a5f66', cx + s2 * (cw / 2 + 2), 0, cz, { shadow: false }));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => box(g, .4, 8, .4, '#2b2b33', cx + a * (cw / 2 + 8), 0, cz + b * (cd / 2 + 8), { shadow: false })); L.court = { x: cx, z: cz, cw, cd };
    const np = walker(null, k === 'tenis' ? '#f4f4f0' : '#f2c230'); np.position.set(cx, 0, cz - cd / 2 + 8); np.rotation.y = Math.PI; L.npc = np; }
  else if (k === 'zoo') zooBuild(g, L);
}
function zooBuild(g, L) {
  const { cx, cz, w, d } = L, gr = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('zooG', { color: '#7aa84a', roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(cx, .12, cz); g.add(gr);
  const gate = box(g, 30, 2, 2, '#7a4e2a', cx, 10, cz - d / 2); [-1, 1].forEach(s2 => box(g, 2, 12, 2, '#7a4e2a', cx + s2 * 15, 0, cz - d / 2)); const sg = new THREE.Mesh(new THREE.PlaneGeometry(26, 6), std({ map: padTex('🦁 ZOOLÓGICO', '#2f8f6f') })); sg.position.set(cx, 15, cz - d / 2 - 1.2); g.add(sg);
  const AN = [['leao', 'Leão', '🦁', '#c9b070', .9], ['onca', 'Onça-pintada', '🐆', '#6f9a46', .9], ['girafa', 'Girafa', '🦒', '#c9b070', .95], ['elefante', 'Elefante', '🐘', '#b8a070', 1.1], ['zebra', 'Zebra', '🦓', '#c9b070', .95], ['hipopotamo', 'Hipopótamo', '🦛', '#5a8a9a', 1], ['jacare', 'Jacaré', '🐊', '#4f8a8a', 1], ['arara', 'Arara-vermelha', '🦜', '#6f9a46', 1.2], ['tucano', 'Tucano', '🐦', '#6f9a46', 1.2]];
  G.zooAn = []; const cols = 3, ew = (w - 60) / cols, ed = (d - 120) / 3;
  AN.forEach(([m, n, e, col, s], i) => { const ex = cx - w / 2 + 30 + ew * (i % cols) + ew / 2, ez = cz - d / 2 + 70 + ed * Math.floor(i / cols) + ed / 2, aw = ew - 26, ad = ed - 26;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(aw, ad), mat('zooE' + col, { color: col, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(ex, .2, ez); g.add(fl);
    if (m === 'hipopotamo' || m === 'jacare') { const lk = new THREE.Mesh(new THREE.CircleGeometry(Math.min(aw, ad) * .3, 20), mat('zooW', { color: '#3f93cf', roughness: .2, metalness: .2 })); lk.rotation.x = -Math.PI / 2; lk.position.set(ex + aw * .2, .26, ez); g.add(lk); }
    [[0, -ad / 2, aw, .3], [0, ad / 2, aw, .3], [-aw / 2, 0, .3, ad], [aw / 2, 0, .3, ad]].forEach(([dx, dz, a, b]) => { box(g, a, 3.2, b, '#8a7a5a', ex + dx, 0, ez + dz, { shadow: false }); G.aabb.push({ x0: ex + dx - a / 2 - .4, x1: ex + dx + a / 2 + .4, z0: ez + dz - b / 2 - .4, z1: ez + dz + b / 2 + .4 }); });
    tree(g, ex - aw / 2 + 8, ez - ad / 2 + 8, .6);
    const k2 = 1 + (m === 'zebra' || m === 'arara' ? 2 : m === 'leao' || m === 'girafa' ? 1 : 0); for (let j = 0; j < k2; j++) { const o = mdl(m, s * (m === 'arara' || m === 'tucano' ? 1.6 : 1)); g.add(o); const a = { o, x: ex + (Math.random() - .5) * aw * .5, z: ez + (Math.random() - .5) * ad * .5, bx: [ex - aw / 2 + 6, ex + aw / 2 - 6], bz: [ez - ad / 2 + 6, ez + ad / 2 - 6], w: Math.random() * 3, sp: m === 'jacare' || m === 'hipopotamo' ? 1.5 : 3.5, fly: m === 'arara' || m === 'tucano' }; a.tx = a.x; a.tz = a.z; G.zooAn.push(a); }
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), std({ map: padTex(e + ' ' + n.toUpperCase(), '#2f8f6f') })); pm.rotation.x = -Math.PI / 2; pm.position.set(ex, .32, ez - ad / 2 - 7); g.add(pm); G.pads.push({ x: ex, z: ez - ad / 2 - 7, r: 7, kind: 'zooinfo', name: n, emoji: e, an: m }); });
  // caminho e visitantes
  for (let i = 0; i < 14; i++) { const p = walker(null); p.position.set(cx - w / 2 + 40 + Math.random() * (w - 80), 0, cz - d / 2 + 40 + Math.random() * 30); p.rotation.y = Math.random() * 6; (G.zooPpl = G.zooPpl || []).push({ a: p, x: p.position.x, z: p.position.z, t: Math.random() * 4, tx: p.position.x, tz: p.position.z, cx, cz, w, d }); }
}
function lzInteriors(root, info) {
  const g = new THREE.Group(); root.add(g);
  const room = (x, z, w, d, col, wallC) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('flr' + col, { color: col, roughness: .6 })); f.rotation.x = -Math.PI / 2; f.position.set(x, .05, z); f.receiveShadow = true; g.add(f);
    [[0, -d / 2, w, 1], [0, d / 2, w, 1], [-w / 2, 0, 1, d], [w / 2, 0, 1, d]].forEach(([dx, dz, a, b]) => { box(g, a, 14, b, wallC, x + dx, 0, z + dz, { shadow: false }); G.aabb.push({ x0: x + dx - a / 2, x1: x + dx + a / 2, z0: z + dz - b / 2, z1: z + dz + b / 2 }); }); };
  const exitPad = (x, z, to, txt) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), std({ map: padTex('🚪 SAIR', '#d9302a') })); m.rotation.x = -Math.PI / 2; m.position.set(x, .3, z); g.add(m); G.pads.push({ x, z, r: 7, kind: 'isair', to, name: txt, emoji: '🚪' }); };
  if (info.shopping && info.shopping.st === 'pronto') { const x = IX, z = IZ; room(x, z, 240, 70, '#efe8dc', '#f4f1ea'); exitPad(x - 108, z, 'shopping', 'Voltar à garagem');
    const M = G.D.mall || { shops: [] }; for (let i = 0; i < 8; i++) { const sx = x - 75 + (i % 4) * 50, sz = z + (i < 4 ? -1 : 1) * 24, sh = M.shops[i] || {}; box(g, 40, 12, 14, sh.own === 'me' ? '#2fb86a' : ['#d86ab8', '#2b5fb8', '#f2a22a', '#6a3fa0'][i % 4], sx, 0, sz + (i < 4 ? -1 : 1) * 4);
      const vit = new THREE.Mesh(new THREE.PlaneGeometry(34, 8), std({ map: padTex((sh.e || '🏪') + ' ' + (sh.n || 'Loja'), sh.own === 'me' ? '#2fb86a' : sh.own ? '#7a8088' : '#f2c230') })); vit.position.set(sx, 7, sz + (i < 4 ? 1 : -1) * 3.1); if (i >= 4) vit.rotation.y = Math.PI; g.add(vit);
      G.pads.push({ x: sx, z: sz + (i < 4 ? 1 : -1) * 6, r: 6, kind: 'mallshop', mi: i, name: sh.n || 'Loja', emoji: sh.e || '🏪' }); }
    for (let i = 0; i < 4; i++) { box(g, 4, 2.6, 4, '#f4f4f0', x + 95, 0, z - 12 + i * 8); }
    for (let i = 0; i < 18; i++) { const p = walker(null); p.position.set(x - 100 + Math.random() * 200, 0, z - 8 + Math.random() * 16); p.rotation.y = Math.random() * 6; (G.inPpl = G.inPpl || []).push({ a: p, x: p.position.x, z: p.position.z, t: Math.random() * 3, tx: p.position.x, tz: p.position.z, cx: x, cz: z, w: 220, d: 20 }); } }
  if (info.balada && info.balada.st === 'pronto') { const x = IX + 600, z = IZ; room(x, z, 90, 90, '#141420', '#1b1b2a'); exitPad(x - 38, z + 38, 'balada', 'Sair da balada');
    const tiles = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshStandardMaterial({ color: '#222', emissive: '#ff00aa', emissiveIntensity: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(x - 21 + i * 6, .1, z - 21 + j * 6); g.add(m); tiles.push(m); }
    const C2 = ['#ff2d95', '#2fd3ff', '#f2e22a', '#7cff5a', '#a35bff', '#ff7a1a']; G.anim.push(t => { const b = Math.floor(t * 2.1); tiles.forEach((m, k) => m.material.emissive.set(C2[(b + k * 7 + (k >> 3)) % C2.length])); });
    box(g, 20, 4, 6, '#2b2b3a', x, 0, z - 40); const dj = walker(null, '#2fd3ff'); dj.position.set(x, 0, z - 42); dj.pose = 'dance';
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), std({ color: '#dfe6ee', metalness: .9, roughness: .1, flatShading: true })); ball.position.set(x, 12, z); g.add(ball); G.anim.push(t => { ball.rotation.y = t * 1.5; });
    G.dancers = []; for (let i = 0; i < 40; i++) { const p = walker(null); const a = Math.random() * 6.28, r = 4 + Math.random() * 20; p.position.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); p.rotation.y = Math.random() * 6; p.pose = 'dance'; p.t0 = Math.random() * 9; G.dancers.push(p); }
    G.pads.push({ x, z: z + 4, r: 9, kind: 'pista', name: 'Pista de dança', emoji: '💃' }); }
  if (info.armas && info.armas.st === 'pronto') { const x = IX + 1200, z = IZ; room(x, z, 60, 160, '#6b6a60', '#4a4a40'); exitPad(x - 22, z + 70, 'armas', 'Sair do clube');
    for (let i = 0; i < 4; i++) box(g, 1, 3, 1, '#2b2b33', x - 22 + i * 15, 0, z + 54); box(g, 58, 2.6, 2, '#7a4e2a', x, 0, z + 52);
    G.targets = []; for (let i = 0; i < 6; i++) { const t2 = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, .3, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c, w, h) => { [['#f4f4f0', 32], ['#d9302a', 24], ['#f4f4f0', 16], ['#d9302a', 8]].forEach(([cl, r]) => { c.fillStyle = cl; c.beginPath(); c.arc(32, 32, r, 0, 7); c.fill(); }); }) })); disc.position.y = 6; t2.add(disc); box(t2, .4, 6, .4, '#5a3820', 0, 0, 0, { shadow: false }); t2.position.set(x - 20 + i * 8, 0, z - 30 - (i % 3) * 18); g.add(t2); G.targets.push({ g: t2, disc, ph: i * 1.3, sp: .6 + (i % 3) * .35, z: t2.position.z, x0: x, hit: 0 }); }
    G.pads.push({ x, z: z + 60, r: 8, kind: 'tiro', name: 'Baia de tiro', emoji: '🎯' }); G.rangePos = { x, z: z + 62 }; }
}
// a pista de dança, o tiro, o estádio, o golfe e o vôlei/tênis
function lzEnter(k) { const L = G.lzLots[k], c = G.car;
  if (k === 'shopping') { if (c.mode !== 'foot') footOn(); G.inside = { k, back: { x: L.px, z: L.pz - L.side * 10 } }; teleport(IX - 100, IZ, 0); toast('🛍️ Bem-vindo ao Shopping Monte Claro! Pare nas faixas das lojas', 2600); return; }
  if (k === 'balada') { if (!pay(15)) return; if (c.mode !== 'foot') footOn(); G.inside = { k, back: { x: L.px, z: L.pz - L.side * 10 } }; teleport(IX + 600 - 30, IZ + 30, -Math.PI / 2); toast('🪩 Balada Neon! Vá para a pista e toque 💃 Dançar', 2600); AU.sfx('cheer', .5); return; }
  if (k === 'armas') { if (c.mode !== 'foot') footOn(); G.inside = { k, back: { x: L.px, z: L.pz - L.side * 10 } }; teleport(IX + 1200, IZ + 64, -Math.PI / 2); toast('🎯 Clube de tiro: pare na baia e comece a rodada', 2400); return; }
  if (k === 'cassino' || k === 'slots') { if (H.casino) H.casino(k); return; }
  if (k === 'estadio') { if (!pay(15)) return; matchStart(L); return; }
  if (k === 'golfe') { if (!pay(12)) return; golfStart(L); return; }
  if (k === 'volei' || k === 'tenis') { if (!pay(8)) return; rallyStart(L, k); return; }
  if (k === 'zoo') { if (!pay(10)) return; if (c.mode !== 'foot') footOn(); teleport(L.px - 30, L.pz + 30, Math.PI / 2); toast('🦁 Bem-vindo ao zoológico! Ande pelos recintos e pare nas placas', 2600); }
}
function pay(n) { const r = H.distAct('x', 'pay|' + n); if (!r.ok) { toast(r.msg || `Falta dinheiro (💰${n})`, 1500); AU.sfx('lose'); return false; } AU.sfx('coin'); return true; }
function win(n, msg) { if (n > 0) { H.distAct('x', 'win|' + n); AU.sfx('coin'); } toast(msg, 3200); }
function lzExit() { const I = G.inside; if (!I) return; G.inside = null; if (G.meW) G.meW.pose = null; G.mg = null; teleport(I.back.x, I.back.z, 0); toast('🚶 De volta à rua', 1200); }
// 🎯 tiro ao alvo: toque nos alvos (10 tiros)
function shootStart() { G.mg = { k: 'tiro', shots: 10, pts: 0, t: 0, btns: () => `<button class="alt" disabled>🎯 Toque nos alvos · ${G.mg.shots} tiros · ${G.mg.pts} pontos</button><button class="red" data-a="mgx">✕ Parar</button>`, cam: dt => { const p = G.rangePos; W.cam.position.set(p.x, 7, p.z); W.cam.lookAt(p.x, 6, p.z - 60); } }; G.camOv = G.mg.cam; if (G.meW) G.meW.visible = false; }
function shootAt(e) { const M = G.mg; if (!M || M.k !== 'tiro' || M.shots <= 0) return; if (e.target.closest && e.target.closest('button,.w3gps,canvas.w3map')) return; const r = W.R.domElement.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(v, W.cam);
  M.shots--; AU.sfx('shot', .7); let best = null; G.targets.forEach(t => { const hit = rc.intersectObject(t.disc)[0]; if (hit) { const lp = t.disc.worldToLocal(hit.point.clone()), d = Math.hypot(lp.x, lp.y); best = { t, pts: d < .55 ? 10 : d < 1.1 ? 7 : d < 1.7 ? 4 : 2 }; } });
  if (best) { M.pts += best.pts; best.t.hit = .4; emit(best.t.disc.getWorldPosition(new THREE.Vector3()).x, 6, best.t.z, 8, '#f4e3a1', 0, 3, 3, 4, .5); toast(best.pts === 10 ? '🎯 Na mosca! +10' : `+${best.pts}`, 600); } else toast('💨 Errou', 500);
  if (M.shots <= 0) { const prize = M.pts >= 70 ? 30 : M.pts >= 45 ? 15 : M.pts >= 25 ? 5 : 0; setTimeout(() => { G.mg = null; G.camOv = null; if (G.meW) G.meW.visible = true; win(prize, `🎯 Fim da rodada: ${M.pts} pontos${prize ? ` · prêmio 💰${prize}` : ' · tente de novo!'}`); }, 700); } }
// ⚽ partida no estádio
function matchStart(L) { const P = L.pitch, pl = [], ball = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 10), std({ color: '#f4f4f0' })); G.root.add(ball);
  for (let i = 0; i < 14; i++) { const a = walker(null, i < 7 ? '#d9302a' : '#2b5fb8', { pants: '#f4f4f0' }); const x = P.x + (i < 7 ? -1 : 1) * (10 + Math.random() * P.w * .35), z = P.z + (Math.random() - .5) * P.d * .7; a.position.set(x, .3, z); pl.push({ a, x, z, home: [x, z], tm: i < 7 ? 0 : 1 }); }
  const fans = []; for (let i = 0; i < 70; i++) { const a = walker(null); const an = Math.random() * 6.28, r = L.w / 2 - 14; a.position.set(P.x + Math.cos(an) * r, 6, P.z + Math.sin(an) * r * .62); a.rotation.y = -an - Math.PI / 2; a.pose = 'cheer'; fans.push(a); }
  const M = G.mg = { k: 'jogo', t: 0, T: 40, sc: [0, 0], bx: P.x, bz: P.z, vx: 0, vz: 0, pl, fans, ball, btns: () => `<button class="alt" disabled>⚽ Monte Claro ${M.sc[0]} × ${M.sc[1]} Visitantes · ${Math.min(90, Math.ceil(M.t * 90 / M.T / 15) * 15)}'</button><button class="red" data-a="mgx">✕ Sair</button>`,
    cam: dt => { const a = M.t * .12; W.cam.position.set(P.x + Math.cos(a) * 90, 55, P.z + Math.sin(a) * 60); W.cam.lookAt(M.bx, 0, M.bz); },
    step: dt => { M.t += dt; let best = null, bd = 1e9; pl.forEach(p => { const d = Math.hypot(p.x - M.bx, p.z - M.bz); if (d < bd) { bd = d; best = p; } });
      pl.forEach(p => { const chase = p === best || Math.random() < .002; const tx = chase ? M.bx : p.home[0] + (M.bx - P.x) * .3, tz = chase ? M.bz : p.home[1] + (M.bz - P.z) * .3, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, (chase ? 13 : 7) * dt); p.x += dx / d * s; p.z += dz / d * s; p.a.position.set(p.x, .3, p.z); p.a.rotation.y = Math.atan2(dx, dz); });
      if (bd < 2) { const goalX = best.tm ? P.x - P.w / 2 : P.x + P.w / 2, dx = goalX - M.bx, dz = P.z - M.bz + (Math.random() - .5) * 30, d = Math.hypot(dx, dz) || 1, pw = 22 + Math.random() * 14; M.vx = dx / d * pw; M.vz = dz / d * pw; AU.sfx('pop', .3); }
      M.bx += M.vx * dt; M.bz += M.vz * dt; M.vx *= 1 - dt * .9; M.vz *= 1 - dt * .9; if (Math.abs(M.bz - P.z) > P.d / 2) { M.vz *= -1; M.bz = clamp(M.bz, P.z - P.d / 2, P.z + P.d / 2); }
      if (Math.abs(M.bx - P.x) > P.w / 2) { if (Math.abs(M.bz - P.z) < 12 && Math.random() < .55) { const tm = M.bx > P.x ? 0 : 1; M.sc[tm]++; AU.sfx('cheer', 1); toast(tm ? '⚽ Gol dos Visitantes!' : '⚽ GOOOL de Monte Claro!', 1600); M.bx = P.x; M.bz = P.z; M.vx = M.vz = 0; pl.forEach(p => { p.x = p.home[0]; p.z = p.home[1]; }); } else { M.vx *= -.6; M.bx = clamp(M.bx, P.x - P.w / 2, P.x + P.w / 2); } }
      ball.position.set(M.bx, 1.1 + Math.abs(Math.sin(M.t * 5)) * Math.min(3, Math.hypot(M.vx, M.vz) / 8), M.bz);
      if (M.t >= M.T) matchEnd(true); } };
  G.camOv = M.cam; toast('🏟️ Começou a partida! Monte Claro × Visitantes', 2000); AU.sfx('whistle'); }
function matchEnd(done) { const M = G.mg; if (!M || M.k !== 'jogo') return; G.root.remove(M.ball); M.pl.concat(M.fans.map(a => ({ a }))).forEach(p => { p.a.visible = false; p.a.pose = null; }); G.mg = null; G.camOv = null; if (done) { AU.sfx('whistle'); toast(`🏁 Fim de jogo: Monte Claro ${M.sc[0]} × ${M.sc[1]} Visitantes${M.sc[0] > M.sc[1] ? ' · a torcida faz festa!' : ''}`, 3200); } }
// ⛳ golfe: mire e acerte a força
function golfStart(L) { const c = G.car; if (c.mode !== 'foot') footOn(); const ball = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), std({ color: '#ffffff' })); G.root.add(ball);
  const M = G.mg = { k: 'golfe', L, ball, bx: L.tee.x, bz: L.tee.z, aim: Math.atan2(L.hole.z - L.tee.z, L.hole.x - L.tee.x), pow: 0, pd: 1, shots: 0, fly: null,
    btns: () => M.fly ? `<button class="alt" disabled>⛳ Tacada ${M.shots} · bola rolando…</button><button class="red" data-a="mgx">✕</button>` : `<button data-a="mgg" data-x="l">⬅️</button><button data-a="mgg" data-x="hit">🏌️ Tacada ${M.shots + 1}</button><button data-a="mgg" data-x="r">➡️</button><button class="red" data-a="mgx">✕</button>`,
    cam: dt => { W.cam.position.set(M.bx - Math.cos(M.aim) * 22, 9, M.bz - Math.sin(M.aim) * 22); W.cam.lookAt(M.bx + Math.cos(M.aim) * 20, 0, M.bz + Math.sin(M.aim) * 20); },
    step: dt => { if (!M.fly) { M.pow += M.pd * dt * .8; if (M.pow > 1 || M.pow < 0) { M.pd *= -1; M.pow = clamp(M.pow, 0, 1); } mgBar(M.pow); }
      else { const F = M.fly; F.t += dt; if (F.t < F.T) { const k = F.t / F.T; M.bx = F.x0 + F.dx * k; M.bz = F.z0 + F.dz * k; ball.position.set(M.bx, .45 + Math.sin(k * Math.PI) * F.h, M.bz); } else { F.v = (F.v == null ? F.roll : F.v) * (1 - dt * 1.6); M.bx += Math.cos(F.a) * F.v * dt; M.bz += Math.sin(F.a) * F.v * dt; ball.position.set(M.bx, .45, M.bz);
        const dh = Math.hypot(M.bx - L.hole.x, M.bz - L.hole.z); if (dh < 1.6 && F.v < 14) { G.root.remove(ball); G.mg = null; G.camOv = null; const pr = M.shots <= 1 ? 60 : M.shots === 2 ? 30 : M.shots === 3 ? 12 : 0; win(pr, M.shots === 1 ? '⛳ BURACO EM UMA! 💰' + pr : `⛳ Na caçapa em ${M.shots} tacadas${pr ? ` · prêmio 💰${pr}` : ''}`); AU.sfx('cheer', .6); return; }
        if (F.v < .8) { M.fly = null; M.aim = Math.atan2(L.hole.z - M.bz, L.hole.x - M.bx); G.placeH = null; if (M.shots >= 6) { G.root.remove(ball); G.mg = null; G.camOv = null; toast('⛳ Acabaram as 6 tacadas. Tente de novo!', 2200); } } } }
      ball.position.y = Math.max(ball.position.y, .45); if (!M.fly) ball.position.set(M.bx, .45, M.bz); if (M.fly) mgBar(-1); } };
  G.camOv = M.cam; toast('⛳ Mire com ⬅️➡️ e toque na tacada quando a força estiver boa', 2600); }
function mgBar(v) { let b = G.mgBarEl; if (v < 0 || !G.mg) { if (b) b.hidden = true; return; } if (!b) { b = G.mgBarEl = document.createElement('div'); b.style.cssText = 'position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);width:220px;height:18px;border-radius:9px;background:#0008;border:2px solid #fff;overflow:hidden;pointer-events:none;z-index:4'; b.innerHTML = '<i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#5fd36a,#f2c230,#e0302a)"></i><span style="position:absolute;inset:0;text-align:center;color:#fff;font:800 12px Nunito,Arial;line-height:18px">FORÇA</span>'; G.ui.root.appendChild(b); } b.hidden = false; b.firstChild.style.width = (v * 100).toFixed(0) + '%'; }
function golfHit(x) { const M = G.mg; if (!M || M.k !== 'golfe' || M.fly) return; if (x === 'l') { M.aim -= .08; return; } if (x === 'r') { M.aim += .08; return; }
  const dist = Math.hypot(M.L.hole.x - M.bx, M.L.hole.z - M.bz), full = Math.max(dist * 1.6, 60), D2 = M.pow * full * .8, a = M.aim + (Math.random() - .5) * .06; M.shots++; AU.sfx('snap', .6);
  G.placeH = null; M.fly = { x0: M.bx, z0: M.bz, dx: Math.cos(a) * D2, dz: Math.sin(a) * D2, T: .6 + M.pow * 1.4, t: 0, h: 2 + M.pow * 14, a, roll: 4 + M.pow * 10 }; }
// 🏐🎾 vôlei e tênis: rebata na hora certa
function rallyStart(L, k) { const c = G.car; if (c.mode !== 'foot') footOn(); const C = L.court, ball = new THREE.Mesh(new THREE.SphereGeometry(k === 'tenis' ? .5 : .9, 12, 10), std({ color: k === 'tenis' ? '#d8f23a' : '#f4f1ea' })); G.root.add(ball);
  c.x = C.x; c.z = C.z + C.cd / 2 - 8; c.h = -Math.PI / 2; if (L.npc) { L.npc.position.set(C.x, .3, C.z - C.cd / 2 + 8); }
  const M = G.mg = { k: 'rally', L, C, ball, sp: k, me: 0, op: 0, t: 0, dir: -1, dur: 1.5, ok: false, msg: '',
    btns: () => `<button class="alt" disabled>${k === 'tenis' ? '🎾' : '🏐'} Você ${M.me} × ${M.op} · primeiro a 5</button><button data-a="mgr" style="min-width:150px">${k === 'tenis' ? '🎾 Rebater!' : '🏐 Manchete!'}</button><button class="red" data-a="mgx">✕</button>`,
    cam: dt => { W.cam.position.set(C.x + 14, 12, C.z + C.cd / 2 + 16); W.cam.lookAt(C.x, 2, C.z); },
    step: dt => { M.t += dt / M.dur; const k2 = Math.min(1, M.t), z0 = M.dir < 0 ? C.z + C.cd / 2 - 9 : C.z - C.cd / 2 + 9, z1 = M.dir < 0 ? C.z - C.cd / 2 + 9 : C.z + C.cd / 2 - 9; ball.position.set(C.x + Math.sin(M.t * 3) * 3, 2 + Math.sin(k2 * Math.PI) * (k === 'volei' ? 10 : 4), z0 + (z1 - z0) * k2);
      if (M.dir < 0 && M.t >= 1) { if (Math.random() < .2 + M.me * .03) { M.me++; toast('👏 Ponto seu!', 900); AU.sfx('check'); rallyServe(1); } else { M.dir = 1; M.t = 0; M.dur = Math.max(.75, M.dur * .95); AU.sfx('pop', .4); } }
      else if (M.dir > 0 && M.t >= 1.18) { M.op++; toast('😬 Ponto deles', 900); AU.sfx('bump', .4); rallyServe(-1); }
      if (M.me >= 5 || M.op >= 5) { G.root.remove(ball); G.mg = null; G.camOv = null; win(M.me >= 5 ? 20 : 0, M.me >= 5 ? `🏆 Você venceu ${M.me} × ${M.op}! Prêmio 💰20` : `Perdeu ${M.me} × ${M.op}. Revanche?`); } } };
  G.camOv = M.cam; rallyServe(-1); toast('Toque no botão quando a bola chegar em você!', 2400); }
function rallyServe(d) { const M = G.mg; M.dir = d; M.t = 0; M.dur = 1.5; }
function rallyHit() { const M = G.mg; if (!M || M.k !== 'rally' || M.dir < 0) return; if (M.t > .82 && M.t < 1.16) { M.dir = -1; M.t = 0; AU.sfx('pop', .6); } else { toast(M.t < .82 ? 'Cedo demais!' : 'Atrasou!', 600); } }
function lazerStep(dt) {
  if (G.mg && G.mg.step) G.mg.step(dt); if (!G.mg || G.mg.k !== 'golfe') mgBar(-1);
  if (G.targets && G.inside && G.inside.k === 'armas') G.targets.forEach(t => { t.g.position.x = t.x0 - 18 + (Math.sin(G.t * t.sp + t.ph) * .5 + .5) * 36 * (t.g.userData.i || 1) * .99; if (t.hit > 0) { t.hit -= dt; t.disc.rotation.x = t.hit * 6; } else t.disc.rotation.x = 0; });
  if (G.inside && G.inside.k === 'balada') { G.beat = (G.beat || 0) - dt; if (G.beat <= 0) { G.beat = .48; AU.sfx('bump', .18); } }
  const wander = arr => arr && arr.forEach(p => { p.t -= dt; if (p.t <= 0) { p.t = 2 + Math.random() * 5; p.tx = p.cx - p.w / 2 + Math.random() * p.w; p.tz = p.cz - p.d / 2 + Math.random() * p.d; } const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d > .5) { const s = Math.min(d, 3 * dt); p.x += dx / d * s; p.z += dz / d * s; p.a.rotation.y = Math.atan2(dx, dz); } p.a.position.set(p.x, 0, p.z); });
  wander(G.inPpl); wander(G.zooPpl);
  (G.zooAn || []).forEach(a => { if (Math.abs(a.x - G.car.x) > 500 || Math.abs(a.z - G.car.z) > 500) return; if (a.w > 0) { a.w -= dt; if (a.w <= 0) { a.tx = a.bx[0] + Math.random() * (a.bx[1] - a.bx[0]); a.tz = a.bz[0] + Math.random() * (a.bz[1] - a.bz[0]); } } else { const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); if (d < .5) a.w = 2 + Math.random() * 6; else { const s = Math.min(d, a.sp * dt); a.x += dx / d * s; a.z += dz / d * s; a.o.rotation.y = Math.atan2(-dz, dx); } }
    a.o.position.set(a.x, a.fly ? 5 + Math.sin(G.t * 2 + a.x) * 1.5 : Math.abs(Math.sin(G.t * 5 + a.x)) * .1, a.z); });
}
function lzBtns(p, pi) { let h = '';
  if (p.kind === 'obra') { const inf = H.distInfo(p.lk); h += `<button class="alt" disabled>${inf.e} ${inf.n} · ${inf.st === 'obra' ? `🏗️ em obra até o dia ${inf.until}` : `💰${inf.fund}/${inf.goal}`}${inf.mine ? ` · sua parte ${inf.share}%` : ''}</button>`;
    if (inf.st === 'livre') { const f = inf.goal - inf.fund; h += `<button data-a="rg" data-i="${pi}" data-x="fund100">🏗️ Ajudar · 💰${Math.min(100, f)}</button>`; if (f > 100) h += `<button data-a="rg" data-i="${pi}" data-x="fund250">🏗️ Ajudar · 💰${Math.min(250, f)}</button>`; if (f > 250) h += `<button class="job" data-a="rg" data-i="${pi}" data-x="fundAll">🏗️ Pagar o resto · 💰${f}</button>`; h += `<button class="alt" disabled>A prefeitura põe 💰15/dia · você recebe parte do lucro quando abrir</button>`; } }
  else if (p.kind === 'lazer') { const inf = H.distInfo(p.lk), k = p.lk; if (inf.mine) h += `<button class="alt" disabled>💼 Sua parte: ${inf.share}% · ~💰${inf.lucro}/dia</button>`;
    h += ({ shopping: `<button data-a="lz" data-x="shopping">🅿️ Estacionar na garagem e entrar</button><button data-a="rg" data-i="${pi}" data-x="mallInv">📈 Investir 💰100 no shopping</button>`, cassino: `<button data-a="lz" data-x="cassino">🎰 Entrar no cassino (caça-níquel, roleta e vinte-e-um)</button>`, slots: `<button data-a="lz" data-x="slots">🎰 Entrar no salão dos caça-níqueis</button>`, balada: `<button data-a="lz" data-x="balada">🪩 Entrar na balada · 💰15</button>`, armas: `<button data-a="lz" data-x="armas">🎯 Entrar no clube de tiro</button>`, estadio: `<button data-a="lz" data-x="estadio">⚽ Pelada na Arena · 💰15</button><button class="job" data-a="ab" data-x="fb|abre">🏟️ Liga do Vale: meu time e jogos</button>`, golfe: `<button data-a="lz" data-x="golfe">⛳ Jogar um buraco · 💰12</button>`, volei: `<button data-a="lz" data-x="volei">🏐 Jogar vôlei · 💰8</button>`, tenis: `<button data-a="lz" data-x="tenis">🎾 Jogar tênis · 💰8</button>`, zoo: `<button data-a="lz" data-x="zoo">🦁 Entrar no zoológico · 💰10</button>` })[k] || ''; }
  else if (p.kind === 'isair') h += `<button data-a="lzout">🚪 ${p.name}</button>`;
  else if (p.kind === 'mallshop') { const M = G.D.mall, sh = M && M.shops[p.mi]; if (sh) { h += sh.own === 'me' ? `<button class="alt" disabled>${sh.e} ${sh.n} · sua loja · ~💰12/dia</button>` : sh.own ? `<button class="alt" disabled>${sh.e} ${sh.n} · loja de outro dono</button>` : `<button data-a="rg" data-i="${pi}" data-x="mall|${p.mi}">🏷️ Comprar ${sh.e} ${sh.n} · 💰300 (+💰12/dia)</button>`; h += `<button data-a="mallbuy" data-x="${p.mi}">🛒 Comprar algo · 💰5</button>`; } }
  else if (p.kind === 'pista') h += G.meW && G.meW.pose === 'dance' ? `<button data-a="dance">🛑 Parar de dançar</button>` : `<button class="job" data-a="dance">💃 Dançar</button>`;
  else if (p.kind === 'tiro') h += `<button class="job" data-a="tiro">🎯 Rodada de 10 tiros · 💰10</button>`;
  else if (p.kind === 'zooinfo') h += `<button class="alt" disabled>${IMGB(p.an)}${p.emoji} ${p.name}</button>`;
  return h; }


/* ================= 🚘 CARREIRA: concessionárias, financiamento e agência de empregos ================= */
const TOWNX = { monteclaro: { dealer: 'mc', agency: 1 }, saojorge: { dealer: 'sj' }, esperanca: { dealer: 've', agency: 1 } };
function townExtras(g, v, P) {
  const X = TOWNX[v.k]; if (!X) return; const { tx, zt, span } = P, asp = mat('regAsp', { color: '#6d7076', roughness: .85 }), ex = tx + span;
  ribbon(g, [[ex, zt], [ex + 120, zt]], T * .8, asp, .22); G.roadsAx.push({ v: false, c: zt, a: ex - 4, b: ex + 120, far: true });
  if (X.dealer) { const bx = ex + 64, bz = zt - T * .4 - 30; box(g, 60, 14, 36, '#f4f4f0', bx, 0, bz); const gl = new THREE.Mesh(new THREE.BoxGeometry(56, 10, .6), std({ color: '#8ac8ef', transparent: true, opacity: .75, metalness: .4 })); gl.position.set(bx, 5.5, bz + 18.2); g.add(gl); solid(bx, bz, 60, 36);
    const D = (G.D.dealers || {})[X.dealer] || { n: 'Concessionária', e: '🚘' }; const sg = new THREE.Mesh(new THREE.PlaneGeometry(50, 7), std({ map: padTex(D.e + ' ' + D.n.toUpperCase().split(' · ')[0], '#2b5fb8') })); sg.position.set(bx, 17, bz + 18.4); g.add(sg);
    ['seda', 'esportivo', 'jipe'].forEach((k, i) => { const K = KIND[k], o = K.m(['#d9302a', '#2b5fb8', '#f2c230'][i]); o.position.set(bx - 22 + i * 22, 0, bz + 30); o.rotation.y = -Math.PI / 2; o.scale.setScalar(.9); g.add(o); solid(bx - 22 + i * 22, bz + 30, 8, 4); });
    for (let i = 0; i < 8; i++) box(g, .3, 6, .3, '#5a5f66', bx - 28 + i * 8, 0, bz + 36, { shadow: false });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🚘 CARROS', '#2b5fb8') })); pm.rotation.x = -Math.PI / 2; pm.position.set(ex + 48, .34, zt); g.add(pm); G.pads.push({ x: ex + 48, z: zt, r: 11, kind: 'conc', did: X.dealer, name: D.n, emoji: D.e }); }
  if (X.agency) { const bx = ex + 64, bz = zt + T * .4 + 26; box(g, 40, 12, 26, '#e8d6b0', bx, 0, bz); hip(g, 44, 6, 30, '#2f8f6f', bx, 12, bz); solid(bx, bz, 40, 26); const sg = new THREE.Mesh(new THREE.PlaneGeometry(36, 6), std({ map: padTex('💼 AGÊNCIA DE EMPREGOS', '#2f8f6f') })); sg.position.set(bx, 9, bz - 13.3); sg.rotation.y = Math.PI; g.add(sg);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('💼 EMPREGOS', '#2f8f6f') })); pm.rotation.x = -Math.PI / 2; pm.position.set(ex + 96, .34, zt); g.add(pm); G.pads.push({ x: ex + 96, z: zt, r: 11, kind: 'agencia', town: v.k, name: 'Agência de empregos · ' + v.n, emoji: '💼' }); }
}
function panel(html) { let p = G.ui.panel; if (!p) { p = G.ui.panel = document.createElement('div'); p.className = 'w3pan'; G.ui.root.appendChild(p); } if (html == null) { p.hidden = true; return; } p.innerHTML = `<div class="ph"><button data-a="panx" class="gx">✕ Fechar</button></div><div class="pb">${html}</div>`; p.hidden = false; }
function dealerPanel(id) { const I = H.dealerInfo(id); let h = `<h3>${I.e} ${I.n}</h3><p class="pm">Você tem 💰${I.money}${I.used ? ' · carros seminovos com desconto' : ''}. Financiamento: entrada de 30% e 30 parcelas diárias.</p>`;
  I.cars.forEach(c => { h += `<div class="pc"><b>${c.e} ${c.n}</b><small>${c.ev ? '⚡ elétrico · ' : ''}velocidade ${'★'.repeat(Math.round(c.sp - 1.5))}</small>${c.own ? `<button data-a="dl" data-x="${id}|${c.k}|use">✅ Já é seu · usar este</button>` : `<button data-a="dl" data-x="${id}|${c.k}|cash" ${I.money < c.pr ? 'class="dim"' : ''}>💵 Comprar · 💰${c.pr}</button><button data-a="dl" data-x="${id}|${c.k}|fin" class="alt2">🏦 Financiar · entrada 💰${c.ent} + 30× 💰${c.per}</button>`}</div>`; });
  if (I.cur && I.nCars > 1) h += `<div class="pc"><b>🏷️ Vender o seu ${I.cur.n}</b><button data-a="dl" data-x="${id}|${I.cur.k}|sell">Vender por 💰${I.cur.v}</button></div>`;
  if (I.fin.length) h += `<p class="pm">🏦 Financiamentos: ${I.fin.map(f => `${f.n} · faltam ${f.left}× 💰${f.per}`).join(' · ')}</p>`; panel(h); }
function agencyPanel(town) { let h = `<h3>💼 Agência de empregos</h3><p class="pm">Um trabalho de cada tipo por dia. Use o seu carro (o frete usa o caminhão da agência).</p>`;
  ['pizza', 'app', 'frete', 'correio', 'zoo'].forEach(k => { const I = H.job2Info(k); h += `<div class="pc"><b>${I.e} ${I.n}</b><small>${I.ok ? I.d + ` · 💰${I.pay}+` : I.why}</small>${I.ok ? `<button data-a="j2" data-x="${k}|${town}">Começar</button>` : ''}</div>`; }); panel(h); }
function startJob2(k, town) { const inf = H.job2Info(k); if (!inf.ok) { toast(inf.why, 2000); return; } if (G.mis) { toast('Termine o trabalho atual primeiro', 1400); return; }
  const c = G.car; if (c.mode === 'foot' && k !== 'zoo') footOff(true); panel(null);
  G.mis = { k: 'reg', J: { e: inf.e, n: inf.n }, t: 0, i: 0, list: [], extra: [], hidden: [], hold: 0, pay: 0, n: 0, txt: '' }; const M = G.mis;
  M.cur = () => M.list[M.i]; M.btns = () => `<button class="red" data-a="quit">✕ Desistir</button>`; M.text = () => `<b>${inf.e} ${inf.n}</b><small>${M.txt} · ⏱ ${fmt(M.t)}</small>`;
  const fin = (amt, msg) => { M.finish = { ok: true, msg: msg + ' · ' + H.job2Pay(k, amt) }; };
  const doors = (G.vilaDoors[town] || G.vilaDoors.monteclaro || []).slice(); const pick = arr => arr.splice((Math.random() * arr.length) | 0, 1)[0];
  if (k === 'pizza') { const pz = { x: c.x, z: c.z }; for (let i = 0; i < 3; i++) { const d = pick(doors); if (!d) break; M.list.push({ x: d[0], z: d[1], r: 12, e: '🍕', txt: `Leve a pizza ${i + 1}/3 (siga a seta)`, done: () => { AU.sfx('coin'); toast('🍕 Pizza entregue quentinha!', 900); } }); }
    M.list.push({ x: pz.x, z: pz.z, r: 14, e: '💼', txt: 'Volte para a agência', done: () => fin(inf.pay + (M.t < 150 ? 12 : 0), M.t < 150 ? 'Entregas rápidas! Gorjeta de 💰12' : 'Pizzas entregues') }); }
  else if (k === 'app') { const all = []; Object.values(G.vilaDoors).forEach(a => all.push(...a)); G.pads.filter(p => p.kind === 'regcity').forEach(p => all.push([p.x, p.z])); const a = pick(all.filter(q => Math.hypot(q[0] - c.x, q[1] - c.z) < 1500)) || pick(all), b = all.filter(q => Math.hypot(q[0] - a[0], q[1] - a[1]) > 700); const dst = b.length ? b[(Math.random() * b.length) | 0] : pick(all);
    M.list.push({ x: a[0], z: a[1], r: 13, e: '🙋', txt: 'Busque o passageiro', done: () => { AU.sfx('join'); toast('🙋 Passageiro a bordo! Leve até o destino', 1400); gpsGo({ x: dst[0], z: dst[1], n: 'Destino do passageiro', e: '🚖' }, true); } });
    M.list.push({ x: dst[0], z: dst[1], r: 13, e: '🏁', txt: 'Leve o passageiro ao destino', done: () => { const d = Math.hypot(dst[0] - a[0], dst[1] - a[1]); fin(inf.pay + d / 120, `Corrida de ${(d / 100).toFixed(1).replace('.', ',')} km`); } });
    gpsGo({ x: a[0], z: a[1], n: 'Passageiro', e: '🙋' }, true); }
  else if (k === 'frete') { const na = G.pads.find(p => p.kind === 'regcity' && p.ci === 4), ps = G.pads.find(p => p.kind === 'treta'); if (!na || !ps) { G.mis = null; toast('Rota indisponível', 1200); return; } swapVehicle('entregas');
    M.list.push({ x: na.x, z: na.z, r: 15, e: '📦', txt: 'Carregue em Nova Aurora', hold: 2, done: () => { toast('📦 Carga de mantimentos no caminhão! Agora até Poeira Seca', 1600); gpsGo({ x: ps.x, z: ps.z, n: 'Saloon de Poeira Seca', e: '🤠' }, true); } });
    M.list.push({ x: ps.x, z: ps.z, r: 15, e: '🤠', txt: 'Entregue no saloon de Poeira Seca', hold: 2, done: () => fin(inf.pay, 'Frete entregue no velho oeste') }); gpsGo({ x: na.x, z: na.z, n: 'Nova Aurora', e: '📦' }, true); }
  else if (k === 'correio') { const fs = G.pads.filter(p => p.kind === 'farm' && !(G.myFarm && Math.hypot(p.x - G.myFarm.x, p.z - G.myFarm.z) < 5)); for (let i = 0; i < 3 && fs.length; i++) { const f = pick(fs); M.list.push({ x: f.x, z: f.z, r: 14, e: '✉️', txt: `Entregue a carta ${i + 1}/3 em ${f.name || 'uma fazenda'}`, done: () => { AU.sfx('check'); toast('✉️ Carta entregue!', 800); } }); }
    M.list[M.list.length - 1].done = () => fin(inf.pay + (M.t < 200 ? 8 : 0), 'Cartas entregues'); }
  else if (k === 'zoo') { const zs = G.pads.filter(p => p.kind === 'zooinfo'); for (let i = 0; i < 4 && zs.length; i++) { const z2 = pick(zs); M.list.push({ x: z2.x, z: z2.z, r: 8, e: z2.emoji, txt: `Alimente: ${z2.emoji} ${z2.name} (${i + 1}/4)`, hold: 1.5, done: () => { AU.sfx('pop'); toast(`${z2.emoji} ${z2.name} comeu tudo!`, 900); } }); } M.list[M.list.length - 1].done = () => fin(inf.pay, 'Recintos alimentados'); }
  if (!M.list.length) { G.mis = null; toast('Sem rota agora', 1200); return; }
  G.placeH = ''; setTarget(M.cur()); AU.sfx('join'); toast(`${inf.e} ${inf.n}: siga a luz e a seta`, 2000); }

function shopOrLot(g, x, z, ci, k, sd) {
  if (ci.minePredio === k && KIT.pr_base) { kput(g, 'pr_base', x, 0, z, sd > 0 ? Math.PI : 0); kfloors(g, 9, 0, x, z, G.D.me.col); solid(x, z, 28, 28); label(g, x, 116, z, '🏢', 'Seu prédio', ci.lojaSub || '', 1.2); return; }
  if (ci.mineLoja === k && KIT.cid_loja0) { kput(g, 'cid_loja0', x, 0, z, sd > 0 ? Math.PI : 0, .95); solid(x, z, 25, 20); label(g, x, 26, z, '🏪', 'Sua loja', ci.lojaSub || '', .8); return; }
  if (ci.minePredio === k) { box(g, 26, 90, 24, '#9fb4c8', x, 0, z); const wm = new THREE.Mesh(new THREE.BoxGeometry(26.2, 86, 24.2), std({ map: windowsTex(.6), transparent: true, opacity: .85 })); wm.position.set(x, 43, z); g.add(wm); box(g, 28, 3, 26, G.D.me.col || '#c8202a', x, 90, z, { shadow: false }); solid(x, z, 26, 24); label(g, x, 104, z, '🏢', 'Seu prédio', ci.lojaSub || '', 1.2); return; }
  if (ci.mineLoja === k) { box(g, 24, 12, 22, '#fbf3df', x, 0, z); box(g, 26, 1, 6, G.D.me.col || '#c8202a', x, 9, z + (z > 0 ? -12 : 12) * 0, { shadow: false }); gable(g, 24, 5, 22, G.D.me.col || '#a8432a', x, 12, z); solid(x, z, 24, 22); label(g, x, 26, z, '🏪', 'Sua loja', ci.lojaSub || '', .8); }
  else { box(g, 24, .4, 22, '#b08a5a', x, .1, z, { shadow: false }); [[-11, -10], [11, -10], [-11, 10], [11, 10]].forEach(([a, b]) => box(g, .6, 3, .6, '#6b4a2e', x + a, 0, z + b)); label(g, x, 12, z, '🔑', 'Seu terreno', 'abra uma loja aqui', .7); }
}
function landmark(g, ci, x, z, sd) {
  const k = ci.k;
  if (k === 'porto' || k === 'praia') for (let j = 0; j < 5; j++) palm(g, x - 34 + j * 17, z + 34 + (j % 2) * 6, 1 + (j % 3) * .15);
  if (k === 'porto') { for (let j = 0; j < 3; j++) { const b = box(g, 10, 2.5, 4, ['#f2f2f2', '#2b5fb8', '#c8202a'][j], x - 20 + j * 14, 0, z + 20); } box(g, 40, 1, 8, '#8a6a44', x, 0, z + 8); }
  else if (k === 'vinhedo') { for (let r = 0; r < 4; r++) for (let j = 0; j < 6; j++) box(g, 2.4, 2.6, 2.4, '#3e7a2a', x - 25 + j * 10, 0, z + r * 8, { shadow: false }); }
  else if (k === 'mina') { [[0, 0, 14], [18, 10, 10], [-16, 12, 9]].forEach(([a, b, r]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.2, 7), mat('rock', { color: '#7a7068', flatShading: true })); m.position.set(x + a, r * .6, z + b + 10); m.castShadow = true; g.add(m); G.circ.push({ x: x + a, z: z + b + 10, r: r * .8 }); }); }
  else if (k === 'praia') { for (let j = 0; j < 4; j++) { const u = new THREE.Mesh(geo('umb', () => new THREE.ConeGeometry(4, 2, 10).translate(0, 7, 0)), mat('umb' + j, { color: ['#ff6ec7', '#f2c230', '#2b5fb8', '#e8781e'][j] })); u.position.set(x - 24 + j * 16, 0, z + 14); g.add(u); box(g, .3, 7, .3, '#ddd', x - 24 + j * 16, 0, z + 14, { shadow: false }); } const s = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), mat('sand')); s.rotation.x = -Math.PI / 2; s.position.set(x, .25, z + 14); g.add(s); }
  else if (k === 'capital') { box(g, 18, 70, 18, '#9fb4c8', x, 0, z + 14); const wm = new THREE.Mesh(new THREE.BoxGeometry(18.2, 66, 18.2), std({ map: windowsTex(.5), transparent: true, opacity: .85 })); wm.position.set(x, 33, z + 14); g.add(wm); solid(x, z + 14, 18, 18); }
  else if (k === 'cafe') { for (let r = 0; r < 3; r++) for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(geo('cafeB', () => new THREE.IcosahedronGeometry(1.8, 0)), mat('cafe', { color: '#2f6a2a', flatShading: true })); m.position.set(x - 27 + j * 9, 1.6, z + 6 + r * 9); g.add(m); } }
  else if (k === 'rio') { const w = new THREE.Mesh(new THREE.PlaneGeometry(70, 22), std({ color: '#4fa3d8', roughness: .15, transparent: true, opacity: .9 })); w.rotation.x = -Math.PI / 2; w.position.set(x, .3, z + 16); g.add(w); box(g, 8, 1.4, 3, '#a8432a', x - 10, .3, z + 16); }
  else if (k === 'serra') { [[0, 0], [22, 8], [-22, 6]].forEach(([a, b]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(9, 22, 6), mat('pine', { color: '#2e5a2a', flatShading: true })); m.position.set(x + a, 11, z + b + 10); g.add(m); const s = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 6), mat('snow', { color: '#ffffff' })); s.position.set(x + a, 20, z + b + 10); g.add(s); G.circ.push({ x: x + a, z: z + b + 10, r: 5 }); }); }
  else if (k === 'campo') { for (let j = 0; j < 4; j++) cow(g, x - 20 + j * 13, z + 16 + (j % 2) * 6, j); box(g, 60, 2, .5, '#8a6a44', x, 0, z + 2, { shadow: false }); }
  else if (k === 'mata') { for (let j = 0; j < 8; j++) tree(g, x - 30 + j * 9, z + 10 + (j % 3) * 7, 1.1, '#2e6a2a'); }
}
const POSTOPOS = {};
function postoSpot(D, at) { return G.L.postoSpot(at); }
function posto(root, D, p) {
  const s = postoSpot(D, p.at); if (!s) return; const g = new THREE.Group(); root.add(g);
  let px, pz, bx, bz;
  if (s.sd === 0) { px = s.x; pz = s.z - (T / 2 + 2); bx = s.x; bz = s.z - T / 2 - 26; }
  else if (s.plaza) { px = s.x + 30; pz = s.z; bx = s.x + 58; bz = s.z; }
  else { px = s.x + s.sd * (T / 2 + 2); pz = s.z; bx = s.x + s.sd * (T / 2 + 26); bz = s.z; }
  const ev = p.t === 'ev', col = ev ? '#2fb86a' : '#e0302a';
  if (!s.plaza) AB.CB.patio(g, G, p, s, bx, bz, col, ev);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(34, .3, 30), mat('postoF', { color: '#b9b6ad' })); fl.position.set(bx, .05, bz); fl.receiveShadow = true; g.add(fl);
  if (p.st === 'pronto') {
    const cn = box(g, 30, 1.4, 22, '#f4f4f4', bx, 10, bz), cn2 = box(g, 30.4, .8, 22.4, col, bx, 9.6, bz, { shadow: false }); cn.userData.noMerge = cn2.userData.noMerge = true; (G.cob = G.cob || []).push({ x: bx, z: bz, m: [cn, cn2] }); g.userData.noMerge = true;
    [[-12, -9], [12, -9], [-12, 9], [12, 9]].forEach(([a, b]) => { box(g, .9, 10, .9, '#ddd', bx + a, 0, bz + b); G.circ.push({ x: bx + a, z: bz + b, r: .8 }); });
    [-5, 5].forEach(a => { box(g, 2.2, 3.6, 1.4, ev ? '#e8f8ee' : '#f2f2f2', bx + a, 0, bz, { }); box(g, 2.3, .8, 1.5, col, bx + a, 3, bz, { shadow: false }); G.circ.push({ x: bx + a, z: bz, r: 1.4 }); });
    if (ev) for (let j = 0; j < 4; j++) { const pn = new THREE.Mesh(geo('solar', () => new THREE.BoxGeometry(6, .3, 4)), mat('solar', { color: '#1d3a6a', metalness: .6, roughness: .2 })); pn.position.set(bx - 10 + j * 6.5, 11.2, bz); pn.rotation.z = .2; g.add(pn); }
  } else if (p.st === 'obra') {
    const sc = new THREE.Group(); sc.position.set(bx, 0, bz); g.add(sc); scaffold(sc, 22, Math.max(8, 16 * (p.pr || .3)), { x: bx | 0, y: bz | 0 });
  } else { box(g, 6, 4, .4, '#fbf3df', bx, 0, bz); G.circ.push({ x: bx, z: bz, r: 3 }); }
  const sub = p.st === 'pronto' ? (ev ? `💰${p.price}/kWh` : `💰${p.price}/L`) + (p.mine ? ' · seu' : '') : p.st === 'obra' ? `🏗️ obra · pronto dia ${p.until}` : `🏷️ ponto à venda`;
  label(g, bx, 22, bz, ev ? '🔌' : '⛽', p.n, sub, .85);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex(ev ? '🔌 RECARGA' : '⛽ POSTO', p.st === 'pronto' ? col : '#9aa7ad') })); m.rotation.x = -Math.PI / 2; if (s.sd !== 0) m.rotation.z = Math.PI / 2; m.position.set(px, .36, pz); g.add(m);
  G.pads.push(p.st === 'pronto' ? { x: bx, z: bz + 5.4, r: 13, kind: 'posto', id: p.id, name: p.n, emoji: ev ? '🔌' : '⛽', bomba: { x: bx - 5, z: bz } } : { x: px, z: pz, r: 14, kind: 'posto', id: p.id, name: p.n, emoji: ev ? '🔌' : '⛽' });
  POSTOPOS[p.id] = { x: px, z: pz };
}
function floresta(root, D) {
  const n = 1500, z0 = G.forestZ0 - 150, z1 = G.rodZ1 + 420, cz = G.rodZ1 + 120, cx = hx(G.rodZ1);
  const trunk = new THREE.InstancedMesh(geo('trunk', () => new THREE.CylinderGeometry(.6, .9, 9, 6).translate(0, 4.5, 0)), mat('trunk', { color: '#6b4a2e' }), n);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.2, 7).translate(0, 1.1, 0), mat('pineF', { color: '#2f5f2a', flatShading: true }), n);
  const crown2 = new THREE.InstancedMesh(geo('crown', () => new THREE.IcosahedronGeometry(1, 1)), mat('crownF', { color: '#3f7a30', flatShading: true }), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); let k = 0, k2 = 0, k3 = 0;
  for (let t = 0; t < n * 3 && k < n; t++) {
    const z = z0 + Math.random() * (z1 - z0), x = hx(Math.min(z, G.rodZ1)) + (Math.random() < .5 ? -1 : 1) * (34 + Math.pow(Math.random(), 1.4) * 900);
    if (Math.hypot(x - cx, z - cz) < 190) continue; if (z > G.L.rz0 && z < G.L.rEnd && Math.abs(x - G.L.rx(z)) < 32) continue; if (Math.abs(z - G.rodZ1 - 60) < 50 && Math.abs(x - cx) < 90) continue;
    const sc = 1 + Math.random() * 1.3; v.set(x, 0, z); s.set(sc, sc, sc); m4.compose(v, q, s); trunk.setMatrixAt(k++, m4);
    if (Math.random() < .55) { v.set(x, 7 * sc, z); s.set(5 * sc, 8 * sc, 5 * sc); m4.compose(v, q, s); crown.setMatrixAt(k2++, m4); } else { v.set(x, 9 * sc, z); s.set(4.6 * sc, 4.6 * sc, 4.6 * sc); m4.compose(v, q, s); crown2.setMatrixAt(k3++, m4); }
    if (Math.abs(x - hx(Math.min(z, G.rodZ1))) < 160) G.circ.push({ x, z, r: 1.3 * sc });
  }
  trunk.count = k; crown.count = k2; crown2.count = k3; [trunk, crown, crown2].forEach(o => { o.castShadow = true; o.userData.fatia = 1500; root.add(o); });
  G.far.push({ g: trunk, z: (z0 + z1) / 2, span: (z1 - z0) / 2 }); G.far.push({ g: crown, z: (z0 + z1) / 2, span: (z1 - z0) / 2 }); G.far.push({ g: crown2, z: (z0 + z1) / 2, span: (z1 - z0) / 2 });
  label(root, hx(G.forestZ0) - 60, 40, G.forestZ0, '🌲', 'Floresta da Mata Alta', 'estrada de terra até a reserva', 1.6);
  G.forestPt = { x: hx(G.forestZ0), z: G.forestZ0 };
}
function reserva(root, D) {
  const cz = G.rodZ1 + 120, cx = hx(G.rodZ1), g = new THREE.Group(); root.add(g); G.far.push({ g, z: cz });
  const cl = new THREE.Mesh(new THREE.CircleGeometry(180, 40), mat('clear', { color: '#86b85a', roughness: 1 })); cl.rotation.x = -Math.PI / 2; cl.position.set(cx, .02, cz); cl.receiveShadow = true; g.add(cl);
  ribbon(g, [[cx, G.rodZ1], [cx, cz - 20]], T * .8, std({ map: dirtTex() }), .09); G.roadsAx.push({ v: true, c: cx, a: G.rodZ1 - 10, b: cz - 20, dirt: true, far: true });
  const lk = new THREE.Mesh(new THREE.CircleGeometry(60, 32), std({ color: '#3f8fc8', roughness: .1, metalness: .2, transparent: true, opacity: .92 })); lk.rotation.x = -Math.PI / 2; lk.position.set(cx - 90, .15, cz + 70); g.add(lk); G.circ.push({ x: cx - 90, z: cz + 70, r: 58 });
  box(g, 30, 12, 20, '#8a5e36', cx + 70, 0, cz + 40); gable(g, 30, 8, 20, '#4a2e1a', cx + 70, 12, cz + 40); solid(cx + 70, cz + 40, 30, 20);
  const tw = box(g, 6, 26, 6, '#6b4a2e', cx + 120, 0, cz - 30); box(g, 12, 2, 12, '#4a2e1a', cx + 120, 26, cz - 30); solid(cx + 120, cz - 30, 6, 6);
  for (let j = 0; j < 6; j++) { const a = box(g, 3.2, 2, 1.6, '#8a6a44', cx - 40 + j * 8, 0, cz + 110 + (j % 2) * 5, { shadow: false }); G.anim.push(t => { a.position.x = cx - 40 + j * 8 + Math.sin(t * .4 + j) * 4; }); }
  label(g, cx, 46, cz, '🌳', 'Reserva Ecológica', 'chegou longe! guarda florestal', 1.8);
  const p = [cx + 40, cz + 10]; const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🌳 GUARDA', '#6ec8ff') })); m.rotation.x = -Math.PI / 2; m.position.set(p[0], .36, p[1]); g.add(m);
  G.pads.push({ x: p[0], z: p[1], r: 13, kind: 'regjob', ci: -1, name: 'Reserva Ecológica', emoji: '🌳' });
  G.reservaPt = { x: p[0], z: p[1] };
}
// fatia: enfeites espalhados pelo mundo inteiro viram grupos por região; longe da câmera nem são desenhados
function fatias(root) { G.fat = []; const L = []; root.traverse(o => { if (o.isInstancedMesh && o.userData.fatia) L.push(o); }); const m4 = new THREE.Matrix4(), c = new THREE.Color(); for (const o of L) { const D0 = o.userData.fatia, S0 = D0 < 500 ? 260 : D0 < 1200 ? 420 : 700, B = new Map(), a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const k = Math.floor(a[i * 16 + 12] / S0) + ',' + Math.floor(a[i * 16 + 14] / S0); let l = B.get(k); if (!l) B.set(k, l = []); l.push(i); } const mt = o.material; for (const [k, l] of B) { const n = new THREE.InstancedMesh(o.geometry, mt, l.length); l.forEach((i, j) => { o.getMatrixAt(i, m4); n.setMatrixAt(j, m4); if (o.instanceColor) { o.getColorAt(i, c); n.setColorAt(j, c); } }); n.castShadow = o.castShadow; n.receiveShadow = o.receiveShadow; n.computeBoundingSphere(); n.userData.noMerge = true; o.parent.add(n); G.fat.push({ m: n, x: n.boundingSphere.center.x, z: n.boundingSphere.center.z, r: D0 + n.boundingSphere.radius }); } o.parent.remove(o); o.dispose(); } }
function fatStep() { if (!G.fat || G.frame % 12) return; const c = G.foco || (G.car.x < -20000 ? G.car : W.cam.position), e = 1 + Math.min(1, (G.foco ? G.foco.alt : W.cam.position.y) / 260) * .8; for (const f of G.fat) f.m.visible = Math.hypot(f.x - c.x, f.z - c.z) < f.r * e; }
function farStep() { fatStep(); if (!G.far || G.frame % 20) return; const ff = G.foco || G.car, z = ff.z; const lx = ff.x > 6200; G.far.forEach(f => { f.g.visible = !lx && Math.abs(f.z - z) < (f.span || 0) + 1700; }); }
function hwTrafStep(dt) {
  if (!G.hwTraf) return; const me = G.car, Lmax = G.rodDirtI * 20 - 40;
  for (const t of G.hwTraf) {
    if (t.solto) continue; let block = false; const i0 = Math.floor(t.s / 20), p0 = G.rod[clamp(i0, 0, G.rod.length - 1)], p1 = G.rod[clamp(i0 + 1, 0, G.rod.length - 1)], f = (t.s - i0 * 20) / 20;
    const cx = p0[0] + (p1[0] - p0[0]) * f, cz = p0[1] + (p1[1] - p0[1]) * f, h = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + (t.d < 0 ? Math.PI : 0);
    t.lt = t.lt == null ? t.d : lerp(t.lt, t.d, Math.min(1, dt * 1.6)); const h2 = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), nx = -Math.sin(h2) * t.lt, nz = Math.cos(h2) * t.lt, x = cx + nx * T * .23, z = cz + nz * T * .23, vira = Math.abs(t.lt - t.d) > .15; t.hh = t.hh == null ? h : lerpAng(t.hh, vira && t.x != null && Math.hypot(x - t.x, z - t.z) > .002 ? Math.atan2(z - t.z, x - t.x) : h, Math.min(1, dt * (vira ? 7 : 5)));
    const ddx = me.x - x, ddz = me.z - z, along = ddx * Math.cos(h) + ddz * Math.sin(h), side = Math.abs(-ddx * Math.sin(h) + ddz * Math.cos(h)); if (AB.cxOlha(t) || t.dor > G.t) block = true;
    t.v = lerp(t.v, block ? 0 : vira ? 9 : t.vt, Math.min(1, dt * (block || vira ? 4 : .8))); if (t.spin > 0) { t.spin -= dt; t.v = 0; } if (t.re > 0) { t.re -= dt; t.v = -4; } if (t.par) t.v = 0;
    t.s += t.d * t.v * dt; if (t.s > Lmax) { t.s = Lmax; t.d = -1; } if (t.s < 40) { t.s = 40; t.d = 1; }
    t.x = x; t.z = z; t.o.position.set(x, .3, z); t.o.rotation.set(0, -t.hh + (t.spin > 0 ? t.spin * 6 : 0), 0); (t.o.userData.wheels || []).forEach(w => { w.rotation.z -= t.v * dt / .58; });
    const d = Math.hypot(ddx, ddz); if (0) { const ux = ddx / (d || 1), uz = ddz / (d || 1), pen = CAR_L * .8 - d; me.x += ux * pen; me.z += uz * pen; const vx = Math.cos(me.h) * me.v - Math.sin(me.h) * me.vs, vz = Math.sin(me.h) * me.v + Math.cos(me.h) * me.vs, vn = vx * ux + vz * uz; if (vn < 0) { me.v *= .55; crash(me, { k: -vn + t.v * .3, nx: ux, nz: uz }); if (-vn > 18) { t.spin = .8; AU.sfx('horn', .8); } } }
  }
}
/* ---------------- combustível ---------------- */
function fuelStep(dt) {
  const c = G.car; if (G.own || c.fuel == null || c.mode === 'foot' || c.mode === 'maq') return;
  const use = (Math.abs(c.v) * (c.turboT > 0 ? 1.7 : 1) + (I.gas ? 2 : .4)) * dt / c.autU; c.fuel = Math.max(0, c.fuel - use);
  if (c.fuel < .2 && !G.fw1) { G.fw1 = 1; toast(c.ev ? '🔋 Bateria baixa! Toque em 🧭 GPS → Postos' : '⛽ Combustível na reserva! Toque em 🧭 GPS → Postos', 3000); AU.sfx('beep'); }
  if (c.fuel < .07 && !G.fw2) { G.fw2 = 1; toast(c.ev ? '🔋 Quase sem bateria!' : '⛽ Quase sem gasolina!', 2400); AU.sfx('beep'); }
  if (c.fuel <= 0 && !G.fw3) { G.fw3 = 1; toast(c.ev ? '🔋 A bateria acabou! Peça carga de emergência' : '⛽ A gasolina acabou! Peça um galão', 3000); AU.sfx('lose'); }
  if (c.fuel > .25) G.fw1 = G.fw2 = G.fw3 = 0;
}
/* ---------------- GPS: grafo das ruas, rota e mapa ---------------- */
/* ---------- rede de ruas do mundo inteiro: cidade, bairros, região leste, oeste, viadutos e obras. Cruzamentos de verdade, pontas ligadas e nada por cima de água ou prédio ---------- */
const HG = { c: 90, m: new Map() }; const hgK = (i, j) => i * 65536 + j;
function buildGraph() { const ruas = AB.OE.estradas(), sig = [G.roadsAx.length, (G.lines || []).length, (G.viasG || []).length, ruas.length, (RG9.RD || []).length].join(); if (G.graph && G.gsig === sig) return; G.gsig = sig; const L = [], N = [], key = new Map(), H = HG.m; H.clear();
  G.roadsAx.forEach(a => L.push({ P: a.v ? [[a.c, Math.min(a.a, a.b)], [a.c, Math.max(a.a, a.b)]] : [[Math.min(a.a, a.b), a.c], [Math.max(a.a, a.b), a.c]], w: 36 })); (G.lines || []).concat([G.hw]).forEach(p => p && p.length > 1 && L.push({ P: p, w: 30 })); ruas.forEach(r => L.push({ P: r.q.map(p => [p.x, p.z]), w: r.w || 26 })); (RG9.RD || []).forEach(q => q.P && q.P.length > 1 && L.push({ P: q.P.map(p => [p[0], p[1]]), w: q.w || 22 })); (G.viasG || []).forEach(v => L.push({ P: v.P.map(p => [p[0], p[1]]), w: v.w, el: v.el }));
  const S = [], hs = new Map(), C = 120, cel = (s, f) => { const x0 = Math.floor(Math.min(s.a[0], s.b[0]) / C), x1 = Math.floor(Math.max(s.a[0], s.b[0]) / C), z0 = Math.floor(Math.min(s.a[1], s.b[1]) / C), z1 = Math.floor(Math.max(s.a[1], s.b[1]) / C); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) f(hgK(i, j)); };
  L.forEach((l, k) => { for (let i = 1; i < l.P.length; i++) { const s = { a: l.P[i - 1], b: l.P[i], l: k, el: l.el, w: l.w, t: [] }; if (Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) < .5) continue; S.push(s); cel(s, q => { (hs.get(q) || hs.set(q, []).get(q)).push(s); }); } });
  for (const V of hs.values()) for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const p = V[i], q = V[j]; if (p.l === q.l || p.el || q.el) continue; const rx = p.b[0] - p.a[0], rz = p.b[1] - p.a[1], sx = q.b[0] - q.a[0], sz = q.b[1] - q.a[1], d = rx * sz - rz * sx; if (Math.abs(d) < 1e-6) continue; const ux = q.a[0] - p.a[0], uz = q.a[1] - p.a[1], t = (ux * sz - uz * sx) / d, u = (ux * rz - uz * rx) / d, e1 = 2 / Math.hypot(rx, rz), e2 = 2 / Math.hypot(sx, sz); if (t < -e1 || t > 1 + e1 || u < -e2 || u > 1 + e2) continue; p.t.push(clamp(t, 0, 1)); q.t.push(clamp(u, 0, 1)); }
  const LK = []; const proj = (s, x, z) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = clamp(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return [s.a[0] + dx * t, s.a[1] + dz * t, t]; };
  /* pontas: encostam na rua mais próxima */ L.forEach((l, k) => { for (const e of [l.P[0], l.P[l.P.length - 1]]) { let b = null, bd = 74; const i = Math.floor(e[0] / C), j = Math.floor(e[1] / C); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const s of hs.get(hgK(i + u, j + v)) || []) { if (s.l === k) continue; const p = proj(s, e[0], e[1]), d = Math.hypot(p[0] - e[0], p[1] - e[1]); if (s.el && p[2] > .02 && p[2] < .98 && !l.el) continue; if (d < bd) { bd = d; b = [s, p]; } } if (b) { b[0].t.push(b[1][2]); LK.push([e, [b[1][0], b[1][1]], Math.min(l.w, b[0].w)]); } } });
  const K = (a, b) => a * 1048576 + b, addN = (x, z) => { const a = Math.round(x / 4), b = Math.round(z / 4); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const q = key.get(K(a + u, b + v)); if (q != null && Math.hypot(N[q].x - x, N[q].z - z) < 5) return q; } N.push({ x, z, adj: [] }); key.set(K(a, b), N.length - 1); return N.length - 1; }, link = (a, b, w) => { if (a === b || N[a].adj.some(e => e[0] === b)) return; const d = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); N[a].adj.push([b, d, w]); N[b].adj.push([a, d, w]); };
  for (const s of S) { const T = [0, ...s.t.sort((a, b) => a - b), 1]; let pr = -1; for (const t of T) { const n = addN(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t); if (pr >= 0) link(pr, n, s.w); pr = n; } } for (const [a, b, w] of LK) link(addN(a[0], a[1]), addN(b[0], b[1]), w);
  /* ilhas de rua: liga ao resto quando dá para passar */ const comp = () => { let k = 0; const Q = []; N.forEach(n => { n.k = -1; }); for (let i = 0; i < N.length; i++) { if (N[i].k >= 0) continue; const p = [i]; N[i].k = k; let c = 0; while (p.length) { const q = p.pop(); c++; for (const [o] of N[q].adj) if (N[o].k < 0) { N[o].k = k; p.push(o); } } Q.push(c); k++; } return Q; }; const passa = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z), n = Math.ceil(d / 6); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (inWater(x, z) || near(x, z).some(o => o.b && x > o.b.x0 - 2 && x < o.b.x1 + 2 && z > o.b.z0 - 2 && z < o.b.z1 + 2)) return false; } return true; };
  for (let vz = 0; vz < 3; vz++) { const Q = comp(); if (Q.length < 2) break; const gr = new Map(); N.forEach((n, i) => { const q = hgK(Math.floor(n.x / 200), Math.floor(n.z / 200)); (gr.get(q) || gr.set(q, []).get(q)).push(i); }); const best = {}; N.forEach((n, i) => { const a = Math.floor(n.x / 200), b = Math.floor(n.z / 200); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const j of gr.get(hgK(a + u, b + v)) || []) { const m = N[j]; if (m.k === n.k || Q[m.k] < Q[n.k] || Q[m.k] === Q[n.k] && m.k > n.k) continue; const d = Math.hypot(m.x - n.x, m.z - n.z); if (d < 190) (best[n.k] = best[n.k] || []).push([d, i, j]); } }); let fez = 0; for (const k in best) { best[k].sort((a, b) => a[0] - b[0]); for (const [, i, j] of best[k].slice(0, 12)) if (passa(N[i], N[j])) { link(i, j, 24); fez = 1; break; } } if (!fez) break; }
  G.ncomp = comp(); G.graph = N; N.forEach((n, i) => { for (const [j, d, w] of n.adj) { if (j < i) continue; const m = N[j], s = { i, j, w }, st = Math.max(1, Math.ceil(d / HG.c)); let ul = null; for (let q = 0; q <= st; q++) { const k = hgK(Math.floor((n.x + (m.x - n.x) * q / st) / HG.c), Math.floor((n.z + (m.z - n.z) * q / st) / HG.c)); if (k === ul) continue; ul = k; (H.get(k) || H.set(k, []).get(k)).push(s); } } }); }
/* ponto da rua mais perto; k pede uma rede específica */ function pegaRua(x, z, k = -1, mx = 22) { const N = G.graph, a = Math.floor(x / HG.c), b = Math.floor(z / HG.c); let r = null, bd = 1e12; for (let R = 0; R <= mx; R++) { if (r && (R - 1) * HG.c > Math.sqrt(bd)) break; for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) { if (Math.max(Math.abs(u), Math.abs(v)) !== R) continue; const L = HG.m.get(hgK(a + u, b + v)); if (!L) continue; for (const s of L) { const p = N[s.i], q = N[s.j]; if (k >= 0 && p.k !== k) continue; const dx = q.x - p.x, dz = q.z - p.z, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = p.x + dx * t, pz = p.z + dz * t, d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; r = { x: px, z: pz, i: s.i, j: s.j, k: p.k, w: s.w }; } } } } if (r) r.d = Math.sqrt(bd); return r; }
function nearestNode(x, z) { buildGraph(); const r = pegaRua(x, z, -1, 60); if (!r) return 0; const N = G.graph; return (N[r.i].x - x) ** 2 + (N[r.i].z - z) ** 2 < (N[r.j].x - x) ** 2 + (N[r.j].z - z) ** 2 ? r.i : r.j; }
/* A* com fila; começa e termina no meio da rua */ function rotaP(x0, z0, x1, z1, so) { buildGraph(); const N = G.graph; if (!N.length) return null; let s = pegaRua(x0, z0), e = pegaRua(x1, z1, -1, 40); if (!s || !e) return null; if (s.k !== e.k) { /* redes separadas: usa a maior que serve aos dois */ let b = null, bc = 1e12; const ks = G.ncomp.map((c, k) => [c, k]).sort((p, q) => q[0] - p[0]).slice(0, 6).map(q => q[1]).concat([s.k, e.k]); for (const k of new Set(ks)) { const a = pegaRua(x0, z0, k, 14), c = pegaRua(x1, z1, k, 30); if (!a || !c || a.d > 420 && a.d > s.d + 200) continue; const v = a.d * 3 + c.d; if (v < bc) { bc = v; b = [a, c]; } } if (!b) return null; [s, e] = b; if (e.d > 40 && e.d > .75 * Math.hypot(x1 - x0, z1 - z0)) return null; }
  const dS = i => Math.hypot(N[i].x - s.x, N[i].z - s.z), dE = i => Math.hypot(N[i].x - e.x, N[i].z - e.z); let mid = null, wm = Math.min(s.w, e.w); if (s.i === e.i && s.j === e.j) mid = []; else { const n = N.length, g = new Float64Array(n).fill(1e12), fr = new Int32Array(n).fill(-1), dn = new Uint8Array(n), hp = [], pu = (f, i) => { let k = hp.length; hp.push([f, i]); while (k) { const p = (k - 1) >> 1; if (hp[p][0] <= f) break; hp[k] = hp[p]; k = p; } hp[k] = [f, i]; }, po = () => { const r = hp[0], l = hp.pop(); if (hp.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[c][0] >= l[0]) break; hp[k] = hp[c]; k = c; } hp[k] = l; } return r; }; for (const i of [s.i, s.j]) { g[i] = dS(i); pu(g[i] + dE(i), i); } let fim = -1, bf = 1e12; while (hp.length) { const [f, i] = po(); if (f >= bf) break; if (dn[i]) continue; dn[i] = 1; if (i === e.i || i === e.j) { const t = g[i] + dE(i); if (t < bf) { bf = t; fim = i; } } for (const [j, d, w] of N[i].adj) { const v = g[i] + d * (w < 25 ? 1.25 : 1); if (v < g[j]) { g[j] = v; fr[j] = i; pu(v + dE(j), j); } } } if (fim < 0) return null; mid = []; for (let i = fim; i >= 0; i = fr[i]) mid.push([N[i].x, N[i].z]); mid.reverse(); }
  const P = [[s.x, s.z], ...mid, [e.x, e.z]], R = []; if (!so) R.push([x0, z0]); else if (s.d < 22) R.push([x0, z0]); for (const p of P) { const l = R[R.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5) R.push(p); } if (!so || e.d < 22) R.push([x1, z1]); R.w = wm; R.sai = s.d; R.falta = e.d; return R; }
function astar(s, t) { const N = G.graph, r = N[s] && N[t] && rotaP(N[s].x, N[s].z, N[t].x, N[t].z); return r ? r.map(p => nearestNode(p[0], p[1])) : null; }
function gpsGo(dst, quiet) {
  if (!G.graph) buildGraph(); const c = G.car, P9 = dst.P && dst.P(c), p = P9 || rotaP(c.x, c.z, dst.x, dst.z);
  if (!p) { toast('🧭 Não achei caminho até lá', 1500); return; }
  const pts = p;
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  if (G.gps && G.gps.mesh) G.root.remove(G.gps.mesh);
  const mesh = ribbon(G.root, pts, 5, G.gpsMat || (G.gpsMat = new THREE.MeshBasicMaterial({ color: '#29d3ff', transparent: true, opacity: .7, depthWrite: false })), .5); mesh.receiveShadow = false; mesh.renderOrder = 3; { const p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .5 + terrainH(p.getX(i), p.getZ(i))); mesh.geometry.computeBoundingSphere(); }
  G.gps = { dst, pts, cum, mesh, idx: 0, chk: 0 }; if (!G.mis) setTarget({ x: dst.x, z: dst.z, r: 16, col: '#29d3ff' });
  if (!quiet) { AU.sfx('ui'); toast(`🧭 Rota para ${dst.n}: ${km(cum[cum.length - 1])}`, 2000); }
}
const km = u => (u / 100).toFixed(u < 1000 ? 1 : 0).replace('.', ',') + ' km';
function gpsOff() { if (G.gps && G.gps.mesh) G.root.remove(G.gps.mesh); G.gps = null; if (!G.mis) setTarget(null); }
function gpsStep(dt) {
  const R = G.gps; if (!R) return; const c = G.car, P = R.pts;
  let bi = R.idx, bd = 1e9; for (let i = Math.max(0, R.idx - 2); i < Math.min(P.length - 1, R.idx + 40); i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1, t = clamp(((c.x - ax) * vx + (c.z - az) * vz) / L2, 0, 1), d = Math.hypot(ax + vx * t - c.x, az + vz * t - c.z); if (d < bd) { bd = d; bi = i; } }
  R.idx = bi; R.left = R.cum[P.length - 1] - R.cum[bi + 1] + Math.hypot(P[bi + 1][0] - c.x, P[bi + 1][1] - c.z);
  if (Math.hypot(R.dst.x - c.x, R.dst.z - c.z) < 26) { const n = R.dst.n; gpsOff(); toast('📍 Você chegou: ' + n, 2200); AU.sfx('check'); return; }
  R.chk -= dt; if (bd > 70 && R.chk <= 0) { R.chk = 2.5; gpsGo(R.dst, true); toast('🧭 Recalculando a rota…', 900); return; }
  if (!G.mis && G.bcn) { const k = Math.min(P.length - 1, bi + 2), tx = P[k][0], tz = P[k][1], dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz) || 1, ar = G.bcn.userData.ar; ar.visible = true; ar.position.set(c.x + dx / d * 7, 4.5 + Math.sin(G.t * 4) * .3, c.z + dz / d * 7); ar.rotation.y = -Math.atan2(dz, dx); G.bcn.userData.ring.rotation.z += dt; }
}
function gpsTargets() {
  const c = G.car, L = []; const add = (cat, e, n, x, z, o = {}) => L.push(Object.assign({ cat, e, n, x, z, d: Math.hypot(x - c.x, z - c.z) }, o));
  G.pads.forEach(p => {
    if (p.kind === 'sale' || p.nogps) return; if (p.kind === 'ab') { add(p.cat, p.emoji, p.name, p.x, p.z); return; }
    if (p.kind === 'posto') { const inf = H.posto(p.id); if (!inf) return; add('⛽ Postos e recarga', inf.t === 'ev' ? '🔌' : '⛽', inf.n + (inf.st === 'obra' ? ' · em obra' : inf.st === 'venda' ? ' · ponto à venda' : inf.mine ? ' · seu' : ''), p.x, p.z, { dim: inf.st !== 'pronto' || (inf.t === 'ev') !== !!c.ev }); return; }
    if (['fishmk', 'fishdock', 'feiraP'].includes(p.kind)) { add('🎣 Pesca e feira', p.emoji, p.name, p.x, p.z); return; }
    if (p.kind === 'trem') { add('🚆 Estações de trem', '🚉', p.name, p.x, p.z); return; } if (p.kind === 'bus') { add('🚌 Pontos de ônibus', '🚌', p.name.replace('Ponto de ônibus · ', ''), p.x, p.z); return; } if (p.kind === 'feiraAn') { add('🐄 Animais', '🐄', p.name, p.x, p.z); return; }
    if (p.kind === 'pkgate' || p.kind === 'pkland') { add('🎡 Parques', '🎡', p.name, p.x, p.z); return; }
    if (p.kind && p.kind.startsWith('pk')) return;
    if (p.kind === 'bshop') { add('🏡 Jardim Germine', p.emoji, p.name.split(' · ')[0], p.x, p.z); return; }
    if (p.kind === 'blot') return;
    if (p.kind === 'regcity') { add('🏙️ Cidades da região', p.cityE, p.cityName, p.x, p.z); return; }
    if (p.kind === 'vila') { add('🏘️ Cidades novas', p.emoji, p.cityName, p.x, p.z); return; } if (p.kind === 'treta') { add('🏘️ Cidades novas', '🤠', 'Saloon da Treta · Poeira Seca', p.x, p.z); return; } if (p.kind === 'xgame') { add('🎮 Jogos do Diorge', p.emoji, p.name, p.x, p.z); return; }
    if (p.kind === 'regjob') { if (p.ci < 0) add('🌲 Natureza', '🌳', 'Reserva Ecológica', p.x, p.z); else add('💼 Trabalhos', p.emoji, p.name, p.x, p.z); return; }
    if (p.kind === 'cais' || p.kind === 'heli' || p.kind === 'aero') { add('✈️ Voos e barcos', p.emoji, p.name, p.x, p.z); return; }
    if (['shop', 'oficina', 'cha', 'export'].includes(p.kind) || (p.kind === 'lot' && /prefeit|banco|hospital|escola|bombeir|delegac|mercado|cinema|loja|museu|est[aá]dio|parque|igreja|hotel|restaur|padaria|farm[aá]c|feira|correio|teatro|shopping/i.test(p.name || ''))) { add('🏛️ Serviços e lojas', p.emoji || '🏛️', p.name || 'Lugar', p.x, p.z); return; }
    if (p.kind === 'farm') { add('🌾 Fazendas', p.emoji, p.name, p.x, p.z); return; }
    if (p.kind === 'job') { add('💼 Trabalhos', p.emoji, p.name, p.x, p.z); return; }
    add('📍 Na cidade', p.emoji || '📍', p.name || 'Lugar', p.x, p.z);
  });
  { // o que existe dentro de outros lugares também aparece na busca, com a entrada certa
    const sho = G.pads.find(p => p.ab === 'lsho'), aer = G.pads.find(p => p.ab === 'vapt'), mer = G.pads.find(p => p.ab === 'uent' && p.lj === 'merc'); const V = {};
    G.pads.forEach(p => { const k = p.ab === 'lloj' ? [sho, '🛍️ Lojas', 'Shopping Cartada'] : p.ab === 'ucf' || p.ab === 'uhg' ? [aer, '✈️ Aeroportos', 'dentro do aeroporto'] : p.ab === 'ump' ? [mer, '🛍️ Lojas', 'Mercado Fartura'] : null; if (k && k[0] && !V[p.name]) { V[p.name] = 1; add(k[1], p.emoji || '🛍️', p.name + ' · ' + k[2], k[0].x, k[0].z, { dt: 1 }); } });
    G.pads.forEach(p => { if (p.x > -20000 && (p.kind === 'sale' || p.kind === 'blot')) add('🏷️ Terrenos à venda', '🏷️', p.name || 'Terreno à venda', p.x, p.z, { dt: 1 }); });
    try { AB.MR.todos().forEach(q => add('👥 Moradores', q.g.e, q.g.n + ' · ' + q.g.of, q.w.position.x, q.w.position.z, { dt: 1 })); } catch (e) { }
  }
  if (G.forestPt) add('🌲 Natureza', '🌲', 'Entrada da floresta', G.forestPt.x, G.forestPt.z);
  (G.D.bairros || []).forEach(b => add('🏘️ Bairros', '🏘️', b.n, b.x, b.z));
  if (G.bairro) { const B = G.bairro.B; add('🏡 Jardim Germine', '🏡', 'Bairro Jardim Germine', B.x[0] + 20, B.z[0]); add('🏡 Jardim Germine', '🏟️', 'Estádio Germine FC', B.stadium.x, B.stadium.z + B.stadium.r * .78 + 30); }
  return L;
}
// busca sem acento, por partes e com palavras parecidas
const normB = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f"<>&]/g, ''); const SIN = { gasolina: 'posto', combustivel: 'posto', carregar: 'eletroposto', carro: 'concession garagem seminovos autocenter oficina', comida: 'restaur taverna mercado padaria lanch', comprar: 'loja mercado shopping', roupa: 'veste moda', medico: 'hospital', policia: 'delegacia', aviao: 'aeroporto aerodromo', barco: 'cais pier', onibus: 'ponto rodoviaria', trem: 'estacao', pescar: 'pesca lago doca pier', emprego: 'trabalho agencia', dinheiro: 'banco', bicho: 'animais abrigo zoolog', amigo: 'moradores' };
const acha = (q, v) => v.split(/\s+/).filter(Boolean).every(w => q.includes(w) || (SIN[w] || '').split(' ').some(k => k && q.includes(k)));
function gpsOpen() {
  try { AB.CD.fimEsc(); } catch (e) { } const u = G.ui.gps; G.gpsList = gpsTargets(); const cats = {}; G.gpsList.forEach((t, i) => { (cats[t.cat] = cats[t.cat] || []).push(i); });
  const ord0 = ['🏨 Seus lugares', '🏖️ Praia', '🌎 Biomas', '🚇 Metrô', '🏛️ Serviços e lojas', '🎡 Parques', '🏘️ Cidades novas', '🎣 Pesca e feira', '🚆 Estações de trem', '🚌 Pontos de ônibus', '🐄 Animais', '🏡 Jardim Germine', '🏘️ Bairros', '⛽ Postos e recarga', '🏙️ Cidades da região', '✈️ Voos e barcos', '🌲 Natureza', '📍 Na cidade', '💼 Trabalhos', '🌾 Fazendas'], ord = ord0.concat(Object.keys(cats).filter(k => !ord0.includes(k)));
  const list = ord.filter(k => cats[k]).map(k => `<h4>${k}</h4>` + cats[k].sort((a, b) => G.gpsList[a].d - G.gpsList[b].d).map(i => { const t = G.gpsList[i]; return `<button class="gi${t.dim ? ' dim' : ''}" data-a="gpsgo" data-i="${i}" data-q="${normB(t.n + ' ' + t.cat)}"><span>${t.e}</span><b>${t.n}</b><small>${km(t.d)}</small></button>`; }).join('')).join('');
  u.querySelector('.gl').innerHTML = list; u.hidden = false; G.gpsPanel = true; drawBigMap();
  const q = u.querySelector('.gq'); q.value = ''; q.oninput = () => { const v = q.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); u.querySelectorAll('.gl .gi').forEach(b => { b.hidden = !!v && !acha(b.dataset.q, v); }); u.querySelectorAll('.gl h4').forEach(h => { let n = h.nextElementSibling, any = false; while (n && n.tagName !== 'H4') { if (!n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; }); };
}
function mapTouch() {
  if (!window.__lzShoot) { window.__lzShoot = 1; window.addEventListener('pointerdown', e => { try { if (G && G.mg && G.mg.k === 'tiro') shootAt(e); } catch (er) { console.warn(er); } }); }
  const mm = G.ui.map; let mh = 0, mL = 0, mp = null, ma = null; mm.style.touchAction = 'none'; const abreAqui = (x, z) => { AU.sfx('ui'); try { navigator.vibrate && navigator.vibrate(30); } catch (er) { } gpsOpen(); if (G.bm) { G.bm.cx = x; G.bm.cz = z; G.bm.s = G.bm.s0 * 6; try { AB.tap(x, z); } catch (er) { console.warn(er); } drawBigMap(); } const q = G.ui.gps.querySelector('.gmcw'); q && q.scrollIntoView && q.scrollIntoView({ block: 'nearest' }); };
  mm.addEventListener('contextmenu', e => e.preventDefault()); mm.addEventListener('pointerdown', e => { e.preventDefault(); mL = 0; mp = [e.clientX, e.clientY]; const r = mm.getBoundingClientRect(), c = G.foco || G.car, sc = AB.VO.voando() || G.foco ? .07 : .28, px = ((e.clientX - r.left) / r.width - .5) * 150 / sc, py = ((e.clientY - r.top) / r.height - .5) * 150 / sc, a = c.h + Math.PI / 2, x = c.x + px * Math.cos(a) - py * Math.sin(a), z = c.z + px * Math.sin(a) + py * Math.cos(a); clearTimeout(mh); ma = null; if (c.x < -20000) return; ma = [x, z, e.timeStamp]; mh = setTimeout(() => { mL = 1; abreAqui(x, z); }, 480); }); mm.addEventListener('pointermove', e => { if (mp && Math.hypot(e.clientX - mp[0], e.clientY - mp[1]) > 14) clearTimeout(mh); }); mm.addEventListener('pointerup', e => { clearTimeout(mh); if (!mL && ma && e.timeStamp - ma[2] > 430 && Math.hypot(e.clientX - mp[0], e.clientY - mp[1]) < 14) { mL = 1; abreAqui(ma[0], ma[1]); } ma = null; }); ['pointercancel', 'pointerleave'].forEach(k => mm.addEventListener(k, () => { clearTimeout(mh); }));
  mm.addEventListener('click', e => { e.stopPropagation(); if (mL) { mL = 0; return; } AU.sfx('ui'); gpsOpen(); if (G.bm) { G.bm.cx = G.car.x; G.bm.cz = G.car.z; G.bm.s = G.bm.s0 * 4; drawBigMap(); } });
  const cv = G.ui.gps.querySelector('canvas'); let st = null, hold = 0; const P = new Map();
  const world = (e) => { const r = cv.getBoundingClientRect(), V = G.bm, px = e.clientX - r.left, py = e.clientY - r.top; return { x: (px - r.width / 2) / V.s + V.cx, z: (py - r.height / 2) / V.s + V.cz, px, py }; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!G.bm) return;
    if (P.size === 2) { clearTimeout(hold); const [a, b] = [...P.values()]; st = { pinch: Math.hypot(a.x - b.x, a.y - b.y), s: G.bm.s }; return; }
    st = { x: e.clientX, y: e.clientY, cx: G.bm.cx, cz: G.bm.cz, moved: false }; const w = world(e);
    clearTimeout(hold); hold = setTimeout(() => { if (st && !st.moved && !st.pinch) { st = null; G.mark = { x: w.x, z: w.z }; try { navigator.vibrate && navigator.vibrate(30); } catch (er) { } try { if (AB.CD.escolhendo()) AB.act('cdpt|' + Math.round(w.x) + ',' + Math.round(w.z)); else AB.tap(w.x, w.z); } catch (er) { console.warn(er); } drawBigMap(); } }, 480); });
  cv.addEventListener('pointermove', e => { if (!P.has(e.pointerId) || !st || !G.bm) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const k = 1;
    if (st.pinch && P.size === 2) { const [a, b] = [...P.values()]; G.bm.s = clamp(st.s * Math.hypot(a.x - b.x, a.y - b.y) / st.pinch, G.bm.s0 * .8, G.bm.s0 * 40); drawBigMap(); return; }
    const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.hypot(dx, dy) > 6) { st.moved = true; clearTimeout(hold); } if (st.moved) { G.bm.cx = st.cx - dx * k / G.bm.s; G.bm.cz = st.cz - dy * k / G.bm.s; drawBigMap(); } });
  const up = e => { if (e.type === 'pointerup' && st && !st.moved && !st.pinch && P.size === 1 && G.bm) { const w = world(e); try { if (AB.CD.escolhendo()) AB.act('cdpt|' + Math.round(w.x) + ',' + Math.round(w.z)); else AB.tap(w.x, w.z); } catch (er) { console.warn(er); } } P.delete(e.pointerId); clearTimeout(hold); if (!P.size) st = null; }; ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, up));
  cv.addEventListener('wheel', e => { e.preventDefault(); if (!G.bm) return; G.bm.s = clamp(G.bm.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), G.bm.s0 * .8, G.bm.s0 * 40); drawBigMap(); }, { passive: false });
}
function drawBigMap() {
  const cv = G.ui.gps.querySelector('canvas'), g = cv.getContext('2d'), W0 = cv.clientWidth || 340, H0c = cv.clientHeight || 360, D = G.D, LE = AB.LE, B0 = LE.MB, B = { x0: -18800, x1: B0.x1, z0: -6200, z1: 15200 };
  if (!G.bm) { const s0 = Math.min(W0 / (B.x1 - B.x0), H0c / (B.z1 - B.z0)), s = s0 * 3.6; G.bm = { cx: clamp(G.car.x > -20000 ? G.car.x : 1000, B.x0 + W0 / s / 2, B.x1 - W0 / s / 2), cz: clamp(G.car.z > -20000 ? G.car.z : 2000, B.z0 + H0c / s / 2, B.z1 - H0c / s / 2), s, s0 }; }
  { const k = Math.min(2, window.devicePixelRatio || 1.5), w = Math.round(W0 * k), h = Math.round(H0c * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.setTransform(k, 0, 0, k, 0, 0); }
  const V = G.bm, s = V.s, X = x => (x - V.cx) * s + W0 / 2, Z = z => (z - V.cz) * s + H0c / 2, z1 = s / V.s0;
  g.fillStyle = '#3f93cf'; g.fillRect(0, 0, W0, H0c); g.imageSmoothingEnabled = true; try { AB.OE.mapa(g, X, Z, s); } catch (e) { console.warn(e); } g.drawImage(LE.mapaRelevo(), X(B0.x0), Z(B0.z0), (B0.x1 - B0.x0) * s, (B0.z1 - B0.z0) * s); { const P = AB.OE.pistaMapa(); if (P) { g.strokeStyle = '#8a5a30'; g.lineWidth = Math.max(1.6, 20 * s); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); } }
  g.fillStyle = '#6fbfe6'; g.fillRect(X(D.CN * T + 8), Z(-460), 142 * s + 1, Z(D.rows * T + 80) - Z(-460));
  g.lineCap = g.lineJoin = 'round'; const pl = (P, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); };
  if (G.riverPts) pl(G.riverPts, Math.max(1.6, 32 * s), '#6fbfe6');
  g.fillStyle = '#e6e1d4'; g.fillRect(X(0), Z(0), D.CN * T * s, D.rows * T * s); LE.CID.forEach(c => { g.fillStyle = '#ece6d8'; g.fillRect(X(c.x - c.W / 2), Z(c.z - c.D / 2), c.W * s, c.D * s); });
  const E = LE.estradas(), lin = [G.hw].concat(G.lines || []).filter(Boolean), eS = new Set(); const w2 = Math.max(1.5, 34 * s), w1 = Math.max(2.6, 62 * s);
  if (z1 > 2.4) G.roadsAx.forEach(a => pl(a.v ? [[a.c, a.a], [a.c, a.b]] : [[a.a, a.c], [a.b, a.c]], Math.max(1, 26 * s), '#ffffff')); lin.forEach(P => pl(P, w2 + 1.6, '#b98a3a')); lin.forEach(P => pl(P, w2, '#ffe08a')); E.forEach(e => { if (e.free) pl(e.P, w1 + 2, '#b5541a'); }); E.forEach(e => { if (e.free) pl(e.P, w1, '#ff9d3a'); });
  if (G.rod) { const R0 = G.rod.slice(0, G.rodDirtI); pl(R0, w2 + 2.4, '#b5541a'); pl(R0, w2 + .6, '#ffc04a'); }
  if (G.railPts) { g.save(); g.setLineDash([4, 3]); pl(G.railPts.map(p => [p.x, p.z]), 1.6, '#6a655c'); g.restore(); }
  try { AB.mapa(g, X, Z, s); } catch (e) { console.warn(e); } (H.M().pon || []).forEach(p => pl([[p.x0, p.z0], [p.x1, p.z1]], Math.max(3, 30 * s), '#ffffff'));
  if (G.gps) { pl(G.gps.pts, 6, '#ffffff'); pl(G.gps.pts, 3.6, '#1a73e8'); }
  const oc = [], ok = (x, y, w, h) => { const q = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; if (q[2] < 0 || q[3] < 0 || q[0] > W0 || q[1] > H0c) return false; if (oc.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) return false; oc.push(q); return true; };
  const nome = (t, x, z, f = 11, cor = '#2a2018', pino) => { const px = X(x), py = Z(z); g.font = `800 ${f}px Nunito,Arial`; const w = g.measureText(t).width; if (!ok(px, py + (pino ? 9 : 0), w + 4, f + 4)) return; g.textAlign = 'center'; g.textBaseline = 'middle'; if (pino) { g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2018'; g.lineWidth = 1.4; g.beginPath(); g.arc(px, py - 2, 3, 0, 7); g.fill(); g.stroke(); } g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(t, px, py + (pino ? 9 : 0)); g.fillStyle = cor; g.fillText(t, px, py + (pino ? 9 : 0)); };
  nome('🏙️ Cidade Germine', 300, 200, 12, '#2a2018', 1); LE.CID.forEach(c => nome(c.e + ' ' + c.n, c.x, c.z, 11.5, '#2a2018', 1)); G.pads.forEach(p => { if (p.kind === 'regcity' || p.kind === 'vila') nome((p.cityE || p.emoji) + ' ' + p.cityName, p.x, p.z, 10.5, '#2a2018', 1); }); LE.AER.forEach(a => nome('✈️' + (z1 > 2 ? ' ' + a.c : ''), a.x, a.z, 11, '#1a5a8a')); const T0 = LE.dbg(); T0.PEDS.forEach(p => nome('🛃', p.x, p.z, 11)); nome('⛰️ Pico do Mirante', T0.TOP.x, T0.TOP.z, 10, '#5a4a3a', 1);
  nome('✈️ Base Aérea', -14000, 6400, 11.5, '#1f4a2a', 1); nome('🏁 Rali da Mata Alta', -6950, 1330, 11.5, '#8a3a0a', 1); if (z1 > 1.5) { [['Fiorde', -11700, 5400, '#1a5a8a'], ['Serra Gelada', -9000, -2600, '#5a4a3a'], ['Mata fechada', -6900, 3600, '#1f4a2a'], ['Vale dos ipês', -7300, 7800, '#8a4a0a'], ['Mata Velha', -9600, 11700, '#1f4a2a'], ['Oceano', 700, -1050, '#1a5a8a'], ['Mar do Leste', 14700, 8200, '#1a5a8a'], ['Lagoa Grande', 10000, 4250, '#1a5a8a'], ['Canal do Leste', 4900, 6900, '#1a5a8a'], ['Serra do Nevoeiro', 10300, 1900, '#5a4a3a'], ['Chapada Rubra', 12000, 6700, '#7a2a1a'], ['Mata do Sul', 6900, 7900, '#1f4a2a'], ['FREEWAY', 3000, 2780, '#a8450a'], ['FREEWAY', 9000, 3420, '#a8450a'], ['Fazendas do Vale', -1600, 120, '#2a4a1a']].forEach(([t, x, z, c]) => nome(t, x, z, 10, c)); G.pads.forEach(p => { if (p.kind === 'posto') { const x = X(p.x), y = Z(p.z); g.fillStyle = '#e0302a'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }); }
  if (z1 > 3) { g.font = `${Math.min(20, 9 + s * 40)}px serif`; g.textAlign = 'center'; G.pads.forEach(p => { if (['regcity', 'posto', 'blot', 'pkride', 'pkstall', 'sale', 'vila'].includes(p.kind) || p.nogps) return; const x = X(p.x), y = Z(p.z); if (ok(x, y, 14, 14)) g.fillText(p.emoji || '📍', x, y); }); }
  if (G.gps) { g.fillStyle = '#e0302a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(X(G.gps.dst.x), Z(G.gps.dst.z), 6, 0, 7); g.fill(); g.stroke(); }
  const c = G.car, k0 = c.x < -20000 ? [300, 300] : [c.x, c.z]; g.save(); g.translate(X(k0[0]), Z(k0[1])); g.rotate(c.h + Math.PI / 2); g.fillStyle = '#1a73e8'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke(); g.restore(); g.textAlign = 'left';
}
/* missões das cidades da região e da reserva */
function startRegMission(pad) {
  const inf = H.regJob(pad.ci); if (!inf.ok) { toast(inf.why, 2200); return; }
  const c = G.car; if (inf.truck) swapVehicle(inf.truck);
  G.mis = { k: 'reg', J: { e: inf.e, n: inf.n }, pad, t: 0, i: 0, list: [], extra: [], hidden: [], hold: 0, pay: 0, n: 0, txt: '' }; const M = G.mis;
  M.cur = () => M.list[M.i]; M.btns = () => `<button class="red" data-a="quit">✕ Desistir</button>`; M.text = () => `<b>${inf.e} ${inf.n}</b><small>${M.txt} · ⏱ ${fmt(M.t)}</small>`;
  const done = (ok, msg) => { M.finish = { ok, msg }; };
  if (inf.kind === 'guarda') {
    const zs = [0, 1, 2, 3].map(j => G.forestZ0 + 200 + j * 420 + Math.random() * 120);
    zs.forEach((z, j) => M.list.push({ x: hx(z), z, r: 26, pass: true, e: '🦌', col: '#7fdc5a', txt: `Ronda ${j + 1}/4: passe pelo posto de vigia na estrada`, done: () => { AU.sfx('check'); toast(['🦌 Tudo calmo por aqui', '🔥 Sem sinal de queimada', '🪓 Nada de caçadores', '🐆 Uma onça passou longe'][j], 1300); } }));
    M.list.push({ x: pad.x, z: pad.z, r: 14, e: '🌳', txt: 'Volte à sede da reserva', done: () => done(true, H.regPay(pad.ci, inf.pay + (M.t < 240 ? 15 : 0), 'Ronda na reserva')) });
  } else {
    const dp = inf.dest === 'main' ? G.pads.find(p => p.key === '8,7') || G.pads.find(p => p.kind === 'oficina') : inf.dest === 'reserva' ? G.pads.find(p => p.kind === 'regjob' && p.ci < 0) : G.pads.find(p => p.kind === 'regcity' && p.ci === inf.dest);
    if (!dp) { G.mis = null; restoreVehicle(); toast('Destino não encontrado', 1200); return; }
    M.list.push({ x: dp.x, z: dp.z, r: 16, e: '📦', txt: `Leve ${inf.cargo} até ${inf.destN}`, done: () => { const d = Math.hypot(dp.x - pad.x, dp.z - pad.z), v = inf.pay + Math.round(d / 160); AU.sfx('coin'); done(true, H.regPay(pad.ci, v, `${inf.n}: ${inf.cargo} entregue em ${inf.destN}`)); } });
    gpsGo({ x: dp.x, z: dp.z, n: inf.destN }, true);
  }
  G.placeH = ''; setTarget(M.cur()); AU.sfx('join'); toast(`${inf.e} ${inf.n}: siga a luz e a seta`, 2000);
}
function regBtns(p, pi) {
  const c = G.car; let h = '';
  if (p.kind === 'posto') {
    const inf = H.posto(p.id); if (!inf) return '';
    if (inf.st === 'pronto') {
      const ok = (inf.t === 'ev') === !!c.ev;
      if (G.own) h += `<button class="alt" disabled>${inf.t === 'ev' ? '🔌' : '⛽'} O veículo de trabalho é abastecido pela empresa</button>`;
      else if (!ok) h += `<button class="alt" disabled>${inf.t === 'ev' ? '🔌 Só recarga elétrica: seu carro é a gasolina' : '⛽ Só gasolina: seu carro é elétrico'}</button>`;
      else h += AB.CB.padPosto(p);
      if (inf.mine) h += inf.staff < inf.max ? `<button class="job" data-a="rg" data-i="${pi}" data-x="hire">👷 Contratar frentista (${inf.staff}/${inf.max}) · 💰${inf.wage}/dia</button>` : `<button class="alt" disabled>👷 Equipe completa (${inf.staff}/${inf.max}) · lucro ~💰${inf.lucro}/dia</button>`;
    } else if (inf.st === 'obra') h += `<button class="alt" disabled>🏗️ ${inf.mine ? 'Seu posto' : 'Posto'} em obra · pronto no dia ${inf.until}</button>`;
    else { h += `<button data-a="rg" data-i="${pi}" data-x="buygas">🏷️ Construir posto ⛽ · 💰${inf.buy.gas}</button><button data-a="rg" data-i="${pi}" data-x="buyev">🏷️ Construir eletroposto 🔌 · 💰${inf.buy.ev}</button>`; }
  } else if (p.kind === 'vila') {
    const inf = H.vilaInfo(p.vid); h += `<button class="alt" disabled>${inf.e} ${inf.n} · nível ${inf.lvl} · ${inf.pop} hab. · ${inf.ruas}/${inf.max} ruas</button>`;
    h += inf.ruas < inf.max ? `<button data-a="rg" data-i="${pi}" data-x="rua">🛣️ Financiar rua nova · 💰${inf.ruaPr} (+💰3/dia)</button>` : `<button class="alt" disabled>🛣️ Todas as ruas abertas</button>`;
    if (inf.pop >= inf.cap - 2 && inf.ruas < inf.max) h += `<button class="alt" disabled>🏠 A cidade lotou as ruas: abra mais uma para ela crescer</button>`;
    h += `<button data-a="rg" data-i="${pi}" data-x="inv">📈 Investir 💰50${inf.inv ? ` (já tem 💰${inf.inv})` : ''}</button>`;
    h += inf.loja ? `<button class="alt" disabled>🏪 Sua loja aqui rende ~💰${inf.lucro}/dia</button>` : `<button data-a="rg" data-i="${pi}" data-x="loja">🏪 Abrir loja · 💰${inf.lojaPr}</button>`;
  } else if (p.kind === 'treta') {
    h += `<button class="job" data-a="treta">🤠 Entrar no saloon e jogar Fazendo Fazenda a Treta</button>`;
  } else if (p.kind === 'xgame') {
    h += `<button class="job" data-a="xg" data-x="${p.game}">${p.btn}</button>`;
  } else if (p.kind === 'regcity') {
    if (H.visit) H.visit(p.ci); const inf = H.regInfo(p.ci); h += `<button class="alt" disabled>${inf.e} ${inf.n} · nível ${inf.lvl} · ${inf.pop} hab. · ${inf.sp}</button>`;
    if (!inf.lote) h += `<button data-a="rg" data-i="${pi}" data-x="lote">🏷️ Comprar terreno · 💰${inf.lotePr}</button>`;
    else if (!inf.loja) h += `<button data-a="rg" data-i="${pi}" data-x="loja">🏪 Abrir loja no seu terreno · 💰${inf.lojaPr}</button>`;
    else if (!inf.predio && inf.predioPr) h += `<button data-a="rg" data-i="${pi}" data-x="predio">🏢 Construir prédio grande · 💰${inf.predioPr}</button>`;
    if (inf.loja) h += inf.staff < inf.max ? `<button class="job" data-a="rg" data-i="${pi}" data-x="hire">👷 Contratar vendedor (${inf.staff}/${inf.max}) · 💰${inf.wage}/dia</button>` : `<button class="alt" disabled>🏪 Loja com equipe completa · ~💰${inf.lucro}/dia</button>`;
    h += `<button data-a="rg" data-i="${pi}" data-x="inv">📈 Investir 💰50 na cidade${inf.inv ? ` (já tem 💰${inf.inv})` : ''}</button>`;
    (inf.extra || []).forEach(e => { h += `<button data-a="rg" data-i="${pi}" data-x="${e.x}" ${e.dis ? 'disabled' : ''}>${e.t}</button>`; });
    if (G.frete && G.frete.ci === p.ci) h += `<button class="job" data-a="frete" data-x="give">🚚 Entregar ${G.frete.n} animais · 💰${G.frete.pay}</button>`;
    { const TI = H.tremInfo ? H.tremInfo() : null; if (TI && !TI.st.includes('c' + p.ci) && !TI.req['c' + p.ci]) h += `<button data-a="tr" data-x="req|${p.ci}">🚉 Pedir estação de trem aqui · 💰120</button>`; }
    const FI = H.fishInfo ? H.fishInfo() : null; if (FI) FI.ctr.filter(q => q.ci === p.ci).forEach(q => { h += `<button class="job" data-a="fs" data-i="${pi}" data-x="ctrGive|${q.id}">🚚 Entregar ${q.kg} kg de ${FI.FSP[q.sp][1]} · ${q.n} · 💰${q.pay}</button>`; });
  } else if (p.kind === 'cais') { h += G.own ? `<button class="alt" disabled>🚤 Termine o trabalho primeiro</button>` : `<button data-a="ride" data-i="${pi}" data-x="barco">🚤 Alugar barco · 💰${RIDE.barco.cost}</button>`; const FI = H.fishInfo ? H.fishInfo() : null; if (FI && !G.own) { if (FI.boat) h += `<button class="job" data-a="boatgo" data-i="${pi}">${FI.be} Sair com o(a) ${FI.bn}</button>`; if (FI.kg) h += `<button data-a="fs" data-i="${pi}" data-x="sell|doca">🐟 Vender o porão nas docas (+10%) · ${FI.kg} kg</button>`; }
  } else if (p.kind === 'heli') { h += G.own ? '' : `<button data-a="ride" data-i="${pi}" data-x="heli">🚁 Alugar helicóptero · 💰${RIDE.heli.cost}</button>`;
  } else if (p.kind === 'aero') { h += G.own ? '' : AB.VO.aeroBtns(AB.VO.deLeg(p));
  } else if (p.kind === 'shop') { H.shopList(p.shop).forEach(v => { h += v.own ? (v.sel ? `<button class="alt" disabled>✔ Usando: ${v.n}</button>` : `<button class="alt" data-a="rg" data-i="${pi}" data-x="use:${v.k}">${v.e} Usar ${v.n}</button>`) : `<button data-a="rg" data-i="${pi}" data-x="buy:${v.k}" ${v.can ? '' : 'disabled'}>${v.e} Comprar ${v.n} · 💰${v.c}${v.info ? ' · ' + v.info : ''}</button>`; });
  } else if (p.kind === 'export') { const e = H.exportInfo(); h += `<button class="alt" disabled>🚢 Exportado até hoje: 💰${e.total}${e.title ? ' · ' + e.title : ''}</button>` + (e.n ? `<button class="job" data-a="rg" data-i="${pi}" data-x="export">🚢 Exportar a colheita: ${e.n} itens · 💰${e.v}</button>` : `<button class="alt" disabled>🚢 Sem colheita no estoque para exportar</button>`);
  } else if (p.kind === 'blot') { const f = H.blotInfo(p.id);
    if (f.st === 'venda') h += `<button data-a="rg" data-i="${pi}" data-x="buy">🏷️ Comprar o lote · 💰${f.pr}</button>`;
    else if (f.st === 'lote') Object.entries(f.models).forEach(([k, m]) => { h += `<button data-a="rg" data-i="${pi}" data-x="build:${k}">🏗️ ${m[0]} · 💰${m[1]} (+💰${m[2]}/dia)</button>`; });
    else if (f.st === 'obra') h += `<button class="alt" disabled>🏗️ ${f.n} em obra · pronto no dia ${f.until}</button>`;
    else if (f.st === 'casa' && f.mine) h += `<button class="alt" disabled>🏠 ${f.n} · aluguel +💰${f.rent}/dia</button><button class="alt" data-a="rg" data-i="${pi}" data-x="paint">🎨 Pintar a casa · 💰5</button>`;
  } else if (p.kind === 'bshop') { const f = H.bshopInfo(p.k);
    h += `<button data-a="rg" data-i="${pi}" data-x="cliente">${f.e} Comprar ${f.item} · 💰${f.unit}</button>`;
    if (f.forSale) h += `<button class="alt" data-a="rg" data-i="${pi}" data-x="buy">🏪 Comprar a loja de ${f.owner} · 💰${f.pr}</button>`;
    if (f.mine) { h += `<button class="alt" disabled>📊 Ontem: ${f.vis} clientes · lucro 💰${f.lucro}</button><button class="alt" data-a="rg" data-i="${pi}" data-x="price-">➖ Preço (${Math.round(f.price * 100)}%)</button><button class="alt" data-a="rg" data-i="${pi}" data-x="price+">➕ Preço</button>`; if (p.k === 'fruteira' && f.veg) h += `<button data-a="rg" data-i="${pi}" data-x="stock">🥬 Abastecer com ${f.veg} legumes</button>`; }
  } else if (p.kind === 'regjob') {
    const inf = H.regJob(p.ci); h += inf.ok ? `<button class="job" data-a="rjob" data-i="${pi}">💼 ${inf.e} ${inf.n} · ${inf.payTxt}</button>` : `<button class="alt" disabled>${inf.e} ${inf.why}</button>`;
  }
  return h + `<button class="alt" data-a="nao" data-i="${pi}">Agora não</button>`;
}

/* ================= 🚶 MULTIDÃO ARTICULADA: quadril, joelhos, ombros, cotovelos e cabeça, desenhada com instâncias (poucas chamadas de desenho, leve no celular) =================
   Ciclo de caminhada no estilo dos personagens CC0 da KayKit e da Quaternius: perna e braço opostos balançam juntos, o joelho dobra no meio do passo e o corpo sobe e desce. */
const CRW = { a: [], P: null, max: 0, root: null };
const _cm = new THREE.Matrix4(), _cb = new THREE.Matrix4(), _ct = new THREE.Matrix4(), _cr = new THREE.Matrix4(), _cz = new THREE.Matrix4().makeScale(0, 0, 0), _cc = new THREE.Color();
const SKINS = ['#f1c9a5', '#e0ac7f', '#c68a5e', '#8d5a3b', '#5e3b26'], HAIRS = ['#2b1d14', '#5a3a1e', '#a8742f', '#1b1b1b', '#d9b26a', '#8a2e1e', '#777777'], PANTS = ['#3b4a66', '#2b2b33', '#6b4a2e', '#3f5f3f', '#8a8f99', '#1f3a6b', '#5a2e4a'], SHIRTS = ['#d9402b', '#4a7fc1', '#e0a020', '#8a5bb0', '#2f8f6f', '#c7782a', '#f2f2f2', '#e87bb0', '#2b2b33'];
function mergeG(list) { const pos = [], nor = []; list.forEach(g => { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o; }
function crowdInit(root, max = 900) {
  GE.init(root, max); CRW.a = GE.todos(); CRW.max = max; CRW.root = root; const mk = (g, o) => { const m = new THREE.InstancedMesh(g, std(o), 60); m.frustumCulled = false; m.count = 0; m.userData.noMerge = true; root.add(m); return m; }; const bal = new THREE.SphereGeometry(.95, 12, 9); bal.scale(1, 1.18, 1);
  CRW.P = { bal: mk(bal, { roughness: .3 }), str: mk(new THREE.BoxGeometry(.05, 5, .05).translate(0, -2.5, 0), { color: '#eeeeee' }) }; CRW.P.bal.setColorAt(0, _cc.set('#fff'));
}
// cria um morador: tem position/rotation/visible como um objeto do three, então o resto do mundo o move do mesmo jeito
function walker(parent, col, o = {}) {
  if (!CRW.P || GE.cheio()) { const f = new THREE.Group(); f.isOld = true; f.balC = () => { }; (parent || G.root).add(f); return f; }
  const a = GE.cria(col, o); a.balM = new THREE.Vector3(); return a;
}
// na moto e na bicicleta quem pilota é o personagem do jogador, com a roupa dele, preso ao veículo
/* você no banco do motorista, com as mãos no volante, por dentro e por fora */
function banco9(a, o, b, F, vo) { if (a.bb !== b) { if (a.par) GE.levanta9(a); GE.senta9(a, b, F.olho, vo, 0); a.bb = b; } if (!a.par.parent) b.add(a.par); }
function motor9(dt) { const c = G.car, o = c.obj, u = o && o.userData, d9 = AB.CB && AB.CB.dentro9 && AB.CB.dentro9(o); let b = null, F, vo; if (o && c.mode !== 'foot' && !c.alt && !G.pkRide) { if (u.nc && u.corpo) { b = u.corpo.parent; F = AB.CB.FIc(u.nc); vo = u.vol; } else if (d9) { b = d9.b; F = d9.F; vo = d9.vo; } } let a = G.mot9; if (!b) { if (a && a.par) { GE.levanta9(a); a.bb = null; a.visible = false; } } else { const L = euLook(); if (!a) { a = G.mot9 = walker(null, null, { look: L }); if (a.isOld) return; a.kl = ''; a.pri = 1; } const k = JSON.stringify(L); if (k !== a.kl) { a.kl = k; a.L = Object.assign({}, L, { ex: [], cad: 0, mul: 0 }); GE.veste(a); } banco9(a, o, b, F, vo); a.visible = true; a.nc2 = d9 ? 1 : 0; if (!d9 && vo) vo.rotation.x = (c.steer || 0) * 1.9; b.updateWorldMatrix(true, false); a.par.updateMatrixWorld(true); } }
function euPiloto() { const o = G.car.obj, u = o.userData; if (u.pil === undefined) { u.pil = null; o.traverse(q => { if (q.userData.gente) u.pil = q.userData.gente; if (q.userData.motoG) u.moto = 1; }); u.pk = ''; } const a = u.pil; if (!a) return; a.pri = 1; const L = euLook(); if (!L) return; const k = JSON.stringify(L) + (u.moto ? 'm' : ''); if (k !== u.pk) { u.pk = k; a.L = Object.assign({}, L, u.moto ? { cha: 'capacete' } : {}); try { GE.veste(a); } catch (e) { console.warn(e); } if (u.capa) u.capa.visible = false; } }
// ninguém fica sentado no veículo estacionado: o piloto só aparece quando o jogador está nele
function semClone() { const at = G.car.obj, u = at && at.userData; if (u && u.pil) { u.pil.par.visible = true; u.pil.pri = 1; } const p = G.parked && G.parked.obj; if (p && p !== at) { const q = p.userData; if (q.pil === undefined) { q.pil = null; p.traverse(o => { if (o.userData.gente) q.pil = o.userData.gente; if (o.userData.motoG) q.moto = 1; }); q.pk = ''; } if (q.pil) { q.pil.pri = 0; q.pil.par.visible = false; } } }
function crowdDraw(dt) { if (!CRW.P) return; const t = G.t, B = CRW.P.bal, S = CRW.P.str; let n = 0; if (G.car.obj) { G.car.obj.updateMatrixWorld(true); euPiloto(); semClone(); } try { motor9(dt); } catch (e) { if (!G.em9) { G.em9 = 1; console.warn(e); } } W.cam.updateMatrixWorld(); if (!GE.PISO.f) { GE.PISO.f = (x, z) => terrainH(x, z); GE.PISO.t = 1; } GE.desenha(dt, t, W.cam, { leve: G.aq && G.aq.pr < 1 }); for (const a of CRW.a) { if (!a.bal || !a.on || !a.balM || n >= 60) continue; const h = a.balM, sw = Math.sin(t * 1.3 + a.t0) * .5; _cm.makeTranslation(h.x + sw, h.y + 5.2, h.z + sw * .4); B.setMatrixAt(n, _cm); B.setColorAt(n, _cc.set(a.bal)); _cm.makeTranslation(h.x + sw * .5, h.y + 5.1, h.z + sw * .2); _cm.multiply(_cr.makeRotationZ(-sw * .09)); S.setMatrixAt(n, _cm); n++; } B.count = S.count = n; if (n) { B.instanceMatrix.needsUpdate = S.instanceMatrix.needsUpdate = B.instanceColor.needsUpdate = true; } }

/* ================= 🏡 BAIRRO JARDIM GERMINE: quarteirões longos, casas por modelo, comércio, estádio e multidão ================= */
const HOUSEM = { chale: 'Chalé', sobrado: 'Sobrado', praia: 'Casa de praia', moderna: 'Casa moderna', fazenda: 'Casa de fazenda' };
function window4(g, x, y, z, ry, w = 2.4, h = 2.2) { const m = new THREE.Mesh(geo('win' + w + h, () => new THREE.BoxGeometry(w, h, .3)), mat('winG', { color: '#2e4a66', roughness: .2, metalness: .3, emissive: '#ffcf6a', emissiveIntensity: 0 })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); (G.wins = G.wins || []).push(m.material); return m; }
function houseModel(model, col) {
  if (KIT.cid_casa0) { const g0 = new THREE.Group(), n = { chale: 2, sobrado: 3, praia: 1, moderna: 1, fazenda: 0 }[model]; const m0 = kput(g0, 'cid_casa' + (n == null ? 4 : n), 0, 0, 0); m0.material = MATS['hm' + col] || (MATS['hm' + col] = (() => { const q = KM.clone(); q.onBeforeCompile = KM.onBeforeCompile; q.customProgramCacheKey = KM.customProgramCacheKey; q.color.set('#ffffff').lerp(new THREE.Color(col || '#ffffff'), .28); return q; })()); return g0; }
  const g = new THREE.Group(), roofC = { chale: '#8a2e1e', sobrado: '#5a3820', praia: '#2b6fb8', moderna: '#3b3b44', fazenda: '#a8432a' }[model] || '#7a4e2a';
  const door = (x, z) => box(g, 3, 5, .4, '#6b4325', x, 0, z);
  if (model === 'sobrado') { box(g, 18, 16, 15, col, 0, 0, 0); gable(g, 18, 5, 15, roofC, 0, 16, 0); door(0, 7.6); [-5, 5].forEach(x => { window4(g, x, 4.5, 7.6, 0); window4(g, x, 11.5, 7.6, 0); }); window4(g, 0, 11.5, 7.6, 0); box(g, 8, .5, 3, '#ddd', 0, 8, 9); }
  else if (model === 'praia') { box(g, 20, 8, 14, '#fbfbf5', 0, 0, 0); box(g, 20.4, 1, 14.4, col, 0, 0, 0, { shadow: false }); gable(g, 20, 3.5, 14, roofC, 0, 8, 0); door(-4, 7.1); window4(g, 4, 4.5, 7.1, 0, 4, 2.4); for (let i = 0; i < 4; i++) box(g, .5, 6, .5, '#8a6a44', -9 + i * 6, 0, 10); box(g, 20, .6, 4, '#c9a063', 0, 6, 10, { shadow: false }); }
  else if (model === 'moderna') { box(g, 18, 7, 14, '#f2f2f0', 0, 0, 0); box(g, 12, 6, 12, col, 3, 7, -1); box(g, 19, .6, 15, '#3b3b44', 0, 7, 0, { shadow: false }); box(g, 13, .6, 13, '#3b3b44', 3, 13, -1, { shadow: false }); window4(g, -3, 3.5, 7.1, 0, 8, 4); window4(g, 4, 10, 5.1, 0, 6, 3); door(5, 7.1); }
  else if (model === 'fazenda') { box(g, 22, 8, 14, col, 0, 0, 0); gable(g, 22, 5, 14, roofC, 0, 8, 0); box(g, 24, .5, 5, '#8a6a44', 0, 7.6, 9.4, { shadow: false }); for (let i = 0; i < 5; i++) box(g, .5, 7.6, .5, '#6b4325', -11 + i * 5.5, 0, 11.5); door(0, 7.1); [-7, 7].forEach(x => window4(g, x, 4.5, 7.1, 0)); }
  else { box(g, 16, 8, 14, col, 0, 0, 0); gable(g, 16, 7, 14, roofC, 0, 8, 0); door(0, 7.1); [-4.5, 4.5].forEach(x => window4(g, x, 4.5, 7.1, 0)); box(g, 2, 4, 2, '#7a4e2a', 5, 12, -2); }
  return g;
}
function bairroBuild(root, D) {
  const L = G.L, B = L.B, Bd = D.bairro; if (!B || !Bd) return; const asp = mat('regAsp', { color: '#6d7076', roughness: .85 }), walk = mat('walk');
  const g = new THREE.Group(); root.add(g); G.bairro = { B, crowd: [], doors: [] };
  // calçadas e ruas longas
  const base = new THREE.Mesh(new THREE.BoxGeometry(B.x[2] - B.x[0] + 80, .3, B.z[2] - B.z[0] + 140), walk); base.position.set((B.x[0] + B.x[2]) / 2, -.02, (B.z[0] + B.z[2]) / 2 + 10); base.receiveShadow = true; g.add(base);
  const lawn = mat('lawnB', { color: ['#86b652', '#a8a654', '#9aa982', '#7fbf4a'][SEASON] });
  [[B.x[0], B.z[1], B.x[1], B.z[2]], [B.x[1], B.z[1], B.x[2], B.z[2]], [B.x[0], B.z[0], B.x[1], B.z[1]], [B.x[1], B.z[0], B.x[2], B.z[1]], [B.x[0] - 18, B.z[2], B.x[2] + 18, B.z[2] + 102]].forEach(([a, b, c, d]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(c - a - 44, d - b - 44), lawn); m.rotation.x = -Math.PI / 2; m.position.set((a + c) / 2, .16, (b + d) / 2); m.receiveShadow = true; g.add(m); });
  B.streets.forEach(s => { ribbon(g, s.v ? [[s.c, s.a], [s.c, s.b]] : [[s.a, s.c], [s.b, s.c]], T, asp, .2); G.roadsAx.push({ v: s.v, c: s.c, a: s.a, b: s.b, far: true, bairro: true }); });
  for (let x = B.x[0] + 30; x < B.x[2]; x += 48) if (!(Bd.fix && Bd.fix.parque && Math.abs(x - B.praca.x) < 70)) tree(g, x, B.z[2] + 52 + (x % 3) * 6, .7 + (x % 5) * .06);
  for (let x = B.x[0] + 20; x < B.x[2]; x += 70) [B.z[0], B.z[1], B.z[2]].forEach((z, j) => lamp(g, x, z + (j % 2 ? -1 : 1) * (T / 2 + 4), j % 2 ? Math.PI / 2 : -Math.PI / 2));
  if (Bd.fix && Bd.fix.luz) for (let x = B.x[0] + 55; x < B.x[2]; x += 70) lamp(g, x, B.z[1] + T / 2 + 4, -Math.PI / 2);
  sign(g, L.rodX0 + T / 2 + 14, B.z[0] - 28, '🏡 Bairro Jardim Germine →', '#2f8f4f');
  label(g, (B.x[0] + B.x[2]) / 2, 60, B.z[0] - 120, '🏡', 'Bairro Jardim Germine', `satisfação ${Bd.sat}% · ${Bd.pop} moradores`, 2);
  // casas (de jogadores e de moradores) e lotes à venda
  Bd.lots.forEach(l => { const p = B.lots[l.id]; if (!p) return; const ry = p.z > p.door[1] ? Math.PI : 0;
    if (l.st === 'casa' || l.st === 'obra') { const h = houseModel(l.model, l.col); h.position.set(p.x, 0, p.z); h.rotation.y = ry; if (l.st === 'obra') h.scale.y = .35; g.add(h); if (l.st === 'casa' && h.children[0] && h.children[0].geometry && h.children[0].geometry.userData.n) casaM(h.children[0], h.children[0].geometry.userData.n); solid(p.x, p.z, 22, 18); if (l.st === 'obra') { const sc = new THREE.Group(); sc.position.set(p.x, 0, p.z); g.add(sc); scaffold(sc, 20, 10, { x: p.x | 0, y: p.z | 0 }); }
      if (l.mine) label(g, p.x, 24, p.z, '🏠', l.st === 'obra' ? 'Sua casa em obra' : 'Sua casa', HOUSEM[l.model] || '', .8); tree(g, p.x + 13, p.z + (ry ? -9 : 9), .6); }
    else { box(g, 22, .3, 22, '#b08a5a', p.x, .1, p.z, { shadow: false }); { const zs = p.z + Math.sign(p.door[1] - p.z) * 12; box(g, 6, 4, .4, '#fbf3df', p.x, 0, zs); G.circ.push({ x: p.x, z: zs, r: 3 }); } }
    if (l.st !== 'casa' || l.mine) { const pz = p.door[1] + (p.door[1] > p.z ? 1 : -1) * 6, m = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), std({ map: padTex(l.st === 'venda' ? '🏷️ LOTE' : '🏠 CASA', l.st === 'venda' ? '#f2c230' : '#6ec8ff') })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .36, pz); g.add(m);
      G.pads.push({ x: p.x, z: pz, r: 12, kind: 'blot', id: l.id, name: (l.mine ? (l.st === 'venda' ? 'Seu lote' : 'Sua casa') : 'Lote ' + (l.id + 1)) + ' · Jardim Germine', emoji: '🏠' }); }
    G.bairro.doors.push(p.door); });
  // comércio da avenida
  const SC = { fruteira: ['#f28b3a', '🍎', 'Fruteira'], floricultura: ['#e87bb0', '💐', 'Floricultura'], padaria: ['#d9a35a', '🥖', 'Padaria'], supermercado: ['#2b8fd1', '🛒', 'Supermercado'], sorveteria: ['#7fd0e8', '🍦', 'Sorveteria'], cinema: ['#8a2e5a', '🎬', 'Cinema do bairro'] };
  B.shops.forEach(s => { const c = SC[s.k], sd = Bd.shops[s.k] || {}; const kl = kput(g, 'cid_loja' + (s.k.length % 3), s.x, 0, s.z, 0, 1.3); if (kl) { kl.userData.noMerge = true; casaM(kl, 'cid_loja' + (s.k.length % 3)); solid(s.x, s.z, 36, 26); } else box(g, 36, s.k === 'cinema' || s.k === 'supermercado' ? 18 : 12, 26, '#fbf3df', s.x, 0, s.z); if (!kl) { box(g, 38, 1, 6, c[0], s.x, 9, s.z + 15, { shadow: false }); window4(g, s.x - 8, 4, s.z + 13.1, 0, 10, 5); box(g, 4, 6, .4, '#6b4325', s.x + 9, 0, s.z + 13.2); solid(s.x, s.z, 36, 26); }
    label(g, s.x, 30, s.z, c[1], c[2], sd.mine ? 'sua loja' : sd.owner ? 'de ' + sd.owner : 'à venda', .9);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), std({ map: padTex(c[1] + ' ' + c[2].split(' ')[0].toUpperCase(), sd.mine ? '#2fb86a' : '#f2c230') })); m.rotation.x = -Math.PI / 2; m.position.set(s.x, .36, B.z[0] - 12); g.add(m);
    G.pads.push({ x: s.x, z: B.z[0] - 12, r: 12, kind: 'bshop', k: s.k, name: c[2] + ' · Jardim Germine', emoji: c[1] }); G.bairro.doors.push(s.door); });
  // estádio
  const S0 = B.stadium, st = new THREE.Mesh(new THREE.CylinderGeometry(S0.r, S0.r + 6, 18, 40, 1, true), mat('stand', { color: '#e9e4d8', side: THREE.DoubleSide })); st.position.set(S0.x, 9, S0.z); st.scale.z = .78; st.castShadow = true; g.add(st);
  const fld = new THREE.Mesh(new THREE.PlaneGeometry(S0.r * 1.3, S0.r * .9), std({ map: canvasTex(256, 180, (c, w, h) => { c.fillStyle = '#3f9a35'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#3a9031' : '#46a33b'; c.fillRect(i * w / 8, 0, w / 8, h); } c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16); c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w / 2, h - 8); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 22, 0, 7); c.stroke(); }) })); fld.rotation.x = -Math.PI / 2; fld.position.set(S0.x, .3, S0.z); g.add(fld);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const tw = box(g, 2, 34, 2, '#5a5f66', S0.x + a * S0.r * .85, 0, S0.z + b * S0.r * .65); const lh = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 1), mat('lampH', { color: '#fff7d6', emissive: '#ffd88a', emissiveIntensity: .25 })); lh.position.set(S0.x + a * S0.r * .85, 35, S0.z + b * S0.r * .65); g.add(lh); });
  for (let a = 0; a < Math.PI * 2; a += .18) G.circ.push({ x: S0.x + Math.cos(a) * S0.r, z: S0.z + Math.sin(a) * S0.r * .78, r: 6 });
  label(g, S0.x, 40, S0.z, '🏟️', 'Estádio Germine FC', Bd.jogo ? '⚽ dia de jogo!' : 'próximo jogo: dia ' + Bd.prox, 1.6);
  // praça e ponto de ônibus (quando a prefeitura atende)
  if (Bd.fix && Bd.fix.parque) { const P2 = B.praca; const f = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 2, 20), mat('fountain', { color: '#c9c4b6' })); f.position.set(P2.x, 1, P2.z); g.add(f); const w = new THREE.Mesh(new THREE.CircleGeometry(6, 20), std({ color: '#4fa3d8', roughness: .1 })); w.rotation.x = -Math.PI / 2; w.position.set(P2.x, 2.05, P2.z); g.add(w); G.circ.push({ x: P2.x, z: P2.z, r: 8 }); for (let i = 0; i < 6; i++) tree(g, P2.x - 50 + i * 20, P2.z + 30, .8); label(g, P2.x, 18, P2.z, '⛲', 'Praça do Jardim', 'pedido atendido pela prefeitura', .8); }
  if (Bd.fix && Bd.fix.onibus) { const b = B.bus; box(g, 12, .4, 5, '#3b3b44', b.x, 7, b.z); [-5, 5].forEach(x => box(g, .4, 7, .4, '#5a5f66', b.x + x, 0, b.z - 2)); box(g, 10, 1, 2, '#8a6a44', b.x, 1.6, b.z - 1.5); label(g, b.x, 14, b.z, '🚌', 'Ponto de ônibus', '', .6); }
  // multidão: moradores andando entre casas e lojas; entram, compram e saem
  const n = Math.min(90, 25 + Math.round(Bd.pop / 6) + (Bd.jogo ? 40 : 0)), COLS = ['#c8202a', '#2b5fb8', '#f2c230', '#2f9a4c', '#e87bb0', '#7a4e2a', '#f2f2f2', '#6a3fa0'];
  for (let i = 0; i < n; i++) { const o = walker(g, i % 3 ? null : COLS[i % COLS.length], { bal: Math.random() < .08 ? COLS[(i + 2) % COLS.length] : null }); const d = G.bairro.doors[(Math.random() * G.bairro.doors.length) | 0]; o.position.set(d[0], 0, d[1]); G.bairro.crowd.push({ o, x: d[0], z: d[1], path: [], wait: Math.random() * 3, sp: 5 + Math.random() * 3, jogo: Bd.jogo && i < 40 }); }
}
function bairroRoute(a, b) { // anda pela calçada: sai da porta para a rua mais próxima, segue a rua e entra na porta do destino
  const B = G.bairro.B, zs = B.z, xs = B.x, nz = z => zs.reduce((p, c) => Math.abs(c - z) < Math.abs(p - z) ? c : p), off = (z0, z) => z0 + (z > z0 ? 1 : -1) * (T / 2 + 3);
  const za = off(nz(a[1]), a[1]), zb = off(nz(b[1]), b[1]); const pts = [[a[0], za]];
  if (Math.abs(za - zb) > 5) { const vx = xs.reduce((p, c) => Math.abs(c - a[0]) + Math.abs(c - b[0]) < Math.abs(p - a[0]) + Math.abs(p - b[0]) ? c : p) + T / 2 + 3; pts.push([vx, za], [vx, zb]); }
  pts.push([b[0], zb], [b[0], b[1]]); return pts;
}
function crowdStep(dt) {
  const BB = G.bairro; if (!BB || !BB.crowd.length) return; const c = G.car; if (Math.abs(c.x - 790) > 900 || Math.abs(c.z - BB.B.z[1]) > 900) return;
  for (const p of BB.crowd) {
    if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { p.o.visible = true; const shops = BB.B.shops, tgt = p.jogo ? [BB.B.stadium.x + (Math.random() - .5) * 60, BB.B.stadium.z + BB.B.stadium.r * .7 + 10] : Math.random() < .6 ? shops[(Math.random() * shops.length) | 0].door : BB.doors[(Math.random() * BB.doors.length) | 0]; p.path = bairroRoute([p.x, p.z], tgt); p.shop = shops.find(s => s.door === tgt); } continue; }
    const t = p.path[0]; if (!t) { p.wait = 1.5 + Math.random() * 4; if (p.shop) { p.o.visible = false; if (Math.random() < .5) emit(p.x, 8, p.z, 1, '#ffe066', 0, 3, 0, 2, .6); } continue; }
    const dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz); if (d < 1) { p.path.shift(); continue; }
    const s = Math.min(d, p.sp * dt); p.x += dx / d * s; p.z += dz / d * s; p.o.position.set(p.x, 0, p.z); p.o.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
    const cd = Math.hypot(c.x - p.x, c.z - p.z); if (cd < 4) { p.x -= dx / d * 2; p.z -= dz / d * 2; if (Math.abs(c.v) > 12 && !p.yell) { p.yell = 1; toast('🚶 Cuidado com o pedestre!', 900); setTimeout(() => p.yell = 0, 4000); } }
  }
  if (G.wins && G.frame % 30 === 0) { const on = (G.dk || 1) < .4 ? .9 : 0; G.wins.forEach(m => m.emissiveIntensity = on); }
}

function bairroTraffic(root) { if (!G.bairro) return; const axes = G.roadsAx.filter(a => a.bairro), VC = ['#2b8fd1', '#e8781e', '#f2f2f2', '#2f9a4c', '#c8202a', '#6a3fa0', '#f2c230', '#1b1b1f'];
  for (let i = 0; i < 10; i++) { const ax = axes[i % axes.length], o = carroT(); root.add(o); G.traf.push({ o, ax, p: ax.a + 20 + Math.random() * (ax.b - ax.a - 40), d: Math.random() < .5 ? 1 : -1, v: 20, vt: 22 + Math.random() * 6, h: 0, bumpT: 0, spin: 0 }); } }

/* ================= 🎡 PARQUES DE DIVERSÕES: brinquedos animados, filas com organizador, visitantes, barracas e andar nos brinquedos ================= */
const PCS = PQ.CS;
const pkDV = d => [PQ.DV[d][0], PQ.DV[d][1]];            // direção da grade (u, v) = (x, z) no grupo do parque
function pkMat(k, o) { return mat('pk' + k, o); }
function pkTree(g, x, z, s = 1) { const t = new THREE.Mesh(geo('pkTr', () => new THREE.CylinderGeometry(.5, .8, 6, 6).translate(0, 3, 0)), pkMat('trunk', { color: '#6b4a2e' })); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); const c = new THREE.Mesh(geo('pkCr', () => new THREE.IcosahedronGeometry(3.6, 1)), pkMat('crown' + SEASON, { color: ['#4f9a3a', '#c9822a', '#7d8f6a', '#5fb04a'][SEASON], flatShading: true })); c.position.set(x, 8 * s, z); c.scale.setScalar(s); c.castShadow = true; g.add(c); }
function pkLampPost(g, x, z) { box(g, .5, 9, .5, '#3b3b44', x, 0, z, { shadow: false }); const h = new THREE.Mesh(geo('pkLh', () => new THREE.SphereGeometry(.9, 8, 6)), pkMat('lampG', { color: '#fff7d6', emissive: '#ffd88a', emissiveIntensity: .2 })); h.position.set(x, 9.6, z); g.add(h); }
function pkStripe(c1, c2 = '#fff') { return canvasTex(128, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? c2 : c1; c.fillRect(i * w / 8, 0, w / 8, h); } }); }
function riderDummy(g, x, y, z, col, armsUp) { const p = person(g, col, armsUp ? 'ride' : 'sit', { tipo: ['Homem casual', 'Mulher casual', 'Moça', 'Adolescente', 'Homem magro'][(Math.random() * 5) | 0] }); p.position.set(x, y - 1.05, z); return [p]; }
const SEATC = ['#d9402b', '#2b5fb8', '#f2c230', '#2f9a4c', '#8a5bb0', '#e87bb0'];

/* ---- brinquedos (todos montados no "chão" do grupo do parque; a frente do modelo é +z) ---- */
function rodaModel(R) {
  const g = new THREE.Group(), hub = 24, Rr = 19, wheel = new THREE.Group(); wheel.position.y = hub; g.add(wheel);
  [-3.5, 3.5].forEach(z => { [-1, 1].forEach(s => { const l = new THREE.Mesh(geo('rdLeg', () => new THREE.CylinderGeometry(.7, .9, 27, 6)), pkMat('steelW', { color: '#e9e4d8', metalness: .4, roughness: .4 })); l.position.set(s * 6.5, hub / 2, z); l.rotation.z = s * .26; g.add(l); }); });
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 10), pkMat('steelD', { color: '#5a5f66', metalness: .5 })); ax.rotation.x = Math.PI / 2; ax.position.y = hub; g.add(ax);
  [-1.6, 1.6].forEach(z => { const t = new THREE.Mesh(new THREE.TorusGeometry(Rr, .45, 6, 48), pkMat('rim', { color: '#e0302a', metalness: .3 })); t.position.z = z; wheel.add(t); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, sp = new THREE.Mesh(geo('spoke', () => new THREE.BoxGeometry(.3, Rr, .3).translate(0, Rr / 2, 0)), pkMat('steelW')); sp.rotation.z = a; sp.position.z = z; wheel.add(sp); } });
  const bulbs = new THREE.InstancedMesh(geo('bulb', () => new THREE.SphereGeometry(.45, 6, 5)), pkMat('bulbs', { color: '#fff3c4', emissive: '#ffd24a', emissiveIntensity: .3 }), 40); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; _cm.makeTranslation(Math.cos(a) * (Rr + .6), Math.sin(a) * (Rr + .6), 1.8); bulbs.setMatrixAt(i, _cm); } wheel.add(bulbs); (G.pkLights = G.pkLights || []).push(bulbs.material);
  const gond = []; for (let i = 0; i < 10; i++) { const c = new THREE.Group(); const cab = new THREE.Mesh(geo('gond', () => new THREE.CylinderGeometry(2.2, 1.8, 2.6, 8)), pkMat('gond' + (i % 6), { color: SEATC[i % 6] })); cab.position.y = -2.8; c.add(cab); const roof = new THREE.Mesh(geo('gondR', () => new THREE.ConeGeometry(2.5, 1.4, 8)), pkMat('steelW')); roof.position.y = -.9; c.add(roof); const bar = new THREE.Mesh(geo('gondB', () => new THREE.BoxGeometry(.2, 1.6, .2)), pkMat('steelD')); bar.position.y = -.4; c.add(bar); c.userData.r = riderDummy(c, 0, -4, 0, SHIRTS[i % 9], false); c.userData.r.forEach(m => m.visible = false); g.add(c); gond.push(c); }
  const o = { g, wheel, gond, a: 0, spd: .08, hub, Rr };
  o.step = (dt, run) => { o.spd += ((run ? .16 : .05) - o.spd) * Math.min(1, dt); o.a += o.spd * dt; wheel.rotation.z = o.a; gond.forEach((c, i) => { const a = o.a + i / 10 * Math.PI * 2; c.position.set(Math.cos(a) * Rr, hub + Math.sin(a) * Rr, 0); }); };
  o.riders = n => gond.forEach((c, i) => c.userData.r.forEach(m => m.visible = i < Math.ceil(n / 2)));
  o.seat = () => { const c = gond[0]; return { p: new THREE.Vector3(0, -2.2, 0), o: c, look: new THREE.Vector3(0, -2.5, 30), up: null }; };
  return o;
}
function vikingModel() {
  const g = new THREE.Group(), py = 19, arm = 13, sw = new THREE.Group(); sw.position.y = py; g.add(sw);
  [-7, 7].forEach(z => [-1, 1].forEach(s => { const l = new THREE.Mesh(geo('vkLeg', () => new THREE.CylinderGeometry(.6, .9, 21, 6)), pkMat('wood', { color: '#7a4e2a' })); l.position.set(s * 5.5, py / 2, z); l.rotation.z = s * .3; g.add(l); }));
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 15, 8), pkMat('steelD')); ax.rotation.x = Math.PI / 2; ax.position.y = py; g.add(ax);
  [-3, 3].forEach(z => { const a = new THREE.Mesh(geo('vkArm', () => new THREE.BoxGeometry(.7, arm, .7).translate(0, -arm / 2, 0)), pkMat('steelD')); a.position.z = z; sw.add(a); });
  const sh = new THREE.Shape(); sh.moveTo(-17, 2.5); sh.quadraticCurveTo(-15, -2.5, 0, -3.2); sh.quadraticCurveTo(15, -2.5, 17, 2.5); sh.lineTo(13, 1.2); sh.quadraticCurveTo(0, -.8, -13, 1.2); sh.lineTo(-17, 2.5);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: false }).translate(0, 0, -3.5), pkMat('hull', { color: '#8a2e1e', flatShading: true })); hull.position.y = -arm; sw.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(26, .4, 6.4), pkMat('deck', { color: '#c9a063' })); deck.position.y = -arm - .3; sw.add(deck);
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4, 6), pkMat('gold', { color: '#f2c230', metalness: .4 })); head.position.set(17.5, -arm + 3.2, 0); head.rotation.z = -.5; sw.add(head);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), std({ map: pkStripe('#c8202a'), side: THREE.DoubleSide })); sail.position.set(0, -arm + 5, 0); sw.add(sail);
  const riders = []; for (let i = 0; i < 6; i++) for (const z of [-1.6, 1.6]) { const r = riderDummy(sw, -12 + i * 4.8, -arm - .1, z, SHIRTS[(i * 2 + (z > 0)) % 9], true); r.forEach(m => m.visible = false); riders.push(r); }
  const o = { g, sw, amp: 0, ph: 0 };
  o.step = (dt, run) => { o.amp += ((run ? 1.15 : 0) - o.amp) * Math.min(1, dt * .35); o.ph += dt * 1.45; sw.rotation.z = Math.sin(o.ph) * o.amp; };
  o.riders = n => riders.forEach((r, i) => r.forEach(m => m.visible = i < n));
  o.seat = () => ({ p: new THREE.Vector3(-13, -arm + 1.8, 0), o: sw, look: new THREE.Vector3(10, -arm + 2.5, 0) });
  return o;
}
function carrosselModel() {
  const g = new THREE.Group(), rot = new THREE.Group(); g.add(rot);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.5, 1.2, 24), pkMat('carB', { color: '#f2e6c8' })); base.position.y = .6; rot.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 10, 10), pkMat('gold')); pole.position.y = 6; rot.add(pole);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(14.5, 5, 16, 1, true), std({ map: pkStripe('#e87bb0'), side: THREE.DoubleSide })); roof.position.y = 13.5; rot.add(roof);
  const hs = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, h = new THREE.Group(); h.position.set(Math.cos(a) * 9, 0, Math.sin(a) * 9); h.rotation.y = -a; rot.add(h); const p = new THREE.Mesh(geo('cpole', () => new THREE.CylinderGeometry(.2, .2, 10, 5)), pkMat('gold')); p.position.y = 6; h.add(p);
    const bd = new THREE.Mesh(geo('horse', () => new THREE.BoxGeometry(1.4, 1.8, 4)), pkMat('horse' + (i % 3), { color: ['#f4f1ea', '#c9a063', '#3b2412'][i % 3] })); bd.position.y = 4; h.add(bd); const hd = new THREE.Mesh(geo('horseH', () => new THREE.BoxGeometry(1, 2.4, 1.4)), pkMat('horse' + (i % 3))); hd.position.set(0, 5.2, 1.9); hd.rotation.x = .4; bd.userData.hd = hd; h.add(hd); hs.push({ h, bd, hd, a }); }
  const o = { g, rot, w: 0 };
  o.step = (dt, run) => { o.w += ((run ? .7 : .1) - o.w) * Math.min(1, dt * .8); rot.rotation.y += o.w * dt; hs.forEach((q, i) => { const y = 4 + Math.sin(G.t * 2.4 + i) * .9; q.bd.position.y = y; q.hd.position.y = y + 1.2; }); };
  o.riders = () => { };
  o.seat = () => ({ p: new THREE.Vector3(9, 6.6, 0), o: rot, look: new THREE.Vector3(9, 6, 30) });
  return o;
}
function bateModel() {
  const g = new THREE.Group(), A = 21;
  const fl = new THREE.Mesh(new THREE.BoxGeometry(A * 2, .6, A * 2), pkMat('bbF', { color: '#4a4f57', metalness: .5, roughness: .4 })); fl.position.y = .3; g.add(fl);
  [[0, A, A * 2, .1], [0, -A, A * 2, 0], [A, 0, .1, A * 2], [-A, 0, .1, A * 2]].forEach(([x, z, w, d]) => box(g, Math.max(w, 1), 1.8, Math.max(d, 1), '#f2c230', x, .6, z, { shadow: false }));
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, .8, 10, .8, '#e0302a', a * A, 0, b * A, { shadow: false }));
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(A * 2, A * 2), std({ map: canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#2b2b33'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a8f99'; for (let i = 0; i < w; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }), side: THREE.DoubleSide, transparent: true, opacity: .55 })); roof.rotation.x = Math.PI / 2; roof.position.y = 10; g.add(roof);
  const cars = []; for (let i = 0; i < 6; i++) { const c = bumperCar(SEATC[i]); c.position.set((Math.random() - .5) * 30, .6, (Math.random() - .5) * 30); g.add(c); cars.push({ o: c, x: c.position.x, z: c.position.z, h: Math.random() * 6, v: 0 }); }
  const o = { g, cars, A };
  o.step = (dt, run, me) => { for (const c of cars) { if (c.me) { c.o.position.set(c.x, .6, c.z); c.o.rotation.y = -c.h + Math.PI / 2; continue; } if (run || me) { c.v += ((me ? 9 : 7) - c.v) * dt; c.h += Math.sin(G.t * .9 + c.x) * dt * 1.6; } else c.v *= Math.exp(-dt * 2); c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt;
      if (Math.abs(c.x) > A - 3) { c.x = Math.sign(c.x) * (A - 3); c.h = Math.PI - c.h; } if (Math.abs(c.z) > A - 3) { c.z = Math.sign(c.z) * (A - 3); c.h = -c.h; }
      for (const d of cars) if (d !== c) { const dx = d.x - c.x, dz = d.z - c.z, dd = Math.hypot(dx, dz); if (dd < 4.6 && dd > 0) { const nx = dx / dd, nz = dz / dd, pen = (4.6 - dd) / 2; c.x -= nx * pen; c.z -= nz * pen; d.x += nx * pen; d.z += nz * pen; c.h = Math.atan2(-nz, -nx) + (Math.random() - .5); } }
      c.o.position.set(c.x, .6, c.z); c.o.rotation.y = -c.h + Math.PI / 2; } };
  o.riders = () => { };
  return o;
}
function bumperCar(col) { const c = new THREE.Group(); const b = new THREE.Mesh(geo('bcB', () => new THREE.CylinderGeometry(2.1, 2.3, 1.4, 12)), pkMat('bc' + col, { color: col, roughness: .3, metalness: .2 })); b.position.y = .9; b.scale.z = 1.25; c.add(b); const bp = new THREE.Mesh(geo('bcR', () => new THREE.TorusGeometry(2.3, .35, 6, 16)), pkMat('rubber', { color: '#1b1b1f' })); bp.rotation.x = Math.PI / 2; bp.position.y = .5; bp.scale.y = 1.25; c.add(bp); const p = new THREE.Mesh(geo('bcP', () => new THREE.CylinderGeometry(.1, .1, 8, 4)), pkMat('steelD')); p.position.set(0, 5, -1.6); c.add(p); riderDummy(c, 0, 1.2, -.3, '#3b4a66', false); return c; }
function tobogaModel() {
  const g = new THREE.Group(), top = 22, tz = -12;
  [[-3, -3], [3, -3], [3, 3], [-3, 3]].forEach(([a, b]) => box(g, .7, top, .7, '#e9e4d8', a, 0, tz + b, { shadow: false }));
  box(g, 8, .6, 8, '#2b8fd1', 0, top, tz); for (let y = 3; y < top; y += 3.6) box(g, 7, .3, 2, '#c9a063', 0, y, tz + (((y / 3.6) | 0) % 2 ? 2 : -2), { shadow: false });
  const pts = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * Math.PI * 3.2 - Math.PI / 2; pts.push(new THREE.Vector3(Math.cos(a) * 9, top - k * 15, tz + Math.sin(a) * 9)); }
  const l = pts[pts.length - 1]; for (let i = 1; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector3(l.x * (1 - k), l.y - k * (l.y - 1.6), l.z + (12 - l.z) * k)); }
  const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 1.7, 8, false), std({ color: '#f2c230', roughness: .3, side: THREE.DoubleSide, transparent: true, opacity: .62, depthWrite: false })); g.add(tube);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 10), std({ color: '#4fa3d8', roughness: .1 })); pool.position.set(0, .6, 15); g.add(pool); box(g, 15, .9, 11, '#f2f2f2', 0, 0, 15, { shadow: false });
  const rafts = []; for (let i = 0; i < 3; i++) { const r = new THREE.Group(); const b = new THREE.Mesh(geo('raft', () => new THREE.CylinderGeometry(1.4, 1.4, .6, 10)), pkMat('raft' + i, { color: SEATC[i + 1] })); r.add(b); riderDummy(r, 0, .3, 0, SHIRTS[i + 3], true); r.visible = false; g.add(r); rafts.push({ o: r, s: -1 }); }
  const o = { g, curve, rafts, cool: 0 };
  o.step = (dt, run) => { o.cool -= dt; if (run && o.cool <= 0) { const r = rafts.find(r => r.s < 0); if (r) { r.s = 0; r.o.visible = true; o.cool = 2.6; } }
    rafts.forEach(r => { if (r.s < 0) return; r.s += dt / 7; if (r.s >= 1) { r.s = -1; r.o.visible = false; const w = g.localToWorld(new THREE.Vector3(0, 2, 15)); emit(w.x, 2, w.z, 14, '#bfe8ff', 0, 7, 0, 7, .8); return; } const p = curve.getPointAt(Math.min(1, r.s * r.s * .4 + r.s * .6)); r.o.position.set(p.x, p.y + .9, p.z); }); };
  o.riders = () => { };
  return o;
}
function stallModel(it) {
  const c = PQ.CAT[it.t], g = new THREE.Group();
  box(g, 9, 3.6, 6, '#fbf3df', 0, 0, -1); box(g, 9.4, .5, 6.4, c.col, 0, 3.6, -1, { shadow: false });
  [[-4.2, 2], [4.2, 2]].forEach(([x, z]) => box(g, .4, 7, .4, '#5a5f66', x, 0, z, { shadow: false }));
  const aw = new THREE.Mesh(new THREE.BoxGeometry(10, .3, 6), std({ map: pkStripe(c.col) })); aw.position.set(0, 7.2, .4); aw.rotation.x = -.18; g.add(aw);
  if (it.t === 'baloes') for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(geo('stBal', () => new THREE.SphereGeometry(1, 8, 6)), pkMat('bal' + i, { color: SEATC[i % 6], roughness: .3 })); b.position.set((i - 3) * 1.1, 10 + (i % 2) * 1.6, -1); b.scale.y = 1.2; g.add(b); }
  label(g, 0, 11, 0, c.e, c.n.replace('Barraca de ', ''), '💰' + (it.pr || c.pr), .32);
  return { g, step: () => { }, riders: () => { } };
}
function decoModel(it) {
  const g = new THREE.Group();
  if (it.t === 'arvore') pkTree(g, 0, 0, .9 + Math.random() * .3);
  else if (it.t === 'flores') { box(g, 12, .9, 12, '#7a4e2a', 0, 0, 0, { shadow: false }); const f = new THREE.InstancedMesh(geo('flw', () => new THREE.SphereGeometry(.6, 5, 4)), std({ color: '#ffffff' }), 36); for (let i = 0; i < 36; i++) { _cm.makeTranslation((i % 6 - 2.5) * 1.8, 1.4, ((i / 6 | 0) - 2.5) * 1.8); f.setMatrixAt(i, _cm); f.setColorAt(i, _cc.set(SEATC[i % 6])); } g.add(f); }
  else { box(g, 6, .4, 1.8, '#8a6a44', 0, 1.6, 0, { shadow: false }); box(g, 6, 1.6, .3, '#8a6a44', 0, 1.8, -.8, { shadow: false }); [-2.5, 2.5].forEach(x => box(g, .3, 1.6, 1.4, '#3b3b44', x, 0, 0, { shadow: false })); }
  return { g, step: () => { }, riders: () => { } };
}
/* ---- trilhos: montanha-russa e kart (pontos no grupo do parque) ---- */
function trackPath(it, kart) {
  const cells = PQ.trackCells(it), P = [], U = [], F = [], base = kart ? .3 : 1.4, sm = t => t * t * (3 - 2 * t);
  const push = (x, y, z, up, f) => { P.push(new THREE.Vector3(x, y, z)); U.push(up || new THREE.Vector3(0, 1, 0)); F.push(f); };
  for (let i = 0; i < cells.length; i++) { const c = cells[i]; if (c.p === 'o') continue; const [dx, dz] = pkDV(c.d), cx = (c.u + .5) * PCS, cz = (c.v + .5) * PCS, ex = cx - dx * PCS / 2, ez = cz - dz * PCS / 2, y0 = base + (kart ? 0 : c.h * PQ.HS), y1 = base + (kart ? 0 : (c.h1 != null ? c.h1 : c.h) * PQ.HS), n = 6;
    if (c.p === 'L' || c.p === 'R') { const [ax, az] = pkDV(c.d1), ox = cx + (ax - dx) * PCS / 2, oz = cz + (az - dz) * PCS / 2; for (let k = 0; k < n; k++) { const th = k / n * Math.PI / 2, x = ox + (-ax * Math.cos(th) + dx * Math.sin(th)) * PCS / 2, z = oz + (-az * Math.cos(th) + dz * Math.sin(th)) * PCS / 2; const bank = kart ? 0 : .22; push(x, y0, z, new THREE.Vector3((ox - x) * bank / 8, 1, (oz - z) * bank / 8).normalize(), c.p); } }
    else if (c.p === 'O' && !kart) { for (let k = 0; k < 4; k++) push(ex + dx * PCS * k / 4, y0, ez + dz * PCS * k / 4, null, 'S'); const mx = ex + dx * PCS, mz = ez + dz * PCS, R = 9, lx = -dz, lz = dx, m = 28;
      for (let k = 0; k < m; k++) { const ph = k / m * Math.PI * 2, sd = Math.sin(ph / 2) * 2.6, x = mx + dx * R * Math.sin(ph) + lx * sd, z = mz + dz * R * Math.sin(ph) + lz * sd, y = y0 + R * (1 - Math.cos(ph)); const up = new THREE.Vector3(-dx * Math.sin(ph), Math.cos(ph), -dz * Math.sin(ph)); push(x, y, z, up, 'O'); }
      for (let k = 0; k < 4; k++) push(mx + dx * PCS * k / 4, y0, mz + dz * PCS * k / 4, null, 'S'); }
    else for (let k = 0; k < n; k++) { const t = k / n; push(ex + dx * PCS * t, y0 + (y1 - y0) * sm(t), ez + dz * PCS * t, null, c.p); } }
  const L = [0]; for (let i = 1; i <= P.length; i++) L.push(L[i - 1] + P[i - 1].distanceTo(P[i % P.length]));
  return { P, U, F, L, len: L[P.length] };
}
function pathAt(T, s) { const n = T.P.length; s = ((s % T.len) + T.len) % T.len; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.L[m] <= s) lo = m; else hi = m; } const a = T.P[lo], b = T.P[(lo + 1) % n], k = (s - T.L[lo]) / Math.max(1e-6, T.L[lo + 1] - T.L[lo]); const p = a.clone().lerp(b, k), t = b.clone().sub(a).normalize(), up = T.U[lo].clone().lerp(T.U[(lo + 1) % n], k).normalize(); return { p, t, up, f: T.F[lo], i: lo }; }
function coasterModel(it, g0) {
  const g = new THREE.Group(), T = trackPath(it, false), n = T.P.length, side = [], spine = [];
  const lat = i => { const t = T.P[(i + 1) % n].clone().sub(T.P[(i - 1 + n) % n]).normalize(); return new THREE.Vector3().crossVectors(t, T.U[i]).normalize(); };
  const rL = [], rR = []; for (let i = 0; i < n; i++) { const l = lat(i); rL.push(T.P[i].clone().addScaledVector(l, 1.1)); rR.push(T.P[i].clone().addScaledVector(l, -1.1)); spine.push(T.P[i].clone().addScaledVector(T.U[i], -.9)); }
  const rm = pkMat('rail', { color: it.col || '#e0302a', metalness: .5, roughness: .35 }), sm2 = pkMat('spine', { color: '#f2c230', metalness: .4 });
  [rL, rR].forEach(a => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true), n * 3, .32, 5, true), rm)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine, true), n * 3, .5, 5, true), sm2));
  const sup = []; for (let i = 0; i < n; i += 3) if (T.F[i] !== 'O' && T.P[i].y > 2.5) sup.push(i);
  const sp = new THREE.InstancedMesh(geo('sup', () => new THREE.CylinderGeometry(.35, .45, 1, 5).translate(0, .5, 0)), pkMat('supp', { color: '#e9e4d8', metalness: .3 }), Math.max(1, sup.length)); sup.forEach((i, k) => { _cm.makeScale(1, T.P[i].y - 1, 1).setPosition(T.P[i].x, 0, T.P[i].z); sp.setMatrixAt(k, _cm); }); g.add(sp);
  // estação com plataforma e telhado
  const st = PQ.stationCells(it), [dx, dz] = pkDV(it.r), [lx, lz] = pkDV((it.r + 3) % 4), mx = (st[1][0] + .5) * PCS, mz = (st[1][1] + .5) * PCS;
  const plat = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(dx) * 48 + Math.abs(lx) * 7 + 1, 1.3, Math.abs(dz) * 48 + Math.abs(lz) * 7 + 1), pkMat('plat', { color: '#c9c4b6' })); plat.position.set(mx + lx * 5, .65, mz + lz * 5); g.add(plat);
  const rf = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(dx) * 50 + Math.abs(lx) * 14, .6, Math.abs(dz) * 50 + Math.abs(lz) * 14), std({ map: pkStripe('#2b8fd1') })); rf.position.set(mx + lx * 3, 9, mz + lz * 3); g.add(rf);
  [-20, 20].forEach(k => box(g, .5, 9, .5, '#5a5f66', mx + dx * k + lx * 8, 0, mz + dz * k + lz * 8, { shadow: false }));
  // trem: 3 carros com 4 passageiros cada (mãos para cima)
  const cars = []; for (let k = 0; k < 3; k++) { const c = new THREE.Group(); const b = new THREE.Mesh(geo('cstC', () => new THREE.BoxGeometry(3.4, 1.5, 5).translate(0, .4, 0)), pkMat('cst' + k, { color: ['#2b5fb8', '#f2c230', '#2f9a4c'][k], metalness: .3, roughness: .3 })); c.add(b); if (!k) { const nose = new THREE.Mesh(geo('cstN', () => new THREE.ConeGeometry(1.6, 2.4, 6).rotateX(Math.PI / 2)), pkMat('cst0')); nose.position.set(0, .4, 3.4); c.add(nose); }
    const rs = []; [[-.8, -1.2], [.8, -1.2], [-.8, 1.1], [.8, 1.1]].forEach(([x, z], j) => rs.push(riderDummy(c, x, .6, z, SHIRTS[(k * 4 + j) % 9], true))); rs.forEach(r => r.forEach(m => { m.visible = false; m.scale.setScalar(.75); })); c.userData.rs = rs; g.add(c); cars.push(c); }
  const stS = T.L[Math.min(n - 1, 12)];   // ponto de parada na estação
  const o = { g, T, cars, s: stS, v: 0, E: 0, dwell: 3, lap: 0, load: 0, gap: 5.6 };
  const place = () => cars.forEach((c, k) => { const q = pathAt(T, o.s - k * o.gap); const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(q.up, q.t).normalize(), q.up, q.t); c.position.copy(q.p).addScaledVector(q.up, .9); c.quaternion.setFromRotationMatrix(m); });
  o.step = (dt, run) => {
    const q = pathAt(T, o.s), y = q.p.y, gV = 22;
    if (o.dwell > 0) { o.dwell -= dt; o.v = 0; if (o.dwell <= 0) { o.v = 6; o.E = o.v * o.v / 2 + gV * y; o.lap++; } place(); return; }
    if (q.f === 'U') { o.v += (7 - o.v) * Math.min(1, dt * 3); o.E = o.v * o.v / 2 + gV * y; }
    else if (q.f === 'E') { const ahead = ((stS - o.s) % T.len + T.len) % T.len; if (ahead < 30 && o.s0 > 20) { o.v = Math.max(1.5, Math.min(o.v, ahead * .7)); if (ahead < 1) { o.s = stS; o.dwell = 4; o.s0 = 0; place(); return; } } else { o.v += (8 - o.v) * Math.min(1, dt * 2); } o.E = o.v * o.v / 2 + gV * y; }
    else { o.E -= (.012 * o.v * o.v + .4) * dt; o.v = Math.sqrt(Math.max(9, 2 * (o.E - gV * y))); }
    o.s = (o.s + o.v * dt) % T.len; o.s0 = (o.s0 || 0) + o.v * dt; place();
  };
  o.riders = nn => cars.forEach((c, k) => c.userData.rs.forEach((r, j) => r.forEach(m => m.visible = k * 4 + j < nn && !(o.meRide && k === 0))));
  o.atStation = () => o.dwell > 0;
  place(); return o;
}
function kartModel(it) {
  const g = new THREE.Group(), T = trackPath(it, true), n = T.P.length;
  const m = std({ map: asphaltTex(), roughness: .8 }); ribbon(g, T.P.map(p => [p.x, p.z]).concat([[T.P[0].x, T.P[0].z]]), 11, m, .22);
  const tires = new THREE.InstancedMesh(geo('tire', () => new THREE.CylinderGeometry(.8, .8, .9, 8)), pkMat('tireW', { color: '#ffffff' }), n * 2); let k = 0;
  for (let i = 0; i < n; i++) { const t = T.P[(i + 1) % n].clone().sub(T.P[(i - 1 + n) % n]).normalize(), l = new THREE.Vector3(-t.z, 0, t.x); [6.4, -6.4].forEach(o => { const p = T.P[i].clone().addScaledVector(l, o); _cm.makeTranslation(p.x, .45, p.z); tires.setMatrixAt(k, _cm); tires.setColorAt(k, _cc.set(i % 2 ? '#e0302a' : '#f4f1ea')); k++; }); }
  g.add(tires);
  const st = PQ.stationCells(it), [dx, dz] = pkDV(it.r); const fl = new THREE.Mesh(new THREE.PlaneGeometry(11, 3), std({ map: canvasTex(64, 16, (c, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 4, j * 4, 4, 4); } }) })); fl.rotation.x = -Math.PI / 2; fl.rotation.z = Math.atan2(dx, dz); fl.position.set((st[1][0] + .5) * PCS, .3, (st[1][1] + .5) * PCS); g.add(fl);
  const karts = []; for (let i = 0; i < 4; i++) { const kk = kartMesh(SEATC[i]); g.add(kk); karts.push({ o: kk, s: T.L[Math.min(n - 1, 10)] - i * 6, v: 0, vt: 17 + i * 2.2, off: (i % 2 ? 2 : -2) }); }
  const o = { g, T, karts };
  o.step = (dt, run, me) => { karts.forEach(q => { const vt = run || me ? q.vt : 0; q.v += (vt - q.v) * Math.min(1, dt); q.s += q.v * dt; const a = pathAt(T, q.s), l = new THREE.Vector3(-a.t.z, 0, a.t.x); q.o.position.copy(a.p).addScaledVector(l, q.off + Math.sin(q.s * .05) * 1.2); q.o.position.y = .3; q.o.rotation.y = Math.atan2(a.t.x, a.t.z); q.x = q.o.position.x; q.z = q.o.position.z; }); };
  o.riders = () => { };
  return o;
}
function kartMesh(col) { const k = new THREE.Group(); box(k, 2.6, .5, 4, col, 0, .3, 0); box(k, 2.9, .5, .6, '#1b1b1f', 0, .4, 2.1, { shadow: false }); [[-1.4, 1.4], [1.4, 1.4], [-1.4, -1.4], [1.4, -1.4]].forEach(([x, z]) => { const w = new THREE.Mesh(geo('kW', () => new THREE.CylinderGeometry(.55, .55, .5, 10).rotateZ(Math.PI / 2)), pkMat('rubber')); w.position.set(x, .55, z); k.add(w); }); riderDummy(k, 0, .7, -.5, '#3b4a66', false); return k; }
/* ---- montagem do parque ---- */
function parkBuildAll(root, D) {
  G.pks = []; G.pkLights = []; if (!G.L || !G.L.B) return; const SITES = PQ.sites(G.L), parks = D.parks || {}; G.pkLeft = Object.values(parks).filter(P => P && P.items).length;
  SITES.forEach(s => { try { const P = parks[s.id]; if (P && P.items) parkBuild(root, s, P); else parkLand(root, s, P); } catch (e) { console.warn('parque', s.id, e); } });
}
function pkW(s, lx, lz) { const f = s.f, r = [f[1], -f[0]]; return [s.ax + r[0] * lx + f[0] * lz, s.az + r[1] * lx + f[1] * lz]; }
function parkLand(root, s, P) {
  const [x, z] = pkW(s, 8, 30), name = s.id === 'main' ? 'Terreno do parque da cidade' : 'Terreno de parque · ' + G.D.reg.cities[s.ci].n;
  const g = new THREE.Group(); g.position.set(s.ax, 0, s.az); g.rotation.y = PQ.rotY(s); root.add(g);
  box(g, 1, 7, 1, '#8a6a44', 0, 0, 30, { shadow: false }); const b = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), std({ map: padTex(P && P.req ? '🏛️ EM OBRA' : '🎡 PARQUE', '#e87bb0'), side: THREE.DoubleSide })); b.position.set(0, 9, 30); g.add(b);
  if (P && P.req) { const sc = new THREE.Group(); sc.position.set(0, 0, 90); g.add(sc); scaffold(sc, 30, 14, {}); }
  const [px, pz] = pkW(s, 8, 8); const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🎡 PARQUE', '#e87bb0') })); m.rotation.x = -Math.PI / 2; m.position.set(px, .37, pz); root.add(m);
  G.pads.push({ x: px, z: pz, r: 13, kind: 'pkland', site: s.id, name, emoji: '🎡' });
  // área reservada e cercada para o parque (o terreno já é plano)
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(300, 270), std({ color: '#b9a47a', roughness: 1 })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, .3, 175); lot.receiveShadow = true; g.add(lot);
  const fz2 = (lx, lz, w, d) => box(g, w, 1.6, d, '#f2f2ee', lx, .4, lz, { shadow: false });
  fz2(0, 310, 300, .4); fz2(-150, 175, .4, 270); fz2(150, 175, .4, 270); fz2(-85, 40, 130, .4); fz2(85, 40, 130, .4);
  for (let k = -3; k <= 3; k++) { const b2 = box(g, 1, 3.2, 1, '#e87bb0', k * 45, 0, 40, { shadow: false }); }
  label(root, ...pkW(s, 0, 175).flatMap((v, i) => i ? [v] : [v, 14]), '🎡', name.replace('Terreno de parque · ', 'Área do parque · '), P && P.req ? 'a prefeitura está construindo' : 'reservada: monte seu parque aqui', 1);
}
function parkBuild(root, s, P) {
  const N = PQ.gridN(P.size), g = new THREE.Group(); g.position.set(s.ax, 0, s.az); g.rotation.y = PQ.rotY(s); root.add(g); g.updateMatrixWorld(true);
  const M = PQ.occ(P), R = PQ.walkable(P, M), pk = { s, P, g, rides: [], ag: [], M, R, N };
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(N * PCS, N * PCS), pkMat('pkGrass' + SEASON, { color: ['#7fbf4a', '#a8a654', '#9aa982', '#86c454'][SEASON] })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, .12, N * PCS / 2); gr.receiveShadow = true; g.add(gr);
  // cerca com o portão
  const fm = pkMat('fence', { color: '#fbf3df' }), hw = N * PCS / 2, L = N * PCS;
  [[0, L, L, .6], [-hw, L / 2, .6, L], [hw, L / 2, .6, L], [(-hw - 3.5) / 2, 0, hw - 3.5, .6], [(hw + 19.5) / 2, 0, hw - 19.5, .6]].forEach(([x, z, w, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), fm); b.position.set(x, 1.2, z); g.add(b); const [wx, wz] = pkW(s, x, z), f = s.f; const W2 = f[0] ? d : w, D2 = f[0] ? w : d; solid(wx, wz, W2, D2); });
  [-2, 18].forEach(x => { box(g, 3, 16, 3, '#e87bb0', x, 0, 0); const [wx, wz] = pkW(s, x, 0); solid(wx, wz, 3, 3); }); box(g, 24, 3, 3, '#e87bb0', 8, 16, 0);
  label(g, 8, 27, 0, '🎡', P.name || 'Parque', `nota ${P.rating || 0} · ${P.vis || 0} visitantes ontem`, 1);
  // chão: caminhos e filas
  const tiles = { caminho: [], fila: [] }; M.forEach((o, k) => { if (o.t === 'caminho' || o.t === 'fila') tiles[o.t].push(k.split(',').map(Number)); }); tiles.caminho.push([0, 0]);
  Object.entries(tiles).forEach(([t, arr]) => { if (!arr.length) return; const im = new THREE.InstancedMesh(geo('pkTile', () => new THREE.PlaneGeometry(PCS, PCS).rotateX(-Math.PI / 2)), pkMat('tile' + t, { color: t === 'fila' ? '#b9a3d9' : '#e0cfa6' }), arr.length); arr.forEach(([u, v], i) => { _cm.makeTranslation((u + .5) * PCS, .2, (v + .5) * PCS); im.setMatrixAt(i, _cm); }); im.receiveShadow = true; g.add(im); });
  // grades do organizador de filas (nos lados que não continuam a fila)
  const rails = []; tiles.fila.forEach(([u, v]) => PQ.DV.forEach(([du, dv]) => { const o = M.get(PQ.key(u + du, v + dv)); if (o && (o.t === 'fila' || o.t === 'entrada')) return; if (R.has(PQ.key(u + du, v + dv))) return; rails.push([(u + .5 + du * .5) * PCS, (v + .5 + dv * .5) * PCS, du !== 0]); }));
  tiles.fila.forEach(([u, v]) => rails.push([(u + .5) * PCS, (v + .5) * PCS, 'mid']));
  if (rails.length) { const im = new THREE.InstancedMesh(geo('qRail', () => new THREE.BoxGeometry(PCS, .25, .25)), pkMat('qrail', { color: '#5a5f66', metalness: .5 }), rails.length * 2); let k = 0; rails.forEach(([x, z, vert]) => { const ry = vert === true ? Math.PI / 2 : 0; [1.2, 2.4].forEach(y => { _cm.makeRotationY(vert === 'mid' ? 0 : ry).setPosition(x, y, z); if (vert === 'mid') _cm.scale(new THREE.Vector3(.6, 1, 1)); im.setMatrixAt(k++, _cm); }); }); g.add(im); }
  for (let i = 0; i < N; i += 3) pkLampPost(g, -hw + 2, i * PCS + 6), pkLampPost(g, hw - 2, i * PCS + 6);
  // itens
  P.items.forEach((it, idx) => { const c = PQ.CAT[it.t]; if (!c || c.kind === 'path' || c.kind === 'queue') return; const f = PQ.foot(it); if (!f) return;
    let o = null; const cx = f.cells.reduce((a, q) => a + q[0], 0) / f.cells.length, cz = f.cells.reduce((a, q) => a + q[1], 0) / f.cells.length, lx = (cx + .5) * PCS, lz = (cz + .5) * PCS, [fdx, fdz] = pkDV(it.r || 0);
    if (it.t === 'roda') o = rodaModel(); else if (it.t === 'viking') o = vikingModel(); else if (it.t === 'carrossel') o = carrosselModel(); else if (it.t === 'batebate') o = bateModel(); else if (it.t === 'toboga') o = tobogaModel();
    else if (it.t === 'montanha') o = coasterModel(it); else if (it.t === 'kart') o = kartModel(it); else if (c.kind === 'stall') o = stallModel(it); else o = decoModel(it);
    if (c.kind === 'track') g.add(o.g); else { o.g.position.set(lx, 0, lz); o.g.rotation.y = Math.atan2(fdx, fdz); g.add(o.g); }
    if (c.kind === 'flat' || c.kind === 'stall') { const W2 = (f.W || 1) * PCS - 3, H2 = (f.H || 1) * PCS - 3, [wx, wz] = pkW(s, lx, lz), ff = s.f; solid(wx, wz, ff[0] ? H2 : W2, ff[0] ? W2 : H2); }
    if (it.t === 'arvore') { const [wx, wz] = pkW(s, lx, lz); G.circ.push({ x: wx, z: wz, r: 1.2 }); }
    const st = c.kind === 'flat' || c.kind === 'track' || c.kind === 'stall' ? PQ.status(P, idx, M, R) : 'ok';
    const ride = { it, idx, c, o, st, q: [], ride: [], t: 0, ph: 'idle', lx, lz };
    if (c.kind === 'flat' || c.kind === 'track') {
      // cabines de entrada (verde) e saída (vermelha), placa com o nome e as notas
      [[f.en, '#2f9a4c', 'ENTRADA'], [f.ex, '#d9402b', 'SAÍDA']].forEach(([q, col]) => { const bx = (q[0] + .5) * PCS, bz = (q[1] + .5) * PCS; box(g, 4, 4, 4, '#fbf3df', bx, 0, bz); box(g, 5, .6, 5, col, bx, 4, bz, { shadow: false }); });
      const rt = it.rt || PQ.rate(it); label(g, lx, c.kind === 'track' ? 30 : it.t === 'roda' ? 50 : 26, lz, c.e, c.n, st === 'ok' ? `E ${rt.E} · I ${rt.I} · 💰${it.pr || c.pr}` : '⚠️ ' + st, .9);
      // fila: pontos onde as pessoas ficam (da entrada para fora)
      const chain = [f.en].concat(PQ.queueChain(P, idx, M)); ride.slots = []; chain.forEach((q, j) => { const nx = chain[j + 1], dir = nx ? [nx[0] - q[0], nx[1] - q[1]] : (j ? [q[0] - chain[j - 1][0], q[1] - chain[j - 1][1]] : [0, 0]); for (let k = 0; k < (j ? 5 : 1); k++) { const t = (k + .5) / 5 - .5, side = (k % 2 ? 1 : -1) * 2.6; ride.slots.push([(q[0] + .5 + dir[0] * t) * PCS + dir[1] * side, (q[1] + .5 + dir[1] * t) * PCS - dir[0] * side]); } });
      ride.tip = chain[chain.length - 1]; ride.ex = f.ex; ride.en = f.en;
      const tip = ride.tip, nb = PQ.DV.map(([du, dv]) => [tip[0] + du, tip[1] + dv]).find(q => R.has(PQ.key(...q))) || tip, [px, pz] = pkW(s, ((nb[0] + tip[0]) / 2 + .5) * PCS, ((nb[1] + tip[1]) / 2 + .5) * PCS);
      ride.door = nb; G.pads.push({ x: px, z: pz, r: 6.5, kind: 'pkride', site: s.id, idx, name: c.n, emoji: c.e });
    } else if (c.kind === 'stall') { const nb = PQ.DV.map(([du, dv]) => [it.u + du, it.v + dv]).find(q => R.has(PQ.key(...q))); if (nb) { ride.door = nb; const [px, pz] = pkW(s, ((nb[0] + it.u) / 2 + .5) * PCS, ((nb[1] + it.v) / 2 + .5) * PCS); G.pads.push({ x: px, z: pz, r: 6, kind: 'pkstall', site: s.id, idx, name: c.n, emoji: c.e }); } }
    pk.rides.push(ride); });
  const [gx, gz] = pkW(s, 8, -10); G.pads.push({ x: gx, z: gz, r: 10, kind: 'pkgate', site: s.id, name: P.name || 'Parque', emoji: '🎡' });
  // visitantes
  G.pkLeft = (G.pkLeft || 1) - 1; const room = Math.max(0, CRW.max - CRW.a.length - 70), nv = Math.min(48, 8 + Math.round((P.vis || 20) / 5), Math.floor(room / Math.max(1, G.pkLeft + 1))); for (let i = 0; i < nv; i++) { const a = walker(g, null, { bal: null }); const ag = { a, st: 'novo', wait: Math.random() * 12, path: [], lx: 8, lz: 8 }; a.visible = false; pk.ag.push(ag); }
  G.pks.push(pk);
}
/* ---- visitantes: escolhem um brinquedo, entram na fila, andam e saem pela saída ---- */
function pkRoute(pk, from, to) {
  const Rr = pk.R, k0 = PQ.key(...from), goal = PQ.key(...to), prev = new Map([[k0, null]]), Q = [from];
  while (Q.length) { const c = Q.shift(), k = PQ.key(...c); if (k === goal) { const out = []; let x = k; while (x) { out.unshift(x.split(',').map(Number)); x = prev.get(x); } return out; } for (const [du, dv] of PQ.DV) { const n = [c[0] + du, c[1] + dv], nk = PQ.key(...n); if (prev.has(nk) || !(Rr.has(nk) || nk === goal)) continue; prev.set(nk, k); Q.push(n); } }
  return null;
}
function pkAgentGo(pk, ag, from) {
  const ok = pk.rides.filter(r => r.door && r.st === 'ok'), r = ok[(Math.random() * ok.length) | 0];
  if (!r || Math.random() < .08) { ag.target = null; ag.path = pkRoute(pk, from, [0, 0]) || []; ag.st = 'sai'; return; }
  ag.target = r; ag.path = pkRoute(pk, from, r.door) || []; ag.st = 'vai';
}
function pkToWorld(pk, lx, lz) { return pkW(pk.s, lx, lz); }
function pkStep(dt) {
  if (!G.pks || !G.pks.length) return; const c = G.car;
  for (const pk of G.pks) {
    const [cx, cz] = pkW(pk.s, 0, pk.N * PCS / 2); if (Math.hypot(c.x - cx, c.z - cz) > 700 && !(G.pkRide && G.pkRide.pk === pk)) continue;
    for (const r of pk.rides) {
      const mine = G.pkRide && G.pkRide.r === r;
      if (r.c.kind === 'flat' || r.c.kind === 'track') {
        r.t -= dt;
        if (r.ph === 'idle' && r.q.length && r.st === 'ok') { r.ph = 'load'; r.t = 2.5; }
        else if (r.ph === 'load' && r.t <= 0) { r.ride = r.q.splice(0, r.c.cap); r.ride.forEach(ag => { ag.a.visible = false; ag.st = 'brinca'; }); r.o.riders(r.ride.length); r.ph = 'run'; r.t = Math.min(28, r.c.cyc * .5); }
        else if (r.ph === 'run' && r.t <= 0) { r.o.riders(0); r.ride.forEach((ag, i) => { ag.a.visible = true; ag.lx = (r.ex[0] + .5) * PCS + (i % 3 - 1) * 2; ag.lz = (r.ex[1] + .5) * PCS; ag.a.pose = Math.random() < .5 ? 'cheer' : null; ag.wait = .8; const nb = PQ.DV.map(([du, dv]) => [r.ex[0] + du, r.ex[1] + dv]).find(q => pk.R.has(PQ.key(...q))) || [0, 0]; ag.after = nb; ag.st = 'saiu'; }); r.ride = []; r.ph = 'idle'; }
        r.o.step(dt, r.ph === 'run' || mine, mine);
        // fila andando
        r.q.forEach((ag, i) => { const sl = r.slots[Math.min(i, r.slots.length - 1)]; const dx = sl[0] - ag.lx, dz = sl[1] - ag.lz, d = Math.hypot(dx, dz); if (d > .3) { const st = Math.min(d, 4 * dt); ag.lx += dx / d * st; ag.lz += dz / d * st; ag.ry = Math.atan2(dx, dz); } });
      } else r.o.step(dt, true);
    }
    for (const ag of pk.ag) {
      if (ag.wait > 0) { ag.wait -= dt; if (ag.wait > 0) { if (ag.st !== 'novo') pkPut(pk, ag); continue; } }
      if (ag.st === 'novo') { ag.a.visible = true; ag.lx = 8 + (Math.random() - .5) * 6; ag.lz = 4; ag.a.balC(null); pkAgentGo(pk, ag, [0, 0]); }
      else if (ag.st === 'saiu') { ag.a.pose = null; pkAgentGo(pk, ag, ag.after); }
      else if (ag.st === 'vai' || ag.st === 'sai') {
        const nx = ag.path[0]; if (!nx) { if (ag.st === 'sai') { ag.st = 'novo'; ag.a.visible = false; ag.wait = 3 + Math.random() * 8; continue; }
          const r = ag.target; if (r && r.c.kind === 'stall') { ag.st = 'saiu'; ag.after = r.door; ag.wait = 2.5; ag.a.pose = 'idle'; if (r.it.t === 'baloes' && Math.random() < .8) ag.a.balC(SEATC[(Math.random() * 6) | 0]); continue; }
          if (r && r.q.length < r.slots.length) { r.q.push(ag); ag.st = 'fila'; ag.a.pose = null; } else { ag.st = 'saiu'; ag.after = r ? r.door : [0, 0]; } continue; }
        const tx = (nx[0] + .5) * PCS + (ag.jx || (ag.jx = (Math.random() - .5) * 7)), tz = (nx[1] + .5) * PCS + (ag.jz || (ag.jz = (Math.random() - .5) * 7)), dx = tx - ag.lx, dz = tz - ag.lz, d = Math.hypot(dx, dz);
        if (d < 1) ag.path.shift(); else { const st = Math.min(d, 5.2 * dt); ag.lx += dx / d * st; ag.lz += dz / d * st; ag.ry = Math.atan2(dx, dz); }
      }
      if (ag.st !== 'brinca') pkPut(pk, ag);
    }
  }
  if (G.pkLights && G.frame % 30 === 0) { const on = (G.dk || 1) < .45 ? 1.4 : .25; G.pkLights.forEach(m => m.emissiveIntensity = on); }
}
function pkPut(pk, ag) { const [x, z] = pkW(pk.s, ag.lx, ag.lz); ag.a.position.set(x, .2, z); ag.a.rotation.y = (ag.ry || 0) + PQ.rotY(pk.s); }
/* ---- botões das faixas do parque ---- */
function pkFind(site) { return (G.pks || []).find(p => p.s.id === site); }
function pkBtns(p, pi) {
  let h = ''; const inf = H.parkInfo ? H.parkInfo(p.site) : null;
  if (p.kind === 'pkland') { if (inf && inf.req) h += `<button class="alt" disabled>🏛️ A prefeitura está construindo um parque aqui · pronto no dia ${inf.req}</button>`; else { h += `<button data-a="pk" data-i="${pi}" data-x="edit">🎡 Montar meu parque aqui · 💰${inf ? inf.land : 250}</button>`; if (inf && inf.canReq) h += `<button class="alt" data-a="pk" data-i="${pi}" data-x="req">🏛️ Pedir à prefeitura um parque público</button>`; } }
  else if (p.kind === 'pkgate') { h += `<button class="alt" disabled>🎡 ${p.name} · nota ${inf ? inf.rating : '?'} · ${inf ? inf.owner : ''}</button>`; if (inf && inf.mine) h += `<button data-a="pk" data-i="${pi}" data-x="edit">🛠️ Editar, preços e divulgação</button>`; }
  else if (p.kind === 'pkride') { const pk = pkFind(p.site), r = pk && pk.rides.find(r => r.idx === p.idx); if (r) { const pr = r.it.pr || r.c.pr; h += r.st === 'ok' ? `<button class="job" data-a="pk" data-i="${pi}" data-x="ride">${r.c.e} Andar: ${r.c.n} · 💰${pr}</button><button class="alt" disabled>🚶 Fila: ${r.q.length} pessoa${r.q.length === 1 ? '' : 's'} · ${PQ.word((r.it.rt || PQ.rate(r.it)).I)} intensidade</button>` : `<button class="alt" disabled>⚠️ ${r.st}</button>`; } }
  else if (p.kind === 'pkstall') { const pk = pkFind(p.site), r = pk && pk.rides.find(r => r.idx === p.idx); if (r) { const pr = r.it.pr || r.c.pr; h += r.it.t === 'baloes' ? `<button data-a="pk" data-i="${pi}" data-x="stall">🎈 Comprar um balão · 💰${pr}</button>` : `<button data-a="pk" data-i="${pi}" data-x="stall">${r.c.e} Comprar no(a) ${r.c.n.replace('Barraca de ', '')} · 💰${pr}</button>`; } }
  return h + `<button class="alt" data-a="nao" data-i="${pi}">Agora não</button>`;
}
function pkAct(p, x) {
  const c = G.car;
  if (x === 'edit') { keep.car = { x: c.x, z: c.z, h: c.h }; H.saveCar({ hp: c.hp, fuel: c.fuel }); H.parkEdit(p.site); return; }
  if (x === 'req') { const r = H.parkAct(p.site, 'req'); toast(r.msg || '', 2400); AU.sfx(r.ok ? 'buy' : 'lose'); return; }
  const pk = pkFind(p.site), r = pk && pk.rides.find(r => r.idx === p.idx); if (!r) return;
  if (x === 'stall') { const res = H.parkAct(p.site, 'stall', p.idx); toast(res.msg || '', 1800); AU.sfx(res.ok ? 'coin' : 'lose'); if (res.ok) { const cb = SEATC[(Math.random() * 6) | 0]; if (r.it.t === 'baloes' && !G.car.mode && !keep.balloon) { carBalloon(cb); toast('🎈 Balão amarrado no carro!', 1500); } else AB.MO.compra(r.it.t, r.it.t === 'baloes' ? cb : undefined); } return; }
  if (x === 'ride') { const res = H.parkAct(p.site, 'ride', p.idx); toast(res.msg || '', 1800); if (!res.ok) { AU.sfx('lose'); return; } AU.sfx('join'); pkStartRide(pk, r); }
}
// balão amarrado no carro
function carBalloonOff() { for (const o of [G.car.obj, G.parked && G.parked.obj, G.own && G.own.obj]) if (o && o.userData.bal) { o.remove(o.userData.bal); o.userData.bal = null; } keep.balloon = null; }
function carBalloon(col) { const o = G.car.obj; if (o.userData.bal) o.remove(o.userData.bal); const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), std({ color: col, roughness: .3 })); b.scale.y = 1.2; b.position.y = 8; g.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(.06, 6.5, .06), std({ color: '#eee' })); s.position.y = 4.4; g.add(s); g.position.set(-1.6, .8, 0); o.add(g); o.userData.bal = g; keep.balloon = col; G.anim.push(t => { g.rotation.z = Math.sin(t * 1.4) * .12; g.rotation.x = Math.sin(t * 1.1) * .1; }); }
/* ---- andar nos brinquedos (a câmera vai para o assento) ---- */
function pkStartRide(pk, r) {
  const R0 = { pk, r, t: 0, kind: r.it.t, dur: { roda: 45, viking: 26, carrossel: 22, toboga: 9, batebate: 45, kart: 999, montanha: 999 }[r.it.t] || 30 };
  if (r.it.t === 'batebate') { const car = r.o.cars[0]; R0.car = car; car.me = true; }
  if (r.it.t === 'kart') { const k = kartMesh('#e0302a'); r.o.g.add(k); const a = pathAt(r.o.T, r.o.T.L[Math.min(r.o.T.P.length - 1, 10)] - 30); R0.k = { o: k, x: a.p.x, z: a.p.z, h: Math.atan2(a.t.x, a.t.z), v: 0, lap: -1, best: 0, lt: 0, prog: 0, last: 0 }; r.o.karts.forEach((q, i) => { q.s = r.o.T.L[Math.min(r.o.T.P.length - 1, 10)] - 30 + (i + 1) * 7; q.lap = 0; }); }
  if (r.it.t === 'montanha') { const o = r.o; o.s = o.T.L[Math.min(o.T.P.length - 1, 12)]; o.dwell = 2.2; o.s0 = 0; R0.wait = false; R0.lap = o.lap; R0.top = 0; o.meRide = true; o.riders(12); }
  if (r.it.t === 'toboga') { R0.s = 0; }
  G.pkRide = R0; G.placeH = null; toast(r.c.e + ' ' + r.c.n + ': segure firme!', 1500);
}
function pkRideEnd(msg) { const R0 = G.pkRide; if (!R0) return; if (R0.car) R0.car.me = false; if (R0.r && R0.r.o) R0.r.o.meRide = false; if (R0.k) R0.r.o.g.remove(R0.k.o); G.pkRide = null; W.cam.up.set(0, 1, 0); G.placeH = null; if (msg) toast(msg, 2600); AU.sfx('coin'); }
function pkRideBtns() { const R0 = G.pkRide; let h = '';
  if (R0.kind === 'kart') h += `<button class="alt" disabled>🏎️ ${R0.k.lap < 0 ? 'Até a largada' : 'Volta ' + Math.min(3, R0.k.lap + 1) + '/3'} · ${R0.k.lt.toFixed(1)} s · ${R0.pos || 1}º lugar</button>`;
  else if (R0.kind === 'batebate') h += `<button class="alt" disabled>🚗 Bate-bate · ${Math.max(0, R0.dur - R0.t).toFixed(0)} s · batidas: ${R0.hits || 0}</button>`;
  else if (R0.kind === 'montanha' && R0.wait) h += `<button class="alt" disabled>🎢 Esperando o trem na estação…</button>`;
  return h + `<button class="red" data-a="pkx">🚪 Sair do brinquedo</button>`; }
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
function pkRideStep(dt) {
  const R0 = G.pkRide; if (!R0) return; R0.t += dt; const r = R0.r, o = r.o, g = R0.pk.g, cam = W.cam, In = G.pkIn || {};
  g.updateMatrixWorld(true); cam.up.set(0, 1, 0);
  const seatCam = S0 => { S0.o.updateWorldMatrix(true, false); _v1.copy(S0.p).applyMatrix4(S0.o.matrixWorld); _v2.copy(S0.look).applyMatrix4(S0.o.matrixWorld); cam.position.copy(_v1); cam.lookAt(_v2); };
  if (R0.kind === 'roda' || R0.kind === 'viking' || R0.kind === 'carrossel') { seatCam(o.seat()); if (R0.t > R0.dur) pkRideEnd(`${r.c.e} Que passeio! Volte sempre ao ${R0.pk.P.name || 'parque'}.`); }
  else if (R0.kind === 'toboga') { R0.s = Math.min(1, R0.s + dt / R0.dur * (0.4 + R0.s * 1.4)); const p = o.curve.getPointAt(R0.s), q = o.curve.getPointAt(Math.min(1, R0.s + .03)); _v1.set(p.x, p.y + 1.0, p.z).applyMatrix4(o.g.matrixWorld); _v2.set(q.x, q.y + .7, q.z).applyMatrix4(o.g.matrixWorld); cam.position.copy(_v1); cam.lookAt(_v2); if (R0.s >= 1) { emit(_v1.x, 2, _v1.z, 30, '#bfe8ff', 0, 9, 0, 9, 1); G.shake = 1; pkRideEnd('💦 Splash! Você desceu o tobogã.'); } }
  else if (R0.kind === 'montanha') {
    if (R0.wait) { const st = pathAt(o.T, o.s); _v1.copy(st.p).addScaledVector(new THREE.Vector3().crossVectors(st.t, st.up), 8).add(new THREE.Vector3(0, 5, 0)).applyMatrix4(o.g.matrixWorld); _v2.copy(st.p).applyMatrix4(o.g.matrixWorld); cam.position.lerp(_v1, Math.min(1, dt * 3)); cam.lookAt(_v2); if (o.atStation() && o.dwell < 3.2) { R0.wait = false; R0.lap = o.lap; R0.top = 0; } }
    else { const q = pathAt(o.T, o.s - .8); const up = q.up.clone().transformDirection(o.g.matrixWorld); _v1.copy(q.p).addScaledVector(q.up, 3.4).applyMatrix4(o.g.matrixWorld); const a = pathAt(o.T, o.s + 12); _v2.copy(a.p).addScaledVector(a.up, 1.6).applyMatrix4(o.g.matrixWorld); cam.position.copy(_v1); cam.up.copy(up); cam.lookAt(_v2); R0.top = Math.max(R0.top, o.v);
      if (o.v > 26 && Math.random() < dt * 2) G.shake = Math.max(G.shake, .3); if (o.lap > R0.lap && o.atStation()) pkRideEnd(`🎢 Que viagem! Velocidade máxima: ${Math.round(R0.top * 1.8)} km/h.`); }
  }
  else if (R0.kind === 'batebate') { const c = R0.car, A = o.A; c.v += ((In.gas ? 13 : In.brk ? -6 : 0) - c.v) * Math.min(1, dt * 2); c.h += (In.steer || 0) * dt * 2.4 * Math.sign(c.v || 1); c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt;
    o.cars.forEach(d => { if (d === c) return; const dd = Math.hypot(d.x - c.x, d.z - c.z); if (dd < 4.8 && (R0.cd || 0) <= 0) { R0.hits = (R0.hits || 0) + 1; R0.cd = .5; G.shake = .6; AU.sfx('tap'); d.h = Math.atan2(d.z - c.z, d.x - c.x); d.v = 12; c.v *= -.4; } }); R0.cd = (R0.cd || 0) - dt;
    if (Math.abs(c.x) > A - 3 || Math.abs(c.z) > A - 3) { c.v *= -.5; G.shake = .3; } c.x = clamp(c.x, -A + 3, A - 3); c.z = clamp(c.z, -A + 3, A - 3);
    o.g.updateWorldMatrix(true, false); _v1.set(c.x - Math.cos(c.h) * 13, 8.5, c.z - Math.sin(c.h) * 13).applyMatrix4(o.g.matrixWorld); _v2.set(c.x + Math.cos(c.h) * 8, 1.5, c.z + Math.sin(c.h) * 8).applyMatrix4(o.g.matrixWorld); cam.position.lerp(_v1, Math.min(1, dt * 6)); cam.lookAt(_v2);
    if (R0.t > R0.dur) pkRideEnd(`🚗 Fim do bate-bate! Você deu ${R0.hits || 0} batidas.`); }
  else if (R0.kind === 'kart') { const k = R0.k, T = o.T; let best = 1e9, bi = 0; for (let i = 0; i < T.P.length; i += 1) { const d = (T.P[i].x - k.x) ** 2 + (T.P[i].z - k.z) ** 2; if (d < best) { best = d; bi = i; } }
    const off = Math.sqrt(best) > 6.5, vmax = off ? 9 : 27; k.v += ((In.gas ? vmax : In.brk ? -5 : 0) - k.v) * Math.min(1, dt * (In.gas ? 1.2 : 2)); k.h += (In.steer || 0) * dt * 2.3 * Math.min(1, Math.abs(k.v) / 6) * Math.sign(k.v || 1);
    k.x += Math.sin(k.h) * k.v * dt; k.z += Math.cos(k.h) * k.v * dt; k.o.position.set(k.x, .3, k.z); k.o.rotation.y = k.h; k.lt += dt;
    const prog = T.L[bi] / T.len; if (k.last > .8 && prog < .2) { k.lap++; if (k.lap === 0) toast('🚦 Valendo! 3 voltas.', 1200); else { if (!k.best || k.lt < k.best) k.best = k.lt; toast(`🏁 Volta ${k.lap}: ${k.lt.toFixed(1)} s`, 1400); } k.lt = 0; AU.sfx('coin'); } k.last = prog;
    o.karts.forEach(q => { if (Math.hypot(q.x - k.x, q.z - k.z) < 3.6) { k.v *= .6; G.shake = .4; } }); const me = k.lap + prog; R0.pos = 1 + o.karts.filter(q => (q.s / T.len) > me + (o.karts[0].lap || 0) * 0).length;
    _v1.set(k.x - Math.sin(k.h) * 9, 4.2, k.z - Math.cos(k.h) * 9).applyMatrix4(o.g.matrixWorld); _v2.set(k.x + Math.sin(k.h) * 8, 1.4, k.z + Math.cos(k.h) * 8).applyMatrix4(o.g.matrixWorld); cam.position.lerp(_v1, Math.min(1, dt * 7)); cam.lookAt(_v2);
    if (k.lap >= 3) pkRideEnd(`🏁 Corrida de kart encerrada! Melhor volta: ${k.best.toFixed(1)} s.`); }
  cam.fov += (68 - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();
  if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 2.2); cam.position.x += (Math.random() - .5) * G.shake; cam.position.y += (Math.random() - .5) * G.shake; }
}

/* ================= 🎣 PESCA E MAR ABERTO, 🧺 FEIRA PERMANENTE E 🚶 ANDAR A PÉ ================= */
const OCEAN = { x0: -1700, x1: 2200, z0: -3600, z1: -452 };
const inOcean = (x, z) => z < OCEAN.z1 && z > OCEAN.z0 && x > OCEAN.x0 && x < OCEAN.x1;
const ZNAME = { rio: '🏞️ Rio', lago: '🏝️ Lago', costa: '🏖️ Costa', mar: '🌊 Mar', alto: '🚢 Alto-mar', fundo: '🌑 Mar profundo' };
function fishZone(x, z) {
  const L = G.L; if (!L) return null;
  if (inOcean(x, z)) { const d = OCEAN.z1 - z; return d < 260 ? 'costa' : d < 760 ? 'mar' : d < 1500 ? 'alto' : 'fundo'; }
  if (z >= L.rz0 - 6 && z <= L.rEnd + 6) { const i = clamp(Math.round((z - L.rz0) / 20), 0, L.river.length - 1); if (Math.abs(L.river[i][0] - x) < 15) return 'rio'; }
  if (Math.hypot(x - L.lake.x, z - L.lake.z) < L.lake.r - 3) return 'lago';
  if (inWater(x, z)) return 'costa';
  return null;
}
function boatAllowed(x, z) { if (G.ride !== 'pesca' && G.ride !== 'barco') return true; const zn = fishZone(x, z), ok = G.ride === 'barco' ? ['rio', 'lago', 'costa'] : (G.fishI ? G.fishI.zones : ['rio', 'lago', 'costa']); return !zn || ok.includes(zn); }
function oceanTex() { return canvasTex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b2c52'); g.addColorStop(.45, '#155a8f'); g.addColorStop(.82, '#2f8fcf'); g.addColorStop(1, '#6cc4ea'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); }
function fishBoatModel(k) {
  const g = new THREE.Group(), s = { canoa: .55, bote: .8, traineira: 1.25, oceanico: 1.75 }[k] || .8;
  if (k === 'canoa') { const h = new THREE.Mesh(new THREE.CylinderGeometry(1.3, .9, 9, 10, 1, true, 0, Math.PI), mat('canoa', { color: '#8a5a2e', side: THREE.DoubleSide })); h.rotation.z = Math.PI / 2; h.rotation.x = Math.PI; h.position.y = 1.2; g.add(h); const p = person(g, G.D.me.col || '#d9402b'); p.position.set(-1, .3, 0); p.rotation.y = Math.PI / 2; g.userData.wheels = []; return g; }
  const b = boatModel(k === 'oceanico' ? '#c8202a' : k === 'traineira' ? '#2b5fb8' : '#f4f4f4'); b.scale.setScalar(s); g.add(b);
  if (k !== 'bote') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.2 * s, .2 * s, 8 * s, 6), mat('lamp')); m.position.set(-2 * s, 6 * s, 0); g.add(m); const arm = new THREE.Mesh(new THREE.BoxGeometry(6 * s, .2 * s, .2 * s), mat('lamp')); arm.position.set(-4 * s, 9 * s, 0); arm.rotation.z = -.4; g.add(arm); const net = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 3 * s, 8, 1, true), std({ color: '#f2c230', wireframe: true })); net.position.set(-6.5 * s, 7 * s, 0); g.add(net); }
  if (k === 'oceanico') { const br = new THREE.Mesh(new THREE.BoxGeometry(4 * s, 3 * s, 3.4 * s), mat('cab')); br.position.set(-1 * s, 5.4 * s, 0); g.add(br); }
  g.userData.wheels = []; return g;
}
function pesca(root, D) {
  const W0 = D.CN * T, xr = D.roadX[1] * T + T / 2; G.fxr = xr; OCEAN.x1 = W0 + 1700;
  // mar aberto ao norte: da praia (claro) até o mar profundo (escuro)
  const ow = OCEAN.x1 - OCEAN.x0, oh = OCEAN.z1 - OCEAN.z0, oc = new THREE.Mesh(new THREE.PlaneGeometry(ow, oh), std({ map: oceanTex(), roughness: .12, metalness: .25, transparent: true, opacity: .95 })); oc.rotation.x = -Math.PI / 2; oc.position.set((OCEAN.x0 + OCEAN.x1) / 2, .11, (OCEAN.z0 + OCEAN.z1) / 2); root.add(oc); G.ocean = oc;
  G.oceano = oc; oc.userData.noMerge = 1;
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(ow, 26), mat('sand', { color: '#e8d6a6' })); sand.rotation.x = -Math.PI / 2; sand.position.set((OCEAN.x0 + OCEAN.x1) / 2, .05, OCEAN.z1 + 12); root.add(sand);
  G.water.push({ x0: OCEAN.x0, x1: OCEAN.x1, z0: OCEAN.z0, z1: OCEAN.z1 + 1 });
  // boias que marcam até onde cada barco vai
  [[260, '🌊 Começa o mar', 'bote de pesca ou maior'], [760, '🚢 Alto-mar', 'traineira ou maior'], [1500, '🌑 Mar profundo', 'só o pesqueiro oceânico']].forEach(([d, n, sub]) => { for (let x = OCEAN.x0 + 200; x < OCEAN.x1; x += 260) { const b = new THREE.Mesh(geo('buoyZ', () => new THREE.CylinderGeometry(1.2, 1.6, 3, 8)), mat('buoyZ', { color: '#f2c230' })); b.position.set(x, 1, OCEAN.z1 - d); root.add(b); } label(root, xr + 130, 16, OCEAN.z1 - d, '⚠️', n, sub, 1.2); });
  // avenida da praia: sai da cidade para o norte
  const asp = mat('regAsp', { color: '#6d7076', roughness: .85 }); ribbon(root, [[xr, 0], [xr, OCEAN.z1 + 14]], T, asp, .19); G.roadsAx.push({ v: true, c: xr, a: OCEAN.z1 + 14, b: 10 });
  sign(root, xr + T / 2 + 6, -30, '🎣 Praia e Feira ↑', '#2b8fd1');
  for (let z = -60; z > OCEAN.z1 + 20; z -= 70) [-1, 1].forEach(s => lamp(root, xr + s * (T / 2 + 4), z, s > 0 ? Math.PI : 0));
  // 🧺 Feira Permanente: mercado coberto com bancas
  const fx = xr - 80, fz = -170; G.feira = { x: fx, z: fz };
  box(root, 80, .5, 36, '#d8c7a0', fx, 0, fz, { shadow: false });
  for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { const x = fx - 37 + i * 14.8, z = fz + s * 16; box(root, 1.2, 9, 1.2, '#7a4e2a', x, 0, z, { shadow: false }); G.circ.push({ x, z, r: 1 }); });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(84, .6, 40), std({ map: pkStripe('#e0302a', '#f2c230') })); roof.position.set(fx, 9.6, fz); roof.castShadow = true; root.add(roof); gable(root, 84, 4, 40, '#c8202a', fx, 9.9, fz, Math.PI / 2);
  const COLS = ['#f2c230', '#2f9a4c', '#e8781e', '#4fa3d8', '#e0302a', '#8a5bb0', '#f4f1ea', '#ff6ec7'], info = H.feiraInfo ? H.feiraInfo() : { b: [] };
  for (let i = 0; i < 8; i++) { const x = fx - 30 + (i % 4) * 20, z = fz + (i < 4 ? -8 : 8), bi = info.b[i] || {}; box(root, 10, 2.6, 4, '#8a6a44', x, 0, z); solid(x, z, 10, 4); const aw = new THREE.Mesh(new THREE.BoxGeometry(11, .3, 5), std({ map: pkStripe(COLS[i]) })); aw.position.set(x, 6, z); root.add(aw); [-4.8, 4.8].forEach(a => box(root, .3, 6, .3, '#5a5f66', x + a, 0, z + (i < 4 ? 2 : -2), { shadow: false }));
    const goods = new THREE.InstancedMesh(geo('good', () => new THREE.SphereGeometry(.55, 6, 5)), std({ color: '#ffffff' }), 12); for (let k = 0; k < 12; k++) { _cm.makeTranslation(x - 3.6 + (k % 6) * 1.45, 3, z - .8 + ((k / 6) | 0) * 1.4); goods.setMatrixAt(k, _cm); goods.setColorAt(k, _cc.set(bi.mine ? ['#4fa3d8', '#2f9a4c', '#c9d8e8'][k % 3] : COLS[(i + k) % 8])); } root.add(goods);
    label(root, x, 9, z, bi.mine ? '⭐' : '🧺', bi.mine ? 'Sua banca' : (bi.n || 'Banca'), bi.it || '', .38); }
  label(root, fx, 20, fz, '🧺', 'Feira Permanente', `${info.vis || 0} fregueses por dia · aberta todo dia`, 1.3);
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(10, 26), std({ map: padTex('🧺 FEIRA', '#f2c230') })); pm.rotation.x = -Math.PI / 2; pm.rotation.z = Math.PI / 2; pm.position.set(xr - T / 2 + 5, .36, fz); root.add(pm);
  G.pads.push({ x: xr - T / 2 + 5, z: fz, r: 12, kind: 'feiraP', name: 'Feira Permanente', emoji: '🧺' });
  G.feiraAg = []; for (let i = 0; i < 18; i++) { const a = walker(root, null, { bal: Math.random() < .1 ? COLS[i % 8] : null }); const p = { a, x: fx + (Math.random() - .5) * 70, z: fz + (Math.random() - .5) * 8, tx: 0, tz: 0, w: Math.random() * 4 }; a.position.set(p.x, .5, p.z); G.feiraAg.push(p); }
  // 🐟 colônia de pescadores: Mercado do Peixe, píer, farol e barcos
  const mx = xr + 80, mz = OCEAN.z1 + 60; box(root, 36, 11, 22, '#f4f1ea', mx, 0, mz); box(root, 36.4, 2, 22.4, '#2b8fd1', mx, 9, mz, { shadow: false }); gable(root, 36, 5, 22, '#2b5fb8', mx, 11, mz); solid(mx, mz, 36, 22);
  label(root, mx, 24, mz, '🐟', 'Mercado do Peixe', 'barcos, redes, vara, venda e encomendas', 1.1);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(10, 26), std({ map: padTex('🐟 PEIXE', '#29d3ff') })); fm.rotation.x = -Math.PI / 2; fm.rotation.z = -Math.PI / 2; fm.position.set(xr + T / 2 - 5, .36, mz); root.add(fm);
  G.pads.push({ x: xr + T / 2 - 5, z: mz, r: 12, kind: 'fishmk', name: 'Mercado do Peixe', emoji: '🐟' });
  const px = xr + 150, pier = box(root, 8, 1, 120, '#8a6a44', px, .2, OCEAN.z1 - 50); pier.castShadow = false; for (let z = OCEAN.z1 + 6; z > OCEAN.z1 - 110; z -= 12) [-4, 4].forEach(s => box(root, .6, 3, .6, '#6b4325', px + s, -1, z, { shadow: false }));
  G.fdock = { x: px, z: OCEAN.z1 + 8, wx: px, wz: OCEAN.z1 - 130 };
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(10, 26), std({ map: padTex('⚓ DOCA', '#29d3ff') })); dm.rotation.x = -Math.PI / 2; dm.position.set(px, .36, OCEAN.z1 + 14); dm.rotation.z = Math.PI / 2; root.add(dm);
  G.pads.push({ x: px, z: OCEAN.z1 + 14, r: 11, kind: 'fishdock', name: 'Doca dos pescadores', emoji: '⚓' });
  ['canoa', 'bote', 'traineira'].forEach((k, i) => { const b = fishBoatModel(k); b.position.set(px + (i % 2 ? 14 : -14), .3, OCEAN.z1 - 30 - i * 26); b.rotation.y = Math.PI / 2; root.add(b); G.anim.push(t => { b.position.y = .3 + Math.sin(t * 1.5 + i) * .2; }); });
  for (let i = 0; i < 4; i++) { box(root, 6, 2, 4, '#4fa3d8', mx - 26 + i * 4, 0, mz + 18, { shadow: false }); }
  // farol
  const fxl = xr + 300, fzl = OCEAN.z1 + 10; G.circ.push({ x: fxl, z: fzl, r: 3.8 }); for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(3.4 - i * .25, 3.6 - i * .25, 5, 14), mat('farol' + (i % 2), { color: i % 2 ? '#f4f1ea' : '#d9302a' })); r.position.set(fxl, 2.5 + i * 5, fzl); r.castShadow = true; root.add(r); } G.circ.push({ x: fxl, z: fzl, r: 3.8 });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(6, 60, 12, 1, true), std({ color: '#fff3b0', emissive: '#fff3b0', emissiveIntensity: 1, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false })); beam.geometry.translate(0, -30, 0); beam.rotation.z = Math.PI / 2; const bg = new THREE.Group(); bg.position.set(fxl, 32, fzl); bg.add(beam); root.add(bg); G.anim.push(t => { bg.rotation.y = t * .8; beam.visible = (G.dk || 1) < .55; });
  label(root, fxl, 42, fzl, '🗼', 'Farol da Praia', '', .8);
  // pesqueiros navegando ao longe
  G.fBoats = []; for (let i = 0; i < 5; i++) { const b = fishBoatModel(['traineira', 'oceanico', 'bote', 'traineira', 'oceanico'][i]); root.add(b); G.fBoats.push({ o: b, cx: xr + (i - 2) * 500, cz: OCEAN.z1 - 400 - i * 330, r: 160 + i * 40, a: i, w: (.05 + i * .01) * (i % 2 ? 1 : -1) }); }
  // redes do jogador (boias laranja)
  G.netG = new THREE.Group(); root.add(G.netG); G.fishI = H.fishInfo ? H.fishInfo() : null; netBuoys();
}
function netBuoys() { const g = G.netG; if (!g) return; while (g.children.length) g.remove(g.children[0]); (G.fishI ? G.fishI.set : []).forEach((n, i) => { const b = new THREE.Group(); const s = new THREE.Mesh(geo('nb', () => new THREE.SphereGeometry(1.2, 10, 8)), mat('nbO', { color: '#ff7a1a', roughness: .4 })); b.add(s); const p = new THREE.Mesh(geo('nbp', () => new THREE.CylinderGeometry(.1, .1, 5, 5)), mat('lamp')); p.position.y = 2.5; b.add(p); const f = new THREE.Mesh(geo('nbf', () => new THREE.PlaneGeometry(1.8, 1.1)), std({ color: '#f2c230', side: THREE.DoubleSide })); f.position.set(.9, 4.4, 0); b.add(f); b.position.set(n.x, .5, n.z0); b.userData.i = i; g.add(b); }); }
function fishRefresh() { if (H.fishInfo) { G.fishI = H.fishInfo(); netBuoys(); } }
/* ---- barco próprio ---- */
function startOwnBoat(pad) {
  const c = G.car; fishRefresh(); const I = G.fishI; if (!I || !I.boat) { toast('Compre um barco no Mercado do Peixe 🐟', 1800); return; }
  if (c.mode === 'foot') footOff(true); if (G.mis) { toast('Termine o trabalho primeiro', 1300); return; }
  const dock = pad.kind === 'fishdock' ? G.fdock : pad.dock; G.rideFrom = { x: c.x, z: c.z, h: c.h };
  G.own = { obj: c.obj, st: c.st, hp: c.hp, broke: c.broke, lost: c.lost }; G.root.remove(c.obj); const o = fishBoatModel(I.boat); G.root.add(o); c.obj = o; c.hp = 100; c.broke = false; c.lost = [];
  G.ride = 'pesca'; c.mode = 'boat'; c.alt = 0; c.st = { maxv: I.spd, acc: .7, turn: .75, grip: 1, drift: 1.4, off: 1, turbo: { mult: 0, dur: 0, rech: 1 } };
  teleport(dock.wx, dock.wz, pad.kind === 'fishdock' ? -Math.PI / 2 : (dock.id === 'res' ? -Math.PI / 2 : Math.PI / 2)); AU.setEngine('l4', .3); AU.sfx('join'); G.placeH = null;
  toast(`${I.be} ${I.bn}: porão de ${I.cap} kg. Vá ${I.zones.includes('mar') ? 'para o mar' : 'pela costa'} e pesque!`, 2600);
}
function fishBtns() {
  if (!G.fishI) G.fishI = H.fishInfo(); const c = G.car, I = G.fishI || {}, zn = fishZone(c.x, c.z); let h = `<button class="alt" disabled>🐟 ${I.kg || 0}/${I.cap || 0} kg · ${zn ? ZNAME[zn] : ''}</button>`;
  if (G.vara) return h + rodBtns();
  const dk = G.L.docks.find(d => Math.hypot(d.wx - c.x, d.wz - c.z) < 46), fd = G.fdock && Math.hypot(G.fdock.wx - c.x, G.fdock.wz - c.z) < 50;
  if (dk) h += `<button data-a="land" data-x="dock:${dk.id}">⚓ Atracar: ${dk.n}${dk.ci != null ? ' de ' + G.D.reg.cities[dk.ci].n : ''}</button>`;
  if (fd) h += `<button data-a="fland">⚓ Atracar na doca dos pescadores</button>`;
  const ni = (I.set || []).findIndex(n => Math.hypot(n.x - c.x, n.z0 - c.z) < 24);
  if (ni >= 0) h += `<button class="job" data-a="netget" data-x="${ni}">🧺 Recolher rede · ${I.set[ni].kg} kg</button>`;
  if (Math.abs(c.v) < 4 && zn) { if (I.rod) h += `<button data-a="vara">🎣 Pescar com vara</button>`; if (I.nets > 0 && (I.set || []).length < I.maxNets && ni < 0) h += `<button data-a="netset">🕸️ Lançar rede (${I.nets} guardada${I.nets > 1 ? 's' : ''})</button>`; }
  else if (zn && !dk && !fd) h += `<button class="alt" disabled>Pare o barco para pescar ou lançar rede</button>`;
  return h;
}
/* ---- vara: espera beliscar, aparece "PUXE!", tem pouco tempo para puxar ---- */
function rodStart() { const c = G.car, foot = c.mode === 'foot', px = foot ? c.x + Math.cos(c.h) * 8 : c.x + Math.cos(c.h + 1.2) * 6, pz = foot ? c.z + Math.sin(c.h) * 8 : c.z + Math.sin(c.h + 1.2) * 6, zn = fishZone(px, pz);
  if (!zn) { toast('Jogue a linha na água 🌊', 1200); return; } if (!G.fishI) G.fishI = H.fishInfo(); if (!G.fishI.rod) { toast('Compre uma vara no Mercado do Peixe 🎣', 1500); return; }
  const bob = new THREE.Mesh(geo('bob', () => new THREE.SphereGeometry(.45, 8, 6)), mat('bob', { color: '#e0302a' })); bob.position.set(px, .4, pz); G.root.add(bob);
  G.vara = { ph: 'wait', t: 2 + Math.random() * 4, zn, bob, px, pz }; AU.sfx('tap'); emit(px, .5, pz, 6, '#bfe8ff', 0, 3, 0, 3, .5); G.placeH = null; }
function rodBtns() { const R = G.vara; return R.ph === 'bite' ? `<button class="job" data-a="puxar" style="font-size:20px">🐟 PUXE AGORA!</button>` : `<button class="alt" disabled>🎣 Esperando beliscar…</button><button class="alt" data-a="rodx">Recolher a linha</button>`; }
function rodEnd() { if (G.vara && G.vara.bob) G.root.remove(G.vara.bob); G.vara = null; G.placeH = null; }
function rodPull() { const R = G.vara; if (!R) return; if (R.ph !== 'bite') { avisaP('Cedo demais! O peixe fugiu.', 1500); rodEnd(); return; }
  const FI = G.fishI || H.fishInfo(), Z = FI.FZONE[R.zn][2]; let tot = 0; for (let i = 1; i < Z.length; i += 2) tot += Z[i]; let r = Math.random() * tot, sp = Z[0]; for (let i = 0; i < Z.length; i += 2) { r -= Z[i + 1]; if (r <= 0) { sp = Z[i]; break; } }
  const F = FI.FSP[sp], kg = Math.round((F[3] + (F[4] - F[3]) * Math.pow(Math.random(), 2.2)) * 10) / 10, res = H.fishAct('catch', { sp, kg });
  emit(R.px, .8, R.pz, 18, '#bfe8ff', 0, 8, 0, 6, .8); G.shake = .4; avisaP((res.ok ? '🎣 ' + res.msg : res.msg) + '\n💡 ' + DPES[nDP++ % DPES.length], 4200); AU.sfx(res.ok ? 'coin' : 'lose'); rodEnd(); fishRefresh(); }
function fishStep(dt) {
  const c = G.car;
  if (G.vara) { const R = G.vara; R.t -= dt; R.bob.position.y = .4 + Math.sin(G.t * 3) * .08 - (R.ph === 'bite' ? .35 + Math.sin(G.t * 20) * .2 : 0);
    if (R.ph === 'wait' && R.t <= 0) { R.ph = 'bite'; R.t = 1.4; AU.sfx('tap'); emit(R.px, .6, R.pz, 10, '#bfe8ff', 0, 5, 0, 4, .6); G.placeH = null; }
    else if (R.ph === 'bite' && R.t <= 0) { avisaP('🐟 Escapou! Tente de novo.', 1500); rodEnd(); }
    if (Math.abs(c.v) > 5) rodEnd(); }
  if (G.frame % 90 === 0 && (G.ride === 'pesca')) G.fishI = H.fishInfo();
  if (G.netG) G.netG.children.forEach((b, i) => { b.position.y = .5 + Math.sin(G.t * 1.6 + i) * .25; });
  if (G.fBoats && G.frame % 2 === 0) G.fBoats.forEach(b => { b.a += b.w * dt * 2; b.o.position.set(b.cx + Math.cos(b.a) * b.r, .3 + Math.sin(G.t * 1.3 + b.r) * .3, b.cz + Math.sin(b.a) * b.r * .6); b.o.rotation.y = -b.a + (b.w > 0 ? Math.PI : 0); });
  if (G.feiraAg && G.feira && Math.hypot(c.x - G.feira.x, c.z - G.feira.z) < 450) G.feiraAg.forEach(p => { if (p.w > 0) { p.w -= dt; if (p.w <= 0) { p.tx = G.feira.x + (Math.random() - .5) * 70; p.tz = G.feira.z + (Math.random() < .5 ? -3 : 3) + (Math.random() - .5) * 3; } return; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < .5) { p.w = 1.5 + Math.random() * 4; p.a.pose = Math.random() < .3 ? 'wave' : null; return; } p.a.pose = null; const s = Math.min(d, 3.2 * dt); p.x += dx / d * s; p.z += dz / d * s; p.a.position.set(p.x, .5, p.z); p.a.rotation.y = Math.atan2(dx, dz); });
}
/* ---- botões das faixas da pesca e da feira ---- */
function fishPadBtns(p, pi) {
  let h = ''; const I = (G.fishI = H.fishInfo()), F = H.feiraInfo ? H.feiraInfo() : null;
  if (p.kind === 'fishmk') {
    h += I.kg ? `<button class="job" data-a="fs" data-i="${pi}" data-x="sell|colonia">🐟 Vender o porão · ${I.kg} kg</button>` : `<button class="alt" disabled>🐟 Porão vazio · traga peixe para vender</button>`;
    const order = ['canoa', 'bote', 'traineira', 'oceanico'], nx = order.find(k => !I.boats.includes(k)); if (nx) { const B = { canoa: ['🛶', 'Canoa', 60], bote: ['🚤', 'Bote de pesca', 220], traineira: ['⛴️', 'Traineira', 700], oceanico: ['🚢', 'Pesqueiro oceânico', 1700] }[nx]; h += `<button data-a="fs" data-i="${pi}" data-x="buyBoat|${nx}">${B[0]} Comprar ${B[1]} · 💰${B[2]}</button>`; }
    I.boats.filter(k => k !== I.boat).forEach(k => { h += `<button class="alt" data-a="fs" data-i="${pi}" data-x="useBoat|${k}">Usar ${k}</button>`; });
    h += `<button class="alt" data-a="fs" data-i="${pi}" data-x="buyNet">🕸️ Rede automática · 💰30 (tem ${I.nets})</button>`; if (!I.rod) h += `<button data-a="fs" data-i="${pi}" data-x="buyRod">🎣 Vara de pesca · 💰15</button>`;
    (H.fishCtr ? H.fishCtr() : []).slice(0, 2).forEach(c => { h += `<button class="alt" data-a="fs" data-i="${pi}" data-x="ctrTake|${c.id}">📦 ${c.kg} kg de ${I.FSP[c.sp][1]} → ${G.D.reg.cities[c.ci].n} · 💰${c.pay}</button>`; });
  } else if (p.kind === 'fishdock') {
    h += I.boat ? `<button class="job" data-a="boatgo" data-i="${pi}">${I.be} Sair com o(a) ${I.bn}</button>` : `<button class="alt" disabled>⛵ Compre um barco no Mercado do Peixe</button>`;
    if (G.car.mode === 'foot' && I.rod) h += `<button data-a="vara">🎣 Pescar da doca</button>`;
  } else if (p.kind === 'feiraP') {
    const my = F && F.b.find(b => b.mine);
    if (I.kg) h += `<button class="job" data-a="fs" data-i="${pi}" data-x="sell|feira">🐟 Vender o peixe na feira · ${I.kg} kg</button>`;
    h += my ? `<button data-a="fs" data-i="${pi}" data-x="feiraStock">🧺 Abastecer minha banca (peixe e legumes)</button><button class="alt" disabled>⭐ Sua banca vendeu ${my.vend} ontem · 💰${my.luc}</button>` : `<button data-a="fs" data-i="${pi}" data-x="feiraRent">🧺 Alugar uma banca · 💰${F ? F.price : 90}</button>`;
    h += `<button class="alt" disabled>👥 ${F ? F.vis : 0} fregueses por dia</button>`;
  }
  return h + `<button class="alt" data-a="nao" data-i="${pi}">Agora não</button>`;
}
/* ---- 🚶 andar a pé ---- */
// aparência do jogador: a que ele montou no editor, ou uma inicial
function euLook() { const p = H.P ? H.P() : {}; if (!p.pers) { p.pers = GE.look('Homem casual', { cam: G.D.me.col || '#d9402b' }); Object.assign(p.pers, { cab: 'lateral', cabC: '#2b1a12', pele: '#ecb68a', bar: '', est: 0, cal: '#2f4468', sap: '#f0f0ee', mg: .36, eu: 1 }); } return p.pers; }
function footOn() { const c = G.car; if (c.mode === 'maq') { AB.MQ.cmd('mq|sai'); return; } if (c.mode) { toast('Atraque ou pouse primeiro', 1300); return; } if (G.mis) { toast('Termine o trabalho primeiro', 1300); return; } if (G.pkRide) return;
  if (Math.abs(c.v) > 6) { toast('Pare o carro para descer', 1100); return; }
  G.parked = { obj: c.obj, st: c.st, x: c.x, z: c.z, h: c.h }; c.obj = new THREE.Group(); G.root.add(c.obj); c.mode = 'foot'; c.v = 0; c.vs = 0;
  c.st = { maxv: .1, acc: 1, turn: 1, grip: 1, drift: 0, off: 1, turbo: { mult: 0, dur: 0, rech: 1 } }; c.x += Math.sin(c.h) * 5; c.z -= Math.cos(c.h) * 5;
  if (!G.meW) { const L = euLook(); G.meW = walker(null, null, { look: L }); G.meW.esc = L.alt || 1; GE.euSou(G.meW); } G.meW.visible = true; AU.engine(0, false, 'asfalto', {}); AU.vivo('n/porta_carro', 1, 1); toast('🚶 A pé! ⬆️ anda, ⬅️➡️ vira, N corre. Toque 🚗 para voltar ao carro.', 2600); G.placeH = null; }
function footOff(call) { const c = G.car, P = G.parked; if (!P) return; if (c.nado || P.sub) { toast(P.sub ? '🏗️ O guincho ainda está tirando o carro da água.' : '🏊 Saia da água para pegar o carro.', 1700); return; } const near = Math.hypot(P.x - c.x, P.z - c.z) < 14;
  G.root.remove(c.obj); c.obj = P.obj; c.st = P.st; c.mode = null; c.v = 0; c.vs = 0;
  if (near) { AU.vivo('n/porta_carro', 1, 1); c.x = P.x; c.z = P.z; c.h = P.h; } else { toast('🚗 Seu carro chegou!', 1300); }
  c.obj.position.set(c.x, .3, c.z); G.parked = null; if (G.meW) G.meW.visible = false; if (G.vara) rodEnd(); G.placeH = null; }
function footStep(c, dt, I) { if (AB.obRide()) return; if (AB.obRide() || AB.ntPasso(c, dt, I)) return; if (AB.CD.viajando()) return; if (AB.LU.passoPe(c, dt, I)) return;
  const run = (G.correr || I.nitro || I.hand) && AB.CP.podeCorrer(), vmax = AB.CG.peso() * AB.CP.passo() * (run ? 15 : 6.5) * AB.MO.veloc() * (run ? AB.LU.forma().corre : 1);
  c.v += ((I.gas ? vmax : I.brk ? -3 : 0) - c.v) * Math.min(1, dt * (I.gas || I.brk ? 6 : 10)); c.h += (I.steer || 0) * 2.7 * dt; c.steer = 0; c.vs = 0; c.slip = 0;
  const nx = c.x + Math.cos(c.h) * c.v * dt, nz = c.z + Math.sin(c.h) * c.v * dt, py9 = c.py || 0;
  const pier = G.fdock && Math.abs(nx - G.fdock.x) < 3.6 && nz > OCEAN.z1 - 110 && nz < OCEAN.z1 + 12; c.py = pier && nz < OCEAN.z1 ? 1.2 : terrainH(nx, nz) + .05;
  if (AB.vadeia(nx, nz)) c.py = nz < OCEAN.z1 ? -Math.min(1.9, (OCEAN.z1 - nz) * .11) : .15; else if (!pier && (inWater(nx, nz) || G.water.some(w => nx > w.x0 && nx < w.x1 && nz > w.z0 && nz < w.z1)) && ponteH(nx, nz) == null && !AB.meAlto()) { c.v = 0; c.surf = 'agua'; return; }
  { const p9 = AB.LU.czPiso(nx, nz, py9); if (p9 != null) c.py = p9; else if (AB.LU.czDentro()) c.py = Math.max(c.py, py9 - dt * 30); }
  c.x = nx; c.z = nz; c.fp9 = 1; const R = 1.1;
  for (const o of AB.meAlto() ? [] : near(c.x, c.z)) { let px, pz; if (o.b) { px = clamp(c.x, o.b.x0, o.b.x1); pz = clamp(c.z, o.b.z0, o.b.z1); } else { const dx = c.x - o.c.x, dz = c.z - o.c.z, d = Math.hypot(dx, dz) || 1; px = o.c.x + dx / d * o.c.r; pz = o.c.z + dz / d * o.c.r; }
    const dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz); if (d < R) { const k = (R - d) / (d || 1); c.x += (dx || .01) * k; c.z += (dz || .01) * k; } }
  c.surf = roadAt(c.x, c.z); c.pa = (c.pa || 0) + Math.abs(c.v) * dt; if (c.pa > (run ? 4.6 : 3)) { c.pa = 0; AU.vivo(c.surf === 'asfalto' || c.surf === 'calcada' ? 'n/passos_calcada' : 'n/passos_grama', run ? 1.2 : .9); }
}
/* o que se ouve em volta: grilos, mar, trem e os bichos por perto */
const FALA = { vaca: 'vaca', boi: 'vaca', porco: 'porco', ovelha: 'ovelha', cabra: 'ovelha', galinha: 'galinha', galo: 'galo' };
function ouveVolta() { if (G.frame % 20) return; const c = G.car, n = (G.dk == null ? 1 : G.dk) < .3, alto = Math.max(0, 1 - Math.max(0, (c.alt || 0) - 10) / 60), lin = x => clamp(x, 0, 1) * alto; AU.noite = n; const den = G.inside || AB.LU.dentro();
  AU.volta('grilos_noite', n && !den && !(G.wx && G.wx.cur === 'chuva') ? (roadAt(c.x, c.z) === 'grama' ? 1 : .5) * alto : 0); AU.volta('mar', den ? 0 : lin(1 - (c.z - OCEAN.z1) / 170));
  let td = 1e9, tv = 0; if (G.trains) for (const tr of G.trains) { if (!tr.g.visible) continue; const o = tr.cars[0].position, d = Math.hypot(o.x - c.x, o.z - c.z); if (d < td) { td = d; tv = Math.abs(tr.v || 0); } if (d < 150 && !tr.api && tr.v) { tr.api = 1; AU.vivo('n/apito_trem', lin(1.1 - d / 190), 1); } if (d > 260) tr.api = 0; } AU.volta('trem', G.trainRide ? .6 : tv > 1 ? lin(1 - td / 160) : 0);
  if (!den && !G.trainRide && Math.random() < .09) { let m = null, md = 70; for (const L of [G.farmAn, G.fauna]) for (const a of L || []) { const k = FALA[a.n || a.t || a.k]; if (!k) continue; const o = a.o || a.obj || a; const p = o.getWorldPosition ? o.getWorldPosition(PV) : a, d = Math.hypot(p.x - c.x, p.z - c.z); if (d < md && Math.random() < .5) { md = d; m = k; } } if (m) AU.vivo('n/' + m, lin(1 - md / 75)); } }
const PV = new THREE.Vector3();
function footBtns() { const c = G.car, P = G.parked; let h = ''; if (c.x < -50000 || AB.LU.caindo()) return h;
  if (P && !P.sub && !c.nado && Math.hypot(P.x - c.x, P.z - c.z) < 14) h += `<button data-a="foot">🚗 Entrar no carro</button>`;
  if (G.vara) return h + rodBtns();
  const px = c.x + Math.cos(c.h) * 8, pz = c.z + Math.sin(c.h) * 8; if (fishZone(px, pz) && G.fishI && G.fishI.rod) h += `<button data-a="vara">🎣 Pescar aqui</button>`;
  h += AB.MQ.pe(); if (!inWater(c.x, c.z)) h += AB.CD.pe() + `<button class="alt" data-a="ab" data-x="cdesc">🚕 Chamar carro</button>`;
  return h; }

/* ================= ☁️ CÉU DINÂMICO, NUVENS, PÁSSAROS, ⛰️ RELEVO E FLORESTAS ================= */
// céu: cúpula com degradê (zênite → horizonte), sol, lua e estrelas que aparecem à noite
function skyInit() {
  const geo2 = new THREE.SphereGeometry(3600, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#3f8fd8') }, hor: { value: new THREE.Color('#cfe8f6') }, bot: { value: new THREE.Color('#9fc7a0') }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color('#fff1c8') }, night: { value: 0 }, cloud: { value: 0 }, lin: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, hor, bot, sun, sunC; uniform float night, cloud, lin; varying vec3 vD;
      float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = y > 0. ? mix(hor, top, pow(clamp(y, 0., 1.), .55)) : mix(hor, bot, clamp(-y * 4., 0., 1.));
        float s = max(dot(d, normalize(sun)), 0.); c += sunC * (pow(s, 900.) * 3. + pow(s, 12.) * .35) * (1. - cloud * .7);
        float m = max(dot(d, -normalize(sun)), 0.); c += vec3(.85, .9, 1.) * smoothstep(.9994, .9997, m) * night;
        if (y > 0.) { vec3 q = floor(d * 380.); float st = step(.9965, h3(q)); c += vec3(st) * night * (1. - cloud) * smoothstep(0., .25, y) * (.6 + .4 * h3(q + 3.1)); }
        if (lin > 1.5) { vec3 y = min(pow(max(c, 0.), vec3(2.2)), vec3(.96)), A = 2.51 - 2.43 * y, B = .03 - .59 * y; gl_FragColor = vec4((-B + sqrt(B * B + .56 * A * y)) / (2. * A) / (lin - 2.), 1.); return; }
        gl_FragColor = vec4(lin > .5 ? pow(max(c, 0.), vec3(1.7)) * .95 : c, 1.); }` });
  const sky = new THREE.Mesh(geo2, m); sky.renderOrder = -10; sky.frustumCulled = false; W.scene.add(sky); G.sky = sky;
  // nuvens: sprites macios feitos na hora (várias formas), andam com o vento
  const cloudTex = seed => canvasTex(256, 128, (c, w, h) => { let s = seed * 9301; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 26; i++) { const x = w * (.18 + r() * .64), y = h * (.42 + r() * .3), rad = 18 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); }
    const sh = c.createLinearGradient(0, 0, 0, h); sh.addColorStop(.45, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(70,80,100,.35)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = sh; c.fillRect(0, 0, w, h); });
  const texs = [1, 2, 3, 4].map(cloudTex); G.clouds = [];
  for (let i = 0; i < 46; i++) { const mm = new THREE.SpriteMaterial({ map: texs[i % 4], transparent: true, depthWrite: false, fog: false, opacity: .9 }), sp = new THREE.Sprite(mm); const s = 260 + Math.random() * 420; sp.scale.set(s, s * .5, 1); sp.renderOrder = -5;
    const a = Math.random() * 6.28, d = 500 + Math.random() * 2300; sp.userData = { ox: Math.cos(a) * d, oz: Math.sin(a) * d, y: 240 + Math.random() * 260, v: 6 + Math.random() * 8 }; W.scene.add(sp); G.clouds.push(sp); }
}
function skyUpdate(k, dusk, gray) {
  if (!G.sky) return; const u = G.sky.material.uniforms, t = DN.tod(), a = (t - .25) * Math.PI * 2;
  u.sun.value.set(Math.cos(a) * .55, Math.sin(a), .45).normalize(); u.night.value = clamp(1 - k * 1.6, 0, 1); u.cloud.value = gray;
  LUZ.s.value.copy(u.sun.value); LUZ.k.value = .22 + .78 * k; LUZ.t.value.set('#0a1430').lerp(new THREE.Color('#3f86d0'), k); LUZ.h.value.set('#1a2446').lerp(new THREE.Color('#dcebf4'), k); LUZ.c.value.set(dusk > .3 ? '#ffb070' : '#fff1c8').multiplyScalar(k); u.top.value.set('#0a1430').lerp(new THREE.Color('#2f7fd0'), k); u.hor.value.set('#1a2446').lerp(new THREE.Color('#cfe8f6'), k).lerp(new THREE.Color('#ff9a5a'), dusk * .55);
  u.bot.value.copy(u.hor.value).multiplyScalar(.8); u.sunC.value.set(dusk > .3 ? '#ffb070' : '#fff1c8');
  if (gray) { const g = new THREE.Color(k > .3 ? '#8f99a4' : '#1a1f2a'); u.top.value.lerp(g, gray * .9); u.hor.value.lerp(g, gray * .8); }
  const want = G.wx && (G.wx.cur === 'chuva' || G.wx.cur === 'neve' || G.wx.cur === 'nublado') ? 46 : G.wx && G.wx.cur === 'neblina' ? 30 : 22, cc = new THREE.Color('#ffffff').lerp(new THREE.Color('#ffb48a'), dusk * .6).lerp(new THREE.Color('#2a3150'), clamp(1 - k * 1.4, 0, .85)).lerp(new THREE.Color('#8f99a4'), gray * .7);
  (G.clouds || []).forEach((c, i) => { c.visible = i < want; c.material.color.copy(cc); });
}
function skyStep(dt) {
  if (!G.sky) return; const p = W.cam.position; G.sky.position.copy(p);
  (G.clouds || []).forEach(c => { const u = c.userData; u.ox += u.v * dt; if (u.ox > 2600) u.ox -= 5200; c.position.set(p.x + u.ox, u.y, p.z + u.oz); });
}
// pássaros: bandos em V que batem as asas; gaivotas brancas perto do mar
function birdsInit(root) {
  const N = 70, body = new THREE.InstancedMesh(geo('bdB', () => new THREE.BoxGeometry(1.6, .45, .5)), std({ color: '#ffffff' }), N), wg = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.6, 0, 1.9, .5, 0, 1.6, 0, 0, 0, .5, 0, 1.6, -.6, 0, 1.9], 3)); g.computeVertexNormals(); return g; };
  const wl = new THREE.InstancedMesh(wg(), std({ color: '#ffffff', side: THREE.DoubleSide }), N), wr = new THREE.InstancedMesh(wg(), std({ color: '#ffffff', side: THREE.DoubleSide }), N);
  [body, wl, wr].forEach(m => { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); });
  const fl = [], L = G.L; G.birds = { body, wl, wr, fl, N };
  const spots = [[G.D.CN * T / 2, G.D.rows * T / 2, '#2b2b33'], [G.fxr || 140, -700, '#f4f4f4'], [L.lake.x, L.lake.z, '#2b2b33'], [L.hx(L.citiesZ[2]), L.citiesZ[2], '#2b2b33'], [L.hx(L.forestZ0 + 800), L.forestZ0 + 800, '#3b2a1e'], [-1200, L.zR, '#2b2b33'], [(G.fxr || 140) + 800, -1500, '#f4f4f4'], [L.hx(L.citiesZ[6]), L.citiesZ[6], '#2b2b33']];
  let k = 0; spots.forEach(([cx, cz, col], j) => { const n = j === 1 || j === 6 ? 11 : 8; const f = { cx, cz, r: 120 + Math.random() * 160, a: Math.random() * 6, w: (.15 + Math.random() * .1) * (j % 2 ? 1 : -1), y: 45 + Math.random() * 60, ids: [] };
    for (let i = 0; i < n && k < N; i++, k++) { f.ids.push(k); [body, wl, wr].forEach(m => m.setColorAt(k, _cc.set(col))); } fl.push(f); });
  G.birds.n = k;
}
const _bq = new THREE.Matrix4(), _bw = new THREE.Matrix4();
function birdsStep(dt) {
  const B = G.birds; if (!B) return; const cp = W.cam.position;
  B.fl.forEach((f, fi) => { f.a += f.w * dt; const hx = Math.cos(f.a) * f.r, hz = Math.sin(f.a) * f.r, h = Math.atan2(Math.cos(f.a) * f.w, -Math.sin(f.a) * f.w);
    const far = Math.hypot(f.cx + hx - cp.x, f.cz + hz - cp.z) > 1400;
    f.ids.forEach((id, i) => { if (far) { B.body.setMatrixAt(id, _cz); B.wl.setMatrixAt(id, _cz); B.wr.setMatrixAt(id, _cz); return; }
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, bx = -row * 3.2, bz = side * row * 2.6, c = Math.cos(h), s = Math.sin(h);
      const x = f.cx + hx + bx * c - bz * s, z = f.cz + hz + bx * s + bz * c, y = f.y + Math.sin(G.t * .7 + i) * 2 + (row % 2) * 1.5, fl = Math.sin(G.t * 9 + i * .7 + fi) * .75;
      _bq.makeRotationY(-h).setPosition(x, y, z); B.body.setMatrixAt(id, _bq);
      _bw.copy(_bq).multiply(_cr.makeRotationX(fl)); B.wl.setMatrixAt(id, _bw); _bw.copy(_bq).multiply(_cr.makeRotationX(Math.PI - fl)); B.wr.setMatrixAt(id, _bw); }); });
  B.body.instanceMatrix.needsUpdate = B.wl.instanceMatrix.needsUpdate = B.wr.instanceMatrix.needsUpdate = true;
}
/* ---- relevo: tudo que é estrada, cidade, fazenda, rio e mar fica plano; o resto vira colinas e, longe, montanhas com neve ---- */
const TER = { ok: false };
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, s = t => t * t * (3 - 2 * t);
  const a = h(xi, zi), b = h(xi + 1, zi), c = h(xi, zi + 1), d = h(xi + 1, zi + 1), u = s(xf), v = s(zf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, z) { let s = 0, a = 1, f = 1, n = 0; for (let o = 0; o < 4; o++) { s += vnoise(x * f, z * f) * a; n += a; a *= .5; f *= 2.03; } return s / n; }
function terrainInit(root, D) {
  const L = G.L, W0 = D.CN * T, X0 = -3600, X1 = W0 + 3900, Z0 = OCEAN.z1 - 40, Z1 = (L.resZ || L.rodZ1) + 900, PX = 12, cw = Math.ceil((X1 - X0) / PX), ch = Math.ceil((Z1 - Z0) / PX);
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const X = x => (x - X0) / PX, Z = z => (z - Z0) / PX, rect = (x0, z0, x1, z1) => g.fillRect(X(Math.min(x0, x1)), Z(Math.min(z0, z1)), Math.abs(x1 - x0) / PX, Math.abs(z1 - z0) / PX), line = (pts, w) => { g.lineWidth = w / PX; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); }, circ = (x, z, r) => { g.beginPath(); g.arc(X(x), Z(z), r / PX, 0, 7); g.fill(); };
  rect(-140, -60, W0 + 200, D.rows * T + 120); line(G.hw || L.hw, 420); line(L.rod, 230); line(L.river, 170); circ(L.lake.x, L.lake.z, L.lake.r + 120); rect(X0, Z0, X1, OCEAN.z1 + 60);
  if (L.B) rect(L.B.x[0] - 60, L.B.z[0] - 120, L.B.x[2] + 420, L.B.z[2] + 140);
  for (let i = 0; i < L.nC; i++) { const c = L.city(i); rect(c.x0, c.zc - 260, c.x0 + c.sd * 420, c.zc + 260); }
  G.roadsAx.forEach(a => a.v ? line([[a.c, a.a], [a.c, a.b]], 90) : line([[a.a, a.c], [a.b, a.c]], 90));
  G.aabb.forEach(b => rect(b.x0 - 30, b.z0 - 30, b.x1 + 30, b.z1 + 30)); G.pads.forEach(p => circ(p.x, p.z, 70)); (G.pks || []).forEach(pk => { const N = pk.N * PQ.CS; const [a, b] = pkW(pk.s, -N / 2, -20), [c2, d] = pkW(pk.s, N / 2, N + 20); rect(a, b, c2, d); });
  try { PQ.sites(L).forEach(s => { const [a, b] = pkW(s, -160, -20), [c2, d] = pkW(s, 160, 310); rect(a, b, c2, d); }); } catch (e) { }
  L.docks.forEach(d => { if (d.road) line([[d.road[0], d.z], [d.road[1], d.z]], 120); circ(d.x, d.z, 80); }); if (L.capAir) rect(L.capAir.x - 80, L.capAir.z - 320, L.capAir.x + 80, L.capAir.z + 320);
  if (G.railPts) line(G.railPts.map(p => [p.x, p.z]), 70);
  rect(-260, OCEAN.z1 - 10, W0 + 520, 40); if (G.feira) rect(G.feira.x - 120, G.feira.z - 90, G.feira.x + 120, G.feira.z + 90); if (G.feiraAn) rect(G.feiraAn.x - 110, G.feiraAn.z - 90, G.feiraAn.x + 110, G.feiraAn.z + 110);
  (G.ribs || []).forEach(r => line(r.pts, r.w + 90)); (G.busStops || []).forEach(b => circ(b.x, b.z, 80)); G.circ.forEach(c2 => { if (c2.r > 2) circ(c2.x, c2.z, c2.r + 40); }); (G.flatZones || []).forEach(f => rect(f[0], f[1], f[2], f[3]));
  const bl = (r) => { const c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch; const q = c2.getContext('2d'); q.filter = `blur(${r}px)`; q.drawImage(cv, 0, 0); return q.getImageData(0, 0, cw, ch).data; };
  G.terrainH = terrainH; TER.near = bl(5); TER.far = bl(30); TER.g = null; Object.assign(TER, { X0, Z0, X1, Z1, PX, cw, ch, ok: true });
  // malha do relevo com cores por altura (grama → mata → rocha → neve)
  const SX = 256, SZ = Math.round(SX * (Z1 - Z0) / (X1 - X0)), gm = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, SX, SZ); gm.rotateX(-Math.PI / 2); gm.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  // alturas na grade da malha: perto de qualquer lugar (estrada, prédio, faixa, cais) o vértice fica plano, assim o morro nunca "engole" um lugar
  const gdx = (X1 - X0) / SX, gdz = (Z1 - Z0) / SZ, Hg = new Float32Array((SX + 1) * (SZ + 1));
  for (let j = 0; j <= SZ; j++) for (let i = 0; i <= SX; i++) { const x = X0 + i * gdx, z = Z0 + j * gdz; let flat = false;
    for (const [ox, oz] of [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) if (texAt(TER.near, x + ox * gdx, z + oz * gdz) > .82) { flat = true; break; }
    Hg[j * (SX + 1) + i] = flat ? 0 : rawH(x, z); }
  // estradas nunca ficam soterradas: todo vértice perto de uma pista fica plano, e o morro sobe devagar a partir dela
  { const dmin = new Float32Array((SX + 1) * (SZ + 1)).fill(1e9), segs = [];
    (G.ribs || []).forEach(r => { for (let k = 1; k < r.pts.length; k++) segs.push([r.pts[k - 1][0], r.pts[k - 1][1], r.pts[k][0], r.pts[k][1], r.w]); });
    G.roadsAx.forEach(a => a.v ? segs.push([a.c, a.a - T / 2, a.c, a.b + T / 2, T]) : segs.push([a.a - T / 2, a.c, a.b + T / 2, a.c, T]));
    AB.LE.estradas().forEach(e => { for (let k = 1; k < e.P.length; k++) if (e.P[k - 1][0] < 4800) segs.push([e.P[k - 1][0], e.P[k - 1][1], e.P[k][0], e.P[k][1], e.free ? 160 : 90, 1]); });
    const band0 = Math.max(gdx, gdz) * 2.2, pad = Math.max(gdx, gdz) * 1.1, band = 330;
    for (const [ax, az, bx, bz, w, lg] of segs) { const R = w / 2 + pad + band, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - X0) / gdx)), i1 = Math.min(SX, Math.ceil((Math.max(ax, bx) + R - X0) / gdx)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - Z0) / gdz)), j1 = Math.min(SZ, Math.ceil((Math.max(az, bz) + R - Z0) / gdz));
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * gdx, z = Z0 + j * gdz; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; let d = Math.hypot(x - ax - dx * t, z - az - dz * t) - w / 2 - pad; if (!lg && d > 0) d *= band / band0; const q = j * (SX + 1) + i; if (d < dmin[q]) dmin[q] = d; } }
    for (let q = 0; q < Hg.length; q++) if (dmin[q] < band) { const k = Math.max(0, dmin[q] / band); Hg[q] *= k * k * (3 - 2 * k); } }
  // em volta de bairros, lagos, casa e zoo o morro sobe devagar
  for (const f of AB.zonas()) { const B = 300, p0 = Math.max(gdx, gdz) * 1.2 + 26, i0 = Math.max(0, Math.floor((f[0] - B - p0 - X0) / gdx)), i1 = Math.min(SX, Math.ceil((f[2] + B + p0 - X0) / gdx)), j0 = Math.max(0, Math.floor((f[1] - B - p0 - Z0) / gdz)), j1 = Math.min(SZ, Math.ceil((f[3] + B + p0 - Z0) / gdz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * gdx, z = Z0 + j * gdz, d = Math.hypot(Math.max(f[0] - x, 0, x - f[2]), Math.max(f[1] - z, 0, z - f[3])) - p0; if (d < B) { const k = Math.max(0, d / B); Hg[j * (SX + 1) + i] *= k * k * (3 - 2 * k); } } }
  TER.g = { Hg, SX, SZ, gdx, gdz };
  const pos = gm.attributes.position, col = new Float32Array(pos.count * 3), cg = new THREE.Color(['#7fae4b', '#a8a454', '#9aa982', '#78b44a'][SEASON]), cf = new THREE.Color('#3f6f2e'), cr = new THREE.Color('#8a8378'), cs = new THREE.Color('#f4f6f8'), cc2 = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = Hg[i]; pos.setY(i, h > .35 ? h : -.7);
    cc2.copy(cg).lerp(cf, clamp(h / 40, 0, 1) * .7 * (.6 + vnoise(x / 90, z / 90) * .8)); if (h > 48) cc2.lerp(cr, clamp((h - 48 + (vnoise(x / 60, z / 60) - .5) * 60) / 70, 0, 1)); if (h > (SEASON === 2 ? 120 : 155)) cc2.lerp(cs, clamp((h - (SEASON === 2 ? 120 : 155)) / 25, 0, 1)); col.set([cc2.r, cc2.g, cc2.b], i * 3); }
  gm.setAttribute('color', new THREE.BufferAttribute(col, 3)); gm.computeVertexNormals(); gm.computeBoundingBox();
  const tmat = new THREE.MeshLambertMaterial({ vertexColors: true }), tm = new THREE.Group(); tm.material = tmat; tm.geometry = gm; tm.userData.noMerge = true; { // em pedaços: só desenha o que a câmera vê
    const ix = gm.index.array, NX = 8, NZ = 14, B = Array.from({ length: NX * NZ }, () => []); for (let j = 0; j < SZ; j++) for (let i = 0; i < SX; i++) { const q = (j * SX + i) * 6, b = B[Math.min(NZ - 1, j * NZ / SZ | 0) * NX + Math.min(NX - 1, i * NX / SX | 0)]; for (let k = 0; k < 6; k += 3) { const t = [ix[q + k], ix[q + k + 1], ix[q + k + 2]]; b.push(t[0], t[1], t[2]); } }
    for (const b of B) { if (!b.length) continue; const g2 = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv']) if (gm.attributes[k]) g2.setAttribute(k, gm.attributes[k]); g2.setIndex(new THREE.BufferAttribute(new Uint32Array(b), 1)); const bb = new THREE.Box3(), vv = new THREE.Vector3(); for (let k = 0; k < b.length; k += 3) bb.expandByPoint(vv.fromBufferAttribute(pos, b[k])); g2.boundingBox = bb; g2.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g2.boundingSphere.radius += 60; const m2 = new THREE.Mesh(g2, tmat); m2.receiveShadow = true; m2.userData.noMerge = true; tm.add(m2); } } root.add(tm); G.terrain = tm;
  forests(root, D);
}
function texAt(A, x, z) { const T2 = TER, fx = clamp((x - T2.X0) / T2.PX, 0, T2.cw - 1.001), fz = clamp((z - T2.Z0) / T2.PX, 0, T2.ch - 1.001), ix = fx | 0, iz = fz | 0, u = fx - ix, v = fz - iz, w = T2.cw, s = (a, b) => A[(b * w + a) * 4] / 255;
  return s(ix, iz) * (1 - u) * (1 - v) + s(ix + 1, iz) * u * (1 - v) + s(ix, iz + 1) * (1 - u) * v + s(ix + 1, iz + 1) * u * v; }
function terrainH(x, z) { if (x > -20000) { const b = baixo() ? null : ponteH(x, z); if (b != null) return b; } const le = AB.LE.alt(x, z); if (le != null) return le;
  const g = TER.g; if (!g || x < TER.X0 || x > TER.X1 || z < TER.Z0 || z > TER.Z1) return x > -20000 && g ? AB.OE.alt(x, z) : 0;
  const fx = (x - TER.X0) / g.gdx, fz = (z - TER.Z0) / g.gdz, i = Math.min(g.SX - 1, fx | 0), j = Math.min(g.SZ - 1, fz | 0), u = fx - i, v = fz - j, W1 = g.SX + 1, H = g.Hg;
  const a = H[j * W1 + i], b = H[(j + 1) * W1 + i], c = H[(j + 1) * W1 + i + 1], d = H[j * W1 + i + 1];
  return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
}
function rawH(x, z) {
  if (!TER.ok || x < TER.X0 || x > TER.X1 || z < TER.Z0 || z > TER.Z1) return 0;
  const m = texAt(TER.near, x, z); if (m > .985) return 0; const far = 1 - texAt(TER.far, x, z), free = Math.pow(1 - m, 1.4);
  const n = fbm(x / 520, z / 520), r = 1 - Math.abs(fbm(x / 900 + 7, z / 900 + 3) * 2 - 1);
  const pk = Math.max(0, fbm(x / 380 + 11, z / 380 - 5) - .52) * 2.1;
  return free * (8 + n * 38 + far * far * (70 + r * r * 290 + pk * pk * 420));
}
// florestas: muitas árvores instanciadas pelos morros e biomas (pinheiros no alto e na Mata Alta, ipês e árvores redondas no resto)
function forests(root, D) {
  const L = G.L, N = 5600, trunk = new THREE.InstancedMesh(geo('frT', () => new THREE.CylinderGeometry(.45, .7, 5, 5).translate(0, 2.5, 0)), mat('trunk', { color: '#6b4a2e' }), N),
    crown = new THREE.InstancedMesh(geo('frC', () => new THREE.IcosahedronGeometry(3.4, 0)), std({ color: '#ffffff', flatShading: true }), N), pine = new THREE.InstancedMesh(geo('frP', () => new THREE.ConeGeometry(3, 9, 6).translate(0, 7.5, 0)), std({ color: '#ffffff', flatShading: true }), N);
  let nt = 0, nc = 0, np = 0; const q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const RC = [['#4f9a3a', '#5fae46', '#3f8a32'], ['#c9822a', '#d9a23a', '#a8542a'], ['#7d8f6a', '#6b7a5a', '#8a9a7a'], ['#5fb04a', '#ff6ec7', '#f2c230']][SEASON];
  for (let t = 0; t < N * 6 && nt < N; t++) { const x = TER.X0 + Math.random() * (TER.X1 - TER.X0), z = TER.Z0 + 200 + Math.random() * (TER.Z1 - TER.Z0 - 200), h = terrainH(x, z); if (h < 2 || h > 150) continue;
    const forest = (z > L.forestZ0 - 200 && z < L.rodZ1) || h > 60, dens = forest ? .9 : .32; if (Math.random() > dens * (vnoise(x / 260, z / 260) > .45 ? 1 : .35)) continue;
    const s = .8 + Math.random() * .7; q.setFromAxisAngle(up, Math.random() * 6); sc.set(s, s, s); v.set(x, h - .5, z); m4.compose(v, q, sc); trunk.setMatrixAt(nt++, m4); G.circ.push({ x, z, r: .9 * s }); G.ftrees.push({ x, z, h, s });
    if (forest || Math.random() < .25) { pine.setMatrixAt(np, m4); pine.setColorAt(np++, _cc.set(SEASON === 2 && h > 90 ? '#e8eef2' : ['#2f5f2a', '#3b6b30', '#24502a'][np % 3])); }
    else { v.y = h - .5 + 7 * s; m4.compose(v, q, sc); crown.setMatrixAt(nc, m4); crown.setColorAt(nc++, _cc.set(RC[(nc * 7) % 3])); } }
  trunk.count = nt; crown.count = nc; pine.count = np; [trunk, crown, pine].forEach(m => { m.castShadow = false; m.userData.fatia = 2000; root.add(m); });
  try { natureDetail(root, D); } catch (e) { console.warn('mato', e); }
}
// mato, arbustos, pedras e tufos de capim espalhados pelos campos e morros (instanciados)
function natureDetail(root, D) {
  const NB = 4200, NR = 2200, NG = 14000, q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler();
  const bush = new THREE.InstancedMesh(geo('nBu', () => new THREE.IcosahedronGeometry(1.6, 0).scale(1, .7, 1).translate(0, .8, 0)), std({ color: '#ffffff', flatShading: true, roughness: .9 }), NB);
  const rock = new THREE.InstancedMesh(geo('nRo', () => new THREE.DodecahedronGeometry(1, 0).scale(1.2, .7, 1).translate(0, .35, 0)), std({ color: '#ffffff', flatShading: true, roughness: .95 }), NR);
  const grass = new THREE.InstancedMesh(geo('nGr', () => { const g = new THREE.BufferGeometry(), P = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .3, r = .25, x = Math.cos(a) * r, z = Math.sin(a) * r, tx = Math.cos(a) * .7, tz = Math.sin(a) * .7, px = -Math.sin(a) * .12, pz = Math.cos(a) * .12; P.push(x - px, 0, z - pz, x + px, 0, z + pz, tx, 1.5 + (i % 2) * .5, tz); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }), std({ color: '#ffffff', side: THREE.DoubleSide, roughness: 1 }), NG);
  const BC = [['#4f8a35', '#3f7a2e', '#6a9a3a', '#5a7a2a'], ['#8a7a2a', '#a8642a', '#6a7a2e', '#9a5a22'], ['#6a7a5a', '#5a6a4a', '#7a8a6a', '#8a8a6a'], ['#4fa03a', '#3f8f32', '#d86ab8', '#f2c230']][SEASON], GC = ['#6fa040', '#a89a48', '#8a9a70', '#6fb040'][SEASON];
  const ok = (x, z) => !isRoad(x, z) && !naRua(x, z, 2.5) && !inWater(x, z) && !(x > -40 && x < D.CN * T + 40 && z > -40 && z < D.rows * T + 40);
  let nb = 0, nr = 0, ng = 0;
  for (let t = 0; t < NB * 5 && nb < NB; t++) { const x = TER.X0 + Math.random() * (TER.X1 - TER.X0), z = TER.Z0 + 150 + Math.random() * (TER.Z1 - TER.Z0 - 150), h = terrainH(x, z); if (h > 120 || vnoise(x / 180, z / 180) < .35 || !ok(x, z)) continue;
    const s = .6 + Math.random() * 1.1; q.setFromAxisAngle(up, Math.random() * 6); sc.set(s * (.8 + Math.random() * .5), s, s); v.set(x, h - .4, z); m4.compose(v, q, sc); bush.setMatrixAt(nb, m4); bush.setColorAt(nb++, _cc.set(BC[(Math.random() * 4) | 0])); if (s > 1.2) G.circ.push({ x, z, r: 1.3 * s }); }
  for (let t = 0; t < NR * 6 && nr < NR; t++) { const x = TER.X0 + Math.random() * (TER.X1 - TER.X0), z = TER.Z0 + 100 + Math.random() * (TER.Z1 - TER.Z0 - 100), h = terrainH(x, z); if (!ok(x, z) || (h < 30 && Math.random() < .7)) continue;
    const s = (h > 60 ? 1.5 : .6) + Math.random() * (h > 60 ? 4 : 1.6); e.set(Math.random() * .5, Math.random() * 6, Math.random() * .5); q.setFromEuler(e); sc.set(s, s * (.6 + Math.random() * .5), s * (.8 + Math.random() * .4)); v.set(x, h - .3 * s, z); m4.compose(v, q, sc); rock.setMatrixAt(nr, m4); rock.setColorAt(nr++, _cc.set(['#8a8378', '#7a746a', '#9a948a', '#6f6a62'][nr % 4])); if (s > 1.1) G.circ.push({ x, z, r: 1.1 * s }); }
  const c = G.car || { x: 0, z: 0 };
  for (let t = 0; t < NG * 3 && ng < NG; t++) { const x = TER.X0 + Math.random() * (TER.X1 - TER.X0), z = TER.Z0 + 120 + Math.random() * (TER.Z1 - TER.Z0 - 120), h = terrainH(x, z); if (h > 70 || !ok(x, z)) continue;
    const s = .6 + Math.random() * .9; q.setFromAxisAngle(up, Math.random() * 6); sc.set(s, s * (.7 + Math.random() * .6), s); v.set(x, h - .55, z); m4.compose(v, q, sc); grass.setMatrixAt(ng, m4); grass.setColorAt(ng++, _cc.set(GC).offsetHSL(0, 0, (Math.random() - .5) * .12)); }
  bush.count = nb; rock.count = nr; grass.count = ng; [bush, rock, grass].forEach((m, i) => { m.castShadow = false; m.receiveShadow = true; m.userData.fatia = [760, 1100, 330][i]; root.add(m); });
}
// gravidade: o carro tem velocidade vertical. No alto de um morro, se o chão some mais rápido do que a gravidade puxa, ele decola; cai e aterrissa com impacto
const GRAV = 30;
// em cima de ponte e viaduto o carro nunca descola: a pista é lisa e segue a curva do arco
const noDeck = (x, z) => x > -20000 && (ponteH(x, z) != null || AB.LE.emPonte(x, z) || AB.OE.naPonte(x, z));
function carGravity(c, ground, dt) {
  dt = Math.min(dt, .05); if (noDeck(c.x, c.z) && !(c.air && c.y > ground + 3)) { c.deck = .5; c.y = c.y == null || Math.abs(ground - c.y) > 25 ? ground : c.y + (ground - c.y) * Math.min(1, dt * 22); if (c.y < ground - .6) c.y = ground - .6; c.vy = 0; c.air = false; return c.y; } if (c.deck > 0) { c.deck -= dt; if (!c.air) { c.y = Math.max(ground, (c.y == null ? ground : c.y) - 14 * dt); c.vy = 0; return c.y; } }
  if (c.y == null || Math.abs(ground - c.y) > 25 && !c.air) { c.y = ground; c.vy = 0; c.air = false; return ground; }
  if (!c.air) {
    const vg = (ground - c.y) / Math.max(dt, 1e-3);                      // velocidade vertical do chão debaixo do carro
    if (Math.abs(c.v) > 9 && vg < c.vy - GRAV * dt - 3 && ground > .3) { c.air = true; c.airT = 0; c.airMax = c.y; AU.sfx('whoosh'); }
    else { c.vy = clamp(vg, -60, 13); c.y = ground; return ground; }
  }
  c.airT += dt; c.vy -= GRAV * dt; c.y += c.vy * dt; c.airMax = Math.max(c.airMax, c.y);
  if (c.y <= ground) {                                                     // aterrissou
    const hit = Math.max(0, -c.vy);
    c.y = ground; c.air = false;
    if (hit > 10) { G.shake = Math.max(G.shake || 0, Math.min(1.4, hit / 22)); AU.sfx(hit > 26 ? 'crunch' : 'land'); emit(c.x, ground + .5, c.z, Math.min(30, hit | 0), '#c9b08a', 0, 4, 0, 6, .8); c.v *= hit > 26 ? .7 : .9; }
    if (hit > 36 && c.hp != null) { const dmg = Math.min(18, (hit - 36) * 1.1); c.hp = Math.max(0, c.hp - dmg); toast(`💥 Aterrissagem pesada! −${Math.round(dmg)}% de vida`, 1600); }
    else if (c.airT > .9) toast(`🛫 Salto de ${c.airT.toFixed(1).replace('.', ',')} s · ${Math.round((c.airMax - ground) * .55 * 10) / 10} m de altura!`, 1600);
    c.vy = 0;
  }
  return c.y;
}
// o carro (e a pessoa a pé) acompanham o morro: sobe, desce e inclina
function slopeAt(x, z) { const e = 2.5; return [(terrainH(x + e, z) - terrainH(x - e, z)) / (2 * e), (terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e)]; }


/* ================= 🐿️ FAUNA: bichos soltos nas matas, campos, rios e parques =================
   Comportamentos baseados em observação real: o esquilo (serelepe) cata sementes no chão aos pulinhos, congela quando alguém chega e foge
   em espiral tronco acima; o tapiti (coelho) fica parado e dispara em zigue-zague; capivaras andam em grupo perto da água e fogem nadando;
   o veado ergue a cabeça, observa e sai em saltos; quatis andam em bando com o rabo em pé; saguis pulam entre as árvores das praças;
   o quero-quero grita e dá voos rasantes para defender o ninho no campo; à noite saem o tatu (que cava e some), o gambá (que finge de morto)
   e o lobo-guará (sozinho, de pernas compridas, andando longe). */
const FAUNA = {
  esquilo: { e: '🐿️', n: 'Serelepe', s: 1.3, sp: 11, flee: 26, mode: 'tree', hab: 'mata', day: 1 },
  coelho: { e: '🐇', n: 'Tapiti', s: 1.2, sp: 15, flee: 26, mode: 'zig', hab: 'campo', day: 1, dusk: 1 },
  capivara: { e: '🦫', n: 'Capivara', s: 0.9, sp: 6, flee: 24, mode: 'water', hab: 'agua', day: 1, dusk: 1, group: [3, 6] },
  veado: { e: '🦌', n: 'Veado-campeiro', s: 0.95, sp: 18, flee: 48, mode: 'bound', hab: 'mata', day: 1, dusk: 1 },
  quati: { e: '🦝', n: 'Quati', s: 1.1, sp: 8, flee: 20, mode: 'tree', hab: 'mata', day: 1, group: [3, 5] },
  sagui: { e: '🐒', n: 'Sagui', s: 1.1, sp: 9, flee: 18, mode: 'tree', hab: 'praca', day: 1, group: [2, 4] },
  quero_quero: { e: '🐦', n: 'Quero-quero', s: 1.1, sp: 9, flee: 30, mode: 'bird', hab: 'campo', day: 1, dusk: 1, group: [2, 3] },
  tatu: { e: '🦔', n: 'Tatu', s: 1.1, sp: 5, flee: 16, mode: 'dig', hab: 'campo', night: 1, dusk: 1 },
  gamba: { e: '🐀', n: 'Gambá', s: 1.1, sp: 3.5, flee: 12, mode: 'freeze', hab: 'campo', night: 1 },
  anta: { e: '🐗', n: 'Anta', s: 1, sp: 7, flee: 24, mode: 'water', hab: 'agua', day: 1, dusk: 1, night: 1 },
  tamandua: { e: '🐜', n: 'Tamanduá', s: 1, sp: 5, flee: 20, mode: 'bound', hab: 'campo', day: 1, dusk: 1 },
  ema: { e: '🦤', n: 'Ema', s: 1, sp: 15, flee: 34, mode: 'zig', hab: 'campo', day: 1, group: [2, 4] },
  raposa: { e: '🦊', n: 'Raposa', s: .9, sp: 12, flee: 30, mode: 'zig', hab: 'mata', night: 1, dusk: 1 },
  onca: { e: '🐆', n: 'Onça-pintada', s: 1, sp: 13, flee: 40, mode: 'bound', hab: 'mata', night: 1, dusk: 1 },
  coruja: { e: '🦉', n: 'Coruja', s: 1, sp: 8, flee: 26, mode: 'bird', hab: 'mata', night: 1 },
  tucano: { e: '🐦', n: 'Tucano', s: 1, sp: 9, flee: 28, mode: 'bird', hab: 'mata', day: 1, group: [1, 3] },
  lobo_guara: { e: '🐺', n: 'Lobo-guará', s: 0.85, sp: 11, flee: 45, mode: 'bound', hab: 'campo', night: 1, dusk: 1 },
};
function isRoad(x, z) { const r = roadAt(x, z); return r === 'asfalto' || r === 'terra' || r === 'calcada'; }
function faunaHab(x, z) {
  if (inWater(x, z)) return null; if (isRoad(x, z)) return null;
  const inCity = x > -30 && x < G.D.CN * T + 30 && z > -30 && z < G.D.rows * T + 30; if (inCity) return 'cidade';
  return 'campo';
}
function nearTree(x, z, r, city) { let b = null, bd = r * r; for (const t of G.ftrees) { if (city != null && !!t.city !== city) continue; const d = (t.x - x) ** 2 + (t.z - z) ** 2; if (d < bd) { bd = d; b = t; } } return b; }
function faunaSpawn() {
  const c = G.car, k = G.dk == null ? 1 : G.dk, night = k < .35, dusk = k >= .35 && k < .7;
  const pool = Object.keys(FAUNA).filter(n => { const f = FAUNA[n]; return night ? f.night : dusk ? (f.dusk || f.day) : f.day; });
  for (let tries = 0; tries < 14; tries++) {
    const n = pool[(Math.random() * pool.length) | 0], f = FAUNA[n], a = Math.random() * 6.283, r = 110 + Math.random() * 260; let x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    if (f.hab === 'mata' || f.hab === 'praca') { const t = nearTree(x, z, 140, f.hab === 'praca' ? true : false); if (!t) continue; x = t.x + (Math.random() - .5) * 14; z = t.z + (Math.random() - .5) * 14; }
    if (f.hab === 'agua') { let best = null; for (let i = 0; i < 24; i++) { const xx = x + (Math.random() - .5) * 220, zz = z + (Math.random() - .5) * 220; if (inWater(xx, zz) === 'rio' || inWater(xx, zz) === 'lago') { best = [xx, zz]; break; } } if (!best) continue;
      let ok = false; for (let i = 0; i < 20 && !ok; i++) { const aa = Math.random() * 6.283, xx = best[0] + Math.cos(aa) * (18 + i * 3), zz = best[1] + Math.sin(aa) * (18 + i * 3); if (!inWater(xx, zz) && !isRoad(xx, zz)) { x = xx; z = zz; ok = true; } } if (!ok) continue; }
    const hb = faunaHab(x, z); if (!hb) continue; if (hb === 'cidade' && f.hab !== 'praca') continue; if (G.D.farms && f.hab === 'campo' && Math.hypot(x - c.x, z - c.z) < 90) continue;
    const g = f.group ? f.group[0] + ((Math.random() * (f.group[1] - f.group[0] + 1)) | 0) : 1;
    for (let i = 0; i < g; i++) { const xx = x + (i ? (Math.random() - .5) * 12 : 0), zz = z + (i ? (Math.random() - .5) * 12 : 0); if (!faunaHab(xx, zz)) continue;
      const o = mdl(n, f.s * (.85 + Math.random() * .3)); o.rotation.order = 'YXZ'; G.root.add(o); G.fauna.push({ n, f, o, x: xx, z: zz, y: terrainH(xx, zz), h: Math.random() * 6.28, st: 'idle', t: Math.random() * 3, hx: xx, hz: zz, ph: Math.random() * 9, lead: i ? G.fauna[G.fauna.length - i] : null }); }
    return;
  }
}
function faunaStep(dt) {
  if (!G.fauna || !G.ftrees || !G.D) return; if (!G.faunaSeen) G.faunaSeen = {}; const c = G.car; G.faunaT -= dt;
  const max = G.lowGfx ? 14 : 30, k = G.dk == null ? 1 : G.dk;
  if (G.faunaT <= 0) { G.faunaT = .7; for (let i = G.fauna.length - 1; i >= 0; i--) { const A = G.fauna[i], d = Math.hypot(A.x - c.x, A.z - c.z); const wrong = (k < .3 && !A.f.night && d > 160) || (k > .75 && A.f.night && !A.f.dusk && d > 160); if (d > 480 || A.gone || wrong) { G.root.remove(A.o); G.fauna.splice(i, 1); } } if (G.fauna.length < max && (!c.mode || c.mode === 'foot') && c.x > -20000) faunaSpawn(); }
  const fast = Math.abs(c.v) > 3, foot = c.mode === 'foot';
  for (const A of G.fauna) {
    const dx = A.x - c.x, dz = A.z - c.z, d = Math.hypot(dx, dz) || 1; if (d > 420) { A.o.visible = false; continue; } A.o.visible = true;
    const scare = A.f.flee * (fast ? 1.4 : foot ? .8 : 1); A.t -= dt; A.ph += dt; let sp = 0, ty = 0, roll = 0;
    if (A.st !== 'flee' && A.st !== 'up' && A.st !== 'hide' && A.st !== 'dead' && A.st !== 'gone' && d < scare) {
      if (A.st !== 'alert' && (A.f.mode === 'bound' || A.f.mode === 'zig' || A.f.mode === 'tree') && d > scare * .55) { A.st = 'alert'; A.t = .6 + Math.random() * .8; if (A.n === 'esquilo' && d < 60) AU.sfx('squeak', .35); }
      else if (A.st !== 'alert' || A.t <= 0 || d < scare * .55) {
        A.st = 'flee'; A.t = 3 + Math.random() * 3; A.fh = Math.atan2(dz, dx);
        if (A.f.mode === 'tree') { const t = nearTree(A.x, A.z, 45); if (t) { A.tree = t; A.st = 'climb'; } }
        if (A.f.mode === 'freeze') { A.st = 'dead'; A.t = 8 + Math.random() * 6; }
        if (A.f.mode === 'dig') { A.st = 'dig'; A.t = 2.2; AU.sfx('rustle', .4); }
        if (A.f.mode === 'bird') { A.st = 'fly'; A.t = 2.6; A.fy = 0; if (d < 120) AU.sfx('chirp', .5); }
        if (A.f.mode === 'water') { let w = null; for (let i = 0; i < 16; i++) { const a = A.fh + (Math.random() - .5) * 2.4, xx = A.x + Math.cos(a) * 40, zz = A.z + Math.sin(a) * 40; if (inWater(xx, zz)) { w = [xx, zz]; break; } } A.water = w; }
        if (d < 80 && A.f.mode !== 'bird' && A.f.mode !== 'dig') AU.sfx('rustle', .3);
        if (!G.faunaSeen[A.n] && d < 70) { G.faunaSeen[A.n] = 1; toast(`${A.f.e} Você viu um(a) ${A.f.n}!`, 1500); }
      }
    }
    switch (A.st) {
      case 'idle': if (A.t <= 0) { if (Math.random() < .55) { A.st = 'graze'; A.t = 2 + Math.random() * 5; } else { const a = Math.random() * 6.28, r = 6 + Math.random() * 20; A.tx = (A.lead ? A.lead.x : A.hx) + Math.cos(a) * r; A.tz = (A.lead ? A.lead.z : A.hz) + Math.sin(a) * r; A.st = 'walk'; A.t = 8; } } break;
      case 'graze': ty = -.05; if (A.t <= 0) { A.st = 'idle'; A.t = .5 + Math.random() * 2; } break;
      case 'walk': { const ex = A.tx - A.x, ez = A.tz - A.z, e = Math.hypot(ex, ez); if (e < 1 || A.t <= 0 || !faunaHab(A.x + ex / e * 2, A.z + ez / e * 2) && A.f.mode !== 'water') { A.st = 'idle'; A.t = 1 + Math.random() * 3; break; } A.h = turn(A.h, Math.atan2(ez, ex), dt * 4); sp = A.f.sp * .28; break; }
      case 'alert': ty = .05; A.h = turn(A.h, Math.atan2(-dz, -dx), dt * 6); if (A.t <= 0 && d >= scare) { A.st = 'idle'; A.t = 1; } break;
      case 'flee': { let want = A.fh; if (A.f.mode === 'zig') want += Math.sin(A.ph * 5) * .9; if (A.water) { want = Math.atan2(A.water[1] - A.z, A.water[0] - A.x); }
        A.h = turn(A.h, want, dt * 7); sp = A.f.sp * (A.f.mode === 'water' && inWater(A.x, A.z) ? .5 : 1); if (A.t <= 0 && d > scare * 1.3) { A.st = 'idle'; A.t = 2; A.water = null; A.hx = A.x; A.hz = A.z; } break; }
      case 'climb': { const T2 = A.tree, ex = T2.x - A.x, ez = T2.z - A.z, e = Math.hypot(ex, ez); if (e > 1.4) { A.h = turn(A.h, Math.atan2(ez, ex), dt * 9); sp = A.f.sp * 1.1; } else { A.st = 'up'; A.cy = 0; A.ca = Math.atan2(-ez, -ex); A.t = 7 + Math.random() * 7; AU.sfx('rustle', .35); } break; }
      case 'up': { const T2 = A.tree, top = (A.n === 'quati' ? 4 : 6.5) * (T2.s || 1); A.cy = Math.min(top, A.cy + dt * (A.t > 1.5 ? 5 : -6)); if (A.t <= 1.5) A.cy = Math.max(0, A.cy - dt * 7);
        A.ca += dt * (A.cy < top && A.t > 1.5 ? 3.2 : .3); A.x = T2.x + Math.cos(A.ca) * 1.1; A.z = T2.z + Math.sin(A.ca) * 1.1; A.y = (T2.h || terrainH(T2.x, T2.z)) + A.cy; A.h = A.ca + Math.PI / 2;
        A.o.position.set(A.x, A.y, A.z); A.o.rotation.set(0, -A.h, A.cy > .3 && A.cy < top - .1 ? Math.PI / 2.4 : 0); if (A.t <= 0 && d > scare) { A.st = 'idle'; A.t = 1; A.o.rotation.set(0, 0, 0); A.hx = A.x + 3; A.hz = A.z; } continue; }
      case 'dead': roll = Math.PI / 2; if (A.t <= 0 && d > scare) { A.st = 'idle'; A.t = 1; } break;
      case 'dig': ty = -(2.2 - A.t) * .5; if (A.t <= 0) { A.gone = true; A.o.visible = false; } break;
      case 'fly': { A.fy = Math.min(9, A.fy + dt * 10); A.h = turn(A.h, A.fh, dt * 3); sp = A.f.sp * 2.2; ty = A.fy * Math.sin(Math.min(1, A.t / 2.6) * Math.PI) + 1; if (A.t <= 0) { A.st = 'idle'; A.t = 2; A.hx = A.x; A.hz = A.z; } break; }
    }
    if (sp) { const nx = A.x + Math.cos(A.h) * sp * dt, nz = A.z + Math.sin(A.h) * sp * dt; if (A.f.mode === 'water' || A.st === 'fly' || (!inWater(nx, nz) && !isRoad(nx, nz) || A.st === 'flee')) { A.x = nx; A.z = nz; } else A.h += 1.5; }
    const sw = A.f.mode === 'water' && inWater(A.x, A.z); A.y = sw ? -.6 : terrainH(A.x, A.z);
    let hop = 0; if (sp > 0 && A.st !== 'fly') { const fr = A.f.mode === 'zig' || A.n === 'esquilo' ? 9 : A.f.mode === 'bound' ? 4.5 : 7, amp = A.f.mode === 'zig' || A.n === 'esquilo' ? .5 : A.f.mode === 'bound' && A.st === 'flee' ? 1.4 : .08; hop = Math.abs(Math.sin(A.ph * fr)) * amp * (A.st === 'flee' ? 1 : .4); }
    const vv9 = !!KIT['an_' + A.n]; if (vv9) { hop = 0; if (A.st === 'graze' || A.st === 'alert') ty = 0; A.o.userData.est = A.st === 'graze' ? 'pasta' : A.st === 'alert' ? 'alerta' : A.st === 'dead' ? 'morto' : A.st === 'dig' ? 'fareja' : null; A.o.userData.voa = A.st === 'fly' ? true : null; } A.rl = (A.rl || 0) + (roll - (A.rl || 0)) * Math.min(1, dt * 5); A.o.position.set(A.x, A.y + hop + ty, A.z); A.o.rotation.set(vv9 ? A.rl : roll, -A.h, vv9 ? 0 : A.st === 'graze' ? -.18 : A.st === 'alert' ? .08 : 0);
    if (fast && d < 3 && A.st !== 'up') { A.x += dx / d * 4; A.z += dz / d * 4; }
  }
}
function turn(a, b, k) { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + Math.max(-k, Math.min(k, d)); }

/* ================= 🚆 TREM, 🚌 ÔNIBUS, 🚕 TÁXI, 🐄 FEIRA DE ANIMAIS, FRETES E BICHOS NAS FAZENDAS (modelos feitos no Blender) ================= */
const GLB = {}, GLL = new GLTFLoader();
function glb(n) { if (KIT['an_' + n] && !GLB[n]) { const g = new THREE.Group(); g.add(kmesh('an_' + n)); GLB[n] = Promise.resolve(g); } return GLB[n] || (GLB[n] = new Promise((ok, no) => GLL.load('js3d/models/' + n + '.json', g => ok(g.scene), undefined, no))); }
function mdl(n, s = 1, shadow = true) { const g = new THREE.Group(); glb(n).then(sc => { const o = sc.clone(true); o.scale.setScalar(s); o.traverse(m => { if (m.isMesh) { m.castShadow = shadow; m.receiveShadow = true; } }); g.add(o); }).catch(() => { box(g, 3 * s, 2 * s, 2 * s, '#c9a063', 0, 0, 0); }); return g; }
const IMGB = k => `<img src="img/${k}.webp" alt="" style="width:30px;height:30px;object-fit:contain;vertical-align:middle;margin:-6px 4px -6px -4px">`;
/* ---- bichos nas fazendas e o lago de criação ---- */
function farmLife(g, f, side) {
  const an = f.an || {}, list = ['vaca', 'cavalo', 'cabra', 'ovelha', 'porco', 'galinha', 'pato'], sz = { vaca: .95, cavalo: .9, cabra: .85, ovelha: .9, porco: .9, galinha: .9, pato: .8 };
  const z0 = -side * 12, z1 = -side * 52; let k = 0;
  list.forEach(t => { for (let i = 0; i < Math.min(5, an[t] || 0); i++, k++) { const o = mdl(t, sz[t]); const a = { n: t, o, g, x: -48 + Math.random() * 40, z: Math.min(z0, z1) + Math.random() * Math.abs(z1 - z0), tx: 0, tz: 0, w: Math.random() * 3, sp: t === 'galinha' || t === 'pato' ? 2.2 : 1.4, bx: [-50, -8], bz: [Math.min(z0, z1), Math.max(z0, z1)] }; o.position.set(a.x, 0, a.z); g.add(o); (G.farmAn = G.farmAn || []).push(a); } });
  if (k) { const fm = mat('fence'); [[-29, z0], [-29, z1]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(44, 1.2, .3), fm); m.position.set(x, .9, z); g.add(m); }); }
  if (f.lago) { const lx = 30, lz = -side * 40, wm = new THREE.Mesh(new THREE.CircleGeometry(13, 28), std({ color: '#3f93cf', transparent: true, opacity: .72, roughness: .1 })); wm.rotation.x = -Math.PI / 2; wm.position.set(lx, .5, lz); g.add(wm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(13.3, .7, 5, 28), mat('rock', { color: '#9a958a' })); rim.rotation.x = Math.PI / 2; rim.position.set(lx, .4, lz); g.add(rim);
    const bed = new THREE.Mesh(new THREE.CircleGeometry(13, 28), mat('lakeBed', { color: '#2b4a3a' })); bed.rotation.x = -Math.PI / 2; bed.position.set(lx, -.4, lz); g.add(bed);
    Object.entries(f.lago).forEach(([sp, n]) => { for (let i = 0; i < Math.min(4, n); i++) { const o = mdl('peixe_' + sp, .9, false); g.add(o); (G.farmFish = G.farmFish || []).push({ o, g, cx: lx, cz: lz, r: 3 + Math.random() * 8, a: Math.random() * 6, w: (.4 + Math.random() * .5) * (Math.random() < .5 ? 1 : -1), y: -.3 + Math.random() * .4 }); } });
    label(g, lx, 8, lz, '🐟', 'Lago de criação', '', .55); }
}
function farmLifeStep(dt) {
  const c = G.car;
  (G.farmAn || []).forEach(a => { if (Math.abs(a.g.position.x - c.x) > 400 || Math.abs(a.g.position.z - c.z) > 400) return;
    if (a.w > 0) { a.w -= dt; if (a.w <= 0) { a.tx = a.bx[0] + Math.random() * (a.bx[1] - a.bx[0]); a.tz = a.bz[0] + Math.random() * (a.bz[1] - a.bz[0]); } return; }
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); if (d < .4) { a.w = 2 + Math.random() * 6; return; } const s = Math.min(d, a.sp * dt); a.x += dx / d * s; a.z += dz / d * s;
    a.o.position.set(a.x, 0, a.z); { const h = Math.atan2(-dz, dx) - a.o.rotation.y; a.o.rotation.y += Math.atan2(Math.sin(h), Math.cos(h)) * Math.min(1, dt * 3); } });
  (G.farmFish || []).forEach(f => { f.a += f.w * dt; const x = f.cx + Math.cos(f.a) * f.r, z = f.cz + Math.sin(f.a) * f.r; f.o.position.set(x, f.y + Math.sin(G.t * 2 + f.r) * .1, z); f.o.rotation.y = Math.atan2(-Math.cos(f.a) * f.w, -Math.sin(f.a) * f.w); });
}
/* ---- 🐄 Feira de Animais na estrada da roça ---- */
function feiraAnimais(root) {
  const hw = G.hw, [x, z] = hw[5], fz = z - (T / 2 + 70); G.feiraAn = { x, z: fz };
  box(root, 46, 10, 26, '#a8432a', x, 0, fz); gable(root, 46, 6, 26, '#5a3820', x, 10, fz); box(root, 46.4, 1.2, 26.4, '#f4f1ea', x, 7, fz, { shadow: false }); solid(x, fz, 46, 26);
  label(root, x, 24, fz, '🐄', 'Feira de Animais', 'animais, caminhões boiadeiros e fretes', 1.1);
  ['vaca', 'cavalo', 'porco', 'ovelha', 'cabra', 'galinha'].forEach((t, i) => { const px = x - 22 + i * 9, pz = fz + 22; const o = mdl(t, .9); o.position.set(px, 0, pz); o.rotation.y = Math.PI / 2; root.add(o); box(root, 8.4, 1.4, .3, '#f7f4ee', px, .2, pz + 4, { shadow: false }); });
  ['boiadeiro', 'aves'].forEach((t, i) => { const o = mdl(t, 1); o.position.set(x + 34, 0, fz - 6 + i * 14); root.add(o); solid(x + 34, fz - 6 + i * 14, 14, 4); });
  const px = x, pz = z - T / 2 - 6, m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🐄 ANIMAIS', '#f2c230') })); m.rotation.x = -Math.PI / 2; m.position.set(px, .36, pz); root.add(m);
  G.pads.push({ x: px, z: pz, r: 13, kind: 'feiraAn', name: 'Feira de Animais', emoji: '🐄' });
}
function startFrete(f) {
  const c = G.car; if (c.mode === 'foot') footOff(true); if (G.mis || G.own) { toast('Termine o que está fazendo primeiro', 1300); return; }
  G.own = { obj: c.obj, st: c.st, hp: c.hp, broke: c.broke, lost: c.lost }; G.root.remove(c.obj); const o = mdl(f.tk, 1); G.root.add(o); c.obj = o; o.userData.wheels = [];
  c.st = Object.assign({}, c.st, { maxv: .62, acc: .55, turn: .8 }); G.frete = f; AU.setEngine('v8', .5);
  const rp = G.pads.find(p => p.kind === 'regcity' && p.ci === f.ci); if (rp) gpsGo({ x: rp.x, z: rp.z, n: 'Prefeitura de ' + G.D.reg.cities[f.ci].n, e: '🚚' }, true);
  toast(`🚚 Leve ${f.n} animais até a prefeitura de ${G.D.reg.cities[f.ci].n}. Siga o GPS!`, 2600); G.placeH = null;
}
function endFrete(ok) { if (!G.frete) return; const f = G.frete; if (ok) { const r = H.aniAct('give', f.id); toast(r.msg || '', 2400); AU.sfx('coin'); } else { H.aniAct('drop', f.id); toast('Frete cancelado.', 1400); } G.frete = null; restoreVehicle(); G.placeH = null; try { gpsOff(); } catch (e) { } }
/* ---- 🚆 trem elevado: estações definidas, horários e embarque ---- */
const TRV = 42, TRDW = 12;
/* a linha do trem sobe para passar por cima do Trevo do Vale */ const TREVO = 2480, trevoY = z => { const u = clamp((620 - Math.abs(z - TREVO)) / 380, 0, 1); return 15 * u * u * (3 - 2 * u); }, sobeT = m => { if (!m) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + trevoY(a.getZ(i))); a.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); };
function trilhos(root, D) {
  const L = G.L, H0 = L.H0, pts = []; for (let z = H0 + 80; z <= L.rodZ1 - 60; z += 20) pts.push(new THREE.Vector3(L.hx(z) + 34, 13 + trevoY(z), z)); G.railPts = pts;
  const Ls = [0]; for (let i = 1; i < pts.length; i++) Ls.push(Ls[i - 1] + pts[i].distanceTo(pts[i - 1])); G.railL = Ls;
  const tm = std({ map: canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#7a6a5a'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3820'; for (let y = 0; y < h; y += 16) c.fillRect(6, y, w - 12, 7); c.fillStyle = '#c9ccd0'; c.fillRect(16, 0, 4, h); c.fillRect(w - 20, 0, 4, h); }, true) });
  const p2 = pts.map(p => [p.x, p.z]); sobeT(ribbon(root, p2, 8, tm, 13, 16)); sobeT(ribbon(root, p2, 9, mat('viaBot', { color: '#a8a39a', side: THREE.DoubleSide }), 12.4));
  const pil = new THREE.InstancedMesh(geo('pil', () => new THREE.BoxGeometry(1.8, 12.4, 1.8).translate(0, 6.2, 0)), mat('pilar', { color: '#c9c4b6' }), Math.ceil(pts.length / 2)); let k = 0; for (let i = 0; i < pts.length; i += 2) { const dz9 = Math.abs(pts[i].z - TREVO); if (naRua(pts[i].x, pts[i].z, 1) || dz9 < 180 && !(dz9 > 40 && dz9 < 60 || dz9 > 90 && dz9 < 128)) continue; _cm.makeScale(1, 1 + trevoY(pts[i].z) / 12.4, 1).setPosition(pts[i].x, 0, pts[i].z); pil.setMatrixAt(k++, _cm); G.circ.push({ x: pts[i].x, z: pts[i].z, r: 1.3 }); } pil.count = k; root.add(pil);
  // estações
  const T2 = D.trem || { st: ['main', 'c0', 'c4', 'res'], req: {} }, st = [];
  const add = (id, n, z, open) => { let bi = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.abs(p.z - z); if (d < bd) { bd = d; bi = i; } }); const p = pts[bi]; st.push({ id, n, s: Ls[bi], p, open });
    const sx = p.x + 8; box(root, 8, 1, 50, '#d8d2c4', sx, 12.2, p.z); box(root, 9, .6, 52, '#2b8fd1', sx - 1, 19, p.z, { shadow: false }); [-22, 0, 22].forEach(dz => box(root, .5, 6, .5, '#5a5f66', sx + 3.5, 13, p.z + dz, { shadow: false }));
    box(root, 6, 19, 6, '#e9e4d8', sx + 6, 0, p.z + 30); solid(sx + 6, p.z + 30, 6, 6); label(root, sx, 27, p.z, '🚉', 'Estação ' + n, open ? 'trem para nas linhas' : '🏗️ em obra', 1);
    if (!open) { const sc = new THREE.Group(); sc.position.set(sx, 0, p.z); root.add(sc); scaffold(sc, 10, 16, {}); }
    const px = p.x - 14 + 0, pz = p.z + 30, m = new THREE.Mesh(new THREE.PlaneGeometry(10, 26), std({ map: padTex(open ? '🚉 TREM' : '🏗️ OBRA', open ? '#2b8fd1' : '#9aa7ad') })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(px, .37, pz); root.add(m);
    if (open) G.pads.push({ x: px, z: pz, r: 11, kind: 'trem', so: st[st.length - 1], name: 'Estação ' + n, emoji: '🚉' }); };
  add('main', 'Central', H0 + 130, true);
  for (let i = 0; i < L.nC; i++) { const id = 'c' + i; if (T2.st.includes(id) || T2.req[id]) add(id, D.reg.cities[i].n, L.citiesZ[i] + 10, T2.st.includes(id)); }
  add('res', 'Reserva Ecológica', L.rodZ1 - 140, true);
  G.stations = st.filter(s => s.open).sort((a, b) => a.s - b.s); G.pads.forEach(p => { if (p.kind === 'trem') p.st = G.stations.indexOf(p.so); });
  // dois trens: um sai da Central e outro da Reserva
  G.trains = [0, 1].map(j => { const g = new THREE.Group(); root.add(g); const cars = ['locomotiva', 'vagao', 'vagao', 'vagao_carga'].map(n => { const o = mdl(n, 1.25); g.add(o); return o; }); const S0 = G.stations, s0 = j ? S0[S0.length - 1] : S0[0]; return { g, cars, s: s0.s, dir: j ? -1 : 1, v: 0, dwell: 6 + j * 20, at: j ? S0.length - 1 : 0, last: s0, col: j }; });
}
function railAt(s) { const P = G.railPts, Ls = G.railL; s = clamp(s, 0, Ls[Ls.length - 1]); let lo = 0, hi = Ls.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Ls[m] <= s) lo = m; else hi = m; } const k = (s - Ls[lo]) / Math.max(1e-6, Ls[hi] - Ls[lo]); return { p: P[lo].clone().lerp(P[hi], k), t: P[hi].clone().sub(P[lo]).normalize() }; }
function nextStop(tr) { const S0 = G.stations; if (tr.dir > 0) return S0.find(s => s.s > tr.s + .01 && s !== tr.last) || null; for (let i = S0.length - 1; i >= 0; i--) if (S0[i].s < tr.s - .01 && S0[i] !== tr.last) return S0[i]; return null; }
function trainStep(dt) {
  if (!G.trains) return; const lin = AB.MQ.naLinha() && !G.trainRide; for (const tr of G.trains) tr.g.visible = !lin; if (lin) return; // o trem do jogador está nos trilhos: a linha fica livre para ele
  G.trains.forEach(tr => {
    if (tr.dwell > 0) { tr.dwell -= dt; tr.v = 0; if (tr.dwell <= 0) { const n = nextStop(tr); if (!n) { tr.dir *= -1; } AU.sfx && tr === (G.trainRide && G.trainRide.tr) && AU.sfx('join'); } }
    else { const n = nextStop(tr); if (!n) { tr.dir *= -1; tr.dwell = 3; } else { const d = Math.abs(n.s - tr.s); tr.v = Math.min(TRV, Math.sqrt(2 * 7 * d) + 1.5); tr.s += tr.dir * Math.min(d, tr.v * dt); if (Math.abs(n.s - tr.s) < .05) { tr.s = n.s; tr.at = G.stations.indexOf(n); tr.last = n; tr.dwell = TRDW; } } }
    tr.cars.forEach((o, i) => { const q = railAt(tr.s - tr.dir * i * 13), yaw = Math.atan2(-q.t.z, q.t.x) + (tr.dir < 0 ? Math.PI : 0); o.position.set(q.p.x, q.p.y + .15, q.p.z); o.rotation.order = 'YZX'; o.rotation.set(0, yaw, Math.asin(clamp(q.t.y, -.5, .5)) * (tr.dir < 0 ? -1 : 1)); });
  });
  const R = G.trainRide; if (R) { const tr = R.tr; if (tr.dwell > 0 && G.stations[tr.at] === R.dest && Math.abs(tr.s - R.dest.s) < 1) { const pad = G.pads.find(p => p.kind === 'trem' && G.stations[p.st] === R.dest); arriveAt(pad ? pad.x + 6 : R.dest.p.x - 10, pad ? pad.z : R.dest.p.z, `🚉 Chegou em ${R.dest.n}! Toque 🚶 para chamar seu carro.`); G.trainRide = null; } }
}
function etaTxt(st) { const out = []; G.trains.forEach(tr => { let d; const S0 = G.stations, end = tr.dir > 0 ? S0[S0.length - 1].s : S0[0].s; if ((st.s - tr.s) * tr.dir >= -1) d = Math.abs(st.s - tr.s); else d = Math.abs(end - tr.s) + Math.abs(end - st.s);
    const stops = S0.filter(s => s !== st && ((s.s - tr.s) * tr.dir > 0) && Math.abs(s.s - tr.s) < d).length, sec = Math.round(d / (TRV * .8) + stops * TRDW + Math.max(0, tr.dwell));
    out.push({ tr, sec, here: tr.dwell > 0 && Math.abs(tr.s - st.s) < 1, dir: (st.s - tr.s) * tr.dir >= -1 ? tr.dir : -tr.dir }); }); return out; }
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
/* ---- 🚌 ônibus: pontos na rodovia ---- */
function busStops(root, D) {
  const L = G.L, stops = [{ n: 'Central', z: L.H0 + 160, sd: -1 }]; for (let i = 0; i < L.nC; i++) { const c = L.city(i); stops.push({ n: D.reg.cities[i].n, z: c.zc + 40, sd: c.sd, ci: i }); }
  G.busStops = stops; stops.forEach((s, i) => { s.x = L.hx(s.z) + s.sd * (T / 2 + 8); box(root, 8, .4, 4, '#3b3b44', s.x + s.sd * 4, 6, s.z); [-3.5, 3.5].forEach(d => box(root, .4, 6, .4, '#5a5f66', s.x + s.sd * 5.5, 0, s.z + d, { shadow: false })); box(root, .3, 4, 7, '#bfe4f7', s.x + s.sd * 6, 1, s.z, { shadow: false }); G.circ.push({ x: s.x + s.sd * 5.5, z: s.z - 3.5, r: .5 }, { x: s.x + s.sd * 5.5, z: s.z + 3.5, r: .5 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 22), std({ map: padTex('🚌 ÔNIBUS', '#f2c230') })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(s.x, .37, s.z); root.add(m);
    G.pads.push({ x: s.x, z: s.z, r: 9, kind: 'bus', bi: i, name: 'Ponto de ônibus · ' + s.n, emoji: '🚌' }); });
}
function busGo(to) { const c = G.car, from = G.pads.find(p => p.kind === 'bus' && Math.hypot(p.x - c.x, p.z - c.z) < 12), S2 = G.busStops[to]; if (!S2) return; const fare = 3 + Math.round(Math.abs(S2.z - c.z) / 900);
  if (!H.charge(fare, 'Passagem de ônibus')) { toast(`Falta dinheiro (💰${fare})`, 1300); return; } if (c.mode !== 'foot') footOn(); if (G.meW) G.meW.visible = false;
  const o = mdl('onibus', 1.3); G.root.add(o); G.busRide = { o, z: c.z, z1: S2.z, dir: Math.sign(S2.z - c.z) || 1, sp: 60, to: S2 }; G.camOv = busCam; toast(`🚌 Ônibus para ${S2.n}: boa viagem!`, 1800); G.placeH = null; }
function busCam(dt) { const B = G.busRide, L = G.L; B.z += B.dir * B.sp * dt; const x = L.hx(B.z) + (B.dir > 0 ? 6 : -6), x2 = L.hx(B.z + B.dir * 10) + (B.dir > 0 ? 6 : -6), yaw = Math.atan2(-(B.dir * 10), x2 - x);
  B.o.position.set(x, .3 + terrainH(x, B.z), B.z); B.o.rotation.y = yaw; const cam = W.cam; cam.position.lerp(new THREE.Vector3(x - (x2 - x) * 2.4, 10, B.z - B.dir * 24), Math.min(1, dt * 4)); cam.lookAt(x + (x2 - x) * 3, 3, B.z + B.dir * 30);
  if ((B.z1 - B.z) * B.dir <= 0) { G.root.remove(B.o); const S2 = B.to; G.busRide = null; G.camOv = null; arriveAt(S2.x + S2.sd * 6, S2.z, `🚌 Chegou em ${S2.n}!`); } }
/* ---- 🚕 táxi: chama em qualquer lugar a pé ---- */
function taxiDests() { const c = G.car, P = k => G.pads.find(p => p.kind === k), out = [];
  if (G.myFarm) out.push({ n: '🏡 Sua fazenda', x: G.myFarm.x, z: G.myFarm.z }); const of = P('oficina'); if (of) out.push({ n: '🏙️ Centro da cidade', x: of.x, z: of.z });
  [['fishmk', '🐟 Praia e Mercado do Peixe'], ['feiraP', '🧺 Feira Permanente'], ['feiraAn', '🐄 Feira de Animais'], ['pkgate', '🎡 Parque de diversões'], ['bshop', '🏡 Jardim Germine']].forEach(([k, n]) => { const p = P(k); if (p) out.push({ n, x: p.x, z: p.z }); });
  G.pads.filter(p => p.kind === 'regcity').map(p => ({ n: p.cityE + ' ' + p.cityName, x: p.x, z: p.z, d: Math.hypot(p.x - c.x, p.z - c.z) })).sort((a, b) => a.d - b.d).slice(0, 3).forEach(p => out.push(p));
  return out.filter(d => Math.hypot(d.x - c.x, d.z - c.z) > 60); }
function taxiCall() { const c = G.car; if (G.taxi) return; const o = AB.CB.rua('seda', '#f2c230', 'taxi') || mdl('taxi', 1.15); const sx = c.x - Math.cos(c.h) * 40, sz = c.z - Math.sin(c.h) * 40; o.position.set(sx, .3, sz); G.root.add(o); G.taxi = { o, ph: 'vem', x: sx, z: sz }; toast('🚕 Táxi a caminho…', 1300); AU.sfx('horn'); G.placeH = null; }
function taxiGo(i) { const d = G.taxiD && G.taxiD[i], c = G.car, X = G.taxi; if (!d || !X) return; const fare = 4 + Math.round(Math.hypot(d.x - c.x, d.z - c.z) / 150); if (!H.charge(fare, 'Corrida de táxi')) { toast(`Falta dinheiro (💰${fare})`, 1300); return; }
  X.ph = 'vai'; X.t = 2.6; X.d = d; if (G.meW) G.meW.visible = false; fade(true); toast(`🚕 Indo para ${d.n.replace(/^\S+ /, '')}… (💰${fare})`, 2200); G.placeH = null; }
function taxiStep(dt) { const X = G.taxi; if (!X) return; const c = G.car;
  if (X.ph === 'vem') { const dx = c.x + Math.sin(c.h) * 4 - X.x, dz = c.z - Math.cos(c.h) * 4 - X.z, d = Math.hypot(dx, dz); if (d < 1.5) { X.ph = 'espera'; G.taxiD = taxiDests(); G.placeH = null; AU.sfx('horn'); } else { const s = Math.min(d, 26 * dt); X.x += dx / d * s; X.z += dz / d * s; X.o.rotation.y = Math.atan2(-dz, dx); } X.o.position.set(X.x, .3 + terrainH(X.x, X.z), X.z); }
  else if (X.ph === 'vai') { X.t -= dt; const f = X.o.rotation.y; X.x += Math.cos(-f) * 30 * dt; X.z += Math.sin(-f) * 30 * dt; X.o.position.set(X.x, .3 + terrainH(X.x, X.z), X.z); if (X.t <= 0) { G.root.remove(X.o); const d = X.d; G.taxi = null; arriveAt(d.x + 6, d.z + 6, `🚕 Chegou: ${d.n}!`); fade(false); } } }
function fade(on) { if (!G.fadeEl) { const f = document.createElement('div'); f.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;transition:opacity .9s;pointer-events:none;z-index:4'; G.ui.root.appendChild(f); G.fadeEl = f; } setTimeout(() => { G.fadeEl.style.opacity = on ? .85 : 0; }, on ? 1100 : 0); }
function arriveAt(x, z, msg) { const c = G.car; if (c.mode !== 'foot') footOn(); c.x = x; c.z = z; c.v = 0; if (G.meW) G.meW.visible = true; G.camOv = null; W.cam.up.set(0, 1, 0); G.cp.set(x - 10, 8, z); toast(msg, 2600); AU.sfx('coin'); G.placeH = null; }
function trainCam(dt) { const R = G.trainRide, tr = R.tr, o = tr.cars[1], q = railAt(tr.s - tr.dir * 13), fwd = q.t.clone().multiplyScalar(tr.dir), side = new THREE.Vector3(-fwd.z, 0, fwd.x); const cam = W.cam;
  cam.position.set(q.p.x + side.x * 1.2 - fwd.x * 2, q.p.y + 3.6, q.p.z + side.z * 1.2 - fwd.z * 2); cam.lookAt(q.p.x + fwd.x * 30 + side.x * 22, q.p.y - 1, q.p.z + fwd.z * 30 + side.z * 22); }
/* ---- botões das faixas novas ---- */
function transBtns(p, pi) {
  let h = ''; const c = G.car;
  if (p.kind === 'trem') { const st = G.stations[p.st]; etaTxt(st).forEach(e => { const to = e.dir > 0 ? 'Reserva' : 'Central';
      if (e.here) { const dests = G.stations.filter(s => (s.s - st.s) * e.tr.dir > 0); dests.slice(0, 5).forEach(d => { const fare = 3 + Math.round(Math.abs(d.s - st.s) / 1000); h += `<button class="job" data-a="emb" data-i="${pi}" data-x="${G.trains.indexOf(e.tr)}|${G.stations.indexOf(d)}">${IMGB('locomotiva')}🎫 Embarcar para ${d.n} · 💰${fare}</button>`; }); }
      else h += `<button class="alt" disabled>🚆 Sentido ${to}: chega em ${mmss(e.sec)}</button>`; });
    const I = H.tremInfo ? H.tremInfo() : { st: [] }; G.stations.filter(s => s.id[0] === 'c' && s !== st).slice(0, st.id === 'main' ? 3 : 0).forEach(s => { h += `<button data-a="tr" data-i="${pi}" data-x="ship|${s.id.slice(1)}">${IMGB('vagao_carga')}📦 Despachar a produção para ${s.n}</button>`; });
    if (st.id[0] === 'c') h += `<button data-a="tr" data-i="${pi}" data-x="ship|${st.id.slice(1)}">${IMGB('vagao_carga')}📦 Vender a produção para compradores de ${st.n}</button>`; }
  else if (p.kind === 'bus') { const me2 = G.busStops[p.bi]; G.busStops.map((s, i) => ({ s, i, d: Math.abs(s.z - me2.z) })).filter(o => o.i !== p.bi).sort((a, b) => a.d - b.d).slice(0, 5).forEach(o => { h += `<button data-a="busgo" data-x="${o.i}">${IMGB('onibus')}🚌 Ir para ${o.s.n} · 💰${3 + Math.round(o.d / 900)}</button>`; }); }
  else if (p.kind === 'feiraAn') { const I = H.aniInfo(); if (G.frete) h += `<button class="red" data-a="frete" data-x="drop">✖ Cancelar o frete atual</button>`;
    Object.entries(I.ANI).forEach(([k, A]) => { const cp = I.caps[k]; h += cp.ok && I.a[k] < cp.cap ? `<button data-a="an" data-i="${pi}" data-x="buy|${k}">${IMGB(k)}${A[1]} · 💰${cp.c} <small>(${I.a[k]}/${cp.cap})</small></button>` : ''; });
    Object.entries(I.TRUCK).forEach(([k, T2]) => { if (!I.trk[k]) h += `<button class="alt" data-a="an" data-i="${pi}" data-x="truck|${k}">${IMGB(k)}${T2[1]} · 💰${T2[2]}</button>`; });
    if (!G.frete) I.frete.filter(f => f.who == null).slice(0, 3).forEach(f => { h += `<button class="${I.trk[f.tk] ? 'job' : 'alt'}" data-a="an" data-i="${pi}" data-x="take|${f.id}" ${I.trk[f.tk] ? '' : 'disabled'}>${IMGB(f.tk)}🚚 Frete: ${f.n} ${I.ANI[f.an][1].toLowerCase()}(s) → ${G.D.reg.cities[f.ci].n} · 💰${f.pay}</button>`; }); }
  return '<div class="w3grid">' + h + `<button class="alt" data-a="nao" data-i="${pi}">Agora não</button></div>`;
}
function transAct(a, i, x) {
  const c = G.car;
  if (a === 'tr') { const [op, arg] = String(x).split('|'); const r = H.tremAct(op, arg); toast(r.msg || '', 2600); AU.sfx(r.ok ? 'coin' : 'lose'); G.placeH = null; return true; }
  if (a === 'an') { const [op, arg] = String(x).split('|'); const r = H.aniAct(op, arg); toast(r.msg || '', 2400); AU.sfx(r.ok ? 'coin' : 'lose'); if (r.ok && op === 'take' && r.f) startFrete(r.f); G.placeH = null; return true; }
  if (a === 'frete') { endFrete(x === 'give'); return true; }
  if (a === 'busgo') { busGo(+x); return true; }
  if (a === 'taxi') { taxiCall(); return true; } if (a === 'taxigo') { taxiGo(+x); return true; } if (a === 'taxix') { if (G.taxi) { G.root.remove(G.taxi.o); G.taxi = null; } G.placeH = null; return true; }
  if (a === 'emb') { const [ti, si] = String(x).split('|').map(Number), tr = G.trains[ti], d = G.stations[si], st = G.stations[tr.at], fare = 3 + Math.round(Math.abs(d.s - st.s) / 1000); if (!H.charge(fare, 'Passagem de trem')) { toast(`Falta dinheiro (💰${fare})`, 1300); return true; }
    if (c.mode !== 'foot') footOn(); if (G.meW) G.meW.visible = false; G.trainRide = { tr, dest: d }; G.camOv = trainCam; toast(`🚆 Embarcou! Próxima parada… você desce em ${d.n}.`, 2400); AU.sfx('join'); G.placeH = null; return true; }
  if (a === 'desce') { const R = G.trainRide; if (!R) return true; if (R.tr.dwell > 0) { const st = G.stations[R.tr.at], pad = G.pads.find(p => p.kind === 'trem' && G.stations[p.st] === st); G.trainRide = null; arriveAt(pad ? pad.x + 6 : st.p.x - 10, pad ? pad.z : st.p.z, `🚉 Desceu em ${st.n}.`); } else toast('Espere o trem parar na estação', 1200); return true; }
  return false;
}
function rideHud() { if (G.trainRide) { const R = G.trainRide, n = nextStop(R.tr); return `<button class="alt" disabled>🚆 ${R.tr.dwell > 0 ? 'Parado em ' + G.stations[R.tr.at].n : 'Próxima: ' + (n ? n.n : '—')} · você desce em ${R.dest.n}</button>` + (R.tr.dwell > 0 ? `<button data-a="desce">🚪 Descer aqui</button>` : ''); }
  if (G.busRide) return `<button class="alt" disabled>🚌 Indo para ${G.busRide.to.n}</button><button data-a="busff">⏩ Acelerar</button>`;
  if (G.taxi && G.taxi.ph === 'espera') return '<div class="w3grid">' + (G.taxiD || []).map((d, i) => `<button data-a="taxigo" data-x="${i}">${d.n} · 💰${4 + Math.round(Math.hypot(d.x - G.car.x, d.z - G.car.z) / 150)}</button>`).join('') + `<button class="alt" data-a="taxix">Dispensar o táxi</button></div>`;
  if (G.taxi) return `<button class="alt" disabled>🚕 ${G.taxi.ph === 'vem' ? 'Táxi chegando…' : 'A caminho…'}</button>`;
  return ''; }

/* ================= RIO, BARCOS, VOOS, MOTOS, BICICLETAS, LUZ, SEMÁFOROS E POLÍCIA ================= */
function inWater(x, z) {
  const L = G.L; if (!L) return false; { const w = AB.LE.agua(x, z); if (w != null) return w; const o = AB.OE.agua(x, z); if (o != null) return o; } if (inOcean(x, z)) return true; if (!baixo() && ponteH(x, z) != null) return false;
  if (z >= L.rz0 - 6 && z <= L.rEnd + 6) { const i = clamp(Math.round((z - L.rz0) / 20), 0, L.river.length - 1); if (Math.abs(L.river[i][0] - x) < 15) return true; }
  if (Math.hypot(x - L.lake.x, z - L.lake.z) < L.lake.r - 3) return true;
  const W0 = G.D.CN * T; if (x > W0 + 12 && x < W0 + 146 && z < G.D.rows * T + 76) return true;
  return false;
}
function rio(root, D) {
  const L = G.L, wm = std({ color: '#3f93cf', roughness: .12, metalness: .25, transparent: true, opacity: .93 });
  ribbon(root, L.river, 48, mat('riverBank', { color: '#d9c48e' }), .05);
  const w = ribbon(root, L.river, 32, wm, .13); G.riverMesh = w; G.riverPts = L.river;
  // cais: rua até a beira do rio, píer e faixa para alugar barco
  const asp = mat('regAsp', { color: '#6d7076', roughness: .85 });
  L.docks.forEach(d => {
    if (d.id === 'main') { ribbon(root, [[20, L.H0], [20, d.z]], T, asp, .19); ribbon(root, [[d.x, d.z], [20, d.z]], T, asp, .2); G.roadsAx.push({ v: true, c: 20, a: L.H0 - 20, b: d.z, nowalk: true }, { v: false, c: d.z, a: d.x, b: 20, nowalk: true }); }
    else if (d.road) { ribbon(root, [[d.road[1], d.z], [d.road[0], d.z]], T, asp, .2); G.roadsAx.push({ v: false, c: d.z, a: Math.min(d.road[0], d.road[1]), b: Math.max(d.road[0], d.road[1]), far: true }); }
    const wx = d.id === 'res' ? L.lake.x + 22 : L.rx(d.z), wz = d.id === 'res' ? L.lake.z - 28 : d.z; d.wx = wx; d.wz = wz;
    const pier = box(root, Math.abs(d.x - wx) + 4, 1, 6, '#8a6a44', (d.x + wx) / 2, .2, wz); pier.castShadow = false;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('🚤 CAIS', '#29d3ff') })); m.rotation.x = -Math.PI / 2; m.position.set(d.x + 8, .38, d.z); root.add(m);
    G.pads.push({ x: d.x + 8, z: d.z, r: 14, kind: 'cais', dock: d, name: d.n + (d.ci != null ? ' de ' + G.D.reg.cities[d.ci].n : ''), emoji: '🚤' });
    const bt = boatModel('#f4f4f4'); bt.position.set(wx, .3, wz + 10); bt.rotation.y = Math.PI / 2; root.add(bt); G.anim.push(t => { bt.position.y = .3 + Math.sin(t * 1.6 + d.z) * .15; });
  });
  label(root, L.rx(L.rz0 + 600) - 40, 30, L.rz0 + 600, '🛶', 'Rio Grande', 'liga as cidades até a reserva', 1.4);
  // barcos passeando
  G.boats = []; for (let i = 0; i < 5; i++) { const b = boatModel(['#c8202a', '#2b5fb8', '#f2c230', '#2f9a4c', '#f4f4f4'][i]); root.add(b); G.boats.push({ o: b, s: 300 + i * (L.river.length * 20 - 600) / 5, d: i % 2 ? 1 : -1, v: 22 + i * 3 }); }
}
function boatStep(dt) {
  if (!G.boats || G.frame % 2) return; const R = G.L.river, n = R.length;
  G.boats.forEach(b => { b.s += b.d * b.v * dt * 2; if (b.s > (n - 2) * 20) { b.d = -1; } if (b.s < 40) b.d = 1; const i = clamp(Math.floor(b.s / 20), 0, n - 2), f = b.s / 20 - i, x = R[i][0] + (R[i + 1][0] - R[i][0]) * f + b.d * 6, z = R[i][1] + (R[i + 1][1] - R[i][1]) * f;
    b.o.position.set(x, .3 + Math.sin(G.t * 2 + b.s) * .15, z); b.o.rotation.y = -Math.atan2(R[i + 1][1] - R[i][1], R[i + 1][0] - R[i][0]) + (b.d < 0 ? Math.PI : 0); b.o.visible = Math.abs(z - G.car.z) < 1500; });
}
/* modelos novos */
/* moto e bicicleta do Blender, com cada parte separada: servem na rua e na garagem */
function duasRodas(k, color, xs, r0) { if (!KIT['gd_' + k + '_q'] || !KIT['gd_' + k + '_r']) return null; const r = new THREE.Group(), g = new THREE.Group(), pts = {}, L = k === 'moto' ? { _qd: 'q', motor: 'm', _tan: 't', _ban: 'b', _gui: 'g' } : k === 'motoe' ? { _qd: 'q', motor: 'm', _tan: 't', _ban: 'b', _gui: 'g' } : k === 'scoo' ? { _qd: 'q', motor: 'm', _ban: 'b', _gui: 'g' } : { _qd: 'q', _cor: 'c', _ban: 'b', _gui: 'g' }; r.add(g); for (const i in L) { const m = new THREE.Mesh(tinted(`gd_${k}_${L[i]}`, color), KM); m.castShadow = true; m.userData.noMerge = true; g.add(m); pts[i] = m; if (i === '_gui') g.userData.gui9 = { ponta: GE.pontas(m.geometry), o: m }; } r.userData.wheels = xs.map(x => { const w = new THREE.Group(), m = new THREE.Mesh(KIT[`gd_${k}_r`], KM); m.castShadow = true; m.userData.noMerge = true; w.add(m); w.position.set(x, r0, 0); w.rotation.order = 'YXZ'; w.userData.r = r0; g.add(w); return w; }); r.userData.pts = pts; r.g9 = g; return r; }
function motoModel(color, tp = 'moto') {
  { const n = tp === 'scoo' ? duasRodas('scoo', color, [1.45, -1.35], .55) : duasRodas(tp, color, [1.7, -1.7], .75); if (n) { const g = n.g9, rider = person(g, '#2b2b2b', 'dirige', { tipo: 'Homem magro' }); rider.position.set(-.7, 1.05, 0); rider.scale.setScalar(.92); rider.rotation.y = Math.PI / 2; rider.userData.capM = 1; if (rider.userData.gente) { rider.userData.gente.L.cha = 'capacete'; GE.veste(rider.userData.gente); rider.userData.gente.vola = g.userData.gui9; } g.userData.motoG = 1; return n; } }
  const r = new THREE.Group(), g = new THREE.Group(); r.add(g); const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .5, roughness: .3, clearcoat: 1 }), dark = mat('motoD', { color: '#1b1b1f' }), chrome = mat('chr', { color: '#d8d8dc', metalness: 1, roughness: .15 });
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  b(3.4, .5, .5, dark, 0, 1.2, 0); b(1.6, .9, 1, paint, .5, 1.9, 0); b(1.4, .3, .9, dark, -.7, 1.9, 0); b(.2, 1.6, .2, chrome, 1.6, 1.8, 0); b(.2, .2, 1.6, chrome, 1.5, 2.6, 0); b(1.2, .3, .3, chrome, -1.2, .9, .4);
  const rider = person(g, '#2b2b2b', 'dirige', { tipo: 'Homem magro' }); rider.position.set(-.7, 1.05, 0); rider.scale.setScalar(.92); rider.rotation.y = Math.PI / 2; const hel = new THREE.Mesh(geo('helm', () => new THREE.SphereGeometry(.8, 10, 8)), paint); hel.position.set(-.5, 5.3, 0); g.add(hel); hel.visible = false; rider.userData.capM = 1; if (rider.userData.gente) { rider.userData.gente.L.cha = 'capacete'; GE.veste(rider.userData.gente); } g.userData.motoG = 1;
  return wheels(r, g, [[1.7, 0], [-1.7, 0]], .75, 0);
}
function bikeModel(color) {
  { const n = duasRodas('bike', color, [1.3, -1.3], .8); if (n) { const g = n.g9, rider = person(g, color === '#f2c230' ? '#2b5fb8' : '#f2c230'); rider.position.set(-.75, .95, 0); rider.scale.setScalar(.92); rider.rotation.y = Math.PI / 2; if (rider.userData.gente) { rider.userData.gente.pose = 'dirige'; rider.userData.gente.vola = g.userData.gui9; } return n; } }
  const r = new THREE.Group(), g = new THREE.Group(); r.add(g); const pm = mat('bike' + color, { color, metalness: .4, roughness: .4 });
  const b = (w, h, d, x, y, z, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pm); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
  b(2.6, .18, .18, 0, 1.5, 0, .25); b(1.7, .18, .18, -.6, 1.2, 0, -.6); b(.18, 1.3, .18, .9, 1.7, 0); b(.18, .18, 1.3, .9, 2.4, 0); b(.9, .2, .5, -.6, 2.1, 0);
  const rider = person(g, color === '#f2c230' ? '#2b5fb8' : '#f2c230'); rider.position.set(-.75, .95, 0); rider.scale.setScalar(.92); rider.rotation.y = Math.PI / 2; if (rider.userData.gente) rider.userData.gente.pose = 'dirige';
  return wheels(r, g, [[1.3, 0], [-1.3, 0]], .8, 0);
}
function boatModel(color) {
  const g = new THREE.Group(), hull = new THREE.Mesh(new THREE.BoxGeometry(9, 1.6, 3.8), mat('hull' + color, { color })); hull.position.y = .8; hull.castShadow = true; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4), mat('hull' + color, { color })); bow.position.set(5.6, .9, 0); bow.scale.set(1, .55, 1); g.add(bow);
  const st = new THREE.Mesh(new THREE.BoxGeometry(9.1, .4, 3.9), mat('hullS', { color: '#2b5fb8' })); st.position.y = .5; g.add(st);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), mat('cab', { color: '#f4f1ea' })); cab.position.set(-.8, 2.4, 0); g.add(cab);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.1, 2.4), mat('glassB', { color: '#1d3a5a', roughness: .1 })); ws.position.set(.55, 2.5, 0); g.add(ws);
  const mo = new THREE.Mesh(new THREE.BoxGeometry(1, 1.6, 1), mat('motoD', { color: '#1b1b1f' })); mo.position.set(-4.8, 1.2, 0); g.add(mo);
  g.userData.wheels = []; return g;
}
function heliModel() {
  const g = new THREE.Group(), bm = mat('heliB', { color: '#c8202a', roughness: .4, metalness: .3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), bm); body.scale.set(1.4, 1, 1); body.position.y = 3.2; body.castShadow = true; g.add(body);
  const gl = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('heliG', { color: '#1d3a5a', roughness: .05 })); gl.rotation.z = -Math.PI / 2; gl.position.set(1.6, 3.4, 0); gl.scale.set(.8, 1, 1); g.add(gl);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(7, .7, .7), bm); tail.position.set(-6, 3.8, 0); g.add(tail); const fin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, .3), bm); fin.position.set(-9.4, 4.6, 0); g.add(fin);
  [-1.3, 1.3].forEach(z => { const s = new THREE.Mesh(new THREE.BoxGeometry(6, .3, .3), mat('chr', { color: '#d8d8dc' })); s.position.set(0, .4, z); g.add(s); });
  const rot = new THREE.Group(); rot.position.y = 6; [0, Math.PI / 2].forEach(a => { const bl = new THREE.Mesh(new THREE.BoxGeometry(16, .15, .7), mat('motoD', { color: '#1b1b1f' })); bl.rotation.y = a; rot.add(bl); }); g.add(rot);
  const tr = new THREE.Mesh(new THREE.BoxGeometry(.2, 3, .3), mat('motoD')); tr.position.set(-9.6, 4.4, .4); g.add(tr);
  g.userData = { wheels: [], rotor: rot, trotor: tr }; return g;
}
function planeModel() {
  const g = new THREE.Group(), bm = mat('planeW', { color: '#f4f1ea', roughness: .4 });
  const f = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.1, 16, 14).rotateZ(Math.PI / 2), bm); f.position.y = 2.6; f.castShadow = true; g.add(f);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.4, 14).rotateZ(-Math.PI / 2), bm); nose.position.set(9.2, 2.6, 0); g.add(nose);
  const w = new THREE.Mesh(new THREE.BoxGeometry(3.4, .35, 20), mat('planeS', { color: '#2b5fb8' })); w.position.set(1, 2.4, 0); w.castShadow = true; g.add(w);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(2, .3, 7), mat('planeS')); t1.position.set(-7, 2.8, 0); g.add(t1); const t2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, .3), mat('planeS')); t2.position.set(-7.2, 4.2, 0); g.add(t2);
  const pr = new THREE.Group(); pr.position.set(10.5, 2.6, 0); const bl = new THREE.Mesh(new THREE.BoxGeometry(.2, 5, .5), mat('motoD', { color: '#1b1b1f' })); pr.add(bl); g.add(pr);
  [[2, -2], [2, 2], [-6, 0]].forEach(([a, b2]) => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .4, 10).rotateX(Math.PI / 2), mat('motoD')); wh.position.set(a, .6, b2); g.add(wh); });
  g.userData = { wheels: [], rotor: pr, prop: true }; return g;
}
const RIDE = { barco: { n: 'barco', e: '🚤', cost: 10, maxv: .85, acc: .7, turn: .7, mode: 'boat' }, heli: { n: 'helicóptero', e: '🚁', cost: 30, maxv: 1.45, acc: .9, turn: 1, mode: 'fly', alt: 55 }, aviao: { n: 'avião', e: '✈️', cost: 60, maxv: 2.6, acc: .8, turn: .55, mode: 'fly', alt: 120, minv: 34 } };
function startRide(kind, pad) {
  if (kind === 'heli') { AB.VO.inicia('heli', null, { pr: 30 }); return; } if (kind === 'aviao') { AB.VO.act('vhan', AB.VO.deLeg(pad)); return; } const R = RIDE[kind], c = G.car; if (G.mis) { toast('Termine o trabalho primeiro', 1300); return; }
  if (!H.charge(R.cost, `Aluguel de ${R.n}`)) { toast(`Falta dinheiro (💰${R.cost})`, 1500); return; }
  G.rideFrom = { x: c.x, z: c.z, h: c.h }; swapVehicle(kind); G.ride = kind; c.mode = R.mode; c.alt = 0; c.altT = R.alt || 0;
  c.st = { maxv: R.maxv, acc: R.acc, turn: R.turn, grip: 1, drift: kind === 'barco' ? 1.4 : .3, off: 1, turbo: { mult: 0, dur: 0, rech: 1 } };
  if (kind === 'barco') { const d = pad.dock; teleport(d.wx, d.wz, d.id === 'res' ? -Math.PI / 2 : Math.PI / 2); AU.setEngine('l4', .3); toast('🚤 Navegue pelo rio! Atraque em qualquer cais 🚤', 2400); }
  else { AU.setEngine(kind === 'heli' ? 'rotativo' : 'v8', .5); toast(kind === 'heli' ? '🚁 Decolando! Voe para onde quiser e pouse em qualquer lugar' : '✈️ Decolando! Pouse em um aeroporto (cidade ou Nova Aurora)', 2600); }
  AU.sfx('join'); G.placeH = null;
}
function endRide(x, z, h) { const c = G.car; restoreVehicle(); c.mode = null; c.alt = 0; G.ride = null; teleport(x, z, h == null ? c.h : h); G.placeH = null; AU.sfx('land'); }
function rideBtns() {
  const c = G.car, k = G.ride; let h = ''; if (k === 'meubarco') return AB.agBt(); if (k === 'pesca') return fishBtns();
  if (k === 'barco') { const d = G.L.docks.find(d => Math.hypot(d.wx - c.x, d.wz - c.z) < 46); h = d ? `<button data-a="land" data-x="dock:${d.id}">⚓ Atracar: ${d.n}${d.ci != null ? ' de ' + G.D.reg.cities[d.ci].n : ''}</button>` : `<button class="alt" disabled>🚤 Navegando · atraque num cais</button>`; }
  else if (k === 'heli') { const ok = !inWater(c.x, c.z) && !near(c.x, c.z).some(o => o.b && c.x > o.b.x0 - 3 && c.x < o.b.x1 + 3 && c.z > o.b.z0 - 3 && c.z < o.b.z1 + 3); h = ok && c.alt > 20 ? `<button data-a="land" data-x="here">🛬 Pousar aqui</button>` : `<button class="alt" disabled>🚁 Voando a ${Math.round(c.alt * 2)} m</button>`; }
  else if (k === 'aviao') { const a = G.pads.find(p => p.kind === 'aero' && Math.hypot(p.x - c.x, p.z - c.z) < 160); h = a ? `<button data-a="land" data-x="aero:${G.pads.indexOf(a)}">🛬 Pousar: ${a.name}</button>` : `<button class="alt" disabled>✈️ Voando · procure um aeroporto (🧭 GPS)</button>`; }
  return h;
}
function rideLand(x) {
  const c = G.car;
  if (x.startsWith('dock:')) { const d = G.L.docks.find(d => d.id === x.slice(5)); endRide(d.x + 8, d.z, d.id === 'res' ? Math.PI / 2 : 0); toast('⚓ Barco atracado. Bom passeio!', 1600); }
  else if (x === 'here') { endRide(c.x, c.z, c.h); toast('🛬 Pouso perfeito!', 1500); }
  else if (x.startsWith('aero:')) { const p = G.pads[+x.slice(5)]; endRide(p.x, p.z, 0); toast('🛬 Pousou em ' + p.name + '!', 1600); }
}
function flyStep(dt) {
  const c = G.car; if (c.mode !== 'fly' || !RIDE[G.ride]) return; const R = RIDE[G.ride];
  c.alt += (c.altT - c.alt) * Math.min(1, dt * .6); if (R.minv && c.alt > 10 && c.v < R.minv) c.v = R.minv;
  const rt = c.obj.userData.rotor; if (rt) { if (c.obj.userData.prop) rt.rotation.x += dt * 40; else rt.rotation.y += dt * 30; } if (c.obj.userData.trotor) c.obj.userData.trotor.rotation.z += dt * 40;
}
function places(root, D) {
  const L = G.L, S = L.south;
  // lojas de motos e de bicicletas, companhia de luz, heliponto
  const shop = (o, n, e, col, kind, extra) => { box(root, 30, 12, 24, col, o.x, 0, o.z); gable(root, 30, 5, 24, '#3b3b44', o.x, 12, o.z); solid(o.x, o.z, 30, 24); label(root, o.x, 26, o.z, e, n, extra || '', 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex(e + ' ' + n.split(' ').slice(-1)[0].toUpperCase(), '#f2c230') })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(o.px, .36, o.z); root.add(m);
    G.pads.push(Object.assign({ x: o.px, z: o.z, r: 14, kind, name: n, emoji: e }, extra && typeof extra === 'object' ? extra : {})); };
  shop(S.motos, 'Loja de Motos', '🏍️', '#c8202a', 'shop'); G.pads[G.pads.length - 1].shop = 'motos';
  shop(S.bikes, 'Loja de Bicicletas', '🚲', '#2f9a4c', 'shop'); G.pads[G.pads.length - 1].shop = 'bikes';
  for (let j = 0; j < 3; j++) { const bk = j < 2 ? motoModel(['#c8202a', '#2b5fb8'][j], ['moto', 'motoe'][j]) : null; if (bk) { bk.position.set(S.motos.x - 8 + j * 16, .3, S.motos.z + (S.motos.sd > 0 ? -16 : 16)); root.add(bk); } const bb = bikeModel(['#2b5fb8', '#f2c230', '#ff6ec7'][j]); bb.position.set(S.bikes.x - 10 + j * 8, .3, S.bikes.z + 16); root.add(bb); }
  // companhia de luz
  const lz = S.luz; box(root, 34, 16, 26, '#e8e2d0', lz.x, 0, lz.z); box(root, 34.4, 2, 26.4, '#f2c230', lz.x, 14, lz.z, { shadow: false }); solid(lz.x, lz.z, 34, 26);
  for (let j = 0; j < 3; j++) { box(root, 4, 7, 4, '#7a8088', lz.x - 10 + j * 10, 0, lz.z - lz.sd * 22); G.circ.push({ x: lz.x - 10 + j * 10, z: lz.z - lz.sd * 22, r: 2.6 }); }
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(.4, .8, 40, 4), mat('lamp')); tw.position.set(lz.x + 20, 20, lz.z); root.add(tw);
  label(root, lz.x, 30, lz.z, '⚡', 'Companhia de Luz', 'acende a cidade à noite', 1);
  const ml = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('⚡ LUZ', '#6ec8ff') })); ml.rotation.x = -Math.PI / 2; ml.rotation.z = Math.PI / 2; ml.position.set(lz.px, .36, lz.z); root.add(ml);
  G.pads.push({ x: lz.px, z: lz.z, r: 14, kind: 'job', job: 'eletricista', name: 'Companhia de Luz', emoji: '⚡' });
  // helipontos
  const heli = (x, z, n) => { const m = new THREE.Mesh(new THREE.CircleGeometry(13, 28), std({ map: canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#6d7076'; q.fillRect(0, 0, w, h); q.strokeStyle = '#f2c230'; q.lineWidth = 14; q.beginPath(); q.arc(w / 2, h / 2, 110, 0, 7); q.stroke(); q.fillStyle = '#fff'; q.font = 'bold 150px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('H', w / 2, h / 2 + 8); }) })); m.rotation.x = -Math.PI / 2; m.position.set(x, .4, z); root.add(m);
    const hm = heliModel(); hm.position.set(x + 22, 0, z); root.add(hm); G.pads.push({ x, z, r: 13, kind: 'heli', name: n, emoji: '🚁' }); };
  heli(S.heli.x, S.heli.z, 'Heliponto da cidade'); const cc = L.city(4); heli(cc.xc, cc.zc - 120, 'Heliponto de Nova Aurora'); const c7 = L.city(7); heli(c7.xc, c7.zc - 120, 'Heliponto da Serra Fria'); heli(L.resX + 110, L.resZ + 90, 'Heliponto da reserva');
  // aeroportos: o da cidade (quando pronto) e a pista de Nova Aurora
}
function aeroPad(root, x, z, n) { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), std({ map: padTex('✈️ VOOS', '#29d3ff') })); m.rotation.x = -Math.PI / 2; m.position.set(x, .38, z); root.add(m); G.pads.push({ x, z, r: 14, kind: 'aero', name: n, emoji: '✈️' }); }
/* placas de quilometragem */
function kmTex(lines) { return canvasTex(512, 96 + lines.length * 80, (c, w, h) => { c.fillStyle = '#1f6b3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff'; c.font = 'bold 50px Arial'; c.textBaseline = 'middle';
    lines.forEach((l, i) => { const y = 56 + i * 80; c.textAlign = 'left'; c.fillText(l[0], 30, y); c.textAlign = 'right'; c.fillText(l[1], w - 30, y); }); }); }
// placa de quilometragem com dois lados: a frente para quem desce a rodovia e o verso para quem volta
function kmSign(root, x, z, front, back, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const n = Math.max(front.length, back.length);
  [-8, 8].forEach(o => { const p = new THREE.Mesh(geo('kmP', () => new THREE.CylinderGeometry(.4, .4, 14, 6).translate(0, 7, 0)), mat('lamp')); p.position.x = o; g.add(p); });
  const hh = 4 + n * 3.4, mk = (lines, ry, dz) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(22, hh), std({ map: kmTex(lines) })); pl.position.set(0, 14 + n * 1.4, dz); pl.rotation.y = ry; g.add(pl); };
  mk(front, Math.PI, -.08); mk(back, 0, .08); const bx = new THREE.Mesh(new THREE.BoxGeometry(22.4, hh + .4, .12), mat('lamp')); bx.position.y = 14 + n * 1.4; g.add(bx);
  root.add(g); const cc = { x, z, r: 1 }; G.circ.push(cc); G.signs.push({ g, c: cc });
}
function kmSigns(root, D) {
  const L = G.L, names = D.reg.cities.map(c => c.e + ' ' + c.n), km = d => Math.max(1, Math.round(d / 100)) + ' km';
  const ahead = z => { const out = []; L.citiesZ.forEach((cz, i) => { if (cz > z + 60 && out.length < 2) out.push([names[i], km(cz - z)]); }); out.push(['🌳 Reserva', km(L.resZ - z)]); return out; };
  const behind = z => { const out = []; for (let i = L.citiesZ.length - 1; i >= 0 && out.length < 2; i--) if (L.citiesZ[i] < z - 60) out.push([names[i], km(z - L.citiesZ[i])]); out.push(['🏙️ Cidade', km(z - L.H0 + 300)]); return out; };
  [L.H0 + 220].concat(L.citiesZ.map(z => z + 230)).forEach((z, i) => kmSign(root, L.hx(z) + (i % 2 ? -1 : 1) * (T / 2 + 10), z, ahead(z), behind(z)));
  kmSign(root, -120, L.zR + T / 2 + 14, [['🏡 Fazendas', '2 km'], ['🌾 Vale', '20 km']], [['🏙️ Cidade', '1 km'], ['🛣️ Rodovia sul', km(L.H0 - L.zR + 400)]], -Math.PI / 2);
}
/* dia e noite */
function dayNight(force) {
  if (!force && G.frame % 15) return; const t = DN.tod(), k = DN.dayK(t), dusk = Math.max(0, 1 - Math.abs(k - .45) * 3) * (k < .9 ? 1 : 0);
  nightU.value = clamp(1.15 - k * 1.6, 0, 1); G.dk = k; const sky = new THREE.Color('#0b1430').lerp(new THREE.Color('#9fd0f2'), k); sky.lerp(new THREE.Color('#f29a5a'), dusk * .35); const wx = G.wx && G.wx.cur, gray = wx === 'chuva' || wx === 'neve' ? .55 : wx === 'neblina' ? .5 : wx === 'nublado' ? .3 : 0; if (gray) sky.lerp(new THREE.Color(k > .3 ? '#8a96a3' : '#1a1f2a'), gray); W.scene.background = sky; try { skyUpdate(k, dusk, gray); } catch (e) { }
  W.scene.fog.color.copy(new THREE.Color('#141c34').lerp(new THREE.Color('#cfe3ee'), k)); if (gray) W.scene.fog.color.lerp(new THREE.Color(k > .3 ? '#aab4bd' : '#1a1f2a'), gray); if (G.sandSky) { const sc = G.sandC || (G.sandC = new THREE.Color('#e6c592')); W.scene.fog.color.lerp(sc, .4 * k); if (W.scene.background && W.scene.background.isColor) W.scene.background.lerp(sc, .45 * k); } G.sun.intensity = (.15 + 2.45 * k) * (1 - gray * .7); G.sun.color.set(dusk > .3 ? '#ffc890' : '#fff1d8'); if (G.hemi) G.hemi.intensity = .25 + .85 * k;
  const night = k < .35; if (MATS.lampH) MATS.lampH.emissiveIntensity = night ? 3 : .25; if (G.head) G.head.intensity = night ? 3.2 : 0;
  if (G.tlNight !== night) { G.tlNight = night; if (night && G.D) toast('🌙 Anoiteceu: os postes acenderam', 1600); }
  if (G.ui && G.ui.clk) G.ui.clk.textContent = (k > .5 ? '☀️ ' : k > .2 ? '🌇 ' : '🌙 ') + DN.clock(t) + ' · ' + SEASN[SEASON][0] + ' ' + SEASN[SEASON][1] + (wx && wx !== 'sol' ? ' · ' + WXN[wx] : '');
  try { VIS.dayNight(G, W, DN, MATS, k, dusk, gray); } catch (e) { }
}
/* semáforos, polícia e multas */
const SEMF = { y: 12.6, lz: null, nu: null }; /* quanto falta para trocar de cor */ const faltaS = (t, ix, iz, v) => { const ph = ((t + (ix * 3 + iz * 5) % 16) % 16 + 16) % 16, L = v ? [6.5, 8, 16] : [8, 14.5, 16], q = v ? ph : ph; for (const e of L) if (q < e) return e - q; return 0; };
function semaforos(root, D) {
  /* semáforo moderno: braço por cima da faixa, do outro lado do cruzamento, virado para quem chega, com contador e um repetidor na altura dos olhos */ G.tl = []; G.rotM = new Set(); const LZ = [], NU = [], o = new THREE.Object3D(), pe = mat('tlP2', { color: '#3d444c', roughness: .5, metalness: .4 }), cx = mat('tlBox', { color: '#15171a', roughness: .5 }), am = mat('tlAm', { color: '#f2c230', roughness: .5 });
  D.roadX.forEach(cx9 => D.roadY.forEach(cy => { if (D.newRoad && cy === D.newRoad.y && D.newRoad.open === false) return; const x = cx9 * T + T / 2, z = cy * T + T / 2; if (x + T / 2 > D.CN * T) return; const kl = ((cx9 / 3 | 0) * 2 + (cy / 3 | 0)) % 3;
    if (kl) { if (((cx9 / 3 | 0) + (cy / 3 | 0) * 2) % 4 === 1) miniRot(root, x, z); return; } const tl = { ix: cx9, iz: cy, x, z }; G.tl.push(tl);
    for (const [vx, vz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rx = -vz, rz = vx, H = T / 2 + 2.6, px = x + vx * H + rx * H, pz = z + vz * H + rz * H, ry = Math.atan2(-vx, -vz), v = !!vz, g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = ry; root.add(g); /* aqui o motorista está em +z e a pista dele à esquerda (−x) … */ const B = (w, h, d, m, a, b, c) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(a, b, c); q.castShadow = true; g.add(q); return q; }; const sx = Math.sign((rx * Math.cos(ry) - rz * Math.sin(ry))) || 1, L = 15.5; B(.62, 14.4, .62, pe, 0, 7.2, 0); B(L, .42, .42, pe, -sx * L / 2, 14, 0); B(1.1, .5, 1.1, pe, 0, .25, 0); const cab = (a, y, e, num) => { B(3.1 * e, 7.4 * e, .5, cx, a, y, .3); B(3.5 * e, 7.8 * e, .16, am, a, y, .02); for (let i = 0; i < 3; i++) { o.position.set(a, y + (1 - i) * 2.3 * e, .60); o.rotation.set(0, 0, 0); o.scale.setScalar(e); o.updateMatrix(); const m = new THREE.Matrix4().makeRotationY(ry).setPosition(px, 0, pz).multiply(o.matrix); LZ.push([m, tl, v, i]); B(2.3 * e, .16, .9, cx, a, y + (1 - i) * 2.3 * e + 1.06 * e, .9); } if (num) { B(3.4 * e, 3.2 * e, .5, cx, a - sx * 3.5 * e, y + 2.1 * e, .3); o.position.set(a - sx * 3.5 * e, y + 2.1 * e, .58); o.scale.set(2.9 * e, 2.7 * e, 1); o.updateMatrix(); NU.push([new THREE.Matrix4().makeRotationY(ry).setPosition(px, 0, pz).multiply(o.matrix), tl, v]); } }; cab(-sx * (H - 9.2), 11.2, 1, 1); cab(0, 6.4, .55, 0); G.circ.push({ x: px, z: pz, r: .6 }); } }));
  const lg = new THREE.CircleGeometry(.94, 20), lm = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, LZ.length)); LZ.forEach((q, i) => { lm.setMatrixAt(i, q[0]); lm.setColorAt(i, _cc.set('#222')); }); lm.count = LZ.length; lm.userData.noMerge = true; lm.frustumCulled = false; root.add(lm); SEMF.lz = lm; SEMF.L = LZ;
  const tx = canvasTex(1024, 64, (c, w, h) => { c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, w, h); c.font = '900 56px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) c.fillText(i, i * 64 + 32, 35); }), nm = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }), an = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, NU.length)), 1), pg = new THREE.PlaneGeometry(1, 1); pg.setAttribute('aN', an); nm.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aN;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.x = (uv.x + aN) / 16.;'); }; nm.customProgramCacheKey = () => 'semnum'; const nmsh = new THREE.InstancedMesh(pg, nm, Math.max(1, NU.length)); NU.forEach((q, i) => { nmsh.setMatrixAt(i, q[0]); nmsh.setColorAt(i, _cc.set('#fff')); }); nmsh.count = NU.length; nmsh.userData.noMerge = true; nmsh.frustumCulled = false; root.add(nmsh); SEMF.nu = nmsh; SEMF.N = NU; SEMF.an = an;
  // carro de polícia (aparece às vezes, parado num cruzamento)
  const nvp = AB.CB.rua('seda', '#eef2f4'), pc = nvp || toyCar('#f2f2f2', '#1b1b1f', 'PM'); const bar = new THREE.Mesh(new THREE.BoxGeometry(.8, .5, 2.6), std({ color: '#2060ff', emissive: '#2060ff', emissiveIntensity: 1 })); bar.position.set(-.3, 3.1, 0); pc.children[0].add(bar); pc.userData.bar = bar.material;
  root.add(pc); G.pol = { o: pc, t: 0, on: false }; polMove();
}
/* rótula pequena nos cruzamentos sem semáforo: quem já está na roda tem a vez */ function miniRot(root, x, z) { G.rotM.add(x + ',' + z); const R = 5.4, g = new THREE.Group(); g.position.set(x, .22, z); root.add(g); const c = (r, h, m, y) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .15, h, 32), m); q.position.y = y + h / 2; q.castShadow = q.receiveShadow = true; g.add(q); }; c(R + 1.1, .16, mat('rtA', { color: '#c9a06a', roughness: .9 }), 0); c(R, .55, mat('rtG', { color: '#eceae2', roughness: .8 }), 0); c(R - .45, .75, mat('rtV', { color: '#6fae4a', roughness: .95 }), 0); for (let i = 0; i < 9; i++) { const a = i * .698; if (KIT['flor' + i % 3]) kput(g, 'flor' + i % 3, Math.cos(a) * 3.3, .75, Math.sin(a) * 3.3, i, 1.15); } if (KIT.arb) kput(g, 'arb', 0, .7, 0, 0, 1.2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .55, p = new THREE.Mesh(geo('rtP', () => new THREE.BoxGeometry(2.6, 1.1, .16)), mat('rtS', { map: canvasTex(128, 54, (c, w, h) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd34a'; c.lineWidth = 12; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(12 + k * 32, 6); c.lineTo(30 + k * 32, 27); c.lineTo(12 + k * 32, 48); c.stroke(); } }) })); p.position.set(Math.cos(a) * 4.7, 1.7, Math.sin(a) * 4.7); p.rotation.y = -a + Math.PI / 2; g.add(p); } const an = new THREE.Mesh(new THREE.RingGeometry(R + 9.6, R + 10, 40).rotateX(-Math.PI / 2), mat('rtB', { color: '#f6f6f2', roughness: .8 })); an.position.y = .05; g.add(an); G.circ.push({ x, z, r: R }); }
function polMove() { const P = G.pol; P.t = 40 + Math.random() * 40; P.on = Math.random() < .55; P.o.visible = P.on; if (!P.on || !G.tl.length) return; const c = G.tl[Math.floor(Math.random() * G.tl.length)]; P.x = c.x - T / 2 - 9; P.z = c.z + T / 2 + 6; P.o.position.set(P.x, .3, P.z); P.o.rotation.y = Math.random() < .5 ? 0 : Math.PI; }
/* aviso no painel: a cor e os segundos do próximo semáforo da sua rua */ function semHud(t) { const c = G.car, u = G.ui; if (!u || !u.root) return; let e = G.semE, m = null, md = 96; if (!c.mode && c.x > -20 && c.z > -20) { const fx = Math.cos(c.h), fz = Math.sin(c.h), v = Math.abs(fz) > Math.abs(fx); for (const q of G.tl) { const dx = q.x - c.x, dz = q.z - c.z, al = dx * fx + dz * fz; if (al > T / 2 && al < md && Math.abs(v ? dx : dz) < T / 2) { md = al; m = [q, v]; } } } if (!m) { if (e) e.hidden = true; return; } if (!e || !e.isConnected) { e = G.semE = document.createElement('div'); e.className = 'w3sem'; e.innerHTML = '<i></i><i></i><i></i><b></b>'; u.root.append(e); if (!document.getElementById('semCSS')) { const s = document.createElement('style'); s.id = 'semCSS'; s.textContent = '.w3sem{position:absolute;right:12px;top:calc(54% + env(safe-area-inset-top));display:flex;gap:5px;align-items:center;background:#101214e6;border:2px solid #f2c230;border-radius:22px;padding:5px 11px 5px 8px;pointer-events:none;z-index:4}.w3sem[hidden]{display:none}.w3sem i{width:18px;height:18px;border-radius:50%;background:#2b2e33}.w3sem b{color:#fff;font:900 19px Nunito,Arial;min-width:22px;text-align:center;font-variant-numeric:tabular-nums}.w3sem[data-s=r] i:nth-child(1){background:#ff2a22;box-shadow:0 0 12px #ff2a22}.w3sem[data-s=y] i:nth-child(2){background:#ffc020;box-shadow:0 0 12px #ffc020}.w3sem[data-s=g] i:nth-child(3){background:#22ff7a;box-shadow:0 0 12px #22ff7a}'; document.head.append(s); } } e.hidden = false; const st = DN.light(t, m[0].ix, m[0].iz, m[1]); if (e.dataset.s !== st) e.dataset.s = st; const n = Math.ceil(faltaS(t, m[0].ix, m[0].iz, m[1])); if (e.lastChild.textContent !== String(n)) e.lastChild.textContent = n; }
function lightStep(dt) {
  if (!G.tl) return; const t = G.t;
  if (G.frame % 5 === 0 && SEMF.lz) { const CS = [['#ff2a22', '#3a0f0d'], ['#ffc020', '#3a2c0c'], ['#22ff7a', '#0b3320']], KS9 = 'ryg'; SEMF.L.forEach((q, i) => { const e = DN.light(t, q[1].ix, q[1].iz, q[2]); SEMF.lz.setColorAt(i, _cc.set(CS[q[3]][KS9[q[3]] === e ? 0 : 1])); }); SEMF.lz.instanceColor.needsUpdate = true; SEMF.N.forEach((q, i) => { const e = DN.light(t, q[1].ix, q[1].iz, q[2]); SEMF.an.array[i] = Math.min(15, Math.ceil(faltaS(t, q[1].ix, q[1].iz, q[2]))); SEMF.nu.setColorAt(i, _cc.set(CS[KS9.indexOf(e)][0])); }); SEMF.an.needsUpdate = true; SEMF.nu.instanceColor.needsUpdate = true; semHud(t); }
  const P = G.pol; P.t -= dt; if (P.t <= 0) polMove(); if (P.on) P.o.userData.bar.color.setHSL(Math.sin(G.t * 10) > 0 ? .62 : 0, 1, .5);
  // o jogador passou no vermelho?
  const c = G.car, D = G.D; if (c.mode || G.mis) { G.inX = null; return; } let key = null, s = null;
  if (c.x > 0 && c.x < D.CN * T && c.z > 0 && c.z < D.rows * T) for (const q of G.tl) if (Math.abs(c.x - q.x) < T / 2 - 2 && Math.abs(c.z - q.z) < T / 2 - 2) { key = q.ix + ',' + q.iz; s = q; break; }
  if (key && key !== G.inX && Math.abs(c.v) > 10) { const vert = Math.abs(Math.sin(c.h)) > Math.abs(Math.cos(c.h)), st = DN.light(t, s.ix, s.iz, vert);
    if (st === 'r') { const dp = P.on ? Math.hypot(P.x - c.x, P.z - c.z) : 1e9; if (dp < 170 && G.t - (G.fineT || -99) > 50) { G.fineT = G.t; AU.sfx('siren'); const m = H.fine(20, 'Avançou o sinal vermelho'); toast('🚓 MULTA! Passou no vermelho perto da polícia: 💰20', 3200); setTimeout(() => G && toast(m || '🧾 Pague na prefeitura ou pelo PC da fazenda', 2600), 3300); } else if (Math.random() < .5) toast('🚦 Passou no vermelho! Ainda bem que a polícia não viu', 1800); } }
  G.inX = key;
}
function trafLightBlock(t, ax, x, z) { // carros da cidade param no vermelho
  if (!G.tl || ax.far || ax.nowalk || ax.dirt) return false; const D = G.D; if (!(x > 0 && x < D.CN * T && z > 0 && z < D.rows * T)) return false;
  const along = ax.v ? z : x; for (const s of G.tl) { const sc = ax.v ? s.z : s.x, ac = ax.v ? s.x : s.z; if (Math.abs(ac - ax.c) > 1) continue; const d = (sc - along) * t.d; if (d > T / 2 && d < T / 2 + 14) return DN.light(G.t, s.ix, s.iz, ax.v) !== 'g'; } return false;
}
/* eletricista: conserta postes queimados */
function eletricista(M, home, done) {
  const L = (G.lamps || []).filter(l => l.city).sort(() => Math.random() - .5).slice(0, 3); M.fixed = 0;
  L.forEach((l, j) => M.list.push({ x: l.x, z: l.z, r: 16, hold: 3, col: '#ffe066', e: '💡', txt: `Poste ${j + 1}/3 queimado: pare do lado para consertar`, tick: () => { if (Math.random() < .3) emit(l.x, 14, l.z, 2, '#ffe066', 0, 4, 0, 4, .4); }, done: () => { M.fixed++; AU.sfx('heal'); toast(`💡 Poste consertado (${M.fixed}/3)`, 1100); } }));
  M.list.push({ ...home, e: '⚡', txt: 'Volte à Companhia de Luz', done: () => done(true, H.jobPay('eletricista', 26 + (M.t < 150 ? 8 : 0), 'Postes consertados')) });
}

/* ================= ESTAÇÕES, CLIMA, ÁRVORES VARIADAS, GRAMA E PLACAS DE RUA ================= */
let SEASON = 0; // 0 verão, 1 outono, 2 inverno, 3 primavera
const SEASN = [['☀️', 'Verão'], ['🍂', 'Outono'], ['❄️', 'Inverno'], ['🌸', 'Primavera']];
const WXN = { sol: '☀️', nublado: '⛅', chuva: '🌧️', neblina: '🌫️', neve: '🌨️' };
const hash2 = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
function crownCol(h) {
  if (SEASON === 1) return ['#c9782a', '#d9a030', '#a8562a', '#6f8a35'][Math.floor(h * 4)];
  if (SEASON === 2) return ['#5f7a45', '#7a8a5a', '#6a7d4a'][Math.floor(h * 3)];
  if (SEASON === 3) return ['#4b9a35', '#5aa83e', '#3f8a30'][Math.floor(h * 3)];
  return ['#3f8a30', '#4b8a35', '#2f7a2a'][Math.floor(h * 3)];
}
function pine(parent, x, z, s = 1) {
  const t = new THREE.Mesh(geo('trunk', () => new THREE.CylinderGeometry(.6, .9, 9, 6).translate(0, 4.5, 0)), mat('trunk', { color: '#6b4a2e' })); t.position.set(x, 0, z); t.scale.set(s * .8, s * .7, s * .8); t.castShadow = true; parent.add(t);
  const m = mat(SEASON === 2 ? 'pineW' : 'pine', { color: SEASON === 2 ? '#3d5a3a' : '#2e5a2a', flatShading: true });
  [[5.2, 7, 4], [4, 6, 8.5], [2.6, 5, 12.5]].forEach(([r, h, y]) => { const c = new THREE.Mesh(geo('pc' + r, () => new THREE.ConeGeometry(r, h, 7)), m); c.position.set(x, y * s, z); c.scale.setScalar(s); c.castShadow = true; parent.add(c); });
  if (SEASON === 2) { const sn = new THREE.Mesh(geo('pcs', () => new THREE.ConeGeometry(1.6, 2.4, 7)), mat('snow', { color: '#ffffff' })); sn.position.set(x, 14.6 * s, z); sn.scale.setScalar(s); parent.add(sn); }
  G.circ.push({ x, z, r: 1.2 * s });
}
function palm(parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); const lean = (hash2(x, z) - .5) * .4;
  for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(geo('palmS', () => new THREE.CylinderGeometry(.5, .6, 2.4, 6)), mat('palmT', { color: '#8a6a44' })); seg.position.set(lean * i * 1.2, 1.2 + i * 2.2, 0); seg.rotation.z = -lean * .6; seg.castShadow = true; g.add(seg); }
  const top = new THREE.Vector3(lean * 7.2, 13.4, 0);
  for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(geo('palmL', () => new THREE.BoxGeometry(7, .2, 1.4).translate(3.5, 0, 0)), mat('palmLf', { color: '#3f9a35', flatShading: true })); lf.position.copy(top); lf.rotation.set(0, i / 7 * Math.PI * 2, -.45); lf.castShadow = true; g.add(lf); }
  parent.add(g); G.circ.push({ x, z, r: 1 * s });
}
// mapa rápido do asfalto: ruas, estradas e viadutos (para nada nascer no meio da pista)
let RUA = null; function naRua(x, z, m = 0) { const n = G.roadsAx.length + (G.ribs || []).length; if (!RUA || RUA.g !== G || RUA.n !== n) { RUA = { g: G, n, m: new Map() }; const S = 80, put = (a, b, c, d, w) => { const L = Math.ceil(Math.hypot(c - a, d - b) / 40) + 1, l = [a, b, c, d, w], v = new Set(); for (let i = 0; i <= L; i++) { const p = Math.floor((a + (c - a) * i / L) / S), q = Math.floor((b + (d - b) * i / L) / S); for (let u = -1; u < 2; u++) for (let t = -1; t < 2; t++) { const k = (p + u) + ',' + (q + t); if (v.has(k)) continue; v.add(k); let o = RUA.m.get(k); if (!o) RUA.m.set(k, o = []); o.push(l); } } }; for (const a of G.roadsAx) a.v ? put(a.c, a.a, a.c, a.b, a.dirt ? 7 : T / 2) : put(a.a, a.c, a.b, a.c, a.dirt ? 7 : T / 2); for (const b of G.ribs || []) if (b.w >= 8 && b.w !== 48) for (let i = 1; i < b.pts.length; i++) put(b.pts[i - 1][0], b.pts[i - 1][1], b.pts[i][0], b.pts[i][1], b.w / 2); }
  for (const [a, b, c, d, w] of RUA.m.get(Math.floor(x / 80) + ',' + Math.floor(z / 80)) || []) { const dx = c - a, dz = d - b, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l)); if (Math.hypot(x - a - dx * t, z - b - dz * t) < w + m) return true; } return false; }
// colisão no lugar certo do mundo mesmo quando a árvore está dentro de um conjunto (antes viravam barreiras invisíveis na esquina da cidade)
const _pl = new THREE.Vector3(); function circLocal(parent, x, z, r) { let o = parent, ok = false; while (o) { if (o === G.root) { ok = true; break; } o = o.parent; } if (!ok) return; if (parent === G.root) { G.circ.push({ x, z, r }); return; } parent.updateWorldMatrix(true, false); _pl.set(x, 0, z).applyMatrix4(parent.matrixWorld); G.circ.push({ x: _pl.x, z: _pl.z, r }); }
// árvore comum: varia o tipo pela posição (redonda, pinheiro, ipê) e a cor pela estação
function treeV(parent, x, z, s = 1) {
  if (KIT.arv0) { if (parent === G.root) return ktree(x, z, s); const h0 = hash2(x, z), n0 = h0 < .18 ? 'pinho' : h0 < .3 ? 'maca' : h0 < .65 ? 'arv0' : 'arv1', m0 = new THREE.Mesh(seaTree(n0), KM); m0.position.set(x, 0, z); m0.rotation.y = h0 * 40; m0.scale.setScalar(s * 1.35); m0.castShadow = true; m0.userData.noMerge = true; parent.add(m0); circLocal(parent, x, z, 1.3 * s); return; }
  const h = hash2(x, z);
  if (h < .16) return pine(parent, x, z, s * .9);
  const t = new THREE.Mesh(geo('trunk', () => new THREE.CylinderGeometry(.6, .9, 9, 6).translate(0, 4.5, 0)), mat('trunk', { color: '#6b4a2e' })); t.position.set(x, 0, z); t.scale.setScalar(s); t.castShadow = true; parent.add(t);
  let col = crownCol(hash2(z, x)); if (h < .3) col = SEASON === 3 ? (h < .23 ? '#e87bb0' : '#f2c230') : SEASON === 2 ? '#8a7a5a' : col;
  const bare = SEASON === 2 && h > .82;
  if (!bare) { const c = new THREE.Mesh(geo('crown', () => new THREE.IcosahedronGeometry(1, 1)), mat('crown' + col, { color: col, flatShading: true })); c.position.set(x, 9 * s, z); c.scale.set(4.2 * s, (h < .3 ? 3.4 : 4.2) * s, 4.2 * s); c.castShadow = true; parent.add(c); }
  else for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(geo('branch', () => new THREE.CylinderGeometry(.15, .25, 4, 4).translate(0, 2, 0)), mat('trunk')); b.position.set(x, 7 * s, z); b.rotation.set(.6, i * 1.6, 0); parent.add(b); }
  circLocal(parent, x, z, 1.3 * s);
}
// tufos de grama e flores espalhados nos gramados (instanciados: leves)
function grassDetail(root, D) {
  const W0 = D.CN * T, H0 = D.rows * T, n = 2600, tufts = new THREE.InstancedMesh(geo('tuft', () => new THREE.ConeGeometry(.5, 1.6, 4).translate(0, .8, 0)), mat('tuft' + SEASON, { color: SEASON === 1 ? '#a89a4a' : SEASON === 2 ? '#7f8f5a' : '#5f9a35', flatShading: true }), n);
  const fl = new THREE.InstancedMesh(geo('flw', () => new THREE.IcosahedronGeometry(.45, 0).translate(0, 1, 0)), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true }), 900);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(); let k = 0, f = 0;
  const FC = SEASON === 3 ? ['#ff6ec7', '#f2c230', '#ffffff', '#b06ef2', '#ff8a3a'] : SEASON === 0 ? ['#f2c230', '#ffffff'] : SEASON === 1 ? ['#e8781e'] : ['#ffffff'];
  for (let t = 0; t < n * 4 && k < n; t++) {
    const x = -900 + Math.random() * (W0 + 1700), z = -500 + Math.random() * (H0 + 2200);
    if (roadAt(x, z) !== 'grama' || inWater(x, z) || naRua(x, z, 2)) continue; if (x > 0 && x < W0 && z > 0 && z < H0 && Math.random() < .7) continue;
    const s = .7 + Math.random() * .9; v.set(x, 0, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6); sc.set(s, s, s); m4.compose(v, q, sc); tufts.setMatrixAt(k++, m4);
    if (f < 900 && Math.random() < (SEASON === 3 ? .45 : SEASON === 0 ? .18 : .06)) { v.set(x + 1.2, 0, z + .8); sc.set(1, 1, 1); m4.compose(v, q, sc); fl.setMatrixAt(f, m4); fl.setColorAt(f, col.set(FC[f % FC.length])); f++; }
  }
  tufts.count = k; fl.count = f; tufts.receiveShadow = true; root.add(tufts); if (f) { if (fl.instanceColor) fl.instanceColor.needsUpdate = true; root.add(fl); }
}
// placas com nome das ruas nos cruzamentos
const RUAV = ['Av. Germine', 'R. das Hortas', 'R. do Trigo', 'Av. da Colheita', 'R. da Feira'], RUAH = ['R. Ipê', 'R. Jabuticaba', 'R. Laranjeira', 'R. Paineira', 'R. Sabiá', 'R. Bem-te-vi', 'R. Girassol'];
function streetSigns(root, D) {
  const tex = {}; const tx = n => tex[n] || (tex[n] = canvasTex(256, 56, (c, w, h) => { c.fillStyle = '#1f6b3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#fff'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w / 2, h / 2 + 1); }));
  D.roadX.forEach((cx, i) => D.roadY.forEach((cy, j) => { if ((i + j) % 2) return; const x = cx * T + T / 2 - T / 2 - 2, z = cy * T + T / 2 + T / 2 + 2; if (x < 0 || z > D.rows * T) return;
    const g = new THREE.Group(); g.position.set(x, 0, z); const p = new THREE.Mesh(geo('ssP', () => new THREE.CylinderGeometry(.2, .2, 9, 5).translate(0, 4.5, 0)), mat('lamp')); g.add(p);
    const mk = (n, ry, y) => { const m = new THREE.Mesh(geo('ssB', () => new THREE.PlaneGeometry(6, 1.3)), std({ map: tx(n), side: THREE.DoubleSide })); m.position.y = y; m.rotation.y = ry; g.add(m); };
    mk(RUAV[i % RUAV.length], Math.PI / 2, 8.6); mk(RUAH[j % RUAH.length], 0, 7.8); root.add(g); G.circ.push({ x, z, r: .4 }); }));
}
// clima: chuva, neve e neblina em volta do carro
function wxInit(root) {
  const nR = 1400, gR = new THREE.BufferGeometry(), pR = new Float32Array(nR * 6);
  for (let i = 0; i < nR; i++) { const x = (Math.random() - .5) * 160, y = Math.random() * 70, z = (Math.random() - .5) * 160; pR.set([x, y, z, x + .3, y - 2.6, z], i * 6); }
  gR.setAttribute('position', new THREE.BufferAttribute(pR, 3)); const rain = new THREE.LineSegments(gR, new THREE.LineBasicMaterial({ color: '#b8cfe6', transparent: true, opacity: .55 })); rain.frustumCulled = false; rain.visible = false; root.add(rain);
  const nS = 1100, gS = new THREE.BufferGeometry(), pS = new Float32Array(nS * 3); for (let i = 0; i < nS; i++) pS.set([(Math.random() - .5) * 180, Math.random() * 70, (Math.random() - .5) * 180], i * 3);
  gS.setAttribute('position', new THREE.BufferAttribute(pS, 3)); const snow = new THREE.Points(gS, new THREE.PointsMaterial({ color: '#ffffff', size: .9, transparent: true, opacity: .9 })); snow.frustumCulled = false; snow.visible = false; root.add(snow);
  G.wx = { rain, snow, cur: null };
}
function wxNow() {
  if (G.wxF) return G.wxF; const D = G.D, c = G.car; let w = D.wx || 'sol';
  if (G.L && G.L.citiesZ && Math.abs(c.z - G.L.citiesZ[7]) < 650 && SEASON !== 0) w = (w === 'chuva' || SEASON === 2) ? 'neve' : w === 'sol' ? 'nublado' : w;
  if (SEASON === 2 && w === 'chuva' && hash2(D.day || 1, 3) < .3) w = 'neve';
  return w;
}
function wxStep(dt) {
  const X = G.wx; if (!X) return; const c = G.car, w = G.frame % 30 ? X.cur : wxNow();
  if (w !== X.cur) { X.cur = w; X.rain.visible = w === 'chuva'; X.snow.visible = w === 'neve'; const F = W.scene.fog; [F.near, F.far] = w === 'chuva' ? [120, 700] : w === 'neblina' ? [30, 340] : w === 'neve' ? [70, 560] : w === 'nublado' ? [200, 1000] : [260, 1300]; try { AU.weather(w === 'chuva' ? .8 : 0, 'campo'); } catch (e) { } dayNight(true); }
  if (X.rain.visible) { X.rain.position.set(c.x, (c.alt || 0) - ((G.t * 90) % 70) + 35, c.z); }
  if (X.snow.visible) { X.snow.position.set(c.x + Math.sin(G.t * .5) * 3, (c.alt || 0) - ((G.t * 7) % 70) + 35, c.z); X.snow.rotation.y += dt * .05; }
}

/* ---------------- laço principal ---------------- */
/* ---------- 🎮 outros jogos do Diorge Terra espalhados pelo mundo ---------- */
function spotNear(ax, az, d0, R) { for (let d = d0; d < d0 + 900; d += 30) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + d * .01, x = ax + Math.cos(a) * d, z = az + Math.sin(a) * d; let ok = !blocked(x, z);
    for (let j = 0; ok && j < 12; j++) { const b = j / 12 * Math.PI * 2; if (blocked(x + Math.cos(b) * R, z + Math.sin(b) * R) || blocked(x + Math.cos(b) * R * .5, z + Math.sin(b) * R * .5)) ok = false; }
    if (ok && G.pads.some(p => Math.hypot(p.x - x, p.z - z) < R + 30)) ok = false; if (ok) return [x, z]; } return [ax + d0, az]; }
function vilaPad(n) { return G.pads.find(p => p.kind === 'vila' && p.cityName === n) || G.pads.find(p => p.kind === 'regcity' && p.cityName === n); }
function gamePad(x, z, game, name, emoji, btn) { G.pads.push({ x, z, r: 13, kind: 'xgame', game, name, emoji, btn }); }
function lowDog(g, x, z, ry, col) { const d = new THREE.Group(); box(d, 2.6, 1.3, 1.1, col, 0, 1.1, 0); box(d, 1.1, 1, 1, col, 1.5, 1.8, 0); box(d, .6, .5, .6, shade2(col), 2.1, 1.7, 0); for (const [a, b] of [[-.9, .4], [-.9, -.4], [.9, .4], [.9, -.4]]) box(d, .3, 1, .3, col, a, 0, b); box(d, .9, .2, .2, col, -1.6, 1.6, 0); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d); return d; }
function shade2(c) { const k = new THREE.Color(c); k.multiplyScalar(.6); return '#' + k.getHexString(); }
function jogosBuild(root, D) {
  // 🏫 DTDA na escola da cidade
  const esc = D.lots.find(l => l.t === 'escola');
  if (esc) { const [cx, cz] = lotCenter(esc), [sx, sz] = roadSideOf(esc, D); gamePad(cx + sx * (T / 2 - 6), cz + sz * (T / 2 - 6), 'dtda', 'Escola · DTDA', '🔤', '🔤 Entrar na sala de aula e jogar DTDA'); }
  else { const v = vilaPad('Vila Esperança') || { x: 0, z: -200 }, [x, z] = spotNear(v.x, v.z, 90, 26); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    box(g, 30, 10, 16, '#e0a020', 0, 0, 0); box(g, 32, 1, 18, '#9c6c10', 0, 10, 0); for (let i = -2; i <= 2; i++) box(g, 3, 3, .3, '#9fd3ef', i * 5.5, 4, 8.1); box(g, 4, 6, .3, '#7a4e2a', 0, 0, 8.2); box(g, .4, 14, .4, '#cccccc', 12, 0, 12); box(g, 4, 2.5, .1, '#3d9a4a', 14, 11, 12);
    G.flatZones.push([x - 40, z - 40, x + 40, z + 40]); G.aabb.push({ x0: x - 15, x1: x + 15, z0: z - 8, z1: z + 8 }); gamePad(x, z + 18, 'dtda', 'Escola · DTDA', '🔤', '🔤 Entrar na sala de aula e jogar DTDA'); label(root, x, 26, z, '🏫', 'Escola Municipal', 'jogue DTDA na sala de aula', 1); }
  // 🐶 canil do Dog Rei perto de Pouso Alegre
  { const v = vilaPad('Pouso Alegre') || vilaPad('São Jorge do Campo') || { x: 300, z: 0 }, [x, z] = spotNear(v.x, v.z, 110, 32); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    box(g, 50, .3, 40, '#b8a27a', 0, 0, 0); for (let i = -25; i <= 25; i += 5) { box(g, .4, 2.6, .4, '#a87a4a', i, 0, -20); box(g, .4, 2.6, .4, '#a87a4a', i, 0, 20); } for (let j = -20; j <= 20; j += 5) { box(g, .4, 2.6, .4, '#a87a4a', -25, 0, j); box(g, .4, 2.6, .4, '#a87a4a', 25, 0, j); }
    box(g, 50, .3, .2, '#a87a4a', 0, 2.2, -20); box(g, 50, .3, .2, '#a87a4a', 0, 2.2, 20); box(g, .2, .3, 40, '#a87a4a', -25, 2.2, 0); box(g, .2, .3, 40, '#a87a4a', 25, 2.2, 0);
    box(g, 16, 8, 10, '#f2e6c9', -14, 0, -12); box(g, 17, 1, 11, '#c8362a', -14, 8, -12); box(g, 3, 5, .3, '#7a4e2a', -14, 0, -6.8);
    const cols = ['#c9a063', '#4a3a2a', '#e9e0d0', '#8a5a32', '#d9b48a', '#2a2a2a'], dogs = [];
    for (let i = 0; i < 6; i++) { const hx = -18 + (i % 3) * 12, hz = 6 + Math.floor(i / 3) * 9; box(g, 4.2, 3, 3.6, ['#c8362a', '#3d6bb0', '#5a9e4b'][i % 3], hx, 0, hz); box(g, 4.8, .8, 4.2, '#5a3a2a', hx, 3, hz); dogs.push(lowDog(g, hx + 4, hz + 2, Math.random() * 6, cols[i])); }
    box(g, 2, .6, 1, '#d9402b', 8, 0, -4); box(g, .3, 5, .3, '#7a5230', 20, 0, -17); box(g, 6, 3, .3, '#f2c14e', 20, 4.4, -17);
    dogs.forEach((d, i) => { const bx = d.position.x, bz = d.position.z; G.anim.push(t => { d.position.x = bx + Math.sin(t * .6 + i) * 3; d.position.z = bz + Math.cos(t * .4 + i * 2) * 2; d.rotation.y = Math.atan2(Math.cos(t * .6 + i), -Math.sin(t * .4 + i * 2)); d.position.y = Math.abs(Math.sin(t * 7 + i)) * .3; }); });
    G.flatZones.push([x - 50, z - 45, x + 50, z + 45]); G.aabb.push({ x0: x - 22, x1: x - 6, z0: z - 17, z1: z - 7 }); gamePad(x, z + 26, 'dogrei', 'Canil Dog Rei', '🐶', '🐶 Entrar no canil e jogar Dog Rei'); label(root, x, 20, z, '🐶', 'Canil Dog Rei', 'jogue Dog Rei com os cães', 1); }
  // 🚀 Dig Ore: base de lançamento, com foguete na torre, hangar redondo, radar e luzes de pista
  { const v = vilaPad('Vila Esperança') || vilaPad('Monte Claro') || { x: 500, z: -500 }, [x, z] = spotNear(v.x, v.z, 300, 46); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); const cil = (r, r2, h, c, px, py, pz, n = 18, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, n), mat('dig' + c + (o ? 'e' : ''), o ? { color: c, emissive: c, emissiveIntensity: 1.4 } : { color: c, roughness: .6 })); m.position.set(px, py + h / 2, pz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    box(g, 88, .25, 88, '#6d7078', 0, 0, 0); cil(17, 18, .8, '#4a4d56', 0, .1, -14, 32); cil(13, 13, .1, '#e8862a', 0, .9, -14, 32); cil(11.6, 11.6, .14, '#4a4d56', 0, .9, -14, 32);
    const ro = new THREE.Group(); ro.position.set(0, 3.4, -14); g.add(ro); const casco = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [2.6, 0], [3.6, 2], [4, 9], [3.3, 18], [1.8, 24], [.1, 28]].map(p => new THREE.Vector2(p[0], p[1])), 22), mat('digCasco', { color: '#f0f1ee', roughness: .45 })); casco.castShadow = true; ro.add(casco); const bico = new THREE.Mesh(new THREE.ConeGeometry(2.35, 5.4, 20), mat("digLar", { color: '#e8862a', roughness: .5 })); bico.position.y = 26; ro.add(bico);
    const jan = new THREE.Mesh(new THREE.TorusGeometry(1.4, .4, 8, 20), mat('digLar', {})); jan.position.set(0, 15, 3.6); ro.add(jan); const vid = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20), mat('digVid', { color: '#7ad0ea', emissive: '#2a90b0', emissiveIntensity: .6 })); vid.position.set(0, 15, 3.75); ro.add(vid);
    for (let i = 0; i < 3; i++) { const f = new THREE.Group(); f.rotation.y = i * 2.094 + .5; const a = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6, .5), mat('digLar', {})); a.position.set(4.6, 1.2, 0); a.rotation.z = -.35; a.castShadow = true; f.add(a); ro.add(f); }
    for (const [a, b] of [[-11, -3], [-11, 3], [-17, -3], [-17, 3]]) box(g, .7, 34, .7, '#c8402a', a, .2, -14 + b); for (let y = 4; y < 34; y += 5) { box(g, 6.6, .5, 6.6, '#a8341f', -14, y, -14); } box(g, 9, .6, 2, '#c8402a', -8, 19, -14); box(g, 9, .6, 2, '#c8402a', -8, 11, -14);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 12, 0, 6.3, 0, 1.571), mat('digDomo', { color: '#dfe5ea', roughness: .4 })); dm.position.set(27, 0, 10); dm.castShadow = true; g.add(dm); box(g, 7, 7, 6, '#aab4c4', 18, 0, 14, { ry: -.5 }); box(g, .3, 5, 4, '#26313f', 14.9, 0, 15.7, { ry: -.5 }); G.circ.push({ x: x + 27, z: z + 10, r: 12 });
    cil(.8, 1.4, 11, '#8a939e', -28, 0, 18); const pr = new THREE.Group(); pr.position.set(-28, 12.5, 18); g.add(pr); const pt = new THREE.Mesh(new THREE.SphereGeometry(5.5, 20, 8, 0, 6.3, 0, .9), mat('digPrato', { color: '#e9eef2', side: 2 })); pt.rotation.x = 2.1; pt.position.z = -2; pr.add(pt); const an = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 5, 6), mat('digAnt', { color: '#c8402a' })); an.rotation.x = 1; an.position.set(0, 1.2, 1); pr.add(an); G.anim.push(t => { pr.rotation.y = t * .35; });
    const lz = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const m = new THREE.Mesh(geo('digLuz', () => new THREE.SphereGeometry(.45, 8, 6)), new THREE.MeshStandardMaterial({ color: '#ffb040', emissive: '#ff8a20', emissiveIntensity: 1 })); m.position.set(Math.cos(a) * 19, .7, -14 + Math.sin(a) * 19); g.add(m); lz.push(m); } G.anim.push(t => { for (let i = 0; i < 12; i++) lz[i].material.emissiveIntensity = (Math.floor(t * 6) % 12) === i ? 4 : .5; });
    const fu = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(geo('digFum', () => new THREE.SphereGeometry(1, 10, 8)), new THREE.MeshLambertMaterial({ color: '#f4f4f4', transparent: true, opacity: .4, depthWrite: false })); g.add(m); fu.push(m); } G.anim.push(t => fu.forEach((m, i) => { const u = (t * .22 + i / 6) % 1, a = i * 2.4; m.position.set(Math.cos(a) * u * 9, 1.6 + u * 2.5, -14 + Math.sin(a) * u * 9); m.scale.setScalar(1 + u * 3); m.material.opacity = .42 * (1 - u); }));
    ['#3aa8ff', '#f09adc', '#3aea6a', '#f2d02a'].forEach((c, i) => { const q = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), mat('digCr' + i, { color: c, emissive: c, emissiveIntensity: .7 })); q.position.set(-20 + i * 3.4, 2, 32); g.add(q); box(g, 2.6, 1, 2.6, '#8a5a32', -20 + i * 3.4, .2, 32); G.anim.push(t => { q.rotation.y = t + i; q.position.y = 2.4 + Math.sin(t * 2 + i) * .25; }); });
    G.flatZones.push([x - 62, z - 62, x + 62, z + 62]); G.aabb.push({ x0: x - 18, x1: x + 6, z0: z - 20, z1: z - 8 }); gamePad(x, z + 24, 'digore', 'Base Dig Ore', '🚀', '🚀 Vestir o traje e voar para outro planeta'); label(root, x, 42, z, '🚀', 'Base Dig Ore', 'escave planetas de foguete', 1); G.dig = [x, z]; }
  // 🔥 Código Z: acampamento com fogueira e a velha Kombi numa floresta distante
  { const r = G.rod || [], e = r[r.length - 1] || [0, 1800], [x, z] = spotNear(e[0], e[1], 160, 40); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    box(g, 70, .2, 70, '#6f5a3a', 0, 0, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, lx = Math.cos(a) * 9, lz = Math.sin(a) * 9; const lg = new THREE.Mesh(geo('tronco', () => new THREE.CylinderGeometry(.7, .7, 5, 8)), mat('tronco', { color: '#6b4a2a', roughness: 1 })); lg.rotation.z = Math.PI / 2; lg.rotation.y = -a + Math.PI / 2; lg.position.set(lx, .7, lz); lg.castShadow = true; g.add(lg); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(g, .6, .5, 3, '#4a3020', Math.cos(a) * 1.2, .2, Math.sin(a) * 1.2, { ry: a }); }
    const fm = mat('fogo', { color: '#ff8a2a', emissive: '#ff6a00', emissiveIntensity: 2 }), f1 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.6, 7), fm), f2 = new THREE.Mesh(new THREE.ConeGeometry(.8, 2.6, 6), mat('fogo2', { color: '#ffd04a', emissive: '#ffc000', emissiveIntensity: 2.4 })); f1.position.y = 2; f2.position.y = 2.2; g.add(f1, f2);
    const fl = new THREE.PointLight('#ff8a3a', 3, 60, 1.6); fl.position.set(0, 5, 0); g.add(fl); G.anim.push(t => { const k = 1 + Math.sin(t * 13) * .12 + Math.sin(t * 7.3) * .08; f1.scale.set(1, k, 1); f2.scale.set(1, 1.15 - k * .2 + .1, 1); fl.intensity = 2.4 + Math.sin(t * 17) * .6; });
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4, tx = Math.cos(a) * 22, tz = Math.sin(a) * 22; const tn = new THREE.Mesh(geo('tenda', () => new THREE.ConeGeometry(4.5, 5, 4)), mat('tenda' + i, { color: ['#d9402b', '#3d6bb0', '#5a9e4b', '#e0a020'][i], roughness: .9 })); tn.position.set(tx, 2.5, tz); tn.rotation.y = a; tn.castShadow = true; g.add(tn); }
    // a Kombi
    const kb = new THREE.Group(); kb.position.set(-14, 0, 18); kb.rotation.y = .5; g.add(kb);
    box(kb, 9, 2.4, 4.2, '#2f7fb8', 0, .9, 0); box(kb, 9, 2.2, 4.2, '#f4f1ea', 0, 3.3, 0); box(kb, .6, 4.4, 4, '#f4f1ea', 4.6, .9, 0); box(kb, .2, 1.6, 3.4, '#9fd3ef', 4.95, 3.4, 0); box(kb, 7.6, 1.3, .1, '#9fd3ef', -.6, 3.6, 2.12); box(kb, 7.6, 1.3, .1, '#9fd3ef', -.6, 3.6, -2.12);
    const vw = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .1, 16), mat('kombiV', { color: '#e9eef2', metalness: .6 })); vw.rotation.z = Math.PI / 2; vw.position.set(5.0, 2.2, 0); kb.add(vw);
    for (const [a, b] of [[-3, 2.1], [-3, -2.1], [3, 2.1], [3, -2.1]]) { const w = new THREE.Mesh(geo('kroda', () => new THREE.CylinderGeometry(.9, .9, .6, 12)), mat('pneu', { color: '#1a1a1a' })); w.rotation.x = Math.PI / 2; w.position.set(a, .9, b); kb.add(w); }
    box(kb, 4, .4, 2, '#8a5a32', -1, 5.4, 0); G.circ.push({ x: x - 14, z: z + 18, r: 5.5 });
    const tg = new THREE.Group(); g.add(tg); for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, d = 36 + Math.random() * 40, tx = Math.cos(a) * d, tz = Math.sin(a) * d; if (Math.abs(a - Math.PI * 1.5) < .25) continue; tree(tg, tx, tz, 1.2 + Math.random() * .8, Math.random() < .5 ? '#2f5a2a' : '#3f6a30'); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const l = new THREE.Mesh(geo('lanterna', () => new THREE.SphereGeometry(.35, 8, 6)), mat('lantC', { color: '#ffe6a0', emissive: '#ffcf6a', emissiveIntensity: 1.5 })); l.position.set(Math.cos(a) * 15, 3.2, Math.sin(a) * 15); g.add(l); box(g, .15, 3, .15, '#5a3a2a', Math.cos(a) * 15, 0, Math.sin(a) * 15); }
    G.flatZones.push([x - 80, z - 80, x + 80, z + 80]); gamePad(x + 6, z - 6, 'codigoz', 'Acampamento do Código Z', '🧟', '🔥 Sentar na roda da fogueira e jogar Código Z'); label(root, x, 22, z, '🧟', 'Acampamento Código Z', 'a fogueira e a velha Kombi', 1); G.codz = [x, z]; }
  // 🧙 Iconizados: vilarejo isolado de casas de bruxa
  { const v = vilaPad('Recanto das Pedras') || vilaPad('Monte Claro') || { x: -600, z: 600 }, [x, z] = spotNear(v.x, v.z, 380, 46); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    box(g, 96, .2, 96, '#4a4238', 0, 0, 0); const wall = ['#5a4a6a', '#4a3a5a', '#6a5a4a', '#3a3a4a', '#5a3a3a'], roof = ['#2a1a3a', '#3a1a2a', '#1a2a2a', '#2a2a1a'];
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, hx = Math.cos(a) * 30, hz = Math.sin(a) * 30, h = 7 + (i % 3) * 3; const hg = new THREE.Group(); hg.position.set(hx, 0, hz); hg.rotation.y = -a - Math.PI / 2; hg.rotation.z = (i % 2 ? .06 : -.05); g.add(hg);
      box(hg, 8, h, 7, wall[i % 5], 0, 0, 0); box(hg, 6.5, 2.6, 6, wall[(i + 2) % 5], .5, h, 0, { ry: .12 }); const rf = new THREE.Mesh(new THREE.ConeGeometry(5.8, 9 + (i % 3) * 2, 5), mat('broof' + (i % 4), { color: roof[i % 4], roughness: .9 })); rf.position.set(.3, h + 2.6 + 4.5, 0); rf.rotation.z = (i % 2 ? .25 : -.2); hg.add(rf);
      const wm = mat('bwin', { color: '#ffd36a', emissive: '#ffb02a', emissiveIntensity: 1.4 }); const w1 = new THREE.Mesh(geo('bwin', () => new THREE.BoxGeometry(1.4, 1.8, .2)), wm); w1.position.set(-1.8, h * .55, 3.6); hg.add(w1); const w2 = w1.clone(); w2.position.x = 1.8; hg.add(w2); box(hg, 2, 3.6, .3, '#2a1a10', 0, 0, 3.6);
      box(hg, .8, 4, .8, '#3a3a3a', 2.4, h + 1, -2); G.circ.push({ x: x + hx, z: z + hz, r: 6 }); }
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, d = 8 + Math.random() * 16; const pk = new THREE.Mesh(geo('abobora', () => new THREE.SphereGeometry(1, 10, 8).scale(1.2, .85, 1.2)), mat('abobora', { color: '#e8761a', emissive: '#a0400a', emissiveIntensity: .35 })); pk.position.set(Math.cos(a) * d, .8, Math.sin(a) * d); g.add(pk); }
    const cau = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, Math.PI * .3, Math.PI * .7), mat('caldeirao', { color: '#2a2a30', metalness: .5 })); cau.position.y = 2.2; g.add(cau); const brew = new THREE.Mesh(new THREE.CircleGeometry(2.1, 16), mat('brew', { color: '#7aff5a', emissive: '#4aff2a', emissiveIntensity: 1.6 })); brew.rotation.x = -Math.PI / 2; brew.position.y = 3.4; g.add(brew);
    const gl = new THREE.PointLight('#9a5aff', 3, 70, 1.4); gl.position.set(0, 8, 0); g.add(gl); const gl2 = new THREE.PointLight('#5aff6a', 2, 30, 1.6); gl2.position.set(0, 4.5, 0); g.add(gl2); G.anim.push(t => { brew.position.y = 3.4 + Math.sin(t * 3) * .1; gl2.intensity = 1.6 + Math.sin(t * 5) * .5; gl.intensity = 2.6 + Math.sin(t * .7) * .6; });
    for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, d = 44 + Math.random() * 20, tx = Math.cos(a) * d, tz = Math.sin(a) * d; const tr = new THREE.Group(); tr.position.set(tx, 0, tz); g.add(tr); box(tr, .9, 9, .9, '#2a2018', 0, 0, 0); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(geo('galho', () => new THREE.CylinderGeometry(.15, .3, 5, 5)), mat('galho', { color: '#2a2018' })); b.position.set(0, 6 + k * .8, 0); b.rotation.z = (k % 2 ? 1 : -1) * (.6 + k * .1); b.rotation.y = k * 1.4; b.translateY(2.2); tr.add(b); } }
    const bats = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(geo('morcego', () => new THREE.ConeGeometry(.8, .4, 3).rotateX(Math.PI / 2).scale(2.4, 1, 1)), mat('morcegoM', { color: '#1a1020' })); g.add(b); bats.push(b); }
    G.anim.push(t => bats.forEach((b, i) => { const a = t * (.6 + i * .07) + i; b.position.set(Math.cos(a) * (12 + i * 2), 16 + Math.sin(t * 2 + i) * 2, Math.sin(a) * (12 + i * 2)); b.rotation.y = -a; b.scale.y = .5 + Math.abs(Math.sin(t * 12 + i)); }));
    G.flatZones.push([x - 70, z - 70, x + 70, z + 70]); gamePad(x + 10, z + 10, 'iconizados', 'Vilarejo das Bruxas · Iconizados', '🧙', '🧙 Entrar no vilarejo das bruxas e jogar Iconizados'); label(root, x, 30, z, '🧙', 'Vilarejo das Bruxas', 'jogue Iconizados', 1); G.icon = [x, z]; }
}

/* ---------- o futuro na cidade: carros voadores, robôs, dunas, torres verticais e naves ---------- */
function eraCity(root, D) { const e = D.era || 0; if (!e) return; const X0 = -40, X1 = D.CN * T + 40, Z0 = -40, Z1 = D.rows * T + 40, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, rr = mulb(9000 + e);
  if (e >= 2) { const body = new THREE.CapsuleGeometry(2, 5, 3, 8).rotateZ(Math.PI / 2), glow = new THREE.SphereGeometry(1.4, 8, 6).scale(2.4, .3, 1.4);
    for (let i = 0; i < 14; i++) { const g = new THREE.Group(), m = new THREE.Mesh(body, mat('fcar' + (i % 4), { color: ['#e9eef2', '#2a2f36', '#c8362a', '#3d6bb0'][i % 4], metalness: .6, roughness: .3 })); g.add(m); const gl = new THREE.Mesh(glow, mat('fglow', { color: '#4ff0ff', emissive: '#4ff0ff', emissiveIntensity: 1.2 })); gl.position.y = -1.8; g.add(gl); root.add(g);
      const R = 120 + rr() * Math.max(200, (X1 - X0) * .45), a0 = rr() * 6.28, sp = (.05 + rr() * .08) * (rr() < .5 ? 1 : -1), y = 55 + rr() * 60; G.anim.push(t => { const a = a0 + t * sp; g.position.set(cx + Math.cos(a) * R, y + Math.sin(t * 1.3 + i) * 3, cz + Math.sin(a) * R); g.rotation.y = -a + (sp > 0 ? 0 : Math.PI); }); }
    for (let i = 0; i < 16; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.1), mat('robo', { color: '#cfd6dc', metalness: .5, roughness: .35 })); b.position.y = 1.9; g.add(b); const hd = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1), mat('roboH', { color: '#3b3f45' })); hd.position.y = 3.6; g.add(hd); const ey = new THREE.Mesh(new THREE.BoxGeometry(.9, .2, .1), mat('fglow')); ey.position.set(0, 3.7, .55); g.add(ey); const lg = new THREE.Mesh(new THREE.BoxGeometry(1.2, .8, .6), mat('roboL', { color: '#5a6470' })); lg.position.y = .4; g.add(lg); root.add(g);
      const ax = G.roadsAx[(i * 7) % G.roadsAx.length]; if (!ax) continue; const off = T / 2 + 3, a = ax.a - T / 2, b2 = ax.b + T / 2, sp = 4 + rr() * 3, ph = rr() * 100;
      G.anim.push(t => { const u = ((t * sp + ph) % (2 * (b2 - a))), s2 = u < b2 - a ? a + u : b2 - (u - (b2 - a)); if (ax.v) { g.position.set(ax.c + off, 0, s2); g.rotation.y = u < b2 - a ? 0 : Math.PI; } else { g.position.set(s2, 0, ax.c + off); g.rotation.y = u < b2 - a ? Math.PI / 2 : -Math.PI / 2; } g.position.y = Math.abs(Math.sin(t * 6 + i)) * .2; }); } }
  if (e >= 3) { const sand = mat('duna', { color: '#e2c48e', roughness: 1 }), geo = new THREE.SphereGeometry(1, 16, 8); let n = 0;
    for (let k = 0; k < 400 && n < 70; k++) { const x = X0 - 900 + rr() * (X1 - X0 + 1800), z = Z0 - 900 + rr() * (Z1 - Z0 + 1800); if (x > X0 - 30 && x < X1 + 30 && z > Z0 - 30 && z < Z1 + 30) continue; const s = 25 + rr() * 55; if (blocked(x, z) || blocked(x + s, z) || blocked(x - s, z) || blocked(x, z + s) || blocked(x, z - s)) continue; const m = new THREE.Mesh(geo, sand); m.scale.set(s * 1.6, s * .35, s); m.position.set(x, -s * .05, z); m.rotation.y = rr() * 3; m.receiveShadow = true; root.add(m); n++; }
    G.sandSky = 1; }
  if (e >= 4) { for (let i = 0; i < 6; i++) { const w = 46 + rr() * 20, h = 260 + rr() * 160, x = i % 2 ? X0 - 70 - rr() * 60 : X1 + 70 + rr() * 60, z = Z0 + (i / 6) * (Z1 - Z0); if (blocked(x, z)) continue; const tw = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat('torre', { color: '#3a3f4a', metalness: .5, roughness: .4 })); tw.position.set(x, h / 2, z); tw.castShadow = true; root.add(tw); for (let y = 30; y < h; y += 34) { const nb = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 3, w + 2), mat('neon' + (i % 3), { color: ['#ff7a3c', '#4ff0ff', '#ff4fd8'][i % 3], emissive: ['#ff7a3c', '#4ff0ff', '#ff4fd8'][i % 3], emissiveIntensity: .9 })); nb.position.set(x, y, z); root.add(nb); } G.aabb.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2 }); }
    const sg = new THREE.ConeGeometry(6, 26, 3).rotateX(Math.PI / 2); for (let i = 0; i < 4; i++) { const sh = new THREE.Mesh(sg, mat('nave', { color: '#cfd6dc', metalness: .7, roughness: .3 })); root.add(sh); const R = 700 + i * 160, sp = .03 + i * .01, y = 240 + i * 40; G.anim.push(t => { const a = t * sp + i * 1.6; sh.position.set(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R); sh.rotation.y = -a; }); } }
}
function mulb(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- placas fora da pista ---------- */
function onRib(x, z, m = 3) { for (const r of G.ribs) { const P = r.pts, hw = r.w / 2 + m; for (let i = 1; i < P.length; i++) { const ax = P[i - 1][0], az = P[i - 1][1], bx = P[i][0] - ax, bz = P[i][1] - az, L2 = bx * bx + bz * bz || 1; let t = ((x - ax) * bx + (z - az) * bz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t; if (dx * dx + dz * dz < hw * hw) return true; } } return false; }
function blocked(x, z) { const r = roadAt(x, z); return r === 'asfalto' || r === 'terra' || onRib(x, z) || (typeof inWater === 'function' && inWater(x, z)); }
function fixSigns() { for (const s of G.signs) { const g = s.g, x = g.position.x, z = g.position.z; if (!blocked(x, z)) continue; let done = false;
  for (let r = 6; r <= 72 && !done; r += 6) for (let a = 0; a < 16 && !done; a++) { const nx = x + Math.cos(a / 16 * Math.PI * 2) * r, nz = z + Math.sin(a / 16 * Math.PI * 2) * r; if (blocked(nx, nz) || blocked(nx + 3, nz) || blocked(nx - 3, nz)) continue; g.position.x = nx; g.position.z = nz; if (s.c) { s.c.x = nx; s.c.z = nz; } if (s.p) { s.p.x = s.p.x0 = nx; s.p.z = s.p.z0 = nz; } done = true; }
  if (!done) g.visible = false; } }
/* ---------- desempenho: junta o que não se mexe num só desenho por material ---------- */
function mergeStep() { if (G.mFila) { const t = performance.now(); while (G.mFila.length && performance.now() - t < 5) G.mFaz(G.mFila.pop()); if (!G.mFila.length) { G.mFila = G.mFaz = null; try { AB.MQ.indexa(); } catch (e) { } } return; } if (G.merged >= 2 || !G.root) return;
  const cand = [], ex = new Set(); G.props.forEach(p => { if (p.o) p.o.traverse(o => ex.add(o)); }); G.tiles.forEach(m => m && m.traverse && m.traverse(o => ex.add(o))); [G.car && G.car.obj, G.own && G.own.obj, G.parked && G.parked.obj, G.meW, G.bcn].concat((G.traf || []).map(t => t.o), (G.hwTraf || []).map(t => t.o), (G.trains || []).map(t => t.g), G.fBoats ? G.fBoats.map(t => t.o) : [], G.dyn || []).forEach(m => m && m.traverse && m.traverse(o => ex.add(o)));
  if (!G.merged) { if (!G.mT0) G.mT0 = performance.now(); if (performance.now() - G.mT0 < 1500) return; G.root.updateMatrixWorld(true); G.mSnap = new Map(); G.root.traverse(o => { if (o.isMesh && !ex.has(o)) G.mSnap.set(o, o.matrixWorld.elements.slice()); }); G.merged = 1; G.mT = performance.now(); return; }
  if (performance.now() - G.mT < 3000) return; G.merged = 2; G.root.updateMatrixWorld(true);
  const vis = o => { for (let q = o; q && q !== G.root; q = q.parent) if (!q.visible) return false; return true; };
  const top = o => { let q = o; while (q.parent && q.parent !== G.root) q = q.parent; return q; };
  const B = new Map(), WHY = G.mWhy = {};
  G.mSnap.forEach((el, o) => { if (!o.parent || ex.has(o) || o.isInstancedMesh || o.isSkinnedMesh || o.morphTargetInfluences || Array.isArray(o.material) || !o.material || o.material.transparent || !vis(o) || o.userData.noMerge) return;
    const e2 = o.matrixWorld.elements; for (let i = 0; i < 16; i++) if (Math.abs(e2[i] - el[i]) > 1e-4) { WHY.mv = (WHY.mv || 0) + 1; return; }
    const g = o.geometry; if (!g || !g.attributes.position || !g.attributes.normal || g.attributes.position.count > 20000) return;
    const tp = top(o), farG = tp !== o && G.far && G.far.some(f => f.g === tp), host = farG ? tp : G.root;
    const ux = Math.floor(o.matrixWorld.elements[12] / 260), uz = Math.floor(o.matrixWorld.elements[14] / 260);
    const sig = (g.attributes.uv ? 'u' : '') + (g.attributes.color ? 'c' : '') + (g.index ? 'i' : 'n');
    const key = (farG ? tp.uuid : 'r' + ux + ',' + uz) + '|' + o.material.uuid + '|' + (o.material.map ? 'm' : '') + (o.material.vertexColors ? 'v' : '');
    let b = B.get(key); if (!b) B.set(key, b = { host, mat: o.material, list: [], cs: false, rs: false }); b.list.push(o); b.cs = b.cs || o.castShadow; b.rs = b.rs || o.receiveShadow; });
  let removed = 0, added = 0; const inv = new THREE.Matrix4();
  G.mFila = [...B.values()]; G.mFaz = b => { if (b.list.length < 2) { WHY.solo = (WHY.solo || 0) + 1; return; } const needUV = !!b.mat.map, needC = !!b.mat.vertexColors; inv.copy(b.host.matrixWorld).invert();
    const gs = []; for (const o of b.list) { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n);
      if (needUV && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!needUV && g.attributes.uv) g.deleteAttribute('uv');
      if (needC && !g.attributes.color) { const a = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); } if (!needC && g.attributes.color) g.deleteAttribute('color');
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); gs.push(g); }
    const mg = mergeGeometries(gs, false); gs.forEach(g => g.dispose()); if (!mg) return; const m = new THREE.Mesh(mg, b.mat); m.castShadow = b.cs; m.receiveShadow = b.rs; m.userData.merged = 1; b.host.add(m); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; added++;
    for (const o of b.list) if (o.parent) { o.parent.remove(o); removed++; } G.mStat = { removed, added }; };
  G.mSnap = null; }

// dentro do avião: desenha a cabine e depois o mundo visto do avião só nos pedaços que sobraram (as janelas)
const _cj = new THREE.PerspectiveCamera(), _qj = new THREE.Quaternion(), _ej = new THREE.Euler(), _pj = new THREE.Vector3();
/* ---------- qualidade do desenho: leve, bonito (brilho, raios de sol, cor de cinema) ou cinema (com rastro de movimento) ---------- */
const GQ = { m: null, n: 0, tr: 0, or: null }; export function grafico(v) { try { if (v) { localStorage.setItem('germine_graf', v); GQ.m = v; GQ.tr = 0; GQ.n = v === 'cinema' ? 2 : v === 'bonito' ? 1 : 0; } else if (!GQ.m) { GQ.m = localStorage.getItem('germine_graf') || 'auto'; GQ.n = GQ.m === 'cinema' ? 2 : GQ.m === 'bonito' ? 1 : 0; } } catch (e) { GQ.m = v || GQ.m || 'auto'; } return GQ.m; }
function grafAuto(fps) { if (grafico() !== 'auto' || GQ.tr || document.hidden) return; if (!GQ.n && G.t > 14 && fps > 54) { GQ.n = 1; GQ.t = G.t; } else if (GQ.n && fps < 44) { GQ.n = 0; GQ.tr = 1; } }
const _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(); function bonito() { grafico(); const w = AB.OE.mundo(), E = w && w.ok && w.E; if (!GQ.n || !E || G.car.x < -20000 || G.jan) { if (GQ.or && E) volta9(E); return false; } const u = E.fim.uniforms, k = G.dk == null ? 1 : G.dk, dia = clamp((k - .3) / .5, 0, 1), t = DN.tod(), ou = Math.max(0, 1 - Math.abs(t - .285) / .09, 1 - Math.abs(t - .715) / .09) * dia, cz = G.wx && /chuva|nublado|neblina/.test(G.wx.cur || '') ? 1 : 0; if (!GQ.or) GQ.or = { a: u.uT1.value.clone(), b: u.uT2.value.clone(), v: u.uVi.value, s: u.uSat.value }; _g1.set(.90, .96, 1.08).lerp(_g2.set(.95, .99, 1.05), dia).lerp(_g2.set(.96, .96, 1.06), ou); u.uT1.value.copy(_g1); _g1.set(.98, 1, 1.06).lerp(_g2.set(1.03, 1.01, .97), dia).lerp(_g2.set(1.04, 1.01, .96), ou); u.uT2.value.copy(_g1); u.uVi.value = .30 + (1 - dia) * .16; u.uSat.value = cz ? .98 : 1.09 - ou * .09; if (G.car.mode === 'foot' && G.meW) { E.heroi = GQ.h || (GQ.h = new THREE.Object3D()); E.heroi.position.copy(G.meW.position); } else E.heroi = G.car.obj; u.uHb.value.set(5.2, 4, 5.2); u.uMb.value = GQ.n > 1 && !(G.camOv) ? .55 : 0; E.posta(W.scene); return true; } function volta9(E) { const u = E.fim.uniforms, o = GQ.or; u.uT1.value.copy(o.a); u.uT2.value.copy(o.b); u.uVi.value = o.v; u.uSat.value = o.s; GQ.or = null; E.corta(); }
/* céu refletido na lataria: o próprio céu do jogo vira a luz do ambiente (HDRI feito na hora) */ const CEU = { t: 0, k: -9, tx: null, pm: null }; function ceuLuz(dt) { if ((CEU.t -= dt) > 0 || !G.sky || G.t < 3) return; CEU.t = 1.4; const k = (G.dk == null ? 1 : G.dk) + (G.wx && G.wx.cur === 'chuva' ? 3 : 0); if (!CEU.tx || Math.abs(k - CEU.k) > .16) { CEU.k = k; CEU.pm = CEU.pm || new THREE.PMREMGenerator(W.R); const s = new THREE.Scene(), m = new THREE.Mesh(G.sky.geometry, G.sky.material), ch = new THREE.Mesh(new THREE.CircleGeometry(3000, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5f6a52' })); ch.position.y = -160; s.add(m, ch); const l = G.sky.material.uniforms.lin, v = l.value; l.value = 1; const rt = CEU.pm.fromScene(s, 0, 1, 4000); l.value = v; ch.geometry.dispose(); ch.material.dispose(); if (CEU.rt) CEU.rt.dispose(); CEU.rt = rt; CEU.tx = rt.texture; } const f = o => o && o.traverse(m => { const a = m.isMesh && (Array.isArray(m.material) ? m.material : [m.material]); if (a) for (const q of a) if (q && (q.isMeshPhysicalMaterial || q.isMeshStandardMaterial) && q.roughness < .5 && q.envMap !== CEU.tx && (!q.envMap || q.userData.ceu)) { if (!q.envMap) q.needsUpdate = true; q.envMap = CEU.tx; q.envMapIntensity = .75; q.userData.ceu = 1; } }); f(G.car.obj); if (G.parked) f(G.parked.obj); for (const t of G.traf || []) if (Math.abs(t.x - G.car.x) < 120 && Math.abs(t.z - G.car.z) < 120) f(t.o); }
function desenhaTudo() { const J = G.car.x < -73900 && G.car.x > -74100 && AB.VO.janela(), R = W.R, cam = W.cam; if (!J) { G.foco = G.ed ? G.ed.foco : G.dsF || null; AB.OE.olho(); const sk = G.sky && G.sky.material.uniforms.lin; if (AB.FR.cinema()) { if (sk) sk.value = 1; AB.FR.desenha(W.scene); } else { if (sk) sk.value = GQ.n && G.car.x > -20000 && AB.OE.mundo() && AB.OE.mundo().ok ? 2 + W.R.toneMappingExposure * 1.06 * .82 : 0; if (!bonito()) { if (sk) sk.value = 0; R.render(W.scene, cam); } } return; }
  G.foco = { x: J.x, z: J.z, alt: J.y, h: J.h, v: 0, vs: 0, mode: 'fly' }; const gl = R.getContext(), ceu = [G.sky, ...(G.clouds || [])].filter(Boolean), fora = [G.sea, G.rain].filter(Boolean), vis = ceu.map(o => o.visible); ceu.forEach(o => { o.visible = false; });
  const far = cam.far, fg = W.scene.fog; cam.far = 330; cam.near = .2; cam.updateProjectionMatrix(); W.scene.fog = null; const hm = G.hemi, sn = G.sun, h0 = hm.intensity, s0 = sn.intensity, gc = hm.groundColor.getHex(), hc = hm.color.getHex(), dk = G.dk == null ? 1 : G.dk; hm.intensity = 2.5; sn.intensity = .5 + dk * .7; hm.groundColor.set('#c8c0b4'); hm.color.set('#fff8ec'); gl.depthRange(0, .08); R.render(W.scene, cam); hm.intensity = h0; sn.intensity = s0; hm.groundColor.setHex(gc); hm.color.setHex(hc); W.scene.fog = fg; cam.far = far; cam.near = .5; cam.updateProjectionMatrix(); ceu.forEach((o, i) => { o.visible = vis[i]; });
  _ej.set(J.b, -J.h, J.p, 'YZX'); _qj.setFromEuler(_ej); _cj.copy(cam); _cj.fov = cam.fov; _cj.aspect = cam.aspect; _cj.near = 1; _cj.far = far; _cj.updateProjectionMatrix(); _pj.set(cam.position.x + 74000, cam.position.y + 5, cam.position.z + 30000).applyQuaternion(_qj); _cj.position.set(J.x + _pj.x, J.y + _pj.y, J.z + _pj.z); _cj.quaternion.copy(_qj).multiply(cam.quaternion); _cj.updateMatrixWorld();
  const bg = W.scene.background; W.scene.background = null; if (G.sky) G.sky.position.copy(_cj.position); (G.clouds || []).forEach(c => { const u = c.userData; c.position.set(_cj.position.x + u.ox, u.y, _cj.position.z + u.oz); }); const cr = G.sun.castShadow; const ac = R.autoClear; R.autoClear = false; gl.depthRange(.08, 1); R.render(W.scene, _cj); R.autoClear = ac; gl.depthRange(0, 1); W.scene.background = bg; }
function frame(now) { swayU.value = now / 1000; if (W.R && G) { W.R.shadowMap.autoUpdate = false; W.R.shadowMap.needsUpdate = G.frame % 3 === 0 || G.frame < 30; }
  if (!G || !G.on) return; G.raf = requestAnimationFrame(frame); if (G.pausa) { G.last = now; return; } if (G.jan) { if (G.jan.q) { G.last = now; return; } if (now - (G.jan.t || 0) < 80) return; G.jan.t = now; for (const k in K) K[k] = false; }
  const dt = Math.min(G.jan ? .1 : .05, (now - (G.last || now)) / 1000); G.last = now; G.t += dt; W.t = G.t; try { ouveVolta(); } catch (e) { }
  I.gas = !!(K.gas || K.tgas); I.brk = !!(K.brk || K.tbrk); I.steer = ((K.right || K.tright) ? 1 : 0) - ((K.left || K.tleft) ? 1 : 0); I.nitro = !!(K.nitro || K.tnitro); I.hand = !!K.hand;
  if (G.pkRide || G.trainRide || G.busRide || AB.CD.viajando() || G.ed || G.foto || AB.FS.jogando()) { G.pkIn = { gas: I.gas, brk: I.brk, steer: I.steer }; I.gas = I.brk = I.nitro = false; I.steer = 0; }
  const c = G.car; if (G.mis && G.mis.freeze > 0) { G.mis.freeze -= dt; I.gas = false; } const vAir = c.air ? c.v : null, v0R = c.v; stepCar(c, dt, c.air ? Object.assign({}, I, { gas: false, brk: false, nitro: false, steer: (I.steer || 0) * .25 }) : I); if (vAir != null && c.air) c.v = vAir * (1 - .04 * dt); AB.MQ.reboca(c, v0R, dt); try { AB.meFim(dt, I); } catch (e) { console.warn('mexe', e); } try { pkStep(dt); fishStep(dt); skyStep(dt); birdsStep(dt); trainStep(dt); taxiStep(dt); farmLifeStep(dt); try { lazerStep(dt); } catch (e) { console.warn('lazer', e); G.mg = null; G.camOv = null; } try { faunaStep(dt); } catch (e) { console.warn('fauna', e); G.fauna = []; } } catch (e) { console.warn(e); } wxStep(dt); crowdStep(dt); flyStep(dt); fuelStep(dt); lightStep(dt); boatStep(dt); dayNight(); missionStep(dt); gpsStep(dt); farStep(); hwTrafStep(dt); try { AB.step(dt, G.t); } catch (e) { console.warn('aberto', e); } try { prepara3(); } catch (e) { } try { mergeStep(); } catch (e) { console.warn('merge', e); G.merged = 2; } fxStep(dt); trafficStep(dt); pplStep(dt); try { AB.cxStep(dt); } catch (e) { console.warn('colisao', e); } try { AB.ppStep(dt); } catch (e) { console.warn('papo', e); } propsStep(dt); G.anim.forEach(f => f(G.t));
  if (c.spinT > 0) c.spinT -= dt;
  const onB = false; let th = (!c.mode && !onB) ? terrainH(c.x, c.z) : c.mode === 'foot' ? (c.py || 0) : 0; if (!c.mode && !onB) th = carGravity(c, th, dt); else { c.air = false; c.y = null; c.vy = 0; } G.th = th; c.obj.position.set(c.x, (onB ? 1.5 : .3) + (c.mode === 'foot' ? 0 : th) + (c.alt || 0) + (c.mode === 'boat' ? Math.sin(G.t * 2) * .2 - .1 : 0), c.z); c.obj.rotation.set(0, -c.h - Math.atan2(c.vs, Math.max(8, Math.abs(c.v))) * .8 + (c.spinT > 0 ? c.spinT * 5 : 0), c.mode === 'fly' ? -c.steer * .35 : c.mode === 'boat' ? Math.sin(G.t * 1.7) * .04 : 0, 'YXZ'); if (c.mode === 'fly') AB.VO.pose(c); AB.MC.pose(c); if (G.ride === 'meubarco') AB.agBarco();
  if (!c.mode && c.air) { c.obj.rotation.z += Math.atan2(c.vy, Math.abs(c.v) + 4) * .75 * Math.sign(c.v || 1); c.obj.rotation.x += Math.sin(G.t * 3) * .02; }
  else if (!c.mode && th > .25) { const [gx, gz] = slopeAt(c.x, c.z), f1 = Math.cos(c.h), f2 = Math.sin(c.h), sF = gx * f1 + gz * f2, sS = -gx * f2 + gz * f1; c.obj.rotation.z += Math.atan(sF); c.obj.rotation.x -= Math.atan(sS); c.v -= sF * 22 * dt; }
  AB.agPose(); if (c.mode === 'foot' && G.meW) { G.meW.position.set(c.x, c.py || .05, c.z); G.meW.rotation.y = Math.PI / 2 - c.h; }
  if (G.head) { if (G.lant) G.head.intensity = 4; else if (G.lantA) G.head.intensity = G.tlNight ? 3.2 : 0; G.lantA = G.lant; const hx2 = Math.cos(c.h), hz2 = Math.sin(c.h); G.head.position.set(c.x + hx2 * 3, 3 + (c.alt || 0), c.z + hz2 * 3); G.head.target.position.set(c.x + hx2 * 40, 0, c.z + hz2 * 40); }
  (c.obj.userData.wheels || []).forEach(w => { const r = (w.userData && w.userData.r) || .58; w.rotation.z -= c.v * dt / r; if (w.userData && w.userData.steer) w.rotation.y = -c.steer * .45; });
  if (c.mode !== 'foot' && c.mode !== 'maq') DMG.step([c], dt, { hpOn: true });
  if (c.mode !== 'maq' && c.hp < 30 && Math.random() < dt * (c.hp <= 0 ? 14 : 5)) DMG.spark(c.x - Math.cos(c.h) * 3, 2.5, c.z - Math.sin(c.h) * 3, 1, 0, 0, .3);
  if (c.mode === 'maq') { } else if (H.sound().sfx && !c.bike && c.mode !== 'foot') AU.engine(Math.abs(c.v) / MAXV, c.hp > 0, c.surf === 'grama' ? 'grama' : 'asfalto', { gas: I.gas, brk: I.brk, slip: c.slip }); else AU.engine(0, false, 'asfalto', {});
  if (c.mode !== 'maq' && c.slip > .6 && Math.abs(c.v) > 20 && Math.random() < dt * 6) AU.sfx('skid', .6);
  if (G.pkRide) { try { pkRideStep(dt); } catch (e) { console.warn(e); pkRideEnd(''); } } else if (G.camOv) { try { G.camOv(dt); } catch (e) { console.warn(e); G.camOv = null; } } else if (AB.CB.cam(c, W.cam, dt)) { } else {
  // câmera de perseguição (perto, longe, de cima)
  if (!G.drag && G.yaw) { G.yawT = (G.yawT || 0) - dt; if (G.yawT <= 0) G.yaw *= Math.exp(-dt * 2.5); if (Math.abs(G.yaw) < .01) G.yaw = 0; }
  if (!G.drag && G.pit) { if (!G.yaw) G.yawT = (G.yawT || 0) - dt; if (G.yawT <= 0 && c.mode !== 'foot' && Math.abs(c.v) > 4) { G.pit *= Math.exp(-dt * 2); if (Math.abs(G.pit) < .01) G.pit = 0; } } const pit = G.camMode === 2 ? 0 : G.pit || 0;
  const cam = W.cam, fx = Math.cos(c.h + (G.yaw || 0)), fz = Math.sin(c.h + (G.yaw || 0)), M = (c.mode === 'foot' ? AB.LU.czDentro() ? AB.LU.czDentro().an > 9000 ? [[13, 6, 9], [22, 10, 6], [5, 40, 0]] : [[10, 10.5, 2], [13, 15, 1], [3, 24, 0]] : (c.x < -20000 ? [[11, 6, 5], [15, 7.5, 6], [5, 30, 0]] : [[15, 6.4, 6], [26, 12, 7], [5, 60, 0]]) : AB.MQ.puxando() ? [[30 + AB.MQ.puxando() * 6, 14 + AB.MQ.puxando() * 2, 9], [46 + AB.MQ.puxando() * 6, 24, 12], [6, 120, 0]] : c.obj.userData.cm && c.mode !== 'foot' ? (/carga|cegonha/.test(c.obj.userData.cm) ? [[42, 17, 9], [56, 28, 12], [6, 130, 0]] : [[29, 12, 8], [44, 21, 12], [6, 120, 0]]) : G.mis && (G.mis.bus || G.mis.k === 'carga') ? [[34, 15, 9], [46, 24, 12], [6, 120, 0]] : [[22, 9, 8], [40, 18, 12], [6, 120, 0]])[G.camMode];
  const A = c.alt || 0, tx = c.x - fx * M[0] * (A > 5 ? 1.6 : 1), tz = c.z - fz * M[0] * (A > 5 ? 1.6 : 1), ty = M[1] + A + (G.th || 0) + (A > 5 ? 10 : 0) + (G.camMode < 2 ? Math.abs(c.v) * .02 - (pit > 0 ? Math.min(M[1] - 1.6, pit * M[1]) : pit * M[1] * 2.2) : 0);
  let ctx = tx, ctz = tz; if (G.camMode < 2 && !A && !AB.LU.czDentro()) { for (let f = 1; f > .25; f -= .15) { ctx = c.x - fx * M[0] * f; ctz = c.z - fz * M[0] * f; if (!near(ctx, ctz).some(o => o.b && ctx > o.b.x0 - 1 && ctx < o.b.x1 + 1 && ctz > o.b.z0 - 1 && ctz < o.b.z1 + 1)) break; } }
  const k = 1 - Math.exp(-dt * (G.camMode === 2 ? 6 : 4)); const tx2 = ctx, tz2 = ctz; G.cp.x += (tx2 - G.cp.x) * k; G.cp.y += (ty - G.cp.y) * k; G.cp.z += (tz2 - G.cp.z) * k;
  G.shake = Math.max(0, G.shake - dt * 2.2); const sh = G.shake * 1.2;
  cam.position.set(G.cp.x + (Math.random() - .5) * sh, G.cp.y + (Math.random() - .5) * sh, G.cp.z + (Math.random() - .5) * sh);
  cam.lookAt(c.x + fx * M[2], 2.5 + A + (G.th || 0) + (pit > 0 ? Math.tan(pit) * (M[0] + M[2]) : 0), c.z + fz * M[2]);
  const fov = 60 + (c.turboT > 0 ? 10 : 0) + clamp(Math.abs(c.v) / MAXV, 0, 1.3) * 8; cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();
  }
  // a sombra acompanha o carro
  G.sun.position.set(c.x - 120, 180, c.z - 80); G.sun.target.position.set(c.x, 0, c.z);
  G.sea.material.color.setHSL(.56, .55, .55 + Math.sin(G.t) * .02);
  try { VIS.step(G, W, DN, dt); } catch (e) { }
  { const yo = c.x < -20000 ? 0 : (c.alt || 0) + Math.max(0, c.mode === 'foot' ? c.py || 0 : G.th || 0); if (yo > 20) { G.sun.position.y += yo; G.sun.target.position.y = yo; } }
  if (G.frame++ % 2 === 0) hudStep();
  crowdDraw(dt);
  AB.CB.espelho(); try { ceuLuz(dt); } catch (e) { CEU.t = 1e9; console.warn('ceu', e); } desenhaTudo(); if (G.jan) { G.jan.g.drawImage(W.R.domElement, 0, 0, JW, JH); return; }
  // resolução que se ajusta: se o celular não aguenta, desenha com menos pixels; se sobra, volta a ficar nítido
  const AQ = G.aq || (G.aq = { n: 0, t: performance.now(), pr: W.R.getPixelRatio(), max: Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.25 : 2) }); AQ.n++; const el = performance.now() - AQ.t;
  if (el > 4000) { const fps = AQ.n * 1000 / el; grafAuto(fps); let pr = AQ.pr; AQ.bom = fps > 57 ? (AQ.bom || 0) + 1 : 0; if (G.t > 8 && fps < 32 && pr > .75) { if (AQ.sub) AQ.max = pr - .25; pr = Math.max(.75, pr - .25); } else if (AQ.bom > 3 && pr < AQ.max) { AQ.bom = 0; AQ.sub = 1; pr = Math.min(AQ.max, pr + .25); } if (pr !== AQ.pr) { AQ.pr = pr; W.R.setPixelRatio(pr); resize(); } AQ.n = 0; AQ.t = performance.now(); }
}
/* ---------- janela da taverna: o mundo continua andando, visto de dentro do bar ---------- */
const JW = 384, JH = 222; export function janela(p, quieta) { if (!G) return null; const c = G.car;
  if (!p) { const j = G.jan; if (!j) return null; G.jan = null; G.camOv = j.co; if (G.meW) G.meW.visible = c.mode === 'foot'; W.R.setPixelRatio(j.pr); if (G.aq) { G.aq.n = 0; G.aq.t = performance.now(); } resize(); G.placeH = null; if (c.mode === 'foot') { c.h = j.h; G.yaw = 0; } G.cp.set(c.x - Math.cos(c.h) * 15, 7 + (c.py || 0), c.z - Math.sin(c.h) * 15); W.cam.fov = 60; W.cam.updateProjectionMatrix(); AU.init(); return null; }
  const l = G.D.lots.find(q => q.x + ',' + q.y === p.key); if (!l && !p.livre) return null; if (!c.mode && !G.mis) footOn(); const [cx, cz] = l ? lotCenter(l) : [p.x, p.z + 10], [sx, sz] = l ? roadSideOf(l, G.D) : [0, -1], cv = document.createElement('canvas'); cv.width = JW; cv.height = JH;
  G.jan = { q: quieta ? 1 : 0, cv, g: cv.getContext('2d'), pr: W.R.getPixelRatio(), co: G.camOv, h: Math.atan2(sz, sx), t: 0 }; c.v = 0; c.vs = 0; if (c.mode === 'foot') { c.x = p.x - sx * 5; c.z = p.z - sz * 5; } if (G.meW) G.meW.visible = false; AU.suspend(); W.R.setPixelRatio(1); resize();
  const e = new THREE.Vector3(cx + sx * 9 + sz * -6, 5.2, cz + sz * 9 + sx * 6), o = new THREE.Vector3(cx + sx * 60 + sz * 3, 3, cz + sz * 60 - sx * 3); G.camOv = () => { const m = W.cam; m.position.copy(e); m.lookAt(o); if (m.fov !== 48) { m.fov = 48; m.updateProjectionMatrix(); } }; return cv; }
export const janelaInfo = () => ({ tod: G ? DN.tod() : null, noite: G && G.tlNight ? 1 : 0, chuva: G && G.wx && G.wx.cur === 'chuva' ? 1 : 0, cod: G ? (AB.AM.dbg().N || {}).cod || null : null });
function resize() { if (!G) return; if (G.jan) { W.R.setSize(JW, JH, false); W.cam.aspect = JW / JH; W.cam.updateProjectionMatrix(); return; } const el = G.el, w = el.clientWidth, h = el.clientHeight; W.R.setSize(w, h, false); W.cam.aspect = w / h; W.cam.updateProjectionMatrix(); }

/* ---------------- abrir e fechar ---------------- */
export const ready = () => ready0().then(() => { const al = (de, pa, s) => { if (!KIT[pa] || KIT[pa].userData.novo) return; const g = KIT[pa].clone(); g.scale(s, s, s); g.userData = { kit: 1, novo: 1, n: de, al: pa, ak: s }; KIT[de] = g; }; [['cid_casa0', 'ca_fazenda'], ['cid_casa1', 'ca_moderna'], ['cid_casa2', 'ca_chale'], ['cid_casa3', 'ca_sobrado'], ['cid_casa4', 'ca_colonial']].forEach(([a, b]) => al(a, b, 1.95)); [0, 1, 2].forEach(i => al('cid_loja' + i, 'ca_loja' + i, 2.35)); });
const ready0 = () => Promise.all(['kit', 'kit_cidade', 'kit_bichos'].map(f => kload(f).catch(e => console.warn('kit', e))).concat(AB.pronto(), GE.pronto()));
/* ---------- peças do Blender na cidade ---------- */
function kput(p, n, x, y, z, ry = 0, s = 1) { if (!KIT[n]) return null; const m = kmesh(n); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); p.add(m); return m; }
const CLO = { taverna: [24, 18, 24], cha: [24, 20, 28], oficina: [30, 20, 18], antiquario: [26, 20, 16], bolsa: [26, 24, 30], prefeitura: [26, 24, 32], banco: [26, 24, 22], delegacia: [26, 20, 18], bombeiros: [28, 20, 28], escola: [28, 20, 22], hospital: [28, 20, 28], armazem: [27, 22, 18], construtora: [27, 22, 18], distribuidora: [27, 22, 18], engenho: [27, 22, 26] };
const CV9 = new THREE.Vector3(), CQ9 = new THREE.Quaternion(), CS9 = new THREE.Vector3(); function casaM(m, n) { if (!m) return m; m.updateWorldMatrix(true, false); m.matrixWorld.decompose(CV9, CQ9, CS9); casaR(n, CV9.x, CV9.y, CV9.z, Math.round(Math.atan2(2 * (CQ9.w * CQ9.y + CQ9.x * CQ9.z), 1 - 2 * (CQ9.y * CQ9.y + CQ9.z * CQ9.z)) / 1.5708) * Math.PI / 2, CS9.x); return m; }
function kitLot(p, l) { const hs = Math.abs(l.x * 7 + l.y * 13);
  if (l.t === 'casa') return casaM(kput(p, 'cid_casa' + hs % 5, 0, .3, -3), 'cid_casa' + hs % 5) && { w: 20, d: 17, h: 18 };
  if (l.t === 'loja') return casaM(kput(p, 'cid_loja' + hs % 3, 0, .3, -3), 'cid_loja' + hs % 3) && { w: 26, d: 21, h: 14 };
  if (l.t === 'predio') { const ER = (G.D && G.D.era) || 0, H0 = (60 + ((l.x * 7 + l.y * 3) % 30)) * [1, 1.25, 1.9, 2.1, 2.8][ER], n = Math.max(3, Math.round((H0 - 13) / 9)); if (!casaM(kput(p, 'pr_base', 0, .3, 0), 'pr_base')) return null; kfloors(p, n, ER, 0, 0, l.col); return { w: 28, d: 28, h: 11 + n * 9 + 6 }; }
  if (CLO[l.t]) { const [w, d, h] = CLO[l.t]; return casaM(kput(p, 'civ_' + l.t, 0, .3, -2), 'civ_' + l.t) && { w, d, h }; } return null; }
function kfloors(p, n, ER, x, z, col) { const o = new THREE.Matrix4(), tint = new THREE.Color('#ffffff').lerp(new THREE.Color(col || '#ffffff'), .35); const L = ER >= 2 ? [['pr_vidro', 1, 0]] : [['pr_andar', 2, 0], ['pr_varanda', 2, 1]]; for (const [k, st, of] of L) { const c = Math.ceil((n - of) / st); if (c < 1) continue; const m = new THREE.InstancedMesh(KIT[k], KM, c); for (let i = 0; i < c; i++) { m.setMatrixAt(i, o.makeTranslation(x, 11.3 + (i * st + of) * 9, z)); m.setColorAt(i, tint); } m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); p.add(m); } kput(p, 'pr_topo', x, 11.3 + n * 9, z); }
const KTR = [];
function ktree(x, z, s) { const h = hash2(x, z); KTR.push([h < .18 ? 'pinho' : h < .3 ? 'maca' : h < .65 ? 'arv0' : 'arv1', x, z, s * 1.35, h * 40]); if (G.circ) G.circ.push({ x, z, r: 1.3 * s }); }
function seaTree(n) { const k = n + SEASON; if (MATS['t' + k]) return MATS['t' + k]; if (!SEASON || !/^arv/.test(n)) return KIT[n]; const o = KIT[n].clone(), c = o.attributes.color.array, ip = n === 'arv1' && SEASON > 1, t = SEASON === 1 ? (n === 'arv0' ? [1.9, .82, .12] : [2.1, .5, .1]) : ip ? (SEASON === 2 ? [2.1, .62, 1.35] : [2.5, 1.75, .16]) : [.72, .86, .32]; for (let i = 0; i < c.length; i += 3) if (c[i + 1] > c[i] * 1.15) { const l = c[i + 1]; c[i] = l * t[0]; c[i + 1] = l * t[1]; c[i + 2] = l * t[2]; } return (MATS['t' + k] = o); }
function ktreeFlush(root) { const B = {}; for (const t of KTR) { const k = t[0] + '|' + Math.floor(t[1] / 260) + '|' + Math.floor(t[2] / 260); (B[k] || (B[k] = [])).push(t); } KTR.length = 0; const o = new THREE.Object3D(); for (const k in B) { const L = B[k], m = new THREE.InstancedMesh(seaTree(L[0][0]), KS, L.length); L.forEach((t, i) => { o.position.set(t[1], G.terrain ? terrainH(t[1], t[2]) : 0, t[2]); o.rotation.y = t[4]; o.scale.setScalar(t[3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); } }
export function open(host, el) {
  H = host; const D = host.data(); close(true);
  G = { on: true, t: 0, frame: 0, D, el, shake: 0, camMode: 0, placeH: '' };
  if (!W.R) { const MOB = matchMedia('(pointer:coarse)').matches; const R = new THREE.WebGLRenderer({ antialias: !MOB, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, MOB ? 1.25 : 2)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = matchMedia('(pointer:coarse)').matches ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; W.R = R; R.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none'; }
  el.appendChild(W.R.domElement); { const cv = W.R.domElement; cv.style.touchAction = 'none'; let lx = 0, ly = 0; cv.addEventListener('pointerdown', e => { G.drag = e.pointerId; lx = e.clientX; ly = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (_) { } }); cv.addEventListener('pointermove', e => { if (G.drag !== e.pointerId) return; G.yaw = clamp((G.yaw || 0) - (e.clientX - lx) * .008, -Math.PI, Math.PI); G.pit = clamp((G.pit || 0) + (e.clientY - ly) * .006, -.75, 1.35); lx = e.clientX; ly = e.clientY; G.yawT = 2.2; }); const up = e => { if (G.drag === e.pointerId) G.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); };
  const sc = new THREE.Scene(); W.scene = sc; sc.background = new THREE.Color('#9fd0f2'); sc.fog = new THREE.Fog('#cfe3ee', 340, 2500);
  W.cam = new THREE.PerspectiveCamera(60, 1, .5, 3000);
  const hemi = new THREE.HemisphereLight('#dfeeff', '#6b8a4a', 1.1); sc.add(hemi); G.hemi = hemi;
  const hl = new THREE.SpotLight('#fff1c8', 0, 170, .5, .45, 0); sc.add(hl, hl.target); G.head = hl;
  const sun = new THREE.DirectionalLight('#fff1d8', 2.6); sun.castShadow = true; const ms = Math.min(innerWidth, innerHeight) < 700 ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 600 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; sc.add(sun, sun.target); G.sun = sun;
  SEASON = D.season || 0; build(D); G.D = D; wxInit(G.root); try { skyInit(); } catch (e) { console.warn('ceu', e); }
  G.car = makeCar(D); const s = startPos(D); Object.assign(G.car, { x: s.x, z: s.z, h: s.h });
  G.cp = new THREE.Vector3(s.x - 20, 10, s.z);
  if (keep.balloon) try { carBalloon(keep.balloon); } catch (e) { }
  makeUI(el);
  AU.init(); window.SOMUNDO = 1; AU.setTheme('estrada'); AU.set('mus', false); AU.set('amb', !!host.sound().amb); AU.set('sfx', !!host.sound().sfx); AU.weather(0, 'campo');
  G.onResize = resize; addEventListener('resize', resize); resize(); dayNight(true); try { fatias(G.root); } catch (e) { console.warn('fatias', e); }
  if (G.car.hp <= 0) G.car.broke = true;
  toast(D.startAt === 'farm' ? '🏡 Saindo da fazenda: siga a estrada até a cidade' : '🚗 Boa viagem! Pare nas faixas amarelas para entrar nos lugares', 2600);
  if (D.startAt === 'intro') setTimeout(() => { try { footOn(); G.yaw = 0; if (G.myFarm) gpsGo({ x: G.myFarm.x, z: G.myFarm.z, n: 'Sua fazenda', e: '🏡' }, true); toast('🏡 Entre no carro 🚗 e siga o GPS até a fazenda', 4200); } catch (e) { console.warn(e); } }, 600);
  const g0 = G, ld = document.createElement('div'); ld.className = 'w3pre'; ld.style.cssText = 'position:absolute;inset:0;z-index:90;display:grid;place-items:center;background:#bfe3f2;color:#173a2a;font:800 20px Nunito,Arial,sans-serif;text-align:center;padding:20px'; ld.textContent = '🚗 Preparando o mundo…'; el.appendChild(ld);
  const lim = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]).catch(e => console.warn('preparo', e));
  setTimeout(async () => { try { await lim(aquece3(1e9), 7000); if (G === g0 && G.on) await lim(AB.MQ.aquece(), 5000); } finally { ld.remove(); if (G === g0 && G.on) { G.last = 0; G.raf = requestAnimationFrame(frame); } } }, 40);
}
/* prepara antes o que travaria na hora: os programas de desenho de cada material (também do que ainda não apareceu) e, aos poucos, as texturas */
const VSH = new WeakMap();
const VSO = new WeakSet(), MPS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap'];
function olha3(o, L) { if (!o.material || VSO.has(o)) return; VSO.add(o); const g = o.geometry, a = g && g.attributes || {}, k = (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.receiveShadow ? 8 : 0) | (a.color ? a.color.itemSize === 4 ? 32 : 16 : 0) | (a.uv ? 64 : 0) | (a.normal ? 128 : 0) | (a.tangent ? 256 : 0) | (g && g.morphAttributes && g.morphAttributes.position ? 512 : 0), T = G.txQ || (G.txQ = []); for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue; let s = VSH.get(m); if (!s) { VSH.set(m, s = new Set()); for (const n of MPS) if (m[n] && !m[n].isRenderTargetTexture && !m[n].isVideoTexture) T.push([m[n], o]); } if (!s.has(k)) { s.add(k); L.push(o); } } }
function novos3() { const L = []; W.scene.traverse(o => olha3(o, L)); return L; }
const falso = L => ({ traverse(f) { L.forEach(f); }, traverseVisible() { } });
async function aquece3(n) { const L = novos3().slice(0, n); if (L.length) await W.R.compileAsync(falso(L), W.cam, W.scene); }
function prepara3() { if (G.jan || G.frame < 30) return; const q = G.cmQ || (G.cmQ = []); let P = G.vaiP; if (!P && G.frame % (G.t < 40 ? 60 : 240) === 0) P = G.vaiP = [W.scene]; if (P) { for (let n = 0; n < 260 && P.length; n++) { const o = P.pop(); olha3(o, q); for (const c of o.children) P.push(c); } if (!P.length) G.vaiP = null; } if (q.length) W.R.compile(falso(q.splice(0, 2)), W.cam, W.scene); else if (G.frame % 4 === 0 && G.txQ && G.txQ.length) { const v = G.txQ.shift(), t = v[0], i = t.image, e = v[1].matrixWorld.elements; if (Math.hypot(e[12] - G.car.x, e[14] - G.car.z) > 600) G.txQ.push(v); /* longe: fica para quando chegar perto */ else if (i && (i.width || i.data) && (i.complete === undefined || i.complete)) W.R.initTexture(t); } }
export function close(silent) {
  if (!G) return; G.on = false; window.SOMUNDO = 0; AU.cala(); cancelAnimationFrame(G.raf); try { AU.engine(0, false, 'asfalto', {}); } catch (e) { } if (G.ride) { try { restoreVehicle(); } catch (e) { } } if (G.mis) endMission(false, true); if (G.car && H.saveCar) try { H.saveCar({ hp: G.car.hp, fuel: G.car.fuel }); } catch (e) { } if (!silent) setTimeout(() => { if (!G) AU.suspend(); }, 250);
  removeEventListener('keydown', G.onKey); removeEventListener('keyup', G.onKey); removeEventListener('resize', G.onResize);
  if (G.car) keep.car = G.ride && G.rideFrom ? G.rideFrom : { x: G.car.x, z: G.car.z, h: G.car.h };
  if (G.root) { W.scene.remove(G.root); G.root.traverse(o => { if (o.geometry && !Object.values(GEOS).includes(o.geometry)) o.geometry.dispose(); }); }
  try { VIS.dispose(); } catch (e) { }
  DMG.clearAll(); if (G.ui) G.ui.root.remove(); if (G.el) [...G.el.querySelectorAll('style')].forEach(s => s.remove()); if (W.R && W.R.domElement.parentNode) W.R.domElement.parentNode.removeChild(W.R.domElement);
  AB.fecha(); Object.keys(K).forEach(k => K[k] = false); G = null;
}
export { glb, GE }; export function eu() { if (!G) return; const L = euLook(); if (G.meW && G.meW.L) { G.meW.L = L; G.meW.L0 = null; G.meW.esc = L.alt || 1; GE.veste(G.meW); } } export const debug = () => G; export const abDbg = () => AB.dbg(); export { AB };
export function pause(on) { try { if (on) AU.suspend(); else if (G && !G.jan) AU.init(); } catch (e) { } }

/* 🚨 GUINCHO: o mais perto é barato (postos de estrada), mas pode estar ocupado; o da cidade sempre vem, só que caro */
function towStations() { const L = [], add = (n, e, x, z, city) => L.push({ n, e, x, z, city });
  const of = G.pads.find(p => p.kind === 'oficina'); if (of) add('Guincho da Oficina', '🔧', of.x, of.z, 1);
  G.pads.filter(p => p.kind === 'posto').forEach(p => { const inf = H.posto(p.id); if (inf && inf.st === 'pronto') add('Guincho · ' + inf.n, '⛽', p.x, p.z, 0); });
  G.pads.filter(p => p.kind === 'regcity').forEach(p => add('Guincho de ' + p.cityName, '🏙️', p.x, p.z, 1));
  G.pads.filter(p => p.kind === 'vila').forEach(p => add('Guincho de ' + p.cityName, '🏘️', p.x, p.z, 1));
  return L; }
function towDest() { const c = G.car; if (c.hp <= 0) { const o = G.pads.find(p => p.kind === 'oficina'); return o ? { x: o.x, z: o.z, n: 'Oficina mecânica', fix: true } : null; }
  let b = null, bd = 1e12; G.pads.filter(p => p.kind === 'posto').forEach(p => { const inf = H.posto(p.id); if (!inf || inf.st !== 'pronto' || (inf.t === 'ev') !== !!c.ev) return; const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd) { bd = d; b = { x: p.x, z: p.z, n: inf.n }; } }); return b; }
function towList() { const c = G.car, day = G.D.dayN || 0, hsh = s => { let h = day * 131; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return (h % 1000) / 1000; }, dst = towDest(), fix = c.hp <= 0 ? 15 + Math.ceil((100 - Math.max(0, c.hp)) / 4) : 0;
  return towStations().map(t => { const d = Math.hypot(t.x - c.x, t.z - c.z), km = d / 100, ok = hsh(t.n) < (t.city ? .96 : .55); return { n: t.n, e: t.e, d, km: (km < 10 ? km.toFixed(1) : Math.round(km)).toString().replace('.', ',') + ' km', ok, pr: Math.round((t.city ? 30 + km * 3 : 10 + km * 1.5) + fix), to: dst ? dst.n : '—' }; }).sort((a, b) => a.d - b.d).slice(0, 7).sort((a, b) => (b.ok - a.ok) || a.pr - b.pr); }
function towCall(i) { const c = G.car, L = towList(), t = L[i]; if (!t || !t.ok) return { ok: false, msg: 'Esse guincho está ocupado hoje' }; const dst = towDest(); if (!dst) return { ok: false, msg: 'Nenhum posto para levar o carro' };
  if ((H.money ? H.money() : 0) < t.pr) return { ok: false, need: t.pr, msg: `💸 O guincho custa 💰${t.pr}. Use o celular para pedir empréstimo no banco.` };
  if (!H.charge(t.pr, 'Guincho')) return { ok: false, need: t.pr, msg: 'Falta dinheiro' };
  AU.sfx('siren'); fade(true); setTimeout(() => { teleport(dst.x, dst.z, 0); if (dst.fix) { c.hp = 100; c.broke = false; try { DMG.reset(c); } catch (e) { } H.saveCar({ hp: 100 }); } fade(false); toast(`🚨 ${t.n} levou o seu carro até ${dst.n}${dst.fix ? ' e consertou' : ''} · −💰${t.pr}`, 3200); G.placeH = null; }, 1400);
  return { ok: true }; }
export const towListX = () => G ? towList() : [];
export const towCallX = i => G ? towCall(i) : { ok: false };
export function gpsTo(x, z, n) { if (!G) return; try { gpsGo({ x, z, n, e: '📍' }); } catch (e) { console.error(e); } }
export const dbgIK = () => ({ I, K });
export const debugW = () => W; export const __grav = carGravity;
