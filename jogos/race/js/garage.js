// ecaR GARAGE — oficina die-cast: bancada envernizada, plataforma giratória com aro de LED âmbar,
// luminária articulada, pegboard com ferramentas, vitrines de miniaturas e pôster.
// Escaneia o carrinho com uma foto e mostra ao vivo as 4 etapas da criação 3D; Ajuste Fino com rodas, motor,
// escultura tipo massinha, forma, fotos e modelos prontos. Race Maker ecaR — criado por Diorge Terra
import * as FZ from './fazenda.js';
import * as THREE from 'three';
import * as TX from './tex.js';
import { buildCar, VIEWS, DEFAULT_PARAMS, freshParams, applyDab, mirrorDab, GLASS, RIMS, TIRES, PARTS, STRUCTS, partDefaults, INTERIORS } from './carbuild.js';
import { toyCar } from '../../../js3d/car.js';
import * as CP from './capture.js';
import { ENGINES, TURBOS, WSTYLES, carStats, driveName, styleToyWheels, defaultAxles } from '../../../js3d/carspec.js';
import AU from './audio.js';
import * as LIB from './library.js';
import { cutoutSmart, lassoCut, lassoSmart, loadAI, SEG } from './seg.js';
import * as AI from './aifill.js';
import { openCreator } from './creator.js';
import * as STK from './stickers.js';
import * as XM from './xmas.js';

const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
let X = null; // contexto do jogo (configuração, garagem, toasts, corrida)
export const GA = { on: false };

/* =================== cenário da oficina =================== */
function std(o) { return new THREE.MeshStandardMaterial(o); }
function rod(a, b, r, m) { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), m); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = true; return o; }
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function pegboard() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a6440'); gr.addColorStop(1, '#a87c52'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '60,35,15' : '230,190,140'},.06)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 20, 1); }
    for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.fillStyle = '#2a1a0e'; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,190,.25)'; g.beginPath(); g.arc(x + .8, y + 1.6, 4, 0, Math.PI); g.fill(); }
  });
}
function poster() {
  return canvasTex(512, 720, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d1612'); gr.addColorStop(1, '#3a1e12'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // raios de sol
    g.save(); g.translate(w / 2, 430); for (let i = 0; i < 18; i++) { g.rotate(Math.PI * 2 / 18); g.fillStyle = i % 2 ? 'rgba(246,160,40,.16)' : 'rgba(255,90,40,.1)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -600); g.lineTo(40, -600); g.fill(); } g.restore();
    // carrinho estilizado
    g.save(); g.translate(w / 2, 470); g.fillStyle = '#f6c73b'; g.beginPath(); g.moveTo(-190, 30); g.quadraticCurveTo(-200, -20, -150, -30); g.lineTo(-70, -40); g.quadraticCurveTo(-20, -95, 60, -80); g.lineTo(130, -40); g.quadraticCurveTo(200, -30, 200, 20); g.lineTo(200, 30); g.closePath(); g.fill();
    g.fillStyle = '#1d1612'; g.beginPath(); g.moveTo(-40, -42); g.quadraticCurveTo(0, -78, 50, -70); g.lineTo(100, -42); g.closePath(); g.fill(); g.fillStyle = '#e2473b'; g.fillRect(-190, -8, 390, 12);
    [[-110, 32], [120, 32]].forEach(([x, y]) => { g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.fillStyle = '#ccc'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); });
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(246,199,59,${.6 - i * .14})`; g.fillRect(-300 + i * 22, -20 + i * 14, 90, 6); }
    g.restore();
    g.textAlign = 'center'; g.fillStyle = '#f6c73b'; g.font = 'bold 150px Fredoka, Arial'; g.fillText('ecaR', w / 2, 170);
    g.fillStyle = '#fff'; g.font = 'bold 74px Fredoka, Arial'; g.fillText('GARAGE', w / 2, 250);
    g.fillStyle = '#e2473b'; g.fillRect(70, 276, w - 140, 8);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '28px Fredoka, Arial'; g.fillText('RACE MAKER · DIE-CAST', w / 2, 610); g.font = '22px Fredoka, Arial'; g.fillText('por Diorge Terra', w / 2, 650);
    // fita crepe nos cantos e papel gasto
    g.fillStyle = 'rgba(232,220,174,.85)'; [[30, 18, -.5], [w - 30, 18, .5], [30, h - 18, .5], [w - 30, h - 18, -.5]].forEach(([x, y, r]) => { g.save(); g.translate(x, y); g.rotate(r); g.fillRect(-36, -12, 72, 24); g.restore(); });
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .04})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
}
function radialTex(c0, c1) { return canvasTex(256, 256, (g, w) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, c0); gr.addColorStop(.55, c1); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }); }
function ledRingTex() { return canvasTex(512, 512, (g, w) => { const gr = g.createRadialGradient(256, 256, 150, 256, 256, 256); gr.addColorStop(0, 'rgba(255,170,60,0)'); gr.addColorStop(.42, 'rgba(255,170,60,.9)'); gr.addColorStop(.5, 'rgba(255,140,40,.35)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }); }

function tools(m) {
  const g = new THREE.Group(), steel = std({ color: '#c9ccd2', metalness: 1, roughness: .28 });
  const wrench = (len, x, y, rot) => { const s = new THREE.Shape(); s.absarc(0, 0, .9, .5, Math.PI * 2 - .5, false); s.lineTo(.4, -.25); s.lineTo(.4, .25); const h = new THREE.Path(); s.moveTo(.6, -.3); const o = new THREE.Group(); const head = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .25, bevelEnabled: false }), steel); o.add(head); const bar = new THREE.Mesh(new THREE.BoxGeometry(.6, len, .22), steel); bar.position.y = -len / 2 - .6; o.add(bar); const s2 = head.clone(); s2.scale.setScalar(.8); s2.position.y = -len - 1.2; s2.rotation.z = Math.PI; o.add(s2); o.position.set(x, y, 0); o.rotation.z = rot; o.traverse(k => k.castShadow = true); g.add(o); };
  [[7, -2, .02], [8.5, 0, -.02], [10, 2.1, .01], [11.5, 4.3, 0]].forEach(([l, x, r]) => wrench(l, x, 34, r));
  const screw = (x, col, len) => { const o = new THREE.Group(); const hnd = new THREE.Mesh(new THREE.CylinderGeometry(.55, .5, 3.2, 12), new THREE.MeshPhysicalMaterial({ color: col, roughness: .25, clearcoat: 1, transmission: 0 })); o.add(hnd); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, len, 8), steel); sh.position.y = -1.6 - len / 2; o.add(sh); o.position.set(x, 33, .6); o.traverse(k => k.castShadow = true); g.add(o); };
  screw(8.5, '#e2473b', 4); screw(10, '#f6c73b', 5); screw(11.5, '#2f6fd6', 3.6); screw(13, '#2f9a55', 4.4);
  // martelo e alicate
  const hm = new THREE.Group(); hm.add(new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 1), std({ color: '#33363c', metalness: .9, roughness: .4 }))); const hh = new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, 9, 10), std({ color: '#b47a3e', roughness: .6 })); hh.position.y = -5; hm.add(hh); hm.position.set(17.5, 34, .7); hm.traverse(k => k.castShadow = true); g.add(hm);
  const pl = new THREE.Group(); [-1, 1].forEach(k => { const a = new THREE.Mesh(new THREE.BoxGeometry(.5, 6, .4), std({ color: '#d63a2f', roughness: .5 })); a.position.set(k * .9, -3, 0); a.rotation.z = k * .14; pl.add(a); const j = new THREE.Mesh(new THREE.BoxGeometry(.4, 2.2, .4), steel); j.position.set(k * .2, .8, 0); pl.add(j); }); pl.position.set(5.5, 31, .6); pl.traverse(k => k.castShadow = true); g.add(pl);
  // ganchos
  [[-2, 34.6], [0, 34.6], [2.1, 34.6], [4.3, 34.6], [17.5, 35.2], [5.5, 34.3]].forEach(([x, y]) => { const hk = new THREE.Mesh(new THREE.TorusGeometry(.35, .08, 6, 12, Math.PI), steel); hk.position.set(x, y, .4); g.add(hk); });
  return g;
}
function displayCase(car, w = 9, h = 5.5, d = 6) {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + .6, .9, d + .6), new THREE.MeshPhysicalMaterial({ color: '#2a1a10', roughness: .35, clearcoat: .8 })); plinth.position.y = .45; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshPhysicalMaterial({ color: '#dfefff', roughness: .02, metalness: 0, transparent: true, opacity: .14, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false }));
  glass.position.y = .9 + h / 2; glass.renderOrder = 5; g.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: '#f2e6d0', transparent: true, opacity: .35 })); edges.position.copy(glass.position); g.add(edges);
  car.scale.setScalar(.95); car.position.y = .9; car.rotation.y = -.5; g.add(car);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .55), new THREE.MeshStandardMaterial({ map: TX.label(['1:64', 'DIE-CAST', 'EDIÇÃO', 'RARO'][Math.floor(Math.random() * 4)], '#e8d9b8', '#3a2414', 256, 40, 'bold 26px Arial'), roughness: .6 })); lbl.position.set(0, .45, d / 2 + .31); g.add(lbl);
  return g;
}
function buildWorkshop(env) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#140e0a'); sc.fog = new THREE.Fog('#140e0a', 70, 160);
  sc.environment = env; sc.environmentIntensity = .45;
  sc.add(new THREE.HemisphereLight('#ffd9b0', '#2a1a10', .35));
  // parede com pegboard + ferramentas + pôster
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(140, 70), std({ map: (t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 1.2); return t; })(pegboard()), roughness: .85 }));
  wall.position.set(0, 30, -26); wall.receiveShadow = true; sc.add(wall);
  const tl = tools(); tl.position.set(0, -13, -25.6); sc.add(tl);
  const po = new THREE.Mesh(new THREE.PlaneGeometry(13, 18.3), std({ map: poster(), roughness: .6 })); po.position.set(-10, 19.5, -25.4); po.rotation.z = .03; po.castShadow = po.receiveShadow = true; sc.add(po);
  // prateleira com vitrines
  const wall100 = collectionWall(); sc.add(wall100);
  const C = [['#c8202a', '#ffffff', '7'], ['#7fb52a', '#1b1b1b', '21'], ['#e8781e', '#1b2b5a', '3'], ['#6a2fb0', '#f2c230', '9'], ['#1f9fae', '#ffffff', '12'], ['#2b5fb8', '#f2c230', '55']];
  [[-14, 0, -14, .25], [-22, 0, -6, .55]].forEach((p, i) => { const dc = displayCase(toyCar(...C[4 + i])); dc.position.set(p[0], 0, p[2]); dc.rotation.y = p[3]; sc.add(dc); });
  // bancada de madeira envernizada
  const wd = TX.wood(false); wd.map.repeat.set(1.4, .7); wd.map.wrapS = wd.map.wrapT = THREE.RepeatWrapping;
  const top = new THREE.MeshPhysicalMaterial({ map: wd.map, roughnessMap: wd.rough, roughness: .38, clearcoat: 1, clearcoatRoughness: .12, color: '#ffe8d0' });
  const edge = std({ color: '#5a341c', roughness: .5 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(110, 3, 44), [edge, edge, top, edge, edge, edge]); bench.position.set(0, -1.5, -4); bench.receiveShadow = true; sc.add(bench);
  // tapete de corte verde no canto e algumas peças
  const mat = new THREE.Mesh(new THREE.BoxGeometry(14, .12, 10), std({ map: canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#2f6b4a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }), roughness: .8 }));
  mat.position.set(22, .06, 6); mat.rotation.y = -.25; mat.receiveShadow = true; sc.add(mat);
  for (let i = 0; i < 6; i++) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .45, 16), std({ color: '#151515', roughness: .6 })); wh.rotation.x = Math.PI / 2; wh.position.set(19 + Math.random() * 6, .6, 4 + Math.random() * 4); wh.rotation.z = Math.random(); wh.castShadow = true; sc.add(wh); }
  // plataforma giratória com aro de LED âmbar
  const tt = new THREE.Group(); sc.add(tt);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, .8, 64), std({ color: '#1c1c1f', metalness: .8, roughness: .35 })); base.position.y = .4; base.castShadow = base.receiveShadow = true; tt.add(base);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, .3, 64), std({ map: canvasTex(512, 512, (g, w) => { g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(255,255,255,.05)'; for (let r = 20; r < 256; r += 8) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } }), roughness: .7, metalness: .2 }));
  disc.position.y = .95; disc.receiveShadow = true; tt.add(disc);
  const led = new THREE.Mesh(new THREE.TorusGeometry(7.95, .16, 10, 96), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ffa630', emissiveIntensity: 3 })); led.rotation.x = Math.PI / 2; led.position.y = .82; tt.add(led);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: ledRingTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 })); glow.rotation.x = -Math.PI / 2; glow.position.y = .05; tt.add(glow);
  const ledL = new THREE.PointLight('#ffa040', 60, 28, 1.6); ledL.position.set(0, 1.5, 0); tt.add(ledL);
  // luminária articulada, luz quente sobre a plataforma
  const lampM = std({ color: '#2b2d31', metalness: .7, roughness: .35 }), spring = std({ color: '#888', metalness: 1, roughness: .3 });
  const L0 = new THREE.Vector3(18, 0, -13), L1 = new THREE.Vector3(19.5, 12.5, -16), L2 = new THREE.Vector3(9, 16.5, -5);
  const lampG = new THREE.Group(); sc.add(lampG);
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 1, 32), lampM); lb.position.copy(L0).setY(.5); lb.castShadow = true; lampG.add(lb);
  lampG.add(rod(L0.clone().setY(1), L1, .3, lampM), rod(L1, L2, .3, lampM), rod(L0.clone().setY(1).add(new THREE.Vector3(.6, 0, .4)), L1.clone().add(new THREE.Vector3(.6, -1, .4)), .08, spring));
  [L1, L2].forEach(p => { const j = new THREE.Mesh(new THREE.SphereGeometry(.6, 16, 12), lampM); j.position.copy(p); lampG.add(j); });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#2b2d31', metalness: .6, roughness: .4, side: THREE.DoubleSide }));
  const headDir = new THREE.Vector3(0, 1, 0).sub(L2).normalize(); shade.position.copy(L2).addScaledVector(headDir, 1.6); shade.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), headDir); shade.castShadow = true; lampG.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffdba0', emissiveIntensity: 4 })); bulb.position.copy(L2).addScaledVector(headDir, 2.6); lampG.add(bulb);
  const spot = new THREE.SpotLight('#ffd4a0', 1500, 80, .5, .6, 1.7); spot.position.copy(bulb.position).addScaledVector(headDir, .6); spot.target.position.set(0, 1, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0003; spot.shadow.radius = 5; sc.add(spot, spot.target);
  // luminária de oficina sobre a prateleira: lava a parede com luz quente
  const strip = new THREE.Mesh(new THREE.BoxGeometry(60, .6, 1.2), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffe2b0', emissiveIntensity: 2.2 })); strip.position.set(0, 64.6, -21); strip.scale.x = 2.2; sc.add(strip);
  [[-24, 38, -14], [0, 38, -14], [22, 38, -14], [-44, 56, -12], [0, 58, -12], [44, 56, -12]].forEach(p => { const pl = new THREE.PointLight('#ffcf98', 300, 60, 1.6); pl.position.set(...p); sc.add(pl); });
  // contra-luz fria e luz de preenchimento
  const rim = new THREE.DirectionalLight('#9fc0ff', .7); rim.position.set(-20, 18, -30); sc.add(rim);
  const fill = new THREE.DirectionalLight('#ffe2c4', .35); fill.position.set(-15, 10, 25); sc.add(fill);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex('rgba(255,230,180,.9)', 'rgba(255,190,110,.25)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); lampGlow.scale.set(9, 9, 1); lampGlow.position.copy(bulb.position); sc.add(lampGlow);
  const xm = xmasDecor(); xm.visible = false; sc.add(xm);
  return { sc, tt, disc, led, glow, ledL, spot, bulb, lampGlow, xm, wall100 };
}
/* =================== 🗄️ vitrine de coleção: até 100 carrinhos em caixinhas na parede =================== */
const WC = { cols: 20, rows: 5, w: 6.5, h: 6.6, x0: -61.75, y0: 61.2, z: -25.3 };
const slotPos = k => new THREE.Vector3(WC.x0 + (k % WC.cols) * WC.w, WC.y0 - Math.floor(k / WC.cols) * WC.h, WC.z);
function collectionWall() {
  const g = new THREE.Group(), n = WC.cols * WC.rows, wood = new THREE.MeshPhysicalMaterial({ map: TX.wood(true).map, roughness: .4, clearcoat: .6 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(WC.cols * WC.w + 3, WC.rows * WC.h + 3, .6), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: .7 })); back.position.set(0, WC.y0 - (WC.rows - 1) * WC.h / 2 - .2, WC.z - .5); back.receiveShadow = true; g.add(back);
  for (let r = 0; r <= WC.rows; r++) { const b = new THREE.Mesh(new THREE.BoxGeometry(WC.cols * WC.w + 3, .5, 3.4), wood); b.position.set(0, WC.y0 - r * WC.h + WC.h / 2 - .35, WC.z + 1.3); b.castShadow = b.receiveShadow = true; g.add(b); }
  for (let c = 0; c <= WC.cols; c++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.3, WC.rows * WC.h, 3.2), wood); b.position.set(WC.x0 - WC.w / 2 + c * WC.w, WC.y0 - (WC.rows - 1) * WC.h / 2 - .2, WC.z + 1.2); g.add(b); }
  const plast = new THREE.InstancedMesh(new THREE.BoxGeometry(WC.w - .9, WC.h - 1.3, 1.6), new THREE.MeshPhysicalMaterial({ color: '#eef6ff', roughness: .04, transparent: true, opacity: .16, clearcoat: 1, envMapIntensity: 2, depthWrite: false }), n), o = new THREE.Object3D();
  const cards = [];
  for (let k = 0; k < n; k++) { const p = slotPos(k); o.position.set(p.x, p.y - .2, p.z + 1.05); o.updateMatrix(); plast.setMatrixAt(k, o.matrix);
    const cd = new THREE.Mesh(new THREE.PlaneGeometry(WC.w - .8, WC.h - 1.1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .55, emissive: '#ffd23a', emissiveIntensity: 0 })); cd.position.set(p.x, p.y - .2, p.z + .2); cd.userData.slot = k; g.add(cd); cards.push(cd); }
  plast.renderOrder = 4; g.add(plast);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.4), new THREE.MeshStandardMaterial({ map: TX.label('MINHA COLEÇÃO · ecaR', '#ffc93c', '#1a1208', 512, 58, 'bold 40px Arial'), emissive: '#ffb030', emissiveIntensity: .25 })); sign.position.set(0, WC.y0 + WC.h / 2 + 2.2, WC.z + .2); g.add(sign);
  g.userData = { cards, ids: [] };
  return g;
}
// desenha a cartela de cada vaga: número, foto do carrinho, nome (vazia fica apagada)
const CARD_BG = [['#1f4fa0', '#3b8bff'], ['#c8202a', '#ff6a3a'], ['#1f7a4a', '#4cc46a'], ['#6a2fb0', '#b06aff'], ['#e8781e', '#ffc93c'], ['#1fb5c4', '#7fe6f0']];
function drawCard(k, car, img, mine) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 192; const g = c.getContext('2d'), [a, b] = CARD_BG[k % CARD_BG.length];
  if (!car) { g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, 192, 192); g.strokeStyle = 'rgba(255,255,255,.15)'; g.setLineDash([8, 8]); g.lineWidth = 4; g.strokeRect(14, 14, 164, 164); g.fillStyle = 'rgba(255,255,255,.28)'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText(String(k + 1), 96, 108); }
  else {
    const gr = g.createLinearGradient(0, 0, 192, 192); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 192, 192);
    g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = -192; i < 192; i += 28) { g.beginPath(); g.moveTo(i, 192); g.lineTo(i + 14, 192); g.lineTo(i + 206, 0); g.lineTo(i + 192, 0); g.fill(); }
    if (img) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sc = Math.min(170 / iw, 104 / ih); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(img, 96 - iw * sc / 2, 102 - ih * sc / 2, iw * sc, ih * sc); g.restore(); }
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(30, 30, 24, 0, 7); g.fill(); g.fillStyle = '#1a1208'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(k + 1), 30, 31);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 154, 192, 38); g.fillStyle = '#fff'; g.font = 'bold 19px Arial'; let nm = car.name || ''; while (g.measureText(nm).width > 180 && nm.length > 3) nm = nm.slice(0, -2); g.fillText(nm, 96, 174);
    if (mine) { g.strokeStyle = '#ffd23a'; g.lineWidth = 10; g.strokeRect(5, 5, 182, 182); g.fillStyle = '#ffd23a'; g.font = 'bold 16px Arial'; g.fillText('★ SEU CARRO', 120, 26); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function wallList() { const my = X.myCars(); return my.map(c => ({ id: c.id, name: c.name, src: c.thumb || c.imgs.lado_dir || c.imgs.lado_esq || Object.values(c.imgs || {})[0] || '' })).concat(X.DEMO_CARS.map(c => ({ id: c.id, name: c.name, demo: true }))).slice(0, WC.cols * WC.rows); }
let wallSeq = 0;
async function refreshWall() {
  if (!V || !V.wall100) return; const seq = ++wallSeq, U = V.wall100.userData, L = wallList(); U.ids = L.map(c => c.id);
  for (let k = 0; k < U.cards.length; k++) {
    if (seq !== wallSeq) return; const car = L[k], cd = U.cards[k]; let img = null;
    if (car) { try { img = car.demo ? await CP.loadURL(X.thumb(car.id)) : car.src ? await CP.loadURL(car.src) : null; } catch (e) { } }
    const old = cd.material.map; cd.material.map = drawCard(k, car, img, car && car.id === X.CFG.car); cd.material.needsUpdate = true; if (old) old.dispose();
    if (k % 6 === 5) await new Promise(r => setTimeout(r, 0));
  }
}
GA.refreshWall = refreshWall;
// câmera: ir até a vitrine (ou até uma vaga) e voltar para a plataforma
function goWall(k) {
  V.wallOn = true; V.hold = 99; V.yaw = Math.PI / 2; V.pit = .06;
  if (k == null) { V.dist = portrait() ? 70 : 52; const half = V.dist * Math.tan(V.cam.fov * Math.PI / 360) * V.cam.aspect; V.tgtGoal = new THREE.Vector3(Math.min(0, WC.x0 - WC.w / 2 + half), WC.y0 - (WC.rows - 1) * WC.h / 2, WC.z); }
  else { const p = slotPos(k); V.tgtGoal = new THREE.Vector3(p.x, p.y, WC.z); V.dist = 13; flashSlot(k); }
  $('gWallBar').classList.add('on');
}
function leaveWall() { V.wallOn = false; V.tgtGoal = new THREE.Vector3(0, 3.2, 0); V.yaw = 1.3; V.pit = .3; V.dist = portrait() ? 34 : 33; V.hold = 4; $('gWallBar').classList.remove('on'); }
function flashSlot(k) { const cd = V.wall100.userData.cards[k]; if (!cd) return; V.flash = { cd, t: 3 }; }
function wallTick(dt) {
  if (V.tgtGoal) { V.tgt.lerp(V.tgtGoal, Math.min(1, dt * 4)); if (V.tgt.distanceTo(V.tgtGoal) < .02) V.tgt.copy(V.tgtGoal); }
  if (V.flash) { V.flash.t -= dt; V.flash.cd.material.emissiveIntensity = V.flash.t > 0 ? (Math.sin(V.flash.t * 10) * .5 + .5) * .9 : 0; if (V.flash.t <= 0) V.flash = null; }
}
// tocar e segurar 2 segundos numa caixinha: vira o carro da partida
async function pickFromWall(k) {
  const id = V.wall100.userData.ids[k]; if (!id) return; const L = wallList(), car = L[k];
  if (ADJ.dirty && !confirm('Trocar sem salvar as mudanças?')) return;
  X.CFG.car = id; X.save(); X.syncMenu(); AU.sfx('win'); X.toast(`🏁 ${car.name} é o seu carro da partida!`, 2200); flashSlot(k);
  await selectCar(id); refreshWall();
}
// 🎄 garagem de Natal: varal de pisca-pisca na prateleira, arvorezinha com presentes e neve caindo
function xmasDecor() {
  const g = new THREE.Group(), cols = ['#ff3b3b', '#2fd35a', '#ffd23a', '#3b8bff', '#ff7ad9'], n = 46, pts = [];
  for (let k = 0; k < n; k++) { const t = k / (n - 1), x = -40 + t * 80, y = 29.4 - Math.sin(t * Math.PI * 6) ** 2 * 1.6; pts.push(new THREE.Vector3(x, y, -16.9)); }
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), n), o = new THREE.Object3D(), c = new THREE.Color();
  pts.forEach((p, k) => { o.position.copy(p); o.updateMatrix(); bm.setMatrixAt(k, o.matrix); bm.setColorAt(k, c.set(cols[k % cols.length])); }); g.add(bm);
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#1d3b22' })));
  const tree = new THREE.Group(); tree.position.set(-34, 0, 4); g.add(tree); const gr = new THREE.MeshStandardMaterial({ color: '#1f6b3a', roughness: .8, flatShading: true });
  [[5, 6, 3], [4, 5, 6.5], [2.8, 4.4, 9.6]].forEach(([r, h, y]) => { const cn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), gr); cn.position.y = y; cn.castShadow = true; tree.add(cn); });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.6, .7, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#6b4a2e' })); trunk.position.y = .8; tree.add(trunk);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.9, 0), new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ffb800', emissiveIntensity: 2 })); star.position.y = 12.4; tree.add(star);
  for (let k = 0; k < 16; k++) { const a = k * 2.4, y = 2.6 + (k % 8) * 1.2, r = 4.6 - y * .36; const b = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), new THREE.MeshStandardMaterial({ color: cols[k % cols.length], metalness: .6, roughness: .25, emissive: cols[k % cols.length], emissiveIntensity: .5 })); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tree.add(b); }
  [['#d1222a', -2.5, 2.5, 2.2], ['#2a6fd1', 2.8, 1.6, 1.6], ['#ffd23a', .6, 3.6, 1.3]].forEach(([cl, x, z, sz]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * .8, sz), new THREE.MeshStandardMaterial({ color: cl })); b.position.set(x, sz * .4, z); b.castShadow = true; tree.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.02, sz * .82, sz * .16), new THREE.MeshStandardMaterial({ color: '#f4f4f4' })); r.position.copy(b.position); tree.add(r); });
  const tl = new THREE.PointLight('#ffb36a', 90, 30, 1.6); tl.position.set(-34, 8, 7); g.add(tl);
  const sn = 500, sp = new Float32Array(sn * 3); for (let k = 0; k < sn; k++) sp.set([(Math.random() - .5) * 110, Math.random() * 46, -24 + Math.random() * 40], k * 3);
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: '#ffffff', size: .35, transparent: true, opacity: .8, depthWrite: false })); g.add(snow);
  g.userData = { bm, cols, n, snow, star, tl };
  return g;
}
function xmasTick(dt, now) {
  const x = V.xm; if (!x.visible) return; const u = x.userData, c = new THREE.Color();
  for (let k = 0; k < u.n; k++) u.bm.setColorAt(k, c.set(u.cols[k % u.cols.length]).multiplyScalar((Math.floor(now / 450) + k) % 2 ? 1 : .2)); u.bm.instanceColor.needsUpdate = true;
  const a = u.snow.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * 3.2; a[i] += Math.sin(now / 900 + i) * dt * .3; if (a[i + 1] < 0) a[i + 1] = 46; } u.snow.geometry.attributes.position.needsUpdate = true;
  u.star.rotation.y += dt; u.tl.intensity = 80 + Math.sin(now / 300) * 20;
}
// 💡 abajur: cor e intensidade da luz (cores fixas ou 'natal' alternando vermelho e verde)
export const LAMP_COLORS = { quente: ['Quente', '#ffd4a0'], branca: ['Branca', '#f4f6ff'], amarela: ['Amarela', '#ffc65a'], vermelha: ['Vermelha', '#ff4a3a'], verde: ['Verde', '#4aff7a'], azul: ['Azul', '#4a8cff'], roxa: ['Roxa', '#b05aff'], rosa: ['Rosa', '#ff6ad0'], natal: ['🎄 Natal (troca)', null], arco: ['🌈 Arco-íris', null] };
function lampColor(now) { const L = X.CFG.lamp || {}, k = L.c || 'quente'; if (k === 'natal') return Math.floor(now / 1400) % 2 ? '#ff3a3a' : '#3aff6a'; if (k === 'arco') return '#' + new THREE.Color().setHSL((now / 6000) % 1, .9, .62).getHexString(); if (k === 'custom') return L.hex || '#ffd4a0'; return (LAMP_COLORS[k] || LAMP_COLORS.quente)[1]; }
function applyLamp(now = performance.now()) {
  if (!V || !V.spot) return; const L = X.CFG.lamp || {}, i = L.i ?? 1, col = lampColor(now);
  V.spot.color.set(col); V.spot.intensity = 1500 * i; V.bulb.material.emissive.set(col); V.bulb.material.emissiveIntensity = .3 + 3.7 * Math.min(1.5, i); V.bulb.material.color.set(col).lerp(new THREE.Color('#ffffff'), .6);
  V.lampGlow.material.color.set(col); V.lampGlow.material.opacity = Math.min(1, .2 + i * .8); V.lampGlow.visible = i > .02;
  const nat = X.CFG.gTheme === 'natal'; V.xm.visible = nat; V.led.material.emissive.set(nat ? (Math.floor(now / 900) % 2 ? '#ff2a2a' : '#2fd35a') : '#ffa630'); V.ledL.color.set(V.led.material.emissive);
}
GA.applyLamp = applyLamp;

/* =================== estado da oficina =================== */
const ADJ = {}; GA.ADJ = ADJ;
let V = null; GA.view = () => V; // vista: renderizador, câmera, cena
const portrait = () => innerWidth / innerHeight < .8;
function setupView() {
  const host = $('gv'), r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, X.CFG.q === 'alta' ? 2 : 1.25)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.localClippingEnabled = true;
  host.appendChild(r.domElement);
  const W = buildWorkshop(X.env());
  const cam = new THREE.PerspectiveCamera(40, 1, .3, 400);
  V = Object.assign(W, { r, cam, host, yaw: 1.3, pit: .3, dist: portrait() ? 34 : 33, tgt: new THREE.Vector3(0, 3.2, 0), spin: 0, on: true, hold: 0 });
  bindView(); applyLamp();
  const loop = () => { if (!V || !V.on) return; requestAnimationFrame(loop); tick(); };
  V.last = performance.now(); loop();
}
function tick() {
  const now = performance.now(), dt = Math.min(.05, (now - V.last) / 1000); V.last = now;
  const w = V.host.clientWidth, h = V.host.clientHeight;
  if (V.r.domElement.width !== Math.round(w * V.r.getPixelRatio()) || V.r.domElement.height !== Math.round(h * V.r.getPixelRatio())) { V.r.setSize(w, h); V.cam.aspect = w / h; V.cam.fov = w / h < .8 ? 52 : 38; V.cam.updateProjectionMatrix(); }
  // giro da plataforma (para durante a escultura e enquanto o dedo está na tela)
  const busy = SCAN.on || V.drag || ADJ.edit || $('gDrawer').classList.contains('on') || $('gSheet').classList.contains('on') || ($('pPhoto') && $('pPhoto').classList.contains('show'));
  if (busy) V.hold = Math.max(V.hold, 8);
  if (!busy && V.hold <= 0) V.spin += dt * .32; V.hold -= dt;
  V.disc.rotation.y = V.spin;
  const m = ADJ.model; if (m) {
    const below = V.pit < 0; m.rotation.y = V.spin; m.rotation.x = lerp(m.rotation.x, below ? Math.PI : 0, .12);
    const H = (m.userData.dims && m.userData.dims.H) || 2.4; m.position.y = 1.1 + lerp(m.position.y - 1.1, below ? H : 0, .12);
  }
  V.led.material.emissiveIntensity = 2.6 + Math.sin(now / 400) * .4 + (SCAN.on ? Math.sin(now / 70) * .8 : 0);
  if (SCAN.on) scanTick(dt);
  wallTick(dt);
  const LC = (X.CFG.lamp || {}).c; if (LC === 'natal' || LC === 'arco' || X.CFG.gTheme === 'natal') applyLamp(now); xmasTick(dt, now); XM.tick(dt);
  // câmera livre em órbita
  const p = Math.abs(V.pit) + .03, D = V.dist; V.cam.position.set(V.tgt.x + Math.cos(V.yaw) * Math.cos(p) * D, V.tgt.y + Math.sin(p) * D, V.tgt.z + Math.sin(V.yaw) * Math.cos(p) * D);
  V.cam.lookAt(V.tgt);
  // gaveta aberta: a imagem sobe para o carrinho não ficar escondido
  const dr = $('gDrawer'), sh = $('gSheet'), ed = $('gEdit'), side = ADJ.edit && ed.classList.contains('side');
  const want = ADJ.edit && !side ? ed.offsetHeight * .55 + 10 : dr.classList.contains('on') ? dr.offsetHeight * .5 : sh.classList.contains('on') ? sh.offsetHeight * .4 : 0, wantX = side ? ed.offsetWidth * .5 : 0;
  V.off = lerp(V.off || 0, want, .15); V.offX = lerp(V.offX || 0, wantX, .15); if (Math.abs(V.off) > .5 || Math.abs(V.offX) > .5) V.cam.setViewOffset(w, h, V.offX, V.off, w, h); else V.cam.clearViewOffset();
  if (ADJ.marks) ADJ.marks.forEach(s => { s.material.opacity = ADJ.tab === 'rodas' ? 1 : 0; });
  V.r.render(V.sc, V.cam);
}
function bindView() {
  const el = V.r.domElement, pts = new Map(), ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let lastD = 0, down = null, sculpting = false, lastHit = null;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 40), new THREE.MeshBasicMaterial({ color: '#ff6a3a', transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide })); ring.renderOrder = 9; ring.visible = false; V.sc.add(ring);
  const sculptOn = () => ADJ.tab === 'esculpir' && ADJ.tool !== 'girar' && ADJ.isPhoto && !SCAN.on;
  const hitAt = (e, bodyOnly) => { const m = ADJ.model; if (!m || !ADJ.isPhoto) return null; const b = m.userData.inner.userData.body, rc = el.getBoundingClientRect(); nd.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(nd, V.cam);
    const tg = [b].concat(bodyOnly ? [] : (m.userData.parts || []).map(p => p.userData.mesh).filter(Boolean)); const h = ray.intersectObjects(tg, false)[0]; if (!h) return null; const pm = h.object === b ? null : h.object; let pi = -1; if (pm) { let o = pm; while (o && o.userData.part == null) o = o.parent; pi = o ? o.userData.part : -1; } return { h, b: h.object, pi }; };
  const showRing = H => { if (!H) { ring.visible = false; return; } const wn = H.h.face.normal.clone().transformDirection(H.b.matrixWorld); ring.position.copy(H.h.point).addScaledVector(wn, .02); ring.lookAt(H.h.point.clone().add(wn)); ring.scale.setScalar(ADJ.br * 7.4 * (ADJ.tool === 'hole' ? .55 : 1)); ring.visible = true; };
  const dab = H => {
    const b = H.b, lp = b.worldToLocal(H.h.point.clone()), D = b.userData.dims, n = H.h.face.normal, ws = new THREE.Vector3(); b.getWorldScale(ws);
    if (lastHit && lp.distanceTo(lastHit) * ws.x < ADJ.br * 7.4 * .3) return; lastHit = lp.clone();
    const d = { t: ADJ.tool, p: [+(lp.x / D.L).toFixed(4), +(lp.y / D.H).toFixed(4), +(lp.z / D.W).toFixed(4)], n: [+n.x.toFixed(3), +n.y.toFixed(3), +n.z.toFixed(3)], r: +(H.pi >= 0 ? ADJ.br * 7.4 / ws.x : ADJ.br).toFixed(4), s: ADJ.fo };
    const list = H.pi >= 0 ? (ADJ.p.parts[H.pi].sculpt = ADJ.p.parts[H.pi].sculpt || []) : ADJ.p.sculpt;
    if (list.length > 1500) { X.toast('Muitos toques de escultura: use Desfazer ou Limpar.'); return; }
    list.push(d); applyDab(b, d); if (H.pi < 0 && ADJ.p.sym !== false && Math.abs(d.p[2]) > .03) applyDab(b, mirrorDab(d)); ADJ.dirty = true; if (d.t === 'flat' || d.t === 'hole') AU.sfx('place'); else if (Math.random() < .3) AU.sfx('draw');
  };
  // vitrine: segurar 2 s numa caixinha escolhe o carro; toque rápido mostra o nome
  const slotAt = e => { const rc = el.getBoundingClientRect(); nd.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(nd, V.cam); const h = ray.intersectObjects(V.wall100.userData.cards, false)[0]; return h ? h.object.userData.slot : null; };
  let hold = null; const hr = () => $('gHold');
  const cancelHold = () => { if (hold) { clearTimeout(hold.to); cancelAnimationFrame(hold.raf); hold = null; hr().classList.remove('on'); } };
  el.addEventListener('pointerdown', e => {
    if (pts.size || SCAN.on || sculptOn() || ADJ.edit) return; const k = slotAt(e); if (k == null || !V.wall100.userData.ids[k]) return;
    const x0 = e.clientX, y0 = e.clientY, t0 = performance.now(), H = hr(); H.style.left = x0 + 'px'; H.style.top = y0 + 'px'; H.style.setProperty('--p', 0); H.classList.add('on');
    hold = { k, x0, y0 }; const anim = () => { if (!hold) return; const p = Math.min(1, (performance.now() - t0) / 2000); H.style.setProperty('--p', p); if (p >= 1) { const kk = hold.k; cancelHold(); if (navigator.vibrate) try { navigator.vibrate(40); } catch (x) { } pickFromWall(kk); return; } hold.raf = requestAnimationFrame(anim); }; hold.raf = requestAnimationFrame(anim);
  });
  el.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) > 12) cancelHold(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, e => { if (!hold) return; const k = hold.k, quick = Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) < 8; cancelHold(); if (quick && ev === 'pointerup') { const c = wallList()[k]; if (c) { AU.sfx('tap'); X.toast(`#${k + 1} · ${c.name} — segure 2 s para escolher`, 1600); flashSlot(k); } } }));
  el.addEventListener('pointerdown', e => {
    AU.init(); try { el.setPointerCapture(e.pointerId); } catch (x) { } pts.set(e.pointerId, [e.clientX, e.clientY]); down = { x: e.clientX, y: e.clientY, t: performance.now() }; V.drag = true;
    if (pts.size === 2) { sculpting = false; const a = [...pts.values()]; lastD = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); return; }
    if (sculptOn()) { const H = hitAt(e); if (H) { sculpting = H; lastHit = null; ADJ.strokes.push([H.pi, H.pi >= 0 ? (ADJ.p.parts[H.pi].sculpt || []).length : ADJ.p.sculpt.length]); dab(H); showRing(H); } }
    else if (ADJ.edit && ADJ.selPart != null && ADJ.p.parts[ADJ.selPart]) { const H = hitAt(e, true); if (H) { V.partDrag = true; $('gEdit').classList.add('ghost'); movePartTo(H); } else V.placeTap = true; }
    else if (ADJ.tab === 'pecas' && ADJ.selPart != null && ADJ.p.parts[ADJ.selPart]) { V.placeTap = true; }
  });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) { if (sculptOn() && e.pointerType === 'mouse') showRing(hitAt(e)); return; }
    const [px, py] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (sculpting && pts.size === 1) { const H = hitAt(e); showRing(H); if (H && H.b === sculpting.b) dab(H); return; }
    if (V.partDrag && pts.size === 1) { const H = hitAt(e, true); if (H) movePartTo(H); return; }
    if (ADJ.tab === 'alinhar' && ADJ.alMode === 'mover' && ADJ.isPhoto) { if (pts.size === 1) alignDrag(e.clientX - px, e.clientY - py); else { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); alignScale(d / Math.max(1, lastD)); lastD = d; } return; }
    if (pts.size === 1 && V.wallOn) { V.tgtGoal.x = clamp(V.tgtGoal.x - (e.clientX - px) * .0035 * V.dist, -62, 62); V.tgtGoal.y = clamp(V.tgtGoal.y + (e.clientY - py) * .0035 * V.dist, 30, 62); V.tgt.copy(V.tgtGoal); return; }
    if (pts.size === 1) { V.yaw += (e.clientX - px) * .008; V.pit = V.pit < 0 ? clamp(V.pit + (e.clientY - py) * .006, -1.3, -.06) : clamp(V.pit + (e.clientY - py) * .006, .04, 1.45); }
    else { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); V.dist = clamp(V.dist * lastD / Math.max(1, d), 6, 70); lastD = d; }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (!pts.size) { V.drag = false; V.hold = 10; }
    if (V.partDrag) { V.partDrag = false; $('gEdit').classList.remove('ghost'); rebuild(); renderEdit(); return; }
    if (sculpting && !pts.size) { const hs = sculpting; sculpting = false; hs.b.geometry.computeVertexNormals(); if ((hs.pi >= 0 && ADJ.p.parts[hs.pi].mirror) || (hs.pi < 0 && hs.b.userData.inner)) rebuild(); if (e.pointerType !== 'mouse') ring.visible = false; return; }
    // Adesivos: toque no carrinho cola (ou muda de lugar) o adesivo
    if (ADJ.tab === 'adesivos' && (ADJ.stkArm || ADJ.stkSel != null) && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 350) { const H = hitAt(e, true); if (H) stickAt(H); return; }
    // Vidros: tapar ou abrir buraco tocando no 3D
    if (ADJ.tab === 'vidros' && ADJ.holeTool && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 350) { const H = hitAt(e, true); if (H) holeAt(H); return; }
    // Peças: toque no carrinho põe a peça escolhida naquele lugar
    if (ADJ.tab === 'pecas' && ADJ.selPart != null && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 350) { const H = hitAt(e, true); if (H) { const lp = H.b.worldToLocal(H.h.point.clone()), D = H.b.userData.dims, P = ADJ.p.parts[ADJ.selPart]; P.u = +(lp.x / D.L + .5).toFixed(3); P.v = +((lp.y + (H.b.position.y || 0)) / D.H).toFixed(3); P.w = +(lp.z / D.W).toFixed(3); ADJ.dirty = true; AU.sfx('place'); rebuild(); renderTab(); return; } }
    // toque rápido no carrinho: abre a foto daquele lado para lapidar
    if (ADJ.tab === 'fotos' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 350) { const H = hitAt(e); if (H) { const n = H.h.face.normal, ax = [['frente', n.x], ['tras', -n.x], ['topo', n.y], ['baixo', -n.y], ['lado_dir', n.z], ['lado_esq', -n.z]].sort((a, b) => b[1] - a[1])[0][0]; openPhotoEd(ax); } }
    if (down && performance.now() - down.t < 300 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) { const t = performance.now(); if (V.lastTap && t - V.lastTap < 320) { if (V.wallOn) leaveWall(); else { V.yaw = 1.3; V.pit = .3; V.dist = portrait() ? 34 : 33; } } V.lastTap = t; }
  };
  ['pointerup', 'pointercancel'].forEach(ev => el.addEventListener(ev, up));
  el.addEventListener('pointerleave', () => { if (!pts.size) ring.visible = false; });
  el.addEventListener('wheel', e => { e.preventDefault(); V.dist = clamp(V.dist * (1 + Math.sign(e.deltaY) * .1), 6, 70); }, { passive: false });
}

