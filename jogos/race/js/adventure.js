// 🛣️ Modo Aventura (inspirado no Road Rash): estradas de 1 a 60 km com campo, serra, vilas e cidades,
// trechos tranquilos e trechos agitados, clima (sol, nublado, chuva, neblina, fim de tarde), trânsito de verdade
// (tratores, vacas, ônibus, contramão), polícia, rivais da sua coleção na base da pancada, checkpoints,
// rampas de turbo, itens na pista (conserto, nitro, passe livre, moedas) e paradas no mecânico.
// O cenário é montado em pedaços à frente do jogador e desmontado para trás (dá para ir longe sem pesar).
import * as THREE from 'three';
import { W } from './world.js';
import { CAR_L, CAR_W, toyCar } from '../../../js3d/car.js';
import AU from './audio.js';
import * as DMG from './damage.js';

export const U2M = .64;                         // 1 unidade ≈ 0,64 m (escala 1:64, igual ao velocímetro)
export const km = u => u * U2M / 1000;
const DS = 4, RW = 54, HW = RW / 2, LANES = [6.75, 20.25], MAXV = 82, ACC = 72, BRK = 150, CH = 800, AHEAD = 4300;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sstep = THREE.MathUtils.smoothstep;
export const STAGES = [
  { n: 'Estrada do Milharal', km: 1, bio: ['campo', 'campo', 'vila'], clima: ['sol'], riv: 5, traf: .6, cops: 0, seed: 11 },
  { n: 'Serra Verde', km: 1.5, bio: ['campo', 'serra', 'serra', 'vila'], clima: ['sol', 'nublado'], riv: 5, traf: .7, cops: 0, seed: 23 },
  { n: 'Rumo à Cidade', km: 2, bio: ['campo', 'vila', 'cidade', 'cidade'], clima: ['sol'], riv: 6, traf: .9, cops: 1, seed: 37 },
  { n: 'Curvas da Serra Alta', km: 2.5, bio: ['serra', 'serra', 'vila', 'serra', 'campo'], clima: ['neblina', 'nublado', 'sol'], riv: 6, traf: .9, cops: 1, seed: 41 },
  { n: 'Avenida Central', km: 3, bio: ['vila', 'cidade', 'cidade', 'campo', 'cidade'], clima: ['sol', 'chuva', 'chuva', 'nublado'], riv: 7, traf: 1.2, cops: 2, seed: 53 },
  { n: 'Interior Profundo', km: 4, bio: ['campo', 'vila', 'campo', 'serra', 'campo', 'cidade'], clima: ['tarde'], riv: 7, traf: 1.2, cops: 2, seed: 67 },
  { n: 'Travessia das Cidades', km: 5, bio: ['cidade', 'campo', 'vila', 'serra', 'cidade', 'cidade'], clima: ['sol', 'nublado', 'chuva', 'sol'], riv: 8, traf: 1.4, cops: 3, seed: 79 },
  { n: 'Grande Rally Brasil', km: 6, bio: ['campo', 'serra', 'cidade', 'campo', 'serra', 'vila', 'cidade'], clima: ['sol', 'neblina', 'sol', 'tarde'], riv: 8, traf: 1.5, cops: 3, seed: 97 },
  { n: 'Estrada Longa do Interior', km: 10, auto: true, riv: 8, traf: 1.2, cops: 2, seed: 111 },
  { n: 'Rota das Serras', km: 20, auto: true, prefer: 'serra', riv: 8, traf: 1.2, cops: 3, seed: 131 },
  { n: 'Expedição Brasil', km: 30, auto: true, riv: 8, traf: 1.3, cops: 3, seed: 151 },
  { n: 'A Grande Travessia', km: 60, auto: true, riv: 8, traf: 1.3, cops: 4, seed: 173 },
  // 🍭 Mundo Doce: circuitos fechados com voltas, sem trânsito nem polícia
  { n: 'Estrada Arco-Íris', loop: true, km: 1.9, bio: ['arco'], clima: ['doce'], riv: 7, traf: 0, cops: 0, seed: 211, e: '🌈' },
  { n: 'Vale dos Doces', loop: true, km: 2.1, bio: ['doce'], clima: ['doce'], riv: 7, traf: 0, cops: 0, seed: 223, e: '🍭' },
  { n: 'Confeitaria Gigante', loop: true, km: 2.6, bio: ['arco', 'doce', 'arco', 'doce'], clima: ['doce'], riv: 7, traf: 0, cops: 0, seed: 239, e: '🧁' },
];
export const BIO = { campo: ['🌾', 'Campo'], serra: ['⛰️', 'Serra'], vila: ['🏘️', 'Vila'], cidade: ['🏙️', 'Cidade'], arco: ['🌈', 'Arco-íris'], doce: ['🍭', 'Doces'] };
export const CLIMA = {
  sol: { e: '☀️', n: 'Sol', fogN: 900, fogF: 3800, fog: '#cddbe4', top: '#2e6cc2', hor: '#cfe1ee', sun: 2.9, sunC: '#fff1d8', hemi: .9, cloud: .28, rain: 0, wet: 0, grip: 1, glow: 0 },
  nublado: { e: '☁️', n: 'Nublado', fogN: 500, fogF: 2900, fog: '#b7c0c7', top: '#6a7c90', hor: '#c2c9cf', sun: 1.2, sunC: '#e6edf4', hemi: 1.15, cloud: .85, rain: 0, wet: .1, grip: .97, glow: .1 },
  chuva: { e: '🌧️', n: 'Chuva', fogN: 220, fogF: 1600, fog: '#8b959e', top: '#46525f', hor: '#8e98a1', sun: .55, sunC: '#cfd8e2', hemi: 1.05, cloud: 1, rain: 1, wet: 1, grip: .78, glow: .5 },
  neblina: { e: '🌫️', n: 'Neblina', fogN: 40, fogF: 560, fog: '#c8ced1', top: '#a9b3ba', hor: '#cbd1d4', sun: .9, sunC: '#f2f2ee', hemi: 1.2, cloud: .6, rain: 0, wet: .35, grip: .93, glow: .35 },
  doce: { e: '☀️', n: 'Dia doce', fogN: 1100, fogF: 4400, fog: '#cfeaff', top: '#2479e0', hor: '#bfe6ff', sun: 2.2, sunC: '#fff3d6', hemi: .8, cloud: .5, rain: 0, wet: 0, grip: 1, glow: 0 },
  tarde: { e: '🌇', n: 'Fim de tarde', fogN: 700, fogF: 3600, fog: '#d6ad8c', top: '#2a3c78', hor: '#f2ad78', sun: 2.1, sunC: '#ffae6a', hemi: .7, cloud: .45, rain: 0, wet: 0, grip: 1, glow: 1 },
};
// horário do dia (por cima do clima): amanhecer, dia, tarde, noite ou o dia passando ao longo da fase
export const TOD = { auto: ['🎬', 'Da fase'], amanhecer: ['🌅', 'Amanhecer'], dia: ['☀️', 'Dia'], tarde: ['🌇', 'Tarde'], noite: ['🌙', 'Noite'], ciclo: ['🔄', 'O dia passando'] };
const TODX = { dia: { night: 0 }, amanhecer: { fog: '#e3c2ae', top: '#4f6fa6', hor: '#ffc9a3', sun: 1.7, sunC: '#ffc597', hemi: .62, glow: .7, night: .18 },
  tarde: { fog: '#d6ad8c', top: '#2a3c78', hor: '#f2ad78', sun: 2.1, sunC: '#ffae6a', hemi: .7, glow: 1, night: .08 }, noite: { fog: '#0d1424', top: '#03060f', hor: '#162040', sun: .38, sunC: '#9fb4ff', hemi: .26, glow: .7, night: 1, fogN: 120, fogF: 1500 } };
function todKey(s) { const t = S.tod || 'auto'; if (t !== 'ciclo') return t; const p = clamp((s - S.start0) / Math.max(1, S.fin - S.start0), 0, 1); return p < .12 ? 'amanhecer' : p < .55 ? 'dia' : p < .78 ? 'tarde' : 'noite'; }
function withTod(C, s) { const k = todKey(s), o = Object.assign({ night: 0 }, C); if (k === 'auto' || !TODX[k]) return o; const X = TODX[k]; Object.assign(o, X); if (X.fogN) { o.fogN = Math.min(C.fogN, X.fogN); o.fogF = Math.min(C.fogF, X.fogF); } if (C.rain && k === 'noite') o.fog = '#0a0f18'; return o; }
export const PRIZE = [600, 400, 260, 160, 100, 60, 40, 20, 10];
const CITY = ['Vila Esperança', 'São Bento', 'Pedra Azul', 'Santa Clara', 'Rio Claro', 'Porto Velho', 'Boa Vista', 'Vale do Sol', 'Monte Alegre', 'Nova Aurora', 'Campo Belo', 'Três Pontes', 'Serra Dourada', 'Lagoa Santa'];
export const S = { on: false };
let D = null;

function rng(seed) { let s = Math.floor(seed * 9301 + 49297) % 2147483647; if (s <= 0) s += 2147483646; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

/* ---------------- trechos: paisagem, clima e "humor" da estrada ---------------- */
function genSegs(st, L) {
  const R = rng(st.seed * 3 + 1), out = [];
  if (!st.auto) { const n = st.bio.length; for (let k = 0; k < n; k++) out.push({ s0: L * k / n, s1: L * (k + 1) / n, bio: st.bio[k], clima: st.clima[Math.min(st.clima.length - 1, Math.floor(k / n * st.clima.length))], mood: k === 0 ? 'calmo' : R() < .4 ? 'calmo' : 'agitado' }); }
  else {
    let s = 0, last = 'campo', cl = 'sol', ck = 0;
    while (s < L) {
      const len = Math.min(L - s, 1500 + R() * 1900); let b;
      do { const r = R(); b = st.prefer === 'serra' ? (r < .5 ? 'serra' : r < .75 ? 'campo' : r < .9 ? 'vila' : 'cidade') : (r < .36 ? 'campo' : r < .6 ? 'serra' : r < .8 ? 'vila' : 'cidade'); } while (b === last && b === 'cidade');
      if (++ck > 2 && R() < .5) { ck = 0; cl = ['sol', 'sol', 'nublado', 'chuva', 'neblina', 'tarde'][Math.floor(R() * 6)]; }
      out.push({ s0: s, s1: s + len, bio: s === 0 ? 'campo' : b, clima: s === 0 ? 'sol' : cl, mood: s === 0 ? 'calmo' : R() < .42 ? 'calmo' : 'agitado' }); last = b; s += len;
    }
  }
  let ci = 0; out.forEach(g => { if (g.bio === 'cidade' || g.bio === 'vila') g.name = CITY[(st.seed + ci++) % CITY.length]; });
  return out;
}
export const segAt = s => { const G = S.segs; if (S.loop && S.road) s = ((s % S.road.L) + S.road.L) % S.road.L; for (let k = 0; k < G.length; k++) if (s < G[k].s1) return G[k]; return G[G.length - 1]; };

/* ---------------- a estrada ---------------- */
function genLoop(st) {
  const R = rng(st.seed), L0 = st.km * 1000 / U2M, R0 = L0 / (2 * Math.PI), a2 = .2 + R() * .08, a3 = (.08 + R() * .06) * (R() < .5 ? -1 : 1), a5 = .035 * (R() < .5 ? -1 : 1), p2 = R() * 6, p3 = R() * 6, p5 = R() * 6;
  const M = 6000, px = [], pz = []; for (let k = 0; k <= M; k++) { const t = k / M * Math.PI * 2, r = R0 * (1 + a2 * Math.cos(2 * t + p2) + a3 * Math.cos(3 * t + p3) + a5 * Math.sin(5 * t + p5)); px.push(Math.cos(t) * r); pz.push(-Math.sin(t) * r); }
  const cum = [0]; for (let k = 1; k <= M; k++) cum.push(cum[k - 1] + Math.hypot(px[k] - px[k - 1], pz[k] - pz[k - 1]));
  const N = Math.round(cum[M] / DS), sc = N * DS / cum[M], L = N * DS;
  S.segs = genSegs(st, L);
  const X = new Float32Array(N + 1), Z = new Float32Array(N + 1), H = new Float32Array(N + 1), K = new Float32Array(N + 1), Y = new Float32Array(N + 1), A = new Float32Array(N + 1), B = new Uint8Array(N + 1), BI = ['campo', 'serra', 'vila', 'cidade', 'arco', 'doce'];
  let j = 0; for (let i = 0; i <= N; i++) { const want = i * DS / sc; while (j < M - 1 && cum[j + 1] < want) j++; const f = (want - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]); X[i] = (px[j] + (px[j + 1] - px[j]) * f) * sc; Z[i] = (pz[j] + (pz[j + 1] - pz[j]) * f) * sc; }
  X[N] = X[0]; Z[N] = Z[0];
  for (let i = 0; i <= N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; H[i] = Math.atan2(Z[b] - Z[a], X[b] - X[a]); }
  for (let i = 1; i <= N; i++) { while (H[i] - H[i - 1] > Math.PI) H[i] -= Math.PI * 2; while (H[i] - H[i - 1] < -Math.PI) H[i] += Math.PI * 2; }
  for (let i = 0; i < N; i++) K[i] = (H[i + 1] - H[i]) / DS; K[N] = K[0];
  const p1 = R() * 6, p4 = R() * 6; for (let i = 0; i <= N; i++) { const s = i * DS; B[i] = BI.indexOf(segAt(s).bio); const amp = segAt(s).bio === 'arco' ? 14 : 7; A[i] = amp; Y[i] = .6 + amp * (.5 + .5 * (Math.sin(Math.PI * 2 * 3 * s / L + p1) * .7 + Math.sin(Math.PI * 2 * 7 * s / L + p4) * .3)); }
  Y[N] = Y[0];
  return { L, N: N + 1, K, H, X, Z, Y, A, B, BI, loop: true };
}
function genRoad(st) {
  if (st.loop) return genLoop(st);
  const R = rng(st.seed), L = st.km * 1000 / U2M, N = Math.ceil(L / DS) + 80;
  S.segs = genSegs(st, L + 200);
  const K = new Float32Array(N), H = new Float32Array(N), X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N), A = new Float32Array(N), B = new Uint8Array(N);
  const BI = ['campo', 'serra', 'vila', 'cidade', 'arco', 'doce'];
  for (let i = 0; i < N; i++) B[i] = BI.indexOf(segAt(i * DS - 40).bio);
  let i = 30, h = 0;
  while (i < N - 30) {
    const b = BI[B[i]], len = Math.round((80 + R() * 220) / DS), curvy = { serra: .8, campo: .5, vila: .4, cidade: .22 }[b];
    if (R() < curvy) {
      let ang = (.25 + R() * (b === 'serra' ? 1.05 : .6)) * (R() < .5 ? -1 : 1); if (Math.abs(h) > .55) ang = -Math.sign(h) * Math.abs(ang);
      const k0 = clamp(ang / (len * DS) * Math.PI / 2, -1 / 320, 1 / 320);
      for (let j = 0; j < len && i + j < N; j++) { K[i + j] = k0 * Math.sin(Math.PI * j / len); h += K[i + j] * DS; }
    }
    i += len;
  }
  const amp = { serra: 26, campo: 6, vila: 3, cidade: .5 }, a0 = Array.from(B, b => amp[BI[b]]), w = 70;
  let run = 0; const pre = new Float32Array(N + 1); for (let k = 0; k < N; k++) { run += a0[k]; pre[k + 1] = run; }
  for (let k = 0; k < N; k++) { const lo = Math.max(0, k - w), hi = Math.min(N, k + w); A[k] = (pre[hi] - pre[lo]) / (hi - lo); }
  const p1 = R() * 6, p2 = R() * 6; let x = 0, z = 0; h = 0;
  for (let k = 0; k < N; k++) {
    if (k) { h += K[k] * DS; x += Math.cos(h) * DS; z += Math.sin(h) * DS; }
    H[k] = h; X[k] = x; Z[k] = z;
    const s = k * DS, edge = sstep(s, 0, 260) * sstep(L + 140 - s, 0, 260);
    // sempre acima do chão de fundo (antes, em certos trechos a estrada afundava e a câmera "entrava no verde")
    Y[k] = .6 + A[k] * (.5 + .5 * (Math.sin(s / 330 + p1) * .65 + Math.sin(s / 140 + p2) * .35)) * edge;
  }
  return { L, N, K, H, X, Z, Y, A, B, BI };
}
function at(s) {
  const R = S.road; if (R.loop) s = ((s % R.L) + R.L) % R.L; const f = clamp(s / DS, 0, R.N - 1.001), i = Math.floor(f), t = f - i, j = i + 1;
  return { x: lerp(R.X[i], R.X[j], t), z: lerp(R.Z[i], R.Z[j], t), y: lerp(R.Y[i], R.Y[j], t), h: lerp(R.H[i], R.H[j], t), k: R.K[i], slope: (R.Y[j] - R.Y[i]) / DS, b: R.BI[R.B[i]], i };
}
const dS = (a, b) => { let d = a - b; if (S.loop) { const L = S.road.L; d = ((d % L) + L * 1.5) % L - L / 2; } return d; };
const P = (s, lat) => { const q = at(s); return [q.x - Math.sin(q.h) * lat, q.z + Math.cos(q.h) * lat, q]; };
function groundY(s, lat) {
  const q = at(s), al = Math.abs(lat), A = S.road.A[q.i];
  const hill = A * 1.7 * (.55 + .45 * Math.sin(s * .0042 + lat * .013)) + 2.4 * Math.sin(s * .011 + lat * .03) + (A > 10 ? al * .07 : 0);
  const y = q.y - (al <= HW + 1 ? .2 : 0) + sstep(al, HW + 8, 150) * Math.max(0, hill - q.y * .3);
  return lerp(y, -1, sstep(al, 205, 240));
}
const C3 = new THREE.Color(), C4 = new THREE.Color();
function groundCol(s, lat, b, y) {
  const al = Math.abs(lat), j = (Math.sin(s * .07 + lat * .21) + Math.sin(s * .023 - lat * .11)) * .025;
  if (al < HW + 1) C3.set('#5d5a52');
  else if (al < HW + 4.5) C3.set(b === 'cidade' ? '#b7b3a8' : '#8d8576');
  else if (b === 'cidade' && al < 100) C3.set(al < HW + 14 ? '#aeaaa0' : '#8e8c84');
  else if (b === 'vila' && al < 38) C3.set('#86836f');
  else if (b === 'campo' && al > 36) { const id = (Math.floor(s / 140) * 7 + Math.floor((lat + 300) / 72) * 3) % 6; C3.set(['#c9b25a', '#6b9a3a', '#8a6a42', '#a6c24e', '#4f8a33', '#d4c06a'][id]); }
  else if (b === 'arco') { if (al < HW + 4.5) C3.set('#ffffff'); else { const id = (Math.floor(s / 90) * 5 + Math.floor((lat + 300) / 60) * 3) % 7; C3.set(al > 60 && id < 2 ? ['#ff9ad5', '#ffe066'][id] : al > 60 && id === 2 ? '#fff4fb' : '#7fd14a'); } }
  else if (b === 'doce') { if (al < HW + 4.5) C3.set('#fff0f6'); else { const id = (Math.floor(s / 80) * 3 + Math.floor((lat + 300) / 55) * 5) % 6; C3.set(['#f7b6d2', '#ffe3c2', '#b8f0d8', '#f7b6d2', '#ffd6ea', '#ffe3c2'][id]); } }
  else if (b === 'serra') { C3.set('#4a7832'); if (y > 32) C3.lerp(C4.set('#8a8a7e'), clamp((y - 32) / 40, 0, .8)); }
  else C3.set(b === 'vila' ? '#6c9a40' : '#5f9238');
  return C3.offsetHSL(0, 0, j);
}

