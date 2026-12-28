// 🎄 Edição especial de Natal: pisca-pisca no carrinho, gorro de Papai Noel com física (balança com a
// arrancada, a freada e as curvas) e saco de presentes que solta presentes quando o carrinho bate.
// Funciona em qualquer carrinho (foto 3D, exemplo ou modelo da biblioteca), na garagem e nas pistas.
import * as THREE from 'three';

const DECOS = new Set(), GIFTS = [];
export const LIGHT_SETS = { multi: ['Coloridas', ['#ff3b3b', '#2fd35a', '#ffd23a', '#3b8bff', '#ff7ad9']], quente: ['Branco quente', ['#ffe2a8', '#fff1d0']], rv: ['Vermelho e verde', ['#ff2a2a', '#2fd35a']], azul: ['Azul gelo', ['#7fd0ff', '#ffffff', '#3b8bff']], dourada: ['Dourada', ['#ffc93c', '#ffe9a8', '#ff9a2a']] };
const BLINK = { pisca: 'Pisca', corre: 'Corrida', fixa: 'Fixa', onda: 'Onda' };
export { BLINK };
const C = new THREE.Color(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion();

// mede o carrinho de verdade (raios na lataria) para as peças encostarem nele
function probe(obj) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), box = new THREE.Box3(), meshes = [];
  obj.traverse(o => { if (o.isMesh && !o.userData.xmas && o.visible && o.geometry) { meshes.push(o); o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); box.union(b); } });
  const rc = new THREE.Raycaster(); rc.firstHitOnly = true;
  const cast = (o, d) => { const wo = o.clone().applyMatrix4(obj.matrixWorld), wd = d.clone().transformDirection(obj.matrixWorld); rc.set(wo, wd); const h = rc.intersectObjects(meshes, false).find(x => !x.object.userData.xmas && !(x.object.userData && x.object.userData.wheelPart)); return h ? h.point.clone().applyMatrix4(inv) : null; };
  return { box, cast, size: box.getSize(new THREE.Vector3()), mid: box.getCenter(new THREE.Vector3()) };
}

