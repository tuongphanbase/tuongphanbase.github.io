// Hàm thuần cho trang Hà Nội xưa và nay. Chạy được cả trong trình duyệt lẫn Node (để kiểm thử).
(function (root, factory) {
  const lib = factory();
  if (typeof module === 'object' && module.exports) module.exports = lib;
  else root.HNX = lib;
})(typeof self !== 'undefined' ? self : this, function () {
  const TEN_DUONG = 'https://tuongphanbase.github.io/ten-duong/';
  const R = 6371000;

  function meters(lat1, lon1, lat2, lon2) {
    const toRad = Math.PI / 180;
    const x = (lon2 - lon1) * toRad * Math.cos(((lat1 + lat2) / 2) * toRad);
    const y = (lat2 - lat1) * toRad;
    return Math.hypot(x, y) * R;
  }

  // Khoảng cách từ điểm p tới đoạn ab (theo mét, mặt phẳng cục bộ) và điểm gần nhất trên đoạn.
  function toSegment(lat, lon, a0, a1, b0, b1) {
    const kx = Math.cos(lat * Math.PI / 180) * 111320, ky = 110574;
    const ax = (a1 - lon) * kx, ay = (a0 - lat) * ky, bx = (b1 - lon) * kx, by = (b0 - lat) * ky;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    let t = L ? -(ax * dx + ay * dy) / L : 0;
    t = Math.max(0, Math.min(1, t));
    const px = ax + t * dx, py = ay + t * dy;
    return { d: Math.hypot(px, py), lat: lat + py / ky, lon: lon + px / kx };
  }

  // Tìm con đường gần nhất trong dữ liệu dựng sẵn của trang Tên đường ({n, c, w, g: [[lat, lon, lat, lon, ...], ...]}).
  function nearestStreet(streets, lat, lon, maxM) {
    let best = null;
    const box = (maxM || 80) / 100000 * 1.6;
    for (const s of streets) {
      for (const g of s.g) {
        for (let i = 0; i + 3 < g.length; i += 2) {
          const a0 = g[i], a1 = g[i + 1], b0 = g[i + 2], b1 = g[i + 3];
          if (Math.min(a0, b0) > lat + box || Math.max(a0, b0) < lat - box) continue;
          if (Math.min(a1, b1) > lon + box || Math.max(a1, b1) < lon - box) continue;
          const r = toSegment(lat, lon, a0, a1, b0, b1);
          if (!best || r.d < best.d) best = { street: s, d: r.d, lat: r.lat, lon: r.lon };
        }
      }
    }
    return best && best.d <= (maxM || 80) ? best : null;
  }

  function tenDuongUrl(w, lat, lon) {
    return `${TEN_DUONG}?w=${Number(w)}&ll=${Number(lat).toFixed(5)},${Number(lon).toFixed(5)}`;
  }

  // Vùng cắt cho lớp bản đồ cũ ở chế độ màn trượt: chỉ hiện phần bên trái vạch.
  // nw, se: toạ độ (theo lớp của Leaflet) của góc trên trái, dưới phải khung nhìn; ratio từ 0 đến 1.
  function clipRect(nw, se, ratio) {
    const r = Math.max(0, Math.min(1, ratio));
    const x = nw.x + (se.x - nw.x) * r;
    return `rect(${Math.round(nw.y)}px, ${Math.round(x)}px, ${Math.round(se.y)}px, ${Math.round(nw.x)}px)`;
  }

  // Trạng thái trên địa chỉ trang: #ban=1929&mo=70&kieu=truot&ll=21.03,105.85&z=16
  function parseState(hash, ids) {
    const q = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    const st = { ban: ids[ids.length - 1], mo: 70, kieu: 'mo', ll: null, z: null };
    if (ids.includes(q.get('ban'))) st.ban = q.get('ban');
    const mo = Number(q.get('mo'));
    if (q.has('mo') && Number.isFinite(mo)) st.mo = Math.max(0, Math.min(100, Math.round(mo)));
    if (q.get('kieu') === 'truot') st.kieu = 'truot';
    const ll = (q.get('ll') || '').split(',').map(Number);
    if (ll.length === 2 && ll.every(Number.isFinite) && Math.abs(ll[0]) <= 90 && Math.abs(ll[1]) <= 180) st.ll = ll;
    const z = Number(q.get('z'));
    if (q.has('z') && Number.isInteger(z) && z >= 3 && z <= 19) st.z = z;
    return st;
  }

  function stateHash(st) {
    const p = [`ban=${st.ban}`, `mo=${st.mo}`];
    if (st.kieu === 'truot') p.push('kieu=truot');
    if (st.ll) p.push(`ll=${st.ll[0].toFixed(5)},${st.ll[1].toFixed(5)}`);
    if (st.z) p.push(`z=${st.z}`);
    return '#' + p.join('&');
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function roundM(m) {
    return m < 10 ? `${Math.round(m)} m` : `${Math.round(m / 5) * 5} m`;
  }

  // Tóm tắt sai số của một bản đồ: trung vị và lớn nhất (mét).
  function errorSummary(gcps) {
    const r = gcps.map((g) => g.sai_so_m).filter(Number.isFinite).sort((a, b) => a - b);
    if (!r.length) return null;
    return { n: r.length, median: r[Math.floor((r.length - 1) / 2)], max: r[r.length - 1] };
  }

  return { meters, nearestStreet, tenDuongUrl, clipRect, parseState, stateHash, esc, roundM, errorSummary };
});
