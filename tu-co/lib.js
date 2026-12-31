/* Các hàm thuần cho Từ cũ: bỏ dấu, so chữ, tra từ, dò đoạn văn.
   Viết ES5 (không dùng let, const, hàm mũi tên) để chạy được trên trình duyệt của Kindle.
   Trang dùng window.TuCo; công cụ dựng và kiểm thử dùng require/import. */
(function (root) {
  'use strict';

  // Mỗi nguyên âm với sáu thanh: ngang, huyền, sắc, hỏi, ngã, nặng.
  var VOWELS = {
    a: 'aàáảãạ', 'ă': 'ăằắẳẵặ', 'â': 'âầấẩẫậ', e: 'eèéẻẽẹ', 'ê': 'êềếểễệ',
    i: 'iìíỉĩị', o: 'oòóỏõọ', 'ô': 'ôồốổỗộ', 'ơ': 'ơờớởỡợ',
    u: 'uùúủũụ', 'ư': 'ưừứửữự', y: 'yỳýỷỹỵ'
  };
  var PLAIN = { 'ă': 'a', 'â': 'a', 'ê': 'e', 'ô': 'o', 'ơ': 'o', 'ư': 'u' };
  var CHAR = {}; // chữ có dấu -> [chữ giữ mũ, thanh]
  var k, n;
  for (k in VOWELS) {
    if (VOWELS.hasOwnProperty(k)) {
      for (n = 0; n < 6; n++) CHAR[VOWELS[k].charAt(n)] = [k, n];
    }
  }
  // Vài chữ Latin khác hay gặp trong tên Tây.
  var EXTRA = { 'ç': 'c', 'ë': 'e', 'ï': 'i', 'ü': 'u', 'ö': 'o', 'ä': 'a', 'ñ': 'n', 'œ': 'oe', 'æ': 'ae', 'î': 'i', 'û': 'u', 'è': 'e' };

  function nfc(s) {
    s = String(s == null ? '' : s);
    return s.normalize ? s.normalize('NFC') : s;
  }

  function isLetter(c) {
    return c.toLowerCase() !== c.toUpperCase() || CHAR[c] !== undefined || c === 'đ';
  }

  // Chia thành các tiếng (chuỗi chữ cái); mọi thứ khác là chỗ ngắt.
  function syllables(s) {
    s = nfc(s).toLowerCase();
    var out = [], cur = '', i, c;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (isLetter(c)) cur += c;
      else if (cur) { out.push(cur); cur = ''; }
    }
    if (cur) out.push(cur);
    return out;
  }

  function foldSyl(syl) {
    var r = '', i, c, d;
    for (i = 0; i < syl.length; i++) {
      c = syl.charAt(i);
      d = CHAR[c];
      if (d) r += PLAIN[d[0]] || d[0];
      else if (c === 'đ') r += 'd';
      else if (EXTRA[c]) r += EXTRA[c];
      else r += c;
    }
    return r.replace(/y/g, 'i');
  }

  // Giữ mũ và thanh nhưng không phụ thuộc chỗ đặt dấu: "hoà" và "hòa" như nhau.
  function keySyl(syl) {
    var r = '', tone = 0, i, c, d;
    for (i = 0; i < syl.length; i++) {
      c = syl.charAt(i);
      d = CHAR[c];
      if (d) { r += d[0]; if (d[1]) tone = d[1]; } else r += c;
    }
    return r.replace(/y/g, 'i') + tone;
  }

  // Bỏ hết dấu, đ thành d, y thành i: "Nhơn-tình" và "nhon tinh" như nhau.
  function fold(s) {
    var a = syllables(s), i;
    for (i = 0; i < a.length; i++) a[i] = foldSyl(a[i]);
    return a.join(' ');
  }

  function key(s) {
    var a = syllables(s), i;
    for (i = 0; i < a.length; i++) a[i] = keySyl(a[i]);
    return a.join(' ');
  }

  function splitForms(s) {
    var a = String(s || '').split(/\s*[,;]\s*/), out = [], i;
    for (i = 0; i < a.length; i++) if (a[i]) out.push(a[i]);
    return out;
  }

  // Đọc nguon/tu.txt.
  function parseList(text) {
    var lines = String(text).split('\n'), out = [], loai = '', i, line, f, cu, chung, bo;
    for (i = 0; i < lines.length; i++) {
      line = nfc(lines[i]).replace(/^\s+|\s+$/g, '');
      if (line.indexOf('## ') === 0) { loai = line.slice(3).replace(/^\s+|\s+$/g, ''); continue; }
      if (!line || line.charAt(0) === '#') continue;
      f = line.split('|');
      while (f.length < 4) f.push('');
      cu = f[0].replace(/^\s+|\s+$/g, '');
      bo = cu.charAt(0) === '!';
      if (bo) cu = cu.slice(1);
      chung = cu.charAt(0) === '~';
      if (chung) cu = cu.slice(1);
      out.push({
        cu: splitForms(cu),
        nay: f[1].replace(/^\s+|\s+$/g, ''),
        nghia: f[2].replace(/^\s+|\s+$/g, ''),
        tim: splitHints(f[3]),
        loai: loai,
        chung: chung,
        bo: bo,
        dong: i + 1
      });
    }
    return out;
  }

  function splitHints(s) {
    var a = String(s || '').split(' ; '), out = [], i, t;
    for (i = 0; i < a.length; i++) {
      t = a[i].replace(/^\s+|\s+$/g, '');
      if (t) out.push(t);
    }
    return out;
  }

  // Dựng chỉ mục từ dữ liệu trang: data.tu là danh sách mục.
  function makeIndex(data) {
    var idx = { data: data, byKey: {}, maxLen: 1, items: [] }, i, j, e, ks, kk;
    for (i = 0; i < data.tu.length; i++) {
      e = data.tu[i];
      var item = { e: e, i: i, cuF: [], cuK: [], nayF: [], nayK: [], nghiaF: ' ' + fold(e.nghia) + ' ' };
      for (j = 0; j < e.cu.length; j++) {
        kk = key(e.cu[j]);
        item.cuK.push(kk);
        item.cuF.push(fold(e.cu[j]));
        if (!idx.byKey[kk]) idx.byKey[kk] = i;
        ks = kk.split(' ').length;
        if (ks > idx.maxLen) idx.maxLen = ks;
      }
      var nay = splitForms(e.nay);
      for (j = 0; j < nay.length; j++) { item.nayF.push(fold(nay[j])); item.nayK.push(key(nay[j])); }
      idx.items.push(item);
    }
    return idx;
  }

  function startsWord(hay, needle) {
    return hay === needle || hay.indexOf(needle + ' ') === 0 || (needle.length >= 2 && hay.indexOf(needle) === 0);
  }

  function inList(list, v) {
    for (var i = 0; i < list.length; i++) if (list[i] === v) return true;
    return false;
  }

  function anyStarts(list, v) {
    for (var i = 0; i < list.length; i++) if (startsWord(list[i], v)) return true;
    return false;
  }

  // Tra hai chiều: gõ chữ cũ hay chữ nay, có dấu hay không dấu.
  // Kết quả xếp: đúng cả dấu, đúng khi bỏ dấu, khớp phần đầu, rồi đến khớp trong nghĩa.
  function search(idx, q) {
    var qk = key(q), qf = fold(q), hits = [], i, it, s;
    if (!qf) return [];
    var exactTone = qk !== qf.replace(/(\S+)/g, '$10'); // người gõ có dấu
    for (i = 0; i < idx.items.length; i++) {
      it = idx.items[i];
      s = -1;
      if (exactTone && inList(it.cuK, qk)) s = 0;
      else if (exactTone && inList(it.nayK, qk)) s = 1;
      else if (inList(it.cuF, qf)) s = exactTone ? 2 : 0;
      else if (inList(it.nayF, qf)) s = exactTone ? 3 : 1;
      else if (anyStarts(it.cuF, qf)) s = 4;
      else if (anyStarts(it.nayF, qf)) s = 5;
      else if (qf.length >= 3 && it.nghiaF.indexOf(' ' + qf + ' ') >= 0) s = 6;
      if (s >= 0) hits.push([s, i]);
    }
    hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var out = [];
    for (i = 0; i < hits.length && i < 60; i++) out.push(idx.data.tu[hits[i][1]]);
    return out;
  }

  // Chia đoạn văn thành các mẩu; mẩu nào là từ có trong từ điển thì kèm số mục.
  // Thử các cụm dài trước (tối đa idx.maxLen tiếng), nối với nhau bằng dấu cách hay gạch nối.
  function segment(idx, text) {
    text = nfc(text);
    var toks = [], i = 0, c, start, out = [], j, n2, kk, e;
    // Tách thành tiếng và khoảng giữa.
    while (i < text.length) {
      start = i;
      c = text.charAt(i);
      if (isLetter(c)) {
        while (i < text.length && isLetter(text.charAt(i))) i++;
        toks.push({ w: true, t: text.slice(start, i) });
      } else {
        while (i < text.length && !isLetter(text.charAt(i))) i++;
        toks.push({ w: false, t: text.slice(start, i) });
      }
    }
    i = 0;
    var plain = '';
    while (i < toks.length) {
      if (!toks[i].w) { plain += toks[i].t; i++; continue; }
      var found = -1, endTok = i;
      for (n2 = idx.maxLen; n2 >= 1 && found < 0; n2--) {
        var parts = [], ok = true, t = i;
        for (j = 0; j < n2; j++) {
          if (t >= toks.length || !toks[t].w) { ok = false; break; }
          parts.push(toks[t].t);
          if (j < n2 - 1) {
            t++;
            if (t >= toks.length || !/^[ \-]$/.test(toks[t].t)) { ok = false; break; }
            t++;
          }
        }
        if (!ok) continue;
        kk = key(parts.join(' '));
        e = idx.byKey[kk];
        // Mục đánh dấu bo (chữ quá thường gặp, như "những") vẫn tra được nhưng không tô khi dò.
        if (e !== undefined && !idx.data.tu[e].bo) { found = e; endTok = t; }
      }
      if (found >= 0) {
        if (plain) { out.push({ t: plain }); plain = ''; }
        var s2 = '';
        for (j = i; j <= endTok; j++) s2 += toks[j].t;
        out.push({ t: s2, i: found, chung: !!idx.data.tu[found].chung });
        i = endTok + 1;
      } else {
        plain += toks[i].t;
        i++;
      }
    }
    if (plain) out.push({ t: plain });
    return out;
  }

  var api = {
    nfc: nfc, fold: fold, key: key, syllables: syllables, splitForms: splitForms,
    parseList: parseList, makeIndex: makeIndex, search: search, segment: segment
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TuCo = api;
})(this);
