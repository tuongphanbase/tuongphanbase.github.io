// Các hàm thuần, chạy được cả trong trình duyệt lẫn Node (để kiểm thử).
// Ảnh dùng chung một dạng: { w, h, data: Uint8ClampedArray RGBA }.

export const DET_MEAN = [0.485, 0.456, 0.406];
export const DET_STD = [0.229, 0.224, 0.225];
export const REC_H = 48;

export function makeImage(w, h, fill = 255) {
  const data = new Uint8ClampedArray(w * h * 4).fill(fill);
  return { w, h, data };
}

// Phóng to/thu nhỏ song tuyến.
export function resize(img, nw, nh) {
  const out = new Uint8ClampedArray(nw * nh * 4);
  const sx = img.w / nw, sy = img.h / nh;
  for (let y = 0; y < nh; y++) {
    let fy = (y + 0.5) * sy - 0.5; if (fy < 0) fy = 0;
    const y0 = Math.min(img.h - 1, Math.floor(fy)), y1 = Math.min(img.h - 1, y0 + 1), wy = fy - y0;
    for (let x = 0; x < nw; x++) {
      let fx = (x + 0.5) * sx - 0.5; if (fx < 0) fx = 0;
      const x0 = Math.min(img.w - 1, Math.floor(fx)), x1 = Math.min(img.w - 1, x0 + 1), wx = fx - x0;
      const a = (y0 * img.w + x0) * 4, b = (y0 * img.w + x1) * 4, c = (y1 * img.w + x0) * 4, d = (y1 * img.w + x1) * 4;
      const o = (y * nw + x) * 4;
      for (let k = 0; k < 4; k++) {
        out[o + k] = (img.data[a + k] * (1 - wx) + img.data[b + k] * wx) * (1 - wy) + (img.data[c + k] * (1 - wx) + img.data[d + k] * wx) * wy;
      }
    }
  }
  return { w: nw, h: nh, data: out };
}

export function crop(img, x0, y0, x1, y1) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(img.w, Math.ceil(x1)); y1 = Math.min(img.h, Math.ceil(y1));
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  const out = makeImage(w, h);
  for (let y = 0; y < h && y0 + y < img.h; y++) {
    const s = ((y0 + y) * img.w + x0) * 4;
    out.data.set(img.data.subarray(s, s + Math.min(w, img.w - x0) * 4), y * w * 4);
  }
  return out;
}

// Dán ảnh nhỏ vào ảnh lớn tại (ox, oy).
export function paste(dst, src, ox, oy) {
  for (let y = 0; y < src.h; y++) {
    const ty = oy + y; if (ty < 0 || ty >= dst.h) continue;
    for (let x = 0; x < src.w; x++) {
      const tx = ox + x; if (tx < 0 || tx >= dst.w) continue;
      const s = (y * src.w + x) * 4, d = (ty * dst.w + tx) * 4;
      dst.data[d] = src.data[s]; dst.data[d + 1] = src.data[s + 1]; dst.data[d + 2] = src.data[s + 2]; dst.data[d + 3] = 255;
    }
  }
}

export function gray(img) {
  const g = new Uint8Array(img.w * img.h);
  for (let i = 0; i < g.length; i++) {
    g[i] = (img.data[i * 4] * 299 + img.data[i * 4 + 1] * 587 + img.data[i * 4 + 2] * 114) / 1000;
  }
  return g;
}

// Ngưỡng Otsu trên ảnh xám.
export function otsu(g) {
  const hist = new Array(256).fill(0);
  for (const v of g) hist[v]++;
  const total = g.length;
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, th = 127;
  for (let t = 0; t < 256; t++) {
    wB += hist[t]; if (!wB) continue;
    const wF = total - wB; if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; th = t; }
  }
  return th;
}

// Nét chữ tối trên nền sáng hay ngược lại (hoành phi chữ vàng trên nền đỏ, sơn mài...).
export function inkMask(img) {
  const g = gray(img), th = otsu(g);
  let dark = 0; for (const v of g) if (v <= th) dark++;
  const inkIsDark = dark <= g.length / 2; // nét chữ thường ít hơn nền
  const m = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) m[i] = inkIsDark ? (g[i] <= th ? 1 : 0) : (g[i] > th ? 1 : 0);
  return { mask: m, inkIsDark };
}

