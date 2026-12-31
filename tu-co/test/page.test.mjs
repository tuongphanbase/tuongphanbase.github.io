// Trang: chạy app.js với DOM giả; kiểm tra tệp tĩnh và lối viết ES5 cho Kindle.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../lib.js');
const { start } = require('../app.js');
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const win0 = {};
vm.runInNewContext(read('data/tu-co.js'), { window: win0 });
const data = win0.TU_CO;

function fakeDom() {
  const els = {};
  const el = (id) => (els[id] ||= {
    id, value: '', textContent: '', innerHTML: '', listeners: {},
    addEventListener(t, f) { this.listeners[t] = f; },
  });
  const handlers = {};
  const win = {
    location: { hash: '', pathname: '/tu-co/' },
    history: { replaceState(_s, _t, url) { win.location.hash = url.startsWith('#') ? url : ''; } },
    addEventListener(t, f) { handlers[t] = f; },
  };
  return { doc: { getElementById: el, activeElement: null }, win, el, handlers };
}

test('nạp, xem theo loại, gõ tìm, mở một mục', async () => {
  const d = fakeDom();
  start({ doc: d.doc, win: d.win, data, lib: L });
  assert.match(d.el('trang-thai').textContent, /^\d+ từ, \d+ từ có câu/);
  assert.match(d.el('ket-qua').innerHTML, /Xem theo loại/);
  assert.match(d.el('ket-qua').innerHTML, /Giọng Nam Bộ cũ/);

  d.el('q').value = 'nhon';
  d.el('q').listeners.input();
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(d.win.location.hash, '#q=nhon');
  const html = d.el('ket-qua').innerHTML;
  assert.match(html, /<b>nhơn<\/b>/);
  assert.match(html, /Lục Vân Tiên<\/a>, Nguyễn Đình Chiểu/);

  d.win.location.hash = '#loai=phap';
  d.handlers.hashchange();
  assert.match(d.el('ket-qua').innerHTML, /Từ mượn tiếng Pháp/);
  assert.match(d.el('ket-qua').innerHTML, /Chưa có câu ví dụ/);

  d.win.location.hash = '#m=0';
  d.handlers.hashchange();
  assert.match(d.el('ket-qua').innerHTML, /id="m0"/);

  d.win.location.hash = '#q=%3Cscript%3E';
  d.handlers.hashchange();
  assert.doesNotMatch(d.el('ket-qua').innerHTML, /<script>/);
});

test('dò đoạn văn và chạm vào chữ', () => {
  const d = fakeDom();
  start({ doc: d.doc, win: d.win, data, lib: L });
  d.el('nut-mau').listeners.click();
  assert.ok(d.el('doan').value.length > 50);
  const html = d.el('doan-ket-qua').innerHTML;
  assert.match(html, /class="tu" data-i="\d+"/);
  assert.match(html, /Tô \d+ chữ/);
  const i = +html.match(/class="tu" data-i="(\d+)"/)[1];
  const target = { getAttribute: (k) => (k === 'data-i' ? String(i) : null), parentNode: null };
  let prevented = false;
  d.el('doan-ket-qua').listeners.click.call(d.el('doan-ket-qua'), { target, preventDefault() { prevented = true; } });
  assert.ok(prevented);
  assert.match(d.el('nghia').innerHTML, new RegExp('id="m' + i + '"'));
});

test('tệp trang dẫn tới đều có', () => {
  const html = read('index.html');
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)) {
    if (m[1] === './') continue;
    // Đường bắt đầu bằng / là tệp ở gốc kho tuongphanbase.github.io (giao diện chung /retro/).
    assert.ok(fs.existsSync(new URL(m[1].startsWith('/') ? '../..' + m[1] : '../' + m[1], import.meta.url)), m[1]);
  }
  assert.match(html, /chưa có chuyên gia duyệt/);
  assert.match(html, /CC BY-SA 4\.0/);
  for (const id of ['q', 'tim', 'ket-qua', 'trang-thai', 'doan', 'nut-do', 'nut-mau', 'doan-ket-qua', 'nghia']) {
    assert.match(html, new RegExp('id="' + id + '"'), id);
  }
});

test('các tệp trình duyệt viết ES5', () => {
  for (const f of ['lib.js', 'app.js', 'data/tu-co.js']) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(src, /=>|`|\.\.\.|\bclass\s|\bawait\b|\?\.|\?\?/, f);
    assert.doesNotMatch(src, /(^|[;{}(\s])(let|const)\s/, f);
    assert.doesNotMatch(src, /\bimport\s|\bexport\s/, f);
  }
});

test('trang chạy được khi mở bằng thẻ script (không có module)', () => {
  const d = fakeDom();
  const ctx = { document: d.doc, history: d.win.history, location: d.win.location, addEventListener: d.win.addEventListener, setTimeout, clearTimeout };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['data/tu-co.js', 'lib.js', 'app.js']) vm.runInContext(read(f), ctx, { filename: f });
  assert.match(d.el('ket-qua').innerHTML, /Xem theo loại/);
});
