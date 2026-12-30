// Đọc các ảnh mẫu bằng chính mô hình mà trang dùng (onnxruntime-web, wasm).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getReader, readPng, root } from './helpers.js';
import { lineText } from '../ocr.js';

const mau = JSON.parse(readFileSync(new URL('test/anh-mau/mau.json', root), 'utf8'));
const score = (want, got) => { let ok = 0, n = 0; want.forEach((w, i) => { n += w.length; for (let k = 0; k < w.length; k++) if ((got[i] || '')[k] === w[k]) ok++; }); return ok / n; };

for (const m of mau) {
  test(`đọc ${m.tep}`, { timeout: 120000 }, async () => {
    const r = await getReader();
    const res = await r.read(readPng('test/anh-mau/' + m.tep), { rtlRows: m.kieu === 'ngang-phai-sang-trai' });
    const got = res.lines.map(lineText);
    const s = score(m.doc, got);
    console.log(m.tep, got.join(' / '), s.toFixed(3));
    assert.equal(res.vertical, m.kieu === 'cot');
    assert.equal(got.length, m.doc.length);
    assert.ok(s >= 0.9, `đúng ${s}`);
    for (const l of res.lines) for (const c of l.chars) assert.ok(c.box.x1 > c.box.x0 && c.box.y1 > c.box.y0);
  });
}
