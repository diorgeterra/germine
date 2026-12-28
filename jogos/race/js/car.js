// Carrinhos: o de exemplo (miniatura 3D de metal pintado) e o do jogador (fotos por ângulo que trocam conforme a câmera)
// Pista de Mesa — criado por Diorge Terra
import * as THREE from 'three';

// medidas de uma miniatura 1:64 (cm)
export const CAR_L = 7.4, CAR_W = 3.1, CAR_H = 2.3;

export function toyCar(color = '#2b5fb8', stripe = '#f2c230', num = '55') {
  const g = new THREE.Group(), L = CAR_L, W = CAR_W;
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 });
  // carroceria (até a linha da cintura) em perfil arredondado, com caixas de roda
  const s = new THREE.Shape();
  s.moveTo(-3.72, .62); s.quadraticCurveTo(-3.86, 1.0, -3.72, 1.32); s.quadraticCurveTo(-3.5, 1.5, -2.9, 1.52); s.lineTo(2.2, 1.5);
  s.quadraticCurveTo(3.3, 1.42, 3.72, 1.22); s.quadraticCurveTo(3.9, 1.0, 3.76, .66);
  s.lineTo(3.08, .6); s.absarc(2.35, .6, .74, 0, Math.PI, false); s.lineTo(-1.6, .6); s.absarc(-2.35, .6, .74, 0, Math.PI, false); s.lineTo(-3.72, .62);
  const geo = new THREE.ExtrudeGeometry(s, { depth: W - .6, bevelEnabled: true, bevelThickness: .3, bevelSize: .26, bevelSegments: 5, curveSegments: 20 });
  geo.translate(0, 0, -(W - .6) / 2); const body = new THREE.Mesh(geo, paint); body.castShadow = true; body.receiveShadow = true; g.add(body);
  // cabine mais estreita: vidros escuros com teto pintado
  const glass = new THREE.MeshPhysicalMaterial({ color: '#141a24', metalness: .3, roughness: .04, clearcoat: 1 });
  const gs = new THREE.Shape(); gs.moveTo(-2.25, 1.48); gs.quadraticCurveTo(-1.6, 1.62, -1.15, 2.08); gs.lineTo(.45, 2.12); gs.quadraticCurveTo(.95, 2.0, 1.55, 1.5); gs.lineTo(-2.25, 1.48);
  const gg = new THREE.ExtrudeGeometry(gs, { depth: W - 1.3, bevelEnabled: true, bevelThickness: .22, bevelSize: .18, bevelSegments: 4, curveSegments: 14 }); gg.translate(0, 0, -(W - 1.3) / 2);
  const cab = new THREE.Mesh(gg, glass); cab.castShadow = true; g.add(cab);
  const roofS = new THREE.Shape(); roofS.moveTo(-1.2, 2.0); roofS.lineTo(-1.05, 2.16); roofS.lineTo(.42, 2.2); roofS.lineTo(.6, 2.04); roofS.lineTo(-1.2, 2.0);
  const rgeo = new THREE.ExtrudeGeometry(roofS, { depth: W - 1.15, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 3 }); rgeo.translate(0, .03, -(W - 1.15) / 2); g.add(new THREE.Mesh(rgeo, paint));
  // colunas pintadas entre os vidros
  [-1, 1].forEach(k => { const pil = new THREE.Mesh(new THREE.BoxGeometry(.16, .62, .1), paint); pil.position.set(-.35, 1.8, k * (W / 2 - .42)); pil.rotation.z = .05; g.add(pil); });
  // faixa no capô e número
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 128; const x = fc.getContext('2d'); x.fillStyle = stripe; x.fillRect(0, 44, 256, 40); x.fillStyle = '#fff'; x.font = 'bold 70px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeText('#' + num, 128, 64); x.fillText('#' + num, 128, 64);
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  [-1, 1].forEach(k => { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshPhysicalMaterial({ map: ft, transparent: true, clearcoat: 1, roughness: .3 })); d.position.set(.2, 1.05, k * (W / 2 + .08)); if (k < 0) d.rotation.y = Math.PI; g.add(d); });
  const hood = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .7), new THREE.MeshPhysicalMaterial({ color: stripe, clearcoat: 1, roughness: .3 })); hood.rotation.x = -Math.PI / 2; hood.rotation.z = -.05; hood.position.set(2.5, 1.8, 0); g.add(hood);
  // chassi de metal e para-choques cromados
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 1, roughness: .15 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(L - .3, .25, W - .5), new THREE.MeshStandardMaterial({ color: '#9ca0a6', metalness: 1, roughness: .35 })); base.position.y = .5; g.add(base);
  [[3.85, .75], [-3.85, .75]].forEach(([px, py]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .3, W - .2), chrome); b.position.set(px, py, 0); g.add(b); });
  // faróis e lanternas
  [-1, 1].forEach(k => { const h = new THREE.Mesh(new THREE.CircleGeometry(.2, 12), new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3c4', emissiveIntensity: .6 })); h.position.set(3.79, 1.1, k * .95); h.rotation.y = Math.PI / 2; g.add(h); const t = new THREE.Mesh(new THREE.PlaneGeometry(.18, .5), new THREE.MeshStandardMaterial({ color: '#b01818', emissive: '#ff2020', emissiveIntensity: .4 })); t.position.set(-3.79, 1.15, k * .95); t.rotation.y = -Math.PI / 2; g.add(t); });
  // rodas: pneu de plástico preto e calota cromada de 5 raios
  const tire = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .55 });
  const spc = document.createElement('canvas'); spc.width = spc.height = 128; { const x2 = spc.getContext('2d'); x2.fillStyle = '#d8d8dc'; x2.beginPath(); x2.arc(64, 64, 64, 0, 7); x2.fill(); x2.fillStyle = '#1b1b1e'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; x2.beginPath(); x2.moveTo(64 + Math.cos(a + .32) * 22, 64 + Math.sin(a + .32) * 22); x2.arc(64, 64, 52, a + .32, a + 1.0); x2.closePath(); x2.fill(); } x2.fillStyle = '#9a9aa0'; x2.beginPath(); x2.arc(64, 64, 12, 0, 7); x2.fill(); }
  const spT = new THREE.CanvasTexture(spc); spT.colorSpace = THREE.SRGBColorSpace; const spokeM = new THREE.MeshStandardMaterial({ map: spT, metalness: .9, roughness: .2 });
  g.userData.wheels = [];
  [[2.35, 1], [2.35, -1], [-2.35, 1], [-2.35, -1]].forEach(([wx, k]) => {
    const w = new THREE.Group(); w.position.set(wx, .58, k * (W / 2 - .15));
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, .45, 24), tire); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .47, 24), chrome); rim.rotation.x = Math.PI / 2; w.add(rim);
    [-1, 1].forEach(sd => { const hub = new THREE.Mesh(new THREE.CircleGeometry(.36, 24), spokeM); hub.position.z = sd * .24; if (sd < 0) hub.rotation.y = Math.PI; w.add(hub); });
    g.add(w); g.userData.wheels.push(w);
  });
  const r = new THREE.Group(); r.add(g); r.userData.wheels = g.userData.wheels; r.userData.kind = '3d'; return r;
}

