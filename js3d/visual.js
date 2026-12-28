// 🎨 Melhorias visuais do mundo 3D de "Diga, Ordene, Germine!"
// Texturas sem emenda (.webp em img/tex/), iluminação dinâmica (manhã/tarde quentes,
// sombras suaves, luz do céu, postes e janelas acesos à noite) e detalhes do cenário
// (lixeiras, bancos, placas, flores e pedras). Leve para celular, sem alterar jogabilidade.
// Diga, Ordene, Germine! — criado por Diorge Terra
import * as THREE from 'three';
import { LUZG, luzU, swayU } from './kit.js';

const TEX_BASE = 'img/tex/';
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _c3 = new THREE.Color();
const _cSun = new THREE.Color();
const _cSky = new THREE.Color();
const _cGnd = new THREE.Color();
const _cFog = new THREE.Color();

// Paleta de iluminação ao longo do dia
const COL_SUN_DAWN  = new THREE.Color('#ff9d57'); // manhã bem quente
const COL_SUN_NOON  = new THREE.Color('#fff5e0'); // meio-dia luminoso
const COL_SUN_DUSK  = new THREE.Color('#ff8442'); // fim de tarde dourado-alaranjado
const COL_SUN_NIGHT = new THREE.Color('#7ca2dc'); // luar suave

const COL_SKY_DAWN  = new THREE.Color('#ffd3a8');
const COL_SKY_NOON  = new THREE.Color('#bfe2ff');
const COL_SKY_DUSK  = new THREE.Color('#ffa874');
const COL_SKY_NIGHT = new THREE.Color('#6a86c4');
const COL_SKY_GRAY  = new THREE.Color('#97a7b5');

const COL_GND_DAWN  = new THREE.Color('#7e6848');
const COL_GND_NOON  = new THREE.Color('#6c8c4c');
const COL_GND_DUSK  = new THREE.Color('#7c563a');
const COL_GND_NIGHT = new THREE.Color('#4a5a80');
const COL_GND_GRAY  = new THREE.Color('#535f52');

const COL_FOG_NIGHT = new THREE.Color('#141c34');
const COL_FOG_DAY   = new THREE.Color('#cfe4f0');
const COL_FOG_DAWN  = new THREE.Color('#f0c29a');
const COL_FOG_DUSK  = new THREE.Color('#ebad82');
const COL_FOG_GRAYD = new THREE.Color('#aab4bd');
const COL_FOG_GRAYN = new THREE.Color('#1a1f2a');

const SEASON_GRASS_TINT = ['#eef6e2', '#f2e0a8', '#d2dcc8', '#e6f7de'];

let S = null; // estado ativo do módulo visual (limpo em dispose)

/* ---------------- carregador de texturas .webp ---------------- */
const loader = new THREE.TextureLoader();
const baseTex = {};
const baseImg = {};

function loadTex(name, rx = 1, ry = 1, maxAniso = 4) {
  let base = baseTex[name];
  if (!base) {
    base = loader.load(TEX_BASE + name + '.webp', tex => {
      baseImg[name] = tex.image;
      if (S && S.onImgReady && S.onImgReady[name]) {
        S.onImgReady[name].forEach(fn => { try { fn(tex.image); } catch (_) { } });
        S.onImgReady[name].length = 0;
      }
    });
    base.wrapS = base.wrapT = THREE.RepeatWrapping;
    base.colorSpace = THREE.SRGBColorSpace;
    base.anisotropy = maxAniso;
    baseTex[name] = base;
  }
  if (rx === 1 && ry === 1) return base;
  const t = base.clone();
  t.repeat.set(rx, ry);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.needsUpdate = true;
  return t;
}

function whenImg(name, fn) {
  if (baseImg[name]) { fn(baseImg[name]); return; }
  if (!S) return;
  (S.onImgReady[name] = S.onImgReady[name] || []).push(fn);
  loadTex(name, 1, 1, S.maxAniso);
}

