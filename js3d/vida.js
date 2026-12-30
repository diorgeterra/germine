// 🧩 Quatro módulos num arquivo só: ⚽ futebol em 3D (FB), 🏥 saúde (SD), 📸 modo foto (FO) e 🎉 festas do ano (FS) — criado por Diorge Terra
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// futebol.js
var futebol_exports = {};
__export(futebol_exports, {
  abre: () => abre,
  dbg: () => dbg,
  dentro: () => dentro,
  fecha: () => fecha,
  init: () => init
});
import * as THREE from "three";
import { placa } from "./oficinas.js";
var X = null;
var S = null;
var PI = Math.PI;
var R = Math.random;
var cl = (v, a, b) => Math.max(a, Math.min(b, v));
var OX = -42e3;
var OZ = -42e3;
var LX = 190;
var LZ = 122;
var M9 = {};
var mat = (c) => M9[c] || (M9[c] = new THREE.MeshLambertMaterial({ color: c }));
var init = (ctx) => {
  X = ctx;
  if (S) S = null;
};
var dentro = () => !!S;
function gramado() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 680;
  const g = c.getContext("2d"), k = 1024 / (LX + 24), px = (v) => (v + LX / 2 + 12) * k, pz = (v) => (v + LZ / 2 + 10) * k * 0.995;
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? "#3d8f3a" : "#479f42";
    g.fillRect(i * 64, 0, 64, 680);
  }
  for (let i = 0; i < 5e3; i++) {
    g.fillStyle = R() < 0.5 ? "#ffffff08" : "#00000010";
    g.fillRect(R() * 1024, R() * 680, 2, 5);
  }
  g.strokeStyle = "#f4f8f0";
  g.lineWidth = 3.4;
  const q = (x0, z0, x1, z1) => g.strokeRect(px(x0), pz(z0), (x1 - x0) * k, (z1 - z0) * k);
  q(-LX / 2, -LZ / 2, LX / 2, LZ / 2);
  g.beginPath();
  g.moveTo(px(0), pz(-LZ / 2));
  g.lineTo(px(0), pz(LZ / 2));
  g.stroke();
  g.beginPath();
  g.arc(px(0), pz(0), 16.5 * k, 0, 7);
  g.stroke();
  g.fillStyle = "#f4f8f0";
  g.beginPath();
  g.arc(px(0), pz(0), 5, 0, 7);
  g.fill();
  for (const s of [-1, 1]) {
    const a = s * LX / 2;
    q(Math.min(a, a - s * 29), -36, Math.max(a, a - s * 29), 36);
    q(Math.min(a, a - s * 10), -16, Math.max(a, a - s * 10), 16);
    g.beginPath();
    g.arc(px(a - s * 20), pz(0), 4, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(px(a - s * 20), pz(0), 16.5 * k, s > 0 ? PI - 0.93 : -0.93, s > 0 ? PI + 0.93 : 0.93);
    g.stroke();
    for (const e of [-1, 1]) {
      g.beginPath();
      g.arc(px(a), pz(e * LZ / 2), 2.4 * k, 0, 7);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function estadio(cores, anun) {
  const g = new THREE.Group();
  g.userData.noMerge = true;
  g.position.set(OX, 0, OZ);
  const B = (w, h, d, c, x, y, z, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    g.add(m);
    return m;
  };
  const ch = new THREE.Mesh(new THREE.PlaneGeometry(700, 560).rotateX(-PI / 2), mat("#5a7a4a"));
  ch.position.y = -0.4;
  g.add(ch);
  const pi = new THREE.Mesh(new THREE.PlaneGeometry(LX + 46, LZ + 40).rotateX(-PI / 2), mat("#9a4a34"));
  pi.position.y = -0.15;
  g.add(pi);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(LX + 24, LZ + 20).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: gramado() }));
  gr.receiveShadow = true;
  g.add(gr);
  const rede = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const q = c.getContext("2d");
    q.strokeStyle = "#ffffffd0";
    q.lineWidth = 3;
    for (let i = 0; i <= 64; i += 16) {
      q.beginPath();
      q.moveTo(i, 0);
      q.lineTo(i, 64);
      q.moveTo(0, i);
      q.lineTo(64, i);
      q.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 2);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  })(), wh = mat("#ffffff");
  for (const s of [-1, 1]) {
    const x = s * LX / 2, cy = (r, h, a, b, c, rx) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), wh);
      m.position.set(a, b, c);
      m.rotation.x = rx || 0;
      g.add(m);
    };
    cy(0.22, 5.2, x, 2.6, -7.6);
    cy(0.22, 5.2, x, 2.6, 7.6);
    cy(0.22, 15.4, x, 5.2, 0, PI / 2);
    const f = (w, h, a, b, c, ry, rx = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), rede);
      m.position.set(a, b, c);
      m.rotation.set(rx, ry, 0, "YXZ");
      g.add(m);
    };
    f(15.2, 5.2, x + s * 4, 2.6, 0, PI / 2);
    f(4, 5.2, x + s * 2, 2.6, -7.6, 0);
    f(4, 5.2, x + s * 2, 2.6, 7.6, 0);
    f(4, 15.2, x + s * 2, 5.2, 0, 0, PI / 2);
  }
  const N = 1700, cor = new THREE.Color(), CO = [], P3 = [];
  for (const [w, a, dx, dz] of [[LX + 60, 0, 0, 1], [LX + 60, PI, 0, -1], [LZ + 30, PI / 2, 1, 0], [LZ + 30, -PI / 2, -1, 0]]) {
    const L = dx ? LX / 2 + 25 : LZ / 2 + 24;
    for (let k = 0; k < 11; k++) {
      const d = L + k * 3.6, y = 1.5 + k * 2.3;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w + k * 5, y + 1, 3.6), mat(k % 2 ? "#b8bcc4" : "#a4a9b2"));
      m.position.set(dx * d, y / 2 - 0.5, dz * d);
      m.rotation.y = a;
      g.add(m);
      if (k > 0) {
        for (let i = 0; i < (w + k * 5) / 3; i++) if (R() < 0.82) P3.push([dx * d + (dz ? i * 3 - (w + k * 5) / 2 + 1.5 : 0) + (R() - 0.5), y + 0.1, dz * d + (dx ? i * 3 - (w + k * 5) / 2 + 1.5 : 0) + (R() - 0.5), a, dx * d]);
      }
    }
    const c = new THREE.Mesh(new THREE.BoxGeometry(w + 40, 0.8, 34), mat("#e8ecf0"));
    c.position.set(dx * (L + 34), 38, dz * (L + 34));
    c.rotation.y = a;
    g.add(c);
  }
  P3.sort(() => R() - 0.5);
  const T = P3.slice(0, N), gr9 = [];
  const cg = new THREE.CapsuleGeometry(0.62, 1.1, 3, 7), hg = new THREE.SphereGeometry(0.5, 8, 6), PE = ["#f2c9a0", "#c98d5a", "#8a5a34", "#5a3a24", "#e8b888"];
  for (let q = 0; q < 6; q++) {
    const L = T.filter((_, i) => i % 6 === q), b = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial(), L.length), h = new THREE.InstancedMesh(hg, new THREE.MeshLambertMaterial(), L.length), mm = new THREE.Matrix4();
    L.forEach((p, i) => {
      mm.makeTranslation(p[0], p[1] + 1.2, p[2]);
      b.setMatrixAt(i, mm);
      mm.makeTranslation(p[0], p[1] + 2.75, p[2]);
      h.setMatrixAt(i, mm);
      const casa = p[0] < LX * 0.22, r = R();
      b.setColorAt(i, cor.set(r < 0.72 ? casa ? cores[0][r < 0.5 ? 0 : 1] : cores[1][r < 0.5 ? 0 : 1] : ["#e8e4d8", "#3a4048", "#c84a4a", "#4a7ac8"][R() * 4 | 0]));
      h.setColorAt(i, cor.set(PE[R() * 5 | 0]));
    });
    const o = new THREE.Group();
    o.add(b, h);
    b.frustumCulled = h.frustumCulled = false;
    g.add(o);
    gr9.push([o, q]);
  }
  const AN = anun.concat([["REFRI TATU", "#c8202a"], ["BANCO GERMINE", "#2f5fae"], ["ARROZ DA SERRA", "#d89a2a"], ["PNEUS NENÉM", "#2b3038"], ["PORTEIRA", "#d0508a"]]);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const a = AN[(i + (s > 0 ? 3 : 0)) % AN.length], m = placa(a[0], a[1], 20, 3);
    m.position.set(-88 + i * 22, 1.5, s * (LZ / 2 + 11));
    if (s > 0) m.rotation.y = PI;
    g.add(m);
  }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    B(2, 66, 2, "#6a7078", a * (LX / 2 + 76), 33, b * (LZ / 2 + 74));
    const l = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 1.4), new THREE.MeshBasicMaterial({ color: "#fffbe4" }));
    l.position.set(a * (LX / 2 + 74), 68, b * (LZ / 2 + 72));
    l.lookAt(OX, 0, OZ);
    g.add(l);
  }
  return { g, fans: gr9 };
}
function abre(o) {
  if (!X || S) return null;
  const g = X.G, c = g.car, E2 = estadio(o.cores, o.anun || []);
  X.G.root.add(E2.g);
  S = { E: E2, bk: { x: c.x, z: c.z, h: c.h, y: c.y, vis: c.obj && c.obj.visible, ov: g.camOv }, W: [[], []], cm: 0, cx: 0, cz: 0, by: 0.5, t: 0, lx: 0, lz: 0 };
  c.v = 0;
  c.x = OX;
  c.z = OZ + LZ / 2 + 18;
  c.y = null;
  if (c.obj) c.obj.visible = false;
  if (g.meW) g.meW.visible = false;
  g.ui.root.style.visibility = "hidden";
  if (X.redeOff) X.redeOff();
  const bg = new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 14), mat("#ffffff"));
  bg.castShadow = true;
  const gomos = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 1), new THREE.MeshBasicMaterial({ color: "#22262c", wireframe: true }));
  bg.add(gomos);
  E2.g.add(bg);
  S.bola = bg;
  const so = new THREE.Mesh(new THREE.CircleGeometry(0.9, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.3, depthWrite: false }));
  so.position.y = 0.05;
  E2.g.add(so);
  S.so = so;
  const cam3 = () => {
    if (!S) return;
    const cm = X.W.cam, b = S.bola.position, q = S;
    q.cx += (b.x - q.cx) * 0.05;
    q.cz += (b.z - q.cz) * 0.05;
    c.v = 0;
    if (g.meW) g.meW.visible = false;
    let P3, A, f = 40;
    if (q.gol) {
      const s = q.gs ? -1 : 1, a = q.t * 0.35;
      P3 = [s * LX / 2 - s * 26 + Math.cos(a) * 13, 5.5, 14 + Math.sin(a) * 7];
      const w = q.gw;
      A = w ? [w.position.x - OX, 3, w.position.z - OZ] : [b.x, 2, b.z];
      P3 = [A[0] - s * 7.5, 5, A[2] + 8];
      f = 46;
    } else if (q.cm === 0) {
      P3 = [q.cx * 0.92, 30, LZ / 2 + 34];
      A = [q.cx, 0, q.cz * 0.72 + 4];
      f = 38;
    } else if (q.cm === 1) {
      P3 = [q.cx + 2, 11, q.cz + 30];
      A = [q.cx, 1.5, q.cz - 4];
      f = 50;
    } else if (q.cm === 2) {
      P3 = [LX / 2 + 34, 24, q.cz * 0.3];
      A = [q.cx * 0.7 + 14, 0, q.cz * 0.7];
      f = 44;
    } else {
      P3 = [q.cx * 0.85, 82, 0.1 + q.cz * 0.4];
      A = [q.cx * 0.85, 0, q.cz * 0.4];
      f = 62;
    }
    cm.up.set(0, 1, 0);
    if (q.cm === 3 && !q.gol) cm.up.set(1, 0, 0);
    cm.position.lerp(new THREE.Vector3(OX + P3[0], P3[1], OZ + P3[2]), q.ini ? 0.12 : 1);
    q.ini = 1;
    cm.lookAt(OX + A[0], A[1], OZ + A[2]);
    if (Math.abs(cm.fov - f) > 0.1) {
      cm.fov = f;
      cm.updateProjectionMatrix();
    }
    if (cm.far < 1500) {
      cm.far = 1500;
      cm.updateProjectionMatrix();
    }
  };
  g.camOv = cam3;
  return {
    troca: () => {
      S && (S.cm = (S.cm + 1) % 4, S.ini = 0);
    },
    cam: () => S ? S.cm : 0,
    quadro(V2, B, chu, gt, dt, kits) {
      if (!S) return;
      const q = S;
      q.t += dt;
      for (const s of [0, 1]) V2.L[s].forEach((j, i) => {
        let w = q.W[s][i];
        if (!w) {
          const k = kits[s], L = X.GE.look("Jogador de futebol", { cam: j.p === "G" ? s ? "#f08a2a" : "#22262c" : k[0] });
          L.cal = j.p === "G" ? "#22262c" : k[1];
          L.est = 0;
          w = q.W[s][i] = X.walker(X.G.root, null, { look: L });
        }
        if (w.isOld) return;
        const x2 = OX + (j.x - 0.5) * LX, z2 = OZ + (j.y - 0.5) * LZ, dx = x2 - w.position.x, dz = z2 - w.position.z, l = Math.hypot(dx, dz);
        w.position.set(x2, 0.05, z2);
        if (l > 0.03 && l < 20) {
          w.ry = Math.atan2(dx, dz);
        } else if (!(l > 0.03)) w.ry = Math.atan2(q.bola.position.x + OX - x2, q.bola.position.z + OZ - z2);
        w.rotation.y += Math.atan2(Math.sin((w.ry || 0) - w.rotation.y), Math.cos((w.ry || 0) - w.rotation.y)) * Math.min(1, dt * 9);
        w.pose = gt > 0 ? q.gs === s ? i % 3 ? "cheer" : "pula" : "parado" : chu && j.p === "G" && chu.s !== s && chu.t > 0.75 ? "cai" : null;
      });
      const x = (B.x - 0.5) * LX, z = (B.y - 0.5) * LZ, v = Math.hypot(x - q.lx, z - q.lz) / Math.max(1e-3, dt);
      let y = 0.85;
      if (chu && chu.t > 0.5) {
        const k = cl((chu.t - 0.5) / 0.55, 0, 1);
        y = 0.85 + (chu.gol ? 2.6 : chu.d ? 1.8 : 6.4) * Math.sin(k * PI * 0.62);
      } else y = 0.85 + cl((v - 26) * 0.05, 0, 3.4);
      q.by += (y - q.by) * Math.min(1, dt * 10);
      q.bola.position.set(x, q.by, z);
      q.bola.rotation.z -= (x - q.lx) * 0.8;
      q.bola.rotation.x += (z - q.lz) * 0.8;
      q.so.position.set(x, 0.06, z);
      q.lx = x;
      q.lz = z;
      const fe = gt > 0 ? 1 : chu ? 0.5 : 0.12;
      for (const [o2, i] of q.E.fans) o2.position.y = Math.abs(Math.sin(q.t * (gt > 0 ? 8 : 3.4) + i)) * fe;
      q.gol = gt > 0;
      if (gt > 0 && R() < 0.5) X.emit(OX + (R() - 0.5) * 60 + (q.gs ? -1 : 1) * 60, 26, OZ + (R() - 0.5) * 60, 4, ["#ffd34a", "#ff5a7a", "#4ac0ff", "#7aff8a"][R() * 4 | 0], 0, -2, 0, 14, 3, 5);
    },
    gol(s, i) {
      if (S) {
        S.gs = s;
        S.gw = S.W[s][i] || null;
        S.ini = 0;
      }
    },
    fecha
  };
}
function fecha() {
  if (!S || !X) {
    S = null;
    return;
  }
  const g = X.G, c = g.car, q = S;
  S = null;
  q.W.flat().forEach((w) => {
    w.pose = null;
    X.GE.tira(w);
  });
  g.root.remove(q.E.g);
  q.E.g.traverse((m) => {
    if (m.geometry) m.geometry.dispose();
    if (m.material && m.material.map) {
      m.material.map.dispose();
    }
  });
  c.x = q.bk.x;
  c.z = q.bk.z;
  c.h = q.bk.h;
  c.y = null;
  c.v = 0;
  if (c.obj) c.obj.visible = c.mode !== "foot";
  if (g.meW) g.meW.visible = c.mode === "foot";
  g.camOv = null;
  g.ui.root.style.visibility = "";
  const cm = X.W.cam;
  cm.up.set(0, 1, 0);
  g.cp && g.cp.set(c.x - Math.cos(c.h) * 20, X.terrainH(c.x, c.z) + 9, c.z - Math.sin(c.h) * 20);
  g.placeH = null;
}
var dbg = () => ({ S });

