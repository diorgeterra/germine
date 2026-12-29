/* =========================================================
   ICONIZADOS — online para até 30 pessoas (mesmo sistema do
   Terra Castelo): quem abre a mesa é o anfitrião e publica o
   estado; cada convidado publica só o nome e as respostas.
   ========================================================= */
(function () {
  'use strict';
  const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rid = () => Math.random().toString(36).slice(2, 9);
  const MAX = 30;
  const NET = {
    role: null, room: null, code: '', players: [], started: false, on: false, hostPeer: null, lastSeq: -1, q: Promise.resolve(), done: {},
    set: { deck: 'halloween', target: 10, rel: false, sur: false, bots: 0 },
    available() { return !!(window.claude && typeof window.claude.use === 'function'); },
    async openRoom(code) { if (window.MUNDO && MUNDO.sala) { this.room = MUNDO.sala; this.offP = this.room.onPeers(ch => this.peers(ch)); return; }
      const room = await window.claude.use('room'); if (!room) throw new Error('noroom'); this.room = await room.join('iz-' + code.toLowerCase()); this.offP = this.room.onPeers(ch => this.peers(ch), () => { }); },
    myPeer() { const me = this.room && this.room.peers().find(p => p.isMe && p.sameTab); return me ? me.peer : null; },
    reset() {
      try { this.offP && this.offP(); this.room && this.room.leave(); } catch (e) { }
      if (this.col) { const c = this.col; this.col = null; c.fin(); }
      Object.assign(this, { role: null, room: null, started: false, on: false, hostPeer: null, lastSeq: -1, done: {}, st: null, req: null, players: [], lastLobby: '', asking: null, ansNow: null });
    },
    pres(o) { if (this.room) this.room.presence({ iz: o }).catch(() => { }); },

    /* ---------- anfitrião ---------- */
    async host(name) {
      this.reset(); this.role = 'host'; this.myName = name;
      this.code = Array.from({ length: 4 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
      if (window.MUNDO) this.code = 'VILA';
      this.players = [{ key: 'host', name }];
      await this.openRoom(this.code); this.publish(); this.lobby(); return this.code;
    },
    publish() {
      if (this.role !== 'host') return;
      this.pres({ h: 1, code: this.code, lobby: this.started ? null : { pl: this.players.map(p => [p.key, p.name]), set: this.set }, st: this.st || null, req: this.req || null });
    },
    peers(ch) {
      if (!this.room) return;
      if (this.role === 'host') {
        const list = this.room.peers().filter(p => !p.sameTab && p.presence && p.presence.iz && p.presence.iz.g);
        if (!this.started) {
          let changed = false;
          list.forEach(p => {
            const nm = String(p.presence.iz.name || '').replace(/[<>&"]/g, '').slice(0, 14).trim() || 'Visitante';
            const s = this.players.find(x => x.key === p.peer);
            if (!s && this.players.length < MAX) { this.players.push({ key: p.peer, name: nm }); changed = true; window.AU && AU.sfx('pick'); }
            else if (s && s.name !== nm) { s.name = nm; changed = true; }
          });
          const before = this.players.length; this.players = this.players.filter(s => s.key === 'host' || this.room.peers().some(p => p.peer === s.key)); if (this.players.length !== before) changed = true;
          if (changed) { this.publish(); this.lobby(); }
        } else {
          if (this.col) { for (const p of list) { const a = p.presence.iz.ans; if (a && a.id === this.col.id && this.col.keys.includes(p.peer) && !(p.peer in this.col.got)) { this.col.got[p.peer] = a.v; this.col.tick(); } } }
          (ch && ch.left || []).forEach(p => setTimeout(() => { if (this.room && !this.room.peers().some(x => x.peer === p.peer)) this.dropGuest(p.peer); }, 8000));
        }
      } else if (this.role === 'guest') {
        const h = this.room.peers().find(p => p.presence && p.presence.iz && p.presence.iz.h === 1 && p.presence.iz.code === this.code);
        if (!h) { if (this.hostPeer && !this.room.peers().some(x => x.peer === this.hostPeer)) { const hp = this.hostPeer; setTimeout(() => { if (this.room && this.hostPeer === hp && !this.room.peers().some(x => x.peer === hp)) this.hostGone(); }, 6000); } return; }
        this.hostPeer = h.peer; const R = h.presence.iz; this.me = this.myPeer();
        if (R.lobby && !this.on) { const js = JSON.stringify(R.lobby); if (js !== this.lastLobby) { this.lastLobby = js; this.onLobby && this.onLobby({ code: this.code, players: R.lobby.pl.map(a => ({ key: a[0], name: a[1], you: a[0] === this.me })), set: R.lobby.set }); } }
        if (R.st && R.st.seq !== this.lastSeq) {
          const st = R.st, seat = (st.keys || []).indexOf(this.me);
          if (seat < 0 && !this.on) { if (!R.lobby) { this.reset(); window.GAME && GAME.info('Mesa online', 'A partida desta mesa já começou.'); } return; }
          this.lastSeq = st.seq; this.on = true;
          this.q = this.q.then(() => window.GAME && GAME.netState(st, seat)).catch(e => console.warn(e));
        }
        const req = R.req;
        if (req && req.to.includes(this.me) && !this.done[req.id] && this.asking !== req.id) {
          this.asking = req.id;
          this.q = this.q.then(async () => { const v = await (window.GAME && GAME.netAsk(req, req.to.indexOf(this.me))); if (v === undefined) return; this.done[req.id] = 1; this.asking = null; this.ansNow = { id: req.id, v }; this.guestPub(); }).catch(e => console.warn(e));
        }
        if (this.asking && (!req || req.id !== this.asking)) { this.asking = null; window.GAME && GAME.cancelAsk && GAME.cancelAsk(); }
      }
    },
    guestPub() { this.pres({ g: 1, name: this.myName, ans: this.ansNow || null }); },
    dropGuest(peer) {
      const G = window.GAME && GAME.G; const p = G && G.players.find(p => p.net === peer); if (!p || p.kind !== 'net') return;
      p.kind = 'gone'; window.GAME && GAME.toast(p.name + ' saiu da mesa.'); p.net = null;
      if (this.col && this.col.keys.includes(peer)) { this.col.keys = this.col.keys.filter(k => k !== peer); this.col.tick(); }
    },
    setOpt(k, v) { this.set[k] = v; this.publish(); this.lobby(); },
    lobby() { this.onLobby && this.onLobby({ code: this.code, players: this.players.map(p => Object.assign({}, p, { you: p.key === 'host' })), set: this.set }); },
    begin() {
      if (this.players.length + (this.set.bots || 0) < 3) return false;
      this.started = true; this.on = true;
      return this.players.map(p => ({ name: p.name, kind: p.key === 'host' ? 'me' : 'net', net: p.key === 'host' ? null : p.key }));
    },
    push(st) { if (this.role !== 'host' || !this.on) return; this.st = st; this.publish(); },
    // pergunta a vários convidados ao mesmo tempo; junta as respostas até todos responderem ou o tempo acabar
    collect(keys, q, sec, onProg) {
      return new Promise(res => {
        const id = rid(); this.req = Object.assign({ id, to: keys.slice() }, q); this.publish();
        const col = this.col = { id, keys: keys.slice(), got: {}, tick: () => { onProg && onProg(Object.keys(col.got).length, col.keys.length, col.got); if (col.keys.every(k => k in col.got)) col.fin(); }, fin: () => { if (this.col === col) { this.col = null; this.req = null; this.publish(); } clearTimeout(col.to); res(col.got); } };
        col.to = setTimeout(() => col.fin(), (sec + 6) * 1000);
        if (!keys.length) col.fin(); else this.peers();
      });
    },

    /* ---------- convidado ---------- */
    async join(code, name) { this.reset(); this.role = 'guest'; this.code = code.toUpperCase(); this.myName = name; await this.openRoom(this.code); this.guestPub(); },
    hostGone() { const was = this.on; this.reset(); window.GAME && GAME.info('Mesa online', 'O anfitrião saiu da mesa.'); if (was && window.GAME) GAME.quit(); },
    bye() { this.reset(); },
  };
  window.NET = NET;
})();
