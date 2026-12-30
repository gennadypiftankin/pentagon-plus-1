/* Знак команды «Пентагон + 1». Бумажную ленту завязали простым узлом, расправили и прижали: получился правильный пятиугольник.
   Лицо ленты — тетрадный лист в клетку с красным полем, изнанка — бирюзовая. «+1» ставит учитель красной ручкой.
   Рисунок считается из одного числа p от 0 до 1: при 0 ленты ещё нет, при 1 узел готов. Файл нужен и сайту, и сборщику значка. */
(function (gde) {
  'use strict';
  const R = 100,
    T = [-54, 234, 162, 90, 18].map((a) => [R * Math.cos((a * Math.PI) / 180), -R * Math.sin((a * Math.PI) / 180)]),
    [A, B, C, D, E] = T; // вершины: право-низ, лево-низ, лево, верх, право
  const mezhdu = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k],
    f = (x) => +x.toFixed(1),
    put = (t) => 'M' + t.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';
  // Лента проходит узел четырьмя отрезками, между ними сгибы по сторонам пятиугольника.
  // У отрезка две кромки [начало, конец]; первая кромка — та, вдоль которой идут красные поля.
  const OTR = [
    { k: [C, D, B, E], lico: true }, // от левой нижней стороны к правой верхней
    { k: [D, B, E, A], lico: false }, // к нижней
    { k: [B, C, A, D], lico: true }, // к левой верхней
    { k: [C, A, D, E], lico: false }, // к правой нижней
  ];
  // Порядок слоёв снизу вверх: второй, четвёртый, первый, третий. Так лента лежит в настоящем узле.
  const SLOI = [1, 3, 0, 2];
  const KLETOK = 6;

  // точки, где прямая (точка p, направление d) пересекает выпуклый многоугольник
  const srez = (m, p, d) => {
    const t = [];
    m.forEach((a, i) => {
      const b = m[(i + 1) % m.length],
        e = [b[0] - a[0], b[1] - a[1]],
        z = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(z) < 1e-6) return;
      const s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / z;
      if (s >= -1e-6 && s <= 1 + 1e-6) t.push([a[0] + e[0] * s, a[1] + e[1] * s]);
    });
    if (t.length < 2) return null;
    let x = t[0],
      y = t[1];
    for (const q of t) if (Math.hypot(q[0] - x[0], q[1] - x[1]) > Math.hypot(y[0] - x[0], y[1] - x[1])) y = q;
    return [x, y];
  };
  // кусок ленты: a→b первая кромка, c→d вторая
  function kusok(a, b, c, d, lico, o) {
    const m = [a, b, d, c],
      dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      u = [(b[0] - a[0]) / dl, (b[1] - a[1]) / dl],
      n = [-u[1], u[0]],
      sh = Math.abs((c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1]),
      kl = sh / KLETOK,
      zn = Math.sign((c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1]) || 1;
    let s = `<path d="${put(m)}" fill="${lico ? o.lico : o.izn}"/>`;
    if (o.setka && dl > 2) {
      let l = '';
      const linija = (p, q) => {
        const x = srez(m, p, q);
        if (x) l += `M${f(x[0][0])} ${f(x[0][1])}L${f(x[1][0])} ${f(x[1][1])}`;
      };
      for (let k = 1; k < KLETOK; k++) linija([a[0] + n[0] * zn * kl * k, a[1] + n[1] * zn * kl * k], u);
      const nach = Math.min(0, (c[0] - a[0]) * u[0] + (c[1] - a[1]) * u[1]),
        kon = Math.max(dl, (d[0] - a[0]) * u[0] + (d[1] - a[1]) * u[1]);
      for (let k = Math.ceil(nach / kl); k * kl < kon; k++) linija([a[0] + u[0] * kl * k, a[1] + u[1] * kl * k], n);
      s += `<path d="${l}" fill="none" stroke="${lico ? '#B9D2EC' : '#56B5AF'}" stroke-width="1.3"/>`;
      if (lico) {
        const x = srez(m, [a[0] + n[0] * zn * kl, a[1] + n[1] * zn * kl], u);
        if (x) s += `<path d="M${f(x[0][0])} ${f(x[0][1])}L${f(x[1][0])} ${f(x[1][1])}" stroke="#EE6A6A" stroke-width="2.6"/>`;
      }
    }
    return s + `<path d="${put(m)}" fill="none" stroke="${o.kontur}" stroke-width="${o.tolshh}" stroke-linejoin="round"/>`;
  }
  // конец ленты за стороной пятиугольника: срез поперёк, на m дальше самой выступающей вершины
  const hvost = (iz1, k1, iz2, k2, m) => {
    // iz → k: направление кромки наружу
    const dl = Math.hypot(k1[0] - iz1[0], k1[1] - iz1[1]),
      u = [(k1[0] - iz1[0]) / dl, (k1[1] - iz1[1]) / dl],
      pr = (p) => p[0] * u[0] + p[1] * u[1],
      do_ = Math.max(pr(k1), pr(k2)) + m,
      dal = (p) => [p[0] + u[0] * (do_ - pr(p)), p[1] + u[1] * (do_ - pr(p))];
    return [dal(k1), dal(k2)];
  };
  // «+1» пишется тремя росчерками: [линия, её длина]
  const PLUS = [
    ['M-54 9C-45 5-32 4-16 5', 40],
    ['M-36-11C-34 1-35 14-37 27', 40],
    ['M-6-8C3-14 8-22 13-30C12-9 11 10 9 30', 88],
  ];
  // o.p — сколько узла завязано, o.plus — сколько написано «+1», o.hvost — длина концов ленты (0 — без них), o.vnutr — толщина внутренних линий
  function uzel(o) {
    o = Object.assign(
      { p: 1, plus: 1, setka: true, hvost: 24, lico: '#fff', izn: '#0E8F88', kontur: '#1B2850', tolshh: 7, vnutr: 0.6, mel: 10 },
      o,
    );
    const h1 = hvost(D, C, E, B, o.hvost),
      h2 = hvost(D, E, C, A, o.hvost),
      ten = Object.assign({}, o, { lico: '#CFDFF0', izn: '#0A6B66', tolshh: o.tolshh * o.vnutr }),
      vn = Object.assign({}, o, { tolshh: o.tolshh * o.vnutr });
    // части ленты по порядку завязывания: [кромки, лицо ли, какая доля времени, вид]
    const O = OTR.map((x) => x.k),
      chasti = [
        [[h1[0], C, h1[1], B], true, o.hvost ? 0.12 : 0, ten],
        [O[0], true, 0.2, vn],
        [O[1], false, 0.18, vn],
        [O[2], true, 0.2, vn],
        [O[3], false, 0.2, vn],
        [[A, h2[1], E, h2[0]], false, o.hvost ? 0.1 : 0, ten],
      ],
      vse = chasti.reduce((t, x) => t + x[2], 0);
    let t = o.p * vse;
    const poka = chasti.map((x) => {
      const k = x[2] ? Math.max(0, Math.min(1, t / x[2])) : 0;
      t -= x[2];
      return k;
    });
    let s = '';
    for (const i of [5, 0].concat(SLOI.map((x) => x + 1))) {
      const [[a, b, c, d], lico, , vid] = chasti[i];
      if (poka[i] > 0) s += kusok(a, mezhdu(a, b, poka[i]), c, mezhdu(c, d, poka[i]), lico, vid);
    }
    // готовый пятиугольник обводим жирно: концы ленты уходят под него
    if (o.p >= 1)
      s += `<path d="${put(T)}" fill="none" stroke="${o.kontur}" stroke-width="${o.tolshh}" stroke-linejoin="round"/>`;
    if (o.plus > 0) {
      let q = o.plus * PLUS.length;
      s += `<g fill="none" stroke="#D0312A" stroke-width="${o.mel}" stroke-linecap="round" stroke-linejoin="round">`;
      for (const [d, l] of PLUS) {
        const k = Math.max(0, Math.min(1, q--));
        if (k > 0) s += `<path d="${d}"${k < 1 ? ` stroke-dasharray="${f(l * k)} 200"` : ''}/>`;
      }
      s += '</g>';
    }
    return s;
  }
  const okno = (o) => (o && o.hvost === 0 ? '-101 -105 202 192' : '-148 -106 296 208');
  const G = {
    uzel,
    okno,
    svg: (o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${okno(o)}">${uzel(o)}</svg>`,
    // рамка печати «Сдано»: тот же пятиугольник двумя линиями
    pechat: () =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-101 -105 202 192" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="${put(T.map((p) => mezhdu([0, 0], p, 0.97)))}" stroke-width="5"/><path d="${put(T.map((p) => mezhdu([0, 0], p, 0.87)))}" stroke-width="2"/></svg>`,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else gde.Gerb = G;
})(typeof window !== 'undefined' ? window : globalThis);