// saude.js
var saude_exports = {};
__export(saude_exports, {
  E: () => E,
  abate: () => abate,
  bate: () => bate,
  cmd: () => cmd,
  conta: () => conta,
  dbg: () => dbg2,
  deitado: () => deitado,
  fecha: () => fecha2,
  init: () => init2,
  ocupado: () => ocupado,
  painel: () => painel,
  step: () => step
});
import { naLinha, comp } from "./mecanica.js";
import { CORPO } from "./geo.js";
var { V, come } = CORPO;
var X2 = null;
var S2 = null;
var G = () => X2.G;
var H = () => X2.H;
var P = () => X2.H.P();
var R2 = Math.random;
var hyp = Math.hypot;
var cl2 = (v, a, b) => Math.max(a, Math.min(b, v));
var btn = (x, t, c = "") => `<button class="${c}" data-a="ab" data-x="sd|${x}">${t}</button>`;
var hoje = () => (H().hoje ? H().hoje() : 0) || 0;
var E = () => {
  const v = V(P());
  if (v.sa == null) {
    v.sa = 100;
    v.rem = 1;
  }
  return v;
};
function init2(ctx) {
  X2 = ctx;
  S2 = { cd: 0, t: 0, av: 0, cena: null, dor: 0 };
}
var podeCair = () => {
  const c = G().car;
  return c.x > -2e4 && !G().own && !G().ride && !G().mis && !G().camOv && (!c.mode || c.mode === "foot") && !X2.inWater(c.x, c.z) && !(X2.ocup && X2.ocup());
};
function step(dt) {
  if (!S2 || G().pausa) return;
  const v = E(), c = G().car, g = G();
  if (S2.cena) {
    cena(dt);
    return;
  }
  if (v.off) {
    tonto(0);
    return;
  }
  const novato = (P().lv || 1) < 3;
  let d = 0;
  if (!novato) {
    if (v.fo < 3) d -= 0.2;
    else if (v.fo < 12) d -= 0.1;
    if (v.en < 3) d -= 0.12;
    else if (v.en < 9) d -= 0.05;
  }
  if (v.dn) d -= 0.03;
  if (!d) d = v.fo > 35 && v.en > 25 ? v.dn ? 0.02 : 0.09 : 0.02;
  const antes = v.sa;
  v.sa = cl2(v.sa + d * dt, 0, 100);
  if (v.sa < 34 && !v.dn) {
    v.dn = 1;
    X2.toast("🤒 Você ficou doente. Coma, descanse e tome um remédio.", 3600);
    H().save();
  }
  if (v.dn && v.sa > 72) {
    v.dn = 0;
    X2.toast("😊 Você melhorou!", 1800);
  }
  if (v.sa < 50 && antes >= 50) X2.toast(`😵 Tontura… ${v.fo < 20 ? "Você precisa comer." : v.en < 15 ? "Você precisa descansar." : "Cuide da saúde."}`, 3e3);
  if (v.dn && c.mode === "foot" && (S2.to = (S2.to || 20) - dt) <= 0) {
    S2.to = 14 + R2() * 16;
    X2.AU.sfx("pop", 0.4);
    X2.toast("🤧 Atchim!", 700);
  }
  const k = cl2((52 - v.sa) / 52, 0, 1);
  tonto(k);
  if (k > 0.15 && Math.abs(c.v) > 3) c.h += Math.sin(g.t * 1.3) * k * 0.16 * dt * cl2(Math.abs(c.v) / 20, 0, 1);
  if (v.sa <= 11 && podeCair()) {
    if (!S2.cd) {
      S2.cd = S2.dor > 0 ? 14 : 26;
      X2.AU.sfx("lose");
      aviso();
    }
  } else if (v.sa > 16) {
    if (S2.cd) {
      S2.cd = 0;
      aviso();
    }
  }
  S2.dor = Math.max(0, S2.dor - dt);
  if (S2.cd > 0) {
    S2.cd -= dt;
    if ((S2.t -= dt) <= 0) {
      S2.t = 0.5;
      aviso();
    }
    if (S2.cd <= 0) {
      S2.cd = 0;
      aviso();
      if (v.sa <= 16 && podeCair()) desmaia();
    }
  }
  dia();
}
function tonto(k) {
  const o = G().ui && G().ui.root;
  if (!o) return;
  let e = S2.el;
  if (!e || !e.isConnected) {
    if (k <= 0) return;
    e = S2.el = document.createElement("div");
    e.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse at center,#0000 32%,#14041ccc 100%);opacity:0";
    o.prepend(e);
  }
  const q = Math.round(k * 40) / 40;
  if (q > 0 || S2.q > 0) {
    S2.q = q;
    e.style.opacity = q ? (0.35 + 0.65 * q) * (0.8 + 0.2 * Math.sin(G().t * 2.2)) : 0;
    const w = X2.W.R.domElement;
    w.style.transform = q > 0.1 ? `scale(${1 + q * 0.05}) rotate(${(Math.sin(G().t * 1.1) * q * 1.8).toFixed(2)}deg)` : "";
  }
}
function aviso() {
  const o = G().ui && G().ui.root;
  if (!o) return;
  let e = S2.av;
  if (!(S2.cd > 0)) {
    if (e) e.remove();
    S2.av = null;
    return;
  }
  const v = E(), p = S2.dor > 0 ? "Você se feriu feio no acidente." : v.fo < 12 ? "Você está fraco de fome." : v.en < 9 ? "Você está exausto." : "Você está muito doente.", n = Math.ceil(S2.cd);
  if (!e || !e.isConnected) {
    e = S2.av = document.createElement("div");
    e.setAttribute("role", "alert");
    e.style.cssText = "position:absolute;left:12px;right:12px;top:calc(196px + env(safe-area-inset-top));margin:auto;max-width:430px;background:#7a1420f2;color:#fff;border:3px solid #ffb0a0;border-radius:20px;padding:12px 14px;font:800 15px Nunito,system-ui;text-align:center;pointer-events:auto;z-index:30";
    e.innerHTML = `<div style="font-size:18px">⚠️ Você vai desmaiar em <b class="n"></b> s</div><div style="font-weight:700;margin:4px 0 9px">${p}</div><div class="w3place" style="position:static;display:flex;flex-wrap:wrap;gap:7px;justify-content:center;transform:none;max-width:none;width:auto">${btn("marm", "🍛 Pedir marmita · 💰12", "job")}${v.rem > 0 ? btn("rem", `💊 Tomar remédio (${v.rem})`, "job") : btn("remc", "💊 Comprar e tomar · 💰30", "job")}${btn("amb", "🚑 Chamar a ambulância já (conta pela metade)", "red")}</div>`;
    o.append(e);
  }
  e.querySelector(".n").textContent = n;
}
function bate(k) {
  if (!S2 || S2.cena) return;
  const v = E();
  if (v.off || k < 52 || (P().lv || 1) < 2) return;
  const d = (k - 46) * 0.62;
  v.sa = Math.max(0, v.sa - d);
  S2.dor = 30;
  if (v.sa > 11) X2.toast(`🤕 Você se machucou. Saúde: ${Math.round(v.sa)}`, 1800);
}
function hospital() {
  const c = G().car;
  let m = null, md = 1e9;
  for (const p of G().pads) {
    const h = p.job === "ambulancia" ? 1 : /regcity|vila/.test(p.kind) ? 1 : 0;
    if (!h) continue;
    const d = hyp(p.x - c.x, p.z - c.z);
    if (d < md) {
      md = d;
      m = p;
    }
  }
  for (const q of X2.LE.CID || []) {
    const d = hyp(q.x - c.x, q.z - c.z);
    if (d < md && d > 1) {
      md = d;
      m = { x: q.x, z: q.z, cityName: q.n, le: 1 };
    }
  }
  return m || { x: c.x, z: c.z };
}
function desmaia(cons) {
  const c = G().car, h = hospital();
  X2.panel(null);
  c.v = 0;
  if (c.mode !== "foot") {
    X2.footOn();
  }
  const x = c.x, z = c.z, w = G().meW, rt = X2.rota(h.x, h.z, x, z) || [[x + 160, z], [x, z]];
  let L = [[x, z]], l = 0;
  for (let i = rt.length - 2; i >= 0 && l < 210; i--) {
    l += hyp(rt[i][0] - L[0][0], rt[i][1] - L[0][1]);
    L.unshift(rt[i]);
  }
  if (l < 40) L = [[x + 170, z + 6], [x, z]];
  const a = L[L.length - 2], dx = x - a[0], dz = z - a[1], q = hyp(dx, dz) || 1;
  L[L.length - 1] = [x - dx / q * 11 - dz / q * 4, z - dz / q * 11 + dx / q * 4];
  const g = X2.servico("ambulancia");
  G().root.add(g);
  S2.cena = { f: 0, t: 0, x, z, h, cons, g, L, tot: comp(L), d: Math.max(0, comp(L) - 190), me: [], w };
  if (w) w.pose = "cai";
  G().camOv = cam;
  G().ui.root.classList.add("ofoc");
  if (cons) X2.toast("🚑 A ambulância está vindo. Fique parado.", 2600);
  else {
    X2.AU.sfx("lose");
    X2.toast("😵 Você desmaiou…", 2600);
  }
  preto(cons ? 0 : 0.75);
}
function preto(v) {
  const o = G().ui.root;
  let e = S2.pr;
  if (!e || !e.isConnected) {
    e = S2.pr = document.createElement("div");
    e.style.cssText = "position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity 1.1s;z-index:0";
    o.prepend(e);
  }
  requestAnimationFrame(() => {
    e.style.opacity = v;
  });
}
var deitado = () => !!(S2 && S2.cena && !S2.cena.cons);
function cena(dt) {
  const C = S2.cena, c = G().car;
  C.t += dt;
  c.v = 0;
  c.vs = 0;
  const w = G().meW;
  if (w && C.f < 4) {
    w.pose = C.cons ? "parado" : "deita";
  }
  const y = X2.terrainH(C.x, C.z);
  if (C.f === 0) {
    if (C.t > 2.2) {
      C.f = 1;
      C.t = 0;
      preto(0);
      X2.AU.sfx("siren");
    }
  } else if (C.f === 1) {
    const f = C.tot - C.d, v = cl2(f * 1.1, 8, 52);
    C.d = Math.min(C.tot, C.d + v * dt);
    poe();
    if ((C.si = (C.si || 0) - dt) <= 0) {
      C.si = 2.6;
      X2.AU.sfx("siren", 0.5);
    }
    if (C.d >= C.tot) {
      C.f = 2;
      C.t = 0;
      X2.AU.sfx("clank");
      for (let i = 0; i < 2; i++) {
        const m = X2.walker(G().root, null, { look: X2.GE.look(i ? "Enfermeira" : "Médico") });
        if (m && !m.isOld) {
          m.position.set(C.gx - Math.cos(C.gh) * 3 + i, y + 0.1, C.gz - Math.sin(C.gh) * 3);
          C.me.push(m);
        }
      }
      X2.toast(C.cons ? "👨‍⚕️ “Calma, você está em boas mãos.”" : "👨‍⚕️ “Está respirando. Vamos levar!”", 2800);
    }
  } else if (C.f === 2) {
    let ok = 0;
    C.me.forEach((m, i) => {
      const tx = C.x + (i ? 2.1 : -2.1), tz = C.z + 0.6, dx = tx - m.position.x, dz = tz - m.position.z, l = hyp(dx, dz);
      if (l > 0.5) {
        m.pose = null;
        m.position.x += dx / l * 11 * dt;
        m.position.z += dz / l * 11 * dt;
        m.rotation.y = Math.atan2(dx, dz);
      } else {
        ok++;
        m.pose = C.cons ? "fala" : "agacha";
        m.rotation.y = Math.atan2(C.x - m.position.x, C.z - m.position.z);
      }
      m.position.y = X2.terrainH(m.position.x, m.position.z) + 0.1;
    });
    if (C.t > 6 || ok === C.me.length && C.t > 4) {
      C.f = 3;
      C.t = 0;
      preto(1);
    }
  } else if (C.f === 3) {
    if (C.t > 1.3) {
      limpa();
      C.f = 4;
      C.t = 0;
      X2.toast("🚑 A caminho do hospital…", 2200);
      X2.AU.sfx("siren");
    }
  } else if (C.f === 4 && C.t > 2.6) chega();
}
var poe = () => {
  const C = S2.cena, [x, z, h] = naLinha(C.L, C.d);
  C.gx = x;
  C.gz = z;
  C.gh = h;
  C.g.position.set(x, X2.terrainH(x, z) + 0.1, z);
  C.g.rotation.y = -h;
};
function limpa() {
  const C = S2.cena;
  if (!C) return;
  if (C.g) {
    G().root.remove(C.g);
    C.g = null;
  }
  for (const m of C.me) X2.GE.tira(m);
  C.me = [];
}
function cam(dt) {
  const C = S2.cena, k = X2.W.cam;
  if (!C) {
    G().camOv = null;
    return;
  }
  const y = X2.terrainH(C.x, C.z), a = 0.8 + C.t * 0.02 + (G().yaw || 0), e = C.L[C.L.length - 1], q = C.f ? 0.42 : 0, x = C.x + (e[0] - C.x) * q, z = C.z + (e[1] - C.z) * q, d = C.f ? 24 : 16;
  k.position.set(x + Math.cos(a) * d, y + (C.f ? 11 : 8), z + Math.sin(a) * d);
  k.lookAt(x, y + 1.6, z);
}
function chega() {
  const C = S2.cena, v = E(), p = P(), h = C.h;
  limpa();
  G().camOv = null;
  const lx = h.x + 6, lz = h.z + (h.le ? 60 : 6);
  X2.teleport(lx, lz, 0);
  const w = G().meW;
  if (w) w.pose = null;
  if (G().parked) {
    G().parked.x = lx + 9;
    G().parked.z = lz;
    if (G().parked.obj) G().parked.obj.position.set(lx + 9, X2.terrainH(lx + 9, lz), lz);
  }
  S2.cena = null;
  G().ui.root.classList.remove("ofoc");
  preto(0);
  v.sa = 100;
  v.dn = 0;
  v.fo = Math.max(v.fo, 70);
  v.en = Math.max(v.en, 85);
  let val = Math.round(184 + R2() * 32) * 1e3;
  if (C.cons) val = Math.round(val / 2);
  const pl = v.pl;
  if (pl) val = Math.round(val * 0.1);
  v.ct = { v: val, neg: 0, cid: h.cityName || "Cidade Germine", pl: !!pl };
  H().save();
  conta();
}
var PARC = 60;
function conta(ms = "") {
  const v = E(), q = v.ct;
  if (!q) return painel(ms);
  const m = Math.floor(H().money());
  X2.panel(`<h3>🏥 Hospital de ${q.cid}</h3><p class="pm"><b>${ms || "Você já está bem! Alta assinada."}</b></p><div class="pc"><b style="font-size:21px">Conta: 💰${q.v}</b><small>Ambulância, exames, soro e internação.${q.pl ? " O plano de saúde pagou 90%." : ""}</small>${btn("pg", `💳 Pagar à vista · 💰${q.v}`)}${btn("parc", `📅 Parcelar: até 💰${Math.ceil(q.v / PARC)} por dia`, "alt2")}${q.neg < 3 ? btn("neg", `💬 Pedir desconto na administração (${3 - q.neg} tentativa${q.neg < 2 ? "s" : ""})`, "alt2") : ""}</div><p class="pm">Você tem 💰${m}. No parcelado, a cobrança nunca passa de um décimo do seu dinheiro por dia.</p>`);
}
function dia() {
  const v = E(), d = hoje();
  if (v.dh === d) return;
  const n = v.dh == null ? 0 : cl2(d - v.dh, 0, 5);
  v.dh = d;
  if (!n) return;
  if (v.div > 0) {
    const c = Math.min(v.div, v.par * n, Math.floor(H().money() * 0.1));
    if (c > 0 && H().charge(c, "Parcela do hospital")) {
      v.div -= c;
      if (v.div <= 0) X2.toast("🏥 Conta do hospital quitada!", 2400);
    }
  }
  if (v.pl) {
    if (!H().charge(8 * n, "Plano de saúde")) {
      v.pl = 0;
      X2.toast("🏥 O plano de saúde foi cancelado por falta de pagamento.", 3e3);
    }
  }
}
function painel(ms = "") {
  const v = E();
  X2.panel(`<h3>🏥 Saúde</h3>${ms ? `<p class="pm"><b>${ms}</b></p>` : ""}<div class="pc"><b>❤️ Saúde: ${Math.round(v.sa)} de 100${v.dn ? " · doente" : ""}</b><small>Cai com fome, cansaço e acidentes. Abaixo de 50 dá tontura; perto de zero você desmaia e a ambulância vem.</small></div><div class="pc"><b>💊 Remédio (${v.rem || 0} na caixinha)</b><small>Dá +40 de saúde. Cabem 3.</small>${v.rem > 0 && v.sa < 99 ? btn("rem", "💊 Tomar agora") : ""}${(v.rem || 0) < 3 ? btn("remg", "Comprar 1 · 💰25", "alt2") : ""}</div><div class="pc"><b>🍛 Marmita entregue na hora</b><small>Alimentação +45.</small>${btn("marm", "Pedir · 💰12", "alt2")}</div><div class="pc"><b>🛡️ Plano de saúde</b><small>💰8 por dia. Paga 90% da conta do hospital, que passa de 💰180000.</small>${v.pl ? btn("pl", "Cancelar o plano", "alt2") : btn("pl", "Assinar · 💰8 por dia")}</div>${v.div > 0 ? `<div class="pc"><b>📅 Hospital: faltam 💰${v.div}</b><small>Desconta sozinho todo dia, até um décimo do seu dinheiro. Dirigir a ambulância no trabalho do hospital abate 💰3000 por paciente salvo.</small>${btn("quit", "Quitar tudo", "alt2")}</div>` : ""}${v.ct ? `<div class="pc"><b>🏥 Conta em aberto: 💰${v.ct.v}</b>${btn("ct", "Resolver a conta")}</div>` : ""}${btn("hos", "🧭 Hospital mais perto", "alt2")}${H().trava && P().jor && P().jor.m === "n" ? "" : btn("off", v.off ? "⚙️ Saúde real: desligada" : "⚙️ Saúde real: ligada", "alt2")}`);
}
var abate = () => {
  const v = E();
  if (v.div > 0) {
    v.div = Math.max(0, v.div - 3e3);
    X2.toast(`🏥 Paciente salvo: 💰3000 a menos na sua dívida. Faltam 💰${v.div}.`, 2600);
  }
};
function cmd(x) {
  if (!S2 || !/^sd\|/.test(x)) return false;
  const a = x.split("|")[1], v = E();
  const pg = (n, w) => H().charge(n, w) || (X2.toast(`Falta dinheiro (💰${n})`, 1400), false);
  switch (a) {
    case "marm":
      if (pg(12, "Marmita")) {
        come(82);
        v.sa = Math.max(v.sa, 20);
        X2.AU.sfx("crunch", 0.5);
        X2.toast("🍛 Que delícia! Alimentação +45", 1600);
        if (S2.cd) {
          S2.cd = 0;
          aviso();
        }
      }
      break;
    case "rem":
      if (v.rem > 0) {
        v.rem--;
        v.sa = cl2(v.sa + 40, 0, 100);
        X2.AU.sfx("heal");
        S2.cd = 0;
        aviso();
        X2.toast("💊 Saúde +40", 1400);
      }
      break;
    case "remc":
      if (pg(30, "Remédio")) {
        v.sa = cl2(v.sa + 40, 0, 100);
        X2.AU.sfx("heal");
        S2.cd = 0;
        aviso();
        X2.toast("💊 Saúde +40", 1400);
      }
      break;
    case "remg":
      if (pg(25, "Remédio")) {
        v.rem = (v.rem || 0) + 1;
        X2.AU.sfx("buy");
        painel();
      }
      break;
    case "amb":
      S2.cd = 0;
      aviso();
      if (podeCair()) desmaia(1);
      break;
    case "pg":
      if (v.ct && pg(v.ct.v, "Conta do hospital")) {
        v.ct = null;
        H().save();
        X2.AU.sfx("buy");
        painel("Conta paga. Cuide-se!");
      }
      break;
    case "parc":
      if (v.ct) {
        v.div = (v.div || 0) + v.ct.v;
        v.par = Math.ceil(v.div / PARC);
        v.ct = null;
        H().save();
        painel("📅 Parcelado. O desconto é automático.");
      }
      break;
    case "neg":
      if (v.ct && v.ct.neg < 3) {
        v.ct.neg++;
        const ok = R2() < [0.6, 0.4, 0.25][v.ct.neg - 1];
        if (ok) v.ct.v = Math.round(v.ct.v * (0.82 + R2() * 0.08));
        X2.AU.sfx(ok ? "coin" : "lose");
        conta(ok ? "“Dá para tirar as taxas. Olha o novo valor.”" : "“Esse valor já é o menor que consigo hoje.”");
      }
      break;
    case "pl":
      v.pl = v.pl ? 0 : 1;
      H().save();
      painel(v.pl ? "🛡️ Plano ativo." : "Plano cancelado.");
      break;
    case "quit": {
      const n = v.div;
      if (n > 0 && pg(n, "Hospital")) {
        v.div = 0;
        H().save();
        painel("Dívida quitada!");
      }
      break;
    }
    case "ct":
      conta();
      break;
    case "hos": {
      const h = hospital();
      X2.panel(null);
      X2.gpsGo({ x: h.x, z: h.z, n: "Hospital", e: "🏥" });
      break;
    }
    case "off":
      v.off = v.off ? 0 : 1;
      H().save();
      painel();
      break;
    case "ver":
      painel();
      break;
  }
  return true;
}
var ocupado = () => !!(S2 && S2.cena);
function fecha2() {
  if (S2) {
    try {
      X2.W.R.domElement.style.transform = "";
    } catch (e) {
    }
    if (S2.el) S2.el.remove();
    if (S2.av) S2.av.remove();
    if (S2.pr) S2.pr.remove();
  }
  S2 = null;
}
var dbg2 = () => ({ S: S2, E, desmaia, conta });

