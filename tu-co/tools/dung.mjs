// Dựng data/tu-co.js từ nguon/tu.txt và các tác phẩm trong nguon/van-ban/.
// Cách chạy: node tools/dung.mjs
// Câu ví dụ luôn là nguyên văn một dòng (hay một đoạn của dòng) trong tác phẩm; công cụ dừng nếu không tìm thấy.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../lib.js');

export const LOAI = [
  { ma: 'nam', ten: 'Giọng Nam Bộ cũ', giai: 'Cách đọc, cách viết theo lối miền Nam xưa, hay gặp trong sách in ở Sài Gòn và trong thơ Nguyễn Đình Chiểu. Một số chữ đọc khác là do kiêng tên huý.' },
  { ma: 'bac', ten: 'Giọng miền Bắc cũ', giai: 'Lối nói ở Hà Nội và miền Bắc đầu thế kỷ 20, như tr đọc thành gi (giời, giăng), l đọc thành nh (nhời, nhớn).' },
  { ma: 'ct', ten: 'Chính tả cũ', giai: 'Cách viết của bản in thời ấy, nay viết khác: dấu hỏi, dấu ngã, gi và d, và vài vần.' },
  { ma: 'tu', ten: 'Từ cũ, nghĩa cũ', giai: 'Từ nay ít dùng, hay nay vẫn dùng nhưng xưa có nghĩa khác.' },
  { ma: 'hv', ten: 'Chức việc, lề lối xưa', giai: 'Tên chức quan, nghề và việc thời phong kiến, thuộc địa.' },
  { ma: 'ten', ten: 'Tên phiên âm cũ', giai: 'Tên nước, tên đạo viết theo lối phiên âm cũ.' },
  { ma: 'phap', ten: 'Từ mượn tiếng Pháp', giai: 'Từ mượn tiếng Pháp, thời đầu thường viết có gạch nối giữa các tiếng.' },
];

// Thứ tự tìm: truyện văn xuôi trước, thơ sau.
export const TAC = ['lazaro-phien', 'song-chet-mac-bay', 'the-non-nuoc', 'kiep-phong-tran', 'gio-lanh-dau-mua', 'hai-dua-tre', 'duoi-bong-hoang-lan', 'luc-van-tien', 'chinh-phu-ngam', 'cung-oan-ngam-khuc'];

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

export function readWork(id) {
  const meta = { id };
  const lines = [];
  for (const line of read('nguon/van-ban/' + id + '.txt').split('\n')) {
    const m = line.match(/^# (\w+): (.*)$/);
    if (m) meta[m[1]] = m[2];
    else if (line.trim()) lines.push(line);
  }
  return { meta, lines };
}

const countSyl = (s) => L.syllables(s).length;

// Câu trong một đoạn văn xuôi chứa vị trí pos.
function sentenceAt(text, pos, len) {
  const ends = /[.!?…]["»”)]?(?=\s|$)/g;
  let start = 0;
  let end = text.length;
  let m;
  while ((m = ends.exec(text))) {
    const e = m.index + m[0].length;
    if (e <= pos) start = e;
    else if (m.index >= pos + len - 1) { end = e; break; }
  }
  let s = text.slice(start, end).trim();
  let off = text.indexOf(s, start);
  if (s.length <= 240) return s;
  // Câu quá dài: lấy các vế (cách nhau bằng dấu phẩy, chấm phẩy, hai chấm) quanh chỗ cần, đến khi đủ dài.
  const parts = [];
  const re = /[^,;:]+[,;:]?/g;
  while ((m = re.exec(s))) parts.push([off + m.index, m[0]]);
  let a = parts.findIndex(([o, t]) => o <= pos && pos < o + t.length);
  if (a < 0) a = 0;
  let b = a;
  const lenOf = () => parts.slice(a, b + 1).map((p) => p[1]).join('').trim().length;
  while (lenOf() < 80 && (a > 0 || b < parts.length - 1)) {
    if (b < parts.length - 1) b++;
    if (lenOf() < 80 && a > 0) a--;
  }
  let piece = parts.slice(a, b + 1).map((p) => p[1]).join('').trim().replace(/[,;:]$/, '');
  return (a > 0 ? '… ' : '') + piece + (b < parts.length - 1 ? ' …' : '');
}

export function findExample(works, hint) {
  for (const id of TAC) {
    const w = works[id];
    for (let i = 0; i < w.lines.length; i++) {
      const pos = w.lines[i].indexOf(hint);
      if (pos < 0) continue;
      const line = w.lines[i];
      if (w.meta.the === 'tho') {
        let cau = line;
        const n = countSyl(line);
        const next = w.lines[i + 1];
        const prev = w.lines[i - 1];
        if (n === 6 && next && countSyl(next) === 8) cau = line + ' / ' + next;
        else if (n === 8 && prev && countSyl(prev) === 6) cau = prev + ' / ' + line;
        return { cau, tac: id };
      }
      // Câu thơ ngắn nằm trong truyện văn xuôi: để nguyên dòng.
      if (line.length < 70 && !/[.!?]\s/.test(line)) return { cau: line, tac: id };
      let cau = sentenceAt(line, pos, hint.length);
      // Câu bắt đầu giữa chừng (chữ thường) thì đánh dấu là có lược bớt phía trước.
      if (cau[0] !== cau[0].toUpperCase()) cau = '… ' + cau;
      return { cau, tac: id };
    }
  }
  return null;
}

// Câu có chứa một trong các chữ cũ của mục không (so theo tiếng, có dấu).
export function hasForm(cau, forms) {
  const k = ' ' + L.key(cau) + ' ';
  return forms.some((f) => k.indexOf(' ' + L.key(f) + ' ') >= 0);
}

export function build() {
  const works = {};
  for (const id of TAC) works[id] = readWork(id);
  const list = L.parseList(read('nguon/tu.txt'));
  const problems = [];
  const tu = list.map((e) => {
    if (!LOAI.some((l) => l.ma === e.loai)) problems.push(`dòng ${e.dong}: loại lạ "${e.loai}"`);
    const vd = [];
    for (const h of e.tim) {
      const ex = findExample(works, h);
      if (!ex) { problems.push(`dòng ${e.dong}: không thấy "${h}"`); continue; }
      if (!hasForm(ex.cau, e.cu)) { problems.push(`dòng ${e.dong}: câu không có chữ "${e.cu.join(', ')}": ${ex.cau}`); continue; }
      if (!vd.some((v) => v.cau === ex.cau)) vd.push(ex);
    }
    const out = { cu: e.cu, nay: e.nay, nghia: e.nghia, loai: e.loai };
    if (e.chung) out.chung = 1;
    if (e.bo) out.bo = 1;
    if (vd.length) out.vd = vd;
    return out;
  });
  const tac = {};
  for (const id of TAC) {
    const m = works[id].meta;
    tac[id] = { ten: m.ten, tg: m.tg, nam: m.nam, nguon: m.nguon };
  }
  return { data: { loai: LOAI, tac, tu }, problems };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const { data, problems } = build();
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  const js = '/* Dựng bằng tools/dung.mjs từ nguon/. Đừng sửa tay. Câu ví dụ trích từ các tác phẩm ghi trong "tac", bản chữ từ Wikisource tiếng Việt, CC BY-SA 4.0. */\nwindow.TU_CO = ' + JSON.stringify(data) + ';\n';
  fs.writeFileSync(new URL('data/tu-co.js', root), js);
  const n = data.tu.filter((e) => e.vd).length;
  console.log(`${data.tu.length} mục, ${n} mục có câu ví dụ.`);
}
