/* Запуск и переходы между страницами. Адреса: #karta, #list-5, #urok-5, #rejting, #nagrady, #istochniki, #admin, #vhod. */
(function () {
  'use strict';
  const M = window.M,
    S = M.stranicy,
    h = M.h;
  let nomer = 0;
  // tut() после ожидания ответа: false значит, что участник уже ушёл на другую страницу и рисовать нельзя
  M.tut = () => {
    const n = nomer;
    return () => n === nomer;
  };
  async function perehod() {
    const u = decodeURIComponent(location.hash.slice(1)) || 'karta',
      m = /^(list|urok)-(\d+)$/.exec(u),
      n = ++nomer,
      gl = M.$('#glavnoe');
    M.ujti();
    M.snjat();
    if (!M.sid.get() && !['admin', 'istochniki', 'vhod'].includes(u)) {
      location.replace('#vhod');
      return;
    }
    if (u === 'vhod' && M.sid.get()) {
      location.replace('#karta');
      return;
    }
    M.tutKarta = false;
    document.body.toggleAttribute('data-vhod', u === 'vhod');
    gl.setAttribute('aria-busy', 'true');
    const zh = setTimeout(() => {
      if (n === nomer) gl.replaceChildren(h('p.zhdem', { role: 'status' }, M.zver((M.s.ja || {}).zver || 'owl'), 'Открываю…'));
    }, 500);
    try {
      if (m && +m[2] >= 1 && +m[2] <= 14) await S[m[1]](+m[2]);
      else if (S[u] && !m) await S[u]();
      else {
        location.replace('#karta');
        return;
      }
      if (n === nomer) {
        window.scrollTo(0, 0);
        // при самом первом показе фокус не трогаем: человек ещё ничего не нажимал
        if (!navigator.userActivation || navigator.userActivation.hasBeenActive) gl.focus({ preventScroll: true });
      }
    } catch (e) {
      if (n !== nomer) return;
      if (e.kod === 'vhod') {
        M.sid.set(null);
        M.s.ja = null;
        location.hash = '#vhod';
        return;
      }
      if (e.kod === 'zakryt') {
        M.tost(e.message);
        location.replace('#karta');
        return;
      }
      console.error(e);
      gl.replaceChildren(
        h('div.stranica', h('div.pusto', h('p', e.message || 'Страница не открылась.'), M.knop('Попробовать ещё раз', perehod))),
      );
    } finally {
      clearTimeout(zh);
      if (n === nomer) gl.removeAttribute('aria-busy');
    }
  }
  addEventListener('hashchange', perehod);
  if (!M.ls.ok && M.lokalno) M.tost('Браузер не разрешает сохранять данные. Ответы пропадут, когда закроешь страницу.', 'ploho');
  perehod();
})();
