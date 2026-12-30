/* Кабинет администратора: настройки, дни, участники, объяснения, данные. */
(function () {
  'use strict';
  const M = window.M,
    D = window.Dvizhok,
    h = M.h,
    DNI = window.DNI;
  let A = null,
    vkl = 'uchast'; // последнее состояние с сервера и открытая вкладка
  const el = () => M.$('#glavnoe');
  const zapr = async (op, d, tekst) => {
    try {
      const o = await M.zapros(op, d);
      if (o.igroki && o.cfg && op !== 'a.vygruzka') A = o;
      if (tekst) M.tost(tekst);
      return o;
    } catch (e) {
      if (e.kod === 'admin') {
        M.asid.set(null);
        M.stranicy.admin();
      }
      M.tost(e.message, 'ploho');
      return null;
    }
  };
  const dtl = (ts) => {
    const x = new Date(ts - new Date(ts).getTimezoneOffset() * 60000);
    return x.toISOString().slice(0, 16);
  };
  const izDtl = (s) => (s ? new Date(s).getTime() : null);
  const SOST = { zakryt: 'закрыт', otkryt: 'решает', sdan: 'сдан, ждёт разбора', razbor: 'разбор открыт' };

  M.stranicy.admin = async () => {
    M.storona(false);
    M.obnovit = null;
    const tut = M.tut();
    M.s.cfg = M.s.cfg || (await M.zapros('privet', { sid: null })).cfg;
    if (!tut()) return;
    M.shapka('admin');
    if (!M.asid.get()) {
      vhod();
      return;
    }
    if ((await zapr('a.sostojanie')) && tut()) ris();
  };
  async function vhod() {
    const e = await M.zapros('a.est'),
      novyj = e.lokalno && !e.est,
      p = h('input#parol', { type: 'password', autocomplete: 'off', placeholder: 'Пароль' });
    el().replaceChildren(
      h(
        'div.stranica',
        h('h1', 'Кабинет администратора'),
        h(
          'form.bumaga',
          {
            onsubmit: async (q) => {
              q.preventDefault();
              const o = await zapr('a.vhod', { parol: p.value });
              if (o) {
                M.asid.set(o.asid);
                M.stranicy.admin();
              }
            },
          },
          novyj
            ? h(
                'p',
                M.lokalno
                  ? 'Пароля ещё нет. Придумайте его сейчас: он будет храниться только в этом браузере.'
                  : 'Пароля ещё нет. Придумайте его сейчас: он понадобится на всех устройствах.',
              )
            : h(
                'p',
                e.lokalno
                  ? 'Введите пароль, который придумали при первом входе.'
                  : 'Введите пароль, который вы вписали в начало файла Code.gs или server.mjs.',
              ),
          h(
            'div.stroka',
            h('label.skryt', { for: 'parol' }, 'Пароль'),
            p,
            h('button.knop', { type: 'submit' }, h('span', novyj ? 'Создать пароль и войти' : 'Войти')),
          ),
        ),
      ),
    );
    p.focus();
  }
  const VK = [
    ['uchast', 'Участники'],
    ['dni', 'Дни и дедлайны'],
    ['objasn', 'Объяснения'],
    ['nastr', 'Настройки'],
    ['dannye', 'Данные'],
  ];
  function ris() {
    const t = h('div');
    el().replaceChildren(
      h(
        'div.adm',
        h(
          'div.adm-verh',
          h('h1', 'Кабинет администратора'),
          h(
            'div.stroka',
            h('a.tihaja', { href: M.s.ja ? '#karta' : '#vhod' }, M.znak('karta'), 'К игре'),
            M.knop(
              'Выйти',
              async () => {
                await zapr('a.vyhod');
                M.asid.set(null);
                M.stranicy.admin();
              },
              'tih mal',
              'vyhod',
            ),
          ),
        ),
        M.lokalno
          ? h(
              'p.vnimanie',
              'Сайт работает без общей базы: видны только те, кто играл в этом браузере. Чтобы собрать всех участников, подключите общую базу по инструкции.',
            )
          : '',
        h(
          'div.bumaga',
          h(
            'div.vkladki',
            { role: 'tablist' },
            VK.map(([k, n]) =>
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': k === vkl ? 'true' : 'false',
                  onclick: () => {
                    vkl = k;
                    ris();
                  },
                },
                n,
              ),
            ),
          ),
        ),
        t,
      ),
    );
    V[vkl](t);
  }
  const V = {};

  // ---------------------------------------------------------------- участники
  V.uchast = (t) => {
    const nov = h('input', {
      type: 'text',
      maxlength: 24,
      placeholder: 'Имя нового участника',
      'aria-label': 'Имя нового участника',
    });
    const kl = (u, x) =>
      h(
        'button.adm-kl',
        {
          type: 'button',
          class: x.st,
          title: `${u.imja}, день ${x.d}: ${SOST[x.st]}`,
          'aria-label': `${u.imja}, день ${x.d}: ${SOST[x.st]}`,
          onclick: () => rabota(u.id, x.d),
        },
        x.st === 'razbor' && (x.otv || x.sdan)
          ? x.res.pts
          : x.st === 'sdan'
            ? [M.znak('chasy'), x.pred ? x.pred.pts : '']
            : x.st === 'otkryt'
              ? `${x.otv}/${x.vsego}`
              : x.st === 'razbor'
                ? '—'
                : '',
        x.txt > x.ocen ? M.znak('karand') : '',
      );
    t.append(
      h(
        'div.bumaga',
        h(
          'form.stroka',
          {
            onsubmit: async (e) => {
              e.preventDefault();
              if (await zapr('a.igrok', { pravka: { imja: nov.value } }, 'Участник добавлен.')) ris();
            },
          },
          nov,
          h('button.knop.mal', { type: 'submit' }, M.znak('plus'), h('span', 'Добавить участника')),
        ),
        A.igroki.length
          ? h(
              'div.adm-prokrutka',
              h(
                'table.adm-tabl',
                h(
                  'thead',
                  h(
                    'tr',
                    h('th', 'Участник'),
                    h('th', 'Баллы'),
                    DNI.map((x) => h('th', { title: x.title }, 'Д ' + x.n)),
                    h('th', ''),
                  ),
                ),
                h(
                  'tbody',
                  A.igroki.map((u) =>
                    h(
                      'tr',
                      h(
                        'td',
                        h(
                          'div.kto',
                          M.zver(u.zver),
                          h('span.kto-imja', h('b', u.imja), h('small', `сдано ${u.sdano}, звёзд ${u.zv}`)),
                        ),
                      ),
                      h('td', h('b', u.pts)),
                      u.dni.map((x) => h('td', kl(u, x))),
                      h(
                        'td',
                        h(
                          'button.znak-knopka',
                          { type: 'button', 'aria-label': 'Изменить: ' + u.imja, onclick: () => igrok(u) },
                          M.znak('shest'),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : h('p', 'Участников пока нет. Они появятся, когда войдут по имени, или добавьте их сами.'),
        h(
          'p.legenda',
          h(
            'span',
            h('i', { style: { background: '#fff', 'box-shadow': 'inset 0 0 0 2px #8FA0BF' } }),
            'решает: ответов из скольких',
          ),
          h('span', h('i', { style: { background: '#FFE08A' } }), 'сдан, ждёт дедлайна: сколько баллов выйдет'),
          h('span', h('i', { style: { background: '#BFE3C0' } }), 'разбор открыт, баллы'),
          h('span', M.znak('karand', 'mal-znak'), ' есть новое объяснение'),
        ),
        h('p.melko', 'Нажмите на клетку, чтобы посмотреть ответы, подвинуть дедлайн или оценить объяснения.'),
      ),
    );
  };
  async function igrok(u) {
    const im = h('input', { type: 'text', value: u.imja, maxlength: 24, 'aria-label': 'Имя' }),
      dop = h('input.uzkoe', { type: 'number', value: u.dop, 'aria-label': 'Дополнительные баллы' }),
      kod = h('input.uzkoe', {
        type: 'text',
        maxlength: 4,
        inputmode: 'numeric',
        placeholder: u.kod ? 'есть' : 'нет',
        'aria-label': 'Новый код',
      });
    const v = await M.okno(
      u.imja,
      h('div.adm.polja', h('label', 'Имя ', im), h('label', 'Дополнительные баллы ', dop), h('label', 'Новый код ', kod)),
      [
        ['Сохранить', 'ok'],
        ...(u.kod ? [['Сбросить код', 'kod', 'tih']] : []),
        ['Удалить', 'del', 'tih'],
        ['Отмена', null, 'tih'],
      ],
    );
    if (v === 'ok') {
      const p = { imja: im.value, dop: dop.value };
      if (kod.value) {
        if (!/^\d{4}$/.test(kod.value)) {
          M.tost('Код — это четыре цифры.', 'ploho');
          return;
        }
        p.kod = kod.value;
      }
      if (await zapr('a.igrok', { id: u.id, pravka: p }, 'Сохранено.')) ris();
    }
    if (v === 'kod' && (await zapr('a.igrok', { id: u.id, pravka: { kod: null } }, 'Код сброшен.'))) ris();
    if (
      v === 'del' &&
      (await M.okno(
        `Удалить участника ${u.imja}?`,
        h('p', 'Пропадут все его ответы и баллы. Вернуть их можно будет только из файла выгрузки.'),
        [
          ['Удалить', true],
          ['Отмена', false, 'tih'],
        ],
      )) &&
      (await zapr('a.udalit', { id: u.id }, 'Участник удалён.'))
    )
      ris();
  }

  // работа участника за один день
  async function rabota(id, d) {
    const o = await zapr('a.raboty', { id, d });
    if (!o) return;
    let L, U;
    try {
      [L, U] = await Promise.all([M.list(d), M.urok(d, o.kl)]);
    } catch (e) {
      M.beda(e);
      return;
    }
    const srok = h('input', { type: 'datetime-local', value: o.dl ? dtl(o.dl) : '', 'aria-label': 'Дедлайн' }),
      pr = async (pravka, tx) => {
        if (await zapr('a.igrokden', { id, d, pravka }, tx)) rabota(id, d);
      };
    const oc = (z) => ocenka({ id, d, z: z.n, bon: o.bon[z.n], kom: o.kom[z.n] || '' });
    el().replaceChildren(
      h(
        'div.adm',
        h('div.adm-verh', M.knop('К списку', ris, 'tih mal', 'vlevo'), h('h1', `${o.imja}, день ${d}`)),
        h(
          'div.bumaga',
          h(
            'p',
            h('b', `Сейчас: ${SOST[o.st]}. `),
            o.sdan ? `Сдан ${M.data(o.sdan)}. ` : '',
            o.dl ? `Дедлайн ${M.data(o.dl)}.` : 'Дедлайн появится после сдачи.',
          ),
          h(
            'div.stroka',
            h('label', 'Дедлайн ', srok),
            M.knop(
              'Поставить',
              () => {
                const x = izDtl(srok.value);
                if (!x) {
                  M.tost('Выберите дату и время.', 'ploho');
                  return;
                }
                pr({ dl: x }, 'Дедлайн изменён.');
              },
              'mal',
            ),
            [6, 24].map((c) =>
              M.knop(
                `+ ${c} ч`,
                () => pr({ dl: Math.max(M.sejchas(), o.dl || 0) + c * 3600000 }, 'Дедлайн подвинут.'),
                'tih mal',
              ),
            ),
            M.knop('Вернуть по общему правилу', () => pr({ dl: null }, 'Личный дедлайн убран.'), 'tih mal'),
          ),
          h(
            'div.stroka',
            { style: { 'margin-top': '10px' } },
            o.st === 'zakryt' && M.knop('Открыть листочек', () => pr({ otkr: true }, 'Листочек открыт.'), 'tih mal'),
            o.st !== 'razbor' && M.knop('Открыть разбор сейчас', () => pr({ urok: true }, 'Разбор открыт.'), 'tih mal', 'kniga'),
            (o.st === 'sdan' || o.st === 'razbor') &&
              M.knop(
                'Вернуть на доработку',
                () => pr({ vernut: true }, 'Листочек снова открыт для ответов.'),
                'tih mal',
                'nazad',
              ),
            M.knop(
              'Стереть ответы',
              async () => {
                if (
                  await M.okno('Стереть ответы за этот день?', h('p', 'Участник начнёт листочек с чистого листа.'), [
                    ['Стереть', true],
                    ['Отмена', false, 'tih'],
                  ])
                )
                  pr({ sbros: true }, 'Ответы стёрты.');
              },
              'tih mal',
              'musor',
            ),
          ),
        ),
        h(
          'div.bumaga',
          { style: { '--c': M.cvet(d) } },
          h('h2', `${o.res.pts} из ${M.ballov(o.res.max)}`),
          L.zad.map((z) =>
            M.itogZadachi(z, o.ans[z.n], U.ans[z.n], Object.assign({}, o.res.z[z.n], { kom: '' }), o.txt[z.n], oc(z), true),
          ),
        ),
      ),
    );
  }
  function ocenka(x, posle) {
    const max = A.cfg.ball.bonus,
      b = h('input.uzkoe', {
        type: 'number',
        min: 0,
        max,
        value: x.bon === undefined ? '' : x.bon,
        'aria-label': 'Дополнительные баллы',
      }),
      k = h('textarea', { rows: 1, maxlength: 500, placeholder: 'Комментарий красной ручкой', 'aria-label': 'Комментарий' });
    k.value = x.kom || '';
    return h(
      'div.stroka.ocenka',
      h('label', `Баллы за объяснение, до ${max} `, b),
      k,
      M.knop(
        'Сохранить',
        async () => {
          if ((await zapr('a.ocenka', { id: x.id, d: x.d, z: x.z, bon: b.value, kom: k.value }, 'Оценка сохранена.')) && posle)
            posle();
        },
        'mal',
      ),
    );
  }

  // ---------------------------------------------------------------- объяснения
  V.objasn = async (t) => {
    t.append(h('div.bumaga', h('p', 'Загружаю…')));
    const o = await zapr('a.objasnenija');
    if (!o) return;
    const L = o.spisok,
      zhdut = L.filter((x) => x.bon === undefined && !x.kom).length;
    t.replaceChildren(
      h(
        'div.bumaga',
        h('h2', L.length ? `Ждут оценки: ${zhdut}` : 'Объяснений пока нет'),
        h(
          'p',
          L.length
            ? 'Сначала новые. Баллы и комментарий участник увидит на странице разбора.'
            : 'Здесь появится то, что участники пишут в поле «Как ты рассуждал?».',
        ),
        L.slice(0, 200).map((x) =>
          h(
            'div.objasn',
            { class: x.bon !== undefined || x.kom ? 'ocenen' : '' },
            h(
              'div.kto',
              M.zver(x.zver),
              h('span.kto-imja', h('b', x.imja), h('small', `День ${x.d}, задача ${x.z}: ${DNI[x.d - 1].nazv[x.z - 1]}`)),
              h(
                'button.znak-knopka',
                { type: 'button', 'aria-label': 'Открыть работу', onclick: () => rabota(x.id, x.d) },
                M.znak('kniga'),
              ),
            ),
            h('p.ruchkoj', x.txt),
            ocenka(x),
          ),
        ),
      ),
    );
  };

  // ---------------------------------------------------------------- дни
  V.dni = (t) => {
    const c = A.cfg;
    t.append(
      h(
        'div.bumaga',
        h(
          'p',
          'Здесь то, что действует на всех сразу. Пустой дедлайн означает общее правило из вкладки «Настройки». Личный дедлайн участника меняется во вкладке «Участники».',
        ),
        h(
          'div.adm-prokrutka',
          h(
            'table.adm-tabl',
            h(
              'thead',
              h(
                'tr',
                ['День', 'Листочек', 'Кто может решать', 'Общий дедлайн', 'Разбор'].map((x) => h('th', x)),
              ),
            ),
            h(
              'tbody',
              DNI.map((i) => {
                const x = c.dni[i.n] || {},
                  pr = async (p, tx) => {
                    if (await zapr('a.den', { d: i.n, pravka: p }, tx)) ris();
                  },
                  sr = h('input', {
                    type: 'datetime-local',
                    value: x.dl ? dtl(x.dl) : '',
                    'aria-label': `Дедлайн дня ${i.n}`,
                    onchange: () =>
                      pr({ dl: izDtl(sr.value) }, sr.value ? 'Дедлайн поставлен для всех.' : 'Дедлайн по общему правилу.'),
                  });
                return h(
                  'tr',
                  h('td', h('b', i.n)),
                  h('td', i.title),
                  h(
                    'td',
                    h(
                      'select',
                      {
                        'aria-label': `Доступ ко дню ${i.n}`,
                        onchange: (e) => pr({ otkr: e.target.value || null }, 'Доступ изменён.'),
                      },
                      [
                        ['', 'по правилу'],
                        ['da', 'открыт всем'],
                        ['net', 'закрыт всем'],
                      ].map(([v, n]) => h('option', { value: v, selected: (x.otkr || '') === v }, n)),
                    ),
                  ),
                  h(
                    'td',
                    h(
                      'div.stroka',
                      sr,
                      x.dl &&
                        h(
                          'button.znak-knopka',
                          {
                            type: 'button',
                            'aria-label': 'Убрать дедлайн',
                            onclick: () => pr({ dl: null }, 'Дедлайн по общему правилу.'),
                          },
                          M.znak('krest'),
                        ),
                    ),
                  ),
                  h(
                    'td',
                    h(
                      'label.galka',
                      h('input', {
                        type: 'checkbox',
                        checked: !!x.urok,
                        onchange: async (e) => {
                          if (
                            e.target.checked &&
                            !(await M.okno(
                              `Открыть разбор дня ${i.n} всем?`,
                              h('p', 'Ответы закроются у всех участников, даже у тех, кто ещё решает.'),
                              [
                                ['Открыть', true],
                                ['Отмена', false, 'tih'],
                              ],
                            ))
                          ) {
                            ris();
                            return;
                          }
                          pr({ urok: e.target.checked }, e.target.checked ? 'Разбор открыт всем.' : 'Разбор снова по правилу.');
                        },
                      }),
                      h('span', 'открыт всем'),
                    ),
                  ),
                );
              }),
            ),
          ),
        ),
      ),
    );
  };

  // ---------------------------------------------------------------- настройки
  V.nastr = (t) => {
    const c = JSON.parse(JSON.stringify(A.cfg)),
      radio = (gr, v, tek, imja, opis, on, ext) =>
        h(
          'label.radio',
          h('input', { type: 'radio', name: gr, checked: v === tek, onchange: () => on(v) }),
          h('span', imja, h('small', opis), ext || ''),
        ),
      chislo = (o, k, min, max, l) =>
        h('input.uzkoe', {
          type: 'number',
          min,
          max,
          value: o[k],
          'aria-label': l,
          oninput: (e) => {
            o[k] = Number(e.target.value);
          },
        });
    const gal = (o, k, tx) =>
        h(
          'label.galka',
          h('input', {
            type: 'checkbox',
            checked: o[k],
            onchange: (e) => {
              o[k] = e.target.checked;
            },
          }),
          h('span', tx),
        ),
      start = h('input', {
        type: 'date',
        value: c.otkr.start,
        'aria-label': 'Первый день тренировки',
        oninput: (e) => {
          c.otkr.start = e.target.value;
        },
      }),
      poj = -new Date().getTimezoneOffset();
    t.append(
      h(
        'form.bumaga',
        {
          onsubmit: async (e) => {
            e.preventDefault();
            if ((c.otkr.rezhim === 'kalendar' || c.dl.rezhim === 'kalendar') && !c.otkr.start) {
              M.tost('Для календаря выберите первый день тренировки.', 'ploho');
              start.focus();
              return;
            }
            delete c.dni;
            if (await zapr('a.nastrojki', { cfg: c }, 'Настройки сохранены.')) {
              M.s.cfg = A.cfg;
              ris();
            }
          },
        },
        h(
          'fieldset',
          h('legend', 'Когда наступает дедлайн'),
          radio(
            'dl',
            'posle',
            c.dl.rezhim,
            h('span', 'Через ', chislo(c.dl, 'chasov', 0, 720, 'Часов после сдачи'), ' ч после сдачи'),
            'У каждого свой срок: сдал листочек, и пошло время. До дедлайна ответы можно поправить.',
            (v) => {
              c.dl.rezhim = v;
            },
          ),
          radio(
            'dl',
            'kalendar',
            c.dl.rezhim,
            h(
              'span',
              'По календарю: через ',
              chislo(c.dl, 'dnej', 0, 30, 'Дней'),
              ' дн. в ',
              h('input', {
                type: 'time',
                value: c.dl.vremja,
                'aria-label': 'Время дедлайна',
                oninput: (e) => {
                  c.dl.vremja = e.target.value;
                },
              }),
            ),
            'Общий срок для всех. Первый день тренировки задаётся ниже. Кто не успел, того работа закроется с тем, что есть.',
            (v) => {
              c.dl.rezhim = v;
            },
          ),
        ),
        h(
          'fieldset',
          h('legend', 'Когда открывается следующий листочек'),
          radio('ot', 'podrjad', c.otkr.rezhim, 'Сразу после сдачи предыдущего', 'Можно идти в своём темпе.', (v) => {
            c.otkr.rezhim = v;
          }),
          radio(
            'ot',
            'nadrugojden',
            c.otkr.rezhim,
            'На другой день после сдачи предыдущего',
            'Не больше одного нового листочка в день.',
            (v) => {
              c.otkr.rezhim = v;
            },
          ),
          radio(
            'ot',
            'kalendar',
            c.otkr.rezhim,
            'По календарю, каждый день новый',
            'У всех одновременно, начиная с первого дня тренировки.',
            (v) => {
              c.otkr.rezhim = v;
            },
          ),
          radio('ot', 'vse', c.otkr.rezhim, 'Все открыты сразу', '', (v) => {
            c.otkr.rezhim = v;
          }),
          h('label', 'Первый день тренировки (для календаря) ', start),
        ),
        h(
          'fieldset',
          h('legend', 'Баллы'),
          h(
            'div.polja',
            ['Лёгкая задача', 'Средняя', 'Трудная'].map((n, i) => h('label', n + ' ', chislo(c.ball.zv, i, 0, 1000, n))),
            h('label', 'Подсказка снимает, % ', chislo(c.ball, 'podsk', 0, 100, 'Процент за подсказку')),
            h('label', 'За объяснение, до ', chislo(c.ball, 'bonus', 0, 1000, 'Баллы за объяснение')),
          ),
        ),
        h(
          'fieldset',
          h('legend', 'Вход и рейтинг'),
          h('div', gal(c.vhod, 'novye', 'Новые участники могут записываться сами')),
          h('div', gal(c.vhod, 'spisok', 'Показывать на входе список участников')),
          h('div', gal(c.vhod, 'kod', 'Просить новых участников придумать код из четырёх цифр')),
          h('div', gal(c.rejting, 'vsem', 'Рейтинг виден всем участникам')),
        ),
        h(
          'fieldset',
          h('legend', 'Тексты'),
          h(
            'div.polja',
            h(
              'label',
              'Название сайта ',
              h('input', {
                type: 'text',
                maxlength: 60,
                value: c.nazv,
                oninput: (e) => {
                  c.nazv = e.target.value;
                },
              }),
            ),
            h(
              'label',
              { style: { flex: '1 1 340px' } },
              'Объявление на карте ',
              h('input', {
                type: 'text',
                maxlength: 400,
                value: c.objav,
                style: { flex: '1 1 260px' },
                placeholder: 'Например: в субботу разбираем вместе',
                oninput: (e) => {
                  c.objav = e.target.value;
                },
              }),
            ),
          ),
        ),
        h(
          'fieldset',
          h('legend', 'Часовой пояс для календаря'),
          h(
            'label',
            'Разница с Гринвичем, часов ',
            h('input.uzkoe', {
              type: 'number',
              min: -12,
              max: 14,
              step: 0.5,
              value: c.tz / 60,
              oninput: (e) => {
                c.tz = Math.round(Number(e.target.value) * 60);
              },
            }),
          ),
          c.tz !== poj ? h('p.melko', `На этом устройстве сейчас ${poj >= 0 ? '+' : ''}${poj / 60}.`) : '',
        ),
        h('button.knop', { type: 'submit' }, h('span', 'Сохранить настройки')),
      ),
    );
  };

  // ---------------------------------------------------------------- данные
  V.dannye = (t) => {
    const fajl = h('input', {
      type: 'file',
      accept: '.json,application/json',
      'aria-label': 'Файл выгрузки',
      onchange: async () => {
        const f = fajl.files[0];
        if (!f) return;
        let x;
        try {
          x = JSON.parse(await f.text());
        } catch (e) {
          M.tost('Это не файл выгрузки.', 'ploho');
          return;
        }
        if (
          (await M.okno(
            'Загрузить данные из файла?',
            h('p', `В файле участников: ${(x.igroki || []).length}. Участники с теми же именами заменятся, настройки тоже.`),
            [
              ['Загрузить', true],
              ['Отмена', false, 'tih'],
            ],
          )) &&
          (await zapr('a.zagruzka', { dannye: x }, 'Данные загружены.'))
        )
          ris();
        fajl.value = '';
      },
    });
    const csv = async () => {
      if (!(await zapr('a.sostojanie'))) return;
      const q = (s) => '"' + String(s).replace(/"/g, '""') + '"',
        R = [['Участник', 'Баллы', 'Звёзды', 'Сдано'].concat(DNI.map((x) => 'День ' + x.n))].concat(
          A.igroki.map((u) =>
            [u.imja, u.pts, u.zv, u.sdano].concat(
              u.dni.map((x) => (x.st === 'razbor' && (x.otv || x.sdan) ? x.res.pts : x.sdan ? 'ждёт' : '')),
            ),
          ),
        );
      M.skachat(
        new Blob(['\ufeff' + R.map((r) => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }),
        'Рейтинг.csv',
      ).catch(M.beda);
    };
    t.append(
      h(
        'div.bumaga',
        h('h2', 'Сохранить'),
        h(
          'p',
          'Полный файл пригодится, чтобы перенести игру: между версией в Claude и сайтом в интернете, в другой браузер или в другую базу. Таблица баллов открывается в Excel.',
        ),
        h(
          'div.stroka',
          M.knop(
            'Скачать все данные',
            async () => {
              const o = await zapr('a.vygruzka');
              if (o)
                M.skachat(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }), 'pentagon-dannye.json').catch(
                  M.beda,
                );
            },
            'mal',
          ),
          M.knop('Скачать таблицу баллов', csv, 'tih mal'),
        ),
        h('h2', { style: { 'margin-top': '24px' } }, 'Загрузить'),
        h('p', 'Выберите файл, который скачали здесь раньше.'),
        fajl,
      ),
    );
  };
})();
