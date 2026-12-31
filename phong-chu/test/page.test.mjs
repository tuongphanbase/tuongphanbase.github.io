import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { render, fontCss, size, root } from '../tools/build.mjs';

const read = (p) => readFileSync(join(root, p), 'utf8');
const data = JSON.parse(read('fonts.json'));
const fonts = data.groups.flatMap((g) => g.fonts);

test('mỗi phông có giấy phép, tệp giấy phép có thật và đúng loại', () => {
  for (const f of fonts) {
    assert.ok(f.license && f.license.name && f.license.file, f.id);
    assert.ok(existsSync(join(root, f.license.file)), f.license.file);
    const text = read(f.license.file);
    if (f.license.name.startsWith('SIL Open Font License 1.1')) assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1/);
    else if (f.license.name === 'MIT') assert.match(text, /^MIT License/);
    else assert.fail(`giấy phép lạ: ${f.license.name}`);
    assert.match(f.source.url, /^https:\/\//, f.id);
  }
});

test('mọi tệp phông được nhắc tới đều có trong repo và là tệp phông thật', () => {
  for (const f of fonts) {
    const files = f.faces.map((x) => x.file).concat(f.preview ? [f.preview] : []);
    assert.ok(f.faces.length > 0, f.id);
    for (const p of files) {
      assert.ok(p.startsWith(`phong/${f.id}/`), p);
      assert.ok(existsSync(join(root, p)), p);
      const head = readFileSync(join(root, p)).subarray(0, 4).toString('latin1');
      assert.ok(head === 'wOF2' || head === '\u0000\u0001\u0000\u0000', `${p}: ${JSON.stringify(head)}`);
    }
  }
});

test('không có phông nào quá nặng (trên 8 MB) nằm trong repo', () => {
  for (const f of fonts) for (const x of f.faces) assert.ok(statSync(join(root, x.file)).size < 8 * 1024 * 1024, x.file);
});

test('phông Nôm tải về ở trang gốc thì có ghi chú lý do', () => {
  for (const f of fonts.filter((x) => x.download)) {
    assert.match(f.download.url, /^https:\/\/github\.com\/nomfoundation\/font\/releases/);
    assert.ok(f.download.note.length > 20);
  }
});

test('câu mẫu có đủ chữ Nôm và chữ quốc ngữ, ở dạng NFC', () => {
  assert.ok(data.samples.length >= 2);
  for (const s of data.samples) {
    assert.ok(s.id && s.label && s.nom && s.qn, s.id);
    assert.equal(s.qn, s.qn.normalize('NFC'));
  }
  assert.ok([...data.samples[0].nom].some((c) => c.codePointAt(0) > 0xffff), 'câu Kiều có chữ Nôm ngoài BMP');
});

test('index.html và phong.css khớp với fonts.json (chạy node tools/build.mjs sau khi sửa)', () => {
  assert.equal(read('phong.css'), fontCss(data));
  assert.equal(read('index.html'), render(data).normalize('NFC'));
});

test('trang có đủ phần chính và mọi phông', () => {
  const html = read('index.html');
  assert.match(html, /<title>Phông chữ Việt xưa<\/title>/);
  assert.match(html, /<script src="app\.js\?v=[0-9a-f]{8}"><\/script>/);
  assert.match(html, /href="phong\.css\?v=/);
  for (const f of fonts) {
    assert.ok(html.includes(`id="${f.id}"`), f.id);
    assert.ok(html.includes(`href="${f.license.file}"`), f.license.file);
  }
  for (const f of fonts.filter((x) => !x.download)) for (const x of f.faces) assert.ok(html.includes(`href="${x.file}" download`), x.file);
  // Câu mẫu đầu tiên hiện sẵn khi tắt JavaScript.
  assert.ok(html.includes(data.samples[0].qn.split('\n')[0]));
  assert.ok(html.includes(data.samples[0].nom.split('\n')[0]));
  // Mọi tệp CSS/JS cục bộ đều có thật.
  for (const m of html.matchAll(/(?:src|href)="([a-z][^"?:]*\.(?:css|js))(?:\?[^"]*)?"/g)) assert.ok(existsSync(join(root, m[1])), m[1]);
});

test('bản rút gọn phông Nôm đủ nhỏ', () => {
  // Bản rút gọn tạo bằng tools/mau-nom.py; phải nhỏ để trang hiện chữ Nôm ngay.
  const f = fonts.find((x) => x.preview);
  const bytes = statSync(join(root, f.preview)).size;
  assert.ok(bytes > 2000 && bytes < 200 * 1024, String(bytes));
});

test('ghi dung lượng dễ đọc', () => {
  assert.equal(size(6962340), '6,6 MB');
  assert.equal(size(97376), '95 KB');
  assert.equal(size(300), '1 KB');
});

test('app.js chạy được với trang (khung gõ thử đổi chữ ở mọi phông)', async () => {
  // DOM tối giản, đủ cho app.js.
  const html = read('index.html');
  const make = (attrs = {}) => {
    const el = { hidden: true, value: '', textContent: '', style: {}, attrs: { ...attrs }, listeners: {}, classes: new Set(), children: {} };
    el.getAttribute = (k) => el.attrs[k];
    el.setAttribute = (k, v) => { el.attrs[k] = String(v); };
    el.addEventListener = (t, fn) => { (el.listeners[t] ||= []).push(fn); };
    el.fire = (t) => (el.listeners[t] || []).forEach((fn) => fn());
    el.classList = { add: (c) => el.classes.add(c), contains: (c) => el.classes.has(c) };
    el.querySelector = (q) => el.children[q] || null;
    return el;
  };
  const cards = fonts.map((f) => {
    const c = make({ 'data-script': f.script });
    c.children['.mau'] = make();
    c.children['h3'] = make(); c.children['h3'].textContent = f.name;
    if (f.preview) { c.children['.tai-du'] = make(); c.children['.trang-thai'] = make(); }
    return c;
  });
  const buttons = data.samples.map((s) => make({ 'data-mau': s.id }));
  const byId = { go: make(), chu: make(), co: make(), 'co-so': make() };
  byId.co.value = '36';
  const document = {
    getElementById: (id) => byId[id],
    querySelectorAll: (q) => (q === '.phong' ? cards : q === '[data-mau]' ? buttons : []),
  };
  const window = { MAU: JSON.parse(html.match(/window\.MAU=(.*?);<\/script>/)[1]) };
  new Function('window', 'document', read('app.js'))(window, document);
  assert.equal(byId.go.hidden, false);
  buttons[1].fire('click');
  const nom = cards[fonts.findIndex((f) => f.script === 'nom')];
  const qn = cards[fonts.findIndex((f) => f.script === 'qn')];
  assert.equal(nom.children['.mau'].textContent, data.samples[1].nom);
  assert.equal(qn.children['.mau'].textContent, data.samples[1].qn);
  assert.equal(buttons[1].attrs['aria-pressed'], 'true');
  byId.chu.value = 'Xin chào';
  byId.chu.fire('input');
  for (const c of cards) assert.equal(c.children['.mau'].textContent, 'Xin chào');
  assert.ok(nom.classes.has('du'), 'gõ chữ thì tải phông Nôm đầy đủ');
  byId.co.value = '60';
  byId.co.fire('input');
  assert.equal(qn.children['.mau'].style.fontSize, '60px');
});
