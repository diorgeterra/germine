/* =========================================================
   REDI ELOU BLU GRIM — jogo online (até 4 pessoas)
   Uma sala por código (como no Terra Castelo); o anfitrião roda a partida.
   Tudo viaja pela "presença" da sala: cada um publica o próprio estado
   (o anfitrião: mesa, pedidos; o convidado: nome e respostas). Como cada
   atualização traz o estado inteiro, uma mensagem perdida não quebra a
   partida, e qualquer pessoa convidada para o jogo pode participar.
   ========================================================= */
(function () {
  'use strict';
  const CODE_CH = 'ACDEFGHJKMNPRTUVWXY';
  const rid = () => Math.random().toString(36).slice(2, 9);

  /* estado compacto (cabe com folga nos 4 KB da presença) */
  function pack(G) {
    const st = RG.publicState(G);
    const cells = st.cells.map(z => !z ? '.' : z.r ? String.fromCharCode(65 + z.o * 6 + (z.n - 1)) : String.fromCharCode(97 + z.o)).join('');
    const IK = Object.keys(RG.ITEMS);
    const x = { m: st.mode, th: st.th, it: st.items.map(z => z ? String.fromCharCode(65 + IK.indexOf(z.k)) : '.').join(''), yk: st.yokai.map(y => [y.id, y.i]), ic: Object.keys(st.ice).map(Number), pr: Object.keys(st.prot).map(i => [+i, st.prot[i]]) };
    return { c: cells, d: st.deck, p: st.players.map(p => [p.id, p.c, p.name, p.kind, p.active ? 1 : 0, p.skip ? 1 : 0, p.net || '', p.bonus || 0]), t: st.turn, f: st.first, r: st.round, ph: st.phase, e: st.ev.slice(-14), s: st.evSeq, o: st.over ? 1 : 0, w: st.winners, y: st.why, x };
  }
  function unpack(k) {
    const cells = Array.from(k.c || '').map(ch => { if (ch === '.') return null; const x = ch.charCodeAt(0); if (x >= 97) return { o: x - 97, r: false, n: 0 }; const v = x - 65; return { o: Math.floor(v / 6), r: true, n: v % 6 + 1 }; });
    const IK = Object.keys(RG.ITEMS), x = k.x || {};
    const items = Array.from(x.it || '').map(ch => ch === '.' ? null : (IK[ch.charCodeAt(0) - 65] ? { k: IK[ch.charCodeAt(0) - 65] } : null));
    const ice = {}; (x.ic || []).forEach(i => { ice[i] = 1; }); const prot = {}; (x.pr || []).forEach(([i, c]) => { prot[i] = c; });
    return { cells, deck: k.d | 0, players: (k.p || []).map(a => ({ id: a[0], c: a[1], name: String(a[2] || '').slice(0, 24), kind: a[3], active: !!a[4], skip: !!a[5], net: a[6] || null, bonus: a[7] | 0 })), turn: k.t, first: k.f, round: k.r, phase: k.ph, ev: Array.isArray(k.e) ? k.e : [], evSeq: k.s | 0, over: !!k.o, winners: Array.isArray(k.w) ? k.w : [], why: String(k.y || ''),
      mode: RG.MODES[x.m] ? x.m : 'classico', th: String(x.th || ''), items, yokai: (x.yk || []).map(([id, i]) => ({ id, i })), ice, prot };
  }

  const NET = {
    role: null, room: null, code: '', seats: null, me: null, started: false, on: false,
    pending: null, done: {}, hostPeer: null, lastSeq: -1, q: Promise.resolve(), lastLobby: '',
    available() { return !!(window.claude && typeof window.claude.use === 'function'); },
    async openRoom(code) {
      if (window.MUNDO && MUNDO.sala) { this.room = MUNDO.sala; this.offP = this.room.onPeers(ch => this.peers(ch)); return; }
      const room = await window.claude.use('room'); if (!room) throw new Error('noroom');
      this.room = await room.join('rg-' + code.toLowerCase());
      this.offP = this.room.onPeers(ch => this.peers(ch), () => { });
    },
    myPeer() { const me = this.room && this.room.peers().find(p => p.isMe && p.sameTab); return me ? me.peer : null; },
    reset() {
      try { this.offP && this.offP(); this.room && this.room.leave(); } catch (e) { }
      if (this.pending) { const r = this.pending.res; this.pending = null; r(undefined); }
      this.role = null; this.room = null; this.started = false; this.on = false; this.hostPeer = null; this.lastSeq = -1; this.done = {}; this.lastLobby = ''; this.st = null; this.req = null; this.asking = null;
    },
    pres(o) { if (this.room) this.room.presence({ rg: o }).catch(() => { }); },

    /* ---------- anfitrião ---------- */
    async host(name) {
      this.reset(); this.role = 'host'; this.hostName = name;
      this.code = Array.from({ length: 4 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
      if (window.MUNDO) this.code = 'CHA0';
      this.seats = [0, 1, 2, 3].map(c => ({ c, kind: c === 0 ? 'host' : 'bot', name: c === 0 ? name : '', diff: 1, key: null })); this.mode = this.mode || 'classico';
      await this.openRoom(this.code); this.publish(); this.lobby(); return this.code;
    },
    publish() { if (this.role !== 'host') return; this.pres({ h: 1, code: this.code, lobby: this.started ? null : this.seats.map(s => [s.c, s.kind, s.name, s.diff, s.key || '']), m: this.mode, st: this.st || null, req: this.req || null }); },
    peers(ch) {
      if (!this.room) return;
      if (this.role === 'host') {
        const list = this.room.peers().filter(p => !p.sameTab && p.presence && p.presence.rg && p.presence.rg.g);
        if (!this.started) {
          let changed = false;
          list.forEach(p => {
            const nm = String(p.presence.rg.name || '').replace(/[<>]/g, '').slice(0, 14).trim(); let s = this.seats.find(x => x.key === p.peer);
            if (!s) { s = this.seats.find(x => x.kind === 'bot' || x.kind === 'empty'); if (s) { s.kind = 'net'; s.key = p.peer; s.name = nm || ('Jogador ' + (s.c + 1)); changed = true; window.AU && AU.sfx('ui'); } }
            else if (nm && s.name !== nm) { s.name = nm; changed = true; }
          });
          this.seats.forEach(s => { if (s.kind === 'net' && !this.room.peers().some(p => p.peer === s.key)) { s.kind = 'bot'; s.key = null; s.name = ''; changed = true; } });
          if (changed) { this.publish(); this.lobby(); }
        } else {
          if (this.pending) { const p = list.find(x => x.peer === this.pending.to); const a = p && p.presence.rg.ans; if (a && a.id === this.pending.id) { const r = this.pending.res; this.pending = null; this.req = null; this.publish(); r(a.v); } }
          (ch.left || []).forEach(p => setTimeout(() => { if (this.room && !this.room.peers().some(x => x.peer === p.peer)) this.dropGuest(p.peer); }, 8000));
        }
      } else if (this.role === 'guest') {
        const h = this.room.peers().find(p => p.presence && p.presence.rg && p.presence.rg.h === 1 && p.presence.rg.code === this.code);
        if (!h) { if (this.hostPeer && !this.room.peers().some(x => x.peer === this.hostPeer)) { const hp = this.hostPeer; setTimeout(() => { if (this.room && this.hostPeer === hp && !this.room.peers().some(x => x.peer === hp)) this.hostGone(); }, 6000); } return; }
        this.hostPeer = h.peer; const R = h.presence.rg; this.me = this.myPeer();
        if (R.lobby && !this.on) {
          const js = JSON.stringify(R.lobby) + R.m;
          if (js !== this.lastLobby) {
            this.lastLobby = js; const seats = R.lobby.map(a => ({ c: a[0], kind: a[1], name: a[2], diff: a[3], key: a[4], you: a[4] === this.me }));
            this.onLobby && this.onLobby({ code: this.code, seats, mode: R.m });
          }
        }
        if (R.st && R.st.s !== this.lastSeq) {
          const st = R.st; const mine = (st.p || []).find(a => a[6] === this.me);
          if (!mine && !this.on) { if (!R.lobby) { this.reset(); window.UI && UI.info('Mesa online', 'A partida desta mesa já começou.'); } return; }
          this.lastSeq = st.s; this.on = true; const g = unpack(st), seat = mine ? mine[0] : -1;
          this.q = this.q.then(() => window.GAME && GAME.netState(g, seat)).catch(e => console.warn(e));
        }
        if (R.req && R.req.to === this.me && !this.done[R.req.id] && this.asking !== R.req.id) {
          const req = R.req; this.asking = req.id;
          this.q = this.q.then(async () => { const v = await (window.GAME && GAME.netAsk(req.q)); this.done[req.id] = 1; this.asking = null; this.pres({ g: 1, name: this.myName, ans: { id: req.id, v } }); }).catch(e => console.warn(e));
        }
      }
    },
    dropGuest(peer) {
      const G = window.GAME && GAME.G; const p = G && G.players.find(p => p.net === peer); if (!p || p.kind !== 'net') return;
      p.kind = 'bot'; p.diff = 1; window.UI && UI.toast(p.name + ' saiu. Um bot assumiu o lugar.', 3200); p.net = null;
      if (this.pending && this.pending.to === peer) { const r = this.pending.res; this.pending = null; this.req = null; r(undefined); }
      this.push(G);
    },
    setSeat(c, kind, diff) { const s = this.seats[c]; if (!s || s.kind === 'host' || s.kind === 'net') return; s.kind = kind; if (diff != null) s.diff = diff; this.publish(); this.lobby(); },
    lobby() { this.onLobby && this.onLobby({ code: this.code, seats: this.seats.map(s => Object.assign({}, s)), mode: this.mode }); },
    setMode(m) { if (this.role !== 'host' || !RG.MODES[m]) return; this.mode = m; this.publish(); this.lobby(); },
    begin() {
      const seats = this.seats.filter(s => s.kind !== 'empty').map(s => ({ c: s.c, name: s.kind === 'bot' ? null : s.name, kind: s.kind === 'host' ? 'human' : s.kind, diff: s.diff, net: s.key }));
      if (seats.length < 2) return false; this.started = true; this.on = true; return seats;
    },
    push(G) { if (this.role !== 'host' || !this.on || !G) return; this.st = pack(G); this.publish(); },
    ask(p, q) {
      if (!p.net) return Promise.resolve(undefined);
      return new Promise(res => {
        const id = rid(); this.pending = { id, to: p.net, res }; this.req = { id, to: p.net, q }; this.publish();
        setTimeout(() => { if (this.pending && this.pending.id === id) { this.pending = null; this.req = null; this.publish(); res(undefined); } }, 90000);
      });
    },

    /* ---------- convidado ---------- */
    async join(code, name) {
      this.reset(); this.role = 'guest'; this.code = code.toUpperCase(); this.myName = name;
      await this.openRoom(this.code); this.pres({ g: 1, name });
    },
    hostGone() { const was = this.on; this.reset(); window.UI && UI.info('Mesa online', 'O anfitrião saiu da mesa.'); if (was && window.GAME) GAME.quit(); },
    bye() { this.reset(); },
  };
  window.NET = NET;
})();
