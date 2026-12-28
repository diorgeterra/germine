// Texturas pintadas na hora (canvas): madeira, papel kraft, lápis, borracha, xadrez de Natal…
// Pista de Mesa — criado por Diorge Terra
import * as THREE from 'three';

export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
let seed = 7; export const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export function tex(c, rep, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t;
}
function noise(g, w, h, a) { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - .5) * a; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }

// madeira da escrivaninha: veios longos, nós e variação de cor; devolve cor e rugosidade
export function wood(dark) {
  const W = 2048, H = 1024, [c, g] = cv(W, H), [r, rg] = cv(512, 256);
  const base = dark ? [92, 60, 38] : [122, 80, 48];
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, H);
  // tábuas
  const boards = 4;
  for (let b = 0; b < boards; b++) {
    const y0 = b * H / boards, tint = (rand() - .5) * 26;
    g.fillStyle = `rgba(${tint > 0 ? '255,220,170' : '40,20,10'},${Math.abs(tint) / 140})`; g.fillRect(0, y0, W, H / boards);
    for (let k = 0; k < 140; k++) {
      const y = y0 + rand() * H / boards, a = .04 + rand() * .12, lw = .6 + rand() * 2.2, f = .002 + rand() * .004, ph = rand() * 9, amp = 2 + rand() * 10;
      g.strokeStyle = rand() < .5 ? `rgba(60,32,14,${a})` : `rgba(210,160,110,${a * .7})`; g.lineWidth = lw; g.beginPath();
      for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.7 + ph * 2) * amp * .3); g.stroke();
    }
    for (let k = 0; k < 2; k++) { // nós
      const x = rand() * W, y = y0 + (.2 + rand() * .6) * H / boards;
      for (let q = 0; q < 14; q++) { g.strokeStyle = `rgba(55,28,12,${.18 - q * .01})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 6 + q * 5, 3 + q * 1.6, 0, 0, 7); g.stroke(); }
      g.fillStyle = 'rgba(40,20,8,.5)'; g.beginPath(); g.ellipse(x, y, 7, 3.5, 0, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(0, y0 - 1, W, 3); // junta
  }
  // arranhões e desgaste
  for (let k = 0; k < 160; k++) { g.strokeStyle = `rgba(255,235,200,${rand() * .08})`; g.lineWidth = .7; g.beginPath(); const x = rand() * W, y = rand() * H; g.moveTo(x, y); g.lineTo(x + (rand() - .5) * 120, y + (rand() - .5) * 14); g.stroke(); }
  noise(g, W, H, 14);
  // rugosidade: verniz gasto
  rg.fillStyle = '#7a7a7a'; rg.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 90; k++) { rg.fillStyle = `rgba(${rand() < .5 ? '40,40,40' : '200,200,200'},.12)`; rg.beginPath(); rg.ellipse(rand() * 512, rand() * 256, 20 + rand() * 80, 6 + rand() * 30, rand() * 3, 0, 7); rg.fill(); }
  noise(rg, 512, 256, 30);
  return { map: tex(c), rough: tex(r, null, false) };
}

// papel kraft com fibras e amassados leves
export function kraft() {
  const W = 512, H = 1024, [c, g] = cv(W, H);
  g.fillStyle = '#b68a57'; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 2600; k++) { g.strokeStyle = `rgba(${rand() < .5 ? '120,84,48' : '225,190,140'},${.08 + rand() * .15})`; g.lineWidth = .6 + rand(); g.beginPath(); const x = rand() * W, y = rand() * H, a = rand() * 6.3, l = 3 + rand() * 9; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let k = 0; k < 24; k++) { const y = rand() * H, gr = g.createLinearGradient(0, y - 30, 0, y + 30); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, `rgba(${rand() < .5 ? '255,230,190' : '70,45,20'},.10)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.save(); g.translate(W / 2, y); g.rotate((rand() - .5) * .6); g.fillRect(-W, -30, W * 2, 60); g.restore(); }
  noise(g, W, H, 16);
  // bordas um pouco mais escuras
  const e = g.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(80,50,20,.35)'); e.addColorStop(.04, 'rgba(0,0,0,0)'); e.addColorStop(.96, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(80,50,20,.35)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
  return tex(c);
}

