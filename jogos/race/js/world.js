// A escrivaninha: luz da janela, sombras, reflexos, fundo do quarto, desfoque de miniatura e a pista
// Pista de Mesa — criado por Diorge Terra
import * as THREE from 'three';
import { RoomEnvironment } from './lib/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from './lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/jsm/postprocessing/RenderPass.js';
import { BokehPass } from './lib/jsm/postprocessing/BokehPass.js';
import { OutputPass } from './lib/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from './lib/jsm/postprocessing/ShaderPass.js';
import * as TX from './tex.js';
import * as P from './props.js';

export const W = { t: 0, quality: 'alta' };
export const DX = 430, DZ = 285; // mesa maior: cabe pista longa e arena grande
export const ROAD_W = 52; // pista larga (3x): cabem vários carrinhos lado a lado
const std = o => new THREE.MeshStandardMaterial(o);

export function init(el) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .8;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; el.appendChild(R.domElement); W.R = R;
  const sc = new THREE.Scene(); W.scene = sc; sc.background = new THREE.Color('#d9cbb6');
  const pm = new THREE.PMREMGenerator(R); sc.environment = pm.fromScene(new RoomEnvironment(R), .04).texture; sc.environmentIntensity = .35;
  W.cam = new THREE.PerspectiveCamera(42, 1, .5, 3000);
  // sol entrando pela janela (quente) + céu + rebatida
  const sun = new THREE.DirectionalLight('#ffdcb0', 3.0); sun.position.set(-210, 120, -90); sun.castShadow = true;
  const ms = Math.min(innerWidth, innerHeight) < 700 ? 2048 : 4096; sun.shadow.mapSize.set(ms, ms);
  Object.assign(sun.shadow.camera, { left: -DX - 15, right: DX + 15, top: DZ + 15, bottom: -DZ - 15, near: 50, far: 900 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  sc.add(sun, sun.target); W.sun = sun;
  W.hemi = new THREE.HemisphereLight('#dfe8f8', '#5a3c24', .4); sc.add(W.hemi);
  const fill = new THREE.DirectionalLight('#cfe0ff', .5); fill.position.set(150, 80, 160); sc.add(fill);
  // pós: desfoque de profundidade (aparência de foto macro de miniatura)
  const comp = new EffectComposer(R); comp.addPass(new RenderPass(sc, W.cam));
  W.bokeh = new BokehPass(sc, W.cam, { focus: 40, aperture: .0018, maxblur: .014 }); comp.addPass(W.bokeh);
  comp.addPass(new OutputPass());
  // cara de foto: vinheta, grão fino e leve aberração nas bordas
  W.film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, vig: { value: .32 }, grain: { value: .035 }, sat: { value: 1 }, glow: { value: 0 }, speed: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float t,vig,grain,sat,glow,speed;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
      void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;
        vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
        if(speed>.01){float e=smoothstep(.04,.32,r)*speed;vec3 a=c;for(int i=1;i<7;i++){a+=texture2D(tDiffuse,vUv-d*float(i)*.007*e).rgb;}c=mix(c,a/7.,min(1.,e*1.6));}
        if(glow>.01){vec3 b=vec3(0.);for(int i=0;i<8;i++){float an=float(i)*.785;vec2 q=vec2(cos(an),sin(an))*.0065;vec3 s1=texture2D(tDiffuse,vUv+q).rgb,s2=texture2D(tDiffuse,vUv+q*2.4).rgb;b+=max(s1-.8,0.)+max(s2-.8,0.)*.7;}c+=b*glow*.25;}
        if(sat!=1.){float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);}
        c*=1.-vig*smoothstep(.12,.6,r*1.6);c+=(h(vUv*913.)-.5)*grain;c=mix(c,c*vec3(1.03,1.,.95),.6);gl_FragColor=vec4(c,1.);}` });
  comp.addPass(W.film); W.comp = comp;
  W.root = new THREE.Group(); sc.add(W.root);
  W.resize(); addEventListener('resize', () => W.resize());
  return W;
}
W.resize = function () {
  const el = W.R.domElement.parentElement, w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
  W.R.setSize(w, h); W.comp.setSize(w, h); W.cam.aspect = w / h; W.cam.fov = w / h < .8 ? 58 : 42; W.cam.updateProjectionMatrix();
};
W.setQuality = function (q) { W.quality = q; W.bokeh.enabled = q === 'alta'; W.R.setPixelRatio(q === 'alta' ? Math.min(devicePixelRatio || 1, 2) : 1); W.resize(); };
W.render = function (focusDist, noDof) {
  const G = W.grade, U = W.film.uniforms; U.sat.value = G ? G.sat : 1; U.glow.value = G ? G.glow : 0; U.speed.value = W.speed || 0; U.vig.value = G ? G.vig : .32; U.grain.value = G ? G.grain : .035;
  if (G && !(W.bokeh.enabled && !noDof)) { const be = W.bokeh.enabled; W.bokeh.enabled = false; W.comp.render(); W.bokeh.enabled = be; return; }
  if (W.bokeh.enabled && !noDof) { W.bokeh.uniforms.focus.value = focusDist; W.bokeh.uniforms.aperture.value = W.aperture || .0018; W.film.uniforms.t.value = (W.film.uniforms.t.value + .37) % 100; W.comp.render(); }
  else W.R.render(W.scene, W.cam);
};

/* ---------- cenário fixo de cada tema ---------- */
const THEMES = {
  quarto: { name: 'Quarto', sub: 'lápis, borrachas e canetinhas na escrivaninha', bg: '#d9cbb6' },
  natal: { name: 'Natal', sub: 'bengalinhas, presentes e pisca-pisca', bg: '#2a1f2a' },
};
W.THEMES = THEMES;
function room(theme) {
  const g = new THREE.Group(), nat = theme === 'natal';
  // tampo da mesa
  const wd = TX.wood(nat), desk = new THREE.Mesh(new THREE.BoxGeometry(DX * 2 + 20, 4, DZ * 2 + 20), [std({ color: '#5a3a22' }), std({ color: '#5a3a22' }), std({ map: wd.map, roughnessMap: wd.rough, roughness: .55, metalness: 0 }), std({ color: '#4a2f1b' }), std({ color: '#6a4528' }), std({ color: '#6a4528' })]);
  wd.map.repeat.set(1.5, 1.5); desk.position.y = -2; desk.receiveShadow = true; g.add(desk);
  if (nat) { const cloth = new THREE.Mesh(new THREE.PlaneGeometry(DX * 2, DZ * 2), std({ map: TX.plaid(), roughness: .95 })); cloth.rotation.x = -Math.PI / 2; cloth.position.y = .02; cloth.receiveShadow = true; g.add(cloth); }
  W.scene.background = TX.roomPano(nat); W.scene.backgroundBlurriness = .42; W.scene.backgroundIntensity = nat ? .7 : 1;
  
  return g;
}

// troca o tema do quarto e limpa a pista anterior (usado também pelo modo Maker)
export function setRoom(theme) {
  if (W.trackG) { W.root.remove(W.trackG); W.trackG.traverse(o => { o.geometry && o.geometry.dispose(); }); W.trackG = null; }
  if (!W.roomG || W.roomTheme !== theme) { if (W.roomG) W.scene.remove(W.roomG); W.roomG = room(theme); W.scene.add(W.roomG); W.roomTheme = theme; W.sun.color.set(theme === 'natal' ? '#ffd2a8' : '#ffe3bd'); W.sun.intensity = theme === 'natal' ? 1.4 : 2.6; W.hemi.intensity = theme === 'natal' ? .3 : .55; }
  W.track = null; W.lights = null;
}
/* ---------- a pista ---------- */
W.track = null;
export function buildTrack(pts, theme, opts = {}) {
  setRoom(theme);
  const g = new THREE.Group(); W.root.add(g); W.trackG = g; const nat = theme === 'natal';
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  const len = curve.getLength(), N = Math.max(200, Math.round(len / 1.2));
  const S = []; for (let i = 0; i < N; i++) { const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u).setY(0).normalize(); S.push({ p, t, n: new THREE.Vector3(-t.z, 0, t.x), u, s: u * len }); }
  W.track = { curve, len, S, N, theme };
  // faixa da pista (papel kraft ou neve) com leves ondulações
  const pos = [], uv = [], idx = [], hw = ROAD_W / 2;
  S.concat([S[0]]).forEach((q, i) => { const s = i === N ? len : q.s; [-1, 1].forEach(k => { const v = q.p.clone().addScaledVector(q.n, k * hw); pos.push(v.x, .04 + Math.sin(s * .3) * .02, v.z); uv.push(k < 0 ? 0 : 1, s / (ROAD_W * 2.2)); }); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
  const roadT = opts.photo ? null : (nat ? TX.snow() : TX.kraft());
  const road = new THREE.Mesh(rg, std({ map: roadT, color: opts.photo ? '#000' : '#fff', roughness: .9, transparent: !!opts.photo, opacity: opts.photo ? 0 : 1 })); road.receiveShadow = true; g.add(road);
  if (opts.photo) road.visible = false;
  // linha de largada: fita crepe com quadriculado de canetinha
  const sc0 = S[0]; const lc = document.createElement('canvas'); lc.width = 512; lc.height = 64; const lx = lc.getContext('2d'); lx.fillStyle = '#e8dcae'; lx.fillRect(0, 0, 512, 64); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { lx.fillStyle = '#1a1a1a'; lx.fillRect(i * 32, j * 32, 32, 32); }
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W + 1, 2.6), std({ map: lt, roughness: .85 })); line.rotation.x = -Math.PI / 2; line.rotation.z = Math.atan2(sc0.t.x, sc0.t.z) + Math.PI / 2; line.position.copy(sc0.p).setY(.09); line.receiveShadow = true; g.add(line);
  // bordas montadas com objetos ao longo dos dois lados
  const at = s => { const f = ((s % len) + len) % len / len * N, i = Math.floor(f) % N, j = (i + 1) % N, k = f - Math.floor(f); return { p: S[i].p.clone().lerp(S[j].p, k), n: S[i].n.clone().lerp(S[j].n, k).normalize() }; };
  const roadDist = v => { let best = 1e9; for (let i = 0; i < N; i += 2) { const p = S[i].p, d = (p.x - v.x) ** 2 + (p.z - v.z) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
  let ci = 0;
  [-1, 1].forEach(side => {
    let s = side < 0 ? 0 : 3.3; const off = hw + (nat ? .9 : .7);
    while (s < len - 1) {
      const L = nat ? 15 : 16 + Math.random() * 3; const A = at(s), B = at(s + L);
      const a = A.p.addScaledVector(A.n, side * off), b = B.p.addScaledVector(B.n, side * off), d = b.clone().sub(a), dl = d.length();
      // em curva fechada o lado de dentro invadiria a pista: pula essa peça
      const m = a.clone().add(b).multiplyScalar(.5); if (Math.min(roadDist(a), roadDist(b), roadDist(m)) < hw - .2) { s += 4; continue; }
      const o = nat ? P.candyCane(Math.min(L, dl)) : (Math.random() < .14 ? P.marker(['#d43c3c', '#2a6fd1', '#2f9a4c', '#7a3fc1', '#111'][ci % 5], Math.min(13, dl)) : P.pencil(Math.min(L, dl + .3), ci++));
      o.position.copy(a.clone().add(b).multiplyScalar(.5)); o.rotation.y = -Math.atan2(d.z, d.x); if (nat) o.position.copy(a), o.rotation.y = -Math.atan2(d.z, d.x) + (side > 0 ? 0 : 0);
      if (nat && side > 0) { o.scale.z = -1; }
      o.rotation.y += (Math.random() - .5) * .02; g.add(o);
      // junta: borracha (ou presente/bola no Natal)
      if (nat ? Math.random() < .55 : Math.random() < .5) {
        const J = nat ? (Math.random() < .5 ? P.gift(3.2, ['#2c7a4b', '#b8202a', '#2a4fa0', '#e0b84a'][ci % 4], ['#e0b84a', '#f2f2f2'][ci % 2]) : P.ornament(1.3, ['#c22a2a', '#d9b24a', '#2a6fb0', '#3a9a5a'][ci % 4])) : P.eraser(ci % 3);
        J.position.copy(b).addScaledVector(B.n, side * (nat ? 1.2 : .4)); J.rotation.y = -Math.atan2(d.z, d.x) + (nat ? Math.random() : (Math.random() - .5) * .5); if (!nat) J.position.y = 0; g.add(J);
      }
      ci++; s += L + (nat ? 1.5 : .6);
    }
  });
  // enfeites espalhados fora da pista
  const free = (x, z, r) => { if (Math.abs(x) > DX - 12 || Math.abs(z) > DZ - 12) return false; for (let i = 0; i < N; i += 3) { const p = S[i].p; if (Math.hypot(p.x - x, p.z - z) < hw + r + 3) return false; } for (const q of W.decoPos) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false; return true; };
  W.decoPos = [];
  const place = (o, r, tries = 60) => { for (let k = 0; k < tries; k++) { const x = (Math.random() - .5) * (DX * 2 - 30), z = (Math.random() - .5) * (DZ * 2 - 30); if (free(x, z, r)) { o.position.set(x, o.position.y, z); o.rotation.y = Math.random() * 6.3; g.add(o); W.decoPos.push([x, z, r]); return true; } } return false; };
  const decoList = nat ? [[P.pineTree(30), 10], [P.gift(7, '#b8202a', '#e0b84a'), 6], [P.gift(5, '#2a4fa0', '#f2f2f2'), 4], [P.ornament(2.4, '#d9b24a'), 3], [P.ornament(2, '#2a6fb0'), 3], [P.ornament(2.2, '#c22a2a'), 3], [P.candyCane(18), 10], [P.gift(6, '#2c7a4b', '#e0b84a'), 5]]
    : [[P.notebook(), 15], [P.tapeRoll(), 6], [P.book(16, 23, 2.4, '#2d5a8a'), 14], [P.ruler(30), 16], [P.marker('#2a6fd1'), 7], [P.marker('#d43c3c'), 7], [P.pencil(17, 2), 9], [P.eraser(1), 4], [P.cube('#e8453c'), 3], [P.cube('#2f7be0'), 3], [P.cube('#f2c230'), 3]];
  (opts.deco || decoList).forEach(([o, r]) => place(o, r)); if (!opts.deco) decoList.forEach(([o, r]) => place(o.clone(true), r));
  if (nat) { const pts2 = []; for (let i = 0; i < 9; i++) pts2.push(new THREE.Vector3(-140 + i * 35, .4, 92 - Math.sin(i) * 4)); g.add(W.lights = P.lightString(pts2)); } else W.lights = null;
  // objetos que o jogador colocou
  (opts.items || []).forEach(it => { const o = makeItem(it.k); if (!o) return; o.position.set(it.x, 0, it.z); o.rotation.y = it.r || 0; g.add(o); });
  // o que o carrinho não atravessa: enfeites da mesa e objetos colocados (círculos pelo tamanho de cada um)
  const IR = { lapis: 2, borracha: 2.2, canetinha: 1.6, livro: 11, fita: 4, regua: 4, tenis: 9, bloco: 2.2, bengala: 2, presente: 3.6, bola: 2.2, pinheiro: 9 };
  W.colliders = (W.decoPos || []).map(q => ({ x: q[0], z: q[1], r: q[2] * .8 })).concat((opts.items || []).map(it => ({ x: it.x, z: it.z, r: IR[it.k] || 3 })));
  // foto de pista de verdade como chão
  if (opts.photo) { const t = new THREE.Texture(opts.photo); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; const ar = opts.photo.width / opts.photo.height, w = 260, h = w / ar; const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: t, roughness: .9 })); ph.rotation.x = -Math.PI / 2; ph.position.y = .05; ph.receiveShadow = true; g.add(ph); }
  return W.track;
}
export const ITEMS = {
  quarto: [['lapis', 'Lápis'], ['borracha', 'Borracha'], ['canetinha', 'Canetinha'], ['livro', 'Livro'], ['fita', 'Fita crepe'], ['regua', 'Régua'], ['tenis', 'Tênis'], ['bloco', 'Bloquinho']],
  natal: [['bengala', 'Bengalinha'], ['presente', 'Presente'], ['bola', 'Bola de Natal'], ['pinheiro', 'Pinheirinho']],
};
export function makeItem(k) {
  switch (k) {
    case 'lapis': return P.pencil(18, Math.floor(Math.random() * 5)); case 'borracha': return P.eraser(Math.floor(Math.random() * 3)); case 'canetinha': return P.marker(['#d43c3c', '#2a6fd1', '#2f9a4c'][Math.floor(Math.random() * 3)]);
    case 'livro': return P.book(16, 23, 2.4, ['#2d5a8a', '#8a2d2d', '#2d8a4a'][Math.floor(Math.random() * 3)]); case 'fita': return P.tapeRoll(); case 'regua': return P.ruler(30); case 'tenis': return P.sneaker(); case 'bloco': return P.cube(['#e8453c', '#2f7be0', '#f2c230'][Math.floor(Math.random() * 3)]);
    case 'bengala': return P.candyCane(16); case 'presente': return P.gift(5, '#b8202a', '#e0b84a'); case 'bola': return P.ornament(2, '#d9b24a'); case 'pinheiro': return P.pineTree(26);
  }
}
// posição na pista: distância ao centro e ponto mais próximo (busca local a partir da última)
export function nearest(x, z, hint) {
  const S = W.track.S, N = W.track.N; let bi = hint || 0, bd = 1e9;
  const scan = (a, b) => { for (let k = a; k <= b; k++) { const i = ((k % N) + N) % N, p = S[i].p, d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } };
  if (hint == null) scan(0, N - 1); else scan(hint - 25, hint + 25);
  const q = S[bi], lat = (x - q.p.x) * q.n.x + (z - q.p.z) * q.n.z; return { i: bi, lat, q };
}
