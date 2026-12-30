/* Движок игры «Пентагон + 1».
   Один и тот же файл работает в браузере, в Google Apps Script и в проверках на Node.
   Здесь правила: когда открыт листочек, когда дедлайн, сколько баллов, кто что может менять.
   Ответов в этом файле нет: они приходят в env.tajny. */
var Dvizhok = (function () {
  'use strict';
  var DNEJ = 14,
    CHAS = 3600000,
    SUTKI = 24 * CHAS;
  var ZVERI = [
    'owl',
    'bear',
    'cat',
    'mouse',
    'penguin',
    'koala',
    'marmot',
    'panda',
    'sheep',
    'elephant',
    'wolf',
    'squirrel',
    'hippo',
    'pig',
    'rhino',
    'sloth',
    'chicken',
    'anteater',
    'coati',
    'bat',
  ];

  // ------------------------------------------------------------------ настройки
  function poUmolchaniju() {
    return {
      nazv: 'Пентагон + 1',
      objav: '',
      dl: { rezhim: 'posle', chasov: 24, dnej: 1, vremja: '20:00' },
      otkr: { rezhim: 'podrjad', start: '' },
      ball: { zv: [10, 20, 30], podsk: 20, bonus: 10 },
      vhod: { kod: false, novye: true, spisok: true },
      rejting: { vsem: true },
      tz: 240,
      dni: {},
    };
  }
  function slit(a, b) {
    // b поверх a, только известные ключи
    var r = {},
      k;
    for (k in a) {
      if (b && b[k] !== undefined && b[k] !== null) {
        if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) && k !== 'dni') r[k] = slit(a[k], b[k]);
        else if (Array.isArray(a[k]) ? Array.isArray(b[k]) && b[k].length === a[k].length : typeof b[k] === typeof a[k])
          r[k] = b[k];
        else r[k] = a[k];
      } else r[k] = a[k];
    }
    return r;
  }
  function celoe(x, lo, hi, d) {
    x = Math.round(Number(x));
    return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;
  }
  function vremjaMin(s) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
    return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
  }
  function dataTs(s, tz) {
    // «2027-01-08» -> полночь этого дня в поясе tz
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) - tz * 60000 : null;
  }
  function proverCfg(c) {
    var d = poUmolchaniju(),
      r = slit(d, c || {});
    if (['posle', 'kalendar'].indexOf(r.dl.rezhim) < 0) r.dl.rezhim = d.dl.rezhim;
    if (['podrjad', 'nadrugojden', 'kalendar', 'vse'].indexOf(r.otkr.rezhim) < 0) r.otkr.rezhim = d.otkr.rezhim;
    r.dl.chasov = celoe(r.dl.chasov, 0, 24 * 30, 24);
    r.dl.dnej = celoe(r.dl.dnej, 0, 30, 1);
    if (vremjaMin(r.dl.vremja) === null) r.dl.vremja = d.dl.vremja;
    if (dataTs(r.otkr.start, 0) === null) r.otkr.start = '';
    r.ball.zv = r.ball.zv.map(function (x, i) {
      return celoe(x, 0, 1000, d.ball.zv[i]);
    });
    r.ball.podsk = celoe(r.ball.podsk, 0, 100, 20);
    r.ball.bonus = celoe(r.ball.bonus, 0, 1000, 10);
    r.tz = celoe(r.tz, -720, 840, 240);
    r.nazv = String(r.nazv).slice(0, 60) || d.nazv;
    if (r.nazv === 'Четырнадцать листочков') r.nazv = d.nazv; // так сайт назывался раньше
    r.objav = String(r.objav).slice(0, 400);
    var dni = {},
      src = (c && c.dni) || {};
    for (var n = 1; n <= DNEJ; n++) {
      var x = src[n];
      if (!x) continue;
      var y = {};
      if (x.otkr === 'da' || x.otkr === 'net') y.otkr = x.otkr;
      if (x.dl > 0) y.dl = Math.round(+x.dl);
      if (x.urok) y.urok = true;
      if (Object.keys(y).length) dni[n] = y;
    }
    r.dni = dni;
    return r;
  }

  // ------------------------------------------------------------------ мелочи
  function norm(s) {
    return String(s || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace(/ё/g, 'е');
  }
  function chistImja(s) {
    return String(s || '')
      .replace(/[\u0000-\u001f<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[=+@'"\-\s]+/, '')
      .slice(0, 24)
      .trim();
  }
  function chisloIz(s) {
    if (typeof s === 'number') return s;
    s = String(s === null || s === undefined ? '' : s)
      .replace(/[\s\u00a0\u202f]/g, '')
      .replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  function pusto(x) {
    return x === null || x === undefined || x === '';
  }
  function oshibka(kod, msg) {
    var e = new Error(msg);
    e.kod = kod;
    return e;
  }
  function sha256(str) {
    var K = sha256.K,
      H,
      i,
      j;
    if (!K) {
      K = sha256.K = [];
      H = sha256.H = [];
      var n = 2,
        isP;
      while (K.length < 64) {
        isP = true;
        for (i = 2; i * i <= n; i++)
          if (n % i === 0) {
            isP = false;
            break;
          }
        if (isP) {
          if (H.length < 8) H.push((Math.pow(n, 0.5) * 4294967296) | 0);
          K.push((Math.pow(n, 1 / 3) * 4294967296) | 0);
        }
        n++;
      }
    }
    H = sha256.H.slice();
    var b = [];
    encodeURIComponent(str).replace(/%([0-9A-F]{2})|([^%])/g, function (m, x, ch) {
      b.push(x ? parseInt(x, 16) : ch.charCodeAt(0));
      return '';
    });
    var L = b.length * 8;
    b.push(128);
    while (b.length % 64 !== 56) b.push(0);
    for (i = 7; i >= 0; i--) b.push(Math.floor(L / Math.pow(2, 8 * i)) & 255);
    for (i = 0; i < b.length; i += 64) {
      var w = [],
        a = H.slice();
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = (b[i + 4 * j] << 24) | (b[i + 4 * j + 1] << 16) | (b[i + 4 * j + 2] << 8) | b[i + 4 * j + 3];
        else {
          var x = w[j - 15],
            y = w[j - 2];
          w[j] =
            (w[j - 16] +
              w[j - 7] +
              (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) +
              (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) |
            0;
        }
        var e = a[4],
          A = a[0];
        var t1 =
          (a[7] +
            (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) +
            ((e & a[5]) ^ (~e & a[6])) +
            K[j] +
            w[j]) |
          0;
        var t2 =
          ((((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10))) +
            ((A & a[1]) ^ (A & a[2]) ^ (a[1] & a[2]))) |
          0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (x) {
      return ('00000000' + (x >>> 0).toString(16)).slice(-8);
    }).join('');
  }

  // ------------------------------------------------------------------ клетчатые фигуры
  function figura(s) {
    // «##./###» -> {r, c, est:[bool]}
    var rows = s.split('/'),
      c = rows[0].length,
      est = [];
    rows.forEach(function (x) {
      x.split('').forEach(function (ch) {
        est.push(ch !== '.');
      });
    });
    return { r: rows.length, c: c, est: est, n: est.filter(Boolean).length };
  }
  function svjazno(set, c) {
    // set — список номеров клеток поля шириной c
    if (!set.length) return false;
    var S = {},
      st = [set[0]],
      k = 0;
    set.forEach(function (x) {
      S[x] = 1;
    });
    S[set[0]] = 2;
    while (st.length) {
      var x = st.pop();
      k++;
      [
        [x - c, true],
        [x + c, true],
        [x - 1, x % c > 0],
        [x + 1, x % c < c - 1],
      ].forEach(function (q) {
        if (q[1] && S[q[0]] === 1) {
          S[q[0]] = 2;
          st.push(q[0]);
        }
      });
    }
    return k === set.length;
  }
  var SIM = [
    [1, 0, 0, 1],
    [0, -1, 1, 0],
    [-1, 0, 0, -1],
    [0, 1, -1, 0],
    [1, 0, 0, -1],
    [-1, 0, 0, 1],
    [0, 1, 1, 0],
    [0, -1, -1, 0],
  ];
  function vid(set, c) {
    // форма с точностью до сдвига, поворота и переворота
    var best = null;
    SIM.forEach(function (m) {
      var q = set.map(function (x) {
        var i = Math.floor(x / c),
          j = x % c;
        return [m[0] * i + m[1] * j, m[2] * i + m[3] * j];
      });
      var a = Math.min.apply(
          null,
          q.map(function (t) {
            return t[0];
          }),
        ),
        b = Math.min.apply(
          null,
          q.map(function (t) {
            return t[1];
          }),
        );
      var s = q
        .map(function (t) {
          return (t[0] - a) * 100 + t[1] - b;
        })
        .sort(function (x, y) {
          return x - y;
        })
        .join(',');
      if (best === null || s < best) best = s;
    });
    return best;
  }
  function chasti(fig, k, col) {
    // цвета клеток (1..k, 0 — пусто) по порядку клеток фигуры -> списки клеток
    var out = [],
      i = 0;
    for (var q = 0; q < k; q++) out.push([]);
    fig.est.forEach(function (e, x) {
      if (e) {
        var v = col[i++];
        if (v >= 1 && v <= k) out[v - 1].push(x);
      }
    });
    return out;
  }
  function razrez(p, col) {
    // проверка одного разрезания
    var F = figura(p.fig);
    if (!col || !col.length) return { ok: false, t: '' };
    var P = chasti(F, p.k, col),
      left =
        F.n -
        P.reduce(function (s, x) {
          return s + x.length;
        }, 0);
    if (left > 0) return { ok: false, left: left, t: '' };
    for (var i = 0; i < p.k; i++) if (!P[i].length) return { ok: false, t: 'Частей должно быть ' + p.k + '.' };
    for (i = 0; i < p.k; i++) if (!svjazno(P[i], F.c)) return { ok: false, t: 'Одна из частей распалась на куски.' };
    for (i = 1; i < p.k; i++) if (P[i].length !== P[0].length) return { ok: false, t: 'В частях разное число клеток.' };
    var v = vid(P[0], F.c);
    for (i = 1; i < p.k; i++)
      if (vid(P[i], F.c) !== v) return { ok: false, t: 'Клеток поровну, но части не совпадут при наложении.' };
    return { ok: true, t: 'Получилось! Части равны.' };
  }
  function kanon(p, col) {
    // вид разрезания с точностью до симметрий листа и перекраски
    var F = figura(p.fig),
      full = [],
      i = 0,
      best = null;
    F.est.forEach(function (e) {
      full.push(e ? col[i++] : 0);
    });
    SIM.forEach(function (m) {
      var pts = [],
        a = 1e9,
        b = 1e9;
      full.forEach(function (v, x) {
        var r = Math.floor(x / F.c),
          c = x % F.c,
          y = m[0] * r + m[1] * c,
          z = m[2] * r + m[3] * c;
        pts.push([y, z, v]);
        a = Math.min(a, y);
        b = Math.min(b, z);
      });
      pts.sort(function (s, t) {
        return s[0] - t[0] || s[1] - t[1];
      });
      var mp = {},
        k = 0,
        s =
          pts
            .map(function (t) {
              if (!t[2]) return '.';
              if (!mp[t[2]]) mp[t[2]] = ++k;
              return mp[t[2]];
            })
            .join('') +
          '|' +
          (pts[pts.length - 1][0] - a);
      if (best === null || s < best) best = s;
    });
    return best;
  }
  function perimetr(set, c) {
    var S = {},
      n = 0;
    set.forEach(function (x) {
      S[x] = 1;
    });
    set.forEach(function (x) {
      if (!S[x - c]) n++;
      if (!S[x + c]) n++;
      if (x % c === 0 || !S[x - 1]) n++;
      if (x % c === c - 1 || !S[x + 1]) n++;
    });
    return n;
  }

  // ------------------------------------------------------------------ весы
  function sluchai(p) {
    // все расклады фальшивых монет: списки номеров
    var o = [],
      i,
      j,
      k;
    if (p.sc === 'odna') for (i = 0; i < p.n; i++) o.push([i]);
    if (p.sc === 'para') for (i = 0; i + 1 < p.n; i++) o.push([i, i + 1]);
    if (p.sc === 'cherez') for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) for (k = j + 1; k < 6; k++) o.push([i, j, k]);
    return o;
  }
  function godno(w) {
    if (!w || !w.l || !w.r || !w.l.length || w.l.length !== w.r.length) return false;
    var S = {};
    return w.l.concat(w.r).every(function (x) {
      if (S[x]) return false;
      return (S[x] = 1);
    });
  }
  function vesy(w, fals, tjazh) {
    // 'l' — легче левая, 'r' — легче правая, 'e' — поровну; tjazh: фальшивые тяжелее
    var a = 0,
      b = 0;
    w.l.forEach(function (x) {
      if (fals.indexOf(x) >= 0) a++;
    });
    w.r.forEach(function (x) {
      if (fals.indexOf(x) >= 0) b++;
    });
    return a === b ? 'e' : a > b !== !!tjazh ? 'l' : 'r';
  }
  function kuchki(p, v) {
    // дерево взвешиваний -> какие случаи остались под каждым ответом
    var W = (v && v.w) || {},
      G = { '': sluchai(p) },
      f = {};
    if (!godno(W[''])) return G;
    G[''].forEach(function (s) {
      var o = vesy(W[''], s);
      (G[o] = G[o] || []).push(s);
    });
    if (p.depth === 2)
      ['l', 'e', 'r'].forEach(function (o) {
        if (!G[o] || !godno(W[o])) return;
        G[o].forEach(function (s) {
          var q = o + vesy(W[o], s);
          (G[q] = G[q] || []).push(s);
          f[o] = 1;
        });
      });
    G.gotovo = f;
    return G;
  }
  function vesyItog(p, v) {
    var W = (v && v.w) || {},
      all = sluchai(p),
      ok = 0;
    if (p.sc === 'cherez') {
      if (!godno(W[1]) || !godno(W[2])) return { ok: false, f: 0, t: '' };
      var A = {},
        B = {};
      all.forEach(function (s) {
        var alt = s.join('') === '024' || s.join('') === '135';
        [0, 1].forEach(function (h) {
          (alt ? A : B)[vesy(W[1], s, h) + vesy(W[2], s, h)] = 1;
        });
      });
      var bad = Object.keys(A).some(function (k) {
        return B[k];
      });
      return bad
        ? { ok: false, f: 0, t: 'Не выходит: есть расклад без чередования, при котором весы ответят так же.' }
        : { ok: true, f: 1, t: 'Получилось! По двум ответам весов всё ясно.' };
    }
    if (!godno(W[''])) return { ok: false, f: 0, t: '' };
    var G = kuchki(p, v),
      leafOk = true,
      worst = 0;
    ['l', 'e', 'r'].forEach(function (o) {
      var g = G[o] || [],
        parts = [g];
      if (p.depth === 2 && g.length > 1)
        parts = godno(W[o])
          ? ['l', 'e', 'r'].map(function (q) {
              return G[o + q] || [];
            })
          : [g];
      parts.forEach(function (x) {
        if (x.length === 1) ok++;
        worst = Math.max(worst, x.length);
      });
    });
    if (p.leaf)
      ['l', 'e', 'r'].forEach(function (o) {
        var g = G[o] || [];
        if (g.length === 1 && (!v.leaf || v.leaf[o] !== g[0][0])) leafOk = false;
      });
    if (ok === all.length)
      return leafOk
        ? { ok: true, f: 1, t: 'Получилось! В любом случае фальшивая монета найдена.' }
        : { ok: false, f: 0.5, t: 'Взвешивание хорошее. Допиши, какая монета фальшивая в каждом случае.' };
    var ready =
      p.depth === 1 ||
      ['l', 'e', 'r'].every(function (o) {
        return (G[o] || []).length <= 1 || godno(W[o]);
      });
    return {
      ok: false,
      f: (0.4 * ok) / all.length,
      t: ready
        ? 'Пока не всегда: бывает ответ весов, после которого остаются ' +
          worst +
          ' ' +
          slovo(worst, 'вариант', 'варианта', 'вариантов') +
          '.'
        : '',
    };
  }
  function slovo(n, a, b, c) {
    n = Math.abs(n) % 100;
    var m = n % 10;
    return n > 10 && n < 20 ? c : m === 1 ? a : m > 1 && m < 5 ? b : c;
  }

  // ------------------------------------------------------------------ пробы парами (батарейки, шары)
  function sochet(n, k) {
    var o = [];
    (function go(i, a) {
      if (a.length === k) {
        o.push(a);
        return;
      }
      for (var j = i; j < n; j++) go(j + 1, a.concat(j));
    })(0, []);
    return o;
  }
  function parami(p, v) {
    var T = (v || []).filter(function (t) {
      return t && t.length === 2 && t[0] !== t[1];
    });
    if (!T.length) return { ok: false, t: '' };
    var left = sochet(p.n, p.good).filter(function (g) {
      return !T.some(function (t) {
        return g.indexOf(t[0]) >= 0 && g.indexOf(t[1]) >= 0;
      });
    });
    if (T.length > p.max) return { ok: false, t: 'Проб больше, чем разрешено.' };
    if (!left.length) return { ok: true, t: 'Получилось! Какая-нибудь из проб обязательно сработает.' };
    if (p.mode === 'znat') {
      var sure = [];
      for (var i = 0; i < p.n; i++)
        if (
          left.every(function (g) {
            return g.indexOf(i) >= 0;
          })
        )
          sure.push(i + 1);
      if (sure.length >= 2)
        return {
          ok: true,
          t: 'Получилось! Если ни одна проба не сработает, подойдут ' + sure[0] + ' и ' + sure[1] + '.',
          par: sure.slice(0, 2),
        };
    }
    return {
      ok: false,
      left: left.length,
      t: T.length === p.max ? 'Пока не всегда: все пробы могут не сработать, и пара останется неизвестной.' : '',
    };
  }

  // ------------------------------------------------------------------ игра в шишки
  function proigrysh(n, hody) {
    // true — позиция проигрышная для того, кто ходит
    var P = [];
    for (var i = 0; i <= n; i++)
      P[i] = !hody.some(function (h) {
        return h <= i && P[i - h];
      });
    return P;
  }
  function hodBelki(n, hody, sluch) {
    var P = proigrysh(n, hody),
      ok = hody.filter(function (h) {
        return h <= n;
      }),
      win = ok.filter(function (h) {
        return P[n - h];
      });
    if (!ok.length) return 0;
    return win.length ? win[Math.floor(sluch() * win.length)] : ok[Math.floor(sluch() * ok.length)];
  }
  function partija(p, v) {
    // проверка записи партии: ребёнок сделал последний ход против безошибочной белки
    if (!v || !v.log || !v.log.length) return false;
    var n = p.n,
      P = proigrysh(p.n, p.hody),
      who = v.first ? 1 : 0;
    for (var i = 0; i < v.log.length; i++) {
      var h = v.log[i];
      if (p.hody.indexOf(h) < 0 || h > n) return false;
      if (who === 1 && !P[n] && !P[n - h]) return false;
      n -= h;
      who = 1 - who;
    }
    return (
      who === 1 &&
      !p.hody.some(function (h) {
        return h <= n;
      })
    );
  }

  // ------------------------------------------------------------------ доска с перекраской
  function doska(p) {
    var o = [];
    for (var i = 0; i < p.r * p.c; i++) o.push(p.start === 'shah' ? ((Math.floor(i / p.c) + (i % p.c)) % 2 === 0 ? 1 : 0) : 0);
    return o;
  }
  function hodGoden(p, m) {
    if (!m || m.length !== (p.shape === 'L' ? 3 : 2)) return false;
    var R = m.map(function (x) {
        return Math.floor(x / p.c);
      }),
      C = m.map(function (x) {
        return x % p.c;
      });
    var dr = Math.max.apply(null, R) - Math.min.apply(null, R),
      dc = Math.max.apply(null, C) - Math.min.apply(null, C);
    if (
      m.some(function (x, i) {
        return x < 0 || x >= p.r * p.c || m.indexOf(x) !== i;
      })
    )
      return false;
    return p.shape === 'L' ? dr === 1 && dc === 1 : dr + dc === 1;
  }
  function posle(p, v) {
    var b = doska(p);
    (v || []).forEach(function (m) {
      if (hodGoden(p, m))
        m.forEach(function (x) {
          b[x] = 1 - b[x];
        });
    });
    return b;
  }
  function pokraska(p, v) {
    var M = v || [],
      b = posle(p, M),
      s = doska(p),
      ok;
    if (
      !M.length ||
      !M.every(function (m) {
        return hodGoden(p, m);
      })
    )
      return { ok: false, t: '' };
    ok =
      p.goal === 'bel'
        ? b.every(function (x) {
            return !x;
          })
        : b.every(function (x, i) {
            return (x !== s[i]) === (i === p.target);
          });
    if (ok && p.max && M.length > p.max) return { ok: false, t: 'Доска готова, но ходов больше, чем разрешено.' };
    if (!ok && p.max && M.length >= p.max)
      return { ok: false, t: 'Ходы закончились, а доска ещё не готова. Отмени ход или начни заново.' };
    return ok ? { ok: true, t: 'Получилось! Ходов: ' + M.length + '.' } : { ok: false, t: '' };
  }

  // ------------------------------------------------------------------ проверка ответов: доля от 0 до 1
  function mnozh(a, v) {
    var V = (v || []).map(chisloIz).filter(function (x) {
        return x === x;
      }),
      U = V.filter(function (x, i) {
        return V.indexOf(x) === i;
      });
    var hit = U.filter(function (x) {
      return a.indexOf(x) >= 0;
    }).length;
    return Math.max(0, hit - (U.length - hit)) / a.length;
  }
  function doljaPolej(a, v) {
    var k = 0;
    a.forEach(function (x, i) {
      if (v && !pusto(v[i]) && chisloIz(v[i]) === x) k++;
    });
    return k / a.length;
  }
  function rjad(p, v) {
    return (
      v &&
      p.cards.length === v.length &&
      p.cards.every(function (c) {
        return v.indexOf(c) >= 0;
      })
    );
  }
  function trojkiNechet(v) {
    for (var i = 0; i + 2 < v.length; i++) if ((v[i] + v[i + 1] + v[i + 2]) % 2 === 0) return false;
    return true;
  }
  function ulov(p, v) {
    var V = (v || []).map(chisloIz),
      s = V.reduce(function (a, b) {
        return a + b;
      }, 0);
    if (
      V.length !== p.n ||
      V.some(function (x) {
        return !(x >= 0) || x % 1;
      })
    )
      return { ok: false, t: '' };
    if (
      V.some(function (x, i) {
        return V.indexOf(x) !== i;
      })
    )
      return { ok: false, t: 'Уловы должны быть разными.' };
    var S = V.slice().sort(function (a, b) {
      return a - b;
    });
    if (S[0] + S[1] + S[2] < p.tri)
      return {
        ok: false,
        t: 'Трое с самым маленьким уловом поймали только ' + (S[0] + S[1] + S[2]) + ', а нужно не меньше ' + p.tri + '.',
      };
    return { ok: true, sum: s, t: 'Условие выполнено. Всего рыбок: ' + s + '. А меньше можно?' };
  }
  function kopilka(p, v) {
    // разные верные наборы монет
    var S = {};
    (v || []).forEach(function (w) {
      if (
        w &&
        w.length === p.mon.length &&
        w.every(function (x) {
          return x >= 0 && x % 1 === 0;
        }) &&
        w.reduce(function (s, x, i) {
          return s + x * p.mon[i];
        }, 0) === p.sum
      )
        S[w.join()] = 1;
    });
    return Object.keys(S).length;
  }
  function sahar(p, v) {
    // взвешивания сахара -> кучи
    var K = [p.all],
      ok = true;
    (v || []).forEach(function (o) {
      var x = K[o.p];
      if (x === undefined || (o.g && x < p.gir)) {
        ok = false;
        return;
      }
      K.splice(o.p, 1);
      if (o.g) K.push((x - p.gir) / 2, (x + p.gir) / 2);
      else K.push(x / 2, x / 2);
    });
    return {
      kuchi: K,
      ok: ok && (v || []).length > 0 && (v || []).length <= p.max && K.indexOf(p.need_kg) >= 0,
      n: (v || []).length,
    };
  }
  function ukladka(p, v) {
    var S = {},
      ok = (v || []).every(function (t) {
        if (!t || t.length !== 2 || S[t[0]] || S[t[1]]) return false;
        S[t[0]] = S[t[1]] = 1;
        var d = Math.abs(t[0] - t[1]);
        return d === p.c || (d === 1 && Math.floor(t[0] / p.c) === Math.floor(t[1] / p.c));
      });
    return ok ? (v || []).length : 0;
  }
  function put(p, v) {
    var need = p.r * p.c - p.holes.length,
      V = v || [];
    function sosed(a, b) {
      var d = Math.abs(a - b);
      return d === p.c || (d === 1 && Math.floor(a / p.c) === Math.floor(b / p.c));
    }
    if (
      V.some(function (x, i) {
        return p.holes.indexOf(x) >= 0 || V.indexOf(x) !== i || (i && !sosed(x, V[i - 1]));
      })
    )
      return { ok: false, t: '' };
    if (V.length < need) return { ok: false, left: need - V.length, t: '' };
    return sosed(V[0], V[V.length - 1])
      ? { ok: true, t: 'Получилось! Путь замкнулся.' }
      : { ok: false, t: 'Все клетки пройдены, но до начала одним ходом не вернуться.' };
  }
  function figury2(p, v) {
    var A = (v && v[0]) || [],
      B = (v && v[1]) || [],
      o = { s: [A.length, B.length], p: [perimetr(A, p.c), perimetr(B, p.c)] };
    if (!A.length || !B.length) {
      o.ok = false;
      o.t = '';
      return o;
    }
    if (!svjazno(A, p.c) || !svjazno(B, p.c)) {
      o.ok = false;
      o.t = 'Каждая фигура должна быть цельной.';
      return o;
    }
    o.ok = (o.s[1] === 2 * o.s[0] && o.p[1] === 2 * o.p[0]) || (o.s[0] === 2 * o.s[1] && o.p[0] === 2 * o.p[1]);
    o.t = o.ok ? 'Получилось! И площадь, и периметр вдвое больше.' : '';
    return o;
  }
  var CHECK = {
    rows: function (p, a, v) {
      var k = 0;
      a.forEach(function (x, i) {
        if (v && v[i] === x) k++;
      });
      return p.strict ? (k === a.length ? 1 : 0) : k / a.length;
    },
    choice: function (p, a, v) {
      return v === a ? 1 : 0;
    },
    why: function (p, a, v) {
      return v === a ? 1 : 0;
    },
    multi: function (p, a, v) {
      var f = mnozh(a, v);
      return p.strict ? (f === 1 ? 1 : 0) : f;
    },
    set: function (p, a, v) {
      return mnozh(a, v);
    },
    num: function (p, a, v) {
      var x = pusto(v) ? NaN : chisloIz(v);
      return (Array.isArray(a) ? a.indexOf(x) >= 0 : x === a) ? 1 : 0;
    },
    nums: function (p, a, v) {
      return doljaPolej(a, v);
    },
    gaps: function (p, a, v) {
      return doljaPolej(a, v);
    },
    order: function (p, a, v) {
      if (!rjad(p, v)) return 0;
      if (p.check === 'odd3') return trojkiNechet(v) ? 1 : 0;
      return v.join() === a.join() ? 1 : 0;
    },
    cut: function (p, a, v) {
      if (!v) return 0;
      if (!p.ways) return razrez(p, v.cur).ok ? 1 : 0;
      var S = {};
      (v.ways || []).forEach(function (w) {
        if (razrez(p, w).ok) S[kanon(p, w)] = 1;
      });
      return Math.min(1, Object.keys(S).length / p.ways);
    },
    weigh: function (p, a, v) {
      return vesyItog(p, v).f;
    },
    pairs: function (p, a, v) {
      return parami(p, v).ok ? 1 : 0;
    },
    strip: function (p, a, v) {
      var e = 0;
      for (var i = 0; i <= p.to; i++) if (p.dano.indexOf(i) < 0 && (v && v[i]) !== (a.indexOf(i) >= 0 ? 1 : 2)) e++;
      return e === 0 ? 1 : e <= 2 ? 0.6 : e <= 4 ? 0.3 : 0;
    },
    nim: function (p, a, v) {
      return partija(p, v) ? 1 : 0;
    },
    paint: function (p, a, v) {
      return pokraska(p, v).ok ? 1 : 0;
    },
    path: function (p, a, v) {
      return put(p, v).ok ? 1 : 0;
    },
    shapes: function (p, a, v) {
      return figury2(p, v).ok ? 1 : 0;
    },
    tiles: function (p, a, v) {
      var n = ukladka(p, v);
      return n >= a ? 1 : n === a - 1 ? 0.5 : n === a - 2 ? 0.25 : 0;
    },
    seq: function (p, a, v) {
      var u = ulov(p, v);
      return !u.ok ? 0 : u.sum === a ? 1 : 0.4;
    },
    ways: function (p, a, v) {
      return Math.min(1, kopilka(p, v) / a);
    },
    point: function (p, a, v) {
      return pusto(v) ? 0 : Math.abs(v - a) <= p.tol ? 1 : 0;
    },
    date: function (p, a, v) {
      return v && +v[0] === a[0] && +v[1] === a[1] ? 1 : 0;
    },
    sahar: function (p, a, v) {
      return sahar(p, v).ok ? 1 : 0;
    },
  };
  // Приводит ответ к ожидаемому виду. Всё лишнее и испорченное превращается в null, чтобы одна кривая запись
  // не могла сломать подсчёт баллов и рейтинг.
  function chist(p, v) {
    function cel(x) {
      return typeof x === 'number' && isFinite(x) && x % 1 === 0 && Math.abs(x) < 1e6 ? x : null;
    }
    function cely(a, n) {
      return Array.isArray(a) ? a.slice(0, n).map(cel) : [];
    }
    function plot(a, n) {
      return cely(a, n).filter(function (x) {
        return x !== null;
      });
    }
    function str(x) {
      return typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, 20) : '';
    }
    function stroki(a, n) {
      return Array.isArray(a) ? a.slice(0, n).map(str) : null;
    }
    function spisok(a, n, m) {
      return Array.isArray(a)
        ? a.slice(0, n).map(function (t) {
            return plot(t, m);
          })
        : null;
    }
    if (v === null || v === undefined) return null;
    switch (p.t) {
      case 'choice':
      case 'why':
      case 'point':
        return cel(v);
      case 'num':
        return str(v) || null;
      case 'rows':
        return Array.isArray(v) ? cely(v, p.rows.length) : null;
      case 'nums':
      case 'gaps':
      case 'set':
      case 'seq':
      case 'date':
        return stroki(v, 14);
      case 'multi':
        return Array.isArray(v) ? plot(v, 12) : null;
      case 'order':
        return Array.isArray(v)
          ? p.cards.map(function (c, i) {
              return p.cards.indexOf(v[i]) >= 0 ? v[i] : null;
            })
          : null;
      case 'cut':
        return typeof v === 'object'
          ? Object.assign(
              {
                cur: cely(v.cur, 80).map(function (x) {
                  return x || 0;
                }),
              },
              p.ways ? { ways: spisok(v.ways, 40, 80) || [] } : {},
            )
          : null;
      case 'weigh':
        if (typeof v !== 'object') return null;
        var o = { w: {} };
        ['', 'l', 'e', 'r', '1', '2'].forEach(function (k) {
          var w = v.w && v.w[k];
          if (w) o.w[k] = { l: plot(w.l, 12), r: plot(w.r, 12) };
        });
        if (p.leaf) {
          o.leaf = {};
          ['l', 'e', 'r'].forEach(function (k) {
            var x = v.leaf && cel(v.leaf[k]);
            if (typeof x === 'number') o.leaf[k] = x;
          });
        }
        return o;
      case 'pairs':
      case 'tiles':
        return spisok(v, 40, 2);
      case 'paint':
        return spisok(v, 200, 3);
      case 'shapes':
        return spisok(v, 2, 80);
      case 'ways':
        return spisok(v, 40, 5);
      case 'strip':
        return Array.isArray(v)
          ? cely(v, 60).map(function (x) {
              return x || 0;
            })
          : null;
      case 'path':
        return Array.isArray(v) ? plot(v, 100) : null;
      case 'nim':
        return v && Array.isArray(v.log) ? { first: v.first ? 1 : 0, log: plot(v.log, 200) } : null;
      case 'sahar':
        return Array.isArray(v)
          ? v.slice(0, 10).map(function (x) {
              return { p: cel(x && x.p) || 0, g: x && x.g ? 1 : 0 };
            })
          : null;
    }
    return null;
  }
  // 0 — пусто, 1 — начато, 2 — готово
  function zapolneno(p, v) {
    if (pusto(v)) return 0;
    var k, n;
    switch (p.t) {
      case 'choice':
      case 'why':
        return 2;
      case 'num':
        return pusto(String(v).trim()) ? 0 : 2;
      case 'point':
        return 2;
      case 'rows':
        n = p.rows.length;
        k = v.filter(function (x) {
          return !pusto(x);
        }).length;
        return k === n ? 2 : k ? 1 : 0;
      case 'nums':
      case 'gaps':
        n = p.t === 'nums' ? p.labels.length : (p.text.match(/\{\d\}/g) || []).length;
        k = v.filter(function (x) {
          return !pusto(x);
        }).length;
        return k >= n ? 2 : k ? 1 : 0;
      case 'seq':
        k = v.filter(function (x) {
          return !pusto(x);
        }).length;
        return k === p.n ? 2 : k ? 1 : 0;
      case 'order':
        k = v.filter(function (x) {
          return !pusto(x);
        }).length;
        return k === p.cards.length ? 2 : k ? 1 : 0;
      case 'date':
        return v[0] && v[1] ? 2 : v[0] || v[1] ? 1 : 0;
      case 'multi':
      case 'set':
        return v.length ? 2 : 0;
      case 'cut':
        if (p.ways) return (v.ways || []).length ? 2 : (v.cur || []).some(Boolean) ? 1 : 0;
        return razrez(p, v.cur).ok ? 2 : (v.cur || []).some(Boolean) ? 1 : 0;
      case 'weigh':
        return vesyItog(p, v).ok ? 2 : Object.keys(v.w || {}).length ? 1 : 0;
      case 'pairs':
        return parami(p, v).ok ? 2 : v.length ? 1 : 0;
      case 'strip':
        k = v.filter(Boolean).length;
        return k >= p.to + 1 - p.dano.length ? 2 : k ? 1 : 0;
      case 'nim':
        return partija(p, v) ? 2 : 0;
      case 'paint':
        return pokraska(p, v).ok ? 2 : v.length ? 1 : 0;
      case 'path':
        return put(p, v).ok ? 2 : v.length ? 1 : 0;
      case 'shapes':
        return figury2(p, v).ok ? 2 : (v[0] || []).length + (v[1] || []).length ? 1 : 0;
      case 'tiles':
      case 'ways':
        return v.length ? 2 : 0;
      case 'sahar':
        return sahar(p, v).ok ? 2 : v.length ? 1 : 0;
    }
    return 0;
  }
  function zadZapolneno(z, v) {
    // вся задача: по частям, кроме тренировочных
    var P = z.parts,
      need = 0,
      sum = 0;
    P.forEach(function (p, i) {
      if (p.proba) return;
      need += 2;
      sum += zapolneno(p, v ? v[i] : null);
    });
    return sum === 0 ? 0 : sum >= need ? 2 : 1;
  }
  function dolja(z, v) {
    // доля за задачу и доли по частям; z — с ответами
    var W = 0,
      S = 0,
      ch = z.parts.map(function (p, i) {
        return p.proba ? null : CHECK[p.t](p, p.a, v ? v[i] : null);
      });
    z.parts.forEach(function (p, i) {
      if (p.proba) return;
      var w = p.w || 1,
        f = ch[i];
      if (p.need !== undefined && p.need !== null && ch[p.need] !== 1) f = ch[i] = 0;
      W += w;
      S += w * f;
    });
    return { f: W ? S / W : 0, ch: ch };
  }

  // ------------------------------------------------------------------ дни и дедлайны
  function polnoch(ts, tz) {
    var s = tz * 60000;
    return Math.floor((ts + s) / SUTKI) * SUTKI - s;
  }
  function status(cfg, u, d, now) {
    var ud = (u && u.dni[d]) || {},
      cd = cfg.dni[d] || {},
      start = dataTs(cfg.otkr.start, cfg.tz),
      prev = (u && u.dni[d - 1]) || {},
      r = { d: d, sdan: ud.sdan || null, dl: null, st: 'zakryt', zhdet: null, kogda: null },
      open = false;
    // дедлайн: личный, потом общий на этот день, потом по правилу
    if (ud.dl) r.dl = ud.dl;
    else if (cd.dl) r.dl = cd.dl;
    else if (cfg.dl.rezhim === 'kalendar' && start !== null)
      r.dl = start + (d - 1 + cfg.dl.dnej) * SUTKI + vremjaMin(cfg.dl.vremja) * 60000;
    else if (ud.sdan) r.dl = ud.sdan + cfg.dl.chasov * CHAS;
    if (ud.urok || cd.urok || (r.dl && now >= r.dl)) {
      r.st = 'razbor';
      return r;
    }
    if (ud.sdan) {
      r.st = 'sdan';
      return r;
    }
    if (ud.otkr || ud.t0) open = true;
    else if (cd.otkr === 'da') open = true;
    else if (cd.otkr === 'net') {
      r.zhdet = 'net';
      return r;
    } else if (cfg.otkr.rezhim === 'vse' || (d === 1 && cfg.otkr.rezhim !== 'kalendar')) open = true;
    else if (cfg.otkr.rezhim === 'kalendar') {
      if (start === null) open = true;
      else {
        r.kogda = start + (d - 1) * SUTKI;
        open = now >= r.kogda;
        r.zhdet = 'data';
      }
    } else {
      r.zhdet = 'prev';
      var ps = prev.sdan || (d > 1 && status(cfg, u, d - 1, now).st === 'razbor' ? 1 : null);
      if (ps) {
        if (cfg.otkr.rezhim === 'podrjad' || ps === 1) open = true;
        else {
          r.kogda = polnoch(ps, cfg.tz) + SUTKI;
          r.zhdet = 'data';
          open = now >= r.kogda;
        }
      }
    }
    if (open) {
      r.st = 'otkryt';
      r.zhdet = null;
      r.kogda = null;
    }
    return r;
  }
  function zadachiDnja(T, d) {
    var o = [];
    for (var z = 1; T.zad[d + '-' + z]; z++) o.push(z);
    return o;
  }
  function rezultat(cfg, T, ud, d) {
    ud = ud || {};
    var R = { z: {}, pts: 0, max: 0, zv: 0, baza: 0 };
    zadachiDnja(T, d).forEach(function (z) {
      var q = T.zad[d + '-' + z],
        m = cfg.ball.zv[q.zv - 1],
        x = dolja(q, (ud.ans || {})[z]),
        pod = (ud.pod || []).indexOf(z) >= 0;
      var b = Math.round(m * x.f * (pod ? 1 - cfg.ball.podsk / 100 : 1)),
        bon = Math.min(cfg.ball.bonus, (ud.bon || {})[z] || 0);
      R.z[z] = { f: x.f, ch: x.ch, b: b, max: m, bon: bon, kom: (ud.kom || {})[z] || '', pod: pod };
      R.pts += b + bon;
      R.baza += b;
      R.max += m;
    });
    var p = R.max ? R.baza / R.max : 0;
    R.zv = p >= 0.9 ? 3 : p >= 0.65 ? 2 : p >= 0.35 ? 1 : 0;
    return R;
  }
  function otvecheno(T, ud, d) {
    var k = 0;
    zadachiDnja(T, d).forEach(function (z) {
      if (zadZapolneno(T.zad[d + '-' + z], ((ud || {}).ans || {})[z])) k++;
    });
    return k;
  }

  // ------------------------------------------------------------------ итоги участника
  var UROVNI = [
    [0, 'Пешеход'],
    [150, 'Следопыт'],
    [450, 'Проводник'],
    [850, 'Картограф'],
    [1300, 'Хранитель ленты'],
  ];
  function uroven(pts) {
    var i = 0;
    while (i + 1 < UROVNI.length && pts >= UROVNI[i + 1][0]) i++;
    return {
      n: i + 1,
      t: UROVNI[i][1],
      ot: UROVNI[i][0],
      do_: i + 1 < UROVNI.length ? UROVNI[i + 1][0] : null,
      sled: i + 1 < UROVNI.length ? UROVNI[i + 1][1] : null,
    };
  }
  function itogi(cfg, T, u, now) {
    var I = { pts: u.dop || 0, zv: 0, sdano: 0, razbor: 0, dni: [], zn: [], mesto: 1 },
      R = {},
      S = {};
    for (var d = 1; d <= DNEJ; d++) {
      var s = status(cfg, u, d, now),
        ud = u.dni[d] || {};
      S[d] = s;
      var x = {
        d: d,
        st: s.st,
        dl: s.dl,
        sdan: s.sdan,
        zhdet: s.zhdet,
        kogda: s.kogda,
        otv: otvecheno(T, ud, d),
        vsego: zadachiDnja(T, d).length,
      };
      if (s.sdan) {
        I.sdano++;
        I.mesto = Math.min(DNEJ, Math.max(I.mesto, d + 1));
      }
      if (s.st === 'razbor') {
        R[d] = rezultat(cfg, T, ud, d);
        x.res = { pts: R[d].pts, max: R[d].max, zv: R[d].zv, bon: R[d].pts - R[d].baza };
        x.novyj = !ud.smotrel;
        if (x.otv || s.sdan) {
          I.razbor++;
          I.pts += R[d].pts;
          I.zv += R[d].zv;
        }
        I.mesto = Math.min(DNEJ, Math.max(I.mesto, d + (x.otv || s.sdan ? 1 : 0)));
      }
      I.dni.push(x);
    }
    var zn = I.zn,
      k,
      ok3 = 0,
      best3 = 0,
      last = null,
      days = [];
    for (d = 1; d <= DNEJ; d++) if (S[d].sdan) days.push(polnoch(S[d].sdan, cfg.tz));
    days.sort(function (a, b) {
      return a - b;
    });
    days.forEach(function (t) {
      if (t !== last) {
        ok3 = last !== null && t - last === SUTKI ? ok3 + 1 : 1;
        best3 = Math.max(best3, ok3);
        last = t;
      }
    });
    if (I.sdano >= 1) zn.push('pervyj');
    if (best3 >= 3) zn.push('trojka');
    var chist = false,
      sam = false,
      versh = 0,
      obj = 0;
    for (d in R) {
      var r = R[d],
        u2 = u.dni[d] || {},
        all = true;
      for (k in r.z) {
        if (r.z[k].f < 1) all = false;
        if (r.z[k].bon > 0) obj++;
        if (r.z[k].f === 1 && T.zad[d + '-' + k].rod === 'vershina') versh++;
      }
      if (all) chist = true;
      if (r.zv === 3 && !(u2.pod || []).length) sam = true;
    }
    if (chist) zn.push('chisto');
    if (sam) zn.push('sam');
    if (
      R[3] &&
      [1, 2, 3, 5].every(function (z) {
        return R[3].z[z].f === 1;
      })
    )
      zn.push('vesy');
    if (
      R[4] &&
      [2, 3, 4, 5, 6].every(function (z) {
        return R[4].z[z].f === 1;
      })
    )
      zn.push('nozhnicy');
    if (versh >= 5) zn.push('vershina');
    if (obj >= 5) zn.push('slovo');
    if (S[8].sdan) zn.push('iznanka');
    if (R[7] && R[14] && R[7].zv >= 2 && R[14].zv >= 2) zn.push('matboj');
    if (I.sdano === DNEJ) zn.push('oborot');
    I.ur = uroven(I.pts);
    return I;
  }

  // ------------------------------------------------------------------ запросы
  // День участника состоит из двух частей: свою пишет сам участник, а эти поля — администратор.
  // База хранит части отдельно (третий аргумент zapis: 'sam' или 'adm'), поэтому одновременные записи друг друга не затирают.
  var POLJA_ADM = ['dl', 'urok', 'otkr', 'bon', 'kom'];
  function zaprosy(env) {
    var St = env.store,
      T = env.tajny,
      now = env.now,
      q = {};
    function cfg() {
      return proverCfg(St.cfg());
    }
    function otkrCfg(c) {
      return { nazv: c.nazv, objav: c.objav, dl: c.dl, otkr: c.otkr, ball: c.ball, vhod: c.vhod, rejting: c.rejting, tz: c.tz };
    }
    function kto(r) {
      var m = /^([a-z0-9]+)\.([a-z0-9-]+)$/i.exec(String(r.sid || '')),
        u = m && St.odin(m[1]);
      if (!u || (u.sids || []).indexOf(sha256(m[2])) < 0) throw oshibka('vhod', 'Войди ещё раз.');
      return u;
    }
    function novSid(u) {
      var t = env.kljuch();
      u.sids = (u.sids || []).slice(-5).concat(sha256(t));
      return u.id + '.' + t;
    }
    function den(r) {
      var d = Number(r.d);
      if (!(d >= 1 && d <= DNEJ && d % 1 === 0)) throw oshibka('den', 'Нет такого дня.');
      return d;
    }
    function mojo(c, u) {
      var i = itogi(c, T, u, now);
      i.imja = u.imja;
      i.zver = u.zver;
      i.kod = !!u.kod;
      return i;
    }
    function chistAns(T, d, ans) {
      var o = {};
      zadachiDnja(T, d).forEach(function (z) {
        var v = ans && ans[z];
        if (Array.isArray(v))
          o[z] = T.zad[d + '-' + z].parts.map(function (p, i) {
            return chist(p, v[i]);
          });
      });
      if (JSON.stringify(o).length > 24000) throw oshibka('mnogo', 'Слишком длинный ответ.');
      return o;
    }
    function chistTxt(T, d, txt) {
      var o = {};
      zadachiDnja(T, d).forEach(function (z) {
        var s = txt && txt[z];
        if (typeof s === 'string' && s.trim()) o[z] = s.slice(0, 1500);
      });
      return o;
    }
    function zapisat(c, u, d, r) {
      var s = status(c, u, d, now);
      if (s.st === 'zakryt') throw oshibka('zakryt', 'Этот листочек ещё закрыт.');
      if (s.st === 'razbor') throw oshibka('pozdno', 'Время вышло, разбор уже открыт. Ответы больше не меняются.');
      var ud = (u.dni[d] = u.dni[d] || {});
      if (!ud.t0) ud.t0 = now;
      if (r.ans) ud.ans = chistAns(T, d, r.ans);
      if (r.txt) ud.txt = chistTxt(T, d, r.txt);
      ud.izm = now;
      return ud;
    }
    function pokazDnja(c, u, d) {
      var s = status(c, u, d, now),
        ud = u.dni[d] || {},
        o = {
          d: d,
          st: s.st,
          dl: s.dl,
          sdan: s.sdan,
          zhdet: s.zhdet,
          kogda: s.kogda,
          ans: ud.ans || {},
          txt: ud.txt || {},
          pod: {},
          now: now,
        };
      (ud.pod || []).forEach(function (z) {
        o.pod[z] = T.podsk[d + '-' + z] || '';
      });
      if (s.st === 'razbor') {
        o.kl = T.kl[d];
        o.res = rezultat(c, T, ud, d);
        o.pervyj = !ud.smotrel;
      }
      return o;
    }

    q.privet = function () {
      var c = cfg(),
        o = { now: now, cfg: otkrCfg(c), igroki: [] };
      if (c.vhod.spisok)
        o.igroki = St.vse().map(function (u) {
          return { imja: u.imja, zver: u.zver, kod: !!u.kod };
        });
      return o;
    };
    q.vhod = function (r) {
      var c = cfg(),
        im = chistImja(r.imja),
        n = norm(im);
      if (!n) throw oshibka('imja', 'Напиши своё имя.');
      if (!/[a-zа-я0-9]/.test(n)) throw oshibka('imja', 'В имени должны быть буквы.');
      if (n === 'admin' || n === 'админ') throw oshibka('admin', 'Это вход для администратора.');
      var u = St.poImeni(n);
      if (!u) {
        if (!r.novyj) return { net: true, mozhno: c.vhod.novye, kod: c.vhod.kod };
        if (!c.vhod.novye) throw oshibka('novye', 'Новых участников добавляет администратор.');
        if (c.vhod.kod && !/^\d{4}$/.test(String(r.kod || ''))) throw oshibka('kod', 'Придумай код из четырёх цифр.');
        u = {
          id:
            'u' +
            env
              .kljuch()
              .replace(/[^a-z0-9]/gi, '')
              .slice(0, 11),
          imja: im,
          norm: n,
          zver: ZVERI.indexOf(r.zver) >= 0 ? r.zver : 'owl',
          kod: null,
          sids: [],
          sozdan: now,
          dop: 0,
          dni: {},
        };
        if (/^\d{4}$/.test(String(r.kod || ''))) u.kod = sha256(u.id + r.kod);
      } else if (u.kod) {
        if (pusto(r.kod)) return { nuzhenKod: true, zver: u.zver, imja: u.imja };
        if (u.blok && u.blok > now) throw oshibka('kod', 'Слишком много попыток. Подожди минуту.');
        if (sha256(u.id + r.kod) !== u.kod) {
          u.oshib = (u.oshib || 0) + 1;
          if (u.oshib >= 5) {
            u.oshib = 0;
            u.blok = now + 60000;
          }
          St.zapis(u);
          throw oshibka('kod', 'Код не подошёл.');
        }
        u.oshib = 0;
      } else if (r.proverka) return { est: true, zver: u.zver, imja: u.imja };
      var sid = novSid(u);
      St.zapis(u);
      return { sid: sid, ja: mojo(c, u), now: now, cfg: otkrCfg(c) };
    };
    q.sostojanie = function (r) {
      var c = cfg(),
        u = kto(r),
        o = { now: now, cfg: otkrCfg(c), ja: mojo(c, u), drugie: [] };
      if (c.rejting.vsem)
        o.drugie = St.vse()
          .filter(function (x) {
            return x.id !== u.id;
          })
          .map(function (x) {
            var i = itogi(c, T, x, now);
            return { imja: x.imja, zver: x.zver, mesto: i.mesto };
          });
      return o;
    };
    q.den = function (r) {
      var c = cfg(),
        u = kto(r),
        d = den(r),
        o = pokazDnja(c, u, d);
      if (o.st === 'zakryt') throw oshibka('zakryt', 'Этот листочек ещё закрыт.');
      if (o.st === 'razbor' && !(u.dni[d] || {}).smotrel) {
        (u.dni[d] = u.dni[d] || {}).smotrel = now;
        St.zapis(u, d, 'sam');
      }
      return o;
    };
    q.sohranit = function (r) {
      var c = cfg(),
        u = kto(r),
        d = den(r);
      zapisat(c, u, d, r);
      St.zapis(u, d, 'sam');
      return { ok: true, now: now };
    };
    q.podskazka = function (r) {
      var c = cfg(),
        u = kto(r),
        d = den(r),
        z = celoe(r.z, 1, 9, 0),
        h = T.podsk[d + '-' + z];
      if (!h) throw oshibka('net', 'К этой задаче подсказки нет.');
      var ud = zapisat(c, u, d, {});
      ud.pod = ud.pod || [];
      if (ud.pod.indexOf(z) < 0) ud.pod.push(z);
      St.zapis(u, d, 'sam');
      return { html: h, now: now };
    };
    q.sdat = function (r) {
      var c = cfg(),
        u = kto(r),
        d = den(r),
        ud = zapisat(c, u, d, r);
      if (!otvecheno(T, ud, d)) throw oshibka('pusto', 'Сначала запиши хотя бы один ответ.');
      if (!ud.sdan) ud.sdan = now;
      St.zapis(u, d, 'sam');
      var s = status(c, u, d, now);
      return { now: now, st: s.st, dl: s.dl, sdan: ud.sdan, ja: mojo(c, u) };
    };
    q.rejting = function (r) {
      var c = cfg(),
        ja = null;
      try {
        ja = kto(r);
      } catch (e) {
        ja = null;
      }
      if (!c.rejting.vsem && !(ja || admin(r, true))) throw oshibka('net', 'Рейтинг сейчас скрыт.');
      var L = St.vse().map(function (u) {
        var i = itogi(c, T, u, now);
        return {
          imja: u.imja,
          zver: u.zver,
          pts: i.pts,
          zv: i.zv,
          sdano: i.sdano,
          zhdut: i.sdano - i.razbor > 0 ? i.sdano - i.razbor : 0,
          zn: i.zn.length,
          ur: i.ur.t,
          ja: !!ja && ja.id === u.id,
        };
      });
      if (!c.rejting.vsem)
        L = L.filter(function (x) {
          return x.ja;
        });
      L.sort(function (a, b) {
        return b.pts - a.pts || b.zv - a.zv || b.sdano - a.sdano || (a.imja < b.imja ? -1 : 1);
      });
      L.forEach(function (x, i) {
        x.m = i && L[i - 1].pts === x.pts && L[i - 1].zv === x.zv ? L[i - 1].m : i + 1;
      });
      return { now: now, spisok: L };
    };
    q.profil = function (r) {
      var c = cfg(),
        u = kto(r);
      if (r.zver && ZVERI.indexOf(r.zver) >= 0) u.zver = r.zver;
      if (r.kod !== undefined) {
        if (r.kod === '') u.kod = null;
        else if (/^\d{4}$/.test(String(r.kod))) u.kod = sha256(u.id + r.kod);
        else throw oshibka('kod', 'Код — это четыре цифры.');
      }
      St.zapis(u);
      return { ja: mojo(c, u), now: now };
    };
    q.vyhod = function (r) {
      try {
        var u = kto(r),
          h = sha256(String(r.sid).split('.')[1]);
        u.sids = u.sids.filter(function (x) {
          return x !== h;
        });
        St.zapis(u);
      } catch (e) {
        return { ok: true };
      }
      return { ok: true };
    };

    // ---------------------------------------------------------------- администратор
    function admin(r, tiho) {
      var raw = St.cfg() || {},
        ok = !!r.asid && (raw.asids || []).indexOf(sha256(String(r.asid))) >= 0;
      if (!ok && !tiho) throw oshibka('admin', 'Войдите как администратор.');
      return ok;
    }
    function sohrCfg(c) {
      var raw = St.cfg() || {};
      ['asids', 'aparol', 'aosh', 'ablok'].forEach(function (k) {
        if (raw[k] !== undefined && c[k] === undefined) c[k] = raw[k];
      });
      St.setCfg(c);
    }
    function igrok(r) {
      var u = St.odin(String(r.id || ''));
      if (!u) throw oshibka('net', 'Такого участника нет.');
      return u;
    }
    q['a.est'] = function () {
      return { est: env.parol ? true : !!(St.cfg() || {}).aparol, lokalno: !env.parol };
    };
    q['a.vhod'] = function (r) {
      var raw = St.cfg() || {},
        p = String(r.parol || '');
      if (raw.ablok && raw.ablok > now) throw oshibka('parol', 'Слишком много попыток. Подожди минуту.');
      if (env.parol !== undefined && env.parol !== null) {
        if (env.parol === '' || /^поменяй/i.test(env.parol))
          throw oshibka(
            'parol',
            env.fajl
              ? 'Сначала поменяйте пароль в начале файла ' + env.fajl + ' и запустите программу заново.'
              : 'Сначала поменяйте пароль в начале файла Code.gs и обновите развёртывание.',
          );
        if (p !== env.parol) {
          raw.aosh = (raw.aosh || 0) + 1;
          if (raw.aosh >= 5) {
            raw.aosh = 0;
            raw.ablok = now + 60000;
          }
          St.setCfg(raw);
          throw oshibka('parol', 'Пароль не подошёл.');
        }
      } else {
        if (!raw.aparol) {
          if (p.length < 4) throw oshibka('parol', 'Придумайте пароль хотя бы из четырёх знаков.');
          raw.aparol = sha256('adm' + p);
        } else if (sha256('adm' + p) !== raw.aparol) throw oshibka('parol', 'Пароль не подошёл.');
      }
      var t = env.kljuch();
      raw.aosh = 0;
      raw.asids = (raw.asids || []).slice(-4).concat(sha256(t));
      St.setCfg(raw);
      return { asid: t, now: now };
    };
    q['a.vyhod'] = function (r) {
      admin(r);
      var raw = St.cfg(),
        h = sha256(String(r.asid));
      raw.asids = raw.asids.filter(function (x) {
        return x !== h;
      });
      St.setCfg(raw);
      return { ok: true };
    };
    q['a.sostojanie'] = function (r) {
      admin(r);
      var c = cfg();
      return {
        now: now,
        cfg: c,
        igroki: St.vse()
          .map(function (u) {
            var i = itogi(c, T, u, now);
            i.dni.forEach(function (x) {
              var ud = u.dni[x.d] || {};
              x.txt = Object.keys(ud.txt || {}).length;
              x.ocen = Object.keys(ud.txt || {}).filter(function (z) {
                return (ud.bon || {})[z] !== undefined || (ud.kom || {})[z];
              }).length;
              x.lich = !!ud.dl;
              x.pod = (ud.pod || []).length;
              if (x.st !== 'razbor' && x.otv) {
                var R = rezultat(c, T, ud, x.d);
                x.pred = { pts: R.pts, max: R.max, zv: R.zv };
              }
            });
            return {
              id: u.id,
              imja: u.imja,
              zver: u.zver,
              kod: !!u.kod,
              sozdan: u.sozdan,
              dop: u.dop || 0,
              pts: i.pts,
              zv: i.zv,
              sdano: i.sdano,
              dni: i.dni,
            };
          })
          .sort(function (a, b) {
            return a.imja < b.imja ? -1 : 1;
          }),
      };
    };
    q['a.nastrojki'] = function (r) {
      admin(r);
      var c = cfg(),
        n = proverCfg(Object.assign({}, c, r.cfg || {}, { dni: c.dni }));
      sohrCfg(n);
      return q['a.sostojanie'](r);
    };
    q['a.den'] = function (r) {
      admin(r);
      var c = cfg(),
        d = den(r),
        x = Object.assign({}, c.dni[d] || {}),
        p = r.pravka || {};
      ['otkr', 'dl', 'urok'].forEach(function (k) {
        if (p[k] !== undefined) {
          if (p[k] === null || p[k] === false || p[k] === '') delete x[k];
          else x[k] = p[k];
        }
      });
      c.dni[d] = x;
      sohrCfg(proverCfg(c));
      return q['a.sostojanie'](r);
    };
    q['a.igrok'] = function (r) {
      admin(r);
      var p = r.pravka || {},
        u;
      if (!r.id) {
        var im = chistImja(p.imja),
          n = norm(im);
        if (!n) throw oshibka('imja', 'Напишите имя участника.');
        if (St.poImeni(n)) throw oshibka('imja', 'Участник с таким именем уже есть.');
        u = {
          id:
            'u' +
            env
              .kljuch()
              .replace(/[^a-z0-9]/gi, '')
              .slice(0, 11),
          imja: im,
          norm: n,
          zver: ZVERI.indexOf(p.zver) >= 0 ? p.zver : ZVERI[Math.floor(env.sluch() * ZVERI.length)],
          kod: null,
          sids: [],
          sozdan: now,
          dop: 0,
          dni: {},
        };
      } else {
        u = igrok(r);
        if (p.imja !== undefined) {
          var i2 = chistImja(p.imja),
            n2 = norm(i2),
            v = n2 && St.poImeni(n2);
          if (!n2) throw oshibka('imja', 'Имя не может быть пустым.');
          if (v && v.id !== u.id) throw oshibka('imja', 'Участник с таким именем уже есть.');
          u.imja = i2;
          u.norm = n2;
        }
        if (p.zver && ZVERI.indexOf(p.zver) >= 0) u.zver = p.zver;
        if (p.dop !== undefined) u.dop = celoe(p.dop, -10000, 10000, 0);
        if (p.kod !== undefined) u.kod = /^\d{4}$/.test(String(p.kod || '')) ? sha256(u.id + p.kod) : null;
      }
      St.zapis(u);
      return q['a.sostojanie'](r);
    };
    q['a.igrokden'] = function (r) {
      admin(r);
      var u = igrok(r),
        d = den(r),
        p = r.pravka || {},
        ud = (u.dni[d] = u.dni[d] || {});
      if (p.sbros) u.dni[d] = {};
      else {
        if (p.vernut) {
          delete ud.sdan;
          delete ud.dl;
          delete ud.urok;
          delete ud.smotrel;
          ud.t0 = ud.t0 || now;
        }
        if (p.dl !== undefined) {
          if (p.dl) ud.dl = Math.round(+p.dl);
          else delete ud.dl;
          delete ud.urok;
        }
        if (p.urok !== undefined) {
          if (p.urok) ud.urok = true;
          else delete ud.urok;
        }
        if (p.otkr !== undefined) {
          if (p.otkr) ud.otkr = true;
          else delete ud.otkr;
        }
      }
      if (p.sbros || p.vernut) St.zapis(u, d);
      else St.zapis(u, d, 'adm');
      return q['a.sostojanie'](r);
    };
    q['a.raboty'] = function (r) {
      // ответы и объяснения участника за день
      admin(r);
      var c = cfg(),
        u = igrok(r),
        d = den(r),
        ud = u.dni[d] || {},
        s = status(c, u, d, now);
      return {
        now: now,
        id: u.id,
        imja: u.imja,
        zver: u.zver,
        d: d,
        st: s.st,
        dl: s.dl,
        sdan: s.sdan,
        ans: ud.ans || {},
        txt: ud.txt || {},
        bon: ud.bon || {},
        kom: ud.kom || {},
        res: rezultat(c, T, ud, d),
        kl: T.kl[d],
      };
    };
    q['a.objasnenija'] = function (r) {
      // все объяснения, которые ждут оценки
      admin(r);
      var L = [];
      St.vse().forEach(function (u) {
        for (var d in u.dni) {
          var ud = u.dni[d];
          for (var z in ud.txt || {})
            L.push({
              id: u.id,
              imja: u.imja,
              zver: u.zver,
              d: +d,
              z: +z,
              txt: ud.txt[z],
              bon: (ud.bon || {})[z],
              kom: (ud.kom || {})[z] || '',
              sdan: ud.sdan || null,
              izm: ud.izm || 0,
            });
        }
      });
      L.sort(function (a, b) {
        return (a.bon === undefined ? 0 : 1) - (b.bon === undefined ? 0 : 1) || b.izm - a.izm;
      });
      return { now: now, spisok: L };
    };
    q['a.ocenka'] = function (r) {
      admin(r);
      var c = cfg(),
        u = igrok(r),
        d = den(r),
        z = celoe(r.z, 1, 9, 0),
        ud = (u.dni[d] = u.dni[d] || {});
      if (!T.zad[d + '-' + z]) throw oshibka('net', 'Нет такой задачи.');
      if (r.bon !== undefined) {
        ud.bon = ud.bon || {};
        if (r.bon === null || r.bon === '') delete ud.bon[z];
        else ud.bon[z] = celoe(r.bon, 0, c.ball.bonus, 0);
      }
      if (r.kom !== undefined) {
        ud.kom = ud.kom || {};
        if (String(r.kom).trim()) ud.kom[z] = String(r.kom).slice(0, 500);
        else delete ud.kom[z];
      }
      St.zapis(u, d, 'adm');
      return { ok: true, now: now };
    };
    q['a.udalit'] = function (r) {
      admin(r);
      var u = igrok(r);
      St.udalit(u.id);
      return q['a.sostojanie'](r);
    };
    q['a.vygruzka'] = function (r) {
      admin(r);
      return {
        chto: 'moebius-14',
        v: 1,
        now: now,
        cfg: cfg(),
        igroki: St.vse().map(function (u) {
          var x = JSON.parse(JSON.stringify(u));
          delete x.sids;
          return x;
        }),
      };
    };
    q['a.zagruzka'] = function (r) {
      admin(r);
      var x = r.dannye;
      if (!x || x.chto !== 'moebius-14' || !Array.isArray(x.igroki)) throw oshibka('fajl', 'Это не файл выгрузки этого сайта.');
      sohrCfg(proverCfg(x.cfg));
      x.igroki.forEach(function (u) {
        if (!u || !/^[a-z0-9]{4,20}$/i.test(u.id) || !norm(chistImja(u.imja))) return;
        var est = St.odin(u.id),
          dni = {};
        for (var d = 1; d <= DNEJ; d++)
          if (u.dni && u.dni[d])
            dni[d] = Object.assign({}, u.dni[d], { ans: chistAns(T, d, u.dni[d].ans), txt: chistTxt(T, d, u.dni[d].txt) });
        var dv = St.poImeni(norm(chistImja(u.imja)));
        if (dv && dv.id !== u.id) St.udalit(dv.id);
        St.zapis(
          {
            id: u.id,
            imja: chistImja(u.imja),
            norm: norm(chistImja(u.imja)),
            zver: ZVERI.indexOf(u.zver) >= 0 ? u.zver : 'owl',
            kod: u.kod || null,
            sids: est ? est.sids : [],
            sozdan: u.sozdan || now,
            dop: u.dop || 0,
            dni: dni,
          },
          'vse',
        );
      });
      return q['a.sostojanie'](r);
    };
    return q;
  }
  function zapros(env, r) {
    // единая точка входа: всегда возвращает объект, ошибки — в поле err
    try {
      var q = zaprosy(env),
        f = r && Object.prototype.hasOwnProperty.call(q, r.op) ? q[r.op] : null;
      if (!f) throw oshibka('op', 'Неизвестный запрос.');
      return f(r);
    } catch (e) {
      return { err: e.kod || 'sboj', msg: e.kod ? e.message : 'Что-то сломалось: ' + e.message, now: env.now };
    }
  }

  return {
    DNEJ: DNEJ,
    ZVERI: ZVERI,
    CHECK: CHECK,
    UROVNI: UROVNI,
    poUmolchaniju: poUmolchaniju,
    proverCfg: proverCfg,
    norm: norm,
    chisloIz: chisloIz,
    sha256: sha256,
    slovo: slovo,
    figura: figura,
    chasti: chasti,
    razrez: razrez,
    kanon: kanon,
    svjazno: svjazno,
    perimetr: perimetr,
    godno: godno,
    kuchki: kuchki,
    vesyItog: vesyItog,
    sluchai: sluchai,
    parami: parami,
    proigrysh: proigrysh,
    hodBelki: hodBelki,
    partija: partija,
    doska: doska,
    hodGoden: hodGoden,
    posle: posle,
    pokraska: pokraska,
    trojkiNechet: trojkiNechet,
    ulov: ulov,
    kopilka: kopilka,
    sahar: sahar,
    ukladka: ukladka,
    put: put,
    figury2: figury2,
    chist: chist,
    zapolneno: zapolneno,
    zadZapolneno: zadZapolneno,
    dolja: dolja,
    status: status,
    rezultat: rezultat,
    itogi: itogi,
    uroven: uroven,
    polnoch: polnoch,
    dataTs: dataTs,
    zapros: zapros,
    POLJA_ADM: POLJA_ADM,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Dvizhok;
