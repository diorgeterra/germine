// Modo Maker: pistas de plástico laranja no estilo das pistas de brinquedo — retas, curvas, subidas, descidas,
// loop, salto, turbo e chegada — com física de gravidade: o carrinho sobe, faz o loop, voa, gira e pode capotar.
// Se cair numa área complicada (da mesa, no vão do salto, por cima da parede) volta um pouco antes, piscando.
// Race Maker ecaR — criado por Diorge Terra
import * as THREE from 'three';
import * as WD from './world.js';
import * as P from './props.js';

const W = WD.W;
export const MK = { w: 30, wall: 1.6, G: 250 };
export const PIECES = [
  ['S', '⬆', 'Reta'], ['L', '↰', 'Curva esq.'], ['R', '↱', 'Curva dir.'], ['U', '⤴', 'Subida'], ['D', '⤵', 'Descida'],
  ['O', '➰', 'Loop'], ['J', '🛫', 'Salto'], ['T', '🔥', 'Turbo'], ['F', '🏁', 'Chegada'],
];
export const START = { x: -125, z: 66, yaw: 0 };

/* ---------- geração do caminho: amostras a cada ~1 cm com frente (t), cima (u) e lado (n) ---------- */
const Y = new THREE.Vector3(0, 1, 0);
export function genPath(pcs) {
  const S = []; let Pc = new THREE.Vector3(START.x, 0, START.z), yaw = START.yaw;
  const fwd = a => new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), right = a => new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
  const push = (p, t, u, fl = {}) => { t = t.clone().normalize(); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); S.push(Object.assign({ p: p.clone(), t, u, n: new THREE.Vector3().crossVectors(t, u) }, fl)); };
  const straight = (len, fl = () => ({})) => { const f = fwd(yaw); for (let s = 1; s <= len; s++) push(Pc.clone().addScaledVector(f, s), f, Y, fl(s, len)); Pc.addScaledVector(f, len); };
  const piecesUsed = []; let idx = 0;
  const mark = k => { piecesUsed.push({ k, i0: S.length }); };
  mark('start'); straight(18, s => ({ start: s === 10 }));
  for (const k of pcs) {
    mark(k); idx++;
    if (k === 'S') straight(30);
    else if (k === 'T') straight(26, s => ({ boost: s > 3 && s < 23 }));
    else if (k === 'L' || k === 'R') {
      const sg = k === 'R' ? 1 : -1, R = 36, len = Math.PI / 2 * R, n = Math.round(len), bank = .16;
      for (let s = 1; s <= n; s++) { const a0 = yaw + sg * (s - .5) / R; Pc.addScaledVector(fwd(a0), len / n); const t = fwd(yaw + sg * s / R), b = Math.sin(Math.PI * s / n) * bank; const u = Y.clone().applyAxisAngle(t, sg * b); push(Pc, t, u, { curve: sg }); }
      yaw += sg * Math.PI / 2;
    } else if (k === 'U' || k === 'D') {
      const dh = k === 'U' ? 11 : -Math.min(11, Pc.y), len = 38, f = fwd(yaw), y0 = Pc.y;
      for (let s = 1; s <= len; s++) { const q = s / len, y = y0 + dh * (q * q * (3 - 2 * q)), dy = dh * 6 * q * (1 - q) / len; const t = f.clone().add(new THREE.Vector3(0, dy, 0)); push(new THREE.Vector3(Pc.x + f.x * s, y, Pc.z + f.z * s), t, Y); }
      Pc.addScaledVector(f, len); Pc.y = y0 + dh;
    } else if (k === 'O') {
      const R = 15, shift = MK.w + 3, f = fwd(yaw), r = right(yaw), steps = Math.round(2 * Math.PI * R);
      // entrada curta, o loop, e saída deslocada para o lado
      straight(6);
      const B = Pc.clone();
      for (let s = 1; s <= steps; s++) {
        const th = s / steps * Math.PI * 2, sm = th / (Math.PI * 2), lat = shift * sm * sm * (3 - 2 * sm);
        const p = B.clone().addScaledVector(f, R * Math.sin(th)).addScaledVector(Y, R * (1 - Math.cos(th))).addScaledVector(r, lat);
        const dl = shift * 6 * sm * (1 - sm) / (Math.PI * 2);
        const t = f.clone().multiplyScalar(R * Math.cos(th)).addScaledVector(Y, R * Math.sin(th)).addScaledVector(r, dl);
        const c = B.clone().addScaledVector(Y, R).addScaledVector(r, lat); push(p, t, c.sub(p), { loop: true, loopIn: s === 1 ? R : 0 });
      }
      Pc.copy(B).addScaledVector(r, shift); straight(6);
    } else if (k === 'J') {
      const f = fwd(yaw), y0 = Pc.y, Lk = 16, rise = 4.2, gap = 20, Ll = 24;
      for (let s = 1; s <= Lk; s++) { const q = s / Lk; push(new THREE.Vector3(Pc.x + f.x * s, y0 + rise * q * q, Pc.z + f.z * s), f.clone().add(new THREE.Vector3(0, 2 * rise * q / Lk, 0)), Y, { kick: s === Lk }); }
      for (let s = 1; s <= gap; s++) push(new THREE.Vector3(Pc.x + f.x * (Lk + s), y0 + rise, Pc.z + f.z * (Lk + s)), f, Y, { gap: true });
      const top = y0 + 2.2;
      for (let s = 1; s <= Ll; s++) { const q = s / Ll; push(new THREE.Vector3(Pc.x + f.x * (Lk + gap + s), y0 + (top - y0) * (1 - q) * (1 - q), Pc.z + f.z * (Lk + gap + s)), f.clone().add(new THREE.Vector3(0, -2 * (top - y0) * (1 - q) / Ll, 0)), Y, { land: true }); }
      Pc.addScaledVector(f, Lk + gap + Ll);
    } else if (k === 'F') straight(24, s => ({ finish: s === 8 }));
  }
  if (!pcs.includes('F')) { mark('F'); straight(24, s => ({ finish: s === 8 })); }
  mark('end'); straight(34, s => ({ runoff: true, end: s > 30 }));
  // a pista fica centralizada na mesa
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; S.forEach(q => { x0 = Math.min(x0, q.p.x); x1 = Math.max(x1, q.p.x); z0 = Math.min(z0, q.p.z); z1 = Math.max(z1, q.p.z); });
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; S.forEach(q => { q.p.x -= cx; q.p.z -= cz; }); Pc.x -= cx; Pc.z -= cz;
  // curvatura: para o lado (kn) e para cima (ku) — decide derrapagem, loop e decolagem
  for (let i = 0; i < S.length; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dt = b.t.clone().sub(a.t), ds = Math.max(.5, b.p.distanceTo(a.p)); S[i].kn = dt.dot(S[i].n) / ds; S[i].ku = dt.dot(S[i].u) / ds; S[i].i = i; }
  const fin = S.findIndex(q => q.finish);
  return { S, N: S.length, fin, pieces: piecesUsed, end: Pc.clone(), yaw };
}

