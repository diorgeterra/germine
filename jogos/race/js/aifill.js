// ✨ Completar com IA: a partir da foto de LADO, a IA cria as vistas de frente, trás, cima e baixo.
//  - APK com internet: Gemini (chave do jogador) identifica o carrinho (com busca no Google) e gera as imagens.
//  - claude.ai (artifact): Claude identifica o carrinho e desenha as vistas (o navegador bloqueia o Gemini lá).
//  - APK sem internet: tudo que é online fica desligado (Completar com IA e Batalha online).
export const IS_APK = location.hostname === 'appassets.androidplatform.net';
const LS = {
  get(k, d = '') { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { if (v == null || v === '') localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } },
};
export const AIF = {
  get key() { return LS.get('rmk_gem'); }, set key(v) { LS.set('rmk_gem', (v || '').trim()); },
  get model() { return LS.get('rmk_gem_img'); }, set model(v) { LS.set('rmk_gem_img', v); },
  get tmodel() { return LS.get('rmk_gem_txt'); }, set tmodel(v) { LS.set('rmk_gem_txt', v); },
};
export const VIEW_N = { frente: 'Frente', tras: 'Traseira', topo: 'De cima', baixo: 'Por baixo' };
export const AI_VIEWS = ['frente', 'tras', 'topo', 'baixo'];

export function online() { if (window.RMK && window.RMK.online) { try { return !!window.RMK.online(); } catch (e) { } } return navigator.onLine !== false; }

let SAMPLE;
export async function claudeSample() {
  if (IS_APK || !window.claude || !window.claude.use) return null;
  if (SAMPLE === undefined) { try { SAMPLE = await Promise.race([window.claude.use('sample'), new Promise(r => setTimeout(() => r(null), 9000))]); } catch (e) { SAMPLE = null; } }
  return SAMPLE || null;
}
// o que funciona aqui, agora
export async function aiEnv() {
  const on = online(), s = on ? await claudeSample() : null;
  return { apk: IS_APK, on, claude: !!s, gemini: on && !s && !!AIF.key, hasKey: !!AIF.key, canGemini: IS_APK || !s };
}

/* ---------------- HTTP: no APK passa pelo Android (sem bloqueio de CORS) ---------------- */
const PEND = {}; let nid = 0;
window.onNativeHttp = (id, code, text) => { const p = PEND[id]; if (p) { delete PEND[id]; p({ status: code, text: text || '' }); } };
function http(method, url, headers, body) {
  if (window.RMK && window.RMK.http) return new Promise((res, rej) => {
    const id = 'h' + (++nid);
    PEND[id] = r => r.status ? res(r) : rej(new Error('Sem conexão com a internet.'));
    try { window.RMK.http(id, method, url, JSON.stringify(headers || {}), body || ''); } catch (e) { delete PEND[id]; rej(e); }
    setTimeout(() => { if (PEND[id]) { delete PEND[id]; rej(new Error('A IA demorou demais. Tente de novo.')); } }, 200000);
  });
  return fetch(url, { method, headers, body: body || undefined }).then(async r => ({ status: r.status, text: await r.text() }), () => { throw new Error('Sem conexão com o Gemini daqui.'); });
}
const API = 'https://generativelanguage.googleapis.com/v1beta/';
function gemErr(st, m) {
  if (st === 400 && /api.?key/i.test(m)) return 'Chave do Gemini inválida. Confira se colou inteira.';
  if (st === 403) return 'Essa chave não tem permissão para a Gemini API.';
  if (st === 429) return 'A cota da chave acabou por agora (limite grátis). Tente mais tarde.';
  if (st === 404) return 'Modelo do Gemini não encontrado.';
  if (st >= 500) return 'O Gemini está instável agora. Tente de novo.';
  return 'Gemini: ' + String(m || '').slice(0, 140);
}
async function gem(path, body, key = AIF.key) {
  const r = await http(body ? 'POST' : 'GET', API + path, body ? { 'x-goog-api-key': key, 'Content-Type': 'application/json' } : { 'x-goog-api-key': key }, body ? JSON.stringify(body) : '');
  let j = null; try { j = JSON.parse(r.text); } catch (e) { }
  if (r.status >= 400 || !j) { const e = new Error(gemErr(r.status, j && j.error && j.error.message || r.text)); e.status = r.status; e.raw = j && j.error && j.error.message || ''; throw e; }
  return j;
}
// descobre sozinho os modelos de imagem e de texto que a chave pode usar
export async function gemSetup(key = AIF.key) {
  const j = await gem('models?pageSize=200', null, key);
  const L = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  const rank = (n, pref) => { const i = pref.findIndex(p => n.includes(p)); return i < 0 ? 99 : i; };
  const img = L.filter(n => /image/.test(n) && !/imagen|tts|embed/.test(n)).sort((a, b) => rank(a, ['nano-banana', 'flash-image', 'pro-image']) - rank(b, ['nano-banana', 'flash-image', 'pro-image']) || b.localeCompare(a));
  const txt = L.filter(n => /flash/.test(n) && !/image|tts|live|audio|embed|thinking/.test(n)).sort((a, b) => rank(a, ['flash-latest']) - rank(b, ['flash-latest']) || (/lite/.test(a) - /lite/.test(b)) || b.localeCompare(a));
  if (!img.length) throw new Error('Essa chave não tem nenhum modelo que gera imagens.');
  AIF.key = key; AIF.model = img[0]; AIF.tmodel = txt[0] || '';
  return { img: img[0], txt: txt[0] || '' };
}

