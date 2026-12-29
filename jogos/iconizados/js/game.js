/* =========================================================
   ICONIZADOS — regras, bonecos, modos (mesa, bonecos, online
   até 30), menu, introdução e transições.
   Criado por Diorge Terra.
   ========================================================= */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const TEST = /[?&]t=1/.test(location.search), TSF = TEST ? .05 : 1;
  if (TEST) S.speedMul = .08;
  const sleep = ms => new Promise(r => setTimeout(r, ms * TSF));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const TIMES = ['manha', 'tarde', 'noite'], TNAME = { manha: 'manhã', tarde: 'tarde', noite: 'noite' };
  const BOTN = ['Abigail', 'Ezequiel', 'Prudência', 'Josias', 'Mercy', 'Tobias', 'Constância', 'Elias', 'Temperança', 'Barnabé', 'Ofélia', 'Silas', 'Rute', 'Gideão', 'Hester', 'Caleb'];
  const col = i => S.PCOL[i % S.PCOL.length];

  const CFG = Object.assign({ deck: 'halloween', time: 'tarde', snd: true, names: [], n: 4, me: '', bots: 4, smart: false, target: 10, rel: false, sur: false, talk: 60 }, (() => { try { return JSON.parse(localStorage.getItem('iz2') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('iz2', JSON.stringify(CFG)); } catch (e) { } };

  const GAME = window.GAME = { G: null };
  const ABORT = new Error('abort');
  let CUR = null; // resolver da pergunta aberta
  const chk = g => { if (GAME.G !== g || g.dead) throw ABORT; };

  /* ---------------- interface ---------------- */
  const sheet = (html, full) => { const sh = $('sheet'); $('sh').innerHTML = html; sh.classList.toggle('full', !!full); sh.classList.remove('off'); $('sh').scrollTop = 0; return $('sh'); };
  const hideSheet = () => $('sheet').classList.add('off');
  function ask(html, full, bind) {
    return new Promise(res => {
      const el = sheet(html, full); CUR = v => { CUR = null; res(v); };
      el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (b.disabled) return; AU.sfx('tap'); const f = CUR; f && f(b.dataset.a); });
      bind && bind(el);
    });
  }
  GAME.toast = function (m, ms) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms || 2600); };
  GAME.info = (h, p) => { showPanel('pSet', `<button class="x" data-close>×</button><h2>${h}</h2><p>${p}</p>`); };
  function showPanel(id, html) { const p = $(id); if (html != null) p.querySelector('.box').innerHTML = html; p.classList.add('show'); p.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { p.classList.remove('show'); AU.sfx('tap'); p.onclose && p.onclose(); }); return p; }
  const closePanel = id => $(id).classList.remove('show');
  function timerBar(sec, onEnd, g) {
    let left = sec; const t0 = Date.now(); const upd = () => { const el = document.querySelector('#tmr i'), tx = document.querySelector('#tmrT'); left = Math.max(0, sec - (Date.now() - t0) / 1000 / TSF); if (el) el.style.width = (left / sec * 100) + '%'; if (tx) tx.textContent = Math.ceil(left) + ' s'; };
    upd(); const h = setInterval(() => { if (g && GAME.G !== g) return clearInterval(h); upd(); if (left <= 5 && left > 0) AU.sfx('tick'); if (left <= 0) { clearInterval(h); onEnd && onEnd(); } }, 1000 * TSF);
    return () => clearInterval(h);
  }
  const iconImg = i => { const d = CARDS.D(), im = d.imgs[i]; return im ? `<img src="${im.src}" alt="">` : ''; };
  const iconHead = (txt) => { const G = GAME.G; return `<div class="iconrow">${iconImg(G.icon)}<div><div class="h">${CARDS.D().label(G.icon)}</div><div class="p" style="margin:0">${txt || 'o ícone da rodada'}</div></div></div>`; };
  function hud() {
    const G = GAME.G; if (!G) return;
    $('hudInfo').innerHTML = `Rodada ${G.round || 1}<small>${TNAME[S.timeK]} · alvo ${G.target} pontos</small>`;
    $('hCard').classList.toggle('hide', !(G.myCard));
  }
  // carta em tela cheia; com pick=true devolve a casa tocada
  let cardClose = null;
  function cardModal(card, o) {
    o = o || {}; closeCard();
    return new Promise(res => {
      const m = document.createElement('div'); m.id = 'cardM';
      const cv = CARDS.mk(900, 1260); CARDS.draw(cv, card, { hl: o.hl, ring: o.ring });
      m.innerHTML = `${o.title ? `<div class="h">${o.title}</div>` : ''}${o.text ? `<div class="p">${o.text}</div>` : ''}${o.timer ? '<div class="timer" id="tmr" style="width:min(94vw,480px)"><i></i></div>' : ''}`;
      m.appendChild(cv);
      const b = document.createElement('button'); b.className = 'btn' + (o.pick ? ' alt' : ''); b.textContent = o.btn || (o.pick ? 'Não sei… escolher qualquer casa' : 'Fechar'); m.appendChild(b);
      document.body.appendChild(m); AU.sfx('card');
      const done = v => { if (!m.parentNode) return; m.remove(); cardClose = null; stopT && stopT(); res(v); };
      cardClose = () => done(undefined);
      let stopT = o.timer ? timerBar(o.timer, () => done(o.pick ? pickRandom(card) : 'ok')) : null;
      b.onclick = () => { AU.sfx('tap'); done(o.pick ? pickRandom(card) : 'ok'); };
      if (o.pick) cv.onclick = e => {
        const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * cv.width, y = (e.clientY - r.top) / r.height * cv.height; const c = CARDS.cellAt(cv, x, y);
        if (c < 0) return; const L = CARDS.D().layout[String(card)]; if (L[c] === '?') { GAME.toast('Essa é a casinha do lacre: escolha um ícone.'); return; }
        AU.sfx('pick'); CARDS.draw(cv, card, { hl: c, ring: '#e3913f' }); cv.onclick = null; setTimeout(() => done(c), 380 * TSF);
      };
    });
  }
  function closeCard() { cardClose && cardClose(); }
  const pickRandom = card => { const L = CARDS.D().layout[String(card)]; const c = L.map((x, i) => x === '?' ? -1 : i).filter(i => i >= 0); return pick(c); };

  /* ---------------- regras ---------------- */
  function clueFor(card, cell) {
    const d = CARDS.D(), L = d.layout[String(card)], r = Math.floor(cell / 5), c = cell % 5, nb = [];
    const nm = k => `<i>${esc(d.label(L[k]))}</i>`;
    if (c > 0 && L[cell - 1] !== '?') nb.push('à direita de ' + nm(cell - 1)); if (c < 4 && L[cell + 1] !== '?') nb.push('à esquerda de ' + nm(cell + 1));
    if (r > 0 && L[cell - 5] !== '?') nb.push('logo abaixo de ' + nm(cell - 5)); if (r < 5 && L[cell + 5] !== '?') nb.push('logo acima de ' + nm(cell + 5));
    return `Está na ${CARDS.ORD[r]} linha, ${pick(nb)}.`;
  }
  function neighbor(card, cell, dir) {
    const d = CARDS.D(), L = d.layout[String(card)], r = Math.floor(cell / 5), c = cell % 5; let k = null;
    if (dir === 'cima' && r > 0) k = cell - 5; if (dir === 'baixo' && r < 5) k = cell + 5; if (dir === 'esq' && c > 0) k = cell - 1; if (dir === 'dir' && c < 4) k = cell + 1;
    if (k == null) return 'Nada, fica na beirada da carta.'; if (L[k] === '?') return 'O lacre do ponto de interrogação.'; return d.label(L[k]) + '.';
  }
  const DIRS = { cima: 'acima', baixo: 'abaixo', esq: 'à esquerda', dir: 'à direita' };

  function newGame(o) {
    const G = { mode: o.mode, target: o.target, rel: o.rel, sur: o.sur, smart: o.smart, talk: o.talk || 60, round: 0, t0: TIMES.indexOf(CFG.time), deck: CARDS.cur, seq: 0,
      players: o.players.map((p, i) => Object.assign({ score: 0, esc: 0, i }, p)) };
    return G;
  }
  function seatAll(G) { S.setPlayers(G.players.map(p => ({ name: p.name }))); }

  // estado público para os convidados
  function pub(G, ph, extra) {
    G.ph = ph; if (G.mode !== 'host') return;
    G.seq++;
    NET.push(Object.assign({ seq: G.seq, ph, rd: G.round, deck: G.deck, icon: G.icon, time: S.timeK, tgt: G.target, sur: G.sur,
      names: G.players.map(p => p.name), keys: G.players.map(p => p.net || (p.kind === 'me' ? 'host' : 'bot')), sc: G.players.map(p => p.score), esc: G.players.map(p => p.esc),
      clue: G.players.map(p => p.clueShown ? p.clue : ''), tsec: G.players.map(p => p.clueShown && p.time != null ? Math.round(p.time) : null) }, extra || {}));
  }

  /* ---------------- uma rodada ---------------- */
  async function round(G) {
    G.round++; const N = G.players.length, d = CARDS.D();
    const tk = TIMES[(G.t0 + G.round - 1) % 3]; S.setTime(tk, 3.5); AU.setTime(tk); hud();
    G.players.forEach(p => Object.assign(p, { card: 0, claim: -1, clue: '', clueShown: false, time: null, hes: 0, vote: null, gain: 0, asked: 0 }));
    // 1. o caldeirão sorteia
    AU.mood = 'calm'; S.highlight(-1);
    sheet(`<div class="h">Rodada ${G.round}</div><p class="p">O Caldeirão Mestre está sorteando o ícone…</p>`);
    pub(G, 'draw');
    await S.camTo(S.views.caldeirao(), 2); chk(G);
    AU.sfx('bubble'); S.boilOn(true);
    for (let i = 0; i < 9; i++) { const k = Math.floor(Math.random() * 30); S.easel_set(cv => CARDS.icon(cv, k)); await sleep(110 + i * 25); chk(G); }
    G.icon = Math.floor(Math.random() * 30); S.cast(); AU.sfx('poof');
    S.camTo(S.views.carta(), 1.4); await S.easelFlip(cv => CARDS.icon(cv, G.icon)); S.boilOn(false); chk(G);
    // 2. distribuição
    let deal;
    if (G.sur && Math.random() < .5) deal = shuffle([...Array(30)].map((_, i) => i + 1)).slice(0, N);
    else { const miss = d.cardWithout(G.icon); deal = shuffle([miss, ...shuffle([...Array(30)].map((_, i) => i + 1).filter(k => k !== miss)).slice(0, N - 1)]); }
    if (N > 30) deal = deal.concat([...Array(N - 30)].map(() => 1 + Math.floor(Math.random() * 30)));
    G.players.forEach((p, i) => p.card = deal[i]); G.bluffer = G.players.findIndex(p => d.missOf(p.card) === G.icon);
    const me = G.players.find(p => p.kind === 'me'); G.myCard = me ? me.card : null;
    pub(G, 'deal');
    await ask(`${iconHead(G.sur ? 'Surpresa: as cartas saem ao acaso. Pode não haver blefadora…' : 'Uma pessoa vai receber a carta <b>sem</b> este ícone.')}<button class="btn" data-a="ok">Distribuir as cartas</button>`); chk(G);
    hideSheet(); S.camTo(S.views.fogueira(), 1.6); AU.sfx('deal', N);
    await Promise.all(G.players.map((p, i) => S.dealFly(i, i * Math.min(.12, 1.8 / N)))); chk(G);
    // 3. pistas
    fase('cartas'); await cluePhase(G); chk(G);
    await showClues(G); chk(G);
    // 4. discussão
    await talkPhase(G); chk(G);
    // 5. votação
    await votePhase(G); chk(G);
    // 6. revelação
    await reveal(G); chk(G);
  }

  /* pistas: cada um toca onde está o ícone na própria carta */
  async function cluePhase(G) {
    const lim = G.rel ? 10 : (G.mode === 'host' ? 45 : 0), d = CARDS.D();
    const setClue = (p, cell, t) => { p.claim = cell; p.clue = clueFor(p.card, cell); p.time = t; };
    const botDo = p => { const bl = G.bluffer === p.i; const t = bl ? (G.smart ? rnd(3, 9) : rnd(5, 13)) : rnd(1.8, 6.5); p.hes = t > 7 ? 1 : 0; const cell = bl ? pickRandom(p.card) : d.layout[String(p.card)].indexOf(G.icon); return sleep(Math.min(t, lim || 99) * 1000 * (G.mode === 'host' ? 1 : .35)).then(() => setClue(p, cell, t)); };
    const meDo = async p => { const t0 = Date.now(); hideSheet(); const c = await cardModal(p.card, { pick: true, title: G.players.length > 1 ? 'Tenho!' : '', text: `Toque onde está <b>${esc(d.label(G.icon))}</b>. Se não tiver… toque em qualquer ícone e blefe.`, timer: lim }); if (c === undefined) return; setClue(p, c, (Date.now() - t0) / 1000 / TSF); };
    if (G.mode === 'mesa') {
      for (const p of G.players) {
        S.highlight(p.i, col(p.i)); S.camTo(S.seatView(p.i), 1.1);
        await ask(`<div class="h">Passe o celular para ${esc(p.name)}</div><p class="p">Só ${esc(p.name)} pode olhar a carta agora.</p><button class="btn" data-a="ok">Sou ${esc(p.name)}: ver minha carta</button>`); chk(G);
        await meDo(p); chk(G); AU.sfx('vote');
      }
      return;
    }
    // bonecos e online: todos ao mesmo tempo
    const tasks = [];
    G.players.forEach(p => { if (p.kind === 'bot') tasks.push(botDo(p)); });
    if (G.mode === 'host') {
      const keys = G.players.filter(p => p.kind === 'net').map(p => p.net);
      pub(G, 'clue');
      const cards = {}; G.players.forEach(p => { if (p.kind === 'net') cards[p.net] = p.card; });
      const prog = (n, t) => GAME.toast(`${n} de ${t} já responderam`, 1500);
      tasks.push(NET.collect(keys, { k: 'clue', cards, t: lim, icon: G.icon }, lim, prog).then(got => {
        G.players.forEach(p => { if (p.kind !== 'net' && p.kind !== 'gone') return; const a = p.net && got[p.net]; if (a && a.c >= 0) setClue(p, a.c, Math.min(lim, a.t)); else { setClue(p, pickRandom(p.card), lim); p.clue = '<i>(não respondeu)</i> ' + p.clue; p.hes = 1; } });
      }));
    }
    const me = G.players.find(p => p.kind === 'me');
    if (me) tasks.push(meDo(me));
    if (G.mode === 'host' || !me) sheet(`<div class="h">Tenho!</div><p class="p">Todos estão olhando as cartas…</p>`);
    await Promise.all(tasks);
  }

  async function showClues(G) {
    const N = G.players.length, tour = N <= 12;
    AU.mood = 'tense';
    for (const p of G.players) {
      p.clueShown = true; pub(G, 'show');
      if (tour) { S.camTo(S.seatView(p.i), .9); await sleep(650); }
      S.highlight(p.i, col(p.i)); S.hop(p.i, .5); bubble(p.i, 'Tenho! ' + p.clue.replace(/<[^>]+>/g, ''), tour ? 1900 : 1200); AU.sfx('tap');
      sheet(`${iconHead()}${clueList(G)}`);
      await sleep(tour ? 1300 : 350);
      chk(G);
    }
    S.highlight(-1);
  }
  const showTimes = G => G.mode !== 'mesa';
  function clueList(G, extra) {
    return `<div class="list">${G.players.filter(p => p.clueShown).map(p => `<div class="pl${p.kind === 'me' ? ' me' : ''}"><span class="dot" style="background:${col(p.i)}"></span><span class="nm">${esc(p.name)}<small>${p.clue}</small></span>${showTimes(G) && p.time != null ? `<span class="tm">${Math.round(p.time)} s</span>` : ''}${extra ? extra(p) : ''}</div>`).join('')}</div>`;
  }
  // balão de fala sobre o boneco
  function bubble(i, txt, ms) {
    if (window.MUNDO && MUNDO.fala) MUNDO.fala(i, txt, ms);
    const b = document.createElement('div'); b.className = 'bub'; b.textContent = txt; $('bubbles').appendChild(b);
    const pos = () => { const p = S.toScreen(i); if (!p) { b.style.display = 'none'; return; } b.style.display = ''; b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; };
    pos(); const h = setInterval(pos, 50); setTimeout(() => { clearInterval(h); b.remove(); }, (ms || 1800) * Math.max(TSF, .3));
  }

  const fase = f => { if (window.MUNDO && MUNDO.fase) MUNDO.fase(f); };
  async function talkPhase(G) {
    fase('conversa');
    S.camTo(S.views.fogueira(), 1.4); S.sway = { a: .05 };
    const sec = G.rel ? 30 : G.talk;
    pub(G, 'talk', { tEnd: sec });
    if (G.mode === 'bots') return interrogate(G, sec);
    let left = 1; const g = G;
    const p = ask(`<div class="h">Discussão</div><p class="p">${G.mode === 'mesa' ? 'Acusem, perguntem e se defendam. Uma boa pergunta: “qual ícone fica logo acima do seu?”' : 'Conversem por voz ou mensagem. Repare em quem demorou para responder.'}</p><div class="timer" id="tmr"><i></i></div>${clueList(G)}<button class="btn" data-a="ok">Ir para a votação</button>`, true);
    const stop = timerBar(sec, () => { if (CUR && GAME.G === g) CUR('ok'); }, g);
    await p; stop(); S.sway = null;
  }
  async function interrogate(G, sec) {
    let left = 2; const log = [];
    const g = G; let stopT = null, timeUp = false;
    while (true) {
      const html = `<div class="h">Interrogatório</div><p class="p">${left ? `Você pode fazer <b>${left}</b> pergunta${left > 1 ? 's' : ''}: escolha ${window.MUNDO ? 'alguém' : 'um boneco'} e pergunte o que fica ao lado do ícone dele. Repare se ele hesita.` : 'Sem perguntas sobrando. Hora de decidir.'}</p><div class="timer" id="tmr"><i></i></div>
        ${clueList(G, p => p.kind === 'bot' && left ? `<span class="seg">${Object.keys(DIRS).map(k => `<button data-a="q:${p.i}:${k}" aria-label="${DIRS[k]}">${{ cima: '↑', baixo: '↓', esq: '←', dir: '→' }[k]}</button>`).join('')}</span>` : '')}
        ${log.length ? `<div class="list">${log.join('')}</div>` : ''}<button class="btn" data-a="ok">Ir para a votação</button>`;
      const pr = ask(html, true);
      if (!stopT) stopT = timerBar(sec, () => { timeUp = true; if (CUR && GAME.G === g) CUR('ok'); }, g);
      const a = await pr; chk(G);
      if (a === 'ok' || timeUp) break;
      const [, si, dir] = a.split(':'), p = G.players[+si]; left--;
      S.camTo(S.seatView(p.i), .8); S.highlight(p.i, col(p.i));
      const bl = G.bluffer === p.i, hes = bl ? Math.random() < (G.smart ? .3 : .55) : Math.random() < .12;
      if (hes) { p.hes++; bubble(p.i, pick(['Hmm…', 'Deixa eu ver…', 'Ah… é…', 'Espera…']), 1400); await sleep(1500); }
      const ans = neighbor(p.card, p.claim, dir); bubble(p.i, ans, 2400); S.hop(p.i, .3);
      log.push(`<div class="pl"><span class="dot" style="background:${col(p.i)}"></span><span class="nm">${esc(p.name)}, o que fica ${DIRS[dir]}?<small>${hes ? 'hesitou… ' : ''}${esc(ans)}</small></span></div>`);
      await sleep(900); S.camTo(S.views.fogueira(), 1);
    }
    stopT && stopT(); S.sway = null;
  }

  async function votePhase(G) {
    fase('voto');
    AU.mood = 'tense';
    S.camTo(S.views.praca(), 1.4);
    const opts = (p, act) => G.players.map(q => q === p ? '' : `<button class="pl" data-a="v:${q.i}"><span class="dot" style="background:${col(q.i)}"></span><span class="nm">${esc(q.name)}<small>${q.clue}</small></span></button>`).join('') + (G.sur ? `<button class="pl" data-a="v:none"><span class="dot" style="background:#777"></span><span class="nm">Ninguém está blefando</span></button>` : '');
    const parse = a => a == null ? null : (a === 'v:none' || a === 'none' ? 'none' : +String(a).replace('v:', ''));
    const botVote = p => {
      const ib = p.i === G.bluffer;
      if (ib) { const pub = G.players.map(q => q === p ? -1e9 : q.hes + Math.random()); return pub.indexOf(Math.max(...pub)); }
      const sus = G.players.map(q => { if (q === p) return -1e9; let s = Math.random() * 1.2 + q.hes * 1.3 + (q.time > 9 ? .6 : 0); if (q.i === G.bluffer && Math.random() < (G.smart ? .45 : .28)) s += 1.6; return s; });
      const mx = Math.max(...sus); if (G.sur && mx < 1.4 && Math.random() < .5) return 'none'; return sus.indexOf(mx);
    };
    if (G.mode === 'mesa') {
      for (const p of G.players) {
        S.highlight(p.i, col(p.i)); S.camTo(S.seatView(p.i), 1);
        await ask(`<div class="h">Votação secreta</div><p class="p">Passe o celular para <b>${esc(p.name)}</b>.</p><button class="btn" data-a="ok">Sou ${esc(p.name)}: votar</button>`); chk(G);
        p.vote = parse(await ask(`<div class="h">${esc(p.name)}, quem blefou?</div><div class="list">${opts(p)}</div>`, true)); chk(G); AU.sfx('vote');
      }
      S.highlight(-1); return;
    }
    const tasks = [];
    G.players.forEach(p => { if (p.kind === 'bot') tasks.push(sleep(rnd(800, 4000) * (G.mode === 'host' ? 1 : .4)).then(() => { p.vote = botVote(p); })); });
    if (G.mode === 'host') {
      pub(G, 'vote');
      const keys = G.players.filter(p => p.kind === 'net').map(p => p.net);
      tasks.push(NET.collect(keys, { k: 'vote', t: 40, sur: G.sur, names: G.players.map(p => p.name) }, 40, (n, t) => GAME.toast(`${n} de ${t} já votaram`, 1500)).then(got => { G.players.forEach(p => { if (p.kind === 'net' && got[p.net] != null) p.vote = parse(got[p.net]); }); }));
    }
    const me = G.players.find(p => p.kind === 'me');
    if (me) tasks.push(ask(`<div class="h">Quem blefou?</div><p class="p">Seu voto é secreto.</p><div class="list">${opts(me)}</div>`, true).then(a => { me.vote = parse(a); AU.sfx('vote'); sheet(`<div class="h">Voto lacrado</div><p class="p">Esperando os outros votarem…</p>`); }));
    await Promise.all(tasks);
  }

  async function reveal(G) {
    const N = G.players.length, cnt = Array(N).fill(0); let none = 0, d = CARDS.D();
    G.players.forEach(p => { if (p.vote === 'none') none++; else if (p.vote != null && p.vote >= 0) cnt[p.vote]++; });
    const max = Math.max(...cnt), bl = G.bluffer; let caught = false;
    if (bl >= 0) { caught = cnt[bl] === max && max > 0 && cnt.filter(c => c === max).length === 1; G.players.forEach(p => { if (p.vote === bl) { p.gain += 1; if (caught) p.gain += 1; } }); if (!caught) { G.players[bl].gain += 3; G.players[bl].esc++; } }
    else G.players.forEach(p => { if (p.vote === 'none') p.gain += 2; });
    G.players.forEach(p => p.score += p.gain);
    const rev = { bl, cnt, none, votes: G.players.map(p => p.vote), caught, card: bl >= 0 ? G.players[bl].card : null, claim: bl >= 0 ? G.players[bl].claim : null, gain: G.players.map(p => p.gain) };
    G.rev = rev;
    pub(G, 'votes', { rev: Object.assign({}, rev, { bl: -2 }) });
    // contagem
    await ask(`<div class="h">Os votos</div><div class="list">${G.players.map((p, i) => `<div class="pl"><span class="dot" style="background:${col(i)}"></span><span class="nm">${esc(p.name)}<small>votou em ${p.vote === 'none' ? 'ninguém' : p.vote == null ? '—' : esc(G.players[p.vote].name)}</small></span><span class="sc2">${cnt[i]}</span></div>`).join('')}${G.sur ? `<div class="pl"><span class="dot" style="background:#777"></span><span class="nm">Ninguém</span><span class="sc2">${none}</span></div>` : ''}</div><button class="btn" data-a="ok">Revelar quem blefou</button>`, true); chk(G);
    pub(G, 'reveal', { rev });
    await revealShow(G, rev, true);
  }
  // mostra a revelação (usado pelo anfitrião/local e pelos convidados)
  async function revealShow(G, rev, local) {
    fase('fim');
    const d = CARDS.D(); hideSheet(); AU.sfx('drum'); S.boilOn(true); S.camTo(S.views.palanque(), 1.6); await sleep(1700); S.boilOn(false);
    let html;
    if (rev.bl < 0) {
      AU.sfx('poof'); S.cast(); S.easel_set(cv => CARDS.icon(cv, G.icon));
      html = `<div class="big">Ninguém!</div><p class="p">Surpresa: todo mundo tinha <b>${esc(d.label(G.icon))}</b>. Quem votou “ninguém” ganhou +2.</p>`;
    } else {
      const p = G.players[rev.bl]; S.highlight(rev.bl, rev.caught ? '#ff5a3a' : '#7aff8a');
      S.camTo(S.views.carta(), 1.2); await S.easelFlip(cv => CARDS.draw(cv, rev.card, { hl: rev.claim, ring: '#c0442e' }));
      await sleep(1600);
      S.camTo(S.seatView(rev.bl), 1.2); S.hop(rev.bl, rev.caught ? .4 : 1.1); S.cast();
      if (rev.caught) { AU.sfx('caught'); AU.sfx('bell', 2); S.burst(S.seatPos(rev.bl).add(new THREE.Vector3(0, 2.5, 0)), ['#ff8a3a', '#ffd07a', '#fff'], 50, 7); }
      else { AU.sfx('escape'); S.burst(S.seatPos(rev.bl).add(new THREE.Vector3(0, 2.5, 0)), ['#7aff8a', '#c8a0ff', '#fff'], 50, 7); }
      html = `<div class="h" style="text-align:center">Quem blefou foi</div><div class="big">${esc(p.name)}</div><p class="p" style="text-align:center">A carta nº ${rev.card} não tem <b>${esc(d.label(G.icon))}</b>. ${rev.caught ? 'A vila pegou o blefe!' : 'E escapou da fogueira: +3 pontos.'}</p>`;
    }
    if (window.MUNDO && MUNDO.rev) MUNDO.rev(rev);
    await sleep(window.MUNDO ? 3200 : 900);
    G.players.forEach((p, i) => { if (rev.gain[i] > 0) S.hop(i, .3); });
    const sorted = G.players.slice().sort((a, b) => b.score - a.score || b.esc - a.esc);
    const board = `<div class="list">${sorted.map(p => `<div class="pl${p.kind === 'me' || p.you ? ' me' : ''}"><span class="dot" style="background:${col(p.i)}"></span><span class="nm">${esc(p.name)}${rev.gain[p.i] ? ` <span class="tm">+${rev.gain[p.i]}</span>` : ''}</span><span class="sc2">${p.score}</span></div>`).join('')}</div>`;
    if (local) {
      const done = G.players.some(p => p.score >= G.target);
      await ask(`${html}${board}<button class="btn" data-a="ok">${done ? 'Ver o resultado' : 'Próxima rodada'}</button>`, true);
    } else sheet(`${html}${board}<p class="p" style="text-align:center;margin-top:10px"><i>Esperando o anfitrião…</i></p>`, true);
    S.highlight(-1);
  }

  async function finale(G) {
    const s = G.players.slice().sort((a, b) => b.score - a.score || b.esc - a.esc); const w = s.filter(p => p.score === s[0].score && p.esc === s[0].esc);
    pub(G, 'end', { win: w.map(p => p.i) });
    await finaleShow(G, w, true);
  }
  async function finaleShow(G, w, local) {
    if (window.MUNDO && MUNDO.fim) MUNDO.fim(w);
    AU.mood = 'calm'; AU.sfx('win'); S.setTime('noite', 3); AU.setTime('noite');
    S.camTo(S.views.capa(), 2.4); S.sway = { a: .05 };
    for (let k = 0; k < 6; k++) setTimeout(() => { const p = new THREE.Vector3(rnd(-6, 6), rnd(6, 10), rnd(-12, 4)); S.burst(p, ['#ffb048', '#ffe08a', '#ff6a3a', '#fff'], 40, 4); S.flare(2); }, k * 500 * TSF);
    w.forEach(p => S.hop(p.i, 1.2));
    const s = G.players.slice().sort((a, b) => b.score - a.score || b.esc - a.esc);
    const html = `<div class="big">${w.length > 1 ? 'Empate!' : 'Vitória!'}</div><div class="h" style="text-align:center">${w.map(p => esc(p.name)).join(' e ')}</div>
      <div class="list">${s.map((p, k) => `<div class="pl"><span class="nm">${k + 1}º ${esc(p.name)}<small>enganou a vila ${p.esc}x</small></span><span class="sc2">${p.score}</span></div>`).join('')}</div>`;
    if (!local) { const a = await ask(`${html}<button class="btn alt" data-a="menu">Voltar ao menu</button><p class="p" style="text-align:center;font-family:Fell,serif;font-style:italic;color:var(--gold)">Iconizados · criado por Diorge Terra</p>`, true); GAME.quit(); return; }
    const a = await ask(`${html}<div class="rowb">${G.mode === 'host' ? '' : '<button class="btn" data-a="again">Jogar de novo</button>'}<button class="btn alt" data-a="menu">Menu</button></div><p class="p" style="text-align:center;font-family:Fell,serif;font-style:italic;color:var(--gold);margin-top:12px">Iconizados · criado por Diorge Terra</p>`, true);
    S.sway = null;
    if (a === 'again') { const o = G.opts; return start(o, true); }
    GAME.quit();
  }

  /* ---------------- partida ---------------- */
  async function run(G) {
    try {
      while (true) {
        await round(G); chk(G);
        if (G.players.some(p => p.score >= G.target)) { await finale(G); return; }
      }
    } catch (e) { if (e !== ABORT) { console.error(e); GAME.toast('Algo deu errado. Voltando ao menu.'); GAME.quit(); } }
  }
  async function start(o, again) {
    stopDemo(); closePanel('pSet'); closeCard();
    await CARDS.load(CARDS.cur); S.setBack(CARDS.back(CARDS.mk(256, 358)));
    const G = newGame(o); G.opts = o; GAME.G = G; GAME.mode = o.mode;
    seatAll(G);
    if (!again) await enterGame(); else { S.camTo(S.views.praca(), 1.6); }
    $('hud').classList.remove('hide'); $('zoom').classList.remove('hide'); hud();
    run(G);
  }
  // transição: a capa é uma partida; a câmera mergulha na praça
  async function enterGame() {
    AU.init(); AU.sfx('whoosh'); $('menu').classList.add('off'); document.body.classList.add('cine'); S.sway = null;
    const f0 = S.cam.fov; S.anim(2.4, t => { S.cam.fov = f0 - Math.sin(Math.PI * t) * 9; S.cam.updateProjectionMatrix(); });
    await S.camTo(S.views.praca(), 2.6);
    $('menu').classList.add('hide'); document.body.classList.remove('cine');
  }
  GAME.quit = function () {
    const G = GAME.G; if (G) G.dead = true; GAME.G = null; if (CUR) { const f = CUR; CUR = null; try { f(undefined); } catch (e) { } } closeCard();
    if (NET.role) NET.bye(); hideSheet(); $('hud').classList.add('hide'); $('zoom').classList.add('hide'); $('bubbles').innerHTML = ''; S.highlight(-1); S.boilOn(false);
    showMenu(true);
  };

  /* ---------------- convidado online ---------------- */
  let gst = null;
  GAME.netState = async function (st, seat) {
    if (!GAME.G || GAME.G.mode !== 'guest') {
      await CARDS.load(st.deck); CARDS.cur = st.deck; S.setBack(CARDS.back(CARDS.mk(256, 358)));
      const G = { mode: 'guest', players: [], target: st.tgt, round: 0, seq: 0 }; GAME.G = G; stopDemo(); closePanel('pSet');
      G.players = st.names.map((n, i) => ({ name: n, i, score: 0, esc: 0, you: i === seat, net: (st.keys || [])[i] })); seatAll(G);
      await enterGame(); $('hud').classList.remove('hide'); $('zoom').classList.remove('hide');
    }
    const G = GAME.G; G.round = st.rd; G.icon = st.icon; G.target = st.tgt; G.sur = st.sur; G.seat = seat;
    G.players.forEach((p, i) => { p.score = st.sc[i]; p.esc = st.esc[i]; p.clue = st.clue[i] || ''; p.clueShown = !!st.clue[i]; p.time = st.tsec[i]; });
    if (st.time !== S.timeK) { S.setTime(st.time, 3); AU.setTime(st.time); }
    hud(); const prev = gst; gst = st;
    if (prev && prev.rd !== st.rd) G.myCard = null;
    switch (st.ph) {
      case 'draw': sheet(`<div class="h">Rodada ${st.rd}</div><p class="p">O Caldeirão Mestre está sorteando o ícone…</p>`); AU.sfx('bubble'); S.boilOn(true); S.camTo(S.views.caldeirao(), 1.6); break;
      case 'deal': S.boilOn(false); S.cast(); AU.sfx('poof'); S.camTo(S.views.carta(), 1.2); await S.easelFlip(cv => CARDS.icon(cv, st.icon)); sheet(`${iconHead(st.sur ? 'Surpresa: pode não haver blefadora…' : 'Uma pessoa recebeu a carta <b>sem</b> este ícone.')}<p class="p"><i>O anfitrião vai distribuir as cartas…</i></p>`); break;
      case 'clue': fase('cartas'); if (!prev || prev.ph !== 'clue') { AU.sfx('deal', G.players.length); S.camTo(S.views.fogueira(), 1.4); G.players.forEach((p, i) => S.dealFly(i, i * Math.min(.12, 1.8 / G.players.length))); } break;
      case 'show': { const i = st.clue.reduce((a, c, k) => c && !(prev && prev.clue[k]) ? k : a, -1); if (i >= 0) { S.hop(i, .5); S.highlight(i, col(i)); bubble(i, 'Tenho! ' + st.clue[i].replace(/<[^>]+>/g, ''), 1500); if (G.players.length <= 12) S.camTo(S.seatView(i), .9); } sheet(`${iconHead()}${clueList(G)}`); break; }
      case 'talk': fase('conversa'); S.highlight(-1); S.camTo(S.views.fogueira(), 1.4); sheet(`<div class="h">Discussão</div><p class="p">Conversem! Repare em quem demorou para responder.</p>${clueList(G)}`, true); break;
      case 'vote': fase('voto'); if (!document.querySelector('#sh [data-a]')) sheet(`<div class="h">Votação</div><p class="p">Votem em segredo…</p>`); break;
      case 'votes': sheet(`<div class="h">Os votos</div><div class="list">${G.players.map((p, i) => `<div class="pl"><span class="dot" style="background:${col(i)}"></span><span class="nm">${esc(p.name)}<small>votou em ${st.rev.votes[i] === 'none' ? 'ninguém' : st.rev.votes[i] == null ? '—' : esc(G.players[st.rev.votes[i]].name)}</small></span><span class="sc2">${st.rev.cnt[i]}</span></div>`).join('')}</div><p class="p"><i>Revelando…</i></p>`, true); break;
      case 'reveal': await revealShow(G, st.rev, false); break;
      case 'end': await finaleShow(G, st.win.map(i => G.players[i]), false); break;
    }
  };
  GAME.netAsk = async function (req, idx) {
    const G = GAME.G; if (!G) return undefined;
    if (req.k === 'clue') {
      const card = req.cards[NET.me]; G.myCard = card; hud(); const t0 = Date.now();
      const c = await cardModal(card, { pick: true, title: 'Tenho!', text: `Toque onde está <b>${esc(CARDS.D().label(req.icon))}</b>. Se não tiver… blefe!`, timer: req.t });
      if (c === undefined) return undefined; sheet(`<div class="h">Pronto!</div><p class="p">Esperando os outros…</p>`);
      return { c, t: (Date.now() - t0) / 1000 };
    }
    if (req.k === 'vote') {
      const opts = req.names.map((n, i) => i === G.seat ? '' : `<button class="pl" data-a="${i}"><span class="dot" style="background:${col(i)}"></span><span class="nm">${esc(n)}<small>${G.players[i] ? G.players[i].clue : ''}</small></span></button>`).join('') + (req.sur ? `<button class="pl" data-a="none"><span class="dot" style="background:#777"></span><span class="nm">Ninguém está blefando</span></button>` : '');
      const a = await ask(`<div class="h">Quem blefou?</div><p class="p">Seu voto é secreto.</p><div class="list">${opts}</div>`, true);
      if (a === undefined) return undefined; AU.sfx('vote'); sheet(`<div class="h">Voto lacrado</div><p class="p">Esperando os outros…</p>`); return a;
    }
  };
  GAME.cancelAsk = () => { closeCard(); if (CUR) { const f = CUR; CUR = null; f(undefined); } };

  /* ---------------- configurar partidas ---------------- */
  const seg = (id, vals, cur, fmt) => `<div class="seg" id="${id}">${vals.map(v => `<button data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${fmt ? fmt(v) : v}</button>`).join('')}</div>`;
  const bindSeg = (box, id, fn) => box.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { AU.sfx('tap'); box.querySelectorAll(`#${id} button`).forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset.v); });
  const common = () => `<div class="lbl">Alvo de pontos</div>${seg('sTg', [5, 10, 15], CFG.target)}
    <label class="tog"><input type="checkbox" id="sRel" ${CFG.rel ? 'checked' : ''}><span><b>Relâmpago</b><small>10 segundos para cada pista e discussão curta.</small></span></label>
    <label class="tog"><input type="checkbox" id="sSur" ${CFG.sur ? 'checked' : ''}><span><b>Surpresa</b><small>Às vezes as cartas saem ao acaso e ninguém blefa. Votar “ninguém” vale +2.</small></span></label>
    <div class="lbl">Baralho</div><p class="p" style="margin:0">${CARDS.DECKS[CARDS.cur].name} <button class="chipb" id="sDeck" style="margin-left:8px">trocar</button></p>`;
  const bindCommon = box => { bindSeg(box, 'sTg', v => { CFG.target = +v; save(); }); box.querySelector('#sRel').onchange = e => { CFG.rel = e.target.checked; save(); }; box.querySelector('#sSur').onchange = e => { CFG.sur = e.target.checked; save(); }; box.querySelector('#sDeck').onclick = () => { closePanel('pSet'); openDecks(); }; };
  function setupMesa() {
    const box = showPanel('pSet', '').querySelector('.box');
    const draw = () => {
      while (CFG.names.length < 10) CFG.names.push('');
      box.innerHTML = `<button class="x" data-close>×</button><h2>Jogar na mesa</h2><p>Um celular só, passando de mão em mão. Cada um vê a própria carta em segredo.</p>
        <div class="lbl">Jogadores</div>${seg('sN', [3, 4, 5, 6, 7, 8, 9, 10], CFG.n)}
        <div class="lbl">Nomes</div><div class="names">${[...Array(CFG.n)].map((_, i) => `<input class="inp" data-i="${i}" maxlength="14" placeholder="Jogador ${i + 1}" value="${esc(CFG.names[i] || '')}">`).join('')}</div>
        ${common()}<button class="btn" id="go">Acender a fogueira</button>`;
      showPanel('pSet'); bindSeg(box, 'sN', v => { CFG.n = +v; save(); draw(); }); bindCommon(box);
      box.querySelectorAll('.names input').forEach(i => i.oninput = () => { CFG.names[+i.dataset.i] = i.value; save(); });
      box.querySelector('#go').onclick = () => { const pl = [...Array(CFG.n)].map((_, i) => ({ name: (CFG.names[i] || '').trim() || 'Jogador ' + (i + 1), kind: 'mesa' })); start({ mode: 'mesa', players: pl, target: CFG.target, rel: CFG.rel, sur: CFG.sur }); };
    };
    draw();
  }
  function setupBots() {
    const box = showPanel('pSet', '').querySelector('.box');
    box.innerHTML = `<button class="x" data-close>×</button><h2>Contra os bonecos</h2><p>Os bonecos de galho da vila jogam com você. Quem blefa costuma demorar… mas nem sempre.</p>
      <div class="lbl">Seu nome</div><input class="inp" id="sMe" maxlength="14" value="${esc(CFG.me)}" placeholder="Você">
      <div class="lbl">Bonecos</div>${seg('sB', [2, 3, 4, 5, 6, 7, 8, 9], CFG.bots)}
      <label class="tog"><input type="checkbox" id="sSm" ${CFG.smart ? 'checked' : ''}><span><b>Bonecos espertos</b><small>Desconfiam mais e disfarçam melhor quando blefam.</small></span></label>
      ${common()}<button class="btn" id="go">Acender a fogueira</button>`;
    bindSeg(box, 'sB', v => { CFG.bots = +v; save(); }); bindCommon(box);
    box.querySelector('#sMe').oninput = e => { CFG.me = e.target.value; save(); }; box.querySelector('#sSm').onchange = e => { CFG.smart = e.target.checked; save(); };
    box.querySelector('#go').onclick = () => { const names = shuffle(BOTN).slice(0, CFG.bots); const pl = [{ name: CFG.me.trim() || 'Você', kind: 'me' }, ...names.map(n => ({ name: n, kind: 'bot' }))]; start({ mode: 'bots', players: shuffle(pl), target: CFG.target, rel: CFG.rel, sur: CFG.sur, smart: CFG.smart, talk: 90 }); };
  }
  /* ---------------- convite: link do jogo + senha da mesa (igual ao Terra Castelo) ---------------- */
  const GAME_URL = 'https://claude.ai/artifact/FPxgsQDhUr4LzLcx9acqvV';
  const IS_APK = location.hostname === 'appassets.androidplatform.net';
  const invite = code => `Vem jogar Iconizados comigo! 🎃\nAbra o link do jogo: ${GAME_URL}\nToque em “Online”, depois em “Entrar numa mesa” e digite a senha: ${code}`;
  const inviteApp = () => `Vem jogar Iconizados comigo! 🎃\nAbra o link do jogo: ${GAME_URL}\nToque em “Online” e entre com a senha da mesa que eu te mandar.`;
  function shareBar(box, msg, code) {
    const E = encodeURIComponent;
    box.innerHTML = `<div class="share">
      <a class="btn sm shr" href="https://wa.me/?text=${E(msg)}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="btn sm shr alt" href="https://t.me/share/url?url=${E(GAME_URL)}&text=${E(msg.replace(GAME_URL, '').replace(/\n+/g, ' '))}" target="_blank" rel="noopener">Telegram</a>
      <a class="btn sm shr alt" href="mailto:?subject=${E('Convite para jogar Iconizados')}&body=${E(msg)}" target="_blank" rel="noopener">E-mail</a>
      ${IS_APK || navigator.share ? '<button class="btn sm shr alt" id="shMore">Mais opções</button>' : ''}
      <button class="btn sm shr alt" id="shCopy">Copiar convite</button></div><p class="p" id="shHint" style="margin-top:6px"></p>`;
    box.querySelectorAll('a.shr').forEach(a => a.onclick = () => AU.sfx('tap'));
    const more = box.querySelector('#shMore'); if (more) more.onclick = async () => { AU.sfx('tap'); if (IS_APK) location.href = 'izshare:' + E(msg); else try { await navigator.share({ title: 'Iconizados', text: msg }); } catch (e) { } };
    box.querySelector('#shCopy').onclick = async () => {
      AU.sfx('tap'); let ok = false; try { await navigator.clipboard.writeText(msg); ok = true; } catch (e) { }
      if (!ok) { const t = document.createElement('textarea'); t.value = msg; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); }
      box.querySelector('#shHint').textContent = ok ? 'Convite copiado! Cole no grupo dos amigos.' : msg;
    };
  }
  const netErr = e => (e && (e.code === 'not_permitted' || /permit/i.test(e.message || ''))) ? 'Para jogar online, a pessoa precisa ter acesso ao link do jogo. Peça ao Diorge para compartilhar o Iconizados com ela.' : 'Não foi possível abrir a mesa agora. Confira a internet e tente de novo.';

  function setupOnline() {
    const box = showPanel('pSet', '').querySelector('.box');
    $('pSet').onclose = () => { if (NET.role && !NET.started) NET.bye(); };
    if (!NET.available()) {
      box.innerHTML = `<button class="x" data-close>×</button><h2>Online</h2><p>O online (até 30 pessoas, iPhone e Android juntos) funciona pelo <b>link do jogo</b>. ${IS_APK ? 'Neste aplicativo ele não abre: toque no link abaixo para abrir no navegador e crie a mesa por lá.' : 'Abra o link abaixo para criar ou entrar numa mesa.'}</p>
        <a class="btn" href="${GAME_URL}" target="_blank" rel="noopener">Abrir o link do jogo</a>
        <div class="rowb" style="margin-top:10px"><input class="inp" id="nUrl" readonly value="${GAME_URL}" style="flex:1;font-size:14px"><button class="btn alt sm" id="nCp" style="flex:none;width:auto;margin:0">Copiar link</button></div>
        <div class="lbl">Mandar o link para os amigos</div><div id="nShare"></div>`;
      showPanel('pSet'); shareBar(box.querySelector('#nShare'), inviteApp());
      box.querySelector('#nCp').onclick = () => { const u = box.querySelector('#nUrl'); u.select(); try { navigator.clipboard.writeText(GAME_URL); } catch (e) { } try { document.execCommand('copy'); } catch (e) { } box.querySelector('#nCp').textContent = 'Copiado!'; AU.sfx('tap'); };
      return;
    }
    box.innerHTML = `<button class="x" data-close>×</button><h2>Online</h2><p>Até 30 pessoas, cada uma no próprio celular. Quem abre a mesa passa o código para os outros.</p>
      <div class="lbl">Seu nome</div><input class="inp" id="sMe" maxlength="14" value="${esc(CFG.me)}" placeholder="Seu nome">
      <button class="btn" id="nHost">Abrir uma mesa</button>
      <div class="lbl" style="margin-top:18px">Entrar numa mesa</div><div class="rowb"><input class="inp" id="nCode" maxlength="4" placeholder="Senha" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:.2em;flex:1"><button class="btn alt" id="nJoin" style="flex:none;width:auto;margin:0">Entrar</button></div>
      <p class="p" id="nHint" style="margin-top:10px"></p>`;
    showPanel('pSet');
    box.querySelector('#sMe').oninput = e => { CFG.me = e.target.value; save(); };
    box.querySelector('#nHost').onclick = async () => { AU.sfx('tap'); $('nHint').textContent = 'Abrindo a mesa…'; try { NET.onLobby = L => lobby(L, true); NET.set.deck = CARDS.cur; NET.set.target = CFG.target; NET.set.rel = CFG.rel; NET.set.sur = CFG.sur; await NET.host(CFG.me.trim() || 'Anfitrião'); } catch (e) { console.warn(e); $('nHint').textContent = netErr(e); } };
    box.querySelector('#nJoin').onclick = async () => { AU.sfx('tap'); const code = box.querySelector('#nCode').value.trim().toUpperCase(); if (code.length !== 4) { $('nHint').textContent = 'A senha tem 4 letras.'; return; } $('nHint').textContent = 'Procurando a mesa…'; try { NET.onLobby = L => lobby(L, false); await NET.join(code, CFG.me.trim() || 'Visitante'); setTimeout(() => { if (NET.role === 'guest' && !NET.hostPeer && $('nHint')) $('nHint').textContent = 'Mesa não encontrada ainda. Confira a senha e se quem abriu a mesa continua com ela aberta.'; }, 8000); } catch (e) { console.warn(e); $('nHint').textContent = netErr(e); } };
  }
  function lobby(L, host) {
    const box = $('setBox'); const s = L.set;
    box.innerHTML = `<button class="x" data-close>×</button><h2>Mesa online</h2><div class="lbl" style="text-align:center">Senha da mesa</div><div class="code">${L.code}</div><p class="p" style="text-align:center">${host ? 'Mande o convite: os amigos clicam no link, tocam em “Online”, “Entrar numa mesa” e digitam a senha.' : 'Você está na mesa. Esperando o anfitrião começar…'}</p>${host ? '<div id="lShare"></div>' : ''}
      <div class="lbl">Na roda (${L.players.length}/30)</div><div class="list">${L.players.map((p, i) => `<div class="pl${p.you ? ' me' : ''}"><span class="dot" style="background:${col(i)}"></span><span class="nm">${esc(p.name)}${p.key === 'host' ? '<small>anfitrião</small>' : ''}</span></div>`).join('')}</div>
      ${host ? `<div class="lbl">Bonecos para completar</div>${seg('sBo', [0, 1, 2, 3, 4], s.bots)}<div class="lbl">Alvo</div>${seg('sTg2', [5, 10, 15], s.target)}
      <label class="tog"><input type="checkbox" id="sRel2" ${s.rel ? 'checked' : ''}><span><b>Relâmpago</b></span></label><label class="tog"><input type="checkbox" id="sSur2" ${s.sur ? 'checked' : ''}><span><b>Surpresa</b></span></label>
      <p class="p">Baralho: <b>${CARDS.DECKS[s.deck].name}</b></p><button class="btn" id="nGo">Começar</button><p class="p" id="nHint2"></p>`
        : `<p class="p">Baralho: <b>${CARDS.DECKS[s.deck] ? CARDS.DECKS[s.deck].name : s.deck}</b> · alvo ${s.target}${s.rel ? ' · relâmpago' : ''}${s.sur ? ' · surpresa' : ''}</p>`}`;
    showPanel('pSet');
    if (!host) return;
    shareBar(box.querySelector('#lShare'), invite(L.code));
    bindSeg(box, 'sBo', v => NET.setOpt('bots', +v)); bindSeg(box, 'sTg2', v => NET.setOpt('target', +v));
    box.querySelector('#sRel2').onchange = e => NET.setOpt('rel', e.target.checked); box.querySelector('#sSur2').onchange = e => NET.setOpt('sur', e.target.checked);
    box.querySelector('#nGo').onclick = () => {
      const pl = NET.begin(); if (!pl) { $('nHint2').textContent = 'Precisa de pelo menos 3 na roda (pode completar com bonecos).'; AU.sfx('lose'); return; }
      const bots = shuffle(BOTN).slice(0, NET.set.bots).map(n => ({ name: n, kind: 'bot' }));
      $('pSet').onclose = null; start({ mode: 'host', players: pl.concat(bots), target: NET.set.target, rel: NET.set.rel, sur: NET.set.sur, talk: 60 });
    };
  }

  /* ---------------- baralhos ---------------- */
  async function openDecks() {
    const L = $('deckList'); L.innerHTML = ''; showPanel('pDeck');
    for (const k of Object.keys(CARDS.DECKS)) {
      const b = document.createElement('button'); b.className = 'dk' + (k === CARDS.cur ? ' on' : ''); L.appendChild(b);
      await CARDS.load(k); const prev = CARDS.cur; CARDS.cur = k; const cv = CARDS.mk(300, 420); CARDS.draw(cv, 1 + Math.floor(Math.random() * 30)); CARDS.cur = prev;
      b.appendChild(cv); b.insertAdjacentHTML('beforeend', `<b>${CARDS.DECKS[k].name}</b><small>${CARDS.DECKS[k].sub}</small>`);
      b.onclick = async () => { AU.sfx('page'); CARDS.cur = k; CFG.deck = k; save(); L.querySelectorAll('.dk').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('mDeckN').textContent = CARDS.DECKS[k].name; S.setBack(CARDS.back(CARDS.mk(256, 358))); S.easelFlip(cv => CARDS.icon(cv, Math.floor(Math.random() * 30))); };
    }
  }

  /* ---------------- capa: uma partida acontecendo ---------------- */
  let demoH = null;
  function startDemo() {
    stopDemo(); const names = shuffle(BOTN).slice(0, 8); S.setPlayers(names.map(n => ({ name: n })));
    let k = 0;
    demoH = setInterval(() => {
      k++; if (!S.seats.length) return;
      S.hop(Math.floor(Math.random() * S.seats.length), .4);
      if (k % 3 === 0) { const i = Math.floor(Math.random() * S.seats.length); S.highlight(i, col(i)); bubble(i, pick(['Tenho!', 'Está na 2ª linha…', 'Hmm…', 'Foi você!', 'Eu? Nunca!', 'Logo abaixo da coruja.']), 1800); }
      if (k % 5 === 0 && CARDS.D()) { S.cast(); AU.sfx('bubble'); S.easelFlip(cv => CARDS.icon(cv, Math.floor(Math.random() * 30))); }
    }, 2600 * TSF);
  }
  function stopDemo() { if (window.MUNDO && MUNDO.joga) MUNDO.joga(); clearInterval(demoH); demoH = null; S.highlight(-1); $('bubbles').innerHTML = ''; }
  function showMenu(back) {
    if (window.MUNDO) { $('menu').classList.add('hide'); MUNDO.levanta && MUNDO.levanta(); return; }
    $('menu').classList.remove('hide'); requestAnimationFrame(() => $('menu').classList.remove('off'));
    S.setTime(CFG.time, back ? 2.5 : 0); AU.setTime(CFG.time); AU.mood = 'calm';
    S.camTo(S.views.capa(), back ? 2.4 : .01).then(() => { if (!GAME.G) S.sway = { a: .035 }; });
    startDemo();
  }

  /* ---------------- introdução ---------------- */
  async function intro() {
    const I = $('intro'), sk = $('skip'); let skipped = false;
    const skip = () => { skipped = true; };
    I.classList.remove('hide'); sk.classList.remove('hide'); sk.onclick = () => { AU.init(); skip(); }; I.onclick = () => AU.init();
    S.setTime('noite', 0); S.CAM.tgt.set(-50, 40, -150); S.CAM.r = 90; S.CAM.th = .25; S.CAM.ph = 1.5;
    const wait = async ms => { const t = Date.now(); while (Date.now() - t < ms * TSF) { if (skipped) return; await new Promise(r => setTimeout(r, 50)); } };
    $('fade').style.opacity = 0; document.body.classList.add('cine');
    const line = async (s, l, ms) => { $('i0').textContent = s; $('i1').innerHTML = l; $('i1').classList.add('on'); await wait(ms); $('i1').classList.remove('on'); await wait(900); };
    S.camTo({ tgt: new THREE.Vector3(-30, 22, -110), r: 80, th: .35, ph: 1.47 }, 7 * TSF);
    await line('Salém · Massachusetts · 1692', 'Na vila, cada carta guarda vinte e nove ícones.', 3200);
    if (!skipped) { AU.sfx('howl', .8); S.camTo({ tgt: new THREE.Vector3(0, 2.5, -6), r: 30, th: .15, ph: 1.3 }, 6.5 * TSF); }
    await line('', 'Todos dizem: <i>“Tenho!”</i>', 2400);
    await line('', 'Mas, ao redor da fogueira, alguém está blefando.', 3000);
    I.classList.add('hide'); sk.classList.add('hide'); document.body.classList.remove('cine');
    showMenu(true);
  }

  /* ---------------- botões ---------------- */
  function bind() {
    document.querySelectorAll('.mo').forEach(b => b.onclick = () => { AU.init(); AU.sfx('ui'); ({ mesa: setupMesa, bots: setupBots, online: setupOnline, regras: () => showPanel('pRules') })[b.dataset.m](); });
    $('mDeck').onclick = () => { AU.init(); AU.sfx('ui'); openDecks(); };
    $('mTime').onclick = () => { AU.init(); CFG.time = TIMES[(TIMES.indexOf(CFG.time) + 1) % 3]; save(); $('mTimeN').textContent = TNAME[CFG.time]; S.setTime(CFG.time, 2.5); AU.setTime(CFG.time); AU.sfx('ui'); };
    const snd = () => { ['amb', 'mus', 'sfx'].forEach(k => AU.set(k, CFG.snd)); $('mSndN').textContent = CFG.snd ? 'ligado' : 'desligado'; $('hSnd').classList.toggle('off', !CFG.snd); };
    $('mSnd').onclick = $('hSnd').onclick = () => { AU.init(); CFG.snd = !CFG.snd; save(); snd(); AU.sfx('tap'); };
    $('hMenu').onclick = async () => { AU.sfx('tap'); const p = showPanel('pSet', `<h2>Sair da partida?</h2><p>${GAME.G && GAME.G.mode === 'host' ? 'A mesa online vai fechar para todos.' : 'O placar desta partida será perdido.'}</p><div class="rowb"><button class="btn alt" id="qNo">Continuar jogando</button><button class="btn" id="qYes">Sair</button></div>`); p.querySelector('#qNo').onclick = () => closePanel('pSet'); p.querySelector('#qYes').onclick = () => { closePanel('pSet'); GAME.quit(); }; };
    $('hCard').onclick = () => { const G = GAME.G; if (G && G.myCard) cardModal(G.myCard, { title: 'Sua carta', text: G.icon != null ? `Ícone da rodada: <b>${esc(CARDS.D().label(G.icon))}</b>` : '' }); };
    $('zIn').onclick = () => { S.zoomBy(.8); AU.sfx('tap'); }; $('zOut').onclick = () => { S.zoomBy(1.25); AU.sfx('tap'); }; $('zHome').onclick = () => { S.camTo(S.views.praca(), 1); AU.sfx('tap'); };
    $('mTimeN').textContent = TNAME[CFG.time]; snd();
    document.addEventListener('pointerdown', () => AU.init(), { once: true });
  }

  /* ---------------- início ---------------- */
  S.onHowl = () => { if (S.ok) AU.sfx('howl', .55); };
  async function boot() {
    if (!S.init($('v'))) { document.body.innerHTML = '<p style="padding:30px;font-family:serif;color:#eee">Este aparelho não conseguiu abrir o 3D.</p>'; return; }
    CARDS.cur = CARDS.DECKS[CFG.deck] ? CFG.deck : 'halloween';
    await Promise.all([CARDS.load(CARDS.cur), document.fonts && document.fonts.load('20px Fell').catch(() => { }), document.fonts && document.fonts.load('20px FellSC').catch(() => { })]);
    $('mDeckN').textContent = CARDS.DECKS[CARDS.cur].name;
    S.setBack(CARDS.back(CARDS.mk(256, 358))); S.easel_set(cv => CARDS.icon(cv, Math.floor(Math.random() * 30)));
    bind();
    if (window.MUNDO) { $('menu').classList.add('hide'); }
    else if (/[?&]nointro/.test(location.search) || (() => { try { return sessionStorage.getItem('izIntro'); } catch (e) { return 0; } })()) { $('fade').style.opacity = 0; showMenu(false); }
    else { try { sessionStorage.setItem('izIntro', 1); } catch (e) { } intro(); }
    GAME.clueFor = clueFor; GAME.start = start; GAME.CFG = CFG;
    GAME.mundo = { CFG, start, salva: save, balao: bubble, baralhos: openDecks, regras: () => showPanel('pRules'), som() { save(); ['amb', 'mus', 'sfx'].forEach(k => AU.set(k, CFG.snd)); $('hSnd').classList.toggle('off', !CFG.snd); } };
  }
  boot();
})();
