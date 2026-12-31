/* Giải thích vì sao một nước đi hay.
   Nguyên tắc: chỉ nói điều kiểm được. Luật (luat.js) chỉ ra sự việc trên bàn cờ:
   ai nhắm ai, ăn thì được mất gì, quân nào bị ghim. Điều gì là "dọa", "đỡ", "lời"
   còn phải qua thêm một lần máy tính thử lại, không đạt thì bỏ, không nói.
   Mỗi câu là {t: lời, o: [ô liên quan], k: loại, d: số liệu để kiểm}. */
(function (root) {
'use strict';
const L = root.Luat || require('./luat.js');
const GIA = { vua: { K: 100, Q: 9, R: 5, B: 3, N: 3, P: 1 }, tuong: { K: 100, R: 9, C: 4.5, N: 4, B: 2, A: 2, P: 1 } };
const gia = (P, i) => {
  const q = P.b[i]; if (!q) return 0; const u = q.toUpperCase();
  if (P.g === 'tuong' && u === 'P') { const y = (i / 9) | 0; return (L.trang(q) ? y >= 5 : y <= 4) ? 2 : 1; }
  return GIA[P.g][u];
};
const loai = (P, i) => L.TEN[P.g][P.b[i].toUpperCase()];
const laVua = (P, i) => P.b[i] && P.b[i].toUpperCase() === 'K';
/* gọi tên quân kèm chỗ đứng */
function goi(P, i, ta) {
  const s = L.ben(P.b[i]), n = loai(P, i);
  if (laVua(P, i)) return n + ' ' + L.tenBen(P, s);
  if (P.g === 'vua') return n + ' ' + L.ten(P, i);
  const v = L.truocSau(P, i), cot = i % 9, y = s === 'w' ? (i / 9) | 0 : 9 - ((i / 9) | 0);
  let r = n + (v ? ' ' + v : '') + (cot === 4 ? ' lộ giữa' : ' lộ ' + L.lo(P, i, s));
  if (!v) { // Sĩ, Tượng cùng lộ thì thêm hàng
    let trung = 0; for (let k = 0; k < 10; k++) if (P.b[k * 9 + cot] === P.b[i]) trung++;
    if (trung > 1) r += ' hàng ' + (y + 1);
  }
  return ta ? r : r + ' của ' + L.tenBen(P, s);
}
const dao = P => Object.assign({}, P, { s: L.doi(P.s), ep: -1, n: 0 });

/* Được mất khi ăn ở một ô, tính hết các lần ăn qua ăn lại (nước đúng luật, nên quân bị ghim không tính) */
function anLai(P, t) { return L.aiNham(P, t, P.s).flatMap(f => L.nuoc(P, f).filter(m => m.t === t && (!m.p || m.p === 'q'))); }
function loiAn(P, m, sau) {
  const N = L.di(P, m); let duoc = gia(P, m.t);
  if (P.g === 'vua' && m.t === P.ep && P.b[m.f].toUpperCase() === 'P') duoc = 1;
  if (m.p) duoc += GIA.vua[m.p.toUpperCase()] - 1;
  if (sau > 8) return duoc;
  let mat = 0;
  const ds = anLai(N, m.t).sort((a, b) => gia(N, a.f) - gia(N, b.f)), thu = new Set();
  for (const r of ds) { const k = N.b[r.f]; if (thu.has(k) && ds.length > 3) continue; thu.add(k); mat = Math.max(mat, loiAn(N, r, (sau || 0) + 1)); }
  return duoc - mat;
}
const laAn = (P, m) => P.b[m.t] !== '' || P.g === 'vua' && m.t === P.ep && P.b[m.f].toUpperCase() === 'P';
/* các quân đối phương mà bên đi ăn được có lời; mỗi ô một nước lời nhất */
function dsLoi(P, tu) {
  const r = new Map();
  for (const m of L.nuoc(P)) {
    if (!laAn(P, m) || m.p && m.p !== 'q') continue;
    const g = loiAn(P, m); if (g < 0.8) continue;
    const c = r.get(m.t); if (!c || g > c.g + 0.01 || Math.abs(g - c.g) < 0.02 && m.f === tu) r.set(m.t, { m, g, o: m.t });
  }
  return [...r.values()].sort((a, b) => b.g - a.g);
}
const luc = (P, s) => P.b.reduce((a, q, i) => a + (q && !laVua(P, i) ? (L.ben(q) === s ? 1 : -1) * gia(P, i) : 0), 0);

/* đếm quân được mất dọc theo diễn biến, dừng ở chỗ yên (không còn ăn dở) */
function duocMat(P, pv) {
  const S = P.s; let N = P, tot = null; const co = { ta: [], dich: [] };
  for (let k = 0; k < pv.length && k < 14; k++) {
    const m = L.tuUci(N, pv[k]); if (!m) break;
    if (laAn(N, m)) {
      const t = N.b[m.t] ? m.t : m.t + (N.s === 'w' ? -8 : 8);
      (N.s === S ? co.ta : co.dich).push({ u: N.b[t].toUpperCase(), g: gia(N, t) });
    }
    if (m.p) (N.s === S ? co.ta : co.dich).push({ u: '+' + m.p.toUpperCase(), g: GIA.vua[m.p.toUpperCase()] - 1 });
    N = L.di(N, m);
    if (!L.biChieu(N, N.s) && !dsLoi(N).length) tot = { k: k + 1, ta: co.ta.slice(), dich: co.dich.slice() };
  }
  if (!tot) return null;
  const cong = a => a.reduce((x, q) => x + q.g, 0);
  /* quân vừa phong cấp đã bị bắt ngay thì chỉ tính là mất một Tốt */
  const goTot = (duoc, kia) => { for (let i = kia.length - 1; i >= 0; i--) if (kia[i].u[0] === '+') { const j = duoc.findIndex(x => x.u === kia[i].u[1]); if (j >= 0) { duoc[j] = { u: 'P', g: 1 }; kia.splice(i, 1); } } };
  goTot(tot.ta, tot.dich); goTot(tot.dich, tot.ta);
  /* gạch các cặp đổi ngang */
  const nhom = u => P.g === 'vua' ? (u === 'B' ? 'N' : u) : u === 'C' ? 'N' : u === 'A' ? 'B' : u;
  const a = tot.ta.slice(), b = [];
  for (const q of tot.dich) { let i = a.findIndex(x => x.u === q.u); if (i < 0) i = a.findIndex(x => nhom(x.u) === nhom(q.u)); if (i >= 0) a.splice(i, 1); else b.push(q); }
  tot.duoc = a; tot.mat = b; tot.net = cong(a) - cong(b);
  return tot;
}
function cauDuocMat(P, x, ta, dich) {
  const ph = a => a.filter(q => q.u[0] === '+'), th = a => a.filter(q => q.u[0] !== '+'), r = [];
  if (ph(x.duoc).length) r.push('phong được ' + noi(ph(x.duoc).map(q => L.TEN.vua[q.u[1]])));
  if (th(x.duoc).length) r.push((x.mat.length ? 'được ' : 'lời ') + keQuan(P, th(x.duoc)));
  if (th(x.mat).length) r.push('mất ' + keQuan(P, th(x.mat)));
  return `Hết diễn biến này, ${ta} ${r.join(', ')}` + (ph(x.mat).length ? `, ${dich} phong được ${noi(ph(x.mat).map(q => L.TEN.vua[q.u[1]]))}.` : '.');
}
const DEM = ['', 'một', 'hai', 'ba', 'bốn', 'năm'];
function keQuan(P, ds) {
  const n = {}, r = []; ds.forEach(q => n[q.u] = (n[q.u] || 0) + 1);
  Object.keys(n).sort((a, b) => (GIA[P.g][b] || 8) - (GIA[P.g][a] || 8)).forEach(u => r.push(u[0] === '+' ? 'một ' + L.TEN.vua[u[1]] + ' phong cấp' : (DEM[n[u]] || n[u]) + ' ' + L.TEN[P.g][u]));
  return noi(r);
}
const noi = r => r.length < 2 ? r.join('') : r.slice(0, -1).join(', ') + ' và ' + r[r.length - 1];
const hoa = t => t[0].toUpperCase() + t.slice(1);

/* điểm một dòng theo phía bên đi: chiếu hết được quy thành số rất lớn */
const diem = l => l.mate ? (l.mate > 0 ? 100000 - l.mate * 100 : -100000 - l.mate * 100) : l.cp;
const nguong = g => Math.max(70, 45 * Math.min(g, 6));

/* tìm quân của đối phương bị ghim vào vua sau nước đi mà trước đó chưa bị */
function biGhim(P, s) { // quân của bên s không rời được đường vì hở vua
  const D = P.s === s ? P : dao(P), r = new Map(); if (L.biChieu(D, s)) return r;
  const k = L.vuaO(D, s);
  D.b.forEach((q, i) => {
    if (L.ben(q) !== s || i === k) return;
    const N = Object.assign({}, D, { b: D.b.slice() }); N.b[i] = '';
    const ai = L.aiNham(N, k, L.doi(s)).filter(f => !(laVua(N, f))); if (ai.length) r.set(i, ai[0]);
  });
  return r;
}

/* may.xem(fen, {ms, multi, chi:[uci]}) -> [{cp|mate, pv:[uci], sau}] */
async function giaiThich(may, P, dong, ctx) {
  ctx = ctx || {};
  const S = P.s, D = L.doi(S), ta = L.tenBen(P, S), dich = L.tenBen(P, D), m = L.tuUci(P, dong.pv[0]);
  const A = L.di(P, m), E = diem(dong), f = [], q = P.b[m.f].toUpperCase(), ten = L.TEN[P.g][q], VUA = L.TEN[P.g].K, kh = (T, n) => L.kyHieu(T, n);
  const them = (k, t, o, d) => f.push({ k, t, o: o || [], d: d || {} });
  const het = L.ketThuc(A), ms = ctx.ms || 70;
  const nuocDich = L.nuoc(A), chieu = L.biChieu(A, D);

  if (het) {
    if (het.loai === 'het') { them('het', `Chiếu hết. ${dich} không còn nước nào thoát.`, L.aiNham(A, L.vuaO(A, D), S).concat(L.vuaO(A, D))); return f; }
    if (het.loai === 'bi') { them('bi', `${dich} hết nước đi, theo luật cờ tướng là thua.`, [L.vuaO(A, D)]); return f; }
    them('hoa', `${het.vi}, ván cờ hòa.`, []); return f;
  }

  /* ---- 1. Chiếu hết theo diễn biến ---- */
  if (dong.mate > 0) {
    const d = await noiDai(may, P, dong); let Z = P; for (const u of dong.pv) Z = L.di(Z, L.tuUci(Z, u));
    if (d && L.ketThuc(Z).loai === 'bi') them('mate', `Sau ${dong.mate} nước thì ${dich} hết nước đi và thua, đỡ cách nào cũng không kịp.`, [L.vuaO(A, D)], { n: dong.mate, du: d }); else
    them('mate', `Dẫn tới chiếu hết sau ${dong.mate} nước, ${dich} đỡ cách nào cũng không kịp.`, [L.vuaO(A, D)], { n: dong.mate, du: d });
  } else if (dong.mate < 0) them('thuahet', `${ta} không tránh được chiếu hết. Nước này kéo dài được lâu nhất.`, [L.vuaO(P, S)], { n: dong.mate });

  /* ---- 2. Chiếu ---- */
  let batKem = null;
  if (chieu) {
    const kd = L.vuaO(A, D), ai = L.aiNham(A, kd, S), chinh = ai.includes(m.t);
    if (ai.length > 1) them('chieudoi', P.g === 'vua' ? `Chiếu đôi, ${dich} buộc phải chạy ${VUA}.` : 'Hai quân cùng chiếu một lúc.', ai.concat(kd));
    else if (!chinh) them('chieumo', `${ten} đi ra để ${goi(A, ai[0], 1)} chiếu.`, [ai[0], kd]);
    /* nước nào của đối phương cũng để mất quân đang bị bắt kèm */
    const muc = L.nham(A, m.t).filter(i => L.ben(A.b[i]) === D && i !== kd);
    let chung = null;
    for (const r of nuocDich) {
      const N = L.di(A, r), x = new Map(dsLoi(N).filter(v => muc.includes(v.o) && v.m.f === m.t).map(v => [v.o, v.g]));
      if (chung) { for (const [k, v] of chung) if (!x.has(k)) chung.delete(k); else chung.set(k, Math.min(v, x.get(k))); } else chung = x;
      if (!chung.size) break;
    }
    if (chung && chung.size) {
      const [o, g] = [...chung].sort((a, b) => b[1] - a[1])[0];
      if (dong.mate > 0 ? false : E >= (luc(P, S) + 0.4 * g) * 100) { batKem = o; them('chieubat', `Vừa chiếu vừa bắt ${goi(A, o)}. ${dich} lo đỡ chiếu thì mất quân đó.`, [m.t, kd, o], { o, g }); }
    }
    if (nuocDich.length === 1) them('mottraloi', `${dich} chỉ còn một nước đỡ là ${kh(A, nuocDich[0])}.`, [nuocDich[0].f, nuocDich[0].t]);
    else if (!f.some(x => /^chieu/.test(x.k))) them('chieu', `Chiếu ${VUA} ${dich}.`, [ai[0], kd]);
  }

  /* ---- 3. Đang bị chiếu thì đỡ thế nào ---- */
  if (L.biChieu(P, S)) {
    const ai = L.aiNham(P, L.vuaO(P, S), D), so = L.nuoc(P).length;
    const c = q === 'K' ? (laAn(P, m) ? `${VUA} ăn luôn ${goi(P, m.t)} để thoát chiếu` : `Chạy ${VUA} khỏi nước chiếu của ${goi(P, ai[0])}`)
      : ai.includes(m.t) ? `Ăn luôn quân đang chiếu là ${goi(P, m.t)}` : `Đỡ nước chiếu của ${goi(P, ai[0])}`;
    them('dochieu', c + (so === 1 ? '. Đây là nước đúng luật duy nhất.' : '.'), [m.t, ai[0]], { so });
  }

  /* ---- 4. Ăn quân ---- */
  let anRo = false;
  if (laAn(P, m) && !(L.biChieu(P, S) && f.some(x => x.k === 'dochieu' && /ăn/i.test(x.t)))) {
    const o = P.b[m.t] ? m.t : m.t + (S === 'w' ? -8 : 8), g = loiAn(P, m), lai = anLai(A, m.t), qa = loai(P, o), v = gia(P, o), vm = gia(P, m.f);
    const tra = ctx.truoc && ctx.truoc.an && ctx.truoc.t === m.t;
    const phan = dong.pv[1] ? L.tuUci(A, dong.pv[1]) : null, doiThat = phan && phan.t === m.t;
    if (tra && g > 0.3) { them('anlai', `Ăn lại ${goi(P, o)} vừa bắt quân của ${ta}.`, [o], { g }); anRo = true; }
    else if (!lai.length) { them('ankhong', `Ăn ${goi(P, o)}, không quân nào của ${dich} ăn lại được.`, [o], { g, o }); anRo = true; }
    else if (g >= 0.8 && E > (luc(P, S) + 0.3 * g) * 100 - 80) { them('anloi', `Ăn ${goi(P, o)}. ` + (vm > v + 0.4 ? `${dich} ăn lại thì còn mất thêm quân.` : vm < v - 0.4 ? `${dich} ăn lại thì ${ta} chỉ mất ${loai(P, m.f)}, vẫn lời.` : `${dich} ăn lại thì ${ta} vẫn hơn quân.`), [o], { g, o }); anRo = true; }
    else if (Math.abs(v - vm) < 0.8 && doiThat) them('doi', `Đổi ${loai(P, m.f)} lấy ${qa}.`, [o], { g });
    else if (g <= -0.8 && E > (luc(P, S) + g) * 100 + 150) {
      const p2 = doiThat && dong.pv[2] && L.tuUci(L.di(A, phan), dong.pv[2]);
      them('thi', `Thí ${ten} lấy ${qa}` + (p2 ? `: ${dich} ăn lại thì ${ta} đi ${kh(L.di(A, phan), p2)}.` : '.'), [m.t], { g });
    }
    else them('an', `Ăn ${goi(P, o)}.`, [o], { g });
  }

  else if (!'KP'.includes(q) && !L.biChieu(P, S) && E > -300) { // đi vào chỗ bị ăn mà vẫn là nước hay: thí quân
    const an = nuocDich.filter(r => r.t === m.t).map(r => ({ r, g: loiAn(A, r) })).sort((a, b) => b.g - a.g)[0];
    if (an && an.g >= 1.5 && E > (luc(P, S) - an.g) * 100 + 150) {
      const p1 = dong.pv[1] && L.tuUci(A, dong.pv[1]), B = p1 && p1.t === m.t ? L.di(A, p1) : null, p2 = B && dong.pv[2] && L.tuUci(B, dong.pv[2]);
      them('thiquan', p2 ? `Thí ${ten}: ${dich} ăn thì ${ta} đi ${kh(B, p2)}${dong.mate === 2 ? ', hết cờ' : ''}.` : `${ten} đứng vào chỗ bị ăn, nhưng ${dich} ăn thì cũng không hơn gì.`, [m.t, an.r.f], { g: an.g });
    }
  }

  /* ---- 5. Đỡ đòn đang bị dọa ---- */
  if (!L.biChieu(P, S) && !(dong.mate > 0)) {
    const O = dao(P), doa = dsLoi(O).filter(v => v.g >= 0.8);
    const [T] = await may.xem(L.fen(O), { ms });
    if (T && T.mate > 0) {
      const d = L.tuUci(O, T.pv[0]), con = L.tuUci(A, T.pv[0]);
      let sach = !con; if (con) { const [x] = await may.xem(L.fen(A), { ms: 220, chi: [T.pv[0]] }); sach = x && !(x.mate > 0) && -diem(x) >= E - 60; }
      if (sach && !chieu && !(dong.mate < 0)) them('dohet', T.mate === 1 ? `Chặn đòn ${kh(O, d)} chiếu hết mà ${dich} đang dọa.` : `Đỡ đòn chiếu hết mà ${dich} đang dọa, bắt đầu bằng ${kh(O, d)}.`, [d.f, d.t], { d: T.pv[0], n: T.mate });
    } else for (const v of doa.slice(0, 3)) {
      const u = L.uci(O, v.m), [x] = await may.xem(L.fen(O), { ms, chi: [u] }); // để mặc thì có mất thật không
      if (!x || diem(x) + E < nguong(v.g)) continue;
      const Z = goi(P, v.o, 1), kz = [v.o, v.m.f];
      if (m.f === v.o) {
        const conMat = nuocDich.some(r => r.t === m.t && laAn(A, r) && loiAn(A, r) >= 0.8);
        if (!conMat && !laAn(P, m)) them('chay', `${Z} đang bị ${goi(P, v.m.f)} dọa ăn, nước này kéo nó ra khỏi đó.`, kz, { d: u, o: v.o });
        break;
      }
      if (m.t === v.m.f) { them('anke', `Ăn luôn quân đang dọa ${Z} của ${ta}.`, kz, { d: u, o: v.o }); break; }
      if (chieu) continue;
      const ds = nuocDich.filter(r => r.t === v.o && laAn(A, r));
      if (ds.some(r => loiAn(A, r) >= 0.8)) continue;
      if (ds.length) { const [y] = await may.xem(L.fen(A), { ms, chi: [L.uci(A, ds[0])] }); if (!y || -diem(y) < E - 60) continue; }
      const con = ds.find(r => r.f === v.m.f);
      if (con) them('giu', `Giữ ${Z}: ${goi(P, v.m.f)} mà ăn thì bị ăn lại.`, kz.concat(m.t), { d: u, o: v.o });
      else if (biGhim(A, D).has(v.m.f)) them('ghimdo', `${hoa(goi(P, v.m.f))} không ăn ${Z} được nữa, vì đi thì hở ${VUA}.`, kz, { d: u, o: v.o });
      else if (!L.nham(A, v.m.f).includes(v.o)) them('chan', `Che cho ${Z}, ${goi(P, v.m.f)} không còn nhắm tới được.`, kz.concat(m.t), { d: u, o: v.o });
      break;
    }
  }

  /* ---- 6. Dọa gì tiếp theo ---- */
  if (!chieu && !(dong.mate)) {
    const N = dao(A), [T] = await may.xem(L.fen(N), { ms });
    if (T && T.mate > 0) {
      const d = L.tuUci(N, T.pv[0]);
      them('doahet', T.mate === 1 ? `Dọa ${kh(N, d)} chiếu hết ngay.` : `Dọa chiếu hết trong ${T.mate} nước, bắt đầu bằng ${kh(N, d)}.`, [d.f, d.t], { d: T.pv[0], n: T.mate });
    } else {
      const cu = new Map(dsLoi(P).map(v => [v.o, v.g])), moi = [];
      for (const v of dsLoi(N, m.t)) {
        if (cu.has(v.o) && cu.get(v.o) >= v.g - 0.3 || moi.length > 1) continue;
        const u = L.uci(N, v.m), [x] = await may.xem(L.fen(N), { ms, chi: [u] });
        if (dong.pv[1] && L.tuUci(A, dong.pv[1])?.t === v.m.f) continue; // quân đang dọa bị ăn mất ngay
        if (x && diem(x) - E >= nguong(v.g)) moi.push(Object.assign({ u }, v));
      }
      if (moi.length) {
        const tu = moi.filter(v => v.m.f === m.t);
        if (moi.length > 1 && tu.length === moi.length) them('doadoi', `Một mình ${ten} cùng lúc dọa ăn ${noi(moi.map(v => goi(A, v.o)))}.`, moi.map(v => v.o).concat(m.t), { ds: moi.map(v => v.u) });
        else {
          const x = moi[0], mo = x.m.f !== m.t;
          them('doaan', mo ? `Mở đường cho ${goi(A, x.m.f, 1)} dọa ăn ${goi(A, x.o)}.` : `Dọa ăn ${goi(A, x.o)}.`, [x.m.f, x.o], { ds: [x.u] });
          if (mo && L.nham(P, x.m.f).includes(x.o)) f[f.length - 1].t = `Dọa ăn ${goi(A, x.o)} bằng ${goi(A, x.m.f, 1)}.`;
        }
      }
    }
  }

  /* ---- 7. Ghim ---- */
  if (!chieu) {
    const cu = biGhim(P, D);
    for (const [i, ai] of biGhim(A, D)) if (!cu.has(i) && A.b[i].toUpperCase() !== 'P' && L.aiNham(A, i, S).length + 1) {
      const di2 = L.nuoc(dao(A).s === D ? dao(A) : A, i).length;
      them('ghim', P.g === 'vua' ? `Ghim ${goi(A, i)}: quân này đi thì hở ${VUA} cho ${goi(A, ai, 1)}.` : `${hoa(goi(A, i))} bị ghim, rời đi là ${VUA} bị ${goi(A, ai, 1)} chiếu.`, [i, ai, L.vuaO(A, D)], { i, ai, di2 }); break;
    }
  }

  /* ---- 8. Được mất theo diễn biến ---- */
  if (!dong.mate) {
    const x = duocMat(P, dong.pv);
    if (x && x.k > 1) {
      const hon = luc(P, S) + x.net, n = Math.ceil(x.k / 2);
      if (x.net >= 0.8 && E > -500 && E >= (hon > 0 ? hon * 40 : hon * 100 - 150) && !(anRo && n < 2)) {
        const da = f.find(y => (y.k === 'ankhong' || y.k === 'anloi' || y.k === 'anlai'));
        if (!(da && Math.abs(da.d.g - x.net) < 0.6) || x.mat.length) them('loi', cauDuocMat(P, x, ta, dich), [], { net: x.net, k: x.k });
      } else if (x.net <= -0.8 && Math.abs(E) < 800 && f.some(y => y.k === 'thi') === false && E <= (hon < 0 ? hon * 40 : hon * 100 + 150)) {
        them('lo', `${ta} vẫn mất ${keQuan(P, x.mat)}${x.duoc.length ? ', bù lại được ' + keQuan(P, x.duoc) : ''} theo diễn biến này.`, [], { net: x.net, k: x.k });
      }
    }
  }

  /* ---- 9. Việc nhỏ hơn, thấy ngay trên bàn ---- */
  const manh = f.filter(x => !['an', 'doi', 'chieu', 'mottraloi'].includes(x.k)).length;
  const biBat = dong.pv[1] && L.tuUci(A, dong.pv[1])?.t === m.t; // đi xong bị ăn ngay thì đừng khen chỗ đứng
  if (manh < 2 && !biBat && !(dong.mate < 0)) for (const x of viecNho(P, A, m, S, D, ta, dich, ten, q)) {
    if (f.length >= 3) break;
    if (x.k === 'moduong' && f.some(y => y.k === 'chieumo' || y.k === 'doaan') || x.k === 'nhamvao' && f.some(y => /^(doa|chieu|ghim|anlai|mate)/.test(y.k))) continue;
    if (x.k === 'ra' && f.some(y => y.k === 'giu')) x.t = x.t.replace(/, giữ .*/, '.');
    f.push(x);
  }
  if (!f.length) them('khong', 'Không có đòn ăn quân hay chiếu hết nào rõ ràng. Máy chọn nước này vì thế quân về sau, bạn xem diễn biến để thấy.', []);
  return f;
}

function viecNho(P, A, m, S, D, ta, dich, ten, q) {
  const r = [], them = (k, t, o, d) => r.push({ k, t, o: o || [], d: d || {} });
  const cung = L.nham(A, m.t);
  if (P.g === 'vua') {
    const y = S === 'w' ? m.t >> 3 : 7 - (m.t >> 3), cot = 'abcdefgh'[m.t & 7];
    const giua = [27, 28, 35, 36].filter(i => cung.includes(i) && L.ben(A.b[i]) !== S).map(i => L.ten(A, i));
    if (q === 'K' && Math.abs(m.t - m.f) === 2) them('nhapthanh', `Nhập thành: Vua rời khỏi giữa bàn, Xe sang ${L.ten(A, (m.t + m.f) / 2)}.`, [m.t, (m.t + m.f) / 2]);
    if (m.p) them('phongcap', `Tốt phong cấp thành ${L.TEN.vua[m.p.toUpperCase()]}.`, [m.t]);
    if (q === 'P') {
      const x = m.t & 7, tq = S === 'w' ? 'p' : 'P'; let thong = true;
      for (let c = Math.max(0, x - 1); c <= Math.min(7, x + 1); c++) for (let k = (m.t >> 3) + (S === 'w' ? 1 : -1); k > 0 && k < 7; k += S === 'w' ? 1 : -1) if (A.b[k * 8 + c] === tq) thong = false;
      if (thong && y >= 4 && y < 7) them('totthong', `Tốt ${L.ten(A, m.t)} là tốt thông, không còn Tốt Đen nào cản, còn ${7 - y} bước nữa là phong cấp.`.replace('Tốt Đen', 'Tốt ' + dich), [m.t], { y });
      else if ([27, 28, 35, 36].includes(m.t) && P.m < 15) them('giua', `Tốt đứng giữa bàn${giua.length ? ', kiểm soát ' + noi(giua) : ''}.`, [m.t]);
    }
    if ('NB'.includes(q) && (m.f >> 3) === (S === 'w' ? 0 : 7) && P.m < 20) them('ra', `Đưa ${ten} vào cuộc${giua.length ? ', nhắm tới ' + noi(giua) + ' ở giữa bàn' : ''}.`, [m.t]);
    if (q === 'R' && (m.t & 7) !== (m.f & 7)) {
      const c = []; for (let k = 0; k < 8; k++) c.push(A.b[k * 8 + (m.t & 7)]);
      if (!c.includes('P') && !c.includes('p')) them('cotmo', `Xe ra cột ${cot}, cột này không còn Tốt nào chắn.`, [m.t]);
      else if (!c.includes(S === 'w' ? 'P' : 'p')) them('cotnua', `Xe ra cột ${cot}, trước mặt không còn Tốt ${ta} chắn đường.`, [m.t]);
    }
  } else {
    if (q === 'P') { const y = (m.t / 9) | 0, qs = t => S === 'w' ? t >= 45 : t < 45; if (qs(m.t) && !qs(m.f)) them('quasong', 'Tốt qua sông, từ đây đi ngang được.', [m.t]); }
    if (q === 'C' && m.t % 9 === 4 && m.f % 9 !== 4) {
      const n = cung.find(i => i % 9 === 4 && L.ben(A.b[i]) === D);
      them('phaogiua', n !== undefined ? `Pháo vào lộ giữa, nhắm ${goi(A, n)}.` : 'Pháo vào lộ giữa.', [m.t].concat(n === undefined ? [] : n));
    }
    if (q === 'N' && ((m.f / 9) | 0) === (S === 'w' ? 0 : 9)) {
      const g = cung.filter(i => L.ben(A.b[i]) === S && A.b[i].toUpperCase() === 'P');
      them('ra', `Mã rời hàng cuối vào cuộc${g.length ? ', giữ ' + noi(g.map(i => goi(A, i, 1))) : ''}.`, [m.t].concat(g));
    }
    if ('BA'.includes(q)) { const g = cung.find(i => A.b[i] === A.b[m.t]); if (g !== undefined && !L.aiNham(P, g, S).some(i => P.b[i] === P.b[g])) them('lienhoan', `Hai ${ten} giữ nhau.`, [m.t, g]); }
    /* chặn chân mã */
    A.b.forEach((x, i) => {
      if (L.ben(x) !== D || x.toUpperCase() !== 'N' || r.some(z => z.k === 'chanma')) return;
      const a = L.nham(P, i).length, b = L.nham(A, i).length, ke = Math.abs(i - m.t) === 9 || Math.abs(i - m.t) === 1 && ((i / 9) | 0) === ((m.t / 9) | 0);
      if (ke && b <= a - 2) them('chanma', `Chặn chân ${goi(A, i)}.`, [m.t, i], { a, b });
    });
  }
  /* nhắm vào một quân mà trước đó chưa nhắm, dù quân ấy đang có quân khác giữ */
  if (!'PK'.includes(q) && !r.some(z => z.k === 'phaogiua')) {
    const cu = L.nham(P, m.f), n = cung.filter(i => L.ben(A.b[i]) === D && !laVua(A, i) && !cu.includes(i)).sort((a, b) => gia(A, b) - gia(A, a))[0];
    if (n !== undefined) them('nhamvao', `Nhắm vào ${goi(A, n)}${L.aiNham(A, n, D).length ? ', quân này đang có quân giữ' : ''}.`, [m.t, n]);
  }
  /* mở đường: quân khác (hoặc chính nó) có thêm nhiều ô đi */
  const tay = 'RBQC';
  if (tay.includes(q) && q !== 'C') { const a = L.nham(P, m.f).length, b = cung.length; if (b - a >= 5 && !r.length) them('rong', `${ten} được chỗ rộng hơn: trước nhắm ${a} ô, giờ ${b} ô.`, [m.t], { a, b }); }
  let mo = null;
  P.b.forEach((x, i) => { if (i === m.f || i === m.t || L.ben(x) !== S || !(P.g === 'vua' ? 'RBQ' : 'R').includes(x.toUpperCase())) return; const c = L.nham(A, i).length - L.nham(P, i).length; if (c >= 3 && (!mo || c > mo.c)) mo = { i, c }; });
  if (mo && A.b[mo.i] === P.b[mo.i]) them('moduong', `Mở đường cho ${goi(A, mo.i, 1)}, thêm ${mo.c} ô để đi.`, [mo.i], mo);
  return r;
}

/* kéo dài diễn biến chiếu hết cho tới nước cuối, vì máy đôi khi trả về dòng bị cụt */
async function noiDai(may, P, dong) {
  for (let v = 0; v < 6; v++) {
    let N = P, i = 0; for (; i < dong.pv.length; i++) { const m = L.tuUci(N, dong.pv[i]); if (!m) { dong.pv.length = i; break; } N = L.di(N, m); }
    const k = L.ketThuc(N); if (k) return k.loai !== 'hoa';
    if (dong.pv.length > 60) return false;
    const [x] = await may.xem(L.fen(N), { ms: 250 }); if (!x || !x.pv.length) return false;
    dong.pv.push(...x.pv);
  }
  return false;
}

/* diễn biến ngắn quá thì nhờ máy đi tiếp cho đủ xem */
async function noiThem(may, dong, P) {
  let N = P, n = 0; for (const u of dong.pv) { const m = L.tuUci(N, u); if (!m) { dong.pv.length = n; break; } N = L.di(N, m); n++; }
  for (let v = 0; v < 3 && dong.pv.length < 7 && !L.ketThuc(N); v++) { const [x] = await may.xem(L.fen(N), { ms: 200 }); if (!x) break; for (const u of x.pv) { const m = L.tuUci(N, u); if (!m) break; N = L.di(N, m); dong.pv.push(u); } }
}

/* Câu so với các nước khác. dongs[0] là nước hay nhất */
function soSanh(P, dongs) {
  if (dongs.length < 2) return null;
  const [a, b] = dongs, S = P.s, d = diem(a) - diem(b), mb = L.tuUci(P, b.pv[0]), dich = L.tenBen(P, L.doi(S)), kb = L.kyHieu(P, mb);
  if (a.mate > 0 && b.mate > 0) return { k: 'nhieu', t: `${kb} cũng ${P.g === 'vua' ? 'dẫn tới chiếu hết' : 'thắng'}${b.mate > a.mate ? ', chậm hơn' : ''}.`, o: [mb.f, mb.t], d: {} };
  if (Math.abs(a.cp) > 600 && Math.abs(b.cp) > 600 && a.cp * b.cp > 0) return null;
  if (a.mate < 0 || d < 25 && Math.abs(a.cp) > 300) return null;
  if (d < 25) return { k: 'ngang', t: `${kb} gần như ngang nước này, chọn nước nào cũng được.`, o: [mb.f, mb.t], d: { d } };
  if (d < 130) return null;
  const v = viSaoKem(P, b);
  return { k: 'duynhat', t: v ? `Đi nước khác thì kém hẳn, như ${kb} thì ${v.t}.` : `Các nước khác đều kém hẳn, nước tốt thứ hai là ${kb}.`, o: v ? v.o : [mb.f, mb.t], d: Object.assign({ d }, v ? v.d : {}) };
}
/* nước m trong dòng này bị đáp trả thế nào */
function viSaoKem(P, dong) {
  const m = L.tuUci(P, dong.pv[0]), A = L.di(P, m), dich = L.tenBen(P, A.s);
  if (dong.mate < 0) return { t: `${dich} chiếu hết sau ${-dong.mate} nước`, o: [L.vuaO(A, P.s)], d: { mate: dong.mate } };
  const r = dong.pv[1] && L.tuUci(A, dong.pv[1]); if (!r) return null;
  const x = duocMat(P, dong.pv);
  if (laAn(A, r)) {
    const g = loiAn(A, r), truoc = gia(P, m.t);
    if (g - truoc >= 0.8 && (!x || x.net <= -0.8)) { const o = A.b[r.t] ? r.t : r.t + (A.s === 'w' ? -8 : 8); return { t: `${dich} đi ${L.kyHieu(A, r)}, ăn ${goi(A, o).replace(/ của \S+$/, '')}` + (anLai(L.di(A, r), r.t).length ? '' : ' mà không bị ăn lại'), o: [r.f, r.t], d: { r: dong.pv[1], g } }; }
  }
  if (x && x.net <= -0.8 && x.mat.length) return { t: `${dich} đáp ${L.kyHieu(A, r)}, đi tiếp thì ${L.tenBen(P, P.s)} mất ${keQuan(P, x.mat)}${x.duoc.length ? ', chỉ được ' + keQuan(P, x.duoc) : ''}`, o: [r.f, r.t], d: { net: x.net } };
  return null;
}
/* Lời chấm nước người dùng vừa đi: tot là dòng hay nhất ở thế trước, that là dòng của nước đã đi */
function chamNuoc(P, tot, that) {
  const d = diem(tot) - diem(that), kt = L.kyHieu(P, L.tuUci(P, tot.pv[0])), ta = L.tenBen(P, P.s), dich = L.tenBen(P, L.doi(P.s));
  if (tot.pv[0] === that.pv[0]) return { k: 'hay', t: 'Đúng nước máy chọn.', o: [] };
  if (that.mate > 0) return { k: 'hay', t: 'Vẫn dẫn tới chiếu hết.', o: [] };
  if (tot.mate > 0) return { k: 'lo', t: `Bỏ lỡ đòn chiếu hết trong ${tot.mate} nước, bắt đầu bằng ${kt}.`, o: [], d: { d } };
  if (d < 30) return { k: 'hay', t: `Tốt, gần như ngang nước máy chọn là ${kt}.`, o: [], d: { d } };
  if (d < 90) return { k: 'duoc', t: `Đi được, nhưng ${kt} tốt hơn một chút.`, o: [], d: { d } };
  const v = viSaoKem(P, that);
  return { k: d < 200 ? 'kem' : 'hong', t: `${d < 200 ? 'Nước này kém' : 'Nước này hỏng'}: ${v ? v.t : `thế cờ lùi hẳn so với ${kt}`}. ${v ? `Nên đi ${kt}.` : ''}`.trim(), o: v ? v.o : [], d: Object.assign({ d }, v ? v.d : {}) };
}
/* chấm thế cờ bằng lời; e: điểm phía bên đi */
function theCo(P, dong) {
  const S = P.s, A = L.tenBen(P, S), B = L.tenBen(P, L.doi(S));
  if (dong.mate) return `${dong.mate > 0 ? A : B} ${P.g === 'vua' ? 'chiếu hết' : 'thắng'} sau ${Math.abs(dong.mate)} nước`;
  const c = Math.abs(dong.cp), ai = dong.cp > 0 ? A : B;
  return c < 40 ? 'Hai bên cân bằng' : c < 110 ? `${ai} nhỉnh hơn` : c < 300 ? `${ai} hơn rõ` : `${ai} thắng thế`;
}
root.GiaiThich = { giaiThich, soSanh, chamNuoc, theCo, diem, loiAn, dsLoi, duocMat, goi, luc, noiDai, noiThem, gia, viSaoKem };
if (typeof module !== 'undefined') module.exports = root.GiaiThich;
})(typeof self !== 'undefined' ? self : globalThis);