// Đổi ảnh thành chữ đen nền trắng, để ảnh chữ sáng trên nền tối cũng nhận được.
export function normalizeInk(img) {
  const { mask } = inkMask(img);
  const out = makeImage(img.w, img.h);
  for (let i = 0; i < mask.length; i++) {
    const v = mask[i] ? 0 : 255;
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v;
  }
  return out;
}

// Tensor cho mô hình tìm chữ (DB). Thứ tự kênh BGR như PaddleOCR.
export function detInput(img, maxSide = 1280) {
  const r = Math.min(1, maxSide / Math.max(img.w, img.h));
  const nw = Math.max(32, Math.round(img.w * r / 32) * 32);
  const nh = Math.max(32, Math.round(img.h * r / 32) * 32);
  const s = resize(img, nw, nh);
  const n = nw * nh, t = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      const v = s.data[i * 4 + (2 - c)] / 255; // BGR
      t[c * n + i] = (v - DET_MEAN[c]) / DET_STD[c];
    }
  }
  return { tensor: t, nw, nh };
}

// Hậu xử lý DB: vùng liền nhau trên bản đồ xác suất thành hộp, nới hộp ra.
export function dbBoxes(prob, nw, nh, w, h, { thresh = 0.3, boxThresh = 0.5, unclip = 1.5, minArea = 10 } = {}) {
  const seen = new Uint8Array(nw * nh), boxes = [], stack = [];
  for (let start = 0; start < prob.length; start++) {
    if (seen[start] || prob[start] <= thresh) continue;
    let x0 = nw, y0 = nh, x1 = -1, y1 = -1, area = 0, ps = 0;
    stack.push(start); seen[start] = 1;
    while (stack.length) {
      const i = stack.pop(), x = i % nw, y = (i / nw) | 0;
      area++; ps += prob[i];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const nb = [x > 0 ? i - 1 : -1, x < nw - 1 ? i + 1 : -1, y > 0 ? i - nw : -1, y < nh - 1 ? i + nw : -1];
      for (const j of nb) if (j >= 0 && !seen[j] && prob[j] > thresh) { seen[j] = 1; stack.push(j); }
    }
    if (area < minArea || ps / area < boxThresh) continue;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const d = area * unclip / (2 * (bw + bh));
    const sx = w / nw, sy = h / nh;
    boxes.push({
      x0: Math.max(0, (x0 - d) * sx), y0: Math.max(0, (y0 - d) * sy),
      x1: Math.min(w, (x1 + 1 + d) * sx), y1: Math.min(h, (y1 + 1 + d) * sy),
      score: ps / area,
    });
  }
  return boxes;
}

export const isVertical = (b) => (b.y1 - b.y0) > 1.5 * (b.x1 - b.x0);

// Thứ tự đọc: nếu phần lớn là cột dọc thì đọc cột từ phải sang trái;
// nếu là hàng ngang thì từ trên xuống, mỗi hàng trái sang phải (hoặc phải sang trái).
export function readingOrder(boxes, { rtlRows = false } = {}) {
  const v = boxes.filter(isVertical).length;
  const vertical = boxes.length > 0 && v >= boxes.length / 2;
  const cx = (b) => (b.x0 + b.x1) / 2, cy = (b) => (b.y0 + b.y1) / 2;
  const sorted = boxes.slice();
  if (vertical) {
    sorted.sort((a, b) => {
      const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const minW = Math.min(a.x1 - a.x0, b.x1 - b.x0);
      if (overlap > minW * 0.5) return cy(a) - cy(b); // cùng một cột, bị tách đôi
      return cx(b) - cx(a);
    });
  } else {
    sorted.sort((a, b) => {
      const overlap = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      const minH = Math.min(a.y1 - a.y0, b.y1 - b.y0);
      if (overlap > minH * 0.5) return rtlRows ? cx(b) - cx(a) : cx(a) - cx(b);
      return cy(a) - cy(b);
    });
  }
  return { vertical, boxes: sorted };
}

