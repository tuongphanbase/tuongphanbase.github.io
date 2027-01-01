import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { docBang } from '../tools/lay-so-lieu.mjs';
const BH = createRequire(import.meta.url)('../lib.js');

const feed = (code, rows) => ({ feed: { country: code, updated: '2027-01-01T00:00:00Z', results: rows.map(([id, name, artist, genre]) => ({
  id, name, artistName: artist, releaseDate: '2026-05-01', kind: 'songs',
  genres: genre ? [{ genreId: { Pop: '14', 'Hip-Hop/Rap': '18', Country: '6' }[genre] || '999', name: genre }, { genreId: '34', name: 'Music' }] : [],
  artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/a/100x100bb.jpg',
  url: 'https://music.apple.com/us/album/x/1?i=' + id
})) } });

function charts() {
  const out = { countries: [], songs: {} };
  const rows = {
    us: [['1', 'Bài A', 'Ca sĩ A', 'Pop'], ['2', 'Bài B (feat. C)', 'Ca sĩ B & C', 'Hip-Hop/Rap'], ['3', 'Chỉ ở Mỹ', 'D', 'Country']],
    vn: [['2', 'Bài B (feat. C)', 'Ca sĩ B & C', 'Hip-Hop/Rap'], ['1', 'Bài A', 'Ca sĩ A', 'Pop'], ['4', 'Bai A', 'Ca si A', 'Pop']],
    jp: [['5', 'Bài B', 'Ca sĩ B', 'Hip-Hop/Rap']]
  };
  for (const [code, r] of Object.entries(rows)) {
    const { country, songs } = docBang(code, feed(code, r));
    out.countries.push(country); Object.assign(out.songs, songs);
  }
  return out;
}

test('docBang đọc bảng Apple, bỏ "Music" khỏi thể loại, giữ đúng thứ tự', () => {
  const { country, songs } = docBang('us', feed('us', [['9', 'X', 'Y', 'Pop'], ['8', 'Z', 'W', '']]));
  assert.deepEqual(country.songs, ['9', '8']);
  assert.equal(songs['9'].genre, 'Pop');
  assert.equal(docBang('es', { feed: { results: [{ id: '1', name: 'a', genres: [{ genreId: '34', name: 'Música' }, { genreId: '18', name: 'Hip-Hop/Rap' }] }] } }).songs['1'].genre, 'Hip-Hop/Rap');
  assert.equal(songs['8'].genre, '');
  assert.match(songs['9'].url, /^https:\/\/music\.apple\.com\//);
  const bad = docBang('us', { feed: { results: [{ id: '7', name: 'Q', artworkUrl100: 'javascript:x', url: 'http://evil' }] } });
  assert.equal(bad.songs['7'].art, '');
  assert.equal(bad.songs['7'].url, '');
  assert.deepEqual(docBang('us', null).country.songs, []);
});

test('norm và khoa bỏ dấu, bỏ feat, lấy ca sĩ chính', () => {
  assert.equal(BH.norm('Bài B (feat. C)'), 'bai b');
  assert.equal(BH.norm('Đường xa - Remastered 2011'), 'duong xa');
  assert.equal(BH.nghesiChinh('Ca sĩ B & C'), 'ca si b');
  assert.equal(BH.nghesiChinh('Rosé feat. Bruno Mars'), 'rose');
  assert.equal(BH.khoa('Bài B (feat. C)', 'Ca sĩ B & C'), BH.khoa('Bài B', 'Ca sĩ B'));
});

test('gop đếm số nước, gộp bản trùng trong một nước, xếp đúng', () => {
  const c = charts();
  const ds = BH.gop(c);
  assert.equal(ds[0].key, BH.khoa('Bài B', 'Ca sĩ B'));
  assert.equal(ds[0].so, 3);
  assert.deepEqual(ds[0].ids.sort(), ['2', '5']);
  const a = BH.timTrongBang(ds, { appleId: '1' });
  assert.equal(a.so, 2); // id 4 cùng bài ở vn không tính thêm
  assert.equal(a.best, 1);
  assert.deepEqual(a.nuoc.map((x) => x.code), ['us', 'vn']);
  assert.equal(BH.timTrongBang(ds, { name: 'bai a', artist: 'CA SI A' }), a);
  assert.equal(BH.timTrongBang(ds, { name: 'Không có' }), null);
  assert.equal(BH.locBang(ds, c, 'chi o my').length, 1);
  assert.deepEqual(BH.demTheo(c, 'genre').slice(0, 3), [{ ten: 'Hip-Hop/Rap', so: 3 }, { ten: 'Pop', so: 3 }, { ten: 'Country', so: 1 }]);
});

test('lịch sử giữ đúng số ngày, thay ngày trùng', () => {
  const ds = BH.gop(charts());
  let h = { days: [] };
  for (const d of ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-03']) h = BH.themNgay(h, d, ds, 3, 2);
  assert.deepEqual(h.days.map((d) => d.date), ['2027-01-02', '2027-01-03']);
  const ls = BH.lichSu(h, ds[0].key);
  assert.deepEqual(ls.map((d) => d.so), [3, 3]);
  assert.deepEqual(BH.lichSu(h, 'khong|co').map((d) => d.so), [0, 0]);
});

test('chonItunes chọn bài khớp, bỏ qua khi không khớp', () => {
  const r = [{ kind: 'song', trackName: 'Khác', artistName: 'Ca sĩ A' }, { kind: 'song', trackName: 'Bài A (Live)', artistName: 'Ca sĩ A' }, { kind: 'song', trackName: 'Bài A', artistName: 'Ca sĩ A, E' }];
  assert.equal(BH.chonItunes(r, 'Bài A', 'Ca sĩ A').artistName, 'Ca sĩ A, E');
  assert.equal(BH.chonItunes(r, 'Không có', 'Z'), null);
});

test('định dạng số, giờ, ngày', () => {
  assert.equal(BH.so(1234567), '1.234.567');
  assert.equal(BH.so(null), '');
  assert.equal(BH.thoiLuong(213), '3:33');
  assert.equal(BH.ngay('2026-05-01T07:00:00Z'), '1/5/2026');
  assert.equal(BH.ngay('0000-00-00'), '');
});
