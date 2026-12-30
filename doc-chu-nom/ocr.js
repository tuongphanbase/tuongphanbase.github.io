// Ghép mô hình với các hàm trong lib.js. Không đụng DOM, nên chạy được trong Node.
import {
  detInput, dbBoxes, readingOrder, isVertical, crop, splitColumn, columnToLine,
  recInput, ctcDecode, assignCells, inkMask, REC_H,
} from './lib.js';

function invertIfLightInk(img) {
  if (inkMask(img).inkIsDark) return img;
  const d = new Uint8ClampedArray(img.data);
  for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
  return { w: img.w, h: img.h, data: d };
}

export class Reader {
  constructor(ort, det, rec, chars) { this.ort = ort; this.det = det; this.rec = rec; this.chars = chars; }

  static async create(ort, detModel, recModel, chars, options = {}) {
    const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all', ...options };
    const det = await ort.InferenceSession.create(detModel, opt);
    const rec = await ort.InferenceSession.create(recModel, opt);
    return new Reader(ort, det, rec, chars);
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
    const raw = await this.findBoxes(img);
    const { vertical, boxes } = readingOrder(raw, { rtlRows });
    const lines = [];
    for (let i = 0; i < boxes.length; i++) {
      onProgress(`Đang đọc ${vertical ? 'cột' : 'dòng'} ${i + 1}/${boxes.length}`);
      const b = boxes[i];
      const part = invertIfLightInk(crop(img, b.x0, b.y0, b.x1, b.y1));
      if (isVertical(b)) {
        const segs = splitColumn(part);
        if (!segs.length) continue;
        const { decoded, T } = await this.recognizeLine(columnToLine(part, segs));
        const chars = assignCells(decoded, T, segs).map((d) => {
          const [a, z] = segs[d.cell];
          return { ...d, box: { x0: b.x0, x1: b.x1, y0: b.y0 + a, y1: b.y0 + z } };
        });
        lines.push({ box: b, vertical: true, chars });
      } else {
        const { decoded, T } = await this.recognizeLine(part);
        let chars = decoded.map((d) => {
          const x0 = b.x0 + (b.x1 - b.x0) * d.t / T;
          const cw = Math.min(b.y1 - b.y0, b.x1 - b.x0);
          return { ...d, box: { x0: Math.max(b.x0, x0 - cw / 2), x1: Math.min(b.x1, x0 + cw / 2), y0: b.y0, y1: b.y1 } };
        });
        if (rtlRows) chars = chars.reverse();
        lines.push({ box: b, vertical: false, chars });
      }
    }
    return { vertical, lines };
  }
}

export const lineText = (line) => line.chars.map((c) => c.ch).join('');
