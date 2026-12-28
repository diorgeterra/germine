// 🎬 Abertura Cartada Games — toca uma vez ao abrir o jogo; um toque pula
(() => {
  try { if (sessionStorage.getItem('cartada-pula')) { sessionStorage.removeItem('cartada-pula'); return; } } catch (e) {}
  const src = (document.currentScript && document.currentScript.src || 'vinheta/vinheta.js').replace(/vinheta\.js.*$/, 'cartada.webp');
  const o = document.createElement('div'), im = new Image(); let fim = false, A = null, G = null;
  o.id = 'cartadaV'; o.setAttribute('role', 'img'); o.setAttribute('aria-label', 'Cartada Games: cartas, tabuleiro e dados');
  o.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#131e34;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;touch-action:none;transition:opacity .45s;-webkit-tap-highlight-color:transparent';
  im.alt = ''; im.draggable = false; im.style.cssText = 'flex:none;width:min(172vw,150vh,1300px);max-width:none;height:auto;opacity:0;transition:opacity .25s;-webkit-mask-image:radial-gradient(closest-side,#000 72%,transparent);mask-image:radial-gradient(closest-side,#000 72%,transparent)';
  o.append(im);
  const sai = () => { if (fim) return; fim = true; o.style.opacity = 0; o.style.pointerEvents = 'none'; if (G) try { G.gain.setTargetAtTime(0, A.currentTime, .12); } catch (e) {} setTimeout(() => { o.remove(); if (A) try { A.close(); } catch (e) {} }, 700); };
  // som: carta batendo, brilho verde passando e dado rolando com acorde final
  const som = () => { try { A = new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== 'running') { A.close(); A = null; return; } G = A.createGain(); G.gain.value = .5; G.connect(A.destination); const t0 = A.currentTime + .05;
    const nota = (f, t, d, v, tp) => { const s = A.createOscillator(), g = A.createGain(); s.type = tp || 'triangle'; s.frequency.value = f; g.gain.setValueAtTime(.0001, t0 + t); g.gain.linearRampToValueAtTime(v, t0 + t + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + t + d); s.connect(g).connect(G); s.start(t0 + t); s.stop(t0 + t + d + .05); };
    const chi = (t, d, v, f0, f1) => { const n = A.createBufferSource(), b = A.createBuffer(1, A.sampleRate * d | 0, A.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; const q = A.createBiquadFilter(), g = A.createGain(); n.buffer = b; q.type = 'bandpass'; q.frequency.setValueAtTime(f0, t0 + t); q.frequency.exponentialRampToValueAtTime(f1, t0 + t + d); g.gain.setValueAtTime(v, t0 + t); g.gain.exponentialRampToValueAtTime(.0001, t0 + t + d); n.connect(q).connect(g).connect(G); n.start(t0 + t); };
    chi(.05, .12, .5, 2600, 900); nota(262, .08, .7, .22); chi(.75, .1, .35, 3000, 1100); nota(330, .8, .7, .22); chi(1.05, .8, .18, 500, 4200); nota(392, 1.5, .7, .22); [2, 2.1, 2.18, 2.24].forEach(t => chi(t, .05, .45, 1800, 1200)); [523, 659, 784, 1047].forEach((f, i) => nota(f, 2.32 + i * .05, 1.3, .16)); } catch (e) { A = null; } };
  im.onload = () => { im.style.opacity = 1; som(); let v = 0, u = 0; const q = t => { if (fim) return; if (u) v += Math.min(90, t - u); u = t; if (v > 3150) sai(); else requestAnimationFrame(q); }; requestAnimationFrame(q); }; im.onerror = sai; setTimeout(sai, 9000);
  o.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sai(); }); addEventListener('keydown', sai, { once: true });
  im.src = src; document.documentElement.append(o);
})();
