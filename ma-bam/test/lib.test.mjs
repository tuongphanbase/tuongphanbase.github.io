import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const L = createRequire(import.meta.url)('../lib.js');

test('nhận dạng mã theo độ dài, bỏ khoảng trắng và chữ hoa', () => {
  assert.deepEqual(L.detectHash('  5F4DCC3B5AA765D61D8327DEB882CF99 '), { kind: 'md5', value: '5f4dcc3b5aa765d61d8327deb882cf99', name: 'MD5' });
  assert.equal(L.detectHash('5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8').kind, 'sha1');
  assert.equal(L.detectHash('"' + 'a'.repeat(64) + '"').kind, 'sha256');
  assert.equal(L.detectHash('').kind, 'empty');
  assert.equal(L.detectHash('xyz').kind, 'bad');
  assert.deepEqual(L.detectHash('abc123'), { kind: 'badlen', value: 'abc123', length: 6 });
  assert.equal(L.detectHash('$2b$10$abcdefghijklmnopqrstuv').kind, 'salted');
  assert.equal(L.detectHash('$1$salt$hash').kind, 'salted');
  assert.equal(L.detectHash('{SSHA}abc').kind, 'salted');
});

test('so khớp', () => {
  const h = { md5: '5f4dcc3b5aa765d61d8327deb882cf99', sha1: '5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8', sha256: '' };
  assert.equal(L.matches(L.detectHash('5F4DCC3B5AA765D61D8327DEB882CF99'), h), true);
  assert.equal(L.matches(L.detectHash('0'.repeat(32)), h), false);
  assert.equal(L.matches(L.detectHash('0'.repeat(64)), h), null);
  assert.equal(L.matches(L.detectHash(''), h), null);
  assert.equal(L.matches(L.detectHash('0'.repeat(32)), null), null);
});

test('chia mã SHA-1 cho Have I Been Pwned', () => {
  assert.deepEqual(L.hibpSplit('5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8'), { prefix: '5BAA6', suffix: '1E4C9B93F3F0682250B6CF8331B7EE68FD8' });
  assert.throws(() => L.hibpSplit('abc'));
  assert.equal(L.rangeUrl('5BAA6'), 'https://api.pwnedpasswords.com/range/5BAA6');
});

const FIXTURE = [
  '003D68EB55068C33ACE09247EE4C639306B:3',
  '1E4C9B93F3F0682250B6CF8331B7EE68FD8:10434004',
  '1e4c9b93f3f0682250b6cf8331b7ee68fd9:0',
  'not a line',
  'FFFFE8D4FFA4FC9A0FA8E1C8FE0F3BAF1F5:2',
].join('\r\n');

test('đọc kết quả của kho, bỏ dòng độn số lần 0', () => {
  const m = L.parseRange(FIXTURE);
  assert.equal(Object.keys(m).length, 3);
  assert.equal(m['1E4C9B93F3F0682250B6CF8331B7EE68FD8'], 10434004);
  assert.equal(m['1E4C9B93F3F0682250B6CF8331B7EE68FD9'], undefined);
  assert.equal(L.leakCount(FIXTURE, '5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8'), 10434004);
  assert.equal(L.leakCount(FIXTURE, '5baa6' + '0'.repeat(35)), 0);
  assert.equal(L.leakCount('', '5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8'), 0);
});

test('chữ NFC, hex, số và cỡ tệp', () => {
  assert.equal(L.nfcVariant('mật khẩu'), null);
  assert.equal(L.nfcVariant('mật khẩu'.normalize('NFD')), 'mật khẩu');
  assert.equal(L.toHex(new Uint8Array([0, 15, 16, 255])), '000f10ff');
  assert.equal(L.formatCount(10434004), '10.434.004');
  assert.equal(L.formatCount(7), '7');
  assert.equal(L.formatSize(500), '500 byte');
  assert.equal(L.formatSize(1536), '1,5 KB');
  assert.equal(L.formatSize(5 * 1048576), '5,0 MB');
});