/* ---------- carrinho de fotos: um "impostor" que escolhe a foto do ângulo certo ---------- */
// ângulos medidos a partir da frente, girando pelo lado direito (como no passo a passo da garagem)
export const ANGLES = [
  { k: 'frente', n: 'Frente', a: 0 }, { k: 'frente_dir', n: 'Frente diagonal', a: 45 }, { k: 'lado_dir', n: 'Lado direito', a: 90 }, { k: 'tras_dir', n: 'Traseira diagonal', a: 135 },
  { k: 'tras', n: 'Traseira', a: 180 }, { k: 'tras_esq', n: 'Traseira diagonal (esq.)', a: 225 }, { k: 'lado_esq', n: 'Lado esquerdo', a: 270 }, { k: 'frente_esq', n: 'Frente diagonal (esq.)', a: 315 }, { k: 'topo', n: 'De cima', a: -1 },
];
// completa ângulos que faltam espelhando o lado oposto
export function fillAngles(imgs) {
  const out = Object.assign({}, imgs), mirror = { lado_esq: 'lado_dir', lado_dir: 'lado_esq', frente_esq: 'frente_dir', frente_dir: 'frente_esq', tras_esq: 'tras_dir', tras_dir: 'tras_esq' };
  ANGLES.forEach(A => { if (!out[A.k] && mirror[A.k] && imgs[mirror[A.k]]) out[A.k] = { img: imgs[mirror[A.k]].img, flip: !imgs[mirror[A.k]].flip }; });
  return out;
}
export function photoCar(data) { // data: { imgs: {k: {img: HTMLImageElement|canvas, flip}} }
  const g = new THREE.Group(), all = fillAngles(data.imgs), avail = ANGLES.filter(A => A.a >= 0 && all[A.k]);
  const texs = {};
  ANGLES.forEach(A => { const v = all[A.k]; if (!v) return; const t = new THREE.Texture(v.img); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (v.flip) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; } texs[A.k] = { t, ar: v.img.width / v.img.height }; });
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .35, side: THREE.DoubleSide, toneMapped: false });
  mat.color.setScalar(1);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); card.castShadow = false; g.add(card);
  // carta de cima (deitada), usada quando a câmera olha de cima
  const topM = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .35, toneMapped: false, depthWrite: true });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), topM); top.rotation.x = -Math.PI / 2; top.position.y = CAR_H * .9; g.add(top);
  if (texs.topo) { topM.map = texs.topo.t; top.scale.set(CAR_L * 1.04, CAR_L * 1.04 / texs.topo.ar, 1); top.rotation.z = Math.PI / 2; }
  // sombra de contato (as fotos não fazem sombra sozinhas)
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const x = sc.getContext('2d'); const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const shT = new THREE.CanvasTexture(sc); const shadow = new THREE.Mesh(new THREE.PlaneGeometry(CAR_L * 1.25, CAR_W * 1.7), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .03; g.add(shadow);
  // caixa invisível que faz sombra de verdade no chão
  const caster = new THREE.Mesh(new THREE.BoxGeometry(CAR_L * .9, CAR_H * .8, CAR_W * .85), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); caster.position.y = CAR_H * .5; caster.castShadow = true; g.add(caster);
  let cur = null;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  g.userData.kind = 'photo'; g.userData.wheels = [];
  g.userData.update = cam => {
    g.getWorldPosition(tmp); tmp2.copy(cam.position).sub(tmp);
    const yaw = Math.atan2(tmp2.x, tmp2.z) - g.rotation.y; // direção da câmera vista pelo carro
    // frente do carro = +x local → ângulo 0 quando a câmera está na frente
    let ang = (Math.atan2(Math.sin(yaw - Math.PI / 2), Math.cos(yaw - Math.PI / 2)) * -180 / Math.PI + 360) % 360;
    const elev = Math.atan2(tmp2.y, Math.hypot(tmp2.x, tmp2.z)) * 180 / Math.PI;
    let best = avail[0], bd = 999; avail.forEach(A => { const d = Math.abs(((ang - A.a + 540) % 360) - 180); if (d < bd) { bd = d; best = A; } });
    if (best && cur !== best.k) { cur = best.k; mat.map = texs[best.k].t; mat.needsUpdate = true; }
    const ar = best ? texs[best.k].ar : 2; // largura visível vai do comprimento (lado) à largura (frente)
    const side = Math.abs(Math.sin(best.a * Math.PI / 180)), vis = CAR_W + (CAR_L - CAR_W) * side;
    card.scale.set(vis * 1.06, vis * 1.06 / ar, 1);
    card.position.y = card.scale.y / 2 * .98;
    // cartão sempre de frente para a câmera (só gira em volta do eixo vertical)
    card.rotation.y = Math.atan2(tmp2.x, tmp2.z) - g.rotation.y;
    const topK = texs.topo ? THREE.MathUtils.smoothstep(elev, 52, 68) : 0;
    top.visible = topK > .01; topM.opacity = topK; card.visible = topK < .99; mat.opacity = 1 - topK;
  };
  return g;
}
