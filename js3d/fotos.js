// 🖼️ Fotos do jogador neste aparelho: álbum, fotos dos peixes e quadros da casa — criado por Diorge Terra
const LA = 'ddgAlbum', LP = 'ddgPeixes', LQ = 'ddgQuadros', M = {};
const le = (k, d) => { if (M[k]) return M[k]; try { M[k] = JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { M[k] = d; } return M[k]; }, grava = (k, v) => { M[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
export const album = () => { delete M[LA]; const a = le(LA, []); return Array.isArray(a) ? a : []; };
export function noAlbum(src) { const L = [src, ...album()].slice(0, 24); for (let n = L.length; n > 0; n = n > 4 ? n - 4 : n - 1) if (grava(LA, L.slice(0, n))) return true; return false; }
// peixes: espécie -> { f: foto pequena, w: peso }
export const peixes = () => le(LP, {}); export const doPeixe = (k, f, w) => grava(LP, Object.assign(peixes(), { [k]: { f, w } }));
export const quadro = id => le(LQ, {})[id]; export function novoQuadro(src) { const id = 'q' + Date.now().toString(36), q = le(LQ, {}); q[id] = src; grava(LQ, q); return id; } export function limpaQuadros(usa) { const q = le(LQ, {}); let n = 0; for (const k in q) if (!usa.has(k)) { delete q[k]; n++; } if (n) grava(LQ, q); }
export const reduz = (src, w, h, qual = .8) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = Math.max(w / i.width, h / i.height), a = w / k, b = h / k; c.getContext('2d').drawImage(i, (i.width - a) / 2, (i.height - b) / 2, a, b, 0, 0, w, h); ok(c.toDataURL('image/jpeg', qual)); }; i.onerror = no; i.src = src; });