/* =================== carro na plataforma =================== */
function disposeModel() { if (ADJ.model) { XM.undecorate(ADJ.model); V.sc.remove(ADJ.model); if (ADJ.model.userData.kind !== 'model') ADJ.model.traverse(o => { o.geometry && o.geometry.dispose(); }); ADJ.model = null; } ADJ.marks = null; }
function rebuild() {
  if (!V) return; disposeModel();
  let m;
  if (ADJ.isPhoto) { try { m = buildCar(ADJ.imgs, ADJ.p); } catch (e) { console.warn(e); } if (!m) { X.toast('Não consegui montar o carrinho com essas fotos.'); return; } m.userData.dims = m.userData.inner.userData.dims; }
  else if (ADJ.car.model) { m = ADJ.modelObj; if (!m) return; }
  else { const d = X.DEMO_CARS.find(c => c.id === ADJ.car.id) || X.DEMO_CARS[0]; m = styleToyWheels(toyCar(...d.c), ADJ.p); m.userData.dims = { H: 2.3 }; }
  m.position.y = 1.1; m.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (ADJ.p.xmas) XM.decorate(m, ADJ.p.xmas);
  V.sc.add(m); ADJ.model = m; markWheels();
}
// marcadores das rodas: ⚙ laranja = tração, ↔ azul = direção
const markTex = {};
function mark(kind) {
  if (!markTex[kind]) markTex[kind] = canvasTex(128, 128, (g) => { g.fillStyle = kind === 'd' ? '#ff7a1a' : kind === 's' ? '#2f8cff' : kind === 'ds' ? '#a24bff' : 'rgba(80,80,80,.8)'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind === 'd' ? '⚙' : kind === 's' ? '↔' : kind === 'ds' ? '★' : '·', 64, 68); });
  return markTex[kind];
}
function markWheels() {
  const m = ADJ.model; if (!m) return; ADJ.marks = [];
  (m.userData.wheels || []).forEach(w => { if (w.userData.side < 0 && ADJ.isPhoto) return; if (!ADJ.isPhoto && w.position.z < 0) return; const u = w.userData, k = u.drive && u.steer ? 'ds' : u.drive ? 'd' : u.steer ? 's' : 'n'; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mark(k), depthTest: false, transparent: true, opacity: 0 })); s.scale.set(1.4, 1.4, 1); s.position.set(0, (u.r || .58) + 1.4, 0); s.renderOrder = 10; w.add(s); ADJ.marks.push(s); });
}

/* =================== abrir / fechar =================== */
export function initGarage(ctx) { X = ctx; bindUI(); }
export async function openGarage(carId) {
  GA.on = true; X.onEnter && X.onEnter();
  $('gar').classList.remove('hide'); if (!V) setupView(); else { V.on = true; V.last = performance.now(); const l = () => { if (!V.on) return; requestAnimationFrame(l); tick(); }; l(); }
  await selectCar(carId || X.CFG.car); refreshWall();
  setTimeout(() => loadAI().catch(() => { }), 1500); // a IA de recorte já fica pronta para o primeiro escaneamento
}
export function closeGarage() { if (!GA.on) return; GA.on = false; stopLive(); if (V) V.on = false; $('gar').classList.add('hide'); drawer(false); sheet(null); }
async function selectCar(id) {
  const my = X.myCars(), mine = my.find(c => c.id === id), demo = X.DEMO_CARS.find(c => c.id === id) || (!mine && X.DEMO_CARS[0]);
  ADJ.dirty = false; ADJ.strokes = []; ADJ.tool = ADJ.tool || 'girar'; ADJ.br = ADJ.br || .07; ADJ.fo = ADJ.fo || .6; ADJ.isNew = false; ADJ.wiz = 0; ADJ.selPart = null;
  if (mine && mine.model) { ADJ.car = JSON.parse(JSON.stringify(mine)); ADJ.isPhoto = false; ADJ.p = freshParams(mine.params || {}); ADJ.imgs = {}; ADJ.modelObj = await LIB.instance(mine.model); if (!ADJ.modelObj) X.toast('O modelo 3D deste carrinho não está mais na biblioteca.'); }
  else if (mine) { ADJ.car = JSON.parse(JSON.stringify(mine)); ADJ.isPhoto = true; ADJ.p = freshParams(mine.params || {}); ADJ.p.sculpt = (ADJ.p.sculpt || []).slice(); ADJ.imgs = {}; for (const k of Object.keys(mine.imgs)) ADJ.imgs[k] = await CP.loadURL(mine.imgs[k]); }
  else { ADJ.car = { id: demo.id, name: demo.name }; ADJ.isPhoto = false; ADJ.p = Object.assign({ engine: 'v6', turbo: 'turbo', wstyle: 'normal', axles: defaultAxles() }, (X.CFG.dp || {})[demo.id] || {}); }
  if (ADJ.isPhoto) await LIB.ensureParams(ADJ.p);
  rebuild(); if (ADJ.isPhoto && !ADJ.p.axles && ADJ.model) ADJ.p.axles = ADJ.model.userData.inner.userData.axles.map(a => ({ u: +a.u.toFixed(3), drive: a.drive, steer: a.steer }));
  $('gName').textContent = ADJ.car.name || 'Carrinho novo'; if (GA.on && $('gDrawer').classList.contains('on')) renderTab();
}

/* =================== interface =================== */
function bindUI() {
  $('gBack').onclick = async () => { AU.sfx('tap'); if (ADJ.dirty && !confirm('Sair sem salvar as mudanças deste carrinho?')) return; closeGarage(); X.onExit(); };
  $('gScanBtn').onclick = () => { AU.init(); AU.sfx('ui'); sheet('scan'); };
  $('gFine').onclick = () => { AU.sfx('tap'); editMode(false); drawer(!$('gDrawer').classList.contains('on')); };
  $('gEditB').onclick = () => { AU.sfx('ui'); editMode(!ADJ.edit); };
  $('gTest').onclick = async () => { AU.sfx('ui'); if (SCAN.on) return; const id = await saveCar(true); if (!id) return; closeGarage(); X.onTest(id); };
  $('gCars').onclick = () => { AU.sfx('tap'); sheet('cars'); };
  $('gUnderB').onclick = () => { if (!V) return; V.pit = V.pit > 0 ? -.9 : .3; V.hold = 12; AU.sfx('tap'); $('gUnderB').classList.toggle('on', V.pit < 0); };
  $('gFind').onclick = () => { AU.sfx('tap'); sheet($('gSheet').classList.contains('on') && $('gSheet').dataset.k === 'find' ? null : 'find'); };
  $('gWallX').onclick = () => { AU.sfx('tap'); leaveWall(); }; $('gWallF').onclick = () => { AU.sfx('tap'); sheet('find'); };
  $('gLamp').onclick = () => { AU.sfx('tap'); sheet($('gSheet').classList.contains('on') && $('gSheet').dataset.k === 'lamp' ? null : 'lamp'); };
  $('gSnd').onclick = () => { X.toggleSound(); $('gSnd').textContent = X.CFG.snd ? '🔊' : '🔇'; };
  $('gSnd').textContent = X.CFG.snd ? '🔊' : '🔇';
}
function sheet(kind) {
  const s = $('gSheet'); if (!kind) { s.classList.remove('on'); return; }
  if (kind === 'scan') {
    s.innerHTML = `<div class="gsh"><b>Escanear carrinho</b><button class="gx" data-x>×</button></div><p class="gp">Uma foto de lado, com a frente virada para a direita, em fundo liso e claro. O jogo faz o 3D nas proporções do jogo.</p>
      <div class="gsrc"><button id="sCam"><span>📷</span>Câmera</button><label><span>🖼️</span>Galeria<input type="file" accept="image/*" id="sGal"></label><button id="sDemo"><span>🚗</span>Carro demo</button><button id="sMake"><span>✏️</span>Criar do zero</button></div>
      <p class="gp" style="margin-top:6px">✏️ <b>Criar do zero</b>: escolha um modelo (sedã, picape, F1, ônibus…) ou desenhe o contorno com a caneta de curvas, desenhe os vidros e pinte.</p>
      <input type="file" accept="image/*" capture="environment" id="sCamF">`;
    s.querySelector('[data-x]').onclick = () => sheet(null);
    $('sCam').onclick = () => { sheet(null); openCam(); };
    const onFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; sheet(null); try { startScan(await CP.loadFile(f)); } catch (er) { X.toast('Não consegui abrir essa foto.'); } };
    $('sGal').onchange = onFile; $('sCamF').onchange = onFile;
    $('sDemo').onclick = () => { sheet(null); startScan(demoPhoto()); };
    $('sMake').onclick = () => { sheet(null); makeCar(); };
  } else if (kind === 'find') {
    const L = wallList();
    s.innerHTML = `<div class="gsh"><b>🔍 Achar na vitrine</b><button class="gx" data-x>×</button></div><input class="txt" id="fdQ" placeholder="Nome ou número da vaga (1 a 100)" autocomplete="off" style="width:100%"><div class="gcars" id="fdR" style="margin-top:8px"></div><button class="gbtn" id="fdAll" style="width:100%;margin-top:8px">🗄️ Ver a vitrine inteira (${L.length}/100)</button>`;
    s.dataset.k = 'find'; s.querySelector('[data-x]').onclick = () => sheet(null);
    const draw = () => { const q = $('fdQ').value.trim().toLowerCase(), n = parseInt(q, 10), R = L.map((c, k) => [c, k]).filter(([c, k]) => !q || (n && String(n) === q ? k + 1 === n : (c.name || '').toLowerCase().includes(q))).slice(0, 40);
      $('fdR').innerHTML = R.length ? R.map(([c, k]) => `<button class="gcar${c.id === X.CFG.car ? ' on' : ''}" data-k="${k}"><b style="font-size:18px;color:#ffd23a">#${k + 1}</b><b>${X.esc(c.name)}</b></button>`).join('') : '<p class="gp">Nenhum carrinho com esse nome ou número.</p>';
      $('fdR').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { AU.sfx('tap'); sheet(null); goWall(+b.dataset.k); }); };
    $('fdQ').oninput = draw; $('fdQ').onkeydown = e => { if (e.key === 'Enter') { const b = $('fdR').querySelector('[data-k]'); b && b.click(); } }; draw(); setTimeout(() => $('fdQ').focus(), 50);
    $('fdAll').onclick = () => { AU.sfx('ui'); sheet(null); goWall(null); };
  } else if (kind === 'lamp') {
    const L = X.CFG.lamp = Object.assign({ c: 'quente', i: 1, hex: '#ffd4a0' }, X.CFG.lamp || {}), nat = X.CFG.gTheme === 'natal';
    s.innerHTML = `<div class="gsh"><b>💡 Luz do abajur</b><button class="gx" data-x>×</button></div>
      <div class="gseg" id="lpC">${Object.entries(LAMP_COLORS).map(([k, v]) => `<button data-v="${k}" class="${L.c === k ? 'on' : ''}">${v[1] ? `<i class="lpdot" style="background:${v[1]}"></i>` : ''}${v[0]}</button>`).join('')}<label class="${L.c === 'custom' ? 'on' : ''}" style="display:inline-flex;gap:6px;align-items:center">🎨 Outra <input type="color" id="lpHex" value="${L.hex}"></label></div>
      <label class="glbl">Intensidade <b id="lpIN">${Math.round(L.i * 100)}%</b><input type="range" id="lpI" min="0" max="1.6" step=".02" value="${L.i}"></label>
      <div class="glbl">🎄 Edição especial</div><button class="gbtn${nat ? ' p' : ''}" id="lpNat" style="width:100%">${nat ? '✓ Tema de Natal ativado na garagem' : 'Ativar tema de Natal na garagem'}</button>
      <p class="gp">O tema enfeita a garagem (pisca-pisca, árvore, neve). Os enfeites do carrinho (pisca-pisca, gorro e saco de presentes) ficam no Ajuste Fino › 🎄 Natal.</p>`;
    s.dataset.k = 'lamp';
    s.querySelector('[data-x]').onclick = () => sheet(null);
    s.querySelectorAll('#lpC button').forEach(b => b.onclick = () => { AU.sfx('tap'); L.c = b.dataset.v; X.save(); applyLamp(); sheet('lamp'); });
    $('lpHex').oninput = e => { L.c = 'custom'; L.hex = e.target.value; applyLamp(); }; $('lpHex').onchange = () => { X.save(); sheet('lamp'); };
    $('lpI').oninput = e => { L.i = +e.target.value; $('lpIN').textContent = Math.round(L.i * 100) + '%'; applyLamp(); }; $('lpI').onchange = () => X.save();
    $('lpNat').onclick = () => { AU.sfx('ui'); X.CFG.gTheme = nat ? '' : 'natal'; if (!nat && !(X.CFG.lamp.c && X.CFG.lamp.c !== 'quente')) X.CFG.lamp.c = 'quente'; X.save(); applyLamp(); sheet('lamp'); if (!nat) { X.toast('🎄 Feliz Natal! Enfeite o carrinho no Ajuste Fino › Natal', 2400); AU.sfx('win'); } };
  } else if (kind === 'cars') {
    const my = X.myCars();
    s.innerHTML = `<div class="gsh"><b>Meus carrinhos</b><button class="gx" data-x>×</button></div><div class="gcars">${my.map(c => { const side = c.thumb || c.imgs.lado_dir || c.imgs.lado_esq || Object.values(c.imgs)[0] || ''; return `<button class="gcar${c.id === ADJ.car.id ? ' on' : ''}" data-id="${c.id}"><img src="${side}" alt=""><b>${X.esc(c.name)}</b><span class="gdel" data-del="${c.id}" role="button" aria-label="Apagar">×</span></button>`; }).join('')}${X.DEMO_CARS.map(c => `<button class="gcar${c.id === ADJ.car.id ? ' on' : ''}" data-id="${c.id}"><img src="${X.thumb(c.id)}" alt=""><b>${X.esc(c.name)}</b><small>exemplo</small></button>`).join('')}</div>
      <p class="gp" style="margin-top:8px">${my.length ? 'Toque para pôr na plataforma. O selecionado é o da corrida.' : 'Escaneie um carrinho seu para ele aparecer aqui.'}</p>`;
    s.querySelector('[data-x]').onclick = () => sheet(null);
    s.querySelectorAll('.gcar').forEach(b => b.onclick = async e => {
      const del = e.target.dataset.del; if (del) { e.stopPropagation(); if (!confirm('Apagar este carrinho?')) return; await CP.deleteCar(del); await X.reloadCars(); refreshWall(); if (X.CFG.car === del) { X.CFG.car = 'demo0'; X.save(); } if (ADJ.car.id === del) await selectCar(X.CFG.car); sheet('cars'); return; }
      if (ADJ.dirty && !confirm('Trocar sem salvar as mudanças?')) return;
      AU.sfx('ui'); X.CFG.car = b.dataset.id; X.save(); X.syncMenu(); await selectCar(b.dataset.id); sheet(null); refreshWall();
    });
  }
  if (kind !== 'lamp' && kind !== 'find') delete s.dataset.k;
  s.classList.add('on');
}