function bulbs(obj, M, set) {
  const { box, cast, size, mid } = M, pts = [], n = 34, cols = LIGHT_SETS[set] ? LIGHT_SETS[set][1] : LIGHT_SETS.multi[1];
  // fio 1: em volta da cintura do carrinho
  const y = box.min.y + size.y * .5;
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, d = new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a) * (size.z / size.x)).normalize(), o = new THREE.Vector3(mid.x + Math.cos(a) * size.x, y, mid.z + Math.sin(a) * size.z); const h = cast(o, d); if (h) pts.push(h.add(d.multiplyScalar(-.06))); }
  // fio 2: contorno do teto, dos dois lados
  const roof = []; [-1, 1].forEach(sd => { const row = []; for (let k = 0; k <= 12; k++) { const x = box.min.x + size.x * (.25 + .5 * k / 12), h = cast(new THREE.Vector3(x, box.max.y + 2, mid.z + sd * size.z * .32), new THREE.Vector3(0, -1, 0)); if (h && h.y > box.min.y + size.y * .62) row.push(h.add(new THREE.Vector3(0, .05, 0))); } if (sd > 0) row.reverse(); roof.push(...row); });
  const all = pts.concat(roof); if (!all.length) return null;
  const r = Math.max(.07, size.y * .045), im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), all.length), o = new THREE.Object3D();
  all.forEach((p, k) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k, C.set(cols[k % cols.length])); });
  im.userData.xmas = true; im.frustumCulled = false;
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.length ? pts.concat([pts[0]]) : all), new THREE.LineBasicMaterial({ color: '#1d3b22' })); wire.userData.xmas = true;
  const g = new THREE.Group(); g.add(im, wire); if (roof.length > 1) { const w2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(roof), new THREE.LineBasicMaterial({ color: '#1d3b22' })); w2.userData.xmas = true; g.add(w2); }
  g.userData = { xmas: true, im, cols, n: all.length };
  return g;
}
// gorro: aba branca fixa + duas partes que balançam (mola com amortecimento) e o pompom
function hat(M) {
  const { box, cast, size, mid } = M, W = Math.min(size.z, size.x * .45);
  const top = cast(new THREE.Vector3(mid.x - size.x * .06, box.max.y + 2, mid.z), new THREE.Vector3(0, -1, 0)) || new THREE.Vector3(mid.x, box.max.y, mid.z);
  const red = new THREE.MeshStandardMaterial({ color: '#d1222a', roughness: .75 }), fur = new THREE.MeshStandardMaterial({ color: '#f6f3ee', roughness: 1 });
  const R = W * .22, H1 = R * 1.1, H2 = R * 1.3;
  const g = new THREE.Group(); g.position.copy(top).add(new THREE.Vector3(0, -R * .05, 0)); g.rotation.z = .12;
  const brim = new THREE.Mesh(new THREE.TorusGeometry(R, R * .28, 10, 28), fur); brim.rotation.x = Math.PI / 2; brim.position.y = R * .12; g.add(brim);
  const p1 = new THREE.Group(); p1.position.y = R * .2; g.add(p1);
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(R * .58, R * .96, H1, 18), red); c1.position.y = H1 / 2; p1.add(c1);
  const p2 = new THREE.Group(); p2.position.y = H1; p1.add(p2);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(R * .58, H2, 18), red); c2.position.y = H2 / 2; p2.add(c2);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(R * .3, 14, 10), fur); pom.position.y = H2; p2.add(pom);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.xmas = true; } }); g.userData = { xmas: true, p1, p2, a: [0, 0, 0, 0], w: [0, 0, 0, 0] };
  return g;
}
// 🧸 piloto de pelúcia sentado no teto (urso, panda, coelho, sapo), com óculos de corrida; balança como o gorro
export const PILOTS = { urso: ['🧸 Ursinho', '#9a6a3e', '#d9b48a', '#5a3a22'], panda: ['🐼 Panda', '#f4f2ee', '#f4f2ee', '#1c1c1e'], coelho: ['🐰 Coelho', '#f2b6c8', '#fbe3ea', '#c97a92'], sapo: ['🐸 Sapo', '#5cc04a', '#c9ef9a', '#2f7a26'], gato: ['🐱 Gato', '#f2a13a', '#fbe2c0', '#b8641c'] };
function pilot(M, kind) {
  const { box, cast, size, mid } = M, K = PILOTS[kind] || PILOTS.urso, W = Math.min(size.z, size.x * .45);
  const top = cast(new THREE.Vector3(mid.x - size.x * .04, box.max.y + 2, mid.z), new THREE.Vector3(0, -1, 0)) || new THREE.Vector3(mid.x, box.max.y, mid.z);
  const fur = new THREE.MeshStandardMaterial({ color: K[1], roughness: 1 }), lite = new THREE.MeshStandardMaterial({ color: K[2], roughness: 1 }), dark = new THREE.MeshStandardMaterial({ color: K[3], roughness: .9 }), eye = new THREE.MeshStandardMaterial({ color: '#111', roughness: .2 }), gl = new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: .8, roughness: .25 }), lens = new THREE.MeshStandardMaterial({ color: '#9fd8ff', metalness: .2, roughness: .05, transparent: true, opacity: .7 });
  const R = W * .2, g = new THREE.Group(); g.position.copy(top);
  const p1 = new THREE.Group(); g.add(p1);
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 14), fur); body.scale.set(.95, 1, .9); body.position.y = R * .85; p1.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(R * .62, 14, 10), lite); belly.position.set(R * .5, R * .8, 0); belly.scale.set(.5, 1, 1); p1.add(belly);
  [-1, 1].forEach(sd => { const arm = new THREE.Mesh(new THREE.SphereGeometry(R * .32, 10, 8), kind === 'panda' ? dark : fur); arm.scale.set(1.4, .8, .8); arm.position.set(R * .75, R * 1.05, sd * R * .62); p1.add(arm); });
  const p2 = new THREE.Group(); p2.position.y = R * 1.7; p1.add(p2);
  const head = new THREE.Mesh(new THREE.SphereGeometry(R * .85, 20, 16), fur); head.position.y = R * .55; p2.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(R * .38, 14, 10), lite); snout.scale.set(.7, .75, 1); snout.position.set(R * .72, R * .38, 0); p2.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(R * .12, 10, 8), eye); nose.position.set(R * 1, R * .48, 0); p2.add(nose);
  if (kind === 'coelho') [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.CapsuleGeometry(R * .16, R * .9, 4, 10), fur); e.position.set(-R * .1, R * 1.6, sd * R * .32); e.rotation.x = sd * .18; p2.add(e); });
  else if (kind === 'gato') [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.ConeGeometry(R * .26, R * .5, 4), fur); e.position.set(0, R * 1.3, sd * R * .45); e.rotation.x = sd * .3; p2.add(e); });
  else if (kind !== 'sapo') [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.SphereGeometry(R * .3, 12, 10), kind === 'panda' ? dark : fur); e.scale.set(.5, 1, 1); e.position.set(-R * .05, R * 1.25, sd * R * .62); p2.add(e); });
  else [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.SphereGeometry(R * .3, 12, 10), fur); e.position.set(R * .35, R * 1.2, sd * R * .4); p2.add(e); });
  if (kind === 'panda') [-1, 1].forEach(sd => { const pt = new THREE.Mesh(new THREE.SphereGeometry(R * .2, 10, 8), dark); pt.scale.set(.4, 1.2, 1); pt.position.set(R * .7, R * .72, sd * R * .3); p2.add(pt); });
  // óculos de piloto e faixa
  [-1, 1].forEach(sd => { const ring = new THREE.Mesh(new THREE.TorusGeometry(R * .22, R * .06, 8, 18), gl); ring.position.set(R * .74, R * .78, sd * R * .27); ring.rotation.y = Math.PI / 2; p2.add(ring); const l = new THREE.Mesh(new THREE.CircleGeometry(R * .2, 16), lens); l.position.set(R * .78, R * .78, sd * R * .27); l.rotation.y = Math.PI / 2; p2.add(l); });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(R * .86, R * .06, 6, 28), dark); strap.position.y = R * .8; strap.rotation.x = Math.PI / 2; p2.add(strap);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.xmas = true; } }); g.userData = { xmas: true, p1, p2, a: [0, 0, 0, 0], w: [0, 0, 0, 0], pilot: true };
  return g;
}
// saco de presentes no porta-malas
function sack(M) {
  const { box, cast, size, mid } = M, at = box.min.x + size.x * .2;
  const top = cast(new THREE.Vector3(at, box.max.y + 2, mid.z), new THREE.Vector3(0, -1, 0)) || new THREE.Vector3(at, box.max.y * .8, mid.z);
  const R = Math.min(size.z * .22, size.x * .1), g = new THREE.Group(); g.position.copy(top);
  const bag = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 14), new THREE.MeshStandardMaterial({ color: '#8a5a2e', roughness: .95 })); bag.scale.set(1, .9, 1); bag.position.y = R * .8; g.add(bag);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(R * .28, R * .5, R * .5, 12), bag.material); neck.position.y = R * 1.65; g.add(neck);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(R * .3, R * .07, 6, 16), new THREE.MeshStandardMaterial({ color: '#d1222a' })); tie.rotation.x = Math.PI / 2; tie.position.y = R * 1.75; g.add(tie);
  [['#2fa04a', -.35, .25], ['#ffd23a', .3, -.2]].forEach(([c, x, z]) => { const b = giftMesh(R * .5, c); b.position.set(x * R, R * 2, z * R); b.rotation.y = x * 3; g.add(b); });
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.xmas = true; } }); g.userData = { xmas: true, R, bag };
  return g;
}
const GIFT_C = ['#d1222a', '#2fa04a', '#2a6fd1', '#ffd23a', '#9b3bd1', '#ff7a1a'];
function giftMesh(s, col) {
  const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(s, s * .85, s), new THREE.MeshStandardMaterial({ color: col, roughness: .5 })); g.add(box);
  const rib = new THREE.MeshStandardMaterial({ color: col === '#ffd23a' ? '#d1222a' : '#ffd23a', roughness: .4, metalness: .2 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * .87, s * .18), rib), r2 = new THREE.Mesh(new THREE.BoxGeometry(s * .18, s * .87, s * 1.02), rib); g.add(r1, r2);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(s * .16, s * .06, 6, 12), rib); bow.position.y = s * .5; g.add(bow); const bow2 = bow.clone(); bow2.rotation.y = Math.PI / 2; g.add(bow2);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

