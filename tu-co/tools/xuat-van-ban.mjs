// Chép chữ các tác phẩm làm nguồn câu ví dụ vào nguon/van-ban/, mỗi đoạn hay mỗi câu thơ một dòng.
// Cách chạy: node tools/xuat-van-ban.mjs --tu-truyen <thư mục repo tu-truyen-viet> --tho <thư mục có chinhphu.txt, cungoan.txt, lucvantien.txt>
// Chỉ cần chạy lại khi muốn đổi bản chữ. Trang không đọc các tệp này, chỉ công cụ dựng và kiểm thử đọc.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const out = new URL('../nguon/van-ban/', import.meta.url);

function clean(html) {
  return html
    .replace(/<button[^>]*>.*?<\/button>/g, '')
    .replace(/<sup>.*?<\/sup>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function write(id, head, lines) {
  const body = lines.map((l) => l.trim()).filter(Boolean).join('\n');
  fs.writeFileSync(new URL(id + '.txt', out), head.map((h) => '# ' + h).join('\n') + '\n' + body + '\n');
  console.log(id, lines.length, 'dòng');
}

const tt = opt('--tu-truyen');
if (tt) {
  const w = {};
  vm.runInNewContext(fs.readFileSync(path.join(tt, 'du-lieu.js'), 'utf8'), { window: w });
  for (const t of w.TU_TRUYEN) {
    const lines = [];
    for (const c of t.chuong) {
      for (const [kind, text] of c.khoi) {
        if (kind === 'sao') continue;
        if (kind === 'tho') { for (const d of text) if (!d[2]) lines.push(clean(d[1])); continue; }
        for (const part of String(text).split(/<br\s*\/?>/)) lines.push(clean(part));
      }
    }
    // Chú thích có sẵn trong sách (không phải của người biên tập Wikisource).
    for (const k of Object.keys(t.chu || {})) for (const part of String(t.chu[k]).split(/<br\s*\/?>/)) lines.push(clean(part));
    write(t.id, [
      'ten: ' + t.ten,
      'tg: ' + t.tg,
      'nam: ' + (t.nam || ''),
      'the: ' + 'van',
      'nguon: ' + t.nguon,
      'ban: Bản chữ của Tủ truyện Việt (tuongphanbase/tu-truyen-viet), chép từ Wikisource tiếng Việt, CC BY-SA 4.0. ' + t.ban,
    ], lines);
  }
}

const tho = opt('--tho');
if (tho) {
  const books = [
    ['chinh-phu-ngam', 'chinhphu.txt', 'Chinh phụ ngâm (bản diễn Nôm)', 'Đặng Trần Côn (chữ Hán); bản diễn Nôm thường ghi Đoàn Thị Điểm, có ý kiến là Phan Huy Ích', 'thế kỷ 18', 'https://vi.wikisource.org/wiki/Chinh_phụ_ngâm'],
    ['cung-oan-ngam-khuc', 'cungoan.txt', 'Cung oán ngâm khúc', 'Nguyễn Gia Thiều', 'thế kỷ 18', 'https://vi.wikisource.org/wiki/Cung_oán_ngâm_khúc'],
    ['luc-van-tien', 'lucvantien.txt', 'Lục Vân Tiên', 'Nguyễn Đình Chiểu', 'thế kỷ 19', 'https://vi.wikisource.org/wiki/Lục_Vân_Tiên'],
  ];
  for (const [id, file, ten, tg, nam, nguon] of books) {
    const lines = fs.readFileSync(path.join(tho, file), 'utf8').split('\n');
    write(id, ['ten: ' + ten, 'tg: ' + tg, 'nam: ' + nam, 'the: tho', 'nguon: ' + nguon,
      'ban: Bản Quốc ngữ chép từ Wikisource tiếng Việt (xem ngày 28/12/2026), CC BY-SA 4.0. Mỗi dòng một câu thơ.'], lines);
  }
}