/* ---------- gaveta Ajuste Fino ---------- */
const TABS = [['natal', '🎄 Natal'], ['rodas', '🛞 Rodas'], ['motor', '🔥 Motor'], ['alinhar', '🎯 Alinhar foto'], ['estrutura', '🏗 Estrutura'], ['vidros', '🪟 Vidros'], ['interior', '💺 Interior'], ['adesivos', '🏷 Adesivos'], ['pecas', '🧩 Peças'], ['esculpir', '🖐 Esculpir'], ['forma', '📐 Forma'], ['fotos', '🖼 Fotos'], ['prontos', '📦 Prontos']];
function drawer(on, tab) {
  if (on && ADJ.edit) editMode(false);
  const d = $('gDrawer'); d.classList.toggle('on', !!on); $('gFine').classList.toggle('on', !!on);
  if (!on) { ADJ.tab = null; return; } ADJ.tab = tab || ADJ.tab || 'rodas'; renderTab();
}
const WIZ = [null, ['fotos', 'Passo 1 de 4 · Todos os ângulos', 'Lado, frente e traseira já dão o contorno de cada ponta. Se quiser mais detalhe, acrescente de cima (bem reto) e por baixo. A IA recorta cada foto; se errar, contorne com o dedo. Depois toque em ✨ Lapidar automático.'], ['rodas', 'Passo 2 de 4 · Rodas', 'Confira onde ficam as rodas, quais puxam (tração ⚙) e quais viram (direção ↔). Dá para tirar ou acrescentar eixos e escolher o tipo de roda e de pneu.'], ['motor', 'Passo 3 de 4 · Motor', 'Escolha o motor, o turbo e o tipo de roda.'], ['forma', 'Passo 4 de 4 · Nome', 'Dê um nome e salve. Antes, se quiser, toque em ✨ Lapidar automático para a IA comparar com as fotos e corrigir.']];
function renderTab() {
  if (ADJ.tab === 'rodas' && !ADJ._lwLoading) { ADJ._lwLoading = true; LIB.listModels().then(L => { ADJ.libWheels = L.filter(r => r.kind === 'roda'); ADJ._lwLoading = false; if (ADJ.tab === 'rodas' && JSON.stringify(ADJ.libWheels.map(r => r.id)) !== ADJ._lwKey) { ADJ._lwKey = JSON.stringify(ADJ.libWheels.map(r => r.id)); renderTab(); } }); }
  const d = $('gDrawer'), t = ADJ.tab, P = ADJ.p, esc = X.esc;
  const sl = (id, n, min, max, st, v) => `<label class="glbl">${n}<input type="range" id="${id}" min="${min}" max="${max}" step="${st}" value="${v}"></label>`;
  const wz = WIZ[ADJ.wiz];
  let body = '';
  if (t === 'natal') {
    const x = P.xmas || {}, tg = (k, n, d) => `<button class="gt${x[k] ? ' on d' : ''}" data-xm="${k}" style="flex:1;min-height:52px;text-align:left"><b>${n}</b><small style="display:block;opacity:.75;font-weight:400">${d}</small></button>`;
    body = `<p class="gp">🎄 Edição especial de Natal para este carrinho. Vale na garagem, nas corridas, na batalha e na Aventura.</p>
      <div class="grow" style="flex-wrap:wrap;gap:6px">${tg('luzes', '✨ Pisca-pisca', 'luzes em volta da lataria e no teto')}${tg('gorro', '🎅 Gorro do Papai Noel', 'balança com a arrancada, a freada e as curvas')}${tg('saco', '🎁 Saco de presentes', 'quando bate, caem presentes na pista')}</div>
      ${x.luzes ? `<div class="glbl">Cor das luzes</div><div class="gseg" id="xmC">${Object.entries(XM.LIGHT_SETS).map(([k, v]) => `<button data-v="${k}" class="${(x.cor || 'multi') === k ? 'on' : ''}">${v[1].slice(0, 3).map(c => `<i class="lpdot" style="background:${c}"></i>`).join('')}${v[0]}</button>`).join('')}</div><div class="glbl">Jeito de piscar</div><div class="gseg" id="xmP">${Object.entries(XM.BLINK).map(([k, v]) => `<button data-v="${k}" class="${(x.pisca || 'pisca') === k ? 'on' : ''}">${v}</button>`).join('')}</div>` : ''}
      ${x.saco ? '<p class="gp">Na pista, presente que cai de outro carrinho vale <b>+10 🪙</b> se você passar por cima.</p>' : ''}
      ${X.CFG.gTheme !== 'natal' ? '<button class="gbtn" id="xmTheme" style="width:100%;margin-top:6px">🎄 Ativar também o tema de Natal na garagem</button>' : ''}`;
  } else if (t === 'rodas') {
    const ax = P.axles || defaultAxles(); const fixed = !ADJ.isPhoto;
    body = `<p class="gp">${driveName(ax)} · ${ax.filter(a => a.steer).length ? 'vira com ' + ax.filter(a => a.steer).length + ' eixo(s)' : '<b style="color:#ff8a5a">nenhum eixo vira!</b>'}. <span class="gk"><i style="background:#ff7a1a"></i>tração</span> <span class="gk"><i style="background:#2f8cff"></i>direção</span></p>
      <div class="gax">${ax.map((a, i) => `<div class="garow"><b>Eixo ${i + 1}<small>${a.u >= .5 ? 'frente' : 'trás'}</small></b>
        ${fixed ? '' : `<input type="range" data-ax="${i}" min=".03" max=".97" step=".005" value="${a.u}" aria-label="Posição do eixo ${i + 1}">`}
        ${fixed ? '' : `<label class="gsz">Tam.<input type="range" data-sz="${i}" min=".6" max="1.7" step=".02" value="${a.sz || 1}" aria-label="Tamanho das rodas do eixo ${i + 1}"></label><label class="gsz">↔ Larg.<input type="range" data-tw="${i}" min=".7" max="1.7" step=".01" value="${a.tw || 1}" aria-label="Distância entre a roda esquerda e a direita do eixo ${i + 1}"></label>`}<button class="gt${a.drive ? ' on d' : ''}" data-dr="${i}">⚙ Tração</button><button class="gt${a.steer ? ' on s' : ''}" data-st="${i}">↔ Direção</button>${!fixed && ax.length > 2 ? `<button class="gt gtrm" data-rm="${i}" aria-label="Tirar eixo">🗑 Tirar</button>` : ''}</div>`).join('')}</div>
      ${fixed ? '<p class="gp">Carrinho de exemplo: as rodas ficam no lugar; escaneie um seu para mexer nos eixos.</p>' : `<div class="grow"><button class="gbtn" id="gAddAx" ${ax.length >= 4 ? 'disabled' : ''}>＋ Acrescentar eixo</button><button class="gbtn" id="gMarkW">🎯 Marcar as rodas na foto</button></div>${P.wmarks && P.wmarks.length ? '<p class="gp">As rodas seguem as marcas da foto (posição e tamanho). Para mexer à mão, limpe as marcas no editor.</p>' : ''}`}
      ${fixed ? '' : `<div class="glbl">Distância entre as rodas</div>${sl('gWb', '↕ Entre-eixos (da frente até a traseira)', .7, 1.35, .01, P.wb ?? 1)}${sl('gTr', '↔ Bitola (da roda esquerda até a direita)', .7, 1.9, .01, P.track ?? 1)}<p class="gp">Entre-eixos maior = mais estável e vira menos; bitola maior = mais aderência nas curvas. ${P.wmarks && P.wmarks.length ? 'As marcas da foto continuam valendo: estes ajustes afastam ou aproximam a partir delas.' : ''} <button class="gbtn" id="gWbR" style="min-height:32px;font-size:13px">↺ Voltar ao da foto</button></p>`}
      ${ADJ.isPhoto && ADJ.libWheels && ADJ.libWheels.length ? `<div class="glbl">Rodas da sua biblioteca 3D</div><div class="gseg" id="gLW"><button data-v="" class="${!P.libWheel ? 'on' : ''}">Rodas do jogo</button>${ADJ.libWheels.map(r => `<button data-v="${r.id}" class="${P.libWheel === r.id ? 'on' : ''}">${X.esc(r.name)}</button>`).join('')}</div>` : ''}
      ${ADJ.isPhoto ? `<div class="glbl">Pneu</div><div class="gseg" id="gTi">${Object.entries(TIRES).map(([k, v]) => `<button data-v="${k}" class="${(P.tire || 'liso') === k ? 'on' : ''}">${v}</button>`).join('')}</div><div class="glbl">Tipo de roda (aro)</div><div class="gseg" id="gRim">${Object.entries(RIMS).map(([k, v]) => `<button data-v="${k}" class="${(P.rim || 'foto') === k ? 'on' : ''}">${v}</button>`).join('')}</div>` : ''}
      <div class="glbl">Tipo de roda</div><div class="gseg" id="gWs">${Object.entries(WSTYLES).map(([k, v]) => `<button data-v="${k}" class="${P.wstyle === k ? 'on' : ''}">${v.n}</button>`).join('')}</div>
      ${ADJ.isPhoto ? sl('gWd', 'Tamanho das rodas', .05, .14, .002, P.wrad ?? .085) : ''}`;
  } else if (t === 'motor') {
    const S = carStats(P), bar = (n, v) => `<div class="gstat"><span>${n}</span><i><b style="width:${clamp(v, 0, 1) * 100}%"></b></i></div>`;
    body = `<div class="geng">${Object.entries(ENGINES).map(([k, e]) => `<button data-e="${k}" class="${P.engine === k ? 'on' : ''}"><span>${e.ic}</span><b>${e.n}</b><small>${e.d}</small></button>`).join('')}</div>
      <div class="glbl">Turbo</div><div class="gseg" id="gTb">${Object.entries(TURBOS).map(([k, v]) => `<button data-v="${k}" class="${P.turbo === k ? 'on' : ''}">${v.n}</button>`).join('')}</div>
      <div class="glbl">Tipo de roda</div><div class="gseg" id="gWs">${Object.entries(WSTYLES).map(([k, v]) => `<button data-v="${k}" class="${P.wstyle === k ? 'on' : ''}">${v.n}</button>`).join('')}</div>
      <div class="gstats">${bar('Velocidade', (S.maxv - .85) / .35 + (S.turbo.mult ? .1 : 0))}${bar('Arrancada', (S.acc - .8) / .7)}${bar('Curvas', (S.grip * S.turn - .5) / 1)}${bar('Turbo', S.turbo.mult ? (S.turbo.mult - 1) / .7 : 0)}</div>`;
  } else if (t === 'alinhar') {
    const vs = [['lado_dir', 'Lado'], ['topo', 'Cima'], ['frente', 'Frente'], ['tras', 'Traseira'], ['baixo', 'Baixo'], ['lado_esq', 'Lado esq.']].filter(v => ADJ.imgs[v[0]]); if (!ADJ.alView || !ADJ.imgs[ADJ.alView]) ADJ.alView = 'lado_dir';
    const a = (P.align = P.align || {})[ADJ.alView] || {};
    body = ADJ.isPhoto ? `<p class="gp">Ajuste a foto em cima do carrinho 3D: escolha o lado, depois arraste com o dedo para mover e use dois dedos para aumentar ou diminuir. Dá para girar e espelhar.</p>
      <div class="gseg" id="alV">${vs.map(v => `<button data-v="${v[0]}" class="${ADJ.alView === v[0] ? 'on' : ''}">${v[1]}</button>`).join('')}</div>
      <div class="gseg" id="alM" style="margin-top:6px"><button data-m="mover" class="${ADJ.alMode === 'mover' ? 'on' : ''}">✥ Mover a foto no 3D</button><button data-m="olhar" class="${ADJ.alMode !== 'mover' ? 'on' : ''}">✋ Girar a câmera</button><button id="alF" class="${a.f ? 'on' : ''}">⇋ Espelhar</button><button id="alR">↺ Voltar ao normal</button></div>
      <div class="g2">${sl('alX', 'Mover ↔', -.5, .5, .002, a.ox || 0)}${sl('alY', 'Mover ↕', -.5, .5, .002, a.oy || 0)}${sl('alSX', 'Largura', .4, 2, .005, a.sx || 1)}${sl('alSY', 'Altura', .4, 2, .005, a.sy || 1)}${sl('alRo', 'Girar', -45, 45, .5, (a.r || 0) * 180 / Math.PI)}</div>` : '<p class="gp">Escaneie um carrinho seu para alinhar as fotos no 3D.</p>';
  } else if (t === 'estrutura') {
    body = ADJ.isPhoto ? `<p class="gp">Escolha a estrutura do carrinho. Sem vidros, a chapa ganha espessura (não fica fina como papel) e aparece o interior.</p>
      <div class="geng">${Object.entries(STRUCTS).map(([k, v]) => `<button data-s="${k}" class="${(P.struct || 'fechada') === k ? 'on' : ''}"><b>${v[0]}</b><small>${v[1]}</small></button>`).join('')}</div>
      ${sl('gTh', 'Espessura da chapa', .02, .25, .005, P.thick ?? .08)}<p class="gp">As janelas da armação seguem a linha da cintura e o teto lidos da foto. Para janelas exatas, marque os vidros em Vidros e escolha Armação.</p><div class="glbl">⬇⬆ Partes fundas e elevadas</div><div class="grow" style="flex-wrap:wrap"><button class="gbtn p" data-vol="deep">⬇ Desenhar parte funda</button><button class="gbtn p" data-vol="raised">⬆ Desenhar parte elevada</button>${(P.deep || []).length + (P.extr || []).length ? `<button class="gbtn" data-vol="clr">🗑 Tirar todas (${(P.deep || []).length + (P.extr || []).length})</button>` : ''}</div><p class="gp">Contorne com a caneta de curvas em cima da foto de lado: a parte funda afunda (caçamba, banheira de jipe, pá) e a elevada vira peça 3D (escada, rack, aerofólio).</p>` : '<p class="gp">Escaneie um carrinho seu para escolher a estrutura.</p>';
  } else if (t === 'vidros') {
    body = ADJ.isPhoto ? `<p class="gp">O jogo acha os vidros na foto sozinho; você confere e corrige marcando na imagem. Também dá para marcar onde o carrinho é vazado (dá para ver através).</p>
      <div class="grow"><button class="gbtn p" id="gAutoG">🔍 Achar vidros</button><button class="gbtn" id="gMarkG">🖐 Marcar vidros na foto</button><button class="gbtn" id="gMarkO">◌ Marcar vazado</button><button class="gbtn" id="gMarkF">💡 Faróis</button><button class="gbtn" id="gMarkV">⬆⬇ Volume</button></div>
      <button class="gbtn p" id="gSwap" style="width:100%;margin:6px 0">🔀 Escolher o que é vidro e o que é vazado (inteligente)</button><label class="glbl">Espessura da chapa (beira dos vazados e janelas) <input type="range" data-thk min=".02" max=".25" step=".005" value="${P.thick ?? .08}"></label>
      <div class="glbl">Buracos direto no 3D</div><div class="gseg" id="gHole"><button data-h="" class="${!ADJ.holeTool ? 'on' : ''}">✋ Só olhar</button><button data-h="tapar" class="${ADJ.holeTool === 'tapar' ? 'on' : ''}">🩹 Tapar buraco</button><button data-h="abrir" class="${ADJ.holeTool === 'abrir' ? 'on' : ''}">✂ Abrir buraco</button></div>
      ${ADJ.holeTool ? '<p class="gp">Toque no carrinho onde quer ' + (ADJ.holeTool === 'tapar' ? 'tapar (fecha vazados e vidros abertos ali)' : 'abrir um vazado') + '.</p>' : ''}
      <div class="glbl">Vidro</div><div class="gseg" id="gGl">${Object.entries(GLASS).map(([k, v]) => `<button data-v="${k}" class="${(P.glass || 'fume') === k ? 'on' : ''}"><i class="gsw" style="background:${v[1]}"></i>${v[0]}</button>`).join('')}</div>
      <div class="g2"><label class="glbl">Cor do vidro<input type="color" id="gGc" value="${P.glassColor || GLASS[P.glass || 'fume'][1]}"></label><label class="glbl">Cor do interior<input type="color" id="gIc" value="${P.interior || '#3a2a22'}"></label></div>
      ${(GLASS[P.glass || 'fume'] || [])[2] === 0 ? `<button class="gbtn${P.glassSee ? ' p' : ''}" id="gSee" style="width:100%;margin-top:6px">👁 Ver através do vidro ${P.glassSee ? '✓' : ''}</button>` : ''}
      ${ADJ.car && ADJ.car.design ? '<button class="gbtn" id="gRedraw" style="width:100%;margin-top:6px">✏️ Editar o desenho do carrinho</button>' : ''}
      <p class="gp">${(P.glass === 'aberto' || P.glass === 'transparente' || P.hasOpen || P.glassSee) ? 'Interior à mostra pelos vidros: escolha o estilo em 💺 Interior. Para desenhar janelas com borda lisa, use ✒️ Curvas em Marcar vidros.' : 'Ligue 👁 Ver através, ou escolha Transparente ou Aberto, para ver os bancos e o interior.'}</p>` : '<p class="gp">Escaneie um carrinho seu para marcar vidros e partes vazadas.</p>';
  } else if (t === 'interior') {
    const st = P.intStyle || 'classico', see = (GLASS[P.glass || 'fume'] || [])[2] > 0 || P.glassSee || P.hasOpen || (P.struct && P.struct !== 'fechada');
    body = ADJ.isPhoto ? `<p class="gp">Escolha como é o lado de dentro. Ele aparece pelos vidros transparentes ou abertos.</p>
      <div class="geng">${Object.entries(INTERIORS).map(([k, v]) => `<button data-is="${k}" class="${st === k ? 'on' : ''}"><b>${v[0]}</b><small>${v[1]}</small></button>`).join('')}</div>
      <div class="g2"><label class="glbl">Cor dos bancos<input type="color" id="gIc2" value="${P.interior || '#3a2a22'}"></label><label class="glbl">Cor dos detalhes<input type="color" id="gIa" value="${P.intAcc || '#d8232a'}"></label></div>
      ${see ? '' : '<button class="gbtn p" id="gSee2" style="width:100%;margin-top:6px">👁 Deixar os vidros transparentes para ver</button>'}` : '<p class="gp">Escaneie ou crie um carrinho seu para escolher o interior.</p>';
  } else if (t === 'adesivos') {
    const L = STK.all(), pl = (P.stickers = P.stickers || []), sp = ADJ.stkSel != null ? pl[ADJ.stkSel] : null, pend = ADJ.stkPend;
    body = !ADJ.isPhoto ? '<p class="gp">Escaneie ou crie um carrinho seu para colar adesivos.</p>' : pend ? `<p class="gp">Como quer guardar este adesivo?</p>
      <div class="gstk">${pend.cut ? `<button data-pk="cut"><img src="${pend.cut.toDataURL()}" alt=""><small>✂ Recortado</small></button>` : ''}<button data-pk="whole"><img src="${pend.whole.toDataURL()}" alt=""><small>▭ Imagem inteira</small></button></div>
      <label class="glbl">Nome<input class="txt" id="stkNm" value="${X.esc(pend.name)}" maxlength="24"></label><button class="gbtn" id="stkCancel" style="width:100%">Cancelar</button>`
      : `<p class="gp">${ADJ.stkArm ? '👉 Toque no carrinho onde quer colar.' : 'Escolha um adesivo da biblioteca e toque no carrinho para colar. Importe imagens suas: o jogo recorta o fundo e guarda aqui para usar depois.'}</p>
      <div class="gstk">${L.map(x => `<button data-sid="${x.id}" class="${ADJ.stkArm === x.id ? 'on' : ''}"><img src="${STK.thumb(x.id)}" alt=""><small>${X.esc(x.name)}</small>${x.user ? `<i data-sdel="${x.id}" aria-label="Apagar">×</i>` : ''}</button>`).join('')}<label class="gstkadd">＋<small>Importar imagem</small><input type="file" accept="image/*" id="stkFile" hidden></label></div>
      <div class="gseg" id="stkSide" style="margin-top:6px"><button data-k="um" class="${ADJ.stkBoth ? '' : 'on'}">Só no lado tocado</button><button data-k="lados" class="${ADJ.stkBoth ? 'on' : ''}">Nos dois lados</button></div>
      ${pl.length ? `<div class="glbl">No carrinho</div><div class="gseg">${pl.map((x, i) => `<button data-ps="${i}" class="${ADJ.stkSel === i ? 'on' : ''}">${X.esc((L.find(y => y.id === x.id) || { name: 'Adesivo' }).name)} · ${({ lado_dir: 'direita', lado_esq: 'esquerda', lados: 'dois lados', topo: 'capô/teto', frente: 'frente', tras: 'traseira' })[x.k] || ''}</button>`).join('')}</div>` : ''}
      ${sp ? `<p class="gp">Toque no carrinho para mudar o lugar deste adesivo.</p><div class="g2">${sl('skS', 'Tamanho', .04, .9, .005, sp.s)}${sl('skR', 'Girar', -180, 180, 1, (sp.r || 0) * 180 / Math.PI)}${sl('skO', 'Transparência', .2, 1, .02, sp.o ?? 1)}</div>
      <div class="grow"><button class="gbtn" id="skF">⇋ Espelhar</button><button class="gbtn" id="skD">🗑 Tirar</button><button class="gbtn p" id="skOk">✓ Pronto</button></div>` : ''}`;
  } else if (t === 'pecas') {
    const pl = P.parts || [], sp = ADJ.selPart != null ? pl[ADJ.selPart] : null;
    body = ADJ.isPhoto ? `<div class="gseg">${Object.entries(PARTS).map(([k, n]) => `<button data-add="${k}">＋ ${n}</button>`).join('')}</div>
      ${pl.length ? `<div class="glbl">No carrinho</div><div class="gseg">${pl.map((x, i) => `<button data-sel="${i}" class="${ADJ.selPart === i ? 'on' : ''}">${x.k === 'lib' ? X.esc(x.name || 'Peça') : PARTS[x.k]}${x.mirror ? ' ×2' : ''}</button>`).join('')}</div>` : ''}
      ${sp ? `<p class="gp">Toque no carrinho para pôr a peça ali${['cubo', 'bola', 'cilindro'].includes(sp.k) ? ' · em Esculpir dá para moldar esta peça como massinha' : ''}.</p>
      <div class="g2">${sl('pU', 'Frente ↔ trás', -.15, 1.15, .005, sp.u)}${sl('pV', 'Altura', -.2, 2, .005, sp.v)}${sl('pW', 'Lado', -.8, .8, .005, sp.w)}${sl('pS', 'Tamanho', .2, 3, .02, sp.s)}${sl('pRy', 'Girar', -180, 180, 1, sp.ry || 0)}${sl('pRx', 'Inclinar', -180, 180, 1, sp.rx || 0)}</div>
      <div class="grow"><label class="glbl" style="margin:0">Cor<input type="color" id="pC" value="${sp.c || '#888888'}"></label><button class="gbtn${sp.mirror ? ' p' : ''}" id="pM">⇋ Par espelhado</button><button class="gbtn" id="pDel">🗑 Tirar</button></div>` : pl.length ? '<p class="gp">Escolha uma peça para mexer.</p>' : '<p class="gp">Acrescente motor exposto, aerofólio, step (roda extra), escapamento, faróis ou formas para esculpir.</p>'}` : '<p class="gp">Escaneie um carrinho seu para acrescentar peças.</p>';
  } else if (t === 'esculpir') {
    body = ADJ.isPhoto ? `<div class="gseg" id="gTools">${[['girar', '✋ Girar'], ['pull', '⬆ Puxar'], ['push', '⬇ Empurrar'], ['flat', '◼ Quadrado'], ['hole', '● Furar'], ['smooth', '〰 Alisar'], ['gloss', '✨ Brilho'], ['matte', '▫ Fosco']].map(([k, n]) => `<button data-t="${k}" class="${ADJ.tool === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="gp" id="gTip"></p><div class="g2">${sl('gBr', 'Pincel', .02, .2, .005, ADJ.br)}${sl('gFo', 'Força', .15, 1.5, .05, ADJ.fo)}</div>
      <div class="grow"><button class="gbtn" id="gUndo">↩ Desfazer</button><button class="gbtn" id="gClr">🧽 Limpar</button><button class="gbtn" id="gUnder">🔃 Ver por baixo</button></div><div class="glbl">⬇⬆ Partes fundas e elevadas</div><div class="grow" style="flex-wrap:wrap"><button class="gbtn p" data-vol="deep">⬇ Desenhar parte funda</button><button class="gbtn p" data-vol="raised">⬆ Desenhar parte elevada</button>${(P.deep || []).length + (P.extr || []).length ? `<button class="gbtn" data-vol="clr">🗑 Tirar todas (${(P.deep || []).length + (P.extr || []).length})</button>` : ''}</div><p class="gp">Contorne com a caneta de curvas em cima da foto de lado: a parte funda afunda (caçamba, banheira de jipe, pá) e a elevada vira peça 3D (escada, rack, aerofólio).</p>`
      : '<p class="gp">Escaneie um carrinho seu (📸) para esculpir como massinha: puxar, empurrar, afundar quadrado, furar, alisar e pintar o brilho.</p>';
  } else if (t === 'forma') {
    body = (ADJ.isPhoto ? `<div class="grow"><button class="gbtn${P.sym !== false ? ' p' : ''}" id="gSym">⇋ Simetria ${P.sym !== false ? 'ligada' : 'desligada'}</button></div><p class="gp">${P.sym !== false ? 'Os dois lados ficam iguais (forma e escultura espelhadas).' : 'Cada lado segue a foto como ela é.'}</p><div class="grow"><button class="gbtn p" data-lap>✨ Lapidar automático</button><button class="gbtn" data-aif>🤖 Completar com IA</button></div>${sl('gPol', 'Lapidar a lataria (alisar sem perder a forma)', 0, 3, .25, P.polish ?? 1)}${sl('gDep', 'Relevo pela luz e sombra da foto', 0, 1, .02, P.relief || 0)}<div class="g2">${sl('gSw', 'Largura', .7, 1.4, .01, P.sw)}${sl('gSh', 'Altura', .7, 1.3, .01, P.sh)}${sl('gSm', 'Contorno suave', 0, 8, 1, P.smooth)}${sl('gShine', 'Brilho da pintura', 0, 1, .01, P.shine)}</div>
      <label class="glbl">Cor das partes sem foto<input type="color" id="gCol" value="${P.color || '#777777'}"></label>` : '<p class="gp">Forma fixa no carrinho de exemplo.</p>')
      + (ADJ.isPhoto ? `<button class="gbtn" data-start style="width:100%;margin-top:6px">⏮ Restaurar a versão do início</button>` : '') + `<div class="glbl">Nome</div><input class="gin" id="gNm" maxlength="18" placeholder="Ex.: Raio Azul" value="${esc(ADJ.car.name || '')}" ${ADJ.isPhoto ? '' : 'disabled'}>`;
  } else if (t === 'fotos') {
    body = ADJ.isPhoto ? `<div class="grow"><button class="gbtn p" data-lap>✨ Lapidar automático</button></div><p class="gp"><b>Lapidar automático</b> compara o 3D com as suas fotos e corrige tamanho, largura, altura, rodas, vidros e alisa a lataria. Fica melhor com as fotos de cima e de frente.</p><p class="gp"><b>Contorno de todo lado:</b> com cima, frente e trás o 3D fica igual ao carrinho em qualquer ângulo. Mais fotos deixam o 3D mais fiel (todas opcionais). Toque numa foto para lapidar o recorte, ampliar, apagar ou trocar. Também dá para tocar no carrinho.</p><div class="gph" id="gPh">${VIEWS.map(v => { const src = ADJ.car.imgs[v.k]; return `<button data-v="${v.k}">${src ? `<img src="${src}" alt="">` : '<i>＋</i>'}<small>${v.n}</small></button>`; }).join('')}</div>` : '<p class="gp">Escaneie um carrinho seu para ver e editar as fotos.</p>';
  } else if (t === 'prontos') {
    const PR = [['orig', '↺ Original', {}], ['esp', '🏎 Esportivo', { sw: 1.06, sh: .9, smooth: 4, shine: .7 }], ['mus', '💪 Muscle', { sw: 1.12, sh: 1.02, smooth: 3, wstyle: 'larga', engine: 'v8' }], ['pic', '🛻 Picape', { sw: 1.05, sh: 1.15, smooth: 2, wstyle: 'grande' }], ['form', '🏁 Fórmula', { sw: .9, sh: .82, smooth: 5, wstyle: 'larga', engine: 'rotativo' }], ['ele', '⚡ Elétrico', { smooth: 6, shine: .85, engine: 'eletrico' }]];
    body = `<p class="gp">${ADJ.isPhoto ? 'Modelos prontos ajustam a forma, as rodas e o motor do seu carrinho de uma vez.' : 'Modelos prontos funcionam nos carrinhos escaneados.'}</p><div class="gseg gpr">${PR.map(([k, n]) => `<button data-pr="${k}" ${ADJ.isPhoto ? '' : 'disabled'}>${n}</button>`).join('')}</div>
      <div class="glbl">Biblioteca 3D (modelos que você importou)</div><div class="gcars" id="libL"><p class="gp">carregando…</p></div>
      <div class="glbl">Importar (.glb, .obj, .stl ou .fbx)</div><div class="grow">${Object.entries(LIB.KINDS).map(([k, n]) => `<label class="gbtn${k === 'carro' ? ' p' : ''}">＋ ${n}<input type="file" accept=".glb,.gltf,.obj,.stl,.fbx" data-kind="${k}" class="libIn" style="display:none"></label>`).join('')}</div>
      <p class="gp">Use modelos que você baixou e tem direito de usar (confira a licença de cada um). Eles ficam só neste aparelho. Carrocerias servem para o jogo reconhecer o carrinho no escaneamento; rodas, motores e peças vão para o seu carrinho escaneado.</p>
      <div class="glbl">Carrinhos de exemplo</div><div class="gcars">${X.DEMO_CARS.map(c => `<button class="gcar${c.id === ADJ.car.id ? ' on' : ''}" data-id="${c.id}"><img src="${X.thumb(c.id)}" alt=""><b>${esc(c.name)}</b></button>`).join('')}</div>`;
    ADJ._pr = PR;
  }
  d.innerHTML = `<div class="gdh">${wz ? `<div class="gwz"><b>${wz[1]}</b><small>${wz[2]}</small></div>` : `<div class="gtabs">${TABS.map(([k, n]) => `<button data-tab="${k}" class="${k === t ? 'on' : ''}">${n}</button>`).join('')}</div>`}
    <div class="gdr">${wz && ADJ.wiz < 4 ? `<button class="gbtn p" id="gNext">Próximo ›</button>` : `<button class="gbtn" id="gFaz">${FZ.naFazenda() ? '🏡 Levar para a fazenda' : '📤 Fazenda'}</button><button class="gbtn p" id="gSave">💾 Salvar</button>`}<button class="gx" id="gDx" aria-label="Fechar">×</button></div></div><div class="gdb">${body}</div>`;
  // ligações
  d.querySelectorAll('[data-lap]').forEach(b => b.onclick = () => autoPolish());
  d.querySelectorAll('[data-aif]').forEach(b => b.onclick = () => { AU.sfx('ui'); drawer(false); aiFill(!AI.AI_VIEWS.some(k => !ADJ.imgs[k])).then(() => drawer(true, 'fotos')); });
  d.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { AU.sfx('tap'); ADJ.tab = b.dataset.tab; renderTab(); });
  $('gDx').onclick = () => { ADJ.wiz = 0; drawer(false); };
  $('gNext') && ($('gNext').onclick = () => { AU.sfx('ui'); ADJ.wiz++; ADJ.tab = WIZ[ADJ.wiz][0]; renderTab(); if (ADJ.wiz === 4) setTimeout(() => $('gNm') && $('gNm').focus(), 50); });
  $('gSave') && ($('gSave').onclick = () => saveCar(false));
  $('gFaz') && ($('gFaz').onclick = async () => { if (!ADJ.isPhoto && !(ADJ.car && ADJ.car.model)) { X.toast('Este é um carrinho de exemplo. Crie ou escaneie o seu para levar à fazenda.', 3600); return; } const id = await saveCar(true); if (id) await FZ.leva(id, X.toast); });
  const re = () => { ADJ.dirty = true; clearTimeout(ADJ.t); ADJ.t = setTimeout(() => { rebuild(); }, 80); };
  const seg = (id, key, after) => { const s = $(id); s && s.querySelectorAll('button').forEach(b => b.onclick = () => { P[key] = b.dataset.v; AU.sfx('tap'); re(); renderTab(); after && after(); }); };
  d.querySelectorAll('[data-vol]').forEach(b => b.onclick = () => volEdit(b.dataset.vol, renderTab));
  d.querySelectorAll('[data-thk]').forEach(el => el.oninput = () => { P.thick = +el.value; re(); });
  d.querySelectorAll('[data-start]').forEach(b => b.onclick = () => restoreStart(renderTab));
  if (t === 'natal') {
    const x = () => (P.xmas = Object.assign({ cor: 'multi', pisca: 'pisca' }, P.xmas || {}));
    d.querySelectorAll('[data-xm]').forEach(b => b.onclick = () => { const k = b.dataset.xm, o = x(); o[k] = !o[k]; AU.sfx(o[k] ? 'item' : 'tap'); ADJ.dirty = true; rebuild(); renderTab(); });
    d.querySelectorAll('#xmC button').forEach(b => b.onclick = () => { x().cor = b.dataset.v; AU.sfx('tap'); ADJ.dirty = true; rebuild(); renderTab(); });
    d.querySelectorAll('#xmP button').forEach(b => b.onclick = () => { x().pisca = b.dataset.v; AU.sfx('tap'); ADJ.dirty = true; rebuild(); renderTab(); });
    $('xmTheme') && ($('xmTheme').onclick = () => { X.CFG.gTheme = 'natal'; X.save(); applyLamp(); AU.sfx('win'); renderTab(); });
  } else if (t === 'rodas') {
    const ax = P.axles = (P.axles || defaultAxles()).map(a => Object.assign({}, a));
    d.querySelectorAll('[data-ax]').forEach(r => r.oninput = e => { ax[+r.dataset.ax].u = +e.target.value; re(); });
    d.querySelectorAll('[data-dr]').forEach(b => b.onclick = () => { const a = ax[+b.dataset.dr]; a.drive = !a.drive; if (!ax.some(x => x.drive)) { a.drive = true; X.toast('Pelo menos um eixo precisa puxar o carrinho.'); } AU.sfx('tap'); re(); renderTab(); });
    d.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const a = ax[+b.dataset.st]; a.steer = !a.steer; if (!ax.some(x => x.steer)) { a.steer = true; X.toast('Pelo menos um eixo precisa virar.'); } AU.sfx('tap'); re(); renderTab(); });
    d.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const gone = ax[+b.dataset.rm]; if (P.wmarks && P.wmarks.length) { let bi = -1, bd = 1; P.wmarks.forEach((m, i) => { const dd = Math.abs(m.u - gone.u); if (dd < bd) { bd = dd; bi = i; } }); if (bi >= 0 && bd < .12) P.wmarks.splice(bi, 1); } ax.splice(+b.dataset.rm, 1); if (!ax.some(x => x.drive)) ax[ax.length - 1].drive = true; if (!ax.some(x => x.steer)) ax[0].steer = true; AU.sfx('place'); re(); renderTab(); });
    $('gAddAx') && ($('gAddAx').onclick = () => { const us = ax.map(a => a.u).sort((a, b) => a - b); let best = .5, gap = 0; for (let i = 0; i <= us.length; i++) { const a = i ? us[i - 1] : .03, b = i < us.length ? us[i] : .97; if (b - a > gap) { gap = b - a; best = (a + b) / 2; } } ax.push({ u: +best.toFixed(3), drive: false, steer: false, added: true }); ax.sort((a, b) => b.u - a.u); AU.sfx('place'); re(); renderTab(); });
    seg('gWs', 'wstyle'); seg('gRim', 'rim'); seg('gTi', 'tire');
    d.querySelectorAll('#gLW button').forEach(b => b.onclick = async () => { const id = b.dataset.v || null; if (id) await LIB.ensure(id); P.libWheel = id; ADJ.dirty = true; AU.sfx('tap'); rebuild(); renderTab(); }); $('gWd') && ($('gWd').oninput = e => { P.wrad = +e.target.value; re(); });
    d.querySelectorAll('[data-sz]').forEach(r => r.oninput = e => { ax[+r.dataset.sz].sz = +e.target.value; re(); });
    d.querySelectorAll('[data-tw]').forEach(r => r.oninput = e => { ax[+r.dataset.tw].tw = +e.target.value; re(); });
    $('gWb') && ($('gWb').oninput = e => { P.wb = +e.target.value; re(); }); $('gTr') && ($('gTr').oninput = e => { P.track = +e.target.value; re(); });
    $('gWbR') && ($('gWbR').onclick = () => { P.wb = 1; P.track = 1; ax.forEach(a => delete a.tw); AU.sfx('tap'); re(); renderTab(); });
    $('gMarkW') && ($('gMarkW').onclick = () => { AU.sfx('tap'); openMarks('rodas'); });
  } else if (t === 'motor') {
    d.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { P.engine = b.dataset.e; AU.sfx('ui'); AU.setEngine && AU.setEngine(P.engine); AU.rev && AU.rev(); ADJ.dirty = true; renderTab(); });
    seg('gTb', 'turbo'); seg('gWs', 'wstyle');
  } else if (t === 'alinhar' && ADJ.isPhoto) {
    d.querySelectorAll('#alV button').forEach(b => b.onclick = () => { ADJ.alView = b.dataset.v; AU.sfx('tap'); renderTab(); });
    d.querySelectorAll('#alM [data-m]').forEach(b => b.onclick = () => { ADJ.alMode = b.dataset.m; AU.sfx('tap'); renderTab(); });
    const A = () => (P.align[ADJ.alView] = P.align[ADJ.alView] || {});
    [['alX', 'ox'], ['alY', 'oy'], ['alSX', 'sx'], ['alSY', 'sy']].forEach(([id, k]) => $(id).oninput = e => { A()[k] = +e.target.value; liveAlign(); });
    $('alRo').oninput = e => { A().r = +e.target.value * Math.PI / 180; liveAlign(); };
    $('alF').onclick = () => { A().f = !A().f; liveAlign(); AU.sfx('tap'); renderTab(); };
    $('alR').onclick = () => { delete P.align[ADJ.alView]; liveAlign(); AU.sfx('tap'); renderTab(); };
  } else if (t === 'estrutura' && ADJ.isPhoto) {
    d.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { P.struct = b.dataset.s; AU.sfx('ui'); re(); renderTab(); });
    $('gTh').oninput = e => { P.thick = +e.target.value; re(); };
  } else if (t === 'vidros' && ADJ.isPhoto) {
    seg('gGl', 'glass', () => { P.glassColor = null; }); $('gGc').oninput = e => { P.glassColor = e.target.value; re(); }; $('gIc').oninput = e => { P.interior = e.target.value; re(); };
    $('gAutoG').onclick = async () => { AU.sfx('ui'); const src = ADJ.imgs.lado_dir; if (!src) return; const gm = autoGlass(src); if (!gm.n) { X.toast('Não achei vidros: marque na foto.'); return; } await saveMask('lado_dir', { gl: gm.c }); P.cabin = { u: +gm.cu.toFixed(3) }; ADJ.dirty = true; rebuild(); X.toast('Vidros encontrados! Confira e corrija em “Marcar vidros”.', 2600); };
    d.querySelectorAll('#gHole button').forEach(b => b.onclick = () => { ADJ.holeTool = b.dataset.h || null; AU.sfx('tap'); renderTab(); });
    $('gSwap').onclick = () => { AU.sfx('tap'); ME.nextTool = 'troca'; openMarks('vazado'); };
    $('gSee') && ($('gSee').onclick = () => { P.glassSee = !P.glassSee; AU.sfx('ui'); V.yaw = 1.0; re(); renderTab(); });
    $('gRedraw') && ($('gRedraw').onclick = () => { AU.sfx('ui'); drawer(false); makeCar(ADJ.car.design, true); }); $('gMarkG').onclick = () => { AU.sfx('tap'); openMarks('vidro'); }; $('gMarkF').onclick = () => { AU.sfx('tap'); openMarks('farol'); }; $('gMarkV').onclick = () => { AU.sfx('tap'); openMarks('alto'); }; $('gMarkO').onclick = () => { AU.sfx('tap'); openMarks('vazado'); };
  } else if (t === 'interior' && ADJ.isPhoto) {
    d.querySelectorAll('[data-is]').forEach(b => b.onclick = () => { P.intStyle = b.dataset.is; AU.sfx('ui'); V.yaw = .9; V.pit = .35; re(); renderTab(); });
    $('gIc2').oninput = e => { P.interior = e.target.value; re(); }; $('gIa').oninput = e => { P.intAcc = e.target.value; re(); };
    $('gSee2') && ($('gSee2').onclick = () => { if ((GLASS[P.glass || 'fume'] || [])[2] === 0) P.glassSee = true; AU.sfx('ui'); re(); renderTab(); });
  } else if (t === 'adesivos' && ADJ.isPhoto) {
    const pl = P.stickers = P.stickers || [];
    d.querySelectorAll('[data-sid]').forEach(b => b.onclick = async e => { const del = e.target.dataset.sdel; if (del) { e.stopPropagation(); if (!confirm('Apagar este adesivo da biblioteca?')) return; await STK.remove(del); if (ADJ.stkArm === del) ADJ.stkArm = null; renderTab(); return; }
      AU.sfx('tap'); ADJ.stkArm = ADJ.stkArm === b.dataset.sid ? null : b.dataset.sid; ADJ.stkSel = null; renderTab(); });
    $('stkFile') && ($('stkFile').onchange = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; X.toast('Recortando o adesivo…');
      try { const img = await CP.loadFile(f), s0 = Math.min(1, 640 / Math.max(img.width, img.height)), whole = document.createElement('canvas'); whole.width = Math.round(img.width * s0); whole.height = Math.round(img.height * s0); whole.getContext('2d').drawImage(img, 0, 0, whole.width, whole.height);
        let cut = null; try { const r = await cutoutSmart(img); if (r && r.conf > .2) cut = CP.cropAlpha(r.full || r.canvas) || r.canvas; } catch (er) { console.warn(er); }
        ADJ.stkPend = { cut, whole, name: (f.name || 'Adesivo').replace(/\.[^.]+$/, '').slice(0, 24) }; renderTab(); } catch (er) { X.toast('Não consegui abrir essa imagem.'); } });
    d.querySelectorAll('[data-pk]').forEach(b => b.onclick = async () => { const pd = ADJ.stkPend, c = b.dataset.pk === 'cut' ? pd.cut : pd.whole, id = await STK.add(c, ($('stkNm').value || pd.name).trim()); ADJ.stkPend = null; ADJ.stkArm = id; AU.sfx('item'); X.toast('Guardado na biblioteca de adesivos!'); renderTab(); });
    $('stkCancel') && ($('stkCancel').onclick = () => { ADJ.stkPend = null; renderTab(); });
    d.querySelectorAll('#stkSide button').forEach(b => b.onclick = () => { ADJ.stkBoth = b.dataset.k === 'lados'; AU.sfx('tap'); renderTab(); });
    d.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { ADJ.stkSel = ADJ.stkSel === +b.dataset.ps ? null : +b.dataset.ps; ADJ.stkArm = null; AU.sfx('tap'); renderTab(); });
    const sp = ADJ.stkSel != null ? pl[ADJ.stkSel] : null;
    if (sp) { $('skS').oninput = e => { sp.s = +e.target.value; re(); }; $('skR').oninput = e => { sp.r = +e.target.value * Math.PI / 180; re(); }; $('skO').oninput = e => { sp.o = +e.target.value; re(); };
      $('skF').onclick = () => { sp.f = !sp.f; AU.sfx('tap'); re(); }; $('skD').onclick = () => { pl.splice(ADJ.stkSel, 1); ADJ.stkSel = null; AU.sfx('place'); re(); renderTab(); }; $('skOk').onclick = () => { ADJ.stkSel = null; AU.sfx('tap'); renderTab(); }; }
  } else if (t === 'pecas' && ADJ.isPhoto) {
    P.parts = P.parts || [];
    d.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { if (P.parts.length >= 16) { X.toast('Máximo de 16 peças.'); return; } P.parts.push(partDefaults(b.dataset.add)); ADJ.selPart = P.parts.length - 1; AU.sfx('place'); re(); renderTab(); });
    d.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { ADJ.selPart = +b.dataset.sel; AU.sfx('tap'); renderTab(); });
    const sp = P.parts[ADJ.selPart];
    if (sp) { [['pU', 'u'], ['pV', 'v'], ['pW', 'w'], ['pS', 's'], ['pRy', 'ry'], ['pRx', 'rx']].forEach(([id, k]) => $(id).oninput = e => { sp[k] = +e.target.value; re(); });
      $('pC').oninput = e => { sp.c = e.target.value; re(); }; $('pM').onclick = () => { sp.mirror = !sp.mirror; AU.sfx('tap'); re(); renderTab(); };
      $('pDel').onclick = () => { P.parts.splice(ADJ.selPart, 1); ADJ.selPart = null; AU.sfx('place'); re(); renderTab(); }; }
  } else if (t === 'esculpir' && ADJ.isPhoto) {
    const tip = () => { $('gTip').textContent = ({ girar: 'Arraste para girar a câmera · dois dedos: zoom', pull: 'Passe o dedo no carrinho (ou numa peça) para puxar a massinha', push: 'Passe o dedo para empurrar para dentro', flat: 'Toque para afundar um quadrado (janelas, portas, grade)', hole: 'Toque para furar (faróis, entradas de ar)', smooth: 'Passe o dedo para alisar', gloss: 'Pinte onde deve brilhar (lataria, vidros)', matte: 'Pinte onde fica fosco (pneus, plástico, chassi)' })[ADJ.tool]; };
    d.querySelectorAll('#gTools button').forEach(b => b.onclick = () => { ADJ.tool = b.dataset.t; d.querySelectorAll('#gTools button').forEach(x => x.classList.toggle('on', x === b)); AU.sfx('tap'); tip(); }); tip();
    $('gBr').oninput = e => ADJ.br = +e.target.value; $('gFo').oninput = e => ADJ.fo = +e.target.value;
    $('gUndo').onclick = () => { const st = ADJ.strokes.pop(); if (st == null) { X.toast('Nada para desfazer.'); return; } if (st[0] >= 0) { const pp = P.parts[st[0]]; if (pp && pp.sculpt) pp.sculpt.length = st[1]; } else P.sculpt.length = st[1]; rebuild(); AU.sfx('tap'); };
    $('gClr').onclick = () => { if (!P.sculpt.length && !(P.parts || []).some(x => (x.sculpt || []).length)) return; if (!confirm('Tirar toda a escultura e o brilho pintado (carroceria e peças)?')) return; P.sculpt = []; (P.parts || []).forEach(x => x.sculpt = []); ADJ.strokes = []; ADJ.dirty = true; rebuild(); };
    $('gUnder').onclick = () => { V.pit = V.pit > 0 ? -1 : .32; AU.sfx('tap'); };
  } else if (t === 'forma') {
    const upd = (k, f = v => +v) => e => { P[k] = f(e.target.value); re(); };
    if (ADJ.isPhoto) { $('gSym').onclick = () => { P.sym = P.sym === false; AU.sfx('tap'); re(); renderTab(); }; $('gDep').oninput = upd('relief'); $('gPol').oninput = upd('polish'); $('gSw').oninput = upd('sw'); $('gSh').oninput = upd('sh'); $('gSm').oninput = upd('smooth'); $('gShine').oninput = upd('shine'); $('gCol').oninput = upd('color', v => v); }
    $('gNm').oninput = e => { ADJ.car.name = e.target.value; $('gName').textContent = e.target.value || 'Carrinho novo'; ADJ.dirty = true; };
  } else if (t === 'fotos' && ADJ.isPhoto) {
    d.querySelectorAll('#gPh [data-v]').forEach(b => b.onclick = () => { AU.sfx('tap'); openPhotoEd(b.dataset.v); });
  } else if (t === 'prontos') {
    d.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => { const pr = ADJ._pr.find(x => x[0] === b.dataset.pr); const base = { sw: 1, sh: 1, smooth: 3, shine: .45, wstyle: 'normal', engine: 'v6' }; Object.assign(P, base, pr[2]); AU.sfx('ui'); re(); X.toast(pr[1].replace(/^\S+\s/, '') + ' aplicado.'); });
    drawLib(); d.querySelectorAll('.libIn').forEach(inp => inp.onchange = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; X.toast('Lendo o modelo 3D…', 4000); try { const rec = await LIB.importFile(f, inp.dataset.kind); AU.sfx('win'); X.toast(`${rec.name} entrou na biblioteca (${LIB.KINDS[rec.kind]})!`); drawLib(); } catch (er) { console.warn(er); X.toast('Não consegui abrir esse arquivo. Use .glb, .obj, .stl ou .fbx (tudo num arquivo só).', 3800); } });
    d.querySelectorAll('.gcar[data-id]').forEach(b => b.onclick = async () => { if (ADJ.dirty && !confirm('Trocar sem salvar as mudanças?')) return; AU.sfx('ui'); X.CFG.car = b.dataset.id; X.save(); X.syncMenu(); await selectCar(b.dataset.id); });
  }
}
async function saveCar(quiet) {
  if (!ADJ.car) return null;
  if (ADJ.car.model) { const c = Object.assign({}, ADJ.car, { params: ADJ.p }); try { await CP.saveCar(c); } catch (e) { X.toast('Não consegui salvar.'); return null; } ADJ.dirty = false; X.CFG.car = c.id; X.save(); await X.reloadCars(); refreshWall(); X.syncMenu(); if (!quiet) { AU.sfx('win'); X.toast(`${c.name} pronto para correr!`); drawer(false); } return c.id; }
  if (!ADJ.isPhoto) { X.CFG.dp = X.CFG.dp || {}; X.CFG.dp[ADJ.car.id] = { engine: ADJ.p.engine, turbo: ADJ.p.turbo, wstyle: ADJ.p.wstyle, axles: ADJ.p.axles, xmas: ADJ.p.xmas }; X.CFG.car = ADJ.car.id; X.save(); X.syncMenu(); ADJ.dirty = false; if (!quiet) { AU.sfx('win'); X.toast(`${ADJ.car.name} pronto para correr!`); drawer(false); } return ADJ.car.id; }
  const nm = (ADJ.car.name || '').trim() || 'Meu carrinho';
  const c = Object.assign({}, ADJ.car, { name: nm, params: ADJ.p });
  try { await CP.saveCar(c); } catch (e) { X.toast('Não consegui salvar no aparelho.'); return null; }
  ADJ.car.name = nm; ADJ.dirty = false; ADJ.isNew = false; ADJ.wiz = 0; X.forget(c.id); X.CFG.car = c.id; X.save(); await X.reloadCars(); X.syncMenu(); $('gName').textContent = nm;
  if (!quiet) { AU.sfx('win'); X.toast(`${nm} está na garagem!`); drawer(false); }
  return c.id;
}

/* =================== câmera ao vivo (uma foto) =================== */
const LIVE = { stream: null, facing: 'environment' };
function stopLive() { if (LIVE.stream) { LIVE.stream.getTracks().forEach(t => t.stop()); LIVE.stream = null; } $('gCam') && $('gCam').classList.remove('on'); }
const IS_APK = location.hostname === 'appassets.androidplatform.net';
async function openCam(opt = {}) {
  window._camOpt = opt;
  if (window.RMK && RMK.camera) { // no app: câmera do celular pela ponte nativa (pede a permissão e devolve a foto)
    window.onNativeCam = async (url, why) => { window.onNativeCam = null;
      if (url) { try { const im = await CP.loadURL(url), c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0); AU.sfx('snap'); if (opt.onShot) opt.onShot(c); else startScan(c); } catch (e) { X.toast('Não consegui ler a foto. Tente de novo.'); } return; }
      if (why === 'cancelou') return;
      if (why === 'negada' || why === 'bloqueada') { camHelp(why === 'bloqueada'); return; }
      X.toast(why === 'sem_app' ? 'Não achei o app de câmera do celular. Use a Galeria.' : 'A câmera não abriu. Tente de novo ou use a Galeria.', 3200); };
    RMK.camera(); return; }
  if (IS_APK) { const inp = opt.k ? $('gsCamF') : $('sCamF'); if (inp) { inp.click(); return; } }
  const box = $('gCam'); box.classList.add('on'); const fb = opt.k === 'frente' || opt.k === 'tras';
  box.innerHTML = `<video id="gVid" playsinline muted autoplay></video>
    ${fb ? `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid meet" class="gsil"><path d="M30 50 L30 34 Q31 28 38 27 L42 18 Q50 15 58 18 L62 27 Q69 28 70 34 L70 50 Z" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 1.5"/><rect x="28" y="44" width="7" height="9" rx="2" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 1.5"/><rect x="65" y="44" width="7" height="9" rx="2" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 1.5"/></svg>` : `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid meet" class="gsil"><path d="M8 44 Q8 34 18 32 L30 24 Q48 17 64 24 L74 32 Q90 34 92 44 Z" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 1.5"/><circle cx="25" cy="44" r="6" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 1.5"/><circle cx="76" cy="44" r="6" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 1.5"/><path d="M84 12 l6 4 l-6 4" fill="none" stroke="#f6c73b" stroke-width="1"/><text x="76" y="10" font-size="4" fill="#f6c73b">frente</text></svg>`}
    <div class="gcamt">${opt.k === 'frente' ? 'Carrinho de FRENTE, celular na altura dele · fundo liso' : opt.k === 'tras' ? 'Carrinho de TRÁS, celular na altura dele · fundo liso' : 'Carrinho de lado, frente para a direita · fundo liso'}</div>
    <div class="gcamb"><button id="gcX" aria-label="Fechar">×</button><button id="gcShot" aria-label="Fotografar"></button><button id="gcFlip" aria-label="Trocar câmera">🔄</button></div>`;
  $('gcX').onclick = () => { AU.sfx('tap'); stopLive(); opt.onCancel && opt.onCancel(); };
  $('gcFlip').onclick = () => { LIVE.facing = LIVE.facing === 'environment' ? 'user' : 'environment'; go(); };
  $('gcShot').onclick = () => { const v = $('gVid'); if (!v || !v.videoWidth) { X.toast('Espere a câmera abrir…'); return; } const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); AU.sfx('snap'); box.classList.add('flash'); setTimeout(() => box.classList.remove('flash'), 200); stopLive(); if (opt.onShot) opt.onShot(c); else startScan(c); };
  const go = async () => {
    if (LIVE.stream) { LIVE.stream.getTracks().forEach(t => t.stop()); LIVE.stream = null; }
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sem câmera');
      LIVE.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: LIVE.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (!box.classList.contains('on')) { stopLive(); return; } const v = $('gVid'); v.srcObject = LIVE.stream; await v.play().catch(() => { });
    } catch (e) { console.warn(e); box.innerHTML = `<div class="gcamt" style="top:40%">A câmera ao vivo não abriu aqui.</div><div class="gcamb"><button id="gcX2" aria-label="Fechar">×</button><button class="gbtn p" id="gcNat" style="min-height:56px;padding:0 22px;font-size:17px">📷 Abrir a câmera do celular</button></div>`; $('gcX2').onclick = () => { stopLive(); opt.onCancel && opt.onCancel(); }; $('gcNat').onclick = () => { stopLive(); const inp = opt.k ? $('gsCamF') : $('sCamF'); if (inp) inp.click(); else if (opt.onFail) opt.onFail(); }; return; if (opt.onFail) { opt.onFail(); return; } $('sCamF') ? $('sCamF').click() : (sheet('scan'), $('sCamF').click()); }
  };
  go();
}
// foto de um carrinho de exemplo em papel branco (para testar o escaneamento sem carrinho na mão)
function demoPhoto() {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(900, 560); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(); s.background = new THREE.Color('#f3f1ec'); s.environment = X.env();
  s.add(new THREE.HemisphereLight('#fff', '#ddd', 1.5)); const dl = new THREE.DirectionalLight('#fff', 1.5); dl.position.set(4, 10, 6); s.add(dl);
  const C = [['#d2491d', '#f2f2f2', '9'], ['#1f9fae', '#ffffff', '12'], ['#6a2fb0', '#f2c230', '4'], ['#c8202a', '#ffffff', '7']][Math.floor(Math.random() * 4)];
  s.add(toyCar(...C)); const cam = new THREE.OrthographicCamera(-6, 6, 3.73, -3.73, .1, 100); cam.position.set(0, 1.2, 20); cam.lookAt(0, 1.2, 0); cam.updateProjectionMatrix();
  r.render(s, cam); const c = document.createElement('canvas'); c.width = 900; c.height = 560; c.getContext('2d').drawImage(r.domElement, 0, 0); r.dispose(); return c;
}

/* =================== escaneamento: 4 etapas ao vivo =================== */
const SCAN = { on: false };
const STAGES = [['Extraindo Silhueta', 'recortando o fundo e traçando o contorno'], ['Nuvem de Pontos & Wireframe 3D', 'medindo comprimento, altura e largura'], ['Escultura Volumétrica', 'moldando o capô'], ['Pintura UV & Verniz Automotivo', 'projetando a foto na lataria']];
const DUR = [1.9, 2.3, 2.8, 2.2];
// 1) a IA separa o carrinho do fundo; se não tiver certeza, pede para contornar com o dedo
async function startScan(img) {
  if (SCAN.on || SCAN.prep) return; SCAN.prep = true; drawer(false); sheet(null);
  const card = $('gScan'); card.classList.add('on'); $('gName').textContent = 'Escaneando…'; AU.sfx('whoosh');
  card.innerHTML = `<div class="gsc-h"><div class="gspin"></div><div><b>Criando seu carrinho 3D</b><small id="scSub">${SEG.ready ? 'a IA está separando o carrinho do fundo…' : 'ligando a IA de recorte (só na primeira vez)…'}</small></div></div>
    ${STAGES.map((s, i) => `<div class="gst${i ? '' : ' cur'}" id="st${i}"><i>${i + 1}</i><span>${s[0]}</span><em id="sp${i}"></em></div>`).join('')}<div class="gbar"><b id="scBar"></b></div>`;
  await new Promise(r => setTimeout(r, 60));
  let cut = null; try { cut = await cutoutSmart(img, k => { const e = $('scSub'); if (e && k === 'ia' && SEG.ready) e.textContent = 'a IA está separando o carrinho do fundo…'; }); } catch (e) { console.warn(e); }
  SCAN.prep = false;
  const id = 'c' + Date.now().toString(36), src = cut ? cut.src : (() => { const c = document.createElement('canvas'), s0 = Math.min(1, 640 / Math.max(img.width, img.height)); c.width = Math.round(img.width * s0); c.height = Math.round(img.height * s0); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; })();
  ADJ.car = { id, name: '', imgs: { lado_dir: (cut ? cut.canvas : src).toDataURL('image/png') }, full: { lado_dir: (cut ? cut.full : src).toDataURL('image/png') }, orig: { lado_dir: src.toDataURL('image/jpeg', .9) }, params: {} };
  ADJ.isPhoto = true; ADJ.isNew = true; ADJ.dirty = true; ADJ.strokes = []; ADJ.p = freshParams(); ADJ.imgs = {}; ADJ.selPart = null; ADJ.holeTool = null;
  if (!cut || cut.conf < .45) { card.classList.remove('on'); $('gName').textContent = 'Carrinho novo'; openPhotoEd('lado_dir', { fix: true, onDone: beginScan }); return; }
  beginScan(cut.canvas);
}
// 2) com o recorte pronto: as 4 etapas ao vivo
function beginScan(cutCanvas, extra) {
  ADJ.imgs = Object.assign({ lado_dir: cutCanvas }, extra || {});
  disposeModel();
  let model; try { model = buildCar(ADJ.imgs, ADJ.p); } catch (e) { console.warn(e); }
  if (!model) { $('gScan').classList.remove('on'); X.toast('Não consegui montar o 3D com essa foto.'); return; }
  ADJ.p.axles = model.userData.inner.userData.axles.map(a => ({ u: +a.u.toFixed(3), drive: a.drive, steer: a.steer }));
  model.userData.dims = model.userData.inner.userData.dims; model.position.y = 1.1;
  Object.assign(SCAN, { on: true, t: 0, st: -1, model, cut: { canvas: cutCanvas }, objs: [] });
  V.yaw = Math.PI / 2 + .05; V.pit = .14; V.dist = portrait() ? 25 : 19; V.hold = 99; V.spin = 0;
  const card = $('gScan'); card.classList.add('on');
  card.innerHTML = `<div class="gsc-h"><img src="${ADJ.car.imgs.lado_dir}" alt=""><div><b>Criando seu carrinho 3D</b><small id="scSub">preparando…</small></div><button class="gskip" id="scSkip">pular ›</button></div>
    ${STAGES.map((s, i) => `<div class="gst" id="st${i}"><i>${i + 1}</i><span>${s[0]}</span><em id="sp${i}"></em></div>`).join('')}<div class="gbar"><b id="scBar"></b></div>`;
  $('scSkip').onclick = () => { SCAN.t = DUR.reduce((a, b) => a + b) - .01; };
  $('gName').textContent = 'Escaneando…';
  setupScanObjs();
}
function setupScanObjs() {
  const M = SCAN.model, inner = M.userData.inner, body = inner.userData.body, D = inner.userData.dims;
  const geo = body.geometry, P = geo.attributes.position, n = P.count;
  // palco: grupo que gira junto com a plataforma
  const g = new THREE.Group(); g.position.y = 1.1; V.sc.add(g); SCAN.g = g; SCAN.objs.push(g);
  // 1) foto em pé com o contorno sendo traçado
  const cut = SCAN.cut.canvas, ar = cut.width / cut.height, pw = D.L, ph = pw / ar;
  const pc = document.createElement('canvas'); pc.width = cut.width; pc.height = cut.height; SCAN.pc = pc;
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace; SCAN.ptex = ptex;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  plane.position.set(0, ph / 2 + (body.position.y || 0), 0); g.add(plane); SCAN.plane = plane;
  // contorno: pixels de borda ordenados pelo ângulo em volta do centro
  const cx = cut.getContext('2d', { willReadFrequently: true }), dd = cx.getImageData(0, 0, cut.width, cut.height).data, w = cut.width, h = cut.height, edge = [];
  let mx = 0, my = 0, mn = 0; for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const a = dd[(y * w + x) * 4 + 3] > 120; if (!a) continue; mx += x; my += y; mn++; if (dd[(y * w + x - 1) * 4 + 3] <= 120 || dd[(y * w + x + 1) * 4 + 3] <= 120 || dd[((y - 1) * w + x) * 4 + 3] <= 120 || dd[((y + 1) * w + x) * 4 + 3] <= 120) edge.push([x, y]); }
  mx /= mn || 1; my /= mn || 1; edge.sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx)); SCAN.edge = edge;
  // 2) nuvem de pontos saindo da silhueta para o volume
  const order = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const fin = new Float32Array(n * 3), cur = new Float32Array(n * 3);
  order.forEach((vi, k) => { fin[k * 3] = P.getX(vi); fin[k * 3 + 1] = P.getY(vi) + (body.position.y || 0); fin[k * 3 + 2] = P.getZ(vi); });
  cur.set(fin); for (let k = 0; k < n; k++) cur[k * 3 + 2] = 0;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(cur, 3)); pg.setDrawRange(0, 0);
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#5fe3ff', size: .09, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(pts); SCAN.pts = pts; SCAN.fin = fin; SCAN.n = n;
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: '#2aa8d8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  wire.position.y = body.position.y || 0; g.add(wire); SCAN.wire = wire;
  // 3) escultura: massinha saindo de um bloco arredondado até a forma final (capô → teto → traseira → aerofólio)
  const cg = geo.clone(), CP0 = cg.attributes.position, blob = new Float32Array(n * 3), finalP = new Float32Array(CP0.array), delay = new Float32Array(n);
  const cyc = D.H * .45;
  for (let i = 0; i < n; i++) {
    const x = CP0.getX(i), y = CP0.getY(i), z = CP0.getZ(i), dx = x / (D.L * .5), dy = (y - cyc) / (D.H * .5), dz = z / (D.W * .5), r = Math.hypot(dx, dy, dz) || 1, k = .82 / Math.pow(r, .55);
    blob[i * 3] = x * k * .9; blob[i * 3 + 1] = cyc + (y - cyc) * k * .8; blob[i * 3 + 2] = z * k;
    const u = x / D.L + .5, v = y / D.H; delay[i] = u > .62 ? 0 : v > .6 && u > .3 ? .22 : u < .3 && !(v > .55 && u < .18) ? .44 : .62; // frente, teto, traseira, aerofólio
  }
  CP0.array.set(blob); CP0.needsUpdate = true; cg.computeVertexNormals();
  const clay = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: '#a58e74', roughness: .7, metalness: 0, transparent: true, opacity: 0, }));
  clay.position.y = body.position.y || 0; clay.castShadow = true; g.add(clay); SCAN.clay = clay; SCAN.blob = blob; SCAN.finalP = finalP; SCAN.delay = delay;
  // 4) pintura: o modelo final aparece atrás de uma faixa de luz que corre do capô à traseira
  SCAN.cutA = new THREE.Plane(); SCAN.cutB = new THREE.Plane(); SCAN.la = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0); SCAN.lb = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  M.traverse(o => { if (o.isMesh && o.material) o.material.clippingPlanes = [SCAN.cutB]; });
  M.visible = false; M.position.y = 0; g.add(M); SCAN.objs.push(M);
  const sweep = new THREE.Mesh(new THREE.BoxGeometry(.12, D.H * 1.5, D.W * 1.5), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false }));
  sweep.position.y = D.H * .6; g.add(sweep); SCAN.sweep = sweep;
  const shine = new THREE.PointLight('#fff2d8', 0, 12, 2); g.add(shine); SCAN.shine = shine;
  inner.userData.wheels && M.userData.wheels.forEach(w => w.scale.setScalar(.001));
}
function scanTick(dt) {
  const S = SCAN, D = S.model.userData.inner.userData.dims; S.t += dt;
  let acc = 0, st = 0; while (st < 3 && S.t > acc + DUR[st]) { acc += DUR[st]; st++; }
  const k = clamp((S.t - acc) / DUR[st], 0, 1), total = DUR.reduce((a, b) => a + b);
  if (st !== S.st) { for (let i = 0; i < 4; i++) { const e = $('st' + i); if (e) e.className = 'gst' + (i < st ? ' ok' : i === st ? ' cur' : ''); if (i < st) $('sp' + i).textContent = '✓'; } S.st = st; AU.sfx(st ? 'lap' : 'tap'); }
  const sp = $('sp' + st); if (sp) sp.textContent = Math.round(k * 100) + '%';
  $('scBar').style.width = Math.min(100, S.t / total * 100) + '%';
  let sub = STAGES[st][1];
  S.g.rotation.y = st >= 1 ? (st === 1 ? ease(k) * .9 : .9 + (S.t - DUR[0] - DUR[1]) * .45) : 0;
  if (st === 0) { // contorno sendo traçado e linha de varredura
    const g = S.pc.getContext('2d'), w = S.pc.width, h = S.pc.height; g.clearRect(0, 0, w, h); g.globalAlpha = .9; g.drawImage(S.cut.canvas, 0, 0); g.globalAlpha = 1;
    g.fillStyle = 'rgba(10,30,40,.35)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(S.cut.canvas, 0, 0); g.globalCompositeOperation = 'source-over';
    const nE = Math.floor(S.edge.length * ease(k)); g.fillStyle = '#7ff0ff'; g.shadowColor = '#3fd8ff'; g.shadowBlur = 8; for (let i = 0; i < nE; i += 2) { const [x, y] = S.edge[i]; g.fillRect(x - 1.2, y - 1.2, 2.6, 2.6); } g.shadowBlur = 0;
    const sx = (S.t * 1.6 % 1) * w; const lg = g.createLinearGradient(sx - 40, 0, sx + 6, 0); lg.addColorStop(0, 'rgba(95,227,255,0)'); lg.addColorStop(1, 'rgba(95,227,255,.55)'); g.fillStyle = lg; g.fillRect(sx - 40, 0, 46, h);
    S.ptex.needsUpdate = true; S.plane.material.opacity = Math.min(1, k * 4);
  } else if (st === 1) { // pontos inflando a partir da silhueta, depois a malha de arame
    S.plane.material.opacity = Math.max(0, 1 - k * 2.5);
    const n = S.n, cnt = Math.floor(n * clamp(k * 1.6, 0, 1)); S.pts.geometry.setDrawRange(0, cnt);
    const a = S.pts.geometry.attributes.position.array, f = S.fin, inf = ease(clamp((k - .2) / .6, 0, 1));
    for (let i = 0; i < cnt; i++) a[i * 3 + 2] = f[i * 3 + 2] * inf; S.pts.geometry.attributes.position.needsUpdate = true;
    S.wire.material.opacity = clamp((k - .45) / .4, 0, 1) * .3; sub = k < .45 ? `${cnt.toLocaleString('pt-BR')} pontos medidos` : 'ligando a malha 3D';
  } else if (st === 2) { // massinha tomando forma por regiões
    S.pts.material.opacity = Math.max(0, .95 - k * 3); S.wire.material.opacity = Math.max(0, .3 - k * .8); S.plane.visible = false;
    S.clay.material.opacity = Math.min(1, k * 5); if (k > .2) S.clay.material.transparent = false;
    const P = S.clay.geometry.attributes.position, B = S.blob, F = S.finalP, dl = S.delay;
    for (let i = 0; i < P.count; i++) { const q = ease(clamp((k - dl[i]) / .38, 0, 1)); P.setXYZ(i, B[i * 3] + (F[i * 3] - B[i * 3]) * q, B[i * 3 + 1] + (F[i * 3 + 1] - B[i * 3 + 1]) * q, B[i * 3 + 2] + (F[i * 3 + 2] - B[i * 3 + 2]) * q); }
    P.needsUpdate = true; if ((S.f = (S.f || 0) + 1) % 3 === 0) S.clay.geometry.computeVertexNormals();
    sub = k < .22 ? 'moldando o capô' : k < .44 ? 'moldando o teto' : k < .62 ? 'moldando a traseira' : 'moldando o aerofólio e os detalhes';
    if (Math.random() < dt * 6) AU.sfx('draw');
  } else { // pintura UV correndo da frente para trás + verniz
    S.wire.visible = false; S.pts.visible = false;
    const x = D.L / 2 - (D.L + .6) * ease(clamp(k / .75, 0, 1)); S.model.visible = true;
    // corta a massinha na frente da faixa e mostra a pintura no lugar
    S.la.constant = x; S.lb.constant = -x; S.g.updateMatrixWorld(); S.cutA.copy(S.la).applyMatrix4(S.g.matrixWorld); S.cutB.copy(S.lb).applyMatrix4(S.g.matrixWorld); if (!S.clay.material.clippingPlanes || !S.clay.material.clippingPlanes.length) { S.clay.material.clippingPlanes = [S.cutA]; S.clay.material.needsUpdate = true; }
    S.sweep.position.x = x; S.sweep.material.opacity = k < .78 ? .55 : Math.max(0, .55 - (k - .78) * 3);
    S.model.userData.wheels.forEach(w => w.scale.setScalar(clamp((k - .55) / .2, .001, 1)));
    S.shine.intensity = k > .7 ? Math.sin((k - .7) / .3 * Math.PI) * 30 : 0; S.shine.position.set(D.L / 2 - (k - .7) / .3 * D.L, D.H * 1.6, D.W);
    sub = k < .75 ? 'projetando a foto na lataria' : 'aplicando o verniz automotivo';
  }
  $('scSub').textContent = sub;
  if (S.t >= total) finishScan();
}
function finishScan() {
  const S = SCAN; S.on = false; try { snapStart(); } catch (e) { }
  S.model.traverse(o => { if (o.isMesh && o.material) o.material.clippingPlanes = null; });
  S.objs.forEach(o => { if (o.parent) o.parent.remove(o); }); [S.pts, S.wire, S.clay, S.plane, S.sweep].forEach(o => o && o.geometry.dispose());
  $('gScan').classList.remove('on'); V.hold = 0; rebuild(); AU.sfx('win');
  $('gName').textContent = 'Carrinho novo';
  V.yaw = 1.2; V.pit = .42; V.dist = portrait() ? 30 : 26;
  if (ADJ.p && ADJ.p.made) { $('gName').textContent = ADJ.car.name || 'Meu carrinho'; X.toast('Pronto! Dê um nome e salve 💾. Cole adesivos e escolha o interior no Ajuste Fino.'); ADJ.wiz = 4; drawer(true, WIZ[4][0]); return; }
  aiFill().then(guideShots).then(aiComplete).then(() => showMatch().then(ok => { if (!ok) { ADJ.wiz = 1; drawer(true, 'fotos'); } }));
}

/* =================== editor de foto: lapidar o recorte =================== */
const PE = {};
async function openPhotoEd(k, opt = {}) {
  const car = ADJ.car, v = VIEWS.find(x => x.k === k);
  PE.k = k; PE.hist = []; PE.turned = false; PE.fine0 = null; PE.fix = !!opt.fix; PE.onDone = opt.onDone || null; PE.tool = PE.fix ? 'lasso' : 'erase'; PE.size = 18; PE.zoom = 1; PE.px = 0; PE.py = 0;
  let host = $('pPhoto'); if (!host) { host = document.createElement('div'); host.id = 'pPhoto'; host.className = 'panel'; host.style.zIndex = 70; host.innerHTML = '<div class="box" id="peBox" style="width:min(760px,100%)"></div>'; document.body.appendChild(host); }
  const box = $('peBox'), load = async src => src ? await CP.loadURL(src) : null;
  PE.orig = await load((car.orig || {})[k]);
  const fullImg = await load((car.full || {})[k]) || await load(car.imgs[k]);
  if (!fullImg) {
    box.innerHTML = `<h2>${v.n}</h2><p>${v.tip}</p><div class="row"><label class="btn p">📷 Tirar foto<input type="file" accept="image/*" capture="environment" id="peNew"></label><label class="btn">🖼️ Da galeria<input type="file" accept="image/*" id="peNew2"></label></div><div class="row" style="margin-top:8px"><button class="btn" id="peCancel">Cancelar</button></div>`;
    X.panel('pPhoto'); $('peCancel').onclick = () => X.panel('pPhoto', false); ['peNew', 'peNew2'].forEach(id => $(id).onchange = e => newPhoto(e, k)); return;
  }
  PE.c = document.createElement('canvas'); PE.c.width = fullImg.width; PE.c.height = fullImg.height; PE.c.getContext('2d').drawImage(fullImg, 0, 0);
  box.innerHTML = `<h2>${PE.fix ? 'Mostre onde está o carrinho' : 'Lapidar: ' + v.n}</h2>${PE.fix ? '<p>Não tive certeza do que é carrinho e do que é fundo. <b>Contorne o carrinho com o dedo</b>: o jogo ajusta a borda pelas cores. Depois apague ou restaure o que precisar.</p>' : ''}
    <div class="seg" id="peTools">${PE.orig ? `<button data-t="lasso" class="${PE.tool === 'lasso' ? 'on' : ''}">➰ Contornar</button>` : ''}<button data-t="retas">📐 Retas</button><button data-t="erase" class="${PE.tool === 'erase' ? 'on' : ''}">🧽 Apagar</button>${PE.orig ? '<button data-t="restore">🖌 Restaurar</button>' : ''}<button data-t="move">✋ Mover</button>${PE.orig ? '<button data-t="ai">🤖 IA de novo</button>' : ''}</div>
    <div id="peView" style="position:relative;height:46vh;margin:8px 0;border-radius:14px;overflow:hidden;background:repeating-conic-gradient(#efe7d8 0 25%,#fff 0 50%) 0 0/20px 20px;touch-action:none"><canvas id="peCv" style="position:absolute;left:0;top:0;transform-origin:0 0"></canvas><div id="peCur" style="position:absolute;border:2px solid #ff6a3a;border-radius:50%;pointer-events:none;display:none"></div></div>
    <div class="perot"><button class="btn" id="peRL" aria-label="Girar para a esquerda">⟲ 90°</button><button class="btn" id="peRR" aria-label="Girar para a direita">⟳ 90°</button><button class="btn" id="peFlip" aria-label="Espelhar">⇋ Espelhar</button><label class="lbl" style="display:block;flex:1;min-width:150px;margin:0">Endireitar <b id="peRotN">0°</b><input type="range" id="peRot" min="-25" max="25" step="0.5" value="0"></label></div>
    <div class="grid" style="grid-template-columns:1fr auto auto auto;gap:6px;align-items:end"><label class="lbl" style="display:block">Pincel<input type="range" id="peSize" min="3" max="70" value="18"></label><button class="btn" id="peZin" style="min-height:42px">＋</button><button class="btn" id="peZout" style="min-height:42px">－</button><button class="btn" id="peUndo" style="min-height:42px">↩</button></div>
    ${PE.orig ? `<label class="lbl" style="display:block">Recorte automático de novo<input type="range" id="peTol" min="10" max="80" value="34"></label>` : ''}
    <div class="row" style="margin-top:8px"><label class="btn">📷 Trocar foto<input type="file" accept="image/*" id="peNew"></label><button class="btn" id="peCancel">Cancelar</button><button class="btn p" id="peOk">Pronto ✓</button></div>`;
  X.panel('pPhoto');
  const cv = $('peCv'), view = $('peView'), cur = $('peCur'); cv.width = PE.c.width; cv.height = PE.c.height; const g = cv.getContext('2d');
  const redraw = () => { g.clearRect(0, 0, cv.width, cv.height); if (PE.tool === 'lasso' && PE.orig) { g.globalAlpha = .35; g.drawImage(PE.orig, 0, 0, cv.width, cv.height); g.globalAlpha = 1; } g.drawImage(PE.c, 0, 0);
    if (PE.rpoly && PE.rpoly.length) { const lw = Math.max(2, cv.width / 220); g.lineWidth = lw; g.strokeStyle = '#2f8cff'; g.beginPath(); PE.rpoly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); PE.rpoly.forEach((p, i) => { g.fillStyle = i ? '#2f8cff' : '#ff7a1a'; g.beginPath(); g.arc(p[0], p[1], lw * 2.6, 0, 7); g.fill(); }); }
    if (PE.poly && PE.poly.length > 1) { g.lineWidth = Math.max(2, cv.width / 200); g.strokeStyle = '#ff7a1a'; g.setLineDash([10, 6]); g.beginPath(); PE.poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]); } };
  const setC = src => { const c = PE.c.getContext('2d'); c.clearRect(0, 0, PE.c.width, PE.c.height); c.drawImage(src, 0, 0, PE.c.width, PE.c.height); redraw(); };
  const origCanvas = () => { const t = document.createElement('canvas'); t.width = PE.c.width; t.height = PE.c.height; t.getContext('2d').drawImage(PE.orig, 0, 0, t.width, t.height); return t; };
  const apply = () => { cv.style.transform = `translate(${PE.px}px,${PE.py}px) scale(${PE.base * PE.zoom})`; };
  const fit = () => { const vw = view.clientWidth, vh = view.clientHeight, s = Math.min(vw / cv.width, vh / cv.height) * .92; PE.base = s; PE.zoom = 1; PE.px = (vw - cv.width * s) / 2; PE.py = (vh - cv.height * s) / 2; apply(); };
  const zoomAt = (f, cx, cy) => { const s0 = PE.base * PE.zoom; PE.zoom = clamp(PE.zoom * f, .5, 12); const s1 = PE.base * PE.zoom; PE.px = cx - (cx - PE.px) * s1 / s0; PE.py = cy - (cy - PE.py) * s1 / s0; apply(); };
  redraw(); requestAnimationFrame(fit);
  const toImg = (x, y) => { const s = PE.base * PE.zoom; return [(x - PE.px) / s, (y - PE.py) / s]; };
  const brush = (ix, iy) => {
    const c = PE.c.getContext('2d'), r = PE.size / (PE.base * PE.zoom);
    if (PE.tool === 'erase') { c.save(); c.globalCompositeOperation = 'destination-out'; const gr = c.createRadialGradient(ix, iy, r * .55, ix, iy, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.arc(ix, iy, r, 0, 7); c.fill(); c.restore(); }
    else if (PE.tool === 'restore' && PE.orig) { c.save(); c.beginPath(); c.arc(ix, iy, r, 0, 7); c.clip(); c.drawImage(PE.orig, 0, 0, PE.c.width, PE.c.height); c.restore(); }
    redraw();
  };
  const pts = new Map(); let lastD = 0, lastMid = null, painting = false, lastP = null;
  view.onpointerdown = e => { try { view.setPointerCapture(e.pointerId); } catch (x) { } const r = view.getBoundingClientRect(); pts.set(e.pointerId, [e.clientX - r.left, e.clientY - r.top]);
    if (pts.size === 2) { painting = false; const a = [...pts.values()]; lastD = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); lastMid = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; return; }
    if (PE.tool === 'lasso') { const [x, y] = pts.get(e.pointerId); PE.poly = [toImg(x, y)]; painting = 'lasso'; return; }
    if (PE.tool === 'retas') { // retas: toque ponto a ponto; tocar no primeiro ponto (laranja) fecha e corta reto
      const [x, y] = pts.get(e.pointerId), p = toImg(x, y), sc = PE.base * PE.zoom; PE.rpoly = PE.rpoly || [];
      if (PE.rpoly.length >= 3 && Math.hypot((p[0] - PE.rpoly[0][0]) * sc, (p[1] - PE.rpoly[0][1]) * sc) < 24) { PE.hist.push(PE.c.toDataURL()); const c = PE.c.getContext('2d'); c.save(); c.globalCompositeOperation = 'destination-in'; c.beginPath(); PE.rpoly.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); c.restore(); PE.rpoly = null; AU.sfx('ui'); X.toast('Cortado em linha reta! Fica só o que está dentro.'); }
      else { PE.rpoly.push(p); AU.sfx('tap'); if (PE.rpoly.length === 1) X.toast('Toque nos cantos do carrinho; toque no ponto laranja para fechar.', 2600); }
      redraw(); return; }
    if (PE.tool !== 'move') { PE.hist.push(PE.c.toDataURL()); if (PE.hist.length > 25) PE.hist.shift(); painting = true; const [x, y] = pts.get(e.pointerId); lastP = toImg(x, y); brush(...lastP); } };
  view.onpointermove = e => { const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    cur.style.display = PE.tool === 'move' ? 'none' : 'block'; cur.style.width = cur.style.height = PE.size * 2 + 'px'; cur.style.left = x - PE.size + 'px'; cur.style.top = y - PE.size + 'px';
    if (!pts.has(e.pointerId)) return; const [ox, oy] = pts.get(e.pointerId); pts.set(e.pointerId, [x, y]);
    if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; PE.px += m[0] - lastMid[0]; PE.py += m[1] - lastMid[1]; zoomAt(d / Math.max(1, lastD), m[0], m[1]); lastD = d; lastMid = m; return; }
    if (PE.tool === 'move') { PE.px += x - ox; PE.py += y - oy; apply(); return; }
    if (painting === 'lasso') { const p = toImg(x, y), l = PE.poly[PE.poly.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2 / (PE.base * PE.zoom)) { PE.poly.push(p); redraw(); } return; }
    if (painting) { const p = toImg(x, y), d = Math.hypot(p[0] - lastP[0], p[1] - lastP[1]), st = Math.max(1, PE.size / (PE.base * PE.zoom) * .35); for (let t = st; t <= d; t += st) brush(lastP[0] + (p[0] - lastP[0]) * t / d, lastP[1] + (p[1] - lastP[1]) * t / d); if (d >= st) lastP = p; } };
  view.onpointerup = view.onpointercancel = async e => { pts.delete(e.pointerId); if (painting === 'lasso' && !pts.size) { const poly = PE.poly; PE.poly = null; painting = false; if (poly.length < 8) { redraw(); X.toast('Contorne o carrinho todo, voltando ao começo.'); return; } PE.hist.push(PE.c.toDataURL()); X.toast('Ajustando a borda…', 900); const r = await lassoSmart(origCanvas(), poly); if (r) { setC(r.full); AU.sfx('ui'); PE.tool = 'erase'; box.querySelectorAll('#peTools button').forEach(x => x.classList.toggle('on', x.dataset.t === 'erase')); redraw(); X.toast('Pronto! Use Apagar/Restaurar para os detalhes.'); } else { redraw(); X.toast('Não deu: contorne de novo.'); } return; } if (!pts.size) painting = false; };
  view.onpointerleave = () => cur.style.display = 'none';
  view.onwheel = e => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); };
  box.querySelectorAll('#peTools button').forEach(b => b.onclick = async () => {
    if (b.dataset.t === 'ai') { b.textContent = '🤖 pensando…'; try { const r = await cutoutSmart(PE.orig); if (r) { PE.hist.push(PE.c.toDataURL()); setC(r.full); AU.sfx('ui'); } } catch (e) { } b.textContent = '🤖 IA de novo'; return; }
    PE.tool = b.dataset.t; box.querySelectorAll('#peTools button').forEach(x => x.classList.toggle('on', x === b)); AU.sfx('tap'); redraw(); });
  $('peSize').oninput = e => PE.size = +e.target.value;
  // girar e espelhar a foto (o recorte e a foto original giram juntos); "Endireitar" acerta poucos graus
  const rotOf = (src, deg, flip) => { const a = deg * Math.PI / 180, w = src.width, h = src.height, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), W = Math.round(w * cs + h * sn), H = Math.round(w * sn + h * cs), t = document.createElement('canvas'); t.width = W; t.height = H; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(W / 2, H / 2); x.rotate(a); if (flip) x.scale(-1, 1); x.drawImage(src, -w / 2, -h / 2); return t; };
  const origFull = () => { if (!PE.orig) return null; const t = document.createElement('canvas'); t.width = PE.c.width; t.height = PE.c.height; t.getContext('2d').drawImage(PE.orig, 0, 0, t.width, t.height); return t; };
  const setRot = (cNew, oNew) => { PE.c.width = cNew.width; PE.c.height = cNew.height; PE.c.getContext('2d').drawImage(cNew, 0, 0); if (oNew) PE.orig = oNew; cv.width = PE.c.width; cv.height = PE.c.height; PE.hist = []; PE.poly = null; PE.rpoly = null; PE.turned = true; redraw(); fit(); };
  const turn = (deg, flip) => { const o = origFull(), base = PE.fine0 || null; PE.fine0 = null; $('peRot').value = 0; $('peRotN').textContent = '0°'; setRot(rotOf(PE.c, deg, flip), o ? rotOf(o, deg, flip) : null); AU.sfx('tap'); };
  $('peRL').onclick = () => turn(-90); $('peRR').onclick = () => turn(90); $('peFlip').onclick = () => turn(0, true);
  const rs = $('peRot'); rs.addEventListener('pointerdown', () => { if (!PE.fine0) PE.fine0 = { c: rotOf(PE.c, 0), o: origFull(), a: +rs.value }; });
  rs.oninput = () => { if (!PE.fine0) PE.fine0 = { c: rotOf(PE.c, 0), o: origFull(), a: 0 }; const d = +rs.value - PE.fine0.a; $('peRotN').textContent = (+rs.value).toFixed(1).replace('.0', '') + '°'; clearTimeout(PE.rt); PE.rt = setTimeout(() => { const F = PE.fine0; const c2 = rotOf(F.c, d), o2 = F.o ? rotOf(F.o, d) : null; PE.c.width = c2.width; PE.c.height = c2.height; PE.c.getContext('2d').drawImage(c2, 0, 0); if (o2) PE.orig = o2; cv.width = PE.c.width; cv.height = PE.c.height; PE.hist = []; PE.turned = true; redraw(); fit(); }, 60); };
  $('peZin').onclick = () => zoomAt(1.4, view.clientWidth / 2, view.clientHeight / 2); $('peZout').onclick = () => zoomAt(1 / 1.4, view.clientWidth / 2, view.clientHeight / 2);
  $('peUndo').onclick = async () => { const u = PE.hist.pop(); if (!u) return; const im = await CP.loadURL(u); const c = PE.c.getContext('2d'); c.clearRect(0, 0, PE.c.width, PE.c.height); c.drawImage(im, 0, 0); redraw(); };
  $('peTol') && ($('peTol').oninput = e => { clearTimeout(PE.tt); PE.tt = setTimeout(() => { const r = CP.cutout(PE.orig, +e.target.value, Math.max(PE.orig.width, PE.orig.height)); if (!r) return; PE.hist.push(PE.c.toDataURL()); const c = PE.c.getContext('2d'); c.clearRect(0, 0, PE.c.width, PE.c.height); c.drawImage(r.full, 0, 0, PE.c.width, PE.c.height); redraw(); }, 150); });
  $('peNew').onchange = e => newPhoto(e, k);
  $('peCancel').onclick = () => { X.panel('pPhoto', false); if (PE.fix && PE.onDone === beginScan) { PE.onDone = null; selectCar(X.CFG.car); } };
  $('peOk').onclick = async () => {
    const cr = CP.cropAlpha(PE.c); if (!cr) { X.toast('Apagou tudo! Use ↩ para desfazer.'); return; }
    if (PE.fix) { car.imgs[k] = cr.toDataURL('image/png'); car.full[k] = PE.c.toDataURL('image/png'); if (PE.turned && PE.orig) { const o = document.createElement('canvas'); o.width = PE.orig.width; o.height = PE.orig.height; o.getContext('2d').drawImage(PE.orig, 0, 0); car.orig = car.orig || {}; car.orig[k] = o.toDataURL('image/jpeg', .9); PE.turned = false; } X.panel('pPhoto', false); PE.fix = false; AU.sfx('ui'); if (PE.onDone) { const f = PE.onDone; PE.onDone = null; f(cr); } else { ADJ.imgs[k] = cr; ADJ.dirty = true; renderTab(); rebuild(); } return; }
    car.imgs[k] = cr.toDataURL('image/png'); car.full = car.full || {}; car.full[k] = PE.c.toDataURL('image/png'); if (PE.turned && PE.orig) { const o = document.createElement('canvas'); o.width = PE.orig.width; o.height = PE.orig.height; o.getContext('2d').drawImage(PE.orig, 0, 0); car.orig = car.orig || {}; car.orig[k] = o.toDataURL('image/jpeg', .9); } PE.turned = false;
    ADJ.imgs[k] = await CP.loadURL(car.imgs[k]); X.panel('pPhoto', false); ADJ.dirty = true; renderTab(); rebuild(); AU.sfx('ui');
  };
}
async function newPhoto(e, k) {
  const f = e.target.files && e.target.files[0]; if (!f) return; e.target.value = '';
  try {
    const im = await CP.loadFile(f); X.panel('pPhoto', false); X.toast('A IA está recortando a foto…', 4000);
    let r = null; try { r = await cutoutSmart(im); } catch (er) { }
    const car = ADJ.car; car.full = car.full || {}; car.orig = car.orig || {};
    const src = r ? r.src : (() => { const c = document.createElement('canvas'), s0 = Math.min(1, 640 / Math.max(im.width, im.height)); c.width = Math.round(im.width * s0); c.height = Math.round(im.height * s0); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; })();
    car.orig[k] = src.toDataURL('image/jpeg', .9); car.full[k] = (r ? r.full : src).toDataURL('image/png'); car.imgs[k] = (r ? r.canvas : src).toDataURL('image/png');
    if (!r || r.conf < .45) { openPhotoEd(k, { fix: true }); return; }
    ADJ.imgs[k] = r.canvas; ADJ.dirty = true; renderTab(); rebuild(); X.toast('Recortado! Toque na foto para lapidar ou contornar.', 2600);
  } catch (er) { console.warn(er); X.toast('Não consegui abrir essa foto.'); }
}

/* =================== vidros, vazado e rodas marcados na foto =================== */
// acha os vidros sozinho: regiões escuras/azuladas na parte de cima do carrinho, separadas da lataria
function autoGlass(img) {
  const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h).data, N = w * h, inside = new Uint8Array(N), lum = new Float32Array(N), tops = new Int32Array(w).fill(-1), bots = new Int32Array(w).fill(-1);
  const Ls = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i * 4 + 3] > 140) { inside[i] = 1; const L = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; lum[i] = L; if ((i & 7) === 0) Ls.push(L); if (tops[x] < 0) tops[x] = y; bots[x] = y; } }
  Ls.sort((a, b) => a - b); const med = Ls[Ls.length >> 1] || 128, area = Ls.length * 8;
  let y0 = h, y1 = 0; for (let x = 0; x < w; x++) if (tops[x] >= 0) { y0 = Math.min(y0, tops[x]); y1 = Math.max(y1, bots[x]); }
  const cand = new Uint8Array(N), lim = y0 + (y1 - y0) * .62;
  for (let y = y0; y < lim; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!inside[i]) continue; const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    if ((lum[i] < med * .7 && lum[i] < 110) || (b > r + 14 && b >= gg && sat < .55 && lum[i] < med * .95)) cand[i] = 1; }
  // regiões ligadas; fica só o que parece janela
  const lab = new Int32Array(N), keep = [], st = []; let L = 0;
  for (let i = 0; i < N; i++) { if (!cand[i] || lab[i]) continue; L++; let n = 0, sx = 0, sy = 0, mnx = w, mxx = 0, mxy = 0; st.push(i); lab[i] = L;
    while (st.length) { const j = st.pop(), x = j % w, y = (j / w) | 0; n++; sx += x; sy += y; mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mxy = Math.max(mxy, y); [j - 1, j + 1, j - w, j + w].forEach(k => { if (k >= 0 && k < N && cand[k] && !lab[k] && Math.abs((k % w) - x) <= 1) { lab[k] = L; st.push(k); } }); }
    if (n > area * .004 && (mxx - mnx) > w * .04 && sy / n < y0 + (y1 - y0) * .55) keep.push({ L, n, cx: sx / n }); }
  keep.sort((a, b) => b.n - a.n); let tot = 0; const ok = new Set(); for (const k of keep) { if (tot + k.n > area * .38) break; ok.add(k.L); tot += k.n; }
  const out = document.createElement('canvas'); out.width = w; out.height = h; const og = out.getContext('2d'), od = og.createImageData(w, h); let cxs = 0, cn = 0;
  for (let i = 0; i < N; i++) if (ok.has(lab[i])) { od.data[i * 4] = od.data[i * 4 + 1] = od.data[i * 4 + 2] = 255; od.data[i * 4 + 3] = 255; cxs += i % w; cn++; }
  og.putImageData(od, 0, 0); og.filter = 'blur(1px)'; og.drawImage(out, 0, 0); og.filter = 'none';
  return { c: out, n: cn, cu: cn ? cxs / cn / w : .45 };
}
// camadas marcadas na foto: m_ (R vidro, G vazado) e m2_ (R farol, G mais volumoso, B mais rebaixado)
const LAY = { gl: ['m_', 0], op: ['m_', 1], fa: ['m2_', 0], up: ['m2_', 1], dn: ['m2_', 2] };
async function maskLayers(k, w, h) {
  const out = {}, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  Object.keys(LAY).forEach(n => out[n] = mk());
  for (const pre of ['m_', 'm2_']) {
    const srcU = ADJ.car.imgs[pre + k]; if (!srcU) continue;
    const im = await CP.loadURL(srcU), t = mk(), tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(im, 0, 0, w, h); const d = tg.getImageData(0, 0, w, h).data;
    Object.entries(LAY).filter(([, v]) => v[0] === pre).forEach(([n, v]) => { const c = out[n].getContext('2d'), o = c.createImageData(w, h); for (let i = 0; i < w * h; i++) { const a = d[i * 4 + v[1]]; if (a > 8) { o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = 255; o.data[i * 4 + 3] = a; } } c.putImageData(o, 0, 0); });
  }
  return out;
}
async function saveMask(k, layers) {
  const base = ADJ.imgs[k]; const w = base.width, h = base.height, cur = await maskLayers(k, w, h); const L = Object.assign(cur, layers || {});
  const tint = (src, col) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d'); tg.drawImage(src, 0, 0, w, h); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, w, h); return t; };
  const any = c => { const d = c.getContext('2d').getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 16) if (d[i] > 127) return true; return false; };
  for (const pre of ['m_', 'm2_']) {
    const names = Object.keys(LAY).filter(n => LAY[n][0] === pre); if (!names.some(n => any(L[n]))) { delete ADJ.car.imgs[pre + k]; delete ADJ.imgs[pre + k]; continue; }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    names.forEach(n => g.drawImage(tint(L[n], ['#ff0000', '#00ff00', '#0000ff'][LAY[n][1]]), 0, 0)); g.globalCompositeOperation = 'source-over';
    ADJ.car.imgs[pre + k] = c.toDataURL('image/png'); ADJ.imgs[pre + k] = c;
  }
  { const ov = ADJ.p.openViews = Object.assign(ADJ.p.openViews || {}, ADJ.p.openViews ? {} : { lado_dir: !!ADJ.p.hasOpen }); ov[k] = any(L.op); ADJ.p.hasOpen = Object.values(ov).some(Boolean); } // vazado em qualquer foto mostra o interior
  if (k === 'lado_dir') { const gd = L.gl.getContext('2d').getImageData(0, 0, w, h).data; let sx = 0, n = 0; for (let i = 0; i < w * h; i += 3) if (gd[i * 4 + 3] > 127) { sx += i % w; n++; } if (n) ADJ.p.cabin = { u: +(sx / n / w).toFixed(3) }; }
}
const ME = {};
// caneta de curvas (Bézier): pontos com alça simétrica; fechado vira área de borda lisa
export function penPath(c, n, close) { if (!n.length) return; c.beginPath(); c.moveTo(n[0].x, n[0].y); const m = close ? n.length : n.length - 1; for (let i = 0; i < m; i++) { const a = n[i], b = n[(i + 1) % n.length]; c.bezierCurveTo(a.x + a.hx, a.y + a.hy, b.x - b.hx, b.y - b.hy, b.x, b.y); } if (close) c.closePath(); }
export function drawPen(g, n, w, col, sc, closed) { const lw = 2 / sc; g.save(); g.lineWidth = lw * 1.4; g.strokeStyle = col; penPath(g, n, closed); g.stroke();
  n.forEach((q, i) => { if (q.hx || q.hy) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = lw; g.beginPath(); g.moveTo(q.x - q.hx, q.y - q.hy); g.lineTo(q.x + q.hx, q.y + q.hy); g.stroke(); [1, -1].forEach(k => { g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x + k * q.hx, q.y + k * q.hy, 4 / sc, 0, 7); g.fill(); }); }
    g.fillStyle = i === 0 && !closed && n.length >= 3 ? '#3ce07a' : col; g.strokeStyle = '#fff'; g.lineWidth = lw; g.beginPath(); g.arc(q.x, q.y, (i === 0 && !closed ? 9 : 6) / sc, 0, 7); g.fill(); g.stroke(); }); g.restore(); }
async function openMarks(mode, view0) {
  const k = view0 || (mode === 'rodas' ? 'lado_dir' : ME.view && ADJ.imgs[ME.view] ? ME.view : 'lado_dir'); const base = ADJ.imgs[k]; if (!base) { X.toast('Falta a foto deste lado.'); return; }
  if ((k === 'frente' || k === 'tras') && (mode === 'alto' || mode === 'baixo')) mode = 'vidro';
  const nt = ME.nextTool; ME.nextTool = null;
  Object.assign(ME, { bz: [], bzC: false, sym: k === 'frente' || k === 'tras' || k === 'topo', symA: .5, mode, view: k, tool: nt || (mode === 'rodas' ? 'roda' : 'curva'), size: 14, tol: 38, zoom: 1, px: 0, py: 0, hist: [] });
  const w = base.width, h = base.height; ME.L = await maskLayers(k, w, h); ME.w = w; ME.h = h;
  const D = ADJ.model && ADJ.model.userData.inner.userData.dims;
  ME.marks = (ADJ.p.wmarks && ADJ.p.wmarks.length) ? ADJ.p.wmarks.map(m => Object.assign({}, m)) : (ADJ.p.axles || []).map(a => { const r = D ? D.rW / D.L : .08; return { u: a.u, r, v: r * w / h }; });
  let host = $('pPhoto'); if (!host) { host = document.createElement('div'); host.id = 'pPhoto'; host.className = 'panel'; host.style.zIndex = 70; host.innerHTML = '<div class="box" id="peBox" style="width:min(760px,100%)"></div>'; document.body.appendChild(host); }
  const box = $('peBox');
  const views = [['lado_dir', 'Lado direito'], ['topo', 'De cima'], ['frente', 'Frente'], ['tras', 'Traseira'], ['lado_esq', 'Lado esquerdo']].filter(v => ADJ.imgs[v[0]]), fb = k === 'frente' || k === 'tras';
  box.innerHTML = `<h2>Marcar na foto</h2>
    <div class="seg" id="meMode"><button data-m="vidro">🪟 Vidro</button><button data-m="vazado">◌ Vazado</button><button data-m="farol">💡 Farol</button>${fb ? '' : '<button data-m="alto">⬆ Mais volumoso</button><button data-m="baixo">⬇ Mais rebaixado</button>'}${k === 'lado_dir' ? '<button data-m="rodas">🛞 Rodas</button>' : ''}</div>
    ${views.length > 1 && mode !== 'rodas' ? `<div class="seg" id="meView" style="margin-top:6px">${views.map(v => `<button data-v="${v[0]}" class="${v[0] === k ? 'on' : ''}">${v[1]}</button>`).join('')}</div>` : ''}
    <div class="seg" id="meTools" style="margin-top:6px"></div><div class="mebz" id="meBz"></div>
    <p id="meTip" style="margin:6px 0"></p>
    <div id="meView2" style="position:relative;height:44vh;border-radius:14px;overflow:hidden;background:repeating-conic-gradient(#efe7d8 0 25%,#fff 0 50%) 0 0/20px 20px;touch-action:none"><canvas id="meCv" style="position:absolute;left:0;top:0;transform-origin:0 0"></canvas></div>
    <div class="grid" style="grid-template-columns:1fr 1fr auto auto auto;gap:6px;align-items:end;margin:6px 0"><label class="lbl" style="display:block" id="meTolL">Parecido na cor<input type="range" id="meTol" min="8" max="90" value="${ME.tol}"></label><label class="lbl" style="display:block">Pincel<input type="range" id="meSize" min="3" max="60" value="${ME.size}"></label><button class="btn" id="meZin" style="min-height:42px">＋</button><button class="btn" id="meZout" style="min-height:42px">－</button><button class="btn" id="meUndo" style="min-height:42px">↩</button></div>
    <div class="row"><button class="btn" id="meX">Cancelar</button><button class="btn" id="meClr">Limpar</button><button class="btn p" id="meOk">Pronto ✓</button></div>`;
  X.panel('pPhoto');
  const cv = $('meCv'), view = $('meView2'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const hatch = (() => { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.strokeStyle = 'rgba(255,40,40,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 8); x.lineTo(8, 0); x.stroke(); return g.createPattern(c, 'repeat'); })();
  const layer = (src, fill) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d'); tg.drawImage(src, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = fill; tg.fillRect(0, 0, w, h); return t; };
  const draw = () => {
    g.clearRect(0, 0, w, h); g.drawImage(base, 0, 0, w, h);
    g.globalAlpha = .72; g.drawImage(layer(ME.L.gl, 'rgb(0,230,255)'), 0, 0); g.drawImage(layer(ME.L.op, hatch), 0, 0); g.drawImage(layer(ME.L.fa, 'rgb(255,240,90)'), 0, 0); g.drawImage(layer(ME.L.up, 'rgba(60,230,90,.8)'), 0, 0); g.drawImage(layer(ME.L.dn, 'rgba(170,80,255,.8)'), 0, 0); g.globalAlpha = 1;
    if (ME.bz && ME.bz.length) { const sc = ME.base * ME.zoom; drawPen(g, ME.bz, w, ME.tool === 'curvax' ? '#ff4040' : '#00b4ff', sc, ME.bzC); if (ME.sym) { const a = ME.symA * w; g.save(); g.setLineDash([8 / sc, 6 / sc]); g.lineWidth = 2.5 / sc; g.strokeStyle = '#ff3cac'; g.beginPath(); g.moveTo(a, 0); g.lineTo(a, h); g.stroke(); g.strokeStyle = '#00b4ff'; penPath(g, ME.bz.map(q => ({ x: 2 * a - q.x, y: q.y, hx: -q.hx, hy: q.hy })), ME.bzC); g.stroke(); g.restore(); } }
    if (ME.rpoly && ME.rpoly.length) { const lw = Math.max(2, w / 220); g.lineWidth = lw; g.strokeStyle = ME.tool === 'retasx' ? '#ff4040' : '#2f8cff'; g.beginPath(); ME.rpoly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); ME.rpoly.forEach((p, i) => { g.fillStyle = i ? g.strokeStyle : '#ff7a1a'; g.beginPath(); g.arc(p[0], p[1], lw * 2.6, 0, 7); g.fill(); }); }
    if (ME.mode === 'rodas') ME.marks.forEach(m => { const x = m.u * w, y = (1 - m.v) * h, r = m.r * w; g.lineWidth = Math.max(2, w / 260); g.strokeStyle = '#ff7a1a'; g.fillStyle = 'rgba(255,122,26,.25)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(x, y, Math.max(2, w / 160), 0, 7); g.fill(); });
  };
  const apply = () => { cv.style.transform = `translate(${ME.px}px,${ME.py}px) scale(${ME.base * ME.zoom})`; };
  const fit = () => { const vw = view.clientWidth, vh = view.clientHeight, s0 = Math.min(vw / w, vh / h) * .92; ME.base = s0; ME.zoom = 1; ME.px = (vw - w * s0) / 2; ME.py = (vh - h * s0) / 2; apply(); };
  const zoomAt = (f, cx, cy) => { const s0 = ME.base * ME.zoom; ME.zoom = clamp(ME.zoom * f, .5, 12); const s1 = ME.base * ME.zoom; ME.px = cx - (cx - ME.px) * s1 / s0; ME.py = cy - (cy - ME.py) * s1 / s0; apply(); };
  const setMode = m => {
    ME.mode = m; box.querySelectorAll('#meMode button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    const T = m === 'rodas' ? [['roda', '🎯 Marcar rodas'], ['mover', '✋ Mover']] : [['curva', '✒️ Curvas'], ['curvax', '✒️ Apagar em curvas'], ['wand', '🪄 Pela cor'], ['retas', '📐 Retas'], ['retasx', '📐 Apagar em retas'], ['pinta', '🖌 Pintar'], ['apaga', '🧽 Apagar'], ['mover', '✋ Mover']].concat(m === 'vidro' ? [['auto', '🔍 Achar sozinho']] : []).concat(m === 'vidro' || m === 'vazado' ? [['troca', '🔀 Vidro ↔ Vazado'], ['holes', '🧠 Buracos da foto → vidro'], ['allgl', '🪟 Todo vazado → vidro']] : []);
    if (!T.some(t => t[0] === ME.tool)) ME.tool = T[0][0];
    $('meTools').innerHTML = T.map(([t, n]) => `<button data-t="${t}" class="${ME.tool === t ? 'on' : ''}">${n}</button>`).join('');
    $('meTools').querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.t === 'holes' || b.dataset.t === 'allgl') { smartAll(b.dataset.t); return; } if (b.dataset.t === 'auto') { const a = autoGlass(base); ME.hist.push(['gl', ME.L.gl.toDataURL()]); const c = ME.L.gl.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(a.c, 0, 0); draw(); AU.sfx('ui'); X.toast(a.n ? 'Vidros encontrados: confira e corrija.' : 'Não achei: use 🪄 tocando no vidro.'); return; } ME.tool = b.dataset.t; setMode(ME.mode); AU.sfx('tap'); });
    $('meTip').textContent = ({ rodas: 'Toque no meio de cada roda da foto. Arraste o meio para mover e a borda para o tamanho. Toque duas vezes numa marca para tirar.', vidro: 'Toque num vidro com 🪄: o jogo pega a área da mesma cor. Corrija com o pincel ou a borracha.', vazado: 'Pinte onde o carrinho é vazado (dá para ver através dele no 3D).', farol: 'Pinte os faróis e lanternas: eles acendem no 3D.', alto: 'Pinte o que é mais alto ou estufado (capô, para-lamas, teto de SUV): o 3D cresce ali.', baixo: 'Pinte o que é mais fundo (caçamba de picape, entradas de ar): o 3D afunda ali.' })[m];
    { const on = $('meTools').querySelector('.on'); if (on) $('meTools').scrollLeft = Math.max(0, on.offsetLeft - 40); }
    if (ME.tool === 'troca') $('meTip').textContent = '🔀 Toque numa área: vazado vira vidro transparente, vidro vira vazado. Tocar num buraco da foto (onde o fundo foi recortado) transforma em vidro.';
    if (ME.tool === 'curva' || ME.tool === 'curvax') $('meTip').textContent = 'Curvas: toque para pôr pontos; segure e arraste para fazer a curva. Toque no primeiro ponto para fechar e preencher (borda lisinha).';
    $('meTolL').style.visibility = m === 'rodas' ? 'hidden' : 'visible'; draw();
  };
  box.querySelectorAll('#meMode button').forEach(b => b.onclick = () => { AU.sfx('tap'); if (b.dataset.m === 'rodas' && k !== 'lado_dir') return; setMode(b.dataset.m); });
  box.querySelectorAll('#meView button').forEach(b => b.onclick = async () => { await commit(false); openMarks(ME.mode, b.dataset.v); });
  setMode(mode); requestAnimationFrame(fit);
  const bzBar = () => { const el = $('meBz'); if (!el) return; if (!ME.bz || !ME.bz.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<button class="gbtn" id="bzU">↶ ${ME.bzC ? 'Reabrir' : 'Tirar último ponto'}</button>${ME.bzC ? `<button class="gbtn p" id="bzOk">✓ Aplicar ${ME.tool === 'curvax' ? '(apagar)' : ''}</button>` : ''}<button class="gbtn" id="bzX">✕ Descartar curva</button><button class="gbtn${ME.sym ? ' p' : ''}" id="bzS">⚖ Simetria ${ME.sym ? '✓' : ''}</button>${ME.sym ? `<label class="glbl" style="flex:1 1 160px">Centro da simetria<input type="range" id="bzA" min=".2" max=".8" step=".002" value="${ME.symA}"></label>` : ''}`;
    $('bzS').onclick = () => { ME.sym = !ME.sym; bzBar(); draw(); }; $('bzA') && ($('bzA').oninput = e => { ME.symA = +e.target.value; draw(); });
    $('bzU').onclick = () => { if (ME.bzC) ME.bzC = false; else ME.bz.pop(); bzBar(); draw(); };
    $('bzX').onclick = () => { ME.bz = []; ME.bzC = false; bzBar(); draw(); };
    $('bzOk') && ($('bzOk').onclick = () => { ME.hist.push([KEY[ME.mode], cur().toDataURL()]); const c = cur().getContext('2d'); c.save(); if (ME.tool === 'curvax') c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#fff'; penPath(c, ME.bz, true); c.fill(); if (ME.sym) { const a = ME.symA * w; penPath(c, ME.bz.map(q => ({ x: 2 * a - q.x, y: q.y, hx: -q.hx, hy: q.hy })), true); c.fill(); } c.restore(); ME.bz = []; ME.bzC = false; AU.sfx('place'); bzBar(); draw(); }); };
  const KEY = { vidro: 'gl', vazado: 'op', farol: 'fa', alto: 'up', baixo: 'dn' }, cur = () => ME.L[KEY[ME.mode] || 'gl'];
  const toImg = (x, y) => { const s0 = ME.base * ME.zoom; return [(x - ME.px) / s0, (y - ME.py) / s0]; };
  const pix = base.getContext ? base.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data : (() => { const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(base, 0, 0); return tg.getImageData(0, 0, w, h).data; })();
  const wand = (ix, iy) => { // varinha: pega a área ligada de cor parecida
    const x0 = Math.round(ix), y0 = Math.round(iy); if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return; const i0 = y0 * w + x0; if (pix[i0 * 4 + 3] < 60) return;
    const r0 = pix[i0 * 4], g0 = pix[i0 * 4 + 1], b0 = pix[i0 * 4 + 2], T = ME.tol * ME.tol, seen = new Uint8Array(w * h), st = [i0], c = cur().getContext('2d'), out = c.getImageData(0, 0, w, h); seen[i0] = 1;
    while (st.length) { const j = st.pop(), x = j % w; out.data[j * 4] = out.data[j * 4 + 1] = out.data[j * 4 + 2] = out.data[j * 4 + 3] = 255;
      for (const q of [j - 1, j + 1, j - w, j + w]) { if (q < 0 || q >= w * h || seen[q] || Math.abs((q % w) - x) > 1) continue; seen[q] = 1; if (pix[q * 4 + 3] < 60) continue; const dr = pix[q * 4] - r0, dg = pix[q * 4 + 1] - g0, db = pix[q * 4 + 2] - b0; if (dr * dr + dg * dg + db * db <= T) st.push(q); } }
    c.putImageData(out, 0, 0); draw();
  };
  const brush = (ix, iy, erase) => { const c = cur().getContext('2d'), r = ME.size / (ME.base * ME.zoom); c.save(); if (erase) c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#fff'; c.beginPath(); c.arc(ix, iy, r, 0, 7); c.fill(); c.restore(); draw(); };
  // ferramenta inteligente: acha a área inteira tocada (vidro, vazado ou buraco do recorte) e troca de tipo
  const region = (test, x0, y0) => { const seen = new Uint8Array(w * h), st = [y0 * w + x0], out = []; let border = false; seen[st[0]] = 1;
    while (st.length) { const j = st.pop(), x = j % w, y = (j / w) | 0; out.push(j); if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true;
      for (const q of [j - 1, j + 1, j - w, j + w]) { if (q < 0 || q >= w * h || seen[q] || Math.abs((q % w) - x) > 1) continue; seen[q] = 1; if (test(q)) st.push(q); } } return { out, border }; };
  const lay = k => ME.L[k].getContext('2d'), dat = k => lay(k).getImageData(0, 0, w, h);
  const pushMulti = () => { ME.hist.push(['multi', { gl: ME.L.gl.toDataURL(), op: ME.L.op.toDataURL() }]); };
  const paintIdx = (k, idx, on) => { const D2 = dat(k); idx.forEach(j => { D2.data[j * 4] = D2.data[j * 4 + 1] = D2.data[j * 4 + 2] = 255; D2.data[j * 4 + 3] = on ? 255 : 0; }); lay(k).putImageData(D2, 0, 0); };
  const swapAt = (ix, iy) => { const x0 = Math.round(ix), y0 = Math.round(iy); if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return; const i = y0 * w + x0, G = dat('gl').data, O = dat('op').data;
    let from = G[i * 4 + 3] > 127 ? 'gl' : O[i * 4 + 3] > 127 ? 'op' : pix[i * 4 + 3] < 60 ? 'hole' : null;
    if (!from) { X.toast('Toque num vidro, num vazado ou num buraco da foto.'); return; }
    const R0 = from === 'hole' ? region(q => pix[q * 4 + 3] < 60, x0, y0) : region(q => (from === 'gl' ? G : O)[q * 4 + 3] > 127, x0, y0);
    if (from === 'hole' && R0.border) { X.toast('Isso é o fundo da foto, não um buraco do carrinho.'); return; }
    pushMulti(); if (from === 'gl') { paintIdx('gl', R0.out, false); paintIdx('op', R0.out, true); X.toast('◌ Virou vazado (aberto).'); }
    else { if (from === 'op') paintIdx('op', R0.out, false); paintIdx('gl', R0.out, true); ME.toGlass = true; X.toast('🪟 Virou vidro transparente.'); }
    AU.sfx('place'); draw(); };
  const smartAll = kind => { pushMulti(); let n = 0;
    if (kind === 'allgl') { const O = dat('op').data, idx = []; for (let j = 0; j < w * h; j++) if (O[j * 4 + 3] > 127) idx.push(j); n = idx.length; if (n) { paintIdx('op', idx, false); paintIdx('gl', idx, true); } }
    else { const seen = new Uint8Array(w * h), G = dat('gl').data, O = dat('op').data, all = [], minA = w * h * .0015;
      for (let j = 0; j < w * h; j++) { if (seen[j] || pix[j * 4 + 3] >= 60) continue; const R0 = region(q => pix[q * 4 + 3] < 60, j % w, (j / w) | 0); R0.out.forEach(q => seen[q] = 1); if (!R0.border && R0.out.length > minA) { R0.out.forEach(q => { if (O[q * 4 + 3] <= 127) all.push(q); }); n++; } }
      if (all.length) paintIdx('gl', all, true); }
    if (!n) { ME.hist.pop(); X.toast(kind === 'allgl' ? 'Não há vazados marcados nesta foto.' : 'Não achei buracos recortados nesta foto.'); return; }
    ME.toGlass = true; AU.sfx('win'); X.toast(kind === 'allgl' ? 'Todos os vazados viraram vidro transparente.' : `Achei ${n} buraco(s): viraram vidro transparente. Use 🔀 para trocar algum para vazado.`); draw(); };
  const pts = new Map(); let lastD = 0, lastMid = null, act = null, lastP = null, lastTap = 0;
  view.onpointerdown = e => { try { view.setPointerCapture(e.pointerId); } catch (x) { } const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; pts.set(e.pointerId, [x, y]);
    if (pts.size === 2) { act = null; const a = [...pts.values()]; lastD = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); lastMid = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; return; }
    const [ix, iy] = toImg(x, y); lastP = [ix, iy];
    if (ME.tool === 'mover') { act = 'pan'; return; }
    if (ME.mode === 'rodas') { const hit = ME.marks.findIndex(m => Math.hypot(m.u * w - ix, (1 - m.v) * h - iy) < m.r * w * 1.15);
      if (hit >= 0 && performance.now() - lastTap < 320) { ME.hist.push(['wm', JSON.stringify(ME.marks)]); ME.marks.splice(hit, 1); draw(); AU.sfx('place'); act = null; return; } lastTap = performance.now();
      ME.hist.push(['wm', JSON.stringify(ME.marks)]);
      if (hit >= 0) { const m = ME.marks[hit], dd = Math.hypot(m.u * w - ix, (1 - m.v) * h - iy); act = { m, rs: dd > m.r * w * .55 }; }
      else { if (ME.marks.length >= 4) { X.toast('Até 4 rodas de cada lado.'); return; } const m = { u: ix / w, v: 1 - iy / h, r: .075 }; ME.marks.push(m); act = { m, rs: false }; AU.sfx('place'); }
      draw(); return; }
    if (ME.tool === 'troca') { swapAt(ix, iy); act = null; return; }
    ME.hist.push([KEY[ME.mode], cur().toDataURL()]); if (ME.hist.length > 25) ME.hist.shift();
    if (ME.tool === 'wand') { wand(ix, iy); AU.sfx('tap'); act = null; return; }
    if (ME.tool === 'curva' || ME.tool === 'curvax') { ME.hist.pop(); const sc = ME.base * ME.zoom, near = (x, y, r) => Math.hypot((ix - x) * sc, (iy - y) * sc) < r; ME.bz = ME.bz || []; act = null;
      for (const q of ME.bz) for (const k of [1, -1]) if ((q.hx || q.hy) && near(q.x + k * q.hx, q.y + k * q.hy, 18)) { act = { bzH: q, s: k }; return; }
      const hit = ME.bz.findIndex(q => near(q.x, q.y, 22)), dbl = performance.now() - lastTap < 320; lastTap = performance.now();
      if (hit === 0 && !ME.bzC && ME.bz.length >= 3) { ME.bzC = true; AU.sfx('place'); bzBar(); draw(); X.toast('Fechado! Arraste pontos e alças para acertar e toque em ✓ Aplicar.'); return; }
      if (hit >= 0) { if (dbl) { ME.bz.splice(hit, 1); if (ME.bz.length < 3) ME.bzC = false; bzBar(); draw(); return; } act = { bzn: ME.bz[hit] }; return; }
      if (ME.bzC) { X.toast('Toque em ✓ Aplicar (ou ✕) para começar outra curva.'); return; }
      const q = { x: ix, y: iy, hx: 0, hy: 0 }; ME.bz.push(q); act = { bzh: q }; AU.sfx('tap'); bzBar(); draw(); return; }
    if (ME.tool === 'retas' || ME.tool === 'retasx') { ME.hist.pop(); const sc = ME.base * ME.zoom; ME.rpoly = ME.rpoly || []; act = null;
      if (ME.rpoly.length >= 3 && Math.hypot((ix - ME.rpoly[0][0]) * sc, (iy - ME.rpoly[0][1]) * sc) < 24) { ME.hist.push([KEY[ME.mode], cur().toDataURL()]); const c = cur().getContext('2d'); c.save(); if (ME.tool === 'retasx') c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#fff'; c.beginPath(); ME.rpoly.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); c.restore(); ME.rpoly = null; AU.sfx('ui'); }
      else { ME.rpoly.push([ix, iy]); AU.sfx('tap'); } draw(); return; }
    act = 'paint'; brush(ix, iy, ME.tool === 'apaga'); };
  view.onpointermove = e => { const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!pts.has(e.pointerId)) return; const [ox, oy] = pts.get(e.pointerId); pts.set(e.pointerId, [x, y]);
    if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; ME.px += m[0] - lastMid[0]; ME.py += m[1] - lastMid[1]; zoomAt(d / Math.max(1, lastD), m[0], m[1]); lastD = d; lastMid = m; return; }
    if (act === 'pan') { ME.px += x - ox; ME.py += y - oy; apply(); return; }
    const [ix, iy] = toImg(x, y);
    if (act && act.bzh) { act.bzh.hx = ix - act.bzh.x; act.bzh.hy = iy - act.bzh.y; draw(); return; }
    if (act && act.bzn) { act.bzn.x = ix; act.bzn.y = iy; draw(); return; }
    if (act && act.bzH) { act.bzH.hx = (ix - act.bzH.x) * act.s; act.bzH.hy = (iy - act.bzH.y) * act.s; draw(); return; }
    if (act && act.m) { if (act.rs) act.m.r = clamp(Math.hypot(act.m.u * w - ix, (1 - act.m.v) * h - iy) / w, .02, .3); else { act.m.u = clamp(ix / w, 0, 1); act.m.v = clamp(1 - iy / h, 0, 1); } draw(); return; }
    if (act === 'paint') { const d = Math.hypot(ix - lastP[0], iy - lastP[1]), st = Math.max(1, ME.size / (ME.base * ME.zoom) * .35); for (let t = st; t <= d; t += st) brush(lastP[0] + (ix - lastP[0]) * t / d, lastP[1] + (iy - lastP[1]) * t / d, ME.tool === 'apaga'); if (d >= st) lastP = [ix, iy]; } };
  view.onpointerup = view.onpointercancel = e => { pts.delete(e.pointerId); if (!pts.size) act = null; };
  view.onwheel = e => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); };
  $('meTol').oninput = e => ME.tol = +e.target.value; $('meSize').oninput = e => ME.size = +e.target.value;
  $('meZin').onclick = () => zoomAt(1.4, view.clientWidth / 2, view.clientHeight / 2); $('meZout').onclick = () => zoomAt(1 / 1.4, view.clientWidth / 2, view.clientHeight / 2);
  $('meUndo').onclick = async () => { if (ME.bz && ME.bz.length) { if (ME.bzC) ME.bzC = false; else ME.bz.pop(); bzBar(); draw(); AU.sfx('tap'); return; } const u = ME.hist.pop(); if (!u) return; if (u[0] === 'multi') { for (const k of ['gl', 'op']) { const im = await CP.loadURL(u[1][k]), c = ME.L[k].getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(im, 0, 0); } } else if (u[0] === 'wm') ME.marks = JSON.parse(u[1]); else { const im = await CP.loadURL(u[1]), c = ME.L[u[0]].getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(im, 0, 0); } draw(); };
  $('meClr').onclick = () => { if (ME.mode === 'rodas') { ME.hist.push(['wm', JSON.stringify(ME.marks)]); ME.marks = []; } else { ME.hist.push([KEY[ME.mode], cur().toDataURL()]); cur().getContext('2d').clearRect(0, 0, w, h); } draw(); AU.sfx('place'); };
  $('meX').onclick = () => X.panel('pPhoto', false);
  const commit = async close => {
    await saveMask(ME.view, ME.L);
    if (ME.hist.some(h => h[0] === 'gl' || h[0] === 'multi')) ADJ.p.glassGeo = false; // desenhou vidro: usa o desenho
    if (ME.toGlass) { ME.toGlass = false; if ((GLASS[ADJ.p.glass || 'fume'] || [])[2] === 0) ADJ.p.glassSee = true; }
    if (ME.view === 'lado_dir') { const was = JSON.stringify(ADJ.p.wmarks || []); ADJ.p.wmarks = ME.marks.map(m => ({ u: +m.u.toFixed(4), v: +m.v.toFixed(4), r: +m.r.toFixed(4) })); if (JSON.stringify(ADJ.p.wmarks) !== was) ADJ.p.axles = null; }
    ADJ.dirty = true; rebuild(); if (ADJ.model) ADJ.p.axles = ADJ.model.userData.inner.userData.axles.map(a => ({ u: +a.u.toFixed(3), drive: a.drive, steer: a.steer, sz: a.sz, added: a.added }));
    if (close) { X.panel('pPhoto', false); renderTab(); AU.sfx('ui'); }
  };
  $('meOk').onclick = () => commit(true);
}
GA.startScan = startScan; GA.openPhotoEd = openPhotoEd; GA.openMarks = openMarks;
GA.rebuild = () => rebuild(); GA.autoPolish = () => autoPolish(); GA._aw = autoWheels;

