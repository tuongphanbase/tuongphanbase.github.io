// Đọc một cột chữ Nôm thật (8 chữ cắt từ các trang để riêng, không dùng khi dạy mô hình).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getReader, readPng, root } from './helpers.js';
import { lineText } from '../ocr.js';

test('đọc cột chữ Nôm trên giấy cũ', { timeout: 120000 }, async () => {
  const m = JSON.parse(readFileSync(new URL('test/anh-mau/cot-nom.json', root), 'utf8'));
  const res = await (await getReader()).read(readPng('test/anh-mau/' + m.tep));
  const got = res.lines.map(lineText).join('');
  const want = [...m.doc], g = [...got];
  const ok = want.filter((c, i) => g[i] === c).length;
  console.log('cột Nôm', got, `${ok}/${want.length}`, res.lines[0]?.chars.map((c) => c.src).join(','));
  assert.equal(res.lines.length, 1);
  assert.equal(g.length, want.length);
  assert.ok(ok >= 6, `đúng ${ok}/${want.length}`);
  assert.ok(res.lines[0].chars.some((c) => c.src === 'nom'));
});
