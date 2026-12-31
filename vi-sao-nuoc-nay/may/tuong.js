/* Cho Fairy-Stockfish chạy trong worker: nhận lệnh UCI, trả từng dòng */
if (!self.FairyXiangqi) importScripts('fairy-xiangqi.js');
const cho = []; let M = null;
self.onmessage = e => M ? M.ccall('lenh', null, ['string'], [e.data]) : cho.push(e.data);
FairyXiangqi({ locateFile: f => (self.GOC || '') + f, print: x => postMessage(x), printErr: () => {} }).then(m => {
  m.ccall('khoi_dong'); M = m; cho.splice(0).forEach(c => m.ccall('lenh', null, ['string'], [c]));
}).catch(e => { throw e; });
