// Trang: chạy app.js với DOM giả, kho rò rỉ giả; kiểm tra trang không tải gì từ ngoài.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../lib.js');
const M = require('../md5.js');
const { start } = require('../app.js');
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = read('index.html');

function fakeDom() {
  const els = {};
  const el = (id) => (els[id] ||= {
    id, value: '', textContent: '', className: '', hidden: false, disabled: false, type: 'password', checked: false, files: null, listeners: {},
    addEventListener(t, f) { this.listeners[t] = f; },
  });
  const docListeners = {};
  return { doc: { getElementById: el, addEventListener(t, f) { docListeners[t] = f; } }, el, docListeners };
}

function fakeFile(name, bytes) {
  const blob = (u8) => ({ arrayBuffer: async () => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.length) });
  return { name, size: bytes.length, slice: (a, b) => blob(bytes.subarray(a, b)), ...blob(bytes) };
}

const RANGE = '1E4C9B93F3F0682250B6CF8331B7EE68FD8:10434004\r\n003D68EB55068C33ACE09247EE4C639306B:3\r\n';

function setup(fetchImpl) {
  const d = fakeDom();
  const calls = [];
  const fetch = async (url, opt) => { calls.push({ url, opt }); return fetchImpl(url); };
  const copied = [];
  const app = start({ doc: d.doc, lib: L, md5: M, subtle: webcrypto.subtle, fetch, clipboard: { writeText: async (v) => { copied.push(v); } } });
  return { d, app, calls, copied };
}

test('gõ chữ ra ba mã, so khớp với mã dán vào', async () => {
  const { d, app, calls } = setup();
  assert.equal(d.el('js').hidden, false);
  assert.equal(d.el('khong-js').hidden, true);
  d.el('chu').value = 'password';
  await app.onText();
  assert.equal(d.el('md5-chu').textContent, '5f4dcc3b5aa765d61d8327deb882cf99');
  assert.equal(d.el('sha1-chu').textContent, '5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8');
  assert.equal(d.el('sha256-chu').textContent, '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8');
  assert.equal(d.el('gui').textContent, '5BAA6');
  assert.equal(d.el('nfc').hidden, true);

  d.el('ma').value = '5F4DCC3B5AA765D61D8327DEB882CF99';
  app.compare();
  assert.match(d.el('so').textContent, /^Khớp/);
  assert.match(d.el('so').className, /tot/);

  d.el('ma').value = '0'.repeat(32);
  app.compare();
  assert.match(d.el('so').textContent, /^Không khớp/);
  assert.match(d.el('so').className, /xau/);

  d.el('ma').value = '$2b$12$abc';
  app.compare();
  assert.match(d.el('so').textContent, /có muối/);
  assert.equal(calls.length, 0, 'gõ và so không gửi gì đi');
});

test('chữ NFD: báo và vẫn khớp với mã của dạng NFC', async () => {
  const { d, app } = setup();
  d.el('chu').value = 'mật khẩu'.normalize('NFD');
  await app.onText();
  assert.equal(d.el('nfc').hidden, false);
  const nfcMd5 = M.md5(L.utf8('mật khẩu'));
  assert.equal(d.el('md5-nfc').textContent, nfcMd5);
  d.el('ma').value = nfcMd5;
  app.compare();
  assert.match(d.el('so').textContent, /NFC/);
});

test('băm tệp theo khúc và so với mã dán vào', async () => {
  const { d, app } = setup();
  const bytes = new Uint8Array(9 * 1048576 + 5).map((_, i) => i % 251);
  d.el('tep').files = [fakeFile('a.bin', bytes)];
  await app.onFile();
  const { createHash } = await import('node:crypto');
  assert.equal(d.el('md5-tep').textContent, createHash('md5').update(bytes).digest('hex'));
  assert.equal(d.el('sha256-tep').textContent, createHash('sha256').update(bytes).digest('hex'));
  assert.match(d.el('tep-tt').textContent, /a\.bin, 9,0 MB/);
  d.el('ma').value = createHash('sha1').update(bytes).digest('hex');
  app.compare();
  assert.match(d.el('so').textContent, /tệp đã chọn/);
});

test('kiểm tra rò rỉ chỉ gửi 5 ký tự đầu, đếm số lần lộ', async () => {
  const { d, app, calls } = setup(async () => ({ ok: true, text: async () => RANGE }));
  d.el('chu').value = 'password';
  await app.onText();
  await app.onLeak();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.pwnedpasswords.com/range/5BAA6');
  assert.ok(!calls[0].url.toUpperCase().includes('1E4C9B93F3F0682250B6CF8331B7EE68FD8'), 'không gửi phần đuôi của mã');
  assert.equal(calls[0].opt.credentials, 'omit');
  assert.match(d.el('lo').textContent, /đã lộ 10\.434\.004 lần/);
  assert.match(d.el('lo').className, /xau/);
  assert.equal(d.el('nut-lo').disabled, false);
});

test('không thấy trong kho, và khi kho lỗi', async () => {
  let s = setup(async () => ({ ok: true, text: async () => RANGE }));
  s.d.el('chu').value = 'một mật khẩu dài chưa ai dùng 2026';
  await s.app.onText();
  await s.app.onLeak();
  assert.match(s.d.el('lo').textContent, /^Không thấy/);

  s = setup(async () => ({ ok: false, status: 503 }));
  s.d.el('chu').value = 'abc';
  await s.app.onText();
  await s.app.onLeak();
  assert.match(s.d.el('lo').textContent, /Không hỏi được/);

  s = setup(async () => { throw new Error('mất mạng'); });
  await s.app.onLeak();
  assert.match(s.d.el('lo').textContent, /Gõ mật khẩu/);
  assert.equal(s.calls.length, 0);
});

test('nút Chép chỉ chép mã', async () => {
  const { d, app, copied } = setup();
  d.el('chu').value = 'abc';
  await app.onText();
  const btn = { textContent: 'Chép', getAttribute: () => 'md5-chu' };
  d.docListeners.click({ target: btn });
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(copied, ['900150983cd24fb0d6963f7d28e17f72']);
});

test('trang tĩnh: không tải tệp từ ngoài, chỉ kết nối kho rò rỉ', () => {
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src https:\/\/api\.pwnedpasswords\.com;/);
  for (const m of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) assert.match(m[1], /^([a-z0-9-]+|\/retro\/retro)\.(js|css)\?v=\d+$/, m[1]); // /retro/ là giao diện chung cùng tên miền
  assert.doesNotMatch(html, /style="/, 'CSP chặn style trong thẻ');
  assert.doesNotMatch(html, /<script>/, 'CSP chặn script trong trang');
  for (const f of ['app.js', 'lib.js', 'md5.js']) {
    const src = read(f);
    const hosts = [...src.matchAll(/https?:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]);
    for (const h of hosts) assert.equal(h, 'api.pwnedpasswords.com', f + ': ' + h);
  }
  assert.match(html, /MD5 không còn an toàn để lưu mật khẩu/);
  for (const id of ['chu', 'hien', 'tep', 'kq-tep', 'tep-tt', 'ma', 'so', 'nut-lo', 'lo', 'gui', 'nfc', 'md5-nfc', 'js', 'khong-js',
    'md5-chu', 'sha1-chu', 'sha256-chu', 'md5-tep', 'sha1-tep', 'sha256-tep']) assert.match(html, new RegExp('id="' + id + '"'), id);
  for (const f of ['index.html', 'app.js', 'lib.js']) assert.equal(read(f), read(f).normalize('NFC'), f);
});
