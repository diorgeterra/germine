// Race Maker ecaR — corrida com o seu carrinho de miniatura escaneado, na mesa ou em pistas Maker com loop e salto.
// Menu, corrida, turbo, modo livre, pistas, editor da mesa, modo Maker e online. Criado por Diorge Terra.
import * as THREE from 'three';
import * as WD from './world.js';
import { toyCar, photoCar, ANGLES, CAR_L, CAR_W } from '../../../js3d/car.js';
import * as CP from './capture.js';
import { buildCar, VIEWS } from './carbuild.js';
import { carStats, defaultAxles, styleToyWheels, ENGINES } from '../../../js3d/carspec.js';
import * as GR from './garage.js';
import * as MK from './maker.js';
import { NET } from './net.js';
import AU from './audio.js';
import * as LIB from './library.js';
import * as CBM from './combat.js';
import * as AIF from './aifill.js';
import * as ADV from './adventure.js';
import * as XM from './xmas.js';
import * as DMG from './damage.js';

export const VERSION = '4.0';
window.AU = AU;
const $ = id => document.getElementById(id);
const W = WD.W;
const TEST = /[?&]t=1/.test(location.search);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const esc = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const CFG = Object.assign({ car: 'demo0', track: 'p0', snd: true, q: 'alta', laps: 3, mode: 'corrida', amode: 'derby', spec: true, voz: true, pts: 5, money: 300, inv: { missil: 0, mina: 0, escudo: 0, turbo: 0 }, up: {}, tracks: [], roam: false, dp: {}, me: '' }, (() => { try { return JSON.parse(localStorage.getItem('pm1') || '{}'); } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem('pm1', JSON.stringify(CFG)); } catch (e) { toast('Sem espaço para salvar no aparelho.'); } };
function toast(m, ms) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms || 2600); }
function panel(id, on = true) { const p = $(id); p.classList.toggle('show', on); if (on) p.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { AU.sfx('tap'); panel(id, false); p.onclose && p.onclose(); }); }
const GAME_URL = 'https://claude.ai/artifact/WmMaGBywbKsZDvpdHfQpgr';

/* ---------------- pistas prontas ---------------- */
const loop = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
const LONG = [[-200, -125], [-60, -130], [80, -120], [190, -125], [225, -100], [215, -62], [170, -40], [60, -38], [-40, -45], [-115, -30], [-135, 5], [-110, 40], [-20, 45], [80, 38], [180, 48], [222, 80], [200, 118], [100, 128], [-40, 122], [-170, 128], [-222, 100], [-228, 40], [-226, -30], [-228, -95]];
const PRESETS = [
  { id: 'p0', name: 'Volta da Escrivaninha', theme: 'quarto', pts: loop(12, a => [Math.cos(a) * 105 + Math.cos(a * 2) * 12, Math.sin(a) * 58 + Math.sin(a * 3) * 9]) },
  { id: 'p1', name: 'Curvas do Lápis', theme: 'quarto', pts: [[-115, -55], [-40, -68], [25, -40], [80, -70], [125, -40], [120, 25], [70, 45], [20, 55], [-40, 68], [-100, 55], [-128, 0]] },
  { id: 'p2', name: 'Natal na Mesa', theme: 'natal', pts: loop(11, a => [Math.cos(a) * 100 + Math.sin(a * 2) * 18, Math.sin(a) * 55 - Math.cos(a * 2) * 8]) },
  { id: 'm0', name: 'Loop Laranja', kind: 'maker', theme: 'quarto', pcs: ['T', 'U', 'J', 'L', 'T', 'O', 'L', 'D', 'S', 'F'] },
  { id: 'm1', name: 'Salto do Pinheiro', kind: 'maker', theme: 'natal', pcs: ['T', 'U', 'J', 'S', 'L', 'T', 'O', 'D', 'L', 'S', 'F'] },
  { id: 'p3', name: 'Grande Serpente', theme: 'quarto', pts: [[-130, -80], [0, -84], [118, -80], [140, -60], [124, -34], [80, -26], [0, -26], [-48, -24], [-68, 0], [-48, 24], [0, 26], [80, 26], [124, 34], [140, 60], [118, 80], [0, 84], [-130, 80], [-148, 45], [-152, 0], [-148, -45]] },
  { id: 'p4', name: 'Serpente de Natal', theme: 'natal', pts: [[-130, -80], [0, -84], [118, -80], [140, -60], [124, -34], [80, -26], [0, -26], [-48, -24], [-68, 0], [-48, 24], [0, 26], [80, 26], [124, 34], [140, 60], [118, 80], [0, 84], [-130, 80], [-148, 45], [-152, 0], [-148, -45]] },
  { id: 'p5', name: 'Grande Prêmio da Mesa (longa)', theme: 'quarto', pts: LONG },
  { id: 'p6', name: 'Maratona de Natal (longa)', theme: 'natal', pts: LONG.map(([x, z]) => [-x, z]) },
  { id: 'a0', name: 'Arena do Tampo', kind: 'arena', theme: 'quarto' },
  { id: 'a1', name: 'Arena de Natal', kind: 'arena', theme: 'natal' },
  { id: 'a2', name: 'Arena Gigante do Quarto', kind: 'arena', theme: 'quarto' },
  { id: 'a3', name: 'Arena de Andares', kind: 'arena', theme: 'quarto' },
  { id: 'a4', name: 'Estádio Gigante', kind: 'arena', theme: 'quarto' },
];
// pistas da mesa um pouco maiores (mesa maior e pista mais larga)
PRESETS.forEach(t => { if (t.pts && !t.kind) t.pts = t.pts.map(([x, z]) => [x * 1.45, z * 1.45]); });
const isMaker = t => t && t.kind === 'maker';
const isArena = t => t && t.kind === 'arena';
const AMODES = { derby: ['Batalha 💠4 vidas', 'Batalha: 4 vidas (as bolinhas em cima do carrinho); corações recuperam a vida. Ganha o último inteiro.'], subita: ['Morte súbita ☠️', 'Morte súbita: 1 vida, sem corações. Sobrevive quem ficar sozinho.'], pontos: ['Pontos 🎯', 'Pontos: cada destruição vale 1 ponto e todo mundo volta. Ganha quem chegar primeiro.'], equipes: ['Equipes 🔵×🔴', 'Equipes: você e um parceiro (azul) contra dois (vermelho). Sem dano no parceiro. Ganha a equipe que sobrar.'], aliens: ['Aliens 👽', 'Aliens: chegam vários alienígenas. Quem destruir mais em 2 min e meio ganha.'], camaleao: ['Caça ao camaleão 🦎', 'Caça ao camaleão: cada rodada um vira objeto e assobia a cada 9 s; os outros atiram para achar. Pontos para quem sobrevive e para quem acha.'] };
const destroyOn = () => G.kind === 'arena' || (!G.online && CFG.mode === 'destruir');
const allTracks = () => PRESETS.concat(CFG.tracks || []);
const getTrack = id => allTracks().find(t => t.id === id) || PRESETS[0];
const BOT_CARS = [{ id: 'bot4', name: 'Roxo #9', c: ['#7a3fc1', '#f2f2f2', '9'] }, { id: 'bot5', name: 'Cinza #12', c: ['#6b7280', '#ffd23a', '12'] }, { id: 'bot6', name: 'Rosa #44', c: ['#e0558a', '#ffffff', '44'] }, { id: 'bot7', name: 'Ciano #8', c: ['#1fb5c4', '#1b1b1b', '8'] }, { id: 'bot8', name: 'Preto #13', c: ['#1b1b1f', '#e0302a', '13'] }, { id: 'bot9', name: 'Branco #1', c: ['#f2f2f2', '#2b5fb8', '1'] }];
const DEMO_CARS = [{ id: 'demo0', name: 'Azulão #55', c: ['#2b5fb8', '#f2c230', '55'] }, { id: 'demo1', name: 'Foguete #7', c: ['#c8202a', '#ffffff', '7'] }, { id: 'demo2', name: 'Limão #21', c: ['#7fb52a', '#1b1b1b', '21'] }, { id: 'demo3', name: 'Laranja #3', c: ['#e8781e', '#1b2b5a', '3'] }];
let myCars = [];
const imgCache = {};
const carParams = id => { const m = myCars.find(c => c.id === id); if (m) return m.params || {}; return Object.assign({ engine: 'v6', turbo: 'turbo', wstyle: 'normal', axles: defaultAxles() }, (CFG.dp || {})[id] || {}); };
async function carObject(id) { const o = await carObject0(id); try { const x = carParams(id).xmas; if (x) XM.decorate(o, x); } catch (e) { console.warn(e); } return o; }
async function carObject0(id) {
  const d = DEMO_CARS.concat(BOT_CARS).find(c => c.id === id); if (d) return styleToyWheels(toyCar(...d.c), carParams(id));
  const c = myCars.find(c => c.id === id); if (!c) return toyCar(...DEMO_CARS[0].c);
  if (c.model) { try { const o = await LIB.instance(c.model); if (o) return o; } catch (e) { console.warn(e); } return toyCar(...DEMO_CARS[0].c); }
  if (!imgCache[id]) { const imgs = {}; for (const k of Object.keys(c.imgs)) imgs[k] = await CP.loadURL(c.imgs[k]); imgCache[id] = imgs; }
  await LIB.ensureParams(c.params || {});
  try { const m = buildCar(imgCache[id], c.params || {}); if (m) return m; } catch (e) { console.warn(e); }
  const old = {}; Object.keys(imgCache[id]).forEach(k => old[k] = { img: imgCache[id][k] }); return photoCar({ imgs: old });
}
const carName = id => (DEMO_CARS.concat(BOT_CARS).find(c => c.id === id) || myCars.find(c => c.id === id) || DEMO_CARS[0]).name;
// cor principal do carrinho (para os outros jogadores verem no online)
async function carDesc(id) {
  const d = DEMO_CARS.concat(BOT_CARS).find(c => c.id === id); if (d) return { n: d.name, c: d.c[0], s: d.c[1], k: d.id };
  const c = myCars.find(c => c.id === id); if (!c) return { n: 'Carrinho', c: '#2b5fb8', s: '#f2c230', k: 'demo0' };
  let col = (c.params && c.params.color) || '#777777';
  try { const im = await CP.loadURL(c.thumb || c.imgs.lado_dir || Object.values(c.imgs)[0]); const cv = document.createElement('canvas'); cv.width = 24; cv.height = 12; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 24, 12); const p = g.getImageData(0, 0, 24, 12).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { r += p[i]; gg += p[i + 1]; b += p[i + 2]; n++; } if (n) col = '#' + [r, gg, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join(''); } catch (e) { }
  return { n: c.name, c: col, s: '#ffffff', k: 'photo' };
}

/* ---------------- estado ---------------- */
const G = { mode: 'boot', cars: [], camMode: 0, keys: {}, t: 0, kind: 'desk' };
window.G = G; window.ADV_S = () => ADV.S; window.CBM_ = CBM; window.DMG_ = DMG; window.XM_ = XM; window.GR_ = GR; window.W_T = () => W.track; window.W_cam = () => [Math.round(W.cam.position.x), Math.round(W.cam.position.y), Math.round(W.cam.position.z)]; window.CFG = CFG;
let curTrack = null;
function buildTrackFrom(t) {
  ADV.clear(); curTrack = t;
  CBM.clear(); CBM.resetTrack();
  G.pit = null; G.pitMesh = null;
  if (isArena(t)) { G.kind = 'arena'; G.path = null; CBM.buildArena(t.custom ? t : (t.aid || t.id)); G.pads = []; }
  else if (isMaker(t)) { G.kind = 'maker'; G.path = MK.buildMaker(t); G.pads = []; }
  else { G.kind = 'desk'; G.path = null; if (W.roomG) W.roomG.visible = true; WD.buildTrack(t.pts, t.theme, { items: t.items, photo: t._photoImg || null }); deskPads(); }
  AU.setTheme(t.theme);
}
// rampas de velocidade na mesa: setas amarelas nas duas retas mais longas
function deskPads() {
  const T = W.track, N = T.N, sc = []; for (let i = 0; i < N; i++) { let c = 0; for (let k = 0; k < 30; k += 5) c += 1 - T.S[(i + k) % N].t.dot(T.S[(i + k + 5) % N].t); sc.push(c); }
  const pick = []; for (let tries = 0; tries < 2; tries++) { let best = -1, bv = 1e9; for (let i = 0; i < N; i++) { if (i < 30 || i > N - 40) continue; if (pick.some(p => Math.min(Math.abs(p - i), N - Math.abs(p - i)) < N / 3)) continue; if (sc[i] < bv) { bv = sc[i]; best = i; } } if (best >= 0) pick.push(best); }
  G.pads = pick.map(i => ({ i0: i, i1: i + 18 }));
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffd21a'; x.beginPath(); x.moveTo(30, 20); x.lineTo(74, 64); x.lineTo(30, 108); x.lineTo(54, 108); x.lineTo(98, 64); x.lineTo(54, 20); x.fill(); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, transparent: true, emissive: '#ffb000', emissiveMap: tx, emissiveIntensity: .6, roughness: .5, depthWrite: false });
  // 🔧 box do mecânico: logo depois da largada, do lado direito (no modo Destruir dá para parar e consertar)
  { const i0 = Math.round(N * .07), i1 = i0 + Math.round(34 / (T.len / N)); G.pit = { i0, i1 }; const q = T.S[(i0 + i1 >> 1) % N], hw = WD.ROAD_W / 2;
    const pc = document.createElement('canvas'); pc.width = 256; pc.height = 512; const px = pc.getContext('2d'); px.fillStyle = '#3a3a3a'; px.fillRect(0, 0, 256, 512); px.fillStyle = '#f2c230'; for (let y = -60; y < 512; y += 60) { px.beginPath(); px.moveTo(0, y); px.lineTo(30, y); px.lineTo(0, y + 30); px.fill(); px.beginPath(); px.moveTo(256, y); px.lineTo(226, y); px.lineTo(256, y + 30); px.fill(); } px.fillStyle = '#fff'; px.font = 'bold 120px Arial'; px.textAlign = 'center'; px.fillText('🔧', 128, 230); px.font = 'bold 46px Arial'; px.fillText('BOX', 128, 320);
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(new THREE.PlaneGeometry(hw * .62, 34), new THREE.MeshStandardMaterial({ map: pt, roughness: .8, transparent: true, opacity: .92, depthWrite: false })); pm.rotation.x = -Math.PI / 2; pm.rotation.z = -Math.atan2(q.t.z, q.t.x) - Math.PI / 2; pm.position.copy(q.p).addScaledVector(q.n, hw * .6).setY(.13); pm.visible = false; W.trackG.add(pm); G.pitMesh = pm; }
  G.pads.forEach(p => { for (let k = 0; k < 3; k++) { const q = T.S[(p.i0 + 2 + k * 6) % N]; const a = new THREE.Mesh(new THREE.PlaneGeometry(WD.ROAD_W * .45, WD.ROAD_W * .45), m); a.rotation.x = -Math.PI / 2; a.rotation.z = -Math.atan2(q.t.z, q.t.x); a.position.copy(q.p).setY(.12); W.trackG.add(a); } });
}

/* ---------------- carros na pista ---------------- */
function clearCars() { G.cars.forEach(c => { XM.undecorate(c.obj); W.scene.remove(c.obj); }); G.cars = []; XM.clearGifts(); DMG.clearAll(); }
function newCar(o, extra) { return Object.assign({ obj: o, x: 0, y: 0, z: 0, h: 0, v: 0, steer: 0, idx: 0, lap: -1, half: true, prog: 0, done: false, lane: 0, skill: .86 + Math.random() * .1, yawOff: 0, bump: 0, finishT: 0, best: 1e9, lapT0: 0, turboT: 0, turboC: 1, pad: 0, blink: 0 }, extra); }
const BOT_ENG = ['v6', 'v8', 'rotativo', 'l4', 'eletrico'];
// ⚙️ performance comprada para cada carrinho: motor, rodas e nitro (3 níveis cada)
const PERF = { motor: { e: '⚙️', n: 'Motor', d: '+6% de velocidade e +10% de arrancada por nível (ronco mais forte)', p: [300, 700, 1400] }, rodas: { e: '🛞', n: 'Rodas e pneus', d: 'curva e aderência +8% por nível, perde menos na grama e na chuva', p: [250, 600, 1200] }, nitro: { e: '🔥', n: 'Nitro', d: 'turbo mais forte e mais longo, recarrega mais rápido (dá nitro a quem não tem)', p: [300, 750, 1500] } };
const perfOf = id => Object.assign({ motor: 0, rodas: 0, nitro: 0 }, (CFG.perf || {})[id] || {});
function perfStats(id, st) {
  const p = perfOf(id), o = Object.assign({}, st, { turbo: Object.assign({}, st.turbo) });
  o.maxv *= 1 + p.motor * .06; o.acc *= 1 + p.motor * .1; o.turn *= 1 + p.rodas * .08; o.grip = (o.grip || 1) * (1 + p.rodas * .1); o.off = Math.min(.95, (o.off || .55) + p.rodas * .08);
  if (p.nitro) { if (!o.turbo.mult) Object.assign(o.turbo, { mult: 1.25, dur: 1.6, rech: 9 }); o.turbo.mult += p.nitro * .07; o.turbo.dur += p.nitro * .5; o.turbo.rech *= 1 - p.nitro * .15; }
  return o;
}
const enginePower = (id, st) => clamp((st.maxv - .85) * 1.6 + (st.acc - .9) * .8 + perfOf(id).motor * .15, 0, 1);
// lista: [{id, me, net, desc, name, bot}]
async function spawnList(list) {
  clearCars(); const T = W.track, order = [2, 0, 1, 3];
  for (let k = 0; k < list.length; k++) {
    const L = list[k]; let o;
    if (L.desc && L.desc.k === 'photo') o = toyCar(L.desc.c, L.desc.s || '#fff', ''); else o = await carObject(L.desc ? L.desc.k : L.id);
    W.scene.add(o);
    const prm = L.me ? carParams(L.id) : L.bot ? { engine: BOT_ENG[k % 5], turbo: 'turbo', wstyle: 'normal', axles: defaultAxles() } : carParams(L.id);
    const c = newCar(o, { me: !!L.me, net: L.net || null, id: L.id, name: L.name || carName(L.id), st: L.me ? perfStats(L.id, carStats(prm)) : carStats(prm), bot: !L.me && !L.net });
    if (c.me) AU.setEngine(prm.engine || 'v6', enginePower(L.id, c.st));
    const slot = order[k] ?? k, row = Math.floor(slot / 2), col = slot % 2 ? 1 : -1;
    if (G.kind === 'arena') { const A = CBM.CB.arena, a = k / list.length * Math.PI * 2 + .5, sp = k < 4 ? A.spawns[k] : [Math.cos(a) * A.AX * .72, Math.sin(a) * A.AZ * .72]; Object.assign(c, { x: sp[0], z: sp[1], h: Math.atan2(-sp[1], -sp[0]) }); }
    else if (G.kind === 'maker') { MK.mkCar(c, 14 - row * 9, col * 6.5); c.lane = col * 6; const F = MK.frameAt(G.path, c.ms); c.P.copy(F.p).addScaledVector(F.n, c.lat); c.Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.t, F.u, F.n)); syncXYZ(c); }
    else { const hw = WD.ROAD_W / 2, N = T.N, i = (N - 5 - row * 9 + N) % N, q = T.S[i]; Object.assign(c, { x: q.p.x + q.n.x * col * hw * .45, z: q.p.z + q.n.z * col * hw * .45, h: Math.atan2(q.t.z, q.t.x), idx: i, lane: col * hw * .45 }); }
    if (c.bot) c.skill = ({ facil: .76, normal: .86, dificil: .97 }[CFG.dif || 'normal']) + Math.random() * .08;
    G.cars.push(c);
  }
  G.cars.forEach(placeAny);
}
// robôs: primeiro os carrinhos da sua coleção (se ligado nas Configurações), depois os do jogo
function rivalPool(playerId) { const col = CFG.colBots !== false ? myCars.filter(c => c.id !== playerId && (c.imgs || c.model)).map(c => ({ id: c.id })) : []; return col.concat(DEMO_CARS, BOT_CARS).filter(c => c.id !== playerId); }
async function spawnCars(playerId, n) {
  n = n || (playerId ? (CFG.bots ?? 3) + 1 : 4); const bots = rivalPool(playerId).slice(0, n - (playerId ? 1 : 0));
  await spawnList((playerId ? [{ id: playerId, me: true }] : []).concat(bots.map(b => ({ id: b.id, bot: true }))));
}
function syncXYZ(c) { c.x = c.P.x; c.y = c.P.y; c.z = c.P.z; const f = new THREE.Vector3(1, 0, 0).applyQuaternion(c.Q); c.h = Math.atan2(f.z, f.x); }
function applyFlip(c) {
  const ch = c.obj.children[0]; if (!ch) return;
  if (c.flip != null) { const r = c.flip * Math.PI * 2 * c.flipDir, H = (c.obj.userData.dims && c.obj.userData.dims.H) || 2.3, lift = Math.sin(Math.PI * c.flip) * H * 1.3; ch.rotation.x = r; ch.position.set(0, H / 2 * (1 - Math.cos(r)) + lift, -H / 2 * Math.sin(r)); }
  else if (ch.rotation.x) { ch.rotation.x = 0; ch.position.set(0, 0, 0); }
}
function placeCar(c) {
  c.obj.position.set(c.x, (c.fy || 0) + (c.jy || 0), c.z); c.obj.rotation.set((c.tumble || 0) + (c.air ? THREE.MathUtils.clamp(-c.jv * .004, -.25, .25) * 0 : 0), -c.h - c.yawOff, c.air ? THREE.MathUtils.clamp(c.jv * .006, -.3, .3) : 0, 'YXZ'); applyFlip(c);
  c.obj.visible = !(c.blink > 0 && Math.floor(c.blink * 10) % 2 === 0);
}
function placeAny(c) { if (c.net) return; if (G.kind === 'maker') { MK.placeMakerCar(c); applyFlip(c); } else placeCar(c); }

