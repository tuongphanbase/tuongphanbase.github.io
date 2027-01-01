// Lấy bảng "bài được nghe nhiều nhất" của Apple Music ở từng nước, ghi data/charts.json và thêm một ngày vào data/history.json.
// Chạy mỗi ngày bằng .github/workflows/bai-hat-the-gioi.yml. Mỗi nước một lần gọi, cách nhau một chút, không gọi lại khi lỗi.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const BH = createRequire(import.meta.url)('../lib.js');
const GIU_NGAY = 90;

export function docBang(code, feed) {
  const results = (feed && feed.feed && feed.feed.results) || [];
  const songs = {};
  const ids = [];
  for (const r of results) {
    if (!r || !r.id || !r.name) continue;
    const id = String(r.id);
    // Mã 34 là "Music" chung. Thể loại khác đổi sang tên trong lib.js, không có thì giữ tên Apple ghi.
    const g = (r.genres || []).find((x) => x && x.name && String(x.genreId) !== '34' && x.name !== 'Music');
    const genre = g ? BH.THE_LOAI[String(g.genreId)] || g.name : '';
    songs[id] = {
      name: r.name,
      artist: r.artistName || '',
      genre,
      release: r.releaseDate || '',
      art: /^https:\/\/[a-z0-9.-]+\.mzstatic\.com\//.test(r.artworkUrl100 || '') ? r.artworkUrl100 : '',
      url: /^https:\/\/music\.apple\.com\//.test(r.url || '') ? r.url : ''
    };
    if (!ids.includes(id)) ids.push(id);
  }
  return { country: { code, updated: (feed && feed.feed && feed.feed.updated) || '', songs: ids }, songs };
}

async function main() {
  const codes = Object.keys(BH.NUOC);
  const countries = [];
  const songs = {};
  const loi = [];
  for (const code of codes) {
    const url = `https://rss.applemarketingtools.com/api/v2/${code}/music/most-played/100/songs.json`;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'tuongphanbase.github.io bai-hat-the-gioi (daily, one request per country)' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const { country, songs: s } = docBang(code, await res.json());
      if (country.songs.length < 10) throw new Error('chỉ có ' + country.songs.length + ' bài');
      countries.push({ ...country, fetched: new Date().toISOString() });
      Object.assign(songs, s);
    } catch (e) {
      loi.push(code + ': ' + e.message);
    }
    await new Promise((r) => setTimeout(r, 2000)); // đi chậm: Apple trả 503 khi gọi dồn
  }
  // Nước nào hôm nay không lấy được thì giữ bảng cũ nếu bảng đó chưa quá 3 ngày, có ghi ngày lấy.
  const cp = join(root, 'data/charts.json');
  if (existsSync(cp)) {
    const cu = JSON.parse(readFileSync(cp, 'utf8'));
    for (const c of cu.countries || []) {
      if (countries.some((x) => x.code === c.code)) continue;
      const ngay = c.fetched || cu.updated;
      if (Date.now() - Date.parse(ngay) > 3 * 86400e3) continue;
      countries.push({ ...c, fetched: ngay, cu: true });
      for (const id of c.songs) if (!songs[id] && cu.songs[id]) songs[id] = cu.songs[id];
    }
  }
  console.log(`Lấy được ${countries.length}/${codes.length} nước, ${Object.keys(songs).length} bài.`);
  if (loi.length) console.log('Không lấy được: ' + loi.join('; '));
  if (countries.length < 10) { console.error('Quá ít nước, giữ số liệu cũ.'); process.exit(1); }

  const now = new Date();
  const date = new Date(now.getTime() + 7 * 3600e3).toISOString().slice(0, 10); // ngày theo giờ Việt Nam
  const charts = { updated: now.toISOString(), date, source: 'Apple Music: Most Played Songs', countries, songs };
  writeFileSync(join(root, 'data/charts.json'), JSON.stringify(charts) + '\n');

  const hp = join(root, 'data/history.json');
  const old = existsSync(hp) ? JSON.parse(readFileSync(hp, 'utf8')) : { days: [] };
  const history = BH.themNgay(old, date, BH.gop(charts), countries.length, GIU_NGAY);
  writeFileSync(hp, JSON.stringify(history) + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
