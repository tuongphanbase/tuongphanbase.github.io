// Khung gõ thử: đổi chữ mẫu, cỡ chữ, kiểu chữ cho mọi phông. Không có JavaScript thì trang vẫn hiện câu mẫu đầu tiên.
(function () {
  'use strict';
  var mau = window.MAU || [];
  var go = document.getElementById('go');
  var chu = document.getElementById('chu');
  var co = document.getElementById('co');
  var coSo = document.getElementById('co-so');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.phong'));
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-mau]'));
  var current = mau[0];
  if (!go || !current) return;
  go.hidden = false;

  function loadFull(card) {
    if (card.classList.contains('du')) return;
    card.classList.add('du');
    var btn = card.querySelector('.tai-du');
    var status = card.querySelector('.trang-thai');
    if (btn) btn.hidden = true;
    var name = card.querySelector('h3').textContent;
    if (status) status.textContent = 'Đang tải phông đầy đủ…';
    if (document.fonts && document.fonts.load) {
      document.fonts.load('36px "PC ' + name + '"', '𡨸').then(function () {
        if (status) status.textContent = 'Đã tải phông đầy đủ, gõ chữ nào cũng hiện.';
      }, function () {
        if (status) status.textContent = 'Chưa tải được phông đầy đủ, thử tải lại trang.';
      });
    } else if (status) {
      status.textContent = '';
    }
  }

  function render() {
    var own = chu.value;
    cards.forEach(function (card) {
      var text = own || current[card.getAttribute('data-script')] || '';
      card.querySelector('.mau').textContent = text;
      if (own && card.querySelector('.tai-du')) loadFull(card);
    });
  }

  cards.forEach(function (card) {
    var btn = card.querySelector('.tai-du');
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () { loadFull(card); });
    }
    var box = card.querySelector('.mau');
    var sel = card.querySelector('.kieu select');
    var dam = card.querySelector('.dam input');
    function style() {
      var opt = sel ? sel.options[sel.selectedIndex] : null;
      box.style.fontStyle = opt ? opt.getAttribute('data-s') : '';
      box.style.fontWeight = dam ? dam.value : (opt ? opt.getAttribute('data-w') : '');
    }
    if (sel) sel.addEventListener('change', style);
    if (dam) dam.addEventListener('input', style);
  });

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-mau');
      for (var i = 0; i < mau.length; i++) if (mau[i].id === id) current = mau[i];
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      chu.value = '';
      render();
    });
  });

  chu.addEventListener('input', function () {
    buttons.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
    if (!chu.value) buttons.forEach(function (x) { x.setAttribute('aria-pressed', mau[0] && x.getAttribute('data-mau') === current.id ? 'true' : 'false'); });
    render();
  });

  function size() {
    coSo.textContent = co.value;
    cards.forEach(function (card) { card.querySelector('.mau').style.fontSize = co.value + 'px'; });
  }
  co.addEventListener('input', size);
})();