const MAXV = 82, ACC = 72, BRK = 150, REV = -18;
function useTurbo(c) { if (!c.st.turbo.mult || c.turboC < 1 || c.turboT > 0) return; c.turboT = c.st.turbo.dur; c.turboC = 0; if (c.me) { AU.sfx('turbo'); toast('TURBO!', 900); G.fov = 1; } }
function turboTick(c, dt) { if (c.turboT > 0) { c.turboT -= dt; if (c.turboT <= 0) c.turboT = 0; } else c.turboC = Math.min(1, c.turboC + dt / c.st.turbo.rech); if (c.me) AU.boost = c.turboT > 0 ? 1 : 0; }
function stepCar(c, dt, input) {
  const T = W.track, S = c.st, hwR = WD.ROAD_W / 2, hw = hwR - CAR_W * .55;
  turboTick(c, dt); if (c.blink > 0) c.blink -= dt;
  if (c.dead > 0 || c.out) { c.v *= Math.pow(.15, dt); c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt; if (c.flip != null) { c.flip += dt / .95; if (c.flip >= 1) c.flip = null; } placeCar(c); return; }
  const inAir = CBM.CB.ramps.length ? CBM.jump(c, dt) : false;
  // caiu da mesa: cai girando e volta um pouco antes, piscando
  if (c.fall != null) { c.fall += dt; c.fv = (c.fv || 0) - 300 * dt; c.fy += c.fv * dt; c.tumble = (c.tumble || 0) + dt * 5; c.x += Math.cos(c.h) * c.v * dt * .5; c.z += Math.sin(c.h) * c.v * dt * .5; placeCar(c); if (c.fall > .9) respawnDesk(c); return; }
  const boost = (c.turboT > 0 ? S.turbo.mult : 1) * (c.pad > 0 ? 1.3 : 1), vmax = MAXV * S.maxv * boost * wheelPen(c);
  const nr0 = WD.nearest(c.x, c.z, c.idx), off = CFG.roam && Math.abs(nr0.lat) > hwR, cap = off ? vmax * S.off : vmax;
  if (c.me && input) {
    const gas = input.gas, brk = input.brk, st = input.steer;
    if (input.turbo) useTurbo(c);
    if (inAir) { } else if (gas) c.v += ACC * S.acc * (c.turboT > 0 ? 1.7 : 1) * dt * Math.max(0, 1 - c.v / cap); else if (brk) c.v -= (c.v > 0 ? BRK : 35) * dt; else c.v -= c.v * .9 * dt;
    if (c.v > cap) c.v -= (c.v - cap) * 2 * dt;
    if (!gas && brk && c.v < 0) c.v = Math.max(REV, c.v);
    c.steer = lerp(c.steer, st, Math.min(1, dt * 7));
  } else { // robô: segue a linha com velocidade conforme a curva
    const ahead = T.S[(c.idx + 14) % T.N];
    const curv = 1 - Math.max(-1, Math.min(1, ahead.t.dot(T.S[(c.idx + 28) % T.N].t)));
    let target = MAXV * S.maxv * boost * c.skill * (1 - Math.min(.45, curv * 3.2));
    if (G.pit && CBM.CB.on && G.kind === 'desk') { const dI = (G.pit.i0 - c.idx + T.N) % T.N; if (c.hp < 40 && dI < 90) c.wantPit = true; if (c.wantPit) { c.lane = WD.ROAD_W * .3; if (c.idx >= G.pit.i0 && c.idx <= G.pit.i1) target = c.hp < 95 ? 0 : target; if (c.hp >= 95) { c.wantPit = false; c.lane = (Math.random() - .5) * WD.ROAD_W * .5; } } }
    if (G.mode === 'race') { const me = G.cars.find(k => k.me); if (me && me.prog > c.prog + 60) target *= 1.08; if (me && c.prog > me.prog + 120) target *= .9; }
    if (curv < .01 && Math.random() < dt * .15) useTurbo(c);
    c.v += (target > c.v ? ACC * S.acc * .9 : -BRK * .5) * dt;
    const tp = ahead.p.clone().addScaledVector(ahead.n, c.lane + Math.sin(G.t * .4 + c.skill * 9) * 1.5);
    const want = Math.atan2(tp.z - c.z, tp.x - c.x); let d = want - c.h; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    c.steer = clamp(d * 2.2, -1, 1);
  }
  const turn = c.steer * 3.2 * S.turn * clamp(Math.abs(c.v) / 16, 0, 1) * (1 - clamp(c.v / MAXV, 0, 1.3) * .22) * Math.sign(c.v || 1) * (S.drive === 'fwd' ? 1 - clamp(c.v / MAXV, 0, 1) * .15 : 1);
  c.h += turn * dt * (inAir ? .25 : 1) + (c.wob ? Math.sin(G.t * 11 + c.skill * 7) * c.wob * dt * clamp(c.v / 40, 0, 1) : 0); c.yawOff = lerp(c.yawOff, -c.steer * clamp(c.v / MAXV, 0, 1) * .16 * S.drift, Math.min(1, dt * 6));
  c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt;
  const nr = WD.nearest(c.x, c.z, c.idx); c.idx = nr.i;
  if (Math.abs(nr.lat) < hwR) c.lastIdx = nr.i;
  // a quina do carrinho também encosta: a largura que ele ocupa depende do ângulo com a pista
  const rel = Math.atan2(nr.q.t.z, nr.q.t.x) - c.h, ext = Math.abs(Math.sin(rel)) * CAR_L / 2 + Math.abs(Math.cos(rel)) * CAR_W / 2, hwE = hwR + .2 - ext;
  if (!(CFG.roam && c.me)) { // bordas: lápis e borrachas seguram o carrinho
    const hw = hwE;
    if (Math.abs(nr.lat) > hw) {
      const over = Math.abs(nr.lat) - hw, sg = Math.sign(nr.lat); c.x -= nr.q.n.x * sg * over; c.z -= nr.q.n.z * sg * over;
      const along = Math.atan2(nr.q.t.z, nr.q.t.x); let d = along - c.h; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < Math.PI / 2) c.h += d * .35; else c.h += (d - Math.sign(d) * Math.PI) * .35;
      const hit = Math.abs(c.v) / MAXV; if (hit > .15 && G.t - c.bump > .25) { c.bump = G.t; CBM.wallHit(c, Math.abs(c.v) * .6); if (c.me && hit > .92 && c.flip == null && Math.random() < .15 / S.grip) { c.flip = 0; c.flipDir = nr.lat > 0 ? 1 : -1; } if (c.me) { AU.sfx("bump", hit); G.shake = .5 * hit; if (CFG.vib !== false && navigator.vibrate) try { navigator.vibrate(25); } catch (e) { } } }
      c.v *= Math.pow(.7, dt * 6);
    }
  } else if (Math.abs(c.x) > WD.DX + 8 || Math.abs(c.z) > WD.DZ + 8) { c.fall = 0; c.fy = 0; c.fv = 20; AU.sfx('fall'); if (c.me) toast('Caiu da mesa!', 1100); }
  // objetos da mesa (livros, fita, enfeites): o carrinho bate e não atravessa
  for (const o of (W.colliders || [])) { const dx = c.x - o.x, dz = c.z - o.z; if (Math.abs(dx) > o.r + 6 || Math.abs(dz) > o.r + 6) continue; const fx = Math.cos(c.h), fz = Math.sin(c.h), hl = (CAR_L - CAR_W) / 2, t = clamp(-(dx * fx + dz * fz), -hl, hl), px = c.x + fx * t - o.x, pz = c.z + fz * t - o.z, d = Math.hypot(px, pz), m = o.r + CAR_W / 2; if (d < m && d > .001) { c.x += px / d * (m - d); c.z += pz / d * (m - d); const hit = Math.abs(c.v) / MAXV; c.v *= .6; if (c.me && G.t - c.bump > .25 && hit > .1) { c.bump = G.t; AU.sfx('bump', hit); G.shake = .3 * hit; } } }
  if (CBM.CB.on) CBM.crateHits(c);
  // rampa de velocidade
  if ((G.pads || []).some(p => c.idx >= p.i0 && c.idx <= p.i1) && Math.abs(nr.lat) < hwR) { if (!(c.pad > 0) && c.me) { AU.sfx('pad'); G.fov = .7; } c.pad = 1.1; c.v = Math.max(c.v, MAXV * S.maxv * 1.15); }
  if (c.pad > 0) c.pad -= dt;
  if (G.pit && CBM.CB.on && G.kind === 'desk') { const inPit = c.idx >= G.pit.i0 && c.idx <= G.pit.i1 && nr.lat > WD.ROAD_W * .18; if (inPit && Math.abs(c.v) < 7 && c.hp < 100 && !c.out) { if (!c.pitOn) { c.pitOn = true; CBM.repair(c); if (c.me) toast('🔧 Consertando no box…', 1200); } c.hp = Math.min(100, c.hp + 32 * dt); if (c.me && Math.random() < dt * 3) AU.sfx('clank'); if (c.hp >= 100 && c.me) { AU.sfx('heal'); toast('🔧 Carro consertado!', 1200); } } else c.pitOn = false; }
  // progresso e voltas
  const N = W.track.N, frac = c.idx / N;
  if (frac > .45 && frac < .55) c.half = true;
  if (c.lastFrac != null && c.lastFrac > .8 && frac < .2 && c.half && Math.abs(nr.lat) < 40) { c.lap++; c.half = false; onLap(c); }
  if (c.lastFrac != null && c.lastFrac < .2 && frac > .8 && c.lap >= 0) { c.lap--; c.half = true; }
  c.lastFrac = frac; c.prog = c.lap * N + c.idx;
  if (c.flip != null) { c.flip += dt / .95; c.v *= Math.pow(.6, dt); if (c.flip >= 1) { c.flip = null; if (c.me) AU.sfx('bump', .9); } }
  spinWheels(c, dt); placeCar(c);
}
// rodas perdidas deixam o carrinho mais lento
function wheelPen(c) { const n = (c.obj.userData.wheels || []).length, lost = (c.lost || []).filter(l => l.wheel).length; return n || !lost ? 1 - Math.min(2, lost) * .12 : .7; }
// Arena: chão livre cercado de livros, rampas de salto; robôs caçam os outros e as caixas de itens
function stepArenaCar(c, dt, input) {
  const S = c.st, A = CBM.CB.arena; turboTick(c, dt); if (c.blink > 0) c.blink -= dt;
  if (c.out || c.dead > 0) { c.v *= Math.pow(.15, dt); c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt; if (c.flip != null) { c.flip += dt / .95; if (c.flip >= 1) c.flip = null; } CBM.jump(c, dt); placeCar(c); return; }
  if (!c.me && CBM.CB.ph && CBM.CB.ph.hider === c) { c.v = 0; CBM.jump(c, dt); placeCar(c); return; }
  const inAir = CBM.jump(c, dt), vmax = MAXV * S.maxv * (c.turboT > 0 ? S.turbo.mult : 1) * wheelPen(c) * .92;
  if (c.me && input) {
    if (input.turbo) useTurbo(c);
    if (inAir) { } else if (input.gas) c.v += ACC * S.acc * (c.turboT > 0 ? 1.7 : 1) * dt * Math.max(0, 1 - c.v / vmax); else if (input.brk) c.v -= (c.v > 0 ? BRK : 35) * dt; else c.v -= c.v * .9 * dt;
    if (input.brk && !input.gas && c.v < 0) c.v = Math.max(REV, c.v); c.steer = lerp(c.steer, input.steer, Math.min(1, dt * 7));
  } else {
    let tx = 0, tz = 0, best = 1e9;
    if (c.hp < 45) for (const hh of CBM.CB.hearts) { if (hh.t > 0) continue; const d = Math.hypot(hh.x - c.x, hh.z - c.z); if (d < 90 && d < best) { best = d; tx = hh.x; tz = hh.z; } }
    if (best > 1e8 && (c.bag || []).length < CBM.CB.bagMax && !(c.rollT > 0)) for (const b of CBM.CB.boxes) { if (b.t > 0) continue; const d = Math.hypot(b.x - c.x, b.z - c.z); if (d < 55 && d < best) { best = d; tx = b.x; tz = b.z; } }
    if (best > 1e8 && c.botTgt && CBM.CB.rule === 'camaleao') { best = 1; tx = c.botTgt[0]; tz = c.botTgt[1]; }
    if (best > 1e8 && CBM.CB.rule === 'aliens') for (const a of CBM.CB.aliens) { if (a.dead) continue; const d = Math.hypot(a.x - c.x, a.z - c.z); if (d < best) { best = d; tx = a.x; tz = a.z; } }
    if (best > 1e8) { for (const o of G.cars) { if (o === c || o.out || o.dead > 0 || CBM.hidden(o) || (CBM.CB.teams && o.team === c.team) || CBM.CB.noPvP) continue; const d = Math.hypot(o.x - c.x, o.z - c.z) * (o.me ? .8 : 1) * (o.hp < 40 ? .7 : 1); if (d < best) { best = d; tx = o.x + Math.cos(o.h) * o.v * .25; tz = o.z + Math.sin(o.h) * o.v * .25; } } }
    if (Math.abs(c.x) > A.AX - 22 || Math.abs(c.z) > A.AZ - 22) { const out = c.x * Math.cos(c.h) + c.z * Math.sin(c.h); if (out > 0) { tx = tx * .3; tz = tz * .3; } }
    let d = Math.atan2(tz - c.z, tx - c.x) - c.h; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    if (c.revT > 0) { c.revT -= dt; c.v = Math.max(REV * 1.2, c.v - BRK * dt); c.steer = -Math.sign(d || 1); }
    else { const target = vmax * c.skill * (Math.abs(d) > 1.6 ? .4 : 1); if (!inAir) c.v += (target > c.v ? ACC * S.acc * .9 : -BRK * .5) * dt; c.steer = clamp(d * 2.4, -1, 1); if (Math.abs(d) < .15 && best < 70 && Math.random() < dt * .4) useTurbo(c); }
  }
  const turn = c.steer * 3.2 * S.turn * clamp(Math.abs(c.v) / 16, 0, 1) * (1 - clamp(c.v / MAXV, 0, 1.3) * .22) * Math.sign(c.v || 1);
  c.h += turn * dt * (inAir ? .25 : 1) + (c.wob ? Math.sin(G.t * 11 + c.skill * 7) * c.wob * dt * clamp(c.v / 40, 0, 1) : 0);
  c.yawOff = lerp(c.yawOff, -c.steer * clamp(c.v / MAXV, 0, 1) * .16 * S.drift, Math.min(1, dt * 6));
  c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt; c.prog += Math.abs(c.v) * dt * .1;
  // muralha de livros: bate, perde embalo, amassa
  const ex = Math.abs(Math.cos(c.h)) * CAR_L / 2 + Math.abs(Math.sin(c.h)) * CAR_W / 2, ez = Math.abs(Math.sin(c.h)) * CAR_L / 2 + Math.abs(Math.cos(c.h)) * CAR_W / 2;
  const wall = (into) => { if (into > 8 && G.t - c.bump > .25) { c.bump = G.t; CBM.wallHit(c, into); if (c.me) { AU.sfx('bump', clamp(into / MAXV, .2, 1)); G.shake = .4 * clamp(into / MAXV, 0, 1); } } c.v *= .5; };
  if (c.x > A.AX - ex) { const i = Math.cos(c.h) * c.v; c.x = A.AX - ex; if (i > 0) { c.h = Math.atan2(Math.sin(c.h), -Math.cos(c.h) * .4); wall(i); } }
  if (c.x < -A.AX + ex) { const i = -Math.cos(c.h) * c.v; c.x = -A.AX + ex; if (i > 0) { c.h = Math.atan2(Math.sin(c.h), -Math.cos(c.h) * .4); wall(i); } }
  if (c.z > A.AZ - ez) { const i = Math.sin(c.h) * c.v; c.z = A.AZ - ez; if (i > 0) { c.h = Math.atan2(-Math.sin(c.h) * .4, Math.cos(c.h)); wall(i); } }
  if (c.z < -A.AZ + ez) { const i = -Math.sin(c.h) * c.v; c.z = -A.AZ + ez; if (i > 0) { c.h = Math.atan2(-Math.sin(c.h) * .4, Math.cos(c.h)); wall(i); } }
  CBM.platPush(c, () => wall(Math.abs(c.v))); if (CBM.CB.on) CBM.crateHits(c);
  for (const o of (W.colliders || [])) { if ((c.jy || 0) > 6) continue; const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), m = o.r + CAR_W * .7; if (d < m && d > .001) { c.x += dx / d * (m - d); c.z += dz / d * (m - d); if (Math.abs(c.v) > 20 && G.t - c.bump > .3) { c.bump = G.t; CBM.wallHit(c, Math.abs(c.v) * .7); if (c.me) AU.sfx('bump', .6); } c.v *= .6; } }
  if (c.flip != null) { c.flip += dt / .95; c.v *= Math.pow(.6, dt); if (c.flip >= 1) { c.flip = null; if (c.me) AU.sfx('bump', .9); } }
  spinWheels(c, dt); placeCar(c);
}
function respawnDesk(c) {
  const T = W.track, i = ((c.lastIdx ?? c.idx) - 25 + T.N) % T.N, q = T.S[i];
  Object.assign(c, { fall: null, fy: 0, fv: 0, tumble: 0, jy: 0, jv: 0, air: false, x: q.p.x, z: q.p.z, h: Math.atan2(q.t.z, q.t.x), idx: i, v: 20, blink: 1.6, flip: null, lastFrac: i / T.N });
  if (c.me) AU.sfx('respawn'); placeCar(c);
}
function spinWheels(c, dt) { (c.obj.userData.wheels || []).forEach(w => { const r = (w.userData && w.userData.r) || .58; w.rotation.z -= c.v * dt / r; if (w.userData && w.userData.steer) w.rotation.y = -c.steer * .45 * (w.userData.axle > 0 && w.position.x < 0 ? -1 : 1); }); }
// carrinho = cápsula (comprido e estreito): bate de lado, de frente e de quina sem entrar um no outro
function segClosest(ax, az, bx, bz, cx, cz, dx, dz) {
  const ux = bx - ax, uz = bz - az, vx = dx - cx, vz = dz - cz, wx = ax - cx, wz = az - cz, a = ux * ux + uz * uz, b = ux * vx + uz * vz, c = vx * vx + vz * vz, d = ux * wx + uz * wz, e = vx * wx + vz * wz, D = a * c - b * b;
  let s = D > 1e-6 ? clamp((b * e - c * d) / D, 0, 1) : 0, t = c > 1e-6 ? (b * s + e) / c : 0; if (t < 0) { t = 0; s = clamp(-d / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - d) / a, 0, 1); }
  return [ax + ux * s, az + uz * s, cx + vx * t, cz + vz * t];
}
function collideCars() {
  const cs = G.cars.filter(c => !c.net && c.fall == null && !(c.blink > 0)), hl = (CAR_L - CAR_W) / 2;
  for (let it = 0; it < 2; it++) for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j];
    if (G.kind === 'maker') { if (a.air || b.air) continue; const ds = b.ms - a.ms, dl = b.lat - a.lat; if (Math.abs(ds) < CAR_L && Math.abs(dl) < CAR_W * 1.05) { const ox = CAR_L - Math.abs(ds), oy = CAR_W * 1.05 - Math.abs(dl); if (oy < ox) { const p = oy / 2 * Math.sign(dl || 1); a.lat -= p; b.lat += p; } else { const p = ox / 2 * Math.sign(ds || 1); a.ms -= p; b.ms += p; const av = a.v; a.v = lerp(a.v, b.v, .5); b.v = lerp(b.v, av, .5); } if ((a.me || b.me) && G.t - (a.me ? a : b).bump > .3) { (a.me ? a : b).bump = G.t; AU.sfx('bump', .35); } } continue; }
    if (Math.abs(a.x - b.x) > CAR_L + 1 || Math.abs(a.z - b.z) > CAR_L + 1) continue;
    const fa = [Math.cos(a.h) * hl, Math.sin(a.h) * hl], fb = [Math.cos(b.h) * hl, Math.sin(b.h) * hl];
    const [px, pz, qx, qz] = segClosest(a.x - fa[0], a.z - fa[1], a.x + fa[0], a.z + fa[1], b.x - fb[0], b.z - fb[1], b.x + fb[0], b.z + fb[1]);
    const dx = qx - px, dz = qz - pz, d = Math.hypot(dx, dz), m = CAR_W * 1.02;
    if (d < m) { const nx = d > .001 ? dx / d : 1, nz = d > .001 ? dz / d : 0, p = (m - d) / 2; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; if (it === 0) { if (destroyOn()) CBM.ram(a, b, nx, nz); const av = a.v; a.v = lerp(a.v, b.v, .35); b.v = lerp(b.v, av, .35); if ((a.me || b.me) && G.t - (a.me ? a : b).bump > .3) { (a.me ? a : b).bump = G.t; AU.sfx('bump', .4); } } }
  }
}
// ficou parado tempo demais (preso no loop, enroscado): volta ao checkpoint anterior com embalo
function stuckCheck(c, dt) {
  if (c.net || c.done || c.out || c.dead > 0 || G.mode !== 'race' && G.mode !== 'cover') return;
  const wants = !c.me || gasOn(); c.stT = (c.stT || 0) + dt;
  if (c.stP == null || c.prog > c.stP + (G.kind === 'maker' ? 25 : G.kind === 'arena' ? 1.5 : 6)) { c.stP = c.prog; c.stT = 0; return; }
  if (!wants) { c.stT = Math.min(c.stT, 1); return; }
  if (c.stT > (G.kind === 'maker' ? 3.2 : G.kind === 'arena' ? (c.me ? 3 : 1.4) : 4.5)) { c.stT = 0; c.stP = null; if (G.kind === 'arena') { if (c.me) { c.h = Math.atan2(-c.z, -c.x); c.v = 25; toast('Desenroscando…', 900); } else c.revT = 1.1; return; } if (G.kind === 'maker') MK.checkpoint(G.path, c, mkEv); else respawnDesk(c); if (c.me) toast('Voltando ao checkpoint…', 1300); }
}
function onLap(c) {
  if (G.mode !== 'race' || c.lap < 1) { if (c.lap === 0) c.lapT0 = G.raceT; return; }
  const lt = G.raceT - c.lapT0; c.lapT0 = G.raceT; if (lt < c.best) c.best = lt;
  if (c.me) { AU.sfx('lap'); if (c.lap < CFG.laps) toast(c.lap === CFG.laps - 1 ? 'Última volta!' : `Volta ${c.lap + 1}`, 1400); }
  if (c.lap >= CFG.laps && !c.done) { c.done = true; c.finishT = G.raceT; G.finishers.push(c); if (c.me) finishRace(); }
}
// eventos da física Maker
function mkEv(k, c, x) {
  if (!c.me) { if (k === 'finish' && G.mode === 'race') { c.finishT = G.raceT; G.finishers.push(c); } return; }
  switch (k) {
    case 'pad': AU.sfx('pad'); G.fov = 1; break;
    case 'bump': AU.sfx('bump', x); G.shake = .3 * x; break;
    case 'air': if (!c.crash) AU.sfx('whoosh'); break;
    case 'flyoff': AU.sfx('skid', 1.5); toast('Rápido demais na curva!', 1300); break;
    case 'fall': AU.sfx('fall'); toast('Caiu!', 900); break;
    case 'crash': AU.sfx('bump', 1); G.shake = .8; break;
    case 'respawn': AU.sfx('respawn'); break;
    case 'finish': if (G.mode === 'race') { c.finishT = G.raceT; c.best = G.raceT; G.finishers.push(c); AU.sfx('lap'); finishRace(); } break;
  }
}
function stepMakerCar(c, dt, input) {
  turboTick(c, dt);
  let inp = input; if (!c.me) { inp = MK.botInput(G.path, c, c.st); if (inp.turbo) useTurbo(c); } else if (input.turbo) useTurbo(c);
  const wasAir = c.air, r = MK.stepMaker(G.path, c, dt, inp, c.st, mkEv);
  if (wasAir && !c.air && c.me) { AU.sfx('land'); G.shake = .4; }
  if (c.flip != null) { c.flip += dt / .95; c.v *= Math.pow(.6, dt); if (c.flip >= 1) c.flip = null; }
  c.steer = lerp(c.steer, inp.steer || 0, Math.min(1, dt * 10)); c.prog = c.ms; spinWheels(c, dt); syncXYZ(c); placeAny(c);
}

