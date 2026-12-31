/* Nối giao diện trang Mã băm. Mọi phép băm chạy trên máy; chỉ nút "Kiểm tra rò rỉ"
   mới gửi 5 ký tự đầu của mã SHA-1 tới api.pwnedpasswords.com.
   start() nhận các phần phụ thuộc để kiểm thử được bằng DOM giả. */
(function (root) {
  'use strict';

  var CHUNK = 4 * 1048576;          // đọc tệp từng khúc 4 MB
  var SHA_MAX = 512 * 1048576;      // SHA cần cả tệp trong bộ nhớ, nên giới hạn 512 MB

  function start(o) {
    var doc = o.doc, L = o.lib, M = o.md5, subtle = o.subtle, fetchFn = o.fetch;
    var $ = function (id) { return doc.getElementById(id); };
    var text = { md5: '', sha1: '', sha256: '' }, file = { md5: '', sha1: '', sha256: '' }, nfcHashes = null;
    var seq = 0, fileSeq = 0;

    function sha(name, bytes) {
      if (!subtle) return Promise.resolve('');
      return subtle.digest(name, bytes).then(L.toHex);
    }

    function hashAll(bytes) {
      return Promise.all([sha('SHA-1', bytes), sha('SHA-256', bytes)]).then(function (r) {
        return { md5: M.md5(bytes), sha1: r[0], sha256: r[1] };
      });
    }

    function show(prefix, h) {
      $('md5-' + prefix).textContent = h.md5 || '—';
      $('sha1-' + prefix).textContent = h.sha1 || (subtle ? '—' : 'Trình duyệt này không tính được');
      $('sha256-' + prefix).textContent = h.sha256 || (subtle ? '—' : 'Trình duyệt này không tính được');
    }

    function onText() {
      var s = $('chu').value, my = ++seq;
      $('lo').textContent = '';
      $('lo').className = 'kq';
      if (!s) {
        text = { md5: '', sha1: '', sha256: '' };
        nfcHashes = null;
        show('chu', text);
        $('nfc').hidden = true;
        $('gui').textContent = '';
        compare();
        return Promise.resolve();
      }
      var n = L.nfcVariant(s);
      return Promise.all([hashAll(L.utf8(s)), n ? hashAll(L.utf8(n)) : null]).then(function (r) {
        if (my !== seq) return;
        text = r[0];
        nfcHashes = r[1];
        show('chu', text);
        if (nfcHashes) {
          $('nfc').hidden = false;
          $('md5-nfc').textContent = nfcHashes.md5;
        } else $('nfc').hidden = true;
        $('gui').textContent = text.sha1 ? text.sha1.slice(0, 5).toUpperCase() : '';
        compare();
      });
    }

    function compare() {
      var info = L.detectHash($('ma').value), out = $('so');
      out.className = 'kq';
      if (info.kind === 'empty') { out.textContent = ''; return; }
      if (info.kind === 'salted') {
        out.textContent = 'Mã này có muối và định dạng riêng (bắt đầu bằng $ hoặc {...}), như bcrypt hay md5crypt. Trang chỉ so được mã MD5, SHA-1, SHA-256 trơn.';
        return;
      }
      if (info.kind === 'bad') { out.textContent = 'Mã chỉ gồm chữ số 0 đến 9 và chữ a đến f.'; return; }
      if (info.kind === 'badlen') {
        out.textContent = 'Mã dài ' + info.length + ' ký tự. MD5 dài 32, SHA-1 dài 40, SHA-256 dài 64.';
        return;
      }
      var parts = [], ok = false;
      var t = L.matches(info, text), f = L.matches(info, file), nf = L.matches(info, nfcHashes);
      if (t === true) { ok = true; parts.push('Khớp: chữ bạn gõ có mã ' + info.name + ' này.'); }
      else if (nf === true) { ok = true; parts.push('Khớp với chữ bạn gõ sau khi đổi sang dạng dựng sẵn (NFC).'); }
      if (f === true) { ok = true; parts.push('Khớp: tệp đã chọn có mã ' + info.name + ' này.'); }
      if (!ok) {
        if (t === null && f === null) parts.push('Đây là mã ' + info.name + '. Gõ mật khẩu ở ô trên hoặc chọn tệp để so.');
        else parts.push('Không khớp. ' + (t === false ? 'Chữ bạn gõ có mã ' + info.name + ' khác. ' : '') + (f === false ? 'Tệp đã chọn có mã ' + info.name + ' khác.' : ''));
      }
      out.textContent = parts.join(' ').trim();
      out.className = 'kq ' + (ok ? 'tot' : (t === null && f === null ? '' : 'xau'));
    }

    function onFile() {
      var input = $('tep'), f = input.files && input.files[0], my = ++fileSeq;
      file = { md5: '', sha1: '', sha256: '' };
      if (!f) { $('kq-tep').hidden = true; compare(); return Promise.resolve(); }
      $('kq-tep').hidden = false;
      $('tep-tt').textContent = 'Đang đọc ' + f.name + ' (' + L.formatSize(f.size) + ')…';
      show('tep', file);
      var h = new M.Md5(), pos = 0;
      function step() {
        if (my !== fileSeq) return null;
        if (pos >= f.size) return finish();
        var end = Math.min(pos + CHUNK, f.size);
        return f.slice(pos, end).arrayBuffer().then(function (buf) {
          h.update(new Uint8Array(buf));
          pos = end;
          $('tep-tt').textContent = 'Đang đọc ' + f.name + ': ' + Math.round(pos * 100 / f.size) + '%';
          return step();
        });
      }
      function finish() {
        var md5 = h.hex();
        if (f.size > SHA_MAX || !subtle) return { md5: md5, sha1: '', sha256: '', big: f.size > SHA_MAX };
        return f.arrayBuffer().then(function (buf) {
          return Promise.all([sha('SHA-1', buf), sha('SHA-256', buf)]).then(function (r) {
            return { md5: md5, sha1: r[0], sha256: r[1] };
          });
        });
      }
      return step().then(function (r) {
        if (!r || my !== fileSeq) return;
        file = r;
        show('tep', file);
        if (r.big) { $('sha1-tep').textContent = 'Tệp lớn hơn 512 MB, chỉ tính MD5'; $('sha256-tep').textContent = 'Tệp lớn hơn 512 MB, chỉ tính MD5'; }
        $('tep-tt').textContent = f.name + ', ' + L.formatSize(f.size);
        compare();
      }, function () {
        if (my === fileSeq) $('tep-tt').textContent = 'Không đọc được tệp này.';
      });
    }

    function onLeak() {
      var out = $('lo');
      out.className = 'kq';
      if (!$('chu').value) { out.textContent = 'Gõ mật khẩu ở ô trên trước đã.'; return Promise.resolve(); }
      if (!text.sha1) { out.textContent = 'Trình duyệt này không tính được SHA-1 nên không kiểm tra được.'; return Promise.resolve(); }
      var sha1 = text.sha1, sp = L.hibpSplit(sha1);
      out.textContent = 'Đang hỏi kho, chỉ gửi ' + sp.prefix + '…';
      $('nut-lo').disabled = true;
      return fetchFn(L.rangeUrl(sp.prefix), { referrerPolicy: 'no-referrer', cache: 'no-store', credentials: 'omit' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then(function (body) {
          if (sha1 !== text.sha1) { out.textContent = ''; return; }
          var n = L.leakCount(body, sha1);
          if (n > 0) {
            out.textContent = 'Mật khẩu này đã lộ ' + L.formatCount(n) + ' lần trong các vụ rò rỉ dữ liệu. Đừng dùng nó nữa, và đổi ở mọi nơi đang dùng.';
            out.className = 'kq xau';
          } else {
            out.textContent = 'Không thấy trong kho mật khẩu đã lộ. Như vậy chưa có nghĩa là mạnh: mật khẩu vẫn nên dài và không dùng lại ở nơi khác.';
            out.className = 'kq tot';
          }
        })
        .catch(function () {
          out.textContent = 'Không hỏi được kho lúc này (mất mạng hoặc kho đang bận). Thử lại sau.';
        })
        .then(function () { $('nut-lo').disabled = false; });
    }

    function onCopy(e) {
      var t = e.target, id = t && t.getAttribute && t.getAttribute('data-chep');
      if (!id) return;
      var v = $(id).textContent;
      if (!/^[0-9a-f]+$/.test(v) || !o.clipboard) return;
      o.clipboard.writeText(v).then(function () {
        t.textContent = 'Đã chép';
        setTimeout(function () { t.textContent = 'Chép'; }, 1500);
      }, function () {});
    }

    $('chu').addEventListener('input', onText);
    $('hien').addEventListener('change', function () { $('chu').type = $('hien').checked ? 'text' : 'password'; });
    $('tep').addEventListener('change', onFile);
    $('ma').addEventListener('input', compare);
    $('nut-lo').addEventListener('click', onLeak);
    doc.addEventListener('click', onCopy);
    $('js').hidden = false;
    $('khong-js').hidden = true;
    show('chu', text);

    return { onText: onText, onFile: onFile, onLeak: onLeak, compare: compare };
  }

  if (typeof module === 'object' && module.exports) module.exports = { start: start };
  else {
    root.MaBamApp = { start: start };
    if (root.document) {
      start({
        doc: root.document, lib: root.MaBam, md5: root.Md5,
        subtle: root.crypto && root.crypto.subtle,
        fetch: root.fetch && root.fetch.bind(root),
        clipboard: root.navigator && root.navigator.clipboard
      });
    }
  }
})(this);
