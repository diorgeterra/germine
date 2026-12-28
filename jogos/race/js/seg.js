// Recorte inteligente do carrinho: uma IA de "objeto em destaque" (U²-Net pequena, treinada com milhares de fotos
// para separar o objeto principal do fundo) roda dentro do jogo, sem internet. Depois as cores do fundo e do carrinho
// refinam a borda, e se mesmo assim não der, o jogador contorna o carrinho com o dedo.
// Race Maker ecaR — criado por Diorge Terra
const BASE = new URL('./lib/ort/', import.meta.url).href;
let session = null, loading = null;
export const SEG = { ready: false, failed: false };
function loadScript(src) { return new Promise((res, rej) => { if (window.ort) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
export function loadAI() {
  if (session) return Promise.resolve(session); if (loading) return loading;
  loading = (async () => {
    await loadScript(BASE + 'ort.wasm.min.js');
    const ort = window.ort; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = BASE; ort.env.wasm.proxy = false;
    const b64 = await (await fetch(BASE + 'u2netp.b64.txt')).text(), bin = atob(b64.trim()), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    session = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    SEG.ready = true; return session;
  })().catch(e => { console.warn('IA de recorte indisponível', e); SEG.failed = true; loading = null; throw e; });
  return loading;
}
// mapa de "isto é o objeto" (0..1) do tamanho w×h
async function saliency(c, w, h) {
  const S = 320, t = document.createElement('canvas'); t.width = S; t.height = S; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(c, 0, 0, S, S);
  const d = tg.getImageData(0, 0, S, S).data; let mx = 1; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]);
  const inp = new Float32Array(3 * S * S), M = [.485, .456, .406], SD = [.229, .224, .225];
  for (let i = 0; i < S * S; i++) for (let k = 0; k < 3; k++) inp[k * S * S + i] = (d[i * 4 + k] / mx - M[k]) / SD[k];
  const ort = window.ort, feeds = {}; feeds[session.inputNames[0]] = new ort.Tensor('float32', inp, [1, 3, S, S]);
  const out = await session.run(feeds), o = out[session.outputNames[0]].data;
  let lo = 1e9, hi = -1e9; for (let i = 0; i < S * S; i++) { lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); }
  const m = document.createElement('canvas'); m.width = S; m.height = S; const mg = m.getContext('2d'), md = mg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const v = Math.round((o[i] - lo) / Math.max(1e-6, hi - lo) * 255); md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = v; md.data[i * 4 + 3] = 255; }
  mg.putImageData(md, 0, 0);
  const u = document.createElement('canvas'); u.width = w; u.height = h; const ug = u.getContext('2d', { willReadFrequently: true }); ug.imageSmoothingQuality = 'high'; ug.drawImage(m, 0, 0, w, h);
  const ud = ug.getImageData(0, 0, w, h).data, p = new Float32Array(w * h); for (let i = 0; i < w * h; i++) p[i] = ud[i * 4] / 255; return p;
}
// k-médias rápido de cores (modelo de cor do fundo ou do carrinho)
function kmeans(px, idx, k = 5) {
  if (!idx.length) return []; const step = Math.max(1, Math.floor(idx.length / 2500)), S = []; for (let i = 0; i < idx.length; i += step) { const j = idx[i] * 4; S.push([px[j], px[j + 1], px[j + 2]]); }
  let C = Array.from({ length: Math.min(k, S.length) }, (_, i) => S[Math.floor(i * S.length / k)].slice());
  for (let it = 0; it < 7; it++) { const acc = C.map(() => [0, 0, 0, 0]); S.forEach(s => { let b = 0, bd = 1e9; C.forEach((c, ci) => { const d = (s[0] - c[0]) ** 2 + (s[1] - c[1]) ** 2 + (s[2] - c[2]) ** 2; if (d < bd) { bd = d; b = ci; } }); const a = acc[b]; a[0] += s[0]; a[1] += s[1]; a[2] += s[2]; a[3]++; }); C = C.map((c, i) => acc[i][3] ? [acc[i][0] / acc[i][3], acc[i][1] / acc[i][3], acc[i][2] / acc[i][3]] : c); }
  return C;
}
const near = (C, r, g, b) => { let bd = 1e9; for (const c of C) { const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2; if (d < bd) bd = d; } return Math.sqrt(bd); };
// borda refinada pelas cores: o que está em dúvida vai para o lado (carrinho ou fundo) com cor mais parecida
function refine(px, w, h, prob, hiT = .8, loT = .25) {
  const N = w * h, fg = [], bg = []; for (let i = 0; i < N; i++) { if (prob[i] > hiT) fg.push(i); else if (prob[i] < loT) bg.push(i); }
  const CF = kmeans(px, fg, 6), CB = kmeans(px, bg, 6), m = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const p = prob[i]; if (p >= hiT) { m[i] = 1; continue; } if (p <= loT || !CF.length) { m[i] = 0; continue; } const j = i * 4, dF = near(CF, px[j], px[j + 1], px[j + 2]), dB = CB.length ? near(CB, px[j], px[j + 1], px[j + 2]) : 255; m[i] = (p * .45 + dB / (dF + dB + 1e-3) * .55) > .5 ? 1 : 0; }
  return m;
}
// limpeza: tira ruído, fica a maior parte, fecha os buracos, borda macia e recorte justo
export function finish(c, src, m, w, h, thin = 0) {
  const N = w * h, g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, w, h), p = d.data;
  const morph = (a, grow) => { const o = new Uint8Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, n = a[i - 1] + a[i + 1] + a[i - w] + a[i + w]; o[i] = grow ? (a[i] || n > 1 ? 1 : 0) : (a[i] && n >= 3 ? 1 : 0); } return o; };
  m = morph(morph(m, false), true);
  // separa peças finas grudadas (lápis, fios): abre com um quadrado grande, fica a maior parte, e devolve a borda
  if (thin) { const r = Math.max(2, Math.round(Math.min(w, h) * thin)), box = (a, rr, all) => { const I = new Int32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += a[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } } const o = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const xa = Math.max(0, x - rr), xb = Math.min(w, x + rr + 1), ya = Math.max(0, y - rr), yb = Math.min(h, y + rr + 1), sm = I[yb * (w + 1) + xb] - I[ya * (w + 1) + xb] - I[yb * (w + 1) + xa] + I[ya * (w + 1) + xa]; o[y * w + x] = all ? (sm === (xb - xa) * (yb - ya) ? 1 : 0) : (sm > 0 ? 1 : 0); } return o; };
    const op = box(box(m, r, true), r, false), lb = new Int32Array(N); let bb = 0, bn = 0, ii = 0;
    for (let i = 0; i < N; i++) { if (!op[i] || lb[i]) continue; ii++; let n = 0; const q = [i]; lb[i] = ii; while (q.length) { const j = q.pop(); n++; const x = j % w; for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < N && op[k] && !lb[k]) { lb[k] = ii; q.push(k); } } if (n > bn) { bn = n; bb = ii; } }
    if (bn > N * .01) { const keep = new Uint8Array(N); for (let i = 0; i < N; i++) keep[i] = lb[i] === bb ? 1 : 0; const grown = box(keep, Math.max(2, Math.round(r * .45)), false); for (let i = 0; i < N; i++) m[i] = m[i] && grown[i] ? 1 : 0; } }
  const lab = new Int32Array(N); let best = 0, bestN = 0, id = 0;
  for (let i = 0; i < N; i++) { if (!m[i] || lab[i]) continue; id++; let n = 0; const q = [i]; lab[i] = id; while (q.length) { const j = q.pop(); n++; const x = j % w; for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < N && m[k] && !lab[k]) { lab[k] = id; q.push(k); } } if (n > bestN) { bestN = n; best = id; } }
  if (!bestN) return null;
  const alpha = new Float32Array(N); let x0 = w, y0 = h, x1 = 0, y1 = 0, edge = 0;
  for (let i = 0; i < N; i++) if (lab[i] === best) { alpha[i] = 1; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge++; }
  const out = new Uint8Array(N), q2 = [], ext = i => { if (!out[i] && !alpha[i]) { out[i] = 1; q2.push(i); } };
  for (let x = 0; x < w; x++) { ext(x); ext(x + (h - 1) * w); } for (let y = 0; y < h; y++) { ext(y * w); ext(y * w + w - 1); }
  while (q2.length) { const i = q2.pop(), x = i % w, y = (i / w) | 0; if (x > 0) ext(i - 1); if (x < w - 1) ext(i + 1); if (y > 0) ext(i - w); if (y < h - 1) ext(i + w); }
  for (let i = 0; i < N; i++) if (!out[i]) alpha[i] = 1;
  let a = alpha; for (let k = 0; k < 2; k++) { const b2 = new Float32Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; b2[i] = (a[i] * 4 + a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) / 8; } a = b2; }
  for (let i = 0; i < N; i++) p[i * 4 + 3] = Math.round(Math.min(1, a[i] * 1.25) * 255);
  g.putImageData(d, 0, 0);
  const pad = 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  const cover = bestN / N, perim = 2 * (w + h);
  // confiança: nem minúsculo, nem a foto toda, sem grudar nas bordas da foto
  const conf = cover < .015 ? 0 : cover > .88 ? .1 : Math.max(0, 1 - edge / perim * 3);
  return { canvas: o, cover, full: c, src, conf };
}
function prep(img, max) { const s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.max(8, Math.round(img.width * s)), h = Math.max(8, Math.round(img.height * s)); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); const src = document.createElement('canvas'); src.width = w; src.height = h; src.getContext('2d').drawImage(c, 0, 0); return { c, src, w, h, px: c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data }; }
// sem IA: modelo de várias cores do fundo (tirado das bordas da foto) e preenchimento a partir das bordas
export function colorProb(px, w, h, tol = 34) {
  const N = w * h, border = []; for (let x = 0; x < w; x += 2) border.push(x, x + (h - 1) * w); for (let y = 0; y < h; y += 2) border.push(y * w, y * w + w - 1);
  const CB = kmeans(px, border, 5), dist = new Float32Array(N);
  for (let i = 0; i < N; i++) { const j = i * 4; let bd = 1e9; for (const c of CB) { const r = px[j] - c[0], g = px[j + 1] - c[1], b = px[j + 2] - c[2], l = (r + g + b) / 3, ch = Math.hypot(r - l, g - l, b - l), dd = ch * 1.25 + Math.abs(l) * (l < 0 ? .55 : .9); if (dd < bd) bd = dd; } dist[i] = bd; }
  const bg = new Uint8Array(N), st = [], push = i => { if (!bg[i] && dist[i] < tol) { bg[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push(x + (h - 1) * w); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (y > 0) push(i - w); if (y < h - 1) push(i + w); }
  const p = new Float32Array(N); for (let i = 0; i < N; i++) p[i] = bg[i] ? Math.max(0, .3 - (tol - dist[i]) / tol * .3) : Math.min(1, .55 + (dist[i] - tol) / 80); return p;
}
// recorte principal: IA (se carregar) misturada com o modelo de cores, borda refinada
export async function cutoutSmart(img, onStep) {
  const P = prep(img, 640); let prob, how = 'cor';
  try { onStep && onStep('ia'); await loadAI(); prob = await saliency(P.c, P.w, P.h); how = 'ia';
    const cp = colorProb(P.px, P.w, P.h); for (let i = 0; i < prob.length; i++) prob[i] = prob[i] * .93 + cp[i] * .07;
  } catch (e) { prob = colorProb(P.px, P.w, P.h); }
  const m = refine(P.px, P.w, P.h, prob); const r = finish(P.c, P.src, m, P.w, P.h, .035); if (r) r.how = how; return r;
}
// o jogador contornou com o dedo: dentro do contorno é carrinho; a beirada do contorno se ajusta pelas cores
export function lassoCut(srcCanvas, poly, prior) {
  const w = srcCanvas.width, h = srcCanvas.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(srcCanvas, 0, 0);
  const px = g.getImageData(0, 0, w, h).data, mk = document.createElement('canvas'); mk.width = w; mk.height = h; const mg = mk.getContext('2d', { willReadFrequently: true });
  mg.fillStyle = '#fff'; mg.beginPath(); poly.forEach((p, i) => i ? mg.lineTo(p[0], p[1]) : mg.moveTo(p[0], p[1])); mg.closePath(); mg.fill();
  const band = Math.max(3, Math.min(w, h) * .035); mg.globalCompositeOperation = 'source-atop'; mg.strokeStyle = 'rgb(128,128,128)'; mg.lineWidth = band * 2; mg.lineJoin = 'round'; mg.stroke(); mg.globalCompositeOperation = 'source-over';
  const md = mg.getImageData(0, 0, w, h).data, prob = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const v = md[i * 4 + 3] ? md[i * 4] / 255 : 0; prob[i] = v > .9 ? .95 : v > .3 ? (prior ? prior[i] * .5 + .25 : .5) : 0; }
  const m = refine(px, w, h, prob, .9, .05); const src = document.createElement('canvas'); src.width = w; src.height = h; src.getContext('2d').drawImage(srcCanvas, 0, 0); return finish(c, src, m, w, h);
}
// contorno + IA: o dedo diz onde está o carrinho, a IA acha o carrinho dentro do contorno
export async function lassoSmart(srcCanvas, poly) {
  let sal = null; try { await loadAI(); sal = await saliency(srcCanvas, srcCanvas.width, srcCanvas.height); } catch (e) { }
  if (!sal) return lassoCut(srcCanvas, poly);
  const w = srcCanvas.width, h = srcCanvas.height, mk = document.createElement('canvas'); mk.width = w; mk.height = h; const mg = mk.getContext('2d', { willReadFrequently: true });
  mg.fillStyle = '#fff'; mg.beginPath(); poly.forEach((p, i) => i ? mg.lineTo(p[0], p[1]) : mg.moveTo(p[0], p[1])); mg.closePath(); mg.fill();
  const md = mg.getImageData(0, 0, w, h).data, prob = new Float32Array(w * h); let lo = 1, hi = 0;
  for (let i = 0; i < w * h; i++) if (md[i * 4 + 3]) { lo = Math.min(lo, sal[i]); hi = Math.max(hi, sal[i]); }
  for (let i = 0; i < w * h; i++) prob[i] = md[i * 4 + 3] ? .12 + .86 * (sal[i] - lo) / Math.max(.05, hi - lo) : 0;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(srcCanvas, 0, 0);
  const m = refine(g.getImageData(0, 0, w, h).data, w, h, prob, .7, .25); const src = document.createElement('canvas'); src.width = w; src.height = h; src.getContext('2d').drawImage(srcCanvas, 0, 0); return finish(c, src, m, w, h, .02);
}