// Cắt một cột dọc thành từng ô chữ theo khoảng trắng giữa các chữ.
// Trả về các đoạn [y0, y1) trong toạ độ của ảnh cột.
export function splitColumn(img) {
  const { mask } = inkMask(img);
  const w = img.w, h = img.h, rows = new Array(h).fill(0);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) s += mask[y * w + x]; rows[y] = s; }
  const minInk = Math.max(1, Math.round(w * 0.02));
  const segs = []; let s = -1;
  for (let y = 0; y < h; y++) {
    const on = rows[y] >= minInk;
    if (on && s < 0) s = y;
    if (!on && s >= 0) { segs.push([s, y]); s = -1; }
  }
  if (s >= 0) segs.push([s, h]);
  // Ghép các mẩu nhỏ (chữ có khe ngang như 二, 旦) cho tới khi gần vuông.
  const merged = [];
  for (const [a, b] of segs) {
    const last = merged[merged.length - 1];
    if (last && (b - last[0]) <= w * 1.05) last[1] = b; else merged.push([a, b]);
  }
  // Bỏ mẩu quá nhỏ (vết bẩn).
  const out = merged.filter(([a, b]) => b - a >= w * 0.12);
  // Ô quá cao (hai chữ dính nhau) thì chia đều theo bề ngang cột.
  const final = [];
  for (const [a, b] of out) {
    const n = Math.max(1, Math.round((b - a) / (w * 0.95)));
    if (n === 1) { final.push([a, b]); continue; }
    for (let k = 0; k < n; k++) final.push([Math.round(a + (b - a) * k / n), Math.round(a + (b - a) * (k + 1) / n)]);
  }
  return final;
}

// Xếp các ô chữ của cột thành một hàng ngang cao REC_H, mỗi ô vuông REC_H.
export function columnToLine(img, segs) {
  const n = Math.max(1, segs.length);
  const line = makeImage(REC_H * n, REC_H);
  segs.forEach(([a, b], k) => {
    const cell = crop(img, 0, a, img.w, b);
    const side = Math.max(cell.w + 8, cell.h + 8);
    const sq = makeImage(side, side);
    paste(sq, cell, Math.floor((side - cell.w) / 2), Math.floor((side - cell.h) / 2));
    paste(line, resize(sq, REC_H, REC_H), k * REC_H, 0);
  });
  return line;
}

// Tensor cho mô hình nhận chữ: cao 48, chuẩn hoá về [-1, 1], kênh BGR.
export function recInput(line) {
  const nw = Math.max(16, Math.round(REC_H * line.w / line.h));
  const s = (line.h === REC_H && line.w === nw) ? line : resize(line, nw, REC_H);
  const n = nw * REC_H, t = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[c * n + i] = (s.data[i * 4 + (2 - c)] / 255 - 0.5) / 0.5;
  return { tensor: t, nw };
}

// Giải mã CTC. probs: Float32Array [T, C], cột 0 là "trống".
// Mỗi chữ kèm xác suất, vị trí bước t và vài chữ ứng viên khác.
export function ctcDecode(probs, T, C, chars, topk = 4) {
  const out = []; let prev = 0;
  for (let t = 0; t < T; t++) {
    const row = probs.subarray(t * C, (t + 1) * C);
    let bi = 0, bp = -1;
    for (let c = 0; c < C; c++) if (row[c] > bp) { bp = row[c]; bi = c; }
    if (bi !== 0 && bi !== prev) {
      const cand = [];
      for (let c = 1; c < C; c++) {
        const p = row[c];
        if (cand.length < topk || p > cand[cand.length - 1].p) {
          cand.push({ ch: chars[c], p }); cand.sort((x, y) => y.p - x.p); if (cand.length > topk) cand.pop();
        }
      }
      out.push({ ch: chars[bi], p: bp, t, alts: cand.filter((x) => x.ch && x.ch !== chars[bi] && x.p > 0.001) });
    } else if (bi !== 0 && bi === prev && out.length) {
      const last = out[out.length - 1]; if (bp > last.p) last.p = bp;
    }
    prev = bi;
  }
  return out.filter((x) => x.ch && x.ch !== ' ');
}

// Danh sách chữ của mô hình: dòng 0 là "trống", cuối thêm dấu cách.
export function loadKeys(text) {
  return [''].concat(text.replace(/\r/g, '').split('\n').filter((_, i, a) => !(i === a.length - 1 && a[i] === '')), [' ']);
}

