// noi.js - mot anh -> chieu sau -> khoi noi kin (khong dung DOM; chay trong Web Worker va node)
// Mo hinh: Depth Anything V2 Small (Apache-2.0), U2-Netp (Apache-2.0). Chay bang onnxruntime-web (MIT).

// ---------------------------------------------------------------- nap onnxruntime + mo hinh
export async function coWebGPU() {
  try { return !!(globalThis.navigator?.gpu && await navigator.gpu.requestAdapter()); } catch { return false; }
}
/** Nap dung ban onnxruntime-web: co WebGPU -> ban 28,7 MB, khong -> ban WASM 14,8 MB.
 *  base: thu muc chua ort/ (URL tuyet doi hoac tuong doi voi noi.js). */
export async function napOrt({ base = './', epWasm = false } = {}) {
  const goc = new URL(base, import.meta.url), gpu = !epWasm && await coWebGPU();
  const ort = await import(new URL(gpu ? 'ort/ort.webgpu.min.mjs' : 'ort/ort.wasm.min.mjs', goc).href);
  ort.env.wasm.numThreads = 1;               // GitHub Pages khong co COOP/COEP
  ort.env.wasm.wasmPaths = new URL('ort/', goc).href;
  ort.env.logLevel = 'error';
  return { ort, gpu };
}
const TEP = {
  depth: { gpu: 'dav2s-w8.onnx', wasm: 'dav2s-s8.onnx', nhan: 'depth' },
  mask: { gpu: 'u2netp.onnx', wasm: 'u2netp.onnx', nhan: 'mask' },
};
const CO = { 'dav2s-w8.onnx': 25378831, 'dav2s-s8.onnx': 25463270, 'u2netp.onnx': 4574861 };

async function taiTep(url, bao, nap = globalThis.fetch) {
  const r = await nap(url);
  if (!r.ok) throw new Error('Khong tai duoc ' + url + ' (' + r.status + ')');
  if (!r.body?.getReader) { const b = new Uint8Array(await r.arrayBuffer()); bao(b.length); return b; }
  const doc = r.body.getReader(), khuc = []; let n = 0;
  for (;;) { const { done, value } = await doc.read(); if (done) break; khuc.push(value); n += value.length; bao(n); }
  const b = new Uint8Array(n); let o = 0; for (const k of khuc) { b.set(k, o); o += k.length; }
  return b;
}
/** base: thu muc chua cac tep .onnx. Tra ve {depth, mask, ep:{depth, mask}} (session cua ort). */
export async function taiMoHinh(ort, { base = './model/', onProgress = () => {}, can = ['depth', 'mask'], gpu, fetch: nap } = {}) {
  dungOrt(ort);
  const goc = new URL(base, import.meta.url).href;
  if (gpu === undefined) gpu = !!ort.env?.webgpu && await coWebGPU();
  const ds = can.map(k => ({ k, ten: TEP[k][gpu ? 'gpu' : 'wasm'], n: 0 }));
  const tong = ds.reduce((s, d) => s + CO[d.ten], 0), ra = { ep: {} };
  for (const d of ds) {
    const bao = n => { d.n = n; onProgress(Math.min(tong, ds.reduce((s, e) => s + e.n, 0)), tong, d.k); };
    let bytes = await taiTep(goc + d.ten, bao, nap);
    const tao = ep => ort.InferenceSession.create(bytes, { executionProviders: [ep], graphOptimizationLevel: 'all' });
    if (gpu) {
      try { ra[d.k] = await tao('webgpu'); ra.ep[d.k] = 'webgpu'; }
      catch (e) { ra.loiGPU = String(e?.message || e); gpu = false; }
    }
    if (!ra[d.k]) { ra[d.k] = await tao('wasm'); ra.ep[d.k] = 'wasm'; }
    bytes = null;
  }
  return ra;
}

