// Objetos da mesa em escala real (centímetros): lápis, borrachas, canetinhas, fita, livros, régua, tênis…
// e os de Natal: bengalinhas, presentes, bolas, pinheirinho, pisca-pisca. Pista de Mesa — criado por Diorge Terra
import * as THREE from 'three';
import * as TX from './tex.js';

const M = {}, cache = (k, f) => M[k] || (M[k] = f());
const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
function sh(m) { m.castShadow = true; m.receiveShadow = true; return m; }

const PENCILS = [['#f2c230', 'rgba(40,30,10,.75)'], ['#2f6fb5', 'rgba(255,255,255,.8)'], ['#c63a32', 'rgba(255,240,220,.8)'], ['#e98a2c', 'rgba(40,20,10,.7)'], ['#3f8f4a', 'rgba(255,255,255,.8)']];
// lápis sextavado: corpo pintado, ponta apontada (madeira + grafite), virola de metal e borrachinha
export function pencil(len = 18, ci = 0, sharp = true) {
  const g = new THREE.Group(), r = .38, [col, tc] = PENCILS[ci % PENCILS.length];
  const paint = cache('pp' + ci, () => phys({ map: TX.pencilPaint(col, tc), roughness: .35, clearcoat: .6, clearcoatRoughness: .3 }));
  const bodyL = len - (sharp ? 2.2 : 0) - 1.6;
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, bodyL, 6), paint)); body.rotation.z = Math.PI / 2; body.position.x = (sharp ? 2.2 : 0) / 2 - 1.6 / 2 + 0; g.add(body);
  const x0 = bodyL / 2 + body.position.x;
  if (sharp) {
    const wood = cache('wood', () => std({ color: '#e2bf8e', roughness: .8 })), lead = cache('lead', () => std({ color: '#2a2a2e', roughness: .35, metalness: .4 }));
    const cone = sh(new THREE.Mesh(new THREE.CylinderGeometry(.1, r, 1.9, 6), wood)); cone.rotation.z = -Math.PI / 2; cone.position.x = x0 + .95; g.add(cone);
    const tip = sh(new THREE.Mesh(new THREE.ConeGeometry(.1, .45, 8), lead)); tip.rotation.z = -Math.PI / 2; tip.position.x = x0 + 1.9 + .2; g.add(tip);
  } else { const end = sh(new THREE.Mesh(new THREE.CircleGeometry(r, 6), cache('wood2', () => std({ color: '#d9b07c', roughness: .8 })))); end.rotation.y = Math.PI / 2; end.position.x = x0; g.add(end); }
  const xb = body.position.x - bodyL / 2;
  const ferr = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, .9, 16), cache('ferr', () => std({ color: '#c9c2b0', metalness: 1, roughness: .28 })))); ferr.rotation.z = Math.PI / 2; ferr.position.x = xb - .45; g.add(ferr);
  [-.25, 0, .25].forEach(o => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, .03, 6, 18), ferr.material); ring.rotation.y = Math.PI / 2; ring.position.x = xb - .45 + o; g.add(ring); });
  const er = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * .98, r * .98, .7, 16), cache('pinkR', () => std({ color: '#ee8f95', roughness: .85 })))); er.rotation.z = Math.PI / 2; er.position.x = xb - .9 - .35; g.add(er);
  const cap = sh(new THREE.Mesh(new THREE.SphereGeometry(r * .98, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), er.material)); cap.rotation.z = Math.PI / 2; cap.scale.y = .35; cap.position.x = xb - 1.6; g.add(cap);
  g.children.forEach(m => m.position.y += r * .87); // deitado na mesa (sextavado apoia numa face)
  g.userData.len = len; return g;
}
// borracha retangular de cantos arredondados
export function eraser(kind = 0) {
  const cols = ['#ef9aa0', '#f3f0e6', '#f2b0b4'], w = 4.8, d = 1.9, h = 1.2;
  const s = new THREE.Shape(), r = .35; s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h - .2, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 3, curveSegments: 6 }); geo.rotateX(-Math.PI / 2); geo.translate(0, .1, 0);
  const m = sh(new THREE.Mesh(geo, cache('er' + kind, () => std({ map: TX.speckle(cols[kind % 3], 10), roughness: .9 }))));
  const g = new THREE.Group(); g.add(m);
  if (kind === 1) { const sl = new THREE.Mesh(new THREE.BoxGeometry(w * .55, h + .05, d + .06), cache('sleeve', () => std({ color: '#2c5fb0', roughness: .6 }))); sl.position.set(w * .12, h / 2, 0); sh(sl); g.add(sl); }
  g.userData.len = w; return g;
}
// canetinha com tampa
export function marker(col = '#d43c3c', len = 13) {
  const g = new THREE.Group(), r = .55;
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len * .72, 20), cache('mk', () => phys({ color: '#f4f2ec', roughness: .4, clearcoat: .4 })))); body.rotation.z = Math.PI / 2; body.position.x = -len * .14; g.add(body);
  const capM = std({ color: col, roughness: .35 });
  const cap = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, len * .28, 20), capM)); cap.rotation.z = Math.PI / 2; cap.position.x = len * .36; g.add(cap);
  const end = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * .9, r, len * .06, 20), capM)); end.rotation.z = Math.PI / 2; end.position.x = -len * .5 - len * .03; g.add(end);
  const clip = sh(new THREE.Mesh(new THREE.BoxGeometry(len * .2, .12, .3), capM)); clip.position.set(len * .34, r * 1.1, 0); g.add(clip);
  g.children.forEach(m => m.position.y += r); g.userData.len = len; return g;
}
// rolo de fita crepe
export function tapeRoll() {
  const g = new THREE.Group(), pts = []; const R = 4.6, r = 3.2, h = 2.4;
  pts.push(new THREE.Vector2(r, 0), new THREE.Vector2(R, 0), new THREE.Vector2(R, h), new THREE.Vector2(r, h), new THREE.Vector2(r, 0));
  const tape = sh(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), std({ map: TX.speckle('#e7d8a6', 18), roughness: .8 }))); g.add(tape);
  const core = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), std({ color: '#b98c55', roughness: .9, side: THREE.DoubleSide }))); core.position.y = h / 2; core.scale.setScalar(.99); g.add(core);
  return g;
}
// livro deitado
export function book(w = 16, d = 23, h = 2.2, col = '#2d5a8a') {
  const g = new THREE.Group();
  const cover = std({ color: col, roughness: .7 }), pages = std({ map: TX.stripes('#f2ead6', '#d9cfb6', 40), roughness: .9 });
  const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [pages, cover, cover, cover, pages, pages])); m.position.y = h / 2; g.add(m);
  const spine = sh(new THREE.Mesh(new THREE.CylinderGeometry(h / 2, h / 2, d, 16, 1, false, 0, Math.PI), cover)); spine.rotation.x = Math.PI / 2; spine.rotation.z = Math.PI / 2; spine.position.set(-w / 2, h / 2, 0); g.add(spine);
  return g;
}
// régua de plástico transparente
export function ruler(len = 30) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 96); x.fillStyle = 'rgba(40,40,40,.9)';
  for (let i = 0; i <= 300; i++) { const px = 12 + i * (1000 / 300), hh = i % 10 === 0 ? 34 : i % 5 === 0 ? 24 : 14; x.fillRect(px, 0, 1.6, hh); if (i % 10 === 0) { x.font = '20px Arial'; x.fillText(String(i / 10), px - 5, 58); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = sh(new THREE.Mesh(new THREE.BoxGeometry(len, .25, 3.2), phys({ color: '#dff0ff', map: t, transparent: true, opacity: .55, roughness: .08, transmission: .4, thickness: .25 }))); m.position.y = .13;
  const g = new THREE.Group(); g.add(m); g.userData.len = len; return g;
}
// tênis estilizado (sola, corpo, cadarço e logotipo inventado)
export function sneaker(col = '#e9e6df', acc = '#d0453a') {
  const g = new THREE.Group(), L = 27, W = 10;
  const sole = new THREE.Shape(); const P = [[-13.5, 0], [-12, -4.5], [0, -5], [9, -4.6], [13.4, -2.6], [13.6, 1.6], [10, 4.4], [0, 4.6], [-10, 4.2], [-13.5, 2]];
  sole.moveTo(...P[0]); for (let i = 1; i <= P.length; i++) { const a = P[i % P.length], b = P[(i + 1) % P.length]; sole.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  const sg = new THREE.ExtrudeGeometry(sole, { depth: 2.2, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelSegments: 3 }); sg.rotateX(-Math.PI / 2);
  g.add(sh(new THREE.Mesh(sg, std({ color: '#f4f1ea', roughness: .7 }))));
  const up = new THREE.SphereGeometry(1, 32, 20); const p = up.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); y = Math.max(0, y); const tx = x * 13, k = 1 - Math.max(0, (tx - 4) / 10); p.setXYZ(i, tx, y * (5.6 * Math.max(.45, k) + (tx < -8 ? 1.2 : 0)), z * 4.4); }
  up.computeVertexNormals(); const upm = sh(new THREE.Mesh(up, std({ color: col, roughness: .8 }))); upm.position.y = 2.4; g.add(upm);
  const swoosh = new THREE.Mesh(new THREE.TorusGeometry(4, .35, 6, 24, Math.PI * .7), std({ color: acc, roughness: .6 })); swoosh.position.set(-1, 4.2, 4.3); swoosh.rotation.z = -.4; g.add(swoosh);
  const sw2 = swoosh.clone(); sw2.position.z = -4.3; g.add(sw2);
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 5, 6), std({ color: '#fafafa', roughness: .8 })); l.rotation.x = Math.PI / 2; l.position.set(1.5 + i * 1.5, 7.2 - i * .55, 0); l.castShadow = true; g.add(l); }
  return g;
}
export function notebook() {
  const g = new THREE.Group(), w = 24, d = 17;
  const page = sh(new THREE.Mesh(new THREE.BoxGeometry(w, .9, d), [std({ color: '#ebe6da' }), std({ color: '#ebe6da' }), std({ map: TX.sketch(), roughness: .9 }), std({ color: '#222' }), std({ color: '#ebe6da' }), std({ color: '#ebe6da' })])); page.position.y = .45; g.add(page);
  for (let i = 0; i < 14; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 6, 16), std({ color: '#9aa0a6', metalness: 1, roughness: .3 })); ring.position.set(-w / 2 + .2, .6, -d / 2 + 1 + i * (d - 2) / 13); ring.rotation.y = Math.PI / 2; g.add(ring); }
  return g;
}
export function cube(col, s = 3) { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(s, s, s), std({ color: col, roughness: .5 }))); m.position.y = s / 2; const g = new THREE.Group(); g.add(m); [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].forEach(([a, b]) => { const st = sh(new THREE.Mesh(new THREE.CylinderGeometry(s * .14, s * .14, s * .16, 14), m.material)); st.position.set(a * s * .5, s + s * .08, b * s * .5); g.add(st); }); return g; }

