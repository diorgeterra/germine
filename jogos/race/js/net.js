// Online até 10 pessoas (mesmo sistema do Terra Castelo): quem abre a mesa recebe uma senha de 4 letras,
// manda o convite com o link do jogo e a senha; cada um corre no próprio celular e publica onde está.
// Race Maker ecaR — criado por Diorge Terra
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX = 10;
export const NET = {
  role: null, room: null, code: '', players: [], race: null, peersSt: {}, peersEv: {}, evOut: [], evSeq: 0, on: false, my: {},
  available() { return !!(window.claude && typeof window.claude.use === 'function'); },
  async open(code) { const r = await window.claude.use('room'); if (!r) throw new Error('noroom'); this.room = await r.join('rmk-' + code.toLowerCase()); this.off = this.room.onPeers(() => this.peers()); },
  me() { const m = this.room && this.room.peers().find(p => p.isMe && p.sameTab); return m ? m.peer : null; },
  reset() { try { this.off && this.off(); this.room && this.room.leave(); } catch (e) { } clearInterval(this.ti); Object.assign(this, { role: null, room: null, code: '', players: [], race: null, peersSt: {}, peersEv: {}, evOut: [], on: false, lastRace: -1, hostPeer: null }); },
  pub() {
    if (!this.room) return;
    const o = { name: this.my.name, car: this.my.car, st: this.my.st || null, ev: this.evOut.length ? this.evOut : null };
    if (this.role === 'host') Object.assign(o, { h: 1, code: this.code, lobby: { pl: this.players.map(p => [p.key, p.name, p.car]), track: this.track || null, bots: this.bots | 0, rule: this.rule || 'derby', pts: this.pts || 5 }, race: this.race, bots: this.botSt || null });
    else o.g = 1;
    this.room.presence({ rmk: o }).catch(() => { });
  },
  async host(name, car) {
    this.reset(); this.role = 'host'; this.my = { name, car };
    this.code = Array.from({ length: 4 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
    this.players = [{ key: 'host', name, car }]; await this.open(this.code); this.pub(); this.lobby(); return this.code;
  },
  async join(code, name, car) { this.reset(); this.role = 'guest'; this.code = code.toUpperCase(); this.my = { name, car }; await this.open(this.code); this.pub(); },
  peers() {
    if (!this.room) return; const all = this.room.peers();
    const clean = s => String(s || '').replace(/[<>&"]/g, '').slice(0, 14).trim() || 'Piloto';
    if (this.role === 'host') {
      const gs = all.filter(p => !p.sameTab && p.presence && p.presence.rmk && p.presence.rmk.g);
      let ch = false;
      if (!this.race) {
        gs.forEach(p => { const r = p.presence.rmk, s = this.players.find(x => x.key === p.peer); if (!s && this.players.length < MAX) { this.players.push({ key: p.peer, name: clean(r.name), car: r.car }); ch = true; this.onJoin && this.onJoin(); } else if (s && (s.name !== clean(r.name) || JSON.stringify(s.car) !== JSON.stringify(r.car))) { s.name = clean(r.name); s.car = r.car; ch = true; } });
        const n = this.players.length; this.players = this.players.filter(s => s.key === 'host' || all.some(p => p.peer === s.key)); if (n !== this.players.length) ch = true;
        if (ch) { this.pub(); this.lobby(); }
      }
      gs.forEach(p => { if (p.presence.rmk.st) this.peersSt[p.peer] = p.presence.rmk.st; if (p.presence.rmk.ev) this.peersEv[p.peer] = p.presence.rmk.ev; });
    } else if (this.role === 'guest') {
      const h = all.find(p => p.presence && p.presence.rmk && p.presence.rmk.h === 1 && p.presence.rmk.code === this.code);
      if (!h) { if (this.hostPeer && !all.some(p => p.peer === this.hostPeer)) { const hp = this.hostPeer; setTimeout(() => { if (this.room && this.hostPeer === hp && !this.room.peers().some(x => x.peer === hp)) { this.reset(); this.onGone && this.onGone(); } }, 6000); } return; }
      this.hostPeer = h.peer; const R = h.presence.rmk;
      this.players = R.lobby.pl.map(a => ({ key: a[0] === 'host' ? h.peer : a[0], name: clean(a[1]), car: a[2] })); this.track = R.lobby.track; this.bots = R.lobby.bots; this.rule = R.lobby.rule; this.pts = R.lobby.pts;
      if (!this.race) this.lobby();
      if (R.race && R.race.seq !== this.lastRace) { const mine = R.lobby.pl.some(a => a[0] === this.me()); if (mine) { this.lastRace = R.race.seq; this.race = R.race; this.onRace && this.onRace(R.race); } }
      if (!R.race && this.race) { this.race = null; this.onEnd && this.onEnd(); }
      all.forEach(p => { if (!p.sameTab && p.presence && p.presence.rmk) { if (p.presence.rmk.st) this.peersSt[p.peer] = p.presence.rmk.st; if (p.presence.rmk.ev) this.peersEv[p.peer] = p.presence.rmk.ev; } });
      if (R.st) this.peersSt.host = R.st; if (R.ev) this.peersEv.host = R.ev; // o carrinho de quem abriu a mesa
      this.botSt = R.bots;
    }
  },
  lobby() { this.onLobby && this.onLobby({ code: this.code, host: this.role === 'host', players: this.players.map(p => Object.assign({}, p, { you: p.key === 'host' ? this.role === 'host' : p.key === this.me() })), track: this.track, bots: this.bots | 0, rule: this.rule || 'derby', pts: this.pts || 5 }); },
  set(k, v) { this[k] = v; this.pub(); this.lobby(); },
  start() { if (this.role !== 'host') return null; this.race = { seq: Date.now() % 1e9, track: this.track, bots: this.bots | 0, rule: this.rule || 'derby', pts: this.pts || 5, pl: this.players.map(p => [p.key, p.name, p.car]) }; this.evOut = []; this.peersEv = {}; this.peersSt = {}; this.pub(); return this.race; },
  end() { if (this.role === 'host') { this.race = null; this.botSt = null; this.pub(); this.lobby(); } else this.race = null; },
  // posição do meu carrinho (o jogo chama ~7 vezes por segundo)
  send(st, bots) { this.my.st = st; if (bots) this.botSt = bots; const t = performance.now(); if (t - (this.lastPub || 0) < 140) return; this.lastPub = t; this.pub(); },
  // batalha online: cada um manda o dano que causou nos outros (e os efeitos), o dono do carrinho aplica
  emit(e) { e.s = ++this.evSeq; this.evOut.push(e); if (this.evOut.length > 30) this.evOut.shift(); },
  bye() { this.reset(); },
};