/* ---------------- enfeitar / tirar ---------------- */
export function decorate(obj, x) {
  if (!obj) return obj; undecorate(obj); if (!x || !(x.luzes || x.gorro || x.saco || x.piloto)) return obj;
  const keep = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone(), par: obj.parent };
  obj.position.set(0, 0, 0); obj.quaternion.identity(); if (keep.par) keep.par.remove(obj); obj.updateMatrixWorld(true);
  const M = probe(obj), G = new THREE.Group(); G.userData.xmasRoot = true;
  if (x.luzes) { const b = bulbs(obj, M, x.cor || 'multi'); if (b) { b.userData.mode = x.pisca || 'pisca'; G.add(b); } }
  if (x.piloto) G.add(pilot(M, x.piloto));
  if (x.gorro) { const h = hat(M); if (x.piloto) { const pl = G.children.find(c => c.userData.pilot); if (pl) { const R = Math.min(M.size.z, M.size.x * .45) * .2; h.position.copy(pl.position).add(new THREE.Vector3(0, R * 3.05, 0)); h.scale.setScalar(.8); } } G.add(h); }
  if (x.saco) G.add(sack(M));
  obj.add(G); obj.position.copy(keep.p); obj.quaternion.copy(keep.q); obj.scale.copy(keep.s); if (keep.par) keep.par.add(obj);
  obj.userData.xmas = { G, x, prev: null, vl: new THREE.Vector3(), yaw: null, cd: 0, M };
  DECOS.add(obj); return obj;
}
export function undecorate(obj) { const d = obj && obj.userData.xmas; if (!d) return; obj.remove(d.G); d.G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); delete obj.userData.xmas; DECOS.delete(obj); }