/* ---------------- imagens ---------------- */
function fitCanvas(src, max) { const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, s = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height); return c; }
const b64 = (cv, max = 1024) => fitCanvas(cv, max).toDataURL('image/jpeg', .9).split(',')[1];
const toBlob = (cv, max = 1024) => new Promise(r => fitCanvas(cv, max).toBlob(r, 'image/jpeg', .9));
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Imagem da IA não abriu.')); im.src = src; });
async function toCanvas(src) { const im = await loadImg(src), c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
const pickJSON = t => { const m = String(t || '').match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]); } catch (e) { return null; } };

/* ---------------- 1) identificar o carrinho ---------------- */
const ID_ASK = 'Esta é a foto de LADO de um carrinho de brinquedo (miniatura, ex.: Hot Wheels, Matchbox, Majorette) ou de um carro. Identifique o modelo. Responda SÓ com JSON, sem texto em volta: {"nome":"marca e modelo provável","tipo":"sedan|hatch|picape|suv|esportivo|caminhao|onibus|buggy|van|formula|outro","cor":"cor principal (português)","detalhes":"faróis, grade, lanternas, rodas, adesivos e pintura, curto, em inglês","larg_alt":largura÷altura vista de frente (número, ex. 1.6),"comp_larg":comprimento÷largura vista de cima (número, ex. 2.2)}';
export async function identify(cv) {
  const s = await claudeSample();
  if (s) { try { const r = await s(ID_ASK, { images: [await toBlob(cv, 900)], modelTier: 'quick' }); return pickJSON(r.text); } catch (e) { console.warn(e); return null; } }
  if (!AIF.key) return null; if (!AIF.model) await gemSetup();
  if (!AIF.tmodel) return null;
  const body = { contents: [{ role: 'user', parts: [{ text: ID_ASK + ' Se precisar, pesquise na internet pelo formato, cores e adesivos desse carrinho.' }, { inlineData: { mimeType: 'image/jpeg', data: b64(cv, 900) } }] }] };
  const run = async b => { const j = await gem(`models/${AIF.tmodel}:generateContent`, b); return pickJSON(((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('')); };
  try { return await run({ ...body, tools: [{ google_search: {} }] }); } catch (e) { try { return await run(body); } catch (e2) { console.warn(e2); return null; } }
}

/* ---------------- 2) prompt padrão das vistas ---------------- */
const VW = {
  frente: 'the FRONT view: camera at the car\'s own height looking straight at the front (grille, headlights, bumper, windshield), perfectly centered and symmetric',
  tras: 'the REAR view: camera at the car\'s own height looking straight at the back (tail lights, rear bumper, rear window), perfectly centered and symmetric',
  topo: 'the TOP view: camera straight above (bird\'s-eye), the car\'s FRONT pointing to the TOP of the image',
  baixo: 'the BOTTOM view: the underside/chassis seen from directly below, as if the car were flipped wheels-up, the car\'s FRONT pointing to the TOP of the image',
};
export function basePrompt(id) {
  const who = id && id.nome ? `a ${id.nome} toy car` : 'this toy car';
  return `The attached photo is the SIDE view of ${who}${id && id.cor ? ' (main color: ' + id.cor + ')' : ''}. Recreate the SAME exact car — same model, body shape, paint, colors, stickers, wheels and proportions — as a clean product turnaround render. Orthographic camera (no perspective distortion), plain flat white background (#FFFFFF), no ground shadow, no reflection, no text, no labels, no hands, no other objects, the whole car visible with a small margin.${id && id.detalhes ? ' Details to keep: ' + id.detalhes + '.' : ''}`;
}
export const promptOne = (k, id) => basePrompt(id) + ` Show ONLY ${VW[k]}.`;
export const promptSheet = id => basePrompt(id) + ' Compose ONE image as a 2×2 grid of equal square cells with white gutters, the car centered in each cell at the SAME scale: top-left = FRONT view (camera at car height, symmetric); top-right = REAR view (camera at car height, symmetric); bottom-left = TOP view from straight above with the car\'s front pointing UP; bottom-right = BOTTOM view of the underside with the car\'s front pointing UP.';

/* ---------------- 3) gerar com o Gemini ---------------- */
async function gemImage(prompt, cv, aspect) {
  if (!AIF.model) await gemSetup();
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: 'image/jpeg', data: b64(cv, 1024) } }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: aspect } } };
  let j; try { j = await gem(`models/${AIF.model}:generateContent`, body); }
  catch (e) { if (e.status === 400 && /imageConfig|aspect/i.test(e.raw)) { delete body.generationConfig.imageConfig; j = await gem(`models/${AIF.model}:generateContent`, body); } else if (e.status === 404) { AIF.model = ''; await gemSetup(); j = await gem(`models/${AIF.model}:generateContent`, body); } else throw e; }
  const parts = (j.candidates || [])[0]?.content?.parts || [], im = parts.find(p => p.inlineData || p.inline_data);
  if (!im) { const why = (j.candidates || [])[0]?.finishReason; throw new Error(why === 'SAFETY' || why === 'IMAGE_SAFETY' ? 'O Gemini recusou essa imagem. Tente outra foto.' : 'O Gemini não devolveu imagem. Tente de novo.'); }
  const d = im.inlineData || im.inline_data; return toCanvas(`data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`);
}
// corta a folha 2×2 em quatro vistas
function splitSheet(sh) {
  const W = sh.width, H = sh.height, out = {}, pos = { frente: [0, 0], tras: [1, 0], topo: [0, 1], baixo: [1, 1] };
  for (const k in pos) { const [i, j] = pos[k], c = document.createElement('canvas'), w = Math.floor(W / 2), h = Math.floor(H / 2); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(sh, i * w + 3, j * h + 3, w - 6, h - 6, 3, 3, w - 6, h - 6); out[k] = c; }
  return out;
}