// versão do início: guarda como o carrinho saiu do escaneamento/criação e volta para ela quando ficou deformado
function snapStart() { const c = ADJ.car; if (!c || c.p0) return; c.p0 = JSON.stringify(ADJ.p); c.m0 = {}; Object.keys(c.imgs || {}).filter(k => /^m2?_/.test(k)).forEach(k => c.m0[k] = c.imgs[k]); }
async function restoreStart(after) {
  const c = ADJ.car; if (!c || !ADJ.isPhoto) return;
  if (!confirm('Voltar o carrinho para a versão do início? Escultura, forma, volume, partes, alinhamento e marcações feitas depois serão desfeitas (o nome, as fotos e o motor ficam).')) return;
  const keep = { engine: ADJ.p.engine, turbo: ADJ.p.turbo, wstyle: ADJ.p.wstyle, xmas: ADJ.p.xmas, stickers: ADJ.p.stickers, intStyle: ADJ.p.intStyle, interior: ADJ.p.interior, intAcc: ADJ.p.intAcc };
  if (c.p0) { ADJ.p = Object.assign(freshParams(JSON.parse(c.p0)), keep);
    Object.keys(c.imgs).filter(k => /^m2?_/.test(k)).forEach(k => { delete c.imgs[k]; delete ADJ.imgs[k]; });
    for (const [k, u] of Object.entries(c.m0 || {})) { c.imgs[k] = u; try { ADJ.imgs[k] = await CP.loadURL(u); } catch (e) { } } }
  else ADJ.p = Object.assign(freshParams(), { wmarks: ADJ.p.wmarks, axles: ADJ.p.axles, hasOpen: ADJ.p.hasOpen, glass: ADJ.p.glass, glassSee: ADJ.p.glassSee, made: ADJ.p.made, deep: [], extr: [] }, keep);
  ADJ.selPart = null; ADJ.dirty = true; rebuild(); AU.sfx('win'); X.toast(c.p0 ? '⏮ Voltou para a versão do início. Salve 💾 para guardar.' : '⏮ Forma voltou ao padrão (este carrinho é de antes da versão do início).'); after && after();
}
// partes fundas/elevadas desenhadas por cima da foto de lado (vale para qualquer carrinho)
function volEdit(k, after) {
  const P = ADJ.p; if (k === 'clr') { if (!confirm('Tirar todas as partes fundas e elevadas?')) return; P.deep = []; P.extr = []; ADJ.dirty = true; rebuild(); after && after(); return; }
  const img = ADJ.imgs.lado_dir; if (!img) { X.toast('Falta a foto de lado.'); return; }
  openCreator({ X, AU, parts: { img, deep: P.deep || [], extr: P.extr || [], mode: k }, onDone: r => { P.deep = r.deep; P.extr = r.extr; ADJ.dirty = true; rebuild(); AU.sfx('win'); X.toast('Volume aplicado no 3D!'); after && after(); } });
}
// adesivo: o ponto tocado no 3D vira a posição na foto daquele lado
function stickAt(H) {
  const b = H.b, lp = b.worldToLocal(H.h.point.clone()), D = b.userData.dims, n = H.h.face.normal, P = ADJ.p; P.stickers = P.stickers || [];
  const ux = lp.x / D.L + .5, vy = lp.y / D.H, uz = lp.z / D.W + .5; let k, u, v = 1 - vy;
  if (n.y > .7 && ADJ.imgs.topo) { k = 'topo'; u = uz; v = 1 - ux; }
  else if (Math.abs(n.x) > .65 && ADJ.imgs[n.x > 0 ? 'frente' : 'tras']) { k = n.x > 0 ? 'frente' : 'tras'; u = n.x > 0 ? 1 - uz : uz; }
  else if (ADJ.stkBoth) { k = 'lados'; u = ux; }
  else { k = lp.z >= 0 ? 'lado_dir' : 'lado_esq'; u = k === 'lado_esq' ? 1 - ux : ux; }
  const cl = x => Math.max(0, Math.min(1, x));
  if (ADJ.stkSel != null && P.stickers[ADJ.stkSel]) Object.assign(P.stickers[ADJ.stkSel], { k, u: +cl(u).toFixed(4), v: +cl(v).toFixed(4) });
  else { if (P.stickers.length >= 24) { X.toast('Até 24 adesivos por carrinho.'); return; } P.stickers.push({ id: ADJ.stkArm, k, u: +cl(u).toFixed(4), v: +cl(v).toFixed(4), s: k === 'frente' || k === 'tras' ? .3 : .2, r: 0, f: false, o: 1 }); ADJ.stkSel = P.stickers.length - 1; ADJ.stkArm = null; }
  AU.sfx('place'); ADJ.dirty = true; rebuild(); renderTab();
}
// criar do zero: o desenho vira a "foto" de lado (com frente, traseira, vidros e rodas) e passa pelo escaneamento
function makeCar(design, redo) {
  openCreator({ X, AU, design, onDone: (r, D) => {
    if (SCAN.on) return; drawer(false); sheet(null);
    const keep = redo && ADJ.car ? ADJ.car : null, id = keep ? keep.id : 'c' + Date.now().toString(36), png = c => c.toDataURL('image/png');
    const imgs = { lado_dir: png(r.side), frente: png(r.ends.frente), tras: png(r.ends.tras), m_frente: png(r.ends.m_frente), m_tras: png(r.ends.m_tras), topo: png(r.ends.topo), m_topo: png(r.ends.m_topo), m2_lado_dir: png(r.m2side), m2_frente: png(r.ends.m2_frente), m2_tras: png(r.ends.m2_tras) }; if (r.mask) imgs.m_lado_dir = png(r.mask);
    ADJ.car = { id, name: keep ? keep.name : '', imgs, full: { lado_dir: imgs.lado_dir }, orig: { lado_dir: imgs.lado_dir }, params: {}, design: D };
    const old = keep ? ADJ.p : null;
    ADJ.isPhoto = true; ADJ.isNew = !keep; ADJ.dirty = true; ADJ.strokes = []; ADJ.selPart = null; ADJ.holeTool = null;
    ADJ.p = Object.assign(freshParams(), old ? { parts: old.parts, stickers: old.stickers, engine: old.engine, turbo: old.turbo, wstyle: old.wstyle, intStyle: old.intStyle, interior: old.interior, intAcc: old.intAcc, xmas: old.xmas } : {},
      { deep: r.deep, extr: r.extr, wmarks: r.wmarks, axles: null, glassGeo: false, glassSee: true, glass: old && old.glass || 'fume', cabin: r.cabin, polish: .7, boxy: .85, made: true });
    ADJ.imgs = {};
    beginScan(r.side, { frente: r.ends.frente, tras: r.ends.tras, m_frente: r.ends.m_frente, m_tras: r.ends.m_tras, topo: r.ends.topo, m_topo: r.ends.m_topo, m2_lado_dir: r.m2side, m2_frente: r.ends.m2_frente, m2_tras: r.ends.m2_tras, ...(r.mask ? { m_lado_dir: r.mask } : {}) });
    $('gName').textContent = 'Criando seu carrinho…';
  } });
}
GA.makeCar = makeCar;
// tapar/abrir: o ponto tocado no 3D vira um círculo pintado na foto daquele lado
async function holeAt(H) {
  const b = H.b, lp = b.worldToLocal(H.h.point.clone()), D = b.userData.dims, n = H.h.face.normal;
  const ux = lp.x / D.L + .5, vy = lp.y / D.H, uz = lp.z / D.W + .5; let k = lp.z >= 0 ? 'lado_dir' : (ADJ.imgs.lado_esq ? 'lado_esq' : 'lado_dir'), u = k === 'lado_esq' ? 1 - ux : ux, v = vy;
  if (Math.abs(n.x) > .6 && ADJ.imgs[n.x > 0 ? 'frente' : 'tras']) { k = n.x > 0 ? 'frente' : 'tras'; u = n.x > 0 ? 1 - uz : uz; }
  const base = ADJ.imgs[k]; if (!base) return; const w = base.width, h = base.height, L = await maskLayers(k, w, h), r = Math.max(4, w * .045);
  const dot = (c, erase) => { const g = c.getContext('2d'); g.save(); if (erase) g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#fff'; g.beginPath(); g.arc(u * w, (1 - v) * h, r, 0, 7); g.fill(); g.restore(); };
  if (ADJ.holeTool === 'tapar') { dot(L.op, true); dot(L.gl, true); } else dot(L.op, false);
  await saveMask(k, L); ADJ.dirty = true; AU.sfx('place'); rebuild();
}

/* ---------- alinhar a foto direto no 3D ---------- */
const AL_IDX = { lado_dir: 0, lado_esq: 1, topo: 2, baixo: 3, frente: 4, tras: 5 };
// eixos da foto no mundo: para onde anda o "u" e o "v" de cada foto (e o tamanho do carrinho nessa direção)
const AL_AX = { lado_dir: [[1, 0, 0, 'L'], [0, 1, 0, 'H']], lado_esq: [[-1, 0, 0, 'L'], [0, 1, 0, 'H']], topo: [[0, 0, 1, 'W'], [1, 0, 0, 'L']], baixo: [[0, 0, -1, 'W'], [1, 0, 0, 'L']], frente: [[0, 0, -1, 'W'], [0, 1, 0, 'H']], tras: [[0, 0, 1, 'W'], [0, 1, 0, 'H']] };
function liveAlign() {
  ADJ.dirty = true; const m = ADJ.model; if (!m || !m.userData.inner.userData.U) return; const U = m.userData.inner.userData.U, P = ADJ.p.align || {};
  const put = (i, k, neg) => { const a = P[k] || {}; U.uAl.value[i].set((a.ox || 0) * (neg ? -1 : 1), a.oy || 0, a.sx || 1, a.sy || 1); U.uAm.value[i].set((a.r || 0) * (neg ? -1 : 1), a.f ? 1 : 0); };
  put(0, 'lado_dir'); if (ADJ.imgs.lado_esq) put(1, 'lado_esq'); else put(1, 'lado_dir', true); put(2, 'topo'); put(3, 'baixo'); put(4, 'frente'); put(5, 'tras');
}
function alignDrag(dx, dy) {
  const m = ADJ.model; if (!m) return; const k = ADJ.alView || 'lado_dir', D = m.userData.inner.userData.body.userData.dims, ax = AL_AX[k], A = (ADJ.p.align = ADJ.p.align || {})[k] = ADJ.p.align[k] || {};
  const w = V.host.clientWidth, h = V.host.clientHeight, o = new THREE.Vector3(0, 1.5, 0).applyMatrix4(m.matrixWorld).project(V.cam);
  const scr = v => { const q = new THREE.Vector3(v[0], v[1], v[2]).transformDirection(m.matrixWorld).add(new THREE.Vector3(0, 1.5, 0).applyMatrix4(m.matrixWorld)).project(V.cam); return [(q.x - o.x) * w / 2, -(q.y - o.y) * h / 2]; };
  ['ox', 'oy'].forEach((key, j) => { const s2 = scr(ax[j]), len2 = s2[0] * s2[0] + s2[1] * s2[1]; if (len2 < 1e-3) return; const dw = (dx * s2[0] + dy * s2[1]) / len2; A[key] = clamp((A[key] || 0) + dw / D[ax[j][3]], -.6, .6); });
  liveAlign();
}
function alignScale(f) { const k = ADJ.alView || 'lado_dir', A = (ADJ.p.align = ADJ.p.align || {})[k] = ADJ.p.align[k] || {}; A.sx = clamp((A.sx || 1) * f, .3, 2.5); A.sy = clamp((A.sy || 1) * f, .3, 2.5); liveAlign(); }

/* ---------- biblioteca 3D ---------- */
async function drawLib() {
  const el = $('libL'); if (!el) return; const L = await LIB.listModels();
  const act = r => { const k = r.kind || 'carro'; return k === 'carro' ? `<button class="gbtn p" data-use="${r.id}" style="min-height:32px;font-size:13px">Usar</button>` : `<button class="gbtn p" data-put="${r.id}" data-k="${k}" style="min-height:32px;font-size:13px" ${ADJ.isPhoto ? '' : 'disabled'}>${k === 'roda' ? 'Pôr rodas' : 'Acrescentar'}</button>`; };
  el.innerHTML = L.length ? L.map(r => `<div class="gcar" style="cursor:default"><img src="${r.thumb || ''}" alt=""><b>${X.esc(r.name)}</b><small>${LIB.KINDS[r.kind || 'carro']}${ADJ.p.libWheel === r.id ? ' · no carrinho' : ''}</small><div class="grow" style="margin-top:4px;gap:4px">${act(r)}<button class="gbtn" data-turn="${r.id}" style="min-height:32px;font-size:13px" aria-label="Girar">↻</button><button class="gbtn" data-rm="${r.id}" style="min-height:32px;font-size:13px" aria-label="Apagar">🗑</button></div></div>`).join('') : '<p class="gp">Nenhum modelo ainda.</p>';
  el.querySelectorAll('[data-use]').forEach(b => b.onclick = () => useModel(b.dataset.use));
  el.querySelectorAll('[data-put]').forEach(b => b.onclick = async () => {
    const id = b.dataset.put, rec = await LIB.getModel(id); await LIB.ensure(id); ADJ.dirty = true; AU.sfx('place');
    if (b.dataset.k === 'roda') { ADJ.p.libWheel = ADJ.p.libWheel === id ? null : id; X.toast(ADJ.p.libWheel ? 'Rodas trocadas!' : 'Voltei para as rodas do jogo.'); }
    else { ADJ.p.parts = ADJ.p.parts || []; ADJ.p.parts.push(Object.assign(partDefaults(b.dataset.k === 'motor' ? 'motor' : 'bola'), { k: 'lib', id, name: rec.name })); ADJ.selPart = ADJ.p.parts.length - 1; X.toast('Acrescentado! Mexa em Peças.'); }
    rebuild(); drawLib(); });
  el.querySelectorAll('[data-turn]').forEach(b => b.onclick = async () => { const rec = await LIB.turn(b.dataset.turn); AU.sfx('tap'); drawLib(); if (rec && rec.kind && rec.kind !== 'carro') rebuild(); X.toast('Girado.'); });
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Tirar este modelo da biblioteca?')) return; await LIB.deleteModel(b.dataset.rm); LIB.forget(b.dataset.rm); if (ADJ.p.libWheel === b.dataset.rm) ADJ.p.libWheel = null; ADJ.p.parts = (ADJ.p.parts || []).filter(x => x.id !== b.dataset.rm); rebuild(); drawLib(); });
}
// cria um carrinho a partir de um modelo da biblioteca (rodas, motor e turbo continuam ajustáveis)
async function useModel(mid, keepParams) {
  const rec = await LIB.getModel(mid); if (!rec) return;
  const car = { id: 'c' + Date.now().toString(36), name: rec.name, model: mid, thumb: rec.thumb, imgs: {}, params: freshParams(keepParams ? { engine: ADJ.p.engine, turbo: ADJ.p.turbo, wstyle: ADJ.p.wstyle } : {}) };
  try { await CP.saveCar(car); } catch (e) { X.toast('Não consegui salvar.'); return; }
  await X.reloadCars(); X.CFG.car = car.id; X.save(); X.syncMenu(); await selectCar(car.id); refreshWall(); AU.sfx('win'); X.toast(`${rec.name} na plataforma!`);
}
// depois do escaneamento: tipo de carroceria reconhecido + parecidos da biblioteca
async function showMatch() {
  const cut = ADJ.imgs.lado_dir; if (!cut) return false; let R; try { R = await LIB.recognize(cut); } catch (e) { return false; }
  const T = LIB.TYPES[R.type], best = R.hits.filter(h => h.score > .55).slice(0, 3), s = $('gSheet');
  s.innerHTML = `<div class="gsh"><b>Reconhecido: ${T[0]}</b><button class="gx" data-x>×</button></div>
    ${T[1] ? `<p class="gp">A silhueta parece de um ${T[0].toLowerCase()}. Quer aplicar a forma pronta desse tipo?</p><div class="grow"><button class="gbtn p" id="mtType">Aplicar forma de ${T[0]}</button></div>` : '<p class="gp">Silhueta alta e comprida: tipo van ou ônibus.</p>'}
    ${best.length ? `<div class="glbl">Parecidos na sua biblioteca 3D</div><div class="gcars">${best.map(h => `<div class="gcar"><img src="${h.rec.thumb || ''}" alt=""><b>${X.esc(h.rec.name)}</b><small>${Math.round(h.score * 100)}% parecido</small><button class="gbtn p" data-um="${h.rec.id}" style="min-height:32px;font-size:13px;margin-top:4px;width:100%">Usar este 3D</button></div>`).join('')}</div>` : R.hits.length ? '<p class="gp">Nenhum modelo da sua biblioteca ficou parecido.</p>' : '<p class="gp">Dica: importe modelos .glb/.obj em Ajuste Fino › Prontos para o jogo comparar com eles.</p>'}
    <div class="grow" style="margin-top:8px"><button class="gbtn" id="mtKeep">Continuar com o meu 3D ›</button></div>`;
  const go = () => { s.classList.remove('on'); ADJ.wiz = 1; drawer(true, 'fotos'); };
  s.querySelector('[data-x]').onclick = go; $('mtKeep').onclick = go;
  $('mtType') && ($('mtType').onclick = () => { const map = { form: { sw: .9, sh: .82, smooth: 5, wstyle: 'larga', engine: 'rotativo' }, esp: { sw: 1.06, sh: .9, smooth: 4, shine: .7 }, mus: { sw: 1.12, sh: 1.02, smooth: 3, wstyle: 'larga', engine: 'v8' }, pic: { sw: 1.05, sh: 1.15, smooth: 2, wstyle: 'grande' } }[T[1]]; Object.assign(ADJ.p, map); ADJ.dirty = true; rebuild(); AU.sfx('ui'); go(); });
  s.querySelectorAll('[data-um]').forEach(b => b.onclick = async () => { s.classList.remove('on'); await useModel(b.dataset.um, true); });
  s.classList.add('on'); return true;
}

/* =================== ✨ Lapidar automático =================== */
// rodas na foto de lado: manchas escuras e redondas na parte de baixo do carrinho
function autoWheels(img) {
  // procura círculos escuros (pneus) que encostam no chão: funciona mesmo quando o pneu encosta no chassi preto
  const K = Math.min(1, 220 / img.width), w = Math.max(8, Math.round(img.width * K)), h = Math.max(8, Math.round(img.height * K)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
  const A = new Uint8Array(w * h), Lm = new Float32Array(w * h), vals = []; let y0 = h, y1 = 0;
  for (let i = 0; i < w * h; i++) { A[i] = d[i * 4 + 3] > 140 ? 1 : 0; Lm[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; if (A[i]) { const y = (i / w) | 0; y0 = Math.min(y0, y); y1 = Math.max(y1, y); if ((i & 3) === 0) vals.push(Lm[i]); } }
  if (!vals.length) return []; vals.sort((a, b) => a - b); const lim = vals[Math.floor(vals.length * .75)] * .45, Hc = y1 - y0 + 1, D = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) D[i] = A[i] && Lm[i] < lim ? 1 : 0;
  const br = new Int32Array(w).fill(-1); let xa = w, xb = 0; for (let x = 0; x < w; x++) { for (let y = h - 1; y >= 0; y--) if (A[y * w + x]) { br[x] = y; break; } if (br[x] >= 0) { xa = Math.min(xa, x); xb = Math.max(xb, x); } }
  const NA = 40, cs = [], sn = []; for (let k = 0; k < NA; k++) { cs.push(Math.cos(k / NA * Math.PI * 2)); sn.push(Math.sin(k / NA * Math.PI * 2)); }
  const res = [];
  for (let r = .18 * Hc; r < .42 * Hc; r += Math.max(1, Hc * .02)) for (let cx = Math.round(xa + r * .6); cx < xb - r * .6; cx += 2) {
    if (br[cx] < 0) continue; const cy = br[cx] - r; if (cy < y0 + Hc * .4) continue; let sc = 0, n = 0;
    for (const k of [.72, .86, .98]) for (let a = 0; a < NA; a++) { const px = Math.round(cx + cs[a] * r * k), py = Math.round(cy + sn[a] * r * k); n++; if (px >= 0 && px < w && py >= 0 && py < h) sc += D[py * w + px]; }
    res.push({ s: sc / n, cx, cy, r });
  }
  res.sort((a, b) => b.s - a.s); const out = [];
  for (const o of res) { if (o.s < .55) break; if (out.every(q => Math.abs(q.cx - o.cx) > .25 * (xb - xa))) { if (out.length >= 2 && o.s < Math.max(.9, out[0].s - .05)) continue; out.push(o); } if (out.length >= 4) break; }
  if (out.length < 2) return [];
  return out.sort((a, b) => b.cx - a.cx).map(o => ({ u: +(o.cx / w).toFixed(4), v: +(1 - o.cy / h).toFixed(4), r: +(o.r / w).toFixed(4) }));
}
// silhueta do 3D vista de um lado, comparada com o recorte da foto daquele lado
let SR = null;
const VIEWCAM = { lado_dir: [[0, 0, 1], [0, 1, 0]], topo: [[0, 1, 0], [1, 0, 0]], frente: [[1, 0, 0], [0, 1, 0]], tras: [[-1, 0, 0], [0, 1, 0]] };
function maskOf(cnv, S) { const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(cnv, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data, m = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) m[i] = d[i * 4 + 3] > 120 ? 1 : 0; return m; }
function silScore(model, views) {
  const S = 96; if (!SR) { SR = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true }); SR.setSize(S, S); }
  const sc = new THREE.Scene(); sc.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }); const o = model.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); sc.add(o); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()); let tot = 0, n = 0; const det = {};
  for (const k of views) {
    const [dir, up] = VIEWCAM[k], D = new THREE.Vector3(...dir), U = new THREE.Vector3(...up), Rt = new THREE.Vector3().crossVectors(U, D);
    const ext = v => Math.abs(v.x) * sz.x + Math.abs(v.y) * sz.y + Math.abs(v.z) * sz.z, ew = ext(Rt) / 2, eh = ext(U) / 2;
    const cam = new THREE.OrthographicCamera(-ew, ew, eh, -eh, .1, 500); cam.up.copy(U); cam.position.copy(c).addScaledVector(D, 100); cam.lookAt(c);
    SR.setClearColor(0, 0); SR.render(sc, cam); const a = maskOf(SR.domElement, S), p = maskOf(ADJ.imgs[k], S); let I = 0, Un = 0; for (let i = 0; i < S * S; i++) { I += a[i] & p[i]; Un += a[i] | p[i]; }
    const img = ADJ.imgs[k], arM = eh / ew, arP = img.height / img.width, sc2 = (Un ? I / Un : 0) - Math.abs(Math.log(arM / arP)) * .6; det[k] = sc2; tot += sc2 * (k === 'lado_dir' ? 1.2 : 1); n++;
  }
  return { s: n ? tot / n : 0, det };
}
async function autoPolish() {
  if (!ADJ.isPhoto || SCAN.on || ADJ.polishing) { if (!ADJ.isPhoto) X.toast('O lapidar automático é para carrinhos escaneados.'); return; }
  ADJ._prevP = JSON.parse(JSON.stringify(ADJ.p));
  ADJ.polishing = true; drawer(false); V.hold = 99;
  const P = ADJ.p, side = ADJ.imgs.lado_dir, top = ADJ.imgs.topo, fr = ADJ.imgs.frente, bk = ADJ.imgs.tras, notes = [], card = $('gScan');
  const steps = ['Comparando as fotos', 'Corrigindo altura e largura', 'Encaixando as rodas', 'Achando os vidros', 'Relevo e contorno de todos os ângulos', 'Ajuste fino pela silhueta'];
  card.innerHTML = `<div class="gsc-h"><div class="gspin"></div><div><b>✨ Lapidando o carrinho</b><small id="scSub">a IA compara o 3D com as suas fotos</small></div></div>${steps.map((t, i) => `<div class="gst" id="st${i}"><i>${i + 1}</i><span>${t}</span><em id="sp${i}"></em></div>`).join('')}<div class="gbar"><b id="scBar"></b></div>`; card.classList.add('on');
  const mark = (i, txt) => { for (let k = 0; k < steps.length; k++) { const e = $('st' + k); if (e) e.className = 'gst' + (k < i ? ' ok' : k === i ? ' cur' : ''); } if (txt != null && $('sp' + (i - 1))) $('sp' + (i - 1)).textContent = txt; $('scBar').style.width = i / steps.length * 100 + '%'; };
  const wait = ms => new Promise(r => setTimeout(r, ms)), before = { sh: P.sh, sw: P.sw };
  try {
    mark(0); await wait(250);
    // 1) proporções: a foto de frente diz a altura em relação à largura (corrige foto de lado tirada meio de cima)
    mark(1, '✓');
    if (P.hull) notes.push('forma do vídeo 360° mantida (já veio de todos os ângulos)');
    else if ((fr || bk) && ADJ.model) { const f = fr || bk, D = ADJ.model.userData.dims, arF = f.height / f.width;
      if (top) { const Ht = D.W * arF, k = Math.max(.55, Math.min(1.25, Ht / D.H)), sh = +((P.sh || 1) * k).toFixed(3); if (Math.abs(k - 1) > .04) { notes.push(`altura ${k < 1 ? '−' : '+'}${Math.round(Math.abs(k - 1) * 100)}%${k < .88 ? ' (a foto de lado estava um pouco de cima)' : ''}`); P.sh = sh; } }
      else { const Wt = D.H / arF, k = Math.max(.6, Math.min(1.6, Wt / D.W)); if (Math.abs(k - 1) > .04) { notes.push(`largura pela foto de frente ${k < 1 ? '−' : '+'}${Math.round(Math.abs(k - 1) * 100)}%`); P.sw = +((P.sw || 1) * k).toFixed(3); } } }
    rebuild(); await wait(300);
    // 2) rodas da foto: posição e tamanho
    mark(2, '✓'); const wm = autoWheels(side); if (wm.length >= 2) { P.wmarks = wm; P.axles = null; rebuild(); if (ADJ.model) P.axles = ADJ.model.userData.inner.userData.axles.map(a => ({ u: +a.u.toFixed(3), drive: a.drive, steer: a.steer })); notes.push(`${wm.length} rodas encaixadas no lugar da foto`); } await wait(250);
    // 3) vidros
    mark(3, '✓'); if (!ADJ.car.imgs.m_lado_dir) { const gm = autoGlass(side); if (gm.n) { const gx = gm.c.getContext('2d'); gx.clearRect(0, Math.round(gm.c.height * .5), gm.c.width, gm.c.height); await saveMask('lado_dir', { gl: gm.c }); notes.push('vidros achados (só na parte de cima)'); } } await wait(200);
    // 4) lataria lisa
    mark(4, '✓'); const nv = ['topo', 'baixo', 'frente', 'tras'].filter(k => ADJ.imgs[k]).length; P.relief = 0; P.boxy = Math.max(P.boxy ?? 0, .85); P.sym = true; P.polish = .6; P.glassGeo = true; notes.push(`forma de carro com linhas retas, simétrica e lisa (${nv + 1} ângulos)`); rebuild(); await wait(250);
    // 5) busca a largura e a altura que deixam todas as silhuetas mais parecidas com as fotos
    mark(5, '✓'); const views = ['lado_dir', 'topo', 'frente', 'tras'].filter(k => ADJ.imgs[k]); let best = { s: -9 }, b0 = { sh: P.sh, sw: P.sw }; const span = P.hull ? [.97, 1, 1.03] : [.92, 1, 1.08];
    const tryP = async (sh, sw) => { P.sh = sh; P.sw = sw; rebuild(); const r = ADJ.model ? silScore(ADJ.model, views) : { s: -9 }; if (r.s > best.s) best = { s: r.s, sh, sw, det: r.det }; await wait(30); };
    for (const a of span) for (const b of span) await tryP(+(b0.sh * a).toFixed(3), +(b0.sw * b).toFixed(3));
    const c0 = { sh: best.sh, sw: best.sw }; for (const [a, b] of [[.97, 1], [1.03, 1], [1, .97], [1, 1.03]]) await tryP(+(c0.sh * a).toFixed(3), +(c0.sw * b).toFixed(3));
    P.sh = best.sh; P.sw = best.sw; rebuild();
    if (Math.abs(P.sw / (before.sw || 1) - 1) > .02) notes.push(`largura ${P.sw > (before.sw || 1) ? '+' : '−'}${Math.round(Math.abs(P.sw / (before.sw || 1) - 1) * 100)}%`);
    notes.push(`parecido com as fotos: ${Math.round(Math.max(0, best.s) * 100)}%`);
    if (!top || !fr) notes.push(`fica melhor com a foto ${!top && !fr ? 'de cima e de frente' : !top ? 'de cima' : 'de frente'}`);
    mark(6, '✓'); ADJ.dirty = true; AU.sfx('win');
    card.innerHTML = `<div class="gsc-h"><div style="font-size:30px">✨</div><div><b>Lapidado!</b><small>o que mudou</small></div><button class="gskip" id="lapOk">ok</button></div><div class="gp" style="margin:4px 0 0">${notes.map(n => '• ' + X.esc(n)).join('<br>')}</div><div class="grow" style="margin-top:8px"><button class="gbtn" id="lapUndo">↩ Desfazer</button></div>`;
    $('lapOk').onclick = () => { card.classList.remove('on'); drawer(true); };
    $('lapUndo').onclick = () => { Object.assign(P, ADJ._prevP); rebuild(); card.classList.remove('on'); drawer(true); X.toast('Voltei como estava.'); };
  } catch (e) { console.warn(e); card.classList.remove('on'); X.toast('Não consegui lapidar agora.'); }
  ADJ.polishing = false; V.hold = 10;
}