/* ---------- Natal ---------- */
export function candyCane(len = 16) {
  const g = new THREE.Group(), r = .5;
  const path = new THREE.CurvePath(); path.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(len - 3, 0, 0)));
  const hook = new THREE.EllipseCurve(len - 3, 1.8, 1.8, 1.8, -Math.PI / 2, Math.PI * .9, false); const hp = hook.getPoints(20).map(p => new THREE.Vector3(p.x, 0, -p.y + 0));
  const all = [new THREE.Vector3(0, 0, 0), ...hp.map(v => new THREE.Vector3(v.x, 0, v.z + 3.6 - 1.8))];
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(len * .5, 0, 0), new THREE.Vector3(len - 3, 0, 0), new THREE.Vector3(len - 1.2, 0, -.7), new THREE.Vector3(len - .9, 0, -2.2), new THREE.Vector3(len - 2, 0, -3.3), new THREE.Vector3(len - 3.4, 0, -3)]);
  const t = TX.stripes('#f7f3ee', '#c8202a', 10); t.repeat.set(1, len / 3);
  const m = sh(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, r, 14), phys({ map: t, roughness: .2, clearcoat: 1, clearcoatRoughness: .1 }))); m.position.y = r; g.add(m);
  g.userData.len = len; return g;
}
export function gift(s = 4, col = '#2c7a4b', rib = '#e0b84a') {
  const g = new THREE.Group(), box = sh(new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), std({ color: col, roughness: .55 }))); box.position.y = s * .4; g.add(box);
  const rm = std({ color: rib, roughness: .35, metalness: .5 });
  [[s * 1.01, s * .81, s * .18], [s * .18, s * .81, s * 1.01]].forEach(d => { const r = new THREE.Mesh(new THREE.BoxGeometry(...d), rm); r.position.y = s * .4; g.add(r); });
  [-1, 1].forEach(k => { const b = sh(new THREE.Mesh(new THREE.TorusGeometry(s * .16, s * .05, 8, 20), rm)); b.position.set(k * s * .14, s * .85, 0); b.rotation.y = Math.PI / 2; b.rotation.x = k * .5; g.add(b); });
  return g;
}
export function ornament(r = 1.4, col = '#c22a2a') {
  const g = new THREE.Group(), b = sh(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), phys({ color: col, metalness: .9, roughness: .12, clearcoat: 1 }))); b.position.y = r; g.add(b);
  const cap = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * .25, r * .25, r * .3, 12), std({ color: '#d9c07a', metalness: 1, roughness: .3 }))); cap.position.y = r * 2.05; g.add(cap); return g;
}
export function pineTree(h = 22) {
  const g = new THREE.Group(), mat = std({ color: '#1d4a2c', roughness: .85, flatShading: true });
  for (let i = 0; i < 4; i++) { const c = sh(new THREE.Mesh(new THREE.ConeGeometry(h * (.32 - i * .06), h * .36, 9), mat)); c.position.y = h * (.25 + i * .18); c.rotation.y = i; g.add(c); }
  const pot = sh(new THREE.Mesh(new THREE.CylinderGeometry(h * .1, h * .08, h * .14, 16), std({ color: '#8a3b22', roughness: .7 }))); pot.position.y = h * .07; g.add(pot);
  const star = sh(new THREE.Mesh(new THREE.OctahedronGeometry(h * .05), std({ color: '#ffd76a', emissive: '#ffb02e', emissiveIntensity: 2 }))); star.position.y = h * .97; g.add(star);
  const cols = ['#ff3b3b', '#ffd23b', '#3bb0ff', '#ff8ad8']; for (let i = 0; i < 26; i++) { const a = i * 2.4, y = h * (.2 + (i / 26) * .7), r = h * (.3 - (i / 26) * .24); const l = new THREE.Mesh(new THREE.SphereGeometry(h * .012, 8, 6), std({ color: cols[i % 4], emissive: cols[i % 4], emissiveIntensity: 3 })); l.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(l); }
  return g;
}
export function lightString(pts) { // pisca-pisca sobre a mesa seguindo pontos
  const g = new THREE.Group(), cols = ['#ff4a4a', '#ffd84a', '#4ab6ff', '#7cff6a'];
  const curve = new THREE.CatmullRomCurve3(pts); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 120, .08, 5), std({ color: '#1b3a22' })));
  const n = Math.floor(curve.getLength() / 4); g.userData.bulbs = [];
  for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / n), c = cols[i % 4], m = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), std({ color: c, emissive: c, emissiveIntensity: 2.5, roughness: .3 })); m.scale.y = 1.4; m.position.copy(p).setY(.45); g.add(m); g.userData.bulbs.push(m); }
  return g;
}