/* ---------------- 3b) desenhar com o Claude (no claude.ai) ---------------- */
const SVG_ASK = (k, id) => `You see the SIDE photo of ${id && id.nome ? 'a ' + id.nome + ' toy car' : 'a toy car'}. Draw ${VW[k]} as a clean, flat-shaded vector illustration of that same car. Output ONLY one <svg> element: viewBox="${k === 'topo' || k === 'baixo' ? '0 0 300 420' : '0 0 420 300'}", transparent background (no background rect), the car centered and filling about 85% of the box, true-to-life proportions${id && id.larg_alt && (k === 'frente' || k === 'tras') ? ' (width ÷ height ≈ ' + id.larg_alt + ')' : ''}${id && id.comp_larg && (k === 'topo' || k === 'baixo') ? ' (length ÷ width ≈ ' + id.comp_larg + ')' : ''}, the body color sampled from the photo, dark tinted glass, black tires, gray rims, light details. Simple shapes and gradients, at most 70 elements, no text, no <script>, no external links.`;
function cleanSVG(t) {
  const m = String(t || '').match(/<svg[\s\S]*?<\/svg>/i); if (!m) return null;
  let s = m[0].replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/(href\s*=\s*)("|')(?!#)[^"']*\2/gi, '$1"#"');
  if (!/xmlns=/.test(s)) s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  const vb = s.match(/viewBox\s*=\s*["']\s*[\d.\-]+[\s,]+[\d.\-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i), sc = vb ? 900 / Math.max(+vb[1], +vb[2]) : 3;
  s = s.replace(/<svg([^>]*)>/i, (a, at) => `<svg${at.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '')} width="${Math.round((vb ? +vb[1] : 300) * sc)}" height="${Math.round((vb ? +vb[2] : 300) * sc)}">`);
  return s;
}
async function claudeView(k, cv, id) {
  const s = await claudeSample(); if (!s) throw new Error('Claude indisponível aqui.');
  const r = await s(SVG_ASK(k, id), { images: [await toBlob(cv, 900)] });
  const svg = cleanSVG(r.text); if (!svg) throw new Error('O Claude não devolveu o desenho. Tente de novo.');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try { return await toCanvas(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 4000); }
}

/* ---------------- API usada pela garagem ---------------- */
// uma vista: devolve { k, cv, src:'gemini'|'claude' }
export async function makeView(k, cv, id) {
  const env = await aiEnv(); if (!env.on) throw new Error('Sem internet.');
  if (env.claude) return { k, cv: await claudeView(k, cv, id), src: 'claude' };
  if (env.gemini) return { k, cv: await gemImage(promptOne(k, id), cv, k === 'topo' || k === 'baixo' ? '3:4' : '4:3'), src: 'gemini' };
  throw new Error(IS_APK ? 'Cole a chave do Gemini nas Configurações.' : 'IA indisponível aqui.');
}
// todas de uma vez: no Gemini é uma folha só (vistas mais parecidas entre si); no Claude, uma por uma
export async function makeAll(ks, cv, id, onStep) {
  const env = await aiEnv(), out = {};
  if (env.gemini && ks.length > 1) {
    try { onStep && onStep('folha'); const sh = splitSheet(await gemImage(promptSheet(id), cv, '1:1')); ks.forEach(k => out[k] = { k, cv: sh[k], src: 'gemini', sheet: true }); return out; }
    catch (e) { if (e.status === 429 || e.status === 403 || /chave/i.test(e.message)) throw e; console.warn('folha falhou, indo uma por uma', e); }
  }
  for (const k of ks) { onStep && onStep(k); try { out[k] = await makeView(k, cv, id); } catch (e) { out[k] = { k, err: e.message }; if (/cota|chave|internet/i.test(e.message)) break; } }
  return out;
}
