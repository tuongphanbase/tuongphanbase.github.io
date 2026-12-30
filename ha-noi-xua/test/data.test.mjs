import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const banDo = JSON.parse(read('data/ban-do.json'));
const ghiChu = JSON.parse(read('data/ghi-chu.json'));

const inHanoi = (lat, lon) => lat > 20.95 && lat < 21.1 && lon > 105.75 && lon < 105.95;

test('mỗi bản đồ có nguồn, giấy phép, khung, giới hạn và đủ điểm khống chế', () => {
  assert.deepEqual(banDo.maps.map((m) => m.id), ['1890', '1929']);
  for (const m of banDo.maps) {
    assert.match(m.nguon, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(m.giay_phep, /phạm vi công cộng/i);
    assert.ok(m.khung.length >= 3);
    assert.ok(m.gcps.length >= 4, m.id);
    const moc = m.gcps.filter((g) => g.loai === 'moc');
    assert.ok(moc.length >= 2, m.id);
    for (const g of m.gcps) {
      assert.ok(inHanoi(g.lat, g.lon), JSON.stringify(g));
      assert.ok(Number.isFinite(g.x) && Number.isFinite(g.y));
      assert.ok(g.sai_so_m >= 0 && g.sai_so_m < 60, `${m.id} ${g.ten || ''} ${g.sai_so_m}`);
    }
    const [[s, w], [n, e]] = m.bounds;
    assert.ok(inHanoi(s, w) && inHanoi(n, e) && s < n && w < e);
  }
});

test('ô bản đồ đủ các mức 12 đến 16 và nằm trong giới hạn', () => {
  let total = 0;
  for (const m of banDo.maps) {
    for (let z = 12; z <= 16; z++) {
      const dir = new URL(`../o/${m.id}/${z}/`, import.meta.url);
      assert.ok(existsSync(dir), `${m.id}/${z}`);
      const n = 2 ** z;
      for (const x of readdirSync(dir)) {
        for (const f of readdirSync(new URL(`${x}/`, dir))) {
          assert.match(f, /^\d+\.webp$/);
          total += statSync(new URL(`${x}/${f}`, dir)).size;
          const lon = (Number(x) + 0.5) / n * 360 - 180;
          const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (Number(f.slice(0, -5)) + 0.5) / n))) * 180 / Math.PI;
          const pad = 360 / n;
          const [[s, w], [no, e]] = m.bounds;
          assert.ok(lat > s - pad && lat < no + pad && lon > w - pad && lon < e + pad, `${m.id}/${z}/${x}/${f}`);
        }
      }
    }
  }
  assert.ok(total < 30e6, `ô bản đồ ${total} byte, giữ dưới 30 MB`);
});

test('ghi chú và phố đổi tên có nhãn, toạ độ ở Hà Nội và mã đường', () => {
  for (const n of ghiChu.ghi_chu) {
    assert.ok(n.ten && n.noi_dung && inHanoi(n.lat, n.lon), n.id);
    assert.ok(ghiChu.nhan[n.nhan], n.id);
    assert.ok(banDo.maps.some((m) => m.id === n.xem), n.id);
  }
  for (const r of ghiChu.doi_ten) {
    assert.ok(r.cu && r.nay && Number.isInteger(r.w) && inHanoi(r.lat, r.lon), r.cu);
    assert.ok(ghiChu.nhan[r.nhan], r.cu);
  }
});

test('trang chỉ gọi ra ngoài Leaflet (unpkg), nền OpenStreetMap và dữ liệu Tên đường', () => {
  const src = read('index.html') + read('app.js');
  const hosts = new Set([...src.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]));
  for (const h of hosts) assert.ok(['unpkg.com', 'tile.openstreetmap.org', 'www.openstreetmap.org', 'tuongphanbase.github.io', 'commons.wikimedia.org'].includes(h), h);
  for (const f of ['lib.js', 'app.js', 'style.css', 'data/ban-do.json', 'data/ghi-chu.json']) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
});

test('chữ ở dạng NFC', () => {
  for (const f of ['index.html', 'app.js', 'data/ghi-chu.json', 'data/ban-do.json', 'README.md']) {
    const t = read(f); assert.equal(t, t.normalize('NFC'), f);
  }
});