// ---------------------------------------------------------------- co gian anh (loc tam giac, chong rang cua)
function trongSo(a, b) {
  const ti = a / b, sup = Math.max(1, ti), bat = new Int32Array(b), ws = [];
  for (let i = 0; i < b; i++) {
    const c = (i + .5) * ti, lo = Math.max(0, Math.floor(c - sup)), hi = Math.min(a, Math.ceil(c + sup)), w = []; let s = 0;
    for (let j = lo; j < hi; j++) { const v = Math.max(0, 1 - Math.abs(j + .5 - c) / sup); w.push(v); s += v; }
    bat[i] = lo; ws.push(w.map(v => v / s));
  }
  return { bat, ws };
}
/** src: mang so, k kenh xen ke, lay nk kenh dau */
export function coGian(src, w, h, W, H, k = 1, nk = k) {
  const X = trongSo(w, W), Y = trongSo(h, H), t = new Float32Array(W * h * nk), out = new Float32Array(W * H * nk);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const ww = X.ws[x], b = (y * w + X.bat[x]) * k, o = (y * W + x) * nk;
    for (let c = 0; c < nk; c++) { let s = 0; for (let j = 0; j < ww.length; j++) s += ww[j] * src[b + j * k + c]; t[o + c] = s; }
  }
  const R = W * nk;
  for (let y = 0; y < H; y++) {
    const ww = Y.ws[y], b = Y.bat[y], o = y * R;
    for (let j = 0; j < ww.length; j++) { const a = ww[j], q = (b + j) * R; for (let x = 0; x < R; x++) out[o + x] += a * t[q + x]; }
  }
  return out;
}
const TB = [.485, .456, .406], DL = [.229, .224, .225];
function chuan(rgba, w, h, W, H, max1) {
  const a = coGian(rgba, w, h, W, H, 4, 3), n = W * H, x = new Float32Array(3 * n);
  let m = 255; if (max1) { m = 1; for (const v of a) if (v > m) m = v; }
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (a[i * 3 + c] / m - TB[c]) / DL[c];
  return x;
}
let Tensor = null;
/** taiMoHinh tu goi. Chi can goi tay khi tu tao session. */
export function dungOrt(ort) { Tensor = ort.Tensor; }
async function chay(session, x, H, W) {
  if (!Tensor) throw new Error('Goi taiMoHinh(ort, ...) hoac dungOrt(ort) truoc');
  const t = new Tensor('float32', x, [1, 3, H, W]);
  const r = await session.run({ [session.inputNames[0]]: t }, [session.outputNames[0]]);
  const o = r[session.outputNames[0]]; const d = o.getData ? await o.getData() : o.data; const kq = Float32Array.from(d); o.dispose?.(); return kq;
}
/** opts.canh: canh dai dua vao mo hinh (boi 14), mac dinh 518; 700 net hon, cham gap doi */
export async function doSau(session, { rgba, w, h }, { canh = 518 } = {}) {
  const f = canh / Math.max(w, h), W = Math.max(14, Math.round(w * f / 14) * 14), H = Math.max(14, Math.round(h * f / 14) * 14);
  const d = await chay(session, chuan(rgba, w, h, W, H), H, W);
  let lo = Infinity, hi = -Infinity; for (const v of d) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const k = 1 / Math.max(1e-6, hi - lo); for (let i = 0; i < d.length; i++) d[i] = (d[i] - lo) * k;
  return { depth: d, w: W, h: H, tho: [lo, hi] };   // tho: gia tri goc (nghich dao khoang cach) ung voi 0 va 1
}
/** Mat na vat the, vien duoc nan theo anh bang bo loc dan (guided filter) */
export async function tachNen(session, { rgba, w, h }, { canh = 512 } = {}) {
  const m = await chay(session, chuan(rgba, w, h, 320, 320, true), 320, 320);
  let lo = Infinity, hi = -Infinity; for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < m.length; i++) m[i] = (m[i] - lo) / Math.max(1e-6, hi - lo);
  const f = canh / Math.max(w, h), W = Math.max(8, Math.round(w * f)), H = Math.max(8, Math.round(h * f));
  const M = coGian(m, 320, 320, W, H), g = xam(rgba, w, h, W, H), q = locDan(g, M, W, H, 5, 1e-3);
  for (let i = 0; i < q.length; i++) q[i] = Math.min(1, Math.max(0, (q[i] - .1) / .8));
  return { mask: q, w: W, h: H };
}
function xam(rgba, w, h, W, H) {
  const a = coGian(rgba, w, h, W, H, 4, 3), g = new Float32Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = (a[i * 3] * .299 + a[i * 3 + 1] * .587 + a[i * 3 + 2] * .114) / 255;
  return g;
}
function hop(a, w, h, r) {  // trung binh o vuong (2r+1), bien cat ngan
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  const dong = (src, dst, n, st, b) => { let s = 0, c = 0; for (let i = 0; i < Math.min(r, n); i++) { s += src[b + i * st]; c++; }
    for (let i = 0; i < n; i++) { if (i + r < n) { s += src[b + (i + r) * st]; c++; } if (i - r - 1 >= 0) { s -= src[b + (i - r - 1) * st]; c--; } dst[b + i * st] = s / c; } };
  for (let y = 0; y < h; y++) dong(a, t, w, 1, y * w); for (let x = 0; x < w; x++) dong(t, o, h, w, x); return o;
}
function locDan(I, p, w, h, r, eps) {
  const n = I.length, nh = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o; };
  const mI = hop(I, w, h, r), mp = hop(p, w, h, r), cII = hop(nh(I, I), w, h, r), cIp = hop(nh(I, p), w, h, r), a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = (cIp[i] - mI[i] * mp[i]) / (cII[i] - mI[i] * mI[i] + eps); b[i] = mp[i] - a[i] * mI[i]; }
  const A = hop(a, w, h, r), B = hop(b, w, h, r), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = A[i] * I[i] + B[i]; return o;
}

