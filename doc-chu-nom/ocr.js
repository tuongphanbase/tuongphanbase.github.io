// Ghép mô hình với các hàm trong lib.js. Không đụng DOM, nên chạy được trong Node.
import {
  detInput, dbBoxes, readingOrder, isVertical, crop, splitColumn, columnToLine,
  recInput, ctcDecode, assignCells, inkMask, REC_H, splitRow, nomInput, softmaxTopk, mergeCell, NOM_S, mergeColumnBoxes,
} from './lib.js';

function invertIfLightInk(img) {
  if (inkMask(img).inkIsDark) return img;
  const d = new Uint8ClampedArray(img.data);
  for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
  return { w: img.w, h: img.h, data: d };
}

export class Reader {
  constructor(ort, det, rec, chars, nom = null, nomClasses = null) {
    this.ort = ort; this.det = det; this.rec = rec; this.chars = chars; this.nom = nom; this.nomClasses = nomClasses;
  }

  // nomModel, nomClasses: mô hình chữ Nôm (tuỳ chọn). Thiếu thì chỉ dùng mô hình chữ Hán.
  static async create(ort, detModel, recModel, chars, options = {}, nomModel = null, nomClasses = null) {
    const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all', ...options };
    const det = await ort.InferenceSession.create(detModel, opt);
    const rec = await ort.InferenceSession.create(recModel, opt);
    const nom = nomModel ? await ort.InferenceSession.create(nomModel, opt) : null;
    return new Reader(ort, det, rec, chars, nom, nomClasses);
  }

  // Đoán từng ô bằng mô hình chữ Nôm, chạy một lượt cho cả hàng.
  async classifyCells(cells) {
    if (!this.nom || !cells.length) return cells.map(() => null);
    const n = cells.length, t = new Float32Array(n * NOM_S * NOM_S);
    cells.forEach((c, i) => t.set(nomInput(c), i * NOM_S * NOM_S));
    const x = new this.ort.Tensor('float32', t, [n, 1, NOM_S, NOM_S]);
    const r = await this.nom.run({ [this.nom.inputNames[0]]: x });
    const o = r[this.nom.outputNames[0]].data, C = this.nomClasses.length;
    return cells.map((_, i) => softmaxTopk(o.subarray(i * C, (i + 1) * C), this.nomClasses, 5));
  }

  async findBoxes(img, maxSide = 1280) {
    const { tensor, nw, nh } = detInput(img, maxSide);
    const x = new this.ort.Tensor('float32', tensor, [1, 3, nh, nw]);
    const r = await this.det.run({ [this.det.inputNames[0]]: x });
    const prob = r[this.det.outputNames[0]].data;
    return dbBoxes(prob, nw, nh, img.w, img.h);
  }

  async recognizeLine(line) {
    const { tensor, nw } = recInput(line);
    const x = new this.ort.Tensor('float32', tensor, [1, 3, REC_H, nw]);
    const r = await this.rec.run({ [this.rec.inputNames[0]]: x });
    const o = r[this.rec.outputNames[0]];
    const [, T, C] = o.dims;
    return { decoded: ctcDecode(o.data, T, C, this.chars), T };
  }

  // Đọc cả ảnh. Trả về các dòng/cột theo thứ tự đọc, mỗi chữ có khung trên ảnh gốc.
  async read(img, { rtlRows = false, onProgress = () => {} } = {}) {
    onProgress('Đang tìm chữ trên ảnh');
    const raw = mergeColumnBoxes(await this.findBoxes(img));
    const { vertical, boxes } = readingOrder(raw, { rtlRows });
    const lines = [];
    for (let i = 0; i < boxes.length; i++) {
      onProgress(`Đang đọc ${vertical ? 'cột' : 'dòng'} ${i + 1}/${boxes.length}`);
      const b = boxes[i];
      const part = invertIfLightInk(crop(img, b.x0, b.y0, b.x1, b.y1));
      const isV = isVertical(b);
      const segs = isV ? splitColumn(part) : splitRow(part);
      if (!segs.length) continue;
      const cellBox = ([a, z]) => (isV ? { x0: b.x0, x1: b.x1, y0: b.y0 + a, y1: b.y0 + z } : { x0: b.x0 + a, x1: b.x0 + z, y0: b.y0, y1: b.y1 });
      // Mô hình chữ Hán đọc cả hàng; gắn mỗi chữ đọc ra vào một ô.
      const { decoded, T } = await this.recognizeLine(isV ? columnToLine(part, segs) : part);
      const perCell = segs.map(() => null);
      for (const d of decoded) {
        let k;
        if (isV) k = assignCells([d], T, segs)[0].cell;
        else {
          const x = (d.t + 0.5) * part.w / T; k = 0; let best = Infinity;
          segs.forEach(([a, z], j) => { const dist = x < a ? a - x : x > z ? x - z : 0; if (dist < best) { best = dist; k = j; } });
        }
        if (!perCell[k] || d.p > perCell[k].p) perCell[k] = d;
      }
      const cells = segs.map(([a, z]) => (isV ? crop(part, 0, a, part.w, z) : crop(part, a, 0, z, part.h)));
      const noms = await this.classifyCells(cells);
      let chars = [];
      segs.forEach((sg, k) => {
        const m = mergeCell(perCell[k], noms[k]);
        if (m) chars.push({ ...m, box: cellBox(sg) });
      });
      if (!isV && rtlRows) chars = chars.reverse();
      lines.push({ box: b, vertical: isV, chars });
    }
    return { vertical, lines };
  }
}

export const lineText = (line) => line.chars.map((c) => c.ch).join('');
