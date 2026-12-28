/* Iconizados — baralhos e desenho das cartas (pergaminho com moldura de gravura). Criado por Diorge Terra */
(function () {
  'use strict';
  const DECKS = {
    halloween: { name: 'Halloween', sub: 'o baralho original', dark: false },
  };
  const C = { DECKS, cur: 'halloween', data: {}, imgs: {} };
  const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  C.load = async function (deck) {
    if (C.data[deck]) return C.data[deck];
    const r = await fetch(`img/${deck}/data.json`); const d = await r.json();
    d.imgs = await Promise.all(d.slugs.map(s => load(`img/${deck}/${s}.webp`)));
    d.label = i => d.names[i] === 'Fantasma Buuu' ? 'Fantasma (Buuu!)' : d.names[i];
    d.missOf = card => d.gab[String(card)]; d.cardWithout = icon => +Object.keys(d.gab).find(k => d.gab[k] === icon);
    C.data[deck] = d; return d;
  };
  C.D = () => C.data[C.cur];
  C.ORD = ['1ª', '2ª', '3ª', '4ª', '5ª', '6ª'];

  // papel envelhecido, guardado em cache
  const paper = {};
  function paperBg(W, H, dark) {
    const k = W + 'x' + H + dark; if (paper[k]) return paper[k];
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const gr = g.createRadialGradient(W / 2, H * .45, W * .1, W / 2, H / 2, W * .85);
    if (dark) { gr.addColorStop(0, '#3a3129'); gr.addColorStop(1, '#17120e'); } else { gr.addColorStop(0, '#f3e8cf'); gr.addColorStop(.7, '#e2cfa6'); gr.addColorStop(1, '#b89868'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const id = g.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0);
    for (let i = 0; i < 26; i++) { g.fillStyle = dark ? 'rgba(0,0,0,.12)' : `rgba(120,80,30,${Math.random() * .06})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, Math.random() * W * .15, Math.random() * H * .1, Math.random() * 3, 0, 7); g.fill(); }
    return paper[k] = c;
  }
  function frame(g, W, H, ink) {
    g.strokeStyle = ink; g.lineWidth = W * .012; g.strokeRect(W * .03, W * .03, W - W * .06, H - W * .06);
    g.lineWidth = W * .004; g.strokeRect(W * .05, W * .05, W - W * .1, H - W * .1);
    // cantos ornamentados
    [[W * .05, W * .05, 1, 1], [W - W * .05, W * .05, -1, 1], [W * .05, H - W * .05, 1, -1], [W - W * .05, H - W * .05, -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.arc(x, y, W * .035, sx > 0 ? (sy > 0 ? 0 : -Math.PI / 2) : (sy > 0 ? Math.PI / 2 : Math.PI), sx > 0 ? (sy > 0 ? Math.PI / 2 : 0) : (sy > 0 ? Math.PI : Math.PI * 1.5)); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x + sx * W * .02, y + sy * W * .02, W * .007, 0, 7); g.fill(); });
  }
  function seal(g, x, y, r, dark) { // lacre de cera com '?'
    const gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); gr.addColorStop(0, dark ? '#a03a2a' : '#c0442e'); gr.addColorStop(1, dark ? '#4a120c' : '#6e1a12');
    g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = r * (1 + (i % 2 ? .06 : -.02)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = r * .08; g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,220,200,.85)'; g.font = `${r * 1.15}px Fell, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + r * .06);
  }
  // desenha a carta n do baralho (layout 5x6). o.hl = casa destacada, o.ring = cor do destaque
  C.draw = function (cv, card, o) {
    o = o || {}; const d = C.D(), dk = DECKS[C.cur].dark, W = cv.width, H = cv.height, g = cv.getContext('2d'), ink = dk ? '#d8c9a8' : '#2a1c12';
    g.clearRect(0, 0, W, H); g.drawImage(paperBg(W, H, dk), 0, 0); frame(g, W, H, ink);
    g.fillStyle = ink; g.font = `${W * .05}px FellSC, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Iconizados', W / 2, W * .1);
    g.font = `italic ${W * .04}px Fell, Georgia, serif`; g.textAlign = 'right'; g.fillText('nº ' + card, W - W * .09, H - W * .09);
    const L = d.layout[String(card)], x0 = W * .08, y0 = W * .16, cw = (W - W * .16) / 5, chh = (H - W * .16 - W * .2) / 6;
    C.geo = { x0, y0, cw, ch: chh };
    L.forEach((it, i) => {
      const cx = x0 + (i % 5) * cw, cy = y0 + Math.floor(i / 5) * chh;
      if (it === '?') { seal(g, cx + cw / 2, cy + chh / 2, Math.min(cw, chh) * .32, dk); return; }
      const im = d.imgs[it]; if (!im) return; const s = Math.min(cw / im.width, chh / im.height) * .96;
      if (C.cur === 'halloween') { g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(im, cx + (cw - im.width * s) / 2, cy + (chh - im.height * s) / 2, im.width * s, im.height * s); g.restore(); }
      else g.drawImage(im, cx + (cw - im.width * s) / 2, cy + (chh - im.height * s) / 2, im.width * s, im.height * s);
    });
    if (o.hl != null) { const i = o.hl, cx = x0 + (i % 5) * cw + cw / 2, cy = y0 + Math.floor(i / 5) * chh + chh / 2; g.strokeStyle = o.ring || '#c0442e'; g.lineWidth = W * .012; g.beginPath(); g.ellipse(cx, cy, cw * .52, chh * .5, -.1, 0, 7); g.stroke(); }
    return cv;
  };
  C.cellAt = function (cv, px, py) { // px,py em coordenadas do canvas
    const { x0, y0, cw, ch } = C.geo; const c = Math.floor((px - x0) / cw), r = Math.floor((py - y0) / ch); if (c < 0 || c > 4 || r < 0 || r > 5) return -1; return r * 5 + c;
  };
  C.icon = function (cv, i, deck) { // ícone grande sobre pergaminho (para o cavalete)
    const d = C.data[deck || C.cur], dk = DECKS[deck || C.cur].dark, W = cv.width, H = cv.height, g = cv.getContext('2d'), ink = dk ? '#d8c9a8' : '#2a1c12';
    g.drawImage(paperBg(W, H, dk), 0, 0); frame(g, W, H, ink);
    const im = d.imgs[i]; if (im) { const s = Math.min(W * .78 / im.width, H * .6 / im.height); if ((deck || C.cur) === 'halloween') { g.save(); g.globalCompositeOperation = 'multiply'; } g.drawImage(im, (W - im.width * s) / 2, H * .14, im.width * s, im.height * s); g.restore(); }
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${W * .1}px Fell, Georgia, serif`; g.fillText(d.label(i), W / 2, H * .84, W * .84);
    g.font = `italic ${W * .045}px Fell, Georgia, serif`; g.fillText('o ícone da rodada', W / 2, H * .92); return cv;
  };
  C.back = function (cv) { // verso das cartas
    const W = cv.width, H = cv.height, g = cv.getContext('2d');
    if (C.cur === 'halloween' && C.verso) { g.drawImage(C.verso, 0, 0, W, H); return cv; }
    g.fillStyle = '#1a1410'; g.fillRect(0, 0, W, H); g.drawImage(paperBg(W, H, true), 0, 0); frame(g, W, H, '#c9a86a');
    const gr = g.createRadialGradient(W / 2, H * .42, 2, W / 2, H * .42, W * .3); gr.addColorStop(0, '#fff3d0'); gr.addColorStop(.6, '#e8d8a8'); gr.addColorStop(1, 'rgba(232,216,168,0)'); g.fillStyle = gr; g.beginPath(); g.arc(W / 2, H * .42, W * .3, 0, 7); g.fill();
    g.fillStyle = '#17120e'; g.beginPath(); g.moveTo(W * .1, H * .62); for (let x = W * .1; x <= W * .9; x += W * .03) g.lineTo(x, H * .55 - Math.abs(Math.sin(x * .09)) * H * .06); g.lineTo(W * .9, H * .62); g.fill();
    g.fillStyle = '#c9a86a'; g.textAlign = 'center'; g.font = `${W * .11}px FellSC, Georgia, serif`; g.fillText('Iconizados', W / 2, H * .76); g.font = `italic ${W * .05}px Fell, Georgia, serif`; g.fillText(DECKS[C.cur].name, W / 2, H * .84);
    g.font = `${W * .035}px Fell, Georgia, serif`; g.fillText('criado por Diorge Terra', W / 2, H * .92); return cv;
  };
  C.mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  load('img/halloween/verso.webp').then(i => C.verso = i);
  window.CARDS = C;
})();