/* ---------------- texturas ---------------- */
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const asphalt = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#3b3c3f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 12000; k++) { const v = 38 + Math.random() * 46 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.45)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.fillStyle = 'rgba(20,20,22,.35)'; [-LANES[1], -LANES[0], LANES[0], LANES[1]].forEach(l => g.fillRect((l + HW) / RW * w - 14, 0, 28, h)); // trilha escura dos pneus
  const X = l => (l + HW) / RW * w; g.fillStyle = '#eceae0'; [-HW + 1.2, HW - 1.2].forEach(l => g.fillRect(X(l) - 4, 0, 8, h));
  g.fillStyle = '#f2c230'; [-.75, .75].forEach(l => g.fillRect(X(l) - 3, 0, 6, h));
  g.fillStyle = '#eceae0'; [-13.5, 13.5].forEach(l => { for (let y = 0; y < h; y += 128) g.fillRect(X(l) - 3, y, 6, 64); });
}, true);
const rainbowRoad = () => canvasTex(512, 512, (g, w, h) => {
  const cs = ['#ff4b6e', '#ff8a3d', '#ffd93d', '#6be36b', '#3dd6e0', '#4a8cff', '#9b6bff', '#ff6bd5'];
  cs.forEach((c, k) => { const x0 = 24 + k * (w - 48) / cs.length, x1 = 24 + (k + 1) * (w - 48) / cs.length, gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, c); gr.addColorStop(1, cs[(k + 1) % cs.length]); g.fillStyle = gr; g.fillRect(x0, 0, x1 - x0 + 1, h); });
  for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(255,255,255,${.25 + Math.random() * .5})`; const r = Math.random() * 2.2; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 24, h); g.fillRect(w - 24, 0, 24, h); g.fillStyle = '#ff7ac0'; for (let y = 0; y < h; y += 32) { g.beginPath(); g.arc(24, y + 16, 10, 0, 7); g.fill(); g.beginPath(); g.arc(w - 24, y + 16, 10, 0, 7); g.fill(); }
}, true);
const candyRoad = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#f6c79b'; g.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { g.strokeStyle = 'rgba(205,130,70,.35)'; g.lineWidth = 10; g.beginPath(); const y = Math.random() * h; g.moveTo(40, y); g.bezierCurveTo(180, y - 60, 330, y + 60, w - 40, y); g.stroke(); }
  const SP = ['#ff4b6e', '#ffd93d', '#6be36b', '#4a8cff', '#ffffff', '#9b6bff']; for (let k = 0; k < 420; k++) { g.save(); g.translate(40 + Math.random() * (w - 80), Math.random() * h); g.rotate(Math.random() * 3); g.fillStyle = SP[k % SP.length]; g.fillRect(-6, -2, 12, 4); g.restore(); }
  for (let y = -40; y < h; y += 40) { [[0, 36], [w - 36, w]].forEach(([a, b]) => { g.fillStyle = '#ffffff'; g.fillRect(a, y, b - a, 40); g.fillStyle = '#e8283c'; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y + 20); g.lineTo(b, y + 36); g.lineTo(a, y + 16); g.fill(); }); }
  g.fillStyle = 'rgba(255,255,255,.75)'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 5, y, 10, 64);
}, true);
const caneTex = () => canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8283c'; for (let y = -64; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 32); g.lineTo(w, y + 46); g.lineTo(0, y + 14); g.fill(); } }, true);
const swirlTex = c2 => canvasTex(256, 256, (g, w) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w); g.strokeStyle = c2; g.lineWidth = 16; g.beginPath(); for (let a = 0; a < 26; a += .05) { const r = a * 4.6; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); });
const windowsTex = () => canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 22) for (let x = 8; x < w; x += 20) { const on = Math.random() < .35; g.fillStyle = on ? '#ffe7a8' : '#3c4656'; g.fillRect(x, y, 12, 14); } }, true);
const signTex = (txt, bg = '#1f6b3a', fg = '#fff', sub) => canvasTex(512, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${sub ? 50 : 58}px Arial`; g.fillText(txt, w / 2, sub ? h / 2 - 20 : h / 2 + 4); if (sub) { g.font = 'bold 36px Arial'; g.fillText(sub, w / 2, h / 2 + 34); } });
const diamondTex = draw => canvasTex(256, 256, (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.fillStyle = '#111'; g.fillRect(-88, -88, 176, 176); g.fillStyle = '#f2c230'; g.fillRect(-80, -80, 160, 160); g.restore(); g.fillStyle = '#111'; g.strokeStyle = '#111'; draw(g, w, h); });
const checker = col => canvasTex(256, 64, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? col || '#111' : '#f4f4f4'; g.fillRect(x * 16, y * 16, 16, 16); } });
const emojiTex = (e, ring) => canvasTex(128, 128, (g) => { g.fillStyle = ring; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill(); g.font = '60px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 68); });

/* ---------------- materiais e formas compartilhados ---------------- */
const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
let RES = null;
function res() {
  if (RES) return RES; const wt = windowsTex(), bm = rep => { const t = wt.clone(); t.needsUpdate = true; t.repeat.set(2, rep); return std({ map: t, roughness: .55, metalness: .15, emissive: '#ffe2a0', emissiveMap: t, emissiveIntensity: 0 }); };
  const mtn = new THREE.ConeGeometry(1, 1, 9, 3).translate(0, .5, 0), mc = []; const pa = mtn.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k); C4.set('#4f6d52').lerp(new THREE.Color('#f4f6f8'), sstep(y, .72, .86)); mc.push(C4.r, C4.g, C4.b); } mtn.setAttribute('color', new THREE.Float32BufferAttribute(mc, 3));
  const egg = new THREE.SphereGeometry(1, 28, 18); { const pa = egg.attributes.position, col = []; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k), a = Math.atan2(pa.getZ(k), pa.getX(k)), cap = .42 + Math.sin(a * 7) * .07; C4.set('#3f8a33').lerp(new THREE.Color('#7fcf55'), sstep(y, -.6, .4)); if (y > cap) C4.set('#a8e27e'); col.push(C4.r, C4.g, C4.b); } egg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const cane = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 10, 0), new THREE.Vector3(0, 13, 0), new THREE.Vector3(1.6, 15.2, 0), new THREE.Vector3(3.4, 14.2, 0), new THREE.Vector3(3.8, 12, 0)]), 40, .7, 10);
  const ct = caneTex(); ct.repeat.set(1, 6);
  RES = {
    roadArco: (() => { const t = rainbowRoad(); return std({ map: t, roughness: .6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .32, envMapIntensity: .3 }); })(), roadDoce: (() => { const t = candyRoad(); return std({ map: t, roughness: .55, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .18, envMapIntensity: .4 }); })(),
    road: std({ map: asphalt(), roughness: .8 }), terr: std({ vertexColors: true, roughness: .95 }),
    geo: {
      b1: new THREE.BoxGeometry(26, 40, 26).translate(0, 20, 0), b2: new THREE.BoxGeometry(28, 90, 28).translate(0, 45, 0), b3: new THREE.BoxGeometry(30, 170, 30).translate(0, 85, 0),
      house: new THREE.BoxGeometry(16, 10, 14).translate(0, 5, 0), roof: new THREE.ConeGeometry(12, 7, 4).translate(0, 3.5, 0), trunk: new THREE.CylinderGeometry(.6, .9, 9, 6).translate(0, 4.5, 0),
      crown: new THREE.IcosahedronGeometry(1, 1), pine: new THREE.ConeGeometry(1, 1, 7).translate(0, .5, 0), post: new THREE.BoxGeometry(.8, 3.2, .8).translate(0, 1.6, 0), hay: new THREE.CylinderGeometry(2.4, 2.4, 4, 12).rotateZ(Math.PI / 2),
      rock: new THREE.DodecahedronGeometry(1, 0), lamp: new THREE.CylinderGeometry(.35, .5, 15, 6).translate(0, 7.5, 0), arm: new THREE.BoxGeometry(5, .4, .4).translate(2.5, 15, 0), head: new THREE.BoxGeometry(1.8, .5, 1.1).translate(4.8, 14.7, 0),
      barn: new THREE.BoxGeometry(26, 16, 18).translate(0, 8, 0), tel: new THREE.CylinderGeometry(.35, .45, 17, 6).translate(0, 8.5, 0), bar: new THREE.BoxGeometry(.4, .4, 5).translate(0, 15.6, 0),
      egg, cane, lolly: new THREE.CylinderGeometry(1, 1, .5, 32).rotateX(Math.PI / 2).translate(0, 10, 0), stick: new THREE.CylinderGeometry(.25, .25, 10, 6).translate(0, 5, 0), donut: new THREE.TorusGeometry(1, .45, 14, 28).rotateX(Math.PI / 2), puff: new THREE.SphereGeometry(1, 14, 10), fencew: new THREE.BoxGeometry(8.2, .6, .35).translate(0, 2.4, 0), fencep: new THREE.BoxGeometry(.6, 3.4, .6).translate(0, 1.7, 0),
      rail: new THREE.BoxGeometry(4.3, .7, .25).translate(0, 2.2, 0), rpost: new THREE.BoxGeometry(.35, 2.4, .35).translate(0, 1.2, 0), curb: new THREE.BoxGeometry(4, .35, 1.2).translate(0, .18, 0), mtn,
    },
    mat: {
      b1: bm(2), b2: bm(5), b3: bm(9), white: std({ color: '#fff' }), flat: std({ color: '#fff', flatShading: true }), trunk: std({ color: '#6b4a2e' }), post: std({ color: '#8a6a44' }), hay: std({ color: '#d9b85a' }),
      lamp: std({ color: '#5a5f66', metalness: .5, roughness: .4 }), head: std({ color: '#fff7d6', emissive: '#ffd88a', emissiveIntensity: 0 }), barn: std({ color: '#a8352a' }), tel: std({ color: '#6e5638' }),
      egg: std({ vertexColors: true, roughness: .9 }), cane: std({ map: ct, roughness: .3 }), lollyR: std({ map: swirlTex('#ff4b9e'), roughness: .25 }), lollyB: std({ map: swirlTex('#4a8cff'), roughness: .25 }), stick: std({ color: '#fbf6ee' }), donut: std({ color: '#fff', roughness: .5 }), puff: std({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: .25 }), fence: std({ color: '#f7f4ee', roughness: .6 }),
      rail: std({ color: '#c9ccd0', metalness: .7, roughness: .3 }), curb: std({ color: '#fff' }), mtn: std({ vertexColors: true, flatShading: true, roughness: 1 }), wire: new THREE.LineBasicMaterial({ color: '#2a2a2a', transparent: true, opacity: .6 }),
    },
  };
  return RES;
}
function inst(parent, geo, mat, list, shadow = true) {
  if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((it, k) => { o.position.set(it.x, it.y, it.z); o.rotation.set(0, it.r || 0, 0); o.scale.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); if (it.c) m.setColorAt(k, c.set(it.c)); });
  m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); return m;
}
// placa voltada para quem vem na estrada
function sign(parent, s, lat, tex, w, h, y = 9, post = true) {
  const q = at(s), [x, z] = P(s, lat), g = new THREE.Group(); g.position.set(x, groundY(s, lat), z); g.rotation.y = -q.h - Math.PI / 2; parent.add(g);
  if (post) { const pp = new THREE.Mesh(RES.geo.lamp, RES.mat.lamp); pp.scale.set(.6, (y + h / 2) / 15, .6); g.add(pp); }
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, side: THREE.DoubleSide, roughness: .5 })); b.position.y = y; b.castShadow = true; g.add(b); return g;
}
function arch(parent, s, txt, col, chk) {
  const q = at(s), ga = new THREE.Group(), m = std({ color: col, roughness: .4, metalness: .3 });
  [-HW - 3, HW + 3].forEach(l => { const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 26, 2.4), m); p.position.set(0, 13, l); p.castShadow = true; ga.add(p); });
  const tx = signTex(txt, '#111', '#fff'), b = new THREE.Mesh(new THREE.BoxGeometry(2, 6, RW + 8), [m, m, m, m, std({ map: tx }), std({ map: tx })]); b.position.y = 25; b.castShadow = true; ga.add(b);
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(RW, 3), std({ map: checker(chk) })); cl.rotation.x = -Math.PI / 2; cl.rotation.z = Math.PI / 2; cl.position.y = .14; ga.add(cl);
  ga.position.set(q.x, q.y, q.z); ga.rotation.y = -q.h; parent.add(ga); return ga;
}