// foto.js
var foto_exports = {};
__export(foto_exports, {
  aberto: () => aberto,
  abre: () => abre2,
  dbg: () => dbg3,
  fecha: () => fecha3,
  init: () => init3
});
import * as THREE2 from "three";
import * as MR from "./moradores.js";
import * as CA from "./cachorro.js";
var X3 = null;
var S3 = null;
var G2 = () => X3.G;
var cl3 = (v, a, b) => Math.max(a, Math.min(b, v));
var LS = "ddgAlbum";
var PO = [[null, "🧍", "Natural"], ["wave", "👋", "Acenar"], ["cheer", "🙌", "Comemorar"], ["dance", "🕺", "Dançar"], ["fala", "🗣️", "Conversar"], ["agacha", "🏋️", "Agachar"], ["pula", "🦘", "Pular"], ["telefone", "🤳", "Celular"]];
var FI = [["Natural", "", null], ["Sol da tarde", "sepia(.28) saturate(1.35) hue-rotate(-8deg) brightness(1.04)", [1.12, 0.06, 0, 0, 1.02, 0.02, 0, 0, 0.84]], ["Viva", "saturate(1.65) contrast(1.08)", [1.42, -0.3, -0.12, -0.16, 1.34, -0.18, -0.12, -0.3, 1.42]], ["Cinema", "contrast(1.18) saturate(.85) hue-rotate(8deg)", [1.1, 0, -0.04, 0, 1.04, 0, -0.02, 0.06, 1.06]], ["Antiga", "sepia(.75) contrast(.95)", [0.46, 0.6, 0.15, 0.36, 0.58, 0.12, 0.26, 0.46, 0.12]], ["Preto e branco", "grayscale(1) contrast(1.12)", [0.33, 0.62, 0.12, 0.33, 0.62, 0.12, 0.33, 0.62, 0.12]]];
var MO = [["Limpa", ""], ["Branca", "#ffffff"], ["Fazenda", "#7a4a28"], ["Festa", "#ff5a9a"], ["Noite", "#14203a"]];
function init3(ctx) {
  X3 = ctx;
  if (S3 && S3.el) S3.el.remove();
  S3 = null;
}
var aberto = () => !!S3;
function abre2() {
  const g = G2(), c = g.car;
  if (S3 || g.ed || c.mode === "fly" || c.mode === "boat" || X3.viaja()) {
    X3.toast("Aqui não dá para abrir a câmera agora.", 1400);
    return;
  }
  c.v = 0;
  if (g.ui.panel) X3.panel(null);
  S3 = { h: (c.h || 0) + (c.mode === "foot" ? 0.5 : 0.8), v: 0.16, d: c.mode === "foot" ? 13 : 24, y: 0, po: 0, fi: 0, mo: 1, P: /* @__PURE__ */ new Map(), nome: "" };
  g.foto = 1;
  g.camOv = cam2;
  g.ui.root.classList.add("vfoto");
  ui();
  X3.AU.sfx("join");
}
function cam2() {
  const g = G2();
  if (!S3) {
    g.camOv = null;
    return;
  }
  const c = g.car, cm = X3.W.cam, by = (c.mode === "foot" ? (c.py || 0) + 3.3 : c.obj.position.y + 2) + S3.y, h = S3.h, r = S3.d * Math.cos(S3.v), x = c.x + Math.cos(h) * r, z = c.z + Math.sin(h) * r, y = Math.max(by + Math.sin(S3.v) * S3.d, c.x < -2e4 ? 0.4 : X3.terrainH(x, z) + 0.5);
  cm.up.set(0, 1, 0);
  cm.position.set(x, y, z);
  cm.lookAt(c.x, by, c.z);
  if (Math.abs(cm.fov - 42) > 0.1) {
    cm.fov = 42;
    cm.updateProjectionMatrix();
  }
  c.v = 0;
  const w = g.meW;
  if (w && c.mode === "foot") {
    w.pose = PO[S3.po][0];
    w.visible = true;
    w.rotation.y = Math.PI / 2 - (S3.gira == null ? c.h : S3.gira);
  }
}
function ui() {
  const e = document.createElement("div");
  e.className = "fot";
  if (!document.getElementById("fotCSS")) {
    const s = document.createElement("style");
    s.id = "fotCSS";
    s.textContent = ".vfoto>*:not(.fot):not(.w3toast){display:none!important}.fot{position:absolute;inset:0;z-index:9;pointer-events:auto;touch-action:none;color:#fff;font-family:Nunito,Arial,sans-serif}.fot button{font-family:inherit;font-weight:800;border:0;pointer-events:auto}.fot .m{position:absolute;pointer-events:none;border:14px solid;border-bottom-width:44px;border-radius:4px;left:4%;right:4%;top:calc(66px + env(safe-area-inset-top));bottom:calc(226px + env(safe-area-inset-bottom))}.fot .m span{position:absolute;bottom:-34px;left:4px;right:4px;text-align:center;font-weight:900;font-size:13px}.fot .t{position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;display:flex;justify-content:space-between}.fot .t button{height:46px;padding:0 15px;border-radius:23px;background:#0b1c2cd0;color:#fff;font-size:14px}.fot .b{position:absolute;left:0;right:0;bottom:0;padding:8px 8px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#0b1c2c00,#0b1c2ce8 24%)}.fot .r{display:flex;gap:6px;overflow-x:auto;touch-action:pan-x;scrollbar-width:none;padding:3px 2px}.fot .r button{flex:0 0 auto;min-height:44px;padding:0 13px;border-radius:14px;background:#ffffff22;color:#fff;font-size:13px;touch-action:pan-x}.fot .r .on{background:#ffd34a;color:#2b1d14}.fot .c{display:flex;justify-content:center;align-items:center;gap:26px;margin-top:8px}.fot .c button{width:52px;height:52px;border-radius:26px;background:#ffffff26;font-size:23px;color:#fff}.fot .c .d{width:74px;height:74px;border-radius:37px;background:#fff;border:6px solid #ffffff80;background-clip:padding-box;box-shadow:0 0 0 3px #fff}.fot .v{position:absolute;inset:0;background:#0b1420f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;overflow:auto;touch-action:pan-y}.fot .v img{max-width:100%;max-height:62vh;border-radius:8px;-webkit-touch-callout:default}.fot .v p{margin:0;font-size:13.5px;opacity:.9;text-align:center}.fot .v div{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.fot .v button{min-height:48px;padding:0 18px;border-radius:24px;background:#ffd34a;color:#2b1d14;font-size:15px}.fot .v button.s{background:#ffffff26;color:#fff}.fot .g{display:grid!important;grid-template-columns:repeat(3,1fr);gap:6px;width:100%}.fot .g img{width:100%;aspect-ratio:4/5;object-fit:cover}";
    document.head.append(s);
  }
  S3.el = e;
  G2().ui.root.append(e);
  desenha();
  e.addEventListener("click", (q) => {
    const b = q.target.closest("[data-f]");
    if (!b) return;
    q.stopPropagation();
    acao(b.dataset.f, b.dataset.v);
  });
  const area = (q) => !q.target.closest("button,.r,.v");
  e.addEventListener("pointerdown", (q) => {
    if (!area(q)) return;
    try {
      e.setPointerCapture(q.pointerId);
    } catch (_) {
    }
    S3.P.set(q.pointerId, [q.clientX, q.clientY]);
    if (S3.P.size === 2) {
      const [a, b] = [...S3.P.values()];
      S3.pz = [Math.hypot(a[0] - b[0], a[1] - b[1]), S3.d, (a[1] + b[1]) / 2, S3.y];
    }
  });
  e.addEventListener("pointermove", (q) => {
    const o = S3.P.get(q.pointerId);
    if (!o) return;
    S3.P.set(q.pointerId, [q.clientX, q.clientY]);
    if (S3.P.size === 2) {
      const [a, b] = [...S3.P.values()];
      S3.d = cl3(S3.pz[1] * S3.pz[0] / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), 5, 70);
      S3.y = cl3(S3.pz[3] + ((a[1] + b[1]) / 2 - S3.pz[2]) * 0.02, -2.5, 9);
      return;
    }
    S3.h += (q.clientX - o[0]) * 8e-3;
    S3.v = cl3(S3.v + (q.clientY - o[1]) * 6e-3, -0.2, 1.3);
  });
  const up = (q) => {
    S3 && S3.P.delete(q.pointerId);
  };
  e.addEventListener("pointerup", up);
  e.addEventListener("pointercancel", up);
  e.addEventListener("wheel", (q) => {
    q.preventDefault();
    S3.d = cl3(S3.d * (q.deltaY > 0 ? 1.1 : 0.9), 5, 70);
  }, { passive: false });
}
function desenha() {
  const pe = G2().car.mode === "foot", L = S3.aba || (pe ? "po" : "fi"), B = { po: PO.map((q, i) => [`${q[1]} ${q[2]}`, i === S3.po]), fi: FI.map((q, i) => [q[0], i === S3.fi]), mo: MO.map((q, i) => [q[0], i === S3.mo]) }[L], el = S3.el, sc = el.querySelector(".op"), sl = sc ? sc.scrollLeft : 0;
  el.innerHTML = `${MO[S3.mo][1] ? `<div class="m" style="border-color:${MO[S3.mo][1]}"><span style="color:${S3.mo === 1 ? "#3a2a1c" : "#fff"}">Diga, Ordene, Germine!</span></div>` : ""}<div class="t"><button data-f="sai">✕ Sair</button><button data-f="album">🖼️ Álbum</button></div><div class="b"><div class="r">${(pe ? [["po", "🧍 Pose"]] : []).concat([["fi", "🎨 Filtro"], ["mo", "🖼️ Moldura"]]).map(([k, n]) => `<button class="${L === k ? "on" : ""}" data-f="aba" data-v="${k}">${n}</button>`).join("")}</div><div class="r op">${B.map(([n, on], i) => `<button class="${on ? "on" : ""}" data-f="${L}" data-v="${i}">${n}</button>`).join("")}</div><div class="c"><button data-f="vira" aria-label="Virar o personagem">↻</button><button class="d" data-f="tira" aria-label="Tirar foto"></button><button data-f="junta" aria-label="Chamar amigos para a foto">📣</button></div></div>`;
  const s2 = el.querySelector(".op");
  if (s2) s2.scrollLeft = sl;
  X3.W.R.domElement.style.filter = FI[S3.fi][1];
}
function acao(a, v) {
  if (a !== "tira") X3.AU.sfx("ui");
  if (a === "sai") return sai();
  if (a === "aba") S3.aba = v;
  else if (a === "po" || a === "fi" || a === "mo") S3[a] = +v;
  else if (a === "vira") {
    S3.gira = (S3.gira == null ? G2().car.h : S3.gira) + Math.PI / 4;
    return;
  } else if (a === "junta") return junta();
  else if (a === "tira") return tira();
  else if (a === "album") return album();
  else if (a === "volta") {
    S3.img = null;
  } else if (a === "rede") {
    const im = S3.img;
    sai();
    return X3.redePub(im);
  } else if (a === "salva") return salva();
  else if (a === "comp") return compartilha();
  else if (a === "ver") return ve(album0()[+v], +v);
  else if (a === "apaga") {
    const L = album0();
    L.splice(+v, 1);
    guarda(L);
    return album();
  }
  desenha();
}
function junta() {
  const c = G2().car, L = MR.todos().map((q) => ({ q, d: Math.hypot(q.w.position.x - c.x, q.w.position.z - c.z) })).filter((q) => q.d < 130 && !q.q.sai).sort((a, b) => a.d - b.d).slice(0, 4), h = S3.gira == null ? c.h : S3.gira, fx = Math.cos(h), fz = Math.sin(h);
  L.forEach(({ q }, i) => {
    const s = (i % 2 ? 1 : -1) * (3 + Math.floor(i / 2) * 2.8);
    q.w.position.set(c.x - fz * s - fx * 0.8, X3.terrainH(c.x, c.z) + 0.1, c.z + fx * s - fz * 0.8);
    q.oi = 0;
    q.tt = -30;
    q.w.rotation.y = Math.PI / 2 - h;
    q.foto = 1;
  });
  CA.chama(c.x + fx * 1.6 - fz * 2, c.z + fz * 1.6 + fx * 2, h);
  X3.toast(L.length ? `📣 ${L.map((q) => q.q.g.n).join(", ")} na foto!` : "Nenhum morador por perto. Chame mais gente na praça!", 1800);
}
function tira() {
  X3.AU.sfx("camera");
  const R4 = X3.W.R, cv = R4.domElement;
  X3.render();
  try {
    X3.foto9 && X3.foto9(X3.W.cam);
  } catch (e) {
    console.warn("foto", e);
  }
  const W = 1080, H3 = 1350, c = document.createElement("canvas"), m = MO[S3.mo][1], b = m ? 44 : 0, bb = m ? 128 : 0;
  c.width = W;
  c.height = H3;
  const g = c.getContext("2d", { willReadFrequently: true }), iw = W - b * 2, ih = H3 - b - (bb || b), k = Math.max(iw / cv.width, ih / cv.height), sw = iw / k, sh = ih / k;
  g.fillStyle = m || "#000";
  g.fillRect(0, 0, W, H3);
  g.imageSmoothingQuality = "high";
  g.drawImage(cv, (cv.width - sw) / 2, Math.max(0, (cv.height - sh) * 0.36), sw, sh, b, b, iw, ih);
  const F = FI[S3.fi][2];
  if (F) {
    const d = g.getImageData(b, b, iw, ih), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], q = a[i + 1], z = a[i + 2];
      a[i] = r * F[0] + q * F[1] + z * F[2];
      a[i + 1] = r * F[3] + q * F[4] + z * F[5];
      a[i + 2] = r * F[6] + q * F[7] + z * F[8];
    }
    g.putImageData(d, b, b);
  }
  g.textAlign = "center";
  g.font = "900 44px Nunito,Arial";
  if (m) {
    g.fillStyle = S3.mo === 1 ? "#3a2a1c" : "#fff";
    g.fillText("Diga, Ordene, Germine!", W / 2, H3 - 66);
    g.font = "700 25px Nunito,Arial";
    g.globalAlpha = 0.75;
    g.fillText("um jogo de Diorge Terra", W / 2, H3 - 28);
    g.globalAlpha = 1;
  } else {
    g.font = "800 26px Nunito,Arial";
    g.fillStyle = "#ffffffcc";
    g.fillText("Diga, Ordene, Germine! · Diorge Terra", W / 2, H3 - 26);
  }
  S3.img = c.toDataURL("image/jpeg", 0.9);
  const p = document.createElement("canvas");
  p.width = 432;
  p.height = 540;
  p.getContext("2d").drawImage(c, 0, 0, 432, 540);
  const L = album0();
  L.unshift(p.toDataURL("image/jpeg", 0.8));
  guarda(L.slice(0, 24));
  X3.H.xp(1);
  ve(S3.img);
}
var MEM = null;
var album0 = () => {
  if (MEM) return MEM;
  try {
    MEM = JSON.parse(localStorage.getItem(LS) || "[]");
  } catch (e) {
    MEM = [];
  }
  if (!Array.isArray(MEM)) MEM = [];
  return MEM;
};
var guarda = (L) => {
  MEM = L;
  for (let n = L.length; n > 0; n = n > 4 ? n - 4 : n - 1) {
    try {
      localStorage.setItem(LS, JSON.stringify(L.slice(0, n)));
      return;
    } catch (e) {
    }
  }
  try {
    if (!L.length) localStorage.removeItem(LS);
  } catch (e) {
  }
};
function ve(src, i) {
  if (!src) return;
  S3.img = src;
  S3.el.innerHTML = `<div class="v"><img alt="Sua foto" src="${src}"><div>${i == null ? '<button data-f="rede">📱 Publicar na Porteira</button>' : ""}<button data-f="comp"${i == null ? ' class="s"' : ""}>📤 Compartilhar</button><button data-f="salva">⬇️ Salvar</button>${i == null ? "" : `<button class="s" data-f="apaga" data-v="${i}">🗑️ Apagar</button>`}<button class="s" data-f="${i == null ? "volta" : "album"}">${i == null ? "📸 Outra foto" : "↩️ Álbum"}</button></div><p>Se o botão não salvar no seu aparelho, segure o dedo na foto e escolha Salvar imagem.</p></div>`;
}
function album() {
  const L = album0();
  S3.el.innerHTML = `<div class="v" style="justify-content:flex-start"><div style="width:100%;justify-content:space-between;align-items:center"><b style="font-size:19px">🖼️ Meu álbum · ${L.length}</b><button class="s" data-f="volta">✕ Fechar</button></div>${L.length ? `<div class="g">${L.map((q, i) => `<img data-f="ver" data-v="${i}" alt="Foto ${i + 1}" src="${q}">`).join("")}</div>` : "<p>Nenhuma foto ainda. Tire a primeira!</p>"}</div>`;
}
var blob = () => {
  const [h, b] = S3.img.split(","), a = atob(b), u = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i);
  return new Blob([u], { type: "image/jpeg" });
};
async function salva() {
  const b = blob(), n = "germine-" + Date.now() + ".jpg";
  try {
    if (window.claude && !window.claude.firebase && window.claude.use) {
      const d = await window.claude.use("downloads");
      if (d) {
        await d.save({ filename: n, data: b });
        X3.toast("⬇️ Foto salva!", 1400);
        return;
      }
    }
  } catch (e) {
    return;
  }
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = n;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  } catch (e) {
    X3.toast("Segure o dedo na foto para salvar.", 1800);
  }
}
async function compartilha() {
  const f = new File([blob()], "germine.jpg", { type: "image/jpeg" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: "Diga, Ordene, Germine!" });
      X3.MIev && X3.MIev("foto", 1);
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  salva();
}
function sai() {
  const g = G2();
  S3.el.remove();
  X3.W.R.domElement.style.filter = "";
  S3 = null;
  g.foto = 0;
  g.camOv = null;
  g.ui.root.classList.remove("vfoto");
  if (g.meW) {
    g.meW.pose = null;
  }
  g.placeH = null;
  MR.todos().forEach((q) => {
    if (q.foto) {
      q.foto = 0;
      q.k = "";
      q.tt = 0;
    }
  });
}
var fecha3 = () => {
  if (S3) {
    try {
      S3.el.remove();
      X3.W.R.domElement.style.filter = "";
    } catch (e) {
    }
  }
  S3 = null;
};
var dbg3 = () => ({ get S() {
  return S3;
}, acao, album0 });

