import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { render, siteUrl } from '../tools/build.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const data = JSON.parse(read('sites.json'));
const all = data.groups.flatMap((g) => g.sites);
const { fold } = createRequire(import.meta.url)('../fold.js');

test('mỗi trang trỏ tới tuongphanbase.github.io/<repo>/', () => {
  assert.equal(data.owner, 'tuongphanbase');
  for (const s of all) {
    assert.match(s.repo, /^[a-z0-9][a-z0-9-]*$/, s.repo);
    assert.equal(siteUrl(data.owner, s.repo), `https://tuongphanbase.github.io/${s.repo}/`);
    for (const [, href] of s.links || []) assert.match(href, /^([a-z0-9-]+\/)?[a-z0-9-]+\.html$/, href);
  }
});

test('mọi đường dẫn trong index.html đều nằm trên tuongphanbase.github.io hoặc github.com/tuongphanbase', () => {
  const html = read('index.html');
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= all.length);
  for (const h of hrefs) assert.match(h, /^https:\/\/(tuongphanbase\.github\.io\/[a-z0-9-]+\/|github\.com\/tuongphanbase$)/, h);
  for (const s of all) assert.ok(html.includes(`href="https://tuongphanbase.github.io/${s.repo}/"`), s.repo);
});

test('không trùng repo, nhóm nào cũng có trang, đủ chữ', () => {
  const repos = all.map((s) => s.repo);
  assert.equal(new Set(repos).size, repos.length);
  for (const g of data.groups) assert.ok(g.sites.length > 0, g.title);
  for (const s of all) assert.ok(s.title && s.description, s.repo);
});

test('không nhúng tệp phông Choco Cooky, chỉ dùng phông đã cài sẵn', () => {
  const css = read('style.css');
  assert.match(css, /local\("Choco cooky"\)/);
  assert.doesNotMatch(css, /url\(/);
  assert.match(css, /"Mali"/);
});

test('chữ ở dạng NFC', () => {
  for (const f of ['sites.json', 'index.html']) {
    const t = read(f);
    assert.equal(t, t.normalize('NFC'), f);
  }
});

test('index.html khớp với sites.json (chạy node tools/build.mjs sau khi sửa)', () => {
  assert.equal(read('index.html'), render(data).normalize('NFC'));
});

test('tìm không dấu', () => {
  assert.equal(fold('Bản đồ Chữ Nôm'), 'ban do chu nom');
  assert.equal(fold('Lịch âm dương'), 'lich am duong');
  assert.equal(fold('Đặc sản'.normalize('NFD')), 'dac san');
  assert.equal(fold('  Truyện   Kiều '), 'truyen kieu');
});
