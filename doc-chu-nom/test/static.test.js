import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
test('trang có đủ tệp và mô hình dưới giới hạn 100 MB của GitHub', () => {
  for (const f of ['index.html', 'app.js', 'worker.js', 'lib.js', 'ocr.js', 'view.js', 'style.css', 'data/tra-cuu.json', 'models/bang-chu.txt', 'models/chu-nom.json']) assert.ok(statSync(new URL(f, root)).size > 0, f);
  for (const f of ['models/tim-chu.onnx', 'models/nhan-chu.onnx', 'models/chu-nom.onnx']) { const s = statSync(new URL(f, root)).size; assert.ok(s > 1e6 && s < 50e6, f); }
});
test('phiên bản onnxruntime-web trên CDN khớp với bản dùng kiểm thử', () => {
  const v = JSON.parse(read('node_modules/onnxruntime-web/package.json')).version;
  const w = read('worker.js'); const m = [...w.matchAll(/onnxruntime-web@([\d.]+)/g)].map((x) => x[1]);
  assert.ok(m.length >= 2); for (const x of m) assert.equal(x, v);
});
test('bảng chữ khớp đầu ra của mô hình nhận chữ (18708 chữ + trống + dấu cách)', () => {
  assert.equal(read('models/bang-chu.txt').split('\n').length, 18708);
});
test('trang ghi rõ máy đọc cần người soát', () => { assert.match(read('index.html'), /Máy đọc, cần người biết chữ soát lại/); });
test('mọi id mà app.js dùng đều có trong index.html', () => {
  const html = read('index.html'); const ids = [...read('app.js').matchAll(/\$\('([\w-]+)'\)/g)].map((m) => m[1]);
  for (const id of new Set(ids)) assert.match(html, new RegExp(`id="${id}"`), id);
});
