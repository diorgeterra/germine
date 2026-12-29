/* =========================================================
   REDI ELOU BLU GRIM — cena 3D: casa de chá do período Edo
   Tatami, shoji, tokonoma e o jardim ao entardecer.
   Peças grossas (como peças de mahjong) com contorno fino.
   ========================================================= */
(function () {
  'use strict';
  const T = THREE;
  const RGs = window.RG;
  const COLS = RGs.COLS, ROWS = RGs.ROWS;
  const PIG = ['#9e4b40', '#b9974f', '#435b84', '#55745a']; // shu, kincha, ai, matsuba (tons de laca)
  const PIG_L = ['#bd6c60', '#d4b46e', '#6079a4', '#749478'];
  const BOARD_BASE = 0.55, BOARD_TOP = 1.45, TILE_W = 0.86, TILE_H = 0.3;
  const S = { ok: false, t: 0, tiles: {}, marks: [], anims: [], parts: [], autoCam: true, userT: -99 };
  window.SC = S;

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
      vertexShader: 'uniform float th;void main(){vec3 p=position+normal*th;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(0.06,0.045,0.04,1.0);}',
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

  /* ---------- texturas das peças (o furo já vem pintado, na cor do dono) ---------- */
  const TX = { back: {}, face: {} };
  const PLANE_W = TILE_W * .9, TS = 256;
  function drawHole(g, o) {
    const [hx, hz] = holePos(o), cx = (.5 + hx / PLANE_W) * TS, cy = (.5 + hz / PLANE_W) * TS, r = TS * .085 / PLANE_W;
    g.fillStyle = '#0d0a08'; g.beginPath(); g.arc(cx, cy, r * 1.42, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r); gr.addColorStop(0, PIG_L[o]); gr.addColorStop(1, PIG[o]);
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r - 1.5, Math.PI * .9, Math.PI * 1.9); g.stroke();
  }
  let BACK_BASE = null;
  function backBase() {
    if (BACK_BASE) return BACK_BASE;
    const W = TS, [c, g] = canvas(W, W);
    const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#2d3150'); gr.addColorStop(1, '#1b1d30'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    g.strokeStyle = 'rgba(214,176,98,.3)'; g.lineWidth = 2; const R = 26;
    for (let row = -1; row < 12; row++) for (let col = -1; col < 12; col++) { const cx = col * R * 2 + (row % 2 ? R : 0), cy = row * R * .9; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx, cy, R - k * 8, Math.PI, 2 * Math.PI); g.stroke(); } }
    g.strokeStyle = 'rgba(232,196,120,.85)'; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, W - 28);
    g.strokeStyle = 'rgba(232,196,120,.45)'; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, W - 48);
    g.fillStyle = 'rgba(232,196,120,.9)'; g.beginPath(); g.arc(W / 2, W / 2, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#23263c'; g.beginPath(); g.arc(W / 2, W / 2, 24, 0, Math.PI * 2); g.fill();
    PIG.forEach((p, i) => { g.fillStyle = p; g.beginPath(); const a = i * Math.PI / 2 + Math.PI / 4; g.arc(W / 2 + Math.cos(a) * 10, W / 2 + Math.sin(a) * 10, 8, 0, Math.PI * 2); g.fill(); });
    noiseFill(g, W, W, 8);
    return BACK_BASE = c;
  }
  function backTexture(o) {
    if (TX.back[o]) return TX.back[o];
    const [c, g] = canvas(TS, TS); g.drawImage(backBase(), 0, 0); if (o != null && o >= 0) drawHole(g, o);
    return TX.back[o] = tex(c);
  }
  function faceTexture(n, o) {
    const key = n + '_' + o; if (TX.face[key]) return TX.face[key];
    const W = TS, [c, g] = canvas(W, W);
    g.fillStyle = '#f2ead6'; g.fillRect(0, 0, W, W); noiseFill(g, W, W, 9);
    g.strokeStyle = '#3a2a20'; g.lineWidth = 3; g.strokeRect(16, 16, W - 32, W - 32);
    const good = RGs.EFF[n].s;
    const L = { 1: [[.5, .44]], 2: [[.5, .27], [.5, .6]], 3: [[.31, .26], [.5, .44], [.69, .62]], 4: [[.33, .28], [.67, .28], [.33, .6], [.67, .6]], 5: [[.31, .26], [.69, .26], [.5, .44], [.31, .62], [.69, .62]], 6: [[.33, .23], [.67, .23], [.33, .44], [.67, .44], [.33, .65], [.67, .65]] }[n];
    L.forEach(([x, y], k) => {
      const cx = x * W, cy = y * W, r = n === 1 ? 44 : 21, col = n === 1 ? '#a5453a' : (k % 2 ? '#3b5585' : (n % 2 ? '#a5453a' : '#4d7655'));
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f2ead6'; g.beginPath(); g.arc(cx, cy, r * .55, 0, Math.PI * 2); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r * .28, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2a1d16'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    });
    g.fillStyle = good ? '#4d7655' : '#a5453a'; g.fillRect(58, 188, 140, 38);
    g.fillStyle = '#f7efdc'; g.font = '800 25px "Shippori Mincho B1", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(RGs.EFF[n].t, 128, 208);
    drawHole(g, o);
    return TX.face[key] = tex(c);
  }
  function roundedAlpha() {
    if (TX.ra) return TX.ra; const W = 128, [c, g] = canvas(W, W); g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#fff'; g.beginPath(); const r = 16; g.moveTo(r, 4); g.arcTo(W - 4, 4, W - 4, W - 4, r); g.arcTo(W - 4, W - 4, 4, W - 4, r); g.arcTo(4, W - 4, 4, 4, r); g.arcTo(4, 4, W - 4, 4, r); g.fill();
    return TX.ra = new T.CanvasTexture(c);
  }

  /* ---------- peça: corpo de duas camadas (marfim embaixo, laca em cima), contorno e duas faces ---------- */
  let TILE_GEO = null, MAT = null;
  function tileBodyGeo() {
    const g = new T.ExtrudeGeometry(roundRect(TILE_W, TILE_W, .12), { depth: TILE_H - .07, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 2, curveSegments: 5, steps: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, -TILE_H / 2 + .035, 0); g.computeVertexNormals();
    const p = g.attributes.position, col = new Float32Array(p.count * 3), iv = new T.Color('#e9dfc8'), lc = new T.Color('#262a42');
    iv.convertSRGBToLinear(); lc.convertSRGBToLinear();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), c = y > TILE_H * .06 ? lc : iv; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    return g;
  }
  function tileMats() {
    if (MAT) return MAT;
    TILE_GEO = { body: tileBodyGeo(), plane: new T.PlaneGeometry(PLANE_W, PLANE_W) };
    MAT = { body: new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: 0 }), backs: {}, faces: {} };
    return MAT;
  }
  /* atlas: 8 colunas x 4 linhas de 256 px — verso (sem furo + 4 donos) e faces (6 números x 4 donos) */
  const AT = { cols: 8, rows: 4 };
  function atlasIndex(kind, n, o) { return kind === 'back' ? (o < 0 ? 0 : 1 + o) : 5 + (n - 1) * 4 + o; }
  function buildAtlas() {
    if (AT.tex) return AT.tex;
    const [c, g] = canvas(TS * AT.cols, TS * AT.rows);
    const put = (k, src) => { const x = (k % AT.cols) * TS, y = Math.floor(k / AT.cols) * TS; g.save(); g.beginPath(); const r = 30, m = 6; g.moveTo(x + r + m, y + m); g.arcTo(x + TS - m, y + m, x + TS - m, y + TS - m, r); g.arcTo(x + TS - m, y + TS - m, x + m, y + TS - m, r); g.arcTo(x + m, y + TS - m, x + m, y + m, r); g.arcTo(x + m, y + m, x + TS - m, y + m, r); g.clip(); g.drawImage(src, x, y); g.restore(); };
    put(0, backTexture(-1).image); for (let o = 0; o < 4; o++) put(1 + o, backTexture(o).image);
    for (let n = 1; n <= 6; n++) for (let o = 0; o < 4; o++) put(atlasIndex('face', n, o), faceTexture(n, o).image);
    AT.tex = tex(c); AT.tex.flipY = true; return AT.tex;
  }
  function atlasMat() {
    const m = new T.MeshStandardMaterial({ map: buildAtlas(), roughness: .48, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute vec2 uvOff;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vUv = vUv * vec2(' + (1 / AT.cols).toFixed(6) + ',' + (1 / AT.rows).toFixed(6) + ') + uvOff;');
    };
    return m;
  }
  const backMat = o => { tileMats(); return MAT.backs[o] || (MAT.backs[o] = new T.MeshStandardMaterial({ map: backTexture(o), alphaMap: roundedAlpha(), transparent: true, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); };

  /* peças do tabuleiro desenhadas em lote: cada peça é um objeto "virtual" e o lote copia as posições a cada quadro */
  const POOL = { n: 84 };
  function buildPool() {
    tileMats(); const N = POOL.n;
    POOL.body = new T.InstancedMesh(TILE_GEO.body, MAT.body, N); POOL.body.castShadow = true; POOL.body.receiveShadow = true;
    POOL.out = new T.InstancedMesh(TILE_GEO.body, outlineMat(.018), N);
    const plane = TILE_GEO.plane.clone(); plane.setAttribute('uvOff', new T.InstancedBufferAttribute(new Float32Array(N * 2), 2));
    const plane2 = TILE_GEO.plane.clone(); plane2.setAttribute('uvOff', new T.InstancedBufferAttribute(new Float32Array(N * 2), 2));
    POOL.top = new T.InstancedMesh(plane, atlasMat(), N); POOL.bot = new T.InstancedMesh(plane2, atlasMat(), N);
    [POOL.body, POOL.out, POOL.top, POOL.bot].forEach(m => { m.frustumCulled = false; m.count = 0; S.root.add(m); });
    POOL.live = new Set();
    POOL.mt = new T.Matrix4().compose(new T.Vector3(0, TILE_H / 2 + .003, 0), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), new T.Vector3(1, 1, 1));
    POOL.mb = new T.Matrix4().compose(new T.Vector3(0, -TILE_H / 2 - .003, 0), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2), new T.Vector3(1, 1, 1));
    POOL.m = new T.Matrix4(); POOL.zero = new T.Matrix4().makeScale(0, 0, 0);
  }
  function poolUpdate() {
    let k = 0; const M = POOL.m, uT = POOL.top.geometry.attributes.uvOff, uB = POOL.bot.geometry.attributes.uvOff;
    for (const t of POOL.live) {
      if (k >= POOL.n) break; t.updateMatrix(); const u = t.userData;
      POOL.body.setMatrixAt(k, t.matrix); POOL.out.setMatrixAt(k, t.matrix);
      M.multiplyMatrices(t.matrix, POOL.mt); POOL.top.setMatrixAt(k, M);
      const bi = atlasIndex('back', 0, u.o); uT.setXY(k, (bi % AT.cols) / AT.cols, 1 - (Math.floor(bi / AT.cols) + 1) / AT.rows);
      if (u.r && u.n) { M.multiplyMatrices(t.matrix, POOL.mb); POOL.bot.setMatrixAt(k, M); const fi = atlasIndex('face', u.n, u.o); uB.setXY(k, (fi % AT.cols) / AT.cols, 1 - (Math.floor(fi / AT.cols) + 1) / AT.rows); }
      else POOL.bot.setMatrixAt(k, POOL.zero);
      k++;
    }
    [POOL.body, POOL.out, POOL.top, POOL.bot].forEach(m => { m.count = k; m.instanceMatrix.needsUpdate = true; });
    uT.needsUpdate = true; uB.needsUpdate = true;
  }
  function addTile(t) { POOL.live.add(t); }
  function dropTile(t) { POOL.live.delete(t); }

  function holePos(o) { const q = RGs.QUAD[o]; return [(q[0] ? 1 : -1) * .245, (q[1] ? 1 : -1) * .245]; }
  function makeTile(o) { const g = new T.Object3D(); g.userData = { o, r: false, n: 0 }; return g; }
  function setOwner(tile, o) { tile.userData.o = o; }
  function setFace(tile, n) { tile.userData.n = n; }
  const cellPos = i => { const [x, y] = RGs.xy(i); return new T.Vector3(x - (COLS - 1) / 2, BOARD_TOP + TILE_H / 2, y - (ROWS - 1) / 2); };

  /* ---------- tabuleiro ---------- */
  function boardTexture() {
    const C = 128, W = C * COLS, H = C * ROWS, [c, g] = canvas(W, H);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      for (let col = 0; col < 4; col++) {
        const [qx, qy] = RGs.QUAD[col], X = x * C + qx * C / 2, Y = y * C + qy * C / 2;
        const gr = g.createLinearGradient(X, Y, X + C / 2, Y + C / 2); gr.addColorStop(0, PIG_L[col]); gr.addColorStop(.25, PIG[col]); gr.addColorStop(1, PIG[col]);
        g.fillStyle = gr; g.fillRect(X, Y, C / 2, C / 2);
      }
    }
    // laca: brilho e granulado
    noiseFill(g, W, H, 14);
    g.globalAlpha = .18; g.fillStyle = '#000';
    for (let i = 0; i < 2600; i++) { g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1); }
    g.globalAlpha = 1;
    // linhas de tinta
    g.strokeStyle = '#120c09';
    for (let x = 0; x <= COLS; x++) { g.lineWidth = 5; g.beginPath(); g.moveTo(x * C, 0); g.lineTo(x * C, H); g.stroke(); }
    for (let y = 0; y <= ROWS; y++) { g.lineWidth = 5; g.beginPath(); g.moveTo(0, y * C); g.lineTo(W, y * C); g.stroke(); }
    g.strokeStyle = 'rgba(30,20,12,.55)'; g.lineWidth = 1.4; g.globalAlpha = .8;
    for (let x = 0; x < COLS; x++) { g.beginPath(); g.moveTo(x * C + C / 2, 0); g.lineTo(x * C + C / 2, H); g.stroke(); }
    for (let y = 0; y < ROWS; y++) { g.beginPath(); g.moveTo(0, y * C + C / 2); g.lineTo(W, y * C + C / 2); g.stroke(); }
    g.globalAlpha = 1;
    // cantos de saída: anel dourado na cor do jogador
    RGs.CORNER.forEach(([x, y], col) => {
      const [qx, qy] = RGs.QUAD[col], cx = x * C + qx * C / 2 + C / 4, cy = y * C + qy * C / 2 + C / 4;
      g.strokeStyle = '#f0d590'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#f0d590'; g.font = '800 26px "Shippori Mincho B1", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('始', cx, cy + 1);
    });
    const t = tex(c); return t;
  }
  function buildBoard(root) {
    const bw = COLS + 1.1, bd = ROWS + 1.1, bh = BOARD_TOP - BOARD_BASE;
    const woodC = woodTex('#7b4a2a', '#3a1f10', 1024, 512, 160, 7);
    const wood = new T.MeshStandardMaterial({ map: tex(woodC), roughness: .55 });
    const block = new T.Mesh(slab(bw, bd, bh, .25, .08), wood); block.position.y = BOARD_BASE; block.castShadow = true; block.receiveShadow = true; outline(block, .03); root.add(block);
    // moldura dourada fina
    const trim = new T.Mesh(new T.BoxGeometry(COLS + .26, .02, ROWS + .26), new T.MeshStandardMaterial({ color: '#c9a45a', roughness: .35, metalness: .6 }));
    trim.position.y = BOARD_TOP - .003; root.add(trim);
    const top = new T.Mesh(new T.PlaneGeometry(COLS, ROWS), new T.MeshStandardMaterial({ map: boardTexture(), roughness: .62, metalness: 0 }));
    top.rotation.x = -Math.PI / 2; top.position.y = BOARD_TOP + .01; top.receiveShadow = true; root.add(top);
    S.boardTop = top;
    // pés do bloco (como um goban)
    const footG = new T.CylinderGeometry(.42, .32, .55, 16);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const f = new T.Mesh(footG, wood); f.position.set(sx * (bw / 2 - 1), BOARD_BASE / 2, sz * (bd / 2 - 1)); f.scale.y = BOARD_BASE / .55; f.castShadow = true; outline(f, .03); root.add(f); });
  }

  /* ---------- sala ---------- */
  function tatamiTex() {
    const W = 512, H = 1024, [c, g] = canvas(W, H);
    g.fillStyle = '#b9a86a'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(${90 + Math.random() * 40},${80 + Math.random() * 30},${30 + Math.random() * 20},${.18 + Math.random() * .15})`; g.fillRect(0, y, W, 1.4); }
    for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(60,50,20,.12)'; g.fillRect(x, 0, 2, H); }
    noiseFill(g, W, H, 12);
    // borda de pano (heri)
    g.fillStyle = '#1f2a24'; g.fillRect(0, 0, 26, H); g.fillRect(W - 26, 0, 26, H);
    g.fillStyle = 'rgba(200,180,120,.25)'; for (let y = 0; y < H; y += 18) { g.fillRect(8, y, 10, 3); g.fillRect(W - 18, y, 10, 3); }
    return tex(c);
  }
  function shojiTex(lit) {
    const W = 256, H = 512, [c, g] = canvas(W, H);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, lit ? '#fff4dc' : '#efe6d4'); gr.addColorStop(1, lit ? '#f4ddb0' : '#e2d6c0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    noiseFill(g, W, H, 6);
    g.fillStyle = '#4a3020';
    for (let x = 0; x <= 4; x++) g.fillRect(x * (W - 8) / 4, 0, 8, H);
    for (let y = 0; y <= 8; y++) g.fillRect(0, y * (H - 8) / 8, W, 8);
    g.fillRect(0, H - 60, W, 60); // rodapé de madeira
    return tex(c);
  }
  function plasterTex() { const W = 512, [c, g] = canvas(W, W); g.fillStyle = '#b98f5e'; g.fillRect(0, 0, W, W); noiseFill(g, W, W, 26, 1.2); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,50,20,${Math.random() * .12})`; g.fillRect(Math.random() * W, Math.random() * W, 2, 2); } return tex(c, [3, 2]); }
  function scrollTex() {
    const W = 256, H = 640, [c, g] = canvas(W, H);
    g.fillStyle = '#e9dfc6'; g.fillRect(0, 0, W, H); noiseFill(g, W, H, 8);
    // montanhas a nanquim
    g.fillStyle = 'rgba(40,36,34,.75)'; g.beginPath(); g.moveTo(20, 420); g.quadraticCurveTo(70, 250, 110, 330); g.quadraticCurveTo(150, 200, 236, 420); g.fill();
    g.fillStyle = 'rgba(40,36,34,.35)'; g.beginPath(); g.moveTo(0, 470); g.quadraticCurveTo(90, 360, 160, 430); g.quadraticCurveTo(210, 380, 256, 470); g.fill();
    // ensō vermelho (sol)
    g.strokeStyle = 'rgba(181,56,45,.85)'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.arc(160, 150, 46, .3, Math.PI * 2 - .2); g.stroke();
    g.fillStyle = '#b5382d'; g.fillRect(30, 540, 34, 34);
    g.fillStyle = '#f2e6cc'; g.font = '800 26px "Shippori Mincho B1", serif'; g.textAlign = 'center'; g.fillText('和', 47, 566);
    return tex(c);
  }
  function skyTex() {
    const W = 1024, H = 512, [c, g] = canvas(W, H);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6d7fa6'); gr.addColorStop(.45, '#e7a876'); gr.addColorStop(.7, '#f3c98a'); gr.addColorStop(1, '#f6dca6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // sol baixo
    const sg = g.createRadialGradient(W * .62, H * .66, 10, W * .62, H * .66, 200); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(.2, 'rgba(255,220,160,.6)'); sg.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H);
    // montanhas em camadas
    [['rgba(120,110,140,.55)', .62, 60], ['rgba(90,80,110,.7)', .72, 45], ['rgba(60,55,80,.85)', .82, 30]].forEach(([col, base, amp], k) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) g.lineTo(x, H * base - Math.abs(Math.sin(x * .004 + k * 2)) * amp * 1.8 - Math.sin(x * .013 + k) * amp * .4);
      g.lineTo(W, H); g.fill();
    });
    return tex(c);
  }

  function buildRoom(scene) {
    const FLOOR = -9.6, H = 52, X = 46, Z = 34;
    S.FLOOR = FLOOR;
    // tatami (6 tapetes)
    const tm = new T.MeshStandardMaterial({ map: tatamiTex(), roughness: .85 });
    const mats = [[-23, -17, 0], [23, -17, 0], [-23, 17, 0], [23, 17, 0], [0, 0, 1], [0, -17, 2]];
    const tg = new T.PlaneGeometry(46, 34);
    for (const [x, z] of [[-23, -17], [23, -17], [-23, 17], [23, 17]]) { const m = new T.Mesh(tg, tm); m.rotation.x = -Math.PI / 2; m.rotation.z = (x * z > 0) ? Math.PI / 2 : 0; m.scale.set((x * z > 0) ? 34 / 46 : 1, (x * z > 0) ? 46 / 34 : 1, 1); m.position.set(x, FLOOR, z); m.receiveShadow = true; scene.add(m); }
    void mats;
    // madeira escura
    const dark = new T.MeshStandardMaterial({ map: tex(woodTex('#4a2c1a', '#1c0f08', 512, 512, 90, 3)), roughness: .6 });
    const post = new T.BoxGeometry(1.6, H, 1.6);
    const posts = [[-X, -Z], [X, -Z], [-X, Z], [X, Z], [-15, -Z], [15, -Z], [-X, 0], [X, 0]];
    posts.forEach(([x, z]) => { const p = new T.Mesh(post, dark); p.position.set(x, FLOOR + H / 2, z); p.castShadow = true; outline(p, .08); scene.add(p); });
    // vigas (kamoi) e teto
    const beamX = new T.BoxGeometry(X * 2 + 2, 1.4, 1.2), beamZ = new T.BoxGeometry(1.2, 1.4, Z * 2 + 2);
    [[0, -Z], [0, Z]].forEach(([x, z]) => { const b = new T.Mesh(beamX, dark); b.position.set(x, FLOOR + 33, z); outline(b, .08); scene.add(b); });
    [[-X, 0], [X, 0]].forEach(([x, z]) => { const b = new T.Mesh(beamZ, dark); b.position.set(x, FLOOR + 33, z); outline(b, .08); scene.add(b); });
    const ceil = new T.Mesh(new T.PlaneGeometry(X * 2, Z * 2), new T.MeshStandardMaterial({ map: tex(woodTex('#8a6a48', '#4a3220', 1024, 1024, 220, 9), [1, 1]), roughness: .8 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = FLOOR + H; scene.add(ceil);
    // paredes de barro acima das vigas
    const plaster = new T.MeshStandardMaterial({ map: plasterTex(), roughness: .95 });
    const upper = (w, x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, H - 33.7), plaster); m.position.set(x, FLOOR + 33.7 + (H - 33.7) / 2, z); m.rotation.y = ry; scene.add(m); };
    upper(X * 2, 0, -Z + .1, 0); upper(X * 2, 0, Z - .1, Math.PI); upper(Z * 2, -X + .1, 0, Math.PI / 2); upper(Z * 2, X - .1, 0, -Math.PI / 2);

    // parede do fundo: shoji abertos para o jardim (meio) e fechados nas laterais
    const shG = new T.PlaneGeometry(10, 33), shM = new T.MeshStandardMaterial({ map: shojiTex(true), roughness: .9, emissive: '#3a2a12', emissiveIntensity: .35 }); S.shojiMat = shM;
    const shoji = (x, z, ry, lit) => { const m = new T.Mesh(shG, lit ? shM : new T.MeshStandardMaterial({ map: shojiTex(false), roughness: .9 })); m.position.set(x, FLOOR + 16.5, z); m.rotation.y = ry; scene.add(m); return m; };
    // fundo (z=-Z): painéis à esquerda e à direita, vão aberto no centro
    [-40.5, -30.5, -20.5, 20.5, 30.5, 40.5].forEach(x => shoji(x, -Z + .2, 0, true));
    // dois painéis empurrados para os lados (abertos)
    shoji(-10.5, -Z - .4, 0, true); shoji(10.5, -Z - .4, 0, true);
    // lateral direita: shoji fechados iluminados
    [-28.5, -18.5, -8.5, 8.5, 18.5, 28.5].forEach(z => shoji(X - .2, z, -Math.PI / 2, true));
    // frente (atrás da câmera): fusuma pintada
    const fus = new T.MeshStandardMaterial({ map: tex(woodTex('#d9c9a2', '#9a8458', 512, 512, 40, 5)), roughness: .9 });
    for (let x = -40; x <= 40; x += 10) { const m = new T.Mesh(new T.PlaneGeometry(10, 33), fus); m.position.set(x, FLOOR + 16.5, Z - .2); m.rotation.y = Math.PI; scene.add(m); }

    // tokonoma na parede esquerda
    const toko = new T.Group(); toko.position.set(-X + 4, FLOOR, -10);
    const plat = new T.Mesh(new T.BoxGeometry(8, 1.4, 22), new T.MeshStandardMaterial({ map: tex(woodTex('#5a361f', '#24130a', 512, 512, 80, 11)), roughness: .4 })); plat.position.y = .7; plat.castShadow = true; plat.receiveShadow = true; outline(plat, .06); toko.add(plat);
    const back = new T.Mesh(new T.PlaneGeometry(22, 33), plaster); back.position.set(-3.8, 16.5, 0); back.rotation.y = Math.PI / 2; toko.add(back);
    const scr = new T.Mesh(new T.PlaneGeometry(6, 15), new T.MeshStandardMaterial({ map: scrollTex(), roughness: .9 })); scr.position.set(-3.6, 17, 0); scr.rotation.y = Math.PI / 2; toko.add(scr);
    const rodM = new T.MeshStandardMaterial({ color: '#2a1a10', roughness: .5 });
    [24.6, 9.4].forEach(y => { const r = new T.Mesh(new T.CylinderGeometry(.18, .18, 6.8, 8), rodM); r.rotation.x = Math.PI / 2; r.position.set(-3.5, y, 0); toko.add(r); });
    // vaso com galho (ikebana)
    const vase = new T.Mesh(new T.CylinderGeometry(.9, 1.3, 3, 20), new T.MeshStandardMaterial({ color: '#3b4a5a', roughness: .3, metalness: .1 })); vase.position.set(-1, 2.9, 5); outline(vase, .05); toko.add(vase);
    const branch = new T.Mesh(new T.CylinderGeometry(.06, .1, 7, 6), new T.MeshStandardMaterial({ color: '#3a2618' })); branch.position.set(-1, 7.6, 5.8); branch.rotation.z = .3; branch.rotation.x = .35; toko.add(branch);
    const bl = [], sg = new T.SphereGeometry(1, 8, 6);
    for (let i = 0; i < 26; i++) { const k = rnd(.3, 1), r = rnd(.18, .32); bl.push([sg, M4(-1 - Math.sin(.3) * 3.5 * k + rnd(-.4, .4), 4.5 + 6.5 * k + rnd(-.3, .3), 5 + 3 * k * .35 + rnd(-.4, .4), r), i % 3 ? '#f2b8c6' : '#f7d6de']); }
    toko.add(new T.Mesh(mergeGeos(bl), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, emissive: '#3a1a20', emissiveIntensity: .2 })));
    scene.add(toko);
    // parede esquerda fora do tokonoma
    const lw = new T.Mesh(new T.PlaneGeometry(Z * 2 - 22, 33), plaster); lw.position.set(-X + .1, FLOOR + 16.5, 11 + 1); lw.rotation.y = Math.PI / 2; scene.add(lw);

    // lanterna andon no chão
    const andon = new T.Group(); andon.position.set(-34, FLOOR, 22);
    const frameM = new T.MeshStandardMaterial({ color: '#2b1a10', roughness: .6 });
    const paper = new T.Mesh(new T.BoxGeometry(4, 7, 4), new T.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb860', emissiveIntensity: 1.1, roughness: 1 })); paper.position.y = 6.5; andon.add(paper); outline(paper, .06);
    [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => { const l = new T.Mesh(new T.BoxGeometry(.35, 10.5, .35), frameM); l.position.set(x, 5.25, z); andon.add(l); });
    const al = new T.PointLight('#ffb870', 1.2, 70, 1.6); al.position.y = 6.5; andon.add(al); S.andon = al;
    scene.add(andon);

    // mesa baixa (chabudai) de laca
    const tbl = new T.Group();
    const lacq = new T.MeshStandardMaterial({ map: tex(woodTex('#5b2a1c', '#2a1008', 1024, 1024, 120, 4)), roughness: .5, metalness: 0 });
    const top = new T.Mesh(slab(24, 28, 1.3, 1.6, .25), lacq); top.position.y = -1.3; top.castShadow = true; top.receiveShadow = true; outline(top, .05); tbl.add(top);
    const legG = new T.BoxGeometry(1.4, -FLOOR - 1.3, 1.4);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const l = new T.Mesh(legG, lacq); l.position.set(sx * 10, (FLOOR - 1.3) / 2, sz * 12); l.castShadow = true; outline(l, .05); tbl.add(l); });
    scene.add(tbl); S.table = top;
    // almofadas (zabuton) para os 4 jogadores
    const zbM = PIG.map(p => new T.MeshStandardMaterial({ color: p, roughness: .9 }));
    const zbG = slab(7, 7, 1.1, 1.2, .4);
    [[0, 17.5, 0], [-16.5, 0, 1], [0, -17.5, 2], [16.5, 0, 3]].forEach(([x, z, k]) => { const m = new T.Mesh(zbG, zbM[[0, 3, 1, 2][k]]); m.position.set(x, FLOOR, z); m.receiveShadow = true; m.castShadow = true; outline(m, .05); scene.add(m); });

    // jogo de chá
    const tea = new T.Group(); tea.position.set(-9.2, 0, -10.4);
    const iron = new T.MeshStandardMaterial({ color: '#2a2a2c', roughness: .55, metalness: .5 });
    const pot = new T.Mesh(new T.SphereGeometry(1.15, 24, 16), iron); pot.scale.y = .85; pot.position.y = .95; pot.castShadow = true; outline(pot, .035); tea.add(pot);
    const lid = new T.Mesh(new T.CylinderGeometry(.5, .55, .2, 16), iron); lid.position.y = 1.9; tea.add(lid);
    const spout = new T.Mesh(new T.CylinderGeometry(.12, .22, 1.1, 10), iron); spout.position.set(1.15, 1.15, 0); spout.rotation.z = -1; tea.add(spout);
    const handle = new T.Mesh(new T.TorusGeometry(.95, .07, 8, 24, Math.PI), iron); handle.position.y = 1.9; tea.add(handle);
    const cupM = new T.MeshStandardMaterial({ color: '#cfc3a8', roughness: .4 });
    [[1.9, .6], [-.2, 1.9]].forEach(([x, z]) => { const cp = new T.Mesh(new T.CylinderGeometry(.5, .38, .7, 20, 1, true), cupM); cp.material.side = T.DoubleSide; cp.position.set(x, .35, z); cp.castShadow = true; outline(cp, .03); tea.add(cp);
      const tc = new T.Mesh(new T.CircleGeometry(.46, 20), new T.MeshStandardMaterial({ color: '#7a8a3a', roughness: .2 })); tc.rotation.x = -Math.PI / 2; tc.position.set(x, .5, z); tea.add(tc); S.cups = (S.cups || []).concat([[x - 9.2, .6, z - 10.4]]); });
    scene.add(tea);

    buildGarden(scene, FLOOR, Z);
  }

  function buildGarden(scene, FLOOR, Z) {
    // engawa (varanda)
    const deck = new T.Mesh(new T.BoxGeometry(92, .8, 8), new T.MeshStandardMaterial({ map: tex(woodTex('#8a6440', '#4a3018', 1024, 256, 60, 13), [1, 1]), roughness: .5 }));
    deck.position.set(0, FLOOR - .4, -Z - 4); deck.receiveShadow = true; scene.add(deck);
    const ground = new T.Mesh(new T.PlaneGeometry(400, 260), new T.MeshStandardMaterial({ color: '#4d6a36', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, FLOOR - 4, -Z - 130); ground.receiveShadow = true; scene.add(ground); S.ground = ground;
    // céu e montanhas
    const sky = new T.Mesh(new T.PlaneGeometry(520, 220), new T.MeshBasicMaterial({ map: skyTex(), fog: false }));
    sky.position.set(0, 60, -230); scene.add(sky); S.skyMesh = sky;
    // lago com reflexo
    const [wc, wg] = canvas(256, 256); const wgr = wg.createRadialGradient(128, 128, 10, 128, 128, 128); wgr.addColorStop(0, '#f6c88e'); wgr.addColorStop(.6, '#7b8fae'); wgr.addColorStop(1, '#3d5068'); wg.fillStyle = wgr; wg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { wg.strokeStyle = 'rgba(255,240,210,.25)'; wg.lineWidth = 1.5; wg.beginPath(); const y = Math.random() * 256; wg.moveTo(Math.random() * 256, y); wg.lineTo(Math.random() * 256, y + rnd(-2, 2)); wg.stroke(); }
    const wt = tex(wc, [2, 2]);
    const pond = new T.Mesh(new T.CircleGeometry(14, 48), new T.MeshStandardMaterial({ map: wt, roughness: .08, metalness: .3 }));
    pond.rotation.x = -Math.PI / 2; pond.scale.set(1.5, 1, 1); pond.position.set(14, FLOOR - 3.9, -Z - 36); scene.add(pond); S.water = wt; S.pond = pond;
    // pedras em volta do lago
    const stoneM = new T.MeshStandardMaterial({ color: '#7a7670', roughness: .9 });
    const st = [], dg0 = new T.DodecahedronGeometry(1, 0);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = rnd(1, 2.2); st.push([dg0, M4(14 + Math.cos(a) * 21.5, FLOOR - 3.6, -Z - 36 + Math.sin(a) * 14.5, r, r * .55, r, rnd(0, 3)), i % 2 ? '#7a7670' : '#8a857c']); }
    const stones = new T.Mesh(mergeGeos(st), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true })); outline(stones, .08); scene.add(stones);
    // carpas
    S.koi = [];
    const koiM = [new T.MeshStandardMaterial({ color: '#f07a2a', roughness: .5 }), new T.MeshStandardMaterial({ color: '#f4efe6', roughness: .5 })];
    for (let i = 0; i < 4; i++) { const k = new T.Mesh(new T.SphereGeometry(.9, 12, 8), koiM[i % 2]); k.scale.set(2.2, .4, .8); scene.add(k); S.koi.push({ m: k, r: rnd(5, 11), sp: rnd(.15, .3) * (i % 2 ? 1 : -1), ph: rnd(0, 6), y: FLOOR - 4.15 }); }
    S.pondC = [14, -Z - 36];
    // lanterna de pedra (tōrō)
    const toro = new T.Group(); toro.position.set(-18, FLOOR - 4, -Z - 28);
    [[2.6, 1, 2.6, .5], [1, 6, 1, 3.5], [3.4, .8, 3.4, 6.9], [2.4, 2.4, 2.4, 8.5], [4.4, .9, 4.4, 10.1], [1.2, 1.4, 1.2, 11.2]].forEach(([w, h, d, y]) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), stoneM); b.position.y = y; b.castShadow = true; outline(b, .07); toro.add(b); });
    const fire = new T.Mesh(new T.BoxGeometry(1.6, 1.4, 1.6), new T.MeshBasicMaterial({ color: '#ffd08a' })); fire.position.y = 8.5; toro.add(fire); S.toroFire = fire;
    scene.add(toro);
    // bordo japonês (momiji)
    const maple = new T.Group(); maple.position.set(-30, FLOOR - 4, -Z - 46);
    const bark = new T.MeshStandardMaterial({ color: '#3a2618', roughness: .9 });
    const trunk = new T.Mesh(new T.CylinderGeometry(.9, 1.6, 22, 10), bark); trunk.position.y = 11; trunk.rotation.z = .12; trunk.castShadow = true; outline(trunk, .08); maple.add(trunk);
    const leafCols = ['#c0392b', '#d35400', '#e67e22', '#a93226', '#e8743b'];
    const leafG = new T.IcosahedronGeometry(1, 0), cl = [];
    for (let i = 0; i < 70; i++) { const a = rnd(0, Math.PI * 2), r = rnd(0, 11); cl.push([leafG, M4(Math.cos(a) * r + 2, rnd(18, 28) - r * .25, Math.sin(a) * r * .7, rnd(2, 3.6), undefined, undefined, rnd(0, 3)), leafCols[i % 5]]); }
    const canopy = new T.Mesh(mergeGeos(cl), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true })); maple.add(canopy); S.canopy = canopy;
    scene.add(maple); S.maple = maple;
    // cerca de bambu ao fundo
    const bam = new T.MeshStandardMaterial({ color: '#8a8a4a', roughness: .7 });
    const bams = []; for (let x = -120; x <= 120; x += 1.6) bams.push(x);
    const bi = new T.InstancedMesh(new T.CylinderGeometry(.6, .6, 14, 6), bam, bams.length);
    bams.forEach((x, k) => bi.setMatrixAt(k, M4(x, FLOOR + 3 + rnd(-.6, .6), -Z - 80 - Math.sin(x * .05) * 4, 1)));
    scene.add(bi);
    // folhas caindo
    const NL = 70, li = new T.InstancedMesh(new T.PlaneGeometry(.9, .9), new T.MeshBasicMaterial({ side: T.DoubleSide }), NL);
    S.leaves = []; for (let i = 0; i < NL; i++) { li.setColorAt(i, new T.Color(leafCols[i % 5])); S.leaves.push({ x: rnd(-60, 40), z: rnd(-Z - 70, -Z - 4), y: rnd(FLOOR, 30), s: rnd(.8, 1.6), ph: rnd(0, 6) }); }
    li.instanceColor.needsUpdate = true; li.frustumCulled = false; scene.add(li); S.leafMesh = li; S.leafDummy = new T.Object3D();
    // poeira dourada no feixe de luz
    const dg = new T.BufferGeometry(), dn = 160, dp = new Float32Array(dn * 3);
    for (let i = 0; i < dn; i++) { dp[i * 3] = rnd(-20, 20); dp[i * 3 + 1] = rnd(-8, 25); dp[i * 3 + 2] = rnd(-30, 10); }
    dg.setAttribute('position', new T.BufferAttribute(dp, 3));
    S.dust = new T.Points(dg, new T.PointsMaterial({ color: '#ffe2a8', size: .18, transparent: true, opacity: .55, depthWrite: false }));
    scene.add(S.dust);
  }

  /* ---------- monte de compras ---------- */
  function deckPos(k) { // posição da k-ésima peça (0 = base) da pilha
    const per = 5, stack = Math.floor(k / per), lvl = k % per, col = stack % 8, row = Math.floor(stack / 8);
    return new T.Vector3(7.2 + row * 1.05, TILE_H / 2 + .02 + lvl * (TILE_H + .01), -3.85 + col * 1.1);
  }
  function buildDeck() {
    tileMats(); const n = 80, m = new T.Matrix4(), q = new T.Quaternion(), qx = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), one = new T.Vector3(1, 1, 1);
    S.deckBody = new T.InstancedMesh(TILE_GEO.body, MAT.body, n); S.deckBody.castShadow = true; S.deckBody.receiveShadow = true;
    S.deckOut = new T.InstancedMesh(TILE_GEO.body, outlineMat(.018), n);
    S.deckTopM = new T.InstancedMesh(TILE_GEO.plane, backMat(-1), n);
    for (let k = 0; k < n; k++) {
      const p = deckPos(k); q.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd(-.04, .04));
      m.compose(p, q, one); S.deckBody.setMatrixAt(k, m); S.deckOut.setMatrixAt(k, m);
      m.compose(p.clone().add(new T.Vector3(0, TILE_H / 2 + .003, 0)), q.clone().multiply(qx), one); S.deckTopM.setMatrixAt(k, m);
    }
    [S.deckBody, S.deckOut, S.deckTopM].forEach(x => { x.instanceMatrix.needsUpdate = true; x.frustumCulled = false; S.root.add(x); });
  }
  function syncDeck(n) { n = Math.max(0, Math.min(80, n | 0)); S.deckN = n; S.deckBody.count = n; S.deckOut.count = n; S.deckTopM.count = n; }
  function deckTop() { return deckPos(Math.max(0, S.deckN - 1)); }

  /* lado da mesa de cada cor: vermelho frente-direita, amarelo fundo-esquerda, azul fundo-direita, verde frente-esquerda */
  const SIDE_ANG = [Math.PI * .25, -Math.PI * .75, Math.PI * .75, -Math.PI * .25];
  S.trayPos = c => new T.Vector3(Math.sin(SIDE_ANG[c]) * 8.5, 3.2, Math.cos(SIDE_ANG[c]) * 8.5);
  S.sideTh = c => SIDE_ANG[c];
  /* ---------- dado ---------- */
  function dieTex(n) {
    const W = 128, [c, g] = canvas(W, W); g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, W, W); noiseFill(g, W, W, 6);
    const P = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.28, .24], [.72, .24], [.28, .5], [.72, .5], [.28, .76], [.72, .76]] }[n];
    P.forEach(([x, y]) => { g.fillStyle = n === 1 ? '#b5382d' : '#1a1210'; g.beginPath(); g.arc(x * W, y * W, n === 1 ? 26 : 11, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 6; g.strokeRect(0, 0, W, W);
    return tex(c);
  }
  const DIE_FACE = [3, 4, 1, 6, 2, 5]; // +x -x +y -y +z -z
  const DIE_N = [new T.Vector3(1, 0, 0), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, -1, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 0, -1)];
  function buildDie() {
    const mats = DIE_FACE.map(n => new T.MeshStandardMaterial({ map: dieTex(n), roughness: .35 }));
    const geo = new T.BoxGeometry(.9, .9, .9, 3, 3, 3);
    // arredonda as arestas
    const p = geo.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const m = v.clone().clampScalar(-.33, .33); const d = v.clone().sub(m); if (d.length() > 0) { d.setLength(Math.min(d.length(), .12)); v.copy(m).add(d.multiplyScalar(1.0 / Math.max(1e-6, d.length()) * .12)); } p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    const d = new T.Mesh(geo, mats); d.castShadow = true; outline(d, .025); d.visible = false; S.root.add(d); S.die = d;
  }
  function quatFor(n, yaw) {
    const k = DIE_FACE.indexOf(n), q = new T.Quaternion().setFromUnitVectors(DIE_N[k], new T.Vector3(0, 1, 0));
    return new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(q);
  }

  /* ---------- câmera livre ---------- */
  const CAM = { tgt: new T.Vector3(0, 1, .6), r: 21, th: 0, ph: .92, goal: null, minR: 6, maxR: 75 };
  S.CAM = CAM; S.applyCam = () => applyCam();
  function applyCam() {
    const c = S.cam, s = Math.sin(CAM.ph);
    c.position.set(CAM.tgt.x + CAM.r * s * Math.sin(CAM.th), CAM.tgt.y + CAM.r * Math.cos(CAM.ph), CAM.tgt.z + CAM.r * s * Math.cos(CAM.th));
    c.lookAt(CAM.tgt);
  }
  function cancelGoal() { const g = CAM.goal; CAM.goal = null; if (g && g.res) g.res(); } // nunca deixa uma espera presa
  S.cancelCam = cancelGoal;
  S.camTo = function (o, dur) { // o: {tgt, r, th, ph}
    cancelGoal();
    const from = { tgt: CAM.tgt.clone(), r: CAM.r, th: CAM.th, ph: CAM.ph };
    let dth = (o.th == null ? from.th : o.th) - from.th; while (dth > Math.PI) dth -= Math.PI * 2; while (dth < -Math.PI) dth += Math.PI * 2;
    CAM.goal = { from, to: { tgt: o.tgt ? o.tgt.clone() : from.tgt, r: o.r == null ? from.r : o.r, th: from.th + dth, ph: o.ph == null ? from.ph : o.ph }, t0: S.t, dur: dur || 1.2 };
    return new Promise(res => CAM.goal.res = res);
  };
  S.focus = function (cells, close) {
    if (!S.autoCam || S.t - S.userT < 5 || !cells || !cells.length) return;
    let x = 0, z = 0; cells.forEach(i => { const p = cellPos(i); x += p.x; z += p.z; }); x /= cells.length; z /= cells.length;
    const spread = Math.max(...cells.map(i => cellPos(i).distanceTo(new T.Vector3(x, cellPos(i).y, z))));
    S.camTo({ tgt: new T.Vector3(x * .7, 1, z * .7 + .4), r: Math.max(close ? 10 : 13, Math.min(21, 9 + spread * 2.2)) }, .9);
  };
  S.home = function (d) { return S.camTo({ tgt: new T.Vector3(0, 1, .6), r: 21, th: S.thB || 0, ph: .92 }, d || 1); };
  function bindControls(el) {
    const pts = new Map(); let last = null, lastD = 0, lastMid = null, moved = 0;
    const dist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
    const mid = () => { const a = [...pts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; };
    const pan = (dx, dy) => { const k = CAM.r * .0022, f = new T.Vector3(Math.sin(CAM.th), 0, Math.cos(CAM.th)), r = new T.Vector3(f.z, 0, -f.x); CAM.tgt.addScaledVector(r, -dx * k).addScaledVector(f, -dy * k); CAM.tgt.x = Math.max(-40, Math.min(40, CAM.tgt.x)); CAM.tgt.z = Math.max(-45, Math.min(30, CAM.tgt.z)); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); moved = 0; last = { x: e.clientX, y: e.clientY }; if (pts.size === 2) { lastD = dist(); lastMid = mid(); } });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId); const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 6) return; S.userT = S.t; cancelGoal(); S.userMoved && S.userMoved();
      if (pts.size === 1) {
        if (p.b === 2 || e.shiftKey) pan(dx, dy);
        else { CAM.th -= dx * .006; CAM.ph = Math.max(.18, Math.min(1.42, CAM.ph - dy * .005)); }
      } else if (pts.size === 2) { const d = dist(), m = mid(); CAM.r = Math.max(CAM.minR, Math.min(CAM.maxR, CAM.r * lastD / Math.max(1, d))); pan(m.x - lastMid.x, m.y - lastMid.y); lastD = d; lastMid = m; }
    });
    const up = e => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (p && moved < 8 && pts.size === 0) S.tap && S.tap(e.clientX, e.clientY); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => pts.delete(e.pointerId));
    el.addEventListener('wheel', e => { e.preventDefault(); S.userT = S.t; cancelGoal(); CAM.r = Math.max(CAM.minR, Math.min(CAM.maxR, CAM.r * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  S.zoomBy = f => { S.userT = S.t; cancelGoal(); CAM.r = Math.max(CAM.minR, Math.min(CAM.maxR, CAM.r * f)); };

  /* ---------- seleção ---------- */
  const ray = new T.Raycaster(), v2 = new T.Vector2();
  S.cellAt = function (x, y) {
    const r = S.el.getBoundingClientRect(); v2.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(v2, S.cam);
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -(BOARD_TOP + TILE_H)), p = new T.Vector3();
    if (!ray.ray.intersectPlane(plane, p)) return -1;
    const cx = Math.round(p.x + (COLS - 1) / 2), cy = Math.round(p.z + (ROWS - 1) / 2);
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return -1;
    if (Math.abs(p.x + (COLS - 1) / 2 - cx) > .5 || Math.abs(p.z + (ROWS - 1) / 2 - cy) > .5) return -1;
    return RGs.idx(cx, cy);
  };
  const MARK_G = new T.RingGeometry(.36, .44, 4, 1, Math.PI / 4);
  S.mark = function (opts, kind, col) {
    S.clearMarks();
    const m = new T.MeshBasicMaterial({ color: col || '#ffe9a8', transparent: true, opacity: .9, depthWrite: false });
    opts.forEach(i => {
      const p = cellPos(i), mk = new T.Mesh(MARK_G, m); mk.rotation.x = -Math.PI / 2; mk.rotation.z = Math.PI / 4;
      mk.position.set(p.x, S.cells[i] ? BOARD_TOP + TILE_H + .02 : BOARD_TOP + .03, p.z); mk.userData.i = i; mk.renderOrder = 5; S.root.add(mk); S.marks.push(mk);
    });
    S.glowCells = opts.filter(i => S.cells[i]);
    S.markMat = m;
  };
  S.clearMarks = function () { S.marks.forEach(m => S.root.remove(m)); S.marks = []; (S.glowCells || []).forEach(i => { const t = S.cells[i]; if (t && !t.userData.busy) t.position.y = cellPos(i).y; }); S.glowCells = null; };
  S.pulse = function (i) { const p = cellPos(i); ringFx(p.x, p.z, '#fff3c8', .9); };

  /* ---------- efeitos ---------- */
  const RING_G = new T.RingGeometry(.4, .5, 40);
  function ringFx(x, z, col, s) { const m = new T.Mesh(RING_G, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, BOARD_TOP + .03, z); S.root.add(m); S.parts.push({ m, t0: S.t, d: .9, k: 'ring', s: s || 1.2 }); }
  function burstFx(x, z, col) { for (let i = 0; i < 14; i++) { const m = new T.Mesh(new T.PlaneGeometry(.12, .12), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, transparent: true })); m.position.set(x, BOARD_TOP + .4, z); S.root.add(m); const a = Math.random() * Math.PI * 2; S.parts.push({ m, t0: S.t, d: 1, k: 'p', v: new T.Vector3(Math.cos(a) * rnd(1, 2.4), rnd(2.5, 4.5), Math.sin(a) * rnd(1, 2.4)) }); } }
  S.fx = { ringFx, burstFx };

  /* ---------- animações das peças ---------- */
  function anim(d, f) { return new Promise(res => S.anims.push({ t0: S.t, d: d * (S.speed || 1) * (S.speedMul || 1), f, res })); }
  S.anim = anim;
  async function arcMove(obj, from, to, d, opt) {
    opt = opt || {}; const h = opt.h == null ? 2 + from.distanceTo(to) * .18 : opt.h, ry0 = obj.rotation.y, spin = opt.spin || 0;
    await anim(d, t => {
      const k = ease(t); obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(Math.PI * Math.min(1, k)) * h;
      obj.rotation.y = ry0 + spin * k; if (opt.tilt) obj.rotation.z = Math.sin(Math.PI * k) * opt.tilt;
    });
    obj.rotation.z = 0;
  }
  S.placeTile = async function (i, o, from) {
    const t = makeTile(o), to = cellPos(i), st = from ? from.clone() : deckTop();
    if (!from) syncDeck(Math.max(0, S.deckN - 1));
    t.position.copy(st); addTile(t);
    S.cells[i] = t;
    S.snd && S.snd('lift');
    await arcMove(t, st, to.clone().add(new T.Vector3(0, .06, 0)), .62, { spin: rnd(-1.2, 1.2) + Math.PI * 2 * 0, tilt: .25 });
    t.rotation.y = 0;
    await anim(.16, k => { t.position.y = to.y + .06 * (1 - easeOutBack(k)); });
    t.position.copy(to); S.snd && S.snd('place'); ringFx(to.x, to.z, '#fff6dc', 1.1);
  };
  S.flipTile = async function (i, n) {
    const t = S.cells[i]; if (!t) return; setFace(t, n); const base = cellPos(i);
    S.snd && S.snd('lift');
    await anim(.32, k => { const e = easeOut(k); t.position.y = base.y + e * 1.4; t.rotation.x = e * Math.PI * .5; });
    S.snd && S.snd('flip');
    await anim(.36, k => { const e = ease(k); t.position.y = base.y + 1.4 * (1 - e); t.rotation.x = Math.PI * .5 + e * Math.PI * .5; });
    t.rotation.x = Math.PI; t.position.y = base.y; t.userData.r = true;
    S.snd && S.snd('place'); ringFx(base.x, base.z, RGs.EFF[n].s ? '#9fe0a0' : '#ff9d8a', 1.4);
  };
  S.removeTile = async function (i, toDeck, toward) {
    const t = S.cells[i]; if (!t) return; S.cells[i] = null; const from = t.position.clone();
    burstFx(from.x, from.z, '#f6e7c8'); S.snd && S.snd('lift');
    const to = toDeck ? deckPos(S.deckN) : (toward || new T.Vector3(from.x * 1.4, 4, from.z * 1.4));
    await arcMove(t, from, to, .7, { spin: Math.PI, h: 2.5 });
    if (toDeck) { syncDeck(S.deckN + 1); S.snd && S.snd('stack'); }
    dropTile(t);
  };
  S.convertTile = async function (i, o) {
    const t = S.cells[i]; if (!t) return; const base = cellPos(i);
    S.snd && S.snd('convert');
    await anim(.9, k => { const e = ease(k); t.position.y = base.y + Math.sin(Math.PI * e) * .9; t.rotation.y = e * Math.PI * 2; if (k > .5 && t.userData.o !== o) { setOwner(t, o); ringFx(base.x, base.z, PIG[o], 1.6); burstFx(base.x, base.z, PIG_L[o]); } });
    t.rotation.y = 0; t.position.y = base.y;
  };
  S.rollDie = async function (n, side, dur) {
    const d = S.die; d.visible = true;
    const ang = SIDE_ANG[side == null ? 0 : side];
    const start = new T.Vector3(Math.sin(ang) * 13, 7, Math.cos(ang) * 13), land = new T.Vector3(rnd(6.4, 8.6), .45, rnd(6.6, 9.4));
    const qa = new T.Quaternion().setFromEuler(new T.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))), qb = quatFor(n, rnd(0, Math.PI * 2));
    const axis = new T.Vector3(rnd(-1, 1), rnd(-.3, .3), rnd(-1, 1)).normalize(), spins = rnd(3, 5) * Math.PI * 2;
    S.snd && S.snd('throw');
    const hops = [0, .52, .78, .92, 1];
    await anim(dur || 1.4, t => {
      const e = easeOut(t); d.position.lerpVectors(start, land, e);
      let h = 0; for (let k = 0; k < hops.length - 1; k++) if (t >= hops[k] && t < hops[k + 1]) { const u = (t - hops[k]) / (hops[k + 1] - hops[k]); h = Math.sin(Math.PI * u) * [5, 1.2, .45, .15][k]; }
      d.position.y = land.y + h;
      const rem = 1 - easeOut(Math.min(1, t * 1.05)); d.quaternion.slerpQuaternions(qa, qb, easeOut(t)); d.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis, spins * rem));
      const hit = hops.findIndex((x, k) => k > 0 && Math.abs(t - x) < .012);
      if (hit > 0 && !d.userData['h' + hit]) { d.userData['h' + hit] = 1; S.snd && S.snd('dice', 1 - hit * .22); }
    });
    d.userData = {}; d.quaternion.copy(qb); d.position.copy(land);
  };
  S.hideDie = async function () { const d = S.die; if (!d.visible) return; const p0 = d.position.clone(); await anim(.35, k => { d.position.y = p0.y + k * 2; d.scale.setScalar(1 - k); }); d.visible = false; d.scale.setScalar(1); };

  /* sincroniza as peças com o estado (sem animação), para garantir que a mesa mostre a verdade */
  S.sync = function (cells, deckN) {
    for (let i = 0; i < RGs.N; i++) {
      const z = cells[i], t = S.cells[i];
      if (!z) { if (t) { dropTile(t); S.cells[i] = null; } continue; }
      let tt = t; if (!tt) { tt = makeTile(z.o); tt.position.copy(cellPos(i)); addTile(tt); S.cells[i] = tt; }
      if (tt.userData.o !== z.o) setOwner(tt, z.o);
      if (z.r && z.n) { if (!tt.userData.r || tt.userData.n !== z.n) { setFace(tt, z.n); tt.rotation.x = Math.PI; tt.userData.r = true; } }
      else if (!z.r && tt.userData.r) { tt.rotation.x = 0; tt.userData.r = false; }
      tt.position.copy(cellPos(i)); tt.rotation.y = 0;
    }
    if (deckN != null) syncDeck(deckN);
  };
  S.clearBoard = async function (animate) {
    const ts = Object.entries(S.cells).filter(([, t]) => t);
    if (animate && ts.length) {
      await Promise.all(ts.map(([i, t], k) => new Promise(r => setTimeout(async () => { const from = t.position.clone(); await arcMove(t, from, deckPos(Math.min(79, S.deckN + k)), .55, { h: 2.4, spin: Math.PI }); dropTile(t); r(); }, k * 12))));
    } else ts.forEach(([, t]) => dropTile(t));
    S.cells = {};
  };

  /* ---------- inicialização e laço ---------- */
  S.init = function (el) {
    try {
      const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding;
      R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
      el.appendChild(R.domElement); S.R = R; S.el = R.domElement;
      const sc = new T.Scene(); S.scene = sc; sc.background = new T.Color('#c9a27a'); sc.fog = new T.Fog('#d7b48a', 110, 320);
      S.cam = new T.PerspectiveCamera(40, 1, .2, 700);
      const hemi = new T.HemisphereLight('#ffe6c4', '#5a3a24', .5); sc.add(hemi); S.hemi = hemi;
      const sun = new T.DirectionalLight('#ffd39a', 1.05); sun.position.set(-62, 40, -22); sun.castShadow = true;
      sun.shadow.mapSize.set(Math.min(innerWidth, innerHeight) < 700 ? 1024 : 2048, Math.min(innerWidth, innerHeight) < 700 ? 1024 : 2048); const sh = sun.shadow.camera; sh.left = -22; sh.right = 22; sh.top = 22; sh.bottom = -22; sh.near = 10; sh.far = 140; sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
      sun.target.position.set(0, 0, 0); sc.add(sun, sun.target); S.sun = sun;
      const fill = new T.DirectionalLight('#9fb4ff', .25); fill.position.set(30, 20, 40); sc.add(fill); S.fill = fill;
      buildRoom(sc);
      S.root = new T.Group(); sc.add(S.root);
      const board = new T.Group(); buildBoard(board); S.root.add(board);
      S.cells = {}; buildDeck(); buildPool(); syncDeck(80); buildDie();
      bindControls(S.el);
      S.ok = true; S.resize(); applyCam();
      S.afterInit && S.afterInit(); S.setTheme && S.setTheme('outono');
      window.addEventListener('resize', () => S.resize());
      let last = performance.now();
      const loop = now => { const dt = Math.min(.1, (now - last) / 1000); last = now; S.step(dt); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      return true;
    } catch (e) { console.error(e); return false; }
  };
  S.resize = function () { if (!S.R) return; const w = S.el.parentElement.clientWidth || innerWidth, h = S.el.parentElement.clientHeight || innerHeight; S.R.setSize(w, h, false); S.el.style.width = w + 'px'; S.el.style.height = h + 'px'; S.cam.aspect = w / h; S.cam.fov = w / h < .7 ? 50 : 40; S.cam.updateProjectionMatrix(); };
  S.step = function (dt) {
    S.t += dt;
    // animações
    for (let i = S.anims.length - 1; i >= 0; i--) { const a = S.anims[i], k = Math.min(1, (S.t - a.t0) / a.d); a.f(k); if (k >= 1) { S.anims.splice(i, 1); a.res(); } }
    // câmera
    if (CAM.goal) { const g = CAM.goal, k = Math.min(1, (S.t - g.t0) / (g.dur * (S.speedMul || 1))), e = ease(k); CAM.tgt.lerpVectors(g.from.tgt, g.to.tgt, e); CAM.r = lerp(g.from.r, g.to.r, e); CAM.th = lerp(g.from.th, g.to.th, e); CAM.ph = lerp(g.from.ph, g.to.ph, e); if (k >= 1) { const r = g.res; CAM.goal = null; r && r(); } }
    else if (S.sway) CAM.th += Math.cos(S.t * S.sway.f) * S.sway.a * S.sway.f * dt;
    if (S.livre) S.livre(dt); else applyCam();
    // marcadores pulsando
    if (S.markMat) S.markMat.opacity = .55 + .4 * Math.sin(S.t * 5);
    if (S.glowCells) S.glowCells.forEach(i => { const t = S.cells[i]; if (t && !t.userData.busy) t.position.y = cellPos(i).y + .05 + .05 * Math.sin(S.t * 5); });
    // partículas
    for (let i = S.parts.length - 1; i >= 0; i--) {
      const p = S.parts[i], k = (S.t - p.t0) / p.d;
      if (k >= 1) { S.root.remove(p.m); p.m.material.dispose && p.m.material.dispose(); S.parts.splice(i, 1); continue; }
      if (p.k === 'ring') { p.m.scale.setScalar(1 + k * p.s * 1.6); p.m.material.opacity = .9 * (1 - k); }
      else { p.v.y -= dt * 9; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 6; p.m.rotation.y += dt * 4; p.m.material.opacity = 1 - k; }
    }
    // vida no jardim
    if (S.leaves) { const D = S.leafDummy, P = S.partCfg || { vy: -2.2, sway: 3, spin: 1, size: 1, y0: S.FLOOR - 4, y1: 28 }, n = S.leafMesh.count; for (let i = 0; i < n; i++) { const L = S.leaves[i]; L.y += dt * L.s * P.vy; if (P.vy < 0 && L.y < P.y0) { L.y = P.y1; L.x = rnd(P.x0 || -60, P.x1 || 40); } if (P.vy > 0 && L.y > P.y1) { L.y = P.y0; L.x = rnd(P.x0 || -60, P.x1 || 40); } D.position.set(L.x + Math.sin(S.t * .8 + L.ph) * P.sway, L.y, L.z + Math.cos(S.t * .6 + L.ph) * P.sway * .5); D.rotation.set((S.t * L.s + L.ph) * P.spin, S.t * .7 * P.spin, S.t * .5 * L.s * P.spin); D.scale.setScalar(P.size * (P.tw ? .6 + .4 * Math.sin(S.t * 3 + L.ph * 5) : 1)); D.updateMatrix(); S.leafMesh.setMatrixAt(i, D.matrix); } S.leafMesh.instanceMatrix.needsUpdate = true; }
    S.themeStep && S.themeStep(dt);
    if (S.koi) S.koi.forEach(k => { const a = S.t * k.sp + k.ph; k.m.position.set(S.pondC[0] + Math.cos(a) * k.r * 1.4, k.y, S.pondC[1] + Math.sin(a) * k.r * .8); k.m.rotation.y = -a + (k.sp > 0 ? -Math.PI / 2 : Math.PI / 2); });
    if (S.water) { S.water.offset.x = Math.sin(S.t * .2) * .05; S.water.offset.y = S.t * .01; }
    if (S.maple) S.maple.rotation.z = Math.sin(S.t * .5) * .012;
    if (S.dust) { S.dust.rotation.y = S.t * .02; S.dust.position.y = Math.sin(S.t * .3) * .6; }
    poolUpdate();
    S.onFrame && S.onFrame(dt); if (window.MUNDO && MUNDO.quadro) MUNDO.quadro(dt, S.t);
    S.R.render(S.scene, S.cam);
  };
  S.cellPos = cellPos; S.PIG = PIG; S.PIG_L = PIG_L; S.syncDeck = syncDeck;
  S._h = { outline, mergeGeos, M4, canvas, tex, noiseFill, rnd, anim, ease, easeOut, easeOutBack, lerp, arcMove, ringFx, burstFx, BOARD_TOP, TILE_H, TILE_W };
})();
