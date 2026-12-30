/* Формы ответа: выбор, числа, карточки, весы, раскраски, игра с белкой и другие.
   M.pole(p, v, izm, {ro}) -> элемент. p — описание, v — ответ ребёнка, izm(новый ответ) — сообщить об изменении. */
(function () {
  'use strict';
  const M = window.M,
    D = window.Dvizhok,
    h = M.h,
    svg = M.svg;
  const P = {};
  M.pole = (p, v, izm, o) => {
    o = o || {};
    const e = P[p.t](p, v === undefined ? null : v, o.ro ? () => {} : izm, o);
    const w = h('div.pole-blok', { class: (p.proba ? 'proba ' : '') + (o.ro ? 'ro' : '') });
    if (p.q && !(o.ro && !['choice', 'why', 'multi', 'set', 'nums', 'date', 'point'].includes(p.t)))
      w.append(h('p.vopros', { html: p.q }));
    if (p.proba && !o.ro) w.append(h('p.melko.proba-pometka', 'Это тренировка, баллов за неё нет.'));
    w.append(e);
    return w;
  };
  // перерисовываемое поле: draw(v, upd) возвращает детей; фокус держится по data-k
  function zhivoe(cl, v, izm, draw) {
    const e = h('div.pole.' + cl),
      st = { v };
    const ris = () => {
      const a = document.activeElement,
        k = e.contains(a) && a.dataset.k;
      e.replaceChildren(...[draw(st.v, upd)].flat(9).filter(Boolean));
      if (k) {
        const n = e.querySelector(`[data-k="${k}"]`);
        if (n) n.focus({ preventScroll: true });
      }
    };
    const upd = (nv, bezSohr) => {
      st.v = nv;
      if (!bezSohr) izm(nv);
      ris();
    };
    ris();
    return e;
  }
  const otklik = (r) =>
    h(
      'p.otklik',
      { class: r && r.t ? (r.ok ? 'ok' : 'net') : '', role: 'status' },
      r && r.t ? [M.znak(r.ok ? 'gal' : 'krest'), h('span', r.t)] : '',
    );
  const chisla = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const obvod = () => {
    const s = svg('svg', { viewBox: '0 0 100 40', preserveAspectRatio: 'none', class: 'obvod', 'aria-hidden': 'true' });
    s.append(
      svg('path', {
        d: 'M10 29C-4 13 30 3 57 3c30 0 43 9 41 19-2 11-31 16-55 15C16 36-1 30 2 18 5 9 25 2 48 2',
        pathLength: 1,
        'vector-effect': 'non-scaling-stroke',
      }),
    );
    return s;
  };
  const knopka = (t, on, cl, zn, at) => {
    const b = M.knop(t, on, 'mal ' + (cl || ''), zn);
    for (const k in at || {}) if (at[k] !== false && at[k] !== null) b.setAttribute(k, at[k] === true ? '' : at[k]);
    return b;
  };

  // ---------------------------------------------------------------- выбор
  function vybor(opts, v, on, ro, label, k0) {
    return h(
      'div.vybor',
      { role: 'radiogroup', 'aria-label': label || 'Варианты' },
      opts.map((t, i) =>
        h(
          'button.variant-slovo',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': v === i ? 'true' : 'false',
            disabled: ro,
            'data-k': (k0 || '') + i,
            onclick: () => {
              M.zvuk('tuk');
              on(v === i ? null : i);
            },
          },
          obvod(),
          h('span', { html: t }),
        ),
      ),
    );
  }
  P.choice = (p, v, izm, o) => zhivoe('p-choice', v, izm, (v, upd) => vybor(p.opts, v, upd, o.ro));
  P.rows = (p, v, izm, o) =>
    zhivoe('p-rows', v || p.rows.map(() => null), izm, (v, upd) =>
      p.rows.map((r, j) =>
        h(
          'div.rjadok',
          h('span.rjadok-imja', { html: r }),
          vybor(
            p.opts,
            v[j],
            (x) => {
              const n = v.slice();
              n[j] = x;
              upd(n);
            },
            o.ro,
            r.replace(/<[^>]+>/g, ''),
            j + '-',
          ),
        ),
      ),
    );
  const variant = (t, on, check, vid, ro, k) =>
    h(
      'button.variant',
      { type: 'button', role: vid, 'aria-checked': check ? 'true' : 'false', disabled: ro, 'data-k': k, onclick: on },
      h('span.kvadratik', {
        html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4 13c2 2 4 4 5.500 6.500C12 13 16 7 21 3.500"/></svg>',
      }),
      h('span', { html: t }),
    );
  P.why = (p, v, izm, o) =>
    zhivoe('p-why', v, izm, (v, upd) =>
      h(
        'div',
        { role: 'radiogroup', 'aria-label': p.q || 'Почему?' },
        p.opts.map((t, i) =>
          variant(
            t,
            () => {
              M.zvuk('tuk');
              upd(v === i ? null : i);
            },
            v === i,
            'radio',
            o.ro,
            i,
          ),
        ),
      ),
    );
  P.multi = (p, v, izm, o) =>
    zhivoe('p-multi', v || [], izm, (v, upd) =>
      h(
        'div',
        { role: 'group', 'aria-label': p.q || 'Отметь верное', class: p.opts.every((x) => x.length < 3) ? 'v-rjad' : '' },
        p.opts.map((t, i) =>
          variant(
            t,
            () => {
              M.zvuk('tuk');
              upd(v.includes(i) ? v.filter((x) => x !== i) : v.concat(i).sort((a, b) => a - b));
            },
            v.includes(i),
            'checkbox',
            o.ro,
            i,
          ),
        ),
      ),
    );

  // ---------------------------------------------------------------- числа
  const chislo = (v, on, at, ro) => {
    const i = h(
      'input.chislo',
      Object.assign(
        {
          type: 'text',
          inputmode: 'numeric',
          autocomplete: 'off',
          value: v === null || v === undefined ? '' : v,
          readonly: ro,
          maxlength: 14,
        },
        at,
      ),
    );
    if (!ro)
      i.addEventListener('input', () => {
        const t = i.value.replace(/[^\d\s.,-]/g, '');
        if (t !== i.value) i.value = t;
        on(t.trim());
      });
    return i;
  };
  P.num = (p, v, izm, o) =>
    h(
      'div.pole.p-num',
      h(
        'label',
        h('span.metka', { html: p.label }),
        chislo(v, (x) => izm(x === '' ? null : x), { class: p.dl ? 'dlin' : '' }, o.ro),
        p.unit && h('span.edin', p.unit),
      ),
    );
  P.nums = (p, v, izm, o) => {
    const s = (v || []).slice();
    return h(
      'div.pole.p-nums',
      p.labels.map((t, i) =>
        h(
          'label',
          h('span.metka', { html: t }),
          chislo(
            s[i],
            (x) => {
              s[i] = x;
              izm(chisla(p.labels.length, (j) => s[j] || ''));
            },
            { class: p.d ? 'odna' : '', maxlength: p.d || 14 },
            o.ro,
          ),
          p.unit && h('span.edin', p.unit),
        ),
      ),
    );
  };
  P.gaps = (p, v, izm, o) => {
    const s = (v || []).slice(),
      n = (p.text.match(/\{\d\}/g) || []).length;
    return h(
      'div.pole.p-gaps',
      h(
        'p',
        p.text.split(/(\{\d\})/).map((t) => {
          const m = /^\{(\d)\}$/.exec(t);
          return m
            ? chislo(
                s[+m[1]],
                (x) => {
                  s[+m[1]] = x;
                  izm(chisla(n, (j) => s[j] || ''));
                },
                { 'aria-label': 'Пропуск ' + (+m[1] + 1), class: 'vtekste' },
                o.ro,
              )
            : h('span', { html: t });
        }),
      ),
    );
  };
  P.set = (p, v, izm, o) => {
    let txt = '';
    return zhivoe('p-set', v || [], izm, (v, upd) => {
      const dob = () => {
        const x = D.chisloIz(txt);
        if (x !== x) return;
        const s = String(x);
        txt = '';
        upd(v.includes(s) ? v : v.concat(s).sort((a, b) => a - b));
      };
      return [
        h(
          'div.fishki',
          v.length
            ? v.map((x) =>
                h(
                  'span.fishka',
                  h('b', x),
                  !o.ro &&
                    h(
                      'button',
                      { type: 'button', 'aria-label': 'Убрать ' + x, onclick: () => upd(v.filter((y) => y !== x)) },
                      M.znak('krest'),
                    ),
                ),
              )
            : h('span.melko', 'Пока ни одного варианта'),
        ),
        !o.ro &&
          h(
            'div.stroka',
            (() => {
              const i = chislo(
                txt,
                (x) => {
                  txt = x;
                },
                { 'aria-label': 'Новый вариант', 'data-k': 'nov' },
              );
              i.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  dob();
                }
              });
              return i;
            })(),
            knopka('Добавить вариант', dob, 'tih', 'plus'),
          ),
      ];
    });
  };
  P.date = (p, v, izm, o) => {
    const s = (v || ['', '']).slice();
    const ses = h(
      'select.mesjac',
      {
        'aria-label': 'Месяц',
        disabled: o.ro,
        onchange: (e) => {
          s[1] = +e.target.value || '';
          izm(s.slice());
        },
      },
      h('option', { value: '' }, 'месяц'),
      M.MES.map((m, i) => h('option', { value: i + 1, selected: +s[1] === i + 1 }, m)),
    );
    return h(
      'div.pole.p-num',
      h(
        'label',
        chislo(
          s[0],
          (x) => {
            s[0] = x;
            izm(s.slice());
          },
          { 'aria-label': 'Число', class: 'odna' },
          o.ro,
        ),
      ),
      ses,
    );
  };
  P.point = (p, v, izm, o) => {
    const vid = h('output.flag-znach'),
      fl = h('span.flag', M.znak('flag')),
      lin = h(
        'div.linejka',
        chisla(p.max / 4 + 1, (i) => h('span', { style: { left: ((i * 4) / p.max) * 100 + '%' } }, i * 4)),
      );
    const pok = (x) => {
      fl.style.left = ((x === null ? 0 : x) / p.max) * 100 + '%';
      fl.classList.toggle('net', x === null);
      vid.textContent = x === null ? 'Флажок ещё не поставлен' : `${x} ${p.unit} от левого края`;
    };
    const r = h('input', {
      type: 'range',
      min: 0,
      max: p.max,
      step: 1,
      value: v === null ? 0 : v,
      disabled: o.ro,
      'aria-label': 'Место встречи, метров от левого края',
      oninput: () => {
        pok(+r.value);
        izm(+r.value);
      },
      onpointerdown: () => {
        if (v === null) {
          pok(+r.value);
        }
      },
    });
    pok(v);
    return h('div.pole.p-point', h('div.doroga', fl, r), lin, vid);
  };

  // ---------------------------------------------------------------- перетаскивание карточек и монет
  function tashchi(el, { tap, bros }) {
    el.addEventListener('click', (e) => {
      if (e.detail === 0) tap();
    });
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      const x0 = e.clientX,
        y0 = e.clientY;
      let g = null;
      const r = el.getBoundingClientRect();
      el.focus({ preventScroll: true });
      const dv = (q) => {
        if (!g && Math.hypot(q.clientX - x0, q.clientY - y0) > 7) {
          g = el.cloneNode(true);
          g.classList.add('v-ruke');
          g.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:60;pointer-events:none`;
          document.body.append(g);
          el.classList.add('podnjato');
        }
        if (g) g.style.transform = `translate(${q.clientX - x0}px,${q.clientY - y0}px) rotate(3deg)`;
      };
      const kon = (q) => {
        removeEventListener('pointermove', dv);
        removeEventListener('pointerup', kon);
        removeEventListener('pointercancel', kon);
        el.classList.remove('podnjato');
        if (g) {
          g.remove();
          const t = q.type === 'pointerup' && document.elementFromPoint(q.clientX, q.clientY);
          bros(t ? t.closest('[data-kuda]') : null);
        } else if (q.type === 'pointerup') tap();
      };
      addEventListener('pointermove', dv);
      addEventListener('pointerup', kon);
      addEventListener('pointercancel', kon);
    });
  }
  P.order = (p, v, izm, o) =>
    zhivoe('p-order', v || p.cards.map(() => null), izm, (v, upd) => {
      const n = p.cards.length,
        nech = p.check === 'odd3',
        post = (c, kuda) => {
          const w = v.slice(),
            i = w.indexOf(c);
          if (kuda === null) {
            if (i >= 0) w[i] = null;
          } else {
            const b = w[kuda];
            if (i >= 0) w[i] = b;
            w[kuda] = c;
          }
          M.zvuk('hod');
          upd(w);
        };
      const kar = (c, vRjadu) => {
        const e = h(
          'button.kartochka',
          {
            type: 'button',
            'data-k': 'c' + c,
            disabled: o.ro,
            class: typeof c === 'number' ? (c % 2 ? 'nech' : 'chet') : '',
            'aria-label': `Карточка ${c}` + (vRjadu ? ', убрать из ряда' : ', поставить в ряд'),
          },
          String(c),
        );
        if (!o.ro)
          tashchi(e, {
            tap: () => {
              if (vRjadu) post(c, null);
              else {
                const s = v.indexOf(null);
                if (s >= 0) post(c, s);
              }
            },
            bros: (t) => {
              if (!t) return;
              post(c, t.dataset.kuda === 'stol' ? null : +t.dataset.kuda);
            },
          });
        return e;
      };
      const sum =
        nech &&
        chisla(n, (i) => {
          if (i === 0 || i === n - 1) return h('span');
          const t = [v[i - 1], v[i], v[i + 1]];
          if (t.includes(null)) return h('span.summa');
          const s = t[0] + t[1] + t[2];
          return h('span.summa', { class: s % 2 ? 'ok' : 'net', title: `${t.join(' + ')} = ${s}` }, s);
        });
      const full = !v.includes(null),
        g =
          nech && full
            ? D.trojkiNechet(v)
              ? { ok: true, t: 'Получилось! Все тройки дают нечётную сумму.' }
              : { ok: false, t: 'Есть тройка с чётной суммой.' }
            : null;
      return [
        h(
          'div.rjad-mest',
          { style: { '--n': n } },
          v.map((c, i) => h('div.mesto', { 'data-kuda': i }, c === null ? '' : kar(c, true))),
          sum,
        ),
        nech && h('p.melko', 'Под средней карточкой тройки написана её сумма: зелёная — нечётная, красная — чётная.'),
        !o.ro &&
          h(
            'div.kolodka',
            { 'data-kuda': 'stol' },
            p.cards.filter((c) => !v.includes(c)).map((c) => kar(c, false)),
            full && h('span.melko', 'Нажми на карточку, чтобы убрать её из ряда.'),
          ),
        !o.ro && nech && otklik(g),
      ];
    });

  // ---------------------------------------------------------------- клетчатая доска
  // kraska(i, pervaja) вызывается при нажатии и протаскивании
  function setka(r, c, { est, kraska, kon, ro, cl, imja }) {
    const kl = [],
      e = h('div.setka', {
        class: cl || '',
        style: { '--r': r, '--c': c },
        role: ro ? 'img' : 'group',
        'aria-label': imja || 'Клетчатая доска',
      });
    for (let i = 0; i < r * c; i++) {
      if (est && !est[i]) {
        e.append(h('span.net-kletki'));
        kl.push(null);
        continue;
      }
      const b = h(ro ? 'span.kletka' : 'button.kletka', {
        type: ro ? null : 'button',
        'data-i': i,
        'aria-label': ro ? null : `Клетка ${(i % c) + 1}, ряд ${Math.floor(i / c) + 1}`,
      });
      e.append(b);
      kl.push(b);
    }
    const sloj = svg('svg', { viewBox: `0 0 ${c} ${r}`, class: 'sloj', 'aria-hidden': 'true' });
    e.append(sloj);
    if (!ro) {
      let last = -1;
      const gde = (q) => {
        const t = document.elementFromPoint(q.clientX, q.clientY),
          b = t && t.closest('.kletka');
        return b && e.contains(b) ? +b.dataset.i : -1;
      };
      const dv = (q) => {
        const i = gde(q);
        if (i >= 0 && i !== last) {
          last = i;
          kraska(i, false);
        }
      };
      const up = () => {
        removeEventListener('pointermove', dv);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        if (kon) kon();
      };
      e.addEventListener('pointerdown', (q) => {
        const b = q.target.closest('.kletka');
        if (!b || q.button) return;
        q.preventDefault();
        b.focus({ preventScroll: true });
        if (b.hasPointerCapture && b.hasPointerCapture(q.pointerId)) b.releasePointerCapture(q.pointerId);
        last = +b.dataset.i;
        kraska(last, true);
        addEventListener('pointermove', dv);
        addEventListener('pointerup', up);
        addEventListener('pointercancel', up);
      });
      e.addEventListener('click', (q) => {
        const b = q.target.closest('.kletka');
        if (b && q.detail === 0) {
          kraska(+b.dataset.i, true);
          if (kon) kon();
        }
      });
      e.addEventListener('keydown', (q) => {
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -c, ArrowDown: c }[q.key],
          b = q.target.closest('.kletka');
        if (d && b) {
          q.preventDefault();
          let i = +b.dataset.i + d;
          while (i >= 0 && i < r * c && !kl[i]) i += d;
          if (kl[i]) kl[i].focus();
        }
      });
    }
    return { e, kl, sloj };
  }
  // границы между разными цветами и край фигуры
  function granicy(r, c, col) {
    let d = '';
    const g = (i, j) => (i < 0 || j < 0 || i >= r || j >= c ? -1 : col[i * c + j]);
    for (let i = 0; i <= r; i++) for (let j = 0; j < c; j++) if (g(i, j) !== g(i - 1, j)) d += `M${j} ${i}h1`;
    for (let i = 0; i < r; i++) for (let j = 0; j <= c; j++) if (g(i, j) !== g(i, j - 1)) d += `M${j} ${i}v1`;
    return d;
  }
  const KR = ['', '#8CC3F0', '#FFD85C', '#A6D98A', '#F5A793'],
    KRI = ['', 'Голубая', 'Жёлтая', 'Зелёная', 'Красная'];
  const polnyj = (F, col) => {
    let k = 0;
    return F.est.map((e) => (e ? col[k++] || 0 : -1));
  };
  function mini(p, col) {
    const F = D.figura(p.fig),
      q = polnyj(F, col),
      s = svg('svg', { viewBox: `-.1 -.1 ${F.c + 0.2} ${F.r + 0.2}`, class: 'mini' });
    q.forEach((v, i) => {
      if (v >= 0)
        s.append(
          svg('rect', {
            x: i % F.c,
            y: Math.floor(i / F.c),
            width: 1,
            height: 1,
            fill: KR[v] || '#fff',
            stroke: 'rgba(27,40,80,.25)',
            'stroke-width': 0.04,
          }),
        );
    });
    s.append(
      svg('path', { d: granicy(F.r, F.c, q), fill: 'none', stroke: '#1B2850', 'stroke-width': 0.13, 'stroke-linecap': 'round' }),
    );
    return s;
  }
  P.cut = (p, v, izm, o) => {
    const F = D.figura(p.fig),
      nom = [];
    let k = 0;
    F.est.forEach((e, i) => {
      if (e) nom[i] = k++;
    });
    const st = { cur: v && v.cur && v.cur.length ? v.cur.slice() : Array(F.n).fill(0), ways: (v && v.ways) || [] };
    let kist = 1,
      stavim = 1;
    if (o.ro)
      return h(
        'div.pole.p-cut',
        p.ways
          ? h('div.sposoby', st.ways.length ? st.ways.map((w) => mini(p, w)) : h('span.melko', 'Способов не записано'))
          : h('div.sposoby.krupno', mini(p, st.cur)),
      );
    const soobshch = () => izm(p.ways ? { cur: st.cur.slice(), ways: st.ways } : { cur: st.cur.slice() });
    const S = setka(F.r, F.c, {
      est: F.est,
      cl: 'raskr',
      imja: 'Фигура. Выбери цвет и закрашивай клетки',
      kraska: (i, perv) => {
        const q = nom[i];
        if (perv) stavim = st.cur[q] === kist ? 0 : kist;
        if (st.cur[q] !== stavim) {
          st.cur[q] = stavim;
          M.zvuk('kraska');
          ris();
        }
      },
      kon: soobshch,
    });
    const pal = h('div.palitra', { role: 'radiogroup', 'aria-label': 'Цвет части' }),
      sch = h('div.schet'),
      ot = h('div'),
      knp = h('div.stroka'),
      nab = h('div.sposoby');
    const ris = () => {
      S.kl.forEach((b, i) => {
        if (b) {
          const x = st.cur[nom[i]];
          b.style.background = KR[x] || '';
          b.setAttribute(
            'aria-label',
            `Ряд ${Math.floor(i / F.c) + 1}, клетка ${(i % F.c) + 1}: ${x ? KRI[x].toLowerCase() : 'пусто'}`,
          );
        }
      });
      S.sloj.replaceChildren(svg('path', { d: granicy(F.r, F.c, polnyj(F, st.cur)), class: 'gran' }));
      const P_ = D.chasti(F, p.k, st.cur),
        left = st.cur.filter((x) => !x).length;
      pal.replaceChildren(
        ...chisla(p.k, (i) =>
          h(
            'button.kraska',
            {
              type: 'button',
              role: 'radio',
              'aria-checked': kist === i + 1 ? 'true' : 'false',
              'aria-label': KRI[i + 1],
              style: { '--kr': KR[i + 1] },
              onclick: () => {
                kist = i + 1;
                ris();
              },
            },
            h('b', P_[i].length),
          ),
        ),
      );
      sch.textContent = left ? `Осталось закрасить клеток: ${left}` : 'Все клетки закрашены';
      const r = left ? null : D.razrez(p, st.cur),
        est = r && r.ok && p.ways && st.ways.some((w) => D.kanon(p, w) === D.kanon(p, st.cur));
      ot.replaceChildren(
        otklik(est ? { ok: false, t: 'Такой способ у тебя уже есть: он получается поворотом или переворотом.' } : r),
      );
      knp.replaceChildren(
        ...[
          p.ways &&
            r &&
            r.ok &&
            !est &&
            knopka(
              'Записать способ',
              () => {
                st.ways = st.ways.concat([st.cur.slice()]);
                st.cur.fill(0);
                M.zvuk('ura');
                soobshch();
                ris();
              },
              '',
              'gal',
            ),
          knopka(
            'Стереть всё',
            () => {
              st.cur.fill(0);
              soobshch();
              ris();
            },
            'tih',
            'nazad',
          ),
        ].filter(Boolean),
      );
      if (p.ways)
        nab.replaceChildren(
          h('p.melko', st.ways.length ? `Записано способов: ${st.ways.length}` : 'Здесь появятся найденные способы.'),
          ...st.ways.map((w, i) =>
            h(
              'button.sposob',
              {
                type: 'button',
                'aria-label': `Способ ${i + 1}, удалить`,
                title: 'Удалить этот способ',
                onclick: () => {
                  st.ways = st.ways.filter((_, j) => j !== i);
                  soobshch();
                  ris();
                },
              },
              mini(p, w),
              M.znak('krest'),
            ),
          ),
        );
    };
    ris();
    return h('div.pole.p-cut', h('div.rabochee', S.e, h('div.sboku', pal, sch, ot, knp)), p.ways && nab);
  };
  P.strip = (p, v, izm, o) => {
    const st = (v || []).slice();
    let kist = 1,
      stavim = 1;
    p.dano.forEach((i) => {
      st[i] = 1;
    });
    const kl = chisla(p.to + 1, (i) =>
        h(o.ro || p.dano.includes(i) ? 'span.kletka' : 'button.kletka', { type: o.ro ? null : 'button', 'data-i': i }, i),
      ),
      e = h('div.poloska', { class: p.to > 19 ? 'po11' : 'po10', role: 'group', 'aria-label': 'Полоска' }, kl),
      pal = h('div.palitra', { role: 'radiogroup', 'aria-label': 'Цвет' });
    const ris = () => {
      kl.forEach((b, i) => {
        b.classList.toggle('kr', st[i] === 1);
        b.classList.toggle('ze', st[i] === 2);
        b.setAttribute('aria-label', `${i}: ${st[i] === 1 ? 'красная' : st[i] === 2 ? 'зелёная' : 'не закрашена'}`);
      });
      pal.replaceChildren(
        ...[
          [1, 'проигрышная', '#F28B7A'],
          [2, 'выигрышная', '#8FD08A'],
        ].map(([n, t, c]) =>
          h(
            'button.kraska.sh',
            {
              type: 'button',
              role: 'radio',
              'aria-checked': kist === n ? 'true' : 'false',
              style: { '--kr': c },
              onclick: () => {
                kist = n;
                ris();
              },
            },
            t,
          ),
        ),
      );
    };
    if (!o.ro) {
      const kras = (i, perv) => {
        if (p.dano.includes(i)) return;
        if (perv) stavim = st[i] === kist ? 0 : kist;
        if (st[i] !== stavim) {
          st[i] = stavim;
          M.zvuk('kraska');
          ris();
          izm(chisla(p.to + 1, (j) => st[j] || 0));
        }
      };
      let last = -1;
      const dv = (q) => {
          const t = document.elementFromPoint(q.clientX, q.clientY),
            b = t && t.closest('.kletka');
          if (b && e.contains(b) && +b.dataset.i !== last) {
            last = +b.dataset.i;
            kras(last, false);
          }
        },
        up = () => {
          removeEventListener('pointermove', dv);
          removeEventListener('pointerup', up);
          removeEventListener('pointercancel', up);
        };
      e.addEventListener('pointerdown', (q) => {
        const b = q.target.closest('button.kletka');
        if (!b || q.button) return;
        q.preventDefault();
        b.focus({ preventScroll: true });
        last = +b.dataset.i;
        kras(last, true);
        addEventListener('pointermove', dv);
        addEventListener('pointerup', up);
        addEventListener('pointercancel', up);
      });
      e.addEventListener('click', (q) => {
        const b = q.target.closest('button.kletka');
        if (b && q.detail === 0) kras(+b.dataset.i, true);
      });
    }
    ris();
    return h('div.pole.p-strip', !o.ro && pal, e);
  };

  // ---------------------------------------------------------------- весы
  function vesySvg(nakl) {
    const s = svg('svg', { viewBox: '0 0 220 74', class: 'vesy-svg', 'aria-hidden': 'true' });
    s.append(
      svg('path', { d: 'M110 14v50M86 68h48', class: 'stojka' }),
      svg(
        'g',
        { class: 'koromyslo', style: `transform:rotate(${nakl || 0}deg)` },
        svg('path', { d: 'M22 18h176' }),
        svg('circle', { cx: 110, cy: 18, r: 6 }),
        svg('path', { d: 'M22 18l-16 36h32zM198 18l-16 36h32z', class: 'niti' }),
      ),
    );
    return s;
  }
  P.weigh = (p, v, izm, o) => {
    const cher = p.sc === 'cherez',
      V = JSON.parse(JSON.stringify(v || {}));
    V.w = V.w || {};
    V.leaf = V.leaf || {};
    let vkl = cher ? '1' : '',
      chasha = 'l',
      log = null;
    const IM = { l: 'легче левая', e: 'поровну', r: 'легче правая' };
    const e = h('div.pole.p-weigh'),
      W = () => (V.w[vkl] = V.w[vkl] || { l: [], r: [] });
    const sohr = () => {
      log = null;
      const w = {};
      for (const k in V.w) if (V.w[k].l.length || V.w[k].r.length) w[k] = V.w[k];
      izm(Object.assign({ w }, p.leaf ? { leaf: V.leaf } : {}));
    };
    const klad = (i, kuda) => {
      const w = W();
      w.l = w.l.filter((x) => x !== i);
      w.r = w.r.filter((x) => x !== i);
      if (kuda) w[kuda] = w[kuda].concat(i).sort((a, b) => a - b);
      M.zvuk('hod');
      sohr();
      ris();
    };
    const moneta = (i, gde) => {
      const b = h(
        'button.moneta',
        {
          type: 'button',
          disabled: o.ro,
          'data-k': gde + i,
          'aria-label':
            `Монета ${i + 1}` +
            (gde === 'stol' ? `, положить на ${chasha === 'l' ? 'левую' : 'правую'} чашу` : ', убрать с весов'),
        },
        i + 1,
      );
      if (!o.ro)
        tashchi(b, {
          tap: () => klad(i, gde === 'stol' ? chasha : null),
          bros: (t) => {
            if (t) klad(i, t.dataset.kuda === 'stol' ? null : t.dataset.kuda);
          },
        });
      return b;
    };
    const chashaEl = (s, w) =>
      h(
        'div.chasha',
        {
          'data-kuda': s,
          class: !o.ro && chasha === s ? 'vybrana' : '',
          role: o.ro ? null : 'button',
          tabindex: o.ro ? null : 0,
          'data-k': 'ch' + s,
          'aria-label': (s === 'l' ? 'Левая' : 'Правая') + ' чаша, выбрать',
          onclick: (q) => {
            if (!o.ro && !q.target.closest('.moneta')) {
              chasha = s;
              ris();
            }
          },
          onkeydown: (q) => {
            if (q.target === q.currentTarget && (q.key === 'Enter' || q.key === ' ')) {
              q.preventDefault();
              chasha = s;
              ris();
            }
          },
        },
        h('span.melko', s === 'l' ? 'левая' : 'правая'),
        h(
          'div.monety',
          w[s].map((i) => moneta(i, s)),
        ),
      );
    const panel = (kl, zag) => {
      const w = V.w[kl] || { l: [], r: [] },
        zan = w.l.concat(w.r);
      return h(
        'div.vzvesh',
        zag && h('p.vz-zag', zag),
        !o.ro &&
          h(
            'div.stol',
            { 'data-kuda': 'stol', class: cher ? 'krug' : p.n > 5 ? 'mnogo' : '' },
            chisla(p.n, (i) =>
              h(
                'span.lunka',
                { style: cher ? { '--a': i * 60 - 90 + 'deg' } : {} },
                zan.includes(i) ? h('span.pusto-mesto', i + 1) : moneta(i, 'stol'),
              ),
            ),
          ),
        h('div.vesy', vesySvg(log && log.kl === kl ? { l: 7, r: -7, e: 0 }[log.o] : 0), chashaEl('l', w), chashaEl('r', w)),
        !o.ro &&
          zan.length > 0 &&
          w.l.length !== w.r.length &&
          h('p.melko', 'На чашах должно быть поровну монет, иначе по ответу ничего не понять.'),
      );
    };
    const ispytat = () => {
      const all = D.sluchai(p),
        G = D.kuchki(p, V);
      let sl = null,
        tx = [];
      const nm = (s) => (s.length === 1 ? 'монета ' + (s[0] + 1) : 'монеты ' + s.map((x) => x + 1).join(' и '));
      const plohie = all.filter((s) => {
        const a = ves(V.w[''], s);
        const g = G[a] || [];
        if (p.depth === 1 || g.length === 1) return g.length > 1;
        if (!D.godno(V.w[a])) return true;
        return (G[a + ves(V.w[a], s)] || []).length > 1;
      });
      sl = (plohie.length ? plohie : all)[Math.floor(Math.random() * (plohie.length || all.length))];
      const a = ves(V.w[''], sl);
      tx.push(`Прячем фальшивую. Взвешиваем: ${IM[a]}.`);
      let g = G[a] || [];
      log = { kl: '', o: a };
      if (p.depth === 2 && g.length > 1) {
        if (D.godno(V.w[a])) {
          const b = ves(V.w[a], sl);
          tx.push(`Второй раз: ${IM[b]}.`);
          g = G[a + b] || [];
          log = { kl: a, o: b };
          vkl = a;
        } else tx.push('Для этого ответа второе взвешивание ещё не придумано.');
      }
      tx.push(
        g.length === 1
          ? `Остался один вариант: ${nm(g[0])}. Так и есть!`
          : `Осталось вариантов: ${g.length}. Наверняка не скажешь.`,
      );
      log.tx = tx;
      log.ok = g.length === 1;
      M.zvuk(log.ok ? 'ura' : 'oj');
      ris();
    };
    const ves = (w, s) => {
      const a = w.l.filter((x) => s.includes(x)).length,
        b = w.r.filter((x) => s.includes(x)).length;
      return a === b ? 'e' : a > b ? 'l' : 'r';
    };
    const ris = () => {
      const a = document.activeElement,
        k = e.contains(a) && a.dataset.k,
        deti = [],
        G = cher ? null : D.kuchki(p, V),
        g0 = !cher && D.godno(V.w['']);
      if (cher) {
        if (o.ro) deti.push(panel('1', 'Первое взвешивание'), panel('2', 'Второе взвешивание'));
        else
          deti.push(
            h(
              'div.vkladki',
              { role: 'tablist' },
              ['1', '2'].map((x) =>
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'tab',
                    'aria-selected': vkl === x ? 'true' : 'false',
                    'data-k': 'v' + x,
                    onclick: () => {
                      vkl = x;
                      ris();
                    },
                  },
                  x === '1' ? 'Первое взвешивание' : 'Второе взвешивание',
                  D.godno(V.w[x]) && M.znak('gal'),
                ),
              ),
            ),
            panel(vkl),
          );
      } else if (p.depth === 1) {
        deti.push(panel(''));
        if (p.leaf)
          deti.push(
            h(
              'div.listja',
              ['l', 'r', 'e'].map((x) =>
                h(
                  'div.rjadok',
                  h('span.rjadok-imja', {
                    html: {
                      l: 'Если легче левая, то фальшивая',
                      r: 'Если легче правая, то фальшивая',
                      e: 'Если поровну, то фальшивая',
                    }[x],
                  }),
                  vybor(
                    chisla(p.n, (i) => String(i + 1)),
                    V.leaf[x] === undefined ? null : V.leaf[x],
                    (i) => {
                      if (i === null) delete V.leaf[x];
                      else V.leaf[x] = i;
                      sohr();
                      ris();
                    },
                    o.ro,
                    'Фальшивая монета',
                    'lf' + x,
                  ),
                ),
              ),
            ),
          );
      } else if (o.ro) {
        deti.push(panel('', 'Первое взвешивание'));
        ['l', 'e', 'r'].forEach((x) => {
          if (D.godno(V.w[x])) deti.push(panel(x, 'Если ' + IM[x]));
        });
      } else {
        deti.push(
          h(
            'div.vkladki',
            { role: 'tablist' },
            ['', 'l', 'e', 'r'].map((x) => {
              const g = x && g0 ? (G[x] || []).length : 0,
                gotov = x && g0 && (g <= 1 || (D.godno(V.w[x]) && ['l', 'e', 'r'].every((y) => (G[x + y] || []).length <= 1)));
              return h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': vkl === x ? 'true' : 'false',
                  disabled: !!x && !g0,
                  'data-k': 'v' + x,
                  onclick: () => {
                    vkl = x;
                    ris();
                  },
                },
                x ? 'Если ' + IM[x] : 'Первое взвешивание',
                (x ? gotov : g0) && M.znak('gal'),
              );
            }),
          ),
        );
        if (vkl && g0)
          deti.push(
            h(
              'p.melko',
              `Под подозрением вариантов: ${(G[vkl] || []).length}. ` +
                ((G[vkl] || []).length > 1 ? 'Что взвесить теперь?' : 'Второе взвешивание не нужно.'),
            ),
          );
        deti.push(panel(vkl));
        if (!vkl && !g0)
          deti.push(
            h('p.melko', 'Когда чаши готовы, открой вкладки «Если…» и придумай второе взвешивание для каждого ответа весов.'),
          );
      }
      if (!o.ro) {
        const r = D.vesyItog(p, V);
        deti.push(
          log
            ? h(
                'p.otklik',
                { class: log.ok ? 'ok' : 'net', role: 'status' },
                M.znak(log.ok ? 'gal' : 'krest'),
                h('span', log.tx.join(' ')),
              )
            : otklik(r),
        );
        if (!cher && g0) deti.push(h('div.stroka', knopka('Испытать на спрятанной монете', ispytat, 'tih', 'chasy')));
        if (!cher && !g0 && !vkl)
          deti.push(
            h(
              'p.melko',
              `Нажми на чашу, чтобы выбрать её, потом на монеты. Сейчас монеты ложатся на ${chasha === 'l' ? 'левую' : 'правую'} чашу.`,
            ),
          );
      }
      e.replaceChildren(...deti);
      if (k) {
        const n = e.querySelector(`[data-k="${k}"]`);
        if (n) n.focus({ preventScroll: true });
      }
    };
    ris();
    return e;
  };

  // ---------------------------------------------------------------- пробы парами
  const SHAR = ['#C8553D', '#2E6DB4', '#4C8C2B', '#8A4FA3', '#B7791F', '#0B7A75', '#22303C'];
  P.pairs = (p, v, izm, o) => {
    let vyb = [],
      isp = null;
    const sl =
      p.vid === 'shar'
        ? { dva: 'два шара', proba: 'Испытание', mn: 'Испытаний', ok: 'детектор пискнул' }
        : { dva: 'две батарейки', proba: 'Проба', mn: 'Проб', ok: 'фонарик горит' };
    return zhivoe('p-pairs', v || [], izm, (v, upd) => {
      const pre = (i, cl) =>
          p.vid === 'shar'
            ? h('span.shar', { style: { '--kr': SHAR[i] }, class: cl || '' }, i + 1)
            : h('span.batar', { class: cl || '' }, i + 1),
        r = D.parami(p, v);
      const ispyt = () => {
        const all = [];
        (function go(i, a) {
          if (a.length === p.good) {
            all.push(a);
            return;
          }
          for (let j = i; j < p.n; j++) go(j + 1, a.concat(j));
        })(0, []);
        const srab = (g) => v.findIndex((t) => g.includes(t[0]) && g.includes(t[1])),
          bad = all.filter((g) => srab(g) < 0),
          g = (bad.length ? bad : all)[Math.floor(Math.random() * (bad.length || all.length))];
        isp = { g, n: srab(g) };
        M.zvuk(isp.n >= 0 || r.ok ? 'ura' : 'oj');
        upd(v, true);
      };
      return [
        !o.ro &&
          h(
            'div.stol',
            chisla(p.n, (i) =>
              h(
                'button.predmet',
                {
                  type: 'button',
                  'data-k': 'p' + i,
                  'aria-pressed': vyb.includes(i) ? 'true' : 'false',
                  'aria-label': `${p.vid === 'shar' ? 'Шар' : 'Батарейка'} ${i + 1}`,
                  onclick: () => {
                    vyb = vyb.includes(i) ? vyb.filter((x) => x !== i) : vyb.concat(i).slice(-2);
                    isp = null;
                    M.zvuk('tuk');
                    upd(v, true);
                  },
                },
                pre(i),
              ),
            ),
          ),
        !o.ro &&
          h(
            'div.stroka',
            knopka(
              vyb.length === 2
                ? `${sl.proba}: ${vyb
                    .map((x) => x + 1)
                    .sort()
                    .join(' и ')}`
                : `Выбери ${sl.dva}`,
              () => {
                const t = vyb.slice().sort((a, b) => a - b);
                vyb = [];
                upd(v.concat([t]));
              },
              '',
              'plus',
              { disabled: vyb.length !== 2 || v.length >= p.max },
            ),
            v.length > 0 && knopka('Испытать план', ispyt, 'tih', 'lampa'),
          ),
        h(
          'ol.proby',
          v.map((t, i) =>
            h(
              'li',
              { class: isp ? (i < isp.n || isp.n < 0 ? 'mimo' : i === isp.n ? 'est' : 'dalshe') : '' },
              h('span', `${sl.proba} ${i + 1}`),
              pre(t[0]),
              pre(t[1]),
              isp && i <= (isp.n < 0 ? 99 : isp.n) && h('i.melko', i === isp.n ? sl.ok : 'нет сигнала'),
              !o.ro &&
                h(
                  'button.ubrat',
                  {
                    type: 'button',
                    'aria-label': `Убрать: ${sl.proba.toLowerCase()} ${i + 1}`,
                    onclick: () => {
                      isp = null;
                      upd(v.filter((_, j) => j !== i));
                    },
                  },
                  M.znak('krest'),
                ),
            ),
          ),
        ),
        !o.ro &&
          h(
            'p.melko',
            (v.length ? `${sl.mn}: ${v.length} из ${p.max}. ` : 'Записывай план по порядку. ') +
              'К следующему шагу переходим, только если прежние не сработали.',
          ),
        !o.ro &&
          isp &&
          h(
            'p.melko',
            p.vid === 'shar' ? 'Радиоактивны были: ' : 'Исправны были: ',
            isp.g.map((x) => x + 1).join(', '),
            isp.n < 0 && !r.ok ? '. План их не нашёл.' : '.',
          ),
        !o.ro && otklik(r),
      ];
    });
  };

  // ---------------------------------------------------------------- игра с белкой
  P.nim = (p, v, izm, o) => {
    if (o.ro)
      return h(
        'div.pole.p-nim',
        h(
          'p.melko',
          v && v.log ? `Партия: ${v.first ? 'начала белка' : 'начал ты'}, ходы ${v.log.join(', ')}.` : 'Белка пока не побеждена.',
        ),
      );
    // who: 0 — ходит ребёнок, 1 — белка, -1 — партия не идёт; nomer отличает новую партию от прежней
    const G = { n: p.n, who: -1, log: [], first: 0, msg: '', konec: false, nomer: 0 },
      e = h('div.pole.p-nim');
    let pob = !!(v && v.log);
    const pobeda = () => {
      G.msg = 'Ты победил! Белке нечего брать.';
      M.zvuk('ura');
      const r = e.getBoundingClientRect();
      M.salut(70, r.left + r.width / 2, Math.max(120, r.top + 60));
      pob = true;
      izm({ first: G.first, log: G.log.slice() });
    };
    const hod = (x) => {
      G.n -= x;
      G.log.push(x);
      M.zvuk('hod');
      if (p.hody.some((y) => y <= G.n)) {
        G.who = 1 - G.who;
        if (G.who === 1) belka();
      } else {
        G.konec = true;
        if (G.who === 0) pobeda();
        else {
          G.msg = 'Белка победила: у тебя нет хода. Подумай, какие кучки ей удобны.';
          M.zvuk('oj');
        }
      }
      ris();
    };
    const belka = () => {
      const nomer = G.nomer;
      setTimeout(
        () => {
          if (!e.isConnected || G.nomer !== nomer || G.konec) return;
          const x = D.hodBelki(G.n, p.hody, Math.random);
          G.msg = `Белка взяла ${x}.`;
          hod(x);
        },
        M.tiho() ? 200 : 750,
      );
    };
    const start = (f) => {
      Object.assign(G, {
        n: p.n,
        who: f,
        log: [],
        first: f,
        msg: f ? 'Белка думает…' : 'Твой ход.',
        konec: false,
        nomer: G.nomer + 1,
      });
      if (f) belka();
      ris();
    };
    const ris = () =>
      e.replaceChildren(
        ...[
          h(
            'div.pole-igry',
            M.zver('squirrel', G.konec && G.who === 1 ? 'raduetsja' : ''),
            h(
              'div.kuchka',
              { role: 'img', 'aria-label': `На столе шишек: ${G.n}` },
              chisla(p.n, (i) => h('span.shishka', { class: i >= G.n ? 'vzjali' : '' })),
              h('b.ostalos', G.n),
            ),
          ),
          h(
            'p.hod-tekst',
            { role: 'status' },
            G.who < 0
              ? pob
                ? 'Белка побеждена. Можно сыграть ещё.'
                : 'Кто начинает?'
              : G.konec
                ? G.msg
                : (G.msg || '') + (G.who === 0 && G.log.length ? ' Твой ход.' : ''),
          ),
          h(
            'div.stroka',
            G.who < 0 || G.konec
              ? [knopka('Начинаю я', () => start(0)), knopka('Начинает белка', () => start(1), 'tih')]
              : [
                  p.hody.map((x) =>
                    knopka(
                      `Взять ${x}`,
                      () => {
                        G.msg = '';
                        hod(x);
                      },
                      '',
                      null,
                      { disabled: G.who !== 0 || G.n < x },
                    ),
                  ),
                  knopka(
                    'Сдаться',
                    () => {
                      G.konec = true;
                      G.who = -1;
                      ris();
                    },
                    'tih',
                  ),
                ],
          ),
          pob && !p.proba && otklik({ ok: true, t: 'Белка обыграна, партия записана.' }),
        ]
          .flat()
          .filter(Boolean),
      );
    ris();
    return e;
  };

  // ---------------------------------------------------------------- перекраска доски уголками и доминошками
  P.paint = (p, v, izm, o) => {
    let M_ = (v || []).slice(),
      vyb = [];
    const nado = p.shape === 'L' ? 3 : 2,
      e = h('div.pole.p-paint');
    const klik = (i) => {
      vyb = vyb.includes(i) ? vyb.filter((x) => x !== i) : vyb.concat(i);
      if (vyb.length === nado) {
        const m = vyb.slice().sort((a, b) => a - b);
        vyb = [];
        if (D.hodGoden(p, m)) {
          M_ = M_.concat([m]);
          M.zvuk('hod');
          izm(M_);
        } else {
          M.zvuk('oj');
          S.e.classList.remove('trjas');
          void S.e.offsetWidth;
          S.e.classList.add('trjas');
        }
      } else M.zvuk('tuk');
      ris();
    };
    const S = setka(p.r, p.c, {
      cl: 'chb' + (p.r > 5 ? ' bolshaja' : ''),
      ro: o.ro,
      imja: 'Доска',
      kraska: (i, perv) => {
        if (perv || (vyb.length && !vyb.includes(i) && vyb.length < nado)) klik(i);
      },
    });
    const ot = h('div'),
      sc = h('p.melko'),
      kn = h('div.stroka');
    const ris = () => {
      const b = D.posle(p, M_),
        s = D.doska(p);
      S.kl.forEach((x, i) => {
        x.classList.toggle('chern', !!b[i]);
        x.classList.toggle('vybr', vyb.includes(i));
        x.classList.toggle('cel', p.goal === 'odna' && i === p.target);
      });
      if (o.ro) return;
      const izmen = b.filter((x, i) => x !== s[i]).length;
      sc.textContent =
        `Ходов: ${M_.length}${p.max ? ' из ' + p.max : ''}. ` +
        (p.goal === 'bel' ? `Чёрных клеток: ${b.filter(Boolean).length}.` : `Изменилось клеток: ${izmen}.`) +
        (vyb.length ? ` Выбрано ${vyb.length} из ${nado}.` : '');
      ot.replaceChildren(otklik(D.pokraska(p, M_)));
      kn.replaceChildren(
        knopka(
          'Отменить ход',
          () => {
            M_ = M_.slice(0, -1);
            vyb = [];
            izm(M_);
            ris();
          },
          'tih',
          'nazad',
          { disabled: !M_.length },
        ),
        knopka(
          'Начать заново',
          () => {
            M_ = [];
            vyb = [];
            izm(M_);
            ris();
          },
          'tih',
          null,
          { disabled: !M_.length },
        ),
      );
    };
    if (o.ro) {
      const mal = (m, i) => {
        const q = setka(p.r, p.c, { cl: 'chb hod-mini', ro: true });
        const b = D.posle(p, M_.slice(0, i));
        q.kl.forEach((x, j) => {
          x.classList.toggle('chern', !!b[j]);
          x.classList.toggle('vybr', !!m && m.includes(j));
        });
        return q.e;
      };
      return h(
        'div.pole.p-paint',
        h(
          'div.hody',
          M_.length
            ? M_.slice(0, 12)
                .map((m, i) => mal(m, i))
                .concat(mal(null, M_.length))
            : h('span.melko', 'Ходов нет'),
        ),
      );
    }
    ris();
    e.append(h('div.rabochee', S.e, h('div.sboku', sc, ot, kn)));
    return e;
  };

  // ---------------------------------------------------------------- путь, доминошки, фигуры
  P.path = (p, v, izm, o) => {
    let L = (v || []).slice();
    const N = p.r * p.c - p.holes.length,
      sos = (a, b) => {
        const d = Math.abs(a - b);
        return d === p.c || (d === 1 && Math.floor(a / p.c) === Math.floor(b / p.c));
      };
    const S = setka(p.r, p.c, {
      cl: 'pt',
      ro: o.ro,
      imja: 'Доска с дырками',
      kon: () => izm(L),
      kraska: (i, perv) => {
        if (p.holes.includes(i)) return;
        const k = L.indexOf(i),
          last = L[L.length - 1];
        if (k === 0 && L.length === N && sos(last, i)) {
          ris();
          return;
        }
        if (k >= 0) {
          if (perv || k === L.length - 2) L = L.slice(0, perv && k === L.length - 1 ? k : k + 1);
        } else if (!L.length) L = [i];
        else if (sos(last, i)) L.push(i);
        else if (perv && L.length < 2) L = [i];
        else return;
        M.zvuk('kraska');
        ris();
      },
    });
    const sc = h('p.melko'),
      ot = h('div'),
      ris = () => {
        const r = D.put(p, L);
        S.kl.forEach((b, i) => {
          b.classList.toggle('chern', p.holes.includes(i));
          b.classList.toggle('na-puti', L.includes(i));
        });
        const pt = (i) => `${(i % p.c) + 0.5} ${Math.floor(i / p.c) + 0.5}`;
        S.sloj.replaceChildren(
          ...[
            L.length > 1 && svg('path', { d: 'M' + L.map(pt).join('L') + (r.ok ? 'Z' : ''), class: 'tropa' }),
            L.length && svg('circle', { cx: (L[0] % p.c) + 0.5, cy: Math.floor(L[0] / p.c) + 0.5, r: 0.2, class: 'nachalo' }),
            L.length > 1 &&
              !r.ok &&
              svg('circle', {
                cx: (L[L.length - 1] % p.c) + 0.5,
                cy: Math.floor(L[L.length - 1] / p.c) + 0.5,
                r: 0.13,
                class: 'konec',
              }),
          ].filter(Boolean),
        );
        sc.textContent = `Пройдено клеток: ${L.length} из ${N}.`;
        ot.replaceChildren(otklik(r));
      };
    ris();
    return h(
      'div.pole.p-path',
      h(
        'div.rabochee',
        S.e,
        !o.ro &&
          h(
            'div.sboku',
            h('p.melko', 'Веди фишку пальцем или мышью по клеткам. Чтобы вернуться, веди назад или нажми на пройденную клетку.'),
            sc,
            ot,
            h(
              'div.stroka',
              knopka(
                'Стереть путь',
                () => {
                  L = [];
                  izm(L);
                  ris();
                },
                'tih',
                'nazad',
              ),
            ),
          ),
      ),
    );
  };
  P.tiles = (p, v, izm, o) => {
    let T = (v || []).slice(),
      a = null;
    const sos = (x, y) => {
      const d = Math.abs(x - y);
      return d === p.c || (d === 1 && Math.floor(x / p.c) === Math.floor(y / p.c));
    };
    const S = setka(p.r, p.c, {
      cl: 'dm',
      ro: o.ro,
      imja: 'Доска для доминошек',
      kraska: (i, perv) => {
        const k = T.findIndex((t) => t.includes(i));
        if (k >= 0) {
          if (perv) {
            T = T.filter((_, j) => j !== k);
            a = null;
            M.zvuk('tuk');
            izm(T);
            ris();
          }
          return;
        }
        if (a !== null && a !== i && sos(a, i)) {
          T = T.concat([[Math.min(a, i), Math.max(a, i)]]);
          a = null;
          M.zvuk('hod');
          izm(T);
        } else if (perv || a === null) a = perv && a === i ? null : i;
        ris();
      },
    });
    const sc = h('p.melko'),
      ris = () => {
        S.kl.forEach((b, i) => b.classList.toggle('vybr', a === i));
        S.sloj.replaceChildren(
          ...T.map((t, i) =>
            svg('rect', {
              x: Math.min(t[0] % p.c, t[1] % p.c) + 0.1,
              y: Math.floor(t[0] / p.c) + 0.1,
              width: t[1] - t[0] === 1 ? 1.8 : 0.8,
              height: t[1] - t[0] === 1 ? 0.8 : 1.8,
              rx: 0.16,
              class: 'dom',
              fill: M.cveta[i % 6],
            }),
          ),
        );
        sc.textContent = `Уложено доминошек: ${T.length}.`;
      };
    ris();
    return h(
      'div.pole.p-tiles',
      h(
        'div.rabochee',
        S.e,
        h(
          'div.sboku',
          !o.ro && h('p.melko', 'Нажми на клетку, потом на соседнюю, или протяни. Нажми на доминошку, чтобы убрать её.'),
          sc,
          !o.ro &&
            h(
              'div.stroka',
              knopka(
                'Убрать все',
                () => {
                  T = [];
                  a = null;
                  izm(T);
                  ris();
                },
                'tih',
                'nazad',
              ),
            ),
        ),
      ),
    );
  };
  P.shapes = (p, v, izm, o) => {
    const F = [((v && v[0]) || []).slice(), ((v && v[1]) || []).slice()],
      ot = h('div'),
      SS = [0, 1].map((k) => {
        let st = true;
        const S = setka(p.r, p.c, {
          cl: 'fg f' + k,
          ro: o.ro,
          imja: k ? 'Большая фигура' : 'Маленькая фигура',
          kon: () => izm([F[0].slice(), F[1].slice()]),
          kraska: (i, perv) => {
            if (perv) st = !F[k].includes(i);
            const est = F[k].includes(i);
            if (st !== est) {
              if (st) F[k].push(i);
              else F[k] = F[k].filter((x) => x !== i);
              F[k].sort((a, b) => a - b);
              M.zvuk('kraska');
              ris();
            }
          },
        });
        S.p = h('p.melko');
        return S;
      });
    const ris = () => {
      const r = D.figury2(p, F);
      SS.forEach((S, k) => {
        S.kl.forEach((b, i) => b.classList.toggle('na-puti', F[k].includes(i)));
        const col = chisla(p.r * p.c, (i) => (F[k].includes(i) ? 1 : -1));
        S.sloj.replaceChildren(svg('path', { d: granicy(p.r, p.c, col), class: 'gran' }));
        S.p.textContent = `Площадь ${r.s[k]}, периметр ${r.p[k]}.`;
      });
      if (!o.ro) ot.replaceChildren(otklik(r));
    };
    ris();
    return h(
      'div.pole.p-shapes',
      h(
        'div.dve',
        SS.map((S) => h('div', S.e, S.p)),
      ),
      ot,
    );
  };
  P.seq = (p, v, izm, o) => {
    const s = (v || []).slice(),
      ot = h('div'),
      pok = () => {
        if (!o.ro)
          ot.replaceChildren(otklik(D.ulov(p, s.length === p.n && s.every((x) => x !== '' && x !== undefined) ? s : [])));
      };
    const e = h(
      'div.pole.p-seq',
      h(
        'div.uchast',
        chisla(p.n, (i) =>
          h(
            'label',
            M.zver('cat'),
            chislo(
              s[i],
              (x) => {
                s[i] = x;
                izm(chisla(p.n, (j) => s[j] || ''));
                pok();
              },
              { class: 'odna', maxlength: 3, 'aria-label': `Улов кота ${i + 1}` },
              o.ro,
            ),
          ),
        ),
      ),
      ot,
    );
    pok();
    return e;
  };
  P.ways = (p, v, izm, o) => {
    let k = p.mon.map(() => 0),
      msg = null;
    const im = (w) =>
      w
        .map((n, i) => (n ? `${n} × ${p.mon[i]}` : ''))
        .filter(Boolean)
        .join(' + ');
    return zhivoe('p-ways', v || [], izm, (v, upd) => {
      const s = k.reduce((a, n, i) => a + n * p.mon[i], 0),
        est = v.some((w) => w.join() === k.join());
      return [
        !o.ro &&
          h(
            'div.monetnica',
            p.mon.map((m, i) =>
              h(
                'div.stopka',
                h('span.moneta.kr', m),
                h(
                  'div.shagi',
                  h(
                    'button',
                    {
                      type: 'button',
                      'data-k': 'm' + i,
                      'aria-label': `Убрать монету ${m}`,
                      disabled: !k[i],
                      onclick: () => {
                        k[i]--;
                        msg = null;
                        M.zvuk('tuk');
                        upd(v, true);
                      },
                    },
                    '−',
                  ),
                  h('b', k[i]),
                  h(
                    'button',
                    {
                      type: 'button',
                      'data-k': 'p' + i,
                      'aria-label': `Добавить монету ${m}`,
                      onclick: () => {
                        k[i]++;
                        msg = null;
                        M.zvuk('tuk');
                        upd(v, true);
                      },
                    },
                    '+',
                  ),
                ),
              ),
            ),
            h('div.itogo', { class: s === p.sum ? 'rovno' : '' }, h('b', s), h('span', ` из ${p.sum} руб.`)),
          ),
        !o.ro &&
          h(
            'div.stroka',
            knopka(
              'Записать способ',
              () => {
                if (est) msg = { ok: false, t: 'Такой способ уже записан.' };
                else {
                  const w = k.slice();
                  k = p.mon.map(() => 0);
                  msg = null;
                  M.zvuk('hod');
                  upd(v.concat([w]));
                  return;
                }
                upd(v, true);
              },
              '',
              'gal',
              { disabled: s !== p.sum },
            ),
          ),
        msg && otklik(msg),
        h(
          'ul.spisok-sposobov',
          v.length
            ? v.map((w, i) =>
                h(
                  'li',
                  h('span', im(w)),
                  !o.ro &&
                    h(
                      'button.ubrat',
                      { type: 'button', 'aria-label': 'Убрать способ ' + im(w), onclick: () => upd(v.filter((_, j) => j !== i)) },
                      M.znak('krest'),
                    ),
                ),
              )
            : h('li.melko', 'Записанные способы появятся здесь.'),
        ),
      ];
    });
  };
  P.sahar = (p, v, izm, o) => {
    let vyb = 0,
      gir = 0;
    const kg = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
    if (o.ro) {
      const e = h('div.pole.p-sahar');
      (v || []).forEach((x, i) => {
        const do_ = D.sahar(p, v.slice(0, i)).kuchi,
          K = D.sahar(p, v.slice(0, i + 1)).kuchi.slice(-2);
        e.append(
          h(
            'p',
            h('b', `Взвешивание ${i + 1}. `),
            `Куча ${kg(do_[x.p])} кг${x.g ? ' и гиря ' + p.gir + ' кг' : ''}: на чашах ${kg(K[0])} кг и ${kg(K[1])} кг сахара.`,
          ),
        );
      });
      e.append(
        h(
          'div.meshki',
          D.sahar(p, v || []).kuchi.map((x) =>
            h(
              'span.meshok',
              { class: x === p.need_kg ? 'cel' : '', style: { '--m': Math.sqrt(x / p.all) } },
              h('b', kg(x)),
              h('span', ' кг'),
            ),
          ),
        ),
      );
      return e;
    }
    return zhivoe('p-sahar', v || [], izm, (v, upd) => {
      const r = D.sahar(p, v),
        K = r.kuchi,
        mozhno = !o.ro && v.length < p.max;
      if (vyb >= K.length) vyb = K.length - 1;
      return [
        h(
          'div.meshki',
          K.map((x, i) =>
            h(
              mozhno ? 'button.meshok' : 'span.meshok',
              {
                type: mozhno ? 'button' : null,
                'data-k': 'k' + i,
                'aria-pressed': mozhno ? (vyb === i ? 'true' : 'false') : null,
                class: x === p.need_kg ? 'cel' : '',
                style: { '--m': Math.sqrt(x / p.all) },
                onclick: mozhno
                  ? () => {
                      vyb = i;
                      M.zvuk('tuk');
                      upd(v, true);
                    }
                  : null,
              },
              h('b', String(Math.round(x * 100) / 100).replace('.', ',')),
              h('span', ' кг'),
            ),
          ),
        ),
        mozhno &&
          h(
            'div.stroka',
            h(
              'label.galka',
              h('input', {
                type: 'checkbox',
                checked: !!gir,
                onchange: (e) => {
                  gir = e.target.checked ? 1 : 0;
                },
              }),
              h('span', `Поставить гирю ${p.gir} кг на левую чашу`),
            ),
            knopka(
              `Взвесить кучу ${String(Math.round(K[vyb] * 100) / 100).replace('.', ',')} кг`,
              () => {
                const n = v.concat([{ p: vyb, g: gir }]);
                gir = 0;
                vyb = K.length;
                M.zvuk('hod');
                upd(n);
              },
              '',
              'rejting',
              { disabled: false },
            ),
          ),
        !o.ro && h('p.melko', `Взвешиваний: ${v.length} из ${p.max}. Нужна куча ровно ${p.need_kg} кг.`),
        !o.ro &&
          otklik(
            r.ok
              ? { ok: true, t: `Получилось! Есть куча ровно ${p.need_kg} кг.` }
              : v.length >= p.max
                ? { ok: false, t: `Взвешивания закончились, а кучи в ${p.need_kg} кг нет.` }
                : null,
          ),
        !o.ro &&
          v.length > 0 &&
          h(
            'div.stroka',
            knopka(
              'Начать заново',
              () => {
                vyb = 0;
                upd([]);
              },
              'tih',
              'nazad',
            ),
          ),
      ];
    });
  };
})();
