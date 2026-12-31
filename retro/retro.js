/* Khung kiểu web những năm 2000: thanh tiêu đề, dòng chữ chạy, chân trang có bộ đếm, và tuyết rơi.
   Dùng cùng /retro/retro.css. Tùy chọn trên thẻ <script>:
     data-khung="0"   không thêm thanh tiêu đề và chân trang
     data-tuyet="0"   không có tuyết
     data-chao="..."  đổi dòng chữ chạy
   Người xem tắt hoặc bật tuyết bằng nút ở chân trang; lựa chọn được nhớ trong máy họ.
   Tuyết tự tắt khi máy đặt chế độ giảm chuyển động. */
(function () {
  'use strict';
  // Kindle và máy đọc sách e-ink giữ giao diện cũ: không thanh tiêu đề, không tuyết.
  if (/Kindle|Silk\/|PocketBook|Kobo|Tolino|E-?ink|Boox/i.test(navigator.userAgent || '')) return;
  var the = document.currentScript || {};
  var tuy = function (k, md) { var v = the.getAttribute ? the.getAttribute('data-' + k) : null; return v == null ? md : v; };
  var nho = {
    lay: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    dat: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* trình duyệt chặn lưu */ } }
  };
  var tao = function (ten, lop, chu) { var e = document.createElement(ten); if (lop) e.className = lop; if (chu != null) e.textContent = chu; return e; };
  var it = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener: function () {} };

  function khung() {
    var b = document.body;
    // Thanh tiêu đề như cửa sổ trình duyệt thời đó
    var thanh = tao('div', 'rt-thanh');
    thanh.setAttribute('aria-hidden', 'true');
    thanh.append(tao('span', 'rt-bieu'), tao('span', 'rt-ten', document.title || location.hostname));
    var chay = tao('div', 'rt-chay');
    chay.setAttribute('aria-hidden', 'true');
    chay.append(tao('span', null, tuy('chao', '✦ Chào mừng bạn ghé thăm trang nhà của tuongphanbase ✦ Chúc bạn một ngày vui ✦')));
    b.prepend(thanh, chay);

    // Chân trang: bộ đếm lượt mở trang trong máy này, nút tuyết, vài nhãn 88×31
    var chan = tao('div', 'rt-chan');
    var hang = tao('div', 'rt-hang');
    var khoa = 'rt-dem:' + location.pathname;
    var so = (parseInt(nho.lay(khoa), 10) || 0) + 1;
    nho.dat(khoa, String(so));
    var dem = tao('span', null, 'Bạn đã mở trang này ');
    var o = tao('span', 'rt-dem');
    o.setAttribute('aria-label', so + ' lần');
    String(so).padStart(6, '0').split('').forEach(function (c) { var d = tao('b', null, c); d.setAttribute('aria-hidden', 'true'); o.append(d); });
    dem.append(o, document.createTextNode(' lần'));
    hang.append(dem);

    var d = new Date(document.lastModified);
    if (!isNaN(d)) hang.append(tao('span', null, 'Cập nhật: ' + d.toLocaleDateString('vi-VN')));

    var nha = tao('a', 'rt-nhan', 'TRANG NHÀ');
    nha.href = 'https://tuongphanbase.github.io/';
    hang.append(nha, tao('span', 'rt-nhan vang', 'XEM ĐẸP NHẤT Ở 800×600'), tao('span', 'rt-nhan xanhla', 'KHÔNG CẦN FLASH'));
    if (tuy('tuyet', '1') !== '0') hang.append(nutTuyet());
    chan.append(hang);
    b.append(chan);
  }

  // ---------- Tuyết ----------
  var hinh = null, ve = null, bong = [], chayTuyet = false, khung_hinh = 0, nut = null;
  var batTuyet = function () { return tuy('tuyet', '1') !== '0' && nho.lay('rt-tuyet') !== '0' && !it.matches; };

  function nutTuyet() {
    nut = tao('button', 'rt-tuyet');
    nut.type = 'button';
    capNhatNut();
    nut.addEventListener('click', function () {
      nho.dat('rt-tuyet', nho.lay('rt-tuyet') === '0' ? '1' : '0');
      batTuyet() ? moTuyet() : dungTuyet();
      capNhatNut();
    });
    return nut;
  }
  function capNhatNut() {
    if (!nut) return;
    var dangBat = batTuyet();
    nut.textContent = dangBat ? '❄ Tắt tuyết' : '❄ Bật tuyết';
    nut.disabled = it.matches;
    nut.title = it.matches ? 'Máy đang đặt chế độ giảm chuyển động' : '';
  }

  function coHinh() {
    var r = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight;
    hinh.width = Math.round(w * r); hinh.height = Math.round(h * r);
    hinh.style.setProperty('width', w + 'px', 'important'); hinh.style.setProperty('height', h + 'px', 'important');
    ve.setTransform(r, 0, 0, r, 0, 0);
    var n = Math.round(Math.min(70, Math.max(18, w / 22)));
    while (bong.length < n) bong.push(moiBong(true));
    bong.length = n;
  }
  function moiBong(baDau) {
    return {
      x: Math.random() * innerWidth,
      y: baDau ? Math.random() * innerHeight : -8,
      r: 1.2 + Math.random() * 2.4,
      v: 0.35 + Math.random() * 0.9,
      p: Math.random() * 6.28,
      l: 0.4 + Math.random() * 0.8
    };
  }
  function buoc() {
    if (!chayTuyet) return;
    var w = innerWidth, h = innerHeight;
    ve.clearRect(0, 0, w, h);
    ve.fillStyle = 'rgba(255,255,255,.92)';
    ve.strokeStyle = 'rgba(96,128,184,.55)';
    ve.lineWidth = 0.8;
    for (var i = 0; i < bong.length; i++) {
      var f = bong[i];
      f.p += 0.012; f.y += f.v; f.x += Math.sin(f.p) * f.l * 0.5;
      if (f.y > h + 8 || f.x < -10 || f.x > w + 10) { bong[i] = f = moiBong(false); }
      ve.beginPath(); ve.arc(f.x, f.y, f.r, 0, 6.2832); ve.fill(); ve.stroke();
    }
    khung_hinh = requestAnimationFrame(buoc);
  }
  function moTuyet() {
    if (chayTuyet) return;
    if (!hinh) {
      hinh = tao('canvas', 'rt-tuyet-hinh');
      hinh.setAttribute('aria-hidden', 'true');
      ve = hinh.getContext && hinh.getContext('2d');
      if (!ve) { hinh = null; return; }
      document.body.append(hinh);
      addEventListener('resize', function () { if (hinh) coHinh(); });
    }
    hinh.hidden = false;
    coHinh();
    chayTuyet = true;
    khung_hinh = requestAnimationFrame(buoc);
  }
  function dungTuyet() {
    chayTuyet = false;
    cancelAnimationFrame(khung_hinh);
    if (hinh) { ve.clearRect(0, 0, hinh.width, hinh.height); hinh.hidden = true; }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (chayTuyet) { chayTuyet = false; cancelAnimationFrame(khung_hinh); } }
    else if (batTuyet() && hinh && !hinh.hidden) { chayTuyet = true; khung_hinh = requestAnimationFrame(buoc); }
  });
  var doiIt = function () { batTuyet() ? moTuyet() : dungTuyet(); capNhatNut(); };
  if (it.addEventListener) it.addEventListener('change', doiIt);

  function batDau() {
    if (tuy('khung', '1') !== '0') khung();
    if (batTuyet()) moTuyet();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDau);
  else batDau();
})();
