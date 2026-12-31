/* Vẽ mặt đá mài và bàn cờ. Hạt đá rải bằng số ngẫu nhiên có hạt giống nên lần nào cũng như nhau. */
(function () {
'use strict';
function xx(h) { return () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x6D2B79F5 | 0; return ((h ^ h >>> 13) >>> 0) / 4294967296; }; }
/* rải hạt lên c trong khung w x h; to: cỡ hạt lớn nhất */
function raiDa(c, w, h, nen, hat, to, day, seed, lap) {
  const r = xx(seed); c.fillStyle = nen; c.fillRect(0, 0, w, h);
  const n = w * h * day / (to * to);
  for (let i = 0; i < n; i++) {
    const s = to * (0.12 + 0.88 * Math.pow(r(), 3)), x = r() * w, y = r() * h, k = 4 + (r() * 3 | 0), g = r() * 6.3, d = [];
    for (let j = 0; j < k; j++) { const a = g + (j + r() * 0.7) / k * 6.283, l = s * (0.45 + r() * 0.55); d.push([Math.cos(a) * l, Math.sin(a) * l * 0.8]); }
    c.fillStyle = hat[r() * hat.length | 0];
    for (const ox of lap ? [0, x < to ? w : x > w - to ? -w : 0] : [0]) for (const oy of lap ? [0, y < to ? h : y > h - to ? -h : 0] : [0]) {
      c.beginPath(); d.forEach((p, j) => c[j ? 'lineTo' : 'moveTo'](x + ox + p[0], y + oy + p[1])); c.fill(); if (!lap) break;
    }
  }
}
const giay = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const BANG = {
  sang: { nen: '#c3c5bd', hat: ['#e9eae4', '#d9dbd3', '#aeb2a9', '#9aa097', '#7d847c', '#cdbfa6', '#b9bdb4', '#d2d4cc'], s: '#e4e5dc', hs: ['#f4f5ee', '#cfd1c7', '#d9cfb8', '#b9bdb3', '#eceee6'], d: '#4d7a66', hd: ['#5f8d78', '#3d6654', '#86a898', '#446f5c', '#7fa191', '#31564a'], ke: '#2c3a33', chu: '#2a332e', vach: '#26302b', loang: '#ffffff70', tuong: '#d3cfc0', ht: ['#e6e3d6', '#c2bdab', '#b1ab97', '#ddd8c8', '#cbb99a', '#9f9c8d'] },
  toi: { nen: '#2b2f2d', hat: ['#3a403d', '#232725', '#4a514d', '#1d201f', '#5d655f', '#343936', '#4b443a'], s: '#a9afa5', hs: ['#bac0b5', '#959c91', '#a39a86', '#c6cabf'], d: '#345747', hd: ['#416857', '#2a483b', '#597c6b', '#7d9486', '#243f34'], ke: '#101513', chu: '#c4cbc3', vach: '#1c2320', loang: '#ffffff30', tuong: '#9f9c8f', ht: ['#b0ada0', '#8d8a7d', '#7e7b6f', '#a59f8f', '#978a72'] }
};
/* nền đá cho cả khu bàn cờ */
function nenDa(el, toi) { const m = BANG[toi ? 'toi' : 'sang'], c = giay(840, 840); raiDa(c.getContext('2d'), 840, 840, m.nen, m.hat, 13, 1.5, 7, true); el.style.backgroundImage = `url(${c.toDataURL('image/png')})`; }
/* cv: canvas, g: loại cờ, x: đang xoay bàn, le: lề tính theo ô */
function veBan(cv, g, x, toi, le) {
  const R = cv.getBoundingClientRect(); if (!R.width) return;
  const tl = Math.min(devicePixelRatio || 1, 2.5), W = cv.width = Math.round(R.width * tl), H = cv.height = Math.round(R.height * tl), c = cv.getContext('2d'), m = BANG[toi ? 'toi' : 'sang'];
  const w = g === 'vua' ? 8 : 9, h = g === 'vua' ? 8 : 10, o = W / (w + 2 * le[0]), X = le[0] * o, Y = le[1] * o;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (g === 'vua') {
    const v = o * 0.1; c.fillStyle = m.ke; c.fillRect(X - v, Y - v, 8 * o + 2 * v, 8 * o + 2 * v);
    const A = giay(8 * o, 8 * o), B = giay(8 * o, 8 * o); raiDa(A.getContext('2d'), 8 * o, 8 * o, m.s, m.hs, o * 0.12, 1, 11); raiDa(B.getContext('2d'), 8 * o, 8 * o, m.d, m.hd, o * 0.11, 0.9, 23);
    const k = Math.max(1, o * 0.012);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const S = (i + j) % 2 ? B : A; c.drawImage(S, i * o + k, j * o + k, o - 2 * k, o - 2 * k, X + i * o + k, Y + j * o + k, o - 2 * k, o - 2 * k); }
    c.fillStyle = m.chu; c.font = `500 ${Math.max(11 * tl, o * 0.2)}px "Alegreya Sans",sans-serif`;
    for (let i = 0; i < 8; i++) { c.fillText('abcdefgh'[x ? 7 - i : i], X + (i + 0.5) * o, Y + 8 * o + le[1] * o * 0.56); c.fillText(x ? i + 1 : 8 - i, X * 0.45, Y + (i + 0.5) * o); }
    return;
  }
  /* cờ tướng: mặt đá sáng hơn, kẻ vạch sơn */
  const A = giay(W, H); raiDa(A.getContext('2d'), W, H, m.tuong, m.ht, o * 0.12, 1.2, 31);
  const bx = X + o * 0.0, by = Y + o * 0.0; c.drawImage(A, bx, by, 9 * o, 10 * o, bx, by, 9 * o, 10 * o);
  const px = i => X + (i + 0.5) * o, py = j => Y + (j + 0.5) * o;
  const net = (d, ve) => { for (const [mau, le2] of [[m.loang, d * 0.6], [m.vach, 0]]) { c.strokeStyle = mau; c.lineWidth = d; c.save(); c.translate(le2, le2); c.beginPath(); ve(); c.stroke(); c.restore(); } };
  c.lineCap = 'square';
  net(Math.max(1.2, o * 0.022), () => {
    for (let j = 0; j < 10; j++) { c.moveTo(px(0), py(j)); c.lineTo(px(8), py(j)); }
    for (let i = 0; i < 9; i++) { if (i === 0 || i === 8) { c.moveTo(px(i), py(0)); c.lineTo(px(i), py(9)); } else for (const [a, b] of [[0, 4], [5, 9]]) { c.moveTo(px(i), py(a)); c.lineTo(px(i), py(b)); } }
    for (const j of [0, 7]) { c.moveTo(px(3), py(j)); c.lineTo(px(5), py(j + 2)); c.moveTo(px(5), py(j)); c.lineTo(px(3), py(j + 2)); }
    for (const [i, j] of [[1,2],[7,2],[1,7],[7,7],[0,3],[2,3],[4,3],[6,3],[8,3],[0,6],[2,6],[4,6],[6,6],[8,6]]) for (const sx of [-1, 1]) { if (i + sx < 0 || i + sx > 8) continue; for (const sy of [-1, 1]) { const a = px(i) + sx * o * 0.07, b = py(j) + sy * o * 0.07, l = o * 0.12; c.moveTo(a + sx * l, b); c.lineTo(a, b); c.lineTo(a, b + sy * l); } }
  });
  net(Math.max(2, o * 0.045), () => { const v = o * 0.09; c.rect(px(0) - v, py(0) - v, 8 * o + 2 * v, 9 * o + 2 * v); });
  c.fillStyle = m.vach; c.globalAlpha = 0.72;
  self.CHU_HAN.song.forEach((d, i) => { c.save(); const s = o * 0.6 / 1000; c.translate(px([1.25, 2.25, 5.75, 6.75][i]) - 500 * s, py(4.5) - 500 * s); c.scale(s, s); c.fill(new Path2D(d)); c.restore(); });
  c.globalAlpha = 1; c.fillStyle = m.chu; c.font = `500 ${Math.max(11 * tl, o * 0.21)}px "Alegreya Sans",sans-serif`;
  for (let i = 0; i < 9; i++) { c.fillText(i + 1, px(i), Y - le[1] * o * 0.42); c.fillText(9 - i, px(i), Y + 10 * o + le[1] * o * 0.46); }
}
self.MatBan = { nenDa, veBan };
})();