/* =================== 📸 depois do lado: frente e traseira, com o mesmo contorno =================== */
// igual à foto de lado: a IA recorta, o jogo traça o contorno e aplica no 3D. A frente dá o desenho da ponta; a traseira fecha o ângulo.
async function guideShots() {
  for (const k of ['frente', 'tras']) { if (ADJ.imgs[k]) continue; const ok = await guideShot(k); if (ok === 'stop') break; }
  $('gScan').classList.remove('on'); V.hold = 4; V.yaw = 1.2; V.pit = .42;
}
function guideShot(k) {
  return new Promise(res => {
    const card = $('gScan'), F = k === 'frente', title = F ? 'Agora a FRENTE' : 'Agora a TRASEIRA', tip = F ? 'Fotografe o carrinho de frente, com o celular na altura dele. O jogo contorna a frente para pegar o desenho da ponta (para-choque, capô, teto).' : 'Agora de trás, do mesmo jeito. A traseira fecha o ângulo do 3D.';
    V.yaw = F ? .45 : Math.PI - .45; V.pit = .18; V.dist = portrait() ? 26 : 21; V.hold = 99; card.classList.add('on');
    card.innerHTML = `<div class="gsc-h"><div style="font-size:30px">📸</div><div><b>${title}</b><small>${F ? 'passo 2 de 3' : 'passo 3 de 3'}</small></div><button class="gskip" id="gsSkip">pular ›</button></div><p class="gp" style="margin:2px 0 8px">${tip}</p>
      <div class="gsrc"><button id="gsCam"><span>📷</span>Câmera</button><label><span>🖼️</span>Galeria<input type="file" accept="image/*" id="gsGal"></label><button id="gsEnd"><span>✅</span>Terminar</button></div><input type="file" accept="image/*" capture="environment" id="gsCamF" style="display:none">`;
    const done = r => { res(r); };
    $('gsSkip').onclick = () => { AU.sfx('tap'); done('skip'); };
    $('gsEnd').onclick = () => { AU.sfx('tap'); done('stop'); };
    const take = async img => {
      card.innerHTML = `<div class="gsc-h"><div class="gspin"></div><div><b>${F ? 'Frente' : 'Traseira'}: recortando</b><small>a IA está separando o carrinho do fundo…</small></div></div>`;
      let r = null; try { r = await cutoutSmart(img); } catch (e) { console.warn(e); }
      const car = ADJ.car; car.full = car.full || {}; car.orig = car.orig || {};
      const src = r ? r.src : img; car.orig[k] = src.toDataURL('image/jpeg', .9); car.full[k] = (r ? r.full : src).toDataURL('image/png'); car.imgs[k] = (r ? r.canvas : src).toDataURL('image/png');
      const apply = async cut => { await traceContour(cut, F); ADJ.imgs[k] = cut; ADJ.dirty = true; rebuild(); AU.sfx('place'); X.toast(F ? 'Frente aplicada no 3D!' : 'Traseira aplicada: ângulo fechado!', 1800); await new Promise(z => setTimeout(z, 900)); done('ok'); };
      if (!r || r.conf < .45) { card.classList.remove('on'); openPhotoEd(k, { fix: true, onDone: cut => { card.classList.add('on'); apply(cut); } }); return; }
      apply(r.canvas);
    };
    const onFile = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; try { take(await CP.loadFile(f)); } catch (er) { X.toast('Não consegui abrir essa foto.'); } };
    $('gsGal').onchange = onFile; $('gsCamF').onchange = onFile;
    $('gsCam').onclick = () => { AU.sfx('tap'); openCam({ k, onShot: c => take(c), onFail: () => $('gsCamF') && $('gsCamF').click() }); };
  });
}
// o contorno sendo traçado na foto (como no escaneamento de lado), depois vira forma no 3D
function traceContour(cut, front) {
  return new Promise(res => {
    const card = $('gScan'), w = cut.width, h = cut.height, sc = Math.min(260 / w, 150 / h), cw = Math.round(w * sc), ch = Math.round(h * sc);
    card.innerHTML = `<div class="gsc-h"><div class="gspin"></div><div><b>Contornando a ${front ? 'frente' : 'traseira'}</b><small id="tcS">pegando os detalhes do contorno…</small></div></div><canvas id="tcC" width="${cw}" height="${ch}" style="display:block;margin:6px auto 0;max-width:100%;border-radius:10px;background:rgba(255,255,255,.05)"></canvas>
      <div class="gst ok"><i>1</i><span>Recorte com a IA</span><em>✓</em></div><div class="gst cur" id="tc2"><i>2</i><span>Contorno de ${front ? 'frente' : 'trás'}</span><em id="tcP"></em></div><div class="gst" id="tc3"><i>3</i><span>${front ? 'Desenho da ponta no 3D' : 'Fechando o ângulo do 3D'}</span><em></em></div>`;
    const cv = $('tcC'), g = cv.getContext('2d'); const sm = document.createElement('canvas'); sm.width = cw; sm.height = ch; const sg = sm.getContext('2d', { willReadFrequently: true }); sg.drawImage(cut, 0, 0, cw, ch); const d = sg.getImageData(0, 0, cw, ch).data;
    const edge = []; let mx = 0, my = 0, n = 0; for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) { const a = d[(y * cw + x) * 4 + 3] > 120; if (!a) continue; mx += x; my += y; n++; if (d[(y * cw + x - 1) * 4 + 3] <= 120 || d[(y * cw + x + 1) * 4 + 3] <= 120 || d[((y - 1) * cw + x) * 4 + 3] <= 120 || d[((y + 1) * cw + x) * 4 + 3] <= 120) edge.push([x, y]); }
    mx /= n || 1; my /= n || 1; edge.sort((p, q) => Math.atan2(p[1] - my, p[0] - mx) - Math.atan2(q[1] - my, q[0] - mx));
    const t0 = performance.now(), D = 1500; AU.sfx('draw');
    const f = () => { const k = Math.min(1, (performance.now() - t0) / D); g.clearRect(0, 0, cw, ch); g.globalAlpha = .35 + .65 * k; g.drawImage(sm, 0, 0); g.globalAlpha = 1;
      const m = Math.floor(edge.length * k); g.fillStyle = '#5fe3ff'; g.shadowColor = '#5fe3ff'; g.shadowBlur = 6; for (let i = 0; i < m; i++) g.fillRect(edge[i][0] - .8, edge[i][1] - .8, 1.8, 1.8); g.shadowBlur = 0;
      if (m) { const p = edge[m - 1]; g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0], p[1], 3.5, 0, 7); g.fill(); }
      // linhas de leitura: largura em cada altura (o que vira a seção do 3D)
      if (k > .5) { g.strokeStyle = 'rgba(246,199,59,.6)'; g.lineWidth = 1; const rows = 9; for (let r = 1; r < rows; r++) { const y = Math.round(ch * r / rows); let a = -1, b = -1; for (let x = 0; x < cw; x++) if (d[(y * cw + x) * 4 + 3] > 120) { if (a < 0) a = x; b = x; } if (a >= 0 && (r / rows) < (k - .5) * 2 + .05) { g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); } } }
      $('tcP') && ($('tcP').textContent = Math.round(k * 100) + '%');
      if (k < 1) requestAnimationFrame(f); else { $('tc2') && ($('tc2').className = 'gst ok'); $('tc3') && ($('tc3').className = 'gst cur'); $('tcS') && ($('tcS').textContent = 'aplicando no 3D…'); setTimeout(res, 350); } };
    f();
  });
}

