/* Các hàm thuần cho trang Mã băm: đổi chữ ra byte, nhận dạng mã dán vào,
   so khớp, và đọc kết quả từ kho mật khẩu lộ Have I Been Pwned.
   Dùng window.MaBam trên trang; dùng require trong kiểm thử. */
(function (root) {
  'use strict';

  function utf8(s) { return new TextEncoder().encode(String(s)); }

  function toHex(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), out = '';
    for (var i = 0; i < b.length; i++) out += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return out;
  }

  // Dạng dựng sẵn (NFC) của chữ, nếu khác với chữ đã gõ; không khác thì null.
  function nfcVariant(s) {
    s = String(s);
    var n = s.normalize ? s.normalize('NFC') : s;
    return n === s ? null : n;
  }

  var KINDS = { 32: 'md5', 40: 'sha1', 64: 'sha256' };
  var NAMES = { md5: 'MD5', sha1: 'SHA-1', sha256: 'SHA-256' };

  // Nhận dạng mã người dùng dán vào: bỏ khoảng trắng, dấu nháy, chữ hoa thành chữ thường.
  function detectHash(raw) {
    var s = String(raw == null ? '' : raw).trim().replace(/^["'`]+|["'`]+$/g, '');
    if (!s) return { kind: 'empty' };
    if (/^\$[0-9a-z]+\$/i.test(s) || /^\{[A-Z0-9-]+\}/.test(s)) return { kind: 'salted', value: s };
    var hex = s.replace(/\s+/g, '').toLowerCase();
    if (!/^[0-9a-f]+$/.test(hex)) return { kind: 'bad', value: s };
    var kind = KINDS[hex.length];
    if (!kind) return { kind: 'badlen', value: hex, length: hex.length };
    return { kind: kind, value: hex, name: NAMES[kind] };
  }

  // hashes: { md5, sha1, sha256 } (chữ thường). Trả true/false, hoặc null nếu chưa có mã để so.
  function matches(info, hashes) {
    if (!info || !NAMES[info.kind] || !hashes || !hashes[info.kind]) return null;
    return hashes[info.kind] === info.value;
  }

  // Have I Been Pwned chỉ nhận 5 ký tự đầu của mã SHA-1 (viết hoa), phần còn lại so trên máy.
  function hibpSplit(sha1hex) {
    var h = String(sha1hex).toUpperCase();
    if (!/^[0-9A-F]{40}$/.test(h)) throw new Error('Cần mã SHA-1 đủ 40 ký tự');
    return { prefix: h.slice(0, 5), suffix: h.slice(5) };
  }

  // Văn bản trả về có dạng "HẬU_TỐ:SỐ_LẦN" mỗi dòng. Dòng số lần 0 là dòng độn, bỏ qua.
  function parseRange(text) {
    var map = {}, lines = String(text).split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var m = /^([0-9A-Fa-f]{35}):(\d+)\s*$/.exec(lines[i].trim());
      if (m && +m[2] > 0) map[m[1].toUpperCase()] = +m[2];
    }
    return map;
  }

  function leakCount(text, sha1hex) {
    var sp = hibpSplit(sha1hex);
    return parseRange(text)[sp.suffix] || 0;
  }

  function rangeUrl(prefix) { return 'https://api.pwnedpasswords.com/range/' + prefix; }

  // 1234567 -> "1.234.567"
  function formatCount(n) {
    return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatSize(n) {
    if (n < 1024) return n + ' byte';
    if (n < 1048576) return (n / 1024).toFixed(1).replace('.', ',') + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
    return (n / 1073741824).toFixed(2).replace('.', ',') + ' GB';
  }

  var api = {
    utf8: utf8, toHex: toHex, nfcVariant: nfcVariant, detectHash: detectHash, matches: matches,
    hibpSplit: hibpSplit, parseRange: parseRange, leakCount: leakCount, rangeUrl: rangeUrl,
    formatCount: formatCount, formatSize: formatSize, NAMES: NAMES
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MaBam = api;
})(this);