// Gắn mỗi chữ của một cột với ô của nó (để vẽ khung từng chữ).
export function assignCells(decoded, T, segs) {
  const n = segs.length;
  return decoded.map((d) => ({ ...d, cell: Math.min(n - 1, Math.floor((d.t + 0.5) * n / T)) }));
}

// ---- Tra cứu ----
export const HAN_VIET_URL = 'https://tuongphanbase.github.io/han-viet/';
export const CHU_NOM_URL = 'https://tuongphanbase.github.io/ban-do-chu-nom/';
export const hanVietLink = (c) => HAN_VIET_URL + '#c=' + encodeURIComponent(c);
export const chuNomLink = (id) => CHU_NOM_URL + '#' + encodeURIComponent(id);

export function lookup(ch, data) {
  let key = ch, via = null;
  if (!data.chu[key] && data.phon && data.phon[key]) { via = key; key = data.phon[key]; }
  const e = data.chu[key];
  const nom = (data.nom && data.nom[key]) || [];
  if (!e) return { ch, known: false, nom };
  return {
    ch, key, via, known: true,
    hv: e.hv || [], doc: e.u || [], nghia: e.n || '', en: e.e || '', nom,
  };
}

// Tìm các từ Hán Việt hai chữ trở lên có trong chuỗi đã đọc.
export function findWords(text, data) {
  const found = [];
  for (const [han, doc, nghia] of data.tu || []) {
    let i = text.indexOf(han);
    while (i >= 0) { found.push({ han, doc, nghia, at: i }); i = text.indexOf(han, i + 1); }
  }
  return found.sort((a, b) => a.at - b.at);
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---- Mô hình chữ Nôm (phân loại từng ô chữ) ----
export const NOM_S = 48;

// Thu nhỏ ảnh xám kiểu PIL (lọc tam giác, có chống răng cưa), tách hai chiều.
export function resizeGrayAA(src, w, h, nw, nh) {
  const pass = (inp, iw, ih, ow, horizontal) => {
    const n = horizontal ? iw : ih, on = ow, other = horizontal ? ih : iw;
    const scale = n / on, ss = Math.max(1, scale), support = ss;
    const out = new Float32Array(horizontal ? on * ih : iw * on);
    for (let i = 0; i < on; i++) {
      const center = (i + 0.5) * scale;
      const x0 = Math.max(0, Math.floor(center - support + 0.5)), x1 = Math.min(n, Math.floor(center + support + 0.5));
      const ws = []; let tot = 0;
      for (let x = x0; x < x1; x++) { const wv = Math.max(0, 1 - Math.abs((x - center + 0.5) / ss)); ws.push(wv); tot += wv; }
      for (let k = 0; k < ws.length; k++) ws[k] /= tot || 1;
      for (let o = 0; o < other; o++) {
        let s = 0;
        for (let k = 0; k < ws.length; k++) s += ws[k] * (horizontal ? inp[o * iw + x0 + k] : inp[(x0 + k) * iw + o]);
        if (horizontal) out[o * on + i] = s; else out[i * iw + o] = s;
      }
    }
    return out;
  };
  const a = pass(src, w, h, nw, true);
  return pass(a, nw, h, nh, false);
}

// Giống hàm norm trong tools/nom/prep.py: xám, nét đen nền trắng, giãn tương phản,
// cắt sát nét, đệm vuông, 48x48. Trả về Float32Array giá trị 0..1 (1 = giấy).
export function nomInput(img) {
  const n = img.w * img.h;
  const g = new Float32Array(n), gi = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    g[i] = (img.data[i * 4] * 299 + img.data[i * 4 + 1] * 587 + img.data[i * 4 + 2] * 114) / 1000;
    gi[i] = g[i];
  }
  let th = otsu(gi), dark = 0;
  for (let i = 0; i < n; i++) if (gi[i] <= th) dark++;
  if (dark > n / 2) { for (let i = 0; i < n; i++) { g[i] = 255 - g[i]; gi[i] = 255 - gi[i]; } th = 255 - th; }
  let fs = 0, fc = 0, bs = 0, bc = 0, x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const i = y * img.w + x;
    if (gi[i] <= th) { fs += g[i]; fc++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } else { bs += g[i]; bc++; }
  }
  const fg = fc ? fs / fc : 0, bg = bc ? bs / bc : 255, den = Math.max(1, bg - fg);
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = img.w - 1; y1 = img.h - 1; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, side = Math.max(w, h) + 4;
  const sq = new Float32Array(side * side).fill(255);
  const ox = Math.floor((side - w) / 2), oy = Math.floor((side - h) / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = Math.min(1, Math.max(0, (g[(y0 + y) * img.w + x0 + x] - fg) / den)) * 255;
    sq[(oy + y) * side + ox + x] = v;
  }
  const r = resizeGrayAA(sq, side, side, NOM_S, NOM_S);
  const out = new Float32Array(NOM_S * NOM_S);
  for (let i = 0; i < out.length; i++) out[i] = Math.round(Math.min(255, Math.max(0, r[i]))) / 255;
  return out;
}

