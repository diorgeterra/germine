/* =========================================================
   ICONIZADOS — bichos articulados da vila.
   Lobo e gato preto: esqueleto 2D em silhueta (quadris, ombros,
   pernas de dois ossos com IK, pescoço, cabeça e cauda), andando
   no passo de 4 tempos dos quadrúpedes: traseira esquerda →
   dianteira esquerda → traseira direita → dianteira direita, com
   três patas no chão a cada instante. O corpo sobe e desce duas
   vezes por ciclo, a cabeça compensa e a cauda segue o quadril
   com atraso. Paradas para farejar, olhar e uivar à noite.
   Corvos e morcegos: asas de dois segmentos com onda de batida,
   planeio e inclinação nas curvas.
   Criado por Diorge Terra.
   ========================================================= */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const smooth = t => t * t * (3 - 2 * t);
  const shape = (pts, curve) => { const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const [x, y, cx, cy] = pts[i]; cx != null ? s.quadraticCurveTo(cx, cy, x, y) : s.lineTo(x, y); } return new T.ShapeGeometry(s, 6); };
  const capsule = (len, r0, r1) => shape([[-r0, 0], [-r1, -len], [0, -len - r1, -r1, -len - r1 * .9], [r1, -len, r1, -len - r1 * .9], [r0, 0], [-r0, 0, 0, r0 * 1.2]]);

  /* ---------- tipos ---------- */
  const KINDS = {
    wolf: {
      body: [[-1.02, 1.0], [-.55, 1.12, -.8, 1.12], [.15, 1.12, -.2, 1.15], [.5, 1.2, .36, 1.13], [.6, 1.32], [.64, 1.27], [.71, 1.4], [.75, 1.35], [.82, 1.5], [.88, 1.47], [1.02, 1.34, .98, 1.5], [.94, 1.0, 1.06, 1.12], [.86, .82], [.8, .74], [.72, .74], [.58, .62, .72, .62], [.3, .68], [.25, .63], [.12, .72], [-.15, .78, 0, .7], [-.72, .78, -.42, .86], [-1.06, .9, -.95, .76], [-1.02, 1.0]],
      head: [[-.12, 0], [-.1, .14], [-.06, .4], [.06, .17], [.11, .38], [.2, .14], [.34, .08, .27, .13], [.62, .01, .48, .06], [.67, -.05], [.6, -.1], [.32, -.16, .46, -.15], [.02, -.17, .14, -.2], [-.12, 0, -.12, -.1]],
      headAt: [.93, 1.4], headRest: 0,
      tail: [[0, .06], [-.28, .0, -.15, .07], [-.52, -.3, -.45, -.08], [-.64, -.62], [-.48, -.52, -.6, -.6], [-.28, -.24, -.36, -.4], [0, -.07, -.12, -.1], [0, .06]], tailAt: [-.98, 1.0], tailRest: 0,
      legs: { front: [.66, .92], back: [-.74, .92], a: .48, b: .46, r0: .14, r1: .055 }, stride: .62, lift: .16, col: '#000000', far: '#080809',
    },
    cat: {
      body: [[-.56, .6], [-.2, .68, -.42, .7], [.25, .63, .02, .66], [.45, .67], [.55, .8, .5, .76], [.64, .7, .63, .8], [.52, .5, .62, .56], [0, .48, .26, .44], [-.45, .5, -.25, .5], [-.6, .58, -.6, .5], [-.56, .6]],
      head: [[-.06, 0], [-.08, .1], [-.06, .27], [.05, .15], [.14, .15], [.2, .28], [.22, .11], [.29, .02, .27, .08], [.24, -.06], [.06, -.09, .16, -.1], [-.06, 0, -.07, -.06]],
      headAt: [.6, .8], headRest: 0,
      tail: [[0, .025], [-.18, .18, -.12, .04], [-.16, .52, -.27, .36], [-.04, .64, -.12, .68], [-.02, .6], [-.11, .5, -.05, .56], [-.12, .2, -.2, .36], [0, -.025, -.06, .02], [0, .025]], tailAt: [-.56, .6], tailRest: 0,
      legs: { front: [.42, .53], back: [-.44, .55], a: .28, b: .27, r0: .075, r1: .035 }, stride: .36, lift: .09, col: '#000000', far: '#080809',
    },
  };

  function makeRig(kind) {
    const K = KINDS[kind], g = new T.Group(), root = new T.Group(); g.add(root);
    const mat = new T.MeshBasicMaterial({ color: K.col, side: T.DoubleSide, fog: false }), matF = new T.MeshBasicMaterial({ color: K.far, side: T.DoubleSide, fog: false });
    root.add(new T.Mesh(shape(K.body), mat));
    const head = new T.Group(); head.position.set(K.headAt[0], K.headAt[1], .02); root.add(head); head.add(new T.Mesh(shape(K.head), mat));
    const neck = head; // a cabeça gira no alto do pescoço
    const tail = new T.Group(); tail.position.set(K.tailAt[0], K.tailAt[1], -.01); root.add(tail);
    const tail2 = new T.Group(); tail.add(tail2); tail2.add(new T.Mesh(shape(K.tail), mat));
    const legs = [];
    // ordem do passo de 4 tempos: TE, DE, TD, DD (fases 0, .25, .5, .75)
    [['back', 0, 1], ['front', .25, 1], ['back', .5, 0], ['front', .75, 0]].forEach(([w, off, near]) => {
      const L = K.legs, at = L[w], hip = new T.Group(); hip.position.set(at[0] + (near ? 0 : -.05), at[1], near ? .03 : -.03); root.add(hip);
      const m = near ? mat : matF, up = new T.Mesh(capsule(L.a, L.r0 * (w === 'back' ? 1.3 : 1), L.r1 * 1.5), m); hip.add(up);
      const knee = new T.Group(); knee.position.y = -L.a; hip.add(knee); knee.add(new T.Mesh(capsule(L.b, L.r1 * 1.45, L.r1), m));
      const paw = new T.Mesh(shape([[-L.r1, 0], [L.r1 * 2.4, 0, L.r1 * 2.2, L.r1 * 1.4], [L.r1 * 2.2, -L.r1 * .9], [-L.r1, -L.r1 * .9], [-L.r1, 0]]), m); paw.position.set(0, -L.b, 0); knee.add(paw);
      legs.push({ hip, knee, paw, w, off, sign: w === 'front' ? 1 : -1, near });
    });
    return { g, root, neck, head, tail, tail2, legs, K, kind };
  }

  // IK de dois ossos no plano: devolve ângulos do osso de cima e de baixo
  function ik(dx, dy, a, b, sign) {
    const d = Math.min(a + b - 1e-3, Math.max(.05, Math.hypot(dx, dy)));
    const base = Math.atan2(dy, dx), c = (a * a + d * d - b * b) / (2 * a * d), al = Math.acos(Math.max(-1, Math.min(1, c)));
    const th1 = base + sign * al; const kx = Math.cos(th1) * a, ky = Math.sin(th1) * a; const th2 = Math.atan2(dy - ky, dx - kx);
    // os ossos apontam para -y no repouso: converte ângulo do vetor em rotação z
    return [th1 + Math.PI / 2, th2 - th1];
  }

  // pose do ciclo: p = fase do passo (0..1), mv = 0 parado … 1 andando
  function pose(R, p, mv, look, howl, t) {
    const K = R.K, L = K.legs, duty = .68;
    const bob = Math.cos(p * TAU * 2) * .035 * mv, pitch = Math.sin(p * TAU) * .025 * mv;
    R.root.position.y = bob; R.root.rotation.z = pitch; const root0 = pitch;
    R.legs.forEach(l => {
      let q = ((p + l.off) % 1 + 1) % 1, fx, fy;
      if (q < duty) { fx = K.stride * (.5 - q / duty); fy = 0; }
      else { const s = smooth((q - duty) / (1 - duty)); fx = K.stride * (-.5 + s); fy = Math.sin(Math.PI * s) * K.lift * (l.w === 'front' ? 1.15 : .9); }
      fx *= mv; fy *= mv;
      const hipY = (l.w === 'front' ? L.front[1] : L.back[1]) + bob;
      const [r1, r2] = ik(fx + (l.w === 'front' ? .04 : -.02), -(hipY - .02) + fy, L.a, L.b, l.sign);
      l.hip.rotation.z = r1; l.knee.rotation.z = r2; l.paw.rotation.z = -(r1 + r2) - root0;
    });
    // cabeça: compensa a subida do corpo; olha, fareja ou uiva
    const nod = -Math.cos(p * TAU * 2) * .06 * mv;
    const sniff = look === 'sniff' ? -.55 + Math.sin(t * 9) * .05 : 0, turn = look === 'look' ? Math.sin(t * 1.3) * .25 : 0;
    const hw = howl || 0;
    R.head.rotation.z = lerp(K.headRest + nod + sniff * .8 + turn * .4, .85, hw);
    // cauda: segue o quadril com atraso e balança
    const lag = Math.sin((p - .18) * TAU * 2) * .12 * mv + Math.sin(t * (R.kind === 'cat' ? 1.6 : 2.2)) * .06;
    R.tail.rotation.z = K.tailRest + lag + (R.kind === 'cat' ? Math.sin(t * .9) * .25 : 0) - hw * .2;
    R.tail2.rotation.z = lag * .8;
  }

  /* ---------- bichos que andam pela vila ---------- */
  const CR = window.CREATURES = { list: [], birds: [] };
  CR.addWalker = function (sc, kind, path, opt) {
    opt = opt || {}; const R = makeRig(kind); R.g.scale.setScalar(opt.scale || 1); sc.add(R.g);
    const len = Math.hypot(path[1][0] - path[0][0], path[1][2] - path[0][2]);
    const w = Object.assign({ R, path, len, u: Math.random() * .6, dir: 1, speed: opt.speed || (kind === 'cat' ? .9 : 1.25), p: 0, mv: 1, state: 'walk', st: 0, hide: opt.hide || 0, roof: !!opt.roof, vis: true, howlT: 0 }, opt);
    CR.list.push(w); return w;
  };
  CR.update = function (dt, t, cam, night, onHowl) {
    const camR = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    CR.list.forEach(w => {
      if (w.hideT > 0) { w.hideT -= dt; w.R.g.visible = false; return; }
      w.R.g.visible = true; w.st -= dt;
      const sc = w.R.g.scale.y, stride = w.R.K.stride * sc;
      if (w.state === 'walk') {
        w.mv = Math.min(1, w.mv + dt * 2);
        const v = w.speed * sc * w.mv; w.u += w.dir * v * dt / w.len;
        w.p = (w.p + v * dt / (stride / .68)) % 1;
        if (w.u >= 1 || w.u <= 0) { w.u = Math.max(0, Math.min(1, w.u)); w.state = 'idle'; w.st = rnd(1.5, 3.5); w.look = Math.random() < .5 ? 'sniff' : 'look'; if (night && Math.random() < .45) { w.state = 'howl'; w.st = 3.6; onHowl && onHowl(w); } }
        else if (Math.random() < dt * .05) { w.state = 'idle'; w.st = rnd(1.2, 2.6); w.look = Math.random() < .6 ? 'sniff' : 'look'; }
      } else {
        w.mv = Math.max(0, w.mv - dt * 2.5); if (w.mv > 0) w.p = (w.p + dt * .6) % 1; // termina o passo devagar
        if (w.st <= 0) {
          if (w.u >= 1 || w.u <= 0) { w.dir = w.u >= 1 ? -1 : 1; if (w.roof || Math.random() < .3) { w.hideT = w.hide || rnd(8, 22); } }
          w.state = 'walk'; w.look = null;
        }
      }
      w.howl = lerp(w.howl || 0, w.state === 'howl' && w.st < 3.3 && w.st > .4 ? 1 : 0, Math.min(1, dt * 4));
      pose(w.R, w.p, w.mv, w.state === 'walk' ? null : w.look, w.howl, t + (w.seed || 0));
      const [a, b] = w.path, u = w.u, g = w.R.g;
      g.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
      g.lookAt(cam.position.x, g.position.y, cam.position.z);
      const dir = ((b[0] - a[0]) * camR.x + (b[2] - a[2]) * camR.z) * w.dir; g.scale.x = (dir < 0 ? -1 : 1) * Math.abs(g.scale.y);
    });
  };

  /* ---------- corvos e morcegos ---------- */
  function wingGeo(len, chord, tip) { return shape([[0, chord * .5], [len, chord * .5 * tip], [len * 1.05, 0], [len, -chord * .4 * tip], [0, -chord * .5]]); }
  CR.addBird = function (sc, kind, o) {
    const bat = kind === 'bat', g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#000000', side: T.DoubleSide });
    const body = new T.Mesh(new T.SphereGeometry(.18, 8, 6), m); body.scale.set(1, .8, bat ? 1.4 : 2.4); g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(.12, 8, 6), m); head.position.z = bat ? .26 : .42; g.add(head);
    if (!bat) { const beak = new T.Mesh(new T.ConeGeometry(.05, .22, 5), m); beak.rotation.x = Math.PI / 2; beak.position.z = .6; g.add(beak); const tl = new T.Mesh(shape([[0, 0], [-.18, -.42], [.18, -.42]]), m); tl.rotation.x = -Math.PI / 2; tl.position.z = -.38; g.add(tl); }
    else { [-1, 1].forEach(s => { const e = new T.Mesh(new T.ConeGeometry(.05, .14, 4), m); e.position.set(s * .07, .12, .3); g.add(e); }); }
    const wings = [-1, 1].map(s => {
      const sh = new T.Group(); sh.position.set(s * .1, .04, .05); g.add(sh);
      const inn = new T.Mesh(wingGeo(bat ? .45 : .5, bat ? .55 : .42, .9), m); inn.rotation.x = -Math.PI / 2; if (s < 0) inn.scale.x = -1; sh.add(inn);
      const el = new T.Group(); el.position.x = s * (bat ? .45 : .5); sh.add(el);
      const out = new T.Mesh(bat ? shape([[0, .27], [.5, .1], [.42, -.02], [.5, -.18], [.3, -.12], [.2, -.3], [0, -.27]]) : wingGeo(.62, .38, .6), m); out.rotation.x = -Math.PI / 2; if (s < 0) out.scale.x = -1; el.add(out);
      return { sh, el, s };
    });
    sc.add(g); const B = Object.assign({ g, wings, bat, ph: rnd(0, 6), glide: 0, gT: rnd(1, 4) }, o); CR.birds.push(B); return B;
  };
  CR.updateBirds = function (dt, t, night) {
    CR.birds.forEach(b => {
      const show = b.bat ? night : true; b.g.visible = show; if (!show) return;
      b.gT -= dt; if (b.gT <= 0) { b.glide = b.glide ? 0 : 1; b.gT = b.glide ? rnd(1.2, 3) : rnd(1.5, 4); if (b.bat) { b.glide = 0; b.gT = 9; } }
      b.gk = lerp(b.gk || 0, b.glide, Math.min(1, dt * 2.5));
      const f = b.bat ? 11 : 4.2, ph = t * f * TAU / 2 + b.ph, A = lerp(b.bat ? .95 : .8, .08, b.gk);
      b.wings.forEach(w => { const flap = Math.sin(ph) * A + lerp(.1, .22, b.gk); w.sh.rotation.z = w.s * flap; w.el.rotation.z = w.s * (Math.sin(ph - .9) * A * .7 + lerp(0, -.1, b.gk)); });
      // voo em círculos com subidas; morcego com zigue-zague
      const a = t * b.sp + b.ph, zz = b.bat ? Math.sin(t * 3.1 + b.ph) * 1.6 : 0;
      const x = Math.cos(a) * (b.r + zz), z = Math.sin(a) * (b.r + zz) + (b.cz || -10), y = b.y + Math.sin(t * .7 + b.ph) * 1.2 - Math.sin(ph) * .08 * (1 - b.gk);
      b.g.position.set(x, y, z);
      const ahead = new T.Vector3(Math.cos(a + .05 * Math.sign(b.sp)) * b.r, y, Math.sin(a + .05 * Math.sign(b.sp)) * b.r + (b.cz || -10));
      b.g.lookAt(ahead); b.g.rotateZ(-Math.sign(b.sp) * .35);
      b.g.scale.setScalar(b.size || 1);
    });
  };
})();
