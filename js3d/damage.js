// 💥 Física de dano: a lataria amassa onde bate (mais forte = amassado maior e mais fundo), com dano crítico
// o carrinho entorta e torce, uma batida violenta parte o carrinho ao meio (as duas metades voam e arrastam
// soltando faísca) e, quando perde rodas, ele arria daquele lado e o ferro raspa no chão soltando faísca.
import * as THREE from 'three';
import { W } from './geo.js';

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), M4 = new THREE.Matrix4();
const PIECES = [], hash = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

/* ---------------- faíscas e fumaça ---------------- */
let FX = null;
function fx() {
  if (FX && FX.pts.parent === W.scene) return FX;
  const n = 700, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; W.scene.add(pts);
  FX = { pts, n, p: Array.from({ length: n }, () => ({ t: 0 })), k: 0 }; return FX;
}
export function spark(x, y, z, n, vx = 0, vz = 0, pw = 1) { const F = fx(); for (let i = 0; i < n; i++) { const p = F.p[F.k = (F.k + 1) % F.n]; Object.assign(p, { x, y, z, vx: vx + (Math.random() - .5) * 18 * pw, vy: 3 + Math.random() * 12 * pw, vz: vz + (Math.random() - .5) * 18 * pw, t: .2 + Math.random() * .35, l: .5, hot: 1, gy: -999 }); } }
function smoke(x, y, z, n) { const F = fx(); for (let i = 0; i < n; i++) { const p = F.p[F.k = (F.k + 1) % F.n]; Object.assign(p, { x, y, z, vx: (Math.random() - .5) * 3, vy: 3 + Math.random() * 3, vz: (Math.random() - .5) * 3, t: .8 + Math.random() * .6, l: 1.4, hot: 0 }); } }
function fxStep(dt) {
  if (!FX) return; const F = FX, pa = F.pts.geometry.attributes.position, ca = F.pts.geometry.attributes.color;
  F.p.forEach((p, i) => { if (p.t > 0) { p.t -= dt; if (p.hot) p.vy -= 40 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.hot && p.y < p.gy) { p.y = p.gy; p.vy *= -.3; } const k = p.t / p.l; pa.setXYZ(i, p.x, p.y, p.z); if (p.hot) ca.setXYZ(i, 1, .55 + k * .45, .15 + k * .5); else ca.setXYZ(i, .25 * k, .25 * k, .27 * k); } else pa.setXYZ(i, 0, -999, 0); });
  pa.needsUpdate = true; ca.needsUpdate = true;
}