// ---------------------------------------------------------------- mat phang tuong
function rng(s) { return () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; }; }
/** Mat tuong phang trong khong gian = mat phang trong nghich dao khoang cach: d = a*x + b*y + c, x,y trong [-.5,.5] */
export function timTuong(D, gw, gh, ok) {
  const P = [], R = rng(12345);
  for (let i = 0; i < D.length; i++) if (ok[i]) P.push(i);
  if (P.length < 50) return null;
  const S = []; for (let i = 0; i < 3000; i++) S.push(P[R() * P.length | 0]);
  const X = i => (i % gw) / (gw - 1) - .5, Y = i => (i / gw | 0) / (gh - 1) - .5;
  const nang = i => Y(i) < .2 ? 1 : .35;          // phan duoi anh thuong la san, cay
  let tot = null, diem = 0; const tau = .02;
  for (let k = 0; k < 900; k++) {
    const i = S[R() * S.length | 0], j = S[R() * S.length | 0], l = S[R() * S.length | 0];
    const x1 = X(j) - X(i), y1 = Y(j) - Y(i), x2 = X(l) - X(i), y2 = Y(l) - Y(i), t = x1 * y2 - x2 * y1; if (Math.abs(t) < .008) continue;
    const e1 = D[j] - D[i], e2 = D[l] - D[i], a = (e1 * y2 - e2 * y1) / t, b = (x1 * e2 - x2 * e1) / t, c = D[i] - a * X(i) - b * Y(i);
    if (c <= 0 || Math.abs(b) > .5 * c || Math.abs(a) > 1.4 * c) continue;     // mat dat co do doc doc rat lon -> loai
    let s = 0; for (const q of S) { const p = a * X(q) + b * Y(q) + c; if (Math.abs(D[q] - p) < tau * p) s += nang(q); }
    if (s > diem) { diem = s; tot = [a, b, c]; }
  }
  if (!tot) return null;
  let sai = .02;
  for (let lap = 0; lap < 5; lap++) {               // binh phuong toi thieu tren cac diem khop
    const [a, b, c] = tot, M = new Float64Array(9), v = new Float64Array(3), du = [];
    for (const q of P) { const x = X(q), y = Y(q), p = a * x + b * y + c, r = (D[q] - p) / p, w = Math.max(0, 1 - (r / (sai * 1.5)) ** 2) ** 2 * nang(q); if (!(p > 0) || w <= 0) continue;
      du.push(Math.abs(r)); const u = [x, y, 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) M[i * 3 + j] += w * u[i] * u[j]; v[i] += w * u[i] * D[q]; } }
    const s = giai3(M, v); if (!s) break; tot = s; du.sort((x, y) => x - y); sai = Math.max(.004, Math.min(.02, 3 * (du[du.length >> 1] || .01)));
  }
  let kh = 0; for (const q of P) { const p = tot[0] * X(q) + tot[1] * Y(q) + tot[2]; if (Math.abs(D[q] - p) < .02 * p) kh++; }
  return { a: tot[0], b: tot[1], c: tot[2], khop: kh / P.length, sai: sai / 3 };
}
function giai3(M, v) {
  const [a, b, c, d, e, f, g, h, i] = M, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, D = a * A + b * B + c * C; if (Math.abs(D) < 1e-12) return null;
  return [(A * v[0] + (c * h - b * i) * v[1] + (b * f - c * e) * v[2]) / D, (B * v[0] + (a * i - c * g) * v[1] + (c * d - a * f) * v[2]) / D, (C * v[0] + (b * g - a * h) * v[1] + (a * e - b * d) * v[2]) / D];
}

