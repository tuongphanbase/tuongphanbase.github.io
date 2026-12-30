import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const HNX = createRequire(import.meta.url)('../lib.js');

test('khoảng cách: 0,001 độ vĩ khoảng 111 m', () => {
  const d = HNX.meters(21.03, 105.85, 21.031, 105.85);
  assert.ok(Math.abs(d - 111) < 1, d);
});

test('tìm con đường gần nhất và điểm chiếu trên đoạn', () => {
  const streets = [
    { n: 'Phố A', w: 1, g: [[21.0300, 105.8500, 21.0300, 105.8520]] },
    { n: 'Phố B', w: 2, g: [[21.0320, 105.8500, 21.0320, 105.8520]] },
  ];
  const hit = HNX.nearestStreet(streets, 21.0302, 105.8510, 60);
  assert.equal(hit.street.w, 1);
  assert.ok(hit.d > 20 && hit.d < 25, hit.d);
  assert.ok(Math.abs(hit.lat - 21.03) < 1e-6 && Math.abs(hit.lon - 105.851) < 1e-6);
  assert.equal(HNX.nearestStreet(streets, 21.0400, 105.8510, 60), null);
});

test('liên kết sang trang Tên đường đúng dạng ?w=&ll=', () => {
  assert.equal(HNX.tenDuongUrl(9965723, 21.02444, 105.85696),
    'https://tuongphanbase.github.io/ten-duong/?w=9965723&ll=21.02444,105.85696');
});

test('vùng cắt màn trượt', () => {
  assert.equal(HNX.clipRect({ x: -100, y: -50 }, { x: 900, y: 550 }, 0.5), 'rect(-50px, 400px, 550px, -100px)');
  assert.equal(HNX.clipRect({ x: 0, y: 0 }, { x: 100, y: 100 }, 2), 'rect(0px, 100px, 100px, 0px)');
});

test('đọc và ghi trạng thái trên địa chỉ trang', () => {
  const ids = ['1890', '1929'];
  assert.deepEqual(HNX.parseState('', ids), { ban: '1929', mo: 70, kieu: 'mo', ll: null, z: null });
  const st = HNX.parseState('#ban=1890&mo=35&kieu=truot&ll=21.03,105.85&z=16', ids);
  assert.deepEqual(st, { ban: '1890', mo: 35, kieu: 'truot', ll: [21.03, 105.85], z: 16 });
  assert.equal(HNX.parseState(HNX.stateHash(st), ids).mo, 35);
  const bad = HNX.parseState('#ban=1700&mo=500&ll=abc&z=40', ids);
  assert.deepEqual(bad, { ban: '1929', mo: 100, kieu: 'mo', ll: null, z: null });
});

test('thoát ký tự HTML', () => {
  assert.equal(HNX.esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

test('tóm tắt sai số', () => {
  assert.deepEqual(HNX.errorSummary([{ sai_so_m: 3 }, { sai_so_m: 10 }, { sai_so_m: 5 }]), { n: 3, median: 5, max: 10 });
});