/* ---------------- câmera ---------------- */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3(), camUp = new THREE.Vector3(0, 1, 0);
function followCam(c, dt, mode) {
  W.cam.up.set(0, 1, 0);
  const fx = Math.cos(c.h), fz = Math.sin(c.h), cy = c.fy || 0;
  let want, look;
  if (G.kind === 'adv') return advCam(c, dt, mode);
  if (mode === 1) { want = tmp.set(c.x - fx * 26, 40, c.z - fz * 26); look = new THREE.Vector3(c.x + fx * 8, 0, c.z + fz * 8); }
  else if (mode === 2) { want = tmp.set(c.x - fx * 9, 2.6 + cy * 0, c.z - fz * 9); look = new THREE.Vector3(c.x + fx * 10, 1.4, c.z + fz * 10); }
  else if (mode === 3) { want = tmp.set(c.x - fz * 22 + fx * 2, 5 + (c.jy || 0), c.z + fx * 22 + fz * 2); look = new THREE.Vector3(c.x + fx * 4, 1.5 + (c.jy || 0), c.z + fz * 4); }
  else if (mode === 4) { want = tmp.set(c.x + fx * 16, 5 + (c.jy || 0), c.z + fz * 16); look = new THREE.Vector3(c.x - fx * 6, 1.4 + (c.jy || 0), c.z - fz * 6); }
  else { const back = 18 + clamp(c.v / MAXV, 0, 1.4) * 5, jy = c.jy || 0; want = tmp.set(c.x - fx * back, 9 + jy, c.z - fz * back); look = new THREE.Vector3(c.x + fx * 12, 1.2 + jy, c.z + fz * 12); }
  if (c.fall != null) { want.y += 10; look.set(c.x, cy, c.z); }
  const k = 1 - Math.pow(.004, dt); camPos.lerp(want, k); camLook.lerp(look, Math.min(1, k * 1.6));
  W.cam.position.copy(camPos); shake(dt); W.cam.lookAt(camLook);
}
function advCam(c, dt, mode) {
  const fx = Math.cos(c.h), fz = Math.sin(c.h), y = c.ry || 0, jy = c.air ? c.jy : 0; let want, look;
  if (mode === 1) { want = tmp.set(c.x - fx * 30, y + 46, c.z - fz * 30); look = new THREE.Vector3(c.x + fx * 14, y, c.z + fz * 14); }
  else if (mode === 2) { want = tmp.set(c.x - fx * 9, y + jy + 2.6, c.z - fz * 9); look = new THREE.Vector3(c.x + fx * 30, y + jy + 1.6, c.z + fz * 30); }
  else if (mode === 3) { want = tmp.set(c.x - fz * 22 + fx * 2, y + jy + 5, c.z + fx * 22 + fz * 2); look = new THREE.Vector3(c.x + fx * 4, y + jy + 1.5, c.z + fz * 4); }
  else if (mode === 4) { want = tmp.set(c.x + fx * 16, y + jy + 5, c.z + fz * 16); look = new THREE.Vector3(c.x - fx * 6, y + jy + 1.4, c.z - fz * 6); }
  else if (ADV.S.loop) { const back = 13.5 + clamp(c.v / MAXV, 0, 1.4) * 4; want = tmp.set(c.x - fx * back, y + jy * .6 + 5.2, c.z - fz * back); look = new THREE.Vector3(c.x + fx * 16, y + jy * .5 + 2.6, c.z + fz * 16); }
  else { const back = 19 + clamp(c.v / MAXV, 0, 1.4) * 6; want = tmp.set(c.x - fx * back, y + jy * .6 + 8.5, c.z - fz * back); look = new THREE.Vector3(c.x + fx * 20, y + jy * .5 + 2, c.z + fz * 20); }
  const k = camPos.distanceTo(want) > 160 ? 1 : 1 - Math.pow(.002, dt); camPos.lerp(want, k); camLook.lerp(look, Math.min(1, k * 1.6));
  W.cam.position.copy(camPos); shake(dt); W.cam.lookAt(camLook);
}
function shake(dt) { if (G.shake > 0) { W.cam.position.x += (Math.random() - .5) * G.shake; W.cam.position.y += (Math.random() - .5) * G.shake; G.shake *= Math.pow(.02, dt); } }
function makerCam(c, dt, mode) {
  const f = c.air ? c.Vel.clone().setY(c.Vel.y * .3).normalize() : new THREE.Vector3(1, 0, 0).applyQuaternion(c.Q), u = c.air ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 1, 0).applyQuaternion(c.Q);
  const upB = new THREE.Vector3(0, 1, 0).lerp(u, c.air ? 0 : .65).normalize();
  let want, look;
  if (mode === 1) { want = c.P.clone().addScaledVector(f, -22).add(new THREE.Vector3(0, 34, 0)); look = c.P.clone().addScaledVector(f, 8); upB.set(0, 1, 0); }
  else if (mode === 2) { want = c.P.clone().addScaledVector(f, -9).addScaledVector(u, 2.8); look = c.P.clone().addScaledVector(f, 10).addScaledVector(u, 1.2); }
  else { want = c.P.clone().addScaledVector(f, -19).addScaledVector(upB, 8); look = c.P.clone().addScaledVector(f, 9).addScaledVector(upB, 1); }
  if (c.dead > 0) { want = camPos.clone(); look = c.P.clone(); }
  const k = 1 - Math.pow(.0008, dt); camPos.lerp(want, k); camLook.lerp(look, Math.min(1, k * 1.4)); camUp.lerp(upB, k).normalize();
  W.cam.position.copy(camPos); W.cam.up.copy(camUp); shake(dt); W.cam.lookAt(camLook);
}
function snapCam(c) { if (G.kind === 'maker') { for (let i = 0; i < 30; i++) makerCam(c, .1, G.camMode); return; } followCam(c, 1, G.camMode); camPos.copy(tmp); W.cam.position.copy(camPos); }

/* ---------------- capa: corrida acontecendo, câmera de cinema ---------------- */
let coverShot = 0, coverT = 0;
function coverCam(dt) {
  W.cam.up.set(0, 1, 0);
  const lead = G.cars.slice().sort((a, b) => b.prog - a.prog)[0]; if (!lead) return;
  coverT += dt; if (coverT > 5.5) { coverT = 0; coverShot = (coverShot + 1) % 4; G.coverCar = G.cars[Math.floor(Math.random() * G.cars.length)]; }
  const c = G.coverCar || lead, fx = Math.cos(c.h), fz = Math.sin(c.h), nx = -fz, nz = fx, y = c.y || 0;
  let want, look = new THREE.Vector3(c.x, y + 1.3, c.z);
  if (coverShot === 0) want = new THREE.Vector3(c.x + fx * 11 + nx * 6, y + 2.2, c.z + fz * 11 + nz * 6);
  else if (coverShot === 1) want = new THREE.Vector3(c.x - fx * 15, y + 5.5, c.z - fz * 15);
  else if (coverShot === 2) want = new THREE.Vector3(c.x + nx * 12, y + 3.2, c.z + nz * 12);
  else { want = new THREE.Vector3(c.x * .4, 120, c.z * .4 + 110); look = new THREE.Vector3(0, 0, 0); }
  const k = coverT < .05 ? 1 : 1 - Math.pow(.05, dt); camPos.lerp(want, k); camLook.lerp(look, k); W.cam.position.copy(camPos); W.cam.lookAt(camLook);
}

/* ---------------- laço principal ---------------- */
let last = performance.now(), fpsT = 0, fpsN = 0, lowFps = 0;
const baseFov = () => (W.cam.aspect < .8 ? 58 : 42);
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; G.t += dt;
  if (G.mode === 'garage') return; // a oficina tem a própria imagem
  fpsT += dt; fpsN++; if (fpsT > 2) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (CFG.q === 'alta' && fps < 24 && !TEST) { if (++lowFps >= 2) { CFG.q = 'leve'; save(); W.setQuality('leve'); syncMenu(); toast('Deixei a imagem mais leve para rodar liso.'); } } else lowFps = 0; }
  if (!W.track && !G.path && G.kind !== 'arena' && G.kind !== 'adv') return;
  const me = G.cars.find(c => c.me);
  // 🎄 enfeites: pisca-pisca, gorro balançando, presentes caindo; passar em cima de presente dos outros = +10 moedas
  if (!G.paused) { XM.tick(dt); if (me && G.mode === 'race') { const n = XM.collect(me.obj); if (n) { CFG.money = (CFG.money || 0) + n * 10; save(); AU.sfx('coin'); toast(`🎁 Presente! +${n * 10} 🪙`, 1100); } } }
  if (G.mode === 'race' || G.mode === 'cover' || G.mode === 'count') {
    const input = { gas: gasOn(), brk: G.keys.brk, steer: clamp((G.keys.r ? 1 : 0) - (G.keys.l ? 1 : 0) + (CFG.steerMode === 'arrasto' ? G.steerA || 0 : 0), -1, 1), turbo: G.keys.turbo };
    const frozen = G.mode === 'count';
    if (G.kind === 'adv') { if (!frozen && !G.paused) { const pl = G.keys.pl && !G.plH, pr = G.keys.pr && !G.prH, it = G.keys.item && !G.itH; G.plH = !!G.keys.pl; G.prH = !!G.keys.pr; G.itH = !!G.keys.item; ADV.step(dt, Object.assign(input, { pl, pr, item: it })); netCars(dt); } }
    else if (!frozen && !G.paused) {
      const sub = G.kind === 'maker' ? 2 : 1;
      for (let s = 0; s < sub; s++) G.cars.forEach(c => { if (c.net) return; G.kind === 'maker' ? stepMakerCar(c, dt / sub, c.me ? input : null) : G.kind === 'arena' ? stepArenaCar(c, dt / sub, c.me ? input : null) : stepCar(c, dt / sub, c.me ? input : null); });
      if (G.keys.item && !G.itemHeld && me && G.mode === 'race') CBM.useItem(me); G.itemHeld = !!G.keys.item;
      if (G.keys.hook && me && G.mode === 'race') CBM.useHook(me);
      if (me && CBM.CB.rule === 'camaleao' && CBM.CB.ph && CBM.CB.ph.hider !== me && !me.item) { G.reload = (G.reload || 0) - dt; if (G.reload <= 0) { CBM.giveItem(me, 'tiro'); G.reload = .35; } }
      collideCars(); netCars(dt); G.cars.forEach(c => stuckCheck(c, dt));
    }
    if (!G.paused && G.kind !== 'adv') CBM.step(frozen ? 0 : dt);
    if (G.mode === 'race' && !G.paused && G.kind === 'adv') { G.raceT += dt; hud(); netSend(); if (ADV.S.over && !G.ending) { G.ending = true; finishAdventure(); } }
    if (G.mode === 'race' && !G.paused && G.kind !== 'adv') { G.raceT += dt; hud(); netSend(); if (G.kind === 'arena' && !G.ending && me) { const alive = G.cars.filter(c => !c.out), R = CBM.CB.rule, gaveUp = me.out && !CFG.spec; let end = false;
      if (R === 'pontos') end = G.cars.some(c => (c.pts || 0) >= G.ptsTarget) || G.raceT > G.limit;
      else if (R === 'aliens') end = G.raceT > G.limit || (alive.length === 0);
      else if (R === 'camaleao') end = CBM.CB.done;
      else if (R === 'equipes') end = gaveUp || new Set(alive.map(c => c.team)).size <= 1 || G.raceT > G.limit;
      else end = gaveUp || alive.length <= 1 || G.raceT > G.limit;
      if (end) { G.ending = true; finishRace(); } } }
    let camCar = me; if (me && me.out && CFG.spec && G.kind === 'arena') { const al = G.cars.filter(c => !c.out); camCar = al.sort((a, b) => ((b.pts || 0) - (a.pts || 0)) || ((b.lives || 0) - (a.lives || 0)) || (b.hp - a.hp))[0] || me; }
    $('spec').classList.toggle('hide', camCar === me || !me); if (camCar !== me) $('specN').textContent = camCar.name;
    if (me && G.mode !== 'cover') (G.kind === 'maker' ? makerCam : followCam)(camCar, dt, G.camMode); else coverCam(dt);
    AU.engine(me ? Math.abs(me.v) / (G.kind === 'maker' ? 130 : MAXV) : 0, !!me && G.mode !== 'cover' && !G.paused, me && G.kind === 'adv' && Math.abs(me.lat) > 27 ? 'grama' : null, { gas: gasOn(), slip: me ? (G.kind === 'adv' ? me.slip || 0 : Math.abs(me.steer || 0) * clamp(Math.abs(me.v) / MAXV, 0, 1) * (me.st.drift || 1) * .7 + (G.keys.brk && me.v > 30 ? .7 : 0)) : 0 });
  } else if (G.mode === 'edit') { edCam(dt); AU.engine(0, false); }
  else if (G.mode === 'over' || G.mode === 'intro') CBM.step(G.mode === 'over' ? dt : 0);
  else if (G.mode === 'medit') { mkCam(dt); AU.engine(0, false); }
  // lente abre no turbo
  G.fov = Math.max(0, (G.fov || 0) - dt * .8); const tf = baseFov() + (me && me.turboT > 0 ? 9 : 0) + G.fov * 6; if (Math.abs(W.cam.fov - tf) > .05) { W.cam.fov = lerp(W.cam.fov, tf, Math.min(1, dt * 5)); W.cam.updateProjectionMatrix(); }
  if (G.path && G.path.boosters) G.path.boosters.forEach(b => (b.userData.spin || []).forEach(w => w.rotation.y += dt * 25));
  G.cars.forEach(c => c.obj.userData.update && c.obj.userData.update(W.cam));
  if (W.lights) W.lights.userData.bulbs.forEach((b, i) => b.material.emissiveIntensity = 1.5 + Math.sin(G.t * 3 + i * 1.7) * 1.2);
  const focusOn = me && G.mode !== 'cover' ? me : (G.coverCar || G.cars[0]);
  const fd = G.mode === 'edit' || G.mode === 'medit' ? W.cam.position.length() : focusOn ? W.cam.position.distanceTo(tmp.set(focusOn.x, (focusOn.y || 0) + 1.2, focusOn.z)) : 40;
  W.aperture = G.mode === 'race' || G.mode === 'count' ? .0007 : .0018;
  if (G.cars.length && !G.paused && (G.mode === 'race' || G.mode === 'over' || G.mode === 'cover')) DMG.step(G.cars, dt, { hpOn: CBM.CB.on || G.kind === 'adv', noDent: G.mode === 'cover', onScrape: n => AU.sfx('skid', .6 + n * .3) });
  W.render(fd, G.mode === 'edit' || G.mode === 'medit' || G.mode === 'aedit');
}

/* ---------------- HUD e controles ---------------- */
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
function hud() {
  const me = G.cars.find(c => c.me); if (!me) return; hudMiniMap(me);
  if (G.kind === 'adv') return advHud(me);
  if (G.kind === 'arena') { const R = CBM.CB.rule; $('hLap').textContent = R === 'aliens' ? `👽 ${me.pts || 0} · ${Math.max(0, Math.ceil(G.limit - G.raceT))}s` : R === 'camaleao' ? `🦎 ${me.pts || 0} pts${CBM.CB.ph ? ' · ' + Math.max(0, Math.ceil(CBM.CB.ph.t)) + 's' : ''}` : R === 'equipes' ? `🔵 ${G.cars.filter(c => !c.out && c.team === 0).length} × ${G.cars.filter(c => !c.out && c.team === 1).length} 🔴` : R === 'pontos' ? `🎯 ${me.pts || 0}/${G.ptsTarget || CFG.pts}` : `${R === 'subita' ? '☠️' : '💠' + (me.lives || 0)} · restam ${G.cars.filter(c => !c.out).length}`; } else $('hLap').textContent = G.kind === 'maker' ? `${Math.round(clamp(me.ms / Math.max(1, G.path.fin), 0, 1) * 100)}% da pista` : `Volta ${clamp(me.lap + 1, 1, CFG.laps)}/${CFG.laps}`; $('hTime').textContent = fmt(G.raceT);
  const order = G.kind === 'arena' ? G.cars.slice().sort((a, b) => CBM.CB.rule === 'pontos' ? (b.pts || 0) - (a.pts || 0) : (a.out - b.out) || ((b.lives || 0) - (a.lives || 0)) || (b.hp - a.hp)) : G.cars.slice().sort((a, b) => (b.done - a.done) || (a.done && b.done ? a.finishT - b.finishT : b.prog - a.prog)); $('pos').textContent = (order.indexOf(me) + 1) + 'º';
  // velocímetro em escala 1:64 (km/h de carro de verdade)
  const kmh = Math.round(Math.abs(me.v) * 2.3), mx = G.kind === 'maker' ? 420 : 300; $('spN').textContent = kmh; $('spA').style.setProperty('--p', clamp(kmh / mx, 0, 1));
  $('spd').classList.toggle('hot', me.turboT > 0 || me.pad > 0);
  const dOn = CBM.CB.on; $('hpB').classList.toggle('hide', !dOn); $('kI').classList.toggle('hide', !dOn);
  if (dOn) { const hp = Math.max(0, me.hp ?? 100); $('hpB').style.setProperty('--p', hp / 100); $('hpB').classList.toggle('low', hp < 35); $('hpN').textContent = Math.ceil(hp); const ic = G.rollShow ? CBM.ITEMS[G.rollShow].e : me.item ? CBM.ITEMS[me.item].e : ''; bagUI(me); $('kI').textContent = ic || '·'; $('kI').classList.toggle('ready', !!me.item); $('kI').classList.toggle('roll', !!G.rollShow); $('hpB').classList.toggle('sh', me.shield > 0); $('coinB').classList.remove('hide'); $('kH').classList.toggle('hide', !me.hookAtt); if (me.hookAtt) { $('kH').textContent = CBM.HOOKS[me.hookAtt].e; $('kH').style.setProperty('--c', me.hookCd > 0 ? 1 - me.hookCd / CBM.HOOKS[me.hookAtt].cd : 1); } if ($('coinN').textContent != (me.coins || 0)) { $('coinN').textContent = me.coins || 0; $('coinB').classList.remove('bump'); void $('coinB').offsetWidth; $('coinB').classList.add('bump'); } }
  else { $('coinB').classList.add('hide'); $('kH').classList.add('hide'); }
  const kt = $('kT'); kt.classList.toggle('hide', !me.st.turbo.mult); kt.style.setProperty('--c', me.turboT > 0 ? 1 : me.turboC); kt.classList.toggle('ready', me.turboC >= 1 && !(me.turboT > 0)); kt.classList.toggle('on', me.turboT > 0);
}
// mini mapa do percurso (liga/desliga no 🗺): aventura, mundo doce e pistas da mesa
const MM = { key: null, bg: null };
function hudMiniMap(me) {
  const cv = $('miniMap'), on = CFG.miniMap !== false && ['race', 'count'].includes(G.mode) && G.kind !== 'arena'; cv.classList.toggle('hide', !on); $('hMap').classList.toggle('on', CFG.miniMap !== false); if (!on) return;
  let pts, cars, cops = [], fin = null, cps = [], loop = true;
  if (G.kind === 'adv') { const d = ADV.mapData(); if (!d) return; pts = d.pts; cars = d.cars; cops = d.cops; fin = d.fin; cps = d.cps; loop = d.loop; }
  else { const T = W.track || (G.path && { S: G.path.S }); if (!T || !T.S) return; const st = Math.max(1, Math.floor(T.S.length / 300)); pts = []; for (let i = 0; i < T.S.length; i += st) pts.push([T.S[i].p.x, T.S[i].p.z]); cars = G.cars.map(c => ({ x: c.x, z: c.z, me: !!c.me, col: c.col, done: c.done })); }
  const W0 = cv.width, H0 = cv.height, g = cv.getContext('2d'), key = pts.length + ':' + pts[0][0].toFixed(1) + ':' + G.kind;
  if (MM.key !== key) { MM.key = key; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const sc = Math.min((W0 - 44) / Math.max(1, x1 - x0), (H0 - 44) / Math.max(1, z1 - z0)); MM.tf = (x, z) => [W0 / 2 + (x - (x0 + x1) / 2) * sc, H0 / 2 + (z - (z0 + z1) / 2) * sc];
    const b = document.createElement('canvas'); b.width = W0; b.height = H0; const bg = b.getContext('2d'); bg.lineJoin = bg.lineCap = 'round';
    [[9, 'rgba(0,0,0,.55)'], [5, '#f2efe6']].forEach(([w, c]) => { bg.lineWidth = w; bg.strokeStyle = c; bg.beginPath(); pts.forEach((p, i) => { const [x, y] = MM.tf(p[0], p[1]); i ? bg.lineTo(x, y) : bg.moveTo(x, y); }); if (loop) bg.closePath(); bg.stroke(); }); MM.bg = b; }
  g.clearRect(0, 0, W0, H0); g.save(); g.beginPath(); g.arc(W0 / 2, H0 / 2, W0 / 2 - 2, 0, 7); g.clip(); g.drawImage(MM.bg, 0, 0);
  const dot = (x, z, r, c, ring) => { const [a, b] = MM.tf(x, z); g.beginPath(); g.arc(a, b, r, 0, 7); g.fillStyle = c; g.fill(); if (ring) { g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); } };
  cps.forEach(p => dot(p[0], p[1], 4, '#2a6fd1')); if (fin) { const [a, b] = MM.tf(fin[0], fin[1]); g.font = '16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏁', a, b); }
  cops.forEach(c => dot(c.x, c.z, 5, (Math.floor(performance.now() / 250) % 2) ? '#ff3030' : '#3060ff'));
  cars.filter(c => !c.me).forEach(c => dot(c.x, c.z, 5, c.col || '#ffb21a', false)); const m = cars.find(c => c.me); if (m) dot(m.x, m.z, 7, '#ffd23a', true);
  g.restore();
}
$('hMap').onclick = () => { CFG.miniMap = CFG.miniMap === false; save(); AU.sfx('tap'); toast(CFG.miniMap ? '🗺 Mini mapa ligado' : 'Mini mapa desligado', 900); };
function advHud(me) {
  const st = ADV.S.st, sh = ADV.nearShop(me), rk = ADV.remainKm(me);
  $('hLap').textContent = ADV.S.loop ? `VOLTA ${ADV.lapOf(me)}/${ADV.S.laps}` : `🏁 ${rk >= 1 ? rk.toFixed(2).replace('.', ',') + ' km' : Math.round(rk * 1000) + ' m'}`; $('hTime').textContent = fmt(G.raceT);
  const ord = ADV.order(); $('pos').textContent = (ord.indexOf(me) + 1) + 'º' + (ADV.S.loop ? '/' + ord.length : '');
  const kmh = Math.round(Math.abs(me.v) * 2.3); $('spN').textContent = kmh; $('spA').style.setProperty('--p', clamp(kmh / 300, 0, 1)); $('spd').classList.toggle('hot', me.turboT > 0);
  const hp = Math.max(0, me.hp); $('hpB').classList.remove('hide'); $('hpB').style.setProperty('--p', hp / 100); $('hpB').classList.toggle('low', hp < 35); $('hpN').textContent = Math.ceil(hp);
  $('coinB').classList.remove('hide'); const cn = me.wrecks * 50 + (me.bonus || 0); if ($('coinN').textContent != cn) $('coinN').textContent = cn;
  const kt = $('kT'); kt.classList.toggle('hide', !me.st.turbo.mult); kt.style.setProperty('--c', me.turboT > 0 ? 1 : me.turboC); kt.classList.toggle('ready', me.turboC >= 1 && !(me.turboT > 0)); kt.classList.toggle('on', me.turboT > 0);
  // barra da estrada: você, os rivais, mecânicos e a chegada
  const bar = $('advBar'); if (bar) { const P0 = c => (ADV.progress(c) * 100).toFixed(1) + '%'; if (!bar.dataset.ok) { bar.dataset.ok = 1; const pc = v => ((v - ADV.S.start0) / (ADV.S.fin - ADV.S.start0) * 100).toFixed(1) + '%'; bar.innerHTML = `<i class="ab-l"></i>${ADV.S.shops.map(m => `<em style="left:${pc(m.s)}">🔧</em>`).join('')}${ADV.S.cps.map(c => `<em class="cp" style="left:${pc(c.s)}">🚩</em>`).join('')}<em style="left:100%">🏁</em>` + ADV.S.cars.map((c, k) => `<b data-k="${k}" class="${c.me ? 'me' : ''}"></b>`).join(''); } bar.querySelectorAll('b').forEach(b => { const c = ADV.S.cars[+b.dataset.k]; b.style.left = P0(c); b.classList.toggle('x', !!c.wreck); }); }
  if (ADV.S.loop) { const bag = me.bag || [], sel = me.sel || 0, key = bag.join(',') + '|' + sel, el = $('advBag'); if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = Array.from({ length: ADV.BAG_MAX }, (_, i) => `<button class="${i === sel && bag[i] ? 'on' : ''}" data-b="${i}" aria-label="Item ${i + 1}">${bag[i] ? ADV.KITEMS[bag[i]][0] : ''}</button>`).join(''); el.querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.stopPropagation(); AU.sfx('tap'); ADV.selectItem(me, +b.dataset.b); }); } const ki = $('kI'); ki.textContent = bag[sel] ? ADV.KITEMS[bag[sel]][0] : '🎁'; ki.classList.toggle('ready', !!bag.length); ki.classList.remove('hide'); }
  const tip = $('advTip'); let t = ''; if (me.wreck) t = '💥 Carro destruído'; else if (sh && sh.at) t = me.hp < 100 ? (Math.abs(me.v) < 7 ? `🔧 Consertando… ${Math.ceil(me.hp)}%` : '🔧 Pare na faixa amarela para consertar') : '🔧 Carro inteiro'; else if (sh && me.hp < 70 && sh.d < 320) t = `🔧 Mecânico em ${sh.d} m → encoste à direita`; else if (me.freeT > 0) t = `🚔 Passe livre: ${Math.ceil(me.freeT)} s`; else if (me.copNear) t = '🚓 Polícia por perto! Não fique devagar do lado dela'; else if (me.angryNear) t = '😠 Rival com raiva atrás de você';
  tip.textContent = t; tip.classList.toggle('hide', !t);
}
/* ---------------- controles: posição dos botões e direção por arrasto ---------------- */
// acelerador automático: escolhido no menu antes da corrida; o botão A AUTO liga/desliga durante a corrida
// pergunta na tela, antes da largada, se quer o acelerador automático (online não segura a largada)
function askAuto() { setAuto(!!CFG.autoGas, true); if (TEST) return Promise.resolve();
  const p = $('pAuto'), yes = $('paYes'), no = $('paNo'); $('paNet').classList.toggle('hide', !G.online);
  yes.classList.toggle('p', !!CFG.autoGas || CFG.autoGas === undefined); no.classList.toggle('p', CFG.autoGas === false);
  panel('pAuto'); AU.sfx('ui');
  return new Promise(res => { const pick = on => { AU.init(); AU.sfx('tap'); CFG.autoGas = on; save(); setAuto(on, true); panel('pAuto', false); G.askAuto = null; res(); };
    yes.onclick = () => pick(true); no.onclick = () => pick(false); G.askAuto = () => { panel('pAuto', false); G.askAuto = null; res(); };
    if (G.online) res(); }); }