/* ---------- malha: perfil em U varrido pelo caminho ---------- */
const PROF = (() => { const h = MK.w / 2, t = .38, wl = MK.wall; return [[-h - t, wl], [-h, wl], [-h, .02], [h, .02], [h, wl], [h + t, wl], [h + t, -.3], [-h - t, -.3]]; })();
let _mats = null;
function mats() {
  if (_mats) return _mats;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#ff6a10'; g.fillRect(0, 0, 64, 256); g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 64, 3); g.fillStyle = 'rgba(120,30,0,.12)'; for (let y = 16; y < 256; y += 32) g.fillRect(0, y, 64, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  _mats = {
    track: new THREE.MeshPhysicalMaterial({ map: t, roughness: .32, metalness: 0, clearcoat: .7, clearcoatRoughness: .25, side: THREE.DoubleSide }),
    sup: new THREE.MeshStandardMaterial({ color: '#d9dde3', roughness: .45, metalness: .1 }), supB: new THREE.MeshStandardMaterial({ color: '#2a6fd6', roughness: .5 }),
    grey: new THREE.MeshStandardMaterial({ color: '#4b5058', roughness: .5, metalness: .4 }), yel: new THREE.MeshStandardMaterial({ color: '#ffcc1a', roughness: .4, emissive: '#5a3a00', emissiveIntensity: .3 }),
    tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: .6 }),
  };
  return _mats;
}
function checker(txt, col) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 16, j * 16, 16, 16); } g.fillStyle = col; g.fillRect(96, 24, 320, 80); g.fillStyle = '#fff'; g.font = 'bold 56px Fredoka, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 66); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function arch(q, txt, col) {
  const g = new THREE.Group(), m = mats(), h = MK.w / 2 + 1.4;
  [-1, 1].forEach(s => { const post = new THREE.Mesh(new THREE.BoxGeometry(1, 13, 1), m.grey); post.position.set(0, 6.5, s * h); post.castShadow = true; g.add(post); });
  const ban = new THREE.Mesh(new THREE.BoxGeometry(.4, 3.4, h * 2 + 1), [m.grey, m.grey, m.grey, m.grey, new THREE.MeshStandardMaterial({ map: checker(txt, col), roughness: .5 }), new THREE.MeshStandardMaterial({ map: checker(txt, col), roughness: .5 })]);
  ban.position.y = 12; ban.castShadow = true; g.add(ban); ban.rotation.y = 0;
  // faixa quadriculada no chão da pista
  const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.6, MK.w), new THREE.MeshStandardMaterial({ map: checker('', '#0000'), roughness: .6 })); ln.rotation.x = -Math.PI / 2; ln.position.y = .06; g.add(ln);
  place(g, q); return g;
}
function place(o, q) { const m = new THREE.Matrix4().makeBasis(q.t, q.u, q.n); o.quaternion.setFromRotationMatrix(m); o.position.copy(q.p); }
function booster(q) { // caixa de turbo com dois pneus que giram e empurram o carrinho
  const g = new THREE.Group(), m = mats(), h = MK.w / 2;
  [-1, 1].forEach(s => { const blk = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 2.4), m.grey); blk.position.set(0, 2.2, s * (h + 1.4)); blk.castShadow = true; g.add(blk);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1.6, 20), m.tire); wh.position.set(0, 1.6, s * (h - .2)); g.add(wh); g.userData.spin = (g.userData.spin || []).concat(wh);
    const st = new THREE.Mesh(new THREE.BoxGeometry(9.1, .8, 2.5), m.yel); st.position.set(0, 3.4, s * (h + 1.4)); g.add(st); });
  const top = new THREE.Mesh(new THREE.BoxGeometry(9, 1.2, MK.w + 5.2), new THREE.MeshStandardMaterial({ color: '#e2473b', roughness: .4 })); top.position.y = 5.2; top.castShadow = true; g.add(top);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d'); x.fillStyle = '#e2473b'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#fff'; x.font = 'bold 36px Fredoka, Arial'; x.textAlign = 'center'; x.fillText('TURBO', 128, 38); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
  lbl.position.set(-4.55, 5.2, 0); lbl.rotation.y = -Math.PI / 2; g.add(lbl);
  place(g, q); return g;
}
export function buildMaker(track, opts = {}) {
  WD.setRoom(track.theme || 'quarto');
  const path = genPath(track.pcs || []), S = path.S, N = S.length, m = mats();
  const g = new THREE.Group(); W.root.add(g); W.trackG = g;
  // pista
  const pos = [], uv = [], idx = [], R = PROF.length + 1; let along = 0;
  S.forEach((q, i) => { if (i) along += q.p.distanceTo(S[i - 1].p); for (let k = 0; k < R; k++) { const [x, y] = PROF[k % PROF.length]; const v = q.p.clone().addScaledVector(q.n, x).addScaledVector(q.u, y); pos.push(v.x, v.y, v.z); uv.push(k / (R - 1), along / 12); } });
  for (let i = 0; i < N - 1; i++) { if (S[i].gap || S[i + 1].gap) continue; for (let k = 0; k < R - 1; k++) { const a = i * R + k, b = a + 1, c = a + R, d = c + 1; idx.push(a, c, b, b, c, d); } }
  // tampas nas pontas (começo, fim e as bordas do vão do salto)
  const cap = (i, flip) => { const c0 = pos.length / 3; const q = S[i]; pos.push(q.p.x + q.u.x * .3, q.p.y + q.u.y * .3, q.p.z + q.u.z * .3); uv.push(.5, 0); for (let k = 0; k < R - 1; k++) flip ? idx.push(c0, i * R + k + 1, i * R + k) : idx.push(c0, i * R + k, i * R + k + 1); };
  cap(0, true); cap(N - 1, false); S.forEach((q, i) => { if (q.kick) cap(i, false); if (i && S[i - 1].gap && !q.gap) cap(i, true); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m.track); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
  // setas no chão do turbo
  const arrowTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffd21a'; x.beginPath(); x.moveTo(20, 30); x.lineTo(64, 70); x.lineTo(108, 30); x.lineTo(108, 58); x.lineTo(64, 98); x.lineTo(20, 58); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const arrM = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false }), AW = MK.w * .45;
  S.forEach((q, i) => { if (q.boost && i % 7 === 0) { const a = new THREE.Mesh(new THREE.PlaneGeometry(AW, AW), arrM); const o = new THREE.Object3D(); place(o, q); a.position.copy(q.p).addScaledVector(q.u, .08); a.quaternion.copy(o.quaternion); a.rotateX(-Math.PI / 2); a.rotateZ(Math.PI / 2); g.add(a); } });
  // acessórios: largada, chegada, turbos, suportes
  const st = S.find(q => q.start); if (st) g.add(arch(st, 'LARGADA', '#2f6fd6'));
  if (path.fin >= 0) g.add(arch(S[path.fin], 'CHEGADA', '#e2473b'));
  path.boosters = []; path.pieces.forEach(pc => { if (pc.k === 'T') { const b = booster(S[pc.i0 + 13]); g.add(b); path.boosters.push(b); } });
  const endB = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3, MK.w + 1), new THREE.MeshStandardMaterial({ color: '#ffcc1a', roughness: .4 })); place(endB, S[N - 1]); endB.position.addScaledVector(S[N - 1].u, 1.5); endB.castShadow = true; g.add(endB);
  for (let i = 0; i < N; i += 14) { const q = S[i]; if (q.loop || q.gap || q.p.y < 1.2 || q.u.y < .8) continue; const h = q.p.y - .3; const col = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, h, 10), m.sup); col.position.set(q.p.x, h / 2, q.p.z); col.castShadow = true; g.add(col); const ft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, .5, 16), m.supB); ft.position.set(q.p.x, .25, q.p.z); ft.receiveShadow = true; g.add(ft); const cl = new THREE.Mesh(new THREE.BoxGeometry(1.4, .8, MK.w + 1.4), m.supB); place(cl, q); cl.position.addScaledVector(q.u, -.5); g.add(cl); }
  // pé do loop
  path.pieces.forEach(pc => { if (pc.k !== 'O') return; const q = S[pc.i0 + 6 + 35]; if (!q) return; const base = new THREE.Mesh(new THREE.BoxGeometry(22, .6, MK.w + 16), m.supB); base.position.set(q.p.x, .3, q.p.z); base.rotation.y = -Math.atan2(q.t.z, q.t.x); base.receiveShadow = true; if (S[pc.i0].p.y < .5) g.add(base); });
  // objetos de mesa em volta, sem encostar na pista
  if (!opts.noDeco) {
    const nat = track.theme === 'natal', list = nat ? [P.pineTree(28), P.gift(7, '#b8202a', '#e0b84a'), P.candyCane(18), P.ornament(2.4, '#d9b24a'), P.gift(5, '#2a4fa0', '#f2f2f2')] : [P.book(16, 23, 2.4, '#2d5a8a'), P.tapeRoll(), P.ruler(30), P.notebook(), P.marker('#d43c3c'), P.pencil(17, 2), P.sneaker(), P.cube('#f2c230')];
    const free = (x, z, r) => { if (Math.abs(x) > 240 || Math.abs(z) > 155) return false; for (let i = 0; i < N; i += 4) if (Math.hypot(S[i].p.x - x, S[i].p.z - z) < MK.w / 2 + r + 4) return false; return true; };
    list.forEach(o => { for (let k = 0; k < 50; k++) { const x = (Math.random() - .5) * 290, z = (Math.random() - .5) * 184; if (free(x, z, 12)) { o.position.set(x, o.position.y, z); o.rotation.y = Math.random() * 6.3; g.add(o); break; } } });
  }
  W.maker = path; return path;
}
// cursor de edição: seta brilhante na ponta da pista
export function cursorMesh() {
  const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0, -3); s.lineTo(7, 0); s.lineTo(0, 3); s.lineTo(1.5, 0); s.closePath();
  const a = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#7ff0ff', transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false })); a.rotation.x = Math.PI / 2; a.renderOrder = 20; g.add(a); return g;
}

