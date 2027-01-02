/* Khung kiểu web những năm 2000: dòng chữ chạy, chân trang có bộ đếm, và tuyết rơi.
   Dùng cùng /retro/retro.css. Tùy chọn trên thẻ <script>:
     data-khung="0"   không thêm dòng chữ chạy và chân trang
     data-tuyet="0"   không có tuyết
     data-chao="..."  đổi dòng chữ chạy
   Người xem tắt hoặc bật tuyết bằng nút ở chân trang; lựa chọn được nhớ trong máy họ.
   Tuyết tự tắt khi máy đặt chế độ giảm chuyển động.
   Góc trên bên phải có nút Sáng/Tối và nút chọn ngôn ngữ (Tiếng Việt / English), nhớ chung cho mọi trang.
     Chế độ tối: đặt data-theme="dark" lên <html> (trang nào có kiểu tối riêng thì dùng kiểu đó);
       trang chưa có kiểu tối thì đảo màu cả trang, giữ nguyên ảnh, video, canvas, bản đồ.
     Tiếng Anh: đọc /retro/dich/<tên trang>.json (tên trang là phần đầu của đường dẫn, trang chủ là trang-chu)
       rồi thay từng đoạn chữ khớp. Chữ gốc (thơ, sử, ca dao) không có trong tệp nên giữ nguyên.
       Phần tử nào không được dịch thì thêm translate="no". <html data-rt-dich="ten"> để dùng tệp khác.
     data-chi-ngu="1" trên thẻ <script>: chỉ thêm nút ngôn ngữ (trang Kindle). */
