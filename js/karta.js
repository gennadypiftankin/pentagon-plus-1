/* Карта игры: лента Мёбиуса из клетчатой бумаги. Рисуется на обычном canvas, без библиотек.
   Лента разбита на 7 участков. День d и день d + 7 — один и тот же участок с разных сторон,
   поэтому, пройдя всю лицевую сторону, участник без всякого прыжка оказывается на изнанке. */
(function () {
  'use strict';
  const M = window.M,
    TAU = Math.PI * 2,
    NU = 84,
    NV = 8,
    SH = 0.3,
    UCH = 7,
    NK = NU / UCH;
  const tDnja = (d) => ((d - 0.5) * TAU) / UCH;
  // наклон камеры в градусах для каждого дня: подобран перебором, чтобы лента не заслоняла участника
  const NAKLON = [32, 34, 36, 40, 47, 57, 45, 32, 28, 28, 30, 34, 42, 36];
  const naklon = (t) => {
    const x = ((((t / TAU) * UCH - 0.5) % 14) + 14) % 14,
      i = Math.floor(x),
      k = (1 - Math.cos((x - i) * Math.PI)) / 2;
    return ((NAKLON[i] * (1 - k) + NAKLON[(i + 1) % 14] * k) * Math.PI) / 180;
  };
  const osi = (t) => {
    const a = t / 2,
      cu = Math.cos(t),
      su = Math.sin(t),
      ca = Math.cos(a),
      sa = Math.sin(a);
    return { T: [-su, cu, 0], N: [-sa * cu, -sa * su, ca], W: [ca * cu, ca * su, sa] };
  };
  const tochka = (t, v, n) => {
    const o = osi(t);
    return [Math.cos(t) + v * o.W[0] + n * o.N[0], Math.sin(t) + v * o.W[1] + n * o.N[1], v * o.W[2] + n * o.N[2]];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const css = (c, s) => `rgb(${c.map((x) => Math.max(0, Math.min(255, x * s)) | 0).join()})`;
  const BEL = [255, 255, 255],
    CHERN = [27, 40, 80];
  // узлы сетки считаем один раз
  const UZ = [];
  for (let i = 0; i <= NU; i++) {
    const r = [];
    for (let j = 0; j <= NV; j++) r.push(tochka((i / NU) * TAU, SH * ((2 * j) / NV - 1), 0));
    UZ.push(r);
  }
  const kesh = {};
  const kart = (z) => {
    if (!kesh[z]) {
      const im = new Image();
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(window.ZVERI_SVG[z] || window.ZVERI_SVG.owl);
      kesh[z] = im;
    }
    return kesh[z];
  };

  M.Karta = class {
    constructor(cv, cb) {
      this.cv = cv;
      this.g = cv.getContext('2d');
      this.cb = cb;
      this.dni = [];
      this.t = tDnja(1);
      this.ja = { t: tDnja(1), h: 0, zver: 'owl' };
      this.dr = [];
      this.vybran = 1;
      this.zum = 1;
      this.rx = this.ry = 0;
      this.pin = [];
      this.anim = [];
      this.zakr = Array(15).fill(0);
      this.gr = -1;
      this.zhiv = true;
      this.ro = new ResizeObserver(() => this.razmer());
      this.ro.observe(cv.parentElement);
      let p = null;
      cv.addEventListener('pointerdown', (e) => {
        p = { x: e.clientX, y: e.clientY, rx: this.rx, ry: this.ry, d: false };
        cv.setPointerCapture(e.pointerId);
        this.nazad = null;
      });
      cv.addEventListener('pointermove', (e) => {
        if (!p) return;
        const dx = e.clientX - p.x,
          dy = e.clientY - p.y;
        if (Math.hypot(dx, dy) > 6) p.d = true;
        if (p.d) {
          this.ry = p.ry + dx * 0.008;
          this.rx = Math.max(-1.2, Math.min(1.2, p.rx + dy * 0.006));
          this.nado();
        }
      });
      const up = (e) => {
        if (!p) return;
        if (!p.d && e.type === 'pointerup') this.klik(e);
        else this.vernut();
        p = null;
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      this.razmer();
    }
    // показ на странице входа: лента закрашена целиком, зверь идёт по ней без остановки
    pokaz(zver) {
      this.bezFlazhkov = true;
      this.dannye({ zver, mesto: 1, dni: Array.from({ length: 14 }, (_, i) => ({ d: i + 1, st: 'sdan', otv: 0, vsego: 6 })) });
      this.zakr.fill(1);
      this.t = this.ja.t = 1.2;
      if (M.tiho()) return;
      let t0 = null;
      const shag = (now) => {
        if (!this.zhiv) return;
        if (t0 === null) t0 = now;
        this.t = this.ja.t = (1.2 + (now - t0) * 0.00016) % (2 * TAU);
        this.nado();
        requestAnimationFrame(shag);
      };
      requestAnimationFrame(shag);
    }
    stop() {
      this.zhiv = false;
      this.ro.disconnect();
    }
    razmer() {
      const r = this.cv.parentElement.getBoundingClientRect(),
        k = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      this.w = r.width;
      this.h = r.height;
      this.cv.width = r.width * k;
      this.cv.height = r.height * k;
      this.cv.style.width = r.width + 'px';
      this.cv.style.height = r.height + 'px';
      this.k = k;
      this.nado();
    }
    nado() {
      if (this.zhdu || !this.zhiv) return;
      this.zhdu = true;
      requestAnimationFrame((t) => {
        this.zhdu = false;
        if (this.zhiv) this.kadr(t);
      });
    }
    // плавное изменение: f(доля 0…1), длительность, что потом
    vesti(ms, f, potom) {
      if (M.tiho()) ms = 1;
      this.anim.push({ t0: null, ms, f, potom });
      this.nado();
    }
    vernut() {
      const id = (this.nazad = {});
      setTimeout(() => {
        if (this.nazad !== id) return;
        const a = this.rx,
          b = this.ry;
        this.vesti(700, (k) => {
          this.rx = a * (1 - k);
          this.ry = b * (1 - k);
        });
      }, 900);
    }
    dannye(ja, drugie) {
      // ja — итоги участника с сервера
      this.dni = ja.dni;
      this.ja.zver = ja.zver;
      this.mesto = ja.mesto;
      ja.dni.forEach((x) => {
        this.zakr[x.d] = x.sdan || (x.st === 'razbor' && x.otv) ? 1 : x.vsego ? (0.6 * x.otv) / x.vsego : 0;
      });
      const po = {};
      this.dr = (drugie || [])
        .map((x) => {
          const n = (po[x.mesto] = (po[x.mesto] || 0) + 1);
          return { zver: x.zver, d: x.mesto, n, imja: x.imja };
        })
        .filter((x) => x.n <= 4);
      [ja.zver].concat(this.dr.map((x) => x.zver)).forEach((z) => {
        const im = kart(z);
        if (!im.complete) im.onload = () => this.nado();
      });
      this.nado();
    }
    postavit(d) {
      this.vybran = d;
      this.t = tDnja(d);
      this.ja.t = tDnja(this.mesto || 1) - 0.13;
      this.nado();
    }
    vstup(d) {
      this.postavit(d);
      if (M.tiho()) return;
      const t1 = this.t;
      this.zum = 0.72;
      this.t = t1 - 1.5;
      this.vesti(1500, (k) => {
        this.t = t1 - 1.5 * (1 - k);
        this.zum = 0.72 + 0.28 * k;
      });
    }
    ehat(d) {
      if (d === this.vybran && !this.anim.length) return;
      this.vybran = d;
      const a = this.t,
        L = 2 * TAU;
      let dt = (tDnja(d) - a) % L;
      if (dt > L / 2) dt -= L;
      if (dt < -L / 2) dt += L;
      const rx = this.rx,
        ry = this.ry;
      this.nazad = null;
      this.anim = this.anim.filter((x) => x.ja);
      this.vesti(
        Math.min(1900, 450 + Math.abs(dt) * 420),
        (k) => {
          this.t = a + dt * k;
          this.rx = rx * (1 - k);
          this.ry = ry * (1 - k);
          this.zum = 1 - 0.12 * Math.sin(Math.PI * k) * Math.min(1, Math.abs(dt) / 2);
        },
        () => {
          this.t = ((this.t % L) + L) % L;
        },
      );
    }
    // закрасить участок и перепрыгнуть на следующий
    krasit(d, potom) {
      this.zakr[d] = 0;
      const c = M.cvet(d);
      this.vesti(
        1700,
        (k) => {
          this.zakr[d] = k;
          if (Math.random() < 0.3) M.zvuk('kraska');
        },
        () => {
          M.zvuk('ura');
          M.salut(110, undefined, undefined, [c, '#FFFFFF', '#FFCE3A', '#1B2850']);
          if (d < 14) {
            const a = this.ja.t,
              b = tDnja(d + 1) - 0.13;
            this.vesti(
              900,
              (k) => {
                this.ja.t = a + (b - a) * k;
                this.ja.h = Math.abs(Math.sin(k * Math.PI * 3)) * 0.13;
              },
              () => {
                this.ja.h = 0;
              },
            );
            this.ehat(d + 1);
          }
          if (potom) potom();
        },
      );
    }

    kadr(now) {
      const zh = [];
      for (const a of this.anim) {
        if (a.t0 === null) a.t0 = now;
        const p = Math.min(1, (now - a.t0) / a.ms),
          e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        a.f(p === 1 ? 1 : e);
        if (p < 1) zh.push(a);
        else a.konec = true;
      }
      const kon = this.anim.filter((a) => a.konec);
      this.anim = this.anim.filter((a) => !a.konec);
      kon.forEach((a) => a.potom && a.potom());
      this.ris(now);
      if (this.anim.length) this.nado();
      const st = Math.floor((((this.t % (2 * TAU)) + 2 * TAU) % (2 * TAU)) / TAU);
      if (st !== this.gr) {
        this.gr = st;
        this.cb.storona(st);
      }
    }
    ris(now) {
      const g = this.g,
        W = this.w,
        H = this.h;
      if (!W) return;
      const o = osi(this.t),
        e = naklon(this.t),
        ce = Math.cos(e),
        se = Math.sin(e);
      let R = o.T,
        U = o.N.map((x, i) => x * ce - o.W[i] * se),
        B = o.W.map((x, i) => x * ce + o.N[i] * se);
      const pov = (a, b, k) => {
        const c = Math.cos(k),
          s = Math.sin(k);
        return [a.map((x, i) => x * c - b[i] * s), b.map((x, i) => x * c + a[i] * s)];
      };
      if (this.ry) [R, B] = pov(R, B, this.ry);
      if (this.rx) [U, B] = pov(U, B, -this.rx);
      const C = tochka(this.t, 0, 0.1).map((x) => x * 0.3),
        F = 5.2,
        nochju = Math.floor((((this.t % (2 * TAU)) + 2 * TAU) % (2 * TAU)) / TAU) === 1,
        kontur = nochju ? '#C9D6EE' : '#1B2850';
      // сначала проекция в единицах ленты, потом масштаб, чтобы всё поместилось
      const pr1 = (p) => {
        const q = [p[0] - C[0], p[1] - C[1], p[2] - C[2]],
          z = dot(q, B),
          f = F / (F - z);
        return [dot(q, R) * f, -dot(q, U) * f, z, f];
      };
      const E1 = UZ.map((r) => r.map(pr1));
      let x0 = 9,
        x1 = -9,
        y0 = 9,
        y1 = -9;
      const uch = (p, m) => {
        x0 = Math.min(x0, p[0] - m);
        x1 = Math.max(x1, p[0] + m);
        y0 = Math.min(y0, p[1] - m);
        y1 = Math.max(y1, p[1] + m);
      };
      E1.forEach((r) => {
        uch(r[0], 0.06);
        uch(r[NV], 0.06);
      });
      for (let d = 1; d <= 14; d++) uch(pr1(tochka(tDnja(d), 0, 0.3)), 0.13);
      uch(pr1(tochka(this.t, 0, 0.42)), 0.2);
      const S0 = Math.min(W / (x1 - x0), H / (y1 - y0), Math.min(W, H) / 1.9),
        S = S0 * this.zum,
        ox = W / 2 - ((x0 + x1) / 2) * S,
        oy = H / 2 - ((y0 + y1) / 2) * S,
        pr = (p) => {
          const q = pr1(p);
          return [ox + q[0] * S, oy + q[1] * S, q[2], q[3]];
        };
      const cam = [0, 1, 2].map((i) => C[i] + B[i] * F),
        sv = [0, 1, 2].map((i) => -0.45 * R[i] + 0.75 * U[i] + 0.5 * B[i]);
      const E = E1.map((r) => r.map((q) => [ox + q[0] * S, oy + q[1] * S, q[2], q[3]])),
        el = [];
      for (let i = 0; i < NU; i++) {
        const u = ((i + 0.5) / NU) * TAU,
          ax = osi(u),
          sek = Math.floor(i / NK),
          k = i % NK;
        for (let j = 0; j < NV; j++) {
          const a = E[i][j],
            b = E[i + 1][j],
            c = E[i + 1][j + 1],
            d = E[i][j + 1],
            p = UZ[i][j],
            q = UZ[i + 1][j + 1],
            ctr = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
          const lico = dot(ax.N, [cam[0] - ctr[0], cam[1] - ctr[1], cam[2] - ctr[2]]) > 0,
            den = sek + 1 + (lico ? 0 : 7),
            jj = lico ? j : NV - 1 - j;
          el.push({
            z: (a[2] + b[2] + c[2] + d[2]) / 4,
            t: 0,
            a,
            b,
            c,
            d,
            i,
            j,
            k,
            den,
            n: k * NV + jj,
            sv: 0.8 + 0.2 * Math.abs(dot(ax.N, sv)),
          });
        }
      }
      this.pin = [];
      if (!this.bezFlazhkov)
        for (let d = 1; d <= 14; d++) {
          const t = tDnja(d),
            a = pr(tochka(t, 0, 0)),
            b = pr(tochka(t, 0, d === this.vybran ? 0.4 : 0.3));
          el.push({ z: b[2] + 0.02, t: 1, d, a, b });
        }
      const figur = (z, t, v, h_, rost, ja) => {
        const a = pr(tochka(t, v, h_)),
          b = pr(tochka(t, v, h_ + rost));
        el.push({ z: (a[2] + b[2]) / 2 + 0.03, t: 2, zver: z, a, b, ja });
      };
      this.dr.forEach((x) => figur(x.zver, tDnja(x.d) + 0.12 + 0.1 * ((x.n - 1) % 2), -0.14 + 0.24 * ((x.n - 1) >> 1), 0, 0.24));
      figur(this.ja.zver, this.ja.t, 0.05, this.ja.h, 0.36, true);
      el.sort((x, y) => x.z - y.z);
      g.setTransform(this.k, 0, 0, this.k, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineJoin = g.lineCap = 'round';
      const cv = M.cveta.map(rgb),
        st = this.dni;
      for (const q of el) {
        if (q.t === 0) {
          const x = st[q.den - 1],
            c = cv[(q.den - 1) % 7],
            zak = x && x.st === 'zakryt',
            kr = q.n < this.zakr[q.den] * NK * NV,
            fon = kr ? mix(c, BEL, ((q.k * 7 + q.j * 5) % 4) * 0.045) : zak ? mix(c, BEL, 0.8) : BEL;
          g.beginPath();
          g.moveTo(q.a[0], q.a[1]);
          g.lineTo(q.b[0], q.b[1]);
          g.lineTo(q.c[0], q.c[1]);
          g.lineTo(q.d[0], q.d[1]);
          g.closePath();
          g.fillStyle = css(fon, q.sv);
          g.fill();
          g.lineWidth = 0.9;
          g.strokeStyle = css(kr ? mix(c, CHERN, 0.25) : mix(c, BEL, zak ? 0.55 : 0.45), q.sv);
          g.stroke();
          if (q.k === 0) {
            g.beginPath();
            g.moveTo(q.a[0], q.a[1]);
            g.lineTo(q.d[0], q.d[1]);
            g.lineWidth = 2;
            g.strokeStyle = q.i ? css(mix(c, CHERN, 0.2), 1) : kontur;
            if (!q.i) g.setLineDash([4, 5]);
            g.stroke();
            g.setLineDash([]);
          }
          if (q.j === 0 || q.j === NV - 1) {
            const [m, n] = q.j ? [q.d, q.c] : [q.a, q.b];
            g.beginPath();
            g.moveTo(m[0], m[1]);
            g.lineTo(n[0], n[1]);
            g.lineWidth = 2.4;
            g.strokeStyle = kontur;
            g.stroke();
          }
        } else if (q.t === 1) this.flazhok(g, q, cv[(q.d - 1) % 7], S, kontur);
        else {
          const im = kart(q.zver);
          if (!im.complete || !im.naturalWidth) continue;
          const dx = q.b[0] - q.a[0],
            dy = q.b[1] - q.a[1],
            L = Math.max(0.2 * S, Math.hypot(dx, dy)) * (q.ja ? 1.15 : 1.1),
            r = Math.max(q.ja ? 44 : 28, L);
          g.save();
          g.translate(q.a[0], q.a[1]);
          g.rotate(Math.atan2(dx, -dy));
          if (q.ja) {
            g.beginPath();
            g.ellipse(0, 0, r * 0.36, r * 0.09, 0, 0, TAU);
            g.fillStyle = 'rgba(27,40,80,.28)';
            g.fill();
          }
          g.drawImage(im, -r / 2, -r * 0.97, r, r);
          g.restore();
        }
      }
    }
    flazhok(g, q, c, S, kontur) {
      const x = this.dni[q.d - 1];
      if (!x) return;
      const vy = q.d === this.vybran,
        r = Math.max(vy ? 19 : 12.5, S * (vy ? 0.15 : 0.105) * q.b[3]),
        zak = x.st === 'zakryt';
      this.pin.push({ d: q.d, x: q.b[0], y: q.b[1], r });
      g.beginPath();
      g.moveTo(q.a[0], q.a[1]);
      g.lineTo(q.b[0], q.b[1]);
      g.lineWidth = vy ? 4 : 3;
      g.strokeStyle = kontur;
      g.stroke();
      g.beginPath();
      g.arc(q.b[0], q.b[1], r, 0, TAU);
      g.fillStyle = zak ? '#E7EAF0' : x.st === 'otkryt' ? '#fff' : css(c, 1);
      g.fill();
      g.lineWidth = vy ? 3.5 : 2.5;
      g.strokeStyle = zak ? '#8A94A8' : x.st === 'otkryt' ? css(c, 1) : kontur;
      g.stroke();
      g.fillStyle = zak ? '#5E6B7C' : x.st === 'otkryt' ? css(mix(c, CHERN, 0.25), 1) : '#fff';
      g.font = `800 ${Math.round(r * (q.d > 9 ? 0.86 : 1))}px Unbounded, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(q.d, q.b[0], q.b[1] + r * 0.06);
      // значок состояния на краю флажка: песочные часы, книга (новый разбор), звёзды
      const zn = x.st === 'sdan' ? 'c' : x.st === 'razbor' && x.novyj && x.otv ? 'n' : null;
      if (zn) {
        const rx = q.b[0] + r * 0.82,
          ry = q.b[1] - r * 0.78,
          rr = Math.max(7, r * 0.44);
        g.beginPath();
        g.arc(rx, ry, rr, 0, TAU);
        g.fillStyle = zn === 'n' ? '#D0342C' : '#1B2850';
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#fff';
        g.stroke();
        if (zn === 'c') {
          const s = rr * 0.42;
          g.beginPath();
          g.moveTo(rx - s, ry - s * 1.2);
          g.lineTo(rx + s, ry - s * 1.2);
          g.lineTo(rx - s, ry + s * 1.2);
          g.lineTo(rx + s, ry + s * 1.2);
          g.closePath();
          g.fillStyle = '#fff';
          g.fill();
        }
      }
      if (x.res && x.res.zv)
        for (let i = 0; i < x.res.zv; i++)
          this.zvezda(g, q.b[0] + (i - (x.res.zv - 1) / 2) * r * 0.62, q.b[1] + r * 1.18, r * 0.36);
    }
    zvezda(g, x, y, r) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          q = i % 2 ? r * 0.45 : r;
        g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.closePath();
      g.fillStyle = '#FFCE3A';
      g.fill();
      g.lineWidth = 1.6;
      g.strokeStyle = '#1B2850';
      g.stroke();
    }
    klik(e) {
      const r = this.cv.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      let b = null,
        m = 34;
      for (const p of this.pin) {
        const d = Math.hypot(p.x - x, p.y - y) - p.r * 0.5;
        if (d < m) {
          m = d;
          b = p.d;
        }
      }
      if (b) this.cb.vybor(b);
    }
  };
})();
