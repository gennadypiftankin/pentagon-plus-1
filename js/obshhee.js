/* Общие помощники: создание элементов, связь с базой, время, звук, салют, сообщения. */
(function () {
  'use strict';
  const M = (window.M = { s: { cfg: null, ja: null, drugie: [], igroki: [] }, sdvig: 0, listy: {}, uroki: {} });
  const D = window.Dvizhok;
  M.cveta = ['#0E8F88', '#D4573B', '#2F74C4', '#5A9E2F', '#8F4FAE', '#C98A1B', '#2B4478'];
  M.cvet = (d) => M.cveta[(d - 1) % 7];

  // ---------------------------------------------------------------- элементы
  // h('div.klass#id', {атрибуты}, ...дети); текст вставляется как текст, готовый HTML — через {html: '…'}
  const h = (M.h = (tag, at, ...deti) => {
    const m = /^([a-z0-9]+)?(#[\w-]+)?((?:\.[\w-]+)*)$/i.exec(tag),
      e = document.createElement(m[1] || 'div');
    if (m[2]) e.id = m[2].slice(1);
    if (m[3]) e.className = m[3].slice(1).replace(/\./g, ' ');
    if (at !== null && at !== undefined && (typeof at !== 'object' || at.nodeType || Array.isArray(at))) {
      deti.unshift(at);
      at = null;
    }
    for (const k in at || {}) {
      const v = at[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') for (const s in v) e.style.setProperty(s, v[s]);
      else if (k === 'class') e.className = (e.className + ' ' + v).trim();
      else e.setAttribute(k, v === true ? '' : v);
    }
    const add = (x) => {
      if (Array.isArray(x)) x.forEach(add);
      else if (x !== null && x !== undefined && x !== false) e.append(x.nodeType ? x : String(x));
    };
    deti.forEach(add);
    return e;
  });
  const NS = 'http://www.w3.org/2000/svg';
  M.svg = (tag, at, ...deti) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at || {})
      if (k.startsWith('on')) e.addEventListener(k.slice(2), at[k]);
      else if (at[k] !== null && at[k] !== undefined) e.setAttribute(k, at[k]);
    deti.flat().forEach((x) => x && e.append(x));
    return e;
  };
  M.$ = (s, r) => (r || document).querySelector(s);
  M.tiho = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // значки одним штрихом, сетка 24 × 24
  const Z = {
    karta: 'M3 12c0-4 4-6 9-6s9 2 9 6-4 6-9 6c-3 0-4.500-1.200-6-3M3 12c0 2.500 2 4 5 4M12 6c2.500 0 4 2 6 5',
    rejting: 'M4 20v-7h5v7M9.500 20V6h5v14M15 20v-9h5v9M3 20h18',
    nagrady: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9 13l-2 7 5-2.500L17 20l-2-7',
    zvuk: 'M4 10v4h3l5 4V6l-5 4H4zM16 9c1.500 1.600 1.500 4.400 0 6M18.500 6.500c3 3 3 8 0 11',
    tiho: 'M4 10v4h3l5 4V6l-5 4H4zM16 9.500l5 5M21 9.500l-5 5',
    zamok: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2',
    chasy: 'M7 3h10M7 21h10M8 3c0 5 8 5.500 8 9s-8 4-8 9M16 3c0 5-8 5.500-8 9s8 4 8 9',
    kniga: 'M12 6c-2-1.600-5-2-8-1.600V18c3-.4 6 0 8 1.600 2-1.600 5-2 8-1.600V4.400C17 4 14 4.400 12 6zM12 6v13.600',
    karand: 'M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3',
    gal: 'M5 12.500l4.500 5L19 7',
    krest: 'M6 6l12 12M18 6L6 18',
    pechat: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
    vlevo: 'M15 5l-7 7 7 7',
    vpravo: 'M9 5l7 7-7 7',
    lampa: 'M9 18h6M10 21h4M8.500 14.500A6 6 0 1 1 15.500 14.500c-.8.700-1 1.500-1 2.500h-5c0-1-.2-1.800-1-2.500z',
    nazad: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2',
    kist: 'M14 4l6 6-8 8c-1-3-3-5-6-6l8-8zM6 13c-2 1-2 4-4 7 4 0 6-1 7-3',
    musor: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
    vesy: 'M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',
    nozhnicy:
      'M6 8.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 20.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 7.500l12 10M8 16.500l12-10',
    vershina: 'M3 20l6.500-11 4 6.500L16 12l5 8zM9.500 9V3l4 1.700-4 1.800',
    slovo: 'M4 5h16v11H11l-4 4v-4H4z',
    iznanka: 'M5 4h14v16H5zM5 4l14 16M12 12v8',
    trojka: 'M3 9h5v5H3zM9.500 9h5v5h-5zM16 9h5v5h-5zM4 18h16',
    oborot: 'M7 8c-5 0-5 8 0 8 4 0 6-8 10-8 5 0 5 8 0 8-4 0-6-8-10-8z',
    matboj: 'M5 4l14 14M19 4L5 18M3.500 15.500l5 5M20.500 15.500l-5 5',
    chelovek: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3.500-7 8-7s8 2 8 7',
    vyhod: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
    shest:
      'M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200',
    flag: 'M6 21V4M6 5h11l-2.500 4L17 13H6',
    plus: 'M12 5v14M5 12h14',
    vverh: 'M12 19V6M6 12l6-6 6 6',
  };
  M.znak = (n, cl) => {
    const s = M.svg('svg', { viewBox: '0 0 24 24', class: 'znak ' + (cl || ''), 'aria-hidden': 'true' });
    s.append(M.svg('path', { d: Z[n] }));
    return s;
  };
  M.zvezdy = (k, iz) =>
    h(
      'span.zvezdy',
      { role: 'img', 'aria-label': `${k} из ${iz || 3}` },
      Array.from({ length: iz || 3 }, (_, i) => {
        const s = M.svg('svg', { viewBox: '0 0 24 24', class: i < k ? 'est' : '' });
        s.append(
          M.svg('path', {
            d: 'M12 2.500l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.8z',
          }),
        );
        return s;
      }),
    );
  M.zver = (z, cl) =>
    h('span.zver', { class: cl || '', html: window.ZVERI_SVG[z] || window.ZVERI_SVG.owl, 'aria-hidden': 'true' });
  M.zverImja = {
    owl: 'сова',
    bear: 'медведь',
    cat: 'кот',
    mouse: 'мышка',
    penguin: 'пингвин',
    koala: 'коала',
    marmot: 'сурок',
    panda: 'панда',
    sheep: 'овечка',
    elephant: 'слон',
    wolf: 'волк',
    squirrel: 'белка',
    hippo: 'бегемот',
    pig: 'поросёнок',
    rhino: 'носорог',
    sloth: 'ленивец',
    chicken: 'курочка',
    anteater: 'муравьед',
    coati: 'носуха',
    bat: 'летучая мышь',
  };
  M.knop = (text, on, cl, zn) =>
    h('button.knop', { type: 'button', class: cl || '', onclick: on }, zn && M.znak(zn), h('span', text));

  // ---------------------------------------------------------------- память браузера
  const mem = {};
  let okLS = true;
  try {
    localStorage.setItem('mb:proba', '1');
    localStorage.removeItem('mb:proba');
  } catch (e) {
    okLS = false;
  }
  M.ls = {
    ok: okLS,
    get(k) {
      try {
        const v = okLS ? localStorage.getItem('mb:' + k) : mem[k];
        return v ? JSON.parse(v) : null;
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        const s = JSON.stringify(v);
        if (okLS) localStorage.setItem('mb:' + k, s);
        else mem[k] = s;
        return true;
      } catch (e) {
        mem[k] = JSON.stringify(v);
        return false;
      }
    },
    del(k) {
      try {
        if (okLS) localStorage.removeItem('mb:' + k);
      } catch (e) {
        /* память недоступна */
      }
      delete mem[k];
    },
    keys() {
      try {
        return okLS
          ? Object.keys(localStorage)
              .filter((k) => k.startsWith('mb:'))
              .map((k) => k.slice(3))
          : Object.keys(mem);
      } catch (e) {
        return [];
      }
    },
  };

  // ---------------------------------------------------------------- база
  // Сайт везде один и тот же, отличается только место, где лежат данные:
  // внутри Claude — база самого артефакта, в интернете — адрес из config.js, а без него память браузера.
  M.vClaude = typeof (window.claude || {}).use === 'function';
  const srv = M.vClaude ? '' : String((window.SAJT || {}).server || '').trim();
  M.lokalno = !srv && !M.vClaude;
  const pre = M.vClaude ? 'c:' : srv ? 's' + D.sha256(srv).slice(0, 6) + ':' : 'l:';
  const hran = (M.hran = {
    cfg: () => M.ls.get('l:cfg') || { tz: -new Date().getTimezoneOffset() },
    setCfg: (c) => M.ls.set('l:cfg', c),
    vse: () =>
      M.ls
        .keys()
        .filter((k) => k.startsWith('l:u:'))
        .map((k) => M.ls.get(k))
        .filter(Boolean),
    odin: (id) => M.ls.get('l:u:' + id),
    poImeni(n) {
      return this.vse().find((u) => u.norm === n) || null;
    },
    zapis: (u) => M.ls.set('l:u:' + u.id, u),
    udalit: (id) => M.ls.del('l:u:' + id),
  });
  // раньше версия внутри Claude хранила игру в памяти браузера: вход оттуда остаётся в силе, данные перенесёт baza.js
  if (M.vClaude && !M.ls.get('c:sid') && M.ls.get('l:sid')) M.ls.set('c:sid', M.ls.get('l:sid'));
  const kljuch = () => {
    const a = new Uint8Array(16);
    (window.crypto || {}).getRandomValues
      ? crypto.getRandomValues(a)
      : a.forEach((_, i) => {
          a[i] = Math.random() * 256;
        });
    return Array.from(a, (x) => x.toString(16).padStart(2, '0')).join('');
  };
  M.skript = (src) =>
    new Promise((ok, no) => {
      const s = h('script', { src });
      s.onload = ok;
      s.onerror = () => {
        s.remove();
        no(new Error('Не загрузился файл ' + src));
      };
      document.head.append(s);
    });
  const zhdat = (ms) => new Promise((r) => setTimeout(r, ms));
  // uhodim: страницу закрывают, браузер должен дослать запрос уже без неё
  async function naServer(r, uhodim) {
    const body = JSON.stringify(r),
      popytok = r.op === 'sohranit' ? 2 : 4; // у сохранения есть свой, более долгий повтор: ответы лежат на устройстве
    let last;
    for (let i = 1; i <= popytok; i++) {
      const c = new AbortController(),
        t = setTimeout(() => c.abort(), 40000);
      try {
        const x = await fetch(srv, {
            method: 'POST',
            body,
            signal: c.signal,
            redirect: 'follow',
            keepalive: !!uhodim && body.length < 20000,
          }),
          s = await x.text();
        try {
          return JSON.parse(s);
        } catch (e) {
          last = new Error(
            'База ответила не так, как ждали. Администратору: проверьте адрес в config.js и доступ «Anyone» в развёртывании.',
          );
        }
      } catch (e) {
        last = new Error('Нет связи с базой. Проверь интернет.');
      } finally {
        clearTimeout(t);
      }
      // база могла быть занята: ждём всё дольше и каждый раз по-разному, чтобы не прийти всем классом в одну секунду
      if (i < popytok) await zhdat(600 * i + Math.random() * 900 * i);
    }
    last.kod = 'svjaz';
    throw last;
  }
  M.zapros = async (op, dan, uhodim) => {
    const r = Object.assign({ op }, dan);
    let o;
    if (op.startsWith('a.')) r.asid = M.ls.get(pre + 'asid') || undefined;
    else if (r.sid === undefined) r.sid = M.ls.get(pre + 'sid') || undefined;
    if (srv) o = await naServer(r, uhodim);
    else {
      if (!window.MB_TAJNY)
        await M.skript('local/klyuchi.js').catch(() => {
          throw Object.assign(
            new Error('Не найден файл local/klyuchi.js. Администратору: верните папку local или укажите адрес базы в config.js.'),
            { kod: 'svjaz' },
          );
        });
      const sreda = { tajny: window.MB_TAJNY, now: Date.now(), sluch: Math.random, kljuch };
      if (!M.lokalno) {
        if (!M.baza) await M.skript('js/baza.js');
        o = await M.baza(sreda, r);
        if (!o) M.lokalno = true; // смотрят, не войдя в Claude: играем в памяти браузера
      }
      if (M.lokalno) o = JSON.parse(JSON.stringify(D.zapros(Object.assign({ store: hran }, sreda), r)));
    }
    if (o.now) M.sdvig = o.now - Date.now();
    if (o.err) throw Object.assign(new Error(o.msg), { kod: o.err });
    if (o.cfg && !op.startsWith('a.')) M.s.cfg = o.cfg;
    if (o.ja) M.s.ja = o.ja;
    if (o.drugie) M.s.drugie = o.drugie;
    return o;
  };
  M.sid = { get: () => M.ls.get(pre + 'sid'), set: (v) => (v ? M.ls.set(pre + 'sid', v) : M.ls.del(pre + 'sid')) };
  M.asid = { get: () => M.ls.get(pre + 'asid'), set: (v) => (v ? M.ls.set(pre + 'asid', v) : M.ls.del(pre + 'asid')) };
  M.pre = pre;

  // ---------------------------------------------------------------- листочки и уроки
  M.list = async (d) => {
    if (!M.listy[d]) {
      await M.skript(`dannye/list-${String(d).padStart(2, '0')}.js`);
      M.listy[d] = window.LISTY[d];
    }
    return M.listy[d];
  };
  const bajty = (b64) => {
    const s = atob(b64),
      a = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  };
  async function rasshifr(b64, kl) {
    const b = bajty(b64);
    if (!(window.crypto && crypto.subtle)) {
      // адрес без https: встроенной криптографии нет, расшифровываем сами
      if (!window.aesOtkryt) await M.skript('js/aes.js');
      return window.aesOtkryt(bajty(kl), b.subarray(0, 12), b.subarray(12, b.length - 16));
    }
    const k = await crypto.subtle.importKey('raw', bajty(kl), 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)));
  }
  M.urok = async (d, kl) => {
    if (!M.uroki[d]) {
      const n = String(d).padStart(2, '0');
      if (!(window.UROKI || {})[n]) await M.skript(`dannye/urok-${n}.js`);
      M.uroki[d] = JSON.parse(new TextDecoder().decode(await rasshifr(window.UROKI[n], kl)));
    }
    return M.uroki[d];
  };
  M.listokPdf = async (d) => {
    const x = await fetch(`pdf/listok-${String(d).padStart(2, '0')}.pdf`);
    if (!x.ok) throw new Error('Листочек не загрузился. Попробуй ещё раз.');
    await M.skachat(await x.blob(), `Листочек ${String(d).padStart(2, '0')}.pdf`);
  };
  M.urokPdf = async (d, kl) => {
    const n = String(d).padStart(2, '0') + 'pdf';
    if (!(window.UROKI || {})[n]) await M.skript(`dannye/urok-${n.slice(0, 2)}-pdf.js`);
    return new Blob([await rasshifr(window.UROKI[n], kl)], { type: 'application/pdf' });
  };
  M.skachat = async (blob, name) => {
    if (M.vClaude) {
      // внутри Claude страница не может сохранить файл сама: просим Claude, он спросит разрешения
      const z = await window.claude.use('downloads');
      if (!z) throw new Error('Здесь файл не скачать. Войди в Claude или открой сайт в интернете.');
      try {
        await z.save({ filename: name, data: blob });
      } catch (e) {
        if (e.code === 'rate_limited') throw new Error('Сначала ответь на прошлый вопрос о скачивании.');
        if (e.code !== 'declined') throw new Error('Файл не скачался. Попробуй ещё раз.');
      }
      return;
    }
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };

  // ---------------------------------------------------------------- время
  M.sejchas = () => Date.now() + M.sdvig;
  const MES = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ];
  M.MES = MES;
  M.data = (ts, bezVremeni) => {
    const x = new Date(ts),
      t = `${x.getHours()}:${String(x.getMinutes()).padStart(2, '0')}`;
    return `${x.getDate()} ${MES[x.getMonth()]}` + (bezVremeni ? '' : `, ${t}`);
  };
  M.ostalos = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000)),
      d = Math.floor(s / 86400),
      c = Math.floor(s / 3600) % 24,
      m = Math.floor(s / 60) % 60;
    if (d > 1) return `${d} ${D.slovo(d, 'день', 'дня', 'дней')} ${c} ч`;
    if (s >= 3600) return `${d * 24 + c} ч ${String(m).padStart(2, '0')} мин`;
    return `${m} мин ${String(s % 60).padStart(2, '0')} с`;
  };
  M.taimer = (ts, gotovo) => h('span.taimer', { 'data-do': ts, 'data-gotovo': gotovo || '' }, M.ostalos(ts - M.sejchas()));
  let srabotal = 0;
  setInterval(() => {
    document.querySelectorAll('[data-do]').forEach((e) => {
      const o = +e.dataset.do - M.sejchas();
      const t = M.ostalos(o);
      if (e.textContent !== t) e.textContent = t;
      if (o <= 0 && Date.now() - srabotal > 4000) {
        srabotal = Date.now();
        setTimeout(() => M.obnovit && M.obnovit(true), 600);
      }
    });
  }, 1000);

  // ---------------------------------------------------------------- сообщения и окна
  M.tost = (t, vid) => {
    const e = h('div.tost', { class: vid || '' }, t);
    M.$('#tosty').append(e);
    setTimeout(() => e.classList.add('uhodit'), 3800);
    setTimeout(() => e.remove(), 4300);
  };
  M.beda = (e) => {
    M.tost(e.message || String(e), 'ploho');
    if (e.kod === 'vhod') {
      M.sid.set(null);
      M.s.ja = null;
      location.hash = '#vhod';
    }
  };
  M.okno = (zag, telo, knopki) =>
    new Promise((gotovo) => {
      const d = h('dialog.okno', { 'aria-label': zag }),
        zakr = (v) => {
          d.close();
          d.remove();
          gotovo(v);
        };
      d.append(
        h('h2', zag),
        h('div.okno-telo', telo),
        h(
          'div.okno-knopki',
          knopki.map(([t, v, cl]) => M.knop(t, () => zakr(typeof v === 'function' ? v() : v), cl)),
        ),
      );
      d.addEventListener('cancel', (e) => {
        e.preventDefault();
        zakr(null);
      });
      d.addEventListener('click', (e) => {
        if (e.target === d) zakr(null);
      });
      document.body.append(d);
      d.showModal();
    });

  // ---------------------------------------------------------------- звук (выключен, пока не попросят)
  let ac = null;
  M.zvukVkl = () => !!M.ls.get('zvuk');
  const nota = (f, t0, dl, tip, gr) => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + t0;
    o.type = tip || 'triangle';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gr || 0.14, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dl);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dl + 0.02);
  };
  const MEL = {
    tuk: [[520, 0, 0.07]],
    hod: [
      [392, 0, 0.09],
      [523, 0.07, 0.1],
    ],
    ura: [
      [523, 0, 0.14],
      [659, 0.1, 0.14],
      [784, 0.2, 0.16],
      [1047, 0.32, 0.34],
    ],
    oj: [
      [311, 0, 0.16],
      [262, 0.13, 0.24],
    ],
    kraska: [[880, 0, 0.04, 'sine', 0.05]],
    klyuch: [
      [392, 0, 0.12],
      [523, 0.12, 0.12],
      [659, 0.24, 0.12],
      [784, 0.36, 0.5],
    ],
  };
  M.zvuk = (n) => {
    if (!M.zvukVkl()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      MEL[n].forEach((x) => nota(...x));
    } catch (e) {
      /* звук недоступен */
    }
  };

  // ---------------------------------------------------------------- салют из клетчатых бумажек
  let bum = [],
    idet = false;
  M.salut = (n, x, y, cveta) => {
    if (M.tiho()) return;
    const c = M.$('#salut'),
      k = Math.min(2, devicePixelRatio || 1);
    c.width = innerWidth * k;
    c.height = innerHeight * k;
    x = x === undefined ? innerWidth / 2 : x;
    y = y === undefined ? innerHeight * 0.42 : y;
    for (let i = 0; i < (n || 90); i++) {
      const a = Math.random() * 6.283,
        v = 4 + Math.random() * 11;
      bum.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 6,
        r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.35,
        w: 9 + Math.random() * 12,
        f: Math.random() * 6.28,
        c: (cveta || M.cveta)[i % (cveta || M.cveta).length],
        t: 0,
        zh: 95 + Math.random() * 70,
      });
    }
    if (idet) return;
    idet = true;
    const g = c.getContext('2d');
    (function shag() {
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, innerWidth, innerHeight);
      bum = bum.filter((b) => b.t < b.zh && b.y < innerHeight + 30);
      for (const b of bum) {
        b.t++;
        b.vy += 0.24;
        b.vx *= 0.985;
        b.vy *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        b.r += b.vr;
        b.f += 0.16;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r);
        g.scale(1, Math.cos(b.f));
        g.globalAlpha = Math.min(1, (b.zh - b.t) / 25);
        g.fillStyle = Math.cos(b.f) > 0 ? b.c : '#fff';
        g.fillRect(-b.w / 2, -b.w / 2, b.w, b.w);
        g.strokeStyle = 'rgba(27,40,80,.22)';
        g.lineWidth = 0.7;
        g.beginPath();
        for (let q = -1; q <= 1; q += 2) {
          g.moveTo((q * b.w) / 6, -b.w / 2);
          g.lineTo((q * b.w) / 6, b.w / 2);
          g.moveTo(-b.w / 2, (q * b.w) / 6);
          g.lineTo(b.w / 2, (q * b.w) / 6);
        }
        g.stroke();
        g.restore();
      }
      if (bum.length) requestAnimationFrame(shag);
      else {
        idet = false;
        g.clearRect(0, 0, innerWidth, innerHeight);
      }
    })();
  };
  M.schet = (el, ot, do_, ms) => {
    // число «добегает» до значения
    if (M.tiho()) {
      el.textContent = do_;
      return;
    }
    const t0 = performance.now();
    (function s(t) {
      const p = Math.min(1, (t - t0) / (ms || 900));
      el.textContent = Math.round(ot + (do_ - ot) * (1 - Math.pow(1 - p, 3)));
      if (p < 1 && el.isConnected) requestAnimationFrame(s);
    })(t0);
  };
})();
