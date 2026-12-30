/* База внутри Claude. Когда сайт открыт как артефакт, данные лежат в его собственной базе: настройки в одном документе,
   каждый участник в своём. Снимки базы приходят сами, поэтому чтение мгновенное, а запись ждёт подтверждения.
   На сайте в интернете этот файл не загружается. */
(function () {
  'use strict';
  const M = window.M,
    D = window.Dvizhok,
    NASTR = 'igra/nastrojki';
  const beda = (t, kod) => Object.assign(new Error(t), { kod }),
    zhdat = (ms) => new Promise((r) => setTimeout(r, ms));
  const json = (t) => {
    try {
      return t ? JSON.parse(t) : null;
    } catch (e) {
      return null; // испорченное поле читается как пустое
    }
  };
  let db = null,
    cfg = null, // настройки строкой
    uch = new Map(), // id участника → поля его документа, тоже строками
    gotova = null;

  // ---------------------------------------------------------------- подключение
  // Подписываемся один раз. null значит, что базы нет: человек смотрит страницу, не войдя в Claude.
  const podkljuchit = () => {
    if (gotova) return gotova;
    gotova = window.claude.use('db').then((x) => {
      if (!x) return false;
      db = x;
      return new Promise((ok, no) => {
        let est1 = false,
          est2 = false;
        const otpiski = [],
          sboj = () => {
            otpiski.forEach((f) => f());
            gotova = null;
            no(beda('База отключилась. Попробуй ещё раз.', 'svjaz'));
          },
          vse = () => est1 && est2 && ok(true);
        otpiski.push(
          db.doc(NASTR).onSnapshot((s) => {
            cfg = s.exists ? s.data().j : null;
            est1 = est1 || !s.metadata.fromCache;
            vse();
          }, sboj),
          db.collection('igroki').onSnapshot((s) => {
            uch = new Map(s.docs.map((d) => [d.id, d.data()]));
            est2 = est2 || !s.metadata.fromCache;
            vse();
          }, sboj),
        );
      });
    });
    gotova = gotova.then(async (est) => {
      if (est) await perenos().catch(() => {});
      return est;
    });
    gotova.catch(() => {
      gotova = null;
    });
    return gotova;
  };

  // ---------------------------------------------------------------- участник ↔ документ
  // p — профиль, d1…d14 — то, что пишет сам участник, prav — правки администратора. Так одновременные записи не мешают друг другу.
  const chast = (x, adm) => {
    const o = {};
    for (const k in x || {}) if (D.POLJA_ADM.includes(k) === adm) o[k] = x[k];
    return o;
  };
  const tekst = (o) => (Object.keys(o).length ? JSON.stringify(o) : '');
  const sobrat = (f) => {
    const u = json(f.p),
      prav = json(f.prav) || {};
    if (!u) return null;
    u.dni = {};
    for (let d = 1; d <= 14; d++) {
      const x = json(f['d' + d]);
      if (x || prav[d]) u.dni[d] = Object.assign({}, x, prav[d]);
    }
    return u;
  };
  const profil = (u) => JSON.stringify(Object.assign({}, u, { dni: undefined }));
  const pravki = (u) => {
    const o = {};
    for (const d in u.dni) {
      const a = chast(u.dni[d], true);
      if (Object.keys(a).length) o[d] = a;
    }
    return tekst(o);
  };
  const celikom = (u) => {
    const f = { p: profil(u), prav: pravki(u) };
    for (let d = 1; d <= 14; d++) f['d' + d] = tekst(chast(u.dni[d], false));
    return f;
  };

  // ---------------------------------------------------------------- хранилище для движка
  // Движок работает без ожидания: он читает и меняет копию в памяти, а список записей потом уходит в базу.
  const hranilishche = (zapisi) => {
    const uchastnik = (id, f, vse) => {
      const bylo = uch.get(id);
      if (f) uch.set(id, vse ? f : Object.assign({}, bylo, f));
      else uch.delete(id);
      zapisi.push({ put: 'igroki/' + id, f, vse, nazad: () => (bylo ? uch.set(id, bylo) : uch.delete(id)) });
    };
    const odin = (id) => (uch.has(id) ? sobrat(uch.get(id)) : null),
      vse = () => Array.from(uch.keys(), odin).filter(Boolean);
    return {
      cfg: () => json(cfg) || { tz: -new Date().getTimezoneOffset() },
      setCfg(c) {
        const bylo = cfg;
        cfg = JSON.stringify(c);
        zapisi.push({
          put: NASTR,
          f: { j: cfg },
          vse: true,
          nazad: () => {
            cfg = bylo;
          },
        });
      },
      vse,
      odin,
      poImeni: (n) => vse().find((u) => u.norm === n) || null,
      zapis(u, d, chto) {
        if (d === 'vse' || !uch.has(u.id)) uchastnik(u.id, celikom(u), true);
        else if (d === undefined) uchastnik(u.id, { p: profil(u) });
        else {
          const f = {};
          if (chto !== 'adm') f['d' + d] = tekst(chast(u.dni[d], false));
          if (chto !== 'sam') f.prav = pravki(u);
          uchastnik(u.id, f);
        }
      },
      udalit: (id) => uchastnik(id, null),
    };
  };

  // ---------------------------------------------------------------- запись
  const ocher = {}; // в один документ пишем строго по очереди
  const zapisat = (z) => {
    const delo = async () => {
      for (let i = 1; ; i++) {
        try {
          const dok = db.doc(z.put);
          if (!z.f) await dok.delete();
          else if (z.vse) await dok.set(z.f);
          else await dok.update(z.f);
          return;
        } catch (e) {
          if (i < 4 && (e.code === 'unavailable' || e.code === 'resource_exhausted')) {
            await zhdat(600 * i + Math.random() * 600);
            continue;
          }
          z.nazad();
          if (e.code === 'invalid_argument')
            throw beda('Эту страницу вам открыли только для просмотра. Чтобы решать, нужно право менять данные.', 'prava');
          if (e.code === 'quota_exceeded') throw beda('База заполнена. Администратору: удалите лишних участников.', 'mesto');
          throw beda('Нет связи с базой. Проверь интернет.', 'svjaz');
        }
      }
    };
    const p = (ocher[z.put] || Promise.resolve()).then(delo);
    ocher[z.put] = p.catch(() => {});
    return p;
  };

  // Раньше эта страница хранила игру в памяти браузера. Если база ещё пустая, переносим участников и настройки сюда.
  const perenos = async () => {
    const st = M.hran,
      starye = st.vse();
    if (cfg || uch.size || !starye.length) return;
    const zapisi = [],
      h = hranilishche(zapisi);
    h.setCfg(st.cfg());
    starye.forEach((u) => h.zapis(u, 'vse'));
    await Promise.all(zapisi.map(zapisat));
  };

  // запрос к игре; false — базы нет, играем в памяти браузера
  M.baza = async (sreda, r) => {
    const est = await Promise.race([
      podkljuchit(),
      zhdat(15000).then(() => {
        throw beda('База не отвечает. Подожди немного и попробуй ещё раз.', 'svjaz');
      }),
    ]);
    if (!est) return false;
    const zapisi = [],
      o = JSON.stringify(D.zapros(Object.assign({ store: hranilishche(zapisi) }, sreda), r));
    await Promise.all(zapisi.map(zapisat));
    return JSON.parse(o);
  };
})();
