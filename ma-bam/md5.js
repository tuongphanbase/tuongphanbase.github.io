/* MD5 (RFC 1321) viết tay, vì Web Crypto của trình duyệt không có MD5.
   Nhận Uint8Array, có thể nạp từng phần (update) để băm tệp lớn theo khúc.
   Dùng window.Md5 trên trang; dùng require trong kiểm thử. */
(function (root) {
  'use strict';

  var S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  var K = new Array(64);
  for (var i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;

  function Md5() {
    this.h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
    this.buf = new Uint8Array(64);
    this.bufLen = 0;
    this.total = 0; // số byte đã nạp
    this.w = new Array(16);
  }

  Md5.prototype._block = function (b, off) {
    var w = this.w, j;
    for (j = 0; j < 16; j++) {
      var p = off + j * 4;
      w[j] = b[p] | (b[p + 1] << 8) | (b[p + 2] << 16) | (b[p + 3] << 24);
    }
    var a = this.h[0], bb = this.h[1], c = this.h[2], d = this.h[3];
    for (j = 0; j < 64; j++) {
      var f, g;
      if (j < 16) { f = (bb & c) | (~bb & d); g = j; }
      else if (j < 32) { f = (d & bb) | (~d & c); g = (5 * j + 1) & 15; }
      else if (j < 48) { f = bb ^ c ^ d; g = (3 * j + 5) & 15; }
      else { f = c ^ (bb | ~d); g = (7 * j) & 15; }
      var t = d;
      d = c;
      c = bb;
      var x = (a + f + K[j] + w[g]) | 0;
      bb = (bb + ((x << S[j]) | (x >>> (32 - S[j])))) | 0;
      a = t;
    }
    this.h[0] = (this.h[0] + a) | 0;
    this.h[1] = (this.h[1] + bb) | 0;
    this.h[2] = (this.h[2] + c) | 0;
    this.h[3] = (this.h[3] + d) | 0;
  };

  Md5.prototype.update = function (bytes) {
    var n = bytes.length, p = 0;
    this.total += n;
    if (this.bufLen) {
      while (p < n && this.bufLen < 64) this.buf[this.bufLen++] = bytes[p++];
      if (this.bufLen < 64) return this;
      this._block(this.buf, 0);
      this.bufLen = 0;
    }
    while (p + 64 <= n) { this._block(bytes, p); p += 64; }
    while (p < n) this.buf[this.bufLen++] = bytes[p++];
    return this;
  };

  Md5.prototype.hex = function () {
    var bits = this.total * 8;
    var padLen = (this.bufLen < 56 ? 56 : 120) - this.bufLen;
    var pad = new Uint8Array(padLen + 8);
    pad[0] = 0x80;
    var lo = bits >>> 0, hi = Math.floor(bits / 4294967296) >>> 0;
    for (var j = 0; j < 4; j++) {
      pad[padLen + j] = (lo >>> (8 * j)) & 255;
      pad[padLen + 4 + j] = (hi >>> (8 * j)) & 255;
    }
    var total = this.total;
    this.update(pad);
    this.total = total;
    var out = '';
    for (var k = 0; k < 4; k++) {
      for (var m = 0; m < 4; m++) {
        var byte = (this.h[k] >>> (8 * m)) & 255;
        out += (byte < 16 ? '0' : '') + byte.toString(16);
      }
    }
    return out;
  };

  function md5(bytes) { return new Md5().update(bytes).hex(); }

  var api = { Md5: Md5, md5: md5 };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Md5 = api;
})(this);
