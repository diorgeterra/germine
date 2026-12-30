// js3d/pesca.js
import { TRF } from "./trofeus.js";

// js3d/pescarede.js
import { THREE, kmesh } from "./palco.js";
import * as GE from "./gente.js";
import { carro } from "./lugpesca.js";
var N = (v, a, b, d = 0) => typeof v === "number" && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
var COR = /^#[0-9a-f]{6}$/i;
var r1 = (v) => Math.round(v * 10) / 10;
var r2 = (v) => Math.round(v * 100) / 100;
var CP = ["homem", "mulher", "magro", "magra", "gordo", "gorda", "forte", "rapaz", "moca", "idoso", "idosa", "menino", "menina"];
var CARR = ["velho", "caminhonete", "carro", "esportivo", "jipe", "seda", "super", "eco", "raio"];
function visual(L) {
  const b = GE.look("Homem casual", {});
  Object.assign(b, { ex: [], cha: "", bar: "", sai: "" });
  if (!L || typeof L !== "object") return b;
  if (CP.includes(L.corpo)) b.corpo = L.corpo;
  for (const k of ["pele", "cabC", "cam", "cal", "sap", "cor2"]) if (COR.test(L[k])) b[k] = L[k];
  if (GE.CABELOS.includes(L.cab)) b.cab = L.cab;
  if (GE.CHAPEUS.includes(L.cha)) b.cha = L.cha;
  if (GE.BARBAS.includes(L.bar)) b.bar = L.bar;
  if (["", "saia", "saial", "saiac", "jaleco", "tutu"].includes(L.sai)) b.sai = L.sai;
  return b;
}
function nome(n, cor = "#1a6adf") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 56;
  const g = c.getContext("2d");
  g.fillStyle = cor + "dd";
  g.beginPath();
  g.roundRect(6, 4, 244, 48, 22);
  g.fill();
  g.fillStyle = "#fff";
  g.font = "900 28px Nunito,Arial";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(n, 128, 29);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(2.4, 0.52, 1);
  s.renderOrder = 9;
  return s;
}
function rede(c) {
  const A = {}, meu = { u: null, f: null };
  let t0 = 0, aceso = 1, fT = 0;
  const { net, S, L3, GT, U } = c;
  const some = (k) => {
    const o = A[k];
    if (!o) return;
    for (const q of [o.lb, o.va, o.li, o.bo, o.bt, o.ca, o.px]) if (q) S.remove(q);
    const i = GT.indexOf(o.p);
    if (i >= 0) GT.splice(i, 1);
    if (o.p.gw) {
      o.p.gw.visible = false;
      o.p.gw.dono = null;
    }
    delete A[k];
  };
  function chega(q, a) {
    const o = A[q.id] = { p: { x: a.x, z: a.z, y: 0, ry: 0, sc: 0.95, look: visual(a.L) }, lb: nome(q.n), a, u: a.u ? a.u[2] : 0 };
    S.add(o.lb);
    GT.push(o.p);
    o.va = new THREE.Group();
    const v = kmesh("px_vara");
    v.castShadow = false;
    v.scale.set(0.5, 0.8, 0.5);
    o.va.add(v);
    S.add(o.va);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9 * 3), 3));
    o.li = new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 }));
    o.li.frustumCulled = false;
    o.li.renderOrder = 4;
    S.add(o.li);
    o.bo = kmesh("px_boia");
    o.bo.scale.setScalar(0.7);
    S.add(o.bo);
    c.sfx("join");
    U.msg(`👋 ${q.n} está pescando aqui!`, 3e3);
    return o;
  }
  function le() {
    const V = {};
    let n = 0, f = meu.f;
    for (const q of net.quem()) {
      const a = q.d;
      if (!a || a.l !== c.LK || ++n > 7) continue;
      V[q.id] = 1;
      const d = { x: N(a.x, -520, 520), z: N(a.z, -520, 520), a: N(a.a, -1e3, 1e3), m: ["p", "b", "a", "n"].includes(a.m) ? a.m : "p", b: N(a.b, 0, 3) | 0, s: ["e", "m", "g"].includes(a.s) ? a.s : "", bx: N(a.bx, -560, 560), bz: N(a.bz, -560, 560), L: a.L, c: Array.isArray(a.c) && CARR.includes(a.c[0]) ? [a.c[0], COR.test(a.c[1]) ? a.c[1] : "#d9402b"] : 0, u: Array.isArray(a.u) && Object.prototype.hasOwnProperty.call(c.PX, a.u[0]) ? [a.u[0], N(a.u[1], 0, 2e3), N(a.u[2], 0, 1e6)] : 0, v: N(a.v, -30, 30) }, o = A[q.id] || chega(q, d);
      o.a = d;
      o.n = q.n;
      if (Array.isArray(a.f) && (!f || N(a.f[1], 0, 1e14) > f[1])) f = [a.f[0] ? 1 : 0, N(a.f[1], 0, 1e14)];
      if (d.u && d.u[2] !== o.u) {
        o.u = d.u[2];
        const p = c.PX[d.u[0]];
        U.msg(`${p.r > 1 ? "✨" : "🐟"} ${q.n} pescou: ${p.n}, ${d.u[1].toFixed(1).replace(".", ",")} kg!`, 3600);
        c.sfx("good");
        if (o.px) S.remove(o.px);
        o.px = new THREE.Group();
        const m = c.corpo(p, d.u[0]);
        m.scale.setScalar(Math.min(1.8, 0.7 + p.s * 0.45));
        m.rotation.z = Math.PI / 2;
        o.px.add(m);
        S.add(o.px);
        o.pt = 6;
      }
      if (d.b !== o.bk && d.m !== "p" && d.m !== "a" || (d.m === "b" || d.m === "n") && !o.bt) {
        if (o.bt) S.remove(o.bt);
        o.bk = d.b;
        const B = c.BARCO[d.b];
        o.bt = B ? kmesh(B.k) : null;
        if (o.bt) S.add(o.bt);
      }
      if (d.c && !o.ca && !L3.Q.semcarro && !L3.Q.longe) {
        o.ca = carro({ t: d.c[0], c: d.c[1] });
        o.vg = 0;
        while (Object.values(A).some((z2) => z2 !== o && z2.ca && z2.vg === o.vg)) o.vg++;
        const x = 15.4 + o.vg * 3.9, z = -34.4 - o.vg * 0.8;
        o.ca.position.set(x, L3.alt(x, z), z);
        o.ca.rotation.y = -2.2;
        o.ca.scale.setScalar(1.08);
        S.add(o.ca);
      }
    }
    for (const k in A) if (!V[k]) {
      U.msg(`👋 ${A[k].n || "Seu amigo"} saiu da pescaria.`, 2200);
      some(k);
    }
    if (f) {
      meu.f = f;
      if (f[0] !== aceso) {
        aceso = f[0];
        L3.acende(aceso);
        if (fT) U.msg(aceso ? "🔥 A fogueira foi acesa." : "A fogueira foi apagada.", 1800);
      }
    }
    fT = 1;
  }
  function passo(dt, t) {
    if ((t0 -= dt) <= 0) {
      t0 = 0.28;
      le();
      const e = c.eu();
      net.pres({ l: c.LK, x: r1(e.x), z: r1(e.z), a: r2(e.a), m: e.m, b: e.b, s: e.s, bx: r1(e.bx || 0), bz: r1(e.bz || 0), v: r1(e.v || 0), c: e.c, L: e.L, u: meu.u, f: meu.f });
    }
    for (const k in A) {
      const o = A[k], a0 = o.a, p = o.p, e = c.eu(), junto = Math.hypot(a0.x - e.x, a0.z - e.z) < 1.15 && a0.m !== "n", a = junto ? { ...a0, x: e.x + Math.cos(e.a) * -1.15, z: e.z - Math.sin(e.a) * 1.15 } : a0, u = Math.min(1, dt * 5), bar = a.m === "b" || a.m === "n";
      const dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz);
      if (l > 40) {
        p.x = a.x;
        p.z = a.z;
      } else {
        p.x += dx * u;
        p.z += dz * u;
      }
      let d = a.a - (o.h || 0);
      d = Math.atan2(Math.sin(d), Math.cos(d));
      o.h = (o.h || 0) + d * u;
      p.mv = a.m === "a" && l > 0.15;
      p.ry = Math.atan2(-Math.sin(o.h), Math.cos(o.h));
      p.sit = a.m === "n" ? 1 : 0;
      const B = c.BARCO[a.b];
      p.y = bar ? (B ? B.dk : 0.1) + Math.sin(t * 1.3 + p.x) * 0.04 : L3.chao(p.x, p.z);
      if (o.bt) {
        o.bt.visible = bar;
        o.bt.position.set(p.x, (B ? B.y : 0) + Math.sin(t * 1.3 + p.x) * 0.04, p.z);
        o.bt.rotation.y = -o.h;
      }
      o.lb.position.set(p.x, p.y + 2.35, p.z);
      const pe = a.m === "p" || a.m === "b";
      o.va.visible = pe;
      const mx = p.x - Math.sin(o.h) * 0.45 + Math.cos(o.h) * -0.25, mz = p.z + Math.cos(o.h) * 0.45 + Math.sin(o.h) * -0.25, my = p.y + 1.15, inc = a.s === "g" ? 0.75 + Math.sin(t * 8) * 0.06 : 0.95;
      o.va.position.set(mx, my, mz);
      o.va.rotation.set(inc, -o.h, 0, "YXZ");
      const on = pe && !!a.s;
      o.li.visible = o.bo.visible = on;
      if (on) {
        const H = 3.1 * 0.8, tx = mx - Math.sin(o.h) * Math.sin(inc) * H, tz = mz + Math.cos(o.h) * Math.sin(inc) * H, ty = my + Math.cos(inc) * H, by = a.s === "m" ? -0.35 : Math.sin(t * 2 + p.x) * 0.05, q = o.li.geometry.attributes.position;
        o.bx = o.bx == null ? a.bx : o.bx + (a.bx - o.bx) * u;
        o.bz = o.bz == null ? a.bz : o.bz + (a.bz - o.bz) * u;
        for (let i = 0; i < 9; i++) {
          const v = i / 8;
          q.setXYZ(i, tx + (o.bx - tx) * v, Math.max(0.03, ty + (by + 0.3 - ty) * v - Math.sin(v * Math.PI) * (a.s === "g" ? 0.1 : 0.8)), tz + (o.bz - tz) * v);
        }
        q.needsUpdate = true;
        o.bo.position.set(o.bx, by, o.bz);
      } else o.bx = null;
      if (o.px) {
        o.pt -= dt;
        o.px.position.set(p.x, p.y + 3.3 + Math.sin(t * 5) * 0.06, p.z);
        o.px.rotation.y = t * 1.6;
        o.lb.position.y = p.y + 2.35;
        if (o.pt <= 0) {
          S.remove(o.px);
          o.px = null;
        }
      }
    }
  }
  return { passo, pescou(k, w) {
    meu.u = [k, r1(w), Date.now() % 1e6];
    t0 = 0;
  }, get aceso() {
    return aceso;
  }, fogo(v) {
    meu.f = [v ? 1 : 0, Date.now()];
    aceso = v ? 1 : 0;
    L3.acende(aceso);
    t0 = 0;
  }, n: () => Object.keys(A).length, onde: (k) => net.quem().filter((q) => q.d && q.d.l === k).map((q) => q.n), sai() {
    for (const k in A) some(k);
    net.pres(null);
  }, dbg: A };
}

