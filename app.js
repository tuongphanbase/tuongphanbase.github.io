/* Ô tìm kiếm không dấu. ES5, không cần thư viện. */
(function () {
  var box = document.getElementById('q');
  if (!box || !window.fold) return;
  var items = document.querySelectorAll('.site');
  var groups = document.querySelectorAll('.group');
  var empty = document.getElementById('empty');
  document.getElementById('search').style.display = '';

  function run() {
    var words = window.fold(box.value).split(' ');
    var i, j, shown = 0;
    for (i = 0; i < items.length; i++) {
      var text = items[i].getAttribute('data-s');
      var ok = true;
      for (j = 0; j < words.length; j++) {
        if (words[j] && text.indexOf(words[j]) < 0) { ok = false; break; }
      }
      items[i].style.display = ok ? '' : 'none';
      if (ok) shown++;
    }
    for (i = 0; i < groups.length; i++) {
      var any = false, list = groups[i].querySelectorAll('.site');
      for (j = 0; j < list.length; j++) if (list[j].style.display !== 'none') { any = true; break; }
      groups[i].style.display = any ? '' : 'none';
    }
    empty.style.display = shown ? 'none' : '';
  }
  box.onkeyup = run;
  box.oninput = run;
  box.onchange = run;
  if (box.value) run();
})();
