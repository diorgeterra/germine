/* Iconizados — vila de Salem 3D. Criado por Diorge Terra */
window.S = { t: 0, anims: [], speedMul: 1 };
(function () {
  const T = THREE;

  /* ---------- utilitários ---------- */
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeOutBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c, rep) { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
  function noiseFill(g, w, h, a, col) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n * (col || 1); } g.putImageData(id, 0, 0); }
  function woodTex(base, dark, w, h, lines, seed) {
    const [c, g] = canvas(w, h); g.fillStyle = base; g.fillRect(0, 0, w, h);
    let s = seed || 1; const R = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let i = 0; i < lines; i++) {
      const y = R() * h, amp = 2 + R() * 6, f = .004 + R() * .01; g.strokeStyle = dark; g.globalAlpha = .08 + R() * .18; g.lineWidth = .6 + R() * 2.2; g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * f + i) * amp + Math.sin(x * f * 3.1) * amp * .3); g.stroke();
    }
    g.globalAlpha = 1; noiseFill(g, w, h, 10); return c;
  }

  /* contorno fino (line art) por casca invertida */
  const OUT_MAT = {};
  function outlineMat(t) {
    if (OUT_MAT[t]) return OUT_MAT[t];
    return OUT_MAT[t] = new T.ShaderMaterial({
      uniforms: { th: { value: t } }, side: T.BackSide,
      vertexShader: 'uniform float th;void main(){vec4 p=modelViewMatrix*vec4(position,1.0);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*th*(0.6+(-p.z)*0.045);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'void main(){gl_FragColor=vec4(0.035,0.028,0.025,1.0);}',
    });
  }
  function outline(mesh, t) { const o = new T.Mesh(mesh.geometry, outlineMat(t || 0.02)); o.raycast = () => { }; mesh.add(o); return o; }

  function roundRect(w, h, r) {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  function slab(w, d, h, r, bevel) {
    const g = new T.ExtrudeGeometry(roundRect(w, d, r), { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); g.computeVertexNormals(); return g;
  }

  /* junta várias geometrias pequenas numa só (menos chamadas de desenho no celular) */
  function mergeGeos(list) { // [geometry, matrix4, color]
    let n = 0; const parts = list.map(([g, m, c]) => { const ng = g.index ? g.toNonIndexed() : g.clone(); ng.applyMatrix4(m); n += ng.attributes.position.count; return [ng, c]; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    parts.forEach(([g, c]) => { const k = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); if (!g.attributes.normal) g.computeVertexNormals(); nor.set(g.attributes.normal.array, o * 3); const cc = new T.Color(c).convertSRGBToLinear(); for (let i = 0; i < k; i++) { col[(o + i) * 3] = cc.r; col[(o + i) * 3 + 1] = cc.g; col[(o + i) * 3 + 2] = cc.b; } o += k; });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3)); return out;
  }
  const M4 = (x, y, z, sx, sy, sz, ry) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(sx, sy == null ? sx : sy, sz == null ? sx : sz));

  /* ---------- texturas pintadas ---------- */
  function boardsTex(base, dark, w, h, n, vertical, seed) { // tábuas de madeira velha e escura
    const [c, g] = canvas(w, h); g.fillStyle = base; g.fillRect(0, 0, w, h); let s = seed || 3; const R = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const step = (vertical ? w : h) / n;
    for (let i = 0; i < n; i++) {
      const t = (R() - .5) * 40; g.fillStyle = t > 0 ? `rgba(200,180,150,${t / 400})` : `rgba(0,0,0,${-t / 300})`;
      vertical ? g.fillRect(i * step, 0, step, h) : g.fillRect(0, i * step, w, step);
      for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(0,0,0,${.06 + R() * .12})`; g.lineWidth = 1; g.beginPath(); const o = i * step + R() * step; for (let q = 0; q <= (vertical ? h : w); q += 12) { const v = o + Math.sin(q * .013 + k) * 1.6; vertical ? g.lineTo(v, q) : g.lineTo(q, v); } g.stroke(); }
      g.strokeStyle = dark; g.lineWidth = 3; g.globalAlpha = .7; g.beginPath(); vertical ? (g.moveTo(i * step, 0), g.lineTo(i * step, h)) : (g.moveTo(0, i * step), g.lineTo(w, i * step)); g.stroke(); g.globalAlpha = 1;
      if (R() < .4) { g.fillStyle = 'rgba(0,0,0,.35)'; const kx = vertical ? i * step + step / 2 : R() * w, ky = vertical ? R() * h : i * step + step / 2; g.beginPath(); g.ellipse(kx, ky, 3, 6, 0, 0, 7); g.fill(); }
    }
    noiseFill(g, w, h, 18); return c;
  }
  function shinglesTex() {
    const W = 512, H = 512, [c, g] = canvas(W, H); g.fillStyle = '#3b3a38'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 16; r++) { const y = r * 32, off = (r % 2) * 18; for (let x = -off; x < W; x += 36) { const t = Math.random() * 30 - 15; g.fillStyle = `rgb(${68 + t},${66 + t},${60 + t})`; g.fillRect(x + 1, y, 34, 30); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y + 26, 36, 6); g.fillRect(x, y, 2, 30); if (Math.random() < .2) { g.fillStyle = 'rgba(70,90,50,.25)'; g.fillRect(x + 4, y + 4, 20, 16); } } }
    noiseFill(g, W, H, 22); return c;
  }
  function lattice(lit) { // janela de vidro em losango (chumbada)
    const W = 128, H = 160, [c, g] = canvas(W, H); g.fillStyle = lit ? '#ffcf7a' : '#2a2c2e'; g.fillRect(0, 0, W, H);
    if (lit) { const gr = g.createRadialGradient(64, 90, 10, 64, 90, 110); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(1, 'rgba(200,110,40,.6)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(160,180,200,${.04 + Math.random() * .08})`; g.fillRect(Math.random() * W, Math.random() * H, 40, 50); }
    g.strokeStyle = '#141414'; g.lineWidth = 3; for (let k = -H; k < W + H; k += 22) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H * .7, H); g.stroke(); g.beginPath(); g.moveTo(k, 0); g.lineTo(k - H * .7, H); g.stroke(); }
    g.lineWidth = 10; g.strokeRect(0, 0, W, H); return c;
  }
  function groundTex() {
    const W = 1024, [c, g] = canvas(W, W); g.fillStyle = '#5a5236'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 2600; i++) { const x = Math.random() * W, y = Math.random() * W; g.strokeStyle = ['#6e6a40', '#7a6e44', '#4c4a2e', '#8a7a4a', '#5e5a34'][i % 5]; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 4 - 2, y - 6 - Math.random() * 8); g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = ['#9a5a22', '#b8762e', '#7a3a1a', '#c9963e', '#6a4a2a'][i % 5]; g.globalAlpha = .7; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * W, 4, 2.4, Math.random() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; noiseFill(g, W, W, 20); return c;
  }
  function dirtTex() {
    const W = 512, [c, g] = canvas(W, W); g.fillStyle = '#7a6448'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 1400; i++) { g.fillStyle = ['#6a5438', '#8a745a', '#5a4630', '#94805e'][i % 4]; g.globalAlpha = .5; g.beginPath(); g.arc(Math.random() * W, Math.random() * W, Math.random() * 3 + .5, 0, 7); g.fill(); }
    for (let i = 0; i < 120; i++) { g.fillStyle = ['#9a5a22', '#b8762e', '#7a3a1a'][i % 3]; g.globalAlpha = .6; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * W, 4, 2.4, Math.random() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; noiseFill(g, W, W, 16); return c;
  }
  function brickTex() { const W = 128, [c, g] = canvas(W, W); g.fillStyle = '#5a2a1e'; g.fillRect(0, 0, W, W); for (let r = 0; r < 8; r++) for (let x = -(r % 2) * 16; x < W; x += 32) { const t = Math.random() * 30 - 15; g.fillStyle = `rgb(${140 + t},${62 + t / 2},${44 + t / 3})`; g.fillRect(x + 2, r * 16 + 2, 28, 12); } noiseFill(g, W, W, 18); return c; }

  /* ---------- céu e hora do dia ---------- */
  const SKY = {
    manha: { top: '#8fb2d6', mid: '#c9d8e4', low: '#e9e1d0', fog: '#c8ccc8', fogN: 30, fogF: 170, sun: ['#fff1dc', 1.25], hemi: ['#dfe9f5', '#5a5236', .65], exp: .95, sunPos: [-60, 40, 30], moon: 0, stars: 0, win: 0, fire: .6 },
    tarde: { top: '#6f86a8', mid: '#d9a978', low: '#f0c890', fog: '#c8a47e', fogN: 26, fogF: 150, sun: ['#ffc88a', 1.15], hemi: ['#ffe2c0', '#4a3a26', .55], exp: .95, sunPos: [70, 22, -20], moon: 0, stars: 0, win: .3, fire: .8 },
    noite: { top: '#05070f', mid: '#141a2e', low: '#262a40', fog: '#1a1e2e', fogN: 14, fogF: 95, sun: ['#9ab0ff', .38], hemi: ['#4a5a8a', '#121008', .28], exp: 1.12, sunPos: [-30, 50, -60], moon: 1, stars: 1, win: 1, fire: 1.6 },
  };
  S.TIMES = SKY;
  function skyCanvas(c0) {
    const W = 1024, H = 512, [c, g] = canvas(W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0.top); gr.addColorStop(.62, c0.mid); gr.addColorStop(1, c0.low); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (c0.stars) for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,250,235,${Math.random() * .9})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H * .7, Math.random() * 1.3 + .2, 0, 7); g.fill(); }
    else for (let i = 0; i < 10; i++) { const x = Math.random() * W, y = H * (.12 + Math.random() * .35), s = 60 + Math.random() * 90; g.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (Math.random() - .5) * s, y + (Math.random() - .5) * 10, s * .7, s * .16, 0, 0, 7); g.fill(); } }
    // linha da floresta no horizonte
    g.fillStyle = c0.stars ? '#05060a' : 'rgba(40,44,40,.85)'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) g.lineTo(x, H * .8 - Math.abs(Math.sin(x * .05)) * 22 - Math.random() * 16 - Math.sin(x * .006) * 18); g.lineTo(W, H); g.fill();
    return tex(c);
  }

  /* ---------- a vila ---------- */
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, o || {}));
  function add(parent, mesh, x, y, z, ol) { mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; if (ol !== false) outline(mesh, ol || .03); parent.add(mesh); return mesh; }
  const MAT = {};
  S.windows = [];
  function house(sc, x, z, ry, w, d, h, salt) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(x, z) + (ry % 1) * .25;
    const walls = new T.Mesh(new T.BoxGeometry(w, h, d), MAT.wall); walls.position.y = h / 2; walls.castShadow = walls.receiveShadow = true; outline(walls, .05); g.add(walls);
    // telhado de duas águas (saltbox: um lado desce mais)
    const rh = h * .85, back = salt ? 1.7 : 1;
    const sh = new T.Shape(); sh.moveTo(-d / 2 - .4, 0); sh.lineTo(0, rh); sh.lineTo(d / 2 * back + .4, -(salt ? h * .45 : 0)); sh.lineTo(d / 2 * back + .4, -(salt ? h * .45 : 0) - .25); sh.lineTo(0, rh - .3); sh.lineTo(-d / 2 - .4, -.25); sh.closePath();
    const rg = new T.ExtrudeGeometry(sh, { depth: w + .8, bevelEnabled: false }); rg.translate(0, 0, -(w + .8) / 2); rg.rotateY(Math.PI / 2);
    const roof = new T.Mesh(rg, MAT.roof); roof.position.y = h; roof.castShadow = true; outline(roof, .05); g.add(roof);
    // fechamento dos oitões
    const gab = new T.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(0, rh - .25); gab.lineTo(d / 2, salt ? -h * .3 : 0); gab.lineTo(d / 2, 0); gab.closePath();
    [-1, 1].forEach(sx => { const gm = new T.Mesh(new T.ShapeGeometry(gab), MAT.wall); gm.position.set(sx * w / 2, h, 0); gm.rotation.y = sx * Math.PI / 2; gm.material.side = T.DoubleSide; g.add(gm); });
    if (salt) { const ext = new T.Mesh(new T.BoxGeometry(w, h * .55, d * .7), MAT.wall); ext.position.set(0, h * .275, d / 2 + d * .35); outline(ext, .04); ext.castShadow = true; g.add(ext); }
    // chaminé de tijolo no meio
    const ch = new T.Mesh(new T.BoxGeometry(1.1, rh + 2.2, 1.1), MAT.brick); ch.position.set(0, h + rh / 2 + .6, 0); ch.castShadow = true; outline(ch, .03); g.add(ch); S.chimneys.push(g.localToWorld ? { g, y: h + rh + 1.7 } : null);
    // porta e janelas em losango
    const door = new T.Mesh(new T.BoxGeometry(1.1, 2.1, .12), MAT.door); door.position.set(w * .12, 1.05, -d / 2 - .04); outline(door, .02); g.add(door);
    [[-w * .3, h * .38], [w * .32, h * .38], [-w * .3, h * .78], [w * .05, h * .78], [w * .34, h * .78]].forEach(([wx, wy], k) => {
      if (k === 1 && w < 6) return;
      const win = new T.Mesh(new T.PlaneGeometry(.9, 1.1), MAT.winOff); win.position.set(wx, wy, -d / 2 - .03); win.rotation.y = Math.PI; g.add(win); S.windows.push(win);
      const fr = new T.Mesh(new T.BoxGeometry(1.15, 1.35, .06), MAT.trim); fr.position.set(wx, wy, -d / 2 + .04); g.add(fr);
    });
    // tábuas encostadas e abóboras na porta
    if (Math.random() < .7) { const pk = pumpkin(.32 + Math.random() * .12); pk.position.set(w * .12 + .9, 0, -d / 2 - .6); g.add(pk); }
    if (Math.random() < .6) { const cs = cornStalks(); cs.position.set(w * .12 - 1, 0, -d / 2 - .3); g.add(cs); }
    g.userData.roof = [w, h + rh, d, h, salt]; sc.add(g); return g;
  }
  function pumpkin(r) {
    const geo = new T.SphereGeometry(r, 16, 12), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .09 * Math.cos(a * 8); p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, p.getY(i) * .78); }
    geo.computeVertexNormals(); const m = new T.Mesh(geo, MAT.pumpkin); m.position.y = r * .78; m.castShadow = true; outline(m, .015);
    const g = new T.Group(); g.add(m); const st = new T.Mesh(new T.CylinderGeometry(r * .08, r * .12, r * .4, 6), std('#4a5a22')); st.position.y = r * 1.6; g.add(st); return g;
  }
  function cornStalks() {
    const g = new T.Group(), l = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; l.push([new T.CylinderGeometry(.03, .05, 2.4, 4), new T.Matrix4().compose(new T.Vector3(Math.cos(a) * .15, 1.1, Math.sin(a) * .15), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(a) * .2, 0, Math.cos(a) * .2)), new T.Vector3(1, 1, 1)), '#b89a5a']); }
    const m = new T.Mesh(mergeGeos(l), std('#ffffff', { vertexColors: true })); m.castShadow = true; g.add(m);
    const tie = new T.Mesh(new T.TorusGeometry(.2, .04, 4, 12), std('#6a4a2a')); tie.rotation.x = Math.PI / 2; tie.position.y = .9; g.add(tie); return g;
  }
  // árvore seca, galhos em ramificação (fica linda em silhueta contra a lua)
  function tree(sc, x, z, h, leaves) {
    if (Math.hypot(x, z) < 60) (S.troncos = S.troncos || []).push([x, z, h * .045]);
    const parts = [], lv = [];
    const branch = (p, dir, len, r, depth) => {
      const end = p.clone().addScaledVector(dir, len);
      const geo = new T.CylinderGeometry(r * .7, r, len, 5); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
      parts.push([geo, new T.Matrix4().compose(p.clone().addScaledVector(dir, len / 2), q, new T.Vector3(1, 1, 1)), '#2e2620']);
      if (depth <= 0) { if (leaves && Math.random() < .8) lv.push(end.clone()); return; }
      const n = depth > 2 ? 2 : 3;
      for (let i = 0; i < n; i++) { const nd = dir.clone().add(new T.Vector3(rnd(-.9, .9), rnd(.1, .7), rnd(-.9, .9))).normalize(); branch(end, nd, len * rnd(.62, .78), r * .62, depth - 1); }
    };
    branch(new T.Vector3(x, 0, z), new T.Vector3(rnd(-.08, .08), 1, rnd(-.08, .08)).normalize(), h * .42, h * .045, 4);
    const m = new T.Mesh(mergeGeos(parts), std('#ffffff', { vertexColors: true, roughness: .95 })); m.castShadow = true; sc.add(m);
    if (lv.length) { const lg = []; lv.forEach(v => { for (let k = 0; k < 3; k++) lg.push([new T.IcosahedronGeometry(rnd(.5, .9), 0), M4(v.x + rnd(-.4, .4), v.y + rnd(-.3, .3), v.z + rnd(-.4, .4), 1), ['#9a4a1e', '#c9762a', '#7a3a1a', '#b8862e'][k % 4]]); }); const lm = new T.Mesh(mergeGeos(lg), std('#ffffff', { vertexColors: true, flatShading: true })); lm.castShadow = true; sc.add(lm); }
    return m;
  }
  function fenceRail(sc, x0, z0, x1, z1) { // cerca de galhos cruzados
    (S.cercas = S.cercas || []).push([x0, z0, x1, z1]);
    const l = [], n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4)), ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; l.push([new T.CylinderGeometry(.07, .09, 1.4, 5), M4(x, .7, z, 1), '#4a3a2a']); }
    for (let i = 0; i < n; i++) { const xa = x0 + (x1 - x0) * i / n, za = z0 + (z1 - z0) * i / n; [.45, .95].forEach((y, k) => { const geo = new T.CylinderGeometry(.05, .05, 2.6, 4); geo.rotateZ(Math.PI / 2 + (k ? .12 : -.08)); l.push([geo, M4(xa + (x1 - x0) / n / 2, y, za + (z1 - z0) / n / 2, 1, 1, 1, -ang), '#5a4632']); }); }
    const m = new T.Mesh(mergeGeos(l), std('#ffffff', { vertexColors: true })); m.castShadow = true; sc.add(m);
  }
  // boneco de galhos amarrados (aqueles da floresta…)
  function twigFigure(col) {
    const g = new T.Group(), l = [];
    const stick = (x0, y0, x1, y1, r, z0, z1) => { const A = new T.Vector3(x0, y0, z0 || 0), B = new T.Vector3(x1, y1, z1 || 0), len = A.distanceTo(B), geo = new T.CylinderGeometry(r * .75, r, len, 5); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); l.push([geo, new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new T.Vector3(1, 1, 1)), '#3b2d22']); };
    stick(0, 0, .02, 1.42, .045); stick(0, .78, -.3, 0, .035); stick(0, .78, .3, 0, .035);           // tronco e pernas
    stick(-.64, 1.24, 0, 1.12, .03); stick(0, 1.12, .64, 1.26, .03);                                     // braços
    [[-.64, 1.24, -1], [.64, 1.26, 1]].forEach(([x, y, s]) => { stick(x, y, x + s * .14, y + .16, .012); stick(x, y, x + s * .16, y - .05, .012); stick(x, y, x + s * .08, y - .16, .012); }); // gravetos das mãos
    stick(-.12, 1.42, .14, 1.72, .014, .02, -.02); stick(.12, 1.42, -.12, 1.72, .014, -.02, .02);       // galhos cruzados da cabeça
    const mm = new T.Mesh(mergeGeos(l), std('#ffffff', { vertexColors: true, roughness: 1 })); outline(mm, .01); mm.castShadow = true; g.add(mm);
    const head = new T.Mesh(new T.TorusGeometry(.15, .022, 5, 14), std('#3b2d22', { roughness: 1 })); head.position.y = 1.58; outline(head, .006); g.add(head);
    const twine = std('#b89a68', { roughness: 1 });
    [[0, 1.12], [0, .78], [0, 1.43]].forEach(([x, y]) => { const k = new T.Mesh(new T.TorusGeometry(.05, .018, 4, 8), twine); k.rotation.x = Math.PI / 2; k.position.set(x, y, 0); g.add(k); });
    // fita de pano colorida amarrada no peito (balança com o vento)
    const rib = new T.Group(); rib.position.set(0, 1.02, .05); g.add(rib);
    const rm = new T.MeshStandardMaterial({ color: col || '#8a2a1a', side: T.DoubleSide, roughness: .9, emissive: col || '#8a2a1a', emissiveIntensity: .25 });
    const tie = new T.Mesh(new T.CylinderGeometry(.085, .085, .16, 10, 1, true), rm); tie.position.set(0, .02, -.05); g.add(tie); g.userData.tie = tie;
    [[-.05, .2], [.06, -.25]].forEach(([x, rz]) => { const st = new T.Mesh(new T.PlaneGeometry(.11, .52), rm); st.geometry.translate(0, -.26, 0); st.position.x = x; st.rotation.z = rz; rib.add(st); });
    g.userData.rib = rib;
    return g;
  }
  S.twigFigure = twigFigure;
  // lobo em silhueta (recorte preto que anda)
  function wolfShape() {
    const s = new T.Shape(); const P = [[-1.2, .9], [-.9, 1.1], [-.4, 1.15], [.4, 1.2], [.8, 1.25], [1.05, 1.5], [1.1, 1.75], [1.2, 1.55], [1.3, 1.62], [1.32, 1.45], [1.62, 1.32], [1.6, 1.22], [1.3, 1.18], [1.1, 1.0], [.95, .8], [.9, 0], [.78, 0], [.75, .7], [.3, .72], [.2, 0], [.08, 0], [.05, .72], [-.6, .72], [-.8, 0], [-.92, 0], [-.95, .75], [-1.1, .82], [-1.6, .7], [-1.75, .55], [-1.5, .78], [-1.2, .9]];
    s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(p => s.lineTo(p[0], p[1]));
    return new T.ShapeGeometry(s);
  }
  S.wolves = CREATURES.list;

  function buildVillage(sc) {
    MAT.wall = std('#ffffff', { map: tex(boardsTex('#3e3228', '#120c08', 512, 512, 12, false, 7), [2, 1]), roughness: .95 });
    MAT.roof = std('#ffffff', { map: tex(shinglesTex(), [3, 3]), roughness: .95 });
    MAT.brick = std('#ffffff', { map: tex(brickTex(), [1, 3]), roughness: .9 });
    MAT.door = std('#ffffff', { map: tex(boardsTex('#2e241c', '#0a0604', 128, 256, 4, true, 11)), roughness: .9 });
    MAT.trim = std('#241a12'); MAT.pumpkin = std('#9a3c12', { roughness: .8 });
    MAT.winOff = new T.MeshStandardMaterial({ map: tex(lattice(false)), roughness: .3, metalness: .2 });
    MAT.winOn = new T.MeshStandardMaterial({ map: tex(lattice(true)), emissive: '#ffb050', emissiveIntensity: 1.1, emissiveMap: tex(lattice(true)) });
    S.chimneys = []; S.houses = [];
    // chão: grama seca com folhas e a estrada de terra
    const ground = new T.Mesh(new T.PlaneGeometry(400, 400), std('#ffffff', { map: tex(groundTex(), [40, 40]), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
    const dirt = tex(dirtTex(), [1, 10]);
    const road = new T.Mesh(new T.PlaneGeometry(7, 160), std('#ffffff', { map: dirt, roughness: 1 })); road.rotation.x = -Math.PI / 2; road.rotation.z = Math.PI / 2; road.position.set(0, .02, 20); road.receiveShadow = true; sc.add(road);
    const road2 = new T.Mesh(new T.PlaneGeometry(5, 60), std('#ffffff', { map: tex(dirtTex(), [1, 6]), roughness: 1 })); road2.rotation.x = -Math.PI / 2; road2.position.set(-30, .021, -10); road2.receiveShadow = true; sc.add(road2);
    const green = new T.Mesh(new T.CircleGeometry(15, 48), std('#ffffff', { map: tex(dirtTex(), [4, 4]), roughness: 1, transparent: true, opacity: .85 })); green.rotation.x = -Math.PI / 2; green.position.set(0, .015, 0); green.receiveShadow = true; sc.add(green);
    // casas ao redor da praça e ao longo da estrada
    [[-22, -14, .5, 8, 6, 5.5, 1], [-6, -26, .05, 9, 6.5, 6, 0], [14, -24, -.35, 7, 6, 5, 1], [27, -8, -1.2, 8, 6, 5.5, 0], [-28, 4, 1.3, 7, 5.5, 5, 1],
     [-14, 30, Math.PI + .2, 8, 6, 5.5, 1], [10, 32, Math.PI - .15, 9, 6.5, 6, 0], [30, 28, Math.PI - .5, 7, 6, 5, 1], [-40, 26, Math.PI + .4, 7, 5.5, 5, 0], [44, 14, -1.9, 8, 6, 5.5, 1], [-46, -8, 1.4, 7, 6, 5, 1]].forEach(a => S.houses.push(house(sc, ...a)));
    // árvores secas e outonais
    [[-34, -26, 16, 0], [-18, -34, 18, 1], [4, -38, 20, 0], [22, -36, 17, 1], [38, -24, 19, 0], [-36, 14, 15, 1], [34, 6, 14, 0], [-10, 44, 18, 1], [22, 46, 20, 0], [-52, -30, 22, 0], [52, -34, 21, 1], [-6, -46, 22, 0], [40, 40, 18, 0], [-46, 44, 17, 1], [-38, 2, 15, 0], [40, -2, 13, 1]].forEach(([x, z, h, l]) => tree(sc, x, z, h, l));
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 70 + rnd(0, 25); tree(sc, Math.cos(a) * r, Math.sin(a) * r, rnd(18, 28), Math.random() < .3); }
    // cercas
    fenceRail(sc, -14, -8, -18, 6); fenceRail(sc, 16, -10, 20, 4); fenceRail(sc, -30, 16, -12, 16); fenceRail(sc, 12, 16, 34, 18); fenceRail(sc, -26, -20, -10, -22);
    // feno, barris, poço, abóboras, espantalho
    const hay = std('#ffffff', { roughness: 1, map: (() => { const [c, g] = canvas(128, 128); g.fillStyle = '#a8873e'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { g.strokeStyle = ['#c9a85a', '#8a6a2e', '#d8bc72', '#6e5426'][i % 4]; g.lineWidth = 1; g.beginPath(); const x = Math.random() * 128, y = Math.random() * 128; g.moveTo(x, y); g.lineTo(x + Math.random() * 30 - 15, y + Math.random() * 6 - 3); g.stroke(); } g.fillStyle = 'rgba(60,40,20,.6)'; g.fillRect(0, 40, 128, 4); g.fillRect(0, 84, 128, 4); return tex(c); })() });
    [[-11, -12], [12, -13], [-8, 13]].forEach(([x, z]) => add(sc, new T.Mesh(new T.BoxGeometry(1.6, .9, .9), hay), x, .45, z, .02).rotation.y = Math.random());
    [[11, 10], [12, 11.2], [-13, 10]].forEach(([x, z]) => { const b = add(sc, new T.Mesh(new T.CylinderGeometry(.5, .5, 1.2, 14), std('#5a3a22')), x, .6, z, .02); });
    const well = new T.Group(); well.position.set(18, 0, 6); add(well, new T.Mesh(new T.CylinderGeometry(1.1, 1.2, 1.1, 18, 1, true), std('#6a6a64', { side: T.DoubleSide })), 0, .55, 0, .02); [-1, 1].forEach(sx => add(well, new T.Mesh(new T.BoxGeometry(.16, 2.4, .16), std('#3a2c20')), sx * 1, 1.6, 0, .02)); const wr = add(well, new T.Mesh(new T.ConeGeometry(1.5, .9, 4), MAT.roof), 0, 3.1, 0, .03); wr.rotation.y = Math.PI / 4; sc.add(well);
    for (let i = 0; i < 18; i++) { const a = rnd(0, 6.3), r = rnd(9, 14); const p = pumpkin(rnd(.25, .45)); p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r + (i % 3 === 0 ? 20 : 0)); p.rotation.y = rnd(0, 6); sc.add(p); }
    // bonecos de galhos pendurados nas árvores da beira da floresta
    [[-36, -24], [22, -34], [-18, -32], [36, -22]].forEach(([x, z], k) => { const f = twigFigure('#6a1a12'); f.scale.setScalar(.7); f.position.set(x + 1.5, 6 + k, z + 1); f.rotation.z = rnd(-.2, .2); sc.add(f); S.hang.push(f); });

    // PALANQUE de madeira com corrimão (onde fica o caldeirão-mestre)
    const pal = new T.Group(); pal.position.set(0, 0, -9); sc.add(pal); S.palanque = pal;
    const pw = std('#ffffff', { map: tex(boardsTex('#5a4632', '#1a120a', 512, 256, 8, false, 21)), roughness: .9 });
    add(pal, new T.Mesh(new T.BoxGeometry(9, .3, 5), pw), 0, 1.65, 0, .03);
    [[-4.2, -2.2], [4.2, -2.2], [-4.2, 2.2], [4.2, 2.2]].forEach(([x, z]) => add(pal, new T.Mesh(new T.BoxGeometry(.35, 1.6, .35), pw), x, .8, z, .02));
    for (let i = 0; i < 4; i++) add(pal, new T.Mesh(new T.BoxGeometry(2.4, .2, .6), pw), 0, .2 + i * .4, 2.9 + (3 - i) * .55, .02);
    [-4.3, 4.3].forEach(x => { add(pal, new T.Mesh(new T.BoxGeometry(.18, 1.3, .18), pw), x, 2.45, -2.3, .02); add(pal, new T.Mesh(new T.BoxGeometry(.18, 1.3, .18), pw), x, 2.45, 2.3, .02); add(pal, new T.Mesh(new T.BoxGeometry(.14, .14, 4.8), pw), x, 3.05, 0, .02); });
    add(pal, new T.Mesh(new T.BoxGeometry(8.8, .14, .14), pw), 0, 3.05, -2.3, .02);
    // caldeirão mestre com bolhas
    const caul = new T.Group(); caul.position.set(-2.4, 1.8, 0); pal.add(caul);
    const iron = std('#151518', { roughness: .6, metalness: .25 });
    const cg = new T.SphereGeometry(.9, 22, 14, 0, Math.PI * 2, Math.PI * .28, Math.PI * .72); const cm = new T.Mesh(cg, iron); cm.material.side = T.DoubleSide; cm.position.y = .75; cm.castShadow = true; outline(cm, .02); caul.add(cm);
    const brew = new T.Mesh(new T.CircleGeometry(.75, 24), new T.MeshStandardMaterial({ color: '#5ad86a', emissive: '#2a9a3a', emissiveIntensity: .8, roughness: .3 })); brew.rotation.x = -Math.PI / 2; brew.position.y = 1.28; caul.add(brew); S.brew = brew;
    [-1, 1].forEach(sx => add(caul, new T.Mesh(new T.CylinderGeometry(.06, .06, .5, 5), iron), sx * .45, .1, 0, false));
    const cl = new T.PointLight('#6aff7a', .0, 6, 2); cl.position.y = 1.8; caul.add(cl); S.brewLight = cl;
    // cavalete com a carta grande do ícone da rodada
    const easel = new T.Group(); easel.position.set(1.8, 1.8, -.6); pal.add(easel); S.easel = easel;
    [-0.9, .9].forEach(x => { const l = add(easel, new T.Mesh(new T.BoxGeometry(.12, 3.6, .12), pw), x, 1.7, .3, .015); l.rotation.x = -.12; });
    add(easel, new T.Mesh(new T.BoxGeometry(2.2, .12, .3), pw), 0, .9, .1, .015);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 716; S.bigCv = cv; S.bigTex = tex(cv);
    const bc = new T.Mesh(new T.PlaneGeometry(2, 2.8), new T.MeshStandardMaterial({ map: S.bigTex, roughness: .8 })); bc.position.set(0, 2.45, .2); bc.rotation.x = -.12; outline(bc, .015); easel.add(bc); S.bigCard = bc;
    // FOGUEIRA no centro da praça
    const fire = new T.Group(); sc.add(fire); S.fireG = fire;
    const logs = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, geo = new T.CylinderGeometry(.14, .18, 2.2, 6); geo.rotateZ(.95); geo.rotateY(a); logs.push([geo, M4(Math.cos(a) * .35, .55, Math.sin(a) * .35, 1), '#3a2a1a']); }
    const lm = new T.Mesh(mergeGeos(logs), std('#ffffff', { vertexColors: true })); lm.castShadow = true; outline(lm, .015); fire.add(lm);
    const stones = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; stones.push([new T.DodecahedronGeometry(.32, 0), M4(Math.cos(a) * 1.5, .15, Math.sin(a) * 1.5, 1), '#5a5a58']); }
    const sm = new T.Mesh(mergeGeos(stones), std('#ffffff', { vertexColors: true, flatShading: true })); outline(sm, .015); fire.add(sm);
    S.flames = [];
    const fg = new T.ConeGeometry(.5, 1.8, 8, 1, true);
    [['#ff6a1a', 1, .9], ['#ffb43a', .7, .7], ['#ffe68a', .4, .45]].forEach(([c, s, op], k) => { for (let i = 0; i < 4; i++) { const f = new T.Mesh(fg, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op * .8, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); f.scale.set(s, s * (1 + i * .1), s); f.position.set(Math.cos(i * 1.6) * .25 * s, .9 + .9 * s, Math.sin(i * 1.6) * .25 * s); fire.add(f); S.flames.push({ f, ph: Math.random() * 6, s, k }); } });
    { const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gg = gc.getContext('2d'), gr = gg.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,120,.9)'); gr.addColorStop(.3, 'rgba(255,130,50,.35)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
      S.glow = new T.Sprite(new T.SpriteMaterial({ map: tex(gc), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); S.glow.scale.set(7, 7, 1); S.glow.position.y = 1.6; fire.add(S.glow); }
    const fl = new T.PointLight('#ff8a3a', 2, 32, 1.6); fl.position.set(0, 2.4, 0); fl.castShadow = true; fl.shadow.mapSize.set(512, 512); fire.add(fl); S.fireLight = fl;
    // faíscas
    const sp = new T.BufferGeometry(), N = 70, pa = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pa[i * 3] = rnd(-.4, .4); pa[i * 3 + 1] = rnd(0, 6); pa[i * 3 + 2] = rnd(-.4, .4); }
    sp.setAttribute('position', new T.BufferAttribute(pa, 3)); S.sparks = new T.Points(sp, new T.PointsMaterial({ color: '#ffb048', size: .09, transparent: true, depthWrite: false })); fire.add(S.sparks);
    // fumaça
    S.smoke = []; for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.SphereGeometry(.6, 8, 6), new T.MeshBasicMaterial({ color: '#888', transparent: true, opacity: .1, depthWrite: false })); m.userData.t = i / 10; fire.add(m); S.smoke.push(m); }
    // céu, lua cheia
    S.sky = new T.Mesh(new T.SphereGeometry(240, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false })); sc.add(S.sky);
    const mc = document.createElement('canvas'); mc.width = mc.height = 256; const mg = mc.getContext('2d'); const gr = mg.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, 'rgba(255,248,220,1)'); gr.addColorStop(.42, 'rgba(255,244,210,1)'); gr.addColorStop(.46, 'rgba(220,220,255,.35)'); gr.addColorStop(1, 'rgba(200,200,255,0)'); mg.fillStyle = gr; mg.fillRect(0, 0, 256, 256);
    mg.fillStyle = 'rgba(160,150,130,.25)'; [[110, 105, 14], [150, 140, 10], [120, 150, 8], [140, 100, 6]].forEach(([x, y, r]) => { mg.beginPath(); mg.arc(x, y, r, 0, 7); mg.fill(); });
    S.moon = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ map: tex(mc), transparent: true, fog: false, depthWrite: false })); S.moon.position.set(-50, 42, -150); S.moon.lookAt(0, 0, 0); sc.add(S.moon);
    // lobos: na beira da floresta e às vezes nos telhados
    CREATURES.addWalker(sc, 'wolf', [[-60, 0, -55], [60, 0, -58]], { scale: 1.3 }); CREATURES.addWalker(sc, 'wolf', [[70, 0, 50], [-70, 0, 55]], { scale: 1.4, seed: 3 });
    CREATURES.addWalker(sc, 'cat', [[12.4, .98, 16.05], [33.6, .98, 17.95]], { scale: .8, seed: 5 }); CREATURES.addWalker(sc, 'cat', [[-26, 0, 9], [-12, 0, 11]], { scale: .9, seed: 7, hide: 14 });
    [0, 2, 4].forEach(k => { const hg = S.houses[k]; hg.updateMatrixWorld(true); const [w, y] = hg.userData.roof; const a = hg.localToWorld(new T.Vector3(-w * .42, y - .05, 0)), b = hg.localToWorld(new T.Vector3(w * .42, y - .05, 0)); const wf = CREATURES.addWalker(sc, 'wolf', [[a.x, a.y, a.z], [b.x, b.y, b.z]], { scale: .75, roof: true, speed: 1, seed: k, hide: 25 }); wf.hideT = 4 + k * 7; });
    // corvos e morcegos
    S.birds = [];
    for (let i = 0; i < 7; i++) CREATURES.addBird(sc, 'crow', { r: rnd(18, 40), y: rnd(16, 30), sp: rnd(.12, .22) * (i % 2 ? 1 : -1), ph: rnd(0, 6), size: rnd(1, 1.3) });
    for (let i = 0; i < 7; i++) CREATURES.addBird(sc, 'bat', { r: rnd(8, 22), y: rnd(7, 14), sp: rnd(.35, .6) * (i % 2 ? 1 : -1), ph: rnd(0, 6), cz: rnd(-14, 4), size: rnd(.7, .95) });
    // vagalumes e névoa baixa
    const ff = new T.BufferGeometry(), FN = 120, fa = new Float32Array(FN * 3); for (let i = 0; i < FN; i++) { fa[i * 3] = rnd(-40, 40); fa[i * 3 + 1] = rnd(.4, 3); fa[i * 3 + 2] = rnd(-40, 40); } ff.setAttribute('position', new T.BufferAttribute(fa, 3));
    S.flies = new T.Points(ff, new T.PointsMaterial({ color: '#d8ff7a', size: .14, transparent: true, opacity: 0, depthWrite: false })); sc.add(S.flies);
    const fogc = document.createElement('canvas'); fogc.width = fogc.height = 128; const fgc = fogc.getContext('2d'); const fgr = fgc.createRadialGradient(64, 64, 4, 64, 64, 64); fgr.addColorStop(0, 'rgba(255,255,255,.5)'); fgr.addColorStop(1, 'rgba(255,255,255,0)'); fgc.fillStyle = fgr; fgc.fillRect(0, 0, 128, 128);
    S.mist = []; const mt = tex(fogc); for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.PlaneGeometry(rnd(14, 26), rnd(3, 5)), new T.MeshBasicMaterial({ map: mt, transparent: true, opacity: .25, depthWrite: false, color: '#c8ccd8' })); const a = rnd(0, 6.3), r = rnd(16, 60); m.position.set(Math.cos(a) * r, rnd(.6, 1.6), Math.sin(a) * r); sc.add(m); S.mist.push(m); }
  }

  /* ---------- jogadores: bonecos de galhos com fita colorida, em roda na fogueira ---------- */
  S.PCOL = ['#c8582a', '#2f6fb0', '#2d8a46', '#c9a040', '#8a3ac0', '#c4362c', '#3a8a8a', '#a0602a', '#5a6ab0', '#b0487a'];
  S.seats = [];
  S.setPlayers = function (list) { // [{name}]
    S.seats.forEach(s => S.scene.remove(s.g)); S.seats = [];
    const n = list.length;
    list.forEach((p, i) => {
      const ring = window.MUNDO ? (n > 12 ? (i % 2 ? 4.2 : 3) : 4) : n > 12 ? (i % 2 ? 9 : 6.2) : 6.2, a = Math.PI / 2 + (i / n) * Math.PI * 2 + (ring > 7 ? Math.PI / n : 0);
      const g = new T.Group(); g.position.set(Math.cos(a) * ring, 0, Math.sin(a) * ring); g.lookAt(0, 0, 0);
      const fig = twigFigure(S.PCOL[i % S.PCOL.length]); fig.scale.setScalar(1.45); g.add(fig);
      // lampião aos pés
      const lamp = new T.Mesh(new T.CylinderGeometry(.09, .11, .26, 8), new T.MeshStandardMaterial({ color: '#2a2018', emissive: '#ffa040', emissiveIntensity: 0, roughness: .4 })); lamp.position.set(.45, .13, .25); outline(lamp, .008); g.add(lamp); const cap = new T.Mesh(new T.ConeGeometry(.12, .12, 8), std('#1a1410', { metalness: .4 })); cap.position.set(.45, .32, .25); g.add(cap);
      // plaquinha com o nome
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, 256, 64); c.strokeStyle = '#2a1a10'; c.lineWidth = 4; c.strokeRect(2, 2, 252, 60); c.fillStyle = S.PCOL[i % S.PCOL.length]; c.fillRect(2, 2, 12, 60); c.fillStyle = '#2a1a10'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(p.name).slice(0, 13), 134, 34);
      const tag = new T.Mesh(new T.PlaneGeometry(1.3, .33), new T.MeshBasicMaterial({ map: tex(cv), transparent: true })); tag.position.y = 2.75; tag.rotation.y = Math.PI; g.add(tag);
      S.scene.add(g); S.seats.push({ g, fig, lamp, tag, a, ring, name: p.name, hop: 0 });
    });
    if (window.MUNDO && MUNDO.senta) MUNDO.senta(S.seats);
  };
  S.hop = (i, h) => { const s = S.seats[i]; if (!s) return; const y0 = 0; anim(.55, t => { s.fig.position.y = y0 + Math.sin(Math.PI * t) * (h || .6); s.fig.rotation.y = t * Math.PI * 2 * (h > .8 ? 1 : 0); }); };
  S.lampOn = (i, on, col) => { const s = S.seats[i]; if (!s) return; s.lamp.material.emissiveIntensity = on ? 2.2 : 0; s.lamp.material.color.set(on ? '#ffe0a0' : '#2a2018'); if (col) s.lamp.material.emissive.set(col); };
  S.seatPos = i => { const s = S.seats[i]; return s ? s.g.position.clone() : new T.Vector3(); };

  /* ---------- hora do dia ---------- */
  const col = c => new T.Color(c);
  S.timeK = 'tarde';
  S.setTime = function (k, dur) {
    const from = S.cur || Object.assign({}, SKY[k]), to = SKY[k]; S.timeK = k;
    const A = { top: col(from.top), mid: col(from.mid), low: col(from.low), fog: col(from.fog), sun: col(from.sun[0]), hemi: col(from.hemi[0]), hg: col(from.hemi[1]) };
    const B = { top: col(to.top), mid: col(to.mid), low: col(to.low), fog: col(to.fog), sun: col(to.sun[0]), hemi: col(to.hemi[0]), hg: col(to.hemi[1]) };
    const v0 = { si: from.sun[1], hi: from.hemi[2], exp: from.exp, fogN: from.fogN, fogF: from.fogF, moon: from.moon, stars: from.stars, win: from.win, fire: from.fire, sp: new T.Vector3(...from.sunPos) };
    const v1 = { si: to.sun[1], hi: to.hemi[2], exp: to.exp, fogN: to.fogN, fogF: to.fogF, moon: to.moon, stars: to.stars, win: to.win, fire: to.fire, sp: new T.Vector3(...to.sunPos) };
    const newSky = skyCanvas(to), oldSky = S.sky.material.map;
    S.sky.material.map = newSky; S.sky.material.needsUpdate = true; oldSky && oldSky.dispose();
    const apply = e => {
      S.scene.fog.color.copy(A.fog).lerp(B.fog, e); S.scene.background = S.scene.fog.color;
      S.sun.color.copy(A.sun).lerp(B.sun, e); S.sun.intensity = lerp(v0.si, v1.si, e); S.sun.position.copy(v0.sp).lerp(v1.sp, e);
      S.hemi.color.copy(A.hemi).lerp(B.hemi, e); S.hemi.groundColor.copy(A.hg).lerp(B.hg, e); S.hemi.intensity = lerp(v0.hi, v1.hi, e);
      S.R.toneMappingExposure = lerp(v0.exp, v1.exp, e); S.scene.fog.near = lerp(v0.fogN, v1.fogN, e); S.scene.fog.far = lerp(v0.fogF, v1.fogF, e);
      S.moon.material.opacity = lerp(v0.moon, v1.moon, e); S.flies.material.opacity = lerp(v0.stars, v1.stars, e) * .9;
      const w = lerp(v0.win, v1.win, e); S.windows.forEach((m, i) => { m.material = w > .5 && i % 3 !== 2 ? MAT.winOn : MAT.winOff; });
      S.fireBase = lerp(v0.fire, v1.fire, e); S.mist.forEach(m => m.material.color.copy(A.fog).lerp(B.fog, e).offsetHSL(0, 0, .1));
    };
    S.cur = Object.assign({}, to);
    if (!dur) { apply(1); return Promise.resolve(); }
    return anim(dur, t => apply(ease(t)));
  };

  /* ---------- câmera livre ---------- */
  const CAM = { tgt: new T.Vector3(0, 2, -2), r: 22, th: 0, ph: 1.2, goal: null, minR: 3, maxR: 70 };
  S.CAM = CAM; S.applyCam = () => applyCam();
  function applyCam() { const c = S.cam, s = Math.sin(CAM.ph); c.position.set(CAM.tgt.x + CAM.r * s * Math.sin(CAM.th), CAM.tgt.y + CAM.r * Math.cos(CAM.ph), CAM.tgt.z + CAM.r * s * Math.cos(CAM.th)); c.lookAt(CAM.tgt); if (S.shake) { c.rotation.z += Math.sin(S.t * 1.3) * .004 * S.shake; c.rotation.x += Math.sin(S.t * 1.7 + 1) * .003 * S.shake; } }
  function cancelGoal() { const g = CAM.goal; CAM.goal = null; if (g && g.res) g.res(); }
  S.cancelCam = cancelGoal;
  S.camTo = function (o, dur) {
    cancelGoal(); const from = { tgt: CAM.tgt.clone(), r: CAM.r, th: CAM.th, ph: CAM.ph };
    let dth = (o.th == null ? from.th : o.th) - from.th; while (dth > Math.PI) dth -= Math.PI * 2; while (dth < -Math.PI) dth += Math.PI * 2;
    CAM.goal = { from, to: { tgt: o.tgt ? o.tgt.clone() : from.tgt, r: o.r == null ? from.r : o.r, th: from.th + dth, ph: o.ph == null ? from.ph : o.ph }, t0: S.t, dur: dur || 1.2 };
    return new Promise(res => CAM.goal.res = res);
  };
  const port = () => S.cam.aspect < .8;
  S.views = {
    praca: () => ({ tgt: new T.Vector3(0, 2.2, -3), r: port() ? 30 : 22, th: 0, ph: 1.18 }),
    fogueira: () => ({ tgt: new T.Vector3(0, window.MUNDO ? .8 : 1.5, 0), r: (port() ? 22 : 16) * (window.MUNDO ? .66 : 1), th: .3, ph: 1.0 }),
    palanque: () => ({ tgt: new T.Vector3(0, 3.6, -9), r: port() ? 13 : 9, th: 0, ph: 1.38 }),
    caldeirao: () => ({ tgt: new T.Vector3(-2.4, 3, -9), r: port() ? 7.5 : 5.5, th: .2, ph: 1.15 }),
    carta: () => ({ tgt: new T.Vector3(1.8, 4.2, -9.6), r: port() ? 7.2 : 5, th: 0, ph: 1.5 }),
    rua: () => ({ tgt: new T.Vector3(0, 3, 18), r: port() ? 30 : 24, th: Math.PI * .85, ph: 1.32 }),
    capa: () => port() ? { tgt: new T.Vector3(0, -1, 6), r: 40, th: .18, ph: 1.04 } : { tgt: new T.Vector3(-4, 1.5, -2), r: 30, th: .5, ph: 1.22 },
  };
  S.seatView = i => { const p = S.seatPos(i); const a = Math.atan2(p.x, p.z), rr = Math.hypot(p.x, p.z); return { tgt: new T.Vector3(p.x, window.MUNDO ? 1.25 : 1.7, p.z), r: (port() ? 8.5 : 6.8) * (window.MUNDO ? .56 : 1), th: a + Math.PI + .45, ph: 1.16 }; };
  function bindControls(el) {
    const pts = new Map(); let lastD = 0, lastMid = null, moved = 0;
    const dist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
    const mid = () => { const a = [...pts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; };
    const pan = (dx, dy) => { const k = CAM.r * .0022, f = new T.Vector3(Math.sin(CAM.th), 0, Math.cos(CAM.th)), r = new T.Vector3(f.z, 0, -f.x); CAM.tgt.addScaledVector(r, -dx * k).addScaledVector(f, -dy * k); CAM.tgt.x = Math.max(-60, Math.min(60, CAM.tgt.x)); CAM.tgt.z = Math.max(-60, Math.min(60, CAM.tgt.z)); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); moved = 0; if (pts.size === 2) { lastD = dist(); lastMid = mid(); } });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return;
      S.userT = S.t; cancelGoal(); S.sway = null;
      if (pts.size === 1) { if (p.b === 2 || e.shiftKey) pan(dx, dy); else { CAM.th -= dx * .005; CAM.ph = Math.max(.3, Math.min(1.52, CAM.ph - dy * .004)); } }
      else if (pts.size === 2) { const d = dist(), m = mid(); CAM.r = Math.max(CAM.minR, Math.min(CAM.maxR, CAM.r * lastD / Math.max(1, d))); pan(m.x - lastMid.x, m.y - lastMid.y); lastD = d; lastMid = m; }
    });
    const up = e => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (p && moved < 8 && pts.size === 0) S.tap && S.tap(e.clientX, e.clientY); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => pts.delete(e.pointerId));
    el.addEventListener('wheel', e => { e.preventDefault(); S.userT = S.t; cancelGoal(); CAM.r = Math.max(CAM.minR, Math.min(CAM.maxR, CAM.r * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  S.zoomBy = f => { S.userT = S.t; cancelGoal(); CAM.r = Math.max(CAM.minR, Math.min(CAM.maxR, CAM.r * f)); };

  /* ---------- animações e efeitos ---------- */
  function anim(d, f) { return new Promise(res => S.anims.push({ t0: S.t, d: Math.max(.001, d * (S.speedMul || 1)), f, res })); }
  S.anim = anim;
  const parts = [];
  S.burst = function (p, cols, n, up) { for (let i = 0; i < (n || 30); i++) { const m = new T.Mesh(new T.PlaneGeometry(.09, .05), new T.MeshBasicMaterial({ color: cols[i % cols.length], side: T.DoubleSide, transparent: true, depthWrite: false })); m.position.copy(p); S.scene.add(m); const a = Math.random() * Math.PI * 2; parts.push({ m, t0: S.t, d: 1.3, v: new T.Vector3(Math.cos(a) * rnd(.5, 2.5), rnd(2, up || 5), Math.sin(a) * rnd(.5, 2.5)) }); } };
  S.flare = function (amt) { S.flareT = S.t; S.flareA = amt || 3; };

  /* ---------- início ---------- */
  S.init = function (el) {
    try {
      const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1;
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; el.appendChild(R.domElement); S.R = R; S.el = R.domElement;
      const sc = new T.Scene(); S.scene = sc; sc.fog = new T.Fog('#c8a47e', 26, 150); sc.background = sc.fog.color;
      S.cam = new T.PerspectiveCamera(45, 1, .1, 600);
      S.hemi = new T.HemisphereLight('#ffe2c0', '#4a3a26', .55); sc.add(S.hemi);
      const sun = new T.DirectionalLight('#ffc88a', 1.15); sun.castShadow = true; const ms = Math.min(innerWidth, innerHeight) < 700 ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms);
      const sh = sun.shadow.camera; sh.left = -45; sh.right = 45; sh.top = 45; sh.bottom = -45; sh.near = 5; sh.far = 200; sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; sun.target.position.set(0, 0, 0); sc.add(sun, sun.target); S.sun = sun;
      S.hang = [];
      buildVillage(sc); S.setTime('tarde', 0);
      bindControls(S.el); S.ok = true; S.resize(); applyCam();
      window.addEventListener('resize', () => S.resize());
      let last = performance.now();
      const loop = now => { const dt = Math.min(.1, (now - last) / 1000); last = now; if (!S.manual) S.step(dt); requestAnimationFrame(loop); };
      requestAnimationFrame(loop); return true;
    } catch (e) { console.error(e); return false; }
  };
  S.resize = function () { if (!S.R) return; const w = S.el.parentElement.clientWidth || innerWidth, h = S.el.parentElement.clientHeight || innerHeight; S.R.setSize(w, h, false); S.el.style.width = w + 'px'; S.el.style.height = h + 'px'; S.cam.aspect = w / h; S.cam.fov = w / h < .8 ? 58 : 45; S.cam.updateProjectionMatrix(); };
  const tmpV = new T.Vector3();
  S.step = function (dt) {
    S.t += dt;
    for (let i = S.anims.length - 1; i >= 0; i--) { const a = S.anims[i], k = Math.min(1, (S.t - a.t0) / a.d); a.f(k); if (k >= 1) { S.anims.splice(i, 1); a.res(); } }
    if (CAM.goal) { const g = CAM.goal, k = Math.min(1, (S.t - g.t0) / (g.dur * (S.speedMul || 1))), e = ease(k); CAM.tgt.lerpVectors(g.from.tgt, g.to.tgt, e); CAM.r = lerp(g.from.r, g.to.r, e); CAM.th = lerp(g.from.th, g.to.th, e); CAM.ph = lerp(g.from.ph, g.to.ph, e); if (k >= 1) { const r = g.res; CAM.goal = null; r && r(); } }
    else if (S.sway) CAM.th += S.sway.a * dt;
    if (S.livre) S.livre(dt); else applyCam();
    // fogo
    const fb = (S.fireBase || 1) * (S.flareT != null && S.t - S.flareT < 1.2 ? 1 + (S.flareA || 2) * (1 - (S.t - S.flareT) / 1.2) : 1);
    S.flames.forEach(({ f, ph, s }) => { const k = 1 + Math.sin(S.t * 9 + ph) * .12 + Math.sin(S.t * 17 + ph * 2) * .08; f.scale.set(s * (1 - (k - 1) * .5), s * k * Math.min(2.4, .7 + fb * .35), s * (1 - (k - 1) * .5)); f.rotation.y = S.t * .8 + ph; });
    S.glow.material.opacity = Math.min(1, .35 + fb * .3) + Math.sin(S.t * 13) * .05; S.fireLight.intensity = 1.2 * fb + Math.sin(S.t * 11) * .25 + Math.sin(S.t * 23) * .15;
    const sa = S.sparks.geometry.attributes.position; for (let i = 0; i < sa.count; i++) { let y = sa.getY(i) + dt * (1.5 + (i % 5) * .4) * Math.min(2, fb); if (y > 7) { y = .6; sa.setX(i, rnd(-.4, .4)); sa.setZ(i, rnd(-.4, .4)); } sa.setY(i, y); sa.setX(i, sa.getX(i) + Math.sin(S.t * 3 + i) * dt * .3); } sa.needsUpdate = true;
    S.smoke.forEach(m => { const u = (m.userData.t + S.t * .08) % 1; m.position.set(Math.sin(u * 6 + m.userData.t * 9) * .6 + u * 2, 2.5 + u * 9, u * 1.5); m.scale.setScalar(.6 + u * 3); m.material.opacity = .14 * (1 - u) * (S.timeK === 'noite' ? .5 : 1); });
    // caldeirão
    if (S.brew) { S.brew.material.emissiveIntensity = .6 + Math.sin(S.t * 5) * .2 + (S.boil || 0) * .8; S.brewLight.intensity = (S.boil || 0) * 1.6 + (S.timeK === 'noite' ? .5 : 0); }
    // lobos andando
    CREATURES.update(dt, S.t, S.cam, S.timeK === 'noite', w => S.onHowl && S.onHowl(w));
    // pássaros
    CREATURES.updateBirds(dt, S.t, S.timeK === 'noite');
    if (S.flies.material.opacity > 0) { const fa = S.flies.geometry.attributes.position; for (let i = 0; i < fa.count; i++) { fa.setY(i, fa.getY(i) + Math.sin(S.t * 2 + i) * dt * .3); } fa.needsUpdate = true; S.flies.material.size = .12 + Math.sin(S.t * 4) * .04; }
    S.mist.forEach((m, i) => { m.lookAt(S.cam.position); m.position.x += Math.sin(S.t * .05 + i) * dt * .3; });
    S.hang.forEach((f, i) => { f.rotation.z = Math.sin(S.t * .8 + i) * .12; f.rotation.y = Math.sin(S.t * .5 + i * 2) * .5; });
    S.seats.forEach((s, i) => { s.tag.lookAt(S.cam.position); s.fig.rotation.z = Math.sin(S.t * 1.1 + i) * .03; const r = s.fig.userData.rib; if (r) { r.rotation.x = .25 + Math.sin(S.t * 2.3 + i) * .25; r.rotation.z = Math.sin(S.t * 1.7 + i * 2) * .15; } });
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i], k = (S.t - q.t0) / q.d; if (k >= 1) { S.scene.remove(q.m); parts.splice(i, 1); continue; } q.v.y -= 6 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 5; q.m.rotation.y += dt * 3; q.m.material.opacity = 1 - k * k; }
    S.onFrame && S.onFrame(dt); if (window.MUNDO && MUNDO.quadro) MUNDO.quadro(dt, S.t);
    S.R.render(S.scene, S.cam);
  };

  /* ---------- cavalete, cartas voando e balões ---------- */
  S.easel_set = function (draw) { const g = S.bigCv.getContext('2d'); g.clearRect(0, 0, S.bigCv.width, S.bigCv.height); draw(S.bigCv); S.bigTex.needsUpdate = true; };
  S.easelFlip = async function (draw) { // vira a carta do cavalete e troca o desenho
    const bc = S.bigCard; await anim(.25, t => bc.scale.x = 1 - t); S.easel_set(draw); await anim(.3, t => bc.scale.x = easeOutBack(t));
  };
  let cardGeo = null, backMat = null;
  S.setBack = function (cv) { const t = tex(cv); backMat = new T.MeshStandardMaterial({ map: t, roughness: .8 }); };
  S.dealFly = function (i, delay) { // uma carta sai do palanque e voa até o boneco i
    if (!cardGeo) cardGeo = new T.PlaneGeometry(.5, .7);
    const m = new T.Mesh(cardGeo, backMat || new T.MeshStandardMaterial({ color: '#3a2a20' })); m.material.side = T.DoubleSide; m.castShadow = true;
    const a = new T.Vector3(1.8, 4.2, -9.4), seat = S.seats[i]; if (!seat) return Promise.resolve(); const b = seat.g.position.clone(); b.y = 1.9;
    m.position.copy(a); S.scene.add(m);
    return new Promise(r => setTimeout(r, (delay || 0) * 1000 * (S.speedMul || 1))).then(() => anim(.75, t => {
      const e = easeOut(t); m.position.lerpVectors(a, b, e); m.position.y += Math.sin(Math.PI * t) * 3; m.rotation.set(-Math.PI / 2 * (1 - e) + .3, t * Math.PI * 3, 0); m.scale.setScalar(1 + Math.sin(Math.PI * t) * .4);
    })).then(() => { S.scene.remove(m); S.hop(i, .35); });
  };
  S.toScreen = function (i, dy) { const s = S.seats[i]; if (!s) return null; const p = s.g.position.clone(); p.y = dy || (window.MUNDO ? 2.75 : 3.3); p.project(S.cam); if (p.z > 1) return null; const r = S.el.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; };
  S.highlight = function (i, col) { S.seats.forEach((s, k) => { const on = i === k || (Array.isArray(i) && i.includes(k)); S.lampOn(k, on, col); }); };
  S.boilOn = function (on) { S.boil = on ? 1 : 0; };
  S.cast = function () { S.flare(4); S.boil = 1; setTimeout(() => S.boil = 0, 1500); const p = new T.Vector3(-2.4, 3.4, -9); S.burst(p, ['#7aff8a', '#c8ffb0', '#3a9a4a'], 26, 5); };
  S.SKY = SKY; S._h = { rnd, ease, easeOut, easeOutBack, lerp, canvas, tex };
})();