// toalha xadrez vermelha e verde (Natal)
export function plaid() {
  const W = 512, [c, g] = cv(W, W); g.fillStyle = '#8e1a1e'; g.fillRect(0, 0, W, W);
  const band = (x, w, col, a) => { g.fillStyle = col; g.globalAlpha = a; g.fillRect(x, 0, w, W); g.fillRect(0, x, W, w); g.globalAlpha = 1; };
  band(0, 120, '#123d26', .6); band(256, 120, '#123d26', .6); band(170, 14, '#e9d9a8', .5); band(426, 14, '#e9d9a8', .5); band(60, 6, '#0a0a0a', .5); band(316, 6, '#0a0a0a', .5);
  for (let y = 0; y < W; y += 2) { g.fillStyle = `rgba(0,0,0,${y % 4 ? .05 : 0})`; g.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 2) { g.fillStyle = `rgba(255,255,255,${x % 4 ? .03 : 0})`; g.fillRect(x, 0, 1, W); }
  noise(g, W, W, 12); return tex(c, [16, 10]);
}
// faixa de neve (pista de Natal)
export function snow() {
  const W = 256, H = 512, [c, g] = cv(W, H); g.fillStyle = '#eef2f6'; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${rand() < .6 ? '200,210,225' : '255,255,255'},${.3 + rand() * .5})`; g.beginPath(); g.arc(rand() * W, rand() * H, .5 + rand() * 2.5, 0, 7); g.fill(); }
  noise(g, W, H, 10); return tex(c);
}

// pintura do lápis com letras gravadas (HB nº 2)
export function pencilPaint(col, txtCol) {
  const W = 1024, H = 64, [c, g] = cv(W, H); g.fillStyle = col; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${i % 2 ? .06 : 0})`; g.fillRect(0, i * H / 6, W, H / 6); }
  g.fillStyle = txtCol || 'rgba(30,20,10,.75)'; g.font = 'bold 26px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('ESCOLAR  HB  Nº 2', 140, H / 2 + 1);
  g.font = '18px Arial'; g.fillText('06/04', 520, H / 2 + 1); noise(g, W, H, 8); return tex(c);
}
export function stripes(a, b, n) { const [c, g] = cv(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let i = 0; i < n; i++) { g.save(); g.translate(0, i * 256 / n); g.transform(1, .5, 0, 1, 0, 0); g.fillRect(0, 0, 256, 256 / n / 2); g.restore(); } return tex(c); }
export function speckle(col, a) { const [c, g] = cv(256, 256); g.fillStyle = col; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, a || 14); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${rand() * .1})`; g.fillRect(rand() * 256, rand() * 256, 2, 2); } return tex(c); }
export function label(txt, bg, fg, w = 256, h = 64, font = 'bold 30px Arial') { const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); return tex(c); }
// caderno com o rabisco da pista
export function sketch() {
  const W = 1024, H = 720, [c, g] = cv(W, H); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(80,120,200,.35)'; g.lineWidth = 2; for (let y = 60; y < H; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = 'rgba(220,60,60,.4)'; g.beginPath(); g.moveTo(90, 0); g.lineTo(90, H); g.stroke();
  g.strokeStyle = '#2a2a33'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
  for (let t = 0; t <= 1.001; t += .01) { const a = t * Math.PI * 2, x = 560 + Math.cos(a) * 300 + Math.cos(a * 3) * 40, y = 380 + Math.sin(a) * 200 + Math.sin(a * 2) * 50; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.font = 'italic 44px "Comic Sans MS", cursive'; g.fillStyle = '#2a2a33'; g.fillText('Fase 1: caminho de lápis', 130, 110);
  noise(g, W, H, 8); return tex(c);
}

// panorama do quarto (pintado, vai ficar desfocado atrás da mesa): janela com luz, estante, pôsteres, cama, porta
export function roomPano(night) {
  const W = 4096, H = 2048, [c, g] = cv(W, H);
  const wall = night ? '#3b2c35' : '#e6dccb', floor = night ? '#2a1d18' : '#8a6446';
  g.fillStyle = wall; g.fillRect(0, 0, W, H); g.fillStyle = night ? '#2c2028' : '#f1ebe0'; g.fillRect(0, 0, W, H * .3); // teto
  g.fillStyle = floor; g.fillRect(0, H * .62, W, H * .38);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${.03 + rand() * .05})`; g.fillRect(0, H * .62 + i * 22, W, 2); }
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, H * .615, W, 10); // rodapé
  // janela (lado do sol): -x fica perto de u=0.75 no mapa equiretangular do three
  const wx = W * .62, wy = H * .3, ww = W * .16, wh = H * .27;
  const sky = g.createLinearGradient(0, wy, 0, wy + wh); if (night) { sky.addColorStop(0, '#0d1838'); sky.addColorStop(1, '#2a3a6a'); } else { sky.addColorStop(0, '#fffdf6'); sky.addColorStop(1, '#fff2d8'); }
  g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
  if (!night) { const gl = g.createRadialGradient(wx + ww / 2, wy + wh / 2, 10, wx + ww / 2, wy + wh / 2, ww * 1.3); gl.addColorStop(0, 'rgba(255,248,225,.75)'); gl.addColorStop(1, 'rgba(255,248,225,0)'); g.fillStyle = gl; g.fillRect(wx - ww, wy - wh, ww * 3, wh * 3); }
  g.fillStyle = '#f7f3ea'; g.fillRect(wx - 14, wy - 14, ww + 28, 18); g.fillRect(wx - 14, wy + wh - 4, ww + 28, 24); g.fillRect(wx - 14, wy, 18, wh); g.fillRect(wx + ww - 4, wy, 18, wh); g.fillRect(wx + ww / 2 - 6, wy, 12, wh); g.fillRect(wx, wy + wh / 2 - 6, ww, 12);
  g.fillStyle = night ? '#5a2f3f' : '#b9cbe0'; g.fillRect(wx - 120, wy - 40, 110, wh + 120); g.fillRect(wx + ww + 10, wy - 40, 110, wh + 120); // cortinas
  if (night) for (let i = 0; i < 40; i++) { const col = ['#ff5a4a', '#ffd84a', '#5ab6ff', '#8aff6a'][i % 4]; g.fillStyle = col; g.beginPath(); g.arc(wx + i * ww / 40, wy + 10 + Math.sin(i / 39 * Math.PI) * 30, 7, 0, 7); g.fill(); }
  // estante com livros e brinquedos
  const sx = W * .08, sy = H * .22, sw = W * .2, shh = H * .4;
  g.fillStyle = '#c79e6e'; g.fillRect(sx, sy, sw, shh);
  const cols = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#8e44ad', '#e67e22', '#ecf0f1', '#34495e', '#d35400'];
  for (let r = 0; r < 4; r++) { const y0 = sy + 18 + r * shh / 4, hh = shh / 4 - 30; g.fillStyle = '#a77d50'; g.fillRect(sx, y0 + hh + 6, sw, 12); let x = sx + 12; while (x < sx + sw - 20) { const w = 14 + rand() * 22, h = hh * (.6 + rand() * .4); g.fillStyle = cols[Math.floor(rand() * 9)]; if (r === 0 && rand() < .5) { g.beginPath(); g.arc(x + w, y0 + hh - w, w, 0, 7); g.fill(); x += w * 2 + 8; continue; } g.fillRect(x, y0 + hh - h + 6, w, h); x += w + 3; } }
  // pôsteres
  [[W * .36, H * .3, 230, 300, '#2b5fb8'], [W * .44, H * .34, 180, 180, '#f2c230'], [W * .86, H * .28, 260, 200, '#c8202a']].forEach(([x, y, w, h, col]) => { g.fillStyle = '#fff'; g.fillRect(x - 8, y - 8, w + 16, h + 16); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) * .28, 0, 7); g.fill(); });
  // porta e cama
  g.fillStyle = night ? '#4a3a3a' : '#f5f0e6'; g.fillRect(W * .9, H * .26, 260, H * .36); g.fillStyle = '#c9a240'; g.beginPath(); g.arc(W * .9 + 225, H * .45, 10, 0, 7); g.fill();
  g.fillStyle = night ? '#2c3a5a' : '#6d8fc9'; g.fillRect(W * .3, H * .5, W * .2, H * .14); g.fillStyle = night ? '#d8d0c8' : '#ffffff'; g.fillRect(W * .3, H * .48, W * .06, H * .05);
  // luminária acesa
  const lx = W * .52, ly = H * .4; const lg = g.createRadialGradient(lx, ly, 5, lx, ly, 260); lg.addColorStop(0, night ? 'rgba(255,200,120,.9)' : 'rgba(255,230,180,.5)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = lg; g.fillRect(lx - 260, ly - 260, 520, 520);
  g.fillStyle = '#e8d6b0'; g.beginPath(); g.moveTo(lx - 50, ly); g.lineTo(lx + 50, ly); g.lineTo(lx + 30, ly - 60); g.lineTo(lx - 30, ly - 60); g.fill();
  noise(g, W, H, 10);
  const t = tex(c); t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
