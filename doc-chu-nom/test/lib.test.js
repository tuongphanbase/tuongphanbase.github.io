import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  makeImage, resize, crop, otsu, inkMask, detInput, dbBoxes, readingOrder, splitColumn, columnToLine,
  recInput, ctcDecode, loadKeys, lookup, findWords, hanVietLink, chuNomLink, REC_H,
} from '../lib.js';

const data = JSON.parse(readFileSync(new URL('../data/tra-cuu.json', import.meta.url), 'utf8'));
const rect = (img, x0, y0, x1, y1, v = 0) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; } };

test('resize và crop giữ đúng kích thước', () => {
  const a = makeImage(10, 6); rect(a, 0, 0, 5, 6);
  const b = resize(a, 20, 12); assert.equal(b.w, 20); assert.equal(b.h, 12); assert.equal(b.data[0], 0); assert.equal(b.data[(12 * 20 - 1) * 4], 255);
  const c = crop(a, 3, 1, 8, 5); assert.deepEqual([c.w, c.h], [5, 4]); assert.equal(c.data[0], 0); assert.equal(c.data[(c.w - 1) * 4], 255);
});

test('otsu tách hai mức xám', () => {
  const g = new Uint8Array(100); g.fill(30, 0, 40); g.fill(220, 40);
  const t = otsu(g); assert.ok(t >= 30 && t < 220);
});

test('nhận ra chữ sáng trên nền tối', () => {
  const a = makeImage(20, 20, 0); for (let i = 3; i < a.data.length; i += 4) a.data[i] = 255; rect(a, 5, 5, 8, 15, 240);
  assert.equal(inkMask(a).inkIsDark, false);
  const b = makeImage(20, 20); rect(b, 5, 5, 8, 15, 10);
  assert.equal(inkMask(b).inkIsDark, true);
});

test('detInput làm tròn về bội 32 và theo thứ tự BGR', () => {
  const a = makeImage(100, 50); for (let i = 0; i < a.data.length; i += 4) { a.data[i] = 255; a.data[i + 1] = 0; a.data[i + 2] = 0; }
  const { tensor, nw, nh } = detInput(a, 1280);
  assert.equal(nw % 32, 0); assert.equal(nh % 32, 0);
  const n = nw * nh;
  assert.ok(Math.abs(tensor[0] - (0 - 0.485) / 0.229) < 1e-5); // kênh B = 0
  assert.ok(Math.abs(tensor[2 * n] - (1 - 0.406) / 0.225) < 1e-5); // kênh R = 1
});

test('dbBoxes tìm hai vùng và nới ra', () => {
  const nw = 32, nh = 32, p = new Float32Array(nw * nh);
  for (let y = 2; y < 30; y++) for (let x = 2; x < 6; x++) p[y * nw + x] = 0.9;
  for (let y = 2; y < 30; y++) for (let x = 20; x < 24; x++) p[y * nw + x] = 0.9;
  p[31 * nw + 31] = 0.9; // một điểm lẻ, phải bị bỏ
  const b = dbBoxes(p, nw, nh, 64, 64);
  assert.equal(b.length, 2);
  assert.ok(b[0].x0 < 4 && b[0].x1 > 12);
});

test('thứ tự đọc: cột dọc từ phải sang trái, hàng ngang theo tuỳ chọn', () => {
  const cols = [{ x0: 0, x1: 10, y0: 0, y1: 100 }, { x0: 50, x1: 60, y0: 0, y1: 100 }, { x0: 25, x1: 35, y0: 0, y1: 100 }];
  const r = readingOrder(cols); assert.equal(r.vertical, true); assert.deepEqual(r.boxes.map((b) => b.x0), [50, 25, 0]);
  const rows = [{ x0: 0, x1: 100, y0: 50, y1: 60 }, { x0: 0, x1: 100, y0: 0, y1: 10 }];
  const h = readingOrder(rows); assert.equal(h.vertical, false); assert.deepEqual(h.boxes.map((b) => b.y0), [0, 50]);
  const two = [{ x0: 0, x1: 40, y0: 0, y1: 10 }, { x0: 60, x1: 100, y0: 0, y1: 10 }];
  assert.deepEqual(readingOrder(two, { rtlRows: true }).boxes.map((b) => b.x0), [60, 0]);
});

test('cắt cột thành ô chữ, gộp chữ có khe ngang, chia ô dính', () => {
  const a = makeImage(40, 200);
  rect(a, 8, 5, 32, 35);           // chữ 1
  rect(a, 8, 50, 32, 58); rect(a, 8, 70, 32, 80); // chữ 2 có khe (như 二)
  rect(a, 8, 100, 32, 178);        // hai chữ dính nhau
  const s = splitColumn(a);
  assert.equal(s.length, 4);
  assert.deepEqual(s[1], [50, 80]);
  const line = columnToLine(a, s); assert.equal(line.h, REC_H); assert.equal(line.w, REC_H * 4);
});

test('recInput chuẩn hoá về [-1, 1]', () => {
  const a = makeImage(96, 48); const { tensor, nw } = recInput(a); assert.equal(nw, 96); assert.equal(tensor[0], 1);
});