// distância (no chão) até a pista mais próxima, olhando o circuito inteiro
function roadDist(x, z) { const R = S.road; let b = 1e9; for (let i = 0; i < R.N; i += 3) { const d = (R.X[i] - x) ** 2 + (R.Z[i] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); }
// encolhe (ou tira) o que encostaria na pista
function fit(list, rad) { for (let k = list.length - 1; k >= 0; k--) { const it = list[k], r = rad(it), d = roadDist(it.x, it.z) - HW - 14; if (d < r) { if (d < r * .35 || d < 6) { list.splice(k, 1); continue; } const f = d / r; ['s', 'sx', 'sy', 'sz'].forEach(key => { if (it[key]) it[key] *= f; }); } } }
// grade da estrada: acha rápido o pedaço de pista mais perto de um ponto (para morros e objetos não invadirem outra parte)
function roadGrid() { const R = S.road; if (R.grid) return R.grid; const G = new Map(), C = 120; for (let i = 0; i < R.N; i += 2) { const k = Math.floor(R.X[i] / C) + ',' + Math.floor(R.Z[i] / C); let a = G.get(k); if (!a) G.set(k, a = []); a.push(i); } return (R.grid = G); }
function roadNear(x, z) { const G = roadGrid(), R = S.road, C = 120, cx = Math.floor(x / C), cz = Math.floor(z / C); let b = 1e18, bi = -1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = G.get((cx + i) + ',' + (cz + j)); if (a) for (const k of a) { const d = (R.X[k] - x) ** 2 + (R.Z[k] - z) ** 2; if (d < b) { b = d; bi = k; } } } return { d: Math.sqrt(b), i: bi }; }
// obstáculos sólidos (árvores, casas, pedras, postes...): colidem com todos os carrinhos
const SOLID = { trunk: () => 1.2, pine: it => (it.sx || 4) * .65, house: () => 7.5, barn: () => 11, b1: it => 13 * (it.sx || 1), b2: it => 14 * (it.sx || 1), b3: it => 15 * (it.sx || 1), rock: it => (it.s || 4) * .85, hay: () => 2.4, lamp: () => .7, tel: () => .7, post: () => .45, fencep: () => .45, rpost: () => .5, rail: () => 2.3, stick: it => .5 * (it.s || 1), cane: () => .9, donut: it => (it.s || 6) * 1.2, egg: it => (it.sx || 60) * .85, puff: it => it.y < 40 ? (it.sx || 40) * .85 : 0, barnX: () => 0 };
/* ---------------- um pedaço do cenário ---------------- */
function buildChunk(ci) {
  const R = S.road, rs = res(), g = new THREE.Group(), rnd = rng(S.st.seed * 7 + ci * 101 + 3), s0 = ci * CH, s1 = Math.min(s0 + CH, (R.N - 1) * DS), i0 = Math.round(s0 / DS), i1 = Math.round(s1 / DS);
  if (i1 <= i0) return g;
  // terreno
  const lats = [-240, -200, -160, -120, -90, -65, -48, -38, -32, -HW - 4.5, -HW - 1, -HW + 2, HW - 2, HW + 1, HW + 4.5, 32, 38, 48, 65, 90, 120, 160, 200, 240], nc = lats.length, step = 4;
  const pos = [], col = [], idx = []; let rows = 0;
  const ids = []; for (let i = i0; i < i1; i += step) ids.push(i); ids.push(i1);
  for (const ii of ids) { const s = ii * DS, b = at(s).b; lats.forEach(l => { const [x, z] = P(s, l); let y = groundY(s, l); if (Math.abs(l) > HW + 6) { const n = roadNear(x, z); if (n.i >= 0 && Math.abs(dS(n.i * DS, s)) > 120 && n.d < Math.abs(l) + 40) { const ry = R.Y[n.i] - .7; y = Math.min(y, lerp(ry, y, sstep(n.d, HW + 4, HW + 60))); } } pos.push(x, y, z); const c = groundCol(s, l, b, y); col.push(c.r, c.g, c.b); }); rows++; }
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < nc - 1; k++) { const a = r * nc + k, b = a + nc; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  const terr = new THREE.Mesh(tg, rs.terr); terr.receiveShadow = true; g.add(terr);
  // asfalto
  const rp = [], ru = [], ri = []; for (let k = i0; k <= i1; k++) { const s = k * DS; [-HW, HW].forEach((l, j) => { const [x, z] = P(s, l); rp.push(x, R.Y[k] + .06, z); ru.push(j, s / 64); }); if (k < i1) { const a = (k - i0) * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(ri); rg.computeVertexNormals();
  const bmid = at((s0 + s1) / 2).b, road = new THREE.Mesh(rg, bmid === 'arco' ? rs.roadArco : bmid === 'doce' ? rs.roadDoce : rs.road); road.receiveShadow = true; g.add(road);
  // objetos de cada paisagem
  const T = { egg: [], cane: [], lollyR: [], lollyB: [], stick: [], donut: [], puff: [], fencew: [], fencep: [], trunk: [], crown: [], pine: [], b1: [], b2: [], b3: [], house: [], roof: [], post: [], hay: [], rock: [], lamp: [], arm: [], head: [], barn: [], tel: [], bar: [], rail: [], rpost: [], curb: [], mtn: [] };
  const okSpot = (s, l) => !S.shops.some(m => Math.abs(m.s - s) < 70 && l > 0 && l < 80) && s > S.start0 + 20 && s < S.fin - 30;
  const HC = ['#e8d9b8', '#d98c5f', '#9cc0d8', '#e6e2d6', '#c96a4a', '#f2d27a', '#a8c99a', '#f0f0ea'];
  const wires = [];
  for (let s = Math.ceil(s0 / 9) * 9; s < s1; s += 9) {
    const q = at(s), b = q.b, crv = Math.abs(q.k) > 1 / 900;
    if (s % 55 < 9 && (b === 'campo' || b === 'vila')) { const l = -(HW + 13), [x, z] = P(s, l), y = groundY(s, l); T.tel.push({ x, y, z, r: -q.h }); T.bar.push({ x, y, z, r: -q.h }); wires.push([s, x, y + 15.6, z, q.h]); }
    if (b === 'serra' && crv) { for (let k = 0; k < 2; k++) { const ss = s + k * 4.5, qq = at(ss); [-1, 1].forEach(sd => { const l = sd * (HW + 5.5), [x, z] = P(ss, l), y = groundY(ss, l); T.rail.push({ x, y, z, r: -qq.h }); if (!k) T.rpost.push({ x, y, z }); const lc = sd * (HW + .9), [cx, cz] = P(ss, lc); T.curb.push({ x: cx, y: qq.y + .05, z: cz, r: -qq.h, c: (Math.floor(ss / 4.5) % 2) ? '#d8352a' : '#f4f4f4' }); }); } }
    for (const side of [-1, 1]) {
      const r = rnd();
      if (b === 'arco') {
        if (s % 8 < 9 && side) { const l = side * (HW + 5), [x, z] = P(s, l), y = groundY(s, l); T.fencep.push({ x, y, z }); T.fencew.push({ x, y, z, r: -q.h }); T.fencew.push({ x, y: y - 1.2, z, r: -q.h }); }
        if (s % 63 < 9) { const l = side * (160 + rnd() * 380), [x, z] = P(s, l), sx = 60 + rnd() * 120; T.egg.push({ x, y: groundY(s, Math.min(230, Math.abs(l)) * side) - sx * .25, z, sx, sy: sx * (1.25 + rnd() * .6), sz: sx * (.9 + rnd() * .3), r: rnd() * 6 }); }
        if (r < .03) { const l = side * (50 + rnd() * 140), [x, z] = P(s, l), k = rnd() < .5; T.stick.push({ x, y: groundY(s, l), z, s: 1 }); T[k ? 'lollyR' : 'lollyB'].push({ x, y: groundY(s, l), z, r: -q.h + Math.PI / 2, sx: 4, sy: 4, sz: 4 }); }
      } else if (b === 'doce') {
        if (s % 27 < 9) { const l = side * (HW + 6), [x, z] = P(s, l), y = groundY(s, l); T.cane.push({ x, y, z, r: -q.h + (side > 0 ? Math.PI : 0), s: 1.1 }); }
        if (r < .07) { const l = side * (45 + rnd() * 170), [x, z] = P(s, l), y = groundY(s, l), sc = 3 + rnd() * 4; T.stick.push({ x, y, z, s: sc / 4 * 1.2 }); T[rnd() < .5 ? 'lollyR' : 'lollyB'].push({ x, y: y + (sc / 4 * 1.2 - 1) * 10, z, r: -q.h + Math.PI / 2, sx: sc, sy: sc, sz: sc }); }
        else if (r < .1) { const l = side * (60 + rnd() * 160), [x, z] = P(s, l), sc = 6 + rnd() * 6; T.donut.push({ x, y: groundY(s, l) + sc * .4, z, s: sc, c: ['#ff8ac8', '#8a5a3a', '#ffe066', '#b8f0d8'][Math.floor(rnd() * 4)] }); }
        if (s % 54 < 9) { const l = side * (170 + rnd() * 380), [x, z] = P(s, l), sx = 40 + rnd() * 90; T.puff.push({ x, y: groundY(s, Math.min(230, Math.abs(l)) * side) - sx * .3, z, sx, sy: sx * 1.1, sz: sx, c: ['#ff9ad5', '#b8f0d8', '#ffe066', '#c8a6ff'][Math.floor(rnd() * 4)] }); }
      } else if (b === 'cidade') {
        if (s % 36 < 9) { const l = side * (HW + 6), [x, z] = P(s, l), y = groundY(s, l), rr = -q.h + (side > 0 ? Math.PI / 2 : -Math.PI / 2); T.lamp.push({ x, y, z }); T.arm.push({ x, y, z, r: rr }); T.head.push({ x, y, z, r: rr }); }
        if (s % 27 < 9) for (let row = 0; row < 3; row++) { const l = side * (64 + row * 55 + rnd() * 12); if (!okSpot(s, l)) continue; const [x, z] = P(s, l), h = row === 0 ? 30 + rnd() * 60 : 50 + rnd() * (row === 2 ? 210 : 120); const key = h < 55 ? 'b1' : h < 120 ? 'b2' : 'b3', base = { b1: 40, b2: 90, b3: 170 }[key]; T[key].push({ x, y: -1, z, r: -q.h, sx: .8 + rnd() * .5, sy: h / base, sz: .8 + rnd() * .5, c: ['#b9bcc4', '#8f9aa8', '#c8b9a0', '#7d8796', '#d6d6d0', '#9aa6b6', '#a7b8c4'][Math.floor(rnd() * 7)] }); }
        if (r < .12) { const l = side * (HW + 10), [x, z] = P(s, l), y = groundY(s, l); T.trunk.push({ x, y, z, s: .8 }); T.crown.push({ x, y: y + 8, z, s: 3.4, c: '#4b8a35' }); }
      } else if (b === 'vila') {
        if (s % 45 < 9 && r < .8) { const l = side * (42 + rnd() * 30); if (okSpot(s, l)) { const [x, z] = P(s, l), y = groundY(s, l); T.house.push({ x, y, z, r: -q.h, c: HC[Math.floor(rnd() * HC.length)] }); T.roof.push({ x, y: y + 10, z, r: -q.h + Math.PI / 4, c: rnd() < .6 ? '#a8452e' : '#6b5a4e' }); } }
        if (s % 45 < 9 && side > 0) { const l = HW + 7, [x, z] = P(s, l), y = groundY(s, l), rr = -q.h + Math.PI / 2; T.lamp.push({ x, y, z, sy: .8 }); T.arm.push({ x, y: y - 3, z, r: rr }); T.head.push({ x, y: y - 3, z, r: rr }); }
        if (r < .25) { const l = side * (75 + rnd() * 120), [x, z] = P(s, l), y = groundY(s, l); T.trunk.push({ x, y, z, s: 1 }); T.crown.push({ x, y: y + 9, z, s: 4 + rnd() * 3, c: rnd() < .5 ? '#3f7a2c' : '#4f8f34' }); }
      } else if (b === 'campo') {
        if (s % 12 < 9) { const l = side * 33, [x, z] = P(s, l); T.post.push({ x, y: groundY(s, l), z, r: -q.h }); }
        if (r < .05) { const l = side * (50 + rnd() * 120), [x, z] = P(s, l); T.hay.push({ x, y: groundY(s, l) + 2, z, r: rnd() * 3 }); }
        if (r > .955 && s % 180 < 9) { const l = side * (85 + rnd() * 80); if (okSpot(s, l)) { const [x, z] = P(s, l); T.barn.push({ x, y: groundY(s, l), z, r: -q.h + rnd() }); } }
        if (r > .7 && r < .8) { const l = side * (42 + rnd() * 180), [x, z] = P(s, l), y = groundY(s, l), sc = 4 + rnd() * 4; T.trunk.push({ x, y, z, s: 1 }); T.crown.push({ x, y: y + 9, z, s: sc, c: rnd() < .5 ? '#3f7a2c' : '#5a8a30' }); T.crown.push({ x: x + 1.5, y: y + 11, z, s: sc * .7, c: '#6aa03e' }); }
      } else {
        for (let k = 0; k < 2; k++) if (rnd() < .55) { const l = side * (38 + rnd() * 190), [x, z] = P(s, l); T.pine.push({ x, y: groundY(s, l), z, sx: 4 + rnd() * 3, sy: 14 + rnd() * 16, sz: 4 + rnd() * 3, c: rnd() < .5 ? '#2f5a2a' : '#3b6b32' }); }
        if (rnd() < .08) { const l = side * (34 + rnd() * 60), [x, z] = P(s, l); T.rock.push({ x, y: groundY(s, l), z, s: 3 + rnd() * 5, r: rnd() * 6, c: '#8a8a80' }); }
      }
    }
  }
  // nuvens fofas (mundo doce) e montanhas distantes
  if (S.st.loop) for (let k = 0; k < 7; k++) { const s = s0 + rnd() * CH, side = rnd() < .5 ? -1 : 1, [x, z] = P(s, side * (350 + rnd() * 1300)), y = 230 + rnd() * 260, sz = 30 + rnd() * 40; for (let j = 0; j < 6; j++) T.puff.push({ x: x + (j - 2.5) * sz * .7, y: y + Math.sin(j * 1.7) * sz * .3, z: z + Math.cos(j * 2.3) * sz * .3, s: sz * (.6 + .5 * Math.sin(j * 1.3 + k)) + sz * .4, c: '#ffffff' }); }
  if (!S.st.loop) for (let k = 0; k < 4; k++) { const s = s0 + rnd() * CH, side = rnd() < .5 ? -1 : 1, [x, z] = P(s, side * (650 + rnd() * 1700)), big = S.road.A[at(s).i] > 12 ? 1.5 : 1; T.mtn.push({ x, y: -2, z, sx: (260 + rnd() * 420) * big, sy: (110 + rnd() * 330) * big, sz: (260 + rnd() * 420) * big, r: rnd() * 6 }); }
  // nada pode ficar em cima de outra parte da pista (morros, árvores, casas)
  T.mtn = T.mtn.filter(it => roadDist(it.x, it.z) - HW - 20 > Math.max(it.sx, it.sz) * .62);
  const pair = (A, B) => { const own = B.map(b => A.find(a => Math.abs(a.x - b.x) < 3 && Math.abs(a.z - b.z) < 3) || null); return own; };
  const crownOwner = pair(T.trunk, T.crown), roofOwner = pair(T.house, T.roof);
  ['trunk', 'pine', 'house', 'barn', 'b1', 'b2', 'b3', 'rock', 'hay', 'egg', 'puff', 'donut'].forEach(k => { const rf = SOLID[k]; T[k] = T[k].filter(it => { const r = Math.max(1, rf(it) || (it.sx || 4)); const n = roadNear(it.x, it.z); return n.i < 0 || n.d > HW + 1.5 + r; }); });
  T.crown = T.crown.filter((c, i) => !crownOwner[i] || T.trunk.includes(crownOwner[i])); T.roof = T.roof.filter((c, i) => !roofOwner[i] || T.house.includes(roofOwner[i]));
  const obs = []; Object.keys(SOLID).forEach(k => (T[k] || []).forEach(it => { const r = SOLID[k](it); if (!r) return; const n = roadNear(it.x, it.z); if (n.i < 0 || n.d > HW + 60 + r) return; const os = n.i * DS, q = at(os), l = -(it.x - q.x) * Math.sin(q.h) + (it.z - q.z) * Math.cos(q.h); obs.push({ s: os, l, r }); }));
  S.obs.set(ci, obs);
  const G = rs.geo, M = rs.mat;
  if (S.loop) { fit(T.egg, it => it.sx * 1.02); fit(T.puff, it => (it.sx || it.s) * 1.02); fit(T.donut, it => it.s * 1.5); fit(T.lollyR, it => it.sx * 1.1); fit(T.lollyB, it => it.sx * 1.1); fit(T.stick, it => 1); fit(T.trunk, it => 2); fit(T.crown, it => (it.s || 4)); }
  inst(g, G.egg, M.egg, T.egg, false); inst(g, G.cane, M.cane, T.cane); inst(g, G.stick, M.stick, T.stick); inst(g, G.lolly, M.lollyR, T.lollyR); inst(g, G.lolly, M.lollyB, T.lollyB); inst(g, G.donut, M.donut, T.donut); inst(g, G.puff, M.puff, T.puff, false); inst(g, G.fencew, M.fence, T.fencew, false); inst(g, G.fencep, M.fence, T.fencep, false);
  inst(g, G.b1, M.b1, T.b1); inst(g, G.b2, M.b2, T.b2); inst(g, G.b3, M.b3, T.b3);
  inst(g, G.house, M.white, T.house); inst(g, G.roof, M.flat, T.roof); inst(g, G.trunk, M.trunk, T.trunk); inst(g, G.crown, M.flat, T.crown); inst(g, G.pine, M.flat, T.pine);
  inst(g, G.post, M.post, T.post, false); inst(g, G.hay, M.hay, T.hay); inst(g, G.rock, M.flat, T.rock); inst(g, G.lamp, M.lamp, T.lamp, false); inst(g, G.arm, M.lamp, T.arm, false); inst(g, G.head, M.head, T.head, false);
  inst(g, G.barn, M.barn, T.barn); inst(g, G.tel, M.tel, T.tel, false); inst(g, G.bar, M.tel, T.bar, false); inst(g, G.rail, M.rail, T.rail, false); inst(g, G.rpost, M.rail, T.rpost, false); inst(g, G.curb, M.curb, T.curb, false); inst(g, G.mtn, M.mtn, T.mtn, false);
  // fios entre os postes, com barriga
  if (wires.length > 1) { const wp = []; for (let k = 0; k < wires.length - 1; k++) { const [, x1, y1, z1, h1] = wires[k], [, x2, y2, z2] = wires[k + 1]; for (const o of [-2, 0, 2]) { const ox = -Math.sin(h1) * o, oz = Math.cos(h1) * o, mx = (x1 + x2) / 2 + ox, mz = (z1 + z2) / 2 + oz, my = (y1 + y2) / 2 - 1.6; wp.push(x1 + ox, y1, z1 + oz, mx, my, mz, mx, my, mz, x2 + ox, y2, z2 + oz); } } const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); g.add(new THREE.LineSegments(wg, M.wire)); }
  // placas, pórticos, mecânicos, rampas de turbo, itens
  S.signs.filter(x => x.s >= s0 && x.s < s1).forEach(x => x.make(g));
  S.shops.filter(m => m.s >= s0 && m.s < s1).forEach(m => shopMesh(g, m));
  S.pads.filter(p => p.s >= s0 && p.s < s1).forEach(p => padMesh(g, p));
  S.items.filter(it => it.s >= s0 && it.s < s1 && !it.taken).forEach(it => itemMesh(g, it));
  S.ramps.filter(rp => rp.s >= s0 && rp.s < s1).forEach(rp => { const q = at(rp.s), m = new THREE.Mesh(new THREE.BoxGeometry(14, 2, 9).translate(0, 1, 0), std({ map: checker('#e0302a') })); const pa = m.geometry.attributes.position; for (let k = 0; k < pa.count; k++) if (pa.getX(k) < 0) pa.setY(k, 0); pa.needsUpdate = true; m.geometry.computeVertexNormals(); const [x, z] = P(rp.s, rp.lat); m.position.set(x, q.y + .05, z); m.rotation.y = -q.h; m.castShadow = true; g.add(m); });
  if (S.start0 >= s0 && S.start0 < s1) arch(g, S.start0 - 6, S.loop ? 'LARGADA · CHEGADA' : 'LARGADA', S.loop ? '#ff4b9e' : '#e0302a');
  if (!S.loop && S.fin >= s0 && S.fin < s1) arch(g, S.fin, 'CHEGADA', '#e0302a');
  S.cps.filter(c => c.s >= s0 && c.s < s1).forEach(c => arch(g, c.s, `CHECKPOINT ${c.k + 1}`, '#2a6fd1', '#2a6fd1'));
  return g;
}
function shopMesh(g0, m) {
  const q = at(m.s), sg = new THREE.Group(); sg.position.set(q.x, q.y, q.z); sg.rotation.y = -q.h; g0.add(sg);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), std({ map: canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#4e4e4e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c230'; for (let x = -40; x < w; x += 40) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 20, h); c.lineTo(x + 60, 0); c.lineTo(x + 40, 0); c.fill(); } c.fillStyle = '#222'; c.fillRect(30, 30, w - 60, h - 60); c.fillStyle = '#fff'; c.font = 'bold 60px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔧 PARE AQUI', w / 2, h / 2); }) }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, .14, HW + 9); sg.add(pad);
  const bld = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 22), std({ color: '#e7e2d6' })); bld.position.set(0, 8, HW + 35); bld.castShadow = true; sg.add(bld);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(44, 1.2, 26), std({ color: '#c8202a' })); roof.position.set(0, 16.6, HW + 35); sg.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(26, 11), std({ color: '#2b3038' })); door.position.set(0, 5.5, HW + 23.9); door.rotation.y = Math.PI; sg.add(door);
  const sgn = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), std({ map: signTex('MECÂNICA 🔧', '#c8202a'), side: THREE.DoubleSide })); sgn.position.set(0, 20, HW + 23.6); sgn.rotation.y = Math.PI; sg.add(sgn);
}
let padTex = null;
function padMesh(g, p) {
  padTex = padTex || canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff7a1a'; for (let k = 0; k < 3; k++) { const y = 40 + k * 70; c.beginPath(); c.moveTo(14, y + 40); c.lineTo(64, y); c.lineTo(114, y + 40); c.lineTo(114, y + 62); c.lineTo(64, y + 22); c.lineTo(14, y + 62); c.fill(); } });
  const q = at(p.s), [x, z] = P(p.s, p.lat), m = new THREE.Mesh(new THREE.PlaneGeometry(10, 16), std({ map: padTex, emissive: '#ff7a1a', emissiveMap: padTex, emissiveIntensity: 1.2, transparent: true })); m.rotation.x = -Math.PI / 2; m.rotation.z = -q.h - Math.PI / 2; m.position.set(x, q.y + .12, z); g.add(m);
}
const ITEMS = { caixa: ['🎁', '#ff6bd5', ''], kit: ['🔧', '#2f9a55', 'Kit de conserto +35'], nitro: ['🔥', '#ff7a1a', 'Nitro cheio!'], passe: ['🚔', '#2a6fd1', 'Passe livre: a polícia te ignora por 45 s'], moedas: ['🪙', '#f2c230', '+40 moedas'] };
const itemTex = {};
let qTex = null;
function itemMesh(g, it) {
  if (it.k === 'caixa') { qTex = qTex || canvasTex(128, 128, (c) => { const gr = c.createLinearGradient(0, 0, 128, 128); ['#ff4b6e', '#ffd93d', '#6be36b', '#3dd6e0', '#9b6bff'].forEach((cc, k) => gr.addColorStop(k / 4, cc)); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(8, 8, 112, 112); c.fillStyle = '#fff'; c.font = 'bold 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#5a2a8a'; c.strokeText('?', 64, 70); c.fillText('?', 64, 70); });
    const [x, z, q] = P(it.s, it.lat), m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), new THREE.MeshStandardMaterial({ map: qTex, emissive: '#ffffff', emissiveMap: qTex, emissiveIntensity: .45, transparent: true, opacity: .92, roughness: .2 })); m.position.set(x, q.y + 3.2, z); m.castShadow = true; g.add(m); it.mesh = m; it.ring = m; return; }
  const I = ITEMS[it.k], tx = itemTex[it.k] || (itemTex[it.k] = emojiTex(I[0], I[1])), [x, z, q] = P(it.s, it.lat);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false })); sp.scale.set(5, 5, 1); sp.position.set(x, q.y + 3.6, z); g.add(sp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, .25, 8, 24), std({ color: I[1], emissive: I[1], emissiveIntensity: 1.5 })); ring.rotation.x = Math.PI / 2; ring.position.set(x, q.y + .5, z); g.add(ring);
  it.mesh = sp; it.ring = ring;
}