/* =================== ✨ Completar com IA: frente, trás, cima e baixo a partir da foto de lado =================== */
const ld = src => new Promise(r => { if (!src) return r(null); const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); r(c); }; im.onerror = () => r(null); im.src = src; });
function trimAlpha(cv) { const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return cv; const p = 4, c = document.createElement('canvas'); c.width = x1 - x0 + 1 + p * 2; c.height = y1 - y0 + 1 + p * 2; c.getContext('2d').drawImage(cv, x0 - p, y0 - p, c.width, c.height, 0, 0, c.width, c.height); return c; }
// põe uma vista (foto ou imagem da IA) no carrinho, igual a uma foto tirada
async function applyView(k, img, opt = {}) {
  let r = null; if (opt.src !== 'claude') { try { r = await cutoutSmart(img); } catch (e) { console.warn(e); } }
  const car = ADJ.car; car.full = car.full || {}; car.orig = car.orig || {}; car.ai = car.ai || {};
  const cut = r ? r.canvas : trimAlpha(img), src = r ? r.src : img;
  car.orig[k] = src.toDataURL('image/jpeg', .9); car.full[k] = (r ? r.full : src).toDataURL('image/png'); car.imgs[k] = cut.toDataURL('image/png'); car.ai[k] = opt.src || 'foto';
  if (opt.trace !== false && (k === 'frente' || k === 'tras')) await traceContour(cut, k === 'frente');
  ADJ.imgs[k] = cut; ADJ.dirty = true; rebuild(); AU.sfx('place');
}
async function sideRef() { return (await ld((ADJ.car.orig || {}).lado_dir)) || ADJ.imgs.lado_dir; }
// cartão: pergunta se quer completar; mostra o que funciona aqui (APK offline = funções online limitadas)
function aiFill(force) {
  return new Promise(async res => {
    if (!ADJ.isPhoto || !ADJ.imgs.lado_dir) return res();
    const need = AI.AI_VIEWS.filter(k => force || !ADJ.imgs[k]); if (!need.length) return res();
    const card = $('gScan'); V.yaw = 1.2; V.pit = .42; V.hold = 99; card.classList.add('on');
    const end = () => { card.classList.remove('on'); V.hold = 4; res(); };
    const env = await AI.aiEnv(); let id = null;
    const head = (ic, t, sub) => `<div class="gsc-h"><div style="font-size:30px">${ic}</div><div><b>${t}</b><small>${sub}</small></div><button class="gskip" id="afSkip">pular ›</button></div>`;
    const note = env.apk && !env.on ? `<p class="gp aif-w">📴 <b>Você está sem internet.</b> No APK offline as funções online ficam limitadas: <b>Completar com IA</b> e <b>Batalha online</b> não funcionam. O resto do jogo (escanear, lapidar, corrida, batalha com robôs, loja e oficina) funciona normal. Tire as fotos você mesmo ou volte com internet.</p>`
      : !env.on ? `<p class="gp aif-w">📴 <b>Sem internet agora.</b> Completar com IA precisa de internet. Tire as fotos você mesmo.</p>`
      : env.claude ? `<p class="gp">🤖 <b>Claude</b> identifica o carrinho e desenha as vistas que faltam. <small style="opacity:.7">Fotos geradas mais realistas (Gemini) só no APK, com a sua chave.</small></p>`
      : env.gemini ? `<p class="gp">🟦 <b>Gemini</b> pronto: ele pesquisa o carrinho na internet e gera frente, trás, cima e baixo iguais ao seu. <small style="opacity:.7">usa a cota da sua chave</small></p>`
      : env.canGemini ? `<p class="gp">🔑 Para completar com IA, cole a sua <b>chave do Gemini</b> (grátis em aistudio.google.com › Get API key). Fica guardada só neste celular.</p><div class="grow"><input class="txt" id="afKey" placeholder="Cole a chave aqui (AIza…)" autocomplete="off" style="flex:1;min-width:0"><button class="gbtn p" id="afKeyOk">Salvar</button></div><small class="gp" id="afKeyS"></small>`
      : `<p class="gp aif-w">A IA não está disponível aqui.</p>`;
    const can = env.on && (env.claude || env.gemini);
    const menu = () => { card.innerHTML = head('✨', 'Completar o carrinho com IA?', 'cria as vistas que faltam a partir da foto de lado') + note +
      `<div class="grow" style="flex-wrap:wrap;gap:6px;margin-top:6px">${can ? `<button class="gbtn p" id="afAll" style="flex:1">⚡ Tudo de uma vez</button><button class="gbtn" id="afStep" style="flex:1">👣 Passo a passo</button>` : ''}<button class="gbtn" id="afMe" style="flex:1">📸 Eu tiro as fotos</button></div>`;
      $('afSkip').onclick = $('afMe').onclick = () => { AU.sfx('tap'); end(); };
      if ($('afAll')) $('afAll').onclick = () => { AU.sfx('ui'); runAll(); };
      if ($('afStep')) $('afStep').onclick = () => { AU.sfx('ui'); runStep(0); };
      if ($('afKeyOk')) $('afKeyOk').onclick = async () => { const k = $('afKey').value.trim(); if (k.length < 20) { $('afKeyS').textContent = 'Essa chave parece incompleta.'; return; } $('afKeyS').textContent = 'testando a chave…'; try { const m = await AI.gemSetup(k); AU.sfx('win'); X.toast('Chave do Gemini funcionando ✓', 1600); card.classList.remove('on'); aiFill(force).then(res); } catch (e) { $('afKeyS').textContent = '⚠️ ' + e.message; AU.sfx('beep'); } };
    };
    const busy = (t, sub, steps) => { card.innerHTML = `<div class="gsc-h"><div class="gspin"></div><div><b>${t}</b><small id="afSub">${sub}</small></div></div>${steps || ''}`; };
    const ident = async () => { if (id) return id; busy('Identificando o carrinho…', env.claude ? 'o Claude está olhando a foto de lado' : 'o Gemini está pesquisando na internet'); try { id = await AI.identify(await sideRef()); } catch (e) { console.warn(e); } if (id && id.nome) { X.toast('🔎 ' + id.nome, 2200); ADJ.car.aiName = id.nome; } return id || {}; };
    const fail = (msg, back) => { AU.sfx('beep'); card.innerHTML = head('⚠️', 'A IA não conseguiu', X.esc(msg)) + `<div class="grow" style="gap:6px"><button class="gbtn p" id="afBack" style="flex:1">↻ Tentar de novo</button><button class="gbtn" id="afMe2" style="flex:1">📸 Eu tiro as fotos</button></div>`; $('afSkip').onclick = $('afMe2').onclick = () => { AU.sfx('tap'); end(); }; $('afBack').onclick = () => { AU.sfx('tap'); back(); }; };
    // ⚡ tudo de uma vez → revisão com refazer/lapidar/tirar por vista
    const runAll = async () => {
      const ref = await sideRef(); await ident();
      const st = () => `<div class="aif-st">${need.map(k => `<div class="gst" id="afs_${k}"><i>${AI.VIEW_N[k][0]}</i><span>${AI.VIEW_N[k]}</span><em></em></div>`).join('')}</div>`;
      busy(env.gemini ? 'Gemini gerando as vistas…' : 'Claude desenhando as vistas…', id && id.nome ? '🔎 ' + X.esc(id.nome) : 'mesmo carrinho, outros ângulos', st());
      let out; try { out = await AI.makeAll(need, ref, id, k => { const e = $('afSub'); if (e) e.textContent = k === 'folha' ? 'as 4 vistas numa folha só, para ficarem iguais entre si' : 'agora: ' + AI.VIEW_N[k].toLowerCase(); need.forEach(q => { const el = $('afs_' + q); if (el) el.className = 'gst' + (q === k || k === 'folha' ? ' cur' : ''); }); }); } catch (e) { return fail(e.message, runAll); }
      const ok = need.filter(k => out[k] && out[k].cv); if (!ok.length) return fail((need.map(k => out[k] && out[k].err).find(Boolean)) || 'Nenhuma vista saiu.', runAll);
      for (const k of ok) { const e = $('afSub'); busy('Aplicando no 3D…', AI.VIEW_N[k]); await applyView(k, out[k].cv, { src: out[k].src }); }
      review();
    };
    const review = () => {
      card.innerHTML = head('✅', 'Vistas da IA no carrinho', 'confira; refaça ou lapide o que não ficou bom') + `<div class="aif-g">${AI.AI_VIEWS.map(k => `<div class="aif-c"><div class="aif-i">${ADJ.car.imgs[k] ? `<img src="${ADJ.car.imgs[k]}" alt="">` : '<i>—</i>'}</div><small>${AI.VIEW_N[k]}${ADJ.car.ai && ADJ.car.ai[k] && ADJ.car.ai[k] !== 'foto' ? ' ✨' : ''}</small><div class="aif-b"><button class="gbtn" data-re="${k}" title="Gerar de novo">↻</button><button class="gbtn" data-ed="${k}" title="Lapidar / girar"${ADJ.car.imgs[k] ? '' : ' disabled'}>✎</button><button class="gbtn" data-rm="${k}" title="Tirar"${ADJ.car.imgs[k] ? '' : ' disabled'}>🗑</button></div></div>`).join('')}</div><div class="grow"><button class="gbtn p" id="afDone" style="flex:1">✓ Pronto</button></div>`;
      $('afSkip').onclick = $('afDone').onclick = () => { AU.sfx('ui'); end(); };
      card.querySelectorAll('[data-re]').forEach(b => b.onclick = async () => { const k = b.dataset.re; AU.sfx('tap'); busy('Gerando de novo: ' + AI.VIEW_N[k], id && id.nome ? '🔎 ' + X.esc(id.nome) : ''); try { const v = await AI.makeView(k, await sideRef(), id); await applyView(k, v.cv, { src: v.src }); review(); } catch (e) { fail(e.message, review); } });
      card.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const k = b.dataset.ed; AU.sfx('tap'); card.classList.remove('on'); openPhotoEd(k, { fix: true, onDone: cut => { ADJ.imgs[k] = cut; ADJ.dirty = true; rebuild(); card.classList.add('on'); review(); } }); });
      card.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const k = b.dataset.rm, c = ADJ.car; AU.sfx('tap'); delete ADJ.imgs[k]; [c.imgs, c.full, c.orig, c.ai].forEach(o => o && delete o[k]); ADJ.dirty = true; rebuild(); review(); });
    };
    // 👣 passo a passo: uma vista por vez, você aprova cada uma
    const runStep = async i => {
      if (i >= need.length) return review(); const k = need[i]; await ident();
      V.yaw = k === 'frente' ? .45 : k === 'tras' ? Math.PI - .45 : 1.2; V.pit = k === 'topo' ? 1.2 : k === 'baixo' ? -.6 : .2;
      busy(`${AI.VIEW_N[k]} · passo ${i + 1} de ${need.length}`, env.gemini ? 'o Gemini está gerando…' : 'o Claude está desenhando…');
      let v; try { v = await AI.makeView(k, await sideRef(), id); } catch (e) { return fail(e.message, () => runStep(i)); }
      card.innerHTML = head('👣', `${AI.VIEW_N[k]} · passo ${i + 1} de ${need.length}`, 'usar essa imagem no carrinho?') + `<div class="aif-p"><img src="${v.cv.toDataURL('image/png')}" alt=""></div><div class="grow" style="flex-wrap:wrap;gap:6px"><button class="gbtn p" id="afUse" style="flex:1">✓ Usar</button><button class="gbtn" id="afAgain">↻ Outra</button><button class="gbtn" id="afPass">pular vista ›</button></div>`;
      $('afSkip').onclick = () => { AU.sfx('tap'); review(); };
      $('afUse').onclick = async () => { AU.sfx('ui'); busy('Aplicando: ' + AI.VIEW_N[k], 'recortando e contornando'); await applyView(k, v.cv, { src: v.src }); runStep(i + 1); };
      $('afAgain').onclick = () => { AU.sfx('tap'); runStep(i); }; $('afPass').onclick = () => { AU.sfx('tap'); runStep(i + 1); };
    };
    menu();
  });
}
GA.aiFill = aiFill;
GA._drawer = drawer; GA._adj = () => ADJ; GA._V = () => V;