/* ---------------- presentes caindo ---------------- */
export function hit(obj, strength = 1) {
  const d = obj && obj.userData.xmas; if (!d || !d.x.saco || d.cd > 0 || !obj.parent) return 0;
  d.cd = .5; const sk = d.G.children.find(c => c.userData.R); if (!sk) return 0;
  const n = Math.min(4, 1 + Math.floor(strength * 2.2 + Math.random())), R = sk.userData.R, wp = sk.getWorldPosition(new THREE.Vector3()), par = obj.parent;
  obj.getWorldQuaternion(Q); const base = obj.getWorldPosition(new THREE.Vector3()).y;
  for (let k = 0; k < n; k++) {
    if (GIFTS.length > 36) { const old = GIFTS.shift(); old.m.parent && old.m.parent.remove(old.m); }
    const gs = d.M.size.x * (.1 + Math.random() * .05), m = giftMesh(gs, GIFT_C[Math.floor(Math.random() * GIFT_C.length)]); m.position.copy(par.worldToLocal(wp.clone().add(new THREE.Vector3(0, R * 2, 0)))); par.add(m);
    const back = new THREE.Vector3(-1, 0, 0).applyQuaternion(Q), side = new THREE.Vector3(0, 0, 1).applyQuaternion(Q), sp = 3 + strength * 5;
    GIFTS.push({ m, v: back.multiplyScalar(sp * (.6 + Math.random() * .6)).addScaledVector(side, (Math.random() - .5) * sp * 1.4).add(new THREE.Vector3(0, 6 + Math.random() * 6 * strength, 0)), w: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), gy: par.worldToLocal(new THREE.Vector3(wp.x, base, wp.z)).y + gs * .42, t: 0, from: obj, s: gs });
  }
  sk.userData.bag.scale.set(1.15, .75, 1.15); sk.userData.squash = .35;
  return n;
}
// presente no chão perto deste ponto (de outro carrinho): pega e some
export function collect(obj) {
  if (!obj || !obj.parent) return 0; let n = 0; const p = obj.position;
  for (let k = GIFTS.length - 1; k >= 0; k--) { const g = GIFTS[k]; if (g.from === obj && g.t < 1.5) continue; if (g.m.parent !== obj.parent || g.t < .4) continue; if (Math.hypot(g.m.position.x - p.x, g.m.position.z - p.z) < 3.2) { g.m.parent.remove(g.m); GIFTS.splice(k, 1); n++; } }
  return n;
}
export const _gifts = () => GIFTS.length;
export function clearGifts() { GIFTS.splice(0).forEach(g => g.m.parent && g.m.parent.remove(g.m)); }

