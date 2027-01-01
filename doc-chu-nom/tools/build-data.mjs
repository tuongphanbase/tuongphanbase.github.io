// Dựng data/tra-cuu.json từ data/du-lieu.json của repo han-viet.
// node tools/build-data.mjs <đường dẫn tới han-viet/data/du-lieu.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { getVietnameseReadings, VERSION } from 'unicode-vietnamese-readings';
const src = process.argv[2];
if (!src) { console.error('Cần đường dẫn tới han-viet/data/du-lieu.json'); process.exit(1); }
const d = JSON.parse(readFileSync(src, 'utf8'));
// Âm Hán Việt sửa tay cho chữ chỉ có âm Unihan (kVietnamese hay ghi âm Nôm, như 低 "đây" thay vì "đê").
const sua = JSON.parse(readFileSync(new URL('../data/sua-am.json', import.meta.url), 'utf8'));
const chu = {};
for (const [c, e] of Object.entries(d.chu)) {
  const o = { u: e.u };
  if (e.hv) o.hv = e.hv;
  else if (sua[c]) o.hv = [sua[c]];
  if (e.n) o.n = e.n;
  if (e.e) o.e = e.e;
  chu[c] = o;
}
// Thêm cách đọc kVietnamese của Unihan (gồm cả âm Nôm) cho mọi chữ chưa có, để chữ Nôm cũng có âm.
// Lấy từ gói npm unicode-vietnamese-readings (MIT, dữ liệu Unihan của Unicode).
const blocks = [[0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xf900, 0xfaff], [0x20000, 0x323af]];
let them = 0;
for (const [a, b] of blocks) for (let cp = a; cp <= b; cp++) {
  const c = String.fromCodePoint(cp);
  if (chu[c]) continue;
  const r = getVietnameseReadings(cp);
  if (r.length) { chu[c] = sua[c] ? { u: r, hv: [sua[c]] } : { u: r }; them++; }
}
// Chữ giản thể (máy hay đọc ra) trỏ về chữ phồn thể có trong từ điển.
const phon = {};
for (const [g, list] of Object.entries(d.gian || {})) {
  const t = list.find((x) => chu[x]); if (t && !chu[g]) phon[g] = t;
}
for (const [c, e] of Object.entries(d.chu)) if (e.g && !chu[e.g] && !phon[e.g]) phon[e.g] = c;
const nom = {};
for (const [c, list] of Object.entries(d.nom || {})) nom[c] = list.map(([id, noi, loai, chu4, doc]) => [id, noi, loai, chu4, doc]);
const tu = (d.tu || []).map(([han, doc, nghia]) => [han, doc, nghia]);
writeFileSync(new URL('../data/tra-cuu.json', import.meta.url), JSON.stringify({ ban: 1, chu, phon, nom, tu }));
console.log('Unihan', VERSION, 'thêm', them, 'chữ', Object.keys(chu).length, 'giản thể', Object.keys(phon).length, 'nôm', Object.keys(nom).length, 'từ', tu.length);
