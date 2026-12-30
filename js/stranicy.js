/* Страницы участника: вход, карта, листочек, разбор, рейтинг, награды, источники. */
(function () {
  'use strict';
  const M = window.M,
    D = window.Dvizhok,
    h = M.h,
    DNI = window.DNI;
  const S = (M.stranicy = {}),
    sl = D.slovo;
  const den = (d) => DNI[d - 1],
    el = () => M.$('#glavnoe');
  const listok = (n) => `${n} ${sl(n, 'листочек', 'листочка', 'листочков')}`,
    ballov = (n) => `${n} ${sl(n, 'балл', 'балла', 'баллов')}`;
  M.ballov = ballov;
  const pdf = (d) => `pdf/listok-${String(d).padStart(2, '0')}.pdf`;
  let karta = null;
  const snjat = (M.snjat = () => {
    if (karta) {
      karta.stop();
      karta = null;
    }
  });
  M.storona = (iznanka) => {
    document.body.dataset.storona = iznanka ? 'iznanka' : 'lico';
    const m = M.$('meta[name=theme-color]');
    if (m) m.content = iznanka ? '#1B2850' : '#FFCE3A';
  };

  // ---------------------------------------------------------------- шапка и нижнее меню
  // «+ 1» не отрываем: на узком экране строка переносится перед плюсом, а не после него
  const nazv = () => ((M.s.cfg || {}).nazv || document.title).replace(/ \+ (?=\S)/g, ' +\u00a0');
  M.shapka = (gde) => {
    if ((M.s.cfg || {}).nazv) document.title = M.s.cfg.nazv;
    const ja = M.s.ja,
      punkty = [
        ['karta', 'Карта', 'karta'],
        ['rejting', 'Рейтинг', 'rejting'],
        ['nagrady', 'Награды', 'nagrady'],
      ];
    const ssylki = () =>
      punkty.map(([u, t, z]) => h('a', { href: '#' + u, 'aria-current': gde === u ? 'page' : null }, M.znak(z), h('span', t)));
    const zv = h(
      'button.znak-knopka',
      {
        type: 'button',
        'aria-label': M.zvukVkl() ? 'Выключить звук' : 'Включить звук',
        'aria-pressed': M.zvukVkl() ? 'true' : 'false',
        onclick: () => {
          M.ls.set('zvuk', M.zvukVkl() ? 0 : 1);
          M.zvuk('ura');
          M.shapka(gde);
        },
      },
      M.znak(M.zvukVkl() ? 'zvuk' : 'tiho'),
    );
    M.$('#shapka').replaceChildren(
      ...[
        // на входе имя команды и так написано крупно
        gde !== 'vhod' &&
          h(
            'a.logo',
            { href: ja ? '#karta' : '#vhod', 'aria-label': nazv() + ', на главную' },
            h('span.logo-znak', { html: window.Gerb.svg({ setka: false }) }),
            h('span', nazv()),
          ),
        ja && h('nav.verh', { 'aria-label': 'Разделы' }, ssylki()),
        h(
          'div.sprava',
          zv,
          ja &&
            h(
              'a.ja',
              { href: '#nagrady', 'aria-label': `${ja.imja}, ${ballov(ja.pts)}` },
              h('span.ja-tekst', h('b', ja.imja), h('span', ballov(ja.pts))),
              M.zver(ja.zver),
            ),
        ),
      ].filter(Boolean),
    );
    const niz = M.$('#niz');
    niz.hidden = !ja || /^(list|urok)-/.test(gde) || gde === 'admin';
    niz.replaceChildren(...(ja ? ssylki() : []));
  };

  // ---------------------------------------------------------------- знак команды
  // лента завязывается в пятиугольник, потом учитель ставит «+1»; по нажатию всё повторяется
  const gerb = (srazu) => {
    const g = M.svg('svg', { viewBox: window.Gerb.okno(), 'aria-hidden': 'true' }),
      ris = (p, plus) => {
        g.innerHTML = window.Gerb.uzel({ p, plus });
      };
    let nomer = 0;
    const vjazat = () => {
      if (M.tiho()) return ris(1, 1);
      const n = ++nomer;
      let t0 = null;
      const shag = (t) => {
        if (n !== nomer) return;
        if (t0 === null) t0 = t;
        const k = Math.min(1, (t - t0) / 1700),
          q = Math.min(1, Math.max(0, (t - t0 - 1850) / 650));
        ris(k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2, q);
        if (q < 1) requestAnimationFrame(shag);
      };
      ris(0, 0);
      requestAnimationFrame(shag);
    };
    if (srazu) vjazat();
    else ris(1, 1);
    const zanovo = () => {
      M.zvuk('hod');
      vjazat();
    };
    return h('button.gerb', { type: 'button', 'aria-label': 'Знак команды. Завязать ленту ещё раз', onclick: zanovo }, g);
  };

  // ---------------------------------------------------------------- вход
  S.vhod = async () => {
    snjat();
    const scena = h('div.scena.vhod-scena', h('canvas', { 'aria-hidden': 'true' })),
      forma = h('div.vhod-forma'),
      imja = h('h1', nazv());
    el().replaceChildren(
      h(
        'div.vhod',
        scena,
        h(
          'div.vhod-tekst',
          h('div.imja', gerb(true), imja),
          h('p.lid', 'Готовимся к Турниру Мёбиуса, 4 класс: 14\u00a0листочков, 86\u00a0задач и разбор к каждой.'),
          forma,
          h('p.vhod-niz', h('a', { href: '#istochniki' }, 'Откуда задачи'), h('a', { href: '#admin' }, 'Администратору')),
        ),
      ),
    );
    const k = (karta = new M.Karta(M.$('canvas', scena), { storona: (s) => M.storona(s === 1), vybor() {} }));
    k.pokaz('owl');
    const tut = M.tut();
    let igroki = null;
    const vojti = async (r) => {
      forma.inert = true;
      try {
        const o = await M.zapros('vhod', Object.assign({ sid: null }, r));
        if (o.sid) {
          M.sid.set(o.sid);
          M.zvuk('ura');
          location.hash = '#karta';
        }
        return o;
      } catch (e) {
        if (e.kod === 'admin') {
          location.hash = '#admin';
          return null;
        }
        M.tost(e.message, 'ploho');
        return null;
      } finally {
        forma.inert = false;
      }
    };
    const spisok = h('div');
    const pokazSpisok = () =>
      spisok.replaceChildren(
        ...(!igroki
          ? [h('p.melko', 'Узнаю, кто уже играет…')]
          : igroki.length
            ? [
                h('p.melko', 'Уже играют. Нажми на себя:'),
                h(
                  'div.igroki',
                  igroki.slice(0, 40).map((x) => {
                    const on = () => (x.kod ? kod(x) : vojti({ imja: x.imja }));
                    return h('button.igrok', { type: 'button', onclick: on }, M.zver(x.zver), h('span', x.imja));
                  }),
                ),
              ]
            : [h('p.melko', 'Фамилию писать не нужно: имена в рейтинге видны всем участникам.')]),
      );
    const shag1 = (imja0) => {
      const inp = h('input#imja', {
        type: 'text',
        maxlength: 24,
        autocomplete: 'nickname',
        placeholder: 'Имя или прозвище',
        value: imja0 || '',
      });
      const dalshe = async (e) => {
        if (e) e.preventDefault();
        const imja = inp.value.trim();
        if (!imja) {
          inp.focus();
          return;
        }
        const o = await vojti({ imja, proverka: 1 });
        if (!o || o.sid) return;
        if (o.net) {
          if (o.mozhno) novyj(imja, o.kod);
          else M.tost('Новых участников добавляет администратор. Попроси его.', 'ploho');
        } else if (o.nuzhenKod) kod(o);
        else if (o.est) eto(o);
      };
      forma.replaceChildren(
        h(
          'form',
          { onsubmit: dalshe },
          h('label', { for: 'imja' }, 'Как тебя зовут?'),
          h('div.stroka', inp, h('button.knop', { type: 'submit' }, h('span', 'Войти'))),
        ),
        spisok,
      );
    };
    const eto = (o) =>
      forma.replaceChildren(
        h('div.eto', M.zver(o.zver), h('p', `Участник ${o.imja} уже есть. Это ты?`)),
        h(
          'div.stroka',
          M.knop('Да, это я', () => vojti({ imja: o.imja })),
          M.knop('Нет, другое имя', () => shag1(''), 'tih'),
        ),
      );
    const kod = (o) => {
      const inp = h('input#kod', {
        type: 'password',
        inputmode: 'numeric',
        maxlength: 4,
        autocomplete: 'off',
        placeholder: '4 цифры',
      });
      forma.replaceChildren(
        h(
          'form',
          {
            onsubmit: (e) => {
              e.preventDefault();
              vojti({ imja: o.imja, kod: inp.value }).then((x) => {
                if (!x) {
                  inp.value = '';
                  inp.focus();
                }
              });
            },
          },
          h('div.eto', M.zver(o.zver), h('label', { for: 'kod' }, `${o.imja}, введи свой код`)),
          h(
            'div.stroka',
            inp,
            h('button.knop', { type: 'submit' }, h('span', 'Войти')),
            M.knop('Назад', () => shag1(''), 'tih'),
          ),
        ),
      );
      inp.focus();
    };
    const novyj = (imja, nuzhenKod) => {
      let z = D.ZVERI[Math.floor(Math.random() * D.ZVERI.length)];
      const kin =
          nuzhenKod &&
          h('input#kod', { type: 'text', inputmode: 'numeric', maxlength: 4, placeholder: '4 цифры', autocomplete: 'off' }),
        set = h('div.zverinec', { role: 'radiogroup', 'aria-label': 'Зверь' });
      const ris = () =>
        set.replaceChildren(
          ...D.ZVERI.map((x) =>
            h(
              'button',
              {
                type: 'button',
                role: 'radio',
                'aria-checked': x === z ? 'true' : 'false',
                'aria-label': M.zverImja[x],
                onclick: () => {
                  z = x;
                  M.zvuk('hod');
                  ris();
                },
              },
              M.zver(x),
            ),
          ),
        );
      ris();
      forma.replaceChildren(
        h('p.vopros', `Привет, ${imja}! Выбери, кто пойдёт за тебя по ленте.`),
        set,
        ...[
          kin && h('label', { for: 'kod' }, 'Придумай код из четырёх цифр и запомни его'),
          kin,
          h(
            'div.stroka',
            M.knop('Начать игру', () => vojti({ imja, zver: z, novyj: 1, kod: kin ? kin.value : undefined })),
            M.knop('Назад', () => shag1(imja), 'tih'),
          ),
        ].filter(Boolean),
      );
    };
    // список участников грузится сам по себе: имя можно вводить, не дожидаясь его
    const uznat = () => {
      igroki = null;
      pokazSpisok();
      M.zapros('privet', { sid: null })
        .then((o) => {
          if (!tut()) return;
          igroki = o.igroki;
          M.shapka('vhod');
          imja.textContent = nazv();
          pokazSpisok();
        })
        .catch((e) => {
          if (tut())
            spisok.replaceChildren(
              h('p.otklik.net', M.znak('krest'), h('span', e.message)),
              M.knop('Попробовать ещё раз', uznat, 'tih'),
            );
        });
    };
    uznat();
    shag1('');
  };

  // ---------------------------------------------------------------- карта
  const SOST = {
    zakryt: (x) =>
      x.zhdet === 'net'
        ? 'Этот листочек пока закрыл администратор.'
        : x.kogda
          ? ['Откроется через ', M.taimer(x.kogda), '.']
          : `Откроется, когда сдашь листочек ${x.d - 1}.`,
    otkryt: (x) =>
      (x.otv ? [`Начат: ответы есть в ${x.otv} из ${x.vsego} задач.`] : ['Можно решать.']).concat(
        x.dl ? [' Дедлайн через ', M.taimer(x.dl), '.'] : [],
      ),
    sdan: (x) => ['Сдан. Разбор откроется через ', M.taimer(x.dl), '.'],
    razbor: (x) =>
      x.res && (x.otv || x.sdan)
        ? `Разбор открыт. ${x.res.pts - x.res.bon} из ${ballov(x.res.max)}${x.res.bon ? ` и ещё ${x.res.bon} за объяснения` : ''}.`
        : 'Время вышло, разбор открыт.',
  };
  let vybran = null;
  S.karta = async () => {
    const tut = M.tut();
    // состояние уже известно — рисуем сразу, а свежее догружаем следом: база может отвечать секунду-другую
    const svezhee = M.zapros('sostojanie');
    if (M.s.ja && M.s.cfg) svezhee.catch(() => {});
    else await svezhee;
    if (!tut()) return;
    let ja = M.s.ja;
    M.shapka('karta');
    snjat();
    if (M.zakrasit) vybran = M.zakrasit;
    else if (!vybran || !M.tutKarta) vybran = tek(ja);
    const scena = h(
        'div.scena',
        h('canvas', { role: 'img', 'aria-label': 'Лента Мёбиуса с листочками. Ниже есть обычный список дней.' }),
      ),
      kd = h('section.den-karta', { 'aria-live': 'polite' }),
      lenta = h('nav.lenta14', { 'aria-label': 'Все дни' }),
      objav = h('p.objav');
    const strelka = (n, t, dd) =>
      h(
        'button.strelka',
        { type: 'button', class: n, 'aria-label': t, onclick: () => vyb(((vybran - 1 + dd + 14) % 14) + 1) },
        M.znak(n),
      );
    el().replaceChildren(
      h('h1.skryt', 'Карта'),
      h(
        'div.karta-list',
        scena,
        strelka('vlevo', 'Предыдущий день', -1),
        strelka('vpravo', 'Следующий день', 1),
        h('div.karta-niz', objav, kd, lenta),
      ),
    );
    const k = (karta = new M.Karta(M.$('canvas', scena), { storona: (s) => M.storona(s === 1), vybor: (d) => vyb(d) }));
    k.dannye(ja, M.s.drugie);
    const vyb = (d) => {
      vybran = d;
      M.zvuk('tuk');
      k.ehat(d);
      ris();
    };
    const ris = () => {
      const x = ja.dni[vybran - 1],
        i = den(vybran),
        zdes = M.s.drugie.filter((y) => y.mesto === vybran).map((y) => y.imja);
      kd.style.setProperty('--c', M.cvet(vybran));
      const gl = {
        otkryt: [x.otv ? 'Продолжить' : 'Решать', '#list-' + vybran],
        sdan: ['Поправить ответы', '#list-' + vybran],
        razbor: ['Смотреть разбор', '#urok-' + vybran],
      }[x.st];
      kd.replaceChildren(
        h('div.den-nomer', vybran),
        h(
          'div.den-tekst',
          h('h2', i.title),
          h('p.podzag', `${i.vid.replace(/^Тема: /, 'Тема, ')}, ${i.vremja}`),
          h('p.sost', SOST[x.st](x)),
          x.res && x.res.zv ? M.zvezdy(x.res.zv) : '',
          zdes.length ? h('p.melko', `Здесь сейчас: ${zdes.slice(0, 5).join(', ')}${zdes.length > 5 ? ' и другие' : ''}.`) : '',
        ),
        h(
          'div.den-knopki',
          gl && h('a.knop', { href: gl[1], class: x.st === 'razbor' && x.novyj ? 'zovet' : '' }, h('span', gl[0])),
          x.st !== 'zakryt' &&
            h(
              'a.tihaja',
              {
                href: pdf(vybran),
                target: '_blank',
                rel: 'noopener',
                onclick: (e) => {
                  if (!M.vClaude) return; // обычный сайт открывает файл в новой вкладке
                  e.preventDefault();
                  M.listokPdf(vybran).catch(M.beda);
                },
              },
              M.znak('pechat'),
              'Листочек для печати',
            ),
        ),
      );
      const kv = (y) => {
        const c = h(
          'button.kv',
          {
            type: 'button',
            class: y.st + (y.sdan || (y.st === 'razbor' && y.otv) ? ' gotov' : ''),
            'aria-current': y.d === vybran ? 'true' : null,
            style: { '--c': M.cvet(y.d) },
            'aria-label': `День ${y.d}, ${den(y.d).title}: ${{ zakryt: 'закрыт', otkryt: 'открыт', sdan: 'сдан, разбор скоро', razbor: 'разбор открыт' }[y.st]}`,
            onclick: () => vyb(y.d),
          },
          h('b', y.d),
        );
        if (y.st === 'zakryt') c.append(M.znak('zamok'));
        if (y.st === 'sdan') c.append(M.znak('chasy'));
        if (y.st === 'razbor') c.append(y.res && y.res.zv ? M.zvezdy(y.res.zv) : M.znak('kniga'));
        return c;
      };
      lenta.replaceChildren(
        h('div.rjad7', h('span.melko', 'Лицевая сторона'), h('div', ja.dni.slice(0, 7).map(kv))),
        h('div.rjad7', h('span.melko', 'Изнанка'), h('div', ja.dni.slice(7).map(kv))),
      );
    };
    const pokazObjav = () => {
      objav.textContent = M.s.cfg.objav;
      objav.hidden = !M.s.cfg.objav;
    };
    ris();
    pokazObjav();
    const otpechatok = () => JSON.stringify([M.s.ja, M.s.drugie, M.s.cfg.objav]),
      bylo = otpechatok(),
      zakraska = !!M.zakrasit;
    svezhee
      .then(() => {
        dosylka();
        // после сдачи данные и так свежие, а закраску участка прерывать нельзя
        if (!tut() || zakraska || otpechatok() === bylo) return;
        ja = M.s.ja;
        M.shapka('karta');
        k.dannye(ja, M.s.drugie);
        pokazObjav();
        ris();
      })
      .catch((e) => tut() && M.beda(e));
    if (M.zakrasit) {
      const d = M.zakrasit;
      M.zakrasit = null;
      k.mesto = d;
      k.zakr[d] = 0;
      k.postavit(d);
      setTimeout(
        () =>
          k.krasit(d, () => {
            vybran = d < 14 ? d + 1 : d;
            k.mesto = ja.mesto;
            ris();
            if (d === 7) M.tost('Ты дошёл до склейки. Дальше изнанка, а край ленты всё тот же!');
            if (d === 14) M.tost('Полный оборот! Ты вернулся туда, откуда начал, и прошёл обе стороны.');
          }),
        350,
      );
    } else if (!M.byla) {
      M.byla = true;
      k.vstup(vybran);
    } else k.postavit(vybran);
    M.obnovit = () => {
      if (location.hash === '#karta') {
        M.tutKarta = true;
        S.karta().catch(M.beda);
      }
    };
    window.onkeydown = (e) => {
      if (location.hash !== '#karta' || e.target.closest('input,textarea,button,a')) return;
      if (e.key === 'ArrowLeft') vyb(((vybran + 12) % 14) + 1);
      if (e.key === 'ArrowRight') vyb((vybran % 14) + 1);
    };
  };
  const tek = (ja) => {
    const n = ja.dni.find((x) => x.st === 'razbor' && x.novyj && x.otv);
    return n ? n.d : (ja.dni.find((x) => x.st === 'otkryt') || ja.dni[Math.min(13, ja.mesto - 1)]).d;
  };

  // ---------------------------------------------------------------- источник задачи
  const istochnik = (s) =>
    h(
      'p.ist',
      ...(s.u
        ? [
            `${s.t}; ${s.a}. `,
            h('a', { href: s.u, target: '_blank', rel: 'noopener' }, s.h),
            s.u2 ? [', ', h('a', { href: s.u2, target: '_blank', rel: 'noopener' }, 'брошюра турнира')] : '',
          ]
        : [s.t]),
    );
  const ROD = { vershina: 'Вершина дня', dop: 'Если осталось время' };

  // ---------------------------------------------------------------- листочек
  let R = null; // открытая работа
  const lok = (d) => `cher:${M.pre}${(M.sid.get() || '').split('.')[0]}:${d}`;
  // страницу могли открыть сразу по адресу: тогда имя, баллы и настройки ещё не загружены
  const kto = async () => {
    if (M.sid.get()) {
      if (!M.s.ja || !M.s.cfg) await M.zapros('sostojanie');
    } else if (!M.s.cfg) await M.zapros('privet', { sid: null });
  };
  // Запросы, которые меняют листочек, идут строго по одному: иначе старый ответ мог бы прийти в базу позже нового и затереть его.
  const poOcheredi = async (r, delo) => {
    while (r.letit) await r.letit;
    let gotovo;
    r.letit = new Promise((ok) => {
      gotovo = ok;
    });
    try {
      return await delo();
    } finally {
      r.letit = null;
      gotovo();
    }
  };
  const sohranit = async (r = R, uhodim = false) => {
    if (!r) return true;
    clearTimeout(r.t);
    return poOcheredi(r, () => (r.grjaz ? otpravit(r, uhodim) : true));
  };
  const otpravit = async (r, uhodim) => {
    const vers = r.vers;
    r.ushlo = Date.now();
    r.stat('Сохраняю…');
    try {
      await M.zapros('sohranit', { d: r.d, ans: r.ans, txt: r.txt }, uhodim);
      if (r.vers === vers) {
        r.grjaz = false;
        M.ls.del(r.lok);
      }
      r.stat('Сохранено');
      r.bylo = 0;
      return true;
    } catch (e) {
      if (e.kod === 'svjaz') {
        r.stat('Нет связи. Ответы целы на этом устройстве');
        r.bylo = Math.min(6, (r.bylo || 0) + 1);
        if (!uhodim) r.t = setTimeout(() => R === r && sohranit(r), 4000 * r.bylo);
        return false;
      }
      r.stat('Не сохранилось');
      if (e.kod === 'pozdno') {
        r.grjaz = false;
        M.ls.del(r.lok);
        if (R === r) location.hash = '#urok-' + r.d;
      }
      M.beda(e);
      return false;
    }
  };
  // черновики, которые не ушли из-за связи, досылаем при следующем заходе на карту
  const dosylka = async () => {
    const nach = lok('');
    for (const k of M.ls.keys().filter((x) => x.startsWith(nach))) {
      const d = +k.slice(nach.length),
        x = M.ls.get(k);
      if (!x || (R && R.d === d)) continue;
      try {
        await M.zapros('sohranit', { d, ans: x.ans, txt: x.txt });
        M.ls.del(k);
      } catch (e) {
        if (e.kod !== 'svjaz') M.ls.del(k);
        else return;
      }
    }
  };
  M.sohranit = sohranit;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sohranit(R, true);
  });
  const izmenil = () => {
    R.grjaz = true;
    R.vers++;
    M.ls.set(R.lok, { ans: R.ans, txt: R.txt });
    R.stat('Сохраняю…');
    clearTimeout(R.t);
    // На устройстве черновик уже лежит, а в общую базу он уходит, когда участник остановился, и не чаще раза в 10 секунд.
    const pauza = M.lokalno ? 600 : Math.max(2500, 10000 - (Date.now() - (R.ushlo || 0)));
    R.t = setTimeout(() => sohranit(), pauza);
    R.hod();
  };

  S.list = async (d) => {
    M.storona(d > 7);
    const tut = M.tut(),
      [L, o] = await Promise.all([M.list(d), M.zapros('den', { d })]);
    await kto();
    if (!tut()) return;
    if (o.st === 'razbor') {
      location.replace('#urok-' + d);
      return;
    }
    M.shapka('list-' + d);
    const i = den(d),
      c = M.cvet(d),
      cher = M.ls.get(lok(d));
    R = { d, lok: lok(d), ans: o.ans || {}, txt: o.txt || {}, grjaz: false, vers: 0, t: null, letit: null };
    if (cher) {
      R.ans = cher.ans;
      R.txt = cher.txt;
      R.grjaz = true;
    }
    const stat = h('span.stat', { role: 'status' }),
      hod = h('div.hod7');
    R.stat = (t) => {
      stat.textContent = t;
    };
    const est = (z) => D.zadZapolneno(z, R.ans[z.n]);
    R.hod = () =>
      hod.replaceChildren(
        ...L.zad.map((z) => {
          const e = est(z);
          return h(
            'a',
            {
              href: '#',
              class: e === 2 ? 'gotov' : e ? 'nachat' : '',
              'aria-label': `Задача ${z.n}: ${['нет ответа', 'начата', 'есть ответ'][e]}`,
              onclick: (q) => {
                q.preventDefault();
                const s = M.$('#z-' + z.n);
                s.scrollIntoView({ behavior: M.tiho() ? 'auto' : 'smooth', block: 'start' });
                s.focus({ preventScroll: true });
              },
            },
            z.n,
          );
        }),
      );
    const zad = (z) => {
      const telo = h(
        'div.otvet',
        z.parts.map((p, j) =>
          M.pole(p, (R.ans[z.n] || [])[j], (v) => {
            const a = (R.ans[z.n] || []).slice();
            for (let q = 0; q < z.parts.length; q++) if (a[q] === undefined) a[q] = null;
            a[j] = v;
            R.ans[z.n] = a;
            izmenil();
          }),
        ),
      );
      const ta = h('textarea', {
        rows: 3,
        maxlength: 1500,
        placeholder:
          'Напиши своими словами. За хорошее объяснение можно получить до ' + M.s.cfg.ball.bonus + ' дополнительных баллов.',
        'aria-label': 'Как ты рассуждал? Задача ' + z.n,
        oninput: () => {
          if (ta.value.trim()) R.txt[z.n] = ta.value;
          else delete R.txt[z.n];
          izmenil();
        },
      });
      ta.value = R.txt[z.n] || '';
      const pod = h('div.podskazka'),
        otkryta = (t) => pod.replaceChildren(h('div.zapiska', M.znak('lampa'), h('div', { html: t })));
      if (o.pod[z.n]) otkryta(o.pod[z.n]);
      else if (z.podsk)
        pod.replaceChildren(
          M.knop(
            'Взять подсказку',
            async () => {
              const da = await M.okno(
                'Взять подсказку?',
                h(
                  'p',
                  M.s.cfg.ball.podsk
                    ? `За эту задачу ты получишь на ${M.s.cfg.ball.podsk} % баллов меньше. Иногда лучше отложить задачу и вернуться к ней позже.`
                    : 'Подсказка бесплатная. Но сначала попробуй подумать без неё ещё минуту.',
                ),
                [
                  ['Взять', true],
                  ['Подумаю сам', false, 'tih'],
                ],
              );
              if (!da) return;
              try {
                const x = await poOcheredi(R, () => M.zapros('podskazka', { d, z: z.n }));
                otkryta(x.html);
              } catch (e) {
                M.beda(e);
              }
            },
            'tih mal',
            'lampa',
          ),
        );
      return h(
        'section.zadacha',
        { id: 'z-' + z.n, tabindex: -1, class: z.rod },
        h('div.zad-nomer', { 'aria-hidden': 'true' }, z.n),
        h(
          'div.zad-telo',
          z.rod && h('p.rod', M.znak(z.rod === 'vershina' ? 'vershina' : 'chasy'), ROD[z.rod]),
          h('h2', h('span', z.title), M.zvezdy(z.zv)),
          h('div.uslovie', { html: z.html }),
          telo,
          h('details.rassuzhd', { open: !!R.txt[z.n] }, h('summary', 'Как ты рассуждал?'), ta),
          pod,
          istochnik(z.src),
        ),
      );
    };
    const sdat = async () => {
      const net = L.zad.filter((z) => est(z) < 2),
        nul = L.zad.every((z) => !est(z)),
        ch = M.s.cfg.dl;
      if (nul) {
        M.tost('Сначала запиши хотя бы один ответ.', 'ploho');
        return;
      }
      const srok = o.dl
        ? [`Дедлайн этого листочка: ${M.data(o.dl)}. До него ответы можно поправить, потом откроется разбор.`]
        : ch.chasov
          ? [
              `После сдачи у тебя будет ещё ${ch.chasov} ${sl(ch.chasov, 'час', 'часа', 'часов')}, чтобы поправить ответы. Потом они закроются и откроется разбор.`,
            ]
          : ['Разбор откроется сразу, поправить ответы уже не получится.'];
      const da = await M.okno(
        'Сдать листочек ' + d + '?',
        [
          net.length
            ? h('p', h('b', `Нет полного ответа: ${net.map((z) => z.n).join(', ')}. `), 'Баллы дают и за часть ответа.')
            : h('p', 'Ответы есть во всех задачах.'),
          h('p', srok),
        ],
        [
          ['Сдать', true],
          ['Ещё подумаю', false, 'tih'],
        ],
      );
      if (!da || !R) return;
      const r = R;
      knSdat.disabled = true;
      r.stat('Сдаю…');
      clearTimeout(r.t);
      try {
        let vers;
        const x = await poOcheredi(r, () => {
          vers = r.vers;
          return M.zapros('sdat', { d, ans: r.ans, txt: r.txt });
        });
        if (r.vers === vers) {
          r.grjaz = false;
          M.ls.del(r.lok);
        }
        M.zvuk('klyuch');
        shtamp(x);
      } catch (e) {
        r.stat('');
        knSdat.disabled = false;
        M.beda(e);
      }
    };
    const knSdat = h('button.knop', { type: 'button', onclick: sdat }, h('span', 'Сдать'), h('span.dlin-tekst', ' листочек'));
    const shtamp = (r) => {
      const s = h(
        'div.shtamp-fon',
        h(
          'div.shtamp',
          h('span.shtamp-ram', { html: window.Gerb.pechat() }),
          h('b', 'Сдано'),
          h('span.shtamp-data', M.data(r.sdan)),
        ),
      );
      document.body.append(s);
      R = null;
      setTimeout(
        () => {
          s.remove();
          M.zakrasit = d;
          location.hash = '#karta';
        },
        M.tiho() ? 300 : 1500,
      );
    };
    const plan =
      o.st === 'sdan'
        ? h(
            'div.plashka-vremja',
            M.znak('chasy'),
            h('p', h('b', 'Листочек сдан. '), 'Ответы ещё можно поправить. Разбор откроется через ', M.taimer(o.dl), '.'),
          )
        : o.dl
          ? h(
              'div.plashka-vremja',
              M.znak('chasy'),
              h('p', 'До дедлайна ', M.taimer(o.dl), '. Потом ответы закроются и откроется разбор.'),
            )
          : '';
    el().replaceChildren(
      h(
        'article.list',
        { style: { '--c': c } },
        h(
          'header.list-shapka',
          h('div.den-nomer', d),
          h('div', h('h1', i.title), h('p.podzag', `${i.vid}, ${i.vremja}`)),
          h('div.sovet', M.zver(window.ZVERI_DNEJ[d]), h('p.oblako', i.fraza)),
        ),
        plan,
        L.vstup ? h('p.vstup', { html: L.vstup }) : '',
        L.zad.map(zad),
      ),
      h(
        'div.panel',
        { style: { '--c': c } },
        h('a.znak-knopka', { href: '#karta', 'aria-label': 'Вернуться на карту' }, M.znak('karta')),
        hod,
        stat,
        o.st === 'sdan' ? h('a.knop', { href: '#karta' }, h('span', 'На карту')) : knSdat,
      ),
    );
    R.hod();
    if (R.grjaz) sohranit();
    M.obnovit = async () => {
      try {
        const x = await M.zapros('den', { d });
        if (x.st === 'razbor') {
          M.tost('Время вышло. Разбор открыт!');
          location.hash = '#urok-' + d;
        }
      } catch (e) {
        M.beda(e);
      }
    };
  };
  M.ujti = () => {
    if (R) sohranit(R, true);
    R = null;
  };

  // ---------------------------------------------------------------- разбор и урок
  // одна карточка задачи с результатом; нужна и участнику, и администратору
  M.itogZadachi = (z, ans, sol, res, txt, ekstra, admin) => {
    const x = res,
      pol = x.f >= 0.999,
      chut = x.f > 0 && !pol;
    const otv = z.parts.map((p, j) => (p.proba ? null : M.pole(p, (ans || [])[j], null, { ro: true }))),
      ver = z.parts.map((p, j) => (p.proba || x.ch[j] === 1 ? null : M.pole(p, sol[j], null, { ro: true }))),
      est = D.zadZapolneno(z, ans) > 0;
    return h(
      'details.itog-zad',
      { class: pol ? 'verno' : chut ? 'chast' : 'net' },
      h(
        'summary',
        h('span.zad-nomer-m', z.n),
        h('span.itog-imja', z.title),
        M.znak(pol ? 'gal' : chut ? 'karand' : 'krest', 'itog-znak'),
        h('span.itog-bally', `${x.b}`, x.bon ? h('i', ` + ${x.bon}`) : '', h('small', ` из ${x.max}`)),
      ),
      h(
        'div.itog-telo',
        h('div.uslovie', { html: z.html }),
        h('h4', !est ? 'Ответа не было' : admin ? 'Ответ участника' : 'Твой ответ'),
        est ? otv : '',
        pol ? '' : [h('h4', 'Верный ответ'), h('div.obrazec', ver)],
        x.pod ? h('p.melko', 'Была взята подсказка.') : '',
        txt ? [h('h4', admin ? 'Объяснение участника' : 'Твоё объяснение'), h('p.ruchkoj', txt)] : '',
        x.kom ? h('p.uchitel', x.kom) : '',
        ekstra || '',
      ),
    );
  };
  S.urok = async (d) => {
    M.storona(d > 7);
    const tut = M.tut(),
      o = await M.zapros('den', { d });
    if (!tut()) return;
    if (o.st !== 'razbor') {
      location.replace('#list-' + d);
      return;
    }
    const [L, U] = await Promise.all([M.list(d), M.urok(d, o.kl)]);
    await kto();
    if (!tut()) return;
    const doma = M.s.ja.dni[d - 1];
    if (doma) doma.novyj = false;
    M.shapka('urok-' + d);
    const i = den(d),
      c = M.cvet(d),
      r = o.res,
      sam = L.zad.some((z) => D.zadZapolneno(z, o.ans[z.n]) > 0),
      chislo = h('b.bolshoe', 0),
      pdfK = M.knop(
        'Урок в PDF',
        async () => {
          try {
            await M.skachat(await M.urokPdf(d, o.kl), `Урок ${String(d).padStart(2, '0')}.pdf`);
          } catch (e) {
            M.beda(e);
          }
        },
        'tih mal',
        'pechat',
      );
    const slova = !sam
      ? 'Этот листочек остался без ответов. Урок всё равно твой: прочитай разбор и попробуй решить задачи ещё раз на бумаге.'
      : r.zv === 3
        ? 'Отлично! Загляни в обобщение: там задача становится целым правилом.'
        : r.zv === 2
          ? 'Хорошая работа. Посмотри, где потерялись баллы, и прочитай разбор этих задач.'
          : 'Задачи были трудные. Прочитай разбор первой ошибки и попробуй объяснить его вслух.';
    const urok = h(
      'article.list.urok',
      { style: { '--c': c } },
      h(
        'header.list-shapka',
        h('div.den-nomer', d),
        h('div', h('h1', i.title), h('p.podzag', U.fraza)),
        h('div.sovet', M.zver(window.ZVERI_DNEJ[d]), h('p.oblako', slova)),
      ),
      sam &&
        h(
          'section.svodka',
          h(
            'div.svodka-bally',
            chislo,
            h('span', `из ${ballov(r.max)}`),
            r.pts > r.baza && h('i', `+ ${r.pts - r.baza} за объяснения`),
          ),
          M.zvezdy(r.zv),
          h('p.melko', 'Нажми на задачу, чтобы увидеть свой и верный ответ.'),
        ),
      h(
        'section.itogi',
        h('h2.skryt', 'Результаты по задачам'),
        L.zad.map((z) =>
          M.itogZadachi(
            z,
            o.ans[z.n],
            U.ans[z.n],
            r.z[z.n],
            o.txt[z.n],
            h(
              'a.tihaja',
              {
                href: '#',
                onclick: (e) => {
                  e.preventDefault();
                  const t = M.$('#razbor-' + z.n);
                  if (t) {
                    t.scrollIntoView({ behavior: M.tiho() ? 'auto' : 'smooth' });
                  }
                },
              },
              M.znak('kniga'),
              'К разбору этой задачи',
            ),
          ),
        ),
      ),
      h('div.urok-tekst', h('h2', 'Урок'), h('div', { html: U.html })),
      h('p.konec', pdfK, h('a.knop', { href: '#karta' }, h('span', 'На карту'))),
    );
    const pokazat = () => {
      if (sam) {
        M.schet(chislo, 0, r.baza, 1100);
        if (o.pervyj && r.zv >= 2) {
          M.salut(r.zv === 3 ? 140 : 70);
          M.zvuk('ura');
        }
      }
    };
    el().replaceChildren(urok);
    if (o.pervyj && !M.tiho()) {
      urok.classList.add('razvorot');
      M.zvuk('klyuch');
      setTimeout(pokazat, 750);
    } else pokazat();
    M.obnovit = null;
  };

  // ---------------------------------------------------------------- рейтинг
  S.rejting = async () => {
    M.storona(false);
    const tut = M.tut(),
      [o] = await Promise.all([M.zapros('rejting'), kto()]);
    if (!tut()) return;
    M.shapka('rejting');
    const L = o.spisok,
      tri = L.slice(0, 3).filter((x) => x.pts > 0),
      max = Math.max(1, ...L.map((x) => x.pts));
    const mesto = (x, k) =>
      h(
        'div.stupen',
        { class: 'm' + k, style: { '--c': M.cveta[[5, 2, 1][k - 1]], '--v': [100, 74, 56][k - 1] + '%' } },
        M.zver(x.zver),
        h('b.st-imja', x.imja),
        h('div.tumba', h('span.st-m', x.m), h('span', ballov(x.pts))),
      );
    el().replaceChildren(
      h(
        'div.stranica',
        h('h1', 'Рейтинг'),
        tri.length
          ? h('div.pjedestal', tri[1] && mesto(tri[1], 2), mesto(tri[0], 1), tri[2] && mesto(tri[2], 3))
          : h(
              'p.pusto',
              'Баллы появятся здесь, когда откроется первый разбор: через сутки после того, как кто-нибудь сдаст листочек.',
            ),
        h(
          'div.bumaga',
          h(
            'table.tabl-rejting',
            h(
              'thead',
              h('tr', h('th', 'Место'), h('th', 'Участник'), h('th.uzk', 'Сдано'), h('th.uzk', 'Звёзд'), h('th', 'Баллы')),
            ),
            h(
              'tbody',
              L.map((x) =>
                h(
                  'tr',
                  { class: x.ja ? 'ja-stroka' : '' },
                  h('td', x.m),
                  h(
                    'td',
                    h(
                      'div.kto',
                      M.zver(x.zver),
                      h('span.kto-imja', h('b', x.imja), h('small', x.ur + (x.zhdut ? `, ждёт разбора: ${x.zhdut}` : ''))),
                    ),
                  ),
                  h('td.uzk', x.sdano),
                  h('td.uzk', x.zv),
                  h(
                    'td.polosa',
                    h('div', h('span.dolja', { style: { '--w': (100 * Math.max(0, x.pts)) / max + '%' } }), h('b', x.pts)),
                  ),
                ),
              ),
            ),
          ),
          h(
            'p.melko',
            'Баллы за листочек попадают в рейтинг, когда проходит его дедлайн. До этого видно только, что листочек сдан.',
          ),
        ),
      ),
    );
    M.obnovit = null;
  };

  // ---------------------------------------------------------------- награды и профиль
  const NAGR = [
    ['pervyj', 'flag', 'Первый шаг', 'Сдай первый листочек'],
    ['trojka', 'trojka', 'Три подряд', 'Сдавай по листочку три дня подряд'],
    ['vesy', 'vesy', 'Точные весы', 'Реши все задачи дня 3, где есть взвешивания'],
    ['nozhnicy', 'nozhnicy', 'Закройщик', 'Разрежь все фигуры дня 4'],
    ['iznanka', 'iznanka', 'Изнанка', 'Перейди через склейку: сдай листочек 8'],
    ['sam', 'lampa', 'Своим умом', 'Получи три звезды без единой подсказки'],
    ['chisto', 'gal', 'Чистая работа', 'Реши верно весь листочек'],
    ['vershina', 'vershina', 'Покоритель', 'Реши пять «вершин дня»'],
    ['slovo', 'slovo', 'Объяснитель', 'Получи дополнительные баллы за пять объяснений'],
    ['matboj', 'matboj', 'Боец', 'Возьми по две звезды в обоих матбоях'],
    ['oborot', 'oborot', 'Полный оборот', 'Сдай все 14 листочков'],
  ];
  M.NAGR = NAGR;
  S.nagrady = async () => {
    M.storona(false);
    const tut = M.tut(),
      o = await M.zapros('sostojanie'),
      ja = o.ja,
      u = ja.ur;
    if (!tut()) return;
    M.shapka('nagrady');
    const dolja = u.do_ ? (ja.pts - u.ot) / (u.do_ - u.ot) : 1,
      zn = new Set(ja.zn),
      kl = 24;
    const smena = () => {
      const set = h(
        'div.zverinec',
        D.ZVERI.map((x) =>
          h(
            'button',
            {
              type: 'button',
              'aria-label': M.zverImja[x],
              'aria-pressed': x === ja.zver ? 'true' : 'false',
              onclick: async (e) => {
                try {
                  await M.zapros('profil', { zver: x });
                  e.target.closest('dialog').querySelector('.okno-knopki button').click();
                  S.nagrady();
                } catch (q) {
                  M.beda(q);
                }
              },
            },
            M.zver(x),
          ),
        ),
      );
      M.okno('Кто пойдёт за тебя?', set, [['Закрыть', null, 'tih']]);
    };
    const kod = async () => {
      const i = h('input', {
          type: 'text',
          inputmode: 'numeric',
          maxlength: 4,
          placeholder: '4 цифры',
          'aria-label': 'Новый код',
        }),
        v = await M.okno(
          ja.kod ? 'Поменять код' : 'Поставить код',
          [h('p', 'С кодом под твоим именем никто другой не войдёт. Если забудешь его, код сбросит администратор.'), i],
          [['Сохранить', () => i.value], ...(ja.kod ? [['Убрать код', '', 'tih']] : []), ['Отмена', null, 'tih']],
        );
      if (v === null) return;
      try {
        await M.zapros('profil', { kod: v });
        M.tost(v ? 'Код сохранён.' : 'Код убран.');
        S.nagrady();
      } catch (e) {
        M.beda(e);
      }
    };
    el().replaceChildren(
      h(
        'div.stranica',
        h(
          'div.profil',
          h(
            'button.profil-zver',
            { type: 'button', onclick: smena, 'aria-label': 'Поменять зверя' },
            M.zver(ja.zver),
            h('span.melko', 'поменять'),
          ),
          h(
            'div',
            h('h1', ja.imja),
            h('p.uroven', `Уровень ${u.n}: ${u.t}`),
            h(
              'div.shkala',
              { role: 'img', 'aria-label': `${ja.pts} баллов` },
              Array.from({ length: kl }, (_, i) => h('i', { class: i < Math.round(dolja * kl) ? 'est' : '' })),
            ),
            h(
              'p.melko',
              u.do_
                ? `${ballov(ja.pts)}. До уровня «${u.sled}» осталось ${u.do_ - ja.pts}.`
                : `${ballov(ja.pts)}. Это высший уровень.`,
            ),
          ),
        ),
        h(
          'dl.chisla',
          [
            [ja.sdano, 'сдано листочков из 14'],
            [ja.zv, 'звёзд из 42'],
            [zn.size, `наград из ${NAGR.length}`],
          ].map(([a, b]) => h('div', h('dt', b), h('dd', a))),
        ),
        h('h2', 'Награды'),
        h(
          'ul.nagrady',
          NAGR.map(([id, z, t, k], i) =>
            h(
              'li',
              { class: zn.has(id) ? 'est' : '', style: { '--c': M.cveta[i % 7] } },
              h('span.medal', M.znak(zn.has(id) ? z : 'zamok')),
              h('div', h('b', t), h('p', k)),
            ),
          ),
        ),
        h(
          'div.stroka.profil-knopki',
          M.knop(ja.kod ? 'Поменять код' : 'Поставить код на вход', kod, 'tih mal', 'zamok'),
          M.knop(
            'Выйти',
            async () => {
              try {
                await M.zapros('vyhod');
              } catch (e) {
                /* всё равно выходим */
              }
              M.sid.set(null);
              M.s.ja = null;
              vybran = null;
              M.byla = false;
              location.hash = '#vhod';
            },
            'tih mal',
            'vyhod',
          ),
          h('a.tihaja', { href: '#istochniki' }, 'Откуда задачи'),
        ),
      ),
    );
    M.obnovit = null;
  };

  // ---------------------------------------------------------------- источники
  S.istochniki = async () => {
    M.storona(false);
    const tut = M.tut();
    const L = await Promise.all(DNI.map((x) => M.list(x.n)).concat(kto()));
    L.pop();
    if (!tut()) return;
    M.shapka('istochniki');
    el().replaceChildren(
      h(
        'div.stranica',
        h('h1', 'Откуда задачи'),
        h(
          'div.bumaga.tekst',
          h(
            'p',
            'Это неофициальная тренировка. Её сделали не организаторы турнира. Задачи Турнира Мёбиуса взяты из открытых брошюр и архивов, у каждой указаны источник и автор, если он назван. Сайт турнира: ',
            h('a', { href: 'https://moebiustour.ru/', target: '_blank', rel: 'noopener' }, 'moebiustour.ru'),
            '.',
          ),
          h('p', 'Подводящие задачи без ссылки составлены для этой тренировки или взяты из фольклора.'),
          L.map((l, i) => [
            h('h3', `День ${i + 1}. ${DNI[i].title}`),
            h(
              'ol.ist-spisok',
              l.zad.map((z) => h('li', h('b', z.title), istochnik(z.src))),
            ),
          ]),
          h('h3', 'Знак команды'),
          h(
            'div.pro-znak',
            gerb(),
            h(
              'p',
              'Это бумажная лента, завязанная простым узлом. Если узел расправить и прижать, получается правильный пятиугольник. Попробуй сам с полоской шириной два-три сантиметра. А если нажать на знак, лента завяжется ещё раз.',
            ),
          ),
          h('h3', 'Картинки и шрифты'),
          h(
            'p',
            'Звери: пакет TikZlings (лицензия LPPL). Значки в условиях: Noto Emoji, Google (Apache 2.0). Шрифты Unbounded, Andika, Caveat (SIL Open Font License 1.1).',
          ),
          h('p', h('a', { href: '#admin' }, 'Вход для администратора')),
        ),
      ),
    );
    M.obnovit = null;
  };
})();