/* =================== ✨ a IA completa o carrinho: vidros, detalhes e armas =================== */
function aiComplete() {
  return new Promise(res => {
    if (!ADJ.isPhoto) return res(); const card = $('gScan'), opt = { gl: true, det: true, arm: false };
    V.yaw = 1.0; V.pit = .35; V.hold = 99; card.classList.add('on');
    const draw = () => { card.innerHTML = `<div class="gsc-h"><div style="font-size:30px">✨</div><div><b>Quer que a IA complete o carrinho?</b><small>dá para tirar depois no Ajuste Fino</small></div></div>
      <div class="grow" style="flex-wrap:wrap;gap:6px">${[['gl', '🪟 Vidros'], ['det', '🔦 Detalhes (faróis, lanternas, retrovisores)'], ['arm', '🚀 Armas (lança-mísseis e metralhadoras)']].map(([k, t]) => `<button class="gbtn${opt[k] ? ' p' : ''}" data-o="${k}">${opt[k] ? '✓ ' : ''}${t}</button>`).join('')}</div>
      <div class="grow" style="margin-top:8px"><button class="gbtn p" id="aiYes" style="flex:1">✨ Completar</button><button class="gbtn" id="aiNo">Não, obrigado</button></div>`;
      card.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { AU.sfx('tap'); opt[b.dataset.o] = !opt[b.dataset.o]; draw(); });
      $('aiNo').onclick = () => { AU.sfx('tap'); card.classList.remove('on'); res(); };
      $('aiYes').onclick = async () => {
        AU.sfx('ui'); card.innerHTML = `<div class="gsc-h"><div class="gspin"></div><div><b>A IA está completando…</b><small>olhando a foto e colocando as peças</small></div></div>`; await new Promise(z => setTimeout(z, 80));
        const P = ADJ.p, add = []; P.parts = P.parts || [];
        if (opt.gl && ADJ.imgs.lado_dir && !ADJ.car.imgs.m_lado_dir) { try { const gm = autoGlass(ADJ.imgs.lado_dir); if (gm.n) { const gx = gm.c.getContext('2d'); gx.clearRect(0, Math.round(gm.c.height * .5), gm.c.width, gm.c.height); await saveMask('lado_dir', { gl: gm.c }); P.cabin = { u: +gm.cu.toFixed(3) }; add.push('vidros'); } } catch (e) { console.warn(e); } }
        const has = k => P.parts.some(q => q.k === k);
        if (opt.det) { ['farol', 'lanterna', 'retrovisor'].forEach(k => { if (!has(k)) P.parts.push(partDefaults(k)); }); add.push('faróis, lanternas e retrovisores'); }
        if (opt.arm) { if (!has('arma')) P.parts.push(partDefaults('arma')); if (!has('canhao')) P.parts.push(partDefaults('canhao')); add.push('lança-mísseis e metralhadoras'); }
        ADJ.dirty = true; rebuild(); AU.sfx('win');
        card.innerHTML = `<div class="gsc-h"><div style="font-size:30px">✨</div><div><b>Pronto!</b><small>${add.length ? 'a IA colocou: ' + X.esc(add.join(', ')) : 'nada para colocar'}</small></div></div>`;
        setTimeout(() => { card.classList.remove('on'); res(); }, 1600);
      };
    };
    draw();
  });
}

