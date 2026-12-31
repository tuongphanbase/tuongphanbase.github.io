/* Người đọc máy: nhìn hình đã in, đoán từng chữ là chữ Việt nào.
   Mỗi ô chữ được so với mọi chữ cái tiếng Việt cùng cỡ, vẽ nét chuẩn; chữ giống nhất thắng.
   Giống dưới MUC thì coi như không đọc được. */
(function (g) {
  'use strict';
  const MUC = 0.64;
  const goc = 'a ă â b c d đ e ê g h i k l m n o ô ơ p q r s t u ư v x y'.split(' ');
  const thanh = ['', '\u0300', '\u0309', '\u0303', '\u0301', '\u0323'];
  const nguyenAm = new Set('aăâeêioôơuưy');
  const thuong = []; for (const c of goc) for (const t of nguyenAm.has(c) ? thanh : ['']) thuong.push((c + t).normalize('NFC'));
  const hoa = thuong.map(c => c.toUpperCase());
  const so = '0123456789'.split('');
  const nhom = c => /[0-9]/.test(c) ? so : (c !== c.toLowerCase() ? hoa : thuong);
  /* Chữ ngoài bảng chữ cái Việt (f, j, w, z, é…) chỉ được đoán khi chính ô đó có chữ ấy */
  const ung = c => { const n = nhom(c); return n.includes(c) ? n : [...n, c]; };
  const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');
  function giong(A, B, n, dich) { // hệ số tương quan
    let sa = 0, sb = 0, ab = 0, aa = 0, bb = 0;
    for (let i = 0; i < n; i++) { const a = A[i], b = B[i]; sa += a; sb += b; ab += a * b; aa += a * a; bb += b * b; }
    const va = aa - sa * sa / n, vb = bb - sb * sb / n; return va <= 0 || vb <= 0 ? 0 : (ab - sa * sb / n) / Math.sqrt(va * vb);
  }
  /* o: {x, y, w, c} ô của từng chữ; hinh: hình đã in; khuon(c, w): hình chuẩn của chữ c trong ô rộng w;
     rong(c): bề rộng tự nhiên, chữ quá rộng so với ô thì khỏi đoán */
  function doc(hinh, W, o, cao, khuon, rong) {
    return o.map(k => {
      if (k.c === ' ') return { c: ' ', doan: ' ', d: 1 };
      const w = k.w, x0 = k.x, n = w * cao, A = new Float32Array(n);
      for (let y = 0; y < cao; y++) for (let x = 0; x < w; x++) A[y * w + x] = hinh[(y + k.y) * W + x + x0] || 0;
      let tot = '', d = -1; for (const c of ung(k.c)) { if (rong(c) > w * 1.3) continue; const s = giong(A, khuon(c, w), n); if (s > d) { d = s; tot = c; } }
      return { c: d >= MUC ? tot : '□', doan: tot, d };
    });
  }
  g.Doc = { doc, boDau, thuong, hoa, MUC };
})(typeof self !== 'undefined' ? self : globalThis);
