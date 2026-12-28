/* =========================================================
   REDI ELOU BLU GRIM — motor de regras (modo Clássico)
   Jogo criado por Diorge Terra D'avila de Almeida.
   Puro: sem tela. A partida é um gerador que pede decisões
   ({p, kind:'roll'|'cell', ...}) e registra eventos para animar.
   ========================================================= */
(function (root) {
  'use strict';
  const COLS = 8, ROWS = 10, N = COLS * ROWS;
  // cores: 0 vermelho, 1 amarelo, 2 azul, 3 verde
  const COLORS = [
    { n: 'Vermelho', h: '#c2362b' },
    { n: 'Amarelo', h: '#d9a521' },
    { n: 'Azul', h: '#2b4f9e' },
    { n: 'Verde', h: '#3f8a4a' },
  ];
  // posição da cor dentro de cada casa (o furo da carta mostra essa cor)
  // casa real: amarelo superior esquerdo, azul superior direito, vermelho inferior direito, verde inferior esquerdo
  const QUAD = { 1: [0, 0], 2: [1, 0], 0: [1, 1], 3: [0, 1] }; // [coluna, linha] do quadrante
  const CORNER = [[7, 9], [0, 0], [7, 0], [0, 9]];
  const DIST = { 1: 8, 2: 13, 3: 19, 4: 19, 5: 13, 6: 8 };
  const EFF = {
    6: { t: 'AZAR', s: 0, d: 'Devolva 2 peças suas ao monte.' },
    5: { t: 'SORTE', s: 1, d: 'Quem tem mais peças te entrega 2.' },
    4: { t: 'AZAR', s: 0, d: 'Você perde a próxima jogada.' },
    3: { t: 'SORTE', s: 1, d: 'Uma peça do oponente passa para a sua cor.' },
    2: { t: 'AZAR', s: 0, d: 'Uma peça sua passa para o oponente.' },
    1: { t: 'SORTE', s: 1, d: 'Vire mais uma peça sua.' },
  };

  /* ---------- modos ---------- */
  const MODES = {
    classico: { n: 'Clássico', d: 'As regras do jogo físico, sem itens no tabuleiro.', th: 'outono' },
    facil: { n: 'Fácil', d: 'Quem é gente tira +1 peça no dado, e há amuletos bons espalhados pela mesa.', th: 'primavera', humanPlus: 1, items: { dice: 2, shield: 2, cards: 2, luck: 2 } },
    dificil: { n: 'Difícil', d: 'Os bots tiram +1 peça no dado. Há buracos no tatame e trouxas misteriosas (boas… ou não).', th: 'outono', botPlus: 1, items: { trap: 5, mystery: 4, shield: 1 } },
    sakura: { n: 'Jardim de Cerejeiras', d: 'Amuletos bons e 4 pergaminhos. Quem tiver os 4 pergaminhos ao mesmo tempo vence na hora.', th: 'primavera', items: { dice: 2, shield: 2, cards: 2, luck: 2, scroll: 4 } },
    yokai: { n: 'Noite dos Yōkai', d: 'Lanternas assombradas andam pelo tabuleiro e mordem peças. Cerque uma por todos os lados para ela sumir (+2 pontos). O talismã ofuda espanta as que estiverem perto.', th: 'yokai', items: { trap: 3, bomb: 3, shield: 2 }, yokai: 3 },
    relampago: { n: 'Relâmpago', d: 'Só 10 rodadas e todo mundo tira +1 peça no dado. Quem chegar primeiro ao kabuto dourado do centro ganha +5 pontos e joga de novo.', th: 'verao', allPlus: 1, rounds: 10, crown: true, items: { dice: 2, cards: 2 } },
    natal: { n: 'Natal', d: 'Presentes espalhados pela mesa: quase sempre coisa boa… mas às vezes vem carvão.', th: 'natal', fest: 1, items: { gift: 8 } },
    halloween: { n: 'Halloween', d: 'Abóboras de doce ou travessura e dois fantasmas passeando pelo tabuleiro. Cerque um fantasma para ele sumir.', th: 'halloween', fest: 1, items: { pumpkin: 7, bomb: 2 }, yokai: 2 },
    carnaval: { n: 'Carnaval', d: 'Máscaras puxam uma peça vizinha para o seu bloco e confetes dão +2 peças.', th: 'carnaval', fest: 1, items: { mask: 5, confetti: 4 } },
    pascoa: { n: 'Páscoa', d: 'Ovos escondidos debaixo das casas: cada ovo vale +1 ponto, e o ovo dourado vale +3 e mais uma jogada.', th: 'pascoa', fest: 1, items: { egg: 10, goldegg: 2 } },
  };
  const ITEMS = {
    dice: { n: 'Daruma', d: 'Joga de novo.', g: 1 },
    shield: { n: 'Omamori', d: 'Essa casa e as vizinhas ficam protegidas para você.', g: 1 },
    cards: { n: 'Leque da sorte', d: 'Coloca mais 2 peças do monte.', g: 1 },
    luck: { n: 'Maneki-neko', d: 'Cancela o seu próximo AZAR.', g: 1 },
    trap: { n: 'Buraco no tatame', d: 'A peça cai e volta ao monte.', g: 0 },
    mystery: { n: 'Trouxa misteriosa', d: 'Pode ser boa… ou não.', g: .5 },
    bomb: { n: 'Ofuda', d: 'Espanta os assombrados por perto.', g: 1 },
    scroll: { n: 'Pergaminho', d: 'Junte os 4 e vença na hora.', g: 1, keep: 1 },
    crown: { n: 'Kabuto dourado', d: '+5 pontos e joga de novo.', g: 1 },
    gift: { n: 'Presente', d: 'Abra para ver o que tem dentro.', g: .8 },
    pumpkin: { n: 'Abóbora', d: 'Doce ou travessura?', g: .5 },
    mask: { n: 'Máscara', d: 'Puxa uma peça vizinha para o seu bloco.', g: 1 },
    confetti: { n: 'Confete', d: 'Coloca mais 2 peças do monte.', g: 1 },
    egg: { n: 'Ovo de chocolate', d: '+1 ponto.', g: 1, hid: 1 },
    goldegg: { n: 'Ovo dourado', d: '+3 pontos e joga de novo.', g: 1, hid: 1 },
  };
  /* Aventura: oito fases pelas quatro estações */
  const PHASES = [
    { n: 'Primeiras flores', th: 'primavera', mode: 'facil', bots: 1, diff: 0 },
    { n: 'Pergaminhos sob as cerejeiras', th: 'primavera', mode: 'sakura', bots: 1, diff: 1 },
    { n: 'Festival de verão', th: 'verao', mode: 'classico', bots: 2, diff: 1 },
    { n: 'Tempestade de verão', th: 'verao', mode: 'relampago', bots: 2, diff: 1 },
    { n: 'Folhas vermelhas', th: 'outono', mode: 'dificil', bots: 2, diff: 1 },
    { n: 'Noite dos Yōkai', th: 'yokai', mode: 'yokai', bots: 3, diff: 1 },
    { n: 'Primeira neve', th: 'inverno', mode: 'classico', bots: 3, diff: 1, ice: 1 },
    { n: 'Nevasca', th: 'inverno', mode: 'dificil', bots: 3, diff: 2, ice: 1 },
  ];

  const idx = (x, y) => y * COLS + x;
  const xy = i => [i % COLS, (i / COLS) | 0];
  const NB = [];
  for (let i = 0; i < N; i++) {
    const [x, y] = xy(i), a = [];
    if (x + 1 < COLS) a.push(idx(x + 1, y));
    if (x > 0) a.push(idx(x - 1, y));
    if (y + 1 < ROWS) a.push(idx(x, y + 1));
    if (y > 0) a.push(idx(x, y - 1));
    NB.push(a);
  }

  function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* seats: [{c, name, kind:'human'|'bot'|'net', diff:0|1|2}] */
  function newGame(seats, rnd, opt) {
    rnd = rnd || Math.random; opt = opt || {};
    const mode = MODES[opt.mode] ? opt.mode : 'classico', M = MODES[mode];
    const deck = [];
    for (const n in DIST) for (let k = 0; k < DIST[n]; k++) deck.push(+n);
    shuffle(deck, rnd);
    const G = {
      v: 1, mode, th: opt.th || M.th, iceOn: !!opt.ice, cells: Array(N).fill(null), deck,
      players: seats.map((s, i) => ({ id: i, c: s.c, name: s.name, kind: s.kind, diff: s.diff == null ? 1 : s.diff, net: s.net || null, active: true, skip: false, bonus: 0, luck: 0, again: false })),
      turn: 0, first: 0, round: 0, acts: 0, phase: 'order',
      ev: [], evSeq: 0, over: false, winners: [], why: '',
      items: Array(N).fill(null), yokai: [], ice: {}, prot: {}, yid: 0,
    };
    // casas reservadas: os 4 cantos de partida e o que está perto deles
    const near = i => CORNER.some(([x, y]) => { const [a, b] = xy(i); return Math.abs(a - x) + Math.abs(b - y) <= 2; });
    const free = []; for (let i = 0; i < N; i++) if (!near(i)) free.push(i);
    shuffle(free, rnd);
    const center = idx(3, 4);
    if (M.crown) { G.items[center] = { k: 'crown' }; free.splice(free.indexOf(center), 1); }
    for (const k in (M.items || {})) for (let j = 0; j < M.items[k] && free.length; j++) G.items[free.pop()] = { k };
    for (let j = 0; j < (M.yokai || 0) && free.length; j++) G.yokai.push({ id: ++G.yid, i: free.pop() });
    if (G.iceOn) for (let j = 0; j < 8 && free.length; j++) G.ice[free.pop()] = 3 + Math.floor(rnd() * 4);
    return G;
  }

  /* ---------- consultas ---------- */
  const own = (G, c) => { const r = []; for (let i = 0; i < N; i++) { const z = G.cells[i]; if (z && z.o === c) r.push(i); } return r; };
  const hiddenOf = (G, c) => own(G, c).filter(i => !G.cells[i].r);
  const yAt = (G, i) => G.yokai.find(y => y.i === i);
  const isOpen = (G, i) => !G.cells[i] && !G.ice[i] && !yAt(G, i);
  const M_ = G => MODES[G.mode] || MODES.classico;
  // peça protegida por omamori contra quem não é o dono
  const safe = (G, i, by) => { const z = G.cells[i]; return !!(z && G.prot[i] === z.o && by !== z.o); };
  const freeN = (G, i) => NB[i].filter(j => isOpen(G, j)).length;
  function legal(G, c) {
    const mine = own(G, c);
    if (!mine.length) {
      const [x, y] = CORNER[c], k = idx(x, y);
      if (isOpen(G, k)) return [k];
      const r = []; for (let i = 0; i < N; i++) if (isOpen(G, i)) r.push(i); return r;
    }
    const s = new Set(); mine.forEach(m => NB[m].forEach(n => { if (isOpen(G, n)) s.add(n); }));
    return [...s];
  }
  const blocked = (G, p) => !hiddenOf(G, p.c).length && !legal(G, p.c).length;
  const score = (G, p) => own(G, p.c).length + (p.bonus || 0);
  const activeP = G => G.players.filter(p => p.active);

  function ev(G, t, o) { G.evSeq++; G.ev.push(Object.assign({ t, q: G.evSeq }, o || {})); if (G.ev.length > 120) G.ev.shift(); }

  /* ---------- fim de jogo ---------- */
  function finish(G, ws, why) { G.over = true; G.phase = 'over'; G.winners = ws.map(p => p.id); G.why = why; ev(G, 'end', { w: G.winners, why }); }
  function byCount(G, why) { const act = activeP(G); const mx = Math.max(...act.map(p => score(G, p))); finish(G, act.filter(p => score(G, p) === mx), why); }
  function checkEnd(G) {
    const act = activeP(G);
    const scr = []; for (let i = 0; i < N; i++) if (G.items[i] && G.items[i].k === 'scroll') scr.push(i);
    if (scr.length) { const z0 = G.cells[scr[0]]; if (z0 && scr.every(i => G.cells[i] && G.cells[i].o === z0.o)) { const w = act.find(p => p.c === z0.o); if (w) { finish(G, [w], 'reuniu os 4 pergaminhos'); return true; } } }
    if (act.length === 1) { finish(G, [act[0]], 'travou todos os oponentes e dominou o tabuleiro'); return true; }
    if (act.length === 0) { finish(G, [], 'todos ficaram travados juntos'); return true; }
    if (act.every(p => blocked(G, p))) { byCount(G, 'todos travaram ao mesmo tempo, vence quem tem mais peças'); return true; }
    if (!G.deck.length && act.every(p => !hiddenOf(G, p.c).length)) { byCount(G, 'ninguém mais consegue jogar, vence quem tem mais peças'); return true; }
    if (G.acts > 700) { byCount(G, 'a partida chegou ao fim do tempo, vence quem tem mais peças'); return true; }
    return false;
  }

  /* ---------- ações ---------- */
  function* place(G, p, nums, why) {
    nums = nums.slice();
    for (let i = 0; i < nums.length; i++) {
      const L = legal(G, p.c);
      if (!L.length) {
        const rest = nums.slice(i); G.deck.push(...rest); shuffle(G.deck, Math.random);
        ev(G, 'back', { p: p.id, k: rest.length }); return;
      }
      const c = yield { p: p.id, kind: 'cell', opts: L, why, left: nums.length - i };
      const at = L.includes(c) ? c : L[0];
      G.cells[at] = { o: p.c, n: nums[i], r: false };
      ev(G, 'place', { i: at, o: p.c, p: p.id });
      if (G.items[at] && !G.items[at].used) yield* useItem(G, p, at, G.items[at].k, nums);
      yokaiTrapped(G, p);
    }
  }
  function moreCards(G, p, nums, k) { const extra = G.deck.splice(-Math.min(k, G.deck.length)); nums.push(...extra); ev(G, 'more', { p: p.id, k: extra.length }); }
  function* useItem(G, p, at, k, nums, viaMystery) {
    const I = ITEMS[k] || {};
    if (!viaMystery) { if (I.keep) { if (!G.items[at].seen) { G.items[at].seen = 1; ev(G, 'item', { p: p.id, i: at, k }); } return; } G.items[at] = null; ev(G, 'item', { p: p.id, i: at, k }); }
    switch (k) {
      case 'dice': p.again = true; break;
      case 'cards': case 'confetti': moreCards(G, p, nums, 2); break;
      case 'luck': p.luck++; break;
      case 'shield': [at].concat(NB[at]).forEach(j => { G.prot[j] = p.c; }); ev(G, 'prot', { p: p.id, i: at, c: p.c, cells: [at].concat(NB[at]) }); break;
      case 'trap': if (G.cells[at] && G.cells[at].o === p.c) removeCard(G, at, true); break;
      case 'bomb': {
        const [x, y] = xy(at), gone = G.yokai.filter(z => { const [a, b] = xy(z.i); return Math.abs(a - x) + Math.abs(b - y) <= 3; });
        gone.forEach(z => { G.yokai.splice(G.yokai.indexOf(z), 1); ev(G, 'yGone', { y: z.id, i: z.i, by: p.id, how: 'bomb' }); });
        if (!gone.length) ev(G, 'none', { p: p.id, n: 'bomb' }); break;
      }
      case 'crown': p.bonus += 5; p.again = true; ev(G, 'bonus', { p: p.id, k: 5 }); break;
      case 'egg': p.bonus += 1; ev(G, 'bonus', { p: p.id, k: 1 }); break;
      case 'goldegg': p.bonus += 3; p.again = true; ev(G, 'bonus', { p: p.id, k: 3 }); break;
      case 'mystery': {
        const r = pickW([['cards', 3], ['dice', 2], ['luck', 2], ['shield', 1], ['trap', 2], ['skip', 2], ['lose', 2]]);
        ev(G, 'mystery', { p: p.id, r });
        if (r === 'skip') { p.skip = true; ev(G, 'willSkip', { p: p.id }); }
        else if (r === 'lose') { const m = own(G, p.c).filter(j => j !== at); if (m.length) removeCard(G, m[Math.floor(Math.random() * m.length)], true); }
        else yield* useItem(G, p, at, r, nums, true);
        break;
      }
      case 'gift': {
        const r = pickW([['cards', 4], ['dice', 3], ['luck', 2], ['star', 2], ['coal', 2]]);
        ev(G, 'gift', { p: p.id, r });
        if (r === 'coal') { p.skip = true; ev(G, 'willSkip', { p: p.id }); }
        else if (r === 'star') { p.bonus += 2; ev(G, 'bonus', { p: p.id, k: 2 }); }
        else yield* useItem(G, p, at, r, nums, true);
        break;
      }
      case 'pumpkin': {
        const r = pickW([['candy', 3], ['cards', 3], ['trick', 2], ['lose', 2]]);
        ev(G, 'pumpkin', { p: p.id, r });
        if (r === 'candy') { p.bonus += 2; ev(G, 'bonus', { p: p.id, k: 2 }); }
        else if (r === 'cards') moreCards(G, p, nums, 2);
        else if (r === 'trick') { p.skip = true; ev(G, 'willSkip', { p: p.id }); }
        else { const m = own(G, p.c); if (m.length) removeCard(G, m[Math.floor(Math.random() * m.length)], true); }
        break;
      }
      case 'mask': {
        const opts = NB[at].filter(j => G.cells[j] && G.cells[j].o !== p.c && !safe(G, j, p.c));
        if (!opts.length) { p.bonus += 1; ev(G, 'bonus', { p: p.id, k: 1 }); break; }
        const c = yield { p: p.id, kind: 'cell', opts, why: 'mask', left: 1 };
        const j = opts.includes(c) ? c : opts[0], from = G.cells[j].o;
        G.cells[j].o = p.c; ev(G, 'convert', { i: j, o: p.c, from });
        break;
      }
    }
  }
  function pickW(list) { const t = list.reduce((a, b) => a + b[1], 0); let r = Math.random() * t; for (const [k, w] of list) { if ((r -= w) < 0) return k; } return list[0][0]; }
  // assombrado cercado por todos os lados some, e quem fechou o cerco ganha 2 pontos
  function yokaiTrapped(G, p) {
    for (const z of G.yokai.slice()) {
      if (NB[z.i].every(j => G.cells[j] || G.ice[j] || yAt(G, j))) { G.yokai.splice(G.yokai.indexOf(z), 1); if (p) p.bonus += 2; ev(G, 'yGone', { y: z.id, i: z.i, by: p ? p.id : null, how: 'trap' }); if (p) ev(G, 'bonus', { p: p.id, k: 2 }); }
    }
  }
  /* fim de rodada: assombrados andam e mordem, gelo derrete, nevasca */
  function roundEnd(G) {
    for (const z of G.yokai.slice()) {
      const mv = NB[z.i].filter(j => isOpen(G, j) && !(G.items[j] && !ITEMS[G.items[j].k].hid));
      if (!mv.length) continue;
      const to = mv[Math.floor(Math.random() * mv.length)], from = z.i; z.i = to; ev(G, 'yMove', { y: z.id, from, to });
      const bite = NB[to].filter(j => G.cells[j] && !safe(G, j, -1));
      if (bite.length && Math.random() < .75) { const j = bite[Math.floor(Math.random() * bite.length)]; ev(G, 'yBite', { y: z.id, i: j, o: G.cells[j].o }); removeCard(G, j, true); }
    }
    yokaiTrapped(G, null);
    if (G.iceOn) {
      for (const i in G.ice) if (--G.ice[i] <= 0) { delete G.ice[i]; ev(G, 'melt', { i: +i }); }
      if (G.round % 3 === 0) {
        const f = []; for (let i = 0; i < N; i++) if (isOpen(G, i) && !G.items[i] && !CORNER.some(([x, y]) => idx(x, y) === i)) f.push(i);
        shuffle(f, Math.random); const add = f.slice(0, 2); add.forEach(i => { G.ice[i] = 3 + Math.floor(Math.random() * 3); });
        if (add.length) ev(G, 'snow', { cells: add });
      }
    }
  }
  function removeCard(G, i, toDeck) {
    const n = G.cells[i].n, o = G.cells[i].o; G.cells[i] = null;
    if (toDeck) { G.deck.push(n); shuffle(G.deck, Math.random); }
    ev(G, 'remove', { i, o, toDeck: !!toDeck });
    return n;
  }
  function* reveal(G, p, i) {
    G.cells[i].r = true; const n = G.cells[i].n;
    ev(G, 'flip', { i, n, p: p.id });
    yield* effect(G, p, n);
  }
  function* effect(G, p, n) {
    if (!EFF[n].s && p.luck > 0) { p.luck--; ev(G, 'eff', { p: p.id, n }); ev(G, 'lucky', { p: p.id, n }); return; }
    ev(G, 'eff', { p: p.id, n });
    if (n === 6) {
      const k = Math.min(2, own(G, p.c).length);
      for (let j = 0; j < k; j++) {
        const opts = own(G, p.c); if (!opts.length) break;
        const c = yield { p: p.id, kind: 'cell', opts, why: 'e6', left: k - j };
        removeCard(G, opts.includes(c) ? c : opts[0], true);
      }
    } else if (n === 5) {
      const opp = G.players.filter(q => q !== p && q.active).map(q => ({ q, k: own(G, q.c).length })).filter(o => o.k > 0);
      if (!opp.length) { ev(G, 'none', { p: p.id, n }); return; }
      const mx = Math.max(...opp.map(o => o.k)), top = opp.filter(o => o.k === mx), t = top[Math.floor(Math.random() * top.length)].q, take = Math.min(2, mx);
      ev(G, 'target', { p: p.id, tg: t.id, n });
      const nums = [];
      for (let j = 0; j < take; j++) {
        const opts = own(G, t.c).filter(i => !safe(G, i, p.c)); if (!opts.length) break;
        const c = yield { p: p.id, kind: 'cell', opts, why: 'e5', left: take - j, t: t.id };
        nums.push(removeCard(G, opts.includes(c) ? c : opts[0], false));
      }
      yield* place(G, p, nums, 'e5p');
    } else if (n === 4) {
      p.skip = true; ev(G, 'willSkip', { p: p.id });
    } else if (n === 3) {
      const opts = []; for (let i = 0; i < N; i++) { const z = G.cells[i]; if (z && z.o !== p.c && !safe(G, i, p.c)) opts.push(i); }
      if (!opts.length) { ev(G, 'none', { p: p.id, n }); return; }
      const c = yield { p: p.id, kind: 'cell', opts, why: 'e3', left: 1 };
      const at = opts.includes(c) ? c : opts[0], from = G.cells[at].o;
      G.cells[at].o = p.c; ev(G, 'convert', { i: at, o: p.c, from });
    } else if (n === 2) {
      const mine = own(G, p.c), rec = G.players.filter(q => q !== p && q.active).sort((a, b) => own(G, a.c).length - own(G, b.c).length)[0];
      if (!mine.length || !rec) { ev(G, 'none', { p: p.id, n }); return; }
      ev(G, 'target', { p: p.id, tg: rec.id, n });
      const c = yield { p: p.id, kind: 'cell', opts: mine, why: 'e2', left: 1, t: rec.id };
      const at = mine.includes(c) ? c : mine[0];
      G.cells[at].o = rec.c; ev(G, 'convert', { i: at, o: rec.c, from: p.c });
    } else if (n === 1) {
      const h = hiddenOf(G, p.c);
      if (!h.length) { ev(G, 'none', { p: p.id, n }); return; }
      const c = yield { p: p.id, kind: 'cell', opts: h, why: 'e1', left: 1 };
      yield* reveal(G, p, h.includes(c) ? c : h[0]);
    }
  }

  function* turn(G, p) {
    const hidden = hiddenOf(G, p.c);
    if (!hidden.length) {
      if (!G.deck.length) { ev(G, 'empty', { p: p.id }); return; }
      yield { p: p.id, kind: 'roll', why: own(G, p.c).length ? 'roll' : 'start' };
      const d = 1 + Math.floor(Math.random() * 6), M = M_(G);
      const plus = (M.allPlus || 0) + (p.kind === 'bot' ? (M.botPlus || 0) : (M.humanPlus || 0));
      const nums = G.deck.splice(-Math.min(d + plus, G.deck.length));
      ev(G, 'roll', { p: p.id, n: d, k: nums.length, plus });
      yield* place(G, p, nums, 'place');
    } else {
      const c = yield { p: p.id, kind: 'cell', opts: hidden, why: 'flip', left: 1 };
      yield* reveal(G, p, hidden.includes(c) ? c : hidden[0]);
    }
  }

  function* decideOrder(G) {
    let cand = G.players.slice();
    for (;;) {
      const res = [];
      for (const p of cand) {
        G.turn = p.id;
        yield { p: p.id, kind: 'roll', why: 'order' };
        const n = 1 + Math.floor(Math.random() * 6);
        ev(G, 'roll', { p: p.id, n, order: true }); res.push({ p, n });
      }
      const mx = Math.max(...res.map(r => r.n)), top = res.filter(r => r.n === mx);
      if (top.length === 1) { G.turn = G.first = top[0].p.id; ev(G, 'first', { p: top[0].p.id, n: mx }); return; }
      ev(G, 'tie', { ps: top.map(t => t.p.id) }); cand = top.map(t => t.p);
    }
  }

  function* game(G) {
    G.phase = 'order';
    yield* decideOrder(G);
    G.phase = 'play';
    for (;;) {
      const p = G.players[G.turn];
      if (p.active) {
        ev(G, 'turn', { p: p.id });
        if (blocked(G, p)) {
          if (checkEnd(G)) return;
          p.active = false; ev(G, 'out', { p: p.id });
        } else if (p.skip) { p.skip = false; ev(G, 'skip', { p: p.id }); }
        else {
          yield* turn(G, p);
          for (let k = 0; k < 3 && p.again && p.active && !G.over; k++) { p.again = false; if (checkEnd(G)) return; if (blocked(G, p)) break; ev(G, 'again', { p: p.id }); yield* turn(G, p); }
          p.again = false;
        }
        if (checkEnd(G)) return;
      }
      G.turn = (G.turn + 1) % G.players.length; G.acts++;
      if (G.turn === G.first) {
        G.round++; roundEnd(G);
        const R = M_(G).rounds; if (R && G.round >= R) { byCount(G, `as ${R} rodadas acabaram, vence quem fez mais pontos`); return; }
        ev(G, 'round', { r: G.round, left: R ? R - G.round : null });
        if (checkEnd(G)) return;
      }
    }
  }

  /* ---------- bots (fácil, normal, difícil) ---------- */
  function cellScore(G, p, q) {
    const hard = p.diff >= 2, opps = G.players.filter(o => o !== p && o.active);
    const oppLegal = hard ? new Set([].concat(...opps.map(o => legal(G, o.c)))) : null;
    const center = i => { const [x, y] = xy(i); return Math.abs(x - 3.5) + Math.abs(y - 4.5); };
    const mineNb = i => NB[i].filter(j => G.cells[j] && G.cells[j].o === p.c).length;
    switch (q.why) {
      case 'place': case 'e5p': return i => {
        let s = 0; NB[i].forEach(j => { if (isOpen(G, j)) s += 1.1; else if (G.cells[j] && G.cells[j].o !== p.c) s += hard ? 3.2 : 2.2; });
        if (hard && oppLegal.has(i)) s += 1.6;
        const it = G.items[i];
        if (it && !(ITEMS[it.k] || {}).hid) { const I = ITEMS[it.k]; s += it.k === 'trap' ? (p.diff >= 1 ? -7 : -1) : it.k === 'crown' ? 9 : it.k === 'scroll' ? 5 : it.k === 'bomb' ? (G.yokai.length ? 3 : .5) : (I.g || 0) * 3; }
        if (G.yokai.length && p.diff >= 1) NB[i].forEach(j => { if (yAt(G, j)) s -= 1.2; });
        return s - center(i) * (hard ? 0.3 : 0.18);
      };
      case 'mask': return i => mineNb(i) * 2 + (G.cells[i].r ? 0 : 1);
      case 'e6': return i => (G.cells[i].r ? 6 : 0) - freeN(G, i);
      case 'e5': return i => freeN(G, i) * 1.5 + (G.cells[i].r ? 0 : 2) + mineNb(i);
      case 'e3': return i => mineNb(i) * 2 + freeN(G, i) * 1.3 + (G.cells[i].r ? 0 : 1.5);
      case 'e2': return i => (G.cells[i].r ? 4 : 0) - freeN(G, i) * 1.3;
      default: return () => 0;
    }
  }
  function botAnswer(G, q) {
    if (q.kind === 'roll') return true;
    const p = G.players[q.p], f = cellScore(G, p, q), opts = q.opts;
    if (!opts || !opts.length) return null;
    if (p.diff <= 0 && Math.random() < 0.55) return opts[Math.floor(Math.random() * opts.length)];
    const noise = p.diff >= 2 ? 0.2 : 0.6;
    let best = opts[0], bs = -1e9;
    for (const i of opts) { const s = f(i) + Math.random() * noise; if (s > bs) { bs = s; best = i; } }
    return best;
  }

  /* estado seguro para quem está do outro lado da rede: sem números escondidos nem ordem do monte */
  function publicState(G) {
    return {
      v: G.v, cells: G.cells.map(z => z ? { o: z.o, r: z.r, n: z.r ? z.n : 0 } : null), deck: G.deck.length,
      players: G.players.map(p => ({ id: p.id, c: p.c, name: p.name, kind: p.kind === 'net' ? 'net' : p.kind, net: p.net, active: p.active, skip: p.skip, bonus: p.bonus || 0 })),
      turn: G.turn, first: G.first, round: G.round, phase: G.phase, ev: G.ev.slice(-40), evSeq: G.evSeq, over: G.over, winners: G.winners, why: G.why,
      mode: G.mode, th: G.th, iceOn: G.iceOn, items: G.items.map(it => it && !(ITEMS[it.k] || {}).hid ? { k: it.k } : null), yokai: G.yokai.map(y => ({ id: y.id, i: y.i })), ice: Object.assign({}, G.ice), prot: Object.assign({}, G.prot), bonus: G.players.map(p => p.bonus || 0),
    };
  }

  const API = { COLS, ROWS, N, COLORS, QUAD, CORNER, DIST, EFF, NB, MODES, ITEMS, PHASES, idx, xy, newGame, game, own, hiddenOf, legal, blocked, score, botAnswer, publicState, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RG = API;
})(typeof window !== 'undefined' ? window : globalThis);
