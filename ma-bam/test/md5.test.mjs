// MD5: mẫu thử của RFC 1321, so với crypto của Node, và nạp theo khúc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

const { md5, Md5 } = createRequire(import.meta.url)('../md5.js');
const b = (s) => new TextEncoder().encode(s);

test('mẫu thử RFC 1321', () => {
  const v = [
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 'd174ab98d277d9f5a5611c2c9f419d9f'],
    ['1234567890'.repeat(8), '57edf4a22be3c955ac49da2e2107b67a'],
    ['password', '5f4dcc3b5aa765d61d8327deb882cf99'],
  ];
  for (const [s, h] of v) assert.equal(md5(b(s)), h, JSON.stringify(s));
});

test('khớp crypto của Node ở mọi độ dài quanh ranh giới khối', () => {
  for (let n = 0; n <= 200; n++) {
    const buf = randomBytes(n);
    assert.equal(md5(buf), createHash('md5').update(buf).digest('hex'), 'độ dài ' + n);
  }
  assert.equal(md5(b('mật khẩu')), createHash('md5').update('mật khẩu', 'utf8').digest('hex'));
});

test('nạp từng khúc ra cùng kết quả', () => {
  const buf = randomBytes(300007);
  for (const size of [1, 63, 64, 65, 4096, 100000]) {
    const h = new Md5();
    for (let i = 0; i < buf.length; i += size) h.update(buf.subarray(i, i + size));
    assert.equal(h.hex(), createHash('md5').update(buf).digest('hex'), 'khúc ' + size);
  }
});
