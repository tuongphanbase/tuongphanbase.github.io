/* Hàm dùng chung cho trang và cho tools/lay-so-lieu.mjs. Không gọi mạng. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BH = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var NUOC = {
    us: 'Mỹ', gb: 'Anh', ca: 'Canada', au: 'Úc', nz: 'New Zealand', ie: 'Ireland',
    de: 'Đức', fr: 'Pháp', es: 'Tây Ban Nha', it: 'Ý', nl: 'Hà Lan', be: 'Bỉ', at: 'Áo', ch: 'Thụy Sĩ',
    se: 'Thụy Điển', no: 'Na Uy', dk: 'Đan Mạch', fi: 'Phần Lan', pl: 'Ba Lan', pt: 'Bồ Đào Nha',
    cz: 'Séc', hu: 'Hungary', ro: 'Romania', gr: 'Hy Lạp', ua: 'Ukraina', tr: 'Thổ Nhĩ Kỳ',
    br: 'Brazil', mx: 'Mexico', ar: 'Argentina', co: 'Colombia', cl: 'Chile', pe: 'Peru',
    jp: 'Nhật Bản', kr: 'Hàn Quốc', tw: 'Đài Loan', hk: 'Hồng Kông', sg: 'Singapore', my: 'Malaysia',
    ph: 'Philippines', th: 'Thái Lan', id: 'Indonesia', vn: 'Việt Nam', in: 'Ấn Độ',
    ae: 'UAE', sa: 'Ả Rập Xê Út', il: 'Israel', eg: 'Ai Cập', za: 'Nam Phi', ng: 'Nigeria', ke: 'Kenya'
  };

  // Tên thể loại theo mã của Apple, vì mỗi nước Apple ghi tên thể loại bằng tiếng nước đó.
  var THE_LOAI = {
    '2': 'Blues', '4': 'Thiếu nhi', '5': 'Cổ điển', '6': 'Country', '7': 'Nhạc điện tử', '10': 'Ca sĩ kiêm sáng tác',
    '11': 'Jazz', '12': 'Latin', '14': 'Pop', '15': 'R&B/Soul', '16': 'Nhạc phim', '17': 'Dance', '18': 'Hip-Hop/Rap',
    '19': 'Nhạc thế giới', '20': 'Alternative', '21': 'Rock', '22': 'Nhạc đạo', '24': 'Reggae', '27': 'J-Pop',
    '29': 'Anime', '51': 'K-Pop', '1153': 'Metal', '1122': 'Nhạc Brazil', '1123': 'Nhạc Ả Rập', '1262': 'Nhạc Ấn Độ'
  };

  // "Music" chung mà Apple ghi bằng tiếng từng nước (số liệu cũ trước khi lọc theo mã).
  var CHUNG = { music: 1, musica: 1, musique: 1, musik: 1, muziek: 1, musiikki: 1, hudba: 1, muzyka: 1, muzik: 1, musikk: 1, zene: 1 };

  // Bỏ dấu, chữ thường, bỏ phần "(feat. ...)", "[...]", "- Remastered"... để so tên bài giữa các nguồn.
  function norm(s) {
    return String(s || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
      .toLowerCase()
      .replace(/\((feat|ft|with|from|prod)[^)]*\)|\[[^\]]*\]/g, ' ')
      .replace(/\s+-\s+.*(remaster|version|edit|mix|live|from).*$/, ' ')
      .replace(/&/g, ' and ')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  // Nghệ sĩ đầu tiên trong "A, B & C", "A feat. B", "A x B".
  function nghesiChinh(s) {
    return norm(String(s || '').split(/,|&|\s+x\s+|\s+feat\.?\s+|\s+ft\.?\s+|\s+with\s+/i)[0]);
  }

  function khoa(ten, nghesi) { return norm(ten) + '|' + nghesiChinh(nghesi); }

  // charts: { countries: [{ code, songs: [id...] }], songs: { id: { name, artist, genre } } }
  // Trả về danh sách bài, xếp theo số nước có bài trong bảng, rồi theo điểm (hạng 1 được 100 điểm).
  function gop(charts) {
    var theoKhoa = {};
    var ds = [];
    (charts.countries || []).forEach(function (c) {
      var n = (c.songs || []).length;
      (c.songs || []).forEach(function (id, i) {
        var s = charts.songs[id];
        if (!s) return;
        var k = khoa(s.name, s.artist);
        var muc = theoKhoa[k];
        if (!muc) { muc = theoKhoa[k] = { id: id, ids: [id], key: k, nuoc: [], diem: 0, best: Infinity }; ds.push(muc); }
        else if (muc.ids.indexOf(id) < 0) muc.ids.push(id);
        if (muc.nuoc.some(function (x) { return x.code === c.code; })) return; // hai bản của cùng bài trong một nước
        muc.nuoc.push({ code: c.code, hang: i + 1 });
        muc.diem += Math.max(1, n + 1 - (i + 1));
        if (i + 1 < muc.best) muc.best = i + 1;
      });
    });
    ds.forEach(function (m) { m.nuoc.sort(function (a, b) { return a.hang - b.hang; }); m.so = m.nuoc.length; });
    ds.sort(function (a, b) { return b.so - a.so || b.diem - a.diem || a.best - b.best; });
    return ds;
  }

  function demTheo(charts, truong) {
    var dem = {};
    (charts.countries || []).forEach(function (c) {
      (c.songs || []).forEach(function (id) {
        var s = charts.songs[id];
        var v = s && s[truong];
        if (!v || truong === 'genre' && CHUNG[norm(v)]) return;
        dem[v] = (dem[v] || 0) + 1;
      });
    });
    return Object.keys(dem).map(function (k) { return { ten: k, so: dem[k] }; })
      .sort(function (a, b) { return b.so - a.so || (a.ten < b.ten ? -1 : 1); });
  }

  // Tìm một bài trong bảng đã gộp: theo mã Apple trước, rồi theo tên và nghệ sĩ.
  function timTrongBang(danhSach, q) {
    if (q.appleId != null) {
      var id = String(q.appleId);
      for (var i = 0; i < danhSach.length; i++) if (danhSach[i].ids.indexOf(id) >= 0) return danhSach[i];
    }
    if (!q.name) return null;
    var k = khoa(q.name, q.artist);
    for (var j = 0; j < danhSach.length; j++) if (danhSach[j].key === k) return danhSach[j];
    return null;
  }

  // Lọc nhanh trong bảng hôm nay theo chữ gõ (không dấu).
  function locBang(danhSach, charts, chu) {
    var q = norm(chu);
    if (!q) return [];
    return danhSach.filter(function (m) {
      var s = charts.songs[m.id];
      return (norm(s.name) + ' ' + norm(s.artist)).indexOf(q) >= 0;
    });
  }

  // history: { days: [{ date, n, top: [[key, so, best]] }] }. Thêm ngày mới, giữ giu ngày gần nhất.
  function themNgay(history, date, danhSach, soNuoc, giu) {
    var h = { days: (history && history.days || []).filter(function (d) { return d.date !== date; }) };
    h.days.push({
      date: date,
      n: soNuoc,
      top: danhSach.slice(0, 300).map(function (m) { return [m.key, m.so, m.best]; })
    });
    h.days.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (h.days.length > giu) h.days = h.days.slice(h.days.length - giu);
    return h;
  }

  function lichSu(history, key) {
    return (history && history.days || []).map(function (d) {
      var row = null;
      for (var i = 0; i < d.top.length; i++) if (d.top[i][0] === key) { row = d.top[i]; break; }
      return { date: d.date, n: d.n, so: row ? row[1] : 0, best: row ? row[2] : null };
    });
  }

  // Chọn kết quả iTunes khớp nhất với tên và nghệ sĩ.
  function chonItunes(ketQua, ten, nghesi) {
    var k = khoa(ten, nghesi), tn = norm(ten), best = null, diem = -1;
    (ketQua || []).forEach(function (r) {
      if (!r || r.kind && r.kind !== 'song') return;
      var d = 0;
      if (khoa(r.trackName, r.artistName) === k) d = 3;
      else if (norm(r.trackName) === tn && norm(r.artistName).indexOf(nghesiChinh(nghesi)) >= 0) d = 2;
      else if (norm(r.trackName) === tn) d = 1;
      if (d > diem) { diem = d; best = r; }
    });
    return diem >= 1 ? best : null;
  }

  function thoiLuong(giay) {
    giay = Math.round(Number(giay) || 0);
    if (!giay) return '';
    var m = Math.floor(giay / 60), s = giay % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function so(n) {
    if (n == null || n === '' || isNaN(n)) return '';
    return Math.round(Number(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function ngay(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m || m[1] === '0000') return '';
    return Number(m[3]) + '/' + Number(m[2]) + '/' + m[1];
  }

  return {
    NUOC: NUOC, THE_LOAI: THE_LOAI, norm: norm, nghesiChinh: nghesiChinh, khoa: khoa, gop: gop, demTheo: demTheo,
    timTrongBang: timTrongBang, locBang: locBang, themNgay: themNgay, lichSu: lichSu,
    chonItunes: chonItunes, thoiLuong: thoiLuong, so: so, ngay: ngay
  };
});