/* ---------- física sobre a pista ---------- */
const v3 = () => new THREE.Vector3();
export function frameAt(path, s) {
  const S = path.S, i = Math.max(0, Math.min(S.length - 2, Math.floor(s))), k = Math.max(0, Math.min(1, s - i)), a = S[i], b = S[i + 1];
  return { p: a.p.clone().lerp(b.p, k), t: a.t.clone().lerp(b.t, k).normalize(), u: a.u.clone().lerp(b.u, k).normalize(), n: a.n.clone().lerp(b.n, k).normalize(), q: k < .5 ? a : b, i };
}
// estado do carro na pista Maker
export function mkCar(c, s, lat) { Object.assign(c, { ms: s, lat, v: 0, vl: 0, air: false, P: v3(), Vel: v3(), Q: new THREE.Quaternion(), Wv: v3(), lastGood: s, blink: 0, dead: 0, done: false }); }
const tmpM = new THREE.Matrix4(), tq = new THREE.Quaternion(), up0 = new THREE.Vector3(0, 1, 0);
export function stepMaker(path, c, dt, inp, st, ev) {
  const G = MK.G, hw = MK.w / 2 - 1.6, S = path.S, N = S.length;
  const maxv = 122 * st.maxv, acc = 88 * st.acc, grip = 2.25 * G * st.grip;
  if (c.blink > 0) c.blink -= dt;
  if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) respawn(path, c, ev); return; }
  const boostMul = c.turboT > 0 ? st.turbo.mult || 1 : 1;
  if (!c.air) {
    const F = frameAt(path, c.ms), q = F.q;
    if (q.gap) return takeOff(c, F, ev);
    // motor, freio, gravidade, atrito
    let a = 0; const vmax = maxv * boostMul * (c.pad > 0 ? 1.35 : 1);
    if (inp.gas) a += acc * (c.turboT > 0 ? 1.8 : 1) * Math.max(0, 1 - c.v / vmax) * (c.v > vmax ? 0 : 1);
    if (inp.brk) a -= c.v > 0 ? 190 : 40;
    a -= G * F.t.y; a -= c.v * .12; if (c.v > vmax) a -= (c.v - vmax) * 1.5;
    c.v += a * dt; if (!inp.gas && !inp.brk && Math.abs(c.v) < 2 && Math.abs(F.t.y) < .05) c.v = 0; if (c.v < -30) c.v = -30;
    if (q.boost) { if (!(c.pad > 0)) ev('pad', c); c.pad = .9; c.v = Math.max(c.v, maxv * 1.25); }
    // entrada do loop: empurrãozinho como o lançador da pista de brinquedo (com o acelerador apertado)
    if (q.loopIn && inp.gas && c.v > 25) { const need = Math.sqrt(5.4 * G * q.loopIn); if (c.v < need) { c.v = need; ev('pad', c); } }
    if (c.pad > 0) c.pad -= dt;
    // lado: direção do jogador + escorregar para fora nas curvas rápidas
    const need = c.v * c.v * q.kn, slide = Math.abs(need) > grip ? (Math.abs(need) - grip) * Math.sign(need) : 0;
    const tv = inp.steer * 42 * Math.min(1, Math.abs(c.v) / 25) * (st.turn || 1); c.vl += (tv - c.vl) * Math.min(1, dt * 8) - slide * dt * .9;
    c.lat += c.vl * dt;
    if (Math.abs(c.lat) > hw) { const sg = Math.sign(c.lat); c.lat = sg * hw;
      if (Math.abs(need) > grip * 1.55 && sg === -Math.sign(need) && !q.loop) { const F2 = frameAt(path, c.ms); return flyOff(c, F2, sg, ev); }
      if (Math.abs(c.vl) > 8) { ev('bump', c, Math.min(1, Math.abs(c.vl) / 40)); c.v *= .97; } c.vl *= -.25; }
    // força normal: se não segura (topo do loop devagar, lombada rápida) solta da pista
    const Nf = c.v * c.v * q.ku + G * F.u.y; if (Nf < -8) { if (q.loop) ev('fall', c); return takeOff(c, F, ev, true); }
    c.ms += c.v * dt; c.lastGood = q.gap || q.loop ? c.lastGood : c.ms;
    if (c.ms >= N - 1.2) { c.ms = N - 1.2; c.v = 0; }
    if (c.ms < 0) { c.ms = 0; c.v = 0; }
    if (!c.done && path.fin >= 0 && c.ms >= path.fin) { c.done = true; ev('finish', c); }
    const F3 = frameAt(path, c.ms); c.P.copy(F3.p).addScaledVector(F3.n, c.lat); tmpM.makeBasis(F3.t, F3.u, F3.n); tq.setFromRotationMatrix(tmpM);
    c.Q.slerp(tq, Math.min(1, dt * 30)); c.basisT = F3.t; c.basisU = F3.u;
  } else {
    c.airT += dt; c.Vel.y -= G * dt; if (inp.gas && c.turboT > 0) c.Vel.addScaledVector(c.Vel.clone().normalize(), 40 * dt);
    c.P.addScaledVector(c.Vel, dt);
    // gira no ar (girinho controlado pelo jogador, giro livre se capotou)
    const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.Wv.x * dt, c.Wv.y * dt + (c.me ? inp.steer * -2.2 * dt : 0), c.Wv.z * dt)); c.Q.multiply(qq);
    if (!c.crash) { // nariz acompanha a trajetória
      const f = c.Vel.clone().normalize(), cur = new THREE.Vector3(1, 0, 0).applyQuaternion(c.Q), ax = cur.clone().cross(f); const ang = Math.asin(Math.min(1, ax.length())); if (ang > .001) c.Q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax.normalize(), ang * Math.min(1, dt * 3)));
    }
    // pousou na pista?
    const L = land(path, c); if (L) return L;
    if (c.P.y <= .1 && Math.abs(c.P.x) < 265 && Math.abs(c.P.z) < 180) { c.P.y = .1; ev('crash', c); c.dead = .9; c.v = 0; return; }
    if (c.P.y < -70 || c.airT > 3.5) { ev('fall', c); c.dead = .4; return; }
    c.v = c.Vel.length();
  }
}
function takeOff(c, F, ev, loose) {
  c.air = true; c.airT = 0; c.crash = !!loose; c.P.copy(F.p).addScaledVector(F.n, c.lat);
  c.Vel.copy(F.t).multiplyScalar(c.v).addScaledVector(F.n, c.vl).addScaledVector(F.u, loose ? -4 : 2);
  c.Wv.set(loose ? (Math.random() - .5) * 6 : 0, 0, loose ? (Math.random() - .5) * 4 : 0); ev('air', c);
}
function flyOff(c, F, sg, ev) {
  c.air = true; c.airT = 0; c.crash = true; c.P.copy(F.p).addScaledVector(F.n, c.lat).addScaledVector(F.u, 1);
  c.Vel.copy(F.t).multiplyScalar(c.v * .85).addScaledVector(F.n, sg * 40).addScaledVector(F.u, 25);
  c.Wv.set(sg * 7, (Math.random() - .5) * 4, (Math.random() - .5) * 3); ev('flyoff', c);
}
function land(path, c) {
  if (c.airT < .06) return null;
  const S = path.S, N = S.length, from = Math.max(0, Math.floor(c.lastGood) - 40), to = Math.min(N - 1, Math.floor(c.lastGood) + 260);
  for (let i = from; i <= to; i++) {
    const q = S[i]; if (q.gap || q.loop) continue; const d = c.P.clone().sub(q.p), al = d.dot(q.t); if (Math.abs(al) > 1.2) continue;
    const lat = d.dot(q.n), h = d.dot(q.u); if (Math.abs(lat) > MK.w / 2 + .6 || h > 1.4 || h < -1.4) continue; if (c.Vel.dot(q.u) > 5) continue;
    // pousou: confere se caiu de rodas para baixo
    const upNow = new THREE.Vector3(0, 1, 0).applyQuaternion(c.Q), ok = upNow.dot(q.u) > .35;
    c.air = false; c.ms = i + Math.max(.05, al); c.lat = Math.max(-(MK.w / 2 - 1.6), Math.min(MK.w / 2 - 1.6, lat)); c.v = Math.max(0, c.Vel.dot(q.t)) * (ok ? .92 : .45); c.vl = 0; c.crash = false; c.lastGood = c.ms;
    if (!ok) { c.flip = 0; c.flipDir = lat > 0 ? 1 : -1; }
    return 'land';
  }
  return null;
}
export function checkpoint(path, c, ev) { // volta ao começo da peça anterior com embalo
  const prev = path.pieces.filter(p => p.i0 < c.ms - 40 && p.k !== 'end').pop(); c.lastGood = prev ? prev.i0 + 56 : 60; respawn(path, c, ev); c.v = 130;
}
function respawn(path, c, ev) {
  const S = path.S; let s = Math.max(0, Math.floor(c.lastGood) - 55); while (s > 0 && (S[s].gap || S[s].loop || (S[s + 1] && S[s + 1].gap))) s--;
  c.air = false; c.crash = false; c.ms = s; c.lat = 0; c.vl = 0; c.v = 95; c.blink = 1.6; c.flip = null; c.Wv.set(0, 0, 0);
  const F = frameAt(path, s); c.P.copy(F.p); tmpM.makeBasis(F.t, F.u, F.n); c.Q.setFromRotationMatrix(tmpM); ev('respawn', c);
}
// robôs: aceleram, aliviam antes das curvas rápidas e usam o turbo nas retas
export function botInput(path, c, st) {
  const S = path.S, i = Math.floor(c.ms), grip = 2.25 * MK.G * st.grip; let lim = 1e9;
  for (let k = 4; k < 60; k += 4) { const q = S[Math.min(S.length - 1, i + k)]; if (Math.abs(q.kn) > .001 && !q.loop) lim = Math.min(lim, Math.sqrt(grip * .9 / Math.abs(q.kn))); }
  const lane = c.lane || 0;
  return { gas: c.v < lim, brk: c.v > lim + 12, steer: Math.max(-1, Math.min(1, (lane - c.lat) * .6)), turbo: c.v < lim * .7 && Math.random() < .01 };
}
export function placeMakerCar(c) {
  const o = c.obj; o.position.copy(c.P); o.quaternion.copy(c.Q);
  o.visible = !(c.blink > 0 && Math.floor(c.blink * 10) % 2 === 0) && !(c.dead > 0 && c.dead < .35);
}
// minimapa para a lista de pistas
export function makerMini(t) {
  const c = document.createElement('canvas'); c.width = 300; c.height = 184; const g = c.getContext('2d');
  g.fillStyle = t.theme === 'natal' ? '#7a1a1e' : '#8a5a36'; g.fillRect(0, 0, 300, 184);
  const S = genPath(t.pcs || []).S; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; S.forEach(q => { x0 = Math.min(x0, q.p.x); x1 = Math.max(x1, q.p.x); z0 = Math.min(z0, q.p.z); z1 = Math.max(z1, q.p.z); });
  const sc = Math.min(260 / Math.max(1, x1 - x0), 150 / Math.max(1, z1 - z0), 1.6), ox = 150 - (x0 + x1) / 2 * sc, oz = 92 - (z0 + z1) / 2 * sc;
  g.lineCap = 'round'; g.lineJoin = 'round';
  [[10, '#7a2a00'], [7, '#ff6a10']].forEach(([w, col]) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); S.forEach((q, i) => { if (q.gap) { g.moveTo(ox + q.p.x * sc, oz + q.p.z * sc); return; } i ? g.lineTo(ox + q.p.x * sc, oz + q.p.z * sc) : g.moveTo(ox + q.p.x * sc, oz + q.p.z * sc); }); g.stroke(); });
  return c.toDataURL();
}
export function randomMaker() {
  let best = null, bs = 1e9;
  for (let tries = 0; tries < 60; tries++) {
    const out = [], bag = ['S', 'S', 'T', 'U', 'D', 'O', 'J', 'L', 'R', 'L', 'S'];
    for (let i = 0; i < 10; i++) { const k = bag[Math.floor(Math.random() * bag.length)]; if (k === 'O' || k === 'J') out.push('T'); out.push(k); }
    out.push('F'); const S = genPath(out).S; let over = 0; S.forEach(q => { over = Math.max(over, Math.abs(q.p.x) - 235, Math.abs(q.p.z) - 150); });
    if (over <= 0 && out.includes('O')) return out; if (over < bs) { bs = over; best = out; }
  }
  return best;
}