/* ---------------- animação: pisca-pisca, mola do gorro, presentes ---------------- */
let T = 0;
export function tick(dt) {
  if (!dt) return; T += dt; dt = Math.min(dt, .05);
  DECOS.forEach(obj => {
    const d = obj.userData.xmas; if (!d) { DECOS.delete(obj); return; } if (!obj.parent) return;
    if (d.cd > 0) d.cd -= dt;
    // velocidade e aceleração no próprio carrinho (frente = +x)
    const p = obj.getWorldPosition(V1); obj.getWorldQuaternion(Q); const yaw = new THREE.Euler().setFromQuaternion(Q, 'YXZ').y;
    let acc = new THREE.Vector3(), yr = 0;
    if (d.prev) { const v = V2.copy(p).sub(d.prev).divideScalar(dt).applyQuaternion(Q.clone().invert()); if (v.length() < 400) { acc.copy(v).sub(d.vl).divideScalar(dt); d.vl.lerp(v, .5); } if (d.yaw != null) { let dy = yaw - d.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yr = dy / dt; } }
    d.prev = (d.prev || new THREE.Vector3()).copy(p); d.yaw = yaw;
    d.G.children.forEach(ch => {
      const u = ch.userData;
      if (u.im) { const im = u.im, mode = u.mode, nn = u.n; for (let k = 0; k < nn; k++) { let on = 1; if (mode === 'pisca') on = (Math.floor(T * 2.2) + k) % 2 ? 1 : .15; else if (mode === 'corre') on = ((Math.floor(T * 10) - k) % 6 + 6) % 6 < 2 ? 1 : .2; else if (mode === 'onda') on = .25 + .75 * (.5 + .5 * Math.sin(T * 4 - k * .45)); im.setColorAt(k, C.set(u.cols[k % u.cols.length]).multiplyScalar(on)); } im.instanceColor.needsUpdate = true; }
      if (u.p1) { // mola: arrancada joga para trás, freada para frente, curva para fora, vento deita a ponta
        const vx = d.vl.x, tz = THREE.MathUtils.clamp(acc.x * .0035 + vx * .006, -.9, .9), tx = THREE.MathUtils.clamp(-yr * vx * .004 - acc.z * .003, -.8, .8);
        const tg = [tz * .55, tx * .55, tz, tx];
        for (let i = 0; i < 4; i++) { u.w[i] += (-(u.a[i] - tg[i]) * 70 - u.w[i] * 5.5) * dt; u.a[i] += u.w[i] * dt; }
        if (u.pilot) { u.p1.rotation.set(u.a[1] * .5, 0, u.a[0] * .45); u.p2.rotation.set(u.a[3] * .6, Math.sin(T * 1.3) * .15, u.a[2] * .5); }
        else { u.p1.rotation.set(u.a[1] + Math.sin(T * 2.1) * .02, 0, u.a[0]); u.p2.rotation.set(u.a[3] * 1.4, 0, u.a[2] * 1.5 + .35); }
      }
      if (u.bag && u.squash > 0) { u.squash -= dt; const k = Math.max(0, u.squash / .35); u.bag.scale.set(1 + .15 * k, .9 - .15 * k, 1 + .15 * k); }
    });
    // pancada forte (desaceleração brusca): cai presente
    if (d.x.saco && d.prev && acc.length() > 260 && acc.length() < 4000) hit(obj, Math.min(1.6, acc.length() / 600));
  });
  for (let k = GIFTS.length - 1; k >= 0; k--) {
    const g = GIFTS[k], m = g.m; g.t += dt;
    if (m.position.y > g.gy || g.v.y > 0) { g.v.y -= 55 * dt; m.position.addScaledVector(g.v, dt); m.rotation.x += g.w.x * dt; m.rotation.y += g.w.y * dt; m.rotation.z += g.w.z * dt; if (m.position.y < g.gy) { m.position.y = g.gy; if (Math.abs(g.v.y) > 4) { g.v.y *= -.38; g.v.x *= .6; g.v.z *= .6; g.w.multiplyScalar(.5); } else { g.v.set(0, 0, 0); m.rotation.x = Math.round(m.rotation.x / (Math.PI / 2)) * Math.PI / 2; m.rotation.z = Math.round(m.rotation.z / (Math.PI / 2)) * Math.PI / 2; } } }
    if (g.t > 14) { const s = Math.max(0, 1 - (g.t - 14) / .6); m.scale.setScalar(s); if (s <= 0) { m.parent && m.parent.remove(m); GIFTS.splice(k, 1); } }
  }
}
