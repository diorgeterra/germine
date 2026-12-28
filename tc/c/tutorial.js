/* Terra Castelo — tutorial guiado: abre uma partida de treino e vai mostrando cada parte da tela. Criado por Diorge Terra. */
(function () {
  const TX = {
    pt: {
      btn: '🎓 Tutorial', next: 'Próximo', back: 'Voltar', skip: 'Sair do tutorial', done: 'Jogar!', of: (a, b) => `${a} de ${b}`,
      warn: 'O tutorial começa uma partida de treino contra 2 bots e substitui a partida salva. Quer continuar?', yes: 'Começar tutorial', no: 'Agora não',
      steps: [
        ['Bem-vindo à taverna!', 'O objetivo é juntar <b>4 Castelos</b>. Valem como Castelo: a carta <b>Castelo</b>, <b>Rei + Rainha</b>, <b>Castelo Quebrado + Muro</b> e <b>4 Muros</b>. Você pode misturar as formas, por exemplo 2 Castelos + Rei e Rainha + 4 Muros.'],
        ['Sua mão', 'Estas são as suas cartas. <b>Toque</b> numa carta para escolher e toque de novo para desmarcar. <b>Segure o dedo</b> (ou passe o mouse) para ver a carta grande.'],
        ['Aura amarela: Castelo', 'Quando você tem cartas que formam um <b>Castelo</b>, elas ficam com uma <b>aura amarela</b>. Só você vê essa aura.'],
        ['Aura verde e aura roxa', 'A <b>última carta que você comprou</b> fica com uma <b>aura verde</b>. As cartas que você <b>recebeu de outro jogador</b> ficam com uma <b>aura roxa</b> e um selo com quantas chegaram (+1, +2, +3). As cartas que vieram do <b>Lixo</b> ficam com <b>aura cinza</b>. Se vierem mais de 4, abre uma janela com todas elas, e o botão 🗑 mostra essas cartas separadas por 3 rodadas. As auras somem quando você faz a sua próxima jogada.'],
        ['Sua vez', 'Na sua vez, escolha uma coisa: <b>Jogar</b> uma carta ou um combo (escolha as cartas e toque em Jogar) ou <b>Comprar</b> 1 carta do Monte de Compras.'],
        ['Os montes', '<b>Compras</b>: de onde se compra. <b>Lixo</b>: as cartas jogadas (toque para ver todas). <b>Morto</b>: cartas fora do jogo.'],
        ['Sugestão (!)', 'O botão <b>!</b> mostra jogadas possíveis, combos e qual carta entregar quando pedem. É uma <b>ajuda para facilitar</b>, mas a <b>sua estratégia é sempre a mais recomendada</b>: use como dica, não como regra.'],
        ['Combos', 'Aqui está a lista de todos os combos e do que cada carta faz. Consulte sempre que quiser.'],
        ['Os pedidos correm a mesa', 'Quando alguém pede cartas, o pedido passa de jogador em jogador e cada um só entrega o que tem de verdade, até completar ou dar a volta na mesa.'],
        ['Defesas automáticas', 'Se você tiver a carta de defesa na mão, <b>ela defende sozinha</b>, sem você fazer nada:<br>🛡 <b>Cavaleiro</b> → Ladrão<br>🛡 <b>Fogo</b> → Catapulta, Escada e Exército<br>🛡 <b>Água</b> → Fogo<br>🛡 <b>Escada</b> → Água<br>🛡 <b>Rainha</b> → Rei · <b>Rei</b> → Rainha<br>🛡 <b>Vírus</b> ou <b>Bruxa</b> → Leproso<br>🛡 <b>3 Exércitos</b> → ataques de 3 cartas (mas o Rei pode levá-los!)<br><small>As <b>3 Bigornas</b> não são ataque, são uma troca: os 3 Exércitos não defendem.</small>'],
        ['Ver a mesa', '🔭 <b>Ver de cima</b> mostra a mesa e o Lixo de cima. 📷 <b>Câmera livre</b> deixa você andar pela taverna. 📜 <b>Histórico</b> guarda todas as jogadas num pergaminho.'],
        ['Jogos da taverna', 'Esperando outro jogador e ele está demorando? Ou perdeu e quer passar o tempo até a próxima partida? Jogue na taverna: <b>🎯 Dardos</b> (toque no alvo da parede), <b>Dama</b> com o taberneiro no balcão e <b>Par ou Ímpar</b> com o bardo. É só tocar neles.'],
        ['Modo Extremo', 'Quando sobram só <b>2 jogadores</b>, começa o <b>Modo Extremo</b>: as cartas ficam mais fortes. Uma placa avisa e explica o que muda.'],
        ['Pronto!', 'Agora é com você. Boa partida! Se quiser rever, toque em <b>🎓 Tutorial</b> no início ou no menu.'],
      ]
    },
    en: {
      btn: '🎓 Tutorial', next: 'Next', back: 'Back', skip: 'Leave tutorial', done: 'Play!', of: (a, b) => `${a} of ${b}`,
      warn: 'The tutorial starts a practice game against 2 bots and replaces your saved game. Continue?', yes: 'Start tutorial', no: 'Not now',
      steps: [
        ['Welcome to the tavern!', 'The goal is to gather <b>4 Castles</b>. These count as a Castle: the <b>Castle</b> card, <b>King + Queen</b>, <b>Broken Castle + Wall</b> and <b>4 Walls</b>. You can mix them, e.g. 2 Castles + King and Queen + 4 Walls.'],
        ['Your hand', 'These are your cards. <b>Tap</b> a card to choose it and tap again to unselect. <b>Hold your finger</b> (or hover) to see it large.'],
        ['Yellow glow: Castle', 'When your cards make a <b>Castle</b>, they get a <b>yellow glow</b>. Only you can see it.'],
        ['Green and purple glow', 'The <b>last card you drew</b> gets a <b>green glow</b>. Cards you <b>received from another player</b> get a <b>purple glow</b> and a badge with how many arrived (+1, +2, +3). Cards from the <b>Discard</b> get a <b>grey glow</b>. If more than 4 arrive, a window lists them all and the 🗑 button shows them apart for 3 rounds. Glows fade after your next play.'],
        ['Your turn', 'On your turn, do one thing: <b>Play</b> a card or combo (choose the cards, then tap Play) or <b>Draw</b> 1 card.'],
        ['The piles', '<b>Draw</b>: where you draw from. <b>Discard</b>: played cards (tap to see them all). <b>Dead</b>: cards out of the game.'],
        ['Suggestion (!)', 'The <b>!</b> button shows possible plays, combos and which card to give when asked. It is a <b>helper</b>, but <b>your own strategy is always recommended</b>: use it as a tip, not a rule.'],
        ['Combos', 'Here is the list of every combo and what each card does.'],
        ['Requests go around the table', 'When someone asks for cards, the request passes from player to player and each one only gives what they really have, until it is complete or goes all the way around.'],
        ['Automatic defenses', 'If you hold the defense card, <b>it defends by itself</b>:<br>🛡 <b>Knight</b> → Thief<br>🛡 <b>Fire</b> → Catapult, Ladder and Army<br>🛡 <b>Water</b> → Fire<br>🛡 <b>Ladder</b> → Water<br>🛡 <b>Queen</b> → King · <b>King</b> → Queen<br>🛡 <b>Virus</b> or <b>Witch</b> → Leper<br>🛡 <b>3 Armies</b> → 3-card attacks (but the King can take them!)<br><small><b>3 Anvils</b> is not an attack but a trade: 3 Armies do not block it.</small>'],
        ['Look around', '🔭 <b>View from above</b> shows the table and Discard. 📷 <b>Free camera</b> lets you walk around the tavern. 📜 <b>History</b> keeps every play on a scroll.'],
        ['Tavern games', 'Waiting for a slow player? Or out of the game and waiting for the next one? Play in the tavern: <b>🎯 Darts</b> (tap the board on the wall), <b>Draughts</b> with the innkeeper and <b>Odds or Evens</b> with the bard. Just tap them.'],
        ['Extreme Mode', 'When only <b>2 players</b> are left, <b>Extreme Mode</b> begins and cards get stronger. A sign tells you what changes.'],
        ['Ready!', 'Your turn now. Have a good game! Tap <b>🎓 Tutorial</b> on the start screen or menu to see this again.'],
      ]
    },
    es: {
      btn: '🎓 Tutorial', next: 'Siguiente', back: 'Atrás', skip: 'Salir del tutorial', done: '¡Jugar!', of: (a, b) => `${a} de ${b}`,
      warn: 'El tutorial empieza una partida de práctica contra 2 bots y reemplaza la partida guardada. ¿Continuar?', yes: 'Empezar tutorial', no: 'Ahora no',
      steps: [
        ['¡Bienvenido a la taberna!', 'El objetivo es reunir <b>4 Castillos</b>. Valen como Castillo: la carta <b>Castillo</b>, <b>Rey + Reina</b>, <b>Castillo Roto + Muro</b> y <b>4 Muros</b>. Puedes mezclarlos.'],
        ['Tu mano', 'Estas son tus cartas. <b>Toca</b> una carta para elegirla y tócala otra vez para quitarla. <b>Mantén el dedo</b> para verla grande.'],
        ['Aura amarilla: Castillo', 'Cuando tus cartas forman un <b>Castillo</b>, tienen un <b>aura amarilla</b>. Solo tú la ves.'],
        ['Aura verde y aura morada', 'La <b>última carta que compraste</b> tiene un <b>aura verde</b>. Las cartas que <b>recibiste de otro jugador</b> tienen un <b>aura morada</b> y un sello con cuántas llegaron (+1, +2, +3). Las cartas de la <b>Basura</b> tienen <b>aura gris</b>. Si llegan más de 4, se abre una ventana con todas y el botón 🗑 las muestra aparte durante 3 rondas. Las auras desaparecen tras tu próxima jugada.'],
        ['Tu turno', 'En tu turno, haz una cosa: <b>Jugar</b> una carta o combo, o <b>Comprar</b> 1 carta.'],
        ['Los montones', '<b>Compras</b>: de donde se compra. <b>Basura</b>: cartas jugadas (toca para verlas). <b>Muerto</b>: cartas fuera del juego.'],
        ['Sugerencia (!)', 'El botón <b>!</b> muestra jugadas, combos y qué carta entregar. Es una <b>ayuda</b>, pero <b>tu propia estrategia siempre es la más recomendada</b>.'],
        ['Combos', 'Aquí está la lista de todos los combos y lo que hace cada carta.'],
        ['Los pedidos recorren la mesa', 'Cuando alguien pide cartas, el pedido pasa de jugador en jugador y cada uno solo entrega lo que tiene, hasta completarlo o dar la vuelta.'],
        ['Defensas automáticas', 'Si tienes la carta de defensa en la mano, <b>defiende sola</b>:<br>🛡 <b>Caballero</b> → Ladrón<br>🛡 <b>Fuego</b> → Catapulta, Escalera y Ejército<br>🛡 <b>Agua</b> → Fuego<br>🛡 <b>Escalera</b> → Agua<br>🛡 <b>Reina</b> → Rey · <b>Rey</b> → Reina<br>🛡 <b>Virus</b> o <b>Bruja</b> → Leproso<br>🛡 <b>3 Ejércitos</b> → ataques de 3 cartas (¡pero el Rey puede llevárselos!)<br><small>Los <b>3 Yunques</b> no son un ataque sino un intercambio: los 3 Ejércitos no los bloquean.</small>'],
        ['Mirar la mesa', '🔭 <b>Ver desde arriba</b>, 📷 <b>Cámara libre</b> para caminar por la taberna y 📜 <b>Historial</b> con todas las jugadas.'],
        ['Juegos de la taberna', '¿Esperando a un jugador lento? ¿O perdiste y esperas la próxima partida? Juega en la taberna: <b>🎯 Dardos</b> (toca la diana), <b>Damas</b> con el tabernero y <b>Pares o Nones</b> con el bardo.'],
        ['Modo Extremo', 'Cuando quedan solo <b>2 jugadores</b>, empieza el <b>Modo Extremo</b> y las cartas se vuelven más fuertes.'],
        ['¡Listo!', '¡Buena partida! Toca <b>🎓 Tutorial</b> en el inicio o en el menú para verlo otra vez.'],
      ]
    }
  };
  const L = () => TX[(typeof LANG !== 'undefined' && TX[LANG]) ? LANG : 'pt'];
  const $ = id => document.getElementById(id);
  const vis = e => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
  // alvo de cada passo (na mesma ordem dos textos)
  const TG = [
    () => null,
    () => $('hand'),
    () => $('hand'),
    () => $('hand'),
    () => document.querySelector('#game .acts'),
    () => $('pchips'),
    () => [...document.querySelectorAll('#me button')].find(b => b.textContent.trim() === '!') || $('me'),
    () => $('bHelp'),
    () => $('scene'),
    () => $('scene'),
    () => $('sbtn'),
    () => $('lbtn') && vis($('lbtn')) ? $('lbtn') : $('scene'),
    () => $('xchip') && vis($('xchip')) ? $('xchip') : null,
    () => null,
  ];

  const css = document.createElement('style');
  css.textContent = `
#tut{position:fixed;inset:0;z-index:60;touch-action:none}
#tut .hole{position:fixed;border:3px solid #e6b85c;border-radius:12px;box-shadow:0 0 0 9999px rgba(10,6,3,.72),0 0 18px 4px #e6b85c88;pointer-events:none;transition:left .3s,top .3s,width .3s,height .3s}
#tut .hole.none{left:50%!important;top:42%!important;width:0!important;height:0!important;border:0}
#tut .bub{position:fixed;left:12px;right:12px;margin:auto;max-width:400px;background:linear-gradient(#f0e0b4,#dcc48c);color:#2a1a0a;border:3px solid #2a1a0e;box-shadow:0 0 0 4px #c9a25a,0 0 0 7px #2a1a0e,0 10px 30px #000;border-radius:10px;padding:16px 16px 12px;font:16px/1.4 Alegreya,Georgia,serif;transition:top .3s}
#tut .bub h3{margin:0 0 6px;font:900 19px/1.15 'Cinzel Decorative',Georgia,serif;color:#6a1420;text-wrap:balance}
#tut .bub p{margin:0}#tut .bub b{color:#6a1420}
#tut .row{display:flex;gap:8px;align-items:center;margin-top:12px}
#tut .row .sp{flex:1;font-size:13px;color:#5a4428;font-variant-numeric:tabular-nums}
#tut button{min-height:44px;border-radius:8px;font:700 15px Alegreya,Georgia,serif;padding:6px 14px;cursor:pointer;border:2px solid #2a1a0e}
#tut .pr{background:linear-gradient(#a8323f,#8a2331);color:#f6ead0}#tut .sc{background:#e9d3a2;color:#3a2414}
#tut .x{position:absolute;right:6px;top:6px;min-height:40px;min-width:40px;padding:0;background:none;border:0;font-size:20px;color:#6a1420}
#tut button:focus-visible{outline:3px solid #2f6fb3;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#tut .hole,#tut .bub{transition:none}}`;
  document.head.appendChild(css);

  let i = 0, box = null;
  function place() {
    if (!box) return; const T = L(), st = T.steps[i], hole = box.querySelector('.hole'), bub = box.querySelector('.bub');
    bub.querySelector('h3').innerHTML = st[0]; bub.querySelector('p').innerHTML = st[1];
    bub.querySelector('.sp').textContent = T.of(i + 1, T.steps.length);
    bub.querySelector('.bk').style.visibility = i ? 'visible' : 'hidden';
    const nx = bub.querySelector('.nx'); nx.textContent = i === T.steps.length - 1 ? T.done : T.next;
    const t = TG[i] && TG[i](); const H = innerHeight;
    if (t && vis(t)) {
      const r = t.getBoundingClientRect(), pad = 6;
      hole.classList.remove('none'); Object.assign(hole.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
      const bh = bub.offsetHeight || 220; let top = r.bottom + 16; if (top + bh > H - 8) top = r.top - bh - 16; if (top < 8) top = Math.max(8, (H - bh) / 2);
      bub.style.top = top + 'px';
    } else { hole.classList.add('none'); bub.style.top = Math.max(8, (H - (bub.offsetHeight || 220)) / 2) + 'px'; }
    nx.focus({ preventScroll: true });
  }
  function close() { if (box) box.remove(); box = null; removeEventListener('resize', place); document.removeEventListener('keydown', key); try { AU.play('tick'); } catch (e) {} }
  function go(d) { const n = L().steps.length; i += d; if (i >= n) return close(); if (i < 0) i = 0; try { AU.play('tick'); } catch (e) {} place(); }
  function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }
  function tour() {
    if (box) close(); i = 0; const T = L();
    box = document.createElement('div'); box.id = 'tut'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Tutorial');
    box.innerHTML = `<div class="hole"></div><div class="bub" aria-live="polite"><button class="x" type="button" aria-label="${T.skip}">✕</button><h3></h3><p></p><div class="row"><span class="sp"></span><button class="sc bk" type="button">${T.back}</button><button class="pr nx" type="button"></button></div></div>`;
    document.body.appendChild(box);
    box.querySelector('.x').onclick = close; box.querySelector('.bk').onclick = () => go(-1); box.querySelector('.nx').onclick = () => go(1);
    addEventListener('resize', place); document.addEventListener('keydown', key);
    place(); setTimeout(place, 350);
  }
  function confirmStart(after) {
    const T = L(), d = document.createElement('div'); d.id = 'tut';
    d.innerHTML = `<div class="hole none"></div><div class="bub" style="top:30%"><h3>🎓 Tutorial</h3><p>${T.warn}</p><div class="row"><span class="sp"></span><button class="sc" type="button">${T.no}</button><button class="pr" type="button">${T.yes}</button></div></div>`;
    document.body.appendChild(d); const [no, yes] = d.querySelectorAll('button'); no.onclick = () => d.remove(); yes.onclick = () => { d.remove(); after(); }; yes.focus();
  }
  function begin() {
    try { AU.init(); AU.play('bell'); } catch (e) {}
    const run = () => {
      try { if (typeof cfg !== 'undefined') { cfg.n = 3; cfg.h = 1; } } catch (e) {}
      $('cover').hidden = true; $('menu').hidden = false; $('bStart').click();
      let tries = 0; const wait = () => { tries++; const ok = !$('game').hidden && vis($('hand')) && $('hand').children.length && $('ov').hidden; if (ok) setTimeout(tour, 700); else if (tries < 60) setTimeout(wait, 250); }; wait();
    };
    const saved = $('bResume') && !$('bResume').hidden; if (saved) confirmStart(run); else run();
  }
  window.TUTORIAL = { begin, tour };
  // botões "Tutorial" na capa e no menu
  function addButtons() {
    const T = L(); const mk = (cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.dataset.tut = 1; b.textContent = T.btn; b.onclick = begin; return b; };
    const cr = $('cRules'); if (cr && !document.querySelector('#cover [data-tut]')) { const row = document.createElement('div'); row.className = 'crow'; cr.before(row); row.appendChild(cr); row.appendChild(mk('btn plq')); }
    const br = $('bRules'); if (br && !document.querySelector('#menu [data-tut]')) br.after(mk('btn'));
  }
  addButtons();
  document.addEventListener('click', () => setTimeout(() => document.querySelectorAll('[data-tut]').forEach(b => b.textContent = L().btn), 60), true);
})();
