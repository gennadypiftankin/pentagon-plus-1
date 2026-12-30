/* Расшифровка уроков своими силами. Нужна только на адресах без https (например, в школьной сети):
   там браузеры прячут встроенную криптографию. AES-256 в режиме счётчика, как внутри GCM. Файл загружается по необходимости. */
(function () {
  'use strict';
  // таблица замен по определению AES: обратный элемент поля GF(2⁸) и пять циклических сдвигов
  const S = new Uint8Array(256),
    sdvig = (x, n) => ((x << n) | (x >> (8 - n))) & 255,
    dva = (x) => ((x << 1) ^ (x & 128 ? 0x11b : 0)) & 255;
  for (let p = 1, q = 1, i = 0; i < 255; i++) {
    p = p ^ dva(p);
    q ^= q << 1;
    q ^= q << 2;
    q = (q ^ (q << 4)) & 255;
    if (q & 128) q ^= 9;
    S[p] = q ^ sdvig(q, 1) ^ sdvig(q, 2) ^ sdvig(q, 3) ^ sdvig(q, 4) ^ 0x63;
  }
  S[0] = 0x63;
  // ключ 32 байта → 15 раундовых ключей по 16 байт
  const razvernut = (kl) => {
    const w = new Uint8Array(240);
    w.set(kl);
    for (let i = 32, r = 1; i < 240; i += 4) {
      let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
      if (i % 32 === 0) {
        t = [S[t[1]] ^ r, S[t[2]], S[t[3]], S[t[0]]];
        r = dva(r);
      } else if (i % 32 === 16) t = t.map((x) => S[x]);
      for (let j = 0; j < 4; j++) w[i + j] = w[i + j - 32] ^ t[j];
    }
    return w;
  };
  const blok = (w, vh) => {
    let a = vh.map((x, i) => x ^ w[i]);
    for (let r = 1; r <= 14; r++) {
      const b = new Uint8Array(16);
      for (let c = 0; c < 4; c++) for (let s = 0; s < 4; s++) b[4 * c + s] = S[a[(4 * (c + s) + s) % 16]];
      if (r < 14)
        for (let c = 0; c < 16; c += 4) {
          const [x, y, z, q] = b.subarray(c, c + 4),
            v = x ^ y ^ z ^ q;
          b[c] = x ^ v ^ dva(x ^ y);
          b[c + 1] = y ^ v ^ dva(y ^ z);
          b[c + 2] = z ^ v ^ dva(z ^ q);
          b[c + 3] = q ^ v ^ dva(q ^ x);
        }
      a = b.map((x, i) => x ^ w[16 * r + i]);
    }
    return a;
  };
  // kl — ключ, iv — 12 байт, sh — шифртекст без подписи
  window.aesOtkryt = (kl, iv, sh) => {
    const w = razvernut(kl),
      sch = new Uint8Array(16),
      o = new Uint8Array(sh.length);
    sch.set(iv);
    for (let i = 0, n = 2; i < sh.length; i += 16, n++) {
      new DataView(sch.buffer).setUint32(12, n);
      const k = blok(w, sch);
      for (let j = 0; j < 16 && i + j < sh.length; j++) o[i + j] = sh[i + j] ^ k[j];
    }
    return o;
  };
})();