/* ---------------- malha mais fina (carrinhos de poucos polígonos não teriam onde amassar) ---------------- */
function refine(geo, maxLen, budget = 9000) {
  const g0 = geo.index ? geo.toNonIndexed() : geo.clone(), P = g0.attributes.position.array, N = g0.attributes.normal ? g0.attributes.normal.array : null, U = g0.attributes.uv ? g0.attributes.uv.array : null;
  const groups = g0.groups.length ? g0.groups : [{ start: 0, count: P.length / 3, materialIndex: 0 }];
  const outP = [], outN = [], outU = [], outG = []; let tris = 0; const m2 = maxLen * maxLen;
  const vert = (i) => ({ p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n: N ? [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]] : null, u: U ? [U[i * 2], U[i * 2 + 1]] : null });
  const mid = (a, b) => ({ p: a.p.map((v, k) => (v + b.p[k]) / 2), n: a.n ? a.n.map((v, k) => (v + b.n[k]) / 2) : null, u: a.u ? a.u.map((v, k) => (v + b.u[k]) / 2) : null });
  const d2 = (a, b) => (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2;
  for (const G of groups) {
    const st = outP.length / 3, stack = [];
    for (let t = G.start; t < G.start + G.count; t += 3) stack.push([vert(t), vert(t + 1), vert(t + 2)]);
    while (stack.length) {
      const T = stack.pop(), e = [d2(T[0], T[1]), d2(T[1], T[2]), d2(T[2], T[0])], k = e.indexOf(Math.max(...e));
      if (e[k] > m2 && tris + stack.length < budget) { const a = T[k], b = T[(k + 1) % 3], c = T[(k + 2) % 3], m = mid(a, b); stack.push([a, m, c], [m, b, c]); continue; }
      T.forEach(v => { outP.push(...v.p); if (N) outN.push(...v.n); if (U) outU.push(...v.u); }); tris++;
    }
    outG.push({ start: st, count: outP.length / 3 - st, materialIndex: G.materialIndex || 0 });
  }
  // solda vértices iguais (posição + normal) para não abrir rachaduras e manter a superfície lisa
  const map = new Map(), P2 = [], N2 = [], U2 = [], idx = [], q = v => Math.round(v * 1e4);
  for (let i = 0; i < outP.length / 3; i++) {
    const key = q(outP[i * 3]) + ',' + q(outP[i * 3 + 1]) + ',' + q(outP[i * 3 + 2]) + (N ? ',' + Math.round(outN[i * 3] * 50) + ',' + Math.round(outN[i * 3 + 1] * 50) + ',' + Math.round(outN[i * 3 + 2] * 50) : '') + (U ? ',' + q(outU[i * 2]) + ',' + q(outU[i * 2 + 1]) : '');
    let j = map.get(key); if (j == null) { j = P2.length / 3; map.set(key, j); P2.push(outP[i * 3], outP[i * 3 + 1], outP[i * 3 + 2]); if (N) N2.push(outN[i * 3], outN[i * 3 + 1], outN[i * 3 + 2]); if (U) U2.push(outU[i * 2], outU[i * 2 + 1]); }
    idx.push(j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setIndex(idx);
  outG.forEach(G => g.addGroup(G.start, G.count, G.materialIndex)); if (!geo.groups.length) g.clearGroups();
  return g;
}
/* ---------------- preparar o carrinho para amassar ---------------- */
function prep(c) {
  const obj = c.obj; if (!obj) return null; if (obj.userData.dmg) return obj.userData.dmg;
  const skip = new Set(); (obj.userData.wheels || []).forEach(w => w.traverse(o => skip.add(o)));
  obj.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), list = [], box = new THREE.Box3();
  obj.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || skip.has(o) || o.userData.nd || o.userData.xmas || !o.geometry || !o.geometry.attributes.position) return; if (o.geometry.userData.kit) { o.geometry = o.geometry.clone(); o.geometry.userData = {}; } // cópia só deste carro: as peças do kit são de todos
    let p = o.parent; while (p && p !== obj) { if (p.userData && p.userData.xmasRoot) return; p = p.parent; }
    const n = o.geometry.attributes.position.count; if (n < 8 || n > 80000) return;
    o.geometry.computeBoundingBox(); const bs = o.geometry.boundingBox.getSize(new THREE.Vector3()), big = Math.max(bs.x, bs.y, bs.z);
    o.geometry = n < 4000 && big > .4 && !o.geometry.attributes.color ? refine(o.geometry, big / 14) : o.geometry.clone(); const pa = o.geometry.attributes.position, orig = Float32Array.from(pa.array);
    const toCar = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), toMesh = toCar.clone().invert(), cp = new Float32Array(orig.length);
    for (let i = 0; i < pa.count; i++) { V1.fromArray(orig, i * 3).applyMatrix4(toCar); V1.toArray(cp, i * 3); box.expandByPoint(V1); }
    list.push({ o, pa, orig, cp, off: new Float32Array(orig.length), toMesh });
  });
  if (!list.length) return null;
  const inner = obj.userData.inner || obj.children.find(ch => ch.isGroup && !ch.userData.xmasRoot) || null;
  const D = obj.userData.dmg = { list, box, size: box.getSize(new THREE.Vector3()), mid: box.getCenter(new THREE.Vector3()), tw: 0, bend: 0, twA: 0, dents: 0, inner, base: inner ? { p: inner.position.clone(), r: inner.rotation.clone() } : null, prev: null, vl: new THREE.Vector3(), cd: 0, sag: [0, 0, 0] };
  return D;
}
// reescreve os vértices: original + amassados, depois a torção e o empeno do chassi
function rewrite(D) {
  const { size, mid } = D, hx = size.x / 2 || 1;
  for (const m of D.list) {
    const n = m.pa.count, a = m.pa.array;
    for (let i = 0; i < n; i++) {
      let x = m.cp[i * 3] + m.off[i * 3], y = m.cp[i * 3 + 1] + m.off[i * 3 + 1], z = m.cp[i * 3 + 2] + m.off[i * 3 + 2];
      if (D.tw || D.bend) { const t = (x - mid.x) / hx, ang = D.tw * t, yy = y - mid.y, cs = Math.cos(ang), sn = Math.sin(ang); y = mid.y + yy * cs - z * sn; z = yy * sn + z * cs; y -= D.bend * size.y * (1 - t * t); x -= D.bend * .15 * size.x * t * Math.abs(t) * .2; }
      V1.set(x, y, z).applyMatrix4(m.toMesh); a[i * 3] = V1.x; a[i * 3 + 1] = V1.y; a[i * 3 + 2] = V1.z;
    }
    m.pa.needsUpdate = true; { const gn = m.o.geometry.attributes.normal; if (gn && !(gn.array instanceof Float32Array)) m.o.geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(gn.count * 3), 3)); } m.o.geometry.computeVertexNormals(); m.o.geometry.computeBoundingSphere();
  }
}
// amassado num ponto (espaço do carrinho), empurrando na direção 'dir'
function dentLocal(D, pt, dir, k) {
  const { size } = D, r = size.length() * (.12 + .14 * k), depth = size.y * (.1 + .36 * k), lim = size.y * .55, r2 = r * r;
  for (const m of D.list) {
    const n = m.pa.count;
    for (let i = 0; i < n; i++) {
      const dx = m.cp[i * 3] - pt.x, dy = m.cp[i * 3 + 1] - pt.y, dz = m.cp[i * 3 + 2] - pt.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue;
      const f = Math.pow(1 - Math.sqrt(d2) / r, 2) * (.65 + .7 * hash(Math.round(m.cp[i * 3] * 7) * 31 + Math.round(m.cp[i * 3 + 1] * 7) * 17 + Math.round(m.cp[i * 3 + 2] * 7))), dd = depth * f;
      let ox = m.off[i * 3] + dir.x * dd, oy = m.off[i * 3 + 1] + dir.y * dd - dd * .15, oz = m.off[i * 3 + 2] + dir.z * dd;
      const L = Math.hypot(ox, oy, oz); if (L > lim) { ox *= lim / L; oy *= lim / L; oz *= lim / L; }
      m.off[i * 3] = ox; m.off[i * 3 + 1] = oy; m.off[i * 3 + 2] = oz;
    }
  }
  D.dents++;
}
// batida vinda de um lado: 'side' = vetor no espaço do carrinho apontando de onde veio a pancada
export function dent(c, side, k = .5) {
  const D = prep(c); if (!D) return; const { size, mid, box } = D;
  const s = side.clone().normalize(), pt = new THREE.Vector3(mid.x + s.x * size.x * .5, box.min.y + size.y * (.42 + Math.random() * .3), mid.z + s.z * size.z * .5);
  pt.x += (Math.random() - .5) * size.x * .25 * (1 - Math.abs(s.x)); pt.z += (Math.random() - .5) * size.z * .2 * (1 - Math.abs(s.z));
  dentLocal(D, pt, s.clone().multiplyScalar(-1), Math.min(1, k)); rewrite(D);
  if (k >= .72 && Math.random() < .3 + k * .6) { c.obj.updateMatrixWorld(true); shatter(c, c.obj.localToWorld(pt.clone())); }
}
// pancada a partir de um ponto do mundo (míssil, soco, explosão)
export function hitWorld(c, wx, wz, k) {
  if (!c.obj) return; c.obj.updateMatrixWorld(true); const p = c.obj.worldToLocal(V2.set(wx, c.obj.position.y + 1, wz)); p.y = 0; if (p.lengthSq() < 1e-4) p.set(1, 0, 0); dent(c, p, k);
}
// dano crítico: torce e empena o chassi (0 a 1)
function setTwist(D, k) { const tw = k * .34 * (D.twS || (D.twS = Math.random() < .5 ? 1 : -1)), b = k * .1; if (Math.abs(tw - D.tw) < .015 && Math.abs(b - D.bend) < .006) return; D.tw = tw; D.bend = b; rewrite(D); }

