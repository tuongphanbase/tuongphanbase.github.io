// Dữ liệu: mỗi câu ví dụ phải là nguyên văn trong tác phẩm và có chữ của mục.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { build, TAC, LOAI, readWork, hasForm } from '../tools/dung.mjs';

const require = createRequire(import.meta.url);
const L = require('../lib.js');
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const win = {};
vm.runInNewContext(read('data/tu-co.js'), { window: win });
const data = JSON.parse(JSON.stringify(win.TU_CO));

test('data/tu-co.js khớp với nguon/ (đã chạy node tools/dung.mjs)', () => {
  const { data: fresh, problems } = build();
  assert.deepEqual(problems, []);
  assert.deepEqual(JSON.parse(JSON.stringify(fresh)), data);
});

test('đủ trường, loại hợp lệ', () => {
  assert.ok(data.tu.length >= 120);
  const codes = new Set(LOAI.map((l) => l.ma));
  for (const e of data.tu) {
    assert.ok(e.cu.length && e.cu.every((c) => c.trim()), JSON.stringify(e));
    assert.ok(e.nay.length, e.cu[0]);
    assert.ok(e.nghia.length >= 2, e.cu[0]);
    assert.ok(codes.has(e.loai), e.cu[0]);
  }
  for (const l of LOAI) assert.ok(data.tu.some((e) => e.loai === l.ma), 'loại trống ' + l.ma);
});

test('không trùng chữ cũ', () => {
  const seen = new Map();
  for (const e of data.tu) for (const c of e.cu) {
    const k = L.key(c);
    assert.ok(!seen.has(k), `trùng "${c}" với "${seen.get(k)}"`);
    seen.set(k, c);
  }
});

test('câu ví dụ là nguyên văn trong tác phẩm và có chữ của mục', () => {
  const works = Object.fromEntries(TAC.map((id) => [id, readWork(id).lines.join('\n')]));
  let n = 0;
  for (const e of data.tu) for (const v of e.vd || []) {
    assert.ok(works[v.tac] !== undefined, v.tac);
    const pieces = v.cau.split(/ \/ | ?… ?/).map((s) => s.trim()).filter(Boolean);
    for (const p of pieces) assert.ok(works[v.tac].includes(p), `${e.cu[0]}: không thấy trong ${v.tac}: ${p}`);
    assert.ok(hasForm(v.cau, e.cu), `${e.cu[0]}: ${v.cau}`);
    assert.ok(v.cau.length < 320, e.cu[0]);
    n++;
  }
  assert.ok(n >= 120, 'ít câu ví dụ: ' + n);
});

test('tác phẩm nào cũng có tên, tác giả, nguồn và ghi giấy phép', () => {
  for (const id of TAC) {
    const { meta, lines } = readWork(id);
    assert.ok(meta.ten && meta.tg && meta.nguon.startsWith('https://vi.wikisource.org/'), id);
    assert.match(meta.ban, /CC BY-SA 4\.0/, id);
    assert.ok(lines.length > 20, id);
    assert.deepEqual(data.tac[id], { ten: meta.ten, tg: meta.tg, nam: meta.nam, nguon: meta.nguon });
  }
});