function gasOn() { return !!G.keys.gas || (!!G.autoGas && !G.keys.brk); }
function setAuto(on, quiet) { G.autoGas = !!on; const el = $('kA'); if (el) { el.classList.toggle('act', G.autoGas); el.setAttribute('aria-checked', G.autoGas ? 'true' : 'false'); }
  if (!quiet) { AU.sfx('tap'); toast(G.autoGas ? 'Acelerador automático ligado' : 'Acelerador automático desligado', 1100); } }
const PAD_IDS = ['kL', 'kR', 'kG', 'kB', 'kT', 'kI', 'kH', 'kPL', 'kPR', 'kA'];
function applyPads() {
  document.body.classList.toggle('drag', CFG.steerMode === 'arrasto'); $('ctl').style.setProperty('--ps', CFG.padScale || 1);
  const P = CFG.padPos || {}; PAD_IDS.forEach(id => { const el = $(id), p = P[id]; if (!el) return; if (p) Object.assign(el.style, { position: 'fixed', left: (p[0] * 100).toFixed(2) + 'vw', top: (p[1] * 100).toFixed(2) + 'vh', right: 'auto', bottom: 'auto' }); else ['position', 'left', 'top', 'right', 'bottom'].forEach(k => el.style[k] = ''); });
}
function openPadEditor() {
  const hudWasHidden = $('hud').classList.contains('hide'); $('hud').classList.remove('hide'); document.body.classList.add('padedit'); const pos = Object.assign({}, CFG.padPos || {});
  let bar = $('padBar'); if (!bar) { bar = document.createElement('div'); bar.id = 'padBar'; document.body.appendChild(bar); }
  const draw = () => { bar.innerHTML = `<b>🕹️ Arraste os botões para onde ficar melhor</b><div class="row"><label>Tamanho <input type="range" id="pbS" min=".75" max="1.4" step=".05" value="${CFG.padScale || 1}"></label><button class="btn" id="pbR">Padrão</button><button class="btn p" id="pbOk">Salvar</button></div>`;
    $('pbS').oninput = e => { CFG.padScale = +e.target.value; $('ctl').style.setProperty('--ps', CFG.padScale); };
    $('pbR').onclick = () => { AU.sfx('tap'); CFG.padPos = {}; CFG.padScale = 1; Object.keys(pos).forEach(k => delete pos[k]); applyPads(); draw(); };
    $('pbOk').onclick = () => { AU.sfx('ui'); CFG.padPos = pos; save(); applyPads(); document.body.classList.remove('padedit'); bar.remove(); if (hudWasHidden) $('hud').classList.add('hide'); toast('Botões salvos ✓', 1200); }; };
  draw(); applyPads();
  PAD_IDS.forEach(id => { const el = $(id); if (!el || el._ed) return; el._ed = true;
    el.addEventListener('pointerdown', e => { if (!document.body.classList.contains('padedit')) return; e.stopPropagation(); const r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; try { el.setPointerCapture(e.pointerId); } catch (x) { }
      const mv = ev => { const x = clamp(ev.clientX - ox, 0, innerWidth - r.width), y = clamp(ev.clientY - oy, 0, innerHeight - r.height); Object.assign(el.style, { position: 'fixed', left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' }); pos[id] = [x / innerWidth, y / innerHeight]; };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }, true); });
}
// direção por arrasto: dedo no lado esquerdo, arrasta para os lados
{ let pid = null, x0 = 0; const knob = () => $('steerK');
  addEventListener('pointerdown', e => { if (CFG.steerMode !== 'arrasto' || !['race', 'count'].includes(G.mode) || document.body.classList.contains('padedit')) return; if (e.target.closest && e.target.closest('.pad,.ib,.panel,button,#padBar,input')) return; if (e.clientX > innerWidth * .6) return; pid = e.pointerId; x0 = e.clientX; G.steerA = 0; const k = knob(); k.style.left = x0 + 'px'; k.style.top = e.clientY + 'px'; k.classList.add('on'); k.style.setProperty('--d', '0px'); AU.init(); });
  addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const d = clamp(e.clientX - x0, -80, 80); G.steerA = d / 70; knob().style.setProperty('--d', d + 'px'); });
  const end = e => { if (e.pointerId !== pid) return; pid = null; G.steerA = 0; knob().classList.remove('on'); }; addEventListener('pointerup', end); addEventListener('pointercancel', end); }
// botões multitoque: cada dedo é independente, dá para deslizar o dedo de um botão para outro
// e o turbo/item/soco funcionam sem soltar o acelerador (deslize até ele, ou deslize para cima / toque duas vezes no ▲)
const PADK = { kL: 'l', kR: 'r', kG: 'gas', kB: 'brk', kT: 'turbo', kI: 'item', kH: 'hook', kPL: 'pl', kPR: 'pr' }, PTR = new Map(), PULSE = new Set(['turbo', 'item', 'hook', 'pl', 'pr']);
const padSync = () => { const held = new Set(); PTR.forEach(p => { p.keys.forEach(k => held.add(k)); }); Object.entries(PADK).forEach(([id, k]) => { if (PULSE.has(k) && G.pulse && G.pulse[k] > performance.now()) held.add(k); G.keys[k] = held.has(k); const el = $(id); el && el.classList.toggle('on', held.has(k)); }); };
const pulse = k => { G.pulse = G.pulse || {}; G.pulse[k] = performance.now() + 170; padSync(); setTimeout(padSync, 190); };
const padAt = (x, y) => { const el = document.elementFromPoint(x, y); const p = el && el.closest && el.closest('.pad'); return p && PADK[p.id] && !p.classList.contains('hide') ? p.id : null; };
let lastGasTap = 0;
addEventListener('pointerdown', e => { if (document.body.classList.contains('padedit')) return; const p = e.target && e.target.closest && e.target.closest('#kA'); if (!p) return; e.preventDefault(); AU.init(); setAuto(!G.autoGas); }, { passive: false });
addEventListener('pointerdown', e => { if (document.body.classList.contains('padedit')) return; const id = e.target && e.target.closest && e.target.closest('.pad') && e.target.closest('.pad').id; if (!id || !PADK[id]) return; e.preventDefault(); AU.init();
  const k = PADK[id], rec = { id, keys: new Set([k]), y0: e.clientY, gas: k === 'gas' }; PTR.set(e.pointerId, rec);
  if (k === 'gas') { const now = performance.now(); if (now - lastGasTap < 280) pulse('turbo'); lastGasTap = now; }
  padSync(); }, { passive: false });
addEventListener('pointermove', e => { const rec = PTR.get(e.pointerId); if (!rec) return; const id = padAt(e.clientX, e.clientY);
  if (rec.gas && rec.y0 - e.clientY > 46 && !rec.swiped) { rec.swiped = true; pulse('turbo'); }
  if (!id || id === rec.id) return; const k = PADK[id]; rec.id = id;
  if (rec.gas && PULSE.has(k)) { pulse(k); return; } // passou pelo turbo/item/soco com o acelerador: aciona e continua acelerando
  rec.keys = new Set(rec.gas && k !== 'brk' ? ['gas', k] : [k]); if (k === 'brk' || k === 'l' || k === 'r') rec.gas = false; padSync(); });
const padEnd = e => { if (!PTR.has(e.pointerId)) return; PTR.delete(e.pointerId); padSync(); }; addEventListener('pointerup', padEnd); addEventListener('pointercancel', padEnd);
function bindPad() { }
[['kL', 'l'], ['kR', 'r'], ['kG', 'gas'], ['kB', 'brk'], ['kT', 'turbo'], ['kI', 'item'], ['kH', 'hook'], ['kPL', 'pl'], ['kPR', 'pr']].forEach(a => bindPad(...a));
const KM = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'gas', w: 'gas', ArrowDown: 'brk', s: 'brk', ' ': 'brk', t: 'turbo', Shift: 'turbo', e: 'item', f: 'item', Enter: 'item', g: 'hook', q: 'hook', z: 'pl', x: 'pr' };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'v') $('hCam0').click(); const k = KM[e.key]; if (k) { G.keys[k] = true; AU.init(); e.preventDefault(); } if (e.key === 'c') $('hCam').click(); if (e.key === 'u' && !e.repeat && ['race', 'count'].includes(G.mode)) setAuto(!G.autoGas); if (e.key === 'Escape' && G.mode === 'race') $('hPause').click(); });
addEventListener('keyup', e => { const k = KM[e.key]; if (k) G.keys[k] = false; });
$('hCam').onclick = () => { G.camMode = (G.camMode + 1) % (G.kind === 'maker' ? 3 : 5); AU.sfx('tap'); toast(['Câmera atrás (clássica)', 'Câmera de cima', 'Câmera no chão', 'Câmera de lado', 'Câmera de frente'][G.camMode], 1100); $('hCam0').classList.toggle('hide', !G.camMode); };
$('hCam0').onclick = () => { G.camMode = 0; AU.sfx('tap'); $('hCam0').classList.add('hide'); toast('Câmera clássica', 900); };
$('hPause').onclick = () => { if (G.mode !== 'race') return; if (!G.online) G.paused = true; AU.sfx('tap'); panel('pPause'); $('pzRe').classList.toggle('hide', !!G.online && NET.role !== 'host'); };
$('pzGo').onclick = () => { panel('pPause', false); G.paused = false; };
$('pzRe').onclick = () => { panel('pPause', false); G.paused = false; if (G.kind === 'adv') startAdventure(ADV.S.i); else if (G.online) netRestart(); else startRace(true); };
$('pzMenu').onclick = () => { panel('pPause', false); G.paused = false; if (G.online) { NET.bye(); G.online = false; } toMenu(); };

/* ---------------- corrida ---------------- */
async function startRace(again, list) {
  panel('pRes', false); G.mode = 'boot'; GR.closeGarage(); document.body.classList.remove('adv', 'sweet'); if (G.kind === 'adv') { ADV.clear(); curTrack = null; }
  const t = G.online ? G.onlineTrack : getTrack(CFG.track);
  if (!again && !G.online && (isArena(t) || CFG.mode === 'destruir') && !isMaker(t)) { const go = await openShop(true); if (!go) { G.mode = 'cover'; return; } }
  if (!curTrack || curTrack.id !== t.id || again === 'rebuild' || G.online) buildTrackFrom(t);
  if (list) await spawnList(list); else await spawnCars(CFG.car, 4);
  G.finishers = []; G.raceT = 0; G.keys = {}; setAuto(!!CFG.autoGas, true); if (!again) G.camMode = CFG.cam || 0; G.ending = false; G.rollShow = null;
  const RULE = G.online ? G.netRule || 'derby' : CFG.amode; CBM.clear(); G.limit = { pontos: 300, aliens: 150, camaleao: 999 }[RULE] || (CFG.btime || 3) * 60; if (G.online) G.ptsTarget = G.netPts || 5; else G.ptsTarget = CFG.pts; CBM.CB.bagMax = CFG.bag || 3; CBM.CB.vib = CFG.vib !== false;
  if (destroyOn()) { CBM.setup(G, G.kind === 'arena' ? 'arena' : 'desk', { toast, voice: CFG.voz && CFG.snd, rule: G.kind === 'arena' ? (G.online ? G.netRule || 'derby' : CFG.amode) : 'corrida', target: CFG.pts, up: CFG.up, inv: CFG.inv, onSpend: () => { save(); invUI(); }, ramp: G.kind === 'desk' && G.pads && G.pads.length ? (G.pads[0].i1 + 6) % W.track.N : null }); G.cars.forEach(c => CBM.carInit(c)); CBM.CB.onRespawn = c => { if (G.kind === 'desk') respawnDesk(c); else arenaRespawn(c); }; }
  else G.cars.forEach(c => { c.hp = 100; c.out = false; c.dead = 0; });
  if (G.pitMesh) G.pitMesh.visible = !!(CBM.CB.on && G.kind === 'desk');
  const me = G.cars.find(c => c.me);
  $('menu').classList.add('off'); $('ed').classList.add('hide'); $('edTop').classList.add('hide'); $('mk').classList.add('hide');
  invUI(); $('hCam0').classList.toggle('hide', !G.camMode);
  if (CBM.CB.on) { const myKey = NET.role === 'host' ? 'host' : NET.me(); CBM.CB.net = G.online ? { emit: e => NET.emit(e), keyOf: c => c.me ? myKey : c.net ? c.net : 'bot' + c.botIdx } : null; G.evSeen = {}; }
  if (CBM.CB.on && !TEST && !G.online) { $('menu').classList.add('off'); $('menu').classList.add('hide'); hud(); await introCam(me); snapCam(me); }
  else if (!again && G.kind !== 'maker') { // mergulho da capa até atrás do carrinho
    AU.sfx('whoosh'); const from = W.cam.position.clone(), fl = camLook.clone(); followCam(me, 1, G.camMode); const to = camPos.clone(), tl = camLook.clone();
    G.mode = 'fly'; const t0 = performance.now();
    await new Promise(res => { const f = () => { const k = Math.min(1, (performance.now() - t0) / (TEST ? 100 : 1600)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; W.cam.position.lerpVectors(from, to, e).y += Math.sin(Math.PI * k) * 30; camLook.lerpVectors(fl, tl, e); W.cam.lookAt(camLook); if (k < 1) requestAnimationFrame(f); else res(); }; f(); });
  } else snapCam(me);
  camPos.copy(W.cam.position);
  $('menu').classList.add('hide'); $('hud').classList.remove('hide'); hud();
  G.mode = 'count'; await askAuto();
  for (const n of ['3', '2', '1', 'JÁ!']) { const c = $('count'); c.textContent = n; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); AU.sfx('beep', n === 'JÁ!'); await new Promise(r => setTimeout(r, TEST ? 60 : 900)); if (n === '1') G.mode = 'race'; }
  G.mode = 'race'; if (G.askAuto) G.askAuto(); if (me) AU.rev(); if (CBM.CB.on) { CBM.startModes(); CBM.cheer(.9); if (CBM.CB.rule !== 'camaleao') CBM.announce('FIGHT!', 'Fight!'); }
}
function finishRace() {
  setTimeout(() => {
    if (G.mode !== 'race') return;
    const est = c => G.kind === 'arena' ? 0 : G.kind === 'maker' ? G.raceT + Math.max(0, G.path.fin - c.ms) / 80 : G.raceT + (CFG.laps * W.track.N - c.prog) / W.track.N * 9;
    G.cars.forEach(c => { if (!c.done) { c.done = true; c.finishT = c.net && c.netFin > 0 ? c.netFin : est(c); G.finishers.push(c); } else if (c.net && c.netFin > 0) c.finishT = c.netFin; });
    if (G.kind === 'arena') { G.finishers = G.cars.slice().sort((a, b) => ['pontos', 'aliens', 'camaleao'].includes(CBM.CB.rule) ? ((b.pts || 0) - (a.pts || 0)) || (b.hp - a.hp) : (a.out - b.out) || (a.out ? (b.outT || 0) - (a.outT || 0) : ((b.lives || 0) - (a.lives || 0)) || b.hp - a.hp)); G.finishers.forEach(c => c.finishT = c.out ? c.outT || 0 : G.raceT); }
    else G.finishers.sort((a, b) => a.finishT - b.finishT);
    if (G.kind === 'arena' && CBM.CB.rule === 'equipes') { const tw = [0, 1].map(t => G.cars.filter(c => c.team === t && !c.out).length + G.cars.filter(c => c.team === t).reduce((s, c) => s + (c.kills || 0), 0) * .01); G.winTeam = tw[0] >= tw[1] ? 0 : 1; G.finishers.sort((a, b) => (a.team === G.winTeam ? 0 : 1) - (b.team === G.winTeam ? 0 : 1) || (b.kills || 0) - (a.kills || 0)); }
    const me = G.cars.find(c => c.me), pos = G.finishers.indexOf(me) + 1; let earned = 0; if (CBM.CB.on && me) { earned = (me.coins || 0) + [120, 60, 30, 10][pos - 1] + (me.kills || 0) * 15; CFG.money = (CFG.money || 0) + earned; save(); }
    AU.sfx(pos === 1 ? 'win' : 'lose');
    const key = 'best_' + (curTrack && curTrack.id), prev = CFG[key]; let rec = false; if (!G.online && G.kind !== 'arena' && !CBM.CB.on && (!prev || me.finishT < prev)) { CFG[key] = me.finishT; save(); rec = true; }
    const host = !G.online || NET.role === 'host';
    $('resBox').innerHTML = `<p class="bigpos">${pos}º</p><h2 style="text-align:center">${G.kind === 'arena' && CBM.CB.rule === 'equipes' ? (me.team === G.winTeam ? 'Sua equipe venceu! 🏆' : 'A outra equipe venceu') : pos === 1 ? 'Vitória!' : pos === 2 ? 'Quase lá!' : 'Bora de novo!'}</h2>
      <div class="res">${G.finishers.map((c, i) => `<div class="pl${c.me ? ' me' : ''}"><span>${i + 1}º ${esc(c.name)}${c.team != null && CBM.CB.teams ? (c.team ? ' 🔴' : ' 🔵') : ''}${c.net ? ' 🌐' : c.bot ? ' 🤖' : ''}${CBM.CB.on && c.kills ? ` · 💥${c.kills}` : ''}</span><span>${G.kind === 'arena' ? (['pontos', 'aliens', 'camaleao'].includes(CBM.CB.rule) ? (c.pts || 0) + ' pts' + (i === 0 ? ' 🏆' : '') : c.out ? 'destruído ' + fmt(c.finishT) : '💠' + (c.lives || 0) + ' ♥ ' + Math.ceil(c.hp) + (i === 0 ? ' 🏆' : '')) : fmt(c.finishT)}</span></div>`).join('')}</div>
      ${G.kind === 'arena' ? `<p style="text-align:center">Você destruiu <b>${me.kills || 0}</b> carrinho(s) · sobreviveu <b>${fmt(me.out ? me.outT || 0 : G.raceT)}</b></p>` : `<p style="text-align:center">${G.kind === 'maker' ? 'Tempo' : 'Melhor volta'}: <b>${fmt(me.best < 1e8 ? me.best : me.finishT)}</b>${rec && !G.online ? ` · recorde da pista: <b>${fmt(CFG[key])}</b>` : ''}${CBM.CB.on ? ` · 💥 ${me.kills || 0}` : ''}</p>`}
      ${earned ? `<p style="text-align:center;font-size:18px">Você ganhou <b style="color:#ffd23a">+${earned} 🪙</b> · total <b>${CFG.money} 🪙</b></p>` : ''}
      <div class="row">${host ? '<button class="btn p" id="rAgain">Correr de novo</button>' : '<p style="flex:1;text-align:center">Esperando quem abriu a mesa…</p>'}<button class="btn" id="rMenu">${G.online ? 'Sair da mesa' : 'Menu'}</button></div>`;
    panel('pRes'); $('rAgain') && ($('rAgain').onclick = () => { AU.sfx('ui'); G.online ? netRestart() : startRace(true); }); $('rMenu').onclick = () => { panel('pRes', false); if (G.online) { NET.bye(); G.online = false; } toMenu(); };
    G.mode = 'over';
  }, G.kind === 'maker' ? 1600 : 900);
}

/* ---------------- 🛣️ Aventura (tipo Road Rash) ---------------- */
const advCfg = () => (CFG.adv = Object.assign({ lvl: 0, best: {}, rage: [] }, CFG.adv || {}));
function openAdventure() {
  const A = advCfg(), box = $('advBox'); $('pAdv').querySelector('h2').textContent = '🛣️ Aventura';
  box.innerHTML = `<p class="adv-i">Estrada de verdade: campo com tratores e vacas, serra cheia de curvas, vilas e cidades que você vê de longe. Chegue entre os <b>3 primeiros</b> para liberar a próxima fase. Os rivais são os <b>carrinhos da sua coleção</b>.</p>
    ${A.cp && ADV.STAGES[A.cp.i] && A.cp.i <= A.lvl ? `<button class="adv-c cont" data-cp="1"><span class="adv-n">↩</span><span class="adv-t"><b>Continuar: ${esc(ADV.STAGES[A.cp.i].n)}</b><small>do checkpoint ${A.cp.k + 1} · tempo ${fmt(A.cp.t || 0)}</small></span><span class="adv-b">›</span></button>` : ''}
<div class="glbl" style="margin:4px 0 6px">Horário</div><div class="seg" id="advTod" style="flex-wrap:wrap">${Object.entries(ADV.TOD).map(([k, v]) => `<button data-tod="${k}" class="${(CFG.advTod || 'auto') === k ? 'on' : ''}">${v[0]} ${v[1]}</button>`).join('')}</div>
    <div class="adv-l" style="margin-top:10px">${ADV.STAGES.map((st, i) => { if (st.loop) return ''; const lock = i > A.lvl, b = A.best[i], ic = st.bio ? [...new Set(st.bio)].map(k => ADV.BIO[k][0]).join(' ') + ' ' + [...new Set(st.clima)].map(k => ADV.CLIMA[k].e).join('') : '🌾⛰️🏘️🏙️ ☀️🌧️🌫️🌇'; return `${i === 8 ? '<div class="adv-sep">🧭 Viagens longas · trechos tranquilos e agitados, checkpoints a cada 2 km</div>' : ''}<button class="adv-c${lock ? ' lock' : ''}${st.km >= 10 ? ' long' : ''}" data-i="${i}"${lock ? ' disabled' : ''}><span class="adv-n">${i + 1}</span><span class="adv-t"><b>${esc(st.n)}</b><small>${String(st.km).replace('.', ',')} km · ${ic} · ${st.riv} rivais${st.cops ? ' · 🚓' : ''}</small></span><span class="adv-b">${lock ? '🔒' : b ? b + 'º' : '›'}</span></button>`; }).join('')}</div>
    <p class="adv-h"><b>Na estrada:</b> 👊 bate de lado (Z/X) · 🔥 nitro · setas laranja no asfalto = turbo · pegue 🔧 conserto, 🔥 nitro, 🚔 passe livre e 🪙 · pare na faixa amarela do mecânico · 🚩 checkpoint guarda seu progresso. Melhore motor, rodas e nitro na 🛒 Loja.</p>`;
  box.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.advTod = b.dataset.tod; save(); openAdventure(); });
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { AU.sfx('ui'); startAdventure(+b.dataset.i); });
  box.querySelector('[data-cp]') && (box.querySelector('[data-cp]').onclick = () => { AU.sfx('ui'); startAdventure(A.cp.i, A.cp); });
  panel('pAdv');
}
function openSweet() {
  const A = advCfg(), box = $('advBox'), laps = CFG.sweetLaps || 3, L = ADV.STAGES.map((st, i) => [st, i]).filter(([st]) => st.loop);
  $('pAdv').querySelector('h2').textContent = '🍭 Mundo Doce';
  box.innerHTML = `<p class="adv-i">Circuitos de desenho animado: pista arco-íris, morros fofos, bengalas de doce, pirulitos e nuvens de algodão. Sem trânsito nem polícia: só você, os rivais da sua coleção, caixas <b>?</b> com nitro, conserto e moedas, e setas de turbo. Cada piloto é uma pelúcia!</p>
    <div class="glbl" style="margin:2px 0 6px">Voltas</div><div class="seg" id="swL">${[1, 2, 3, 5, 8].map(n => `<button data-n="${n}" class="${laps === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="glbl" style="margin:10px 0 6px">Seu piloto</div><div class="seg" id="swP" style="flex-wrap:wrap">${Object.entries(XM.PILOTS).map(([k, v]) => `<button data-p="${k}" class="${(CFG.pilot || 'urso') === k ? 'on' : ''}">${v[0]}</button>`).join('')}</div>
<div class="glbl" style="margin:10px 0 6px">Horário</div><div class="seg" id="advTod" style="flex-wrap:wrap">${Object.entries(ADV.TOD).map(([k, v]) => `<button data-tod="${k}" class="${(CFG.advTod || 'auto') === k ? 'on' : ''}">${v[0]} ${v[1]}</button>`).join('')}</div>
    <div class="adv-l" style="margin-top:12px">${L.map(([st, i]) => { const b = (A.bestDoce || {})[i]; return `<button class="adv-c sweet" data-i="${i}"><span class="adv-n">${st.e}</span><span class="adv-t"><b>${esc(st.n)}</b><small>${String((st.km * 1).toFixed(1)).replace('.', ',')} km por volta · ${st.riv} rivais</small></span><span class="adv-b">${b ? b + 'º' : '›'}</span></button>`; }).join('')}</div>`;
  box.querySelectorAll('#swL button').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.sweetLaps = +b.dataset.n; save(); openSweet(); });
  box.querySelectorAll('#swP button').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.pilot = b.dataset.p; save(); openSweet(); });
  box.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.advTod = b.dataset.tod; save(); openSweet(); });
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { AU.sfx('ui'); startAdventure(+b.dataset.i); });
  panel('pAdv');
}
async function startAdventure(i, fromCp, netList, netLaps) {
  panel('pAdv', false); panel('pRes', false); panel('pPause', false); G.paused = false; G.mode = 'boot'; GR.closeGarage();
  $('menu').classList.add('off'); $('menu').classList.add('hide'); $('ed').classList.add('hide'); $('edTop').classList.add('hide'); $('mk').classList.add('hide');
  const A = advCfg(), st = ADV.STAGES[i]; $('loadT') && ($('loadT').textContent = '');
  toast(`Montando a estrada: ${st.n}…`, 1500);
  CBM.clear(); CBM.resetTrack(); ADV.clear(); clearCars(); curTrack = null; G.kind = 'adv'; G.path = null; G.pads = []; G.pit = null;
  WD.setRoom(W.roomTheme || 'quarto'); if (W.roomG) W.roomG.visible = false; W.track = null; W.colliders = [];
  myCars = await CP.listCars();
  if (!netList) G.online = false;
  const ids = netList ? [] : [CFG.car].concat(rivalPool(CFG.car).slice(0, st.riv).map(c => c.id)), cars = [];
  if (netList) for (let k = 0; k < netList.length; k++) { const L = netList[k]; let o; if (L.desc && L.desc.k === 'photo') o = toyCar(L.desc.c, L.desc.s || '#fff', ''); else o = await carObject(L.desc ? L.desc.k : L.id); W.scene.add(o);
    const prm = L.me ? carParams(L.id) : { engine: BOT_ENG[k % 5], turbo: 'turbo', wstyle: 'normal', axles: defaultAxles() }; const c = newCar(o, { me: !!L.me, net: L.net || null, id: L.id, name: L.name || carName(L.id), st: L.me ? perfStats(L.id, carStats(prm)) : carStats(prm), bot: !L.me && !L.net }); if (L.botIdx != null) c.botIdx = L.botIdx; if (c.me) AU.setEngine(prm.engine || 'v6', enginePower(L.id, c.st)); cars.push(c); }
  if (netList) { const mi = cars.findIndex(c => c.me); if (mi > 0) cars.unshift(cars.splice(mi, 1)[0]); }
  for (let k = 0; k < ids.length; k++) { const id = ids[k], me = k === 0, o = await carObject(id); W.scene.add(o); const prm = me ? carParams(id) : { engine: BOT_ENG[k % 5], turbo: 'turbo', wstyle: 'normal', axles: defaultAxles() }; const c = newCar(o, { me, id, name: carName(id), st: me ? perfStats(id, carStats(prm)) : carStats(prm), bot: !me }); if (me) AU.setEngine(prm.engine || 'v6', enginePower(id, c.st)); cars.push(c); }
  G.cars = cars;
  if (st.loop) { const pk = Object.keys(XM.PILOTS), mine = CFG.pilot || 'urso'; cars.forEach((c, k) => { const x = Object.assign({}, carParams(c.id).xmas || {}, { piloto: c.me ? mine : pk.filter(p => p !== mine)[(k - 1) % (pk.length - 1)] }); XM.decorate(c.obj, x); }); }
  if (fromCp) toast(`Continuando do checkpoint ${fromCp.k + 1}…`, 1500);
  ADV.start(i, cars, { tod: CFG.advTod || 'auto', laps: netLaps || CFG.sweetLaps || 3, toast, netHit: (c, d, sd) => { if (G.online && c.net) NET.emit({ t: c.net, ad: Math.round(d * 10) / 10, sd }); }, netFx: e => { if (G.online) NET.emit(Object.assign({ by: NET.role === 'host' ? 'host' : NET.me() }, e)); }, rage: A.rage, fov: v => { G.fov = Math.max(G.fov || 0, v); }, onCheckpoint: (k, c) => { advCfg().cp = { i, k, t: ADV.S.t, hp: Math.round(c.hp) }; save(); }, shake: v => { G.shake = Math.max(G.shake || 0, v); }, vib: ms => { if (CFG.vib !== false && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } } });
  const me = cars[0]; G.finishers = []; G.raceT = fromCp ? fromCp.t || 0 : 0; G.keys = {}; setAuto(!!CFG.autoGas, true); G.camMode = CFG.cam || 0; G.ending = false; $('hCam0').classList.toggle('hide', !G.camMode);
  $('advBar').dataset.ok = ''; $('hud').classList.remove('hide'); document.body.classList.add('adv'); document.body.classList.toggle('sweet', !!st.loop); invUI(); advHud(me);
  // abertura: câmera alta mostrando a estrada e a cidade lá longe
  if (!TEST) { G.mode = 'intro'; const it = $('intro'), q = ADV.S.road, far = Math.min(q.N - 1, Math.round(900 / 4)); $('introT').textContent = st.loop ? `${st.e} ${st.n} · ${CFG.sweetLaps || 3} volta${(CFG.sweetLaps || 3) > 1 ? 's' : ''}` : `Fase ${i + 1} · ${st.n} · ${String(st.km).replace('.', ',')} km`; it.classList.remove('hide');
    const t0 = performance.now(), D = 3200; let skip = false; it.onclick = () => skip = true;
    await new Promise(res => { const f = () => { const k = Math.min(1, (performance.now() - t0) / D), e = k * k * (3 - 2 * k), fx = Math.cos(me.h), fz = Math.sin(me.h);
      W.cam.position.set(me.x - fx * lerp(70, 22, e), (me.ry || 0) + lerp(70, 9, e), me.z - fz * lerp(70, 22, e)); camLook.set(lerp(q.X[far], me.x + fx * 20, e), lerp(q.Y[far] + 20, (me.ry || 0) + 2, e), lerp(q.Z[far], me.z + fz * 20, e)); W.cam.lookAt(camLook);
      if (k < 1 && !skip) requestAnimationFrame(f); else res(); }; f(); });
    it.classList.add('hide'); }
  snapCam(me); camPos.copy(W.cam.position);
  G.mode = 'count'; await askAuto();
  for (const n of ['3', '2', '1', 'JÁ!']) { const c = $('count'); c.textContent = n; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); AU.sfx('beep', n === 'JÁ!'); await new Promise(r => setTimeout(r, TEST ? 60 : 900)); if (n === '1') G.mode = 'race'; }
  G.mode = 'race'; if (G.askAuto) G.askAuto(); AU.rev();
}
function finishAdventure() {
  setTimeout(() => {
    if (G.mode !== 'race') return; G.mode = 'over';
    const A = advCfg(), i = ADV.S.i, st = ADV.STAGES[i], ov = ADV.S.over, me = G.cars.find(c => c.me), fin = ADV.finishOrder(), pos = fin.indexOf(me) + 1, ok = ov.fin && !me.wreck;
    const prize = ok ? Math.round((PRIZE_A[pos - 1] || 10) * (1 + i * .25) * Math.max(1, st.km / 6)) : 0, bonus = me.wrecks * 50 + (me.bonus || 0), fine = ov.busted ? Math.min(CFG.money || 0, 150 + i * 30) : 0, tow = me.wreck ? Math.min(CFG.money || 0, 100) : 0;
    const total = prize + bonus - fine - tow; CFG.money = Math.max(0, (CFG.money || 0) + total);
    const cpk = ADV.S.cpk, canCp = !ok && cpk >= 0 && !st.loop, cpCost = Math.min(CFG.money || 0, 60 + i * 15); if (ok && A.cp && A.cp.i === i) delete A.cp;
    const sweet = !!st.loop; if (sweet) { A.bestDoce = A.bestDoce || {}; if (ok && (!A.bestDoce[i] || pos < A.bestDoce[i])) A.bestDoce[i] = pos; }
    const win = ok && pos <= 3; if (win && !sweet) { A.lvl = Math.max(A.lvl, Math.min(ADV.STAGES.length - 1, i + 1)); if (!A.best[i] || pos < A.best[i]) A.best[i] = pos; }
    A.rage = G.cars.filter(c => !c.me && c.wreck && me.wrecks).map(c => c.id).slice(0, 3); save();
    AU.sfx(win ? 'win' : 'lose');
    const head = ov.busted ? '🚓 Preso pela polícia!' : me.wreck ? '💥 Carro destruído!' : st.loop ? (pos === 1 ? '🏆 Campeão do Mundo Doce!' : pos <= 3 ? '🍭 Pódio doce!' : 'Chegou! Bora de novo?') : pos === 1 ? 'Vitória na estrada! 🏆' : win ? 'Pódio! Próxima fase liberada' : 'Chegou! Precisa ficar entre os 3';
    $('resBox').innerHTML = `${ok ? `<p class="bigpos">${pos}º</p>` : ''}<h2 style="text-align:center">${head}</h2><p style="text-align:center;opacity:.8">${st.loop ? `${st.e} ${esc(st.n)} · ${ADV.S.laps} volta${ADV.S.laps > 1 ? 's' : ''}` : `Fase ${i + 1} · ${esc(st.n)} · ${String(st.km).replace('.', ',')} km`}</p>
      <div class="res">${fin.map((c, k) => `<div class="pl${c.me ? ' me' : ''}"><span>${c.wreck ? '💥' : k + 1 + 'º'} ${esc(c.name)}${c.me ? '' : ' 🤖'}${c.wrecks ? ` · 👊${c.wrecks}` : ''}</span><span>${c.wreck ? 'destruído' : c.done ? fmt(c.finishT) : '—'}</span></div>`).join('')}</div>
      <div class="res">${prize ? `<div class="pl"><span>Prêmio ${pos}º lugar</span><span>+${prize} 🪙</span></div>` : ''}${bonus ? `<div class="pl"><span>Bônus de briga (${me.wrecks} detonados)</span><span>+${bonus} 🪙</span></div>` : ''}${fine ? `<div class="pl"><span>Multa da polícia</span><span>−${fine} 🪙</span></div>` : ''}${tow ? `<div class="pl"><span>Guincho e conserto</span><span>−${tow} 🪙</span></div>` : ''}</div>
      <p style="text-align:center;font-size:18px">Total: <b style="color:#ffd23a">${total >= 0 ? '+' : ''}${total} 🪙</b> · carteira <b>${CFG.money} 🪙</b></p>
      ${A.rage.length ? `<p style="text-align:center;font-size:13px;opacity:.8">😠 ${A.rage.map(id => esc(carName(id))).join(', ')} vai querer vingança na próxima fase.</p>` : ''}
      <div class="row">${canCp ? `<button class="btn p" id="rCp">↩ Continuar do checkpoint ${cpk + 1} (−${cpCost} 🪙)</button>` : ''}${win && i + 1 < ADV.STAGES.length && !!ADV.STAGES[i + 1].loop === !!st.loop ? `<button class="btn p" id="rNext">${st.loop ? 'Próxima pista ›' : 'Próxima fase ›'}</button>` : ''}<button class="btn${win || canCp ? '' : ' p'}" id="rAgain">${canCp ? 'Do começo' : 'Correr de novo'}</button><button class="btn" id="rAdv">Fases</button><button class="btn" id="rMenu">Menu</button></div>`;
    panel('pRes');
    $('rNext') && ($('rNext').onclick = () => { AU.sfx('ui'); startAdventure(i + 1); });
    $('rCp') && ($('rCp').onclick = () => { AU.sfx('ui'); CFG.money = Math.max(0, (CFG.money || 0) - cpCost); save(); startAdventure(i, A.cp && A.cp.i === i ? A.cp : { k: cpk, t: G.raceT, hp: 60 }); });
    $('rAgain').onclick = () => { AU.sfx('ui'); if (G.online) { if (NET.role === 'host') netRestart(); else toast('Quem abriu a mesa começa a próxima.', 1800); return; } startAdventure(i); };
    if (G.online) { $('rNext') && $('rNext').remove(); $('rCp') && $('rCp').remove(); if (NET.role !== 'host') $('rAgain').textContent = 'Esperando a mesa…'; }
    $('rAdv').textContent = st.loop ? 'Pistas doces' : 'Fases'; $('rAdv').onclick = () => { panel('pRes', false); toMenu().then(st.loop ? openSweet : openAdventure); };
    $('rMenu').onclick = () => { panel('pRes', false); if (G.online) { NET.bye(); G.online = false; } toMenu(); };
  }, ADV.S.over && ADV.S.over.fin ? 1200 : 1800);
}
const PRIZE_A = ADV.PRIZE;

/* ---------------- menu ---------------- */
function syncMenu() {
  $('mCarN').textContent = carName(CFG.car); $('mTrackN').textContent = getTrack(CFG.track).name;
  $('mSndN').textContent = CFG.snd ? 'ligado' : 'desligado'; $('mQN').textContent = CFG.q === 'alta' ? 'caprichada' : 'leve';
  $('mRoamN').textContent = CFG.roam ? 'livre pela mesa' : 'só na estrada';
  const tr = getTrack(CFG.track); $('mModeN').textContent = isArena(tr) ? (AMODES[CFG.amode] || AMODES.derby)[0] : CFG.mode === 'destruir' ? 'Destruir 💥' : 'Corrida normal'; $('mLaps').firstChild.textContent = isArena(tr) && CFG.amode === 'pontos' ? 'Pontos: ' : 'Voltas: '; $('mLapsN').textContent = isArena(tr) ? (CFG.amode === 'pontos' ? CFG.pts + ' destruições' : '—') : isMaker(tr) ? '1 (Maker)' : CFG.laps; $('mMoney').textContent = CFG.money || 0; $('mMoney2').textContent = CFG.money || 0; $('mRaceSub').textContent = `${tr.name} · ${isArena(tr) ? (AMODES[CFG.amode] || AMODES.derby)[0] : isMaker(tr) ? 'Maker' : (CFG.mode === 'destruir' ? 'destruir · ' : '') + CFG.laps + ' volta' + (CFG.laps > 1 ? 's' : '')}`;
}
async function toMenu() {
  GR.closeGarage(); W.cam.up.set(0, 1, 0); document.body.classList.remove('adv', 'sweet'); if (G.kind === 'adv') { ADV.clear(); curTrack = null; G.kind = 'desk'; }
  $('hud').classList.add('hide'); $('ed').classList.add('hide'); $('edTop').classList.add('hide'); $('mk').classList.add('hide'); if (G.drawLine) { W.scene.remove(G.drawLine); G.drawLine = null; } if (MKE.cur) { W.scene.remove(MKE.cur); MKE.cur = null; }
  const t = getTrack(CFG.track); if (!curTrack || curTrack.id !== t.id || G.dirty || G.mode === 'garage' || G.onlineBuilt) { buildTrackFrom(t); G.dirty = false; G.onlineBuilt = false; }
  CBM.clear(); await spawnCars(null, 4); G.cars.forEach((c, k) => { c.v = G.kind === 'maker' ? 60 : 40; c.skill = .78 + k * .04; c.hp = 100; });
  G.mode = 'cover'; coverT = 99; syncMenu();
  $('menu').classList.remove('hide'); requestAnimationFrame(() => $('menu').classList.remove('off'));
}
function toggleSound() { AU.init(); CFG.snd = !CFG.snd; save(); ['amb', 'mus', 'sfx'].forEach(k => AU.set(k, CFG.snd)); syncMenu(); }
$('mRace').onclick = () => { AU.init(); AU.sfx('ui'); startRace(); };
$('mRules').onclick = () => { AU.init(); AU.sfx('ui'); panel('pRules'); };
$('mSnd').onclick = toggleSound;
$('mQ').onclick = () => { CFG.q = CFG.q === 'alta' ? 'leve' : 'alta'; save(); W.setQuality(CFG.q); syncMenu(); AU.sfx('tap'); };
$('mMode').onclick = () => { AU.sfx('tap'); if (isArena(getTrack(CFG.track))) { const M = Object.keys(AMODES); CFG.amode = M[(M.indexOf(CFG.amode) + 1) % M.length]; save(); syncMenu(); toast(AMODES[CFG.amode][1], 3400); return; }
  CFG.mode = CFG.mode === 'destruir' ? 'corrida' : 'destruir'; save(); syncMenu(); toast(CFG.mode === 'destruir' ? 'Destruir: caixas ❓ de itens, moedas, corações, trombadas que amassam e peças que caem!' : 'Corrida normal: só velocidade.', 2800); };
$('mLaps').onclick = () => { AU.sfx('tap'); if (isArena(getTrack(CFG.track))) { if (CFG.amode !== 'pontos') { toast('Na Arena a partida vai até sobrar um. Para escolher pontos, mude o Modo para Pontos.', 2600); return; } const L = [3, 5, 10, 15]; CFG.pts = L[(L.indexOf(CFG.pts) + 1) % L.length] || 5; save(); syncMenu(); return; } const L = [1, 2, 3, 5, 8, 10, 15, 20]; CFG.laps = L[(L.indexOf(CFG.laps) + 1) % L.length] || 3; toast(`${CFG.laps} volta${CFG.laps > 1 ? 's' : ''}`, 900); save(); syncMenu(); };
$('mSet').onclick = $('mSet2').onclick = () => { AU.init(); AU.sfx('ui'); openSettings(); };
$('mArenas').onclick = () => { AU.init(); AU.sfx('ui'); openTracks('arena'); };
$('mShop').onclick = () => { AU.init(); AU.sfx('ui'); openShop(false); };
$('mRoam').onclick = () => { CFG.roam = !CFG.roam; save(); syncMenu(); AU.sfx('tap'); toast(CFG.roam ? 'Modo livre: anda pela mesa toda (cuidado com a beirada!).' : 'Só na estrada: as bordas seguram o carrinho.', 2600); };
$('mCar').onclick = $('mGarage').onclick = () => { AU.init(); AU.sfx('ui'); openGarage(); };
$('mTrack').onclick = $('mTracks').onclick = () => { AU.init(); AU.sfx('ui'); openTracks(); };
$('mEdit').onclick = () => { AU.init(); AU.sfx('ui'); openEditor(null); };
$('mMaker').onclick = () => { AU.init(); AU.sfx('ui'); openMaker(null); };
$('mOnline').onclick = () => { AU.init(); AU.sfx('ui'); openOnline(); };
$('mAdv').onclick = () => { AU.init(); AU.sfx('ui'); openAdventure(); };
$('mSweet').onclick = () => { AU.init(); AU.sfx('ui'); openSweet(); };

/* ---------------- garagem (ecaR GARAGE) ---------------- */
const thumbs = {};
function demoThumb(id) {
  if (thumbs[id]) return thumbs[id];
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(300, 184); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(); s.environment = W.scene.environment; s.add(new THREE.HemisphereLight('#fff', '#888', 1.5)); const dl = new THREE.DirectionalLight('#fff', 2); dl.position.set(5, 8, 6); s.add(dl);
  const car = toyCar(...DEMO_CARS.find(c => c.id === id).c); car.rotation.y = -.6; s.add(car); const cam = new THREE.PerspectiveCamera(30, 300 / 184, .1, 100); cam.position.set(9, 6, 13); cam.lookAt(0, .9, 0);
  r.render(s, cam); thumbs[id] = r.domElement.toDataURL(); r.dispose(); return thumbs[id];
}
async function openGarage() {
  myCars = await CP.listCars();
  $('menu').classList.add('off'); setTimeout(() => $('menu').classList.add('hide'), 400); $('hud').classList.add('hide');
  G.mode = 'garage'; AU.engine(0, false); await GR.openGarage(CFG.car);
}
GR.initGarage({
  CFG, save, toast, panel, esc, DEMO_CARS, myCars: () => myCars, thumb: demoThumb, env: () => W.scene.environment, syncMenu, toggleSound,
  reloadCars: async () => { myCars = await CP.listCars(); }, forget: id => { delete imgCache[id]; },
  onExit: () => toMenu(), onTest: id => { CFG.car = id; save(); G.mode = 'boot'; startRace('rebuild'); },
});

/* ---------------- pistas ---------------- */
function openTracks(only) {
  const L = $('trackList'); L.innerHTML = ''; $('pTracks').querySelector('h2').textContent = only ? '🏟️ Arenas' : 'Pistas';
  allTracks().filter(t => !only || isArena(t)).forEach(t => { const cv = isArena(t) ? arenaMini(t) : isMaker(t) ? MK.makerMini(t) : miniMap(t); L.insertAdjacentHTML('beforeend', `<button class="card${CFG.track === t.id ? ' on' : ''}" data-id="${t.id}"><img src="${cv}" alt=""><b>${esc(t.name)}</b><small>${isMaker(t) ? 'Maker · ' : isArena(t) ? `Arena ${{ a0: 'média', a1: 'média', a2: 'GIGANTE', a3: 'com andares', a4: 'ESTÁDIO com muitos objetos' }[t.id] || ''} 💥 · ` : ''}${WD.W.THEMES[t.theme].name}${CFG['best_' + t.id] ? ' · recorde ' + fmt(CFG['best_' + t.id]) : ''}</small>${t.id[0] === 'u' ? `<span class="del" data-del="${t.id}" role="button" aria-label="Apagar">×</span><span class="del" data-ed="${t.id}" role="button" aria-label="Editar" style="right:40px;font-size:14px">✎</span>` : ''}</button>`); });
  L.querySelectorAll('.card').forEach(b => b.onclick = e => {
    const del = e.target.dataset.del; if (del) { e.stopPropagation(); if (!confirm('Apagar esta pista?')) return; CFG.tracks = CFG.tracks.filter(t => t.id !== del); if (CFG.track === del) CFG.track = 'p0'; save(); openTracks(); G.dirty = true; return; }
    const ed = e.target.dataset.ed; if (ed) { e.stopPropagation(); panel('pTracks', false); const t = getTrack(ed); isArena(t) ? openArenaEditor(t) : isMaker(t) ? openMaker(t) : openEditor(t); return; }
    CFG.track = b.dataset.id; save(); AU.sfx('ui'); panel('pTracks', false); toMenu();
  });
  $('tNew').classList.toggle('hide', !!only); $('tNewM').classList.toggle('hide', !!only); $('tNewA').classList.toggle('hide', !only);
  $('tNewA').onclick = () => { panel('pTracks', false); openArenaEditor(null); };
  $('tNew').onclick = () => { panel('pTracks', false); openEditor(null); };
  $('tNewM').onclick = () => { panel('pTracks', false); openMaker(null); };
  panel('pTracks');
}
function arenaMini(t) { const c = document.createElement('canvas'); c.width = 240; c.height = 150; const g = c.getContext('2d'); g.fillStyle = t.theme === 'natal' ? '#2a1f2a' : '#d9cbb6'; g.fillRect(0, 0, 240, 150); g.fillStyle = t.theme === 'natal' ? '#7a1e24' : '#2f6b4f'; g.fillRect(20, 14, 200, 122); g.strokeStyle = '#6b4a2b'; g.lineWidth = 8; g.strokeRect(20, 14, 200, 122); g.fillStyle = '#ffd21a'; [[120, 32], [120, 118], [52, 75], [188, 75], [108, 75], [132, 75]].forEach(([x, y]) => g.fillRect(x - 8, y - 6, 16, 12)); g.font = '30px Arial'; g.textAlign = 'center'; g.fillText('💥', 120, 86); return c.toDataURL(); }
function miniMap(t) {
  const c = document.createElement('canvas'); c.width = 300; c.height = 184; const g = c.getContext('2d');
  g.fillStyle = t.theme === 'natal' ? '#7a1a1e' : '#8a5a36'; g.fillRect(0, 0, 300, 184);
  const curve = new THREE.CatmullRomCurve3(t.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  g.strokeStyle = t.theme === 'natal' ? '#f2f4f8' : '#d6a86e'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= 100; i++) { const p = curve.getPointAt(i / 100 % 1); const x = 150 + p.x * .95, y = 92 + p.z * .95; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.strokeStyle = t.theme === 'natal' ? '#c8202a' : '#f2c230'; g.lineWidth = 2; g.stroke();
  return c.toDataURL();
}

/* ---------------- editor de pista da mesa ---------------- */
const ED = { tool: 'draw', item: null, t: null, drawing: false, pts: [] };
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
function groundAt(e) { const r = W.R.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, W.cam); const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; }
function edCam(dt) {
  W.cam.up.set(0, 1, 0); const port = W.cam.aspect < .8, want = new THREE.Vector3(0, port ? 640 : 400, port ? 90 : 150);
  W.cam.position.lerp(want, 1 - Math.pow(.01, dt)); W.cam.lookAt(0, 0, port ? 0 : 8);
}
function openEditor(t) {
  clearCars(); G.mode = 'edit';
  ED.t = t ? JSON.parse(JSON.stringify(t)) : { id: 'u' + Date.now().toString(36), name: 'Minha pista ' + ((CFG.tracks || []).length + 1), theme: 'quarto', pts: PRESETS[0].pts.map(p => p.slice()), items: [] };
  if (t && t._photoImg) ED.t._photoImg = t._photoImg;
  buildTrackFrom(ED.t); $('menu').classList.add('off'); setTimeout(() => $('menu').classList.add('hide'), 500);
  $('ed').classList.remove('hide'); $('edTop').classList.remove('hide'); $('hud').classList.add('hide');
  $('eThemeN').textContent = W.THEMES[ED.t.theme].name; setTool('draw');
}
function setTool(k) {
  ED.tool = k; $('eDraw').classList.toggle('on', k === 'draw'); $('eItems').classList.toggle('on', k === 'items'); $('eItemBar').classList.toggle('hide', k !== 'items');
  $('edHint').textContent = k === 'draw' ? 'Desenhe a pista com o dedo: comece e termine no mesmo lugar.' : 'Escolha um objeto e toque na mesa para colocar.';
  if (k === 'items') { const bar = $('eItemBar'); bar.innerHTML = WD.ITEMS[ED.t.theme].map(([id, n]) => `<button class="btn${ED.item === id ? ' on' : ''}" data-it="${id}">${n}</button>`).join(''); if (!WD.ITEMS[ED.t.theme].some(x => x[0] === ED.item)) ED.item = WD.ITEMS[ED.t.theme][0][0]; bar.querySelectorAll('[data-it]').forEach(b => { b.classList.toggle('on', b.dataset.it === ED.item); b.onclick = () => { ED.item = b.dataset.it; AU.sfx('tap'); bar.querySelectorAll('[data-it]').forEach(x => x.classList.toggle('on', x === b)); }; }); }
}
$('eDraw').onclick = () => { AU.sfx('tap'); setTool('draw'); };
$('eItems').onclick = () => { AU.sfx('tap'); setTool('items'); };
$('eTheme').onclick = () => { ED.t.theme = ED.t.theme === 'quarto' ? 'natal' : 'quarto'; ED.t.items = []; $('eThemeN').textContent = W.THEMES[ED.t.theme].name; buildTrackFrom(ED.t); setTool(ED.tool); AU.sfx('ui'); };
$('eRand').onclick = () => { ED.t.pts = randomTrack(); buildTrackFrom(ED.t); AU.sfx('ui'); };
$('eUndo').onclick = () => { if (ED.tool === 'items' && ED.t.items.length) { ED.t.items.pop(); buildTrackFrom(ED.t); AU.sfx('tap'); } else if (ED.prev) { ED.t.pts = ED.prev; ED.prev = null; buildTrackFrom(ED.t); AU.sfx('tap'); } };
$('ePhoto').onclick = () => $('fPhotoTrack').click();
$('fPhotoTrack').onchange = async e => { const f = e.target.files[0]; if (!f) return; const im = await CP.loadFile(f); const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ED.t.photo = c.toDataURL('image/jpeg', .82); ED.t._photoImg = c; buildTrackFrom(ED.t); setTool('draw'); toast('Agora desenhe o caminho por cima da foto.', 3000); };
$('eSave').onclick = () => saveTrack(ED.t, true);
$('eBack').onclick = () => { AU.sfx('tap'); toMenu(); };
$('eRace').onclick = () => { saveTrack(ED.t, false); CFG.track = ED.t.id; save(); $('ed').classList.add('hide'); $('edTop').classList.add('hide'); buildTrackFrom(getTrack(ED.t.id)); W.cam.position.set(0, 160, 120); camLook.set(0, 0, 0); startRace(); };
function saveTrack(T, ask) {
  if (ask) { const n = prompt('Nome da pista:', T.name); if (n === null) return; T.name = n.trim().slice(0, 28) || T.name; }
  const clean = Object.assign({}, T); delete clean._photoImg; const i = CFG.tracks.findIndex(t => t.id === clean.id); if (i >= 0) CFG.tracks[i] = clean; else CFG.tracks.push(clean);
  CFG.track = clean.id; save(); G.dirty = true; if (ask) { toast('Pista salva!'); AU.sfx('ui'); }
}
function randomTrack() {
  const n = 9 + Math.floor(Math.random() * 4), base = Array.from({ length: n }, (_, i) => i / n * Math.PI * 2 + (Math.random() - .5) * .35);
  return base.map(a => { const r = .62 + Math.random() * .38; return [Math.cos(a) * WD.DX * .72 * r, Math.sin(a) * WD.DZ * .66 * r]; });
}
function edDown(e) {
  if (G.mode !== 'edit' || e.target !== W.R.domElement) return; const p = groundAt(e); if (!p) return; AU.init();
  if (ED.tool === 'items') { if (Math.abs(p.x) > WD.DX - 8 || Math.abs(p.z) > WD.DZ - 8) return; ED.t.items.push({ k: ED.item, x: +p.x.toFixed(1), z: +p.z.toFixed(1), r: +(Math.random() * 6.28).toFixed(2) }); buildTrackFrom(ED.t); AU.sfx('place'); return; }
  ED.drawing = true; ED.pts = [p]; if (G.drawLine) W.scene.remove(G.drawLine);
  G.drawLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffef7a', linewidth: 3 })); W.scene.add(G.drawLine);
}
function edMove(e) { if (!ED.drawing) return; const p = groundAt(e); if (!p) return; const l = ED.pts[ED.pts.length - 1]; if (p.distanceTo(l) > 2) { p.x = clamp(p.x, -WD.DX + 15, WD.DX - 15); p.z = clamp(p.z, -WD.DZ + 15, WD.DZ - 15); ED.pts.push(p.setY(.6)); G.drawLine.geometry.setFromPoints(ED.pts); if (ED.pts.length % 6 === 0) AU.sfx('draw'); } }
function edUp() {
  if (!ED.drawing) return; ED.drawing = false; const P = ED.pts; if (G.drawLine) { W.scene.remove(G.drawLine); G.drawLine = null; }
  let len = 0; for (let i = 1; i < P.length; i++) len += P[i].distanceTo(P[i - 1]);
  if (len < 180) { toast('Pista curta demais: desenhe um circuito maior.'); return; }
  const out = [[P[0].x, P[0].z]]; let acc = 0; for (let i = 1; i < P.length; i++) { acc += P[i].distanceTo(P[i - 1]); if (acc >= 20) { out.push([P[i].x, P[i].z]); acc = 0; } }
  const gap = Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]); if (gap < 12) out.pop();
  if (out.length < 5) { toast('Desenhe um pouco mais devagar.'); return; }
  let q = out; for (let k = 0; k < 2; k++) q = q.map((p, i) => { const a = q[(i - 1 + q.length) % q.length], b = q[(i + 1) % q.length]; return [p[0] * .5 + (a[0] + b[0]) * .25, p[1] * .5 + (a[1] + b[1]) * .25]; });
  if (!ED.t.photo) { const xs = q.map(p => p[0]), zs = q.map(p => p[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2, sc = clamp(Math.min((WD.DX * 2 - 70) / (Math.max(...xs) - Math.min(...xs) || 1), (WD.DZ * 2 - 70) / (Math.max(...zs) - Math.min(...zs) || 1)), 1, 4); q = q.map(p => [(p[0] - cx) * sc, (p[1] - cz) * sc]); }
  ED.prev = ED.t.pts; ED.t.pts = q.map(p => [+p[0].toFixed(1), +p[1].toFixed(1)]); buildTrackFrom(ED.t); AU.sfx('ui');
  if (gap > 50) toast('Fechei o circuito ligando o fim ao começo.', 2400);
}
addEventListener('pointerdown', edDown); addEventListener('pointermove', edMove); addEventListener('pointerup', edUp); addEventListener('pointercancel', edUp);

/* ---------------- modo Maker: montar pista de peças ---------------- */
const MKE = { t: null, yaw: -.9, pit: .9, dist: 260, cur: null, ctr: new THREE.Vector3() };
function openMaker(t) {
  clearCars(); GR.closeGarage(); G.mode = 'medit';
  MKE.t = t ? JSON.parse(JSON.stringify(t)) : { id: 'u' + Date.now().toString(36), kind: 'maker', name: 'Maker ' + ((CFG.tracks || []).filter(isMaker).length + 1), theme: 'quarto', pcs: ['S', 'T', 'O', 'S'] };
  if (t && t.id[0] !== 'u') { MKE.t.id = 'u' + Date.now().toString(36); MKE.t.name = t.name + ' (cópia)'; }
  $('menu').classList.add('off'); setTimeout(() => $('menu').classList.add('hide'), 500); $('hud').classList.add('hide');
  $('mk').classList.remove('hide');
  $('mkBar').innerHTML = MK.PIECES.map(([k, ic, n]) => `<button class="btn mkp" data-pc="${k}"><span>${ic}</span>${n}</button>`).join('');
  $('mkBar').querySelectorAll('[data-pc]').forEach(b => b.onclick = () => mkAdd(b.dataset.pc));
  mkBuild(true);
}
function mkBuild(center) {
  const path = MK.buildMaker(MKE.t, { noDeco: false }); G.kind = 'maker'; G.path = path; curTrack = MKE.t; AU.setTheme(MKE.t.theme);
  if (MKE.cur) W.scene.remove(MKE.cur); MKE.cur = MK.cursorMesh(); W.scene.add(MKE.cur);
  const S = path.S, endI = S.findIndex(q => q.runoff) - 1, q = S[Math.max(0, endI)]; MKE.cur.position.copy(q.p).addScaledVector(q.u, 3); MKE.cur.rotation.y = -Math.atan2(q.t.z, q.t.x);
  if (center) { const b = new THREE.Box3(); S.forEach(s => b.expandByPoint(s.p)); b.getCenter(MKE.ctr); }
  $('mkInfo').textContent = `${MKE.t.pcs.length} peças · ${Math.round(path.N / 100 * 10) / 10} m de pista`;
  $('mkThemeN').textContent = W.THEMES[MKE.t.theme].name;
}
function mkAdd(k) {
  if (MKE.t.pcs.length >= 40) { toast('Pista cheia: 40 peças no máximo.'); return; }
  if (k === 'F' && MKE.t.pcs.includes('F')) { toast('A chegada já está na pista.'); return; }
  const fi = MKE.t.pcs.indexOf('F'); if (fi >= 0 && k !== 'F') MKE.t.pcs.splice(fi, 0, k); else MKE.t.pcs.push(k);
  AU.sfx('place'); mkBuild(false);
  // avisa se saiu da mesa
  const e = G.path.end; if (Math.abs(e.x) > 150 || Math.abs(e.z) > 98) toast('A pista passou da beirada da mesa: vire com uma curva.', 2600);
}
function mkCam(dt) {
  W.cam.up.set(0, 1, 0); const p = MKE.pit, c = MKE.ctr; const want = new THREE.Vector3(c.x + Math.cos(MKE.yaw) * Math.cos(p) * MKE.dist, Math.sin(p) * MKE.dist, c.z + Math.sin(MKE.yaw) * Math.cos(p) * MKE.dist);
  W.cam.position.lerp(want, 1 - Math.pow(.002, dt)); W.cam.lookAt(c.x, 4, c.z);
  if (MKE.cur) { MKE.cur.position.y += Math.sin(G.t * 4) * .02; }
}
(() => { // câmera livre no Maker: arrastar gira, dois dedos/rodinha aproximam
  const pts = new Map(); let lastD = 0;
  addEventListener('pointerdown', e => { if (G.mode !== 'medit' || e.target !== W.R.domElement) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const a = [...pts.values()]; lastD = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } });
  addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const [x, y] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { MKE.yaw += (e.clientX - x) * .006; MKE.pit = clamp(MKE.pit + (e.clientY - y) * .005, .15, 1.45); } else { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); MKE.dist = clamp(MKE.dist * lastD / Math.max(1, d), 40, 420); lastD = d; } });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, e => pts.delete(e.pointerId)));
  addEventListener('wheel', e => { if (G.mode !== 'medit') return; MKE.dist = clamp(MKE.dist * (1 + Math.sign(e.deltaY) * .1), 40, 420); }, { passive: true });
})();
$('mkUndo').onclick = () => { if (MKE.t.pcs.length) { const fi = MKE.t.pcs.indexOf('F'); MKE.t.pcs.splice(fi > 0 && fi === MKE.t.pcs.length - 1 && MKE.t.pcs.length > 1 ? fi - 1 : MKE.t.pcs.length - 1, 1); AU.sfx('tap'); mkBuild(false); } };
$('mkClear').onclick = () => { if (!MKE.t.pcs.length || !confirm('Tirar todas as peças?')) return; MKE.t.pcs = []; mkBuild(true); };
$('mkRand').onclick = () => { MKE.t.pcs = MK.randomMaker(); AU.sfx('ui'); mkBuild(true); };
$('mkTheme').onclick = () => { MKE.t.theme = MKE.t.theme === 'quarto' ? 'natal' : 'quarto'; AU.sfx('ui'); mkBuild(false); };
$('mkSave').onclick = () => saveTrack(MKE.t, true);
$('mkBack').onclick = () => { AU.sfx('tap'); toMenu(); };
$('mkGo').onclick = () => { saveTrack(MKE.t, false); CFG.track = MKE.t.id; save(); $('mk').classList.add('hide'); if (MKE.cur) { W.scene.remove(MKE.cur); MKE.cur = null; } startRace(false); };

/* ---------------- online: até 4 pessoas, link do jogo + senha ---------------- */
const invite = code => `Vem correr comigo no Race Maker ecaR! 🏁\nAbra o link do jogo: ${GAME_URL}\nToque em “Online”, depois em “Entrar” e digite a senha: ${code}`;
const inviteApp = () => `Vem correr comigo no Race Maker ecaR! 🏁\nAbra o link do jogo: ${GAME_URL}\nToque em “Online” e entre com a senha que eu te mandar.`;
const netAdvTracks = () => ADV.STAGES.map((st, i) => ({ id: (st.loop ? 'sw' : 'av') + i, name: (st.loop ? st.e + ' ' : '🛣️ ') + st.n, kind: 'adv', i, loop: !!st.loop }));
const onlineTracks = () => allTracks().concat(netAdvTracks());
const trackData = t => t.kind === 'adv' ? { id: 'net', name: t.name, kind: 'adv', i: t.i, loop: t.loop, laps: CFG.sweetLaps || 3 } : isArena(t) ? { id: 'net', name: t.name, kind: 'arena', theme: t.theme, aid: t.custom ? null : t.id, size: t.size, custom: t.custom || null } : isMaker(t) ? { id: 'net', name: t.name, kind: 'maker', theme: t.theme, pcs: t.pcs.slice() } : { id: 'net', name: t.name, theme: t.theme, pts: t.pts, items: t.items || [] };
async function openOnline() {
  const box = $('onBox'); $('pOnline').onclose = () => { if (NET.role && !NET.race) NET.bye(); };
  if (!NET.available()) { box.innerHTML = `<button class="x" data-close>×</button><h2>Online</h2>${AIF.IS_APK && !AIF.online() ? '<p class="aif-w" style="font-size:14px">📴 Você está no APK <b>sem internet</b>: as funções online ficam limitadas. Batalha online e Completar com IA voltam quando tiver internet; corrida e batalha com robôs funcionam normal.</p>' : ''}<div id="onApp"></div>`; window.SHARE.appPanel($('onApp'), GAME_URL, 'Race Maker ecaR', inviteApp()); panel('pOnline'); return; }
  box.innerHTML = `<button class="x" data-close>×</button><h2>Online</h2><p>Até 10 pilotos, cada um no próprio celular: corrida, batalha na arena, fases da Aventura e circuitos do Mundo Doce. Quem abre a mesa manda o link e a senha para os amigos (WhatsApp e outros).</p>
    <div class="lbl">Seu nome</div><input class="txt" id="onMe" maxlength="14" value="${esc(CFG.me || '')}" placeholder="Seu nome">
    <button class="btn p" id="onHost" style="width:100%;margin-top:12px">Abrir uma mesa</button>
    <div class="lbl" style="margin-top:16px">Entrar numa mesa</div><div class="row"><input class="txt" id="onCode" maxlength="4" placeholder="Senha" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:.2em;flex:1"><button class="btn b" id="onJoin" style="flex:0 0 auto">Entrar</button></div><p id="onHint"></p>`;
  panel('pOnline');
  $('onMe').oninput = e => { CFG.me = e.target.value; save(); };
  const car = await carDesc(CFG.car);
  NET.onLobby = L => lobby(L); NET.onRace = r => netBegin(r); NET.onGone = () => { G.online = false; toast('Quem abriu a mesa saiu.', 3000); if (G.mode === 'race' || G.mode === 'count' || G.mode === 'over') toMenu(); panel('pOnline', false); }; NET.onJoin = () => AU.sfx('join');
  NET.onEnd = () => { };
  $('onHost').onclick = async () => { AU.sfx('tap'); $('onHint').textContent = 'Abrindo a mesa…'; try { NET.track = trackData(getTrack(CFG.track)); NET.rule = ['derby', 'subita', 'pontos', 'equipes'].includes(CFG.amode) ? CFG.amode : 'derby'; NET.pts = CFG.pts || 5; NET.bots = 0; await NET.host((CFG.me || '').trim() || 'Piloto 1', car); } catch (e) { console.warn(e); $('onHint').textContent = window.SHARE.err(e); } };
  $('onJoin').onclick = async () => { AU.sfx('tap'); const code = $('onCode').value.trim().toUpperCase(); if (code.length !== 4) { $('onHint').textContent = 'A senha tem 4 letras.'; return; } $('onHint').textContent = 'Procurando a mesa…'; try { await NET.join(code, (CFG.me || '').trim() || 'Piloto', car); setTimeout(() => { if (NET.role === 'guest' && !NET.hostPeer) $('onHint') && ($('onHint').textContent = 'Não achei essa mesa. Confira a senha.'); }, 6000); } catch (e) { console.warn(e); $('onHint').textContent = window.SHARE.err(e); } };
}
function lobby(L) {
  const box = $('onBox'), cols = ['#f6c73b', '#2f6fd6', '#e2473b', '#2f9a55', '#7a3fc1', '#6b7280', '#e0558a', '#1fb5c4', '#1b1b1f', '#f2f2f2'];
  box.innerHTML = `<button class="x" data-close>×</button><h2>Mesa online</h2><div class="lbl" style="text-align:center">Senha da mesa</div><div class="code">${esc(L.code)}</div>
    <p style="text-align:center">${L.host ? 'Mande o convite: os amigos abrem o link, tocam em “Online”, “Entrar” e digitam a senha.' : 'Você está na mesa. Esperando quem abriu começar…'}</p>${L.host ? '<div id="onShare"></div>' : ''}
    <div class="lbl">Pilotos (${L.players.length}/10)</div><div class="res">${L.players.map((p, i) => `<div class="pl${p.you ? ' me' : ''}"><span><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${/^#[0-9a-f]{6}$/i.test(p.car && p.car.c) ? p.car.c : cols[i]};margin-right:8px"></i>${esc(p.name)}${p.key === 'host' || i === 0 ? ' · mesa' : ''}</span><small>${esc(p.car ? p.car.n : '')}</small></div>`).join('')}</div>
    <div class="lbl">Pista ou arena</div>${L.host ? `<div class="seg" id="onTr" style="flex-wrap:wrap;max-height:34vh;overflow:auto">${onlineTracks().map(t => `<button data-t="${t.id}" class="${L.track && L.track.name === t.name ? 'on' : ''}">${isMaker(t) ? '🔶 ' : isArena(t) ? '🏟️ ' : ''}${esc(t.name)}</button>`).join('')}</div>${L.track && L.track.kind === 'adv' && L.track.loop ? `<div class="lbl">Voltas</div><div class="seg" id="onLp">${[1, 2, 3, 5, 8].map(n => `<button data-v="${n}" class="${(L.track.laps || 3) === n ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
    ${L.track && L.track.kind === 'arena' ? `<div class="lbl">Batalha</div><div class="seg" id="onRu">${['derby', 'subita', 'pontos', 'equipes'].map(k => `<button data-v="${k}" class="${L.rule === k ? 'on' : ''}">${AMODES[k][0]}</button>`).join('')}</div>${L.rule === 'pontos' ? `<div class="seg" id="onPt">${[3, 5, 10, 15].map(n => `<button data-v="${n}" class="${L.pts === n ? 'on' : ''}">${n} pontos</button>`).join('')}</div>` : ''}` : ''}
    <div class="lbl">Completar com robôs</div><div class="seg" id="onBo">${Array.from({ length: Math.max(1, 11 - L.players.length) }, (_, n) => n).map(n => `<button data-v="${n}" class="${(L.bots | 0) === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <button class="btn p" id="onGo" style="width:100%;margin-top:14px">Começar a corrida</button>` : `<p><b>${esc(L.track ? L.track.name : '')}</b>${L.track && L.track.kind === 'arena' ? ' · ' + (AMODES[L.rule || 'derby'] || AMODES.derby)[0] : ''}${L.bots ? ` · ${L.bots} robô(s)` : ''}</p>`}`;
  panel('pOnline');
  if (!L.host) return;
  window.SHARE.bar($('onShare'), invite(L.code), GAME_URL, 'Race Maker ecaR');
  box.querySelectorAll('#onTr button').forEach(b => b.onclick = () => { AU.sfx('tap'); NET.set('track', trackData(onlineTracks().find(t => t.id === b.dataset.t) || getTrack(b.dataset.t))); });
  box.querySelectorAll('#onLp button').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.sweetLaps = +b.dataset.v; save(); NET.set('track', Object.assign({}, L.track, { laps: +b.dataset.v })); });
  box.querySelectorAll('#onBo button').forEach(b => b.onclick = () => { AU.sfx('tap'); NET.set('bots', Math.min(+b.dataset.v, 10 - L.players.length)); });
  box.querySelectorAll('#onRu button').forEach(b => b.onclick = () => { AU.sfx('tap'); NET.set('rule', b.dataset.v); });
  box.querySelectorAll('#onPt button').forEach(b => b.onclick = () => { AU.sfx('tap'); NET.set('pts', +b.dataset.v); });
  $('onGo') && ($('onGo').textContent = L.track && L.track.kind === 'arena' ? 'Começar a batalha' : 'Começar a corrida');
  $('onGo').onclick = () => { if (L.players.length < 2 && !(L.bots > 0)) { toast('Espere um amigo entrar ou coloque robôs.'); return; } const r = NET.start(); if (r) netBegin(r); };
}
function netRestart() { const r = NET.start(); if (r) netBegin(r); }
async function netBegin(r) {
  panel('pOnline', false); panel('pRes', false); G.online = true; G.onlineBuilt = true;
  G.onlineTrack = Object.assign({}, r.track, { id: 'net' + r.seq }); G.netRule = r.rule || 'derby'; G.netPts = r.pts || 5;
  const me = NET.role === 'host' ? 'host' : NET.me();
  const list = r.pl.map(([key, name, car]) => key === me ? { id: CFG.car, me: true, name } : { net: key, name, desc: car || { c: '#888', k: 'demo0' } });
  for (let i = 0; i < r.bots; i++) { const d = DEMO_CARS.concat(BOT_CARS)[(i + 1) % 10]; list.push(NET.role === 'host' ? { id: d.id, bot: true, name: d.name + ' 🤖' } : { net: 'bot' + i, name: d.name + ' 🤖', desc: { k: d.id } }); }
  if (NET.role === 'host') list.forEach(l => { if (l.bot) l.botIdx = list.filter(x => x.bot).indexOf(l); });
  G.mode = 'boot'; if (r.track.kind === 'adv') { await startAdventure(r.track.i, null, list, r.track.laps); return; } await startRace(true, list);
  G.cars.forEach((c, i) => { if (list[i] && list[i].botIdx != null) c.botIdx = list[i].botIdx; });
}
const netState = c => { const q = c.obj.quaternion; if (G.kind === 'adv') return [+c.obj.position.x.toFixed(2), +c.obj.position.y.toFixed(2), +c.obj.position.z.toFixed(2), +q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3), +q.w.toFixed(3), Math.round(c.v), +c.s.toFixed(1), c.done ? +c.finishT.toFixed(2) : -1, c.obj.visible ? 1 : 0, +c.lat.toFixed(2), Math.round(c.hp), c.wreck ? 1 : 0, c.shieldT > 0 ? 1 : 0]; return [+c.obj.position.x.toFixed(2), +c.obj.position.y.toFixed(2), +c.obj.position.z.toFixed(2), +q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3), +q.w.toFixed(3), Math.round(c.v), +c.prog.toFixed(1), c.done ? +c.finishT.toFixed(2) : -1, c.obj.visible ? 1 : 0].concat(CBM.CB.on ? CBM.netExtra(c) : []); };
function netSend() {
  if (!G.online || !NET.room) return; const me = G.cars.find(c => c.me); if (!me) return;
  const bots = NET.role === 'host' ? G.cars.filter(c => c.bot).sort((a, b) => a.botIdx - b.botIdx).map(netState) : null;
  NET.send(netState(me), bots);
}
function netCars(dt) {
  if (!G.online) return;
  G.cars.forEach(c => {
    if (!c.net) return; let s = null;
    if (/^bot\d+$/.test(c.net)) s = (NET.botSt || [])[+c.net.slice(3)]; else s = NET.peersSt[c.net];
    if (!s) return; const k = Math.min(1, dt * 9);
    c.obj.position.lerp(tmp.set(s[0], s[1], s[2]), k); c.obj.quaternion.slerp(new THREE.Quaternion(s[3], s[4], s[5], s[6]), k); c.obj.visible = !!s[10];
    c.v = s[7]; c.prog = s[8]; if (G.kind === 'adv') { c.s = s[8]; c.lat = s[11]; c.hp = s[12]; c.wreck = !!s[13]; c.shieldT = s[14] ? .2 : 0; } c.x = c.obj.position.x; c.y = c.obj.position.y; c.z = c.obj.position.z; c.netFin = s[9]; { const f = tmp.set(1, 0, 0).applyQuaternion(c.obj.quaternion); c.h = Math.atan2(f.z, f.x); } if (CBM.CB.on) CBM.netApply(c, s);
    if (s[9] > 0 && !c.done && G.mode === 'race') { c.done = true; c.finishT = s[9]; G.finishers.push(c); }
    spinWheels(c, dt);
  });
  // aventura / mundo doce online: socos e itens dos outros
  if (G.kind === 'adv') { const myKey = NET.role === 'host' ? 'host' : NET.me(); G.evSeen = G.evSeen || {};
    for (const [from, evs] of Object.entries(NET.peersEv || {})) { if (!evs) continue; for (const e of evs) { if (e.s <= (G.evSeen[from] || 0)) continue; G.evSeen[from] = e.s;
      if (e.fx === 'kit') { const want = e.who && e.who !== 'me' ? e.who : from, by = G.cars.find(c => c.net === want); if (by) ADV.netItem(by, e); continue; }
      if (e.ad != null) { const tgt = e.t === myKey ? G.cars.find(c => c.me) : NET.role === 'host' && /^bot\d+$/.test(e.t) ? G.cars.find(c => c.bot && c.botIdx === +e.t.slice(3)) : null; if (tgt) ADV.netHit(tgt, e.ad, e.sd || 1, null); } } }
    return; }
  // batalha online: dano e créditos que os outros mandaram
  if (!CBM.CB.on) return; const myKey = NET.role === 'host' ? 'host' : NET.me(), keyOf = c => c.me ? myKey : c.net ? c.net : 'bot' + c.botIdx, byKey = k => G.cars.find(c => keyOf(c) === k);
  G.evSeen = G.evSeen || {};
  for (const [from, evs] of Object.entries(NET.peersEv || {})) { if (!evs) continue; for (const e of evs) { if (e.s <= (G.evSeen[from] || 0)) continue; G.evSeen[from] = e.s;
    const tgt = e.t === myKey ? G.cars.find(c => c.me) : NET.role === 'host' && e.t && /^bot\d+$/.test(e.t) ? G.cars.find(c => c.bot && c.botIdx === +e.t.slice(3)) : null;
    if (e.fx) { CBM.netFx(e, byKey(e.by)); continue; }
    if (!tgt) continue; if (e.k) { tgt.kills = (tgt.kills || 0) + 1; tgt.pts = (tgt.pts || 0) + 1; if (tgt.me) toast(`Você destruiu ${e.v || 'um carrinho'}! 💥`, 1500); continue; }
    CBM.netDamage(tgt, e.d, byKey(e.by), e.at); } }
}