(function () {
  'use strict';
  // Kindle và máy đọc sách e-ink giữ giao diện cũ: không khung, không tuyết.
  var the = document.currentScript || {};
  var eInk = /Kindle|Silk\/|PocketBook|Kobo|Tolino|E-?ink|Boox/i.test(navigator.userAgent || '');
  var chiNgu = eInk || (the.getAttribute && the.getAttribute('data-chi-ngu') === '1');
  var tuy = function (k, md) { var v = the.getAttribute ? the.getAttribute('data-' + k) : null; return v == null ? md : v; };
  var nho = {
    lay: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    dat: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* trình duyệt chặn lưu */ } }
  };
  var tao = function (ten, lop, chu) { var e = document.createElement(ten); if (lop) e.className = lop; if (chu != null) e.textContent = chu; return e; };
  var it = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener: function () {} };

  function khung() {
    var b = document.body;
    // Dòng chữ chạy đầu trang
    var chay = tao('div', 'rt-chay');
    chay.setAttribute('aria-hidden', 'true');
    chay.append(tao('span', null, tuy('chao', '✦ Chào mừng bạn ghé thăm trang nhà của tuongphanbase ✦ Chúc bạn một ngày vui ✦')));
    var dau = tao('div', 'rt-dau');
    dau.append(chay);
    b.prepend(dau);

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
      try { ve = hinh.getContext && hinh.getContext('2d'); } catch (e) { ve = null; }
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

  // ---------- Góc trên bên phải: Sáng/Tối và ngôn ngữ ----------
  var goc_html = document.documentElement;
  var laChon = function (v, a, b) { return v === a || v === b; };
  var osToi = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  var NGU = nho.lay('rt-ngu') === 'en' ? 'en' : 'vi';
  var CHU = {
    vi: { sang: '☀ Sáng', toi: '☾ Tối', veToi: 'Chuyển sang chế độ tối', veSang: 'Chuyển sang chế độ sáng', ngu: 'Ngôn ngữ', nhom: 'Tùy chọn trang' },
    en: { sang: '☀ Light', toi: '☾ Dark', veToi: 'Switch to dark mode', veSang: 'Switch to light mode', ngu: 'Language', nhom: 'Page options' }
  };
  var TEN_NGU = { vi: 'Tiếng Việt', en: 'English' };

  function docMau(c) {
    var m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+%?))?/.exec(c || '');
    if (!m) return null;
    var a = m[4] == null ? 1 : (m[4].indexOf('%') > 0 ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
    return { s: (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255, a: a };
  }
  // Trang đang hiện nền tối hay sáng: lấy màu nền ở giữa màn hình, rồi nền body, html.
  function trangToi() {
    var e = null;
    try { e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); } catch (x) { e = null; }
    for (; e && e.nodeType === 1; e = e.parentElement) {
      if (e.closest && e.closest('.rt-bar, .rt-dau, .rt-chan')) continue;
      var m = docMau(getComputedStyle(e).backgroundColor);
      if (m && m.a > 0.5) return m.s < 0.42;
    }
    var b = document.body;
    if (b) { var mb = docMau(getComputedStyle(b).color); if (mb && mb.s > 0.62) return true; }
    var cs = getComputedStyle(goc_html).colorScheme || '';
    return /dark/.test(cs) && !/light/.test(cs);
  }
  function cheMuon() { var v = nho.lay('rt-che'); return laChon(v, 'toi', 'sang') ? v : (osToi.matches ? 'toi' : 'sang'); }
  function apChe() {
    var c = cheMuon(), chon = !!nho.lay('rt-che');
    goc_html.setAttribute('data-rt-che', c);
    if (!goc_html.hasAttribute('data-rt-giu-theme')) goc_html.setAttribute('data-theme', c === 'toi' ? 'dark' : 'light');
    doChe(chon);
  }
  function doChe(chon) {
    if (!document.body) return;
    var c = goc_html.getAttribute('data-rt-che'), toi = trangToi(), dao = false;
    if (goc_html.hasAttribute('data-rt-khong-dao')) dao = false;
    else if (c === 'toi') dao = !toi;
    else dao = toi && chon; // trang vốn tối chỉ đảo sang sáng khi người xem tự chọn Sáng
    if (dao) {
      // html trong suốt thì tô nền để phần đảo màu phủ kín màn hình
      var nh = docMau(getComputedStyle(goc_html).backgroundColor);
      if (!nh || nh.a < 0.5) {
        var nb = getComputedStyle(document.body).backgroundColor, mb = docMau(nb);
        goc_html.style.setProperty('--rt-nen-dao', mb && mb.a > 0.5 ? nb : (toi ? '#111' : '#fff'));
        goc_html.setAttribute('data-rt-dao-nen', '');
      } else goc_html.removeAttribute('data-rt-dao-nen');
      goc_html.setAttribute('data-rt-dao', toi ? 'sang' : 'toi');
    } else { goc_html.removeAttribute('data-rt-dao'); goc_html.removeAttribute('data-rt-dao-nen'); }
    capNhatBar();
  }
  // Đo lại sau khi trang chạy xong hiệu ứng đổi màu
  function doLai() { setTimeout(function () { doChe(!!nho.lay('rt-che')); }, 450); }

  var bar = null;
  function nutBar(lop) {
    var n = tao('button', 'rt-bar-nut ' + lop); n.type = 'button'; n.setAttribute('translate', 'no'); return n;
  }
  function taoBar(trongKhung) {
    bar = tao('div', 'rt-bar' + (trongKhung ? '' : ' rt-bar-noi') + (chiNgu ? ' rt-bar-kindle' : ''));
    bar.setAttribute('role', 'group');
    bar.setAttribute('translate', 'no');
    if (chiNgu) bar.setAttribute('style', 'position:absolute;top:4px;right:4px;z-index:99;font:14px/1.3 sans-serif');
    if (!chiNgu) {
      var nc = nutBar('rt-nut-che');
      nc.addEventListener('click', function () {
        nho.dat('rt-che', goc_html.getAttribute('data-rt-che') === 'toi' ? 'sang' : 'toi');
        apChe(); doLai();
      });
      bar.appendChild(nc);
    }
    var khoi = tao('div', 'rt-ngu');
    var nn = nutBar('rt-nut-ngu');
    nn.setAttribute('aria-haspopup', 'listbox');
    nn.setAttribute('aria-expanded', 'false');
    var ds = tao('ul', 'rt-ngu-ds');
    ds.setAttribute('role', 'listbox');
    ds.hidden = true;
    if (chiNgu) ds.setAttribute('style', 'position:absolute;right:0;margin:2px 0 0;padding:2px;list-style:none;background:#fff;color:#000;border:2px solid #000;min-width:110px');
    ['vi', 'en'].forEach(function (k) {
      var li = tao('li', null, TEN_NGU[k]);
      li.setAttribute('role', 'option'); li.setAttribute('tabindex', '-1'); li.setAttribute('lang', k);
      li.setAttribute('data-ngu', k);
      if (chiNgu) li.setAttribute('style', 'padding:6px 8px');
      li.addEventListener('click', function () { dongDs(); chonNgu(k); nn.focus(); });
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var o = e.key === 'ArrowDown' ? li.nextSibling : li.previousSibling; if (o) o.focus(); }
        else if (e.key === 'Escape') { dongDs(); nn.focus(); }
      });
      ds.appendChild(li);
    });
    function dongDs() { ds.hidden = true; nn.setAttribute('aria-expanded', 'false'); }
    nn.addEventListener('click', function () {
      var mo = ds.hidden; ds.hidden = !mo; nn.setAttribute('aria-expanded', mo ? 'true' : 'false');
      if (mo) { var c = ds.querySelector('[aria-selected="true"]'); if (c) c.focus(); }
    });
    nn.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' && ds.hidden) { e.preventDefault(); nn.click(); } });
    document.addEventListener('click', function (e) { if (!khoi.contains(e.target)) dongDs(); });
    khoi.appendChild(nn); khoi.appendChild(ds);
    bar.appendChild(khoi);
    capNhatBar();
    return bar;
  }
  function capNhatBar() {
    if (!bar) return;
    var t = CHU[NGU], nc = bar.querySelector('.rt-nut-che'), nn = bar.querySelector('.rt-nut-ngu');
    bar.setAttribute('aria-label', t.nhom);
    if (nc) {
      var toi = goc_html.getAttribute('data-rt-che') === 'toi';
      nc.textContent = toi ? t.toi : t.sang;
      nc.title = toi ? t.veSang : t.veToi;
      nc.setAttribute('aria-label', nc.title);
    }
    nn.textContent = '';
    nn.appendChild(document.createTextNode('🌐 '));
    nn.appendChild(tao('span', 'rt-ten-dai', TEN_NGU[NGU]));
    nn.appendChild(tao('span', 'rt-ten-ngan', NGU.toUpperCase()));
    nn.appendChild(document.createTextNode(' ▾'));
    nn.setAttribute('aria-label', t.ngu + ': ' + TEN_NGU[NGU]);
    var li = bar.querySelectorAll('.rt-ngu-ds li');
    for (var i = 0; i < li.length; i++) li[i].setAttribute('aria-selected', li[i].getAttribute('data-ngu') === NGU ? 'true' : 'false');
  }

  // ---------- Dịch sang tiếng Anh ----------
  // Chữ của khung retro; mỗi trang có tệp riêng ở /retro/dich/.
  var DICH_CHUNG = {
    t: {
      '✦ Chào mừng bạn ghé thăm trang nhà của tuongphanbase ✦ Chúc bạn một ngày vui ✦': '✦ Welcome to tuongphanbase’s homepage ✦ Have a great day ✦',
      'Bạn đã mở trang này': 'You have opened this page', 'lần': 'times',
      'TRANG NHÀ': 'HOME PAGE', 'XEM ĐẸP NHẤT Ở 800×600': 'BEST VIEWED AT 800×600', 'KHÔNG CẦN FLASH': 'NO FLASH NEEDED',
      '❄ Tắt tuyết': '❄ Stop snow', '❄ Bật tuyết': '❄ Let it snow', 'Máy đang đặt chế độ giảm chuyển động': 'Your device is set to reduce motion'
    },
    re: [['^Cập nhật: (.+)$', 'Updated: $1'], ['^(\\d+) lần$', '$1 times']]
  };
  var tuDien = null, mauDich = [], ghi = typeof Map === 'function' ? new Map() : null, quan = null, langGoc = goc_html.getAttribute('lang');
  var BO_QUA = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1, TEMPLATE: 1 };
  var THUOC_TINH = ['placeholder', 'title', 'aria-label', 'alt', 'aria-description', 'data-tooltip'];
  var chuan = function (s) { s = String(s).replace(/\s+/g, ' ').replace(/^ | $/g, ''); return s.normalize ? s.normalize('NFC') : s; };

  function tenTrang() {
    var r = goc_html.getAttribute('data-rt-dich');
    if (r) return r;
    var p = location.pathname.split('/')[1] || '';
    return !p || p.indexOf('.') >= 0 ? 'trang-chu' : decodeURIComponent(p);
  }
  function napTuDien(xong) {
    if (tuDien) { xong(); return; }
    var t = {}, re = [];
    function gop(d) {
      if (!d) return;
      var k; for (k in d.t) if (Object.prototype.hasOwnProperty.call(d.t, k)) t[chuan(k)] = d.t[k];
      (d.re || []).forEach(function (r) { try { re.push([new RegExp(r[0]), r[1]]); } catch (e) { /* mẫu hỏng */ } });
    }
    var x = new XMLHttpRequest(), da = false;
    function het() {
      if (da) return; da = true;
      try { if (x.status === 200) gop(JSON.parse(x.responseText)); } catch (e) { /* tệp hỏng */ }
      gop(DICH_CHUNG);
      tuDien = t; mauDich = re; xong();
    }
    try {
      x.open('GET', '/retro/dich/' + encodeURIComponent(tenTrang()) + '.json?v=1', true);
      x.onload = het; x.onerror = het; x.ontimeout = het; x.timeout = 8000;
      x.send();
    } catch (e) { het(); }
  }
  function dichChu(s) {
    var k = chuan(s);
    if (!k || !/[^\d\s.,:;!?%+\-–—/()[\]"'’“”…·•|×→←↑↓✦❄#*0-9]/.test(k)) return null;
    if (Object.prototype.hasOwnProperty.call(tuDien, k)) return tuDien[k];
    for (var i = 0; i < mauDich.length; i++) if (mauDich[i][0].test(k)) return k.replace(mauDich[i][0], mauDich[i][1]);
    return null;
  }
  function boQua(e) {
    for (; e && e.nodeType === 1; e = e.parentElement) {
      if (BO_QUA[e.tagName] || e.getAttribute('translate') === 'no' || e.isContentEditable) return true;
      if (e.classList && (e.classList.contains('notranslate') || e.classList.contains('rt-bar'))) return true;
    }
    return false;
  }
  function luu(n, kieu, ten, cu, moi) {
    var k = ghi.get(n) || {};
    var key = kieu + (ten || '');
    if (!k[key] || k[key].moi !== cu) k[key] = { cu: cu, moi: moi };
    else k[key].moi = moi;
    ghi.set(n, k);
  }
  function dichNut(n) {
    var v = n.nodeValue, d = dichChu(v);
    if (d == null) return;
    var moi = v.match(/^\s*/)[0] + d + v.match(/\s*$/)[0];
    if (moi === v) return;
    luu(n, 't', '', v, moi);
    n.nodeValue = moi;
  }
  function dichThuocTinh(e) {
    for (var i = 0; i < THUOC_TINH.length; i++) {
      var a = THUOC_TINH[i], v = e.getAttribute(a);
      if (v) { var d = dichChu(v); if (d != null && d !== v) { luu(e, 'a', a, v, d); e.setAttribute(a, d); } }
    }
    if (e.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(e.type) && e.value) {
      var dv = dichChu(e.value); if (dv != null) { luu(e, 'v', '', e.value, dv); e.value = dv; }
    }
  }
  function dichCay(goc) {
    if (!goc) return;
    if (goc.nodeType === 3) { if (!boQua(goc.parentElement)) dichNut(goc); return; }
    if (goc.nodeType !== 1 || boQua(goc)) return;
    dichThuocTinh(goc);
    var dsE = goc.getElementsByTagName('*');
    for (var i = 0; i < dsE.length; i++) if (!boQua(dsE[i])) dichThuocTinh(dsE[i]);
    var w = document.createTreeWalker(goc, 4, null, false), n, ds = [];
    while ((n = w.nextNode())) ds.push(n);
    for (var j = 0; j < ds.length; j++) if (!boQua(ds[j].parentElement)) dichNut(ds[j]);
  }
  function batDich() {
    goc_html.setAttribute('lang', 'en');
    goc_html.setAttribute('data-rt-ngu', 'en');
    var td = document.querySelector('title');
    if (td) { var d = dichChu(td.textContent); if (d != null) { luu(td, 'title', '', td.textContent, d); td.textContent = d; } }
    dichCay(document.body);
    if (!quan && window.MutationObserver) {
      quan = new MutationObserver(function (ds) {
        for (var i = 0; i < ds.length; i++) {
          var m = ds[i];
          if (m.type === 'childList') for (var j = 0; j < m.addedNodes.length; j++) dichCay(m.addedNodes[j]);
          else if (m.type === 'characterData') { if (!boQua(m.target.parentElement)) dichNut(m.target); }
          else if (m.type === 'attributes' && !boQua(m.target)) dichThuocTinh(m.target);
        }
      });
    }
    if (quan) quan.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: THUOC_TINH.concat(['value']) });
  }
  function tatDich() {
    if (quan) { quan.takeRecords(); quan.disconnect(); }
    if (langGoc == null) goc_html.removeAttribute('lang'); else goc_html.setAttribute('lang', langGoc);
    goc_html.removeAttribute('data-rt-ngu');
    ghi.forEach(function (k, n) {
      for (var key in k) {
        var r = k[key];
        if (key === 't') { if (n.nodeValue === r.moi) n.nodeValue = r.cu; }
        else if (key === 'title') { if (n.textContent === r.moi) n.textContent = r.cu; }
        else if (key === 'v') { if (n.value === r.moi) n.value = r.cu; }
        else { var a = key.slice(1); if (n.getAttribute(a) === r.moi) n.setAttribute(a, r.cu); }
      }
    });
    ghi.clear();
  }
  function chonNgu(k) {
    if (k === NGU) return;
    NGU = k; nho.dat('rt-ngu', k);
    capNhatBar();
    if (k === 'en') napTuDien(function () { if (NGU === 'en') batDich(); });
    else tatDich();
  }

  function gocPhai() {
    var dau = document.querySelector('.rt-dau');
    if (dau) { dau.appendChild(taoBar(true)); return; }
    document.body.appendChild(taoBar(false));
    if (chiNgu || !bar.getBoundingClientRect) return;
    datGoc();
    var hen = 0;
    addEventListener('resize', function () { clearTimeout(hen); hen = setTimeout(datGoc, 200); });
    addEventListener('load', function () { setTimeout(datGoc, 300); });
    setTimeout(datGoc, 1200);
  }
  // Thanh nút nổi (trang không có khung): chọn góc không đè lên nút, liên kết, ô nhập của trang.
  var GOC = [['top', 'right'], ['bottom', 'right'], ['bottom', 'left'], ['top', 'left']];
  function datGoc() {
    var ds = document.querySelectorAll('a[href], button, input, select, textarea, summary, [role=button], [tabindex]:not([tabindex="-1"]), .leaflet-control');
    var tot = null, it_nhat = 1e9;
    for (var g = 0; g < GOC.length; g++) {
      bar.style.top = bar.style.bottom = bar.style.left = bar.style.right = 'auto';
      bar.style[GOC[g][0]] = '6px'; bar.style[GOC[g][1]] = '6px';
      var r = bar.getBoundingClientRect(), dem = 0;
      for (var i = 0; i < ds.length && dem < it_nhat; i++) {
        var e = ds[i];
        if (bar.contains(e) || (e.closest && e.closest('.rt-chan'))) continue;
        var q = e.getBoundingClientRect();
        if (!q.width || !q.height) continue;
        if (q.left < r.right + 4 && q.right > r.left - 4 && q.top < r.bottom + 4 && q.bottom > r.top - 4) {
          var cs = getComputedStyle(e);
          if (cs.visibility !== 'hidden' && cs.display !== 'none') dem++;
        }
      }
      if (dem < it_nhat) { it_nhat = dem; tot = GOC[g]; }
      if (!dem) break;
    }
    bar.style.top = bar.style.bottom = bar.style.left = bar.style.right = 'auto';
    bar.style[tot[0]] = '6px'; bar.style[tot[1]] = '6px';
    bar.classList.toggle('rt-bar-duoi', tot[0] === 'bottom');
    bar.classList.toggle('rt-bar-trai', tot[1] === 'left');
  }

  // Chế độ sáng/tối có hiệu lực sớm nhất có thể để trang đỡ nháy.
  if (!chiNgu) {
    apChe();
    if (osToi.addEventListener) osToi.addEventListener('change', function () { if (!nho.lay('rt-che')) { apChe(); doLai(); } });
    addEventListener('load', function () { doChe(!!nho.lay('rt-che')); });
  }

  function batDau() {
    if (chiNgu) {
      if (!ghi) return;
      gocPhai();
    } else {
      if (tuy('khung', '1') !== '0') khung();
      if (batTuyet()) moTuyet();
      if (ghi) gocPhai();
      doChe(!!nho.lay('rt-che'));
    }
    if (NGU === 'en' && ghi) napTuDien(function () { if (NGU === 'en') batDich(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDau);
  else batDau();
})();
