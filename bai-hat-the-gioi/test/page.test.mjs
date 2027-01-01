import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('trang có ô tìm, nạp đủ tệp, có khung retro', () => {
  const html = read('index.html');
  for (const id of ['tim-form', 'tim-chu', 'top', 'so-1', 'chon-nuoc', 'bang-nuoc', 'tong-quan']) assert.match(html, new RegExp(`id="${id}"`), id);
  for (const f of ['lib.js', 'app.js', 'style.css']) { assert.ok(html.includes(f + '?v='), f); assert.ok(existsSync(new URL('../' + f, import.meta.url)), f); }
  assert.match(html, /\/retro\/retro\.css/);
  assert.equal(html, html.normalize('NFC'));
});

test('CSP chỉ mở cho Deezer, iTunes, ảnh của hai bên và Last.fm', () => {
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(read('index.html'))[1];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self' https:\/\/api\.deezer\.com https:\/\/itunes\.apple\.com;/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
});

test('không có khóa API nào trong mã', () => {
  for (const f of ['app.js', 'lib.js', 'index.html', 'tools/lay-so-lieu.mjs']) assert.doesNotMatch(read(f), /api_key=[0-9a-f]{20,}/i, f);
  assert.doesNotMatch(read('app.js'), /innerHTML/);
});

test('số liệu (nếu có) đúng dạng', () => {
  const h = JSON.parse(read('data/history.json'));
  assert.ok(Array.isArray(h.days));
  if (existsSync(new URL('../data/charts.json', import.meta.url))) {
    const c = JSON.parse(read('data/charts.json'));
    assert.ok(c.countries.length >= 10);
    for (const x of c.countries) for (const id of x.songs) assert.ok(c.songs[id], id);
  }
});
