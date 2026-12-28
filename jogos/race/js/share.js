/* Convite online: link do jogo + senha da mesa (mesmo sistema do Terra Castelo). Criado por Diorge Terra. */
(function () {
  'use strict';
  const IS_APK = location.hostname === 'appassets.androidplatform.net';
  const css = document.createElement('style');
  css.textContent = '.shbar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px}.shbar .btn{flex:1 1 30%;min-height:42px;margin:0;text-decoration:none;text-align:center;font-size:15px;padding:8px 10px}.shurl{display:flex;gap:8px;margin:10px 0 4px}.shurl input{flex:1;min-width:0;font-size:13px}.shhint{font-size:13px;margin:6px 0 0}';
  document.head.appendChild(css);
  const SHARE = window.SHARE = { IS_APK };
  SHARE.bar = function (box, msg, url, title) {
    const E = encodeURIComponent;
    box.innerHTML = `<div class="shbar">
      <a class="btn primary" href="https://wa.me/?text=${E(msg)}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="btn" href="https://t.me/share/url?url=${E(url)}&text=${E(msg.replace(url, '').replace(/\n+/g, ' '))}" target="_blank" rel="noopener">Telegram</a>
      <a class="btn" href="mailto:?subject=${E('Convite para jogar ' + title)}&body=${E(msg)}" target="_blank" rel="noopener">E-mail</a>
      ${IS_APK || navigator.share ? '<button class="btn" type="button" data-sh="more">Mais opções</button>' : ''}
      <button class="btn" type="button" data-sh="copy">Copiar convite</button></div><p class="sub shhint"></p>`;
    const tap = () => { try { AU.sfx('tap'); } catch (e) { } };
    box.querySelectorAll('a.btn').forEach(a => a.addEventListener('click', tap));
    const more = box.querySelector('[data-sh=more]');
    if (more) more.onclick = async () => { tap(); if (IS_APK) location.href = 'gshare:' + E(msg); else try { await navigator.share({ title, text: msg }); } catch (e) { } };
    box.querySelector('[data-sh=copy]').onclick = async () => {
      tap(); let ok = false; try { await navigator.clipboard.writeText(msg); ok = true; } catch (e) { }
      if (!ok) { const t = document.createElement('textarea'); t.value = msg; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); }
      box.querySelector('.shhint').textContent = ok ? 'Convite copiado! Cole no grupo dos amigos.' : msg;
    };
  };
  // painel quando o online não roda aqui (app instalado): link do jogo + convite
  SHARE.appPanel = function (B, url, title, invApp) {
    B.innerHTML = `<p>O online (iPhone e Android juntos) funciona pelo <b>link do jogo</b>. ${IS_APK ? 'Neste aplicativo ele não abre: toque no link abaixo para abrir no navegador e crie a mesa por lá.' : 'Abra o link abaixo para criar ou entrar numa mesa.'}</p>
      <a class="btn primary" href="${url}" target="_blank" rel="noopener" style="text-decoration:none">Abrir o link do jogo</a>
      <div class="shurl"><input class="txt" readonly value="${url}"><button class="btn" type="button" data-sh="cplink">Copiar link</button></div>
      <p class="sub" style="margin:10px 0 0">Mandar o link para os amigos:</p><div data-sh="bar"></div>`;
    B.querySelector('[data-sh=cplink]').onclick = e => { const u = B.querySelector('.shurl input'); u.select(); try { navigator.clipboard.writeText(url); } catch (x) { } try { document.execCommand('copy'); } catch (x) { } e.target.textContent = 'Copiado!'; };
    SHARE.bar(B.querySelector('[data-sh=bar]'), invApp, url, title);
  };
  SHARE.err = e => (e && (e.code === 'not_permitted' || /permit/i.test(e.message || ''))) ? 'Para jogar online, a pessoa precisa ter acesso ao link do jogo. Peça ao Diorge para compartilhar o jogo com ela.' : 'Não foi possível agora. Confira a internet e tente de novo.';
})();
