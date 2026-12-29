// Biblioteca 3D: modelos .glb/.obj que o jogador importa (baixados por ele) ficam guardados no aparelho.
// Cada modelo é deitado no tamanho padrão do jogo e ganha uma "assinatura" da silhueta de lado;
// ao escanear, a foto é comparada com a biblioteca e com os tipos de carroceria.
// Race Maker ecaR — criado por Diorge Terra
import * as THREE from 'three';
import { GLTFLoader } from './lib/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from './lib/jsm/loaders/OBJLoader.js';
import { STLLoader } from './lib/jsm/loaders/STLLoader.js';
import { FBXLoader } from './lib/jsm/loaders/FBXLoader.js';
import { CAR_L } from '../../../js3d/car.js';
import * as CP from './capture.js';

const ST = 'models';
const tx = (mode, fn) => CP.db().then(d => new Promise((res, rej) => { const t = d.transaction(ST, mode), r = fn(t.objectStore(ST)); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
export const listModels = () => tx('readonly', s => s.getAll()).then(a => a || []).catch(() => []);
export const getModel = id => tx('readonly', s => s.get(id));
export const putModel = rec => tx('readwrite', s => s.put(rec));
export const deleteModel = id => tx('readwrite', s => s.delete(id));

const cache = {};
export const KINDS = { carro: 'Carroceria', roda: 'Rodas', motor: 'Motor', peca: 'Peça' };
async function parse(rec) {
  if (rec.ext === 'stl') { const geo = new STLLoader().parse(rec.data); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: rec.color || (rec.kind === 'roda' ? '#d4d6da' : rec.kind === 'motor' ? '#9a9ea6' : '#c8202a'), metalness: rec.kind === 'carro' ? .3 : .8, roughness: .32, clearcoat: rec.kind === 'carro' ? 1 : .3, side: THREE.DoubleSide })); const g = new THREE.Group(); g.add(m); return g; }
  if (rec.ext === 'fbx') return new FBXLoader().parse(rec.data, '');
  if (rec.ext === 'obj') return new OBJLoader().parse(typeof rec.data === 'string' ? rec.data : new TextDecoder().decode(rec.data));
  return await new Promise((res, rej) => new GLTFLoader().parse(rec.data, '', g => res(g.scene), rej));
}
// deita o modelo: comprimento no eixo x, frente para +x, rodas no chão, comprimento = carrinho padrão
function normalize(obj, rec) {
  if (rec.kind && rec.kind !== 'carro') return normalizeUnit(obj, rec);
  const g = new THREE.Group(); g.add(obj); obj.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
  if (s.z > s.x) obj.rotation.y = Math.PI / 2;
  obj.rotation.y += (rec.rotY || 0) * Math.PI / 2; obj.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(obj); s = b.getSize(new THREE.Vector3());
  const k = CAR_L / Math.max(1e-6, s.x); obj.scale.multiplyScalar(k); obj.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(obj); const c = b.getCenter(new THREE.Vector3()); obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && o.material.map) o.material.map.anisotropy = 8; } });
  g.userData.dims = { L: CAR_L, W: s.z * k, H: s.y * k }; return g;
}
// rodas: o eixo (menor medida) vira o eixo z e o diâmetro vale 1; motor/peça: maior medida vale 1, apoiado no y=0
function normalizeUnit(obj, rec) {
  const g = new THREE.Group(); g.add(obj); obj.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
  if (rec.kind === 'roda') { if (s.x <= s.y && s.x <= s.z) obj.rotation.y = Math.PI / 2; else if (s.y <= s.x && s.y <= s.z) obj.rotation.x = Math.PI / 2; }
  obj.rotation.y += (rec.rotY || 0) * Math.PI / 2; obj.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(obj); s = b.getSize(new THREE.Vector3());
  const k = 1 / Math.max(1e-6, rec.kind === 'roda' ? Math.max(s.x, s.y) : Math.max(s.x, s.y, s.z)); obj.scale.multiplyScalar(k); obj.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(obj); const c = b.getCenter(new THREE.Vector3()); obj.position.sub(c); if (rec.kind !== 'roda') obj.position.y += (b.max.y - b.min.y) / 2;
  obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { unit: true, t: Math.max(.05, s.z * k), kind: rec.kind }; return g;
}
export const getCached = id => cache[id] ? cache[id].base : null;
export async function ensure(id) { if (!id || cache[id]) return !!cache[id]; const rec = await getModel(id); if (!rec) return false; cache[id] = { rec, base: normalize(await parse(rec), rec) }; return true; }
export async function ensureParams(p) { const ids = [p && p.libWheel].concat(((p && p.parts) || []).filter(x => x.k === 'lib').map(x => x.id)).filter(Boolean); for (const id of ids) { try { await ensure(id); } catch (e) { console.warn(e); } } }
export async function instance(id) {
  if (!cache[id]) { const rec = await getModel(id); if (!rec) return null; cache[id] = { rec, base: normalize(await parse(rec), rec) }; }
  const o = cache[id].base.clone(true), r = new THREE.Group(); r.add(o); r.userData = { wheels: [], kind: 'model', dims: cache[id].base.userData.dims, inner: o }; o.userData = { dims: cache[id].base.userData.dims };
  return r;
}
export const forget = id => { delete cache[id]; };
// silhueta de lado (frente para a direita) desenhada num quadro pequeno
let R = null;
function sideMask(obj, W = 192, H = 96) {
  if (!R) { R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true }); R.setSize(W, H); }
  const sc = new THREE.Scene(), white = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), o = obj.clone(true); o.traverse(m => { if (m.isMesh) m.material = white; }); sc.add(o);
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), hw = Math.max(s.x / 2, s.y / 2 * W / H) * 1.02;
  const cam = new THREE.OrthographicCamera(-hw, hw, hw * H / W, -hw * H / W, .1, 1000); cam.position.set(c.x, c.y, c.z + 200); cam.lookAt(c.x, c.y, c.z);
  R.setClearColor(0x000000, 0); R.render(sc, cam); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0); return cv;
}
// assinatura: altura de cima e de baixo em 48 pontos ao longo do comprimento + proporção altura/comprimento
export function signature(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null; const bw = x1 - x0 + 1, bh = y1 - y0 + 1, N = 48, top = [], bot = [];
  for (let i = 0; i < N; i++) { const x = Math.min(x1, x0 + Math.floor((i + .5) / N * bw)); let a = -1, b = -1; for (let y = y0; y <= y1; y++) if (d[(y * w + x) * 4 + 3] > 100) { if (a < 0) a = y; b = y; } top.push(a < 0 ? 0 : 1 - (a - y0) / bh); bot.push(b < 0 ? 0 : 1 - (b - y0 + 1) / bh); }
  return { top, bot, ar: bh / bw };
}
export function compare(A, B) {
  if (!A || !B) return 0; let e = 0, em = 0; const N = A.top.length;
  for (let i = 0; i < N; i++) { e += (A.top[i] - B.top[i]) ** 2 + .5 * (A.bot[i] - B.bot[i]) ** 2; em += (A.top[i] - B.top[N - 1 - i]) ** 2 + .5 * (A.bot[i] - B.bot[N - 1 - i]) ** 2; }
  const err = Math.sqrt(Math.min(e, em) / N) + Math.abs(Math.log(A.ar / B.ar)) * .35; return Math.max(0, 1 - err * 2.2);
}
export async function importFile(file, kind = 'carro') {
  // reconhece pelo conteúdo (no celular o arquivo às vezes chega sem extensão)
  const buf = await file.arrayBuffer(), u8 = new Uint8Array(buf.slice(0, 84)), head = new TextDecoder().decode(u8.slice(0, 64)), fn = file.name || '';
  let ext = 'glb';
  if (head.startsWith('glTF') || head.trim().startsWith('{')) ext = 'glb';
  else if (head.startsWith('Kaydara FBX') || head.startsWith('; FBX') || /\.fbx$/i.test(fn)) ext = 'fbx';
  else if (/\.stl$/i.test(fn) || /^solid\s/.test(head) || (buf.byteLength >= 84 && 84 + new DataView(buf).getUint32(80, true) * 50 === buf.byteLength)) ext = 'stl';
  else if (/(^|\n)\s*(v|o|g|#|mtllib|vn|vt|f)\s/.test(head) || /\.obj$/i.test(fn)) ext = 'obj';
  const name = fn.replace(/\.(glb|gltf|obj|stl|fbx)$/i, '').replace(/[_-]+/g, ' ').slice(0, 24) || KINDS[kind], data = ext === 'obj' ? new TextDecoder().decode(new Uint8Array(buf)) : buf;
  const rec = { id: 'm' + Date.now().toString(36), name, ext, kind, data, rotY: 0, added: Date.now() };
  const obj = normalize(await parse(rec), rec); if (kind === 'carro') rec.sig = signature(sideMask(obj)); rec.thumb = thumb(obj); await putModel(rec); cache[rec.id] = { rec, base: obj }; return rec;
}
export async function turn(id) { const rec = await getModel(id); if (!rec) return; rec.rotY = ((rec.rotY || 0) + (rec.kind && rec.kind !== 'carro' ? 1 : 2)) % 4; const obj = normalize(await parse(rec), rec); if (!rec.kind || rec.kind === 'carro') rec.sig = signature(sideMask(obj)); rec.thumb = thumb(obj); await putModel(rec); cache[id] = { rec, base: obj }; return rec; }
function thumb(obj) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(240, 150); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff', '#666', 2)); const dl = new THREE.DirectionalLight('#fff', 2); dl.position.set(5, 8, 6); s.add(dl);
  const o = obj.clone(true); o.rotation.y = -.6; if (obj.userData.unit) o.scale.setScalar(5); s.add(o); const cam = new THREE.PerspectiveCamera(30, 240 / 150, .1, 100); cam.position.set(9, 6, 13); cam.lookAt(0, obj.userData.unit && obj.userData.kind === 'roda' ? 0 : 1, 0);
  r.render(s, cam); const u = r.domElement.toDataURL('image/png'); r.dispose(); return u;
}
// tipo de carroceria pela silhueta (formas originais do jogo)
export const TYPES = { formula: ['Fórmula', 'form'], esportivo: ['Esportivo', 'esp'], muscle: ['Muscle', 'mus'], picape: ['Picape', 'pic'], suv: ['SUV / utilitário', 'pic'], van: ['Van / ônibus', null], hotrod: ['Hot rod', 'mus'] };
export function carType(sig) {
  if (!sig) return 'muscle'; const N = sig.top.length, t = sig.top, mx = Math.max(...t), belt = Math.max(...sig.bot) + (mx - Math.max(...sig.bot)) * .55;
  let c0 = -1, c1 = -1; for (let i = 0; i < N; i++) if (t[i] > belt + (mx - belt) * .55) { if (c0 < 0) c0 = i; c1 = i; }
  const span = (c1 - c0 + 1) / N, cen = (c0 + c1 + 1) / 2 / N, avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += t[i]; return s / (b - a); };
  const rear = avg(0, Math.floor(N * .3)), front = avg(Math.floor(N * .7), N), ar = sig.ar;
  if (ar < .26 && span < .3) return 'formula';
  if (ar > .5 && span > .6) return 'van';
  if (ar > .4 && span > .45) return 'suv';
  if (cen > .52 && rear < mx * .65 && span < .45) return 'picape';
  if (cen < .42 && front > rear * 1.05) return 'hotrod';
  if (ar < .34) return 'esportivo';
  return 'muscle';
}
export async function recognize(cutCanvas) {
  const sig = signature(cutCanvas), type = carType(sig), lib = await listModels();
  const hits = lib.filter(r => !r.kind || r.kind === 'carro').map(r => ({ rec: r, score: compare(sig, r.sig) })).sort((a, b) => b.score - a.score);
  return { sig, type, hits };
}
