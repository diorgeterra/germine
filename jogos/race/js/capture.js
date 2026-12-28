// Fotos do carrinho: tira o fundo (folha ou mesa lisa), recorta e guarda no aparelho (IndexedDB)
// Pista de Mesa — criado por Diorge Terra

export function loadFile(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
}
export const loadURL = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// remove o fundo: cor do fundo estimada pelas bordas, preenchimento a partir das bordas com tolerância,
// limpeza do contorno, maior região conectada, borda suavizada e recorte justo
export function cutout(img, tol = 34, max = 520) {
  const s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const src = document.createElement('canvas'); src.width = w; src.height = h; src.getContext('2d').drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data, N = w * h;
  // cor de fundo: mediana dos pixels da borda
  const edge = []; for (let x = 0; x < w; x += 2) { edge.push(x, x + (h - 1) * w); } for (let y = 0; y < h; y += 2) { edge.push(y * w, y * w + w - 1); }
  const med = k => { const a = edge.map(i => p[i * 4 + k]).sort((a, b) => a - b); return a[a.length >> 1]; };
  const bg = [med(0), med(1), med(2)];
  const lum = (r, g2, b) => .299 * r + .587 * g2 + .114 * b, bgL = lum(...bg);
  const dist = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = p[i * 4], g2 = p[i * 4 + 1], b = p[i * 4 + 2], L = lum(r, g2, b);
    // diferença de cor, com peso menor para sombra (mais escuro mas da mesma tonalidade)
    const cr = r - bg[0], cg = g2 - bg[1], cb = b - bg[2], dl = L - bgL;
    const chroma = Math.hypot(cr - dl, cg - dl, cb - dl);
    dist[i] = chroma * 1.25 + Math.abs(dl) * (dl < 0 ? .55 : .9);
  }
  // preenche o fundo a partir das bordas
  const bgM = new Uint8Array(N), st = [];
  const push = i => { if (!bgM[i] && dist[i] < tol) { bgM[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push(x + (h - 1) * w); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (y > 0) push(i - w); if (y < h - 1) push(i + w); }
  // objeto = o que não é fundo; fecha buracos pequenos e pega a maior região
  let obj = new Uint8Array(N); for (let i = 0; i < N; i++) obj[i] = bgM[i] ? 0 : 1;
  const morph = (m, grow) => { const o = new Uint8Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; const n = m[i - 1] + m[i + 1] + m[i - w] + m[i + w]; o[i] = grow ? (m[i] || n > 0 ? 1 : 0) : (m[i] && n === 4 ? 1 : 0); } return o; };
  obj = morph(morph(obj, false), true); // abre (tira ruído)
  const lab = new Int32Array(N); let best = 0, bestN = 0, id = 0;
  for (let i = 0; i < N; i++) { if (!obj[i] || lab[i]) continue; id++; let n = 0; const q = [i]; lab[i] = id; while (q.length) { const j = q.pop(); n++; const x = j % w; [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w].forEach(k => { if (k >= 0 && k < N && obj[k] && !lab[k]) { lab[k] = id; q.push(k); } }); } if (n > bestN) { bestN = n; best = id; } }
  if (!bestN) return null;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  const alpha = new Float32Array(N);
  for (let i = 0; i < N; i++) if (lab[i] === best) { alpha[i] = 1; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  // preenche buracos internos (janelas claras parecidas com o fundo)
  const out = new Uint8Array(N), q2 = []; const ext = i => { if (!out[i] && !alpha[i]) { out[i] = 1; q2.push(i); } };
  for (let x = 0; x < w; x++) { ext(x); ext(x + (h - 1) * w); } for (let y = 0; y < h; y++) { ext(y * w); ext(y * w + w - 1); }
  while (q2.length) { const i = q2.pop(), x = i % w, y = (i / w) | 0; if (x > 0) ext(i - 1); if (x < w - 1) ext(i + 1); if (y > 0) ext(i - w); if (y < h - 1) ext(i + w); }
  for (let i = 0; i < N; i++) if (!out[i]) alpha[i] = 1;
  // borda macia (blur 3x3 duas vezes)
  let a = alpha; for (let k = 0; k < 2; k++) { const b2 = new Float32Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; b2[i] = (a[i] * 4 + a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) / 8; } a = b2; }
  for (let i = 0; i < N; i++) p[i * 4 + 3] = Math.round(Math.min(1, a[i] * 1.25) * 255);
  g.putImageData(d, 0, 0);
  const pad = 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return { canvas: o, cover: bestN / N, full: c, src };
}

/* ---------- guarda dos carrinhos (IndexedDB, cabe bem mais que o localStorage) ---------- */
const DB = 'pista-de-mesa', ST = 'cars';
export function db() { return new Promise((res, rej) => { const r = indexedDB.open(DB, 2); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(ST)) d.createObjectStore(ST, { keyPath: 'id' }); if (!d.objectStoreNames.contains('models')) d.createObjectStore('models', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export async function saveCar(car) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(car); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
export async function listCars() { try { const d = await db(); return await new Promise((res, rej) => { const t = d.transaction(ST, 'readonly'), r = t.objectStore(ST).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); }); } catch (e) { return []; } }
export async function deleteCar(id) { const d = await db(); return new Promise(res => { const t = d.transaction(ST, 'readwrite'); t.objectStore(ST).delete(id); t.oncomplete = () => res(); }); }

// recorta um canvas com transparência para a área que sobrou (depois de apagar/restaurar)
export function cropAlpha(c) {
  const g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
}