// ---------------------------------------------------------------- dung khoi noi
export const MAC_DINH = {
  doNoi: .12,     // do nhoi / be ngang
  deDay: .03,     // day de / be ngang
  canh: 400,      // so dinh canh dai
  muot: .5,       // 0..1
  chiTiet: 0,     // 0..1 them van nho tu do sang toi cua anh (khong phai chieu sau that)
  boNen: false, boTroi: false, phang: false,
  epPhang: 1,     // 0..1, nha: khu do vong tu tu cua mat tuong (giu nguyen chi tiet nho nhu cua so)
  nguongTroi: .4, // phan xa hon tuong 1/.4 = 2,5 lan coi la troi / hau canh
  motManh: true,  // chi giu manh lon nhat khi cat
};
export const GOI_Y = {
  nha: { phang: true, boTroi: true, boNen: false, doNoi: .1, deDay: .02, muot: .4, chiTiet: 0 },
  vat: { phang: false, boTroi: false, boNen: true, doNoi: .45, deDay: .02, muot: .4, chiTiet: 0 },
};
const pv = (a, p) => { const s = Float32Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : 0; };

export function dungNoi({ rgba, w, h, depth, mask = null, opts = {} }) {
  const o = { ...MAC_DINH, ...opts }, dai = Math.max(16, Math.min(1200, o.canh | 0));
  const gw = w >= h ? dai : Math.max(8, Math.round(dai * w / h)), gh = w >= h ? Math.max(8, Math.round(dai * h / w)) : dai, N = gw * gh;
  let dd = depth.depth || depth, dw = depth.w, dh = depth.h; const lech = depth.tho ? depth.tho[0] / Math.max(1e-6, depth.tho[1] - depth.tho[0]) : 0;
  if (!dw) throw new Error('depth phai la {depth,w,h}');
  const D = coGian(dd, dw, dh, gw, gh); if (lech) for (let i = 0; i < N; i++) D[i] += lech;   // tra lai goc 0 = vo cung
  let giu = new Uint8Array(N).fill(1);

  if (o.boNen && mask) { const M = coGian(mask.mask || mask, mask.w, mask.h, gw, gh); for (let i = 0; i < N; i++) giu[i] = M[i] >= .5 ? 1 : 0;
    // mat na hay dinh vai manh nen: bo phan nam xa han phia sau vat, cach vat bang mot khoang trong ve chieu sau
    const q = []; for (let i = 0; i < N; i++) if (giu[i]) q.push(D[i]); const m = pv(q, .5), t = pv(q, .1), lui = Math.max(.12 * m, 1.6 * (m - t));
    for (let i = 0; i < N; i++) if (giu[i] && D[i] < m - lui) giu[i] = 0; }
  const dmax = pv(D, .999), khacTroi = new Uint8Array(N); for (let i = 0; i < N; i++) khacTroi[i] = giu[i] && D[i] > .03 * dmax ? 1 : 0;
  let tuong = null;
  if (o.phang) { tuong = timTuong(D, gw, gh, khacTroi); if (tuong && tuong.khop < .12) tuong = null; }
  const mp = i => tuong.a * ((i % gw) / (gw - 1) - .5) + tuong.b * ((i / gw | 0) / (gh - 1) - .5) + tuong.c;
  if (o.boTroi) {
    const co = []; for (let i = 0; i < N; i++) if (khacTroi[i]) co.push(D[i]); const giua = pv(co, .35);
    for (let i = 0; i < N; i++) if (D[i] < o.nguongTroi * (tuong ? Math.max(.3 * tuong.c, mp(i)) : giua)) giu[i] = 0;
  }
  // ---- o luoi giu lai, don manh vun, va cho cham goc
  const cw = gw - 1, ch = gh - 1; let O = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * gw + x; O[y * cw + x] = giu[i] + giu[i + 1] + giu[i + gw] + giu[i + gw + 1] >= 3 ? 1 : 0; }
  const catBo = o.boTroi || (o.boNen && mask); let boCat = false;
  if (catBo) {
    donDep(O, cw, ch, o.motManh); let n = 0; for (const v of O) n += v;
    if (n < .01 * O.length) { O.fill(1); boCat = true; }        // cat gan het -> khong cat, bao lai trong thongTin
  }
  vaGoc(O, cw, ch);
  // ---- dinh thuoc khoi; dinh "trong" (cach vien 2 o) de lay cao do sach
  const dung = new Uint8Array(N); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (O[y * cw + x]) { const i = y * gw + x; dung[i] = dung[i + 1] = dung[i + gw] = dung[i + gw + 1] = 1; }
  const H = new Float32Array(N); let sach = dung;
  if (catBo && !boCat) for (let k = Math.max(2, Math.round(dai / 130)); k--;) sach = mon(sach, gw, gh);
  const day = []; for (let i = 0; i < N; i++) if (sach[i]) day.push(i); if (day.length < 20) { sach = dung; day.length = 0; for (let i = 0; i < N; i++) if (dung[i]) day.push(i); }

  // ---- cao do 0..1
  let mucTuong = null;
  if (tuong) {
    const r = new Float32Array(N); for (let i = 0; i < N; i++) { const p = Math.max(.15 * tuong.c, mp(i)); r[i] = Math.max(-1.5, 1 - p / Math.max(D[i], .3 * p)); }
    if (o.epPhang > 0) epTuong(r, dung, gw, gh, Math.max(4, Math.round(dai / 16)), o.epPhang);
    const s = Math.max(.012, 2 * tuong.sai), g = v => Math.sign(v) * Math.log1p(Math.abs(v) / s), q = day.map(i => r[i]);
    const lo = Math.min(-.02, Math.max(-.6, pv(q, .015))), hi = Math.max(.03, Math.min(.6, pv(q, .985))), gl = g(lo), gh2 = g(hi);
    for (let i = 0; i < N; i++) H[i] = Math.min(1, Math.max(0, (g(r[i]) - gl) / (gh2 - gl))); mucTuong = -gl / (gh2 - gl);
  } else {
    const q = day.map(i => D[i]), lo = pv(q, .01), hi = pv(q, .995);
    if (o.boNen && mask && !boCat) for (let i = 0; i < N; i++) H[i] = Math.min(1, Math.max(0, (D[i] - lo) / Math.max(1e-6, hi - lo)));
    else { const m = Math.max(1e-3, pv(q, .5) - lo), L = Math.log1p((hi - lo) / m); for (let i = 0; i < N; i++) H[i] = Math.min(1, Math.max(0, Math.log1p(Math.max(0, D[i] - lo) / m) / L)); }
  }
  if (sach !== dung) lanRa(H, sach, gw, gh);
  let A = catNet(H, dung, gw, gh, .07); A = catNet(A, dung, gw, gh, .07);
  if (o.muot > 0) for (let k = 0; k < Math.ceil(o.muot * 4); k++) A = songPhuong(A, dung, gw, gh, .012 + .045 * o.muot);
  if (o.chiTiet > 0 && rgba) {
    const g = xam(rgba, w, h, gw, gh), n = hop(g, gw, gh, Math.max(3, Math.round(dai / 45)));
    for (let i = 0; i < N; i++) A[i] = Math.min(1.05, Math.max(-.05, A[i] + o.chiTiet * .35 * Math.max(-.35, Math.min(.35, g[i] - n[i]))));
  }
  const luoi = taoLuoi(A, O, gw, gh, o, w, h);
  luoi.thongTin = { gw, gh, tuong: tuong && { ...tuong, muc: mucTuong }, khongThayTuong: !!(o.phang && !tuong), boCat };
  return luoi;
}
/** Tru di muc tuong cuc bo (trung binh rong cua cac diem sat tuong), chi khi muc do nho -> tuong thang ma cua so van lom */
function epTuong(r, dung, w, h, R, manh) {
  let B = new Float32Array(r.length), C;
  for (const tol of [.035, .015, .01]) {
    const s = new Float32Array(r.length), n = new Float32Array(r.length);
    for (let i = 0; i < r.length; i++) { const e = r[i] - B[i]; if (dung[i] && e < tol && e > -tol * (tol < .03 ? .6 : 1)) { s[i] = r[i]; n[i] = 1; } }
    const S = hop(hop(s, w, h, R), w, h, R >> 1); C = hop(hop(n, w, h, R), w, h, R >> 1);
    for (let i = 0; i < r.length; i++) B[i] = C[i] > .02 ? S[i] / C[i] : 0;
  }
  for (let i = 0; i < r.length; i++) { const b = Math.abs(B[i]), k = Math.min(1, C[i] * 4) * Math.max(0, Math.min(1, (.05 - b) / .02)); r[i] -= manh * k * B[i]; }
}
function mon(a, w, h) { const o = new Uint8Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = a[i] && (x < 1 || a[i - 1]) && (x > w - 2 || a[i + 1]) && (y < 1 || a[i - w]) && (y > h - 2 || a[i + w]) ? 1 : 0; } return o; }
function vungLien(a, w, h, gt) {
  const nh = new Int32Array(a.length), ds = [null], q = new Int32Array(a.length);
  for (let s = 0; s < a.length; s++) if (a[s] === gt && !nh[s]) {
    const id = ds.length; let n = 0, m = 0, bien = false; q[m++] = s; nh[s] = id;
    while (n < m) { const i = q[n++], x = i % w, y = i / w | 0; if (!x || !y || x === w - 1 || y === h - 1) bien = true;
      if (x && a[i - 1] === gt && !nh[i - 1]) nh[q[m++] = i - 1] = id; if (x < w - 1 && a[i + 1] === gt && !nh[i + 1]) nh[q[m++] = i + 1] = id;
      if (y && a[i - w] === gt && !nh[i - w]) nh[q[m++] = i - w] = id; if (y < h - 1 && a[i + w] === gt && !nh[i + w]) nh[q[m++] = i + w] = id; }
    ds.push({ n: m, bien });
  } return { nh, ds };
}
function donDep(O, w, h, mot) {
  let { nh, ds } = vungLien(O, w, h, 1), max = 0, im = 0; ds.forEach((d, i) => { if (d && d.n > max) { max = d.n; im = i; } });
  for (let i = 0; i < O.length; i++) if (O[i] && (mot ? nh[i] !== im : ds[nh[i]].n < max * .02)) O[i] = 0;
  ({ nh, ds } = vungLien(O, w, h, 0)); const nho = Math.max(4, O.length * .0004);
  for (let i = 0; i < O.length; i++) if (!O[i] && !ds[nh[i]].bien && ds[nh[i]].n < nho) O[i] = 1;   // va lo kim
}
/** Hai o chi cham nhau o goc -> canh dung co 4 mat (khong da tap). Lap day cho den khi het. */
function vaGoc(O, w, h) {
  for (let doi = true; doi;) { doi = false;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x, a = O[i], b = O[i + 1], c = O[i + w], d = O[i + w + 1];
      if (a && d && !b && !c) { O[i + 1] = 1; doi = true; } else if (b && c && !a && !d) { O[i] = 1; doi = true; } } }
}
function lanRa(H, sach, w, h) {   // keo cao do tu trong ra vien, tranh lay nham cao do nen
  let co = Uint8Array.from(sach);
  for (let k = 0; k < 16; k++) { const m = Uint8Array.from(co);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (co[i]) continue; let s = 0, n = 0;
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h && co[Y * w + X]) { s += H[Y * w + X]; n++; } }
      if (n) { H[i] = s / n; m[i] = 1; } } co = m; }
}
function catNet(H, dung, w, h, T) {
  // Diem lung chung giua hai muc -> dua ve muc gan hon (chong mang cao su). Chi lam o cho gay that:
  // do doc don trong 1 o (cua so 5x5 khong cao hon bao nhieu so voi 3x3); mat cong doc deu thi de yen.
  const o = Float32Array.from(H), kv = (x, y, r) => { let lo = 9, hi = -9; for (let v = Math.max(0, y - r); v <= Math.min(h - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(w - 1, x + r); u++) { const j = v * w + u; if (!dung[j]) continue; const t = H[j]; if (t < lo) lo = t; if (t > hi) hi = t; } return [lo, hi]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!dung[i]) continue; const [lo, hi] = kv(x, y, 1); if (hi - lo < T) continue;
    const [l2, h2] = kv(x, y, 3); if (h2 - l2 > 1.6 * (hi - lo)) continue;
    o[i] = H[i] - lo < hi - H[i] ? lo + (H[i] - lo) * .2 : hi - (hi - H[i]) * .2; }
  return o;
}
function songPhuong(H, dung, w, h, sr) {
  const o = new Float32Array(H.length), k = 1 / (2 * sr * sr), r = 2, W = []; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) W.push([u, v, Math.exp(-(u * u + v * v) / 4)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!dung[i]) { o[i] = H[i]; continue; } let s = 0, n = 0; const c = H[i];
    for (const [u, v, g] of W) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!dung[j]) continue; const e = H[j] - c, q = g * Math.exp(-e * e * k); s += q * H[j]; n += q; } o[i] = s / n; }
  return o;
}

