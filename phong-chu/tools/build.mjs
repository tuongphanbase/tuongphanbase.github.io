// Tạo index.html và phong.css từ fonts.json. Chạy: node tools/build.mjs
// Trang đọc được cả khi tắt JavaScript; app.js chỉ thêm khung gõ thử và nút chọn câu mẫu.
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ver = (f) => createHash('sha256').update(readFileSync(join(root, f))).digest('hex').slice(0, 8);

// 6962340 -> "6,6 MB"; 97376 -> "95 KB"
export function size(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

export const family = (font) => `PC ${font.name}`;
export const previewFamily = (font) => `PC ${font.name} Mau`;

export function fontCss(data) {
  const rules = [];
  // Chữ Hán Nôm gõ vào phông La-tinh thì mượn phông Nôm (chỉ tải khi gặp chữ đó), khỏi hiện ô trống.
  const nom = data.groups.flatMap((g) => g.fonts).filter((f) => f.preview);
  const borrow = nom.map((f) => `"${previewFamily(f)}","${family(f)}"`).join(',');
  for (const g of data.groups) {
    for (const f of g.fonts) {
      for (const face of f.faces) {
        const fmt = face.file.endsWith('.woff2') ? 'woff2' : 'truetype';
        rules.push(`@font-face{font-family:"${family(f)}";src:url("${face.file}?v=${ver(face.file)}") format("${fmt}");font-weight:${face.weight};font-style:${face.style};font-display:swap}`);
      }
      if (f.preview) {
        rules.push(`@font-face{font-family:"${previewFamily(f)}";src:url("${f.preview}?v=${ver(f.preview)}") format("woff2");font-display:block}`);
      }
      // Phông có bản rút gọn thì lúc đầu chỉ dùng bản rút gọn; app.js thêm lớp "du" khi cần cả phông.
      const stack = f.preview ? `"${previewFamily(f)}",serif` : `"${family(f)}",${borrow ? borrow + ',' : ''}serif`;
      rules.push(`.f-${f.id} .mau{font-family:${stack}}`);
      if (f.preview) rules.push(`.f-${f.id}.du .mau{font-family:"${family(f)}","${previewFamily(f)}",serif}`);
    }
  }
  return rules.join('\n') + '\n';
}

const lines = (t) => t.split('\n').map(esc).join('<br>');

function card(f, sample) {
  const files = f.faces.map((x) => x.file);
  const total = files.reduce((n, p) => n + statSync(join(root, p)).size, 0);
  const styles = f.faces.length > 1
    ? `<label class="kieu">Kiểu <select>${f.faces.map((x, i) => `<option value="${i}" data-w="${esc(x.weight.split(' ')[0])}" data-s="${esc(x.style)}">${esc(x.label)}</option>`).join('')}</select></label>`
    : '';
  const variable = f.faces.some((x) => x.weight.includes(' '));
  const weight = variable
    ? `<label class="dam">Độ đậm <input type="range" min="${f.faces[0].weight.split(' ')[0]}" max="${f.faces[0].weight.split(' ')[1]}" step="100" value="400"></label>`
    : '';
  let dl;
  if (f.download) {
    dl = `<a class="nut" href="${esc(f.download.url)}" rel="noopener">${esc(f.download.label)}</a>` +
      `<p class="ghi">${esc(f.download.note)}</p>`;
  } else {
    dl = f.faces.map((x) => `<a class="nut" href="${esc(x.file)}" download>Tải ${esc(x.label.split(' (')[0].toLowerCase())} (${size(statSync(join(root, x.file)).size)})</a>`).join('');
  }
  const full = f.preview
    ? `<button type="button" class="tai-du" hidden>Tải phông đầy đủ để gõ thử (${size(total)})</button><span class="trang-thai" aria-live="polite"></span>`
    : '';
  return `<article class="phong f-${esc(f.id)}" id="${esc(f.id)}" data-script="${esc(f.script)}">
<h3>${esc(f.name)}</h3>
<p class="tac-gia">${esc(f.author)}</p>
<div class="mau" lang="${f.script === 'nom' ? 'vi-Hani' : 'vi'}">${lines(sample[f.script])}</div>
<div class="chinh">${styles}${weight}${full}</div>
<p>${esc(f.about)}</p>
<div class="tai">${dl}</div>
<p class="phep">Giấy phép: <a href="${esc(f.license.file)}">${esc(f.license.name)}</a> · Nguồn: <a href="${esc(f.source.url)}" rel="noopener">${esc(f.source.label)}</a></p>
</article>`;
}

export function render(data) {
  const first = data.samples[0];
  const count = data.groups.reduce((n, g) => n + g.fonts.length, 0);
  const groups = data.groups.map((g) => `<section class="nhom" id="${esc(g.id)}">
<h2>${esc(g.title)}</h2>
<p class="gioi-thieu">${esc(g.intro)}</p>
${g.fonts.map((f) => card(f, first)).join('\n')}
</section>`).join('\n');
  const buttons = data.samples.map((s, i) => `<button type="button" data-mau="${esc(s.id)}"${i === 0 ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${esc(s.label)}</button>`).join('');
  return `<!DOCTYPE html>
<html lang="vi" data-rt-giu-chu>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phông chữ Việt xưa</title>
<meta name="description" content="Gõ thử và tải phông chữ Nôm, Hán Nôm và chữ quốc ngữ kiểu in xưa, đều có giấy phép tự do.">
<link rel="stylesheet" href="phong.css?v=${ver('phong.css')}">
<link rel="stylesheet" href="style.css?v=${ver('style.css')}">
<link rel="stylesheet" href="/retro/retro.css?v=1">
<script src="/retro/retro.js?v=1" defer></script>
</head>
<body>
<main>
<p class="ve"><a href="../">← Tất cả trang</a></p>
<h1>Phông chữ Việt xưa</h1>
<p class="sub">${count} phông chữ Nôm và chữ quốc ngữ kiểu in xưa. Phông nào cũng có giấy phép cho dùng và chia sẻ tự do, ghi rõ ở từng phông.</p>
<div id="go" class="go" hidden>
<label for="chu">Gõ thử chữ của bạn</label>
<textarea id="chu" rows="2" placeholder="Gõ hoặc dán chữ vào đây, mọi phông sẽ hiện chữ này"></textarea>
<div class="mau-nut" role="group" aria-label="Câu mẫu">${buttons}</div>
<label class="co">Cỡ chữ <input id="co" type="range" min="16" max="96" value="36"> <output id="co-so">36</output></label>
</div>
${groups}
<footer>
<p>Mỗi phông giữ nguyên tên và tệp giấy phép của tác giả. Khi dùng lại, bạn chỉ cần giữ kèm tệp giấy phép đó.</p>
<p>Mã nguồn: <a href="https://github.com/tuongphanbase/tuongphanbase.github.io/tree/main/phong-chu">github.com/tuongphanbase/tuongphanbase.github.io</a></p>
</footer>
</main>
<script>window.MAU=${JSON.stringify(data.samples).replace(/</g, '\\u003c')};</script>
<script src="app.js?v=${ver('app.js')}"></script>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = JSON.parse(readFileSync(join(root, 'fonts.json'), 'utf8'));
  writeFileSync(join(root, 'phong.css'), fontCss(data));
  writeFileSync(join(root, 'index.html'), render(data).normalize('NFC'));
  console.log('index.html, phong.css: xong');
}
