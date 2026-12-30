/* Giao diện trang Từ cũ. ES5 để chạy được trên Kindle. */
(function (root) {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function start(env) {
    var doc = env.doc, win = env.win, data = env.data, L = env.lib;
    var $ = function (id) { return doc.getElementById(id); };
    var idx = L.makeIndex(data);
    var loaiBy = {}, i;
    for (i = 0; i < data.loai.length; i++) loaiBy[data.loai[i].ma] = data.loai[i];
    var single = {}; // chỉ mục riêng cho từng mục, để tô chữ trong câu ví dụ

    function boldIn(cau, e, n) {
      if (!single[n]) single[n] = L.makeIndex({ tu: [e] });
      var parts = L.segment(single[n], cau), out = '', j;
      for (j = 0; j < parts.length; j++) out += parts[j].i === undefined ? esc(parts[j].t) : '<b>' + esc(parts[j].t) + '</b>';
      return out;
    }

    function cite(id) {
      var t = data.tac[id] || {};
      return '<a href="' + esc(t.nguon || '#') + '">' + esc(t.ten || id) + '</a>, ' + esc(t.tg || '') + (t.nam ? ' (' + esc(t.nam) + ')' : '');
    }

    function card(n) {
      var e = data.tu[n], l = loaiBy[e.loai] || { ten: e.loai }, h = '', j;
      h += '<article class="muc" id="m' + n + '">';
      h += '<h2><a href="#m=' + n + '">' + esc(e.cu.join(', ')) + '</a> <span class="nay">nay: ' + esc(e.nay) + '</span></h2>';
      h += '<p class="loai"><a href="#loai=' + esc(e.loai) + '">' + esc(l.ten) + '</a></p>';
      h += '<p class="nghia-chu">' + esc(e.nghia) + '</p>';
      if (e.vd && e.vd.length) {
        for (j = 0; j < e.vd.length; j++) {
          h += '<blockquote><p>' + boldIn(e.vd[j].cau, e, n) + '</p><cite>' + cite(e.vd[j].tac) + '</cite></blockquote>';
        }
      } else {
        h += '<p class="u">Chưa có câu ví dụ trong các sách trang đang có.</p>';
      }
      h += '</article>';
      return h;
    }

    function home() {
      var h = '<h2 class="nhom">Xem theo loại</h2><ul class="loai-ds">', j, k, c;
      for (j = 0; j < data.loai.length; j++) {
        c = 0;
        for (k = 0; k < data.tu.length; k++) if (data.tu[k].loai === data.loai[j].ma) c++;
        h += '<li><a href="#loai=' + data.loai[j].ma + '">' + esc(data.loai[j].ten) + '</a> <span class="u">(' + c + ' từ)</span><br><span class="u">' + esc(data.loai[j].giai) + '</span></li>';
      }
      return h + '</ul>';
    }

    function showLoai(ma) {
      var l = loaiBy[ma];
      if (!l) return home();
      var h = '<h2 class="nhom">' + esc(l.ten) + '</h2><p class="u">' + esc(l.giai) + ' <a href="./#">Các loại khác</a></p>', k;
      for (k = 0; k < data.tu.length; k++) if (data.tu[k].loai === ma) h += card(k);
      return h;
    }

    function showQuery(q) {
      var hits = L.search(idx, q), h = '', k;
      if (!hits.length) return '<p>Chưa có từ nào khớp với “' + esc(q) + '”. Thử gõ ít chữ hơn, hoặc gõ chữ nay.</p>';
      for (k = 0; k < hits.length; k++) h += card(data.tu.indexOf(hits[k]));
      return h;
    }

    function parseHash() {
      var hsh = String(win.location.hash || '').replace(/^#/, ''), out = {}, parts = hsh.split('&'), j, kv;
      for (j = 0; j < parts.length; j++) {
        kv = parts[j].split('=');
        if (kv[0]) {
          try { out[kv[0]] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } catch (err) { out[kv[0]] = kv[1] || ''; }
        }
      }
      return out;
    }

    function render() {
      var p = parseHash(), box = $('ket-qua');
      if (p.q !== undefined && p.q !== '') {
        if (doc.activeElement !== $('q')) $('q').value = p.q;
        box.innerHTML = showQuery(p.q);
      } else if (p.loai) {
        box.innerHTML = showLoai(p.loai);
      } else if (p.m !== undefined && data.tu[+p.m]) {
        box.innerHTML = card(+p.m);
      } else {
        box.innerHTML = home();
      }
    }

    function setHash(h) {
      if (win.history && win.history.replaceState) win.history.replaceState(null, '', h || win.location.pathname);
      else win.location.hash = h;
    }

    var timer = null;
    $('q').addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        var v = $('q').value.replace(/^\s+|\s+$/g, '');
        setHash(v ? '#q=' + encodeURIComponent(v).replace(/%20/g, '+') : '');
        render();
      }, 150);
    });
    $('tim').addEventListener('submit', function (ev) { ev.preventDefault(); });
    win.addEventListener('hashchange', render);

    function scan() {
      var parts = L.segment(idx, $('doan').value), h = '', j, n = 0, cls;
      for (j = 0; j < parts.length; j++) {
        if (parts[j].i === undefined) { h += esc(parts[j].t).replace(/\n/g, '<br>'); continue; }
        n++;
        cls = parts[j].chung ? 'tu chung' : 'tu';
        h += '<a href="#m=' + parts[j].i + '" class="' + cls + '" data-i="' + parts[j].i + '">' + esc(parts[j].t) + '</a>';
      }
      $('doan-ket-qua').innerHTML = $('doan').value ? h + '<p class="u">' + (n ? 'Tô ' + n + ' chữ. Chạm vào chữ để xem nghĩa.' : 'Không thấy chữ nào có trong từ điển.') + '</p>' : '';
      $('nghia').innerHTML = '';
    }

    $('nut-do').addEventListener('click', scan);
    $('nut-mau').addEventListener('click', function () {
      var want = ['rày', 'giăng', 'đều'], out = [], j, k;
      for (j = 0; j < want.length; j++) {
        for (k = 0; k < data.tu.length; k++) {
          if (data.tu[k].cu[0] === want[j] && data.tu[k].vd) { out.push(data.tu[k].vd[0].cau); break; }
        }
      }
      $('doan').value = out.join('\n\n');
      scan();
    });
    $('doan-ket-qua').addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== this && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode;
      if (!t || t === this) return;
      ev.preventDefault();
      $('nghia').innerHTML = card(+t.getAttribute('data-i'));
      if ($('nghia').scrollIntoView) $('nghia').scrollIntoView();
    });

    var nVd = 0;
    for (i = 0; i < data.tu.length; i++) if (data.tu[i].vd) nVd++;
    $('trang-thai').textContent = data.tu.length + ' từ, ' + nVd + ' từ có câu trích từ sách xưa.';
    render();
    return { render: render, scan: scan, idx: idx };
  }

  if (typeof module === 'object' && module.exports) module.exports = { start: start, esc: esc };
  else if (root.TU_CO && root.TuCo) {
    start({ doc: root.document, win: root, data: root.TU_CO, lib: root.TuCo });
  }
})(this);
