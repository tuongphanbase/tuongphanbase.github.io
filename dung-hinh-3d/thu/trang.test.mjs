// Chạy: node --test dung-hinh-3d/thu/trang.test.mjs (Node 18 trở lên)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = join(dirname(fileURLToPath(import.meta.url)), '..');
const doc = (f) => readFileSync(join(goc, f), 'utf8');
const bam = (f) => createHash('sha256').update(readFileSync(join(goc, f))).digest('hex');

test('tệp nặng trong ort/ và model/ đủ và đúng SHA-256', () => {
  const bang = [...doc('cong-cu/lay-tep-lon.py').matchAll(/^ {4}'((?:ort|model)\/[^']+)': '([0-9a-f]{64})'/gm)];
  assert.equal(bang.length, 9);
  for (const [, f, h] of bang) { assert.ok(existsSync(join(goc, f)), 'thiếu ' + f); assert.equal(bam(f), h, f); }
});

test('mọi tệp mà trang và mã nhắc tới đều có', () => {
  const html = doc('index.html');
  const ds = [...html.matchAll(/(?:src|href)="(?!https?:|#|data:)([^"?#]+)"/g)].map((m) => m[1]);
  for (const f of ['app.js', 'tho.js', 'noi.js', 'xuat.js']) {
    const js = doc(f);
    for (const m of js.matchAll(/(?:from|import)\s*\(?\s*'(\.\/[^']+)'/g)) ds.push(m[1]);
    for (const m of js.matchAll(/'((?:mau|colab|lib)\/[\w.-]+\.\w+)'/g)) ds.push(m[1]);
  }
  for (const f of readdirSync(join(goc, 'lib')).filter((f) => f.endsWith('.js')))
    for (const m of doc('lib/' + f).matchAll(/from '(\.\/[^']+)'/g)) ds.push('lib/' + m[1]);
  assert.ok(ds.length > 10, String(ds.length));
  for (const f of ds) assert.ok(existsSync(join(goc, f)), 'thiếu ' + f);
});

test('mẫu mở được: GLB đúng độ dài ghi trong tệp', () => {
  for (const f of ['mau/nha.glb', 'mau/tuong.glb']) {
    const b = readFileSync(join(goc, f));
    assert.equal(b.toString('latin1', 0, 4), 'glTF', f);
    assert.equal(b.readUInt32LE(8), b.length, f);
  }
  for (const f of ['mau/nha.mp4', 'mau/nha.jpg', 'mau/mat-tien.jpg']) assert.ok(statSync(join(goc, f)).size > 10000, f);
});

test('sổ Colab chứa đúng ô mã của trang', () => {
  const so = JSON.parse(doc('colab/dung-mo-hinh.ipynb'));
  const ma = so.cells.filter((c) => c.cell_type === 'code').map((c) => [].concat(c.source).join('')).join('\n');
  assert.equal(ma.trim(), doc('colab/o-ma.txt').trim());
});

test('không tệp nào quá 100 MB', () => {
  const di = (d) => readdirSync(join(goc, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? di(join(d, e.name)) : [join(d, e.name)]));
  for (const f of di('.')) assert.ok(statSync(join(goc, f)).size < 100e6, f);
});
