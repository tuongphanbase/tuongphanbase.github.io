// Dựng HTML cho kết quả. Hàm thuần để kiểm thử được trong Node.
import { lookup, findWords, hanVietLink, chuNomLink, escapeHtml as h } from './lib.js';

export const LOW = 0.6; // dưới mức này coi là máy không chắc

export function amDoc(ch, data) {
  const r = lookup(ch, data);
  if (!r.known) return '?';
  return (r.hv[0] || r.doc[0] || '?');
}

// Chữ chưa có âm Hán Việt soát tay: âm hiện ra lấy từ Unihan, có khi là âm Nôm.
export function amChuaSoat(ch, data) {
  const r = lookup(ch, data);
  return r.known && !r.hv.length && r.doc.length > 0;
}

export function linesHtml(lines, data) {
  if (!lines.length) return '<p class="trong">Không tìm thấy chữ nào. Thử chọn vùng có chữ, hoặc chụp lại rõ hơn.</p>';
  return lines.map((l, li) => `<div class="dong ${l.vertical ? 'doc' : 'ngang'}">
  <div class="so">${l.vertical ? 'Cột' : 'Dòng'} ${li + 1}</div>
  <div class="chu-hang">${l.chars.map((c, ci) => `<button class="o${c.p < LOW ? ' thap' : ''}" data-l="${li}" data-c="${ci}" title="Máy chắc ${Math.round(c.p * 100)}%"><span class="han">${h(c.ch)}</span><span class="am${amChuaSoat(c.ch, data) ? ' chua' : ''}">${h(amDoc(c.ch, data))}</span></button>`).join('')}</div>
</div>`).join('');
}

export function wordsHtml(text, data) {
  const ws = findWords(text, data);
  if (!ws.length) return '';
  const seen = new Set();
  const items = ws.filter((w) => !seen.has(w.han) && seen.add(w.han));
  return `<h3>Từ Hán Việt nhận ra</h3><ul class="ds-tu">${items.map((w) => `<li><span class="han">${h(w.han)}</span> <b>${h(w.doc)}</b>: ${h(w.nghia)}</li>`).join('')}</ul>`;
}

export function detailHtml(c, data) {
  const r = lookup(c.ch, data);
  const alts = (c.alts || []).map((a) => `<button class="ung" data-ch="${h(a.ch)}"><span class="han">${h(a.ch)}</span> ${Math.round(a.p * 100)}%</button>`).join('');
  const body = r.known
    ? `${r.via ? `<p class="goi-y">Máy đọc ra chữ giản thể ${h(r.via)}, tra theo chữ ${h(r.key)}.</p>` : ''}
       ${r.hv.length ? `<p><b>Âm Hán Việt:</b> ${h(r.hv.join(', '))}</p>` : ''}
       ${r.doc.length ? `<p><b>${r.hv.length ? 'Unihan ghi' : 'Cách đọc (Unihan, gồm cả âm Nôm)'}:</b> ${h(r.doc.join(', '))}</p>` : ''}
       ${r.nghia ? `<p><b>Nghĩa:</b> ${h(r.nghia)}</p>` : ''}
       ${r.en ? `<p><b>Tiếng Anh:</b> ${h(r.en)}</p>` : ''}
       ${(r.hv.length || r.nghia) ? `<p><a href="${h(hanVietLink(r.key))}" target="_blank" rel="noopener">Xem chữ ${h(r.key)} trong Từ điển Hán Việt</a></p>` : ''}`
    : '<p>Chữ này chưa có trong từ điển nhỏ của trang.</p>';
  const nom = r.nom.length
    ? `<p><b>Có trên Bản đồ chữ Nôm:</b></p><ul>${r.nom.map(([id, noi, loai, chu, doc]) => `<li><a href="${h(chuNomLink(id))}" target="_blank" rel="noopener">${h(loai)} ở ${h(noi)}</a>: <span class="han">${h(chu)}</span> <i>${h(doc)}</i></li>`).join('')}</ul>`
    : '';
  return `<button class="dong-lai" aria-label="Đóng">×</button>
<div class="han lon">${h(c.ch)}</div>
<p class="goi-y">Máy chắc ${Math.round(c.p * 100)}%${c.src === 'nom' ? ', theo mô hình chữ Nôm' : c.src === 'han' ? ', theo mô hình chữ Hán' : ''}.</p>
${body}${nom}
${alts ? `<p><b>Máy còn đoán:</b></p><div class="ung-vien">${alts}</div>` : ''}
<p><label>Sửa thành <input id="sua" maxlength="2" size="3" lang="zh-Hant"></label> <button class="nut" id="sua-ok">Đổi</button></p>`;
}

export function plainText(lines) { return lines.map((l) => l.chars.map((c) => c.ch).join('')).join('\n'); }

export function textWithReadings(lines, data) {
  return lines.map((l) => `${l.chars.map((c) => c.ch).join('')}\n${l.chars.map((c) => amDoc(c.ch, data)).join(' ')}`).join('\n\n');
}
