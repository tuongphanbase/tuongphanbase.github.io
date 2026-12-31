/* Luật cờ vua và cờ tướng, dùng chung cho trang và cho phần kiểm thử.
   Một thế cờ: {g, w, h, b, s, c, ep, n, m}
   g 'vua' | 'tuong'   b mảng quân (chữ hoa: Trắng/Đỏ, chữ thường: Đen, '' trống)
   s bên đi 'w' | 'b'  c quyền nhập thành  ep ô bắt tốt qua đường (-1 nếu không)
   Ô = hàng * w + cột, hàng 0 là hàng cuối phía Trắng/Đỏ. */
(function (root) {
'use strict';
const DAU = {
  vua: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  tuong: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1'
};
const QUAN = { vua: 'KQRBNP', tuong: 'KABNRCP' };
const trang = q => q !== '' && q < 'a';
const ben = q => q === '' ? '' : q < 'a' ? 'w' : 'b';
const doi = s => s === 'w' ? 'b' : 'w';
const THANG = [[1,0],[-1,0],[0,1],[0,-1]], CHEO = [[1,1],[1,-1],[-1,1],[-1,-1]];
const TAM = THANG.concat(CHEO);
const NHAY = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];

function tuFen(g, fen) {
  const w = g === 'vua' ? 8 : 9, h = g === 'vua' ? 8 : 10;
  const p = String(fen).trim().split(/\s+/), hang = (p[0] || '').split('/');
  if (hang.length !== h) throw Error('Thế cờ phải có ' + h + ' hàng');
  const b = Array(w * h).fill('');
  hang.forEach((r, i) => {
    let x = 0;
    for (let ch of r) {
      if (/\d/.test(ch)) { x += +ch; continue; }
      if (g === 'tuong') ch = ch === 'H' ? 'N' : ch === 'h' ? 'n' : ch === 'E' ? 'B' : ch === 'e' ? 'b' : ch;
      if (!QUAN[g].includes(ch.toUpperCase())) throw Error('Có ký hiệu quân lạ: ' + ch);
      if (x >= w) throw Error('Hàng ' + (h - i) + ' dài quá');
      b[(h - 1 - i) * w + x++] = ch;
    }
    if (x !== w) throw Error('Hàng ' + (h - i) + ' phải đủ ' + w + ' ô');
  });
  const s = p[1] === 'b' ? 'b' : 'w';
  let c = '';
  if (g === 'vua' && p[2]) {
    if (b[4] === 'K') { if (p[2].includes('K') && b[7] === 'R') c += 'K'; if (p[2].includes('Q') && b[0] === 'R') c += 'Q'; }
    if (b[60] === 'k') { if (p[2].includes('k') && b[63] === 'r') c += 'k'; if (p[2].includes('q') && b[56] === 'r') c += 'q'; }
  }
  let ep = -1;
  if (g === 'vua' && /^[a-h][36]$/.test(p[3] || '')) {
    ep = o(p[3], w); const lui = s === 'w' ? -8 : 8;
    if (b[ep] || b[ep + lui] !== (s === 'w' ? 'p' : 'P')) ep = -1;
  }
  return { g, w, h, b, s, c, ep, n: +p[4] || 0, m: +p[5] || 1 };
}
function o(t, w) { return (+t.slice(1) - 1) * w + t.charCodeAt(0) - 97; }
const ten = (P, i) => String.fromCharCode(97 + i % P.w) + (Math.floor(i / P.w) + 1);
function fen(P) {
  const r = [];
  for (let y = P.h - 1; y >= 0; y--) {
    let t = '', n = 0;
    for (let x = 0; x < P.w; x++) { const q = P.b[y * P.w + x]; if (q) { if (n) t += n; n = 0; t += q; } else n++; }
    r.push(t + (n || ''));
  }
  return r.join('/') + ' ' + P.s + ' ' + (P.c || '-') + ' ' + (P.ep >= 0 ? ten(P, P.ep) : '-') + ' ' + P.n + ' ' + P.m;
}

/* Các ô mà quân ở f đang nhắm tới (kể cả ô có quân mình: tức là đang giữ).
   Với pháo: chỉ các ô ăn được sau một ngòi. */
function nham(P, f) {
  const { w, h, b, g } = P, q = b[f]; if (!q) return [];
  const u = q.toUpperCase(), t = trang(q), x = f % w, y = (f / w) | 0, r = [];
  const co = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h;
  const truot = D => { for (const [dx, dy] of D) { let X = x + dx, Y = y + dy; while (co(X, Y)) { const i = Y * w + X; r.push(i); if (b[i]) break; X += dx; Y += dy; } } };
  const buoc = D => { for (const [dx, dy] of D) if (co(x + dx, y + dy)) r.push((y + dy) * w + x + dx); };
  if (g === 'vua') {
    if (u === 'P') buoc(t ? [[1,1],[-1,1]] : [[1,-1],[-1,-1]]);
    else if (u === 'N') buoc(NHAY);
    else if (u === 'K') buoc(TAM);
    else truot(u === 'R' ? THANG : u === 'B' ? CHEO : TAM);
    return r;
  }
  const cung = (X, Y) => X >= 3 && X <= 5 && (t ? Y >= 0 && Y <= 2 : Y >= 7 && Y < h);
  if (u === 'R') truot(THANG);
  else if (u === 'C') {
    for (const [dx, dy] of THANG) {
      let X = x + dx, Y = y + dy, ngoi = 0;
      while (co(X, Y)) { const i = Y * w + X; if (ngoi) r.push(i); if (b[i] && ngoi++) break; X += dx; Y += dy; }
    }
  } else if (u === 'N') {
    for (const [dx, dy] of NHAY) {
      const cx = Math.abs(dx) === 2 ? dx / 2 : 0, cy = Math.abs(dy) === 2 ? dy / 2 : 0;
      if (co(x + dx, y + dy) && !b[(y + cy) * w + x + cx]) r.push((y + dy) * w + x + dx);
    }
  } else if (u === 'B') {
    for (const [dx, dy] of CHEO) { const X = x + 2 * dx, Y = y + 2 * dy; if (co(X, Y) && (t ? Y <= 4 : Y >= 5) && !b[(y + dy) * w + x + dx]) r.push(Y * w + X); }
  } else if (u === 'A') { for (const [dx, dy] of CHEO) if (cung(x + dx, y + dy)) r.push((y + dy) * w + x + dx); }
  else if (u === 'P') { const d = t ? 1 : -1; if (co(x, y + d)) r.push((y + d) * w + x); if (t ? y >= 5 : y <= 4) buoc([[1,0],[-1,0]]); }
  else if (u === 'K') {
    for (const [dx, dy] of THANG) if (cung(x + dx, y + dy)) r.push((y + dy) * w + x + dx);
    const d = t ? 1 : -1; let Y = y + d; while (co(x, Y) && !b[Y * w + x]) Y += d;
    if (co(x, Y) && b[Y * w + x] === (t ? 'k' : 'K')) r.push(Y * w + x);
  }
  return r;
}
const vuaO = (P, s) => P.b.indexOf(s === 'w' ? 'K' : 'k');
/* các ô có quân bên s đang nhắm vào ô i */
function aiNham(P, i, s) { const r = []; for (let f = 0; f < P.b.length; f++) if (ben(P.b[f]) === s && nham(P, f).includes(i)) r.push(f); return r; }
function biChieu(P, s) { const k = vuaO(P, s); return k >= 0 && aiNham(P, k, doi(s)).length > 0; }

/* nước đi {f,t,p?}; chưa xét hở vua */
function giaHopLe(P, f) {
  const { w, h, b, g } = P, q = b[f], s = ben(q), u = q.toUpperCase(), r = [];
  const them = t => { if (ben(b[t]) !== s) r.push({ f, t }); };
  if (g === 'vua' && u === 'P') {
    const d = s === 'w' ? 8 : -8, y = f >> 3, cuoi = s === 'w' ? 6 : 1, dau = s === 'w' ? 1 : 6;
    const t = [];
    if (!b[f + d]) { t.push(f + d); if (y === dau && !b[f + 2 * d]) t.push(f + 2 * d); }
    for (const i of nham(P, f)) if (ben(b[i]) === doi(s) || i === P.ep && y === (s === 'w' ? 4 : 3)) t.push(i);
    for (const i of t) if (y === cuoi) for (const p of 'qrbn') r.push({ f, t: i, p }); else r.push({ f, t: i });
    return r;
  }
  if (g === 'tuong' && u === 'C') {
    for (const i of nham(P, f)) if (b[i]) them(i);
    for (const [dx, dy] of THANG) { let X = f % w + dx, Y = ((f / w) | 0) + dy; while (X >= 0 && Y >= 0 && X < w && Y < h && !b[Y * w + X]) { r.push({ f, t: Y * w + X }); X += dx; Y += dy; } }
    return r;
  }
  for (const i of nham(P, f)) them(i);
  if (g === 'vua' && u === 'K') {
    const y = s === 'w' ? 0 : 56, [K, Q] = s === 'w' ? ['K', 'Q'] : ['k', 'q'], dich = doi(s);
    const an = i => aiNham(P, i, dich).length === 0;
    if (f === y + 4 && (P.c.includes(K) || P.c.includes(Q)) && an(f)) {
      if (P.c.includes(K) && !b[y + 5] && !b[y + 6] && an(y + 5) && an(y + 6)) r.push({ f, t: y + 6 });
      if (P.c.includes(Q) && !b[y + 3] && !b[y + 2] && !b[y + 1] && an(y + 3) && an(y + 2)) r.push({ f, t: y + 2 });
    }
  }
  return r;
}
function di(P, m) {
  const b = P.b.slice(), q = b[m.f], u = q.toUpperCase(), N = { g: P.g, w: P.w, h: P.h, b, s: doi(P.s), c: P.c, ep: -1, n: P.n + 1, m: P.m + (P.s === 'b' ? 1 : 0) };
  if (b[m.t] || (P.g === 'vua' && u === 'P')) N.n = 0;
  b[m.t] = m.p ? (trang(q) ? m.p.toUpperCase() : m.p) : q; b[m.f] = '';
  if (P.g === 'vua') {
    if (u === 'P') {
      if (m.t === P.ep) b[m.t + (trang(q) ? -8 : 8)] = '';
      if (Math.abs(m.t - m.f) === 16) { const e = (m.t + m.f) / 2; const dich = trang(q) ? 'p' : 'P'; const x = m.t & 7; if (x > 0 && b[m.t - 1] === dich || x < 7 && b[m.t + 1] === dich) N.ep = e; }
    }
    if (u === 'K' && Math.abs(m.t - m.f) === 2) { const y = m.f - 4; if (m.t > m.f) { b[y + 5] = b[y + 7]; b[y + 7] = ''; } else { b[y + 3] = b[y]; b[y] = ''; } }
    if (P.c) N.c = [...P.c].filter(k => { const y = k < 'a' ? 0 : 56, ro = y + (k.toLowerCase() === 'k' ? 7 : 0); return ![m.f, m.t].some(i => i === y + 4 || i === ro); }).join('');
  }
  return N;
}
function nuoc(P, f) {
  const r = []; const ds = f === undefined ? P.b.map((q, i) => ben(q) === P.s ? i : -1).filter(i => i >= 0) : ben(P.b[f]) === P.s ? [f] : [];
  for (const i of ds) for (const m of giaHopLe(P, i)) if (!biChieu(di(P, m), P.s)) r.push(m);
  return r;
}
const uci = (P, m) => ten(P, m.f) + ten(P, m.t) + (m.p || '');
function tuUci(P, t) {
  const k = /^([a-i]\d+)([a-i]\d+)([qrbn]?)$/.exec(t); if (!k) return null;
  const f = o(k[1], P.w), d = o(k[2], P.w);
  return nuoc(P, f).find(m => m.t === d && (m.p || '') === k[3]) || null;
}
/* kết thúc ván: null | {loai:'het'|'bi'|'hoa', thang} */
function ketThuc(P) {
  if (nuoc(P).length) return duQuan(P) ? null : { loai: 'hoa', vi: 'Hai bên không còn đủ quân để chiếu hết' };
  if (biChieu(P, P.s)) return { loai: 'het', thang: doi(P.s) };
  return P.g === 'vua' ? { loai: 'hoa', vi: 'Hết nước đi nhưng không bị chiếu' } : { loai: 'bi', thang: doi(P.s) };
}
function duQuan(P) {
  const q = P.b.filter(Boolean).map(x => x.toUpperCase()).filter(x => x !== 'K');
  if (P.g === 'vua') return !(q.length === 0 || q.length === 1 && 'NB'.includes(q[0]));
  return q.some(x => 'RNCP'.includes(x));
}
/* thế bày tay có dùng được không; trả về câu báo lỗi hoặc '' */
function loiThe(P) {
  const dem = q => P.b.filter(x => x === q).length, vua = P.g === 'vua' ? 'Vua' : 'Tướng';
  const A = P.g === 'vua' ? 'Trắng' : 'Đỏ';
  if (dem('K') !== 1) return `${A} cần đúng một ${vua}`;
  if (dem('k') !== 1) return `Đen cần đúng một ${vua}`;
  if (P.g === 'vua') {
    for (let i = 0; i < 8; i++) if ('pP'.includes(P.b[i] || '-') || 'pP'.includes(P.b[56 + i] || '-')) return 'Tốt không thể đứng ở hàng đầu hoặc hàng cuối';
    if (dem('P') > 8 || dem('p') > 8) return 'Mỗi bên nhiều nhất 8 Tốt';
  } else {
    const max = { A: 2, B: 2, N: 2, R: 2, C: 2, P: 5 }, tq = { A: 'Sĩ', B: 'Tượng', N: 'Mã', R: 'Xe', C: 'Pháo', P: 'Tốt' };
    for (const k in max) { if (dem(k) > max[k]) return `${A} có quá nhiều ${tq[k]}`; if (dem(k.toLowerCase()) > max[k]) return `Đen có quá nhiều ${tq[k]}`; }
    for (let i = 0; i < 90; i++) if (P.b[i] && !choDung(P.b[i], i)) return `${tq[P.b[i].toUpperCase()] || 'Tướng'} ${trang(P.b[i]) ? 'Đỏ' : 'Đen'} đứng ở chỗ không thể đứng`;
  }
  if (biChieu(P, doi(P.s))) return `${P.s === 'w' ? 'Đen' : A} đang bị chiếu nên phải tới lượt ${P.s === 'w' ? 'Đen' : A} đi`;
  return '';
}
function choDung(q, i) {
  const t = trang(q), x = i % 9, y = t ? (i / 9) | 0 : 9 - ((i / 9) | 0);
  switch (q.toUpperCase()) {
    case 'K': return x >= 3 && x <= 5 && y <= 2;
    case 'A': return y <= 2 && (y === 1 ? x === 4 : x === 3 || x === 5);
    case 'B': return (y === 0 || y === 4) && (x === 2 || x === 6) || y === 2 && (x === 0 || x === 4 || x === 8);
    case 'P': return y >= 5 || y >= 3 && x % 2 === 0;
  }
  return true;
}

/* ---------- Ký hiệu nước đi kiểu Việt Nam ---------- */
const TEN = {
  vua: { K: 'Vua', Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã', P: 'Tốt' },
  tuong: { K: 'Tướng', A: 'Sĩ', B: 'Tượng', N: 'Mã', R: 'Xe', C: 'Pháo', P: 'Tốt' }
};
const KH = { vua: { K: 'V', Q: 'H', R: 'X', B: 'T', N: 'M', P: '' }, tuong: { K: 'Tg', A: 'S', B: 'T', N: 'M', R: 'X', C: 'P', P: 'B' } };
const tenBen = (P, s) => s === 'b' ? 'Đen' : P.g === 'vua' ? 'Trắng' : 'Đỏ';
const lo = (P, i, s) => s === 'w' ? 9 - i % 9 : i % 9 + 1;
/* phân biệt hai quân cùng loại cùng lộ (cờ tướng): 'trước' | 'giữa' | 'sau' | '' ; tốt có thể 4-5 con */
function truocSau(P, i) {
  const q = P.b[i], s = ben(q); if (!q || P.g === 'vua' || 'AB'.includes(q.toUpperCase())) return '';
  const cot = []; for (let y = 0; y < 10; y++) if (P.b[y * 9 + i % 9] === q) cot.push(y * 9 + i % 9);
  if (cot.length < 2) return '';
  if (s === 'w') cot.reverse();
  const k = cot.indexOf(i);
  return k === 0 ? 'trước' : k === cot.length - 1 ? 'sau' : 'giữa';
}
function kyHieu(P, m, dai) {
  const q = P.b[m.f], u = q.toUpperCase(), s = P.s;
  if (P.g === 'vua') {
    const N = di(P, m), het = biChieu(N, N.s) ? (nuoc(N).length ? '+' : '#') : '';
    if (u === 'K' && Math.abs(m.t - m.f) === 2) return (m.t > m.f ? '0-0' : '0-0-0') + het;
    const an = P.b[m.t] !== '' || u === 'P' && m.t === P.ep, den = ten(P, m.t);
    let r;
    if (u === 'P') r = (an ? 'abcdefgh'[m.f & 7] + 'x' : '') + den + (m.p ? '=' + KH.vua[m.p.toUpperCase()] : '');
    else {
      const cung = nuoc(P).filter(k => k.t === m.t && k.f !== m.f && P.b[k.f] === q); let d = '';
      if (cung.length) d = !cung.some(k => (k.f & 7) === (m.f & 7)) ? 'abcdefgh'[m.f & 7] : !cung.some(k => k.f >> 3 === m.f >> 3) ? (m.f >> 3) + 1 : ten(P, m.f);
      r = KH.vua[u] + d + (an ? 'x' : '') + den;
    }
    return r + het;
  }
  const dy = (((m.t / 9) | 0) - ((m.f / 9) | 0)) * (s === 'w' ? 1 : -1), dx = m.t % 9 !== m.f % 9;
  const so = dy === 0 || dx ? lo(P, m.t, s) : Math.abs(dy);
  const v = truocSau(P, m.f);
  let phu = v;
  /* hai lộ đều có tốt chồng: ghi thêm số lộ cho khỏi nhầm */
  if (v && u === 'P') { const lk = new Set(); P.b.forEach((x, i) => { if (x === q && truocSau(P, i)) lk.add(i % 9); }); if (lk.size > 1) phu = v + ' lộ ' + lo(P, m.f, s); }
  if (dai) return `${TEN.tuong[u]} ${phu || lo(P, m.f, s)} ${dy === 0 ? 'bình' : dy > 0 ? 'tiến' : 'thoái'} ${so}`;
  const vt = v ? { 'trước': 't', 'giữa': 'g', 'sau': 's' }[v] + (phu !== v ? lo(P, m.f, s) : '') : lo(P, m.f, s);
  return KH.tuong[u] + vt + (dy === 0 ? '-' : dy > 0 ? '.' : '/') + so;
}
/* đọc một nước do người dùng gõ hay dán: ký hiệu Việt, quốc tế (SAN), hoặc a1b2 */
function docNuoc(P, chu) {
  let t = chu.replace(/[!?]+$/g, '').trim(); if (!t) return null;
  const ds = nuoc(P);
  let m = /^[a-i]\d+-?[a-i]\d+[qrbn]?$/i.test(t) ? tuUci(P, t.replace('-', '').toLowerCase()) : null; if (m) return m;
  if (P.g === 'vua') {
    const sach = x => x.replace(/[x:+#=\-]|e\.?p\.?/g, '').replace(/O/g, '0');
    if (/^[0Oo]-?[0Oo](-?[0Oo])?[+#]?$/.test(t)) { const dai = t.replace(/[^0Oo]/g, '').length === 3; return ds.find(k => P.b[k.f].toUpperCase() === 'K' && k.t - k.f === (dai ? -2 : 2)) || null; }
    const k = /^([KQRBNVHXTM]?)([a-h]?)([1-8]?)[x:]?([a-h][1-8])(?:=?([QRBNHXTM]))?(?:\s*e\.?p\.?)?[+#]*$/.exec(t);
    if (!k) return null;
    const VI = { V: 'K', H: 'Q', X: 'R', T: 'B', M: 'N' }, q = VI[k[1]] || k[1] || 'P', pr = k[5] ? (VI[k[5]] || k[5]).toLowerCase() : undefined;
    const r = ds.filter(n => P.b[n.f].toUpperCase() === q && n.t === o(k[4], 8) && (!k[2] || (n.f & 7) === k[2].charCodeAt(0) - 97) && (!k[3] || (n.f >> 3) + 1 === +k[3]) && (n.p ? n.p === (pr || 'q') : !pr));
    return r.length === 1 ? r[0] : null;
  }
  const boDau = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  let v = boDau(t).replace(/\s+/g, '').replace(/lo(?=\d)/g, '');
  v = v.replace(/^tuong(?=.*)/, x => x).replace(/tien/, '.').replace(/thoai|lui/, '/').replace(/binh/, '-').replace(/truoc/, 't').replace(/giua/, 'g').replace(/sau/, 's').replace(/[+]/, '.').replace(/=/, '-');
  const k = /^(tuong|tg|ma|xe|phao|si|tot|chot|binh|k|s|m|x|p|b|t|c)([1-9]|[tgs][1-9]?)([.\-\/])([1-9])$/.exec(v);
  if (!k) return null;
  const VI = { tg: 'K', k: 'K', s: 'A', si: 'A', m: 'N', ma: 'N', x: 'R', xe: 'R', p: 'C', phao: 'C', b: 'P', tot: 'P', chot: 'P', binh: 'P', c: 'P' };
  const cand = k[1] === 'tuong' ? ['B', 'K'] : k[1] === 't' ? ['B', 'K'] : [VI[k[1]]];
  for (const u of cand) {
    const r = ds.filter(n => {
      if (P.b[n.f].toUpperCase() !== u) return false;
      const vt = truocSau(P, n.f), x = k[2];
      if (/^[1-9]$/.test(x)) { if (lo(P, n.f, P.s) !== +x) return false; }
      else if (!vt || { 'trước': 't', 'giữa': 'g', 'sau': 's' }[vt] !== x[0] || x[1] && lo(P, n.f, P.s) !== +x[1]) return false;
      const h = kyHieu(P, n); return h.slice(-2) === k[3] + k[4];
    });
    if (r.length === 1) return r[0];
  }
  return null;
}
/* đọc cả ván: trả về {fen, ds:[nước], loi} */
function docVan(g, chu) {
  let f = DAU[g]; const kf = /\[FEN\s+"([^"]+)"\]/i.exec(chu); if (kf) f = kf[1];
  let than = chu.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/;.*$/gm, ' ');
  while (/\([^()]*\)/.test(than)) than = than.replace(/\([^()]*\)/g, ' ');
  than = than.replace(/\$\d+/g, ' ').replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, ' ').replace(/\b\d{1,3}\s*\.{3}/g, ' ');
  than = g === 'vua' ? than.replace(/\b\d{1,3}\s*\.(?!\d)/g, ' ') : than.replace(/(^|\s)\d{1,3}\s*[.)](?=\s|[A-Za-zĐđ])/g, ' ');
  if (g === 'tuong') than = than.replace(/(tiến|tien|thoái|thoai|bình|binh|lùi)/gi, ' $1 ').replace(/([A-Za-zÀ-ỹ]+)\s+(\d|trước|sau|giữa|truoc|giua)\s+(tiến|tien|thoái|thoai|bình|binh|lùi)\s+(\d)/gi, '$1$2$3$4');
  let P = tuFen(g, f); const ds = [];
  for (const t of than.split(/[\s,]+/).filter(Boolean)) {
    if (/^[.…]+$/.test(t)) continue;
    const m = docNuoc(P, t);
    if (!m) return { fen: f, ds, loi: `Không đọc được nước thứ ${ds.length + 1}: “${t}”` };
    ds.push(m); P = di(P, m);
  }
  return { fen: f, ds, loi: '' };
}
root.Luat = { DAU, QUAN, TEN, KH, tuFen, fen, nham, aiNham, biChieu, vuaO, nuoc, di, uci, tuUci, ketThuc, loiThe, choDung, kyHieu, docNuoc, docVan, ten, ben, doi, trang, tenBen, lo, truocSau };
if (typeof module !== 'undefined') module.exports = root.Luat;
})(typeof self !== 'undefined' ? self : globalThis);
