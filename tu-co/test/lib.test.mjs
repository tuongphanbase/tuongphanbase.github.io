import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../lib.js');
const win = {};
vm.runInNewContext(fs.readFileSync(new URL('../data/tu-co.js', import.meta.url), 'utf8'), { window: win });
const data = JSON.parse(JSON.stringify(win.TU_CO));
const idx = L.makeIndex(data);
const first = (q) => (L.search(idx, q)[0] || {}).cu;

test('bỏ dấu và so chữ', () => {
  assert.equal(L.fold('Nhơn-tình'), 'nhon tinh');
  assert.equal(L.fold('Đặng'), 'dang');
  assert.equal(L.fold('hy  vọng!'), 'hi vong');
  assert.equal(L.key('hoà'), L.key('hòa'));
  assert.equal(L.key('thuỷ'), L.key('thủy'));
  assert.notEqual(L.key('thơ'), L.key('thọ'));
  assert.equal(L.key('NHƠN'), L.key('nhơn'));
  // Chuỗi đã tách dấu (NFD) cũng như chuỗi dựng sẵn.
  assert.equal(L.key('nho\u031bn'), L.key('nhơn'));
});

test('tra chữ cũ, có dấu và không dấu', () => {
  assert.deepEqual(first('nhơn'), ['nhơn']);
  assert.deepEqual(first('nhon'), ['nhơn']);
  assert.deepEqual(first('giời'), ['giời']);
  assert.deepEqual(first('gioi'), ['giời']);
  assert.deepEqual(first('khi giai'), ['khí giái']);
  assert.deepEqual(first('phalangsa'), ['Langsa', 'Phalangsa']);
});

test('tra chữ nay ra chữ cũ', () => {
  const chan = L.search(idx, 'chân').map((e) => e.cu[0]);
  assert.ok(chan.includes('chơn'), chan);
  const duoc = L.search(idx, 'được').map((e) => e.cu[0]);
  assert.equal(duoc[0], 'đặng');
  const troi = L.search(idx, 'trời').map((e) => e.cu[0]);
  assert.equal(troi[0], 'giời');
  // Có dấu thì chữ đúng dấu đứng trước: "thơ" (thư) trước "thời".
  assert.equal(L.search(idx, 'thơ')[0].cu[0], 'thơ');
});

test('không khớp gì', () => {
  assert.deepEqual(L.search(idx, ''), []);
  assert.deepEqual(L.search(idx, 'zzqq'), []);
});

test('dò đoạn văn: tô chữ cũ, cụm nhiều tiếng, chữ hoa, gạch nối', () => {
  const s = L.segment(idx, 'Nhơn tình éo le. Soạn sửa khí giái, binh Langsa kéo qua; nhà chánh-trị.');
  const hit = s.filter((p) => p.i !== undefined).map((p) => p.t);
  assert.deepEqual(hit, ['Nhơn', 'khí giái', 'Langsa', 'qua', 'chánh']);
  assert.equal(s.map((p) => p.t).join(''), 'Nhơn tình éo le. Soạn sửa khí giái, binh Langsa kéo qua; nhà chánh-trị.');
  const qua = s.find((p) => p.t === 'qua');
  assert.equal(qua.chung, true);
  assert.equal(s.find((p) => p.t === 'Nhơn').chung, false);
});

test('dò đoạn văn: chữ đánh dấu ! tra được nhưng không tô', () => {
  const list = L.parseList('## tu\n!~những|cứ, chỉ|cứ, luôn|\n~qua|tôi|nghĩa|');
  assert.equal(list[0].bo, true);
  assert.equal(list[0].chung, true);
  assert.deepEqual(list[0].cu, ['những']);
  assert.equal(list[1].bo, false);
  const s = L.segment(idx, 'thấy những đám mây bay qua');
  assert.equal(s.some((p) => p.t === 'những' && p.i !== undefined), false);
  assert.ok(L.search(idx, 'những').some((e) => e.cu.indexOf('những') >= 0));
});

test('dò đoạn văn: chữ nay không bị tô', () => {
  const s = L.segment(idx, 'Hôm nay trời đẹp, tôi đi học.');
  assert.equal(s.filter((p) => p.i !== undefined).length, 0);
});

test('đọc danh sách nguồn', () => {
  const list = L.parseList('## nam\n~qua, qua lại|tôi|nghĩa|câu một ; câu hai\n# ghi chú\n\nnhơn|nhân|người|');
  assert.equal(list.length, 2);
  assert.deepEqual(list[0].cu, ['qua', 'qua lại']);
  assert.equal(list[0].chung, true);
  assert.deepEqual(list[0].tim, ['câu một', 'câu hai']);
  assert.deepEqual(list[1].tim, []);
  assert.equal(list[1].loai, 'nam');
});
