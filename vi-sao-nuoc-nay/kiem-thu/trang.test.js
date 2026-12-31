// node --test kiem-thu/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = path.join(__dirname, '..'), L = require('../luat.js'), GT = require('../giai-thich.js');
test('nước đúng luật khớp python-chess và Fairy-Stockfish trên 400 thế', () => {
  for (const [g, f, ds, chieu] of JSON.parse(fs.readFileSync(path.join(__dirname, 'the-doi-chieu.json')))) {
    const P = L.tuFen(g, f); assert.equal(L.nuoc(P).map(m => L.uci(P, m)).sort().join(' '), ds, f); assert.equal(L.biChieu(P, P.s), chieu, f);
  }
});
test('ký hiệu đọc xuôi đọc ngược như nhau', () => {
  for (const [g, f] of JSON.parse(fs.readFileSync(path.join(__dirname, 'the-doi-chieu.json')))) { const P = L.tuFen(g, f); for (const m of L.nuoc(P)) for (const d of [0, 1]) assert.equal(L.uci(P, L.docNuoc(P, L.kyHieu(P, m, d))), L.uci(P, m)); }
});
test('luật riêng', () => {
  const co = (g, f, u) => !!L.tuUci(L.tuFen(g, f), u);
  assert(co('vua', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1')); assert(!co('vua', 'r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1', 'e1g1'));
  assert(co('vua', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6')); assert(!co('vua', '4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1', 'e5d6'));
  assert(!co('tuong', '4k4/9/9/9/9/9/9/9/4A4/3K5 w - - 0 1', 'e2f1') === false); assert(!co('tuong', '4k4/9/9/9/9/9/9/9/4R4/4K4 w - - 0 1', 'e2d2')); // lộ mặt tướng
  assert(!co('tuong', '3k5/9/9/9/9/9/9/9/1P7/1N2K4 w - - 0 1', 'b1c3')); // cản chân mã
  assert(!co('tuong', '3k5/9/9/9/9/9/9/9/3P5/2B1K4 w - - 0 1', 'c1e3')); // chặn mắt tượng
  assert.equal(L.ketThuc(L.di(L.tuFen('tuong', '3k5/9/2P6/9/9/9/9/9/9/4K4 w - - 0 1'), { f: 65, t: 74 })).loai, 'bi');
});
test('máy cờ tướng tìm ra chiếu hết', async () => {
  const F = require('../may/fairy-xiangqi.js'), ra = [];
  const M = await F({ wasmBinary: fs.readFileSync(path.join(G, 'may/fairy-xiangqi.wasm')), print: x => ra.push(x), printErr() {} });
  M.ccall('khoi_dong'); for (const c of ['setoption name UCI_Variant value xiangqi', 'position fen 2bakab2/9/9/9/9/4C4/9/1C7/9/4K4 w - - 0 1', 'go movetime 200']) M.ccall('lenh', null, ['string'], [c]);
  assert(ra.some(x => /score mate 1 /.test(x))); assert(ra.at(-1).startsWith('bestmove b3e3'));
});
test('được mất khi ăn quân tính cả ăn lại', () => {
  const P = L.tuFen('vua', '4k3/8/3p4/4p3/8/5N2/8/4K3 w - - 0 1'); assert(GT.loiAn(P, L.tuUci(P, 'f3e5')) < 0);
  const Q = L.tuFen('vua', '4k3/8/8/4p3/8/5N2/8/4K3 w - - 0 1'); assert.equal(GT.loiAn(Q, L.tuUci(Q, 'f3e5')), 1);
});