/* ---------------- texturas utilitárias em canvas ---------------- */
function makeGlowTex(inner, mid) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(.35, mid);
  gr.addColorStop(1, 'rgba(255,200,110,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWinEmissive(srcCanvas) {
  const w = srcCanvas.width, h = srcCanvas.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const src = srcCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = g.createImageData(w, h), d = out.data;
  for (let i = 0; i < src.length; i += 4) {
    const r = src[i], gr = src[i + 1], b = src[i + 2];
    // janelas claras (#ffe7a8) acendem; parede branca (#ffffff) e janelas apagadas (#3c4656) ficam escuras
    const isLit = r > 220 && gr > 190 && b < 210;
    const isDim = r < 110 && gr < 120 && b < 130 && ((i / 4) % 7 === 0);
    if (isLit) { d[i] = 255; d[i + 1] = 220; d[i + 2] = 140; d[i + 3] = 255; }
    else if (isDim) { d[i] = 120; d[i + 1] = 100; d[i + 2] = 65; d[i + 3] = 255; }
    else { d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 255; }
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Re-desenha a textura de asfalto listrado colocando img/tex/asfalto.webp como base real
function upgradeStripedAsphalt(tex, img) {
  const c = tex.image; if (!c || !c.getContext) return;
  const g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h); g.fillStyle = 'rgba(150,152,162,.5)'; g.fillRect(0, 0, w, h);
  // marcas sutis de pneu
  g.fillStyle = 'rgba(18,18,22,.22)';
  [.2, .32, .68, .8].forEach(f => g.fillRect(f * w - 7, 0, 14, h));
  // faixas brancas laterais
  g.fillStyle = 'rgba(238,236,226,.92)';
  [.04, .96].forEach(f => g.fillRect(f * w - 3, 0, 6, h));
  // faixa dupla amarela central
  g.fillStyle = 'rgba(242,194,48,.95)';
  [.485, .515].forEach(f => g.fillRect(f * w - 2, 0, 4, h));
  tex.needsUpdate = true;
}

function classifyCanvas(tex) {
  const c = tex && tex.image;
  if (!c || !c.getContext || tex.wrapS !== THREE.RepeatWrapping) return null;
  const w = c.width, h = c.height;
  if (w === 128 && h === 256) return 'windows';
  if (w === 128 && h === 128) {
    const p = c.getContext('2d').getImageData(64, 64, 1, 1).data;
    if (p[0] > p[1] && p[1] > p[2] && p[0] > 90) return 'dirt';
    return 'plainAsp';
  }
  if (w === 256 && h === 256) {
    const ctx = c.getContext('2d');
    const mid = ctx.getImageData(124, 64, 1, 1).data;
    const lane = ctx.getImageData(64, 64, 1, 1).data;
    if (mid[0] > 180 && mid[1] > 150 && mid[2] < 95 && lane[0] < 110) return 'asphaltStriped';
    if (lane[1] >= lane[0] - 15 && lane[1] > lane[2]) return 'grass';
  }
  return null;
}

function liftColor(col, amt = 0.42) {
  return col.clone().lerp(_c1.setHex(0xffffff), amt);
}

/* ---------------- 1. aplicação das texturas .webp ---------------- */
function applyTextures(root, G, ctx) {
  const { MATS, SEASON } = ctx;
  const aniso = S.maxAniso;
  const grassTint = SEASON_GRASS_TINT[SEASON] || '#eef6e2';

  // materiais nomeados em MATS
  if (MATS.plainAsp) {
    MATS.plainAsp.map = loadTex('asfalto', 2, 2, aniso);
    MATS.plainAsp.color.setRGB(2.1, 2.1, 2.2);
    MATS.plainAsp.roughness = 0.88;
    MATS.plainAsp.needsUpdate = true;
  }
  if (MATS.regAsp) {
    MATS.regAsp.map = loadTex('asfalto', 1.4, 1.4, aniso);
    MATS.regAsp.color.setRGB(2.1, 2.1, 2.2);
    MATS.regAsp.roughness = 0.88;
    MATS.regAsp.needsUpdate = true;
  }
  if (MATS.sand) {
    MATS.sand.map = loadTex('areia', 2, 40, aniso);
    MATS.sand.color.set('#fff9ec');
    MATS.sand.roughness = 0.94;
    MATS.sand.needsUpdate = true;
  }
  if (MATS.riverBank) {
    MATS.riverBank.map = loadTex('areia', 1.5, 1.5, aniso);
    MATS.riverBank.color.set('#f4e8ce');
    MATS.riverBank.roughness = 0.95;
    MATS.riverBank.needsUpdate = true;
  }
  if (MATS.forestG) {
    MATS.forestG.map = loadTex('grama', 90, 70, aniso);
    MATS.forestG.color.set('#8cb572');
    MATS.forestG.roughness = 0.98;
    MATS.forestG.needsUpdate = true;
  }
  if (MATS.clear) {
    MATS.clear.map = loadTex('grama', 14, 14, aniso);
    MATS.clear.color.set(grassTint);
    MATS.clear.roughness = 0.96;
    MATS.clear.needsUpdate = true;
  }
  if (MATS.lawn) {
    MATS.lawn.map = loadTex('grama', 2.2, 2.2, aniso);
    MATS.lawn.color.set(grassTint);
    MATS.lawn.roughness = 0.96;
    MATS.lawn.needsUpdate = true;
  }
  if (MATS.lawnB) {
    MATS.lawnB.map = loadTex('grama', 10, 8, aniso);
    MATS.lawnB.color.set(grassTint);
    MATS.lawnB.roughness = 0.96;
    MATS.lawnB.needsUpdate = true;
  }
  if (MATS.bed) {
    MATS.bed.map = loadTex('terra', 1, 4, aniso);
    MATS.bed.color.set('#c49c78');
    MATS.bed.roughness = 0.96;
    MATS.bed.needsUpdate = true;
  }
  if (MATS.rock) {
    MATS.rock.map = loadTex('rocha', 2, 2, aniso);
    MATS.rock.color.set('#dedad2');
    MATS.rock.roughness = 0.92;
    MATS.rock.needsUpdate = true;
  }
  if (MATS.stone) {
    MATS.stone.map = loadTex('calcada', 3, 1, aniso);
    MATS.stone.color.set('#ebe6da');
    MATS.stone.roughness = 0.88;
    MATS.stone.needsUpdate = true;
  }
  if (MATS.fountain) {
    MATS.fountain.map = loadTex('calcada', 4, 1, aniso);
    MATS.fountain.color.set('#e8e3d8');
    MATS.fountain.roughness = 0.88;
    MATS.fountain.needsUpdate = true;
  }
  if (MATS.postoF) {
    MATS.postoF.map = loadTex('calcada', 4, 4, aniso);
    MATS.postoF.color.set('#dad6ce');
    MATS.postoF.roughness = 0.88;
    MATS.postoF.needsUpdate = true;
  }
  if (MATS.deck) {
    MATS.deck.map = loadTex('calcada', 12, 2, aniso);
    MATS.deck.color.set('#d2cdc6');
    MATS.deck.roughness = 0.88;
    MATS.deck.needsUpdate = true;
  }
  if (MATS.pool) {
    const wt = loadTex('agua', 1.4, 1.4, aniso);
    MATS.pool.map = wt;
    MATS.pool.color.set('#d2f0ff');
    MATS.pool.roughness = 0.14;
    MATS.pool.metalness = 0.18;
    MATS.pool.needsUpdate = true;
    S.waterTexs.push({ t: wt, vx: 0.03, vy: 0.02 });
  }
  if (MATS.pagR) {
    MATS.pagR.map = loadTex('telhado', 4, 3, aniso);
    MATS.pagR.color.set('#6a6c78');
    MATS.pagR.needsUpdate = true;
  }

  // madeiras nomeadas
  const woodNamed = [
    ['pier', 6, 1.5, '#d6b48a'],
    ['fence', 4, 0.5, '#f6f2e8'],
    ['barrel', 2, 1.5, '#b6895e'],
    ['canoa', 2, 1, '#c89b6e'],
    ['trunk', 1, 2, '#9a7856'],
    ['palmT', 1, 1, '#c4a178']
  ];
  woodNamed.forEach(([k, rx, ry, tint]) => {
    const m = MATS[k]; if (!m) return;
    m.map = loadTex('madeira', rx, ry, aniso);
    m.color.set(tint);
    m.roughness = 0.88;
    m.needsUpdate = true;
  });

  // madeiras criadas via box() (c#...)
  const woodBoxCols = ['#8a5e36', '#8a6a44', '#6b4a2e', '#6b3a22', '#6b4325', '#5a3820', '#c9a063'];
  woodBoxCols.forEach(hex => {
    const m = MATS['c' + hex]; if (!m) return;
    m.map = loadTex('madeira', 1.6, 1.2, aniso);
    m.color.copy(liftColor(_c2.set(hex), 0.42));
    m.roughness = 0.86;
    m.needsUpdate = true;
  });

  // lotes de terra via box()
  ['#9c7a4e', '#b08a5a'].forEach(hex => {
    const m = MATS['c' + hex]; if (!m) return;
    m.map = loadTex('terra', 2, 2, aniso);
    m.color.set('#ebd6b8');
    m.roughness = 0.94;
    m.needsUpdate = true;
  });

  // telhados (r#...) separados por geometria (ExtrudeGeometry usa UV em unidades do mundo; ConeGeometry usa 0..1)
  const roofMatCache = new Map();
  const getRoofMat = (orig, isExtrude) => {
    const key = orig.uuid + (isExtrude ? '_e' : '_c');
    let m = roofMatCache.get(key);
    if (!m) {
      m = orig.clone();
      m.map = loadTex('telhado', isExtrude ? 0.075 : 3.2, isExtrude ? 0.075 : 2.2, aniso);
      m.color.copy(liftColor(orig.color, 0.36));
      m.roughness = 0.76;
      m.flatShading = false;
      m.needsUpdate = true;
      roofMatCache.set(key, m);
    }
    return m;
  };
  const roofMatSet = new Set(Object.entries(MATS).filter(([k]) => k[0] === 'r' && k[1] === '#').map(([, v]) => v));

  // janelas da cidade (#bfe4f7) ganham 3 variantes de brilho noturno
  const winMatPool = [
    new THREE.MeshStandardMaterial({ color: '#8ab8d6', roughness: 0.22, metalness: 0.28, emissive: '#ffd27a', emissiveIntensity: 0 }),
    new THREE.MeshStandardMaterial({ color: '#7eaac8', roughness: 0.22, metalness: 0.28, emissive: '#ffe4a6', emissiveIntensity: 0 }),
    new THREE.MeshStandardMaterial({ color: '#6b94b4', roughness: 0.24, metalness: 0.26, emissive: '#ffb85a', emissiveIntensity: 0 })
  ];
  S.cityWinMats = winMatPool;

  // água especial: mar leste, rio e oceano
  if (G.sea && G.sea.material) {
    const gp = G.sea.geometry.parameters || { width: 142, height: 2600 };
    const wt = loadTex('agua', Math.max(2, gp.width / 22), Math.max(8, gp.height / 22), aniso);
    G.sea.material.map = wt;
    G.sea.material.color.set('#bce6ff');
    G.sea.material.roughness = 0.16;
    G.sea.material.metalness = 0.22;
    G.sea.material.needsUpdate = true;
    S.waterTexs.push({ t: wt, vx: 0.025, vy: 0.045 });
  }
  if (G.riverMesh && G.riverMesh.material) {
    const wt = loadTex('agua', 1.1, 1.4, aniso);
    G.riverMesh.material.map = wt;
    G.riverMesh.material.color.set('#b8e4ff');
    G.riverMesh.material.roughness = 0.14;
    G.riverMesh.material.metalness = 0.22;
    G.riverMesh.material.needsUpdate = true;
    S.waterTexs.push({ t: wt, vx: 0.0, vy: -0.14 });
  }
  if (G.ocean && G.ocean.material) {
    // preserva o degradê da costa até o mar profundo e adiciona ondas/relevo animados com agua.webp
    const bt = loadTex('agua', 75, 65, aniso);
    G.ocean.material.bumpMap = bt;
    G.ocean.material.bumpScale = 0.45;
    G.ocean.material.roughness = 0.14;
    G.ocean.material.metalness = 0.24;
    G.ocean.material.needsUpdate = true;
    S.waterTexs.push({ t: bt, vx: 0.018, vy: 0.032 });
  }

  // relevo (colinas e montanhas): mistura sutil de grama.webp na base e rocha.webp no alto, preservando vertexColors e neve
  if (G.terrain && G.terrain.material) {
    enhanceTerrain(G.terrain.material, aniso);
  }

  // percorre o cenário para ajustar calçadas por tamanho, telhados, asfalto listrado, terra, grama, janelas e lagos
  const seenCanvas = new Set();
  const walkMats = new Map();
  let winIdx = 0;

  root.traverse(obj => {
    if (!obj.isMesh || !obj.material || Array.isArray(obj.material)) return;
    const mat = obj.material;

    // calçadas (MATS.walk): escala UV proporcional ao tamanho do bloco
    if (mat === MATS.walk && obj.geometry && obj.geometry.parameters) {
      const p = obj.geometry.parameters;
      const rx = Math.max(1, Math.round((p.width || 40) / 14));
      const rz = Math.max(1, Math.round((p.depth || p.height || 40) / 14));
      const key = rx + 'x' + rz;
      let wm = walkMats.get(key);
      if (!wm) {
        wm = mat.clone();
        wm.map = loadTex('calcada', rx, rz, aniso);
        wm.color.set('#f2ede2');
        wm.roughness = 0.88;
        wm.needsUpdate = true;
        walkMats.set(key, wm);
      }
      obj.material = wm;
      return;
    }

    // telhados (gable / hip)
    if (roofMatSet.has(mat)) {
      obj.material = getRoofMat(mat, obj.geometry && obj.geometry.type === 'ExtrudeGeometry');
      return;
    }

    // janelas da cidade principal (#bfe4f7)
    if (!mat.map && mat.color && mat.color.getHex() === 0xbfe4f7 && !mat.transparent) {
      obj.material = winMatPool[winIdx++ % winMatPool.length];
      return;
    }

    // lagos e fontes sem textura (Reserva, lago de criação, rio landmark, fonte do bairro)
    if (!mat.map && mat.color && obj !== G.sea && obj !== G.riverMesh && obj !== G.ocean) {
      const hx = mat.color.getHex();
      if (hx === 0x3f8fc8 || hx === 0x3f93cf || hx === 0x4fa3d8) {
        const gp = obj.geometry && obj.geometry.parameters;
        const rad = gp && gp.radius ? gp.radius : (gp && gp.width ? gp.width * 0.5 : 14);
        const rep = Math.max(1.2, rad / 11);
        const wt = loadTex('agua', rep, rep, aniso);
        const wm = mat.clone();
        wm.map = wt;
        wm.color.set('#c4ebff');
        wm.roughness = 0.14;
        wm.metalness = 0.2;
        wm.needsUpdate = true;
        obj.material = wm;
        S.waterTexs.push({ t: wt, vx: 0.025, vy: 0.02 });
        return;
      }
    }

    // areia extra (ex.: praia da avenida norte) com escala proporcional
    if (mat === MATS.sand && obj.geometry && obj.geometry.parameters) {
      const p = obj.geometry.parameters;
      if (p.width && p.height && (p.width > 100 || p.height < 100)) {
        const sm = mat.clone();
        sm.map = loadTex('areia', Math.max(1, p.width / 18), Math.max(1, p.height / 18), aniso);
        sm.color.set('#fff9ec');
        sm.roughness = 0.94;
        sm.needsUpdate = true;
        obj.material = sm;
        return;
      }
    }

    // texturas procedurais em canvas geradas pelo mundo.js
    if (mat.map && mat.map.isCanvasTexture) {
      const kind = classifyCanvas(mat.map);
      if (kind === 'asphaltStriped') {
        if (!seenCanvas.has(mat.map)) {
          seenCanvas.add(mat.map);
          const targetTex = mat.map;
          whenImg('asfalto', img => upgradeStripedAsphalt(targetTex, img));
        }
        mat.roughness = 0.86;
      } else if (kind === 'grass') {
        const rx = mat.map.repeat.x || 1, ry = mat.map.repeat.y || 1;
        mat.map = loadTex('grama', rx * 2.1, ry * 2.1, aniso);
        mat.color.set(grassTint);
        mat.roughness = 0.96;
        mat.needsUpdate = true;
      } else if (kind === 'dirt') {
        mat.map = loadTex('terra', 1.4, 1.4, aniso);
        mat.color.set('#f4e6d2');
        mat.roughness = 0.94;
        mat.needsUpdate = true;
      } else if (kind === 'windows') {
        if (!mat.emissiveMap) {
          const em = makeWinEmissive(mat.map.image);
          em.repeat.copy(mat.map.repeat);
          mat.emissiveMap = em;
          mat.emissive = new THREE.Color('#ffd074');
          mat.emissiveIntensity = 0;
          mat.needsUpdate = true;
          S.bldgWinMats.push(mat);
        }
      }
    }
  });
}

// textura fina, sombra suave perto do chão e reflexo do céu em paredes, pisos e águas, sem luz extra
function detalha(root) {
  const ag = baseTex.agua && baseTex.agua.source, vistos = new Set(); root.traverse(o => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m || vistos.has(m) || !m.isMeshStandardMaterial) continue; vistos.add(m); if (m.userData.lz || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) continue; const agua = !!(m.map && ag && m.map.source === ag) || (m.transparent && m.roughness <= .12 && /^#?[0-9a-f]*$/i.test(m.color.getHexString()) && m.color.b > m.color.r * 1.5), vid = !agua && (m.metalness > .25 || m.roughness < .3); m.userData.lz = 1;
    m.onBeforeCompile = sh => { luzU(sh); sh.uniforms.uTm = swayU; sh.vertexShader = 'varying vec3 vDW;\nvarying vec3 vDN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 dw = vec4(transformed, 1.); vec3 dn = objectNormal;\n#ifdef USE_INSTANCING\n dw = instanceMatrix * dw; dn = mat3(instanceMatrix) * dn;\n#endif\n vDW = (modelMatrix * dw).xyz; vDN = mat3(modelMatrix) * dn; }');
      sh.fragmentShader = LUZG + 'uniform float uTm;\nvarying vec3 vDW;\nvarying vec3 vDN;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 wn = normalize(vDN) * (gl_FrontFacing ? 1. : -1.), vd = cameraPosition - vDW; float ds = length(vd); vd /= ds; ' + (agua ? 'vec2 on = texture2D(uGr, vDW.xz * .03 + uTm * vec2(.012, .008)).rg + texture2D(uGr, vDW.xz * .021 - uTm * vec2(.009, .013)).gr - 1.; wn = normalize(vec3(on.x * .55, 1., on.y * .55)); vec3 rf = reflect(-vd, wn); rf.y = abs(rf.y); float fr = .04 + .8 * pow(1. - max(dot(vd, wn), 0.), 4.); vec3 sk = mix(uLH, uLT, smoothstep(0., .6, rf.y)) * .75; diffuseColor.rgb *= 1. - fr * .6; totalEmissiveRadiance += (sk * fr + uLC * pow(max(dot(rf, uLS), 0.), 160.) * 1.7) * uLK;' : 'vec3 an = abs(wn); vec2 gu = an.y > .6 ? vDW.xz : an.x > an.z ? vDW.zy : vDW.xy; float fa = 1. - smoothstep(50., 230., ds); float g1 = texture2D(uGr, gu * .17).r, g2 = texture2D(uGr, gu * .019).g; diffuseColor.rgb *= 1. + (g1 - .5) * .20 * fa + (g2 - .5) * .15; diffuseColor.rgb *= an.y > .6 ? 1. : mix(.78, 1., smoothstep(0., 3., vDW.y) );' + (vid ? ' vec3 rf = reflect(-vd, wn); float fr = pow(1. - max(dot(vd, wn), 0.), 3.); vec3 sk = mix(uLH, uLT, smoothstep(-.05, .7, rf.y)) * (rf.y < 0. ? .35 : 1.); totalEmissiveRadiance += (sk * (.05 + .5 * fr) + uLC * pow(max(dot(rf, uLS), 0.), 60.) * .8) * uLK;' : '')) + ' }'); };
    m.customProgramCacheKey = () => 'lz' + (agua ? 'A' : vid ? 'V' : 'P'); m.needsUpdate = true; } });
}

