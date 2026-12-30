import { linesHtml, wordsHtml, detailHtml, plainText, textWithReadings, LOW } from './view.js';
import { crop } from './lib.js';

const $ = (id) => document.getElementById(id);
const status = (t) => { $('trang-thai').textContent = t || ''; };
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const MAX_SIDE = 2400;

let data = { chu: {}, phon: {}, nom: {}, tu: [] };
let image = null, bitmap = null, lines = [], offset = { x: 0, y: 0 }, sel = null, current = null, seq = 0;
const pending = new Map();

fetch('data/tra-cuu.json').then((r) => r.json()).then((d) => { data = d; if (lines.length) render(); });

worker.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'progress') { status(m.text); return; }
  const p = pending.get(m.id); if (!p) return; pending.delete(m.id);
  if (m.type === 'error') p.reject(new Error(m.message)); else p.resolve(m.result);
};
const ask = (msg) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); worker.postMessage({ ...msg, id }); });

async function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) { status('Tệp này không phải ảnh.'); return; }
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch { status('Trình duyệt không mở được ảnh này.'); return; }
  const r = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const c = new OffscreenCanvas(Math.round(bitmap.width * r), Math.round(bitmap.height * r));
  const g = c.getContext('2d'); g.drawImage(bitmap, 0, 0, c.width, c.height);
  const id = g.getImageData(0, 0, c.width, c.height);
  image = { w: c.width, h: c.height, data: id.data };
  sel = null; lines = []; $('doc-vung').disabled = true;
  $('khung').hidden = false; $('chi-tiet').hidden = true;
  draw(); run(image, { x: 0, y: 0 });
}

async function run(img, off) {
  $('cac-dong').innerHTML = ''; $('tu').innerHTML = '';
  document.querySelectorAll('#doc-ca, #doc-vung').forEach((b) => { b.disabled = true; });
  try {
    const res = await ask({ type: 'read', img, options: { rtlRows: $('rtl').checked } });
    offset = off; lines = res.lines; status(lines.length ? '' : 'Không tìm thấy chữ.');
    render();
  } catch (err) {
    status('Có lỗi: ' + err.message);
  } finally {
    $('doc-ca').disabled = false; $('doc-vung').disabled = !sel;
  }
}

function render() {
  $('cac-dong').innerHTML = linesHtml(lines, data);
  $('tu').innerHTML = wordsHtml(lines.map((l) => l.chars.map((c) => c.ch).join('')).join('|'), data);
  draw();
}

function draw() {
  const cv = $('anh'); if (!image) return;
  const scale = Math.min(1, 900 / image.w);
  cv.width = Math.round(image.w * scale); cv.height = Math.round(image.h * scale);
  const g = cv.getContext('2d');
  g.drawImage(bitmap, 0, 0, cv.width, cv.height);
  const k = cv.width / image.w;
  g.lineWidth = 2; g.font = `${Math.max(12, 14)}px sans-serif`;
  lines.forEach((l, li) => {
    const b = l.box;
    g.strokeStyle = 'rgba(0,120,255,0.8)';
    g.strokeRect((b.x0 + offset.x) * k, (b.y0 + offset.y) * k, (b.x1 - b.x0) * k, (b.y1 - b.y0) * k);
    g.fillStyle = 'rgba(0,120,255,0.9)'; g.fillText(String(li + 1), (b.x0 + offset.x) * k + 2, (b.y0 + offset.y) * k - 3);
    for (const c of l.chars) {
      const isCur = current && current.l === l && current.c === c;
      if (c.p >= LOW && !isCur) continue;
      g.strokeStyle = isCur ? 'rgba(220,0,80,0.95)' : 'rgba(230,170,0,0.9)';
      g.strokeRect((c.box.x0 + offset.x) * k, (c.box.y0 + offset.y) * k, (c.box.x1 - c.box.x0) * k, (c.box.y1 - c.box.y0) * k);
    }
  });
  if (sel) { g.strokeStyle = 'rgba(220,0,80,0.9)'; g.setLineDash([6, 4]); g.strokeRect(sel.x0 * k, sel.y0 * k, (sel.x1 - sel.x0) * k, (sel.y1 - sel.y0) * k); g.setLineDash([]); }
}

function showDetail(l, c) {
  current = { l, c };
  const box = $('chi-tiet'); box.innerHTML = detailHtml(c, data); box.hidden = false;
  box.querySelector('.dong-lai').onclick = () => { box.hidden = true; current = null; draw(); };
  box.querySelectorAll('.ung').forEach((b) => { b.onclick = () => replace(b.dataset.ch); });
  box.querySelector('#sua-ok').onclick = () => { const v = box.querySelector('#sua').value.trim(); if (v) replace([...v][0]); };
  draw();
}

function replace(ch) {
  if (!current) return;
  const { c } = current;
  const old = { ch: c.ch, p: c.p };
  c.alts = [old, ...(c.alts || []).filter((a) => a.ch !== ch)];
  c.ch = ch; c.p = 1;
  render(); showDetail(current.l, c);
}

$('cac-dong').addEventListener('click', (e) => {
  const b = e.target.closest('button.o'); if (!b) return;
  const l = lines[+b.dataset.l]; showDetail(l, l.chars[+b.dataset.c]);
});
$('tep').addEventListener('change', (e) => loadFile(e.target.files[0]));
document.addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])][0]; if (f) loadFile(f); });
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => { e.preventDefault(); loadFile(e.dataTransfer.files[0]); });
$('doc-ca').onclick = () => { if (image) run(image, { x: 0, y: 0 }); };
$('doc-vung').onclick = () => { if (image && sel) run(crop(image, sel.x0, sel.y0, sel.x1, sel.y1), { x: Math.floor(sel.x0), y: Math.floor(sel.y0) }); };
$('rtl').onchange = () => { if (image && lines.length) $('doc-ca').click(); };

async function copy(text) {
  try { await navigator.clipboard.writeText(text); status('Đã chép.'); } catch { status('Trình duyệt không cho chép, hãy bôi đen để chép.'); }
}
$('chep').onclick = () => copy(plainText(lines));
$('chep-am').onclick = () => copy(textWithReadings(lines, data));

// Kéo để chọn vùng trên ảnh (chuột hoặc chạm).
const cv = $('anh'); let start = null;
const toImg = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * image.w, y: (e.clientY - r.top) / r.height * image.h }; };
cv.addEventListener('pointerdown', (e) => { if (!image) return; start = toImg(e); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  if (!start) return; const p = toImg(e);
  sel = { x0: Math.min(start.x, p.x), y0: Math.min(start.y, p.y), x1: Math.max(start.x, p.x), y1: Math.max(start.y, p.y) }; draw();
});
cv.addEventListener('pointerup', () => {
  start = null;
  if (sel && (sel.x1 - sel.x0 < 12 || sel.y1 - sel.y0 < 12)) sel = null;
  $('doc-vung').disabled = !sel; draw();
});

// Tải mô hình sẵn trong lúc người dùng chọn ảnh.
ask({ type: 'load' }).then(() => status('Sẵn sàng. Chọn một ảnh để đọc.')).catch((err) => status('Không tải được mô hình: ' + err.message));