/* ---------------- céu com nuvens, chuva ---------------- */
function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(-.6, .35, -.3).normalize() }, cloud: { value: .3 }, t: { value: 0 } },
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform vec3 top,hor,sunC,sunDir;uniform float cloud,t;varying vec3 vD;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}
      void main(){float h=vD.y;vec3 c=mix(hor,top,smoothstep(0.,.5,h));c=mix(c,hor*.92,smoothstep(0.,-.08,h));
        float sd=max(dot(vD,sunDir),0.);c+=sunC*(pow(sd,900.)*3.+pow(sd,12.)*.22)*(1.-cloud*.7);
        if(h>0.){vec2 uv=vD.xz/(h+.1)*.9+vec2(t*.006,t*.002);float n=fbm(uv*1.3);float cv=smoothstep(.72-cloud*.42,1.02-cloud*.4,n)*smoothstep(0.,.18,h);
          vec3 cc=mix(vec3(1.),hor*.8,.25+cloud*.45)+sunC*pow(sd,4.)*.15;c=mix(c,cc,cv*.9);}
        gl_FragColor=vec4(c,1.);}` });
  const d = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), m); d.renderOrder = -10; d.frustumCulled = false; return d;
}
function rainInit() {
  const n = 1600, p = new Float32Array(n * 6); for (let k = 0; k < n; k++) { const x = (Math.random() - .5) * 120, y = Math.random() * 60, z = (Math.random() - .5) * 120; p.set([x, y, z, x + .3, y - 2.2, z], k * 6); }
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const r = new THREE.LineSegments(gm, new THREE.LineBasicMaterial({ color: '#cdd8e4', transparent: true, opacity: 0, depthWrite: false })); r.frustumCulled = false; return r;
}

/* ---------------- veículos do trânsito ---------------- */
const VT = { carro: { L: 7.4, W: 3.1, v: [44, 60] }, van: { L: 9, W: 3.6, v: [40, 54] }, caminhao: { L: 17, W: 4.4, v: [30, 42] }, onibus: { L: 21, W: 4.4, v: [34, 46] }, trator: { L: 8.5, W: 4.2, v: [11, 16] }, policia: { L: 7.4, W: 3.1, v: [70, 90] }, vaca: { L: 5.2, W: 2.4, v: [0, 0] } };
const VCOL = ['#c8202a', '#2b5fb8', '#f2f2f2', '#1b1b1f', '#7a8088', '#e8781e', '#2f9a4c', '#f2c230', '#6a3fa0'];
const GEO = {}; const geo = (k, f) => GEO[k] || (GEO[k] = f());
function wheel(r, w) { const m = new THREE.Mesh(geo('w' + r + w, () => new THREE.CylinderGeometry(r, r, w, 14).rotateX(Math.PI / 2)), geo('wm', () => std({ color: '#151515', roughness: .7 }))); m.castShadow = true; return m; }
function vehicle(type, rnd) {
  const g = new THREE.Group(), c = VCOL[Math.floor(rnd() * VCOL.length)];
  if (type === 'carro' || type === 'policia') { const o = toyCar(type === 'policia' ? '#f4f4f4' : c, type === 'policia' ? '#1b1b1f' : '#ffffff', type === 'policia' ? '190' : String(Math.floor(rnd() * 90 + 10))); g.add(o); if (type === 'policia') { const bar = new THREE.Group(); [['#ff2a2a', -.5], ['#2a6aff', .5]].forEach(([cc, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.7, .35, .9), new THREE.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 2 })); l.position.set(-.3, 2.4, z); bar.add(l); }); g.add(bar); g.userData.bar = bar; } return g; }
  const box = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std({ color: col, roughness: .5, metalness: .2 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (type === 'van') { box(9, 3.6, 3.6, c, 0, 2.6, 0); box(2.2, 1.6, 3.4, '#1a2230', 3.5, 3.4, 0); [-3, 3].forEach(x => [-1, 1].forEach(k => { const w = wheel(.8, .6); w.position.set(x, .8, k * 1.7); g.add(w); })); }
  else if (type === 'caminhao') { box(4, 4.4, 4.2, c, 6.2, 3.2, 0); box(1.2, 1.8, 4, '#1a2230', 8.1, 4.4, 0); box(12, 6, 4.4, '#e6e6e0', -2, 4.2, 0); [-6.5, -4, 2, 6.5].forEach(x => [-1, 1].forEach(k => { const w = wheel(1, .8); w.position.set(x, 1, k * 2); g.add(w); })); }
  else if (type === 'onibus') { box(21, 6.2, 4.4, rnd() < .5 ? '#f2c230' : '#2b7a5a', 0, 4, 0); box(19, 1.6, 4.5, '#1a2230', 0, 5, 0); [-7, 7].forEach(x => [-1, 1].forEach(k => { const w = wheel(1.1, .8); w.position.set(x, 1.1, k * 2); g.add(w); })); }
  else if (type === 'trator') { box(5, 2.6, 2.6, '#2f8a3a', 1.2, 2.4, 0); box(2.6, 3.4, 3, '#2f8a3a', -1.6, 4.4, 0); box(2.2, .3, 3.6, '#f2c230', -1.6, 6.2, 0); const b = wheel(2.4, 1.2); b.position.set(-2.2, 2.4, 2.1); g.add(b); const b2 = b.clone(); b2.position.z = -2.1; g.add(b2); [-1, 1].forEach(k => { const w = wheel(1.1, .8); w.position.set(3, 1.1, k * 1.8); g.add(w); }); }
  else if (type === 'vaca') { box(4.2, 2.4, 2, '#f4f4f0', 0, 3.2, 0); box(1.8, 1.4, 1.3, '#f4f4f0', 2.6, 3.8, 0); box(1.4, 1, 2.05, '#1b1b1b', -.6, 3.4, 0); box(1, .9, 2.05, '#1b1b1b', 1.1, 3.9, 0); [[-1.5, -.7], [-1.5, .7], [1.5, -.7], [1.5, .7]].forEach(([x, z]) => box(.5, 2, .5, '#e6e2da', x, 1, z)); box(.6, .5, 1.36, '#e7a4a4', 3.5, 3.4, 0); }
  return g;
}
function addTraffic(type, s, lat, dir, v) {
  const o = vehicle(type, S.rnd); S.g.add(o); const T = VT[type];
  const t = { type, o, s, lat, dir, v: v ?? (T.v[0] + S.rnd() * (T.v[1] - T.v[0])), L: T.L, W: T.W, laneT: lat, hp: type === 'policia' ? 70 : 999 };
  S.traf.push(t); return t;
}
function removeTraffic(t) { S.g.remove(t.o); const keep = Object.values(GEO); t.o.traverse(m => { if (m.isMesh && !keep.includes(m.geometry)) m.geometry.dispose(); }); S.traf.splice(S.traf.indexOf(t), 1); }

/* ---------------- faíscas e fumaça ---------------- */
function fxInit() {
  const n = 900, gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); gp.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const dot = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const pts = new THREE.Points(gp, new THREE.PointsMaterial({ size: .8, map: dot, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; S.g.add(pts);
  S.fx = { pts, n, p: Array.from({ length: n }, () => ({ t: 0 })), k: 0 };
}
function emit(x, y, z, n, col, spd = 20, life = .6) { const F = S.fx; for (let i = 0; i < n; i++) { const p = F.p[F.k = (F.k + 1) % F.n]; Object.assign(p, { g: 30, x, y, z, vx: (Math.random() - .5) * spd, vy: Math.random() * spd * .8, vz: (Math.random() - .5) * spd, t: life * (.6 + Math.random() * .6), c: col }); } }
const CONF = ['#ff4b6e', '#ffd93d', '#6be36b', '#3dd6e0', '#4a8cff', '#ff6bd5', '#ffffff'];
function confetti(x, y, z, n) { const F = S.fx; for (let i = 0; i < n; i++) { const p = F.p[F.k = (F.k + 1) % F.n]; Object.assign(p, { x: x + (Math.random() - .5) * 8, y, z: z + (Math.random() - .5) * 8, vx: (Math.random() - .5) * 26, vy: 10 + Math.random() * 22, vz: (Math.random() - .5) * 26, t: 1.6 + Math.random() * 1.4, c: CONF[i % CONF.length], g: 9 }); } }
function exhaust(c) { const fx_ = Math.cos(c.h), fz_ = Math.sin(c.h), bx = c.x - fx_ * CAR_L * .52, bz = c.z - fz_ * CAR_L * .52, F = S.fx;
  for (const sd of [-1, 1]) { const ex = bx - fz_ * sd * .7, ez = bz + fx_ * sd * .7; let p = F.p[F.k = (F.k + 1) % F.n]; Object.assign(p, { x: ex, y: c.y + 1.1, z: ez, vx: -fx_ * 14 + (Math.random() - .5) * 3, vy: 1 + Math.random() * 2, vz: -fz_ * 14 + (Math.random() - .5) * 3, t: .12 + Math.random() * .1, c: Math.random() < .5 ? '#ffb02e' : '#ff5a1a', g: -6 });
    const wx = c.x - fx_ * CAR_L * .3 - fz_ * sd * CAR_W * .5, wz = c.z - fz_ * CAR_L * .3 + fx_ * sd * CAR_W * .5; p = F.p[F.k = (F.k + 1) % F.n]; Object.assign(p, { x: wx, y: c.y + .3, z: wz, vx: -fx_ * 20 + (Math.random() - .5) * 8, vy: 3 + Math.random() * 6, vz: -fz_ * 20 + (Math.random() - .5) * 8, t: .25 + Math.random() * .2, c: Math.random() < .6 ? '#6fd8ff' : '#ffffff', g: 30 }); } }
function fxStep(dt) {
  const F = S.fx, pa = F.pts.geometry.attributes.position, ca = F.pts.geometry.attributes.color, c = new THREE.Color();
  F.p.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= (p.g ?? 30) * dt; if (p.g === 9) { p.vx *= .985; p.vz *= .985; p.vy = Math.max(p.vy, -9); } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; c.set(p.c); pa.setXYZ(i, p.x, p.y, p.z); ca.setXYZ(i, c.r, c.g, c.b); } else pa.setXYZ(i, 0, -999, 0); });
  pa.needsUpdate = true; ca.needsUpdate = true;
}

/* ---------------- planejar a fase: placas, mecânicos, checkpoints, turbos, itens ---------------- */
function plan(st) {
  const R = S.road, L = S.fin, rnd = rng(st.seed + 7);
  // checkpoints: 1 a 2 nas curtas; a cada 2 km nas longas
  const Lp = S.loop ? S.road.L - 60 : L;
  S.cps = []; const cpn = S.loop ? 0 : st.km <= 3 ? 1 : st.km <= 6 ? 2 : Math.floor(st.km / 2) - (st.km % 2 ? 0 : 1);
  for (let k = 0; k < cpn; k++) S.cps.push({ k, s: S.start0 + (L - S.start0) * (k + 1) / (cpn + 1) });
  const shopEvery = st.km <= 6 ? 1.1 : 3, nm = Math.max(1, Math.round(st.km / shopEvery));
  S.shops = []; if (!S.loop) for (let k = 0; k < nm; k++) { let s = S.start0 + (L - S.start0) * (k + .55) / (nm + .2); if (S.cps.some(c => Math.abs(c.s - s) < 150)) s += 220; S.shops.push({ s }); }
  S.ramps = []; for (let s = S.start0 + 450; s < Lp - 220; s += 420 + rnd() * 600) { const b = at(s).b; if (b === 'campo' || b === 'serra' || b === 'arco') S.ramps.push({ s, lat: LANES[Math.floor(rnd() * 2)] }); }
  S.pads = []; for (let s = S.start0 + 300; s < Lp - 150; s += (S.loop ? 300 : 520) + rnd() * (S.loop ? 260 : 520)) { if (S.ramps.some(r => Math.abs(r.s - s) < 80)) continue; const lat = LANES[Math.floor(rnd() * 2)]; S.pads.push({ s, lat }); if (rnd() < .4) S.pads.push({ s: s + 22, lat }); }
  S.items = []; if (S.loop) { for (let s = S.start0 + 260; s < Lp - 80; s += 520 + rnd() * 300) [-LANES[1], -LANES[0], LANES[0], LANES[1]].forEach(lat => S.items.push({ s, lat, k: 'caixa' })); } else for (let s = S.start0 + 380; s < L - 120; s += 780 + rnd() * 700) { const r = rnd(), k = r < .32 ? 'kit' : r < .6 ? 'nitro' : r < .78 && st.cops ? 'passe' : 'moedas'; S.items.push({ s, lat: (rnd() < .8 ? 1 : -1) * LANES[Math.floor(rnd() * 2)], k }); }
  // placas: curva perigosa, vacas, entrada de cidade, km, distância para a chegada, mecânico, checkpoint
  const sg = S.signs = [];
  const curve = diamondTex(g => { g.lineWidth = 16; g.beginPath(); g.moveTo(108, 190); g.lineTo(108, 130); g.quadraticCurveTo(108, 92, 150, 82); g.stroke(); g.beginPath(); g.moveTo(140, 56); g.lineTo(184, 82); g.lineTo(140, 108); g.fill(); });
  const curveL = diamondTex(g => { g.lineWidth = 16; g.beginPath(); g.moveTo(148, 190); g.lineTo(148, 130); g.quadraticCurveTo(148, 92, 106, 82); g.stroke(); g.beginPath(); g.moveTo(116, 56); g.lineTo(72, 82); g.lineTo(116, 108); g.fill(); });
  const cowT = diamondTex(g => { g.font = '96px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🐄', 128, 134); });
  let inCurve = false, lastCow = -9999;
  for (let i = 0; i < R.N - 1; i++) { const s = i * DS, k = R.K[i]; if (!inCurve && Math.abs(k) > 1 / 650 && s > S.start0 + 150 && s < L - 60) { inCurve = true; const sk = k; sg.push({ s: s - 170, make: g => sign(g, s - 170, HW + 6, sk > 0 ? curve : curveL, 6, 6, 6) }); } else if (Math.abs(k) < 1 / 2000) inCurve = false;
    if (at(s).b === 'campo' && s - lastCow > 1600 && s > S.start0 + 300 && s < L - 200) { lastCow = s; sg.push({ s, make: g => sign(g, s, HW + 6, cowT, 6, 6, 6) }); } }
  S.segs.forEach(seg => { if (seg.name && seg.s0 > S.start0 && seg.s0 < L - 100) { const s = seg.s0 + 10; sg.push({ s, make: g => { sign(g, s, HW + 7, signTex(seg.name, '#1f6b3a', '#fff', seg.bio === 'cidade' ? 'Bem-vindo! Devagar 60' : 'Vila · cuidado'), 16, 5, 9); } }); } });
  if (!S.loop) for (let k = 1; k * 1000 / U2M < L - 60; k++) { const s = k * 1000 / U2M; if (s < S.start0) continue; sg.push({ s, make: g => { const tx = canvasTex(128, 192, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f6b3a'; c.fillRect(0, 0, w, 40); c.fillStyle = '#fff'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('KM', 64, 30); c.fillStyle = '#111'; c.font = 'bold 72px Arial'; c.fillText(String(k), 64, 130); }); sign(g, s, -(HW + 5), tx, 1.6, 2.4, 1.4, false); } }); }
  if (st.km >= 10) for (let k = 5; k < st.km; k += 5) { const s = L - k * 1000 / U2M; if (s < S.start0 + 100) continue; sg.push({ s, make: g => sign(g, s, HW + 8, signTex(`🏁 Chegada ${k} km`, '#1f4fa0'), 14, 4.4, 10) }); }
  S.shops.forEach(m => sg.push({ s: m.s - 320, make: g => sign(g, m.s - 320, HW + 6, signTex('🔧 MECÂNICA 200 m', '#1f6b3a'), 14, 4.4, 9) }));
  S.cps.forEach(c => sg.push({ s: c.s - 470, make: g => sign(g, c.s - 470, HW + 6, signTex(`CHECKPOINT ${c.k + 1}`, '#2a6fd1', '#fff', '300 m'), 14, 4.4, 9) }));
}

/* ---------------- começar uma fase ---------------- */
export function start(stageI, cars, deps, fromCp) {
  const base0 = () => fromCp && S.cps && S.cps[fromCp.k] ? S.cps[fromCp.k].s : 120;
  clear(); D = deps; const st = STAGES[stageI]; S.on = true; S.i = stageI; S.st = st; S.rnd = rng(st.seed + 99); S.loop = !!st.loop; S.laps = st.loop ? Math.max(1, deps.laps || 3) : 0;
  S.obs = new Map(); S.road = genRoad(st); S.start0 = 120; S.fin = S.loop ? S.start0 + S.laps * S.road.L : S.road.L + 60; S.lapMe = 1; S.burst = 0; S.traf = []; S.finishers = []; S.t = fromCp ? fromCp.t || 0 : 0; S.over = null; S.copT = 0; S.cowT = 0; S.cpk = fromCp ? fromCp.k : -1; S.seg = null; S.chunks = new Map();
  plan(st);
  S.g = new THREE.Group(); W.root.add(S.g); fxInit();
  S.sky = skyDome(); W.scene.add(S.sky); S.rain = rainInit(); W.scene.add(S.rain);
  S.save = { bg: W.scene.background, bgb: W.scene.backgroundBlurriness, bgi: W.scene.backgroundIntensity, fog: W.scene.fog, far: W.cam.far, sun: W.sun.position.clone(), sunI: W.sun.intensity, sunC: W.sun.color.clone(), hemi: W.hemi.intensity, sc: (({ left, right, top, bottom, near, far }) => ({ left, right, top, bottom, near, far }))(W.sun.shadow.camera), env: W.scene.environmentIntensity };
  W.scene.background = new THREE.Color('#cddbe4'); W.scene.backgroundBlurriness = 0; W.scene.fog = new THREE.Fog('#cddbe4', 900, 3800); W.cam.far = 4200; W.cam.updateProjectionMatrix();
  Object.assign(W.sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 700 }); W.sun.shadow.camera.updateProjectionMatrix();
  S.tod = deps.tod || 'auto'; S.wx = withTod(CLIMA[segAt(base0()).clima], base0()); applyWeather(1);
  // farol do jogador (aparece à noite)
  S.hl = new THREE.SpotLight('#fff1cf', 0, 190, .55, .55, 1.1); S.hl.castShadow = false; W.scene.add(S.hl); W.scene.add(S.hl.target);
  AU.setTheme('estrada');
  // largada (ou checkpoint): o jogador no meio do pelotão
  const base = fromCp ? S.cps[fromCp.k].s + 12 : S.start0; S.cars = cars; const rage = deps.rage || [];
  cars.forEach((c, k) => {
    const slot = c.me ? Math.min(3, cars.length - 1) : k <= Math.min(3, cars.length - 1) ? k - 1 : k, row = Math.floor(slot / 2), lane = LANES[slot % 2];
    const s = fromCp ? base + (c.me ? 0 : (S.rnd() - .45) * 260) : base - 14 - row * 13;
    Object.assign(c, { s, lat: lane, latV: 0, v: fromCp ? 30 : 0, hp: c.me && fromCp ? Math.max(60, fromCp.hp || 60) : 100, spinT: 0, jy: 0, jv: 0, air: false, done: false, wreck: false, cd: 0, punchT: 0, side: 0, finishT: 0, prog: 0, laneT: lane, wrecks: 0, fy: 0, out: false, repT: 0, freeT: 0, padT: 0, angry: rage.includes(c.id), aggr: c.me ? 0 : .35 + S.rnd() * .45 + (rage.includes(c.id) ? .6 : 0) });
    if (!c.me) c.skill = .8 + S.rnd() * .14 + Math.min(8, stageI) * .012 + (c.angry ? .04 : 0);
    place(c, 0);
  });
  stream(base, 99);
  if (st.traf > 0) for (let k = 0; k < 8; k++) spawnTraffic(base + 150 + k * 110);
  if (S.loop) { const fl = new THREE.Mesh(new THREE.CircleGeometry(9000, 64), std({ color: st.bio[0] === 'doce' ? '#f7c3da' : '#79c94a', roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.3; fl.receiveShadow = true; S.g.add(fl); }
  // visual de desenho animado no mundo doce: cores vivas, brilho e linhas de velocidade
  W.grade = S.loop ? { sat: 1.16, glow: .3, vig: .14, grain: 0 } : null;
}
export function clear() {
  if (!S.g) { S.on = false; return; }
  S.chunks && S.chunks.forEach(g => dropChunk(g)); S.chunks = null;
  W.root.remove(S.g); S.g.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); });
  if (S.sky) { W.scene.remove(S.sky); S.sky.geometry.dispose(); S.sky = null; } if (S.rain) { W.scene.remove(S.rain); S.rain.geometry.dispose(); S.rain = null; }
  if (S.save) { W.scene.background = S.save.bg; W.scene.backgroundBlurriness = S.save.bgb; W.scene.backgroundIntensity = S.save.bgi; W.scene.fog = S.save.fog || null; W.cam.far = S.save.far; W.cam.updateProjectionMatrix(); W.sun.position.copy(S.save.sun); W.sun.target.position.set(0, 0, 0); W.sun.target.updateMatrixWorld(); W.sun.intensity = S.save.sunI; W.sun.color.copy(S.save.sunC); W.hemi.intensity = S.save.hemi; W.scene.environmentIntensity = S.save.env; Object.assign(W.sun.shadow.camera, S.save.sc); W.sun.shadow.camera.updateProjectionMatrix(); }
  AU.weather(0); AU.setTheme('quarto'); W.grade = null; W.speed = 0;
  if (S.hl) { W.scene.remove(S.hl); W.scene.remove(S.hl.target); S.hl.dispose && S.hl.dispose(); S.hl = null; }
  S.g = null; S.on = false; S.loop = false; PJ = []; S.traf = []; S.save = null;
}
function dropChunk(g) { W.root.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !Object.values(RES ? RES.geo : {}).includes(o.geometry) && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== padTex && !Object.values(itemTex).includes(o.material.map) && o.material.map.isCanvasTexture && o.material.map.image && o.material.map.image.width <= 512 && !(RES && RES.road.map === o.material.map)) { if (!o.isSprite) o.material.map.dispose(); } }); }
// monta os pedaços à frente e desmonta os que ficaram para trás
function stream(s, max = 1) {
  if (S.loop) { const nC = Math.ceil(S.road.L / CH); let b = 0; for (let ci = 0; ci < nC && b < max; ci++) if (!S.chunks.has(ci)) { const g = buildChunk(ci); W.root.add(g); S.chunks.set(ci, g); b++; } return; }
  const a = Math.max(0, Math.floor((s - 500) / CH)), b = Math.floor(Math.min(S.fin + 200, s + AHEAD) / CH);
  S.chunks.forEach((g, ci) => { if (ci < a - 1 || ci > b + 1) { dropChunk(g); S.chunks.delete(ci); S.obs.delete(ci); } });
  let built = 0; for (let ci = a; ci <= b && built < max; ci++) if (!S.chunks.has(ci)) { const g = buildChunk(ci); W.root.add(g); S.chunks.set(ci, g); built++; }
}

/* ---------------- clima ---------------- */
const CK = ['fogN', 'fogF', 'sun', 'hemi', 'cloud', 'rain', 'wet', 'grip', 'glow', 'night'], CC = ['fog', 'top', 'hor', 'sunC'];
function applyWeather(k) {
  const X = S.wx; if (!X) return;
  W.scene.fog.near = X.fogN; W.scene.fog.far = X.fogF; W.scene.fog.color.set(X.fog); W.scene.background.set(X.hor);
  W.sun.intensity = X.sun; W.sun.color.set(X.sunC); W.hemi.intensity = X.hemi; W.scene.environmentIntensity = (.45 + X.hemi * .2) * (1 - (X.night || 0) * .7);
  { const rs0 = res(); if (rs0.mat.head) rs0.mat.head.emissiveIntensity = (X.night || 0) * 3; if (S.hl) S.hl.intensity = (X.night || 0) * 2600; }
  const u = S.sky.material.uniforms; u.top.value.set(X.top); u.hor.value.set(X.hor); u.sunC.value.set(X.sunC); u.cloud.value = X.cloud;
  const rs = res(); rs.road.roughness = .8 - X.wet * .55; rs.road.metalness = X.wet * .25; rs.road.color.setScalar(1 - X.wet * .25);
  [rs.mat.b1, rs.mat.b2, rs.mat.b3].forEach(m => m.emissiveIntensity = X.glow * .6); rs.mat.head.emissiveIntensity = X.glow * 2.4;
  S.rain.material.opacity = X.rain * .55; S.rain.visible = X.rain > .03;
}
function weatherStep(dt, me) {
  const s = me ? me.s : 0, seg = segAt(s), idx = S.segs.indexOf(seg), nx = S.segs[idx + 1];
  let tgt = withTod(CLIMA[seg.clima], s), b2 = null, w = 0; if (nx && nx.clima !== seg.clima) { w = sstep(s, seg.s1 - 350, seg.s1 + 50); b2 = withTod(CLIMA[nx.clima], s); }
  const X = S.wx, k = Math.min(1, dt * 2.5);
  CK.forEach(key => { const v = b2 ? lerp(tgt[key], b2[key], w) : tgt[key]; X[key] = lerp(X[key], v, k); });
  CC.forEach(key => { C3.set(X[key]); C4.set(tgt[key]); if (b2) C4.lerp(new THREE.Color(b2[key]), w); C3.lerp(C4, k); X[key] = '#' + C3.getHexString(); });
  applyWeather();
  if (seg !== S.seg) { const first = !S.seg; S.seg = seg; if (!first && me) { const C = CLIMA[seg.clima]; D.toast(`${BIO[seg.bio][0]} ${seg.name || BIO[seg.bio][1]} · ${C.e} ${C.n} · ${seg.mood === 'calmo' ? 'trecho tranquilo' : '⚠️ trecho agitado'}`, 2600); } }
  // chuva acompanha a câmera; raio de vez em quando
  if (S.rain.visible) { S.rain.position.set(W.cam.position.x, W.cam.position.y - 25, W.cam.position.z); const pa = S.rain.geometry.attributes.position, arr = pa.array; for (let i = 0; i < arr.length; i += 6) { arr[i + 1] -= 90 * dt; arr[i + 4] -= 90 * dt; if (arr[i + 4] < 0) { const y = 55 + Math.random() * 8; arr[i + 1] = y; arr[i + 4] = y - 2.2; } } pa.needsUpdate = true;
    if (X.rain > .7 && Math.random() < dt * .05) { S.flash = .35; AU.sfx('thunder'); } }
  if (S.flash > 0) { S.flash -= dt; W.hemi.intensity = X.hemi + S.flash * 6; }
  S.sky.position.copy(W.cam.position); S.sky.material.uniforms.t.value = S.t;
  AU.weather(X.rain, seg.bio);
}

/* ---------------- trânsito: mais carros perto da cidade, tratores no campo, vacas, polícia ---------------- */
function spawnTraffic(s) {
  const q = at(s), b = q.b, r = S.rnd();
  if (b === 'campo' && r < .32) return addTraffic('trator', s, HW - 4, 1);
  const same = r < .5, lane = same ? LANES[Math.floor(S.rnd() * 2)] : -LANES[Math.floor(S.rnd() * 2)];
  const tr = S.rnd(), type = b === 'cidade' ? (tr < .62 ? 'carro' : tr < .78 ? 'onibus' : tr < .9 ? 'van' : 'caminhao') : b === 'vila' ? (tr < .7 ? 'carro' : tr < .85 ? 'van' : 'caminhao') : (tr < .55 ? 'carro' : tr < .75 ? 'caminhao' : 'van');
  return addTraffic(type, s, lane, same ? 1 : -1);
}
function trafficStep(dt, me) {
  const ref = me && !me.done ? me.s : S.cars.reduce((a, c) => Math.max(a, c.s), 0), seg = segAt(ref), b = at(ref).b, calm = seg.mood === 'calmo';
  const want = Math.round(({ cidade: 16, vila: 9, campo: 6, serra: 5 }[b]) * S.st.traf * (calm ? .4 : 1.35));
  const near = S.traf.filter(t => t.type !== 'vaca' && t.type !== 'policia' && t.s > ref - 150 && t.s < ref + 1000).length;
  if (near < want && S.traf.length < 34) { const s = ref + 600 + S.rnd() * 450; if (s < S.fin - 30) spawnTraffic(s); }
  S.cowT -= dt; if (b === 'campo' && S.cowT <= 0 && ref > S.start0 + 200) { S.cowT = 16 + S.rnd() * 16; const s = ref + 420 + S.rnd() * 200, dir = S.rnd() < .5 ? 1 : -1; for (let k = 0; k < 3 + Math.floor(S.rnd() * 3); k++) { const t = addTraffic('vaca', s + (S.rnd() - .5) * 26, dir * (-HW - 10 - k * 6), 1, 0); t.cross = -dir * (4 + S.rnd() * 2); } }
  if (S.st.cops && me && !me.done && !calm) { S.copT -= dt; const cops = S.traf.filter(t => t.type === 'policia'); if (S.copT <= 0 && cops.length < Math.min(2, S.st.cops) && me.s > S.start0 + 300) { S.copT = 40 / S.st.cops + S.rnd() * 20; const t = addTraffic('policia', me.s - 260, LANES[Math.floor(S.rnd() * 2)], 1, 92); t.cop = true; if (!(me.freeT > 0)) { D.toast('🚓 Sirene! A polícia está vindo atrás de você', 2200); AU.sfx('siren'); } } }
  for (let k = S.traf.length - 1; k >= 0; k--) {
    const t = S.traf[k];
    if (t.type === 'vaca') { t.lat += t.cross * dt; if (Math.abs(t.lat) > HW + 40 && Math.sign(t.lat) === Math.sign(t.cross)) { removeTraffic(t); continue; } }
    else if (t.cop) copStep(t, dt, me);
    else {
      let lim = VT[t.type].v[1]; for (const o of S.cars.concat(S.traf)) { if (o === t || o.type === 'vaca') continue; const ds = (o.s - t.s) * t.dir, dl = Math.abs(o.lat - t.lat); if (ds > 0 && ds < 26 + t.L && dl < 6) lim = Math.min(lim, Math.max(0, (o.v || 0) * (o.dir || 1) * t.dir - 4)); }
      t.v = lerp(t.v, Math.min(lim, t.v + 4), dt * 2); t.s += t.v * t.dir * dt;
    }
    if (t.dead > 0) { t.dead -= dt; t.v *= Math.pow(.2, dt); }
    if (t.s < ref - 260 || t.s > ref + 1300 || t.s > S.fin + 200) { removeTraffic(t); continue; }
    // passou zunindo do seu lado
    if (me && !me.done) { const sd = Math.sign(t.s - me.s); if (t.side != null && sd !== t.side && Math.abs(t.lat - me.lat) < 16 && t.type !== 'vaca') AU.sfx('pass', Math.min(1, Math.abs(me.v - t.v * t.dir) / 120 + .3)); t.side = sd; }
    const [x, z, qq] = P(t.s, t.lat); t.o.position.set(x, qq.y + (t.fly || 0), z); t.o.rotation.set(0, -qq.h - (t.dir < 0 ? Math.PI : 0) - (t.type === 'vaca' ? Math.sign(t.cross) * Math.PI / 2 : 0) + (t.spin || 0), 0);
    if (t.fly > 0) { t.fv -= 60 * dt; t.fly = Math.max(0, t.fly + t.fv * dt); t.spin += dt * 8; }
    if (t.o.userData.bar) t.o.userData.bar.children.forEach((l, i) => l.material.emissiveIntensity = (Math.floor(S.t * 6) + i) % 2 ? 3 : .2);
  }
}
function copStep(t, dt, me) {
  if (t.dead > 0) { t.s += t.v * dt; return; }
  const free = me && me.freeT > 0;
  if (!me || me.done || free) { t.v = lerp(t.v, free ? 55 : 40, dt); t.s += t.v * dt; t.lat = lerp(t.lat, LANES[1], dt); t.grab = 0; return; }
  const ds = me.s - t.s; let want = ds > 30 ? Math.min(98, me.v + 22) : ds > 0 ? me.v + 6 : me.v - 12;
  // polícia esperta: desvia do trânsito (e dos obstáculos), mas bate se não der
  let tl = ds < 60 ? me.lat - Math.sign(me.lat - t.lat || 1) * 5.5 : (t.laneT ?? LANES[1]);
  const blk = l => S.traf.some(o => o !== t && o.type !== 'vaca' && (o.s - t.s) > -4 && (o.s - t.s) < 55 && Math.abs(o.lat - l) < (o.W + t.W) / 2 + 1.5);
  if (blk(tl)) { const alt = [LANES[1], LANES[0], -LANES[0], -LANES[1]].filter(l => !blk(l)).sort((a, b) => Math.abs(a - t.lat) - Math.abs(b - t.lat)); if (alt.length) tl = alt[0]; else want = Math.min(want, 30); }
  tl = clamp(tl, -HW + 3, HW - 3);
  t.v = lerp(t.v, want, dt * 1.5); t.s += t.v * dt; t.lat = lerp(t.lat, tl, dt * 1.6);
  for (const o of S.traf) { if (o === t || o.type === 'vaca' || o.cop) continue; const d1 = o.s - t.s, d2 = o.lat - t.lat, ml = (o.L + t.L) / 2 * .9, mw = (o.W + t.W) / 2 * .9; if (Math.abs(d1) > ml || Math.abs(d2) > mw) continue;
    if (Math.abs(d1) / ml > Math.abs(d2) / mw) { t.s = o.s - Math.sign(d1) * ml; const hit = Math.abs(t.v - o.v * o.dir); t.v = o.v * o.dir * .8; if (hit > 25) { t.hp -= hit * .3; o.dead = 2; const [x, z, q] = P(t.s, t.lat); emit(x, q.y + 2, z, 16, '#ffcf6a', 20, .5); if (Math.abs(t.s - me.s) < 160) AU.sfx('crunch', .6); if (t.hp <= 0) { t.dead = 5; t.cop = false; } } }
    else { t.lat = o.lat - Math.sign(d2) * mw; o.lat += Math.sign(d2) * .4; } }
  const close = Math.abs(ds) < 10 && Math.abs(me.lat - t.lat) < 9;
  if (close && (me.v < 38 || me.spinT > 0)) { t.grab = (t.grab || 0) + dt; if (t.grab > 1.4 && !S.over) { S.over = { busted: true }; AU.sfx('siren'); } } else t.grab = Math.max(0, (t.grab || 0) - dt);
}

/* ---------------- física dos carrinhos na estrada ---------------- */
function place(c, dt) {
  const [x, z, q] = P(c.s, c.lat), off = Math.abs(c.lat) > HW + 1, gy = off ? Math.max(q.y, groundY(c.s, c.lat)) : q.y;
  c.x = x; c.z = z; c.ry = gy; c.y = gy + (c.air ? c.jy : 0);
  const rel = Math.atan2(c.latV, Math.max(8, Math.abs(c.v))) + (c.spinT > 0 ? c.spinT * 9 : 0);
  c.h = q.h + rel;
  c.obj.position.set(x, c.y, z); c.obj.rotation.set(c.wreck ? .5 : 0, -c.h, Math.atan(q.slope) + (c.air ? clamp(c.jv * .004, -.3, .3) : 0), 'YXZ'); c.fy = 0;
  if (dt) (c.obj.userData.wheels || []).forEach(w => { const r = (w.userData && w.userData.r) || .58; w.rotation.z -= c.v * dt / r; if (w.userData && w.userData.steer) w.rotation.y = -(c.steer || 0) * .45 * (w.userData.axle > 0 && w.position.x < 0 ? -1 : 1); });
  c.obj.visible = !(c.blink > 0 && Math.floor(c.blink * 10) % 2 === 0);
}
function stepRacer(c, dt, input, me) {
  const S0 = c.st, q = at(c.s), off = Math.abs(c.lat) > HW, X = S.wx, grip = X ? X.grip : 1;
  const vmax = MAXV * S0.maxv * (c.turboT > 0 ? S0.turbo.mult || 1.3 : 1) * (c.padT > 0 ? 1.28 : 1) * (off ? (S0.off || .55) : 1) * (c.hp < 30 ? .85 : 1);
  if (c.blink > 0) c.blink -= dt; if (c.cd > 0) c.cd -= dt; if (c.punchT > 0) c.punchT -= dt; if (c.freeT > 0) c.freeT -= dt; if (c.padT > 0) c.padT -= dt;
  if (c.shieldT > 0) { c.shieldT -= dt; if (c.shieldT <= 0 && c.bubble) c.bubble.visible = false; }
  if (c.net) { const [x, z, q] = P(c.s, c.lat); c.ry = q.y; c.y = c.obj.position.y; return; }
  if (c.done || c.wreck) { c.v *= Math.pow(c.wreck ? .1 : .5, dt); c.s += c.v * dt; if (c.done && !c.wreck) c.lat = lerp(c.lat, HW + 6, dt); place(c, dt); return; }
  let steer = 0;
  if (c.me) {
    if (input.turbo && c.turboC >= 1 && !(c.turboT > 0) && S0.turbo.mult) { c.turboT = S0.turbo.dur; c.turboC = 0; AU.sfx('nitro'); D.toast('NITRO!', 800); D.fov(1); }
    if (c.spinT > 0) { } else if (input.gas) c.v += ACC * S0.acc * (c.turboT > 0 ? 1.7 : 1) * dt * Math.max(0, 1 - c.v / vmax); else if (input.brk) c.v -= (c.v > 0 ? BRK * (.8 + grip * .2) : 30) * dt; else c.v -= c.v * .5 * dt;
    if (input.brk && c.v < 0) c.v = Math.max(-16, c.v);
    steer = input.steer;
    if (input.pl) punch(c, -1); if (input.pr) punch(c, 1); if (input.item) useItem(c);
  } else {
    const shop = c.hp < 45 && S.shops.find(m => m.s > c.s - 20 && m.s - c.s < 260);
    let target = MAXV * S0.maxv * c.skill * (c.hp < 30 ? .85 : 1) * (.85 + grip * .15);
    if (me && !me.done) { if (me.s > c.s + 200) target *= 1.1; else if (c.s > me.s + 260) target *= .9; }
    const blocked = l => S.traf.some(t => t.s - c.s > -6 && t.s - c.s < 70 + (t.dir < 0 ? 60 : 0) && Math.abs(t.lat - l) < 6);
    if (shop) { c.laneT = HW + 9; if (Math.abs(shop.s - c.s) < 26) target = c.hp < 92 ? 0 : target; }
    else if (blocked(c.laneT)) { const alt = [LANES[0], LANES[1], -LANES[0]].filter(l => l !== c.laneT && !blocked(l)); if (alt.length) c.laneT = alt[0]; else { const t = S.traf.find(t => (t.s - c.s) > 0 && (t.s - c.s) < 60 && Math.abs(t.lat - c.lat) < 6); if (t) target = Math.min(target, t.v * t.dir - 2); } }
    else if (c.laneT < 0 && !blocked(LANES[0])) c.laneT = LANES[0];
    const foe = S.cars.find(o => o !== c && !o.done && !o.wreck && Math.abs(o.s - c.s) < 9 && Math.abs(o.lat - c.lat) < 9 && Math.abs(o.lat - c.lat) > 2);
    if (foe && c.cd <= 0 && Math.random() < dt * (foe.me ? 1.6 : .6) * c.aggr * (segAt(c.s).mood === 'calmo' ? .6 : 1.2)) punch(c, Math.sign(foe.lat - c.lat));
    if (foe && foe.me && c.aggr > .7) c.laneT = lerp(c.laneT, foe.lat, .02);
    if (c.spinT <= 0) c.v += (target > c.v ? ACC * S0.acc * .9 : -BRK * .6) * dt;
    steer = clamp((c.laneT - c.lat) * (Math.abs(c.lat) > HW - 2 && Math.abs(c.laneT) < HW ? .55 : .18), -1, 1);
    if (c.turboC >= 1 && S0.turbo.mult && Math.random() < dt * .08) { c.turboT = S0.turbo.dur; c.turboC = 0; }
    botItems(c, dt);
  }
  if (c.turboT > 0) { c.turboT -= dt; if (c.turboT < 0) c.turboT = 0; } else c.turboC = Math.min(1, (c.turboC ?? 1) + dt / (S0.turbo.rech || 8));
  if (c.v > vmax) c.v -= (c.v - vmax) * 2 * dt;
  c.steer = lerp(c.steer || 0, steer, Math.min(1, dt * 8));
  // virar = andar de lado; a curva empurra para fora (mais na chuva)
  const latMax = 36 * S0.turn * (.75 + .25 * (S0.grip || 1)) * clamp(Math.abs(c.v) / 35, .25, 1) * (c.air ? .3 : 1) * grip;
  c.latV = lerp(c.latV, c.steer * latMax, Math.min(1, dt * 5 * grip));
  if (c.spinT > 0) { c.spinT -= dt; c.latV *= .9; }
  c.slip = Math.abs(q.k) * c.v * c.v * .006 + (input && input.brk && c.v > 20 ? .6 : 0);
  c.lat += (c.latV - q.k * c.v * Math.abs(c.v) * .22 / grip) * dt; c.s += c.v * dt;
  const lim = HW + 40; if (Math.abs(c.lat) > lim) { c.lat = Math.sign(c.lat) * lim; c.latV = 0; if (Math.abs(c.v) > 30 && S.t - (c.bump || 0) > .4) { c.bump = S.t; hurt(c, c.v * .08, null); c.v *= .7; if (c.me) { AU.sfx('bump', .6); D.shake(.4); } } }
  if (off && Math.abs(c.v) > 20 && c.me && Math.random() < dt * 8) D.shake(.12);
  if (!c.air) { for (const r of S.ramps) if (Math.abs(dS(r.s, c.s)) < 5 && Math.abs(r.lat - c.lat) < 5 && c.v > 25) { c.air = true; c.jy = 2; c.jv = c.v * .5; if (c.me) { AU.sfx('whoosh'); D.toast('VOOOU! 🛫', 900); } break; } }
  else { c.jv -= 90 * dt; c.jy += c.jv * dt; if (c.jy <= 0) { c.air = false; c.jy = 0; c.jv = 0; if (c.me) { AU.sfx('land'); D.shake(.5); } } }
  // rampa de turbo pintada no asfalto
  if (!c.air) for (const p of S.pads) if (Math.abs(dS(p.s, c.s)) < 8 && Math.abs(p.lat - c.lat) < 5.5) { if (!(c.padT > .8)) { c.v = Math.max(c.v, MAXV * S0.maxv * 1.22); if (c.me) { AU.sfx('pad'); D.fov(.8); } } c.padT = 1.3; break; }
  // itens na pista (só o jogador pega)
  for (const it of S.items) if (!it.taken && (c.me || S.loop) && Math.abs(dS(it.s, c.s)) < 5.5 && Math.abs(it.lat - c.lat) < 4.5) take(c, it);
  // mecânico: parado na faixa amarela, conserta
  const shop = S.shops.find(m => Math.abs(m.s - c.s) < 30 && c.lat > HW && c.lat < HW + 20);
  if (shop && Math.abs(c.v) < 7 && c.hp < 100) { c.hp = Math.min(100, c.hp + 26 * dt); c.repT = (c.repT || 0) + dt; if (c.me && c.repT > .45) { c.repT = 0; AU.sfx('clank'); emit(c.x, c.y + 2, c.z, 4, '#ffd23a', 10, .4); } if (c.hp >= 100) { DMG.reset(c); if (c.me) { AU.sfx('heal'); D.toast('🔧 Carro novo em folha!', 1500); } } }
  // checkpoint
  if (c.me) { const cp = S.cps.find(p => p.k > S.cpk && c.s >= p.s); if (cp) { S.cpk = cp.k; AU.sfx('check'); D.toast(`✅ Checkpoint ${cp.k + 1}/${S.cps.length} · faltam ${km(S.fin - c.s).toFixed(1).replace('.', ',')} km`, 2000); D.onCheckpoint && D.onCheckpoint(cp.k, c); } }
  if (S.loop) { const lap = Math.min(S.laps, Math.floor((c.s - S.start0) / S.road.L) + 1); if (c.me && lap > S.lapMe && c.s > S.start0) { S.lapMe = lap; AU.sfx('lap'); D.toast(lap === S.laps ? '🏁 ÚLTIMA VOLTA!' : `VOLTA ${lap}/${S.laps}`, 1500); confetti(c.x, c.y + 6, c.z, 50); } c.lapN = Math.max(1, lap); }
  if (c.s >= S.fin && !c.done) { c.done = true; c.finishT = S.t; S.finishers.push(c); if (c.me) { AU.sfx('lap'); S.over = S.over || { fin: true }; if (S.loop) confetti(c.x, c.y + 8, c.z, 160); } }
  c.prog = c.s;
  hitObstacles(c);
  place(c, dt);
}
function hitObstacles(c) {
  if (c.air && c.jy > 6) return; const L = S.road.L, sm = S.loop ? ((c.s % L) + L) % L : c.s, ci = Math.floor(sm / CH), nC = Math.ceil(L / CH);
  for (let k = -1; k <= 1; k++) { let cc = ci + k; if (S.loop) cc = (cc + nC) % nC; const list = S.obs.get(cc); if (!list) continue;
    for (const o of list) { const ds = dS(o.s, c.s), dl = c.lat - o.l, ex = o.r + CAR_L * .45, el = o.r + CAR_W * .5; if (Math.abs(ds) > ex || Math.abs(dl) > el) continue; if ((ds / ex) ** 2 + (dl / el) ** 2 > 1) continue;
      let impact; if (Math.abs(ds) / ex > Math.abs(dl) / el) { c.s -= Math.sign(ds) * (ex - Math.abs(ds)); impact = Math.abs(c.v); c.v = -c.v * .12; } else { c.lat = o.l + Math.sign(dl || 1) * el; impact = Math.abs(c.v) * .35 + Math.abs(c.latV) * .5; c.latV = Math.sign(dl || 1) * 6; c.v *= .82; }
      if (impact > 12 && S.t - (c.obT || 0) > .35) { c.obT = S.t; hurt(c, impact * .22, null); if (c.obj) DMG.dent(c, Math.abs(ds) / ex > Math.abs(dl) / el ? new THREE.Vector3(Math.sign(ds), 0, 0) : new THREE.Vector3(0, 0, -Math.sign(dl || 1)), Math.min(1, impact / 85));
        if (impact > 45) { c.spinT = .7; } const [x, z, q] = P(c.s, c.lat); emit(x, q.y + 2, z, 14, '#ffcf6a', 18, .5); if (c.me) { AU.sfx(impact > 40 ? 'crunch' : 'bump', impact > 40 ? 1 : .6); D.shake(Math.min(1, impact / 50)); D.vib(40); if (impact > 40) D.toast('BATEU NO OBSTÁCULO! 💥', 900); } } } }
}
export const KITEMS = { nitro: ['🔥', 'Nitro'], missil: ['🚀', 'Míssil'], mina: ['💣', 'Bomba de bala'], escudo: ['🛡️', 'Escudo'], kit: ['🔧', 'Conserto'], raio: ['⚡', 'Raio'] };
export const BAG_MAX = 5;
function rollItem(c) { const ord = order(), pos = ord.indexOf(c) / Math.max(1, ord.length - 1), r = Math.random(); if (pos > .6 && r < .12) return 'raio'; if (pos > .4 && r < .35) return 'missil'; const T = [['nitro', .26], ['missil', .2], ['mina', .2], ['escudo', .16], ['kit', .14], ['raio', .04]]; let a = Math.random(); for (const [k, w] of T) { if ((a -= w) < 0) return k; } return 'nitro'; }
function giveItem(c, k) { c.bag = c.bag || []; if (c.bag.length >= BAG_MAX) return false; c.bag.push(k); if (c.sel == null || c.sel >= c.bag.length) c.sel = c.bag.length - 1; return true; }
export function selectItem(c, i) { if (c && c.bag && i >= 0 && i < c.bag.length) c.sel = i; }
let PJ = [];
function projMesh(k) { const g = new THREE.Group(); if (k === 'missil') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 3, 12).rotateZ(Math.PI / 2), std({ color: '#e8283c', roughness: .35 })); const n = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.1, 12).rotateZ(-Math.PI / 2), std({ color: '#f4f4f4' })); n.position.x = 2; g.add(b, n); [-1, 1].forEach(sd => { const f = new THREE.Mesh(new THREE.BoxGeometry(.9, .08, .8), std({ color: '#ffd93d' })); f.position.set(-1.3, 0, sd * .5); g.add(f); }); } else { const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), std({ map: swirlTex('#e8283c'), roughness: .3 })); b.position.y = 1.2; g.add(b); for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.22, .7, 6), std({ color: '#ffd93d' })); const a = i / 8 * Math.PI * 2; sp.position.set(Math.cos(a) * 1.25, 1.2, Math.sin(a) * 1.25); sp.lookAt(sp.position.clone().multiplyScalar(2)); sp.rotateX(Math.PI / 2); g.add(sp); } } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); S.g.add(g); return g; }
// usa o item escolhido da mochila (o jogador e os robôs; online, os outros veem o mesmo efeito)
export function useItem(c, k0, fromNet) {
  if (!fromNet) { if (!c.bag || !c.bag.length) return false; } const k = k0 || c.bag[c.sel ?? 0]; if (!k) return false;
  if (!fromNet) { c.bag.splice(c.sel ?? 0, 1); c.sel = Math.max(0, Math.min((c.sel ?? 0), c.bag.length - 1)); }
  if (k === 'nitro') { c.turboC = 1; c.turboT = Math.max(c.turboT || 0, (c.st.turbo.dur || 1.5) + .4); if (c.me) { AU.sfx('nitro'); D.fov(1); } }
  else if (k === 'kit') { c.hp = Math.min(100, c.hp + 35); if (c.me) AU.sfx('heal'); }
  else if (k === 'escudo') { c.shieldT = 7; if (!c.bubble) { c.bubble = new THREE.Mesh(new THREE.SphereGeometry(CAR_L * .62, 24, 16), new THREE.MeshStandardMaterial({ color: '#7fd8ff', emissive: '#3ab0ff', emissiveIntensity: .6, transparent: true, opacity: .28, depthWrite: false })); c.bubble.scale.set(1, .55, .6); c.bubble.position.y = 1.4; c.obj.add(c.bubble); } c.bubble.visible = true; if (c.me) AU.sfx('shield'); }
  else if (k === 'missil') { const tgt = order().filter(o => o !== c && !o.done && !o.wreck && dS(o.s, c.s) > 0).sort((a, b) => dS(a.s, c.s) - dS(b.s, c.s))[0]; PJ.push({ k, s: c.s + CAR_L * .7, lat: c.lat, v: Math.max(c.v + 40, 120), tgt, own: c, life: 5, m: projMesh('missil') }); AU.sfx('missile'); }
  else if (k === 'mina') { PJ.push({ k, s: c.s - CAR_L * .9, lat: c.lat, v: 0, own: c, life: 40, arm: .6, m: projMesh('mina') }); AU.sfx('place'); }
  else if (k === 'raio') { S.flash = .4; AU.sfx('thunder'); S.cars.forEach(o => { if (o === c || o.done || o.wreck || dS(o.s, c.s) <= 0) return; if (o.net) return; if (o.shieldT > 0) return; o.spinT = .7; o.v *= .45; hurt(o, 6, c); }); }
  if (!fromNet && D.netFx && k !== 'nitro' && k !== 'kit') D.netFx({ fx: 'kit', k, s: +c.s.toFixed(1), lat: +c.lat.toFixed(1), who: c.me ? 'me' : 'bot' + c.botIdx });
  if (c.me && !fromNet) D.toast(`${KITEMS[k][0]} ${KITEMS[k][1]}!`, 900);
  return true;
}
// alguém online usou um item: aparece aqui também (o efeito em mim eu mesmo aplico)
export function netItem(c, e) { if (!c) return; const s0 = c.s, l0 = c.lat; c.s = e.s; c.lat = e.lat; useItem(c, e.k, true); c.s = s0; c.lat = l0; }
function hitBy(c, own, k) { if (c.shieldT > 0) { emit(c.x, c.y + 2, c.z, 14, '#7fd8ff', 16, .5); AU.sfx('shield'); return; } c.spinT = .9; c.v *= .35; hurt(c, k === 'missil' ? 14 : 10, own); emit(c.x, c.y + 2, c.z, 30, '#ff8a3d', 26, .7); confetti(c.x, c.y + 2, c.z, 14); if (c.me) { AU.sfx('boom', .7); D.shake(.8); D.vib(60); D.toast(k === 'missil' ? '🚀 Levou um míssil!' : '💣 Pisou na bomba!', 1000); } if (c.obj) DMG.dent(c, new THREE.Vector3(k === 'missil' ? -1 : 1, 0, (Math.random() - .5)), .5); }
function projStep(dt) {
  for (let k = PJ.length - 1; k >= 0; k--) {
    const p = PJ[k]; p.life -= dt; if (p.arm > 0) p.arm -= dt;
    if (p.k === 'missil') { p.s += p.v * dt; if (p.tgt && !p.tgt.done) p.lat = lerp(p.lat, p.tgt.lat, Math.min(1, dt * 3)); const [x, z, q] = P(p.s, p.lat); p.m.position.set(x, q.y + 1.6, z); p.m.rotation.y = -q.h; S.fx && emit(x - Math.cos(q.h) * 1.6, q.y + 1.6, z - Math.sin(q.h) * 1.6, 1, '#ffb02e', 4, .25); }
    else { const [x, z, q] = P(p.s, p.lat); p.m.position.set(x, q.y, z); p.m.rotation.y += dt; }
    let hit = null; for (const c of S.cars) { if (c.done || c.wreck || (p.k === 'mina' && p.arm > 0 && c === p.own) || (p.k === 'missil' && c === p.own)) continue; if (Math.abs(dS(c.s, p.s)) < (p.k === 'missil' ? 4.5 : 4) && Math.abs(c.lat - p.lat) < 3.8) { hit = c; break; } }
    if (hit) { if (!hit.net) hitBy(hit, p.own, p.k); else emit(hit.x, hit.y + 2, hit.z, 24, '#ff8a3d', 22, .6); }
    if (hit || p.life <= 0) { S.g && S.g.remove(p.m); PJ.splice(k, 1); }
  }
}
function botItems(c, dt) { if (!c.bag || !c.bag.length || Math.random() > dt * .9) return; const k = c.bag[0], ahead = S.cars.some(o => o !== c && dS(o.s, c.s) > 4 && dS(o.s, c.s) < 220 && !o.done), behind = S.cars.some(o => o !== c && dS(c.s, o.s) > 2 && dS(c.s, o.s) < 60), ok = k === 'missil' ? ahead : k === 'mina' ? behind : k === 'kit' ? c.hp < 70 : k === 'escudo' ? PJ.some(p => p.k === 'missil' && p.tgt === c) || Math.random() < .2 : true; if (ok) { c.sel = 0; useItem(c); } }
function take(c, it) {
  it.taken = true; it.tt = S.t; if (it.mesh) { it.mesh.visible = false; it.ring.visible = false; }
  if (it.k === 'caixa') { if (c.net) return; const k = rollItem(c); if (c.me) { AU.sfx('pickup'); confetti(c.x, c.y + 3, c.z, 24); } if (giveItem(c, k)) { if (c.me) { AU.sfx('item'); D.toast(`${KITEMS[k][0]} ${KITEMS[k][1]} na mochila (${c.bag.length}/${BAG_MAX})`, 1300); } } else { c.bonus = (c.bonus || 0) + 10; if (c.me) D.toast('Mochila cheia! +10 🪙', 1000); } return; }
  if (!c.me) return; AU.sfx('pickup'); emit(c.x, c.y + 3, c.z, 18, ITEMS[it.k][1], 18, .6);
  if (it.k === 'kit') c.hp = Math.min(100, c.hp + 35);
  if (it.k === 'nitro') { c.turboC = 1; c.turboT = 0; }
  if (it.k === 'passe') { c.freeT = 45; S.traf.forEach(t => { if (t.cop) t.grab = 0; }); }
  if (it.k === 'moedas') c.bonus = (c.bonus || 0) + 40;
  D.toast(`${ITEMS[it.k][0]} ${ITEMS[it.k][2]}`, 1600);
}
function hurt(c, amt, from) {
  if (c.wreck || c.done || amt <= 0) return; c.hp -= amt;
  if (c.hp <= 0) { c.hp = 0; c.wreck = true; c.v *= .3; emit(c.x, c.y + 2, c.z, 40, '#ff7a1a', 30, .9); emit(c.x, c.y + 3, c.z, 30, '#444', 12, 1.6); AU.sfx('boom');
    if (from && from.me && !c.me) { from.wrecks++; D.toast(`💥 Você detonou ${c.name}! +50 🪙`, 1800); AU.sfx('coin'); }
    if (c.me) S.over = S.over || { wreck: true }; }
}
function punch(c, side) {
  if (c.cd > 0 || c.wreck || c.done) return; c.cd = .65; c.punchT = .25; c.side = side;
  const tgt = S.cars.concat(S.traf.filter(t => t.cop && !(t.dead > 0))).filter(o => o !== c && !o.wreck && !o.done && Math.abs(o.s - c.s) < 8.5 && (o.lat - c.lat) * side > 1.5 && (o.lat - c.lat) * side < CAR_W + 7.5).sort((a, b) => Math.abs(a.s - c.s) - Math.abs(b.s - c.s))[0];
  c.latV += side * 22;
  if (!tgt) { if (c.me) AU.sfx('whoosh'); return; }
  const dmg = 11 + Math.random() * 7 + (c.angry ? 3 : 0); tgt.latV = (tgt.latV || 0) + side * 26; tgt.lat += side * 2.2; if (tgt.v != null) tgt.v *= .9;
  const [x, z, q] = P((c.s + tgt.s) / 2, (c.lat + tgt.lat) / 2); emit(x, q.y + 2.2, z, 14, '#ffe27a', 22, .5);
  if (c.me || tgt.me) { AU.sfx('punch'); D.shake(.35); if (tgt.me) D.vib(30); }
  if (tgt.cop) { tgt.hp -= dmg; if (tgt.hp <= 0) { tgt.dead = 5; tgt.cop = false; tgt.fly = .1; tgt.fv = 18; tgt.spin = 0; if (c.me) { c.wrecks++; D.toast('💥 Viatura fora! +50 🪙', 1600); AU.sfx('boom'); } } return; }
  if (tgt.obj) DMG.dent(tgt, new THREE.Vector3(0, 0, -side), dmg / 30);
  if (tgt.net) { D.netHit && D.netHit(tgt, dmg, side); return; }
  hurt(tgt, dmg, c); if (tgt.me && !c.me && Math.random() < .3) D.toast(`👊 ${c.name}${c.angry ? ' quer vingança!' : ' partiu pra cima!'}`, 1200);
}
function collide() {
  const R = S.cars.filter(c => !c.done && !(c.blink > 0));
  for (const c of R) for (const t of S.traf) {
    if (c.air && c.jy > 3) continue; const ds = t.s - c.s, dl = t.lat - c.lat, ml = (CAR_L + t.L) / 2 * .92, mw = (CAR_W + t.W) / 2 * .9;
    if (Math.abs(ds) > ml || Math.abs(dl) > mw) continue;
    const tv = t.v * (t.dir || 1), rel = c.v - tv, impact = Math.abs(rel) * (Math.abs(ds) / ml > Math.abs(dl) / mw ? 1 : .35);
    if (impact > 14 && t.type !== 'vaca') DMG.dent(c, Math.abs(ds) / ml > Math.abs(dl) / mw ? new THREE.Vector3(Math.sign(ds), 0, 0) : new THREE.Vector3(0, 0, Math.sign(dl)), Math.min(1, impact / 90));
    if (Math.abs(ds) / ml > Math.abs(dl) / mw) { c.s = t.s - Math.sign(ds) * ml; c.v = tv * .7 + (t.type === 'vaca' ? c.v * .5 : 0); } else { c.lat = t.lat - Math.sign(dl) * mw; c.latV = -Math.sign(dl) * 12; }
    if (t.type === 'vaca') { t.fly = .1; t.fv = 20; t.spin = 0; t.cross *= 1.8; if (c.me) { D.toast('🐄 MUUU!', 900); AU.sfx('bump', .7); } hurt(c, 6, null); continue; }
    if (t.cop) { if (Math.abs(ds) / ml > Math.abs(dl) / mw) t.v = lerp(t.v, c.v, .4); else t.lat += Math.sign(dl || 1) * 1.2; if (impact > 30) { t.hp -= impact * .4; if (t.hp <= 0) { t.dead = 5; t.cop = false; } } }
    if (impact > 42) { c.spinT = .9; c.blink = 1.4; hurt(c, impact * .35, null); if (c.wreck && impact > 60) { DMG.split(c); if (c.me) D.toast('💥 O carrinho partiu ao meio!', 1500); } const [x, z, q] = P(c.s, c.lat); emit(x, q.y + 2, z, 26, '#ffcf6a', 26, .7); if (c.me) { AU.sfx('crunch'); AU.sfx('bump', 1); D.shake(1); D.vib(60); D.toast(t.dir < 0 ? 'BATIDA DE FRENTE! 💥' : 'BATEU! 💥', 1000); } }
    else if (impact > 6) { hurt(c, impact * .12, null); if (c.me && S.t - (c.bump || 0) > .3) { c.bump = S.t; AU.sfx('bump', .5); D.shake(.3); } }
  }
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i], b = R[j], ds = b.s - a.s, dl = b.lat - a.lat, mw = CAR_W * 1.05, ml = CAR_L * .95;
    if (Math.abs(ds) > ml || Math.abs(dl) > mw) continue;
    if (ml - Math.abs(ds) > mw - Math.abs(dl)) { const p = (mw - Math.abs(dl)) / 2 * Math.sign(dl || 1); a.lat -= p; b.lat += p; const lv = a.latV; a.latV = b.latV; b.latV = lv; }
    else { const p = (ml - Math.abs(ds)) / 2 * Math.sign(ds || 1); a.s -= p; b.s += p; const av = a.v; a.v = lerp(a.v, b.v, .5); b.v = lerp(b.v, av, .5); const im = Math.abs(av - b.v); if (im > 25) { hurt(a, im * .08, b); hurt(b, im * .08, a); } }
    if ((a.me || b.me) && S.t - ((a.me ? a : b).bump || 0) > .3) { (a.me ? a : b).bump = S.t; AU.sfx('bump', .35); }
  }
}

/* ---------------- passo da fase ---------------- */
export function step(dt, input) {
  if (!S.on) return; S.t += dt;
  const me = S.cars.find(c => c.me);
  S.cars.forEach(c => stepRacer(c, dt, c.me ? input : null, me));
  trafficStep(dt, me); collide(); projStep(dt); fxStep(dt);
  if (me) { stream(me.s, 1); W.sun.position.set(me.x - 210, (me.y || 0) + 230, me.z - 90); W.sun.target.position.set(me.x, me.y || 0, me.z); W.sun.target.updateMatrixWorld(); me.copNear = !(me.freeT > 0) && S.traf.some(t => t.cop && Math.abs(t.s - me.s) < 140); }
  weatherStep(dt, me);
  if (me && S.hl && S.hl.intensity > 1) { const fx = Math.cos(me.h), fz = Math.sin(me.h); S.hl.position.set(me.x + fx * 3, (me.y || 0) + 4, me.z + fz * 3); S.hl.target.position.set(me.x + fx * 60, (me.y || 0), me.z + fz * 60); S.hl.target.updateMatrixWorld(); }
  S.items.forEach(it => { if (S.loop && it.taken && S.t - it.tt > 4) { it.taken = false; if (it.mesh) it.mesh.visible = true; } if (it.mesh && !it.taken) { if (it.k === 'caixa') { it.mesh.rotation.y += dt * 1.6; it.mesh.rotation.x = Math.sin(S.t * 2 + it.s) * .25; } else it.ring.rotation.z += dt * 2; it.mesh.position.y += Math.sin(S.t * 3 + it.s) * dt * .6; } });
  if (S.loop && !S.burst && me) { S.burst = 1; const q = at(S.start0); [-1, 1].forEach(sd => { const [x, z] = P(S.start0, sd * (HW + 3)); confetti(x, q.y + 24, z, 120); }); }
  S.cars.forEach(c => { if ((c.turboT > 0 || c.padT > .3) && !c.done && !c.wreck && me && Math.abs(c.s - me.s) < 160) exhaust(c); });
  if (me) W.speed = S.loop ? clamp((Math.abs(me.v) / MAXV - .7) * 1.6 + (me.turboT > 0 || me.padT > .3 ? .35 : 0), 0, 1) : clamp((Math.abs(me.v) / MAXV - .9) * 1.2 + (me.turboT > 0 ? .25 : 0), 0, .6);
  if (me && me.wreck) emit(me.x, me.y + 3, me.z, 1, '#555', 6, 1.4);
}
// alguém online me bateu
export function netHit(c, dmg, side, from) { if (!c || c.done || c.wreck) return; if (c.shieldT > 0) return; c.latV = (c.latV || 0) + side * 26; c.lat += side * 2.2; c.v *= .9; hurt(c, dmg, from); if (c.obj) DMG.dent(c, new THREE.Vector3(0, 0, -side), dmg / 30); if (c.me) { AU.sfx('punch'); D.shake(.35); D.vib(30); } }
export function order() { return S.cars.slice().sort((a, b) => (b.done - a.done) || (a.done && b.done ? a.finishT - b.finishT : b.s - a.s)); }
export function finishOrder() {
  const L = S.fin;
  S.cars.forEach(c => { if (!c.done) c.finishT = c.wreck ? 1e6 + (L - c.s) : S.t + Math.max(0, L - c.s) / Math.max(40, c.v || 40); });
  return S.cars.slice().sort((a, b) => a.finishT - b.finishT);
}
export function progress(c) { return clamp((c.s - S.start0) / (S.fin - S.start0), 0, 1); }
export function remainKm(c) { return Math.max(0, km(S.fin - c.s)); }
export function lapOf(c) { return S.loop ? Math.max(1, Math.min(S.laps, Math.floor((c.s - S.start0) / S.road.L) + 1)) : 0; }
export function nearShop(c) { const m = S.shops.find(m => m.s > c.s - 30 && m.s - c.s < 500); return m ? { d: Math.max(0, Math.round((m.s - c.s) * U2M)), at: Math.abs(m.s - c.s) < 30 && c.lat > HW } : null; }
export const markers = () => ({ shops: S.shops.map(m => m.s), cps: S.cps.map(c => c.s), start: S.start0, fin: S.fin });
// mini mapa: o traçado (simplificado) e onde está cada carrinho
export function mapData() { if (!S.on || !S.road) return null; const R = S.road; if (!R.mini) { const st = Math.max(1, Math.floor(R.N / 400)), pts = []; for (let i = 0; i < R.N; i += st) pts.push([R.X[i], R.Z[i]]); R.mini = pts; }
  return { pts: R.mini, loop: S.loop, cars: S.cars.map(c => ({ x: c.x, z: c.z, me: !!c.me, col: c.col, done: c.done })), cops: S.traf.filter(t => t.cop).map(t => { const [x, z] = P(t.s, t.lat); return { x, z }; }), fin: S.loop ? null : P(Math.min(S.fin, (R.N - 1) * DS), 0).slice(0, 2), cps: S.cps.map(c => P(c.s, 0).slice(0, 2)) }; }
