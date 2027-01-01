import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linesHtml, detailHtml, wordsHtml, plainText, textWithReadings, amDoc, amChuaSoat } from '../view.js';
const data = JSON.parse(readFileSync(new URL('../data/tra-cuu.json', import.meta.url), 'utf8'));
const lines = [{ vertical: true, chars: [{ ch: '天', p: 0.99, alts: [{ ch: '夫', p: 0.01 }] }, { ch: '<', p: 0.3, alts: [] }] }];

test('dựng ô chữ, đánh dấu chữ không chắc, thoát HTML', () => {
  const h = linesHtml(lines, data);
  assert.match(h, /Cột 1/); assert.match(h, /class="o thap"/); assert.match(h, /&lt;/); assert.doesNotMatch(h, /<span class="han"><<\/span>/);
  assert.match(linesHtml([], data), /Không tìm thấy chữ/);
});
test('bảng chi tiết có âm, nghĩa, liên kết và ứng viên', () => {
  const h = detailHtml(lines[0].chars[0], data);
  assert.match(h, /thiên/); assert.match(h, /han-viet\/#c=/); assert.match(h, /Bản đồ chữ Nôm/); assert.match(h, /data-ch="夫"/);
  assert.match(detailHtml({ ch: '暑', p: 0.5 }, data), /chưa có trong từ điển/);
  const nh = detailHtml({ ch: '𠊛', p: 0.7, src: 'nom' }, data); assert.match(nh, /người/); assert.match(nh, /theo mô hình chữ Nôm/); assert.doesNotMatch(nh, /han-viet\/#c=/);
});
test('chép chữ kèm âm', () => {
  assert.equal(plainText(lines), '天<');
  assert.equal(amDoc('天', data), 'thiên');
  assert.equal(textWithReadings(lines, data), '天<\nthiên ?');
  assert.match(wordsHtml('國家', data), /quốc gia/);
});
test('âm Hán Việt sửa tay thay âm Unihan sai, âm chưa soát in nghiêng', () => {
  assert.equal(amDoc('低', data), 'đê');
  assert.equal(amDoc('看', data), 'khán');
  assert.equal(amChuaSoat('低', data), false);
  assert.equal(amChuaSoat('天', data), false);
  assert.equal(amChuaSoat('廡', data), true);
  assert.match(linesHtml([{ vertical: true, chars: [{ ch: '廡', p: 0.9 }] }], data), /class="am chua"/);
  assert.doesNotMatch(linesHtml(lines, data), /am chua/);
});