// js3d/pesca.js
import { THREE as THREE2, KIT, kload, kmesh as kmesh2, KM, palco, ui, Povo, alav, som } from "./palco.js";
import { LUG, BARCO, podeIr, monta, KITSL, corpo, carregaPeixe } from "./lugpesca.js";
import * as FT from "./trofeus.js";
import * as GE2 from "./gente.js";
var PX = {
  lambari: { n: "Lambari", r: 0, m: 2, s: 0.35, p: [0.05, 0.2], f: 0.5, v: 14, i: ["massa", "minhoca"] },
  tilapia: { n: "Tilápia", r: 0, m: 0, s: 0.6, p: [0.4, 1.8], f: 1, v: 4, i: ["massa", "milho"] },
  carpa: { n: "Carpa", r: 0, m: 1, s: 0.85, p: [1, 5], f: 1.4, v: 2.4, i: ["massa", "milho"] },
  traira: { n: "Traíra", r: 1, m: 0, s: 0.75, p: [0.8, 3], f: 1.7, v: 5, i: ["minhoca", "peixinho"] },
  piau: { n: "Piau", r: 1, m: 3, s: 0.7, p: [0.6, 3], f: 1.5, v: 5, i: ["milho", "minhoca"] },
  pacu: { n: "Pacu", r: 1, m: 2, s: 0.9, p: [2, 8], f: 2, v: 3.6, i: ["milho", "fruta"] },
  tucunare: { n: "Tucunaré", r: 2, m: 3, s: 1, p: [2, 7], f: 2.5, v: 7, i: ["peixinho", "artificial"], lv: 2 },
  dourado: { n: "Dourado", r: 2, m: 1, s: 1.15, p: [4, 14], f: 3, v: 6, i: ["peixinho", "artificial"], lv: 3 },
  pintado: { n: "Pintado", r: 2, m: 0, s: 1.4, p: [6, 25], f: 3.3, v: 5, i: ["peixinho", "minhoca"], lv: 4, h: "noite" },
  carpakoi: { n: "Carpa-koi dourada", r: 2, m: 4, s: 0.9, p: [2, 6], f: 2.2, v: 16, i: ["massa", "fruta"], lv: 3 },
  pirarucu: { n: "Pirarucu", r: 3, m: 4, s: 2.1, p: [40, 140], f: 4.6, v: 3.4, i: ["peixinho", "artificial"], lv: 6 },
  arco: { n: "Peixe arco-íris", r: 3, m: 2, s: 1, p: [3, 9], f: 3.6, v: 45, i: ["artificial", "fruta"], lv: 5 },
  lua: { n: "Peixe-lua do vale", r: 3, m: 3, s: 1.3, p: [8, 20], f: 4, v: 30, i: ["fruta", "artificial"], lv: 7, h: "noite" },
  mandi: { n: "Mandi", r: 0, m: 0, s: 0.5, p: [0.2, 1.5], f: 0.8, v: 6, i: ["massa", "minhoca"] },
  curimbata: { n: "Curimbatá", r: 0, m: 2, s: 0.75, p: [0.8, 4], f: 1.3, v: 4, i: ["massa", "milho"] },
  jundia: { n: "Jundiá", r: 1, m: 0, s: 0.8, p: [1, 5], f: 1.7, v: 5, i: ["minhoca", "peixinho"] },
  matrinxa: { n: "Matrinxã", r: 1, m: 1, s: 0.75, p: [1, 4], f: 2, v: 7, i: ["fruta", "milho"], g: "piau", t: "#ffb8a0" },
  jau: { n: "Jaú gigante", r: 3, m: 0, s: 2, p: [30, 90], f: 4.4, v: 4.4, i: ["peixinho", "minhoca"], lv: 5, g: "pintado", t: "#b8a060" },
  piranha: { n: "Piranha", r: 0, m: 2, s: 0.45, p: [0.3, 1.6], f: 1.2, v: 7, i: ["minhoca", "peixinho"] },
  acara: { n: "Acará-disco", r: 1, m: 2, s: 0.35, p: [0.15, 0.5], f: 1, v: 34, i: ["massa", "fruta"], g: "acara_disco" },
  tambaqui: { n: "Tambaqui", r: 1, m: 0, s: 1.1, p: [4, 18], f: 2.3, v: 3.6, i: ["fruta", "milho"] },
  aruana: { n: "Aruanã", r: 2, m: 3, s: 1.1, p: [1.5, 5], f: 2.6, v: 13, i: ["peixinho", "artificial"], lv: 3 },
  piranhaouro: { n: "Piranha de ouro", r: 3, m: 1, s: 0.7, p: [2, 6], f: 3.8, v: 58, i: ["artificial", "peixinho"], lv: 6, g: "piranha", t: "#ffd34a", br: 0.25 },
  fogo: { n: "Peixe-fogo da cachoeira", r: 3, m: 1, s: 0.9, p: [3, 8], f: 3.8, v: 52, i: ["fruta", "artificial"], lv: 6, g: "kinguio", t: "#ff5a2a", br: 0.3 },
  truta: { n: "Truta-arco-íris", r: 0, m: 0, s: 0.6, p: [0.4, 2.5], f: 1.3, v: 8, i: ["massa", "minhoca"], g: "robalo", t: "#ffc0b4" },
  kinguio: { n: "Kinguio selvagem", r: 1, m: 1, s: 0.45, p: [0.2, 1.2], f: 1, v: 22, i: ["massa", "fruta"] },
  salmao: { n: "Salmão", r: 1, m: 1, s: 1, p: [3, 12], f: 2.3, v: 6, i: ["peixinho", "artificial"], g: "anchova", t: "#ff9a80" },
  trutaouro: { n: "Truta-dourada", r: 2, m: 1, s: 0.7, p: [1, 4], f: 2.4, v: 20, i: ["artificial", "minhoca"], lv: 5, g: "robalo", t: "#ffd24a" },
  esturjao: { n: "Esturjão", r: 3, m: 0, s: 2.2, p: [40, 130], f: 4.6, v: 4.4, i: ["peixinho", "minhoca"], lv: 7, g: "cacao", t: "#a89a80" },
  trutagelo: { n: "Truta-de-gelo", r: 3, m: 4, s: 0.9, p: [3, 8], f: 3.6, v: 60, i: ["artificial", "fruta"], lv: 6, h: "noite", g: "robalo", t: "#7ad8ff", br: 0.35 },
  sardinha: { n: "Sardinha", r: 0, m: 2, s: 0.3, p: [0.05, 0.25], f: 0.5, v: 14, i: ["massa", "camarao"] },
  tainha: { n: "Tainha", r: 0, m: 0, s: 0.7, p: [0.8, 3], f: 1.2, v: 5, i: ["massa", "camarao"] },
  corvina: { n: "Corvina", r: 0, m: 1, s: 0.7, p: [0.5, 4], f: 1.4, v: 5, i: ["minhoca", "camarao"] },
  siri: { n: "Siri-azul", r: 0, m: 0, s: 0.32, p: [0.1, 0.5], f: 0.7, v: 16, i: ["peixinho", "camarao"] },
  linguado: { n: "Linguado", r: 1, m: 0, s: 0.7, p: [0.5, 5], f: 1.7, v: 8, i: ["camarao", "peixinho"] },
  xareu: { n: "Xaréu", r: 1, m: 2, s: 1, p: [2, 10], f: 2.3, v: 4, i: ["peixinho", "camarao"] },
  anchova: { n: "Anchova", r: 1, m: 2, s: 0.75, p: [1, 5], f: 1.9, v: 6, i: ["peixinho", "camarao"] },
  robalo: { n: "Robalo-flecha", r: 2, m: 0, s: 1.1, p: [2, 15], f: 2.7, v: 7.5, i: ["camarao", "artificial"], lv: 3 },
  garoupa: { n: "Garoupa", r: 2, m: 1, s: 1.2, p: [4, 25], f: 3, v: 5.4, i: ["peixinho", "camarao"], lv: 4 },
  mero: { n: "Mero gigante", r: 3, m: 0, s: 2.6, p: [80, 250], f: 5, v: 2.6, i: ["peixinho", "camarao"], lv: 7, g: "garoupa", t: "#a8a878" },
  palhaco: { n: "Peixe-palhaço", r: 0, m: 1, s: 0.28, p: [0.05, 0.2], f: 0.5, v: 60, i: ["massa", "camarao"], g: "peixe_palhaco" },
  pargo: { n: "Pargo", r: 0, m: 1, s: 0.7, p: [0.8, 5], f: 1.5, v: 6, i: ["camarao", "minhoca"] },
  lula: { n: "Lula", r: 1, m: 2, s: 0.7, p: [0.3, 2], f: 1.6, v: 13, i: ["camarao", "artificial"] },
  badejo: { n: "Badejo", r: 1, m: 0, s: 1.1, p: [2, 15], f: 2.4, v: 4.6, i: ["peixinho", "camarao"] },
  cirurgiao: { n: "Cirurgião-azul", r: 2, m: 2, s: 0.4, p: [0.3, 1], f: 1.8, v: 70, i: ["fruta", "camarao"], lv: 4, g: "acara_disco", t: "#3a7aff", br: 0.15 },
  polvo: { n: "Polvo", r: 2, m: 1, s: 0.9, p: [1, 8], f: 2.8, v: 11, i: ["camarao", "peixinho"], lv: 5 },
  leao: { n: "Peixe-leão", r: 2, m: 1, s: 0.5, p: [0.4, 1.3], f: 2, v: 62, i: ["peixinho", "artificial"], lv: 6, g: "kinguio", t: "#e0503a" },
  imperador: { n: "Peixe-imperador", r: 3, m: 4, s: 0.9, p: [3, 9], f: 3.7, v: 62, i: ["camarao", "artificial"], lv: 7, g: "acara_disco", t: "#ffc83a", br: 0.25 },
  cavala: { n: "Cavala", r: 0, m: 2, s: 0.9, p: [1, 6], f: 1.7, v: 5, i: ["camarao", "peixinho"] },
  bonito: { n: "Bonito", r: 0, m: 2, s: 0.9, p: [2, 8], f: 2, v: 4, i: ["camarao", "peixinho"] },
  olhete: { n: "Olhete", r: 1, m: 1, s: 1.2, p: [4, 20], f: 2.5, v: 3.6, i: ["peixinho", "camarao"] },
  cherne: { n: "Cherne", r: 1, m: 0, s: 1.4, p: [6, 40], f: 2.9, v: 3.4, i: ["peixinho", "minhoca"] },
  atum: { n: "Atum", r: 2, m: 2, s: 2, p: [25, 120], f: 3.7, v: 3, i: ["peixinho", "artificial"] },
  cacao: { n: "Cação", r: 2, m: 0, s: 1.9, p: [15, 70], f: 3.7, v: 3, i: ["peixinho", "camarao"] },
  espadarte: { n: "Espadarte", r: 3, m: 2, s: 3, p: [60, 240], f: 4.9, v: 2.9, i: ["peixinho", "artificial"], lv: 8 },
  marlim: { n: "Marlim-azul", r: 3, m: 2, s: 3.2, p: [80, 350], f: 5.2, v: 2.9, i: ["artificial", "peixinho"], lv: 9 },
  mola: { n: "Peixe-lua do oceano", r: 3, m: 4, s: 3, p: [200, 900], f: 5, v: 1.2, i: ["camarao", "artificial"], lv: 10, g: "peixe_lua" }
};
for (const k of ["lambari", "tilapia", "traira", "piau", "pacu", "tucunare", "dourado", "pintado", "pirarucu", "mandi", "curimbata", "jundia", "piranha", "tambaqui", "aruana", "kinguio", "sardinha", "tainha", "corvina", "siri", "linguado", "xareu", "anchova", "robalo", "garoupa", "pargo", "lula", "badejo", "polvo", "cavala", "bonito", "olhete", "cherne", "atum", "cacao", "espadarte", "marlim"]) PX[k].g = k;
PX.carpakoi.g = "carpa_koi";
PX.carpa.g = "carpa_koi";
PX.carpa.t = "#a89468";
PX.arco.g = "acara_disco";
PX.arco.t = "#ff9aff";
PX.arco.br = 0.3;
PX.lua.g = "peixe_lua";
PX.lua.t = "#cfe0ff";
PX.lua.br = 0.3;
var daqui = (K) => LUG[K.lg] ? LUG[K.lg].px : LUG.lagoa.px;
var TR = { mato: { n: "Um tufo de mato", e: "🌿" }, galho: { n: "Um galho", e: "🪵" }, bota: { n: "Bota velha", e: "🥾" }, lata: { n: "Lata", e: "🥫" }, bau: { n: "Baú afundado", e: "🧰" }, garrafa: { n: "Mensagem na garrafa", e: "🍾" } };
var IS = { massa: { n: "Massinha", e: "🟡", c: 1, d: "Lambari, tilápia e carpa" }, minhoca: { n: "Minhoca", e: "🪱", c: 2, d: "Traíra, piau e pintado" }, milho: { n: "Milho", e: "🌽", c: 2, d: "Pacu, piau e carpa" }, fruta: { n: "Fruta madura", e: "🍓", c: 4, d: "Pacu e peixes exóticos" }, peixinho: { n: "Peixinho", e: "🐟", c: 6, d: "Tucunaré, dourado e pintado" }, camarao: { n: "Camarão", e: "🦐", c: 5, d: "Quase todo peixe do mar" }, artificial: { n: "Isca artificial", e: "🪝", c: 9, d: "Os mais raros e lendários" } };
var VA = [{ n: "Vara de bambu", c: 0, f: 1, l: 1 }, { n: "Vara de fibra", c: 120, f: 1.6, l: 1.25 }, { n: "Vara de carbono", c: 450, f: 2.4, l: 1.55 }, { n: "Vara de campeão", c: 1500, f: 3.6, l: 1.9 }, { n: "Vara oceânica", c: 4200, f: 4.8, l: 2.1 }, { n: "Vara de titânio", c: 11e3, f: 6.2, l: 2.3 }];
var LI = [{ n: "Linha comum", c: 0, f: 1, p: 0.35 }, { n: "Linha trançada", c: 70, f: 1.2, p: 0.5 }, { n: "Linha invisível", c: 260, f: 1.4, p: 0.55, raro: 0.25, d: "O peixe não vê: aparecem mais raros." }, { n: "Linha de aço", c: 900, f: 1.75, p: 0.85, d: "Quase não prende em pedra." }];
var ML = [{ n: "Molinete simples", c: 0, v: 1 }, { n: "Molinete de alumínio", c: 110, v: 1.2 }, { n: "Carretilha", c: 420, v: 1.45 }, { n: "Carretilha elétrica", c: 1900, v: 1.9 }];
var forcaV = (K) => VA[K.vara].f * LI[K.li || 0].f;
var BA = [{ n: "Beira da lagoa", c: 0, e: "🏞️" }, { n: "Canoa", c: 150, e: "🛶", b: 0.15 }, { n: "Bote a motor", c: 600, e: "🚤", b: 0.35 }, { n: "Barco de pesca", c: 2200, e: "⛵", b: 0.6 }];
var CX = [{ n: "Balde", c: 0, k: 15 }, { n: "Caixa térmica", c: 90, k: 60 }, { n: "Viveiro", c: 420, k: 250 }, { n: "Câmara fria", c: 1600, k: 1200 }];
var FEIRA = ["Peixe de rio", "Peixe nobre", "Peixe raro"];
var novo = () => ({ v: 1, xp: 0, vara: 0, barco: 0, cx: 0, is: { massa: 12, minhoca: 5 }, sel: "massa", px: [], alb: {}, cam: 0, aj: 0, tot: 0 });
var lv = (K) => {
  let l = 1;
  while (l < 20 && K.xp >= 30 * l * l) l++;
  return l;
};
var carga = (K) => K.px.reduce((a, q) => a + q[1], 0);
var vale = (K, q, feira) => Math.max(1, Math.round(PX[q[0]].v * 2.2 * q[1] * (feira ? 1.3 : 1) * [1, 1.1, 1.3, 1.6][PX[q[0]].r]));
var TITULO = (l) => l < 3 ? "Aprendiz" : l < 6 ? "Pescador" : l < 9 ? "Pescador experiente" : l < 13 ? "Mestre da lagoa" : "Lenda da pesca";
function sorteia(K, noite, rnd = Math.random, fd = 0) {
  const l = lv(K), o = [];
  for (const k of daqui(K)) {
    const p = PX[k];
    if (p.lv && l < p.lv) continue;
    let w = [10, 5, 1.6, 0.35][p.r] * (p.i.includes(K.sel) ? 1 : 0.12) * (p.h === "noite" && !noite ? 0.08 : 1);
    if (p.r) w *= (1 + (BA[K.barco].b || 0) * p.r * 1.3 + l * 0.05 * p.r) * (1 + fd * 0.8 * p.r) * (1 + (LI[K.li || 0].raro || 0));
    o.push([k, w]);
  }
  let s = rnd() * o.reduce((a, q) => a + q[1], 0);
  for (const [k, w] of o) if ((s -= w) <= 0) return k;
  return o[0][0];
}
function chance(K, noite, sel = K.sel, min = 2) {
  const l = lv(K);
  let a = 0, s = 0;
  for (const k of daqui(K)) {
    const p = PX[k];
    if (p.lv && l < p.lv) continue;
    let w = [10, 5, 1.6, 0.35][p.r] * (p.i.includes(sel) ? 1 : 0.12) * (p.h === "noite" && !noite ? 0.08 : 1);
    if (p.r) w *= (1 + (BA[K.barco].b || 0) * p.r * 1.3 + l * 0.05 * p.r) * (1 + (LI[K.li || 0].raro || 0));
    s += w;
    if (p.r >= min) a += w;
  }
  return a / s;
}
function dicasPesca(K, noite) {
  const l = lv(K), D = [], kg = (v) => String(v).replace(".", ","), por = (v) => (v * 100 < 1 ? "menos de 1" : Math.round(v * 100)) + "%", nm = (k) => PX[k].n, AQ = daqui(K), LQ = LUG[K.lg] || LUG.lagoa, d = (g, t) => D.push({ g, t }), is = Object.keys(IS).sort((a, b) => chance(K, noite, b) - chance(K, noite, a));
  if (l < 2) d("raro", "Os peixes raros começam no nível 2 de pescador. Pesque e solte alguns para subir mais rápido.");
  else d("raro", `A melhor isca para raros agora é ${IS[is[0]].e} ${IS[is[0]].n}: ${por(chance(K, noite, is[0]))} de chance.${is[0] === K.sel ? " Você já está com ela!" : ` Com ${IS[K.sel].n} é ${por(chance(K, noite))}.`}`);
  d("raro", K.barco ? "Leve o barco para o fundo: longe da margem vêm os peixes mais raros e pesados." : "Jogue a linha bem longe. No fundo estão os peixes mais raros e pesados.");
  {
    const o = Object.keys(LUG).filter((k) => podeIr(K, k, l) && k !== K.lg && LUG[k].px.some((p) => !K.alb[p] && PX[p].r > 1 && !(PX[p].lv > l)))[0];
    if (o) d("raro", `Em ${LUG[o].e} ${LUG[o].n} tem peixe raro que você ainda não pescou. Toque em 🗺️ para ir.`);
  }
  const px = AQ.filter((k) => PX[k].lv > l).sort((a, b) => PX[a].lv - PX[b].lv)[0];
  if (px) d("raro", `No nível ${PX[px].lv} aparece ${nm(px)}${PX[px].r === 3 ? ", um lendário" : ""}. Ele gosta de ${PX[px].i.map((i) => IS[i].n.toLowerCase()).join(" ou ")}.`);
  if (BA[K.barco + 1]) d("raro", `Com ${BA[K.barco + 1].n} (💰${BA[K.barco + 1].c}, a partir do nível ${BA[K.barco + 1].lv || 1}) os peixes raros aparecem mais.`);
  {
    const N2 = AQ.filter((k) => PX[k].h === "noite");
    if (N2.length) {
      const t = N2.map(nm).join(" e ");
      d("raro", noite ? `É noite: hora boa para ${t}.` : `${t}: só à noite, das 19h às 6h.`);
    }
  }
  const pes = AQ.filter((k) => !(PX[k].lv > l)).sort((a, b) => PX[b].p[1] - PX[a].p[1])[0];
  d("peso", `O mais pesado que você já pode pescar aqui é ${nm(pes)}, de até ${kg(PX[pes].p[1])} kg. Use ${PX[pes].i.map((i) => IS[i].n.toLowerCase()).join(" ou ")}.`);
  d("peso", "O tamanho varia: solte os pequenos, ganhe experiência e tente de novo até vir um grande.");
  if (CX[K.cx + 1] && CX[K.cx].k < PX[pes].p[1] * 1.5) d("peso", `Peixe grande não cabe em ${CX[K.cx].n.toLowerCase()} de ${CX[K.cx].k} kg. ${CX[K.cx + 1].n} guarda ${CX[K.cx + 1].k} kg.`);
  if (VA[K.vara + 1]) d("linha", `${VA[K.vara + 1].n} (💰${VA[K.vara + 1].c}) segura peixes mais fortes sem arrebentar.`);
  {
    const q = LI[(K.li || 0) + 1], m = ML[(K.ml || 0) + 1];
    if (q) d("linha", `${q.n} (💰${q.c}) aguenta ${Math.round((q.f - 1) * 100)}% mais força que a comum.`);
    if (m) d("linha", `${m.n} (💰${m.c}) traz o peixe mais rápido.`);
    if (!K.tes) d("linha", "Leve uma ✂️ tesoura: às vezes a linha prende numa pedra.");
  }
  d("linha", "Peixe forte cansa: puxe aos poucos, solte no vermelho e arraste a vara para o lado contrário dele.");
  d("linha", "Não solte por muito tempo: com a linha frouxa ele escapa.");
  return D;
}
var peso = (k, rnd = Math.random, fd = 0) => {
  const [a, b] = PX[k].p;
  return +(a + (b - a) * Math.pow(rnd(), 1.9 - fd * 0.8)).toFixed(2);
};
function dia(K) {
  let g = 0, n = 2 + Math.floor(lv(K) / 2) + K.barco;
  const s = K.sel, lg = K.lg;
  K.lg = "lagoa";
  K.sel = "minhoca";
  for (let i = 0; i < n; i++) {
    const k = sorteia(K, false);
    g += vale(K, [k, peso(k)], K.cam);
    if (!K.alb[k] && PX[k].r < 2) K.alb[k] = [1, PX[k].p[0]];
  }
  K.sel = s;
  K.lg = lg;
  K.xp += n;
  return { n, g: Math.round(g - 8) };
}
async function abre(H) {
  const K = H.st;
  if (H.lk && LUG[H.lk] && K.barco >= (H.lk === "coral" ? 0 : LUG[H.lk].ba)) K.lg = H.lk;
  else if (!LUG[K.lg] || !podeIr(K, K.lg, lv(K))) K.lg = "lagoa";
  const LK = K.lg, LU = LUG[LK];
  const U = ui({ t: `${LU.e} ${H.lk && H.lugar ? H.lugar : LU.n}`, close: () => fecha() });
  U.msg(`${LU.e} Chegando: ${LU.n}…`);
  await Promise.all([...KITSL(LK).map((f) => kload(f).catch((e) => console.warn("kit", f, e))), ...LU.px.map((k) => carregaPeixe(PX[k], k))]);
  U.msg("");
  const NO = H.noite, opt = { sky: LU.sky[1], fog: 400, noPan: true, fov: 58, shMs: 400, down: (e) => dn(e), up: (e) => upp(e), drag: (dx, dy) => dr(dx, dy) }, P = palco(U.view, opt), S = P.scene, rnd = Math.random;
  P.cam.near = 0.1;
  let ripI = 0, tNow = 0;
  const ripple = (x, z) => {
    wu.r.value[ripI = (ripI + 1) % 6].set(x, z, tNow);
  };
  const L3 = monta(LK, P, { noite: NO, carro: H.carro && H.carro(), onda: ripple, splash: (f) => H.sfx(f ? "pour" : "plop") }), wu = L3.wu, fdo = (x, z) => Math.max(0, -L3.alt(x, z)), fundura = (x, z) => Math.max(0, Math.min(1, (fdo(x, z) - 1.2) / (LU.pr * 0.8)));
  let MV = "pesca", BQ = K.barco ? BARCO[K.barco] : null, fx = 0, fz = -0.6, EY = 2.75;
  const bt3 = { x: 0, z: 0, a: 0, v: 0, no: false, o: null };
  function poeBarco(x, z, a) {
    if (bt3.o) S.remove(bt3.o);
    BQ = BARCO[K.barco];
    const g = new THREE2.Group();
    g.add(kmesh2(BQ.k));
    g.rotation.order = "YXZ";
    S.add(g);
    Object.assign(bt3, { o: g, x, z, a, v: 0 });
  }
  const noBarco = () => {
    fx = bt3.x - Math.sin(bt3.a) * BQ.of;
    fz = bt3.z + Math.cos(bt3.a) * BQ.of;
    EY = BQ.dk + BQ.y + (BQ.ol || 2);
  };
  if (K.barco) {
    poeBarco(0, LU.longe ? 0 : 7, 0);
    bt3.no = true;
    noBarco();
  }
  const bal = (t) => LU.mar ? (Math.sin(t * 0.9) * 0.11 + Math.sin(t * 1.7) * 0.05) * (LU.longe ? 1.7 : 1) : Math.sin(t * 1.1) * 0.045;
  P.on((dt, t) => {
    L3.step(dt, t);
    if (bt3.o) {
      bt3.o.position.set(bt3.x, BQ.y + bal(t), bt3.z);
      bt3.o.rotation.set(Math.sin(t * 0.9) * (LU.mar ? 0.035 : 0.012) - bt3.v * 0.012, -bt3.a, Math.sin(t * 0.8) * (LU.mar ? 0.04 : 0.018));
    }
  });
  const PV = new Povo(S, 10), EU = { x: 0, z: 0, y: 0, ry: 0, col: H.cor || "#2f7fc8", sc: 0.95, hide: true, look: Object.assign(GE2.look("Homem casual", { cam: H.cor || "#2f7fc8" }), { cab: "lateral", bar: "", ex: [] }, H.p && H.p.pers || {}) }, GT = [EU];
  if (!LU.longe) GT.push({ x: 1.35, z: -35.55, y: L3.chao(1.4, -35.6) + 0.08, ry: Math.atan2(-2.6, 2.4), look: Object.assign(GE2.look("Homem magro", { cam: "#4ab8c8" }), { cal: "#8a7a5a", cab: "curto", cabC: "#17110e", pele: "#5c3826", cha: "palha", bar: "", ex: [] }), sc: 0.95, sit: 1 });
  P.on((dt, t) => PV.draw(GT, t));
  const RD = H.net ? rede({ net: H.net, LK, S, L3, GT, U, sfx: H.sfx, PX, corpo, BARCO, eu: () => {
    const nb = bt3.no, an = MV === "anda", p = H.p && H.p.pers || {}, cr = H.carro && H.carro();
    return { x: an ? EU.x : MV === "nav" ? bt3.x : fx, z: an ? EU.z : MV === "nav" ? bt3.z : fz, a: an ? Math.atan2(-Math.sin(EU.ry), Math.cos(EU.ry)) : MV === "nav" ? bt3.a : AB0(), m: an ? "a" : MV === "nav" ? "n" : nb ? "b" : "p", b: K.barco, s: MV !== "pesca" ? "" : ST === "espera" ? "e" : ST === "morde" ? "m" : ST === "briga" ? "g" : "", bx: B && B.x, bz: B && B.z, v: MV === "nav" ? bt3.v : 0, c: cr ? [cr.t, cr.c] : 0, L: { corpo: p.corpo, pele: p.pele, cab: p.cab, cabC: p.cabC, cam: p.cam || H.cor, cal: p.cal, sap: p.sap, cha: p.cha, bar: p.bar, sai: p.sai, cor2: p.cor2 } };
  } }) : null;
  const AB0 = () => ["espera", "morde", "briga"].includes(ST) && B ? Math.atan2(-(B.x - fx), B.z - fz) : cy;
  if (RD) P.on((dt, t) => {
    try {
      RD.passo(dt, t);
    } catch (e) {
      console.warn("amigos na pesca", e);
    }
  });
  let fgOn = 1;
  const fogoOn = () => RD ? RD.aceso : fgOn, fogoV = (v) => {
    if (RD) RD.fogo(v);
    else {
      fgOn = v;
      L3.acende(v);
    }
  };
  const AV = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE2.Group(), mt = new THREE2.MeshLambertMaterial({ color: i < 6 || LU.gaiv ? "#ffffff" : "#3a4a5a", side: THREE2.DoubleSide }), w = new THREE2.BufferGeometry();
    w.setAttribute("position", new THREE2.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.45, 1.7, 0, -0.25, 0, 0, 0.5, 1.7, 0, -0.25, 1, 0, 0.25], 3));
    w.computeVertexNormals();
    const a = new THREE2.Mesh(w, mt), b = new THREE2.Mesh(w, mt);
    b.scale.x = -1;
    const bo = new THREE2.Mesh(new THREE2.ConeGeometry(0.2, 1.6, 6).rotateX(Math.PI / 2), mt);
    g.add(a, b, bo);
    S.add(g);
    AV.push({ g, a, b, p: i * 0.7, r: 34 + i % 3 * 12, h: 13 + i % 4 * 3 + i * 0.5, s: 0.16 + i % 3 * 0.03 });
  }
  const LB = [];
  for (let i = 0; i < (LU.mar || LU.neve ? 0 : 4); i++) {
    const m = new THREE2.Mesh(new THREE2.BoxGeometry(0.22, 0.03, 0.03), new THREE2.MeshBasicMaterial({ color: ["#4ad0ff", "#ff7a4a", "#7aff8a", "#ffe04a"][i] }));
    S.add(m);
    LB.push({ m, p: i * 3 });
  }
  const duck = LK === "lagoa" && KIT.an_pato ? kmesh2("an_pato") : null;
  if (duck) {
    duck.scale.setScalar(0.8);
    S.add(duck);
  }
  const vara = new THREE2.Group(), vm = kmesh2("px_vara");
  vm.castShadow = false;
  vm.scale.set(0.42, 1, 0.42);
  vara.add(vm);
  S.add(vara);
  const boia = kmesh2("px_boia");
  boia.scale.setScalar(0.8);
  S.add(boia);
  const LN = 20, lg = new THREE2.BufferGeometry();
  lg.setAttribute("position", new THREE2.BufferAttribute(new Float32Array(LN * 3), 3));
  const linha = new THREE2.Line(lg, new THREE2.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }));
  linha.frustumCulled = false;
  linha.renderOrder = 4;
  S.add(linha);
  const isca = new THREE2.Mesh(new THREE2.IcosahedronGeometry(0.12, 0), new THREE2.MeshLambertMaterial({ color: "#ffd34a" }));
  S.add(isca);
  const FS = [];
  const lugarP = (f) => {
    for (let i = 0; i < 24; i++) {
      const a = rnd() * 6.28, d = 9 + rnd() * 30, x = fx + Math.cos(a) * d, z = fz + Math.sin(a) * d;
      if (fdo(x, z) > 0.7) {
        f.x = x;
        f.z = z;
        return f;
      }
    }
    f.x = fx - Math.sin(yaw) * 14;
    f.z = fz + Math.cos(yaw) * 14;
    return f;
  };
  function peixe(k, o = {}) {
    const p = PX[k], g = new THREE2.Group(), m = new THREE2.Group(), c = corpo(p, k);
    c.scale.setScalar(Math.max(0.55, Math.min(3.4, p.s * 1.25)));
    m.add(c);
    g.add(m);
    S.add(g);
    const f = Object.assign(lugarP({ k, g, m, y: -0.75 - rnd() * 0.5, h: rnd() * 6.28, v: 1, t: 0, md: "nada", w: peso(k) }), o);
    FS.push(f);
    return f;
  }
  const V3 = (x, y, z) => new THREE2.Vector3(x, y, z);
  let yaw = 0, pit = 0;
  let ST = "pronto", aim = 0, pw = 0, pwd = 1, B = V3(0, 0, 0), TG = null, bt = 0, hook = null, ten = 0, dist = 0, rod = 0, rx = 0, reel = false, wait = 0, combo = 0, foto = null, lin = 1, tut = K.tot || Object.keys(K.alb).length ? 9 : 0, hold = false, fly = 0, side = 0, sideT = 0, B0 = V3(0, 0, 0);
  if (LU.a0) {
    yaw = LU.a0;
    if (bt3.no) {
      bt3.a = LU.a0;
      noBarco();
    }
  }
  for (let i = 0; i < 12; i++) peixe(sorteia(K, NO));
  const AB = () => Math.atan2(-(B.x - fx), B.z - fz), DB = () => Math.hypot(B.x - fx, B.z - fz), gira = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  function hud() {
    const l = lv(K), a = 30 * (l - 1) * (l - 1), b = 30 * l * l;
    U.sub(`Nível ${l} · ${TITULO(l)}<i class="nb" style="height:6px;margin-top:3px;display:block"><i style="width:${Math.max(3, (K.xp - a) / (b - a) * 100)}%;background:#3d9a4a"></i></i>`);
  }
  function barra() {
    const c = carga(K), m = CX[K.cx].k;
    U.side.innerHTML = '<button data-x="alb" aria-label="Álbum de peixes">📖</button><button data-x="loja" aria-label="Loja do pescador">🛒</button><button data-x="caixa" aria-label="Caixa de peixes">🧊</button><button data-x="lug" aria-label="Lugares de pesca">🗺️</button><button data-x="foto" aria-label="Tirar foto">📸</button><button data-x="dicas" aria-label="Dicas de pesca">💡</button>';
    movB();
    U.bar.className = "pal-bar";
    U.bar.innerHTML = Object.keys(IS).map((k) => `<button data-i="${k}" class="${K.sel === k ? "on" : ""}">${IS[k].e}<b class="q">${K.is[k] || 0}</b><small>${IS[k].n.split(" ")[0]}</small></button>`).join("");
    hud();
  }
  const gw = document.createElement("div");
  gw.className = "pes";
  U.el.classList.add("pesc");
  if (!document.getElementById("pescCss")) {
    const c = document.createElement("style");
    c.id = "pescCss";
    c.textContent = `.pesc .pal-msg{background:none;padding:4px 10px;font-weight:900;font-size:17px;color:#fff;text-shadow:0 0 3px #1c0f05,0 0 3px #1c0f05,0 0 6px #1c0f05,0 1px 10px #1c0f05}.pesc:has(.pal-side:not([hidden])) .pal-msg{max-width:calc(100vw - 140px)}
.pesc .pal-pan.solto{top:50%;bottom:auto;transform:translate(-50%,-36%);background:none;border:0;box-shadow:none;max-height:none;overflow:visible;color:#fff;font-weight:800;text-align:center;text-shadow:0 0 3px #1c0f05,0 0 3px #1c0f05,0 0 6px #1c0f05,0 1px 10px #1c0f05}.pesc .solto h3{margin:0 0 2px;font-size:28px;color:#fff}.pesc .solto small,.pesc .solto p{color:#fff}.pesc .solto .r2 h3{color:#e9c8ff}.pesc .solto .r3 h3{color:#ffd76a}.pesc .solto .pw{background:none;padding:0;color:#ffd0c0}.pesc .solto .pb{flex-wrap:nowrap}.pesc .solto .pb button{flex:1 1 0;min-width:0;min-height:52px;padding:4px 5px;text-shadow:none;font-size:14.5px;line-height:1.15}.pesc .solto .dp{font-size:14.5px;margin:10px auto 0;max-width:340px}.pesc .solto .pal-px{float:none;position:absolute;right:4px;top:-46px;text-shadow:none}.pesc .solto.trava button{pointer-events:none}
#pbarcos{border-top:2px solid #3b241233;border-bottom:2px solid #3b241233;padding:8px 0;margin:8px 0}.pes .pbar{position:absolute;left:calc(10px + env(safe-area-inset-left));bottom:calc(104px + env(safe-area-inset-bottom));max-width:calc(100vw - 150px);min-height:52px;pointer-events:auto;text-align:left;background:#fff6df;color:#3b2412;border:3px solid #3b2412;border-radius:15px;padding:6px 12px;font:900 15px/1.25 Nunito,system-ui,sans-serif;box-shadow:0 3px 0 #0003}.pes .pbar[hidden],.pes .pmv[hidden],.pes .pps[hidden],.pes .pcam[hidden]{display:none}.pes .pbar{bottom:calc(166px + env(safe-area-inset-bottom))!important}.pes .pmv{position:absolute;left:calc(10px + env(safe-area-inset-left));bottom:calc(104px + env(safe-area-inset-bottom));min-height:52px;pointer-events:auto;background:#6ec8ff;color:#12283a;border:3px solid #3b2412;border-radius:15px;padding:6px 14px;font:900 16px Nunito,system-ui,sans-serif;box-shadow:0 3px 0 #0003}.pes .pps{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:9px;align-items:flex-end}.pes .pps button{pointer-events:auto;min-height:54px;border:3px solid #3b2412;border-radius:17px;background:#fff6df;color:#3b2412;font:900 16px Nunito,system-ui,sans-serif;padding:6px 15px;box-shadow:0 3px 0 #0003}.pes .pps .g{background:#ffd34a;min-height:66px;font-size:18px}.pes .pps .b{background:#6ec8ff}.pesc .joy{bottom:calc(34px + env(safe-area-inset-bottom))}.pes .pcam{position:absolute;inset:0;z-index:5}.pes .pcam i{position:absolute;left:5%;right:5%;top:calc(70px + env(safe-area-inset-top));bottom:calc(150px + env(safe-area-inset-bottom));border:3px solid #ffffffd0;border-radius:14px;box-shadow:0 0 0 2000px #0005}.pes .pcam button{pointer-events:auto;position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px;height:46px;border:0;border-radius:23px;padding:0 17px;background:#0b1c2cd0;color:#fff;font:800 15px Nunito,system-ui}.pes .pcam .clk{top:auto;left:50%;transform:translateX(-50%);bottom:calc(40px + env(safe-area-inset-bottom));width:78px;height:78px;border-radius:50%;background:#fff;border:6px solid #ffd34a;padding:0}.pesc.fotografa>*:not(.pal-v):not(.pes):not(.pal-msg){display:none!important}.pesc.fotografa .pes>*:not(.pcam){display:none!important}.pesc .pal-bar button{flex:1 0 58px}.pesc .fq{font-size:14px;margin:0}.lgc{display:flex;gap:10px;align-items:center;border:3px solid #3b2412;border-radius:16px;background:#ffeccb;padding:9px 11px;margin:0 0 8px}.lgc.aq{background:#cfeab4}.lgc.lk{background:#ddd2bb}.lgc>span{font-size:34px}.lgc div{flex:1;min-width:0}.lgc b,.lgc small{display:block}.lgc small{font-weight:700;font-size:13px;line-height:1.25}.lgc button{min-width:64px;min-height:46px;border:3px solid #3b2412;border-radius:13px;background:#ffd34a;color:#3b2412;font:900 15px Nunito,system-ui}.pes .pbar b,.pes .pbar small{display:block}.pes .pbar small{font-size:12.5px;font-weight:800;color:#5e4026}.pes .pbar.ok{background:#8fd46a}.pes .pbar.ok small{color:#1d3512}
.dpl{margin:4px 0 12px;padding:0;list-style:none}.dpl li{margin:0 0 7px;padding-left:20px;position:relative}.dpl li:before{content:'•';position:absolute;left:6px;font-weight:900}`;
    document.head.append(c);
  }
  gw.innerHTML = '<button class="pmv" data-m="mov" hidden></button><div class="pps" hidden></div><div class="pcam" hidden><i></i><button data-m="fcam">✕ Voltar</button><button data-m="clic" class="clk" aria-label="Tirar foto"></button></div><button class="pbar" hidden></button><div class="pf" hidden><i></i></div><div class="pt" hidden><small>tensão da linha</small><div><b></b><i></i></div></div><button class="pg"></button>';
  U.el.append(gw);
  const PF = gw.querySelector(".pf"), PT = gw.querySelector(".pt"), BG = gw.querySelector(".pg"), PB = gw.querySelector(".pbar"), PM = gw.querySelector(".pmv"), PP = gw.querySelector(".pps"), PC = gw.querySelector(".pcam");
  gw.addEventListener("click", (e) => {
    const t = e.target.closest("[data-m]");
    if (t) acao(t.dataset.m);
  });
  PB.onclick = () => {
    H.sfx("click");
    loja();
    const e = U.pan.querySelector("#pbarcos");
    if (e) U.pan.scrollTop = e.offsetTop - 8;
  };
  const nvB = (n) => `nível ${n.lv || 1}`, falta = (n) => Math.max(0, Math.ceil(n.c - H.money()));
  let pbT = "";
  function barcoB() {
    const n = BA[K.barco + 1];
    PB.hidden = !n || ST !== "pronto" || !U.pan.hidden;
    if (!n) return;
    const v = falta(n), h = `<b>${n.e} ${n.n} · 💰${n.c}</b><small>${v ? `A partir do ${nvB(n)}. Faltam 💰${v}` : `A partir do ${nvB(n)}. Já dá para comprar!`}</small>`;
    if (h !== pbT) PB.innerHTML = pbT = h;
    PB.classList.toggle("ok", !v);
  }
  function est(s) {
    ST = s;
    BG.hidden = !["pronto", "forca", "espera", "morde", "briga"].includes(s);
    BG.className = "pg " + s;
    BG.innerHTML = { pronto: "🎣<small>segure e solte</small>", forca: "🎣<small>solte!</small>", espera: "↩️<small>recolher</small>", morde: "❗<small>FISGAR</small>", briga: "🎣<small>segure p/ puxar</small>" }[s] || "";
    PF.hidden = s !== "forca";
    PT.hidden = s !== "briga";
    U.bar.hidden = s !== "pronto";
    U.side.hidden = s !== "pronto";
    movB();
  }
  let trv = 0, nd = 0;
  const pn0 = U.panel;
  U.panel = (h) => {
    U.pan.classList.remove("solto", "trava");
    pn0(h);
  };
  const meio = (h) => {
    U.panel(h);
    U.pan.classList.add("solto", "trava");
    clearTimeout(trv);
    trv = setTimeout(() => U.pan.classList.remove("trava"), 650);
  };
  const dica = (g) => {
    const L = dicasPesca(K, NO).filter((q) => !g || q.g === g);
    return L.length ? "💡 " + L[nd++ % L.length].t : "";
  };
  const down = () => {
    if (ST === "pronto") {
      if (!(K.is[K.sel] > 0)) {
        U.msg(`Acabou a isca: ${IS[K.sel].n}. Compre mais em 🛒 ou escolha outra.`, 3e3);
        H.sfx("bad");
        return;
      }
      pw = 0;
      pwd = 1;
      est("forca");
    } else if (ST === "espera") recolhe();
    else if (ST === "morde") fisga();
    else if (ST === "briga") reel = true;
  }, solta = () => {
    if (ST === "forca") lanca();
    reel = false;
  };
  BG.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    hold = true;
    down();
  });
  addEventListener("pointerup", gu);
  addEventListener("pointercancel", gu);
  function gu() {
    if (hold) {
      hold = false;
      solta();
    }
  }
  function dn() {
    if (ST === "morde") fisga();
  }
  function upp() {
    rx *= 0.3;
  }
  function dr(dx, dy) {
    if (ST === "briga") {
      rx = Math.max(-1, Math.min(1, rx + dx * 0.012));
      return;
    }
    if (MV !== "pesca" && ST === "passeio") {
      orb -= dx * 6e-3;
      orp = Math.max(-0.12, Math.min(0.75, orp + dy * 4e-3));
      orT = 2.5;
      return;
    }
    yaw -= dx * 45e-4;
    pit = Math.max(-0.5, Math.min(0.35, pit - dy * 3e-3));
  }
  const kd = (e) => {
    if (e.repeat || !U.pan.hidden) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.type === "keydown" ? down() : solta();
    }
    if (ST === "briga") {
      if (e.key === "ArrowLeft") rx = e.type === "keydown" ? -1 : 0;
      if (e.key === "ArrowRight") rx = e.type === "keydown" ? 1 : 0;
    }
  };
  addEventListener("keydown", kd);
  addEventListener("keyup", kd);
  function lanca() {
    const d0 = 6 + pw * 24 * VA[K.vara].l;
    aim = yaw;
    B0 = ponta();
    let d = 0;
    for (let q = 2; q <= d0 + 0.01; q += 0.5) if (fdo(fx - Math.sin(aim) * q, fz + Math.cos(aim) * q) > 0.3 && !L3.pier(fx - Math.sin(aim) * q, fz + Math.cos(aim) * q)) d = q;
    if (d < 3) {
      est("pronto");
      barra();
      U.msg("Aí não tem água. Arraste e mire para a água.", 2600);
      H.sfx("bad");
      return;
    }
    B = V3(fx - Math.sin(aim) * d, 0, fz + Math.cos(aim) * d);
    K.is[K.sel]--;
    fly = 0;
    est("voa");
    H.sfx("draw");
    if (tut === 0) tut = 1;
  }
  let nlc = 0;
  function cai() {
    ripple(B.x, B.z);
    H.sfx("plop");
    est("espera");
    wait = 0;
    TG = null;
    hook = null;
    U.msg(tut < 2 ? "Agora é calma… olhe os peixes chegando na isca." : nlc++ % 2 ? "" : dica(), tut < 2 ? 3500 : 6e3);
  }
  function recolhe() {
    est("pronto");
    solto();
    barra();
  }
  function solto() {
    for (const f of FS) if (f.md !== "nada") {
      f.md = "foge";
      f.t = 2;
    }
    TG = null;
    hook = null;
  }
  function chama() {
    const FD = fundura(B.x, B.z), k = sorteia(K, NO, rnd, FD);
    let f = FS.filter((q) => q.md === "nada" && q.k === k)[0];
    if (!f) {
      f = FS.filter((q) => q.md === "nada")[0];
      if (f) {
        S.remove(f.g);
        FS.splice(FS.indexOf(f), 1);
      }
      f = peixe(k);
      const a = rnd() * 6.28;
      f.x = B.x + Math.cos(a) * 14;
      f.z = B.z + Math.sin(a) * 14;
    }
    f.w = peso(k, rnd, FD);
    f.md = "ronda";
    f.t = 1.5 + rnd() * 3;
    f.bic = 1 + (rnd() * 3 | 0);
    f.ang = Math.atan2(f.z - B.z, f.x - B.x);
    TG = f;
  }
  function fisga() {
    const f = TG;
    if (!f || f.md !== "morde") return;
    hook = f;
    f.md = "preso";
    est("briga");
    ten = 0.3;
    lin = 1;
    dist = DB();
    f.stam = 1;
    f.max = dist;
    H.sfx("good");
    H.vib([30, 40, 30]);
    ripple(B.x, B.z);
    side = rnd() < 0.5 ? -1 : 1;
    sideT = 2;
    U.msg(tut < 3 ? "Fisgou! <b>Segure</b> para puxar e <b>solte</b> quando a tensão subir. Arraste a vara para o lado contrário do peixe." : `Fisgou! ${PX[f.k].f * (0.75 + f.w / PX[f.k].p[1] * 0.5) / forcaV(K) > 2.3 ? "É forte demais para o seu equipamento: canse ele aos poucos." : PX[f.k].r > 1 ? "É dos grandes!" : ""}`, 5e3);
  }
  function perde(t) {
    H.sfx("bad");
    H.vib(60);
    U.msg(t + (t[0] === "💨" ? "" : LI[(K.li || 0) + 1] && (K.li || 0) <= K.vara ? ` ${LI[(K.li || 0) + 1].n} aguenta mais.` : VA[K.vara + 1] ? ` ${VA[K.vara + 1].n} aguenta mais.` : ""), 3800);
    combo = 0;
    solto();
    est("pronto");
    barra();
  }
  function pegou() {
    const f = hook, p = PX[f.k];
    if (RD) RD.pescou(f.k, f.w);
    hook = null;
    est("foto");
    H.sfx("title");
    H.vib([20, 40, 20, 40, 60]);
    combo++;
    tut = 9;
    const xp = Math.round([4, 9, 24, 90][p.r] * (1 + combo * 0.08));
    const l0 = lv(K);
    K.xp += xp;
    const a = K.alb[f.k], rec = !a || f.w > a[1];
    K.alb[f.k] = [(a ? a[0] : 0) + 1, Math.max(a ? a[1] : 0, f.w)];
    const cabe = carga(K) + f.w <= CX[K.cx].k;
    H.xp([2, 4, 9, 30][p.r]);
    S.remove(f.g);
    FS.splice(FS.indexOf(f), 1);
    peixe(sorteia(K, NO));
    foto = f;
    const l1 = lv(K);
    const v = vale(K, [f.k, f.w]);
    foto.o = new THREE2.Group();
    const m = corpo(p, f.k), sc = Math.min(2.5, 1.35 + p.s * 0.5);
    m.scale.setScalar(sc);
    foto.o.add(m);
    S.add(foto.o);
    foto.sc = sc;
    foto.rec = rec;
    foto.tf = 0.5;
    U.msg("");
    meio(`<div class="pk r${p.r}"><small>${["Comum", "Bom peixe", "✨ Raro", "🌟 LENDÁRIO"][p.r]}${a ? "" : " · novo no álbum!"}</small>${a ? "" : `<img alt="" src="${TRF(f.k)}" style="display:block;width:112px;margin:2px auto;filter:drop-shadow(0 4px 5px #0006)">`}<h3>${p.n}</h3><p><b>${f.w.toFixed(2).replace(".", ",")} kg</b>${rec && a ? " 🏆 seu recorde" : ""} · vale 💰${v} · +${xp} de experiência</p>${l1 > l0 ? `<p class="fala">🎉 Nível ${l1} de pescador! ${TITULO(l1)}</p>` : ""}<p class="fq" hidden></p>${cabe ? "" : '<p class="pw">Não cabe na caixa: venda, solte ou compre uma maior.</p>'}<div class="pb">${cabe ? '<button data-x="guarda">🧊 Guardar</button>' : ""}<button data-x="vende1" class="y">💰 Vender já</button><button data-x="solta1" class="r">💚 Soltar (+${Math.round(xp * 0.6)} exp.)</button></div><p class="dp">${dica(p.r > 1 ? "peso" : f.w < p.p[0] + (p.p[1] - p.p[0]) * 0.4 && nd % 2 ? "peso" : "raro")}</p></div>`);
    U.pan.querySelector(".pal-px").remove();
    foto.v = v;
    foto.xp = xp;
    if (p.r > 1) U.pop(P.size()[0] / 2, P.size()[1] * 0.2, p.r === 3 ? "🌟 LENDÁRIO! 🌟" : "✨ Raro!", "big");
  }
  const L0 = () => fundura(B.x, B.z) < 6 || rnd() < 0.4;
  function mato() {
    const k = rnd() < 0.6 ? "mato" : "galho", t = TR[k];
    solto();
    est("pronto");
    barra();
    H.sfx("bad");
    H.vib(20);
    U.msg(`${t.e} ${t.n}! Limpou o anzol e pode lançar de novo.`, 2800);
  }
  function prende() {
    solto();
    est("preso");
    boia.position.y = -0.4;
    H.sfx("bad");
    H.vib([40, 40, 40]);
    const te = K.tes;
    meio(`<h3>🪨 A linha prendeu numa pedra!</h3><p>${te ? "Tente soltar puxando com jeito ou corte com a tesoura." : "Tente soltar puxando com jeito. Com uma tesoura (💰8 na loja) dá para cortar e salvar o anzol."}</p><div class="pb"><button data-x="puxp" class="y">💪 Puxar com jeito</button>${te ? '<button data-x="cortp">✂️ Cortar a linha</button>' : ""}</div>`);
    U.pan.querySelector(".pal-px").remove();
  }
  function solta0(t) {
    U.panel("");
    est("pronto");
    barra();
    U.msg(t, 3200);
    H.save();
  }
  function achado() {
    const k = rnd() < 0.45 ? "bota" : rnd() < 0.6 ? "lata" : rnd() < 0.7 ? "garrafa" : "bau", t = TR[k];
    solto();
    est("pronto");
    barra();
    if (k === "bau") {
      const v = 30 + lv(K) * 12;
      H.earn(v, "Pesca");
      meio(`<h3>${t.e} ${t.n}!</h3><p>Veio pesado do fundo… dentro havia <b>💰${v}</b>.</p>`);
      H.sfx("title");
    } else if (k === "garrafa") {
      const i = ["fruta", "peixinho", "artificial"][rnd() * 3 | 0];
      K.is[i] = (K.is[i] || 0) + 3;
      meio(`<h3>🍾 Mensagem na garrafa</h3><p class="fala">“Quem tem calma pesca o peixe que ninguém viu.”</p><p>Junto vieram 3 ${IS[i].e} ${IS[i].n}.</p>`);
      barra();
    } else U.msg(`${t.e} Você pescou: ${t.n}. Acontece!`, 2500);
    H.save();
  }
  U.bar.addEventListener("click", (e) => {
    const t = e.target.closest("[data-i]");
    if (t) {
      K.sel = t.dataset.i;
      H.sfx("click");
      barra();
      U.msg(`${IS[K.sel].e} ${IS[K.sel].n}: ${IS[K.sel].d}`, 2200);
      isca.material.color.set({ massa: "#ffd34a", minhoca: "#d9707a", milho: "#ffc02a", fruta: "#e0304a", peixinho: "#8ab0d0", artificial: "#4affc0" }[K.sel]);
    }
  });
  U.side.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (t) acao(t.dataset.x);
  });
  U.pan.addEventListener("click", (e) => {
    const t = e.target.closest("[data-x]");
    if (t && !t.disabled) acao(t.dataset.x);
  });
  function fimFoto() {
    S.remove(foto.o);
    foto = null;
    U.panel("");
    est("pronto");
    barra();
    H.save();
  }
  function acao(x) {
    const [a, b] = x.split("|");
    H.sfx("click");
    if (a === "guarda") {
      K.px.push([foto.k, foto.w]);
      fimFoto();
    } else if (a === "vende1") {
      H.earn(foto.v, "Pesca");
      K.tot += foto.v;
      fimFoto();
    } else if (a === "solta1") {
      K.xp += Math.round(foto.xp * 0.6);
      U.msg("💚 Ele volta para a lagoa.", 2e3);
      ripple(fx - Math.sin(cy) * 4, fz + Math.cos(cy) * 4);
      fimFoto();
    } else if (a === "tro") {
      const k = x.split("|")[1], q = K.alb[k], p = PX[k], f = FT.peixes()[k];
      if (q) U.panel(`<div style="text-align:center"><img alt="Troféu: ${p.n}" src="${TRF(k)}" style="width:min(74vw,330px);filter:drop-shadow(0 8px 10px #0007)"><h3>${p.n}</h3><p>${["Comum", "Bom peixe", "Raro", "Lendário"][p.r]} · pescado ${q[0]}× · recorde <b>${q[1].toFixed(2).replace(".", ",")} kg</b></p>${f ? `<img alt="Sua foto" src="${f.f}" style="width:180px;border:6px solid #fff;border-radius:4px;box-shadow:0 3px 10px #0006">` : ""}<div class="pb"><button data-x="alb">📖 Voltar ao álbum</button></div></div>`);
    } else if (a === "alb") {
      const n = Object.keys(K.alb).length;
      U.panel(`<h3>📖 Álbum de peixes ${n}/${Object.keys(PX).length}</h3><p class="mut">Cada peixe pescado vira um troféu. Pendure na parede em 🏡 Minha casa › Mobiliar › Decoração › <b>Troféu de peixe</b>.</p>${[LK, ...Object.keys(LUG).filter((z) => z !== LK)].map((z) => `<b>${LUG[z].e} ${LUG[z].n} · ${LUG[z].px.filter((k) => K.alb[k]).length}/${LUG[z].px.length}</b><div class="ig">${LUG[z].px.map((k) => {
        const q = K.alb[k], p = PX[k];
        return `<div class="it ${q ? "" : "lk"} pr${p.r}"><img alt="" loading="lazy" src="${TRF(k)}" style="width:100%;height:112px;object-fit:contain;${q ? "filter:drop-shadow(0 3px 3px #0006)" : "filter:brightness(0);opacity:.28"}" ${q ? `data-x="tro|${k}"` : ""}><b>${q ? p.n : ["Comum", "Bom peixe", "Raro", "Lendário"][p.r]}</b><small>${q ? q[0] + "× · recorde " + q[1].toFixed(1).replace(".", ",") + " kg" : (p.lv ? "a partir do nível " + p.lv : "ainda não pescado") + (p.h ? " · à noite" : "")}</small></div>`;
      }).join("")}</div>`).join("")}`);
    } else if (a === "lug") lugares();
    else if (a === "ir") {
      if (podeIr(K, b, lv(K))) {
        K.lg = b;
        H.save();
        if (H.reabre) H.reabre(b);
        fecha(1);
      }
    } else if (a === "foto") camera();
    else if (a === "mov") movimento();
    else if (a === "parap") paraP();
    else if (a === "desce") desce();
    else if (a === "sobe") sobe();
    else if (a === "fogo") {
      fogoV(fogoOn() ? 0 : 1);
      H.sfx("click");
      bots = "";
    } else if (a === "assa") assa();
    else if (a === "clic") clic();
    else if (a === "fcam") camera(0);
    else if (a === "dicas") {
      const L = dicasPesca(K, NO), li = (g) => `<ul class="dpl">${L.filter((q) => q.g === g).map((q) => `<li>${q.t}</li>`).join("")}</ul>`;
      U.panel(`<h3>💡 Dicas de pesca</h3><b>✨ Peixes mais raros</b>${li("raro")}<b>⚖️ Peixes mais pesados</b>${li("peso")}<b>🎣 Para não perder o peixe</b>${li("linha")}<div class="pb"><button data-x="loja" class="y">🛒 Ver iscas, varas e barcos</button></div>`);
    } else if (a === "puxp") {
      if (rnd() < LI[K.li || 0].p) {
        K.is[K.sel] = (K.is[K.sel] || 0) + 1;
        H.sfx("good");
        solta0("🎣 Soltou! A isca voltou inteira.");
      } else {
        H.sfx("bad");
        const v = Math.min(3, Math.max(0, H.money()));
        if (v) H.pay(v, "Pesca");
        solta0(`💥 A linha arrebentou na pedra. Anzol novo: 💰${v}.`);
      }
    } else if (a === "cortp") {
      H.sfx("click");
      solta0("✂️ Linha cortada. Você só perdeu a isca.");
    } else if (a === "tes") {
      if (H.pay(8, "Pesca")) {
        K.tes = 1;
        H.sfx("coin");
        H.save();
      } else U.msg("Falta dinheiro.", 1500);
      loja();
    } else if (a === "loja") loja();
    else if (a === "is") {
      if (H.pay(IS[b].c * 5, "Pesca")) {
        K.is[b] = (K.is[b] || 0) + 5;
        H.sfx("coin");
      } else U.msg("Falta dinheiro.", 1500);
      barra();
      loja();
    } else if (a === "va" || a === "ba" || a === "cx" || a === "li" || a === "ml") {
      const T = { va: VA, ba: BA, cx: CX, li: LI, ml: ML }[a], f = { va: "vara", ba: "barco", cx: "cx", li: "li", ml: "ml" }[a], n = (K[f] || 0) + 1;
      if (T[n] && H.pay(T[n].c, "Pesca")) {
        K[f] = n;
        H.sfx("title");
        H.save();
        loja();
        if (a === "ba") {
          const p = LU.longe ? [bt3.x, bt3.z, bt3.a] : [0, 7, 0];
          poeBarco(...p);
          bt3.no = true;
          noBarco();
          yaw = cy = 0;
          barra();
          U.msg(`${T[n].e} Pronto, já está na água! Toque em 🚤 Navegar para sair com ele.`, 4200);
        }
      } else U.msg("Falta dinheiro.", 1500);
    } else if (a === "cam") {
      if (H.pay(700, "Pesca")) {
        K.cam = 1;
        H.sfx("title");
        H.save();
        loja();
      } else U.msg("Falta dinheiro.", 1500);
    } else if (a === "aj") {
      K.aj = K.aj ? 0 : 1;
      H.save();
      loja();
    } else if (a === "caixa") caixa();
    else if (a === "feira") {
      const v = K.px.reduce((s, q) => s + vale(K, q, K.cam), 0);
      if (v) {
        H.earn(v, "Pesca");
        K.tot += v;
        K.px = [];
        H.sfx("coin");
        H.save();
        U.msg(`${K.cam ? "🚚 O caminhão levou tudo para a feira" : "🛒 Vendido no mercado"}: +💰${v}`, 3500);
      }
      caixa();
      barra();
    }
  }
  function caixa() {
    const c = carga(K), m = CX[K.cx], v = K.px.reduce((s, q) => s + vale(K, q, K.cam), 0), g = {};
    K.px.forEach((q) => {
      const o = g[q[0]] || (g[q[0]] = [0, 0]);
      o[0]++;
      o[1] += q[1];
    });
    U.panel(`<h3>🧊 ${m.n}</h3><div class="nt"><span>Cheia</span><i class="nb"><i style="width:${Math.min(100, c / m.k * 100)}%;background:#2f7fc8"></i></i><b>${c.toFixed(1).replace(".", ",")}/${m.k} kg</b></div>${K.px.length ? '<div class="ig">' + Object.entries(g).map(([k, o]) => `<div class="it pr${PX[k].r}"><span>🐟</span><b>${PX[k].n}</b><small>${o[0]}× · ${o[1].toFixed(1).replace(".", ",")} kg</small></div>`).join("") + `</div><div class="pb"><button data-x="feira">${K.cam ? "🚚 Mandar para a feira" : "🛒 Vender no mercado"} · 💰${v}</button></div>${K.cam ? "" : '<p class="mut">Com o caminhão de peixes, a feira paga 30% a mais.</p>'}` : "<p>Vazia por enquanto. Bora pescar!</p>"}`);
  }
  function loja() {
    const up = (T, f, a, e, t, d) => {
      const n = T[(K[f] || 0) + 1];
      return `<div class="pln"><span>${e} ${T[K[f] || 0].n}<small>${n ? `Próxima: ${n.n}. ${d(n)}` : "O melhor que existe!"}</small></span>${n ? `<button class="w" data-x="${a}">💰${n.c}</button>` : ""}</div>`;
    };
    U.panel(`<h3>🛒 Loja do pescador</h3><p>Iscas (pacote com 5)</p><div class="ig">${Object.keys(IS).map((k) => `<button class="it" data-x="is|${k}"><span>${IS[k].e}</span><b>${IS[k].n}</b><small>${IS[k].d}<br>💰${IS[k].c * 5} · tem ${K.is[k] || 0}</small></button>`).join("")}</div>${up(VA, "vara", "va", "🎣", "", (n) => `Força ${n.f.toFixed(1).replace(".", ",")}: lança mais longe e aguenta peixes maiores.`)}${up(LI, "li", "li", "🧵", "", (n) => `Aguenta ${Math.round((n.f - 1) * 100)}% mais. ${n.d || ""}`)}${up(ML, "ml", "ml", "⚙️", "", (n) => `Puxa ${Math.round((n.v - 1) * 100)}% mais rápido.`)}<div class="pln"><span>✂️ Tesoura<small>Corta a linha presa em pedra sem perder o anzol.</small></span>${K.tes ? "<b>✅</b>" : '<button class="w" data-x="tes">💰8</button>'}</div><div id="pbarcos"><b>⛵ Barcos</b><small class="mut" style="display:block">Quanto maior o barco, mais peixes raros aparecem. Compre um de cada vez.</small>${BA.slice(1).map((n, i) => {
      const q = i + 1, tem = K.barco >= q, v = falta(n);
      return `<div class="pln"><span>${n.e} ${n.n}<small>${tem ? K.barco === q ? "É o seu barco atual" : "Você já teve" : `A partir do ${nvB(n)} · 💰${n.c}${q > K.barco + 1 ? ` · depois de ${BA[q - 1].n}` : v ? ` · faltam 💰${v}` : " · já dá para comprar"}`}</small></span>${tem ? "<b>✅</b>" : q === K.barco + 1 ? `<button class="w" data-x="ba"${v ? " disabled" : ""}>💰${n.c}</button>` : "<b>🔒</b>"}</div>`;
    }).join("")}</div>${up(CX, "cx", "cx", "🧊", "", (n) => `Guarda ${n.k} kg.`)}<div class="pln"><span>🚚 Caminhão de peixes<small>Leva a pesca para a feira e vende por 30% a mais.</small></span>${K.cam ? "<b>✅</b>" : '<button class="w" data-x="cam">💰700</button>'}</div><div class="pln"><span>🧑‍🦱 Ajudante de pesca<small>Pesca e vende sozinho todo dia, até quando você está fora. 💰8 por dia.</small></span><button class="w" data-x="aj">${K.aj ? "Dispensar" : "Contratar"}</button></div>`);
  }
  let J = null, orb = 0, orp = 0.3, orT = 0, wk = 0, bots = "", mT = 0;
  const cb = V3(0, 0, 0), cl = V3(0, 0, 0);
  let c0 = 0;
  const pertoTerra = (x, z, m) => {
    if (LU.longe) return null;
    let b = null, bd = 1e9;
    for (let i = 0; i < 40; i++) for (let d = 2.5; d <= m; d += 1.3) {
      const a = i / 40 * 6.283, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
      if (L3.anda(X, Z) && (L3.pier(X, Z) || L3.alt(X, Z) > 0.3) && d < bd) {
        bd = d;
        b = [X, Z];
      }
    }
    return b;
  }, temBarcoPerto = () => bt3.o && Math.hypot(bt3.x - EU.x, bt3.z - EU.z) < 9 + BQ.l, pertoAgua = () => {
    let b = null;
    for (let d = 3; d < 12 && !b; d += 1.5) for (let i = 0; i < 24; i++) {
      const a = EU.ry + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 12 * Math.PI, X = EU.x + Math.sin(a) * d, Z = EU.z + Math.cos(a) * d;
      if (fdo(X, Z) > 0.6 && fdo(EU.x + Math.sin(a) * (d + 5), EU.z + Math.cos(a) * (d + 5)) > 0.6) {
        b = Math.atan2(-Math.sin(a), Math.cos(a));
        break;
      }
    }
    return b;
  };
  function movB() {
    if (!PM) return;
    PM.hidden = ST !== "pronto" || !U.pan.hidden;
    const t = bt3.no ? "🚤 Navegar" : "🚶 Andar";
    if (PM.textContent !== t) PM.textContent = t;
  }
  function entraP(m) {
    MV = m;
    est("passeio");
    U.msg("");
    solto();
    if (!J) J = alav(U.el);
    orb = 0;
    orT = 0;
    orp = m === "nav" ? 0.3 : 0.22;
    c0 = 0;
    bots = "";
    PP.hidden = false;
    H.sfx("click");
  }
  function movimento() {
    if (ST !== "pronto") return;
    if (bt3.no) {
      entraP("nav");
      EU.hide = false;
      U.msg("🚤 Empurre a alavanca para a frente para acelerar e para os lados para virar.", 4200);
    } else {
      EU.x = fx;
      EU.z = fz;
      EU.ry = Math.atan2(-Math.sin(cy), Math.cos(cy));
      if (!L3.anda(EU.x, EU.z)) {
        EU.x = 0;
        EU.z = -2;
      }
      EU.hide = false;
      entraP("anda");
      wk = cy;
      U.msg("🚶 Passeie pela margem e pelo acampamento. Arraste para olhar em volta.", 4200);
    }
  }
  function paraP() {
    if (MV === "anda") {
      const a = pertoAgua();
      if (a == null) {
        U.msg("Chegue mais perto da água para pescar.", 2200);
        return;
      }
      fx = EU.x;
      fz = EU.z;
      EY = L3.chao(fx, fz) + 1.68;
      yaw = cy = vry = vy2 = a;
      vry = -a;
    } else {
      bt3.v = 0;
      noBarco();
      yaw = cy = vy2 = bt3.a;
      vry = -yaw;
    }
    MV = "pesca";
    EU.hide = true;
    PP.hidden = true;
    if (J) J.remove();
    J = null;
    if (SO.motor) SO.motor(-1);
    pit = 0;
    for (const f of FS) lugarP(f);
    est("pronto");
    barra();
    const d = bt3.no ? fdo(fx - Math.sin(yaw) * 14, fz + Math.cos(yaw) * 14) : 0;
    U.msg(bt3.no ? `⚓ ${d > LU.pr * 0.7 ? "Aqui é fundo: bom para peixe raro e pesado!" : d > LU.pr * 0.35 ? "Fundura média. Mais para o meio vêm os maiores." : "Aqui é raso: bom para peixe pequeno."}` : "🎣 Bom lugar! Arraste para mirar.", 3600);
  }
  function desce() {
    const p = pertoTerra(bt3.x, bt3.z, 9 + BQ.l);
    if (!p) return;
    U.msg("");
    bt3.v = 0;
    bt3.no = false;
    EU.x = p[0];
    EU.z = p[1];
    EU.ry = Math.atan2(p[0] - bt3.x, p[1] - bt3.z);
    MV = "anda";
    wk = Math.atan2(-Math.sin(EU.ry), Math.cos(EU.ry));
    orb = 0;
    c0 = 0;
    bots = "";
    if (SO.motor) SO.motor(-1);
    H.sfx("click");
  }
  function sobe() {
    bt3.no = true;
    MV = "nav";
    orb = 0;
    c0 = 0;
    bots = "";
    H.sfx("join");
  }
  function assa() {
    if (!K.px.length) return;
    const i = K.px.reduce((b, q2, i2) => q2[1] < K.px[b][1] ? i2 : b, 0), q = K.px.splice(i, 1)[0], p = H.p;
    if (p) {
      const v = p.vit = p.vit || { fo: 85, en: 90, kg: 70 };
      v.fo = Math.min(100, v.fo + 30);
      v.en = Math.min(100, v.en + 15);
      p.enC = Math.min(240, (p.enC || 0) + 40);
    }
    H.sfx("good");
    H.xp(2);
    H.save();
    U.msg(`🔥 ${PX[q[0]].n} assado na brasa! Fome e energia renovadas.`, 3200);
    bots = "";
  }
  function botoes() {
    let h = "";
    const b = (m, t, c = "") => {
      h += `<button data-m="${m}" class="${c}">${t}</button>`;
    };
    b("foto", "📸 Foto");
    if (MV === "nav") {
      if (pertoTerra(bt3.x, bt3.z, 9 + BQ.l)) b("desce", "🚶 Descer em terra", "b");
      b("parap", "🎣 Pescar aqui", "g");
    } else {
      if (Math.hypot(EU.x - L3.fogo[0], EU.z - L3.fogo[1]) < 4.5) {
        b("fogo", fogoOn() ? "💧 Apagar a fogueira" : "🔥 Acender a fogueira");
        if (fogoOn() && K.px.length) b("assa", "🍢 Assar um peixe");
      }
      if (temBarcoPerto()) b("sobe", "🚤 Entrar no barco", "b");
      if (pertoAgua() != null) b("parap", "🎣 Pescar aqui", "g");
    }
    if (h !== bots) PP.innerHTML = bots = h;
  }
  function passeio(dt, t) {
    movB();
    if (MV === "pesca" || ST !== "passeio" || !J) return;
    const jx = Math.abs(J.x) < 0.12 ? 0 : J.x, jy = Math.abs(J.y) < 0.12 ? 0 : J.y;
    orT = Math.max(0, orT - dt);
    if (MV === "nav") {
      const q = bt3, vm2 = BQ.v;
      q.v += ((jy > 0 ? jy : jy * 0.45) * vm2 - q.v) * Math.min(1, dt * (jy ? 0.8 : 0.55));
      q.a += jx * dt * BQ.gi * (0.35 + Math.min(1, Math.abs(q.v) / vm2 * 1.6)) * (q.v < -0.2 ? -1 : 1);
      const sx = -Math.sin(q.a), cz = Math.cos(q.a), nx = q.x + sx * q.v * dt, nz = q.z + cz * q.v * dt, l = BQ.l * 0.8 * Math.sign(q.v || 1);
      if (L3.navega(nx, nz, 0.9) && L3.navega(nx + sx * l, nz + cz * l, 0.7)) {
        q.x = nx;
        q.z = nz;
      } else {
        if (Math.abs(q.v) > 1.2) {
          H.sfx("bump");
          H.vib(25);
          ripple(q.x + sx * l, q.z + cz * l);
        }
        q.v *= -0.35;
      }
      if ((wk -= dt) < 0 && Math.abs(q.v) > 0.5) {
        wk = 0.26;
        ripple(q.x - sx * BQ.l * 0.9, q.z - cz * BQ.l * 0.9);
      }
      if (SO.motor && K.barco > 1) SO.motor(Math.abs(q.v) / vm2, K.barco > 2 ? 0.8 : 1.5);
      noBarco();
      const at = { 1: [0, -0.95], 2: [-0.45, -0.35], 3: [0, -1.05] }[K.barco];
      EU.x = q.x + at[0] * cz + sx * at[1];
      EU.z = q.z + at[0] * -sx + cz * at[1];
      EU.y = BQ.y + bal(t) + BQ.dk;
      EU.ry = Math.atan2(sx, cz);
      EU.mv = false;
      EU.sit = K.barco === 1;
    } else {
      const a = wk + orb, m = Math.hypot(jx, jy), v = 4.4 * Math.min(1, m);
      EU.sit = false;
      EU.mv = m > 0.1;
      if (m > 0.1) {
        const sx = -Math.sin(a), cz = Math.cos(a), dx = (sx * jy - cz * jx) / m * v * dt, dz = (cz * jy - sx * jx) / m * v * dt;
        const ok = (x, z) => L3.anda(x, z);
        if (ok(EU.x + dx, EU.z + dz)) {
          EU.x += dx;
          EU.z += dz;
        } else if (ok(EU.x + dx, EU.z)) EU.x += dx;
        else if (ok(EU.x, EU.z + dz)) EU.z += dz;
        const alvo = Math.atan2(dx, dz);
        EU.ry = gira(EU.ry, alvo, Math.min(1, dt * 9));
        if (!orT) {
          wk = gira(wk, Math.atan2(-dx, dz) - orb, dt * 0.9 * Math.max(0, jy));
        }
        fx = EU.x;
        fz = EU.z;
      }
      EU.y = L3.chao(EU.x, EU.z);
    }
    if ((mT -= dt) < 0) {
      mT = 0.25;
      botoes();
      const x = MV === "nav" ? bt3.x : EU.x, z = MV === "nav" ? bt3.z : EU.z;
      U.sub(MV === "nav" ? `Fundura ${fdo(x, z).toFixed(1).replace(".", ",")} m · ${Math.round(Math.abs(bt3.v) * 3.6)} km/h` : "Passeando na margem");
    }
  }
  function camP(cam, dt) {
    const n = MV === "nav";
    if (n && !orT) orb *= Math.max(0, 1 - dt * 1.4);
    const a = (n ? bt3.a : wk) + orb, D = n ? BQ.l * 2.1 + 5.5 : 6.2, x = n ? bt3.x : EU.x, z = n ? bt3.z : EU.z, y = n ? 1 : EU.y + 1.5, c = Math.cos(orp), k = c0 ? Math.min(1, dt * 5) : 1;
    c0 = 1;
    const X = x + Math.sin(a) * D * c, Z = z - Math.cos(a) * D * c, Y = Math.max(y + Math.sin(orp) * D + 0.4, L3.chao(X, Z) + 0.7, 0.7);
    cb.lerp(V3(X, Y, Z), k);
    cl.lerp(V3(x - Math.sin(a) * (n ? 4 : 1), y + 0.35, z + Math.cos(a) * (n ? 4 : 1)), Math.min(1, k * 1.6));
    cam.up.set(0, 1, 0);
    cam.position.copy(cb);
    cam.lookAt(cl);
    if (Math.abs(cam.fov - 58) > 0.1) {
      cam.fov = cf = 58;
      cam.updateProjectionMatrix();
    }
    cy = n ? bt3.a : a;
  }
  const tira = (w, h, k = 0.5, tx) => {
    P.ren.render(S, P.cam);
    const cv = P.ren.domElement, c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = w;
    c.height = h;
    const e = Math.max(w / cv.width, h / cv.height), a = w / e, b = h / e;
    g.imageSmoothingQuality = "high";
    g.drawImage(cv, (cv.width - a) / 2, Math.max(0, Math.min(cv.height - b, cv.height * k - b / 2)), a, b, 0, 0, w, h);
    if (tx) {
      const q = g.createLinearGradient(0, h - 74, 0, h);
      q.addColorStop(0, "#0000");
      q.addColorStop(1, "#000a");
      g.fillStyle = q;
      g.fillRect(0, h - 74, w, 74);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = "900 23px Nunito,Arial";
      g.fillText(tx[0], w / 2, h - 33, w - 24);
      g.font = "700 14px Nunito,Arial";
      g.fillText(tx[1], w / 2, h - 12, w - 24);
    }
    return c.toDataURL("image/jpeg", 0.82);
  };
  function retrato() {
    const f = foto, p = PX[f.k], q = FT.peixes()[f.k], y = P.project(f.o.position.x, f.o.position.y, f.o.position.z)[1] / P.size()[1];
    if (f.rec || !q) FT.doPeixe(f.k, tira(264, 184, y), f.w);
    if (f.rec || p.r > 1) {
      f.f = tira(432, 540, y + 0.12, [`${p.n} · ${f.w.toFixed(2).replace(".", ",")} kg`, `${LU.n} · Diga, Ordene, Germine!`]);
      FT.noAlbum(f.f);
      H.sfx("camera");
      const e = U.pan.querySelector(".fq");
      if (e) {
        e.hidden = false;
        e.textContent = "📸 Foto guardada no álbum e no Mural de pesca!";
      }
    }
  }
  function camera(on = 1) {
    U.el.classList.toggle("fotografa", !!on);
    PC.hidden = !on;
    U.panel("");
    vara.userData.f = on;
  }
  function clic() {
    const v = [vara.visible, linha.visible, boia.visible, isca.visible];
    if (ST === "pronto") vara.visible = linha.visible = boia.visible = isca.visible = false;
    const f = tira(432, 540, 0.47, [LU.n, "Diga, Ordene, Germine! · Diorge Terra"]);
    [vara.visible, linha.visible, boia.visible, isca.visible] = v;
    H.sfx("camera");
    const ok = FT.noAlbum(f);
    camera(0);
    meio(`<img alt="Sua foto" src="${f}" style="width:min(58vw,240px);border:8px solid #fff;border-bottom-width:26px;border-radius:5px;box-shadow:0 6px 24px #0008;transform:rotate(-2deg)"><p>${ok ? "📸 Guardada no álbum! Em 🏡 Minha casa ela pode virar quadro ou porta-retrato." : "O aparelho está sem espaço para guardar a foto."}</p>`);
  }
  function lugares() {
    const l = lv(K);
    U.panel(`<h3>🗺️ Lugares de pesca</h3><p>Cada lugar tem peixes que só vivem lá.</p>${Object.keys(LUG).map((k) => {
      const q = LUG[k], ok = podeIr(K, k, l), aq = k === LK, n = q.px.filter((x) => K.alb[x]).length, falt = [l < q.lv ? `nível ${q.lv} de pescador (você está no ${l})` : "", K.barco < q.ba ? `${BA[q.ba].e} ${BA[q.ba].n} (💰${BA[q.ba].c})` : ""].filter(Boolean);
      return `<div class="lgc ${aq ? "aq" : ok ? "" : "lk"}"><span>${q.e}</span><div><b>${q.n}</b><small>${q.d}</small><small>🐟 ${n} de ${q.px.length} peixes${falt.length ? `<br>🔒 Precisa de ${falt.join(" e ")}` : ` · nível ${q.lv}`}${RD && RD.onde(k).length ? `<br><b>👥 ${RD.onde(k).map(H.esc).join(", ")} ${RD.onde(k).length > 1 ? "estão" : "está"} aqui</b>` : ""}</small></div>${aq ? "<b>📍 Aqui</b>" : ok ? `<button data-x="ir|${k}">Ir</button>` : ""}</div>`;
    }).join("")}<p class="mut">Também dá para chegar pelo 🌎 Mundo aberto: Cerrado, Pantanal, Mata Gigante, Praia do Sol e Ilha do Farol.</p>`);
  }
  const hand = () => {
    const c = Math.cos(vy2), q = Math.sin(vy2);
    return V3(fx + 0.62 * c - 0.9 * q, EY - 1.05, fz + 0.62 * q + 0.9 * c);
  };
  let vy2 = 0;
  let bend = 0;
  function ponta() {
    const d = V3(0, 8.2, 0);
    d.applyEuler(vara.rotation);
    return d.add(vara.position);
  }
  let tb = 0;
  P.C.free = (cam, dt, t) => {
    if (MV !== "pesca" && ST === "passeio") return camP(cam, dt, t);
    const k = Math.min(1, dt * 3);
    let ty = yaw, tp = pit - 0.16, fv = 58;
    if (ST === "espera" || ST === "morde") {
      ty = AB() + (yaw - aim) * 0.5;
      const d = DB();
      tp = -Math.atan2(EY - 0.1, d) * 0.95 + pit * 0.5 + 0.05;
      fv = Math.max(24, Math.min(52, 480 / d));
    }
    if (ST === "briga") {
      ty = AB();
      tp = -0.14;
      fv = 56;
    }
    if (foto) {
      ty = cy;
      tp = -0.05;
      fv = 50;
    }
    cy = gira(cy, ty, k);
    cp += (tp - cp) * k;
    cf += (fv - cf) * k;
    const sw = bt3.no ? bal(t) : 0;
    cam.position.set(fx, EY + sw + Math.sin(t * 0.9) * 0.02, fz);
    cam.up.set(Math.sin(t * 0.8) * (bt3.no ? 0.012 : 0), 1, 0);
    cam.lookAt(fx - Math.sin(cy) * Math.cos(cp) * 10, EY + sw + Math.sin(cp) * 10, fz + Math.cos(cy) * Math.cos(cp) * 10);
    if (Math.abs(cam.fov - cf) > 0.05) {
      cam.fov = cf;
      cam.updateProjectionMatrix();
    }
    if (foto) {
      const d = V3(-Math.sin(cy) * 5.4, 1.15 + Math.sin(t * 3) * 0.04, Math.cos(cy) * 5.4).add(cam.position);
      foto.o.position.copy(d);
      foto.o.rotation.y = -cy + Math.PI + Math.sin(t * 1.4) * 0.5;
      if (foto.tf > 0 && (foto.tf -= dt) <= 0) {
        foto.o.rotation.y = -cy + Math.PI + 0.3;
        retrato();
      }
      foto.o.rotation.z = Math.sin(t * 9) * 0.05;
    }
  };
  let cy = 0, cp = -0.1, cf = 58;
  function pf(f, dt, t) {
    let tx = null, tz = null, ty = -0.8, sp = 1;
    if (f.md === "nada") {
      f.t -= dt;
      if (f.t < 0) {
        f.t = 2 + rnd() * 5;
        f.dh = (rnd() - 0.5) * 1.4;
        f.v = 0.5 + rnd() * 1.3;
        if (rnd() < 0.05) {
          ripple(f.x, f.z);
        }
      }
      f.h += (f.dh || 0) * dt;
      const l = Math.hypot(f.x - fx, f.z - fz);
      if (l > 62) lugarP(f);
      else if (l > 38 || l < 5) {
        const a = Math.atan2(fz - f.z, fx - f.x) + (l < 5 ? Math.PI : 0);
        f.h += Math.atan2(Math.sin(a - f.h), Math.cos(a - f.h)) * dt * 2;
      }
      if (fdo(f.x + Math.cos(f.h) * 3, f.z + Math.sin(f.h) * 3) < 0.7) f.h += dt * 3.4;
      const fy = -Math.min(0.95, fdo(f.x, f.z) * 0.7);
      f.y += (fy - f.y) * Math.min(1, dt);
      sp = f.v;
    } else if (f.md === "foge") {
      f.t -= dt;
      sp = 7;
      if (f.t < 0) f.md = "nada";
    } else if (f.md === "ronda") {
      f.t -= dt;
      f.ang += dt * 0.9;
      tx = B.x + Math.cos(f.ang) * 2.6;
      tz = B.z + Math.sin(f.ang) * 2.6;
      sp = 2.4;
      if (f.t < 0) {
        f.md = "bica";
        f.t = 0.55;
      }
    } else if (f.md === "bica") {
      tx = B.x;
      tz = B.z;
      ty = -0.62;
      sp = 3.2;
      if (Math.hypot(f.x - B.x, f.z - B.z) < 0.75) {
        f.t -= dt;
        if (!f.toc) {
          f.toc = 1;
          bt = 0.22;
          ripple(B.x, B.z);
          H.sfx("tick");
          H.vib(8);
        }
        if (f.t < 0.2) {
          f.toc = 0;
          if (--f.bic <= 0) {
            f.md = "morde";
            f.t = Math.max(0.75, 1.7 - PX[f.k].r * 0.22);
            bt = 1;
            ripple(B.x, B.z);
            H.sfx("plop");
            H.vib([40, 30, 40]);
            est("morde");
            U.msg("❗ FISGA AGORA!", 900);
          } else {
            f.md = "ronda";
            f.t = 0.8 + rnd() * 1.8;
            f.ang = f.h + Math.PI;
          }
        }
      }
    } else if (f.md === "morde") {
      f.x = B.x;
      f.z = B.z;
      f.y = -1.1;
      f.t -= dt;
      sp = 0;
      if (f.t < 0) {
        perde("💨 Comeu a isca e foi embora. Fisgue quando a boia afundar!");
        return;
      }
    } else if (f.md === "preso") {
      f.x = B.x;
      f.z = B.z;
      f.y = -0.55 + Math.sin(t * 7) * 0.2;
      f.h = Math.atan2(B.z - fz, B.x - fx) + side * 0.9 + Math.sin(t * 9) * 0.3;
      sp = 0;
    }
    if (tx != null) {
      const a = Math.atan2(tz - f.z, tx - f.x);
      f.h += Math.atan2(Math.sin(a - f.h), Math.cos(a - f.h)) * Math.min(1, dt * 5);
      f.y += (ty - f.y) * Math.min(1, dt * 2);
      sp = Math.min(sp, Math.hypot(tx - f.x, tz - f.z) * 2.4 + 0.2);
    }
    f.x += Math.cos(f.h) * sp * dt;
    f.z += Math.sin(f.h) * sp * dt;
    f.g.position.set(f.x, f.y, f.z);
    f.g.rotation.y = -f.h;
    f.m.rotation.y = Math.sin(t * (4 + sp * 3) + f.w * 9) * 0.16;
  }
  P.on((dt, t) => {
    tNow = t;
    wu.t.value = t;
    U.money(H.money());
    barcoB();
    for (const f of [...FS]) pf(f, dt, t);
    for (const a of AV) {
      const u = t * a.s + a.p;
      a.g.position.set(fx + Math.cos(u) * a.r * 1.5, a.h + Math.sin(u * 3) * 1.5, fz + 34 + Math.sin(u) * a.r);
      a.g.rotation.y = -u - Math.PI;
      const w = Math.sin(t * (a.r > 50 ? 5 : 8) + a.p * 4) * (Math.sin(u * 2) > 0.2 ? 0.15 : 0.7);
      a.a.rotation.z = w;
      a.b.rotation.z = -w;
    }
    LB.forEach((l, i) => {
      const u = t * 0.7 + l.p;
      l.m.position.set(fx + Math.sin(u) * 5 + Math.sin(u * 5) * 0.4, 0.8 + Math.sin(u * 2.2) * 0.4, fz + 9 + Math.cos(u * 0.8) * 5);
      l.m.rotation.y = u * 2;
    });
    if (duck) {
      const u = t * 0.05;
      duck.position.set(-14 + Math.cos(u) * 9, -0.12 + Math.sin(t * 1.5) * 0.04, 26 + Math.sin(u) * 12);
      duck.rotation.y = -u - Math.PI / 2;
    }
    if (ST === "forca") {
      pw += pwd * dt * 0.95;
      if (pw > 1) {
        pw = 1;
        pwd = -1;
      }
      if (pw < 0) {
        pw = 0;
        pwd = 1;
      }
      PF.firstChild.style.height = pw * 100 + "%";
    }
    vy2 = gira(vy2, cy, Math.min(1, dt * 9));
    let rot = 1.13, ry = -yaw;
    if (ST === "forca") rot = 0.55 - pw * 0.7;
    if (ST === "voa") rot = 1.4;
    if (ST === "espera" || ST === "morde") {
      rot = 1.3;
      ry = -AB() - 0.02;
    }
    if (ST === "briga") {
      rot = 1.12 - ten * 0.42 - (reel ? 0.1 : 0);
      ry = -AB() + rx * 0.75;
    }
    rod += (rot - rod) * Math.min(1, dt * (ST === "voa" ? 16 : 7));
    vara.position.copy(hand());
    vara.rotation.set(rod, 0, 0, "YXZ");
    vry = gira(vry, ry, Math.min(1, dt * 8));
    vara.rotation.y = vry;
    vara.visible = !foto && MV === "pesca";
    if (LU.cor && ST === "espera" && fdo(B.x + LU.cor * dt, B.z) > 0.5) B.x += LU.cor * dt * 0.5;
    passeio(dt, t);
    if (ST === "preso" && U.pan.hidden) {
      est("pronto");
      barra();
    }
    if (ST === "voa") {
      fly += dt * 1.25;
      const u = Math.min(1, fly), a = B0;
      boia.position.set(a.x + (B.x - a.x) * u, a.y * (1 - u) + Math.sin(u * Math.PI) * 5, a.z + (B.z - a.z) * u);
      if (u >= 1) cai();
    } else if (ST === "espera" || ST === "morde") {
      bt = ST === "morde" ? 1 : Math.max(0, bt - dt);
      boia.position.set(B.x, 0.1 + Math.sin(t * 2) * 0.05 - (ST === "morde" ? 0.55 + Math.sin(t * 14) * 0.12 : bt * 1.1), B.z);
      if (ST === "espera") {
        wait += dt;
        if (!TG && wait > 2.2 + rnd() * 3 - K.barco * 0.4) {
          const s0 = rnd();
          if (s0 < 0.03) mato();
          else if (s0 < 0.06 && L0()) prende();
          else if (s0 < 0.085) achado();
          else chama();
        }
      }
    } else if (ST === "briga") briga(dt, t);
    else {
      const p = ponta();
      boia.position.set(p.x + Math.sin(t * 1.7) * 0.15, p.y - 1.7, p.z + Math.cos(t * 1.3) * 0.12);
    }
    boia.visible = linha.visible = !foto && MV === "pesca";
    isca.visible = MV === "pesca" && ["espera", "pronto", "forca", "voa"].includes(ST);
    isca.position.copy(boia.position).y -= ST === "espera" ? 0.62 : 0.55;
    {
      const a = ponta(), b = boia.position, q = lg.attributes.position, sg = ST === "briga" ? 0.4 * (1 - ten) : ST === "espera" ? 1.6 : 0.3;
      for (let i = 0; i < LN; i++) {
        const u = i / (LN - 1);
        q.setXYZ(i, a.x + (b.x - a.x) * u, Math.max(0.02, a.y + (b.y + 0.3 - a.y) * u - Math.sin(u * Math.PI) * sg), a.z + (b.z - a.z) * u);
      }
      q.needsUpdate = true;
    }
  });
  let vry = 0;
  function briga(dt, t) {
    const f = hook;
    if (!f) return;
    const p = PX[f.k], F = p.f * (0.75 + f.w / p.p[1] * 0.5), R = forcaV(K), rel = F / R, mol = ML[K.ml || 0].v;
    f.lut = (f.lut || 0) + dt;
    const can = 1 + Math.max(0, f.lut - 18) / 16;
    sideT -= dt;
    if (sideT < 0) {
      side = -side;
      sideT = 1.2 + rnd() * 2.2;
      f.run = rnd() < 0.45 ? 1 : 0;
      if (f.run) {
        ripple(B.x, B.z);
        H.vib(20);
      }
    }
    const contra = Math.max(-1, Math.min(1, -rx * side)), run = f.run ? 1.5 : 0.8, st = 0.35 + f.stam * 0.65;
    ten += ((reel ? 0.5 * Math.min(rel, 2.6) * st * run + 0.1 : -0.75) - contra * 0.22 * (reel ? 1 : 0) + (rx * side > 0.3 ? 0.18 : 0)) * dt;
    ten = Math.max(0, Math.min(1.06, ten));
    f.stam = Math.max(0, f.stam - dt * can * ((reel ? 0.13 : 0.045) * (1 + Math.max(0, contra) * 0.9) / Math.max(0.55, Math.min(rel, 2.4)) + 8e-3));
    let dv = reel ? 2.9 * mol * (1.15 - st * 0.75) / Math.max(0.75, Math.min(1.7, rel * 0.8)) : -Math.min(F, 2.6) * 0.7 * st * st * run;
    if (rel > 2.3 && rnd() < dt * 0.012 * (rel - 2.3)) return perde(`💥 ${p.n}! Ele deu um tranco e a linha não aguentou.`);
    if (ten > 0.82) dv *= 0.3;
    dist -= dv * dt;
    let a = -AB() + side * dt * 0.16 * st;
    dist = Math.max(2.4, Math.min(Math.max(f.max + 9, 20), dist));
    if (dist > 4 && fdo(fx + Math.sin(a) * dist, fz + Math.cos(a) * dist) < 0.25) {
      a = -AB();
      if (dv < 0) dist += dv * dt;
    }
    B.set(fx + Math.sin(a) * dist, 0, fz + Math.cos(a) * dist);
    boia.position.set(B.x, 0.05, B.z);
    if (rnd() < dt * 1.6 * st) ripple(B.x, B.z);
    PT.querySelector("i").style.width = Math.min(100, ten * 100) + "%";
    PT.querySelector("i").style.background = ten < 0.55 ? "#4ad06a" : ten < 0.8 ? "#ffc93a" : "#ff4a3a";
    PT.querySelector("b").textContent = `${side > 0 ? "◀ " : ""}${dist.toFixed(0)} m${side < 0 ? " ▶" : ""}`;
    if (ten >= 1) {
      lin -= dt * 1.7;
      H.vib(8);
      if (lin <= 0) return perde("💥 A linha arrebentou! Solte o botão quando a barra ficar vermelha.");
    } else lin = Math.min(1, lin + dt);
    if (ten <= 0.01 && !reel) {
      f.fr = (f.fr || 0) + dt;
      if (f.fr > 4.5) return perde("💨 A linha ficou frouxa e ele escapou.");
    } else f.fr = 0;
    if (dist <= 2.6 || dist < 4.5 && f.stam < 0.1) pegou();
  }
  function fecha(viaja) {
    if (ST === "briga" || foto) return;
    if (RD) RD.sai();
    if (J) J.remove();
    removeEventListener("pointerup", gu);
    removeEventListener("pointercancel", gu);
    removeEventListener("keydown", kd);
    removeEventListener("keyup", kd);
    H.save();
    SO.close();
    P.close();
    U.close();
    H.fim();
  }
  const SO = som(H);
  if (SO.agua) {
    SO.agua();
    SO.passaros();
  }
  est("pronto");
  barra();
  U.msg(tut ? "Arraste para mirar. Segure 🎣 e solte para lançar." : "Que calma… Arraste para olhar em volta. <b>Segure 🎣</b> e solte quando a barra estiver cheia.", 5500);
  return window.__pesca = { fecha, dbg: { RD, get EUs() {
    return EU;
  }, prende: (...a) => prende(...a), L3, bt3, EU, LK, get MV() {
    return MV;
  }, get f() {
    return [fx, fz, EY, cy];
  }, set yaw(v) {
    yaw = v;
  }, get J() {
    return J;
  }, camera, clic, K, FS, P, U, acao, get ST() {
    return ST;
  }, down, solta, set pw(v) {
    pw = v;
  }, get ten() {
    return ten;
  }, get TG() {
    return TG;
  }, chama, get hook() {
    return hook;
  }, set reel(v) {
    reel = v;
  }, get dist() {
    return dist;
  } } };
}
export {
  BA,
  CX,
  FEIRA,
  IS,
  LI,
  LUG,
  ML,
  PX,
  TITULO,
  TR,
  VA,
  abre,
  carga,
  chance,
  daqui,
  dia,
  dicasPesca,
  forcaV,
  lv,
  novo,
  peso,
  sorteia,
  vale
};
