/* =========================================================
   REDI ELOU BLU GRIM — temas da casa de chá (estações e festas)
   e as coisas que aparecem no tabuleiro: amuletos, assombrados,
   blocos de gelo e proteção do omamori.
   Criado por Diorge Terra D'avila de Almeida.
   ========================================================= */
(function () {
  'use strict';
  const T = THREE, S = window.SC, H = S._h;
  const { outline, mergeGeos, M4, canvas, tex, rnd, anim, ease, easeOut, easeOutBack, BOARD_TOP, TILE_H } = H;
  S.afterInit = function () {
  const FLOOR = S.FLOOR;

  /* ---------- céu pintado ---------- */
  function skyTex(c) {
    const W = 1024, Hh = 512, [cv, g] = canvas(W, Hh);
    const gr = g.createLinearGradient(0, 0, 0, Hh); c.sky.forEach((col, k) => gr.addColorStop(k / (c.sky.length - 1), col)); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    if (c.stars) for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,250,235,${Math.random() * .8})`; const r = Math.random() * 1.4 + .3; g.beginPath(); g.arc(Math.random() * W, Math.random() * Hh * .6, r, 0, 7); g.fill(); }
    if (c.orb) { const [x, y, r, col, glow] = c.orb; const sg = g.createRadialGradient(W * x, Hh * y, 4, W * x, Hh * y, r * 5); sg.addColorStop(0, glow); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, Hh); g.fillStyle = col; g.beginPath(); g.arc(W * x, Hh * y, r, 0, 7); g.fill(); if (c.moon) { g.fillStyle = 'rgba(160,150,130,.25)'; [[-.3, -.2, .25], [.25, .15, .18], [-.05, .35, .12]].forEach(([a, b, s]) => { g.beginPath(); g.arc(W * x + a * r, Hh * y + b * r, s * r, 0, 7); g.fill(); }); } }
    if (c.clouds) for (let i = 0; i < 9; i++) { const x = Math.random() * W, y = Hh * rnd(.15, .5), s = rnd(40, 90); g.fillStyle = c.clouds; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + rnd(-s, s), y + rnd(-s * .2, s * .2), s * rnd(.5, .9), s * rnd(.18, .3), 0, 0, 7); g.fill(); } }
    c.mount.forEach((col, k) => { const base = [.62, .72, .82][k], amp = [60, 45, 30][k]; g.fillStyle = col; g.beginPath(); g.moveTo(0, Hh); for (let x = 0; x <= W; x += 16) g.lineTo(x, Hh * base - Math.abs(Math.sin(x * .004 + k * 2)) * amp * 1.8 - Math.sin(x * .013 + k) * amp * .4); g.lineTo(W, Hh); g.fill(); });
    if (c.snowcap) { g.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 0; x <= W; x += 16) { const y = Hh * .62 - Math.abs(Math.sin(x * .004)) * 108 - Math.sin(x * .013) * 24; g.fillRect(x, y, 16, 10); } }
    return tex(cv);
  }

  /* ---------- temas ---------- */
  const LEAF = { vy: -2.2, sway: 3, spin: 1, size: 1, y0: FLOOR - 4, y1: 28, x0: -60, x1: 40, z0: -104, z1: -38 };
  const THEMES = {
    outono: { shoji: ['#3a2a12', .35], n: 'Outono', sky: ['#6d7fa6', '#e7a876', '#f3c98a', '#f6dca6'], orb: [.62, .66, 34, 'rgba(255,240,200,1)', 'rgba(255,215,150,.55)'], mount: ['rgba(120,110,140,.55)', 'rgba(90,80,110,.7)', 'rgba(60,55,80,.85)'],
      sun: ['#ffd39a', 1.05], hemi: ['#ffe6c4', '#5a3a24', .5], fill: .25, fog: '#d7b48a', bg: '#c9a27a', exp: .92, ground: '#4d6a36', canopy: ['#c0392b', '#d35400', '#e67e22', '#a93226', '#e8743b'],
      part: Object.assign({}, LEAF, { cols: ['#c0392b', '#d35400', '#e67e22', '#a93226', '#e8743b'], n: 46 }), andon: 1.15, fire: '#ffd08a', water: ['#f6c88e', '#7b8fae', '#3d5068'] },
    primavera: { shoji: ['#3a3020', .3], n: 'Primavera', sky: ['#8fb4dc', '#c9d9ea', '#f5e1e4', '#fbeee4'], orb: [.3, .42, 26, 'rgba(255,252,236,1)', 'rgba(255,245,220,.5)'], clouds: 'rgba(255,255,255,.35)', mount: ['rgba(150,170,195,.5)', 'rgba(120,145,170,.65)', 'rgba(95,120,140,.8)'],
      sun: ['#fff1dc', 1.15], hemi: ['#f4f0ff', '#6a5a4a', .62], fill: .3, fog: '#e6dcd8', bg: '#e2d4d0', exp: .9, ground: '#6c8a46', canopy: ['#f4b6c6', '#f7cdd8', '#efa3b8', '#fbe0e7', '#e893aa'],
      part: Object.assign({}, LEAF, { cols: ['#f7c4d2', '#fbe0e7', '#f2a9bd'], n: 64, vy: -1.4, sway: 4, size: .7 }), andon: .55, fire: '#fff0d0', water: ['#e8f0f6', '#9ab6cc', '#5a7a92'], deco: 'sakura' },
    verao: { shoji: ['#3a3420', .3], n: 'Verão', sky: ['#4f86c6', '#8fbbe0', '#cfe2ee', '#f2efe0'], orb: [.7, .3, 30, 'rgba(255,255,240,1)', 'rgba(255,250,220,.6)'], clouds: 'rgba(255,255,255,.55)', mount: ['rgba(110,150,170,.5)', 'rgba(80,120,120,.65)', 'rgba(50,90,80,.8)'],
      sun: ['#fff6e6', 1.3], hemi: ['#eaf4ff', '#5a5a3a', .6], fill: .3, fog: '#cfdde0', bg: '#c4d6d8', exp: .86, ground: '#4f7a34', canopy: ['#4a7a34', '#5d8c3e', '#3d6a2c', '#6b9a48', '#527f38'],
      part: Object.assign({}, LEAF, { cols: ['#7aa84e', '#9cc26a'], n: 14, vy: -1.6, size: .8 }), andon: .45, fire: '#fff6d8', water: ['#cfe8f2', '#5a9ab8', '#2f5a72'], deco: 'matsuri' },
    inverno: { shoji: ['#2a2a34', .35], n: 'Inverno', sky: ['#8796ad', '#b7c1cf', '#d9dee6', '#eceff3'], clouds: 'rgba(255,255,255,.4)', mount: ['rgba(170,180,195,.6)', 'rgba(140,150,168,.75)', 'rgba(110,120,140,.9)'], snowcap: 1,
      sun: ['#e8eeff', .8], hemi: ['#e6eeff', '#8a8a9a', .75], fill: .35, fog: '#d8dde5', bg: '#cfd5de', exp: .95, ground: '#e8edf2', canopy: ['#eef3f8', '#dfe7ef', '#f7fafc', '#cfd9e3', '#e6edf3'],
      part: Object.assign({}, LEAF, { cols: ['#ffffff', '#eef4ff'], n: 70, vy: -1.3, sway: 2, spin: .2, size: .35, x0: -70, x1: 70, z0: -110, z1: -36 }), andon: 1.3, fire: '#ffd8a0', water: ['#e8f0f8', '#a8bccc', '#6a7e90'], deco: 'snow' },
    yokai: { shoji: ['#0e1838', .5], n: 'Noite dos Yōkai', sky: ['#0b0d22', '#1a1d3c', '#2c2a4a', '#3a3456'], stars: 1, moon: 1, orb: [.7, .28, 30, '#f2ecd6', 'rgba(200,210,255,.35)'], mount: ['rgba(30,30,55,.8)', 'rgba(20,20,40,.9)', 'rgba(12,12,28,.95)'],
      sun: ['#8ea2ff', .45], hemi: ['#5a6aa8', '#1a1420', .35], fill: .12, fog: '#1d1f36', bg: '#14152a', exp: 1.05, ground: '#1f2a22', canopy: ['#5a1a1a', '#6a2222', '#3a1414', '#4a1c1c', '#702a20'],
      part: Object.assign({}, LEAF, { cols: ['#8fd0ff', '#b6e4ff', '#6ab4ff'], n: 22, vy: .8, sway: 2, spin: 0, size: .45, tw: 1, y0: FLOOR - 4, y1: 26 }), andon: 1.6, fire: '#a8d8ff', water: ['#3a4a7a', '#1a2440', '#0a1020'], deco: 'yokai' },
    natal: { shoji: ['#4a2a10', .5], n: 'Natal', sky: ['#1c2748', '#3a4870', '#7a7f9c', '#c9b8b0'], stars: 1, mount: ['rgba(150,160,190,.5)', 'rgba(110,120,150,.7)', 'rgba(80,90,120,.85)'], snowcap: 1,
      sun: ['#cfd8ff', .55], hemi: ['#c8d4ff', '#5a4a4a', .5], fill: .2, fog: '#5a6080', bg: '#3e4466', exp: 1.0, ground: '#eef2f6', canopy: ['#eef3f8', '#dfe7ef', '#f7fafc', '#cfd9e3', '#e6edf3'],
      part: Object.assign({}, LEAF, { cols: ['#ffffff', '#eef4ff'], n: 70, vy: -1.2, sway: 2, spin: .2, size: .35, x0: -70, x1: 70, z0: -110, z1: -36 }), andon: 1.5, fire: '#ffd08a', water: ['#c8d8ea', '#6a809a', '#3a4a60'], deco: 'natal' },
    halloween: { shoji: ['#3a1404', .55], n: 'Halloween', sky: ['#120a24', '#3a1a48', '#8a3a3a', '#e07a30'], stars: 1, moon: 1, orb: [.24, .3, 36, '#ffe9b0', 'rgba(255,170,80,.4)'], mount: ['rgba(40,20,50,.8)', 'rgba(28,14,36,.9)', 'rgba(16,8,20,.95)'],
      sun: ['#ff9a5a', .6], hemi: ['#8a5aa8', '#2a1410', .4], fill: .15, fog: '#2a1430', bg: '#1e1024', exp: 1.05, ground: '#2a2a1a', canopy: ['#3a2a1a', '#4a321c', '#2a1e14', '#5a3a1a', '#6a4a1c'],
      part: Object.assign({}, LEAF, { cols: ['#e8742a', '#c8521c', '#f0a040', '#8a3a18'], n: 40 }), andon: 1.5, fire: '#ff9040', water: ['#e08a40', '#4a2a50', '#1a1020'], deco: 'halloween' },
    carnaval: { shoji: ['#3a1a2a', .4], n: 'Carnaval', sky: ['#3a2a7a', '#a84a9a', '#f08a6a', '#ffd080'], clouds: 'rgba(255,200,220,.3)', mount: ['rgba(120,80,150,.5)', 'rgba(90,60,120,.7)', 'rgba(60,40,90,.85)'],
      sun: ['#ffc4a0', 1.0], hemi: ['#ffd8f0', '#4a2a3a', .6], fill: .3, fog: '#c88aa0', bg: '#b07a98', exp: .95, ground: '#4d7a36', canopy: ['#ff6fa0', '#ffd34d', '#5ec8ff', '#7ae07a', '#c08aff'],
      part: Object.assign({}, LEAF, { cols: ['#ff4f7a', '#ffd23a', '#3ab8ff', '#5ad86a', '#b67aff', '#ff8a3a'], n: 70, vy: -1.6, sway: 2.5, spin: 2.5, size: .32, x0: -14, x1: 14, z0: -12, z1: 12, y0: -1, y1: 18 }), andon: 1.0, fire: '#ffd08a', water: ['#ffd0a0', '#a87ab8', '#4a3a7a'], deco: 'carnaval' },
    pascoa: { shoji: ['#3a3420', .3], n: 'Páscoa', sky: ['#9cc4e8', '#cfe2f0', '#f4ecd8', '#fbf3e0'], orb: [.4, .4, 26, 'rgba(255,252,236,1)', 'rgba(255,245,220,.5)'], clouds: 'rgba(255,255,255,.5)', mount: ['rgba(150,180,170,.5)', 'rgba(120,155,140,.65)', 'rgba(90,130,110,.8)'],
      sun: ['#fff4e0', 1.15], hemi: ['#f4f8ff', '#6a6a4a', .62], fill: .3, fog: '#e4e6d8', bg: '#dadccc', exp: .9, ground: '#78a04a', canopy: ['#f9f3b0', '#ffffff', '#f4d0e0', '#fff8d0', '#e8f4c0'],
      part: Object.assign({}, LEAF, { cols: ['#fff8d8', '#ffe0ec', '#ffffff'], n: 40, vy: -1.3, sway: 4, size: .6 }), andon: .5, fire: '#fff0d0', water: ['#e8f4f6', '#9ac6cc', '#5a8a92'], deco: 'pascoa' },
  };
  S.THEMES = THEMES;

  /* ---------- decoração de cada tema ---------- */
  const DECO = new T.Group(); S.scene.add(DECO);
  let anims = []; // funções por quadro do tema atual
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .7 }, o || {}));
  function add(m, p, ol) { if (p) m.position.set(p[0], p[1], p[2]); m.castShadow = true; if (ol !== false) outline(m, ol || .05); DECO.add(m); return m; }
  const ENG = -38; // varanda

  function lanternString(x0, x1, y, z, n, cols, sag) {
    const g = new T.Group();
    const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24; pts.push(new T.Vector3(x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) * sag, z)); }
    const cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .05, 4), std('#2a1a10')); g.add(cord);
    const lg = new T.SphereGeometry(1, 16, 12);
    const lamps = [];
    for (let k = 1; k < n; k++) {
      const t = k / n, x = x0 + (x1 - x0) * t, yy = y - Math.sin(Math.PI * t) * sag - 1.6;
      const col = cols[k % cols.length];
      const l = new T.Mesh(lg, new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .7, roughness: .9 })); l.scale.set(1, 1.35, 1); l.position.set(x, yy, z); outline(l, .06); g.add(l);
      const cap = new T.Mesh(new T.CylinderGeometry(.5, .5, .3, 10), std('#1a1a1a')); cap.position.set(x, yy + 1.35, z); g.add(cap);
      lamps.push(l);
    }
    DECO.add(g); return { g, lamps };
  }
  function bunting(x0, x1, y, z, sag, cols) {
    const pts = []; for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push(new T.Vector3(x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) * sag, z)); }
    DECO.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, .04, 4), std('#3a2a20')));
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-.7, 0, 0, .7, 0, 0, 0, -1.6, 0], 3)); tri.computeVertexNormals();
    const flags = [], n = Math.round(Math.abs(x1 - x0) / 2.2);
    for (let k = 1; k < n; k++) { const t = k / n; const f = new T.Mesh(tri, new T.MeshStandardMaterial({ color: cols[k % cols.length], side: T.DoubleSide, roughness: .9 })); f.position.set(x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) * sag, z); DECO.add(f); flags.push(f); }
    anims.push(dt => flags.forEach((f, k) => { f.rotation.x = Math.sin(S.t * 2 + k) * .25; }));
  }
  function pumpkin(p, s, lit) {
    const g = new T.Group(); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(s);
    const bodyG = new T.SphereGeometry(1, 20, 14); const pos = bodyG.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), a = Math.atan2(z, x), r = 1 + .08 * Math.cos(a * 8); pos.setX(i, x * r); pos.setZ(i, z * r); pos.setY(i, pos.getY(i) * .78); }
    bodyG.computeVertexNormals();
    const body = new T.Mesh(bodyG, new T.MeshStandardMaterial({ color: '#e0731f', roughness: .6, emissive: lit ? '#ff6a10' : '#000', emissiveIntensity: lit ? .25 : 0 })); body.position.y = .78; body.castShadow = true; outline(body, .05); g.add(body);
    const stem = new T.Mesh(new T.CylinderGeometry(.1, .16, .5, 6), std('#4a5a22')); stem.position.y = 1.6; stem.rotation.z = .25; g.add(stem);
    if (lit) { // rosto iluminado
      const [c, x] = canvas(128, 128); x.fillStyle = '#ffd860';
      x.beginPath(); x.moveTo(34, 50); x.lineTo(50, 30); x.lineTo(58, 54); x.fill(); x.beginPath(); x.moveTo(94, 50); x.lineTo(78, 30); x.lineTo(70, 54); x.fill();
      x.beginPath(); x.moveTo(26, 74); for (let k = 0; k <= 8; k++) x.lineTo(26 + k * 9.5, k % 2 ? 98 : 80); x.lineTo(102, 74); x.quadraticCurveTo(64, 112, 26, 74); x.fill();
      const face = new T.Mesh(new T.PlaneGeometry(1.2, 1.2), new T.MeshBasicMaterial({ map: tex(c), transparent: true, alphaTest: .3 })); face.position.set(0, .8, 1.09); g.add(face);
      face.material.map.encoding = T.sRGBEncoding;
    }
    DECO.add(g); return g;
  }
  function pine(p, s) {
    const g = new T.Group(); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(s);
    const trunk = new T.Mesh(new T.CylinderGeometry(.35, .45, 2, 8), std('#4a2e1a')); trunk.position.y = 1; g.add(trunk);
    [[3.2, 3.6, 3.2], [2.6, 3.2, 5.4], [1.9, 2.8, 7.4], [1.2, 2.2, 9.1]].forEach(([r, h, y]) => { const c = new T.Mesh(new T.ConeGeometry(r, h, 14), std('#2f5a36', { roughness: .85 })); c.position.y = y; c.castShadow = true; outline(c, .06); g.add(c); });
    const star = new T.Mesh(new T.OctahedronGeometry(.55, 0), new T.MeshStandardMaterial({ color: '#ffd86a', emissive: '#ffc040', emissiveIntensity: 1.2 })); star.position.y = 10.6; g.add(star);
    const cols = ['#ff4a4a', '#ffd23a', '#4ac0ff', '#ffffff', '#6aff8a'], bulbs = [];
    const bg = new T.SphereGeometry(.17, 8, 6);
    for (let k = 0; k < 42; k++) { const t = k / 42, y = 3 + t * 7, r = (1 - t) * 2.9 + .3, a = k * 2.4; const b = new T.Mesh(bg, new T.MeshBasicMaterial({ color: cols[k % 5] })); b.position.set(Math.cos(a) * r, y - .4, Math.sin(a) * r); g.add(b); bulbs.push(b); }
    const orn = new T.SphereGeometry(.32, 12, 8);
    for (let k = 0; k < 12; k++) { const t = rnd(.05, .75), y = 3 + t * 7, r = (1 - t) * 2.8 + .25, a = rnd(0, 6.3); const o = new T.Mesh(orn, std(['#c0262a', '#e8b23a', '#2a5ac0'][k % 3], { roughness: .25, metalness: .4 })); o.position.set(Math.cos(a) * r, y - .6, Math.sin(a) * r); g.add(o); }
    anims.push(() => bulbs.forEach((b, k) => { b.visible = ((S.t * 2.2 + k * .37) % 1) > .25; }));
    DECO.add(g); return g;
  }
  function giftBox(p, s, col, rib) {
    const g = new T.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.y = rnd(0, 1.5);
    const b = new T.Mesh(new T.BoxGeometry(s, s * .8, s), std(col, { roughness: .5 })); b.position.y = s * .4; b.castShadow = true; outline(b, .05); g.add(b);
    const r1 = new T.Mesh(new T.BoxGeometry(s * 1.02, s * .82, s * .16), std(rib, { roughness: .3 })); r1.position.y = s * .4; g.add(r1);
    const r2 = new T.Mesh(new T.BoxGeometry(s * .16, s * .82, s * 1.02), std(rib, { roughness: .3 })); r2.position.y = s * .4; g.add(r2);
    const bow = new T.Mesh(new T.TorusGeometry(s * .16, s * .05, 6, 12), std(rib)); bow.position.y = s * .86; g.add(bow);
    DECO.add(g); return g;
  }
  function egg(p, s, cols) {
    const [c, x] = canvas(128, 128); x.fillStyle = cols[0]; x.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 4; k++) { x.strokeStyle = cols[1 + k % (cols.length - 1)]; x.lineWidth = 7; x.beginPath(); for (let u = 0; u <= 128; u += 8) x.lineTo(u, 22 + k * 28 + Math.sin(u * .2 + k) * 5); x.stroke(); }
    const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ map: tex(c), roughness: .5 })); m.scale.set(s * .75, s, s * .75); m.position.set(p[0], p[1] + s * .9, p[2]); m.rotation.z = rnd(-.3, .3); m.castShadow = true; outline(m, .05); DECO.add(m); return m;
  }
  function bunny(p, s, ry) {
    const g = new T.Group(); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(s); g.rotation.y = ry || 0;
    const w = std('#f4f0ea', { roughness: .9 });
    const body = new T.Mesh(new T.SphereGeometry(1, 16, 12), w); body.scale.set(1, .9, 1.2); body.position.y = .9; outline(body, .05); g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(.62, 16, 12), w); head.position.set(0, 1.9, .7); outline(head, .05); g.add(head);
    [-1, 1].forEach(k => { const e = new T.Mesh(new T.SphereGeometry(.2, 8, 6), w); e.scale.set(.8, 3, .5); e.position.set(k * .25, 2.75, .55); e.rotation.z = k * -.15; outline(e, .04); g.add(e);
      const eye = new T.Mesh(new T.SphereGeometry(.07, 6, 4), new T.MeshBasicMaterial({ color: '#c02a3a' })); eye.position.set(k * .24, 2.0, 1.25); g.add(eye); });
    const tail = new T.Mesh(new T.SphereGeometry(.3, 8, 6), w); tail.position.set(0, .9, -1.15); g.add(tail);
    DECO.add(g); return g;
  }
  function bats(n) {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -1.4, .3, -.3, -.7, -.1, .4, 0, 0, 0, 1.4, .3, -.3, .7, -.1, .4], 3)); geo.computeVertexNormals();
    const list = [];
    for (let k = 0; k < n; k++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#120810', side: T.DoubleSide })); DECO.add(m); list.push({ m, r: rnd(20, 45), y: rnd(14, 34), sp: rnd(.25, .5) * (k % 2 ? 1 : -1), ph: rnd(0, 6), cz: -80 }); }
    anims.push(() => list.forEach(b => { const a = S.t * b.sp + b.ph; b.m.position.set(Math.cos(a) * b.r, b.y + Math.sin(S.t * 2 + b.ph) * 2, b.cz + Math.sin(a) * b.r * .5); b.m.rotation.y = -a; b.m.scale.y = .4 + Math.abs(Math.sin(S.t * 14 + b.ph)); }));
  }
  function snowGround() {
    const sg = []; const dg = new T.SphereGeometry(1, 10, 6);
    for (let k = 0; k < 40; k++) sg.push([dg, M4(rnd(-80, 80), FLOOR - 4.6, rnd(-120, -44), rnd(4, 9), rnd(.6, 1.4), rnd(3, 6)), k % 2 ? '#f4f7fb' : '#e8eef5']);
    DECO.add(new T.Mesh(mergeGeos(sg), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
    // neve no telhado da varanda
    const roof = new T.Mesh(new T.BoxGeometry(92, .6, 9), std('#f4f7fb', { roughness: 1 })); roof.position.set(0, FLOOR + .05, ENG); DECO.add(roof);
  }

  const TB = [4.4, 0, -9.4], TF = [-9.8, 0, 10.6]; // cantos livres da mesa
  function sakuraVase(p) {
    const v = new T.Mesh(new T.CylinderGeometry(.45, .7, 1.6, 18), std('#e8e0d0', { roughness: .3 })); add(v, [p[0], p[1] + .8, p[2]], .03);
    const bl = [], sg = new T.SphereGeometry(1, 8, 6);
    for (let k = 0; k < 40; k++) { const t = rnd(0, 1), a = rnd(-.8, .8); bl.push([sg, M4(p[0] + Math.sin(a) * t * 2.2 + rnd(-.3, .3), p[1] + 1.8 + t * 3, p[2] + rnd(-.6, .6), rnd(.16, .3)), k % 3 ? '#f4b6c6' : '#fbe0e7']); }
    DECO.add(new T.Mesh(mergeGeos(bl), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })));
    const br = new T.Mesh(new T.CylinderGeometry(.04, .07, 3.6, 5), std('#3a2618')); br.position.set(p[0] + .5, p[1] + 3, p[2]); br.rotation.z = -.3; DECO.add(br);
  }
  function uchiwa(p, col) {
    const g = new T.Group(); g.position.set(p[0], p[1] + .06, p[2]); g.rotation.y = -.6;
    const [c, x] = canvas(128, 128); x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, 128, 128); x.fillStyle = col; x.beginPath(); x.arc(64, 64, 34, 0, 7); x.fill(); x.strokeStyle = '#3a6ab8'; x.lineWidth = 4; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(64, 140, 40 + k * 14, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); }
    const f = new T.Mesh(new T.CircleGeometry(1.3, 24), new T.MeshStandardMaterial({ map: tex(c), roughness: .9, side: T.DoubleSide })); f.rotation.x = -Math.PI / 2; outline(f, .03); g.add(f);
    const h = new T.Mesh(new T.BoxGeometry(.18, .08, 1.8), std('#c9a070')); h.position.set(0, 0, 2); g.add(h);
    DECO.add(g);
  }
  function snowRabbit(p, s) { // yuki usagi
    const g = new T.Group(); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(s);
    const b = new T.Mesh(new T.SphereGeometry(1, 18, 12, 0, 7, 0, Math.PI / 2), std('#fbfcff', { roughness: 1 })); b.scale.set(1, .7, 1.4); outline(b, .04); g.add(b);
    [-1, 1].forEach(k => { const e = new T.Mesh(new T.SphereGeometry(.1, 8, 6), new T.MeshBasicMaterial({ color: '#d02a2a' })); e.position.set(k * .45, .45, .8); g.add(e);
      const ear = new T.Mesh(new T.SphereGeometry(.3, 8, 6), std('#4a8a3a')); ear.scale.set(.5, .2, 1.6); ear.position.set(k * .3, .7, -.1); ear.rotation.x = -.5; g.add(ear); });
    DECO.add(g);
  }
  function candles(p, n) {
    const fl = [];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, r = k ? 1 : 0, x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r, h = rnd(.8, 1.6);
      const c = new T.Mesh(new T.CylinderGeometry(.18, .2, h, 12), std('#f4ecd8', { roughness: .8 })); add(c, [x, p[1] + h / 2, z], .02);
      const f = new T.Mesh(new T.SphereGeometry(.12, 8, 6), new T.MeshBasicMaterial({ color: '#bfe4ff' })); f.scale.y = 1.8; f.position.set(x, p[1] + h + .2, z); DECO.add(f); fl.push(f); }
    const pl = new T.PointLight('#9fd4ff', .7, 14, 2); pl.position.set(p[0], p[1] + 2, p[2]); DECO.add(pl);
    anims.push(() => { fl.forEach((f, k) => { f.scale.y = 1.6 + Math.sin(S.t * 11 + k * 2) * .3; }); pl.intensity = .65 + Math.sin(S.t * 9) * .08; });
  }
  function maskOnTable(p, col, ry) { const m = new T.Mesh(new T.TorusGeometry(.9, .32, 8, 20, Math.PI), std(col, { roughness: .3, metalness: .3 })); m.rotation.set(-Math.PI / 2, 0, ry); add(m, [p[0], p[1] + .3, p[2]], .03);
    const fe = new T.Mesh(new T.ConeGeometry(.14, 1.6, 6), std('#ff4f7a')); fe.position.set(p[0] + .9, p[1] + .9, p[2]); fe.rotation.z = -.5; DECO.add(fe); }
  function confettiPile(p) { const cs = ['#ff4f7a', '#ffd23a', '#3ab8ff', '#5ad86a', '#b67aff']; const l = [], g0 = new T.BoxGeometry(.18, .02, .1); for (let k = 0; k < 120; k++) { const r = Math.sqrt(Math.random()) * 2.2, a = rnd(0, 7); l.push([g0, M4(p[0] + Math.cos(a) * r, p[1] + .02, p[2] + Math.sin(a) * r, 1, 1, 1, rnd(0, 3)), cs[k % 5]]); } DECO.add(new T.Mesh(mergeGeos(l), new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }))); }
  const builders = {
    sakura() { sakuraVase(TB); },
    matsuri() { // festival de verão: lanternas vermelhas e brancas e um sino de vento
      uchiwa(TB, '#d8382a');
      const L = lanternString(-30, 30, FLOOR + 31, -35.5, 12, ['#d8382a', '#f4efe2'], 2);
      anims.push(() => L.lamps.forEach((l, k) => { l.rotation.z = Math.sin(S.t * 1.3 + k) * .06; }));
      const furin = new T.Mesh(new T.SphereGeometry(.9, 16, 8, 0, 7, 0, 1.9), new T.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: .75, roughness: .1, side: T.DoubleSide })); add(furin, [8, FLOOR + 28, -35.2], .04);
      anims.push(() => { furin.rotation.z = Math.sin(S.t * 2.1) * .15; });
      for (let k = 0; k < 3; k++) { const fw = new T.Mesh(new T.CylinderGeometry(.3, .4, 1.4, 8), std('#3a6a2a')); add(fw, [-22 + k * 4, FLOOR - 3.3, -46 - k * 2], false); }
    },
    snow() { snowGround(); snowRabbit([TB[0], 0, TB[2]], 1.2); snowRabbit([TB[0] - 2.2, 0, TB[2] + .6], .8); },
    yokai() {
      candles([TB[0], 0, TB[2]], 5);
      const L = lanternString(-30, 30, FLOOR + 31, -35.5, 9, ['#f2e6c6'], 2.5);
      L.lamps.forEach(l => { l.material.emissive = new T.Color('#9fd4ff'); l.material.emissiveIntensity = .9; });
      // torii ao fundo
      const red = std('#b5332a', { roughness: .6 });
      [-6, 6].forEach(x => add(new T.Mesh(new T.CylinderGeometry(.7, .8, 18, 10), red), [x - 20, FLOOR + 5, -70]));
      add(new T.Mesh(new T.BoxGeometry(18, 1.2, 1.6), red), [-20, FLOOR + 12, -70]); add(new T.Mesh(new T.BoxGeometry(21, 1.4, 2), std('#1a1a1a')), [-20, FLOOR + 14.2, -70]);
      const ml = new T.PointLight('#8fb0ff', .8, 90, 1.5); ml.position.set(0, 20, -40); DECO.add(ml);
    },
    natal() {
      snowGround();
      pine([31, FLOOR, -24], 1.35);
      pine([TB[0], 0, TB[2]], .32); giftBox([TB[0] - 2.2, 0, TB[2] + .4], .9, '#c0262a', '#e8c45a'); giftBox([TB[0] - 1.2, 0, TB[2] + 1.8], .7, '#2a6a3a', '#e8e0d0');
      [['#c0262a', '#e8c45a'], ['#2a6a3a', '#e8e0d0'], ['#e8e0d0', '#c0262a'], ['#2a4aa0', '#e8c45a']].forEach(([c, r], k) => giftBox([27 + k * 2.6, FLOOR, -19.5 + (k % 2) * 2.4], 2 + (k % 2) * .6, c, r));
      // guirlandas vermelhas nos pilares
      [[-46, -34], [46, -34], [-15, -34], [15, -34]].forEach(([x, z]) => { const w = new T.Mesh(new T.TorusGeometry(2.2, .55, 8, 20), std('#2f5a36', { roughness: .9 })); add(w, [x, FLOOR + 26, z + 1.2], .05); const bw = new T.Mesh(new T.SphereGeometry(.6, 8, 6), std('#c0262a')); bw.position.set(x, FLOOR + 24, z + 1.8); DECO.add(bw); });
      const L = lanternString(-30, 30, FLOOR + 31, -35.5, 14, ['#ff4a4a', '#ffd23a', '#4ac0ff', '#6aff8a'], 1.5);
      anims.push(() => L.lamps.forEach((l, k) => { l.material.emissiveIntensity = .4 + .6 * (((S.t * 1.5 + k * .3) % 1) > .5 ? 1 : 0); }));
      const tl = new T.PointLight('#ffcf90', .8, 40, 1.6); tl.position.set(30, FLOOR + 10, -22); DECO.add(tl);
    },
    halloween() {
      pumpkin([TB[0], 0, TB[2]], .9, true); pumpkin([TB[0] - 2, 0, TB[2] + .8], .55, false);
      const tl = new T.PointLight('#ff8a3a', .6, 12, 2); tl.position.set(TB[0], 2, TB[2] + 1); DECO.add(tl);
      pumpkin([-12, FLOOR, -30], 2.2, true); pumpkin([12, FLOOR, -31], 1.8, true); pumpkin([-34, FLOOR, -26], 2.6, true); pumpkin([30, FLOOR, -26], 2.1, true);
      pumpkin([-20, FLOOR - 4, -48], 2.4, true); pumpkin([22, FLOOR - 4, -52], 3, true); pumpkin([4, FLOOR - 4, -60], 2, false);
      bats(9);
      const L = lanternString(-30, 30, FLOOR + 31, -35.5, 10, ['#ff8a2a', '#8a4ac0'], 2.2);
      const pl = new T.PointLight('#ff8a3a', .9, 60, 1.6); pl.position.set(0, FLOOR + 5, -28); DECO.add(pl); void L;
    },
    carnaval() {
      const cols = ['#ff4f7a', '#ffd23a', '#3ab8ff', '#5ad86a', '#b67aff', '#ff8a3a'];
      maskOnTable(TB, '#ffd23a', .3); maskOnTable([TB[0] - 2.4, 0, TB[2] + 1], '#b67aff', -.5); confettiPile([TB[0] - 1, 0, TB[2] + .5]);
      bunting(-44, 44, FLOOR + 32, -20, 3, cols); bunting(-44, 44, FLOOR + 32, 0, 3, cols.slice().reverse()); bunting(-44, 44, FLOOR + 32, 18, 3, cols);
      const L = lanternString(-30, 30, FLOOR + 31, -35.5, 12, cols, 2);
      anims.push(() => L.lamps.forEach((l, k) => { l.rotation.z = Math.sin(S.t * 3 + k) * .15; }));
      // máscaras penduradas nos pilares
      [[-15, -33], [15, -33]].forEach(([x, z], k) => { const m = new T.Mesh(new T.TorusGeometry(1.6, .5, 8, 20, Math.PI), std(k ? '#b67aff' : '#ffd23a', { roughness: .3, metalness: .3 })); m.rotation.z = Math.PI; add(m, [x, FLOOR + 22, z], .05); });
    },
    pascoa() {
      const cols = [['#f7c6d8', '#ffffff', '#c8e8ff'], ['#c8e8ff', '#ffe08a', '#ffffff'], ['#d8f0b8', '#f7a8c0', '#ffffff'], ['#ffe08a', '#b8a0e8', '#ffffff'], ['#e8c0ff', '#ffffff', '#a8e0c0']];
      for (let k = 0; k < 14; k++) egg([rnd(-40, 40), FLOOR - 4, rnd(-90, -44)], rnd(1.1, 1.8), cols[k % 5]);
      // cesta com ovos perto da mesa
      const B = [TB[0], 0, TB[2]];
      const bk = new T.Mesh(new T.CylinderGeometry(1.2, .9, 1, 18, 1, true), std('#b08a50', { side: T.DoubleSide, roughness: 1 })); add(bk, [B[0], B[1] + .5, B[2]], .03);
      const hdl = new T.Mesh(new T.TorusGeometry(1.15, .08, 6, 20, Math.PI), std('#9a7440')); hdl.position.set(B[0], B[1] + 1, B[2]); DECO.add(hdl);
      for (let k = 0; k < 6; k++) egg([B[0] + rnd(-.6, .6), B[1] + .1, B[2] + rnd(-.6, .6)], .45, cols[k % 5]);
      bunny([TB[0] - 2.4, 0, TB[2] + 1.2], .5, -.5);
      bunny([-8, FLOOR - 4, -50], 2.2, .4); bunny([20, FLOOR - 4, -58], 1.8, -.6); bunny([-28, FLOOR, -26], 1.5, .8);
      const fl = []; const fg = new T.SphereGeometry(.6, 8, 6);
      for (let k = 0; k < 70; k++) fl.push([fg, M4(rnd(-60, 60), FLOOR - 3.7, rnd(-100, -44), 1), ['#ffd23a', '#ff8ab0', '#ffffff', '#b8a0ff'][k % 4]]);
      DECO.add(new T.Mesh(mergeGeos(fl), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })));
    },
  };

  /* ---------- aplica o tema ---------- */
  S.theme = '';
  S.setTheme = function (name) {
    const c = THEMES[name] || THEMES.outono; name = THEMES[name] ? name : 'outono';
    if (S.theme === name) return; S.theme = name;
    // limpa decoração anterior
    while (DECO.children.length) { const o = DECO.children.pop(); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.map) m.material.map.dispose(); }); }
    anims = [];
    if (S.skyMesh) { const old = S.skyMesh.material.map; S.skyMesh.material.map = skyTex(c); S.skyMesh.material.needsUpdate = true; old && old.dispose(); }
    S.sun.color.set(c.sun[0]); S.sun.intensity = c.sun[1];
    S.hemi.color.set(c.hemi[0]); S.hemi.groundColor.set(c.hemi[1]); S.hemi.intensity = c.hemi[2]; S.fill.intensity = c.fill;
    S.scene.fog.color.set(c.fog); S.scene.background.set(c.bg); S.R.toneMappingExposure = c.exp;
    S.ground.material.color.set(c.ground);
    if (S.toroFire) S.toroFire.material.color.set(c.fire);
    S.andonBase = c.andon; if (S.shojiMat) { S.shojiMat.emissive.set(c.shoji[0]); S.shojiMat.emissiveIntensity = c.shoji[1]; }
    // copa da árvore
    if (S.canopy) { const col = S.canopy.geometry.attributes.color, n = col.count, per = Math.max(1, Math.floor(n / 70)); const tc = new T.Color(); for (let i = 0; i < n; i++) { tc.set(c.canopy[Math.floor(i / per) % c.canopy.length]); col.setXYZ(i, tc.r, tc.g, tc.b); } col.needsUpdate = true; }
    // água
    if (S.pond) { const [wc, wg] = canvas(256, 256); const g = wg.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, c.water[0]); g.addColorStop(.6, c.water[1]); g.addColorStop(1, c.water[2]); wg.fillStyle = g; wg.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { wg.strokeStyle = 'rgba(255,255,255,.18)'; wg.lineWidth = 1.5; wg.beginPath(); const y = Math.random() * 256; wg.moveTo(Math.random() * 256, y); wg.lineTo(Math.random() * 256, y + rnd(-2, 2)); wg.stroke(); } const t = tex(wc, [2, 2]); const old = S.pond.material.map; S.pond.material.map = t; S.pond.material.needsUpdate = true; S.water = t; old && old.dispose(); }
    // partículas
    const P = c.part; S.partCfg = P; S.leafMesh.count = Math.min(P.n, S.leaves.length);
    S.leaves.forEach((L, i) => { S.leafMesh.setColorAt(i, new T.Color(P.cols[i % P.cols.length])); L.x = rnd(P.x0, P.x1); L.z = rnd(P.z0, P.z1); L.y = rnd(P.y0, P.y1); });
    S.leafMesh.instanceColor.needsUpdate = true;
    if (S.dust) S.dust.visible = !!(c.sun[1] > .9);
    if (c.deco && builders[c.deco]) builders[c.deco]();
    S.themeNight = /yokai|halloween|natal/.test(name);
  };
  S.themeStep = function (dt) {
    for (const f of anims) f(dt);
    if (S.andon && S.andonBase != null) S.andon.intensity = S.andonBase + Math.sin(S.t * 7) * .04 + Math.sin(S.t * 13) * .03;
    itemsStep(dt);
  };

  /* =========================================================
     Coisas no tabuleiro
     ========================================================= */
  const ICON = {};
  function ink(g) { g.strokeStyle = '#1a120c'; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; }
  function iconTex(k) {
    if (ICON[k]) return ICON[k];
    const W = 192, [c, g] = canvas(W, W), m = W / 2;
    // ficha de madeira clara com borda
    g.fillStyle = '#efe3c6'; g.beginPath(); g.arc(m, m, 92, 0, 7); g.fill();
    g.fillStyle = 'rgba(160,120,60,.12)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(m, m, 20 + i * 1.8, 0, 7); g.lineWidth = .8; g.strokeStyle = 'rgba(140,100,50,.12)'; g.stroke(); }
    ink(g); g.lineWidth = 6; g.beginPath(); g.arc(m, m, 88, 0, 7); g.stroke();
    ink(g);
    const fillStroke = col => { g.fillStyle = col; g.fill(); g.stroke(); };
    switch (k) {
      case 'dice': // daruma
        g.beginPath(); g.ellipse(m, m + 10, 50, 58, 0, 0, 7); fillStroke('#c8322a');
        g.beginPath(); g.ellipse(m, m - 4, 32, 28, 0, 0, 7); fillStroke('#f6ead4');
        g.fillStyle = '#1a120c'; [[-12, -8], [12, -8]].forEach(([x, y]) => { g.beginPath(); g.arc(m + x, m + y, 6, 0, 7); g.fill(); });
        g.beginPath(); g.moveTo(m - 22, m - 22); g.lineTo(m - 6, m - 18); g.moveTo(m + 22, m - 22); g.lineTo(m + 6, m - 18); g.stroke();
        g.fillStyle = '#e8b23a'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('福', m, m + 50); break;
      case 'shield': // omamori
        g.beginPath(); g.moveTo(m - 34, m - 40); g.quadraticCurveTo(m, m - 60, m + 34, m - 40); g.lineTo(m + 34, m + 52); g.lineTo(m - 34, m + 52); g.closePath(); fillStroke('#a8322e');
        g.strokeStyle = '#e8c45a'; g.lineWidth = 4; g.strokeRect(m - 24, m - 30, 48, 72);
        g.fillStyle = '#f6ead4'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('守', m, m + 8);
        ink(g); g.beginPath(); g.arc(m, m - 58, 9, 0, 7); g.strokeStyle = '#e8c45a'; g.stroke(); break;
      case 'cards': // leque
        for (let i = 0; i < 9; i++) { const a = -Math.PI * .85 + i * Math.PI * .7 / 8; g.beginPath(); g.moveTo(m, m + 40); g.arc(m, m + 40, 70, a, a + Math.PI * .7 / 8); g.closePath(); g.fillStyle = i % 2 ? '#e8c45a' : '#c8322a'; g.fill(); g.stroke(); }
        g.fillStyle = '#1a120c'; g.beginPath(); g.arc(m, m + 40, 7, 0, 7); g.fill();
        g.fillStyle = '#1a120c'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('+2', m, m + 76); break;
      case 'luck': // maneki-neko (rosto)
        g.beginPath(); g.moveTo(m - 46, m - 18); g.lineTo(m - 38, m - 58); g.lineTo(m - 12, m - 36); g.lineTo(m + 12, m - 36); g.lineTo(m + 38, m - 58); g.lineTo(m + 46, m - 18); g.quadraticCurveTo(m + 54, m + 40, m, m + 46); g.quadraticCurveTo(m - 54, m + 40, m - 46, m - 18); fillStroke('#fbf6ea');
        g.fillStyle = '#e8763a'; g.beginPath(); g.moveTo(m - 38, m - 54); g.lineTo(m - 16, m - 36); g.lineTo(m - 42, m - 26); g.fill();
        g.beginPath(); g.arc(m - 16, m - 2, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(m + 16, m - 2, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        g.beginPath(); g.moveTo(m - 8, m + 14); g.quadraticCurveTo(m, m + 22, m + 8, m + 14); g.stroke();
        g.fillStyle = '#c8322a'; g.fillRect(m - 30, m + 30, 60, 8); g.beginPath(); g.arc(m, m + 44, 9, 0, 7); g.fillStyle = '#e8c45a'; g.fill(); g.stroke(); break;
      case 'mystery': // trouxa furoshiki
        g.beginPath(); g.moveTo(m - 50, m + 46); g.quadraticCurveTo(m - 60, m - 10, m - 20, m - 22); g.lineTo(m + 20, m - 22); g.quadraticCurveTo(m + 60, m - 10, m + 50, m + 46); g.closePath(); fillStroke('#3a5a8a');
        g.beginPath(); g.moveTo(m - 20, m - 22); g.quadraticCurveTo(m - 30, m - 60, m - 4, m - 44); g.quadraticCurveTo(m + 6, m - 64, m + 20, m - 22); fillStroke('#3a5a8a');
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(m - 20 + i * 14, m + 14, 10, 0, Math.PI); g.stroke(); }
        g.fillStyle = '#f6ead4'; g.font = 'bold 44px serif'; g.textAlign = 'center'; g.fillText('?', m, m + 34); break;
      case 'bomb': // ofuda
        g.save(); g.translate(m, m); g.rotate(-.12); g.beginPath(); g.rect(-24, -64, 48, 128); fillStroke('#f4e8c8');
        g.fillStyle = '#c02a2a'; g.fillRect(-14, -54, 28, 22); g.fillStyle = '#1a120c'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.fillText('封', 0, 2); g.fillText('魔', 0, 34);
        g.restore(); break;
      case 'scroll':
        g.beginPath(); g.rect(m - 52, m - 30, 104, 60); fillStroke('#f2e2bc');
        [[-52], [52]].forEach(([x]) => { g.beginPath(); g.ellipse(m + x, m, 10, 38, 0, 0, 7); fillStroke('#7a3a22'); });
        g.strokeStyle = '#1a120c'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(m + 26 - i * 16, m - 18); g.lineTo(m + 26 - i * 16, m + 18); g.stroke(); }
        g.fillStyle = '#c02a2a'; g.fillRect(m - 36, m + 8, 12, 12); break;
      case 'crown': // kabuto dourado
        g.beginPath(); g.moveTo(m - 56, m + 30); g.quadraticCurveTo(m, m - 40, m + 56, m + 30); g.lineTo(m + 46, m + 44); g.lineTo(m - 46, m + 44); g.closePath(); fillStroke('#d8a832');
        g.beginPath(); g.moveTo(m - 8, m - 8); g.quadraticCurveTo(m - 50, m - 40, m - 40, m - 74); g.quadraticCurveTo(m - 24, m - 40, m, m - 14); fillStroke('#f0c850');
        g.beginPath(); g.moveTo(m + 8, m - 8); g.quadraticCurveTo(m + 50, m - 40, m + 40, m - 74); g.quadraticCurveTo(m + 24, m - 40, m, m - 14); fillStroke('#f0c850');
        g.beginPath(); g.arc(m, m + 8, 10, 0, 7); fillStroke('#c02a2a'); break;
      case 'gift':
        g.beginPath(); g.rect(m - 46, m - 20, 92, 70); fillStroke('#c0262a'); g.beginPath(); g.rect(m - 52, m - 36, 104, 18); fillStroke('#c0262a');
        g.fillStyle = '#e8c45a'; g.fillRect(m - 8, m - 36, 16, 86); g.strokeRect(m - 8, m - 36, 16, 86);
        g.beginPath(); g.ellipse(m - 18, m - 48, 18, 10, -.4, 0, 7); fillStroke('#e8c45a'); g.beginPath(); g.ellipse(m + 18, m - 48, 18, 10, .4, 0, 7); fillStroke('#e8c45a'); break;
      case 'pumpkin':
        g.beginPath(); g.ellipse(m, m + 10, 60, 46, 0, 0, 7); fillStroke('#e0731f');
        g.beginPath(); g.ellipse(m, m + 10, 22, 46, 0, 0, 7); g.stroke();
        g.fillStyle = '#4a5a22'; g.fillRect(m - 5, m - 50, 10, 18); g.strokeRect(m - 5, m - 50, 10, 18);
        g.fillStyle = '#2a1408'; g.beginPath(); g.moveTo(m - 32, m); g.lineTo(m - 18, m - 16); g.lineTo(m - 10, m + 2); g.fill(); g.beginPath(); g.moveTo(m + 32, m); g.lineTo(m + 18, m - 16); g.lineTo(m + 10, m + 2); g.fill();
        g.beginPath(); g.moveTo(m - 30, m + 20); for (let i = 0; i <= 6; i++) g.lineTo(m - 30 + i * 10, m + (i % 2 ? 36 : 24)); g.lineTo(m + 30, m + 20); g.fill(); break;
      case 'mask':
        g.beginPath(); g.moveTo(m - 70, m - 10); g.quadraticCurveTo(m - 40, m - 40, m, m - 16); g.quadraticCurveTo(m + 40, m - 40, m + 70, m - 10); g.quadraticCurveTo(m + 60, m + 34, m + 20, m + 24); g.quadraticCurveTo(m, m + 10, m - 20, m + 24); g.quadraticCurveTo(m - 60, m + 34, m - 70, m - 10); fillStroke('#8a3ac0');
        g.fillStyle = '#efe3c6'; [[-30], [30]].forEach(([x]) => { g.beginPath(); g.ellipse(m + x, m - 2, 16, 10, x > 0 ? .2 : -.2, 0, 7); g.fill(); g.stroke(); });
        g.fillStyle = '#ffd23a'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(m - 54 + i * 18, m - 24 + Math.abs(i - 3) * 3, 4, 0, 7); g.fill(); }
        g.strokeStyle = '#ff4f7a'; g.lineWidth = 5; g.beginPath(); g.moveTo(m + 66, m - 14); g.quadraticCurveTo(m + 90, m - 50, m + 60, m - 74); g.stroke(); break;
      case 'confetti': {
        const cs = ['#ff4f7a', '#ffd23a', '#3ab8ff', '#5ad86a', '#b67aff', '#ff8a3a'];
        for (let i = 0; i < 30; i++) { g.fillStyle = cs[i % 6]; g.save(); g.translate(m + rnd(-56, 56), m + rnd(-56, 40)); g.rotate(rnd(0, 6)); g.fillRect(-7, -3, 14, 6); g.restore(); }
        g.lineWidth = 5; ['#ff4f7a', '#3ab8ff'].forEach((col, j) => { g.strokeStyle = col; g.beginPath(); g.moveTo(m - 50, m + 30 - j * 30); g.bezierCurveTo(m - 20, m - 10 - j * 30, m + 10, m + 50 - j * 30, m + 50, m + 10 - j * 30); g.stroke(); });
        g.fillStyle = '#1a120c'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('+2', m, m + 72); break;
      }
      case 'trap': { const gr = g.createRadialGradient(m, m, 6, m, m, 62); gr.addColorStop(0, '#050302'); gr.addColorStop(.8, '#2a180a'); gr.addColorStop(1, '#6a4a28'); g.beginPath(); g.arc(m, m, 60, 0, 7); g.fillStyle = gr; g.fill(); g.stroke(); break; }
      case 'egg': case 'goldegg':
        g.beginPath(); g.ellipse(m, m + 6, 40, 54, 0, 0, 7); fillStroke(k === 'egg' ? '#7a4a2a' : '#e8b832');
        g.strokeStyle = k === 'egg' ? '#f7c6d8' : '#fff4c0'; g.lineWidth = 6; g.beginPath(); for (let x = -36; x <= 36; x += 8) g.lineTo(m + x, m + 6 + (x / 8 % 2 ? 8 : -2)); g.stroke(); break;
    }
    const t = tex(c); ICON[k] = t; return t;
  }
  S.iconTex = iconTex;

  const CHIP_G = new T.CylinderGeometry(.34, .36, .12, 28);
  const CHIP_SIDE = new T.MeshStandardMaterial({ color: '#c9a878', roughness: .6 });
  const HOLE_G = new T.CircleGeometry(.38, 28);
  const items = {}; // i -> {k, m}
  function chip(k) {
    if (k === 'trap') { // buraco no tatame
      const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, '#050302'); gr.addColorStop(.7, '#1a0e06'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.strokeStyle = '#c9a868'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { const a = i * .63; g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a + .1) * 60, 64 + Math.sin(a + .1) * 60); g.stroke(); }
      const m = new T.Mesh(HOLE_G, new T.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m;
    }
    const top = new T.MeshStandardMaterial({ map: iconTex(k), roughness: .55 });
    const m = new T.Mesh(CHIP_G, [CHIP_SIDE, top, CHIP_SIDE]); m.castShadow = true; outline(m, .025); return m;
  }
  const baseY = (k) => k === 'trap' ? BOARD_TOP + .015 : BOARD_TOP + .07;
  S.syncItems = function (list) {
    for (let i = 0; i < RG.N; i++) {
      const want = list && list[i] ? list[i].k : null, cur = items[i];
      if (cur && cur.k === want) { cur.m.visible = !S.cells[i] || cur.k === 'scroll'; continue; }
      if (cur) { S.root.remove(cur.m); delete items[i]; }
      if (want) { const m = chip(want), p = S.cellPos(i); m.position.set(p.x, baseY(want), p.z); m.rotation.y = rnd(-.3, .3); S.root.add(m); items[i] = { k: want, m, ph: rnd(0, 6) }; m.visible = !S.cells[i] || want === 'scroll'; }
    }
  };
  // item recolhido: a ficha sobe girando e some
  S.takeItem = async function (i, k) {
    let it = items[i];
    if (!it) { const m = chip(k), p = S.cellPos(i); m.position.set(p.x, baseY(k), p.z); S.root.add(m); it = items[i] = { k, m, ph: 0 }; }
    if (k === 'scroll') { it.m.visible = true; it.lift = 1; H.ringFx(it.m.position.x, it.m.position.z, '#f0d890', 1.6); return; }
    delete items[i]; const m = it.m; m.visible = true; const y0 = TILE_H + BOARD_TOP + .1;
    S.snd && S.snd(k === 'trap' ? 'bad' : 'good');
    H.ringFx(m.position.x, m.position.z, k === 'trap' ? '#3a2a1a' : '#fff1b8', 1.6);
    if (k === 'trap') { await anim(.5, t => { m.scale.setScalar(1 + t * .6); m.material.opacity = 1 - t; }); S.root.remove(m); return; }
    await anim(.9, t => { const e = easeOut(t); m.position.y = y0 + e * 2.2; m.rotation.y = e * Math.PI * 3; m.rotation.x = Math.sin(e * Math.PI) * .6; if (t > .7) m.scale.setScalar(1 - (t - .7) / .3); });
    S.root.remove(m);
  };
  // pergaminhos ficam em pé sobre a peça, mostrando a cor de quem tem
  function itemsStep() {
    for (const i in items) {
      const it = items[i], m = it.m; if (it.k === 'trap') continue;
      const occ = !!S.cells[i];
      if (it.k === 'scroll' && occ) { m.visible = true; m.position.y = BOARD_TOP + TILE_H + .2 + Math.sin(S.t * 2 + it.ph) * .05; m.rotation.y += .01; }
      else if (!occ) { m.visible = true; m.position.y = baseY(it.k) + .03 + Math.sin(S.t * 2 + it.ph) * .03; }
      else m.visible = false;
    }
    yokaiStep();
  }

  /* ---------- assombrados: lanterna chōchin-obake ou fantasma ---------- */
  const YK = {}; S.yokaiKind = 'lantern';
  function lanternYokai() {
    const g = new T.Group();
    const [c, x] = canvas(256, 128); x.fillStyle = '#f3e2b8'; x.fillRect(0, 0, 256, 128); x.strokeStyle = 'rgba(120,80,40,.5)'; x.lineWidth = 2; for (let y = 8; y < 128; y += 12) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(70, 52, 22, 26, 0, 0, 7); x.fill(); x.strokeStyle = '#1a120c'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#1a120c'; x.beginPath(); x.arc(74, 56, 10, 0, 7); x.fill();
    x.fillStyle = '#2a0a0a'; x.beginPath(); x.ellipse(70, 98, 30, 12, 0, 0, Math.PI); x.fill();
    const body = new T.Mesh(new T.CylinderGeometry(.42, .42, .9, 20, 1, true), new T.MeshStandardMaterial({ map: tex(c), emissive: '#ffb060', emissiveIntensity: .55, roughness: .9, side: T.DoubleSide }));
    body.scale.set(1, 1, 1); body.rotation.y = -Math.PI / 2 - .6; outline(body, .04); g.add(body);
    const capM = new T.MeshStandardMaterial({ color: '#1a1a1a', roughness: .5 });
    [.48, -.48].forEach(y => { const cp = new T.Mesh(new T.CylinderGeometry(.3, .32, .1, 16), capM); cp.position.y = y; g.add(cp); });
    const tongue = new T.Mesh(new T.BoxGeometry(.16, .05, .42), new T.MeshStandardMaterial({ color: '#d0324a', roughness: .5 })); tongue.position.set(0, -.3, .48); tongue.rotation.x = .5; g.add(tongue);
    const pl = new T.PointLight('#ffb060', .5, 4, 2); g.add(pl);
    return g;
  }
  function ghostYokai() {
    const g = new T.Group(); const w = new T.MeshStandardMaterial({ color: '#f6f4ff', emissive: '#c8c8ff', emissiveIntensity: .35, roughness: .8, transparent: true, opacity: .92 });
    const head = new T.Mesh(new T.SphereGeometry(.42, 18, 12), w); head.position.y = .2; outline(head, .03); g.add(head);
    const skirt = new T.Mesh(new T.ConeGeometry(.48, .8, 18, 1, true), w); skirt.position.y = -.25; skirt.rotation.x = Math.PI; skirt.material.side = T.DoubleSide; g.add(skirt);
    [-1, 1].forEach(k => { const e = new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({ color: '#1a120c' })); e.position.set(k * .14, .28, .38); g.add(e); });
    const mo = new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({ color: '#1a120c' })); mo.scale.set(1, 1.4, .5); mo.position.set(0, .1, .4); g.add(mo);
    return g;
  }
  const yPos = i => { const p = S.cellPos(i); return new T.Vector3(p.x, BOARD_TOP + .9, p.z); };
  S.syncYokai = function (list) {
    const ids = new Set((list || []).map(y => y.id));
    for (const id in YK) if (!ids.has(+id)) { S.root.remove(YK[id].g); delete YK[id]; }
    (list || []).forEach(y => {
      if (!YK[y.id]) { const g = S.yokaiKind === 'ghost' ? ghostYokai() : lanternYokai(); g.position.copy(yPos(y.i)); S.root.add(g); YK[y.id] = { g, i: y.i, ph: rnd(0, 6) }; }
      else if (YK[y.id].i !== y.i && !YK[y.id].busy) { YK[y.id].i = y.i; YK[y.id].g.position.copy(yPos(y.i)); }
    });
  };
  S.moveYokai = async function (id, to) {
    const Y = YK[id]; if (!Y) return; Y.busy = true; const from = Y.g.position.clone(), dst = yPos(to); Y.i = to;
    S.snd && S.snd('yokai');
    await anim(.8, t => { const e = ease(t); Y.g.position.lerpVectors(from, dst, e); Y.g.position.y += Math.sin(Math.PI * e) * .8; Y.g.rotation.y = Math.atan2(dst.x - from.x, dst.z - from.z) * e; });
    Y.busy = false;
  };
  S.biteYokai = async function (id, i) {
    const Y = YK[id]; if (!Y) return; Y.busy = true; const base = Y.g.position.clone(), p = S.cellPos(i);
    S.snd && S.snd('bite');
    await anim(.35, t => { const e = Math.sin(Math.PI * t); Y.g.position.set(base.x + (p.x - base.x) * e * .7, base.y - e * .5, base.z + (p.z - base.z) * e * .7); Y.g.scale.setScalar(1 + e * .3); });
    Y.g.position.copy(base); Y.g.scale.setScalar(1); Y.busy = false;
  };
  S.goneYokai = async function (id) {
    const Y = YK[id]; if (!Y) return; Y.busy = true; delete YK[id];
    H.burstFx(Y.g.position.x, Y.g.position.z, '#cfe6ff'); H.ringFx(Y.g.position.x, Y.g.position.z, '#cfe6ff', 2);
    S.snd && S.snd('poof');
    await anim(.6, t => { Y.g.position.y += .03; Y.g.scale.setScalar(1 - t); Y.g.rotation.y += .3; });
    S.root.remove(Y.g);
  };
  function yokaiStep() { for (const id in YK) { const Y = YK[id]; if (Y.busy) continue; Y.g.position.y = BOARD_TOP + .9 + Math.sin(S.t * 1.8 + Y.ph) * .12; Y.g.rotation.z = Math.sin(S.t * 1.3 + Y.ph) * .08; } }

  /* ---------- gelo ---------- */
  const ICE = {}; const ICE_G = new T.BoxGeometry(.86, .5, .86);
  const ICE_M = new T.MeshStandardMaterial({ color: '#cfe8ff', roughness: .15, metalness: .05, transparent: true, opacity: .82, emissive: '#6a9ac8', emissiveIntensity: .15 });
  S.syncIce = function (map) {
    map = map || {};
    for (const i in ICE) if (!map[i]) { S.root.remove(ICE[i]); delete ICE[i]; }
    for (const i in map) if (!ICE[i]) { const m = new T.Mesh(ICE_G, ICE_M); const p = S.cellPos(+i); m.position.set(p.x, BOARD_TOP + .25, p.z); m.rotation.y = rnd(-.15, .15); outline(m, .02); S.root.add(m); ICE[i] = m; }
  };
  S.meltIce = async function (i) { const m = ICE[i]; if (!m) return; delete ICE[i]; S.snd && S.snd('melt'); await anim(.7, t => { m.scale.set(1 - t * .3, 1 - t, 1 - t * .3); m.position.y = BOARD_TOP + .25 * (1 - t); }); S.root.remove(m); };
  S.dropIce = async function (cells) {
    const ms = cells.map(i => { const m = new T.Mesh(ICE_G, ICE_M); const p = S.cellPos(i); m.position.set(p.x, BOARD_TOP + 8, p.z); outline(m, .02); S.root.add(m); ICE[i] = m; return [m, p]; });
    S.snd && S.snd('snow');
    await anim(.7, t => ms.forEach(([m, p]) => { m.position.y = BOARD_TOP + .25 + (1 - easeOutBack(t)) * 7.7; }));
    ms.forEach(([m, p]) => H.ringFx(p.x, p.z, '#e8f4ff', 1.2));
  };

  /* ---------- proteção do omamori: cantos dourados ---------- */
  const PROT = {}; const PG = new T.RingGeometry(.4, .47, 4, 1, Math.PI / 4);
  S.syncProt = function (map) {
    map = map || {};
    for (const i in PROT) if (map[i] == null || PROT[i].c !== map[i]) { S.root.remove(PROT[i].m); delete PROT[i]; }
    for (const i in map) if (!PROT[i]) { const m = new T.Mesh(PG, new T.MeshBasicMaterial({ color: S.PIG_L[map[i]], transparent: true, opacity: .9, depthWrite: false })); const p = S.cellPos(+i); m.rotation.x = -Math.PI / 2; m.position.set(p.x, BOARD_TOP + .02, p.z); S.root.add(m); PROT[i] = { m, c: map[i] }; }
  };

  S.clearExtras = function () { S.syncItems(null); S.syncYokai([]); S.syncIce({}); S.syncProt({}); };
  };
})();
