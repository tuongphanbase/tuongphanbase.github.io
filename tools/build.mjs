// Tạo index.html từ sites.json. Chạy: node tools/build.mjs
// Trang tĩnh hoàn toàn (đọc được cả khi tắt JavaScript); app.js chỉ thêm ô tìm kiếm.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { fold } = createRequire(import.meta.url)(join(root, 'fold.js'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Thêm ?v=<mã băm> để trình duyệt lấy tệp mới mỗi khi tệp đổi.
const ver = (f) => createHash('sha256').update(readFileSync(join(root, f))).digest('hex').slice(0, 8);

export function siteUrl(owner, repo) {
  return `https://${owner}.github.io/${repo}/`;
}

export function render(data) {
  const owner = data.owner;
  const total = data.groups.reduce((n, g) => n + g.sites.length, 0);
  const groups = data.groups.map((g) => {
    const items = g.sites.map((s) => {
      const url = siteUrl(owner, s.repo);
      const more = (s.links || []).map(([label, href]) => `<a href="${esc(url + href)}">${esc(label)}</a>`).join('');
      const search = fold([s.title, s.description, s.repo, g.title].join(' '));
      return `<li class="site" data-s="${esc(search)}"><a class="t" href="${esc(url)}">${esc(s.title)}</a>` +
        `<p>${esc(s.description)}</p>` + (more ? `<div class="more">${more}</div>` : '') + `</li>`;
    }).join('\n');
    return `<section class="group"><h2>${esc(g.title)}</h2>\n<ul>\n${items}\n</ul></section>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="vi" data-rt-toi>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>tuongphanbase</title>
<meta name="description" content="Tất cả trang web của tuongphanbase ở một chỗ.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mali:wght@400;600;700&display=swap">
<link rel="stylesheet" href="style.css?v=${ver('style.css')}">
<link rel="stylesheet" href="/retro/retro.css?v=1">
<script src="/retro/retro.js?v=1" defer></script>
</head>
<body>
<main>
<h1>tuongphanbase</h1>
<p class="sub">${total} trang web: trò chơi, văn học, bản đồ, lịch và bảng giá.</p>
<div id="search" style="display:none"><input id="q" type="search" placeholder="Tìm trang (gõ không dấu cũng được)" aria-label="Tìm trang" autocomplete="off"></div>
${groups}
<p id="empty" style="display:none">Không tìm thấy trang nào.</p>
<footer>Mã nguồn: <a href="https://github.com/${esc(owner)}">github.com/${esc(owner)}</a></footer>
</main>
<script src="fold.js?v=${ver('fold.js')}"></script>
<script src="app.js?v=${ver('app.js')}"></script>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
  writeFileSync(join(root, 'index.html'), render(data).normalize('NFC'));
  console.log('index.html: xong');
}
