// Chạy trong Web Worker: đo chiều sâu, tách nền, dựng khối nổi. Không làm đứng trang.
import { napOrt, taiMoHinh, doSau, tachNen, dungNoi, GOI_Y } from './noi.js';
let may = null, epWasm = false, kho = {};          // kho: kết quả của ảnh đang dùng, để đổi thông số là dựng lại ngay
const bao = (chu, so) => postMessage({ bao: chu, so });
async function nap() {
  if (may) return may;
  const { ort, gpu } = await napOrt({ base: './', epWasm });
  const m = await taiMoHinh(ort, { base: './model/', gpu, onProgress: (n, t) => bao(`Tải mô hình đo chiều sâu ${(n / 1e6).toFixed(0)}/${(t / 1e6).toFixed(0)} MB`, n / t) });
  return may = { ...m, gpu };
}
async function lam({ so, anh, opts }) {
  if (anh) kho = { anh };
  const m = await nap(), a = kho.anh;
  if (!kho.sau) { bao('Đo chiều sâu của ảnh'); kho.sau = await doSau(m.depth, a, { canh: m.gpu ? 742 : 518 }); }
  if (opts.boNen && !kho.nen) { bao('Tách vật khỏi nền'); kho.nen = await tachNen(m.mask, a); }
  bao('Dựng khối');
  const g = GOI_Y[opts.loai], L = dungNoi({ ...a, depth: kho.sau, mask: opts.boNen ? kho.nen : null, opts: { ...g, ...opts } });
  postMessage({ so, xong: L }, [L.positions.buffer, L.normals.buffer, L.uvs.buffer, L.indices.buffer]);
}
let hang = Promise.resolve();
onmessage = ({ data }) => { hang = hang.then(async () => {
  try { await lam(data); }
  catch (e) {
    if (may?.gpu && !epWasm) { epWasm = true; may = null; kho = { anh: kho.anh }; bao('Card đồ họa không chạy được, chuyển sang bộ xử lý'); try { return await lam({ ...data, anh: null }); } catch (f) { e = f; } }
    postMessage({ so: data.so, loi: String(e?.message || e) });
  }
}); };
