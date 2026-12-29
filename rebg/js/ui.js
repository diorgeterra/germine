/* =========================================================
   REDI ELOU BLU GRIM — telas, partida e transições
   Criado por Diorge Terra D'avila de Almeida.
   ========================================================= */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const TSF = /[?&]t=1/.test(location.search) ? .04 : 1; // modo de teste acelerado
  const sleep = ms => new Promise(r => setTimeout(r, ms * TSF));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VERSION = 'v1.1.1';
  const GAME_URL = 'https://claude.ai/artifact/KkoL2BeREjHoiuCEzXH1ca';
  const CN = ['Vermelho', 'Amarelo', 'Azul', 'Verde'];
  const CLOCK = [1, 2, 0, 3]; // ordem em volta da mesa (sentido horário)
  const DIFF = ['fácil', 'normal', 'difícil'];
  const MK = { classico: '碁', facil: '易', dificil: '難', sakura: '桜', yokai: '妖', relampago: '雷', natal: '聖', halloween: '瓜', carnaval: '祭', pascoa: '卵' };
  const SEASON = { primavera: '春', verao: '夏', outono: '秋', inverno: '冬', yokai: '妖' };
  const BASE_MODES = ['classico', 'facil', 'dificil', 'sakura', 'yokai', 'relampago'], FEST = ['natal', 'halloween', 'carnaval', 'pascoa'];

  /* ---------- configurações ---------- */
  const CFG = { amb: true, mus: true, sfx: true, vol: 80, cam: true, fast: false, name: '', seats: null, mode: 'classico', prog: 0 };
  try { Object.assign(CFG, JSON.parse(localStorage.getItem('rebg4') || '{}')); } catch (e) { }
  const save = () => { try { localStorage.setItem('rebg4', JSON.stringify(CFG)); } catch (e) { } };
  if (!CFG.seats) CFG.seats = [{ k: 'me', name: '' }, { k: 'bot', d: 1 }, { k: 'bot', d: 1 }, { k: 'bot', d: 1 }]; // por cor
  $('ver').textContent = VERSION;

  /* ---------- humor e textos ---------- */
  const H = {
    6: ['O chá derramou: duas peças suas voltam ao monte.', 'Um vento entrou pelo shoji e levou duas peças suas.', 'O gato da casa derrubou duas peças suas. Ele não pediu desculpas.'],
    5: ['{t} faz uma reverência e te entrega 2 peças.', 'Cortesia da casa: 2 peças de {t} agora são suas.', '{t} perdeu a aposta do chá. Lá se vão 2 peças.'],
    4: ['Você cochilou no tatami. Perde a próxima jogada.', 'Hora do chá: você fica uma rodada só olhando.', 'O incenso deu sono. Próxima jogada perdida.'],
    3: ['Uma peça de {t} mudou de lado com toda a elegância.', 'Com um sorriso, você convenceu uma peça de {t}.', 'A peça de {t} gostou mais do seu chá.'],
    2: ['Uma peça sua foi tomar chá com {t} e não voltou.', 'Traição na casa de chá: uma peça sua passa para {t}.', 'Sua peça seguiu o perfume do incenso até {t}.'],
    1: ['Olhar atento: vire mais uma peça sua.', 'A sorte sorriu: mais uma peça para revelar.'],
  };
  const PROMPT = {
    roll: 'role o dado para pegar peças do monte', start: 'role o dado e comece pelo seu canto 始', order: 'role o dado para ver quem começa',
    place: n => `coloque suas peças ligadas às suas (falta${n > 1 ? 'm' : ''} ${n})`, flip: 'escolha uma peça sua para virar',
    e6: n => `AZAR: escolha ${n} peça${n > 1 ? 's' : ''} sua${n > 1 ? 's' : ''} para voltar ao monte`, e5: (n, t) => `SORTE: escolha ${n} peça${n > 1 ? 's' : ''} de ${t} para capturar`,
    e5p: n => `coloque a${n > 1 ? 's' : ''} peça${n > 1 ? 's' : ''} capturada${n > 1 ? 's' : ''} (falta${n > 1 ? 'm' : ''} ${n})`, e3: 'SORTE: escolha uma peça de outro jogador para virar sua',
    e2: (n, t) => `AZAR: escolha uma peça sua para ir para ${t}`, e1: 'SORTE: vire mais uma peça sua', mask: 'MÁSCARA: escolha uma peça vizinha para entrar no seu bloco',
  };

  /* ---------- interface básica ---------- */
  const UI = {
    toast(t, ms) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; const box = $('toasts'); box.appendChild(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 420); }, ms || 2600); },
    open(id) { document.querySelectorAll('.panel.show').forEach(p => p.classList.remove('show')); $(id).classList.add('show'); document.body.classList.add('pan'); AU.sfx('ui'); },
    close(id) { $(id).classList.remove('show'); if (!document.querySelector('.panel.show')) document.body.classList.remove('pan'); },
    info(t, d) { $('infoT').textContent = t; $('infoD').textContent = d; UI.open('pInfo'); },
  };
  window.UI = UI;
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.panel').classList.remove('show'); if (!document.querySelector('.panel.show')) document.body.classList.remove('pan'); AU.sfx('tap'); if (b.closest('#pNet')) { if (NET.role && !NET.started) NET.bye(); setTimeout(netHome, 400); } });

  /* ---------- 3D ---------- */
  const ok3d = SC.init($('v')); if (TSF < 1) SC.speedMul = .06;
  SC.snd = (k, x) => { if (!GAME.quiet) AU.sfx(k, x); };
  const COVER = { tgt: new THREE.Vector3(0, 1.2, -1.5), r: 30, th: .3, ph: 1.02 };
  if (ok3d && !window.MUNDO) { SC.camTo(Object.assign({}, COVER, { r: 50, ph: 1.15 }), .01); }
  SC.tap = (x, y) => { if (GAME.pick) { const i = SC.cellAt(x, y); if (i >= 0) GAME.pick(i); } };

  /* ---------- partida ---------- */
  const GAME = { mode: 'demo', runId: 0, demoId: 0, seen: 0, quiet: true, pick: null, G: null, VG: null, tray: {} };
  window.GAME = GAME;
  const V = () => GAME.mode === 'guest' ? GAME.VG : GAME.G;
  const pName = (Vs, id) => { const p = Vs.players[id]; return p ? p.name : '?'; };
  const tName = p => !p ? '' : (/^voc[eê]$/i.test(p.name) ? CN[p.c] : p.name); // nas frases em terceira pessoa

  function tileCounts() { const c = [0, 0, 0, 0], h = [0, 0, 0, 0]; Object.values(SC.cells).forEach(t => { if (!t) return; c[t.userData.o]++; if (!t.userData.r) h[t.userData.o]++; }); return { c, h }; }
  function plates(Vs, now) {
    if (!Vs) return; const box = $('plates'), k = tileCounts();
    box.style.setProperty('--np', Vs.players.length);
    if (box.children.length !== Vs.players.length) { box.innerHTML = Vs.players.map(p => `<div class="plate" data-p="${p.id}"><span class="seal" style="background:var(--c${p.c})"></span><div><div class="nm"></div><div class="ct"></div></div></div>`).join(''); }
    Vs.players.forEach((p, i) => {
      const el = box.children[i]; el.querySelector('.nm').textContent = p.name; el.querySelector('.ct').innerHTML = `<span class="tc" title="peças">${k.c[p.c]}</span><span class="hd" title="escondidas">${k.h[p.c]}</span>${p.bonus ? `<span class="bn" title="pontos extras">+${p.bonus}</span>` : ''}${p.luck ? '<span class="lk" title="maneki-neko guardado">猫</span>' : ''}`; el.title = p.kind === 'bot' ? 'bot' : '';
      el.classList.toggle('now', (now != null ? now : Vs.turn) === p.id && Vs.phase !== 'over'); el.classList.toggle('out', !p.active);
      let z = el.querySelector('.zz'); if (p.skip && p.active) { if (!z) { z = document.createElement('span'); z.className = 'zz'; z.textContent = 'zz'; el.appendChild(z); } } else if (z) z.remove();
    });
    const M = RG.MODES[Vs.mode] || RG.MODES.classico, R_ = M.rounds;
    $('deckN').textContent = `${GAME.phaseN != null ? 'Fase ' + (GAME.phaseN + 1) : M.n} · Monte ${SC.deckN || 0}${R_ ? ` · Rodada ${Math.min(R_, (Vs.round || 0) + 1)}/${R_}` : ''}`;
  }
  function prompt(t, c) { const el = $('ptxt'); if (!t) { el.style.opacity = 0; return; } el.style.opacity = 1; el.innerHTML = (c != null ? `<span class="who" style="background:var(--c${c})"></span>` : '') + esc(t); }

  function extras(Vs) {
    if (!Vs || !Vs.items) return;
    SC.syncItems(Vs.items.map(z => z && !(RG.ITEMS[z.k] || {}).hid ? z : null)); SC.syncYokai(Vs.yokai); SC.syncIce(Vs.ice); SC.syncProt(Vs.prot);
  }
  const IT = k => RG.ITEMS[k] || { n: k, d: '' };
  const RES = {
    mystery: { cards: 'Dentro da trouxa: mais 2 peças!', dice: 'Dentro da trouxa: um daruma, joga de novo!', luck: 'Dentro da trouxa: um maneki-neko que cancela o próximo AZAR.', shield: 'Dentro da trouxa: um omamori de proteção.', trap: 'A trouxa estava furada: a peça caiu no buraco.', skip: 'A trouxa tinha um travesseiro: perde a próxima jogada.', lose: 'A trouxa tinha um gato fujão: leva uma peça sua de volta ao monte.' },
    gift: { cards: 'Presente: mais 2 peças!', dice: 'Presente: um daruma, joga de novo!', luck: 'Presente: um maneki-neko que cancela o próximo AZAR.', star: 'Presente: uma estrela dourada, +2 pontos!', coal: 'Presente… carvão! Perde a próxima jogada.' },
    pumpkin: { candy: 'Doce! +2 pontos.', cards: 'Doce! Mais 2 peças do monte.', trick: 'Travessura! Perde a próxima jogada.', lose: 'Travessura! Uma peça sua some no escuro.' },
  };
  async function showEff(n, line) {
    const e = RG.EFF[n], good = e.s; const card = $('effc');
    $('effN').textContent = n; $('effN').style.color = good ? '#2f6a3c' : '#a5453a';
    $('effS').textContent = e.t; $('effS').style.color = good ? '#2f6a3c' : '#a5453a';
    $('effD').textContent = e.d; $('effH').textContent = line || '';
    AU.sfx(good ? 'good' : 'bad'); card.classList.add('show');
    await sleep(CFG.fast ? 1300 : 1900); card.classList.remove('show'); await sleep(250);
  }

  async function animEv(e, Vs) {
    if (window.MUNDO && MUNDO.ev) MUNDO.ev(e, Vs);
    const q = GAME.quiet, p = e.p != null ? Vs.players[e.p] : null, nm = p ? p.name : '';
    switch (e.t) {
      case 'turn': GAME.cur = e.p; plates(Vs, e.p); if (!q) { AU.sfx('turn'); const mine = Object.keys(SC.cells).filter(k => SC.cells[k] && SC.cells[k].userData.o === p.c).map(Number); if (mine.length) SC.focus(mine); } break;
      case 'roll': if (q && e.order) { await sleep(120); break; } await SC.rollDie(e.n, p.c, e.order ? .95 : 1.4); if (!q) UI.toast(e.order ? `${nm} tirou ${e.n}.` : `${nm} tirou ${e.n}: ${e.k} peça${e.k > 1 ? 's' : ''} do monte.`); await sleep(q ? 200 : 450); break;
      case 'first': if (!q) UI.toast(`${nm} tirou ${e.n} e começa!`, 2800); await sleep(q ? 100 : 700); SC.hideDie(); break;
      case 'tie': if (!q) UI.toast('Empate no dado! Desempate entre ' + e.ps.map(i => Vs.players[i].name).join(' e ') + '.'); await sleep(500); break;
      case 'place': { SC.hideDie(); const t = GAME.tray[e.p]; let from = null; if (t && t > 0) { GAME.tray[e.p]--; from = SC.trayPos(p.c); } await SC.placeTile(e.i, e.o, from); break; }
      case 'flip': SC.hideDie(); SC.focus([e.i], true); await SC.flipTile(e.i, e.n); break;
      case 'eff': if (!q) { const line = [6, 4, 1].includes(e.n) ? pick(H[e.n]) : ''; await showEff(e.n, line); } break;
      case 'target': if (!q) UI.toast(pick(H[e.n]).replace('{t}', tName(Vs.players[e.tg])), 3200); break;
      case 'remove': { const toward = e.toDeck ? null : SC.trayPos(Vs.players[GAME.cur].c); if (!e.toDeck) GAME.tray[GAME.cur] = (GAME.tray[GAME.cur] || 0) + 1; await SC.removeTile(e.i, e.toDeck, toward); break; }
      case 'convert': if (!q && e.o === Vs.players[GAME.cur].c) { const from = Vs.players.find(x => x.c === e.from); UI.toast(pick(H[3]).replace('{t}', from ? tName(from) : CN[e.from]), 3200); } await SC.convertTile(e.i, e.o); break;
      case 'willSkip': break;
      case 'skip': if (!q) { UI.toast(`${nm} perdeu a vez.`); AU.sfx('skip'); } await sleep(q ? 200 : 900); break;
      case 'out': if (!q) { UI.toast(`${nm} ficou travado e está fora!`, 3200); AU.sfx('out'); } p && (p.active = false); plates(Vs); await sleep(q ? 300 : 1400); break;
      case 'back': if (!q) UI.toast(`Sem espaço: ${e.k} peça${e.k > 1 ? 's' : ''} ${e.k > 1 ? 'voltaram' : 'voltou'} ao monte.`); SC.syncDeck(SC.deckN + e.k); await sleep(500); break;
      case 'empty': if (!q) UI.toast(`${nm} não pode jogar: o monte acabou.`); await sleep(q ? 200 : 900); break;
      case 'none': if (!q) UI.toast({ 5: 'Sorte… mas ninguém tem peças para te entregar.', 3: 'Nenhuma peça de outro jogador à vista.', 2: 'Ninguém para receber a peça. Ufa!', 1: 'Não sobrou peça escondida para virar.', bomb: 'O ofuda não achou nenhum assombrado por perto.' }[e.n] || ''); await sleep(500); break;
      case 'item': { const I = IT(e.k); await SC.takeItem(e.i, e.k); if (!q) UI.toast(e.k === 'trap' ? `${nm} caiu num buraco no tatame! A peça volta ao monte.` : `${nm} encontrou ${I.n === 'Ovo de chocolate' || I.n === 'Ovo dourado' ? 'um ' + I.n.toLowerCase() : I.n === 'Máscara' || I.n === 'Abóbora' || I.n === 'Ofuda' ? 'uma ' + I.n.toLowerCase() : 'o ' + I.n}: ${I.d}`, 3000); await sleep(q ? 150 : 500); break; }
      case 'mystery': case 'gift': case 'pumpkin': if (!q) { UI.toast(RES[e.t][e.r] || '', 3000); AU.sfx(/trap|skip|lose|coal|trick/.test(e.r) ? 'bad' : 'good'); } await sleep(q ? 150 : 700); break;
      case 'more': if (!q && e.k) UI.toast(`+${e.k} peça${e.k > 1 ? 's' : ''} do monte para colocar.`); break;
      case 'prot': if (!q) AU.sfx('good'); const pr = Object.assign({}, Vs.prot || {}); e.cells.forEach(i => { pr[i] = e.c; }); SC.syncProt(pr); await sleep(q ? 100 : 400); break;
      case 'bonus': if (!q) { UI.toast(`${nm} ganhou +${e.k} ponto${e.k > 1 ? 's' : ''}!`); AU.sfx('item'); } plates(Vs, GAME.cur); break;
      case 'lucky': if (!q) { UI.toast('O maneki-neko acenou e cancelou o AZAR!', 3000); AU.sfx('good'); } await sleep(q ? 100 : 600); break;
      case 'again': if (!q) { UI.toast(`${nm} joga de novo!`); AU.sfx('turn'); } await sleep(q ? 100 : 500); break;
      case 'yMove': await SC.moveYokai(e.y, e.to); break;
      case 'yBite': if (!q) UI.toast(Vs.mode === 'halloween' ? 'Um fantasma assustou uma peça e ela fugiu para o monte!' : 'Uma lanterna assombrada mordeu uma peça!', 2600); await SC.biteYokai(e.y, e.i); break;
      case 'yGone': if (!q) UI.toast(e.how === 'bomb' ? 'O ofuda espantou o assombrado!' : (e.by != null ? `${Vs.players[e.by].name} cercou o assombrado e ele sumiu! +2 pontos.` : 'O assombrado ficou sem saída e sumiu.'), 3000); await SC.goneYokai(e.y); break;
      case 'melt': await SC.meltIce(e.i); break;
      case 'snow': if (!q) UI.toast('Nevasca! Blocos de gelo caem na mesa.', 2600); await SC.dropIce(e.cells); break;
      case 'round': if (!q && e.left != null && e.left <= 3) UI.toast(e.left === 1 ? 'Última rodada!' : `Faltam ${e.left} rodadas.`); plates(Vs); break;
      case 'end': break;
    }
  }
  async function flush(Vs, rid) {
    const evs = Vs.ev.filter(e => e.q > GAME.seen);
    for (const e of evs) { if (GAME.dead || (rid != null && rid !== GAME.runId)) return; await animEv(e, Vs); GAME.seen = e.q; }
    plates(Vs); extras(Vs);
  }

  function humanAsk(q, Vs) {
    return new Promise(res => {
      const p = Vs.players[q.p], many = Vs.players.filter(x => x.kind === 'human').length > 1, who = many || GAME.mode === 'guest' ? p.name + ', ' : '';
      const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
      const tName = q.t != null ? Vs.players[q.t].name : '';
      const txt = typeof PROMPT[q.why] === 'function' ? PROMPT[q.why](q.left || 1, tName) : PROMPT[q.why] || '';
      prompt(cap(who + txt), p.c); plates(Vs, p.id);
      GAME.asking = true;
      if (q.kind === 'roll') {
        const b = $('roll'); b.classList.remove('hidden'); b.focus({ preventScroll: true });
        b.onclick = () => { b.classList.add('hidden'); b.onclick = null; prompt(''); AU.sfx('tap'); GAME.asking = false; res(true); };
        GAME.cancel = () => { b.classList.add('hidden'); res(true); };
      } else {
        SC.mark(q.opts); SC.focus(q.opts);
        GAME.pick = i => { if (!q.opts.includes(i)) { AU.sfx('tap'); return; } GAME.pick = null; SC.clearMarks(); SC.pulse(i); prompt(''); AU.sfx('tap'); GAME.asking = false; res(i); };
        GAME.cancel = () => { GAME.pick = null; SC.clearMarks(); res(q.opts[0]); };
      }
    });
  }

  async function runGame(G, mode) {
    const id = ++GAME.runId; GAME.G = G; GAME.mode = mode; GAME.seen = 0; GAME.tray = {}; GAME.dead = false;
    const it = RG.game(G); let r = it.next();
    while (id === GAME.runId) {
      await flush(G, id); if (id !== GAME.runId) return;
      SC.sync(G.cells); extras(G);
      if (mode === 'host') NET.push(G);
      if (r.done) break;
      const q = r.value, p = G.players[q.p]; let ans;
      if (p.kind === 'bot') { await sleep((q.kind === 'roll' ? 420 : 520) * (CFG.fast || GAME.quiet ? .45 : 1)); ans = RG.botAnswer(G, q); }
      else if (p.kind === 'net') { prompt(`Vez de ${p.name}…`, p.c); ans = await NET.ask(p, q); prompt(''); if (ans == null) ans = RG.botAnswer(G, q); }
      else ans = await humanAsk(q, G);
      if (id !== GAME.runId) return;
      r = it.next(ans);
    }
    if (id === GAME.runId && GAME.mode !== 'demo') endScreen(G);
    return G;
  }

  function applyTheme(th, mode) { SC.yokaiKind = mode === 'halloween' ? 'ghost' : 'lantern'; SC.setTheme(th); AU.setTheme && AU.setTheme(th); }
  async function fadeTheme(th, mode) {
    if (SC.theme === th) { SC.yokaiKind = mode === 'halloween' ? 'ghost' : 'lantern'; return; }
    const f = $('fade'); f.style.transition = 'opacity .6s'; f.style.opacity = 1; await sleep(650); applyTheme(th, mode); await sleep(120); f.style.opacity = 0;
  }
  /* ---------- cobertura: uma partida de bots acontecendo na mesa, passando pelos temas ---------- */
  const DEMO = ['classico', 'sakura', 'natal', 'yokai', 'carnaval', 'halloween', 'relampago', 'pascoa'];
  let demoK = 0;
  async function demo() {
    const id = ++GAME.demoId; GAME.quiet = true; SC.speed = .7;
    while (id === GAME.demoId) {
      SC.clearMarks(); await SC.clearBoard(false); SC.clearExtras(); SC.syncDeck(80); if (id !== GAME.demoId) return;
      const dm = DEMO[demoK++ % DEMO.length], M = RG.MODES[dm];
      if (demoK > 1) { await fadeTheme(M.th, dm); if (id !== GAME.demoId) return; } else applyTheme(M.th, dm);
      const G = RG.newGame(CLOCK.map((c, k) => ({ c, name: CN[c], kind: 'bot', diff: k % 3 })), null, { mode: dm }); extras(G);
      GAME.mode = 'demo'; const run = runGame(G, 'demo');
      await run; if (id !== GAME.demoId) return; await sleep(3500);
    }
  }
  function stopDemo() { GAME.demoId++; GAME.runId++; }

  /* ---------- entrada no jogo (zoom da capa para a mesa) ---------- */
  async function enterGame(mode, th) {
    if (window.MUNDO && MUNDO.joga) MUNDO.joga(); const TH = SC.thB || 0;
    stopDemo(); GAME.quiet = false; SC.speed = 1; SC.autoCam = CFG.cam;
    mode = RG.MODES[mode] ? mode : 'classico'; th = th || RG.MODES[mode].th;
    hideMenu(); document.querySelectorAll('.panel.show').forEach(p => p.classList.remove('show'));
    $('title').classList.remove('show'); setTimeout(() => $('title').classList.add('hidden'), 700);
    SC.sway = null; SC.clearMarks(); SC.hideDie(); document.body.classList.remove('pan');
    AU.sfx('lift');
    SC.clearExtras();
    await Promise.all([SC.clearBoard(true), SC.camTo({ tgt: new THREE.Vector3(0, 1.4, .8), r: 26, th: TH, ph: .98 }, 1.6)]);
    if (SC.theme !== th) await fadeTheme(th, mode); else SC.yokaiKind = mode === 'halloween' ? 'ghost' : 'lantern';
    SC.syncDeck(80); AU.sfx('stack');
    await SC.camTo({ tgt: new THREE.Vector3(0, 1, .6), r: 21, th: TH, ph: .92 }, .9);
    $('hud').classList.remove('hidden'); $('plates').innerHTML = ''; prompt('');
  }
  function seatsToGame(seats) {
    const ord = CLOCK.map(c => seats.find(s => s.c === c)).filter(Boolean);
    let n = 1; return ord.map(s => ({ c: s.c, kind: s.kind, diff: s.diff, net: s.net || null, name: s.name || (s.kind === 'bot' ? CN[s.c] : (s.kind === 'human' ? `Jogador ${n++}` : CN[s.c])) }));
  }
  async function startLocal() {
    const seats = [];
    CFG.seats.forEach((s, c) => { if (s.k === 'empty') return; seats.push({ c, kind: s.k === 'bot' ? 'bot' : 'human', diff: s.d == null ? 1 : s.d, name: s.k === 'bot' ? '' : (s.name || '').trim() || (s.k === 'me' ? 'Você' : '') }); });
    if (seats.length < 2) { $('newHint').textContent = 'Coloque pelo menos 2 jogadores na mesa.'; AU.sfx('skip'); return; }
    if (!seats.some(s => s.kind === 'human')) { $('newHint').textContent = 'Coloque pelo menos uma pessoa na mesa (ou assista à capa).'; AU.sfx('skip'); return; }
    save(); GAME.last = seats; GAME.lastOpt = { mode: CFG.mode }; GAME.phaseN = null; await enterGame(CFG.mode);
    newLocal();
  }
  async function newLocal() {
    const o = GAME.lastOpt || {}; const G = RG.newGame(seatsToGame(GAME.last), null, o);
    await popItems(G); runGame(G, 'local');
  }
  async function popItems(G) { // os itens aparecem na mesa um a um
    const list = G.items.map((z, i) => z && !(RG.ITEMS[z.k] || {}).hid ? i : -1).filter(i => i >= 0);
    const vis = Array(RG.N).fill(null);
    for (const i of list) { vis[i] = G.items[i]; SC.syncItems(vis); const p = SC.cellPos(i); SC.fx.ringFx(p.x, p.z, '#fff3c8', .8); AU.sfx('stack'); await sleep(70); }
    SC.syncYokai(G.yokai); SC.syncIce(G.ice); if (G.yokai.length) { AU.sfx('yokai'); await sleep(300); }
  }
  GAME.netState = async function (g, seat) {
    if (GAME.mode !== 'guest') { GAME.mode = 'guest'; GAME.VG = g; GAME.mySeat = seat; GAME.phaseN = null; await enterGame(g.mode, g.th); SC.sync(g.cells, g.deck); extras(g); GAME.seen = g.evSeq; plates(g); return; }
    GAME.VG = g; await flush(g); SC.sync(g.cells, g.deck); extras(g); plates(g);
    if (g.over && !GAME.ended) { GAME.ended = true; endScreen(g); }
  };
  GAME.netAsk = q => humanAsk(q, GAME.VG);
  GAME.quit = function () { quitToMenu(); };
  GAME._end = Vs => endScreen(Vs);

  function endScreen(Vs) {
    if (window.MUNDO && MUNDO.fim) MUNDO.fim(Vs);
    const ws = Vs.winners || [], k = tileCounts();
    AU.sfx(ws.length ? 'win' : 'out'); prompt('');
    for (let i = 0; i < 4; i++) setTimeout(() => { Object.keys(SC.cells).forEach(c => { const t = SC.cells[c]; if (t && ws.some(w => Vs.players[w].c === t.userData.o) && Math.random() < .25) SC.fx.ringFx(t.position.x, t.position.z, SC.PIG_L[t.userData.o], 1.4); }); }, i * 420);
    $('endT').textContent = ws.length === 1 ? `${Vs.players[ws[0]].name} venceu!` : ws.length ? 'Empate!' : 'Ninguém venceu';
    $('endWhy').textContent = ws.length === 1 ? `${Vs.players[ws[0]].name} ${Vs.why}.` : (Vs.why ? Vs.why.charAt(0).toUpperCase() + Vs.why.slice(1) + '.' : '');
    const pts = p => k.c[p.c] + (p.bonus || 0);
    $('endSc').innerHTML = Vs.players.slice().sort((a, b) => pts(b) - pts(a)).map(p => `<div class="sc"><span><span class="seal" style="background:var(--c${p.c});width:18px;height:18px;vertical-align:-3px;margin-right:8px"></span>${esc(p.name)}</span><b>${k.c[p.c]} peças${p.bonus ? ` +${p.bonus}` : ''}</b></div>`).join('');
    $('endAgain').classList.toggle('hidden', GAME.mode !== 'local');
    $('endAgain').textContent = 'Jogar de novo'; GAME.nextPhase = null;
    if (GAME.phaseN != null && GAME.mode === 'local') {
      const won = ws.length === 1 && Vs.players[ws[0]].kind === 'human';
      if (won) { CFG.prog = Math.max(CFG.prog || 0, GAME.phaseN + 1); save(); }
      if (won && GAME.phaseN + 1 < RG.PHASES.length) { $('endAgain').textContent = 'Próxima fase'; GAME.nextPhase = GAME.phaseN + 1; }
      else if (won) $('endWhy').textContent += ' Você completou a Aventura nas quatro estações!';
      else $('endAgain').textContent = 'Tentar de novo';
    }
    setTimeout(() => UI.open('end'), 1600);
  }
  $('endMenu').onclick = () => quitToMenu();
  $('endAgain').onclick = async () => {
    UI.close('end');
    if (GAME.nextPhase != null) { startPhase(GAME.nextPhase); return; }
    SC.clearExtras(); await SC.clearBoard(true); SC.syncDeck(80); $('plates').innerHTML = ''; newLocal();
  };

  async function quitToMenu() {
    GAME.runId++; GAME.dead = true; GAME.ended = false; GAME.phaseN = null; if (GAME.cancel) { try { GAME.cancel(); } catch (e) { } GAME.cancel = null; }
    if (NET.role) NET.bye();
    document.querySelectorAll('.panel.show').forEach(p => p.classList.remove('show')); document.body.classList.remove('pan');
    $('hud').classList.add('hidden'); $('roll').classList.add('hidden'); SC.clearMarks(); prompt('');
    if (window.MUNDO) { MUNDO.levanta(); return; }
    $('title').classList.remove('hidden'); requestAnimationFrame(() => $('title').classList.add('show'));
    SC.autoCam = false; GAME.quiet = true; SC.sway = { a: .5, f: .05 };
    showMenu(); SC.camTo(COVER, 1.8); demo();
  }

  /* ---------- menu e painéis ---------- */
  function showMenu() { const m = $('menu'); m.classList.remove('hidden'); requestAnimationFrame(() => m.classList.add('show')); }
  function hideMenu() { const m = $('menu'); m.classList.remove('show'); setTimeout(() => m.classList.add('hidden'), 500); }
  $('mPlay').onclick = () => { renderModes(); renderSeats(); UI.open('pNew'); };
  $('mAdv').onclick = () => { renderPhases(); UI.open('pAdv'); };
  function renderModes() {
    const card = m => `<button class="mode" type="button" data-m="${m}" aria-pressed="${CFG.mode === m}"><span class="mk">${MK[m]}</span><span class="mn">${RG.MODES[m].n}</span></button>`;
    $('modes').innerHTML = `<div class="mgroup">${BASE_MODES.map(card).join('')}</div><p class="mlabel">Datas festivas</p><div class="mgroup fest">${FEST.map(card).join('')}</div>`;
    $('modeD').textContent = RG.MODES[CFG.mode].d;
    $('modes').querySelectorAll('.mode').forEach(b => b.onclick = () => { CFG.mode = b.dataset.m; save(); AU.sfx('tap'); renderModes(); });
  }
  function renderPhases() {
    const prog = CFG.prog || 0;
    $('phases').innerHTML = RG.PHASES.map((ph, i) => { const lock = i > prog, done = i < prog, M = RG.MODES[ph.mode];
      return `<button class="phase${lock ? ' lock' : ''}${done ? ' done' : ''}" type="button" data-i="${i}" ${lock ? 'aria-disabled="true"' : ''}>
        <span class="sk">${SEASON[ph.th] || '道'}</span><span><b>Fase ${i + 1} · ${ph.n}</b><small>${M.n}${ph.ice ? ' com gelo' : ''} · contra ${ph.bots} bot${ph.bots > 1 ? 's' : ''} ${ph.bots > 1 ? ['fáceis', 'normais', 'difíceis'][ph.diff] : DIFF[ph.diff]}${done ? ' · vencida' : ''}</small></span><span class="st">${lock ? '🔒' : done ? '✓' : '▶'}</span></button>`; }).join('');
    $('phases').querySelectorAll('.phase').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (i > (CFG.prog || 0)) { AU.sfx('skip'); $('advHint').textContent = 'Vença a fase anterior para abrir esta.'; return; } startPhase(i); });
    $('advHint').textContent = '';
  }
  GAME.startPhase = i => startPhase(i);
  async function startPhase(i) {
    const ph = RG.PHASES[i]; UI.close('end');
    const me = (CFG.seats.find(s => s.k === 'me') || {}).name || '';
    const seats = [{ c: 0, kind: 'human', name: (me || '').trim() || 'Você' }].concat([2, 1, 3].slice(0, ph.bots).map(c => ({ c, kind: 'bot', diff: ph.diff, name: '' })));
    GAME.last = seats; GAME.lastOpt = { mode: ph.mode, th: ph.th, ice: ph.ice }; GAME.phaseN = i;
    if (GAME.mode === 'local' && !$('hud').classList.contains('hidden')) { GAME.runId++; SC.clearExtras(); await SC.clearBoard(true); SC.syncDeck(80); $('plates').innerHTML = ''; await fadeTheme(ph.th, ph.mode); }
    else await enterGame(ph.mode, ph.th);
    UI.toast(`Fase ${i + 1} · ${ph.n}`, 2600);
    newLocal();
  }
  $('mRules').onclick = () => UI.open('pRules');
  $('mOpts').onclick = () => { syncOpts(); UI.open('pOpts'); };
  $('mOnline').onclick = () => { netHome(); UI.open('pNet'); };
  $('go').onclick = () => startLocal();

  function renderSeats() {
    $('newHint').textContent = '';
    const kinds = [['me', 'Você'], ['human', 'Pessoa'], ['bot0', 'Bot fácil'], ['bot1', 'Bot normal'], ['bot2', 'Bot difícil'], ['empty', 'Vazio']];
    $('seats').innerHTML = CLOCK.map(c => {
      const s = CFG.seats[c], cur = s.k === 'bot' ? 'bot' + (s.d == null ? 1 : s.d) : s.k;
      return `<div class="seat" data-c="${c}"><span class="seal" style="background:var(--c${c})"></span><div><b>${CN[c]}</b>
        <div class="opts">${kinds.map(([k, l]) => `<button class="chip" type="button" data-k="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>
        ${s.k === 'me' || s.k === 'human' ? `<input class="txt" maxlength="14" placeholder="${s.k === 'me' ? 'Seu nome' : 'Nome da pessoa'}" value="${esc(s.name || '')}" aria-label="Nome">` : ''}</div></div>`;
    }).join('');
    $('seats').querySelectorAll('.seat').forEach(row => {
      const c = +row.dataset.c;
      row.querySelectorAll('.chip').forEach(b => b.onclick = () => {
        const k = b.dataset.k; AU.sfx('tap');
        if (k === 'me') CFG.seats.forEach(s => { if (s.k === 'me') s.k = 'human'; });
        CFG.seats[c] = k.startsWith('bot') ? { k: 'bot', d: +k.slice(3) } : { k, name: CFG.seats[c].name || '' };
        save(); renderSeats();
      });
      const inp = row.querySelector('input'); if (inp) inp.oninput = () => { CFG.seats[c].name = inp.value; save(); };
    });
  }

  /* ---------- online ---------- */
  function netHome() {
    const B = $('netBody');
    if (!NET.available()) {
      SHARE.appPanel(B, GAME_URL, 'Redi Elou Blu Grim', `Vem jogar Redi Elou Blu Grim comigo! 🍵\nAbra o link do jogo: ${GAME_URL}\nToque em “Jogar online” e entre com a senha da mesa que eu te mandar.`);
      return;
    }
    B.innerHTML = `<label>Seu nome<input class="txt" id="nName" maxlength="14" value="${esc(CFG.name || '')}" placeholder="Como te chamam na mesa"></label>
      <div style="display:grid;gap:10px;margin-top:14px"><button class="btn primary" id="nHost" type="button">Criar uma mesa</button>
      <div class="row" style="display:flex;gap:10px;align-items:stretch"><input class="txt code" id="nCode" maxlength="4" placeholder="SENHA" aria-label="Senha da mesa" autocapitalize="characters" autocomplete="off" style="margin:0;flex:1"><button class="btn" id="nJoin" type="button" style="flex:1">Entrar</button></div></div>
      <p class="sub" id="nHint" style="margin:10px 0 0;font-size:13px"></p>`;
    $('nName').oninput = e => { CFG.name = e.target.value; save(); };
    $('nHost').onclick = async () => {
      const name = (CFG.name || '').trim() || 'Anfitrião'; $('nHint').textContent = 'Abrindo a mesa…';
      try { NET.onLobby = L => lobbyView(L, true); await NET.host(name); }
      catch (e) { console.warn(e); $('nHint').textContent = SHARE.err(e); }
    };
    $('nJoin').onclick = async () => {
      const code = ($('nCode').value || '').trim().toUpperCase(); if (code.length !== 4) { $('nHint').textContent = 'Digite a senha de 4 letras da mesa.'; return; }
      const name = (CFG.name || '').trim() || 'Convidado'; $('nHint').textContent = 'Procurando a mesa ' + code + '…';
      try { NET.onLobby = L => lobbyView(L, false); await NET.join(code, name); setTimeout(() => { if (NET.role === 'guest' && !NET.hostPeer) $('nHint') && ($('nHint').textContent = 'Mesa não encontrada ainda. Confira a senha e se quem criou a mesa continua com ela aberta.'); }, 8000); }
      catch (e) { console.warn(e); $('nHint').textContent = SHARE.err(e); }
    };
  }
  function lobbyView(L, host) {
    const B = $('netBody'); if (!B) return;
    const kinds = [['bot0', 'Bot fácil'], ['bot1', 'Bot normal'], ['bot2', 'Bot difícil'], ['empty', 'Vazio']];
    const share = `Vem jogar Redi Elou Blu Grim comigo! 🍵\nAbra o link do jogo: ${GAME_URL}\nToque em “Jogar online”, digite seu nome e, em “Entrar”, coloque a senha: ${L.code}`;
    B.innerHTML = `<p class="sub" style="text-align:center;margin:0">Senha da mesa</p><div class="code-big">${esc(L.code)}</div>
      ${host ? `<p class="sub" style="text-align:center;margin:2px 0 4px">Mande o convite: os amigos clicam no link e entram com a senha.</p><div id="nShare"></div>` : `<p class="sub" style="text-align:center">Conectado. Aguardando o anfitrião começar…</p>`}
      <p class="mlabel" style="margin:4px 0 6px">Modo: <b>${esc((RG.MODES[L.mode] || RG.MODES.classico).n)}</b></p>
      ${host ? `<div class="mgroup small" id="nModes">${BASE_MODES.concat(FEST).map(m => `<button class="mode" type="button" data-m="${m}" aria-pressed="${L.mode === m}"><span class="mk">${MK[m]}</span><span class="mn">${RG.MODES[m].n}</span></button>`).join('')}</div>` : ''}
      ${CLOCK.map(c => { const s = L.seats[c]; const cur = s.kind === 'bot' ? 'bot' + s.diff : s.kind;
        const who = s.kind === 'host' ? esc(s.name) + ' · anfitrião' : s.kind === 'net' ? esc(s.name) + (s.you ? ' · você' : '') : s.kind === 'bot' ? `Bot ${DIFF[s.diff]}` : 'Vazio';
        return `<div class="seat" data-c="${c}"><span class="seal" style="background:var(--c${c})"></span><div><b>${CN[c]}</b> · ${who}
          ${host && (s.kind === 'bot' || s.kind === 'empty') ? `<div class="opts">${kinds.map(([k, l]) => `<button class="chip" type="button" data-k="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>` : ''}</div></div>`; }).join('')}
      ${host ? `<div class="row" style="margin-top:12px"><button class="btn primary" id="nGo" type="button">Começar a partida</button></div><p class="sub" id="nHint2" style="font-size:13px;margin:8px 0 0">As pessoas entram com o código e ocupam os lugares dos bots.</p>` : ''}`;
    if (!host) return;
    B.querySelectorAll('#nModes .mode').forEach(b => b.onclick = () => { AU.sfx('tap'); NET.setMode(b.dataset.m); });
    B.querySelectorAll('.seat').forEach(row => row.querySelectorAll('.chip').forEach(b => b.onclick = () => { const k = b.dataset.k; AU.sfx('tap'); NET.setSeat(+row.dataset.c, k === 'empty' ? 'empty' : 'bot', k === 'empty' ? null : +k.slice(3)); }));
    SHARE.bar($('nShare'), share, GAME_URL, 'Redi Elou Blu Grim');
    $('nGo').onclick = async () => {
      const seats = NET.begin(); if (!seats) { $('nHint2').textContent = 'Precisa de pelo menos 2 lugares ocupados.'; return; }
      const mode = NET.mode || 'classico'; GAME.phaseN = null; await enterGame(mode);
      const G = RG.newGame(seatsToGame(seats.map(s => Object.assign(s, { name: s.kind === 'bot' ? '' : s.name }))), null, { mode }); await popItems(G); runGame(G, 'host');
    };
  }

  /* ---------- regras dos modos ---------- */
  (function () {
    const box = $('rulesModes'); if (!box) return;
    const li = m => `<div class="eff"><b class="n k">${MK[m]}</b><span><b>${RG.MODES[m].n}.</b> ${RG.MODES[m].d}</span></div>`;
    const items = ['dice', 'shield', 'cards', 'luck', 'trap', 'mystery', 'bomb', 'scroll', 'crown', 'gift', 'pumpkin', 'mask', 'confetti', 'egg', 'goldegg'];
    box.innerHTML = `<h3>Modos</h3>${BASE_MODES.map(li).join('')}<h3>Datas festivas</h3>${FEST.map(li).join('')}
      <h3>Itens na mesa</h3><div class="items">${items.map(k => `<div class="it"><img alt="" src="${SC.iconTex ? SC.iconTex(k).image.toDataURL() : ''}"><span><b>${RG.ITEMS[k].n}</b> · ${RG.ITEMS[k].d}</span></div>`).join('')}</div>
      <h3>Aventura</h3><p>Oito fases pelas quatro estações do ano, contra bots cada vez mais espertos. No inverno, blocos de gelo fecham casas até derreter, e de vez em quando cai uma nevasca.</p>`;
  })();

  /* ---------- opções ---------- */
  function syncOpts() { $('oAmb').checked = CFG.amb; $('oMus').checked = CFG.mus; $('oSfx').checked = CFG.sfx; $('oVol').value = CFG.vol; $('oCam').checked = CFG.cam; $('oFast').checked = CFG.fast; }
  function applyOpts() { AU.set('amb', CFG.amb); AU.set('mus', CFG.mus); AU.set('sfx', CFG.sfx); AU.setVol(CFG.vol / 100); SC.autoCam = CFG.cam; }
  [['oAmb', 'amb'], ['oMus', 'mus'], ['oSfx', 'sfx'], ['oCam', 'cam'], ['oFast', 'fast']].forEach(([id, k]) => $(id).onchange = e => { CFG[k] = e.target.checked; save(); applyOpts(); AU.sfx('tap'); });
  $('oVol').oninput = e => { CFG.vol = +e.target.value; save(); applyOpts(); };
  AU.on.amb = CFG.amb; AU.on.mus = CFG.mus; AU.on.sfx = CFG.sfx; AU.vol = CFG.vol / 100;

  /* ---------- ferramentas da partida ---------- */
  $('tMenu').onclick = () => UI.open('pPause');
  $('tHome').onclick = () => { SC.userT = -99; SC.home(.9); AU.sfx('tap'); };
  $('tIn').onclick = () => { SC.zoomBy(1 / 1.25); AU.sfx('tap'); };
  $('tOut').onclick = () => { SC.zoomBy(1.25); AU.sfx('tap'); };
  $('paRules').onclick = () => UI.open('pRules');
  $('paOpts').onclick = () => { syncOpts(); UI.open('pOpts'); };
  $('paQuit').onclick = () => quitToMenu();

  /* ---------- portão e introdução ---------- */
  if (ok3d && !window.MUNDO) { SC.sway = { a: .5, f: .05 }; demo(); }
  GAME.mundo = { CFG, MK, BASE_MODES, FEST, syncOpts, applyOpts,
    async local(seats, mode) { GAME.last = seats; GAME.lastOpt = { mode }; GAME.phaseN = null; await enterGame(mode); newLocal(); },
    async anfitriao(seats, mode) { GAME.phaseN = null; await enterGame(mode); const G = RG.newGame(seatsToGame(seats), null, { mode }); await popItems(G); runGame(G, 'host'); } };
  let entered = false;
  async function enter() {
    if (entered) return; entered = true;
    AU.init(); applyOpts();
    const sh = $('shoji'); sh.classList.remove('hidden');
    $('gate').style.transition = 'opacity .5s'; $('gate').style.opacity = 0; setTimeout(() => $('gate').remove(), 520);
    AU.sfx('door');
    await sleep(450); sh.classList.add('open'); AU.sfx('open');
    if (ok3d) SC.camTo(COVER, 4.2);
    await sleep(900); $('title').classList.remove('hidden'); requestAnimationFrame(() => $('title').classList.add('show'));
    await sleep(1300); sh.classList.add('hidden'); showMenu();
    if (!ok3d) UI.info('Aviso', 'Este aparelho não conseguiu abrir a mesa em 3D.');
  }
  $('gate').onclick = enter; $('gate').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') enter(); };
  document.addEventListener('visibilitychange', () => { if (AU.ctx) { if (document.hidden) AU.ctx.suspend().catch(() => { }); else AU.ctx.resume().catch(() => { }); } });
})();