// festas.js
var festas_exports = {};
__export(festas_exports, {
  FT: () => FT,
  agora: () => agora,
  build: () => build,
  cmd: () => cmd2,
  dbg: () => dbg5,
  fecha: () => fecha4,
  init: () => init4,
  jogando: () => jogando,
  padBtns: () => padBtns,
  step: () => step2
});
import * as THREE3 from "three";
import { KIT, kmesh, KM } from "./kit.js";
import { CORPO as CP } from "./geo.js";
import * as MR2 from "./moradores.js";
var X4 = null;
var S4 = null;
var G3 = () => X4.G;
var H2 = () => X4.H;
var P2 = () => X4.H.P();
var hyp2 = Math.hypot;
var R3 = Math.random;
var um = (a) => a[R3() * a.length | 0];
var btn2 = (x, t, c = "") => `<button class="${c}" data-a="ab" data-x="${x}">${t}</button>`;
var FT = [
  { k: "ano", n: "Ano Novo", e: "🎆", a: 0, b: 12, cor: ["#ffffff", "#ffe27a", "#e8f4ff"], d: "Roupa branca, fogos e um desejo para o ano.", com: [["🍇", "Uvas da sorte", 3, 40], ["🥂", "Suco de uva com gás", 4, 50]], pr: "🎆 Pedir um desejo" },
  { k: "carn", n: "Carnaval", e: "🎭", a: 40, b: 62, cor: ["#ff3f8f", "#ffd21f", "#2fd0ff", "#6a3ae0", "#35d060"], d: "Bloco na rua, confete e muita dança.", com: [["🍢", "Churrasquinho", 5, 80], ["🥥", "Água de coco", 3, 45]], pr: "🎊 Jogar confete" },
  { k: "joao", n: "São João", e: "🌽", a: 150, b: 182, cor: ["#d9402b", "#2f6fc8", "#ffc92a", "#2f9a4c", "#ff7a1a"], d: "Fogueira, bandeirinhas, quadrilha e milho quente.", com: [["🌽", "Milho cozido", 3, 55], ["🫔", "Pamonha", 4, 70], ["🍡", "Pé de moleque", 2, 35]], pr: "💌 Correio elegante" },
  { k: "colh", n: "Festa da Colheita", e: "🎃", a: 240, b: 264, cor: ["#e08a1a", "#c8502a", "#e8c040", "#7a9a3a"], d: "As maiores hortaliças da região e forró no terreiro.", com: [["🥧", "Torta de abóbora", 4, 75], ["🍲", "Caldo verde", 4, 80]], pr: "🏅 Mostrar minha colheita" },
  { k: "natal", n: "Natal", e: "🎄", a: 330, b: 360, cor: ["#d9302a", "#2f9a4c", "#ffffff", "#ffd34a"], d: "Árvore gigante, luzes e presentes escondidos.", com: [["🍞", "Rabanada", 3, 60], ["🍗", "Ceia completa", 7, 120]], pr: "🎁 Caçar presentes" }
];
var doy = () => {
  const d = X4.dados();
  const n = X4.H.hoje ? X4.H.hoje() : d && d.day || 1;
  return (Math.max(1, n) - 1) % 360;
};
var agora = () => {
  const d = doy();
  return FT.find((f) => d >= f.a && d < f.b) || null;
};
var prox = () => {
  const d = doy();
  return FT.map((f) => ({ f, em: (f.a - d + 360) % 360 })).filter((q) => q.em > 0).sort((a, b) => a.em - b.em)[0];
};
var D = () => {
  const p = P2();
  return p.fst = p.fst || { fi: 0, tr: {}, n: 0 };
};
function init4(ctx) {
  X4 = ctx;
  S4 = { f: null, an: [], t: 0, g: null, jogo: null, pres: [], v: null };
}
function build(root, pad, zona) {
  const v = X4.sitio("festa", 52, 120, 1130);
  if (!v) return;
  S4.v = v;
  zona(v.x - 58, v.z - 58, v.x + 58, v.z + 58);
  S4.root = root;
  const g = S4.g = new THREE3.Group();
  root.add(g);
  const bx = (w, h, d, c, x, y, z) => {
    const m = new THREE3.Mesh(new THREE3.BoxGeometry(w, h, d), X4.mat("ft" + c, { color: c, roughness: 0.85 }));
    m.position.set(v.x + x, y + h / 2, v.z + z);
    m.castShadow = h > 0.5;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }, kp = (n, x, z, s = 1, ry = 0, y = 0.3) => {
    if (!KIT[n]) return null;
    const m = kmesh(n);
    m.position.set(v.x + x, y, v.z + z);
    m.scale.setScalar(s);
    m.rotation.y = ry;
    g.add(m);
    return m;
  }, cir = (x, z, r) => G3().circ.push({ x: v.x + x, z: v.z + z, r, ab: 1 });
  const f = S4.f = agora();
  bx(104, 0.3, 104, f && f.k === "joao" ? "#c89a62" : "#d6c6a4", 0, 0, 0);
  const cx = (x, z, w, d) => G3().aabb.push({ x0: v.x + x - w / 2, x1: v.x + x + w / 2, z0: v.z + z - d / 2, z1: v.z + z + d / 2, ab: 1 });
  if (KIT.en_coreto) {
    kp("en_coreto", 0, -34, 2.6);
    cir(0, -34, 9);
  }
  for (const [a, b] of [[-46, -46], [46, -46], [-46, 46], [46, 46]]) {
    kp("arv" + (a > 0 ? 1 : 0), a, b, 1.4);
    cir(a, b, 1.5);
  }
  const C = f ? f.cor : ["#e8dcc0", "#c8b890"], band = [];
  const M4 = new THREE3.Object3D();
  for (let l = 0; l < 7; l++) for (let i = 0; i < 26; i++) {
    const x = -45 + i * 3.6, z = -24 + l * 11, y = 13.5 - Math.sin(i / 25 * Math.PI) * 3.4;
    band.push([x, y, z, (i + l) % C.length]);
  }
  if (f) {
    const gB = new THREE3.BufferGeometry();
    gB.setAttribute("position", new THREE3.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, -2.3, 0, -1, 0, 0, 1, -2.3, 0, 0, -1.6, 0, -1, 0, 0, 0, -1.6, 0, -1, -2.3, 0], 3));
    gB.computeVertexNormals();
    const im = new THREE3.InstancedMesh(gB, new THREE3.MeshLambertMaterial({ color: "#fff", side: THREE3.DoubleSide }), band.length), cc = new THREE3.Color();
    band.forEach(([x, y, z, c], i) => {
      M4.position.set(v.x + x, y, v.z + z);
      M4.rotation.set(0, 0, 0);
      M4.updateMatrix();
      im.setMatrixAt(i, M4.matrix);
      im.setColorAt(i, cc.set(C[c]));
    });
    im.computeBoundingSphere();
    im.userData.noMerge = 1;
    g.add(im);
    for (let l = 0; l < 7; l++) for (const s of [-1, 1]) {
      bx(0.6, 14, 0.6, "#8a5a34", s * 46, 0.3, -24 + l * 11);
      cir(s * 46, -24 + l * 11, 0.7);
    }
    const luz = new THREE3.InstancedMesh(new THREE3.SphereGeometry(0.34, 8, 6), new THREE3.MeshBasicMaterial({ color: "#ffe9a8" }), 7 * 13);
    let k = 0;
    for (let l = 0; l < 7; l++) for (let i = 0; i < 13; i++) {
      M4.position.set(v.x - 45 + i * 7.5, 13.9 - Math.sin(i / 12 * Math.PI) * 3.4, v.z - 24 + l * 11);
      M4.updateMatrix();
      luz.setMatrixAt(k++, M4.matrix);
    }
    luz.computeBoundingSphere();
    luz.userData.noMerge = 1;
    g.add(luz);
    [["pq_pip", -36, 40, 0], ["pq_sor", -18, 43, 1], ["pq_ham", 18, 43, 2], ["pq_lem", 36, 40, 3]].forEach(([n, x, z, i]) => {
      const m = kp(n, x, z, 1.5, Math.PI);
      if (!m) {
        bx(9, 5, 6, C[i % C.length], x, 0.3, z);
      }
      cx(x, z, 11, 8);
    });
    monta(f, g, bx, kp, cir, v);
  }
  X4.label(root, v.x, 25, v.z - 34, f ? f.e : "🎪", f ? f.n : "Terreirão de Festas", f ? f.d : `próxima: ${prox().f.n}, em ${prox().em} dias`, 1.4);
  pad(root, v.x, v.z + 26, "festa", f ? f.n : "Terreirão de Festas", f ? f.e : "🎪", (f ? f.e : "🎪") + " FESTA", "#ff8ad8", "🎉 Festas", { w: 22, r: 13 });
}
var veste = (k, i) => k === "joao" ? { tipo: i % 2 ? "Mulher de vestido" : "Fazendeiro" } : k === "carn" ? { tipo: um(["Palhaço", "DJ", "Punk", "Hippie", "Menina princesa", "Banhista", "Festa"]) } : k === "natal" ? { tipo: um(["Inverno", "Inverno mulher", "Vovó", "Menino", "Menina"]) } : k === "colh" ? { tipo: um(["Agricultora", "Peão", "Vaqueira", "Fazendeiro"]) } : { tipo: um(["Verão", "Casual listrado", "Vestido longo"]) };
function monta(f, g, bx, kp, cir, v) {
  S4.an = [];
  S4.pares = [];
  const n = 22;
  for (let i = 0; i < n; i++) {
    const o = veste(f.k, i), w = X4.walker(S4.root, f.k === "ano" ? "#ffffff" : f.cor[i % f.cor.length], o);
    w.pose = f.k === "joao" ? null : "dance";
    w.bal = f.k === "carn" && i % 5 === 0 ? f.cor[i % 5] : null;
    S4.pares.push({ w, i, a: Math.floor(i / 2) / (n / 2) * 6.283, s: i % 2 });
  }
  if (f.k === "joao") {
    const q = kp("ju_fogueira", 0, 0, 3.2);
    cir(0, 0, 5);
    S4.fogo = [v.x, 4, v.z];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.28;
      kp("le_fardo", Math.cos(a) * 38, Math.sin(a) * 20 + 4, 1.2, a);
      cir(Math.cos(a) * 38, Math.sin(a) * 20 + 4, 2.4);
    }
  }
  if (f.k === "natal") {
    kp("na_arvore", 0, 0, 5.2);
    cir(0, 0, 7);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.28;
      kp("na_presente", Math.cos(a) * 10, Math.sin(a) * 10, 1.6 + i % 3 * 0.5, a);
    }
  }
  if (f.k === "colh") {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.28, r = 7 + i % 3 * 1.6, m = kp("c_abobora_3", Math.cos(a) * r, Math.sin(a) * r, 2.4 + i % 4 * 0.7, a);
    }
    kp("le_fardo", 0, 0, 2.2);
    cir(0, 0, 9);
    for (let i = 0; i < 5; i++) kp("en_espantalho", -30 + i * 15, 14, 1.5, i);
  }
  if (f.k === "carn") {
    const t = new THREE3.Group();
    t.userData.noMerge = 1;
    const b2 = (w, h, d, c, x, y, z) => {
      const m = new THREE3.Mesh(new THREE3.BoxGeometry(w, h, d), new THREE3.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      m.position.set(x, y, z);
      m.castShadow = true;
      m.userData.noMerge = 1;
      t.add(m);
    };
    b2(22, 6, 8, "#ff3f8f", 0, 4.2, 0);
    b2(22.4, 1, 8.4, "#ffd21f", 0, 7.4, 0);
    b2(5, 5, 7.4, "#6a3ae0", 13, 3.8, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b2(3.6, 4.4, 0.5, i % 2 ? "#1b1c20" : "#2fd0ff", -8 + i * 5, 4.4, s * 4.2);
    b2(22, 0.5, 8, "#fff", 0, 14.6, 0);
    for (const x of [-10, 10]) for (const z of [-3.6, 3.6]) b2(0.4, 7, 0.4, "#d8d8dc", x, 11, z);
    G3().root.add(t);
    S4.trio = t;
    S4.band = [0, 1, 2].map((i) => {
      const w = X4.walker(S4.root, f.cor[i], { tipo: ["Cantora", "Músico", "DJ"][i] });
      w.pose = i ? "dance" : "cheer";
      return w;
    });
  }
  if (f.k === "ano") {
    kp("en_fonte", 0, 0, 2.4);
    cir(0, 0, 7);
  }
}
function step2(dt, t) {
  if (!S4 || !S4.v) return;
  const c = G3().car, v = S4.v, d = hyp2(v.x - c.x, v.z - c.z);
  S4.t += dt;
  if (S4.jogo) ritmo(dt);
  if (!S4.f) return;
  const f = S4.f;
  if (d > 420) return;
  const T = S4.t;
  for (const q of S4.pares) {
    const w = q.w;
    let x, z, a;
    if (f.k === "joao") {
      const u = q.a + T * 0.28, r = 19 + (q.s ? 2.4 : -2.4) + Math.sin(T * 0.9) * 2.2;
      x = Math.cos(u) * r;
      z = Math.sin(u) * r;
      a = -u;
    } else if (f.k === "carn" && S4.trio) {
      const u = T * 0.1 - 0.35 - q.i * 0.028, r = 27 + q.i % 4 * 2.6 - 4;
      x = Math.cos(u) * r;
      z = Math.sin(u) * r + 2;
      a = -u;
    } else {
      const r = 15 + q.i % 3 * 5, u = q.a + Math.sin(T * 0.3 + q.i) * 0.15;
      x = Math.cos(u) * r;
      z = Math.sin(u) * r + 2;
      a = Math.PI + Math.PI / 2 - u;
    }
    w.position.set(v.x + x, 0.32, v.z + z);
    w.rotation.y = a;
  }
  if (S4.trio) {
    const u = T * 0.1, x = v.x + Math.cos(u) * 27, z = v.z + Math.sin(u) * 27 + 2;
    S4.trio.position.set(x, 0.3, z);
    S4.trio.rotation.y = -u - Math.PI / 2;
    S4.band.forEach((w, i) => {
      const k = -5 + i * 5;
      w.position.set(x + Math.cos(u + Math.PI / 2) * k, 8.2, z + Math.sin(u + Math.PI / 2) * k);
      w.rotation.y = -u + Math.PI / 2;
    });
    if (d < 200 && R3() < dt * 14) X4.emit(x + (R3() - 0.5) * 20, 16, z + (R3() - 0.5) * 20, 3, um(f.cor), 0, 3, 0, 12, 2.6, 5);
  }
  if (S4.fogo && d < 220 && R3() < dt * 22) X4.emit(S4.fogo[0], S4.fogo[1], S4.fogo[2], 2, um(["#ffb02a", "#ff6a1a", "#ffe27a"]), 0, 9, 0, 3.4, 1.1, -5);
  if ((f.k === "ano" || f.k === "natal") && d < 300 && R3() < dt * (f.k === "ano" ? 0.9 : 0.25)) {
    const x = v.x + (R3() - 0.5) * 90, z = v.z + (R3() - 0.5) * 90, y = 38 + R3() * 20, cr = um(["#ff5a7a", "#ffd34a", "#4ac0ff", "#7aff8a", "#ffffff"]);
    X4.emit(x, y, z, 34, cr, 0, 2, 0, 30, 1.7, 9);
    if (d < 160) X4.AU.sfx("pop", 0.6);
  }
  S4.pres = S4.pres.filter((q) => {
    q.m.rotation.y = t;
    if (hyp2(q.x - c.x, q.z - c.z) < 4 && c.mode === "foot") {
      G3().root.remove(q.m);
      X4.AU.sfx("pickup");
      ganhaF(2);
      X4.toast(`🎁 Presente! Faltam ${S4.pres.length - 1}.`, 1300);
      if (S4.pres.length === 1) {
        X4.mochila("presente");
        ganhaF(5);
        X4.toast("🎄 Achou todos! +5 fichas e uma lembrancinha.", 2400);
      }
      return false;
    }
    return true;
  });
}
var ganhaF = (n) => {
  D().fi += n;
  H2().xp(2);
};
function comecaR() {
  const g = G3();
  if (S4.jogo) return;
  const u = g.ui.root, e = document.createElement("div");
  e.className = "rit";
  if (!document.getElementById("ritCSS")) {
    const s = document.createElement("style");
    s.id = "ritCSS";
    s.textContent = ".rit{position:absolute;inset:0;z-index:9;pointer-events:auto;touch-action:none;background:linear-gradient(#0000 40%,#0b1c2ccc 72%);font-family:Nunito,Arial,sans-serif;color:#fff}.rit .h{position:absolute;top:calc(14px + env(safe-area-inset-top));left:0;right:0;text-align:center;font-weight:900;font-size:22px;text-shadow:0 2px 6px #000}.rit .l{position:absolute;left:12px;right:12px;bottom:calc(20px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.rit .l button{height:86px;border-radius:20px;border:4px solid #fff;font-size:34px;color:#fff;touch-action:none}.rit .l button.ok{filter:brightness(1.5)}.rit i{position:absolute;width:calc((100% - 48px)/4);height:54px;border-radius:16px;font-style:normal;display:grid;place-items:center;font-size:26px;left:0;top:0;will-change:transform}";
    document.head.append(s);
  }
  const CR = ["#e0402f", "#2f7fe0", "#e0a01a", "#2f9a4c"], ST = ["⬅️", "⬇️", "⬆️", "➡️"];
  e.innerHTML = `<div class="h"></div><div class="l">${ST.map((q, i) => `<button data-i="${i}" style="background:${CR[i]}">${q}</button>`).join("")}</div>`;
  u.append(e);
  const N = [];
  let t = 2;
  for (let i = 0; i < 34; i++) {
    N.push({ t, i: R3() * 4 | 0 });
    t += i < 10 ? 0.72 : i < 22 ? 0.56 : 0.46;
  }
  S4.jogo = { e, N, t: 0, p: 0, c: 0, m: 0, fim: t + 1.2, CR, ST };
  if (g.car.mode !== "foot") X4.footOn();
  const w = g.meW;
  if (w) w.pose = "dance";
  g.car.v = 0;
  e.addEventListener("pointerdown", (q) => {
    const b = q.target.closest("[data-i]");
    if (!b) return;
    q.preventDefault();
    bate2(+b.dataset.i, b);
  });
  X4.panel(null);
  u.classList.add("vfala");
}
var ESC = [0, 4, 7, 12, 9, 7, 5, 4];
function bate2(i, b) {
  const J = S4.jogo, n = J.N.find((q) => !q.f && q.i === i && Math.abs(q.t - J.t) < 0.24);
  b.classList.add("ok");
  setTimeout(() => b.classList.remove("ok"), 110);
  if (!n) {
    J.c = 0;
    X4.AU.sfx("tap");
    return;
  }
  const e = Math.abs(n.t - J.t);
  n.f = 1;
  J.c++;
  J.m = Math.max(J.m, J.c);
  J.p += (e < 0.09 ? 3 : e < 0.16 ? 2 : 1) + Math.floor(J.c / 8);
  X4.AU.sfx("nota", ESC[J.c % 8]);
  if (n.el) n.el.remove();
  X4.vibra && X4.vibra(12);
}
function ritmo(dt) {
  const J = S4.jogo;
  J.t += dt;
  const r = J.e.getBoundingClientRect(), y1 = r.height - 63 - 27 - (parseFloat(getComputedStyle(J.e.querySelector(".l")).bottom) - 20 || 0), w = (r.width - 48) / 4;
  for (const n of J.N) {
    if (n.f) continue;
    const d = n.t - J.t;
    if (d > 1.6) break;
    if (d < -0.24) {
      n.f = 1;
      J.c = 0;
      if (n.el) n.el.remove();
      continue;
    }
    if (!n.el) {
      n.el = document.createElement("i");
      n.el.textContent = J.ST[n.i];
      n.el.style.background = J.CR[n.i];
      J.e.append(n.el);
    }
    n.el.style.transform = `translate(${12 + n.i * (w + 8)}px,${y1 - d / 1.6 * y1}px)`;
  }
  J.e.querySelector(".h").textContent = `🕺 ${J.p} pontos${J.c > 3 ? ` · ${J.c} seguidas!` : ""}`;
  if (J.t > J.fim) {
    J.e.remove();
    S4.jogo = null;
    G3().ui.root.classList.remove("vfala");
    const wv = G3().meW;
    if (wv) wv.pose = null;
    const f = Math.min(12, Math.floor(J.p / 9)), d = D();
    ganhaF(f);
    const rec = J.p > (d.rec || 0);
    if (rec) d.rec = J.p;
    H2().xp(6);
    X4.AU.sfx("cheer");
    CP.descansa(-6);
    X4.panel(`<h3>🕺 ${J.p} pontos!</h3><p class="pm">${rec ? "🏅 Seu novo recorde!" : `Recorde: ${d.rec || 0}`} · maior sequência: ${J.m}</p><div class="pc"><b>🎟️ +${f} fichas</b>${btn2("fsdan", "🔁 Dançar de novo")}${btn2("fsmenu", "🎪 Voltar à festa", "alt2")}</div>`);
    H2().save();
  }
}
var PREM = [["fogos", "🎆", "Fogos de artifício", 6], ["urso", "🧸", "Ursinho", 8], ["buque", "💐", "Buquê de flores", 8], ["bolhas", "🫧", "Bolhas de sabão", 5], ["cristal", "💎", "Cristal", 18], ["joia", "🏆", "Estatueta de cristal", 40]];
function menu() {
  const f = S4.f, d = D();
  if (!f) {
    const L = FT.map((q) => ({ q, em: (q.a - doy() + 360) % 360 })).sort((a, b) => a.em - b.em);
    X4.panel(`<h3>🎪 Terreirão de Festas</h3><p class="pm">Hoje está tranquilo. Veja o que vem por aí:</p>${L.map(({ q, em }) => `<div class="pc"><b>${q.e} ${q.n}</b><small>em ${em} dia${em === 1 ? "" : "s"} do jogo · ${q.d}</small></div>`).join("")}<div class="pc">${btn2("fsdan", "🕺 Ensaiar a dança")}</div>`);
    return;
  }
  X4.panel(`<h3>${f.e} ${f.n}</h3><p class="pm">${f.d}</p><p style="font-weight:900;margin:4px 0">🎟️ ${d.fi} fichas · acaba em ${f.b - doy()} dia${f.b - doy() === 1 ? "" : "s"}</p><div class="pc"><b>🕺 Dançar no ritmo</b><small>Toque na seta quando ela chegar embaixo. Vale fichas.</small>${btn2("fsdan", "Dançar")}</div><div class="pc"><b>${f.pr}</b><small>${{ ano: "Uma vez por dia. Vai que realiza?", carn: "Alegra todo mundo em volta.", joao: "Mande um recadinho e fique mais amigo de alguém.", colh: "Sua fazenda disputa com as da região.", natal: "Cinco presentes escondidos no terreirão." }[f.k]}</small>${btn2("fsesp", f.pr.slice(3), "alt2")}</div><div class="pc"><b>🍽️ Barraca de comida</b>${f.com.map((q, i) => btn2("fscom|" + i, `${q[0]} ${q[1]} · 💰${q[2]}`, "alt2")).join("")}</div><div class="pc"><b>🎟️ Trocar fichas</b>${PREM.map((q, i) => btn2("fsprm|" + i, `${q[1]} ${q[2]} · ${q[3]} fichas`, d.fi < q[3] ? "dim" : "")).join("")}</div>`);
}
var padBtns = (p) => p.ab === "festa" ? btn2("fsmenu", S4.f ? `${S4.f.e} Entrar na festa` : "🎪 Ver o calendário de festas", "job") : "";
function cmd2(x) {
  if (!S4 || !/^fs(menu|dan|esp|com|prm|corr)/.test(x)) return false;
  const [a, b] = x.split("|"), f = S4.f, d = D();
  G3().placeH = null;
  const hj = X4.H.hoje();
  switch (a) {
    case "fsmenu":
      menu();
      break;
    case "fsdan":
      comecaR();
      break;
    case "fscom": {
      const q = f && f.com[+b];
      if (!q) break;
      if (!H2().charge(q[2], q[1])) {
        X4.toast(`Falta dinheiro (💰${q[2]})`, 1200);
        break;
      }
      G3().car.en = Math.min(240, (G3().car.en || 0) + q[3]);
      X4.AU.sfx("heal");
      X4.toast(`${q[0]} ${q[1]}: que delícia!`, 1300);
      break;
    }
    case "fsprm": {
      const q = PREM[+b];
      if (d.fi < q[3]) {
        X4.toast(`Faltam ${q[3] - d.fi} fichas. Dance mais!`, 1500);
        break;
      }
      d.fi -= q[3];
      X4.mochila(q[0]);
      X4.AU.sfx("buy");
      X4.toast(`${q[1]} ${q[2]} na mochila!`, 1500);
      menu();
      break;
    }
    case "fsesp": {
      if (!f) break;
      const c = G3().car;
      if (f.k === "natal") {
        if (S4.pres.length) {
          X4.toast(`Ainda faltam ${S4.pres.length} presentes.`, 1400);
          X4.panel(null);
          break;
        }
        if (d.nd === hj) {
          X4.toast("Os presentes de hoje já foram achados.", 1600);
          break;
        }
        d.nd = hj;
        for (let i = 0; i < 5; i++) {
          const an = i * 1.3 + R3(), r = 24 + R3() * 20, m = KIT.na_presente ? kmesh("na_presente") : new THREE3.Mesh(new THREE3.BoxGeometry(2, 2, 2), KM);
          const x2 = S4.v.x + Math.cos(an) * r, z2 = S4.v.z + Math.sin(an) * r;
          m.position.set(x2, 0.4, z2);
          m.scale.setScalar(1.5);
          m.userData.noMerge = 1;
          G3().root.add(m);
          S4.pres.push({ m, x: x2, z: z2 });
        }
        X4.panel(null);
        X4.toast("🎁 Cinco presentes escondidos pelo terreirão. Vá a pé!", 2400);
        break;
      }
      if (f.k === "joao") {
        X4.panel(`<h3>💌 Correio elegante</h3><p class="pm">Para quem vai o recadinho? Custa 💰2.</p>${MR2.GENTE.map((g) => `<div class="pc" style="padding:5px">${btn2("fscorr|" + g.id, `${g.e} ${g.n}`, "alt2")}</div>`).join("")}`);
        break;
      }
      if (f.k === "carn") {
        for (let i = 0; i < 6; i++) X4.emit(c.x, (c.py || 0) + 7, c.z, 22, f.cor[i % 5], 0, 14, 0, 18, 2.2, 14);
        X4.AU.sfx("cheer");
        if (G3().meW) G3().meW.pose = "cheer";
        setTimeout(() => {
          if (G3() && G3().meW && G3().meW.pose === "cheer") G3().meW.pose = null;
        }, 2500);
        X4.panel(null);
        if (d.cd !== hj) {
          d.cd = hj;
          ganhaF(3);
          X4.toast("🎊 +3 fichas!", 1200);
        }
        break;
      }
      if (d.xd === hj) {
        X4.toast("Só uma vez por dia. Volte amanhã!", 1500);
        break;
      }
      d.xd = hj;
      if (f.k === "ano") {
        const v = 10 + (R3() * 50 | 0);
        H2().ganha(v, "Desejo de Ano Novo");
        ganhaF(3);
        X4.AU.sfx("title");
        X4.toast(`🎆 Seu desejo deu sorte: 💰${v}!`, 2200);
      } else {
        const n = Math.min(100, X4.H.colh()), lg = n > 80 ? 1 : n > 40 ? 2 : n > 12 ? 3 : 0;
        ganhaF([2, 15, 9, 6][lg]);
        X4.AU.sfx(lg ? "cheer" : "check");
        X4.toast(lg ? `🏅 ${lg}º lugar na feira! +${[2, 15, 9, 6][lg]} fichas` : "Colha mais na fazenda para disputar. +2 fichas pela participação.", 2600);
      }
      menu();
      break;
    }
    case "fscorr": {
      if (d.co === hj) {
        X4.toast("O carteiro da festa só passa uma vez por dia.", 1600);
        break;
      }
      if (!H2().charge(2, "Correio elegante")) {
        X4.toast("Falta dinheiro (💰2)", 1100);
        break;
      }
      d.co = hj;
      MR2.dbg().ganhaA(b, 40);
      X4.AU.sfx("cheer");
      X4.toast("💌 Recado entregue! A amizade cresceu.", 2e3);
      X4.panel(null);
      break;
    }
  }
  return true;
}
var jogando = () => !!(S4 && S4.jogo);
var fecha4 = () => {
  if (S4 && S4.jogo) S4.jogo.e.remove();
  S4 = null;
};
var dbg5 = () => ({ S: S4, FT, agora, doy, comecaR, menu });
export {
  futebol_exports as FB,
  foto_exports as FO,
  festas_exports as FS,
  saude_exports as SD
};