test('giải mã CTC bỏ trống và chữ lặp, giữ ứng viên', () => {
  const chars = loadKeys('甲\n乙\n丙');
  assert.deepEqual(chars, ['', '甲', '乙', '丙', ' ']);
  const C = 5, rows = [[0.1, 0.8, 0.05, 0.05, 0], [0.1, 0.85, 0.05, 0, 0], [0.9, 0.05, 0.05, 0, 0], [0.1, 0.1, 0.2, 0.6, 0], [0.1, 0.8, 0.1, 0, 0]];
  const d = ctcDecode(new Float32Array(rows.flat()), rows.length, C, chars);
  assert.deepEqual(d.map((x) => x.ch), ['甲', '丙', '甲']);
  assert.ok(Math.abs(d[0].p - 0.85) < 1e-6);
  assert.equal(d[1].alts[0].ch, '乙');
});

test('tra chữ, cả chữ giản thể, và liên kết', () => {
  const r = lookup('國', data); assert.equal(r.known, true); assert.ok(r.hv.includes('quốc'));
  const g = lookup('国', data); assert.equal(g.key, '國'); assert.equal(g.via, '国');
  assert.equal(lookup('暑', data).known, false);
  const n = lookup('𠊛', data); assert.equal(n.known, true); assert.ok(n.doc.includes('người'));
  assert.equal(hanVietLink('國'), 'https://tuongphanbase.github.io/han-viet/#c=%E5%9C%8B');
  assert.ok(chuNomLink('thap-but').endsWith('/ban-do-chu-nom/#thap-but'));
  assert.ok(lookup('天', data).nom.length > 0);
});

test('tìm từ Hán Việt trong chuỗi', () => {
  const w = findWords('南國家獨立', data); assert.ok(w.some((x) => x.han === '國家'));
});

import { nomInput, softmaxTopk, splitRow, mergeCell, resizeGrayAA, NOM_S } from '../lib.js';

test('nomInput: nét đen nền trắng, cắt sát nét, 48x48, chữ sáng cũng được đảo', () => {
  const a = makeImage(60, 80); rect(a, 20, 30, 40, 50, 0);
  const x = nomInput(a); assert.equal(x.length, NOM_S * NOM_S);
  assert.ok(x[0] > 0.99); // góc là giấy
  assert.ok(x[24 * NOM_S + 24] < 0.01); // giữa là mực (đã cắt sát nét nên phủ gần hết ô)
  const b = makeImage(60, 80, 0); for (let i = 3; i < b.data.length; i += 4) b.data[i] = 255; rect(b, 20, 30, 40, 50, 250);
  const y = nomInput(b); assert.ok(y[0] > 0.99 && y[24 * NOM_S + 24] < 0.01);
});

test('resizeGrayAA giữ trung bình khi thu nhỏ', () => {
  const s = new Float32Array(100 * 100).fill(100); const r = resizeGrayAA(s, 100, 100, 10, 10);
  for (const v of r) assert.ok(Math.abs(v - 100) < 1e-3);
});

test('softmaxTopk xếp đúng thứ tự', () => {
  const t = softmaxTopk(new Float32Array([0, 3, 1, 2]), ['a', 'b', 'c', 'd'], 2);
  assert.deepEqual(t.map((x) => x.ch), ['b', 'd']); assert.ok(t[0].p > 0.6);
});

test('cắt hàng ngang thành ô chữ', () => {
  const a = makeImage(200, 40); rect(a, 5, 8, 35, 32); rect(a, 60, 8, 90, 32); rect(a, 120, 8, 150, 32);
  assert.equal(splitRow(a).length, 3);
});

test('gộp hai mô hình cho một ô', () => {
  const han = { ch: '天', p: 0.4, alts: [{ ch: '夫', p: 0.1 }] };
  const nom = [{ ch: '𤾓', p: 0.9 }, { ch: '天', p: 0.05 }];
  const m = mergeCell(han, nom, { min: 0.5, margin: 0 });
  assert.equal(m.ch, '𤾓'); assert.equal(m.src, 'nom'); assert.ok(m.alts.some((a) => a.ch === '天'));
  assert.equal(mergeCell({ ch: '天', p: 0.95, alts: [] }, nom, { min: 0.5, margin: 0 }).ch, '天'); // chữ Hán chắc hơn thì giữ
  assert.equal(mergeCell(null, [{ ch: '𠊛', p: 0.2 }]).ch, '𠊛'); // không có gì khác thì vẫn lấy
  assert.equal(mergeCell(han, null).ch, '天');
  assert.equal(mergeCell(null, null), null);
});

import { mergeColumnBoxes } from '../lib.js';
test('gộp các hộp chữ rời trong cùng cột, không gộp hàng ngang hay cột khác', () => {
  const col = [0, 1, 2].map((k) => ({ x0: 100, x1: 140, y0: k * 50, y1: k * 50 + 40 }));
  const other = { x0: 20, x1: 60, y0: 0, y1: 40 };
  const m = mergeColumnBoxes([...col, other]);
  assert.equal(m.length, 2); assert.ok(m.some((b) => b.y0 === 0 && b.y1 === 140 && b.x0 === 100));
  const rows = [{ x0: 0, x1: 300, y0: 0, y1: 40 }, { x0: 0, x1: 300, y0: 50, y1: 90 }];
  assert.equal(mergeColumnBoxes(rows).length, 2);
});