/* ---------------- partir ao meio ---------------- */
let capTex = null;
function cap(w, h) {
  capTex = capTex || (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${90 + Math.random() * 50},${90 + Math.random() * 40},.8)`; g.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 18, 2 + Math.random() * 6); } const gr = g.createRadialGradient(64, 64, 30, 64, 64, 70); gr.addColorStop(0, 'rgba(255,120,30,0)'); gr.addColorStop(1, 'rgba(255,120,30,.9)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: capTex, emissive: '#ff6a1a', emissiveMap: capTex, emissiveIntensity: 1.4, side: THREE.DoubleSide, roughness: .7, metalness: .5 })); m.scale.set(w, h, 1); m.rotation.y = Math.PI / 2; return m;
}
export function split(c) {
  const D = prep(c), obj = c.obj; if (!D || obj.userData.split || !obj.parent) return false;
  W.R && (W.R.localClippingEnabled = true);
  obj.updateMatrixWorld(true); const cut = D.mid.x + (Math.random() - .5) * D.size.x * .15, par = obj.parent, sp = Math.abs(c.v || 20);
  const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(obj.getWorldQuaternion(Q1)).setY(0).normalize();
  [1, -1].forEach(sd => {
    const pc = obj.clone(true); pc.visible = true; pc.userData = { piece: true };
    const plane = new THREE.Plane(new THREE.Vector3(sd, 0, 0), -sd * cut), planeW = plane.clone();
    pc.traverse(o => { if (o.isMesh || o.isLine || o.isPoints) { o.material = Array.isArray(o.material) ? o.material.map(m => { const k = m.clone(); k.clippingPlanes = [planeW]; k.clipShadows = true; return k; }) : (() => { const k = o.material.clone(); k.clippingPlanes = [planeW]; k.clipShadows = true; return k; })(); } });
    const cp = cap(D.size.z * .92, D.size.y * .78); cp.position.set(cut, D.box.min.y + D.size.y * .5, D.mid.z); pc.add(cp);
    par.add(pc);
    const v = new THREE.Vector3().copy(fwd).multiplyScalar((c.v || 0) * .55 + sd * (8 + Math.random() * 8)).add(new THREE.Vector3((Math.random() - .5) * 10, 9 + Math.random() * 9, (Math.random() - .5) * 10));
    PIECES.push({ o: pc, c, plane, planeW, v, w: new THREE.Vector3((Math.random() - .5) * 5, (Math.random() - .5) * 6, sd * (2 + Math.random() * 4)), gy: obj.position.y, t: 0, sd, cutX: cut });
  });
  obj.userData.split = true; obj.visible = false;
  const wp = obj.getWorldPosition(V1); spark(wp.x, wp.y + 1.5, wp.z, 60, 0, 0, 1.6); smoke(wp.x, wp.y + 2, wp.z, 30);
  return true;
}
function piecesStep(dt) {
  for (let k = PIECES.length - 1; k >= 0; k--) {
    const P = PIECES[k], o = P.o; P.t += dt; if (!o.parent) { PIECES.splice(k, 1); continue; }
    const air = o.position.y > P.gy + .05 || P.v.y > 0;
    if (air) { P.v.y -= 55 * dt; o.rotation.x += P.w.x * dt; o.rotation.y += P.w.y * dt; o.rotation.z += P.w.z * dt; }
    o.position.addScaledVector(P.v, dt);
    if (o.position.y < P.gy) { o.position.y = P.gy; if (P.v.y < -5) { P.v.y *= -.3; P.w.multiplyScalar(.5); spark(o.position.x, P.gy + .2, o.position.z, 14, P.v.x * .3, P.v.z * .3); } else P.v.y = 0; }
    if (!air) { const sp = Math.hypot(P.v.x, P.v.z); P.v.x *= Math.pow(.25, dt); P.v.z *= Math.pow(.25, dt); o.rotation.x *= Math.pow(.05, dt); o.rotation.z += (Math.round(o.rotation.z / Math.PI) * Math.PI - o.rotation.z) * Math.min(1, dt * 3); if (sp > 3 && Math.random() < dt * 40) spark(o.position.x, P.gy + .15, o.position.z, 3, -P.v.x * .3, -P.v.z * .3); }
    if (P.t < 4 && Math.random() < dt * 12) { o.updateMatrixWorld(); const cpW = V1.set(P.cutX, 1, 0).applyMatrix4(o.matrixWorld); smoke(cpW.x, cpW.y, cpW.z, 1); }
    o.updateMatrixWorld(true); P.planeW.copy(P.plane).applyMatrix4(o.matrixWorld);
    if (P.t > 22) { o.parent.remove(o); PIECES.splice(k, 1); }
  }
}

/* ---------------- consertar (respawn, box, mecânico) ---------------- */
export function reset(c) {
  if (!c || !c.obj) return; const obj = c.obj, D = obj.userData.dmg; c.pch = null; for (const g of obj.userData.buraco || []) g.parent && g.parent.remove(g); obj.userData.buraco = null; // para-choque de volta
  for (let k = PIECES.length - 1; k >= 0; k--) if (PIECES[k].c === c) { const o = PIECES[k].o; o.parent && o.parent.remove(o); PIECES.splice(k, 1); }
  if (obj.userData.split) { obj.userData.split = false; obj.visible = true; }
  restoreGlass(obj);
  if (!D) return; D.list.forEach(m => m.off.fill(0)); D.tw = 0; D.bend = 0; D.dents = 0; rewrite(D);
  if (D.inner && D.base) { D.inner.position.copy(D.base.p); D.inner.rotation.copy(D.base.r); } D.sag = [0, 0, 0];
}
/* ---------------- vidros: batida forte estilhaça e caem cacos ---------------- */
const SHARDS = []; let shardGeo = null;
function glassMats(obj) { const out = []; obj.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.U && o.material.userData.U.uGMode) out.push(o); }); return out; }
function ownMat(o) { // material só deste carrinho (para quebrar só o vidro dele)
  if (o.userData.ownMat) return o.material.userData.U; const m0 = o.material, U = m0.userData.U, U2 = {}; Object.keys(U).forEach(k => U2[k] = { value: U[k].value && U[k].value.clone && !U[k].value.isTexture ? U[k].value.clone() : U[k].value });
  const m = m0.clone(), ob = m0.onBeforeCompile; m.onBeforeCompile = (sh, r) => { ob(sh, r); Object.assign(sh.uniforms, U2); }; m.customProgramCacheKey = m0.customProgramCacheKey; m.userData = { U: U2 }; o.userData.matOrig = m0; o.material = m; o.userData.ownMat = true; return U2; }
export function shatter(c, pt) {
  const obj = c && c.obj; if (!obj || obj.userData.glassBroken) return false; const ms = glassMats(obj); if (!ms.length) return false;
  let any = false; ms.forEach(o => { const U = o.material.userData.U; if (U.uSkin && U.uSkin.value > .5) { const U2 = ownMat(o); U2.uGA.value = 0; any = true; } else { const U2 = ownMat(o); U2.uGMode.value = 2; any = true; } });
  if (!any) return false; obj.userData.glassBroken = true;
  const col = (ms[0].material.userData.U.uGlass || { value: new THREE.Color('#9fc4d8') }).value, mat = new THREE.MeshPhysicalMaterial({ color: col.clone().lerp(new THREE.Color('#cfe6f2'), .5), roughness: .05, metalness: .1, transparent: true, opacity: .75, side: THREE.DoubleSide });
  if (!shardGeo) { shardGeo = new THREE.BufferGeometry(); shardGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .5, .1, 0, .15, .55, 0], 3)); shardGeo.computeVertexNormals(); }
  let root = obj; while (root.parent) root = root.parent; obj.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(obj), sz = bb.getSize(new THREE.Vector3()), base = pt ? pt.clone() : bb.getCenter(new THREE.Vector3()); base.y = bb.min.y + sz.y * .72; const gy = bb.min.y + .05;
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(shardGeo, mat), s = (.25 + Math.random() * .7) * Math.max(.6, sz.y * .12); m.scale.setScalar(s);
    m.position.set(base.x + (Math.random() - .5) * sz.x * .45, base.y + (Math.random() - .2) * sz.y * .25, base.z + (Math.random() - .5) * sz.z * .7); m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); root.add(m);
    SHARDS.push({ o: m, v: new THREE.Vector3((Math.random() - .5) * 14, 6 + Math.random() * 10, (Math.random() - .5) * 14), w: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14), gy, t: 0, mat }); }
  spark(base.x, base.y, base.z, 30, 0, 0, .8); return true;
}
function shardsStep(dt) { for (let k = SHARDS.length - 1; k >= 0; k--) { const S = SHARDS[k], o = S.o; S.t += dt;
  if (o.position.y > S.gy) { S.v.y -= 50 * dt; o.rotation.x += S.w.x * dt; o.rotation.y += S.w.y * dt; o.rotation.z += S.w.z * dt; o.position.addScaledVector(S.v, dt); } else { o.position.y = S.gy; S.v.set(0, 0, 0); o.rotation.x = -Math.PI / 2; }
  if (S.t > 3.2) S.mat.opacity = Math.max(0, .75 * (1 - (S.t - 3.2) / 1.2)); if (S.t > 4.4) { o.parent && o.parent.remove(o); SHARDS.splice(k, 1); } } }
function restoreGlass(obj) { if (!obj || !obj.userData.glassBroken) return; glassMats(obj).forEach(o => { if (!o.userData.ownMat || !o.userData.matOrig) return; o.material = o.userData.matOrig; o.userData.ownMat = false; }); obj.userData.glassBroken = false; }
export function clearAll() { SHARDS.splice(0).forEach(S => S.o.parent && S.o.parent.remove(S.o)); PIECES.splice(0).forEach(P => P.o.parent && P.o.parent.remove(P.o)); }

/* ---------------- passo: detecta batidas, torção crítica, rodas perdidas raspando ---------------- */
export function step(cars, dt, opt = {}) {
  if (!dt) return; dt = Math.min(dt, .05); if (SHARDS.length) shardsStep(dt);
  for (const c of cars) {
    const obj = c.obj; if (!obj || !obj.parent) continue; const D = prep(c); if (!D) continue;
    if (obj.userData.split) { obj.visible = false; continue; }
    if (D.cd > 0) D.cd -= dt;
    // aceleração no próprio carrinho: freada brusca/pancada lateral = amassado do lado que bateu
    const p = obj.getWorldPosition(V1); obj.getWorldQuaternion(Q1);
    if (D.prev) { const v = V2.copy(p).sub(D.prev).divideScalar(dt).applyQuaternion(Q1.clone().invert()); if (v.length() < 300) { const acc = v.clone().sub(D.vl).divideScalar(dt); acc.y = 0; const A = acc.length(); D.vl.lerp(v, .6);
      if (A > 1100 && A < 9000 && D.cd <= 0 && !(c.blink > 0) && !opt.noDent) { D.cd = .18; const k = Math.min(1, (A - 1100) / 3600); dent(c, acc.clone().multiplyScalar(-1), k); if (k > .45) { const wp = obj.getWorldPosition(new THREE.Vector3()); spark(wp.x, wp.y + 1, wp.z, 10 + k * 20, 0, 0, 1.2); } } } else D.vl.set(0, 0, 0); }
    D.prev = (D.prev || new THREE.Vector3()).copy(p);
    // dano crítico: abaixo de 35% de vida o chassi torce e empena
    if (c.hp != null && opt.hpOn) setTwist(D, c.hp < 35 ? Math.min(1, (35 - Math.max(0, c.hp)) / 35) : 0);
    // rodas perdidas: o carrinho arria daquele canto e o ferro raspa no chão (faísca)
    const lost = (c.lost || []).filter(l => l.wheel);
    if (D.inner && D.base) {
      let rx = 0, rz = 0, dy = 0; lost.forEach(l => { rx += Math.sign(l.p.z || 1) * .09; rz += -Math.sign(l.p.x || 1) * .07; dy -= .14; });
      D.sag[0] += (rx - D.sag[0]) * Math.min(1, dt * 6); D.sag[1] += (rz - D.sag[1]) * Math.min(1, dt * 6); D.sag[2] += (dy - D.sag[2]) * Math.min(1, dt * 6);
      if (lost.length || Math.abs(D.sag[0]) + Math.abs(D.sag[1]) > .001) { D.inner.rotation.set(D.base.r.x + D.sag[0], D.base.r.y, D.base.r.z + D.sag[1]); D.inner.position.set(D.base.p.x, D.base.p.y + D.sag[2], D.base.p.z); }
    }
    const sp = Math.abs(c.v || 0);
    if (lost.length && sp > 5 && !(c.jy > .6) && !c.air) {
      const rate = dt * (10 + sp * .9) * lost.length, fx_ = Math.cos(c.h || 0), fz_ = Math.sin(c.h || 0);
      lost.forEach(l => { if (Math.random() > rate) return; const wp = l.parent && l.parent.parent ? l.parent.localToWorld(V2.copy(l.p)) : obj.getWorldPosition(V2); const gy = obj.position.y + .1; const n = 3 + Math.floor(sp / 12); for (let i = 0; i < n; i++) { spark(wp.x, gy, wp.z, 1, -fx_ * sp * .45, -fz_ * sp * .45, .8); FX.p[FX.k].gy = gy; } });
      if (c.me && opt.onScrape && Math.random() < dt * 4) opt.onScrape(lost.length);
    }
  }
  piecesStep(dt); fxStep(dt);
}
export const dents = c => (c.obj && c.obj.userData.dmg && c.obj.userData.dmg.dents) || 0;
