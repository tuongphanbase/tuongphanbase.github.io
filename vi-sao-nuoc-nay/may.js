/* Nói chuyện với máy cờ chạy trong worker. Mỗi lần hỏi là một lượt nghĩ ngắn, xếp hàng lần lượt. */
(function () {
'use strict';
const TEP = { vua: 'may/stockfish-19-lite-single.js', tuong: 'may/tuong.js' };
const diem = l => l.mate ? (l.mate > 0 ? 100000 - l.mate * 100 : -100000 - l.mate * 100) : l.cp;
/* lấy độ sâu lớn nhất đã có đủ các dòng; máy bị cắt giữa chừng thì lùi một tầng */
function chon(tang, n) {
  const ds = [...tang.keys()].sort((a, b) => b - a); if (!ds.length) return [];
  const du = Math.max(...ds.map(d => tang.get(d).filter(Boolean).length));
  for (const d of ds) { const k = tang.get(d).filter(Boolean); if (k.length >= Math.min(n, du) && new Set(k.map(x => x.pv[0])).size === k.length) return k; }
  return [tang.get(ds[0]).find(Boolean)];
}
async function goi(g) {
  const goc = new URL('may/', document.baseURI).href, lay = async f => { const r = await fetch(goc + f); if (!r.ok) throw Error('không tải được ' + f); return r.text(); };
  const ma = g === 'vua' ? await lay('stockfish-19-lite-single.js') : `self.GOC=${JSON.stringify(goc)};` + await lay('fairy-xiangqi.js') + ';\n' + await lay('tuong.js');
  return URL.createObjectURL(new Blob([ma], { type: 'text/javascript' })) + (g === 'vua' ? '#' + encodeURIComponent(goc + 'stockfish-19-lite-single.wasm') : '');
}
class May {
  constructor(g) {
    this.multi = 0; this.hang = Promise.resolve();
    /* thường thì mở thẳng worker từ tệp; nơi nào chặn cách đó thì gói mã lại thành blob rồi mở */
    this.san = this.mo(g, () => new Worker(TEP[g]), 12000).catch(() => goi(g).then(u => this.mo(g, () => new Worker(u), 45000)));
    this.san.catch(() => {});
  }
  mo(g, tao, cho) {
    return new Promise((ok, loi) => {
      const w = this.w = tao(), hen = setTimeout(() => { w.terminate(); loi(Error('máy cờ không trả lời')); }, cho);
      w.onmessage = e => String(e.data).split('\n').forEach(l => this.nghe && this.nghe(l));
      w.onerror = e => { clearTimeout(hen); w.terminate(); loi(Error(e.message || 'không mở được máy cờ')); };
      this.nghe = l => { if (l.startsWith('uciok')) { clearTimeout(hen); this.nghe = null; ok(); } };
      this.gui('uci');
      if (g === 'tuong') this.gui('setoption name UCI_Variant value xiangqi');
      this.gui('setoption name Hash value 32');
    });
  }
  gui(x) { this.w.postMessage(x); }
  /* o: {ms, multi, chi:[uci], con: () => còn cần nữa không} */
  xem(fen, o) {
    o = o || {};
    const viec = this.hang.then(() => this.san).then(() => new Promise((ok, bo) => {
      if (o.con && !o.con()) return bo(BO);
      const tang = new Map(), n = o.multi || 1;
      if (n !== this.multi) { this.gui('setoption name MultiPV value ' + n); this.multi = n; }
      this.nghe = l => {
        if (l.startsWith('bestmove')) { this.nghe = null; return ok(chon(tang, n).filter(Boolean).sort((a, b) => diem(b) - diem(a))); }
        const m = /^info depth (\d+).*? multipv (\d+) score (cp|mate) (-?\d+)(?: (upper|lower)bound)?.*? pv (.+)$/.exec(l);
        if (m && !m[5]) { const d = +m[1]; if (!tang.has(d)) tang.set(d, []); tang.get(d)[+m[2] - 1] = { sau: d, [m[3]]: +m[4], pv: m[6].trim().split(' ') }; }
      };
      this.gui('position fen ' + fen);
      this.gui('go movetime ' + (o.ms || 300) + (o.chi ? ' searchmoves ' + o.chi.join(' ') : ''));
    }));
    this.hang = viec.catch(() => {});
    return viec;
  }
}
const BO = new Error('bỏ');
May.BO = BO;
self.May = May;
})();