function enhanceTerrain(mat, aniso) {
  try {
    const tGrass = loadTex('grama', 1, 1, aniso);
    const tRock = loadTex('rocha', 1, 1, aniso);
    mat.onBeforeCompile = shader => {
      luzU(shader); shader.uniforms.uVisGrass = { value: tGrass }; shader.uniforms.uVisRock = { value: tRock };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vVisWPos;\nvarying vec3 vVisN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVisWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vVisN = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + LUZG + 'uniform sampler2D uVisGrass;\nuniform sampler2D uVisRock;\nvarying vec3 vVisWPos;\nvarying vec3 vVisN;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float vD = distance(cameraPosition, vVisWPos), vF = 1. - smoothstep(180., 900., vD);
          vec3 visG = texture2D(uVisGrass, vVisWPos.xz * 0.045).rgb;
          vec3 an = abs(normalize(vVisN)); vec2 ru = an.y > .72 ? vVisWPos.xz : an.x > an.z ? vVisWPos.zy : vVisWPos.xy;
          vec3 visR = texture2D(uVisRock, ru * 0.03).rgb;
          vec2 bl = texture2D(uGr, vVisWPos.xz * .0016).rg, md = texture2D(uGr, vVisWPos.xz * .011).rg;
          float pedra = max(smoothstep(52.0, 96.0, vVisWPos.y), smoothstep(.74, .5, an.y));
          float neve = smoothstep(125.0, 155.0, vVisWPos.y);
          vec3 capim = diffuseColor.rgb * mix(vec3(.86, .95, .78), vec3(1.16, 1.06, .92), bl.g) * (.86 + .3 * md.g);
          capim *= mix(1., clamp(dot(visG, vec3(.35, .5, .15)) / .52, .62, 1.32), .85 * vF);
          vec3 roc = mix(diffuseColor.rgb, vec3(.36, .33, .29), .75 * (1. - neve)) * mix(1., clamp(dot(visR, vec3(.33)) / .5, .55, 1.4), .9);
          diffuseColor.rgb = mix(capim, roc, pedra * (1. - neve * .8));
        `);
    };
    mat.customProgramCacheKey = () => 'vis_terrain_v2';
    mat.needsUpdate = true;
  } catch (_) { }
}

/* ---------------- 2. iluminação aprimorada e luzes noturnas ---------------- */
function initLighting(root, G, W, MATS) {
  // sombras mais suaves sem custo extra no celular
  if (G.sun && G.sun.shadow) {
    G.sun.shadow.radius = 3.2;
    G.sun.shadow.bias = -0.0004;
    G.sun.shadow.normalBias = 0.035;
  }

  // coleta a posição exata no mundo de cada luminária (postes da cidade, rodovia, bairro e parques)
  root.updateMatrixWorld(true);
  const bulbs = [];
  const lampH = MATS.lampH, pkLampG = MATS.pklampG;
  root.traverse(obj => {
    if (!obj.isMesh) return;
    if (obj.material === lampH) {
      // cabeça do poste tem geometria deslocada em (4.8, 14.7, 0) ou refletor do estádio centralizado
      const isHead = obj.geometry && obj.geometry.boundingBox == null;
      if (obj.geometry && !obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry && obj.geometry.boundingBox;
      if (bb) bb.getCenter(_v1); else _v1.set(0, 0, 0);
      _v1.applyMatrix4(obj.matrixWorld);
      if (_v1.y < 25) bulbs.push({ x: _v1.x, y: _v1.y - 0.3, z: _v1.z }); // ignora torres altas de estádio para poça no chão
    } else if (pkLampG && obj.material === pkLampG) {
      _v1.set(0, 0, 0).applyMatrix4(obj.matrixWorld);
      bulbs.push({ x: _v1.x, y: _v1.y, z: _v1.z });
    }
  });
  S.lampBulbs = bulbs.length ? bulbs : (G.lamps || []).map(l => ({ x: l.x, y: 14.2, z: l.z }));

  // halos suaves e poças de luz no chão para TODOS os postes (só 2 draw calls!)
  if (S.lampBulbs.length) {
    const haloTex = makeGlowTex('rgba(255,244,200,0.92)', 'rgba(255,198,108,0.34)');
    const poolTex = makeGlowTex('rgba(255,212,130,0.42)', 'rgba(255,186,95,0.16)');

    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex, color: '#ffdf9a', transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTex, color: '#ffd080', transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
    });

    const haloGeo = new THREE.PlaneGeometry(11, 11);
    const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, S.lampBulbs.length * 2);
    const poolGeo = new THREE.PlaneGeometry(30, 30);
    poolGeo.rotateX(-Math.PI / 2);
    const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, S.lampBulbs.length);

    let hi = 0;
    for (let i = 0; i < S.lampBulbs.length; i++) {
      const l = S.lampBulbs[i];
      _v1.set(l.x, l.y, l.z);
      _q.setFromAxisAngle(_up, 0.35);
      _s.set(1, 1, 1);
      _m4.compose(_v1, _q, _s);
      haloMesh.setMatrixAt(hi++, _m4);

      _q.setFromAxisAngle(_up, 0.35 + Math.PI / 2);
      _m4.compose(_v1, _q, _s);
      haloMesh.setMatrixAt(hi++, _m4);

      _v1.set(l.x, 0.32, l.z);
      _q.identity();
      _m4.compose(_v1, _q, _s);
      poolMesh.setMatrixAt(i, _m4);
    }
    haloMesh.instanceMatrix.needsUpdate = true;
    poolMesh.instanceMatrix.needsUpdate = true;
    haloMesh.frustumCulled = false;
    poolMesh.frustumCulled = false;
    haloMesh.renderOrder = 3;
    poolMesh.renderOrder = 2;
    root.add(haloMesh, poolMesh);
    S.lampHaloMat = haloMat;
    S.lampPoolMat = poolMat;
    S.disposables.push(haloGeo, haloMat, haloTex, poolGeo, poolMat, poolTex);
  }

  // 2 PointLights leves (sem sombra) que acompanham os 2 postes mais próximos do carro à noite
  S.lampLights = [];
  for (let i = 0; i < 2; i++) {
    const pl = new THREE.PointLight('#ffbf6b', 0, 56, 1.7);
    pl.position.set(0, -100, 0);
    W.scene.add(pl);
    S.lampLights.push(pl);
  }
}

/* ---------------- 3. detalhes do cenário (lixeiras, bancos, placas, flores, pedras) ---------------- */
function hash(a, b) {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

function isFreeSpot(x, z, G, roadAt, inWater, margin = 3.5) {
  if (inWater && inWater(x, z)) return false;
  if (G.pads && G.pads.some(p => Math.hypot(p.x - x, p.z - z) < (p.r || 12) + margin)) return false;
  if (G.aabb && G.aabb.some(b => x > b.x0 - margin && x < b.x1 + margin && z > b.z0 - margin && z < b.z1 + margin)) return false;
  if (G.circ && G.circ.some(c => Math.hypot(c.x - x, c.z - z) < c.r + margin)) return false;
  return true;
}

function makeSignTex(kind, txt, sub) {
  const key = kind + '|' + (txt || '') + '|' + (sub || '');
  if (S.signTexCache[key]) return S.signTexCache[key];
  const c = document.createElement('canvas'); c.width = 160; c.height = 160;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 160, 160);

  if (kind === 'pare') {
    // placa octogonal PARE
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + i * Math.PI / 4;
      const px = 80 + Math.cos(a) * 72, py = 80 + Math.sin(a) * 72;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
    g.fillStyle = '#c82424'; g.fill();
    g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PARE', 80, 82);
  } else if (kind === 'vel') {
    // placa circular de velocidade
    g.beginPath(); g.arc(80, 80, 68, 0, Math.PI * 2);
    g.fillStyle = '#ffffff'; g.fill();
    g.lineWidth = 14; g.strokeStyle = '#c82424'; g.stroke();
    g.fillStyle = '#1b1b1f'; g.font = '900 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt || '60', 80, 72);
    g.font = '700 22px Arial'; g.fillText('km/h', 80, 114);
  } else if (kind === 'aviso') {
    // losango amarelo de advertência
    g.save(); g.translate(80, 80); g.rotate(Math.PI / 4);
    g.fillStyle = '#f2b824'; g.strokeStyle = '#1b1b1f'; g.lineWidth = 8;
    g.beginPath(); g.roundRect(-52, -52, 104, 104, 12); g.fill(); g.stroke();
    g.restore();
    g.font = '56px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt || '⚠️', 80, 82);
  } else {
    // placa de madeira rústica informativa
    g.fillStyle = '#8b5e36'; g.strokeStyle = '#4a2e16'; g.lineWidth = 7;
    g.beginPath(); g.roundRect(8, 28, 144, 104, 10); g.fill(); g.stroke();
    g.fillStyle = '#fff5df'; g.font = '800 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt || 'VALE', 80, sub ? 66 : 80);
    if (sub) { g.font = '700 20px Arial'; g.fillStyle = '#ffe09e'; g.fillText(sub, 80, 102); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  S.signTexCache[key] = t;
  S.disposables.push(t);
  return t;
}

function addProps(root, G, ctx) {
  const { D } = G;
  const { T, SEASON, terrainH, roadAt, inWater } = ctx;
  const aniso = S.maxAniso;
  const W0 = D.CN * T, H0 = D.rows * T;
  const L = G.L;

  const benchSpots = [];  // { x, z, ry }
  const binSpots = [];    // { x, z, ry }
  const signSpots = [];   // { x, z, ry, kind, txt, sub, wood }
  const flowerSpots = []; // { x, z, s, c }
  const rockSpots = [];   // { x, z, y, sx, sy, sz, ry, rx, rz, tint }

  // 1) Cidade principal: bancos, lixeiras, placas e canteiros de flores nas calçadas e praças
  D.roadX.forEach((cx, ix) => {
    const xR = cx * T + T / 2;
    D.roadY.forEach((cy, iy) => {
      const zR = cy * T + T / 2;
      // placas de trânsito em esquinas alternadas
      if ((ix + iy) % 2 === 0) {
        const sx = xR - T / 2 - 2.6, sz = zR - T / 2 - 2.6;
        if (sx > 6 && sx < W0 - 6 && sz > 6 && sz < H0 - 6 && isFreeSpot(sx, sz, G, roadAt, inWater, 1.8)) {
          const kind = (ix + iy) % 4 === 0 ? 'pare' : 'vel';
          signSpots.push({ x: sx, z: sz, ry: iy % 2 ? Math.PI : 0, kind, txt: '50' });
        }
      }
      // bancos e lixeiras no meio dos quarteirões ao longo das avenidas
      if (cy + 1 < D.rows) {
        const mz = zR + T * 0.95;
        const bx = xR + T / 2 + 2.8;
        if (mz < H0 - 20 && bx < W0 - 8 && isFreeSpot(bx, mz, G, roadAt, inWater, 2.2)) {
          benchSpots.push({ x: bx, z: mz, ry: -Math.PI / 2 });
          if (isFreeSpot(bx, mz + 4.4, G, roadAt, inWater, 1.5)) binSpots.push({ x: bx, z: mz + 4.4, ry: 0 });
        }
      }
    });
  });

  // praças, parques e jardins de casas na cidade principal
  (D.lots || []).forEach(l => {
    const cx = l.x * T + T / 2, cz = l.y * T + T / 2;
    if (l.t === 'praca' || l.t === 'parque' || (l.t === 'proj' && l.pk === 'parque')) {
      [[-10, 0, Math.PI / 2], [10, 0, -Math.PI / 2], [0, -10, 0], [0, 10, Math.PI]].forEach(([dx, dz, ry], idx) => {
        if (isFreeSpot(cx + dx, cz + dz, G, roadAt, inWater, 1.8)) {
          benchSpots.push({ x: cx + dx, z: cz + dz, ry });
          if (idx % 2 === 0 && isFreeSpot(cx + dx + 3.2, cz + dz, G, roadAt, inWater, 1.2)) {
            binSpots.push({ x: cx + dx + 3.2, z: cz + dz, ry });
          }
        }
      });
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + hash(cx, k) * 0.3;
        const rad = 8 + hash(k, cz) * 7.5;
        const fx = cx + Math.cos(a) * rad, fz = cz + Math.sin(a) * rad;
        if (isFreeSpot(fx, fz, G, roadAt, inWater, 1.0)) flowerSpots.push({ x: fx, z: fz, s: 0.9 + hash(fx, fz) * 0.5, c: k });
      }
    } else if (l.t === 'casa' && !l.cons) {
      for (let k = 0; k < 4; k++) {
        const fx = cx + (k < 2 ? -12 : 12) + (hash(cx + k, cz) - 0.5) * 4;
        const fz = cz + (k % 2 ? 12 : -12) + (hash(cz, cx + k) - 0.5) * 4;
        if (isFreeSpot(fx, fz, G, roadAt, inWater, 0.9)) flowerSpots.push({ x: fx, z: fz, s: 0.85 + hash(fx, fz) * 0.35, c: k + l.x });
      }
    }
  });

  // 2) Bairro Jardim Germine: bancos na avenida comercial, praça, lixeiras e flores
  if (L && L.B && D.bairro) {
    const B = L.B;
    B.shops.forEach((sh, i) => {
      const bx = sh.x + 22, bz = B.z[0] - T / 2 - 3.2;
      if (isFreeSpot(bx, bz, G, roadAt, inWater, 1.8)) benchSpots.push({ x: bx, z: bz, ry: 0 });
      if (i % 2 === 0 && isFreeSpot(bx + 4.4, bz, G, roadAt, inWater, 1.2)) binSpots.push({ x: bx + 4.4, z: bz, ry: 0 });
      if (sh.k === 'floricultura') {
        for (let k = 0; k < 12; k++) flowerSpots.push({ x: sh.x - 16 + k * 3, z: sh.z + 15.5, s: 1.05, c: k });
      }
    });
    if (B.praca) {
      const P2 = B.praca;
      [[-13, 0, Math.PI / 2], [13, 0, -Math.PI / 2], [0, -13, 0], [0, 13, Math.PI]].forEach(([dx, dz, ry], idx) => {
        benchSpots.push({ x: P2.x + dx, z: P2.z + dz, ry });
        if (idx < 2) binSpots.push({ x: P2.x + dx, z: P2.z + dz + 4.2, ry });
      });
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        flowerSpots.push({ x: P2.x + Math.cos(a) * (11 + (k % 3) * 2.5), z: P2.z + Math.sin(a) * (11 + (k % 2) * 2.5), s: 1, c: k });
      }
    }
    // placa de velocidade na entrada do bairro
    signSpots.push({ x: L.rodX0 + T / 2 + 12, z: B.z[0] + T / 2 + 4, ry: -Math.PI / 2, kind: 'vel', txt: '40' });
  }

  // 3) Estrada da roça (fazendas): placas de animais, flores nas entradas e pedras rurais
  if (G.hw && G.hw.length > 20) {
    [16, 48, 84].forEach((idx, i) => {
      const p = G.hw[Math.min(G.hw.length - 1, idx)];
      if (!p) return;
      const sd = i % 2 ? 1 : -1;
      signSpots.push({ x: p[0], z: p[1] + sd * (T / 2 + 5.5), ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, kind: i === 1 ? 'aviso' : 'vel', txt: i === 1 ? '🐄' : '60' });
    });
    // flores ao longo das margens da estrada da roça
    for (let i = 4; i < G.hw.length - 2; i += 3) {
      const [hx2, hz2] = G.hw[i];
      for (const sd of [-1, 1]) {
        const fx = hx2 + (hash(i, sd) - 0.5) * 14;
        const fz = hz2 + sd * (T / 2 + 7 + hash(sd, i) * 16);
        if (isFreeSpot(fx, fz, G, roadAt, inWater, 1.5)) flowerSpots.push({ x: fx, z: fz, s: 0.9 + hash(fx, fz) * 0.45, c: i + (sd > 0 ? 3 : 0) });
      }
    }
  }

  // 4) Avenida da praia, Feira Permanente e orla: bancos virados para o mar, lixeiras, placas e pedras costeiras
  if (G.fxr != null) {
    const xr = G.fxr;
    // bancos e lixeiras na Feira Permanente
    if (G.feira) {
      for (let i = -2; i <= 2; i++) {
        const bx = G.feira.x + i * 16, bz = G.feira.z + 21;
        if (isFreeSpot(bx, bz, G, roadAt, inWater, 1.8)) benchSpots.push({ x: bx, z: bz, ry: Math.PI });
        if (i % 2 === 0 && isFreeSpot(bx + 4.5, bz, G, roadAt, inWater, 1.2)) binSpots.push({ x: bx + 4.5, z: bz, ry: 0 });
      }
    }
    // bancos de frente para o mar aberto
    for (let x = xr - 220; x <= xr + 260; x += 55) {
      if (Math.abs(x - xr) < 30 || Math.abs(x - (xr + 150)) < 24) continue;
      if (isFreeSpot(x, -424, G, roadAt, inWater, 2)) benchSpots.push({ x, z: -424, ry: Math.PI });
      if (Math.abs(x) % 110 < 55 && isFreeSpot(x + 4.5, -424, G, roadAt, inWater, 1.2)) binSpots.push({ x: x + 4.5, z: -424, ry: 0 });
    }
    signSpots.push({ x: xr - T / 2 - 4, z: -120, ry: 0, kind: 'aviso', txt: '🚶' });
    signSpots.push({ x: xr + T / 2 + 4, z: -360, ry: Math.PI, kind: 'wood', txt: 'PRAIA', sub: 'pesca e farol', wood: true });
    // pedras na costa norte e na beira do mar leste
    for (let i = 0; i < 48; i++) {
      const rx = xr - 650 + hash(i, 7.1) * 1450;
      const rz = -444 + hash(7.1, i) * 20;
      if (Math.abs(rx - xr) < 28 || Math.abs(rx - (xr + 150)) < 22) continue;
      const sc = 0.8 + hash(i, 3.3) * 2.2;
      rockSpots.push({ x: rx, z: rz, y: 0.05, sx: sc * 1.2, sy: sc * 0.65, sz: sc, ry: hash(i, 1) * 6.28, rx: 0, rz: 0, tint: 0.85 + hash(i, 9) * 0.25 });
    }
  }

  // 5) Rodovia das 10 cidades, cidades regionais, Rio Grande e Reserva Ecológica
  if (L) {
    // placas na rodovia
    const rodSigns = [
      [L.H0 + 160, 1, 'vel', '80', null, false],
      [L.H0 + 520, -1, 'aviso', '↪️', null, false],
      [L.forestZ0 - 140, -1, 'aviso', '🦌', null, false],
      [L.forestZ0 + 80, 1, 'vel', '40', null, false],
      [L.rodZ1 - 120, -1, 'wood', 'RESERVA', 'ecológica', true]
    ];
    rodSigns.forEach(([z, sd, kind, txt, sub, wood]) => {
      const x = L.hx(z) + sd * (T / 2 + 5.5);
      if (isFreeSpot(x, z, G, roadAt, inWater, 1.5)) signSpots.push({ x, z, ry: sd > 0 ? Math.PI : 0, kind, txt, sub, wood });
    });

    // bancos e lixeiras em cada cidade regional
    for (let i = 0; i < L.nC; i++) {
      const c = L.city(i);
      const bx = c.xc + c.sd * 28, bz = c.zc - T / 2 - 4;
      if (isFreeSpot(bx, bz, G, roadAt, inWater, 1.8)) {
        benchSpots.push({ x: bx, z: bz, ry: 0 });
        binSpots.push({ x: bx + 4.6, z: bz, ry: 0 });
      }
      const bx2 = c.xc - c.sd * 28, bz2 = c.zc + T / 2 + 4;
      if (isFreeSpot(bx2, bz2, G, roadAt, inWater, 1.8)) {
        benchSpots.push({ x: bx2, z: bz2, ry: Math.PI });
        binSpots.push({ x: bx2 - 4.6, z: bz2, ry: 0 });
      }
      // flores na entrada da praça de cada cidade regional
      for (let k = 0; k < 6; k++) {
        const fx = c.xb - c.sd * 40 + (hash(i * 11, k) - 0.5) * 34;
        const fz = c.zc + T / 2 + 12 + hash(k, i * 11) * 18;
        if (isFreeSpot(fx, fz, G, roadAt, inWater, 1.2)) flowerSpots.push({ x: fx, z: fz, s: 0.95, c: i + k });
      }
    }

    // bancos, flores e pedras na Reserva Ecológica
    if (L.resX != null && L.resZ != null) {
      const rx = L.resX, rz = L.resZ;
      for (let k = 0; k < 4; k++) {
        const a = -0.6 + k * 0.45;
        const bx = L.lake.x + Math.cos(a) * (L.lake.r + 12), bz = L.lake.z + Math.sin(a) * (L.lake.r + 12);
        if (isFreeSpot(bx, bz, G, roadAt, inWater, 2)) benchSpots.push({ x: bx, z: bz, ry: Math.atan2(L.lake.x - bx, L.lake.z - bz) });
      }
      binSpots.push({ x: rx + 52, z: rz + 32, ry: 0 });
      for (let k = 0; k < 28; k++) {
        const a = hash(k, 42) * Math.PI * 2, d = 32 + hash(42, k) * 125;
        const fx = rx + Math.cos(a) * d, fz = rz + Math.sin(a) * d;
        if (isFreeSpot(fx, fz, G, roadAt, inWater, 1.5)) flowerSpots.push({ x: fx, z: fz, s: 1.0 + hash(fx, fz) * 0.5, c: k });
      }
      // pedras na margem do lago da reserva
      for (let k = 0; k < 34; k++) {
        const a = (k / 34) * Math.PI * 2 + hash(k, 19) * 0.14;
        const rad = L.lake.r + 1.5 + hash(19, k) * 7;
        const px = L.lake.x + Math.cos(a) * rad, pz = L.lake.z + Math.sin(a) * rad;
        if (!isFreeSpot(px, pz, G, roadAt, inWater, 1.2)) continue;
        const sc = 0.9 + hash(k, 8) * 2.1;
        rockSpots.push({ x: px, z: pz, y: 0.05, sx: sc * 1.25, sy: sc * 0.72, sz: sc, ry: hash(k, 3) * 6.28, rx: 0, rz: 0, tint: 0.8 + hash(k, 5) * 0.3 });
      }
    }

    // pedras naturais ao longo das margens do Rio Grande
    if (L.river && L.river.length) {
      for (let i = 2; i < L.river.length; i += 4) {
        const [rx, rz] = L.river[i];
        const sd = i % 8 === 2 ? -1 : 1;
        const px = rx + sd * (19 + hash(i, 2.7) * 9);
        const pz = rz + (hash(2.7, i) - 0.5) * 12;
        if (!isFreeSpot(px, pz, G, roadAt, inWater, 1.8)) continue;
        const sc = 0.9 + hash(i, 4.1) * 2.2;
        const ty = terrainH ? terrainH(px, pz) : 0;
        rockSpots.push({ x: px, z: pz, y: ty, sx: sc * 1.3, sy: sc * 0.68, sz: sc, ry: hash(i, 6) * 6.28, rx: 0.1, rz: -0.1, tint: 0.82 + hash(i, 2) * 0.28 });
      }
    }
  }

  // 6) Pedras e matacões espalhados por colinas, encostas e beira de estradas rurais
  for (let i = 0; i < 220; i++) {
    const px = -2400 + hash(i, 13.7) * (W0 + 3600);
    const pz = -380 + hash(13.7, i) * (H0 + (L ? L.rodZ1 - H0 + 400 : 1200));
    if (px > -20 && px < W0 + 20 && pz > -20 && pz < H0 + 20) continue; // fora do miolo urbano
    if (roadAt && roadAt(px, pz) !== 'grama') continue;
    if (!isFreeSpot(px, pz, G, roadAt, inWater, 4)) continue;
    const ty = terrainH ? terrainH(px, pz) : 0;
    if (ty > 120) continue;
    const sc = 1.0 + Math.pow(hash(i, 9.3), 1.6) * 3.8;
    rockSpots.push({
      x: px, z: pz, y: ty - 0.25,
      sx: sc * (0.9 + hash(i, 1.1) * 0.55),
      sy: sc * (0.55 + hash(i, 2.2) * 0.45),
      sz: sc * (0.85 + hash(i, 3.3) * 0.55),
      ry: hash(i, 4.4) * Math.PI * 2,
      rx: (hash(i, 5.5) - 0.5) * 0.35,
      rz: (hash(i, 6.6) - 0.5) * 0.35,
      tint: 0.78 + hash(i, 7.7) * 0.32
    });
  }

  // 7) Flores silvestres extras nas bordas da cidade, fazendas e campos
  for (let i = 0; i < 160; i++) {
    const fx = -1100 + hash(i, 29.1) * (W0 + 1800);
    const fz = -380 + hash(29.1, i) * (H0 + 1400);
    if (roadAt && roadAt(fx, fz) !== 'grama') continue;
    if (!isFreeSpot(fx, fz, G, roadAt, inWater, 2)) continue;
    const ty = terrainH ? terrainH(fx, fz) : 0;
    if (ty > 30) continue;
    flowerSpots.push({ x: fx, z: fz, y: ty, s: 0.85 + hash(i, 11.4) * 0.55, c: i });
  }

  /* ---- Instanciação leve (poucos draw calls para rodar suave no celular) ---- */

  // A) BANCOS (assento + encosto de madeira.webp + pés de ferro fundido)
  // colisões dos objetos de rua (bancos, lixeiras, placas e pedras grandes)
  if (G.circ) {
    benchSpots.forEach(b => G.circ.push({ x: b.x - Math.sin(b.ry) * 0 , z: b.z, r: 1.7, prop: 1 }));
    binSpots.forEach(b => G.circ.push({ x: b.x, z: b.z, r: .7, prop: 1 }));
    signSpots.forEach(b => G.circ.push({ x: b.x, z: b.z, r: .45, prop: 1 }));
    rockSpots.forEach(r => { const rr = Math.max(r.sx, r.sz) * .62; if (rr > .7) G.circ.push({ x: r.x, z: r.z, r: rr, prop: 1 }); });
  }
  if (benchSpots.length) {
    const woodMat = new THREE.MeshStandardMaterial({ map: loadTex('madeira', 1, 0.5, aniso), color: '#e6be92', roughness: 0.82 });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.45, metalness: 0.65 });
    const seatGeo = new THREE.BoxGeometry(4.4, 0.28, 1.35);
    const backGeo = new THREE.BoxGeometry(4.4, 0.95, 0.22);
    const legGeo = new THREE.BoxGeometry(0.28, 1.25, 1.25);

    const n = benchSpots.length;
    const mSeat = new THREE.InstancedMesh(seatGeo, woodMat, n);
    const mBack = new THREE.InstancedMesh(backGeo, woodMat, n);
    const mLegs = new THREE.InstancedMesh(legGeo, ironMat, n * 2);
    const localM = new THREE.Matrix4(), worldM = new THREE.Matrix4();

    benchSpots.forEach((b, i) => {
      const y0 = (terrainH ? terrainH(b.x, b.z) : 0) + 0.16;
      _v1.set(b.x, y0, b.z);
      _q.setFromAxisAngle(_up, b.ry);
      _s.set(1, 1, 1);
      worldM.compose(_v1, _q, _s);

      localM.makeTranslation(0, 1.12, 0);
      _m4.multiplyMatrices(worldM, localM); mSeat.setMatrixAt(i, _m4);

      localM.makeRotationX(-0.18); localM.setPosition(0, 1.75, -0.58);
      _m4.multiplyMatrices(worldM, localM); mBack.setMatrixAt(i, _m4);

      localM.makeTranslation(-1.75, 0.62, 0);
      _m4.multiplyMatrices(worldM, localM); mLegs.setMatrixAt(i * 2, _m4);

      localM.makeTranslation(1.75, 0.62, 0);
      _m4.multiplyMatrices(worldM, localM); mLegs.setMatrixAt(i * 2 + 1, _m4);
    });
    [mSeat, mBack, mLegs].forEach(m => { m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; root.add(m); });
    S.disposables.push(seatGeo, backGeo, legGeo, woodMat, ironMat);
  }

  // B) LIXEIRAS (corpo verde-floresta + tampa cinza + aro superior)
  if (binSpots.length) {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#2b7a5a', roughness: 0.62, metalness: 0.18 });
    const lidMat = new THREE.MeshStandardMaterial({ color: '#394048', roughness: 0.45, metalness: 0.55 });
    const bodyGeo = new THREE.CylinderGeometry(0.95, 0.78, 2.5, 9);
    const lidGeo = new THREE.CylinderGeometry(1.04, 1.04, 0.34, 9);
    const capGeo = new THREE.SphereGeometry(0.92, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);

    const n = binSpots.length;
    const mBody = new THREE.InstancedMesh(bodyGeo, bodyMat, n);
    const mLid = new THREE.InstancedMesh(lidGeo, lidMat, n);
    const mCap = new THREE.InstancedMesh(capGeo, lidMat, n);

    binSpots.forEach((b, i) => {
      const y0 = (terrainH ? terrainH(b.x, b.z) : 0) + 0.16;
      _q.identity(); _s.set(1, 1, 1);
      _v1.set(b.x, y0 + 1.25, b.z); _m4.compose(_v1, _q, _s); mBody.setMatrixAt(i, _m4);
      _v1.set(b.x, y0 + 2.55, b.z); _m4.compose(_v1, _q, _s); mLid.setMatrixAt(i, _m4);
      _v1.set(b.x, y0 + 2.68, b.z); _m4.compose(_v1, _q, _s); mCap.setMatrixAt(i, _m4);
    });
    [mBody, mLid, mCap].forEach(m => { m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; root.add(m); });
    S.disposables.push(bodyGeo, lidGeo, capGeo, bodyMat, lidMat);
  }

  // C) PLACAS (poste metálico ou de madeira + placa frente/verso legível)
  if (signSpots.length) {
    const poleGeo = new THREE.CylinderGeometry(0.18, 0.2, 7.6, 6); poleGeo.translate(0, 3.8, 0);
    const plateGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const metalMat = new THREE.MeshStandardMaterial({ color: '#6b727a', metalness: 0.6, roughness: 0.4 });
    const woodPoleMat = new THREE.MeshStandardMaterial({ map: loadTex('madeira', 0.5, 2, aniso), color: '#b88c60', roughness: 0.88 });
    const backMat = new THREE.MeshStandardMaterial({ color: '#9ea4aa', metalness: 0.4, roughness: 0.55 });
    const sgGroup = new THREE.Group();

    signSpots.forEach(sp => {
      const y0 = (terrainH ? terrainH(sp.x, sp.z) : 0) + 0.14;
      const g = new THREE.Group(); g.position.set(sp.x, y0, sp.z); g.rotation.y = sp.ry;
      const pole = new THREE.Mesh(poleGeo, sp.wood ? woodPoleMat : metalMat);
      pole.castShadow = true; g.add(pole);

      const tex = makeSignTex(sp.kind, sp.txt, sp.sub);
      const pMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, roughness: 0.45 });
      S.disposables.push(pMat);
      const face = new THREE.Mesh(plateGeo, pMat);
      face.position.set(0, 7.2, 0.22); g.add(face);
      const back = new THREE.Mesh(plateGeo, sp.wood ? pMat : backMat);
      back.position.set(0, 7.2, -0.22); back.rotation.y = Math.PI; g.add(back);
      sgGroup.add(g);
    });
    root.add(sgGroup);
    S.disposables.push(poleGeo, plateGeo, metalMat, woodPoleMat, backMat);
  }

  // D) FLORES (folhagem verde + corola colorida + miolo amarelo)
  if (flowerSpots.length) {
    const leafGeo = new THREE.ConeGeometry(0.95, 0.75, 5); leafGeo.translate(0, 0.35, 0);
    const petalGeo = new THREE.DodecahedronGeometry(0.56, 0); petalGeo.scale(1.15, 0.65, 1.15); petalGeo.translate(0, 0.92, 0);
    const coreGeo = new THREE.SphereGeometry(0.24, 5, 4); coreGeo.translate(0, 1.12, 0);

    const leafMat = new THREE.MeshStandardMaterial({ color: SEASON === 1 ? '#8a8d40' : SEASON === 2 ? '#6f8558' : '#4a8e34', roughness: 0.9, flatShading: true });
    const petalMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, flatShading: true });
    const coreMat = new THREE.MeshStandardMaterial({ color: '#ffd447', roughness: 0.65 });

    const palette = SEASON === 3
      ? ['#ff66b8', '#ffd23f', '#ffffff', '#b36eff', '#ff7b47', '#66d0ff']
      : SEASON === 1
        ? ['#f09b38', '#e8682c', '#f5cb4c', '#fff0c8']
        : SEASON === 2
          ? ['#ffffff', '#dbe9ff', '#e8d8ff']
          : ['#ffd23f', '#ff6f91', '#ffffff', '#ff964f', '#c77dff'];

    const n = flowerSpots.length;
    const mLeaf = new THREE.InstancedMesh(leafGeo, leafMat, n);
    const mPetal = new THREE.InstancedMesh(petalGeo, petalMat, n);
    const mCore = new THREE.InstancedMesh(coreGeo, coreMat, n);

    flowerSpots.forEach((f, i) => {
      const y0 = (f.y != null ? f.y : (terrainH ? terrainH(f.x, f.z) : 0)) + 0.14;
      _v1.set(f.x, y0, f.z);
      _q.setFromAxisAngle(_up, hash(f.x, f.z) * Math.PI * 2);
      _s.setScalar(f.s || 1);
      _m4.compose(_v1, _q, _s);
      mLeaf.setMatrixAt(i, _m4);
      mPetal.setMatrixAt(i, _m4);
      mCore.setMatrixAt(i, _m4);
      mPetal.setColorAt(i, _c1.set(palette[Math.abs(f.c || i) % palette.length]));
    });
    if (mPetal.instanceColor) mPetal.instanceColor.needsUpdate = true;
    [mLeaf, mPetal, mCore].forEach(m => { m.instanceMatrix.needsUpdate = true; m.receiveShadow = true; m.userData.fatia = 240; root.add(m); });
    S.disposables.push(leafGeo, petalGeo, coreGeo, leafMat, petalMat, coreMat);
  }

  // E) PEDRAS E ROCHAS (texturizadas com img/tex/rocha.webp, facetadas e variadas)
  if (rockSpots.length) {
    const rockGeo = new THREE.DodecahedronGeometry(1.15, 1);
    // deforma levemente os vértices para silhueta orgânica de rocha natural
    const pos = rockGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const k = 0.84 + hash(vx * 7.3 + vy * 3.1, vz * 5.7 + vy * 2.3) * 0.34;
      pos.setXYZ(i, vx * k, vy * (vy < 0 ? 0.55 : k), vz * k);
    }
    rockGeo.computeVertexNormals();

    const rockMat = new THREE.MeshStandardMaterial({
      map: loadTex('rocha', 1.4, 1.4, aniso),
      color: '#e6e2da', roughness: 0.92, metalness: 0.04, flatShading: true
    });
    const mRock = new THREE.InstancedMesh(rockGeo, rockMat, rockSpots.length);
    const eul = new THREE.Euler();
    rockSpots.forEach((r, i) => {
      _v1.set(r.x, r.y + r.sy * 0.38, r.z);
      eul.set(r.rx, r.ry, r.rz);
      _q.setFromEuler(eul);
      _s.set(r.sx, r.sy, r.sz);
      _m4.compose(_v1, _q, _s);
      mRock.setMatrixAt(i, _m4);
      const t = r.tint || 1;
      mRock.setColorAt(i, _c1.setRGB(t, t * 0.98, t * 0.94));
    });
    if (mRock.instanceColor) mRock.instanceColor.needsUpdate = true;
    mRock.instanceMatrix.needsUpdate = true;
    mRock.castShadow = true;
    mRock.receiveShadow = true;
    mRock.userData.fatia = 420;
    root.add(mRock);
    S.disposables.push(rockGeo, rockMat);
  }
}

/* ---------------- API pública chamada pelo mundo.js ---------------- */
export function init(root, G, ctx) {
  dispose();
  const maxAniso = (ctx.W && ctx.W.R) ? Math.min(8, ctx.W.R.capabilities.getMaxAnisotropy()) : 4;
  S = {
    maxAniso,
    onImgReady: {},
    waterTexs: [],
    cityWinMats: [],
    bldgWinMats: [],
    signTexCache: {},
    lampHaloMat: null,
    lampPoolMat: null,
    lampLights: [],
    disposables: [],
    nightF: 0,
    sunDir: new THREE.Vector3(-0.5, 0.8, -0.35),
    scene: ctx.W ? ctx.W.scene : null
  };
  applyTextures(root, G, ctx);
  initLighting(root, G, ctx.W, ctx.MATS);
  addProps(root, G, ctx);
  try { detalha(root); } catch (e) { console.warn('detalhe', e); }
}

export function dayNight(G, W, DN, MATS, k, dusk, gray) {
  if (!S || !G || !W || !W.scene) return;
  const t = DN.tod();
  // fatores suaves de manhã (05:30..09:00) e fim de tarde (15:30..19:00)
  const dawn = Math.max(0, 1 - Math.abs(t - 0.285) / 0.085) * Math.min(1, k * 2.5);
  const sunset = Math.max(0, 1 - Math.abs(t - 0.715) / 0.085) * Math.min(1, k * 2.5);
  const golden = Math.max(dawn, sunset, dusk * 0.85);
  const nightF = THREE.MathUtils.clamp((0.46 - k) / 0.34, 0, 1);
  S.nightF = nightF;

  // direção real do sol no arco do céu (acompanha o ciclo manhã → meio-dia → fim de tarde)
  const ang = (t - 0.25) * Math.PI * 2;
  const sunElev = Math.sin(ang);
  if (sunElev > -0.05) {
    S.sunDir.set(Math.cos(ang) * 0.92, Math.max(0.28, sunElev), 0.38).normalize();
  } else {
    // à noite, luz direcional suave vinda da lua
    S.sunDir.set(-Math.cos(ang) * 0.65, Math.max(0.35, -sunElev), -0.38).normalize();
  }

  // sol mais quente de manhã e no fim da tarde
  if (G.sun) {
    _cSun.copy(COL_SUN_NOON);
    if (dawn > 0.01) _cSun.lerp(COL_SUN_DAWN, dawn * 0.88);
    if (sunset > 0.01) _cSun.lerp(COL_SUN_DUSK, sunset * 0.95);
    if (nightF > 0.01) _cSun.lerp(COL_SUN_NIGHT, nightF * 0.92);
    if (gray > 0.01) _cSun.lerp(_c1.set('#d8e2ec'), gray * 0.65);
    G.sun.color.copy(_cSun);
    const dayInt = 0.75 + 2.25 * k + golden * 0.25;
    G.sun.intensity = dayInt * (1 - gray * 0.62);
  }

  // luz ambiente do céu (HemisphereLight) com temperatura realista de céu e solo
  if (G.hemi) {
    _cSky.copy(COL_SKY_NOON);
    _cGnd.copy(COL_GND_NOON);
    if (dawn > 0.01) { _cSky.lerp(COL_SKY_DAWN, dawn * 0.85); _cGnd.lerp(COL_GND_DAWN, dawn * 0.75); }
    if (sunset > 0.01) { _cSky.lerp(COL_SKY_DUSK, sunset * 0.9); _cGnd.lerp(COL_GND_DUSK, sunset * 0.8); }
    if (nightF > 0.01) { _cSky.lerp(COL_SKY_NIGHT, nightF * 0.92); _cGnd.lerp(COL_GND_NIGHT, nightF * 0.9); }
    if (gray > 0.01) { _cSky.lerp(COL_SKY_GRAY, gray * 0.75); _cGnd.lerp(COL_GND_GRAY, gray * 0.65); }
    G.hemi.color.copy(_cSky);
    G.hemi.groundColor.copy(_cGnd);
    G.hemi.intensity = 1.05 + 0.45 * k + nightF * 1.15 + golden * 0.15;
  }

  // neblina acompanha o calor do amanhecer/entardecer
  if (W.scene.fog) {
    _cFog.copy(COL_FOG_NIGHT).lerp(COL_FOG_DAY, k);
    if (dawn > 0.01) _cFog.lerp(COL_FOG_DAWN, dawn * 0.42);
    if (sunset > 0.01) _cFog.lerp(COL_FOG_DUSK, sunset * 0.5);
    if (gray > 0.01) _cFog.lerp(k > 0.3 ? COL_FOG_GRAYD : COL_FOG_GRAYN, gray);
    W.scene.fog.color.copy(_cFog);
  }

  // exposição leve: ligeiramente mais clara à noite para manter leitura confortável no celular
  if (W.R) W.R.toneMappingExposure = 1.1 + nightF * 0.6 + golden * 0.08;

  // postes (cidade, rodovia, bairro e parques) acesos à noite com halo e poça de luz no chão
  const lampGlow = nightF > 0.05 ? 0.25 + nightF * 3.1 : 0.15;
  if (MATS.lampH) MATS.lampH.emissiveIntensity = lampGlow;
  if (MATS.pklampG) MATS.pklampG.emissiveIntensity = lampGlow;
  if (S.lampHaloMat) S.lampHaloMat.opacity = nightF * 0.85;
  if (S.lampPoolMat) S.lampPoolMat.opacity = nightF * 0.68;

  // janelas acesas à noite (casas/lojas/prédios cívicos + arranha-céus + bairro)
  const wCity = nightF * 1.15;
  if (S.cityWinMats.length) {
    S.cityWinMats[0].emissiveIntensity = wCity;
    S.cityWinMats[1].emissiveIntensity = wCity * 0.82;
    S.cityWinMats[2].emissiveIntensity = nightF > 0.35 ? wCity * 0.32 : 0;
  }
  for (let i = 0; i < S.bldgWinMats.length; i++) {
    S.bldgWinMats[i].emissiveIntensity = nightF * 1.25;
  }
  if (G.wins) {
    const bw = nightF * 1.15;
    for (let i = 0; i < G.wins.length; i++) G.wins[i].emissiveIntensity = bw;
  }
}

export function step(G, W, DN, dt) {
  if (!S || !G) return;

  // 1) Animação suave da superfície da água (rio, mar, lagos e oceano)
  for (let i = 0; i < S.waterTexs.length; i++) {
    const w = S.waterTexs[i];
    w.t.offset.x = (w.t.offset.x + w.vx * dt) % 1;
    w.t.offset.y = (w.t.offset.y + w.vy * dt) % 1;
  }
  if (G.sea && G.sea.material && G.sea.material.map) {
    G.sea.material.color.setHSL(0.55, 0.25, 0.86 + Math.sin(G.t) * 0.03);
  }

  // 2) Direção dinâmica do sol acompanhando o carro (com alinhamento de texel para sombra sem tremulação)
  if (G.sun && G.car) {
    const snap = 2.0;
    const tx = Math.round((G.ed ? G.ed.foco : G.car).x / snap) * snap;
    const tz = Math.round((G.ed ? G.ed.foco : G.car).z / snap) * snap;
    G.sun.position.set(
      tx + S.sunDir.x * 230,
      Math.max(55, S.sunDir.y * 230),
      tz + S.sunDir.z * 230
    );
    G.sun.target.position.set(tx, 0, tz);
  }

  // 3) Posiciona as 2 luzes reais de poste nos postes mais próximos do jogador à noite (a cada 8 frames)
  if (S.lampLights.length && G.car && G.frame % 8 === 0) {
    const nf = S.nightF;
    const lamps = S.lampBulbs;
    if (nf < 0.08 || !lamps || !lamps.length) {
      for (let i = 0; i < S.lampLights.length; i++) S.lampLights[i].intensity = 0;
    } else {
      let b1 = null, d1 = 1e9, b2 = null, d2 = 1e9;
      const cx = G.car.x, cz = G.car.z;
      for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i];
        const dx = l.x - cx, dz = l.z - cz;
        const d = dx * dx + dz * dz;
        if (d < d1) { b2 = b1; d2 = d1; b1 = l; d1 = d; }
        else if (d < d2) { b2 = l; d2 = d; }
      }
      const near = [b1, b2];
      const dists = [d1, d2];
      for (let i = 0; i < S.lampLights.length; i++) {
        const l = near[i], pl = S.lampLights[i];
        if (l && dists[i] < 140 * 140) {
          pl.position.set(l.x, Math.max(8, l.y - 1.2), l.z);
          pl.intensity = nf * 18;
        } else {
          pl.intensity = 0;
        }
      }
    }
  }
}

export function dispose() {
  if (!S) return;
  if (S.scene && S.lampLights) {
    S.lampLights.forEach(pl => S.scene.remove(pl));
  }
  if (S.disposables) {
    S.disposables.forEach(d => { try { d.dispose(); } catch (_) { } });
  }
  S = null;
}
