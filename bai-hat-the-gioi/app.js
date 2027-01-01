(function () {
  'use strict';
  var BH = window.BH;
  var $ = function (id) { return document.getElementById(id); };
  var charts = null, history = { days: [] }, ds = [], soNuoc = 0, hienTop = 50;

  function el(ten, lop, chu) {
    var e = document.createElement(ten);
    if (lop) e.className = lop;
    if (chu != null) e.textContent = chu;
    return e;
  }
  function link(href, chu) {
    var a = el('a', null, chu);
    if (/^https:\/\//.test(href || '')) { a.href = href; a.rel = 'noopener'; a.target = '_blank'; }
    return a;
  }
  function anh(src, alt) {
    var i = el('img', 'bia');
    i.alt = alt || ''; i.loading = 'lazy'; i.width = 48; i.height = 48;
    if (/^https:\/\/[a-z0-9.-]+\.(mzstatic\.com|dzcdn\.net)\//.test(src || '')) i.src = src;
    return i;
  }
  function tenNuoc(code) { return BH.NUOC[code] || code.toUpperCase(); }
  function xoa(e) { while (e.firstChild) e.removeChild(e.firstChild); }

  // JSONP: Deezer và iTunes không cho trang khác đọc thẳng, nhưng trả lời được theo kiểu này.
  var dem = 0;
  function jsonp(url, giay) {
    return new Promise(function (ok, hong) {
      var ten = 'bhcb' + Date.now() + '_' + (dem++);
      var s = document.createElement('script');
      var xong = function () { delete window[ten]; s.remove(); clearTimeout(t); };
      var t = setTimeout(function () { xong(); hong(new Error('hết giờ')); }, (giay || 12) * 1000);
      window[ten] = function (d) { xong(); ok(d); };
      s.onerror = function () { xong(); hong(new Error('không tải được')); };
      s.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'callback=' + ten;
      document.head.appendChild(s);
    });
  }
  var deezer = function (duong) { return jsonp('https://api.deezer.com/' + duong + (duong.indexOf('?') < 0 ? '?' : '&') + 'output=jsonp'); };
  var itunes = function (chu) { return jsonp('https://itunes.apple.com/search?media=music&entity=song&limit=10&term=' + encodeURIComponent(chu)); };

  // ---------- Bảng hôm nay ----------
  function veTongQuan() {
    var tq = $('tong-quan'); xoa(tq);
    var tl = BH.demTheo(charts, 'genre'), ns = BH.demTheo(charts, 'artist');
    var khapNoi = ds.length ? ds[0] : null;
    [
      [String(soNuoc), 'nước có số liệu'],
      [BH.so(ds.length), 'bài khác nhau trong các bảng'],
      [khapNoi ? khapNoi.so + '/' + soNuoc : '', khapNoi ? 'nước có bài ' + charts.songs[khapNoi.id].name : ''],
      [tl[0] ? tl[0].ten : '', 'thể loại nhiều nhất'],
      [ns[0] ? ns[0].ten : '', 'nghệ sĩ nhiều lượt vào bảng nhất']
    ].forEach(function (x) {
      if (!x[0]) return;
      var d = el('div', 'o-so'); d.append(el('b', null, x[0]), el('span', null, x[1])); tq.append(d);
    });
    veVach($('the-loai'), tl.slice(0, 10));
    veVach($('nghe-si'), ns.slice(0, 10));
  }

  function veVach(ol, rows) {
    xoa(ol);
    var max = rows.length ? rows[0].so : 1;
    rows.forEach(function (r) {
      var li = el('li'); var thanh = el('span', 'thanh');
      thanh.append(el('span', 'day'));
      thanh.firstChild.style.width = Math.max(2, Math.round(100 * r.so / max)) + '%';
      li.append(el('span', 'nhan', r.ten), thanh, el('span', 'dem', r.so + ' lượt'));
      ol.append(li);
    });
  }

  function nutBai(m, s) {
    var b = el('button', 'ten-bai rt-giu'); b.type = 'button';
    b.append(el('b', null, s.name), el('span', null, s.artist));
    b.addEventListener('click', function () { moBaiTuBang(m); });
    return b;
  }

  function veTop() {
    var tb = $('top').tBodies[0]; xoa(tb);
    ds.slice(0, hienTop).forEach(function (m, i) {
      var s = charts.songs[m.id], tr = el('tr'), td = el('td', 'bai-o');
      td.append(anh(s.art, ''), nutBai(m, s));
      var c1 = el('td', 'so'); c1.append(el('b', null, String(m.so)), document.createTextNode(' / ' + soNuoc));
      tr.append(el('td', 'so', String(i + 1)), td, c1, el('td', null, '#' + m.best + ' ở ' + m.nuoc.filter(function (x) { return x.hang === m.best; }).map(function (x) { return tenNuoc(x.code); }).slice(0, 3).join(', ')));
      tb.append(tr);
    });
    $('top-them').hidden = ds.length <= hienTop;
  }

  function veSo1() {
    var ul = $('so-1'); xoa(ul);
    charts.countries.slice().sort(function (a, b) { return tenNuoc(a.code).localeCompare(tenNuoc(b.code), 'vi'); }).forEach(function (c) {
      var s = charts.songs[c.songs[0]]; if (!s) return;
      var li = el('li'); li.append(el('span', 'nuoc', tenNuoc(c.code)));
      var m = BH.timTrongBang(ds, { appleId: c.songs[0] });
      li.append(m ? nutBai(m, s) : el('span', null, s.name + ' · ' + s.artist));
      ul.append(li);
    });
  }

  function veNuoc(code) {
    var c = charts.countries.filter(function (x) { return x.code === code; })[0];
    var tb = $('bang-nuoc').tBodies[0]; xoa(tb);
    if (!c) return;
    c.songs.forEach(function (id, i) {
      var s = charts.songs[id]; if (!s) return;
      var m = BH.timTrongBang(ds, { appleId: id });
      var tr = el('tr'), td = el('td', 'bai-o'); td.append(anh(s.art, ''), m ? nutBai(m, s) : el('span', null, s.name));
      tr.append(el('td', 'so', String(i + 1)), td, el('td', 'so', m ? String(m.so) : '1'));
      tb.append(tr);
    });
  }

  // ---------- Tra một bài ----------
  function tim(chu) {
    var kq = $('tim-ket-qua'); xoa(kq); $('bai').hidden = true;
    chu = chu.trim(); if (!chu) return;
    kq.append(el('p', 'ghi', 'Đang tìm…'));
    var trongBang = charts ? BH.locBang(ds, charts, chu).slice(0, 5) : [];
    Promise.allSettled([deezer('search?limit=10&q=' + encodeURIComponent(chu)), itunes(chu)]).then(function (r) {
      xoa(kq);
      var dz = r[0].status === 'fulfilled' && r[0].value && r[0].value.data || [];
      var it = r[1].status === 'fulfilled' && r[1].value && r[1].value.results || [];
      var ul = el('ul', 'ket-qua'), da = {};
      var them = function (ten, nghesi, album, bia, chon) {
        var k = BH.khoa(ten, nghesi); if (da[k]) return; da[k] = 1;
        var li = el('li'), b = el('button', 'ten-bai rt-giu'); b.type = 'button';
        b.append(el('b', null, ten), el('span', null, nghesi + (album ? ' · ' + album : '')));
        b.addEventListener('click', chon);
        li.append(anh(bia, ''), b); ul.append(li);
      };
      trongBang.forEach(function (m) { var s = charts.songs[m.id]; them(s.name, s.artist, 'có ở ' + m.so + ' nước hôm nay', s.art, function () { moBaiTuBang(m); }); });
      dz.forEach(function (t) { if (t && t.type === 'track') them(t.title, t.artist && t.artist.name, t.album && t.album.title, t.album && t.album.cover_small, function () { moBai({ deezerId: t.id, name: t.title, artist: t.artist && t.artist.name }); }); });
      if (!dz.length) it.forEach(function (t) { them(t.trackName, t.artistName, t.collectionName, t.artworkUrl60, function () { moBai({ itunes: t, name: t.trackName, artist: t.artistName }); }); });
      if (r[0].status !== 'fulfilled') kq.append(el('p', 'loi', 'Không hỏi được Deezer lúc này, có thể mạng hoặc trình duyệt chặn.'));
      if (r[1].status !== 'fulfilled') kq.append(el('p', 'loi', 'Không hỏi được iTunes lúc này.'));
      if (!ul.firstChild) { kq.append(el('p', null, 'Không tìm thấy bài nào. Thử gõ khác đi, hoặc thêm tên ca sĩ.')); return; }
      kq.append(el('p', 'ghi', 'Chọn đúng bài bạn muốn xem:'), ul);
    });
  }

  function moBaiTuBang(m) {
    var s = charts.songs[m.id];
    moBai({ appleId: m.id, name: s.name, artist: s.artist, apple: s });
  }

  function theSo(cha, tieuDe, gt, ghi) {
    if (gt == null || gt === '') return;
    var d = el('div', 'o-so'); d.append(el('b', null, String(gt)), el('span', null, tieuDe));
    if (ghi) d.append(el('small', null, ghi));
    cha.append(d);
  }

  function moBai(q) {
    var p = $('bai'); xoa(p); p.hidden = false;
    var dau = el('div', 'bai-dau'), bia = anh(q.apple && q.apple.art, '');
    var tt = el('div'); tt.append(el('h3', null, q.name), el('p', 'sub', q.artist));
    dau.append(bia, tt); p.append(dau);
    var so = el('div', 'the'); p.append(so);
    var bang = el('div'); p.append(bang);
    var dl = el('p', 'ghi', 'Đang lấy số liệu…'); p.append(dl);
    var lienKet = el('p', 'lien-ket'); p.append(lienKet);
    p.scrollIntoView({ behavior: 'smooth', block: 'start' });

    var timDz = q.deezerId ? Promise.resolve(q.deezerId) :
      deezer('search?limit=5&q=' + encodeURIComponent('track:"' + q.name + '" artist:"' + BH.nghesiChinh(q.artist) + '"')).then(function (d) {
        var k = BH.khoa(q.name, q.artist);
        var t = (d && d.data || []).filter(function (x) { return BH.khoa(x.title, x.artist && x.artist.name) === k; })[0] || (d && d.data || [])[0];
        return t ? t.id : null;
      });
    var pDz = timDz.then(function (id) { return id ? deezer('track/' + id) : null; }).then(function (t) {
      if (!t || t.error) return null;
      return (t.artist && t.artist.id ? deezer('artist/' + t.artist.id) : Promise.resolve(null)).then(function (a) { t.artistInfo = a; return t; }, function () { return t; });
    });
    var pIt = q.itunes ? Promise.resolve(q.itunes) : itunes(q.name + ' ' + BH.nghesiChinh(q.artist)).then(function (d) { return BH.chonItunes(d && d.results, q.name, q.artist); });

    Promise.allSettled([pDz, pIt, lastfm(q.name, q.artist)]).then(function (r) {
      var t = r[0].status === 'fulfilled' ? r[0].value : null;
      var it = r[1].status === 'fulfilled' ? r[1].value : null;
      var lf = r[2].status === 'fulfilled' ? r[2].value : null;
      dl.remove();
      if (t && t.album && t.album.cover_medium && !bia.src) bia.src = anh(t.album.cover_medium).src || '';
      if (!bia.src && it && it.artworkUrl100) bia.src = anh(it.artworkUrl100).src || '';
      if (t && t.album) tt.append(el('p', 'ghi', 'Album: ' + t.album.title));

      var m = charts ? BH.timTrongBang(ds, { appleId: q.appleId || (it && it.trackId), name: q.name, artist: q.artist }) : null;
      theSo(so, 'nước có bài trong top 100 Apple Music hôm nay', m ? m.so + ' / ' + soNuoc : (charts ? '0 / ' + soNuoc : ''));
      if (m) theSo(so, 'hạng cao nhất hôm nay', '#' + m.best, tenNuoc(m.nuoc[0].code));
      if (lf) {
        theSo(so, 'lượt nghe trên Last.fm', BH.so(lf.playcount));
        theSo(so, 'người nghe trên Last.fm', BH.so(lf.listeners));
      }
      if (t) {
        theSo(so, 'điểm phổ biến trên Deezer', BH.so(t.rank), 'Deezer tự tính, càng cao càng được nghe nhiều');
        theSo(so, 'nước có bài này trên Deezer', t.available_countries ? t.available_countries.length : '');
        theSo(so, 'người theo dõi ca sĩ trên Deezer', t.artistInfo && BH.so(t.artistInfo.nb_fan));
        theSo(so, 'nhịp (BPM)', t.bpm ? Math.round(t.bpm) : '');
        theSo(so, 'thời lượng', BH.thoiLuong(t.duration));
        theSo(so, 'ngày phát hành', BH.ngay(t.release_date || (t.album && t.album.release_date)));
      }
      if (it) {
        if (!t) { theSo(so, 'thời lượng', BH.thoiLuong(it.trackTimeMillis / 1000)); theSo(so, 'ngày phát hành', BH.ngay(it.releaseDate)); }
        theSo(so, 'thể loại (iTunes)', it.primaryGenreName);
        if (it.trackPrice > 0) theSo(so, 'giá trên iTunes Mỹ', it.trackPrice + ' ' + (it.currency || ''));
      }
      if (!t && !it && !m) so.append(el('p', 'loi', 'Không lấy được số liệu của bài này từ Deezer hay iTunes lúc này.'));

      if (m) {
        var ls = BH.lichSu(history, m.key).filter(function (d) { return d.n; });
        if (ls.length > 1) { bang.append(el('h4', null, 'Số nước có bài, ' + ls.length + ' ngày gần đây')); bang.append(veDuong(ls)); }
        bang.append(el('h4', null, 'Hạng ở từng nước hôm nay'));
        var ul = el('ul', 'luoi nho');
        m.nuoc.forEach(function (x) { var li = el('li'); li.append(el('span', 'nuoc', tenNuoc(x.code)), el('b', null, '#' + x.hang)); ul.append(li); });
        bang.append(ul);
      }
      var nghe = (t && t.preview) || (it && it.previewUrl);
      if (/^https:\/\/[a-z0-9.-]+\.(dzcdn\.net|mzstatic\.com|itunes\.apple\.com)\//.test(nghe || '')) {
        var au = el('audio'); au.controls = true; au.preload = 'none'; au.src = nghe;
        p.insertBefore(au, lienKet); p.insertBefore(el('p', 'ghi', 'Nghe thử 30 giây.'), au);
      }
      if (t && t.link) lienKet.append(link(t.link, 'Mở trên Deezer'), document.createTextNode(' · '));
      var apple = (q.apple && q.apple.url) || (it && it.trackViewUrl);
      if (apple) lienKet.append(link(apple, 'Mở trên Apple Music'));
    });
  }

  function veDuong(ls) {
    var NS = 'http://www.w3.org/2000/svg', W = 320, H = 70, max = soNuoc || 1;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'duong');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', ls.map(function (d) { return BH.ngay(d.date) + ': ' + d.so + ' nước'; }).join('; '));
    var pts = ls.map(function (d, i) { return [(ls.length === 1 ? W / 2 : 4 + i * (W - 8) / (ls.length - 1)), H - 6 - (d.so / max) * (H - 14)]; });
    var pl = document.createElementNS(NS, 'polyline');
    pl.setAttribute('points', pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '));
    svg.append(pl);
    var cuoi = pts[pts.length - 1], c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', cuoi[0]); c.setAttribute('cy', cuoi[1]); c.setAttribute('r', 3); svg.append(c);
    var hop = el('figure', 'duong-hop'); hop.append(svg, el('figcaption', 'ghi', BH.ngay(ls[0].date) + ' → ' + BH.ngay(ls[ls.length - 1].date) + ': ' + ls[0].so + ' → ' + ls[ls.length - 1].so + ' nước'));
    return hop;
  }

  // ---------- Last.fm (tùy chọn, khóa của người xem) ----------
  var KHOA = 'bai-hat-the-gioi:lastfm';
  function layKhoa() { try { return localStorage.getItem(KHOA) || ''; } catch (e) { return ''; } }
  function lastfm(ten, nghesi) {
    var k = layKhoa(); if (!k) return Promise.resolve(null);
    var u = 'https://ws.audioscrobbler.com/2.0/?method=track.getInfo&autocorrect=1&format=json&api_key=' + encodeURIComponent(k) +
      '&artist=' + encodeURIComponent(String(nghesi || '').split(/,|&|\s+feat\.?\s|\s+x\s/i)[0].trim()) + '&track=' + encodeURIComponent(ten);
    return fetch(u).then(function (r) { return r.json(); }).then(function (d) { return d && d.track ? d.track : null; });
  }
  function veLfm() { $('lfm-tt').textContent = layKhoa() ? ' Đã có khóa, lượt nghe Last.fm sẽ hiện khi tra bài.' : ''; }

  // ---------- Khởi động ----------
  $('tim-form').addEventListener('submit', function (e) { e.preventDefault(); tim($('tim-chu').value); });
  $('top-them').addEventListener('click', function () { hienTop += 50; veTop(); });
  $('chon-nuoc').addEventListener('change', function () { veNuoc(this.value); });
  $('lfm-form').addEventListener('submit', function (e) {
    e.preventDefault(); var v = $('lfm-khoa').value.trim();
    try { if (v) localStorage.setItem(KHOA, v); } catch (x) { /* không lưu được */ }
    $('lfm-khoa').value = ''; veLfm();
  });
  $('lfm-xoa').addEventListener('click', function () { try { localStorage.removeItem(KHOA); } catch (x) { /* */ } veLfm(); });
  veLfm();

  Promise.all([
    fetch('data/charts.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch('data/history.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { days: [] }; }).catch(function () { return { days: [] }; })
  ]).then(function (x) {
    charts = x[0]; history = x[1]; soNuoc = charts.countries.length; ds = BH.gop(charts);
    var d = new Date(charts.updated);
    $('cap-nhat').textContent = 'Số liệu ngày ' + BH.ngay(charts.date) + ' (lấy lúc ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + '), từ bảng 100 bài được nghe nhiều nhất trên Apple Music ở ' + soNuoc + ' nước. Tự cập nhật mỗi sáng.';
    veTongQuan(); veTop(); veSo1();
    var sel = $('chon-nuoc');
    charts.countries.slice().sort(function (a, b) { return tenNuoc(a.code).localeCompare(tenNuoc(b.code), 'vi'); }).forEach(function (c) {
      var o = el('option', null, tenNuoc(c.code)); o.value = c.code; sel.append(o);
    });
    sel.value = charts.countries.some(function (c) { return c.code === 'vn'; }) ? 'vn' : charts.countries[0].code;
    veNuoc(sel.value);
  }).catch(function () {
    $('cap-nhat').textContent = 'Chưa có số liệu bảng các nước. Ô tra bài hát vẫn dùng được.';
  });
})();
