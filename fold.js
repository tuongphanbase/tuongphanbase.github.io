/* Bỏ dấu tiếng Việt để tìm kiếm. Viết kiểu ES5 để chạy được trên trình duyệt cũ của Kindle. */
(function (root) {
  var GROUPS = {
    a: 'àáảãạăằắẳẵặâầấẩẫậ', e: 'èéẻẽẹêềếểễệ', i: 'ìíỉĩị', o: 'òóỏõọôồốổỗộơờớởỡợ',
    u: 'ùúủũụưừứửữự', y: 'ỳýỷỹỵ', d: 'đ'
  };
  var MAP = {};
  for (var k in GROUPS) {
    if (GROUPS.hasOwnProperty(k)) {
      for (var j = 0; j < GROUPS[k].length; j++) MAP[GROUPS[k].charAt(j)] = k;
    }
  }
  function fold(s) {
    s = String(s || '');
    if (s.normalize) s = s.normalize('NFC');
    s = s.toLowerCase();
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      var code = s.charCodeAt(i);
      if (code >= 0x300 && code <= 0x36f) continue; /* dấu rời (NFD) */
      out += MAP[c] || c;
    }
    return out.replace(/\s+/g, ' ').replace(/^ | $/g, '');
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { fold: fold };
  else root.fold = fold;
})(this);
