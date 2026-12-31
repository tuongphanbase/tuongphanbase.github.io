/* Từ cái tên tới hình đã in. Cần một hàm tạo canvas để chạy được cả trong trang lẫn khi kiểm thử. */
(function (g) {
  'use strict';
  const HOA = 40;                 // chiều cao chữ hoa, tính bằng điểm ảnh
  const LE = 56, DONG = 88;       // lề hai bên, khoảng cách hai dòng
  function Xuong(taoCanvas, phong) {
    const cx = (w, h) => taoCanvas(w, h).getContext('2d', { willReadFrequently: true });
    const thu = cx(200, 200); thu.font = '600 100px ' + phong;
    const co = HOA / (thu.measureText('H').actualBoundingBoxAscent / 100), font = '600 ' + co + 'px ' + phong, GIAN = 0.05 * co;
    const TREN = Math.round(HOA * 1.55), YC = HOA * 2;   // ô đọc: từ trên dấu tới dưới dấu nặng
    const kho = new Map();
    thu.font = font; const khoRong = new Map(), rong = c => { let r = khoRong.get(c); if (r === undefined) khoRong.set(c, r = thu.measureText(c).width); return r; };
    const lay = (x, w, h) => { const d = x.getImageData(0, 0, w, h).data, r = new Float32Array(w * h); for (let i = 0; i < r.length; i++) r[i] = d[i * 4] / 255; return r; };
    function nenDen(x, w, h) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = font; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; }
    function khuon(c, w) { const k = c + w; let r = kho.get(k);
      if (!r) { const x = cx(w, YC); nenDen(x, w, YC); x.fillText(c, w / 2, TREN); r = lay(x, w, YC); kho.set(k, r); } return r; }
    // Chia tên thành tối đa hai dòng, ở khoảng trắng gần giữa nhất
    function chia(ten, so) { if (so < 2 || !ten.includes(' ')) return [ten];
      let tot = -1, d = 1e9; for (let i = 0; i < ten.length; i++) if (ten[i] === ' ') { const k = Math.abs(rong(ten.slice(0, i)) - rong(ten.slice(i + 1))); if (k < d) { d = k; tot = i; } }
      return [ten.slice(0, tot), ten.slice(tot + 1)]; }
    function matNa(ten, soDong) {
      ten = ten.normalize('NFC'); const dong = chia(ten, soDong || 1), H = dong.length > 1 ? 256 : 128;
      const dai = dong.map(t => [...t].reduce((a, c) => a + (c === ' ' ? rong(' ') : rong(c) + GIAN), 0)), mx = Math.max(...dai);
      let W = 256; while (W < mx + 2 * LE) W *= 2;
      const o = [], nen0 = dong.length > 1 ? 106 : 82;
      dong.forEach((t, i) => { let x = (W - dai[i]) / 2;
        if (i) o.push({ c: ' ', x: 0, w: 4, y: 0, an: true });
        for (const c of t) { const a = c === ' ' ? rong(' ') : rong(c) + GIAN; o.push({ c, x: Math.round(x), w: Math.max(4, Math.round(a)), y: nen0 + i * DONG - TREN }); x += a; } });
      const v = cx(W, H); nenDen(v, W, H); for (const k of o) if (k.c !== ' ') v.fillText(k.c, k.x + k.w / 2, k.y + TREN);
      return { ten, W, H, mat: lay(v, W, H), o, trai: Math.floor((W - mx) / 2), phai: Math.ceil((W + mx) / 2), tren: nen0 - TREN, duoi: nen0 + (dong.length - 1) * DONG + YC - TREN, nen: nen0 };
    }
    /* tiSo = chiều cao chữ hoa chia (λ/NA) */
    function dat(m, I) {
      const ng = g.Quang.nguong(I, m.matGoc || m.mat), hinh = new Uint8Array(I.length);
      for (let i = 0; i < I.length; i++) hinh[i] = I[i] >= ng ? 1 : 0;
      const kq = g.Doc.doc(hinh, m.W, m.o, YC, khuon, rong);
      return { I, ng, hinh, kq, doc: kq.map(k => k.c).join('') };
    }
    const inRa = (m, tiSo, tuy) => dat(m, g.Quang.anhQuang(m.mat, m.W, m.H, HOA / tiSo, tuy));
    /* Hạt bụi chắn sáng: đĩa đường kính d điểm ảnh */
    function thaBui(m, ds, d) { if (!ds.length) return m; const mat = m.mat.slice();
      for (const [bx, by] of ds) { const r = d / 2; for (let y = Math.max(0, Math.floor(by - r)); y <= Math.min(m.H - 1, by + r); y++) for (let x = Math.max(0, Math.floor(bx - r)); x <= Math.min(m.W - 1, bx + r); x++) if ((x - bx) ** 2 + (y - by) ** 2 <= r * r) mat[y * m.W + x] = 0; }
      return Object.assign({}, m, { mat, matGoc: m.mat }); }
    const duDau = (m, r) => r.doc === m.ten;
    const conChu = (m, r) => g.Doc.boDau(r.kq.map(k => k.doan).join('')) === g.Doc.boDau(m.ten);
    return { matNa, inRa, dat, khuon, thaBui, duDau, conChu, HOA };
  }
  g.Ten = { Xuong, HOA };
})(typeof self !== 'undefined' ? self : globalThis);