// mochila na tela: os itens juntados; toque para escolher qual o botão roxo vai usar
function bagUI(me) { const b = me.bag || [], key = b.join(',') + '|' + (me.sel || 0) + '|' + (CBM.CB.bagMax || 3); if (G.bagKey === key) return; G.bagKey = key; const el = $('bag'); el.classList.toggle('hide', !CBM.CB.on);
  el.innerHTML = Array.from({ length: CBM.CB.bagMax || 3 }, (_, i) => `<button data-s="${i}" class="${i === (me.sel || 0) && b[i] ? 'on' : ''}" ${b[i] ? '' : 'disabled'}>${b[i] ? CBM.ITEMS[b[i]].e : ''}</button>`).join('');
  el.querySelectorAll('[data-s]').forEach(x => x.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if ((me.sel || 0) === +x.dataset.s && me.bag[+x.dataset.s]) { CBM.useItem(me); } else { CBM.selectItem(me, +x.dataset.s); AU.sfx('tap'); } G.bagKey = null; }); }
/* ---------------- configurações ---------------- */
function openSettings() {
  const box = $('setBox'); const opt = (k, list, cur) => `<div class="seg">${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const draw = () => { box.innerHTML = `<h2>⚙️ Configurações</h2>
    <div class="lbl">👤 Nome do piloto</div><input class="txt" id="sName" maxlength="14" value="${esc(CFG.me || '')}" placeholder="Seu nome">
    <div class="lbl">🔊 Som</div>${opt('snd', [[true, 'Ligado'], [false, 'Desligado']], CFG.snd)}
    <div class="lbl">🎙️ Locutor (Kill, Double kill)</div>${opt('voz', [[true, 'Ligado'], [false, 'Desligado']], CFG.voz !== false)}
    <div class="lbl">🖼️ Imagem</div>${opt('q', [['alta', 'Caprichada'], ['leve', 'Leve (mais rápido)']], CFG.q)}
    <div class="lbl">🎥 Câmera ao começar</div>${opt('cam', [[0, 'Atrás'], [1, 'De cima'], [2, 'No chão'], [3, 'De lado'], [4, 'De frente']], CFG.cam || 0)}
    <div class="lbl">🎮 Botões na tela</div>${opt('pads', [['n', 'Normais'], ['g', 'Grandes']], CFG.pads || 'n')}
    <div class="lbl">🎮 Direção</div>${opt('steerMode', [['botoes', '◀ ▶ Botões'], ['arrasto', '👆 Arrastar o dedo']], CFG.steerMode || 'botoes')}
    <p style="font-size:12.5px;opacity:.75;margin:2px 0 4px">${CFG.steerMode === 'arrasto' ? 'Encoste o dedo no lado esquerdo da tela e arraste para os lados: quanto mais longe, mais vira.' : 'Setas para virar; troque para arrastar se preferir dirigir com o dedo.'}</p>
    <button class="btn" id="sPads" style="width:100%">🕹️ Ajustar posição e tamanho dos botões (👊, turbo, freio…)</button>
    <div class="lbl">📳 Vibrar nas batidas</div>${opt('vib', [[true, 'Sim'], [false, 'Não']], CFG.vib !== false)}
    <div class="lbl">🤖 Robôs na partida</div>${opt('bots', [1, 2, 3, 4, 5, 6, 7].map(n => [n, n]), CFG.bots ?? 3)}
    <div class="lbl">🚗 Robôs usam</div>${opt('colBots', [[true, 'Meus carrinhos da coleção'], [false, 'Carrinhos do jogo']], CFG.colBots !== false)}
    <div class="lbl">🧠 Dificuldade dos robôs</div>${opt('dif', [['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']], CFG.dif || 'normal')}
    <div class="lbl">🛣️ Andar</div>${opt('roam', [[false, 'Só na estrada'], [true, 'Livre pela mesa']], CFG.roam)}
    <div class="lbl">🎒 Itens na mochila (batalha)</div>${opt('bag', [1, 2, 3, 4, 5].map(n => [n, n]), CFG.bag || 3)}
    <div class="lbl">⏱️ Tempo da batalha</div>${opt('btime', [[2, '2 min'], [3, '3 min'], [5, '5 min'], [8, '8 min']], CFG.btime || 3)}
    <div class="lbl">👀 Ao perder na batalha</div>${opt('spec', [[true, 'Assistir quem está ganhando'], [false, 'Ir para o resultado']], CFG.spec !== false)}
    <div class="lbl">🤖 IA e internet</div><p id="sAiSt" style="font-size:13.5px;margin:2px 0 6px">verificando…</p>
    ${!AIF.IS_APK ? '' : `<div style="display:flex;gap:6px"><input class="txt" id="sGemK" type="password" autocomplete="off" placeholder="Chave do Gemini (AIza…)" value="${esc(AIF.AIF.key)}" style="flex:1;min-width:0"><button class="btn" id="sGemT" style="flex:none">Testar</button></div><p style="font-size:12.5px;opacity:.75;margin:4px 0">Grátis em aistudio.google.com › Get API key. Fica só neste celular; o Gemini cobra a sua cota quando você usa “Completar com IA”. ${AIF.AIF.model ? 'Modelo: ' + esc(AIF.AIF.model) : ''}</p>`}
    <table class="aitab"><tr><td><b>Funciona sem internet</b></td><td>escanear e recortar com IA, lapidar, girar foto, oficina, corrida, batalha com robôs, loja, criar arena</td></tr><tr><td><b>Precisa de internet</b></td><td>✨ Completar com IA (frente, trás, cima, baixo) e 🌐 batalha online</td></tr><tr><td><b>No APK</b></td><td>a IA é o Gemini, com a sua chave; o Claude só funciona dentro do claude.ai</td></tr><tr><td><b>No claude.ai</b></td><td>o Claude identifica e desenha as vistas, sem chave; o Gemini não pode ser chamado de lá</td></tr></table>
    <p style="font-size:13px;opacity:.75;margin-top:12px">Moedas: ${CFG.money || 0} 🪙 · Race Maker ecaR v${VERSION} · criado por Diorge Terra</p>`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { AU.sfx('tap'); const k = b.dataset.k; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v;
      if (k === 'snd') { if (CFG.snd !== v) toggleSound(); } else CFG[k] = v; if (k === 'steerMode') applyPads(); if (k === 'q') W.setQuality(v); if (k === 'pads') document.body.classList.toggle('bigpads', v === 'g'); save(); syncMenu(); draw(); });
    $('sName').oninput = e => { CFG.me = e.target.value; save(); };
    $('sPads').onclick = () => { AU.sfx('ui'); panel('pSet', false); openPadEditor(); };
    AIF.aiEnv().then(e => { const el = $('sAiSt'); if (!el) return; el.textContent = !e.on ? (e.apk ? '📴 Sem internet: no APK offline as funções online ficam limitadas (Completar com IA e batalha online desligados).' : '📴 Sem internet agora.') : e.claude ? '🟢 Online · Claude disponível para completar o carrinho.' : e.gemini ? '🟢 Online · Gemini pronto para completar o carrinho.' : e.canGemini ? '🟡 Online · cole a chave do Gemini para usar o Completar com IA.' : '🟡 Online · IA indisponível aqui.'; });
    if ($('sGemT')) $('sGemT').onclick = async () => { const k = $('sGemK').value.trim(), el = $('sAiSt'); if (!k) { AIF.AIF.key = ''; AIF.AIF.model = ''; el.textContent = 'Chave apagada.'; return; } el.textContent = 'testando a chave…'; try { await AIF.gemSetup(k); AU.sfx('win'); draw(); } catch (er) { AU.sfx('beep'); el.textContent = '⚠️ ' + er.message; } }; };
  draw(); panel('pSet');
}
/* ---------------- loja: armas e melhorias com as moedas ---------------- */
const SHOP = [
  { k: 'missil', e: '🚀', n: '3 mísseis', d: 'perseguem o carrinho da frente', p: 150, inv: 3 },
  { k: 'mina', e: '💣', n: '3 minas', d: 'deixe no caminho de quem vem atrás', p: 110, inv: 3 },
  { k: 'escudo', e: '🛡️', n: '2 campos de força', d: '6 segundos sem levar dano', p: 140, inv: 2 },
  { k: 'turbo', e: '⚡', n: '3 turbos', d: 'arrancada na hora', p: 80, inv: 3 },
  { k: 'metralhadora', e: '🔫', n: '3 metralhadoras', d: 'rajada de 16 tiros', p: 160, inv: 3 },
  { k: 'tiro', e: '🎯', n: '10 tiros', d: 'tiro comum, mira no carrinho da frente', p: 90, inv: 10 },
  { k: 'portal', e: '🌀', n: '3 armas portal', d: 'atira o portal e o carrinho aparece lá', p: 180, inv: 3 },
  { k: 'minaT', e: '⏱️', n: '5 minas temporárias', d: 'explodem sozinhas em 10 s', p: 100, inv: 5 },
  { k: 'invis', e: '👻', n: '2 invisíveis', d: '6 s sem ser visto pelos outros', p: 170, inv: 2 },
  { k: 'disfarce', e: '🎭', n: '2 disfarces', d: 'vira um objeto da fase por 8 s', p: 150, inv: 2 },
  { k: 'gancho', e: '🦾', n: 'Mini gancho', d: 'braço na frente do carrinho (vem com soco 🥊)', p: [500], up: true, max: 1 },
  { k: 'espada', e: '🗡️', n: 'Espada no gancho', d: 'golpe largo dos dois lados', p: [250], up: true, max: 1, need: 'gancho' },
  { k: 'laser', e: '🔦', n: 'Laser no gancho', d: 'raio de longe', p: [350], up: true, max: 1, need: 'gancho' },
  { k: 'vida', e: '💠', n: 'Vida extra', d: '+1 bolinha de vida na Arena (até 2)', p: [400, 800], up: true, max: 2 },
  { k: 'blind', e: '🔩', n: 'Blindagem', d: '−15% de dano por nível (até 3)', p: [350, 650, 950], up: true, max: 3 },
  { k: 'ima', e: '🧲', n: 'Ímã de moedas', d: 'puxa as moedas de mais longe', p: [300], up: true, max: 1 },
];
function openShop(before) {
  return new Promise(res => {
    const draw = () => { CFG.inv = CFG.inv || {}; CFG.up = CFG.up || {};
      $('shopT').textContent = before ? '🛒 Antes da batalha' : '🛒 Loja';
      const arena = isArena(getTrack(CFG.track)), hk = CFG.up.gancho ? ['soco'].concat(CFG.up.espada ? ['espada'] : [], CFG.up.laser ? ['laser'] : []) : [];
      const part = before ? `<div class="glbl" style="font-weight:700">⚙️ Partida</div>${arena ? `<div class="seg" style="flex-wrap:wrap">${Object.entries(AMODES).map(([k, v]) => `<button data-am="${k}" class="${CFG.amode === k ? 'on' : ''}">${v[0]}</button>`).join('')}</div><p style="font-size:13px;opacity:.8;margin:4px 0 8px">${AMODES[CFG.amode][1]}</p>` : ''}
        <div class="seg" style="flex-wrap:wrap"><button data-op="spec" class="${CFG.spec ? 'on' : ''}">👀 Ao perder, assistir quem está ganhando ${CFG.spec ? '✓' : ''}</button><button data-op="voz" class="${CFG.voz ? 'on' : ''}">🎙️ Locutor (Kill, Double kill) ${CFG.voz ? '✓' : ''}</button></div>
        ${hk.length > 1 ? `<div class="seg" style="margin-top:6px">${hk.map(h => `<button data-hk="${h}" class="${(CFG.up.hookAtt || 'soco') === h ? 'on' : ''}">🦾 ${CBM.HOOKS[h].e} ${CBM.HOOKS[h].n}</button>`).join('')}</div>` : ''}<hr style="opacity:.15;margin:10px 0">` : '';
      const pf = perfOf(CFG.car), perfH = `<div class="glbl" style="font-weight:700">🏎️ Performance do ${esc(carName(CFG.car))}</div><div class="shop">${Object.entries(PERF).map(([k, it]) => { const lv = pf[k], done = lv >= 3, price = done ? 0 : it.p[lv]; return `<div class="it"><div class="e">${it.e}</div><div><b>${it.n}</b><small>${it.d}</small><div class="own">nível ${lv}/3 ${'▰'.repeat(lv)}${'▱'.repeat(3 - lv)}</div></div><button class="btn${!done && (CFG.money || 0) >= price ? ' p' : ''}" data-pf="${k}" ${done || (CFG.money || 0) < price ? 'disabled' : ''}>${done ? 'máximo' : price + ' 🪙'}</button></div>`; }).join('')}</div><hr style="opacity:.15;margin:10px 0">`;
      $('shopBox').innerHTML = `${part}<p style="text-align:center;font-size:20px;margin:0 0 10px">Você tem <b style="color:#ffd23a">${CFG.money || 0} 🪙</b></p>${perfH}<div class="glbl" style="font-weight:700">🧰 Itens e melhorias de batalha</div><div class="shop">${SHOP.filter(it => !it.need || CFG.up[it.need]).map(it => { const lv = CFG.up[it.k] || 0, done = it.up && lv >= it.max, price = it.up ? (done ? 0 : it.p[lv]) : it.p, own = it.up ? `nível ${lv}/${it.max}` : `você tem ${CFG.inv[it.k] || 0}`;
        return `<div class="it"><div class="e">${it.e}</div><div><b>${it.n}</b><small>${it.d}</small><div class="own">${own}</div></div><button class="btn${!done && (CFG.money || 0) >= price ? ' p' : ''}" data-b="${it.k}" ${done || (CFG.money || 0) < price ? 'disabled' : ''}>${done ? 'máximo' : price + ' 🪙'}</button></div>`; }).join('')}</div>
        <p style="font-size:13px;opacity:.8;margin-top:10px">Moedas: pegue as 🪙 na pista, quebre caixas de papelão, destrua os outros (você leva 20% das moedas deles) e ganhe bônus pela posição. Itens comprados aparecem em botões na corrida.</p>
        ${before ? '<div class="row"><button class="btn p big" id="shGo" style="flex:1">Começar a batalha ›</button></div>' : ''}`;
      $('shopBox').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const it = SHOP.find(x => x.k === b.dataset.b), lv = CFG.up[it.k] || 0, price = it.up ? it.p[lv] : it.p; if ((CFG.money || 0) < price) return; CFG.money -= price; if (it.up) { CFG.up[it.k] = lv + 1; if (it.k === 'espada' || it.k === 'laser') CFG.up.hookAtt = it.k; } else CFG.inv[it.k] = (CFG.inv[it.k] || 0) + it.inv; save(); AU.sfx('buy'); syncMenu(); draw(); });
      $('shopBox').querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { const k = b.dataset.pf, p = perfOf(CFG.car), price = PERF[k].p[p[k]]; if (p[k] >= 3 || (CFG.money || 0) < price) return; CFG.money -= price; p[k]++; CFG.perf = CFG.perf || {}; CFG.perf[CFG.car] = p; save(); AU.sfx('buy'); if (k === 'motor') { AU.init(); AU.rev(); } syncMenu(); draw(); });
      $('shopBox').querySelectorAll('[data-am]').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.amode = b.dataset.am; save(); syncMenu(); draw(); });
      $('shopBox').querySelectorAll('[data-op]').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG[b.dataset.op] = !CFG[b.dataset.op]; save(); draw(); });
      $('shopBox').querySelectorAll('[data-hk]').forEach(b => b.onclick = () => { AU.sfx('tap'); CFG.up.hookAtt = b.dataset.hk; save(); draw(); });
      $('shGo') && ($('shGo').onclick = () => { AU.sfx('ui'); $('pShop').onclose = null; panel('pShop', false); res(true); });
    };
    draw(); $('pShop').onclose = () => res(false); panel('pShop');
  });
}
// botões das armas compradas durante a partida
function invUI() {
  const box = $('inv'); if (!CBM.CB.on) { box.classList.add('hide'); return; } const me = G.cars.find(c => c.me); box.classList.remove('hide');
  box.innerHTML = Object.keys(CBM.ITEMS).filter(k => (CFG.inv || {})[k] > 0).map(k => `<button data-u="${k}" aria-label="${CBM.ITEMS[k].n}">${CBM.ITEMS[k].e}<i>${CFG.inv[k]}</i></button>`).join('');
  box.querySelectorAll('[data-u]').forEach(b => b.onpointerdown = e => { e.preventDefault(); if (G.mode !== 'race' || !me) return; CBM.useInv(me, b.dataset.u); });
}
// renascer na Arena: no canto mais longe dos outros
function arenaRespawn(c) { const sp = CBM.CB.arena.spawns; let best = sp[0], bd = -1; sp.forEach(p => { const d = Math.min(...G.cars.filter(o => o !== c && !o.out).map(o => Math.hypot(o.x - p[0], o.z - p[1])), 999); if (d > bd) { bd = d; best = p; } }); Object.assign(c, { x: best[0], z: best[1], h: Math.atan2(-best[1], -best[0]), v: 10, jy: 0, jv: 0, air: false, gy: 0, flip: null }); placeCar(c); }
// apresentação: a câmera gira em volta do seu carrinho, mostra os adversários e a arena com as rampas
async function introCam(me) {
  G.mode = 'intro'; $('hud').classList.remove('hide'); $('ctl').style.visibility = 'hidden'; const box = $('intro'); box.classList.remove('hide'); let skip = false; const sk = () => { skip = true; }; setTimeout(() => addEventListener('pointerdown', sk), 200);
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const shot = (dur, fn, text) => new Promise(res => { if (skip) return res(); $('introT').textContent = text; const t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / dur); fn(ease(k), k); W.cam.up.set(0, 1, 0); W.cam.lookAt(camLook); if (k < 1 && !skip) requestAnimationFrame(f); else res(); }; f(); });
  const around = (c, a0, span, r0, r1, y0, y1) => k => { const a = a0 + span * k, r = r0 + (r1 - r0) * k, y = (c.jy || 0); W.cam.position.set(c.x + Math.cos(a) * r, y + y0 + (y1 - y0) * k, c.z + Math.sin(a) * r); camLook.set(c.x, y + 1.3, c.z); };
  AU.sfx('whoosh');
  await shot(2800, around(me, me.h + Math.PI * .6, Math.PI * 1.7, 16, 12, 3, 6), `${me.name} · você`);
  for (const c of G.cars.filter(c => !c.me).slice(0, 3)) await shot(1150, around(c, c.h + .6, 1.2, 11, 9, 2.5, 4), `${c.name} 🤖`);
  const A = CBM.CB.arena;
  if (A) { const R = CBM.CB.ramps[0]; await shot(2600, k => { const a = -1.2 + k * 1.1, H = Math.max(A.AX, A.AZ); W.cam.position.set(Math.cos(a) * H * 1.05, H * (.55 - k * .2), Math.sin(a) * H * .9); camLook.set(0, 0, 0); }, `${A.name}`);
    if (R) await shot(1700, k => { W.cam.position.set(R.x - R.c * 30 - R.s * 14, 6 + k * 3, R.z - R.s * 30 + R.c * 14); camLook.set(R.x, R.h * .5, R.z); }, 'Rampas de salto! 🛹  Caixas ❓  Corações ❤️  Moedas 🪙'); }
  else if (W.track) { await shot(2200, k => { W.cam.position.set(Math.cos(k * 1.2) * 150, 160 - k * 30, Math.sin(k * 1.2) * 110 + 60); camLook.set(0, 0, 0); }, `${curTrack.name} · ${CFG.laps} volta(s)`); }
  removeEventListener('pointerdown', sk); box.classList.add('hide'); $('ctl').style.visibility = '';
}

/* ---------------- editor de arena: monte a sua própria fase de batalha ---------------- */
const AE = { t: null, tool: 'rampa', rot: 0, obj: 0 };
const AE_TOOLS = [['rampa', '🛹', 'Rampa'], ['andar', '🏔️', 'Andar'], ['caixa', '📦', 'Caixa que quebra'], ['objeto', '🧸', 'Objeto'], ['obst', '🧱', 'Obstáculo'], ['item', '❓', 'Caixa de item'], ['coracao', '❤️', 'Coração'], ['apagar', '🗑️', 'Apagar']];
const AE_MAX = { ramps: 18, plats: 6, crates: 30, objs: 60, obs: 14, boxes: 20, hearts: 10 };
function openArenaEditor(t) {
  AE.t = t ? JSON.parse(JSON.stringify(t)) : { id: 'u' + Date.now().toString(36), name: 'Minha arena', kind: 'arena', theme: 'quarto', size: 'grande', custom: { ramps: [], plats: [], obs: [], crates: [], objs: [], boxes: [], hearts: [] } };
  AE.t.custom = Object.assign({ ramps: [], plats: [], obs: [], crates: [], objs: [], boxes: [], hearts: [] }, AE.t.custom || {});
  GR.closeGarage(); clearCars(); $('menu').classList.add('off', 'hide'); $('hud').classList.add('hide'); G.mode = 'aedit'; aeBuild(); aeUI(); $('aed').classList.remove('hide');
}
function aeBuild() { CBM.clear(); CBM.resetTrack(); G.kind = 'arena'; G.path = null; curTrack = null; CBM.buildArena(AE.t); CBM.editorMarks(AE.t); const A = CBM.CB.arena, port = W.cam.aspect < .8; const h = port ? Math.max(A.AX * 2.6, A.AZ * 3.6) : Math.max(A.AX * 1.25, A.AZ * 1.9); W.cam.up.set(0, 1, 0); W.cam.position.set(0, h, A.AZ * .5); W.cam.lookAt(0, 0, A.AZ * .04); }
function aeCount() { const C = AE.t.custom; return Object.keys(AE_MAX).map(k => (C[k] || []).length).reduce((a, b) => a + b, 0); }
function aeUI() {
  const box = $('aed'), C = AE.t.custom, S = CBM.ASIZES;
  box.innerHTML = `<div class="aetop"><input class="txt" id="aeN" maxlength="24" value="${esc(AE.t.name)}"><div class="seg">${Object.entries(S).map(([k, v]) => `<button data-sz="${k}" class="${AE.t.size === k ? 'on' : ''}">${v.n}</button>`).join('')}</div><button class="btn" id="aeTh">${AE.t.theme === 'natal' ? '🎄 Natal' : '🏠 Quarto'}</button></div>
    <div class="aebot"><div class="aetools">${AE_TOOLS.map(([k, e, n]) => `<button data-tl="${k}" class="${AE.tool === k ? 'on' : ''}"><span>${e}</span>${n}</button>`).join('')}</div>
    <div class="row"><button class="btn" id="aeRot">↻ Girar rampa (${AE.rot}°)</button><button class="btn" id="aeUndo">↩ Desfazer</button><button class="btn" id="aeX">Sair</button><button class="btn" id="aeSave">💾 Salvar</button><button class="btn p" id="aePlay">⚔️ Jogar</button></div>
    <p class="aeh">Toque no chão para colocar. ${aeCount()} peças · rampas ${C.ramps.length}/${AE_MAX.ramps} · caixas ❓ ${C.boxes.length}/${AE_MAX.boxes} · corações ${C.hearts.length}/${AE_MAX.hearts}. Sem caixas ❓ ou corações, o jogo coloca automático.</p></div>`;
  $('aeN').oninput = e => { AE.t.name = e.target.value || 'Minha arena'; };
  box.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => { AU.sfx('tap'); AE.t.size = b.dataset.sz; aeBuild(); aeUI(); });
  $('aeTh').onclick = () => { AU.sfx('tap'); AE.t.theme = AE.t.theme === 'natal' ? 'quarto' : 'natal'; aeBuild(); aeUI(); };
  box.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { AU.sfx('tap'); AE.tool = b.dataset.tl; aeUI(); });
  $('aeRot').onclick = () => { AU.sfx('tap'); AE.rot = (AE.rot + 45) % 360; const R = AE.t.custom.ramps; if (R.length && AE.lastK === 'ramps') { R[R.length - 1][2] = AE.rot * Math.PI / 180; aeBuild(); } aeUI(); };
  $('aeUndo').onclick = () => { AU.sfx('tap'); const k = AE.hist && AE.hist.pop(); if (k && AE.t.custom[k].length) { AE.t.custom[k].pop(); if (k === 'plats') AE.t.custom.ramps.pop(); aeBuild(); aeUI(); } };
  $('aeX').onclick = () => { AU.sfx('tap'); $('aed').classList.add('hide'); G.mode = 'boot'; toMenu(); };
  $('aeSave').onclick = () => { aeSave(); toast('Arena salva! Ela aparece em 🏟️ Arenas e no Online.', 2400); };
  $('aePlay').onclick = () => { aeSave(); CFG.track = AE.t.id; save(); $('aed').classList.add('hide'); G.mode = 'boot'; G.dirty = true; toMenu().then(() => { startRace(); }); };
}
function aeSave() { AE.t.name = (AE.t.name || 'Minha arena').trim(); CFG.tracks = (CFG.tracks || []).filter(x => x.id !== AE.t.id).concat([JSON.parse(JSON.stringify(AE.t))]); save(); AU.sfx('ui'); G.dirty = true; }
function aeDown(e) {
  if (G.mode !== 'aedit' || e.target !== W.R.domElement) return; const p = groundAt(e); if (!p) return; const A = CBM.CB.arena, C = AE.t.custom; if (Math.abs(p.x) > A.AX - 6 || Math.abs(p.z) > A.AZ - 6) return;
  const x = Math.round(p.x), z = Math.round(p.z), add = (k, v) => { if ((C[k] || []).length >= AE_MAX[k]) { toast('Limite dessa peça atingido.'); return false; } C[k].push(v); AE.hist = AE.hist || []; AE.hist.push(k); AE.lastK = k; return true; };
  const T = AE.tool; let ok = false;
  if (T === 'rampa') ok = add('ramps', [x, z, AE.rot * Math.PI / 180, 22, 18, 5]);
  else if (T === 'andar') { if ((C.plats || []).length < AE_MAX.plats) { C.plats.push([x, z, 50, 40, 8]); C.ramps.push([x - 25 - 12, z, 0, 24, 16, 8]); AE.hist = AE.hist || []; AE.hist.push('plats'); ok = true; } else toast('Limite de andares.'); }
  else if (T === 'caixa') ok = add('crates', [x, z]);
  else if (T === 'objeto') { ok = add('objs', [x, z, CBM.PROPS[AE.obj % CBM.PROPS.length], +(Math.random() * 6.28).toFixed(2)]); AE.obj++; }
  else if (T === 'obst') ok = add('obs', [x, z, 6]);
  else if (T === 'item') ok = add('boxes', [x, z]);
  else if (T === 'coracao') ok = add('hearts', [x, z]);
  else if (T === 'apagar') { let bk = null, bi = -1, bd = 16; for (const k of Object.keys(AE_MAX)) (C[k] || []).forEach((v, i) => { const d = Math.hypot(v[0] - x, v[1] - z); if (d < bd) { bd = d; bk = k; bi = i; } }); if (bk) { C[bk].splice(bi, 1); ok = true; } }
  if (ok) { AU.sfx(T === 'apagar' ? 'tap' : 'place'); aeBuild(); aeUI(); }
}

/* ---------------- início ---------------- */
async function boot() {
  applyPads();
  $('ver').textContent = 'v' + VERSION; document.body.classList.toggle('bigpads', CFG.pads === 'g');
  WD.init($('v')); W.R.domElement.addEventListener('pointerdown', aeDown); W.setQuality(CFG.q);
  if (!CFG.tracks) CFG.tracks = [];
  for (const t of CFG.tracks) if (t.photo) { try { t._photoImg = await CP.loadURL(t.photo); } catch (e) { } }
  myCars = await CP.listCars(); if (!DEMO_CARS.some(c => c.id === CFG.car) && !myCars.some(c => c.id === CFG.car)) CFG.car = 'demo0';
  await toMenu(); requestAnimationFrame(frame);
  setTimeout(() => $('fade').style.opacity = 0, 300);
  ['amb', 'mus', 'sfx'].forEach(k => AU.set(k, CFG.snd));
  addEventListener('pointerdown', () => AU.init(), { once: true });
  window.PM = { G, W, CFG, startRace, openEditor, openMaker, toMenu, CP, openGarage, THREE, toyCar, ANGLES, syncMenu, VIEWS, buildCar, GR, MK, MKE, NET, VERSION };
}
boot();