/* =================== 🔧 Oficina: modo edição (consertar, colocar e melhorar) =================== */
const CATALOG = [['retrovisor', '🪞', 'Retrovisores'], ['parachoque', '▭', 'Para-choque'], ['quebramato', '🟨', 'Quebra-mato'], ['farol', '💡', 'Faróis'], ['lanterna', '🔴', 'Lanternas'], ['aerofolio', '🪽', 'Aerofólio'], ['escape', '💨', 'Escapamentos'], ['step', '🛞', 'Step'], ['arma', '🚀', 'Lança-mísseis'], ['canhao', '🔫', 'Metralhadoras'], ['motor', '⚙️', 'Motor exposto'], ['cubo', '🧊', 'Cubo'], ['bola', '⚪', 'Bola']];
const COLORS = [null, '#16171a', '#dfe1e6', '#e0202a', '#f2c230', '#f4f4f4', '#2a6fd1', '#2f9a4c'];
let partT = 0;
function movePartTo(H) {
  const P = ADJ.p.parts[ADJ.selPart]; if (!P) return; const lp = H.b.worldToLocal(H.h.point.clone()), D = H.b.userData.dims;
  P.u = +(lp.x / D.L + .5).toFixed(3); P.v = +((lp.y + (H.b.position.y || 0)) / D.H).toFixed(3); P.w = +(lp.z / D.W).toFixed(3); if (P.mirror && Math.abs(P.w) < .05) P.w = .05;
  ADJ.dirty = true; const t = performance.now(); if (t - partT > 90) { partT = t; rebuild(); }
}
function editMode(on) {
  ADJ.edit = !!on; const E = $('gEdit'); E.classList.toggle('on', ADJ.edit); E.classList.toggle('side', innerWidth > innerHeight && innerWidth > 700); $('gEditB').classList.toggle('on', ADJ.edit);
  if (on) { $('gDrawer').classList.remove('on'); $('gFine').classList.remove('on'); ADJ.tab = 'pecas'; ADJ.ecat = ADJ.ecat || 'pecas'; V.hold = 99; V.yaw = 1.1; V.pit = .32; V.dist = portrait() ? 22 : 20; renderEdit(); }
  else { if (ADJ.tab === 'pecas') ADJ.tab = null; ADJ.selPart = null; rebuild(); }
}
function renderEdit() {
  const E = $('gEdit'); if (!ADJ.edit) return; E.classList.toggle('side', innerWidth > innerHeight && innerWidth > 700); const P = ADJ.p, ph = ADJ.isPhoto, cat = ADJ.ecat || 'pecas'; P.parts = P.parts || [];
  const tabs = [['pecas', '🧩 Colocar peças'], ['vidros', '🪟 Vidros'], ['consertar', '🛠 Consertar'], ['melhorias', '⚙️ Melhorias']];
  let body = '';
  if (!ph && cat !== 'melhorias') body = `<p class="gp">Este é um carrinho de exemplo. Escaneie o seu (📸) para colocar peças, consertar e mudar os vidros.</p>`;
  else if (cat === 'pecas') {
    const sp = ADJ.selPart != null ? P.parts[ADJ.selPart] : null;
    if (sp) body = `<div class="ghd"><b>${X.esc(PARTS[sp.k] || sp.name || 'Peça')}</b><small>arraste no carrinho para mover · ela gruda na lataria 🧲</small></div>
      <div class="egrid">${[['l', '◀'], ['r', '▶'], ['u', '▲'], ['d', '▼'], ['rot', '⟳ girar'], ['sm', '− menor'], ['bg', '+ maior'], ['mir', sp.mirror ? '🪞 par ✓' : '🪞 par'], ['col', '🎨 cor'], ['snap', sp.snap === false ? '🧲 solta' : '🧲 grudada'], ['del', '🗑 tirar'], ['ok', '✓ pronto']].map(([k, t]) => `<button class="gbtn${k === 'ok' ? ' p' : ''}" data-pa="${k}">${t}</button>`).join('')}</div>`;
    else body = `<p class="gp">Toque numa peça para colocar. Ela já vai para o lugar certo e gruda no carrinho como ímã; depois arraste em cima do carrinho para ajustar.</p>
      <div class="ecat">${CATALOG.map(([k, e, n]) => `<button data-add="${k}"><span>${e}</span>${n}</button>`).join('')}</div>`;
    if (P.parts.length) body += `<div class="glbl" style="margin-top:8px">No carrinho</div><div class="grow" style="flex-wrap:wrap">${P.parts.map((q, i) => `<button class="gbtn${ADJ.selPart === i ? ' p' : ''}" data-sel="${i}">${(CATALOG.find(c => c[0] === q.k) || [0, '🔧'])[1]} ${X.esc(PARTS[q.k] || q.name || q.k)}</button>`).join('')}</div>`;
  } else if (cat === 'vidros') {
    body = `<div class="grow"><button class="gbtn${P.glassGeo !== false ? ' p' : ''}" data-g="geo">📐 Pela forma do carro</button><button class="gbtn${P.glassGeo === false ? ' p' : ''}" data-g="foto">🖼 Marcados na foto</button></div>
      <p class="gp">Pela forma: o jogo põe os vidros onde eles existem num carro de verdade — janelas laterais acima da cintura (com as colunas), para-brisa e vidro traseiro inclinados.</p>
      <div class="glbl">Cor do vidro</div><div class="grow" style="flex-wrap:wrap">${Object.entries(GLASS).map(([k, v]) => `<button class="gbtn${(P.glass || 'fume') === k ? ' p' : ''}" data-gc="${k}"><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${v[1]};margin-right:6px;vertical-align:-1px"></i>${v[0]}</button>`).join('')}</div>`;
  } else if (cat === 'consertar') {
    body = `<button class="gbtn" data-start style="width:100%;margin-top:6px">⏮ Restaurar a versão do início</button><label class="glbl">Espessura da chapa (beira dos vazados e janelas) <input type="range" data-thk min=".02" max=".25" step=".005" value="${P.thick ?? .08}"></label><div class="glbl">⬇⬆ Partes fundas e elevadas</div><div class="grow" style="flex-wrap:wrap"><button class="gbtn p" data-vol="deep">⬇ Desenhar parte funda</button><button class="gbtn p" data-vol="raised">⬆ Desenhar parte elevada</button>${(P.deep || []).length + (P.extr || []).length ? `<button class="gbtn" data-vol="clr">🗑 Tirar todas (${(P.deep || []).length + (P.extr || []).length})</button>` : ''}</div><p class="gp">Contorne com a caneta de curvas em cima da foto de lado: a parte funda afunda (caçamba, banheira de jipe, pá) e a elevada vira peça 3D (escada, rack, aerofólio).</p><label class="glbl">📐 Forma de carro (linhas retas na carroceria) <input type="range" id="eBox" min="0" max="1" step=".05" value="${P.boxy ?? .85}"></label>
      <div class="grow" style="flex-wrap:wrap"><button class="gbtn${P.sym !== false ? ' p' : ''}" data-fx="sym">⚖️ Simétrico ${P.sym !== false ? '✓' : ''}</button><button class="gbtn" data-fx="lisa">🧽 Tirar amassados</button><button class="gbtn" data-fx="lap">✨ Lapidar automático</button><button class="gbtn" data-fx="orig">↩ Forma original</button></div>
      <label class="glbl">Largura <input type="range" id="eSw" min=".7" max="1.4" step=".01" value="${P.sw || 1}"></label><label class="glbl">Altura <input type="range" id="eSh" min=".6" max="1.4" step=".01" value="${P.sh || 1}"></label>`;
  } else {
    body = `<p class="gp">Melhorias do carrinho:</p><div class="ecat">${[['rodas', '🛞', 'Rodas e eixos'], ['motor', '🔥', 'Motor e turbo'], ['estrutura', '🏗', 'Estrutura'], ['esculpir', '✋', 'Esculpir'], ['fotos', '📸', 'Fotos'], ['alinhar', '🎯', 'Alinhar fotos']].map(([k, e, n]) => `<button data-tab2="${k}"><span>${e}</span>${n}</button>`).join('')}</div>`;
  }
  E.classList.toggle('min', !!ADJ.emin); E.innerHTML = `<div class="ghd"><b>🔧 Oficina</b><button class="gbtn" id="eMin" aria-label="${ADJ.emin ? 'Abrir' : 'Recolher'} painel">${ADJ.emin ? '▴ abrir' : '▾ ver carro'}</button><button class="gbtn p" id="eSave">💾</button><button class="gx" id="eX">×</button></div><div class="gtabs">${tabs.map(([k, t]) => `<button class="${cat === k ? 'on' : ''}" data-ecat="${k}">${t}</button>`).join('')}</div><div class="gbody">${body}</div>`;
  const re = () => { ADJ.dirty = true; rebuild(); renderEdit(); };
  E.querySelectorAll('[data-ecat]').forEach(b => b.onclick = () => { AU.sfx('tap'); ADJ.ecat = b.dataset.ecat; ADJ.selPart = null; renderEdit(); });
  $('eX').onclick = () => { AU.sfx('tap'); editMode(false); }; $('eSave').onclick = () => saveCar(false); $('eMin').onclick = () => { AU.sfx('tap'); ADJ.emin = !ADJ.emin; renderEdit(); };
  E.querySelectorAll('[data-ecat]').forEach(b => b.addEventListener('click', () => { if (ADJ.emin) { ADJ.emin = false; } }, true));
  E.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { if (P.parts.length >= 16) { X.toast('Máximo de 16 peças.'); return; } const d = partDefaults(b.dataset.add); P.parts.push(d); ADJ.selPart = P.parts.length - 1; AU.sfx('place'); if (/farol|parachoque|quebramato/.test(d.k)) V.yaw = .5; else if (d.k === 'lanterna') V.yaw = Math.PI - .5; re(); });
  E.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { AU.sfx('tap'); ADJ.selPart = +b.dataset.sel; renderEdit(); });
  E.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => { const sp = P.parts[ADJ.selPart]; if (!sp) return; AU.sfx('tap'); const k = b.dataset.pa;
    if (k === 'l') sp.u = Math.max(-.1, sp.u - .02); if (k === 'r') sp.u = Math.min(1.1, sp.u + .02); if (k === 'u') sp.v = +(sp.v + .04).toFixed(3); if (k === 'd') sp.v = Math.max(0, +(sp.v - .04).toFixed(3));
    if (k === 'rot') sp.ry = ((sp.ry || 0) + 15) % 360; if (k === 'sm') sp.s = Math.max(.3, +(sp.s * .9).toFixed(2)); if (k === 'bg') sp.s = Math.min(3, +(sp.s * 1.1).toFixed(2));
    if (k === 'mir') { sp.mirror = !sp.mirror; if (sp.mirror && Math.abs(sp.w || 0) < .1) sp.w = .45; } if (k === 'col') sp.c = COLORS[(COLORS.indexOf(sp.c ?? null) + 1) % COLORS.length]; if (k === 'snap') sp.snap = sp.snap === false ? true : false;
    if (k === 'del') { P.parts.splice(ADJ.selPart, 1); ADJ.selPart = null; } if (k === 'ok') ADJ.selPart = null; re(); });
  E.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { AU.sfx('tap'); P.glassGeo = b.dataset.g === 'geo'; re(); });
  E.querySelectorAll('[data-gc]').forEach(b => b.onclick = () => { AU.sfx('tap'); P.glass = b.dataset.gc; P.glassColor = null; V.yaw = 1.0; re(); });
  E.querySelectorAll('[data-vol]').forEach(b => b.onclick = () => volEdit(b.dataset.vol, renderEdit));
  E.querySelectorAll('[data-thk]').forEach(el => el.oninput = () => { P.thick = +el.value; ADJ.dirty = true; clearTimeout(ADJ.et); ADJ.et = setTimeout(rebuild, 90); });
  E.querySelectorAll('[data-start]').forEach(b => b.onclick = () => restoreStart(renderEdit));
  E.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { AU.sfx('ui'); const k = b.dataset.fx;
    if (k === 'sym') P.sym = P.sym === false; if (k === 'lisa') { P.relief = 0; P.sculpt = []; P.polish = .6; X.toast('Amassados tirados.'); } if (k === 'orig') { Object.assign(P, { boxy: .85, sw: 1, sh: 1, smooth: 3, relief: 0, polish: .5, sculpt: [], sym: true }); }
    if (k === 'lap') { editMode(false); autoPolish(); return; } re(); });
  const sl = (id, key) => { const el = $(id); if (el) el.oninput = () => { P[key] = +el.value; ADJ.dirty = true; clearTimeout(ADJ.et); ADJ.et = setTimeout(rebuild, 90); }; };
  sl('eBox', 'boxy'); sl('eSw', 'sw'); sl('eSh', 'sh');
  E.querySelectorAll('[data-tab2]').forEach(b => b.onclick = () => { AU.sfx('tap'); editMode(false); drawer(true, b.dataset.tab2); });
}

// permissão da câmera negada: explica e leva às configurações do Android
function camHelp(blocked) {
  let el = $('camHelp'); if (!el) { el = document.createElement('div'); el.id = 'camHelp'; el.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,calc(100vw - 24px));z-index:60;background:linear-gradient(180deg,#171d2a,#10141d);border-top:3px solid #ffc93c;padding:16px;color:#eef2f8;box-shadow:0 20px 60px rgba(0,0,0,.6)'; $('gar').appendChild(el); }
  el.style.display = 'block';
  el.innerHTML = `<b style="font-size:18px">📷 Libere a câmera</b><p class="gp">${blocked ? 'A permissão da câmera está bloqueada para o Race Maker ecaR. Toque em <b>Abrir configurações</b> › <b>Permissões</b> › <b>Câmera</b> › <b>Permitir</b> e volte para o jogo.' : 'Você tocou em “Não permitir”. Toque em <b>Tentar de novo</b> e escolha <b>Permitir</b> (ou “Durante o uso do app”).'}</p>
    <div class="grow"><button class="gbtn p" id="chGo">${blocked ? '⚙️ Abrir configurações' : '📷 Tentar de novo'}</button><button class="gbtn" id="chX">Fechar</button></div>`;
  $('chGo').onclick = () => { el.style.display = 'none'; if (blocked) RMK.openSettings(); else openCam(window._camOpt || {}); };
  $('chX').onclick = () => { el.style.display = 'none'; };
}
// adesivos: carrega a biblioteca e repinta o carrinho da garagem quando ela fica pronta
STK.init().then(() => { try { if (ADJ.p && ADJ.p.stickers && ADJ.p.stickers.length && ADJ.model) rebuild(); } catch (e) { } });