export function softmaxTopk(logits, classes, k = 5) {
  let m = -Infinity; for (const v of logits) if (v > m) m = v;
  let s = 0; const e = new Float32Array(logits.length);
  for (let i = 0; i < logits.length; i++) { e[i] = Math.exp(logits[i] - m); s += e[i]; }
  const top = [];
  for (let i = 0; i < e.length; i++) {
    const p = e[i] / s;
    if (top.length < k || p > top[top.length - 1].p) { top.push({ ch: classes[i], p }); top.sort((a, b) => b.p - a.p); if (top.length > k) top.pop(); }
  }
  return top;
}

// Cắt một hàng ngang thành ô chữ: xoay vai trò hai chiều rồi dùng splitColumn.
export function transpose(img) {
  const out = makeImage(img.h, img.w);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const s = (y * img.w + x) * 4, d = (x * img.h + y) * 4;
    out.data[d] = img.data[s]; out.data[d + 1] = img.data[s + 1]; out.data[d + 2] = img.data[s + 2]; out.data[d + 3] = 255;
  }
  return out;
}
export const splitRow = (img) => splitColumn(transpose(img));

// Gộp kết quả hai mô hình cho một ô chữ.
// paddle: { ch, p, alts } hoặc null; nom: [{ ch, p }, ...] (top-k) hoặc null.
// Ngưỡng chọn lấy từ tools/nom/danh-gia.py: trên các trang để riêng, gộp đúng 93,3% (chữ Hán một mình 67,9%, chữ Nôm một mình 91,9%).
export const NOM_RULE = { min: 0.2, margin: -0.3 };
export function mergeCell(paddle, nom, rule = NOM_RULE) {
  const cands = new Map();
  const add = (ch, p, src) => { if (!ch) return; const c = cands.get(ch); if (!c || c.p < p) cands.set(ch, { ch, p, src }); };
  if (paddle) { add(paddle.ch, paddle.p, 'han'); for (const a of paddle.alts || []) add(a.ch, a.p, 'han'); }
  if (nom) for (const a of nom) add(a.ch, a.p, 'nom');
  let best = null;
  const nt = nom && nom[0];
  if (nt && nt.p >= rule.min && (!paddle || nt.p > paddle.p + rule.margin)) best = { ch: nt.ch, p: nt.p, src: 'nom' };
  else if (paddle) best = { ch: paddle.ch, p: paddle.p, src: 'han' };
  else if (nt) best = { ch: nt.ch, p: nt.p, src: 'nom' };
  if (!best) return null;
  const alts = [...cands.values()].filter((c) => c.ch !== best.ch).sort((a, b) => b.p - a.p).slice(0, 6);
  return { ...best, alts };
}

// Gộp các hộp chữ rời nằm chồng lên nhau trong cùng một cột (chữ viết thưa, mỗi chữ một hộp).
export function mergeColumnBoxes(boxes) {
  const wide = (b) => (b.x1 - b.x0) > 1.5 * (b.y1 - b.y0);
  let list = boxes.map((b) => ({ ...b }));
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (wide(a) || wide(b)) continue;
      const wa = a.x1 - a.x0, wb = b.x1 - b.x0;
      if (Math.max(wa, wb) / Math.max(1, Math.min(wa, wb)) > 1.6) continue;
      const ov = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      if (ov < 0.6 * Math.min(wa, wb)) continue;
      const gap = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1);
      if (gap > 0.8 * Math.max(wa, wb)) continue;
      list[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), score: Math.max(a.score || 0, b.score || 0) };
      list.splice(j, 1); changed = true; break outer;
    }
  }
  return list;
}