function taoLuoi(A, O, gw, gh, o, w, h) {
  const cw = gw - 1, ch = gh - 1, N = gw * gh, coO = (x, y) => x >= 0 && y >= 0 && x < cw && y < ch && O[y * cw + x];
  const tl = h / w, X = new Float32Array(N), Y = new Float32Array(N), dx = 1 / cw, dy = tl / ch;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { X[y * gw + x] = x; Y[y * gw + x] = y; }
  // canh vien: di sao cho khoi nam ben trai huong di khi nhin tu truoc (y anh huong xuong)
  const ca = [], ke = new Map(), noi = (a, b) => { ca.push([a, b]); (ke.get(a) || ke.set(a, []).get(a)).push(b); (ke.get(b) || ke.set(b, []).get(b)).push(a); };
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (O[y * cw + x]) { const i = y * gw + x;
    if (!coO(x, y - 1)) noi(i + 1, i); if (!coO(x, y + 1)) noi(i + gw, i + gw + 1); if (!coO(x - 1, y)) noi(i, i + gw); if (!coO(x + 1, y)) noi(i + gw + 1, i + 1); }
  // lam muot duong vien bac thang (khong dong vao mep anh), lech toi da .45 o
  const vien = [...ke.keys()].filter(i => ke.get(i).length === 2);
  for (let k = 0; k < 6; k++) { const nx = vien.map(i => { const [a, b] = ke.get(i); return [(X[a] + 2 * X[i] + X[b]) / 4, (Y[a] + 2 * Y[i] + Y[b]) / 4]; });
    vien.forEach((i, n) => { const x = i % gw, y = i / gw | 0, kx = v => Math.max(-.45, Math.min(.45, v)); if (x > 0 && x < cw && y > 0 && y < ch) { X[i] = x + kx(nx[n][0] - x); Y[i] = y + kx(nx[n][1] - y); } }); }
  // khong de tam giac nao lat mat hay det: tra dan dinh ve cho cu
  const cheo = (i) => Math.abs(A[i] - A[i + gw + 1]) <= Math.abs(A[i + 1] - A[i + gw]);
  const S2 = (a, b, c) => (X[c] - X[a]) * (Y[b] - Y[a]) - (X[b] - X[a]) * (Y[c] - Y[a]);
  for (let k = 0, xau = 1; k < 12 && xau; k++) { xau = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (O[y * cw + x]) { const a = y * gw + x, b = a + 1, c = a + gw, d = c + 1;
      if (cheo(a) ? S2(a, c, d) > .08 && S2(a, d, b) > .08 : S2(a, c, b) > .08 && S2(b, c, d) > .08) continue; xau++;
      for (const i of [a, b, c, d]) { const x0 = i % gw, y0 = i / gw | 0, f = k < 8 ? .6 : 0; X[i] = x0 + (X[i] - x0) * f; Y[i] = y0 + (Y[i] - y0) * f; } } }
  // doNoi, deDay tinh theo be ngang that cua khoi (sau khi cat)
  let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < N; i++) if (ke.has(i)) { if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; } const bn = (x1 - x0) * dx;
  const zA = i => bn * (o.deDay + o.doNoi * A[i]);
  // ---- mat truoc
  const ma = new Int32Array(N).fill(-1), v = [], uv = [], tri = []; let n = 0;
  const px = i => X[i] * dx - .5, py = i => tl / 2 - Y[i] * dy;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (O[y * cw + x]) { const i = y * gw + x; for (const j of [i, i + 1, i + gw, i + gw + 1]) if (ma[j] < 0) { ma[j] = n++; v.push(px(j), py(j), zA(j)); uv.push(X[j] / cw, 1 - Y[j] / ch); } }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (O[y * cw + x]) { const i = y * gw + x, a = ma[i], b = ma[i + 1], c = ma[i + gw], d = ma[i + gw + 1];
    if (cheo(i)) tri.push(a, c, d, a, d, b); else tri.push(a, c, b, b, c, d); }
  const nTruoc = tri.length, pt = new Float32Array(n * 3);
  for (let t = 0; t < nTruoc; t += 3) phapCong(v, tri, t, pt);
  const nor = Array.from(pt);
  // ---- thanh ben (dinh rieng de canh sac)
  const dau = new Map(), nb = new Map();
  for (const [a, b] of ca) { const ex = px(b) - px(a), ey = py(b) - py(a), l = Math.hypot(ex, ey) || 1; for (const i of [a, b]) { const q = nb.get(i) || [0, 0]; q[0] += ey / l; q[1] -= ex / l; nb.set(i, q); } }
  const dinhBen = i => { if (!dau.has(i)) { const q = nb.get(i), l = Math.hypot(...q) || 1; dau.set(i, n); n += 2; v.push(px(i), py(i), zA(i), px(i), py(i), 0); nor.push(q[0] / l, q[1] / l, 0, q[0] / l, q[1] / l, 0); const u = uv[ma[i] * 2], w = uv[ma[i] * 2 + 1]; uv.push(u, w, u, w); } return dau.get(i); };
  for (const [a, b] of ca) { const p = dinhBen(a), q = dinhBen(b); tri.push(p, p + 1, q + 1, p, q + 1, q); }
  // ---- mat sau: moi hang o chia thanh dai, chi dung dinh vien -> it tam giac ma van khit
  const mb = new Map(), dinhSau = i => { if (!mb.has(i)) { mb.set(i, n++); v.push(px(i), py(i), 0); nor.push(0, 0, -1); uv.push(uv[ma[i] * 2], uv[ma[i] * 2 + 1]); } return mb.get(i); };
  const laV = new Uint8Array(N); for (const i of ke.keys()) laV[i] = 1;
  for (let y = 0; y < ch; y++) for (let x0 = 0; x0 < cw;) { if (!O[y * cw + x0]) { x0++; continue; } let x1 = x0; while (x1 < cw && O[y * cw + x1]) x1++;
    const T = [], B = []; for (let x = x0; x <= x1; x++) { if (laV[y * gw + x]) T.push(y * gw + x); if (laV[(y + 1) * gw + x]) B.push((y + 1) * gw + x); }
    let i = 0, j = 0; while (i < T.length - 1 || j < B.length - 1) {
      if (j === B.length - 1 || (i < T.length - 1 && T[i + 1] % gw <= B[j + 1] % gw)) { tri.push(dinhSau(T[i]), dinhSau(T[i + 1]), dinhSau(B[j])); i++; } else { tri.push(dinhSau(T[i]), dinhSau(B[j + 1]), dinhSau(B[j])); j++; } }
    x0 = x1; }
  const normals = Float32Array.from(nor); for (let i = 0; i < normals.length; i += 3) { const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1; normals[i] /= l; normals[i + 1] /= l; normals[i + 2] /= l; }
  return { positions: Float32Array.from(v), normals, uvs: Float32Array.from(uv), indices: Uint32Array.from(tri), groups: { front: [0, nTruoc], back: [nTruoc, tri.length - nTruoc] } };
}
function phapCong(v, tri, t, out) {
  const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
  const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const i of [a, b, c]) { out[i] += x; out[i + 1] += y; out[i + 2] += z; }
}
