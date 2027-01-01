/* Phần giao diện: bàn cờ, ván đang đi, gợi ý, diễn biến, bày thế, dán ván */
{
const L = self.Luat, G = self.GiaiThich, $ = i => document.getElementById(i);
const TOI = 'vi-sao-nuoc-nay';
const chuoi = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* thế mẫu: ghi bằng nước đi hoặc FEN, kiểm trong kiem-thu/ */
const MAU = {
  vua: [
    ['Morphy thí Hậu, Paris 1858', 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 0-0-0 Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7'],
    ['Khai cuộc Ý', 'e4 e5 Nf3 Nc6 Bc4'],
    ['Bẫy Légal', 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6'],
    ['Mã nhảy vào f7', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5'],
    ['Mã chĩa đôi', 'r3k2r/ppp2ppp/8/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1'],
    ['Tốt nào phong cấp trước', '8/5k2/8/1P4p1/8/8/2K5/8 w - - 0 1']
  ],
  tuong: [
    ['Tham Tốt giữa mất Pháo', 'P2-5 M2.3 P5.4'],
    ['Pháo đầu gặp bình phong Mã', 'P2-5 M8.7 M2.3 M2.3 X1-2 X9-8'],
    ['Thuận Pháo', 'P2-5 P8-5 M2.3 M8.7 X1-2'],
    ['Trùng Pháo', '2bakab2/9/9/9/9/4C4/9/1C7/9/4K4 w - - 0 1'],
    ['Xe Mã phối hợp', '3aka3/9/4b4/4N4/9/9/9/9/4A4/3RK4 w - - 0 1'],
    ['Hết nước đi là thua', '3k5/9/2P6/9/9/9/9/9/9/4K4 w - - 0 1']
  ]
};

/* ---------- trạng thái ---------- */
let v = { g: 'vua', fen: L.DAU.vua, ds: [], vt: 0, x: false }; // ds: nước dạng uci; vt: đang đứng ở nước thứ mấy
const cat = { vua: null, tuong: null };
let chuViet = false, dap = false, cam = -1, xt = null, bay = null, dan = null, dong = 0, luot = 0, nhan = null, hop = '';
const may = {}, nho = new Map();

const theO = k => { let P = L.tuFen(v.g, v.fen), t = null; for (let i = 0; i < k; i++) { const m = L.tuUci(P, v.ds[i]); t = { t: m.t, an: P.b[m.t] !== '', f: m.f }; P = L.di(P, m); } return { P, truoc: t }; };
let nay = theO(0);
const luu = () => { cat[v.g] = v; try { localStorage.setItem(TOI, JSON.stringify({ v, cat, chuViet, dap })); } catch (e) {} };
const khoa = (P, t) => P.g + L.fen(P) + (t && t.an ? '*' + t.t : '');

/* ---------- vẽ quân ---------- */
const HV = { K: 'Tg', A: 'S', B: 'T', N: 'M', R: 'X', C: 'P', P: 'B' };
function hinh(q) {
  if (v.g === 'vua') return `<svg viewBox="0 0 45 45">${self.QUAN_VUA[q]}</svg>`;
  const t = L.trang(q), m = t ? '#a5281b' : '#1d2b26';
  const chu = chuViet ? `<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="Phudu,'Alegreya Sans',sans-serif" font-weight="700" font-size="${q.toUpperCase() === 'K' ? 40 : 50}" fill="${m}">${HV[q.toUpperCase()]}</text>`
    : `<path transform="translate(20 20) scale(.06)" d="${self.CHU_HAN[q]}" fill="${m}"/>`;
  return `<svg viewBox="0 0 100 100"><ellipse cx="51.5" cy="55" rx="45.5" ry="44" fill="#0005"/><circle cx="50" cy="51.5" r="45" fill="#8d6231"/><circle cx="50" cy="49" r="45" fill="#dcb274"/><path d="M12 33Q50 23 88 33M7 45Q50 36 93 45M7 59Q50 52 93 59M14 74Q50 68 86 74" stroke="#c99a58" stroke-width="1.6" fill="none"/><circle cx="50" cy="49" r="37.5" fill="none" stroke="${m}" stroke-width="2.6"/>${chu}</svg>`;
}
let quan = []; // {q, i, e}
const viTri = i => { const w = nay.P.w, h = nay.P.h, x = i % w, y = (i / w) | 0; return v.x ? [w - 1 - x, y] : [x, h - 1 - y]; };
const datCho = (e, i) => { const [x, y] = viTri(i); e.style.transform = `translate(${x * 100}%,${y * 100}%)`; };
function veQuan(b, lamLai) {
  if (lamLai) { $('quan').textContent = ''; quan = []; }
  const can = b.map((q, i) => ({ q, i })).filter(z => z.q), giu = [];
  for (const c of can) { const k = quan.findIndex(z => z.i === c.i && z.q === c.q); if (k >= 0) { giu.push(quan[k]); quan.splice(k, 1); c.xong = 1; } }
  for (const c of can) if (!c.xong) {
    let k = quan.findIndex(z => z.q === c.q), z;
    if (k >= 0) { z = quan[k]; quan.splice(k, 1); z.i = c.i; } else { z = { q: c.q, i: c.i, e: document.createElement('div') }; z.e.innerHTML = hinh(c.q); $('quan').append(z.e); }
    giu.push(z);
  }
  quan.forEach(z => z.e.remove()); quan = giu; quan.forEach(z => datCho(z.e, z.i));
}
const banHien = () => bay ? bay : xt ? xt.the[xt.k] : nay.P;

/* ---------- mũi tên, ô được đánh dấu ---------- */
function veDau() {
  const P = banHien(), s = []; const tam = i => { const [x, y] = viTri(i); return [x + 0.5, y + 0.5]; };
  const ten = (m, mau, day, so) => {
    const [a, b] = tam(m.f), [c, d] = tam(m.t), l = Math.hypot(c - a, d - b), ux = (c - a) / l, uy = (d - b) / l, r = v.g === 'vua' ? 0.18 : 0.4, p = 0.34 * day + 0.12, e = l - 0.1;
    const x0 = a + ux * r, y0 = b + uy * r, x1 = a + ux * (e - p), y1 = b + uy * (e - p), n = 0.085 * day, k = 0.21 * day;
    s.push(`<path d="M${x0 - uy * n} ${y0 + ux * n}L${x1 - uy * n} ${y1 + ux * n}L${x1 - uy * k} ${y1 + ux * k}L${a + ux * e} ${b + uy * e}L${x1 + uy * k} ${y1 - ux * k}L${x1 + uy * n} ${y1 - ux * n}L${x0 + uy * n} ${y0 - ux * n}Z" fill="${mau}" fill-opacity=".9" stroke="#fff" stroke-width=".035" stroke-linejoin="round"/>`);
    if (so) s.push(`<circle cx="${x0 + ux * 0.1}" cy="${y0 + uy * 0.1}" r=".17" fill="#fff"/><text x="${x0 + ux * 0.1}" y="${y0 + uy * 0.1}" font-size=".26" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${mau}">${so}</text>`);
  };
  const o = (i, mau) => { const [x, y] = viTri(i); s.push(v.g === 'vua' ? `<rect x="${x + 0.035}" y="${y + 0.035}" width=".93" height=".93" fill="none" stroke="#fff" stroke-width=".11"/><rect x="${x + 0.035}" y="${y + 0.035}" width=".93" height=".93" fill="none" stroke="${mau}" stroke-width=".07"/>` : `<circle cx="${x + 0.5}" cy="${y + 0.5}" r=".485" fill="none" stroke="#fff" stroke-width=".1"/><circle cx="${x + 0.5}" cy="${y + 0.5}" r=".485" fill="none" stroke="${mau}" stroke-width=".06"/>`); };
  const cu = xt ? (xt.k ? xt.nuoc[xt.k - 1] : null) : bay ? null : nay.truoc;
  if (cu) { o(cu.f, '#c98a12'); o(cu.t, '#c98a12'); }
  if (!bay && !xt && !hop) {
    const kq = nho.get(khoa(nay.P, nay.truoc));
    if (nhan) nhan.forEach(i => o(i, '#b3261a'));
    if (kq && cam < 0) { const m = L.tuUci(P, kq.d[Math.min(dong, kq.d.length - 1)].pv[0]); if (m) ten(m, '#1d4e9e', 1); }
  }
  $('ve').setAttribute('viewBox', `0 0 ${P.w} ${P.h}`); $('ve').innerHTML = s.join('');
}

/* ---------- lưới ô để chạm và cho bàn phím ---------- */
function dungO() {
  const { w, h } = nay.P; let t = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = v.x ? y * w + w - 1 - x : (h - 1 - y) * w + x; t += `<button data-i="${i}" tabindex="-1"></button>`; }
  $('o').innerHTML = t;
}
function veO() {
  const P = banHien(), di = cam >= 0 && !bay && !xt ? new Set(L.nuoc(P, cam).map(m => m.t)) : new Set();
  let dau = null;
  for (const e of $('o').children) {
    const i = +e.dataset.i, q = P.b[i];
    e.className = i === cam ? 'cam' : di.has(i) ? (q ? 'an2' : 'di') : '';
    e.setAttribute('aria-label', (v.g === 'vua' ? L.ten(P, i) : `lộ ${9 - i % 9} hàng ${((i / 9) | 0) + 1}`) + (q ? `, ${L.TEN[v.g][q.toUpperCase()]} ${L.tenBen(P, L.ben(q))}` : ', trống'));
    e.style.cursor = q || di.has(i) ? 'pointer' : 'default'; e.tabIndex = -1; if (!dau && (i === cam || q && L.ben(q) === P.s)) dau = e;
  }
  (dau || $('o').firstChild).tabIndex = 0;
}
function datBan(lamLai) {
  const P = nay.P, k = $('khung'), le = v.g === 'vua' ? [0.3, 0.3] : [0.12, 0.34];
  if (lamLai) {
    const W = P.w + 2 * le[0], H = P.h + 2 * le[1], cao = innerWidth >= 900 ? innerHeight - 217 - $('dau').offsetHeight : 1e9, rong = Math.min(cao * W / H, 760);
    document.documentElement.style.setProperty('--rong', rong + 'px');
    k.style.setProperty('--ti', W / H); k.style.setProperty('--le-x', le[0] / W * 100 + '%'); k.style.setProperty('--le-y', le[1] / H * 100 + '%');
    k.style.setProperty('--w', P.w); k.style.setProperty('--h', P.h);
    dungO(); self.MatBan.veBan($('mat'), v.g, v.x, toiMau(), le);
  }
  veQuan(banHien().b, lamLai); veDau(); veO();
}
const toiMau = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };

/* ---------- đi quân ---------- */
function chamO(i) {
  if (bay) return datQuan(i);
  if (xt) { veVe(); return; }
  if (hop === 'dan') return;
  const P = nay.P;
  if (cam >= 0) {
    const ds = L.nuoc(P, cam).filter(m => m.t === i);
    if (ds.length > 1) return hoiPhong(ds);
    if (ds.length) return diNuoc(ds[0]);
  }
  cam = cam !== i && P.b[i] && L.ben(P.b[i]) === P.s ? i : -1; veO(); veDau();
}
function hoiPhong(ds) {
  const p = $('phong'); p.hidden = false; p.innerHTML = '';
  for (const m of ds) { const b = document.createElement('button'); b.innerHTML = hinh(nay.P.s === 'w' ? m.p.toUpperCase() : m.p); b.setAttribute('aria-label', 'Phong ' + L.TEN.vua[m.p.toUpperCase()]); b.onclick = () => { p.hidden = true; diNuoc(m); }; p.append(b); }
  p.onclick = e => { if (e.target === p) { p.hidden = true; cam = -1; veO(); veDau(); } }; p.firstChild.focus();
}
function diNuoc(m) {
  v.ds = v.ds.slice(0, v.vt); v.ds.push(L.uci(nay.P, m)); v.vt++; vaoThe();
}
function vaoThe(lamLai) { cam = -1; xt = null; bay = null; hop = ''; dong = 0; nhan = null; dungChay(); nay = theO(v.vt); luu(); datBan(lamLai); veLoi(); phan(); }
// may: vị trí máy không tự đi. Mở thế mới thì máy chờ người đi trước, không đi thay người.
function moThe(fen, ds) { const n = (ds || []).length; v = { g: v.g, fen, ds: ds || [], vt: n, x: v.x, may: n }; vaoThe(true); }
const nhay = k => { if (k < 0 || k > v.ds.length) return; v.vt = k; vaoThe(); };

/* kéo thả */
let keo = null;
$('o').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || bay || xt || e.button) return; const i = +b.dataset.i, z = quan.find(q => q.i === i);
  if (!z || L.ben(z.q) !== nay.P.s) return; keo = { z, i, x: e.clientX, y: e.clientY, di: false };
});
addEventListener('pointermove', e => {
  if (!keo) return; const dx = e.clientX - keo.x, dy = e.clientY - keo.y;
  if (!keo.di && Math.hypot(dx, dy) < 7) return;
  if (!keo.di) { keo.di = true; cam = keo.i; veO(); veDau(); keo.z.e.classList.add('keo'); }
  const [x, y] = viTri(keo.i), r = keo.z.e.getBoundingClientRect(); keo.z.e.style.transform = `translate(${x * r.width + dx}px,${y * r.height + dy}px) scale(1.08)`;
});
let boBam = false;
const thaRa = e => {
  if (!keo) return; const k = keo; keo = null; if (!k.di) return;
  k.z.e.classList.remove('keo'); boBam = true; setTimeout(() => boBam = false, 0);
  const b = e.type === 'pointerup' && document.elementsFromPoint(e.clientX, e.clientY).find(q => q.dataset && q.dataset.i && q.parentNode === $('o'));
  datCho(k.z.e, k.i); if (b && +b.dataset.i !== k.i) chamO(+b.dataset.i);
  if (cam >= 0 && $('phong').hidden) { cam = -1; veO(); veDau(); }
};
addEventListener('pointerup', thaRa); addEventListener('pointercancel', thaRa);
$('o').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !boBam) chamO(+b.dataset.i); });
$('o').addEventListener('keydown', e => {
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -nay.P.w, ArrowDown: nay.P.w }[e.key]; if (!d) return;
  const a = [...$('o').children], k = a.indexOf(document.activeElement) + d; if (a[k]) { a.forEach(q => q.tabIndex = -1); a[k].tabIndex = 0; a[k].focus(); } e.preventDefault(); e.stopPropagation();
});

/* ---------- máy nghĩ ---------- */
let loiMay = '';
const phan = () => phanThe().catch(e => { if (e !== self.May.BO) console.error(e); });
async function phanThe() {
  const L0 = ++luot, P = nay.P, truoc = nay.truoc, k = khoa(P, truoc), g = v.g, con = () => L0 === luot, het = L.ketThuc(P);
  if (het) { await cham(con); return; }
  try {
    if (!may[g]) may[g] = new self.May(g);
    const M = may[g]; await M.san; if (!con()) return;
    let kq = nho.get(k);
    if (!kq || !kq.xong) {
      const f = L.fen(P); let d = await M.xem(f, { multi: 3, ms: 300, con }); if (!con()) return;
      kq = { d, y: [] }; nho.set(k, kq); veLoi(); veDau();
      d = await M.xem(f, { multi: 3, ms: 900, con }); if (d.length) kq.d = d; if (!con()) return;
      kq.xong = true;
    }
    await giai(con); await cham(con);
    if (con() && dap && v.vt === v.ds.length && v.vt && v.may !== v.vt) { v.may = v.vt + 1; v.mayDi = v.may + kq.d[0].pv[0]; const m = L.tuUci(P, kq.d[0].pv[0]); setTimeout(() => con() && !xt && !bay && !hop && diNuoc(m), 500); }
  } catch (e) { if (e !== self.May.BO && con()) { loiMay = 'Không mở được máy cờ trên trình duyệt này. Bạn vẫn đi quân và bày thế được, nhưng không có gợi ý.'; console.error(e); veLoi(); } }
}
async function giai(con) {
  const P = nay.P, kq = nho.get(khoa(P, nay.truoc)), i = dong; if (!kq || kq.y[i]) { veLoi(); return; }
  const hoi = { xem: (f, o) => may[P.g].xem(f, Object.assign({ con }, o)) };
  if (!kq.d[i].mate) await G.noiThem(hoi, kq.d[i], P);
  const y = await G.giaiThich(hoi, P, kq.d[i], { truoc: nay.truoc });
  kq.y[i] = y; if (i === 0) kq.s = G.soSanh(P, kq.d); if (con()) { veLoi(); veDau(); }
}
/* chấm nước vừa đi */
async function cham(con) {
  if (!v.vt) return; const { P, truoc } = theO(v.vt - 1), u = v.ds[v.vt - 1], c = 'cham' + khoa(P, truoc) + u;
  if (nho.has(c)) { veLoi(); return; }
  if (!may[v.g]) may[v.g] = new self.May(v.g);
  const M = may[v.g], kq = nho.get(khoa(P, truoc)), f = L.fen(P); let tot = kq && kq.xong ? kq.d[0] : (await M.xem(f, { ms: 600, con }))[0];
  let that = kq && kq.d.find(z => z.pv[0] === u) || tot.pv[0] === u && tot || (await M.xem(f, { ms: 500, chi: [u], con }))[0];
  if (!that || !tot) return; if (G.diem(that) > G.diem(tot)) tot = that;
  nho.set(c, G.chamNuoc(P, tot, that)); if (con()) veLoi();
}

/* ---------- lời bên cạnh bàn ---------- */
function docDai(P, m) {
  if (P.g === 'tuong') return L.kyHieu(P, m);
  const q = P.b[m.f].toUpperCase(), n = L.TEN.vua[q];
  if (q === 'K' && Math.abs(m.t - m.f) === 2) return m.t > m.f ? 'Nhập thành cánh Vua' : 'Nhập thành cánh Hậu';
  const e = P.b[m.t] ? L.TEN.vua[P.b[m.t].toUpperCase()] : m.t === P.ep && q === 'P' ? 'Tốt qua đường' : '';
  return `${n} ${L.ten(P, m.f)} ${e ? 'ăn ' + e : 'đi'} ${L.ten(P, m.t)}` + (m.p ? `, phong ${L.TEN.vua[m.p.toUpperCase()]}` : '');
}
const kemMay = (a, b) => { if (b.mate > 0) return `${v.g === 'vua' ? 'chiếu hết' : 'thắng'} sau ${b.mate} nước`; if (b.mate < 0) return `${v.g === 'vua' ? 'bị chiếu hết' : 'thua'} sau ${-b.mate} nước`; if (a.mate > 0) return 'kém hẳn'; const d = a.cp - b.cp; return d < 15 ? 'ngang' : d < 60 ? 'kém một chút' : d < 150 ? 'kém' : 'kém hẳn'; };
function veLoi() {
  const c = $('chinh'), P = nay.P; if (hop === 'dan') return; if (bay) return;
  $('lui').disabled = !v.vt && !xt; $('toi').disabled = v.vt >= v.ds.length && !(xt && xt.k < xt.nuoc.length);
  veBien();
  if (xt) return veXem();
  const het = L.ketThuc(P), kq = nho.get(khoa(P, nay.truoc)), di = `${L.tenBen(P, P.s)} đi`; let t = '';
  if (v.vt) {
    // máy vừa đáp thì vẫn giữ lời chấm nước của người, thêm nước máy đáp ở cuối
    const dapLai = v.mayDi === v.vt + v.ds[v.vt - 1] && v.vt > 1, n = v.vt - (dapLai ? 2 : 1);
    const { P: T, truoc } = theO(n), m = L.tuUci(T, v.ds[n]), k = nho.get('cham' + khoa(T, truoc) + v.ds[n]);
    let mayDi = ''; if (dapLai) { const Q = theO(n + 1).P; mayDi = ` ${L.tenBen(Q, Q.s)} đáp ${chuoi(L.kyHieu(Q, L.tuUci(Q, v.ds[n + 1]), 1))}.`; }
    if (k && !(het && k.k === 'hay')) t += `<p class="cham ${k.k}"><b>${dapLai ? 'Bạn' : L.tenBen(T, T.s)} vừa đi ${chuoi(L.kyHieu(T, m, 1))}.</b> ${chuoi(k.t)}${mayDi}</p>`;
  }
  if (het) { t += `<p class="the">Hết ván</p><h2>${het.loai === 'hoa' ? 'Hòa cờ' : L.tenBen(P, het.thang) + ' thắng'}</h2><p class="doc">${het.loai === 'het' ? L.tenBen(P, P.s) + ' bị chiếu hết.' : het.loai === 'bi' ? L.tenBen(P, P.s) + ' hết nước đi, theo luật cờ tướng là thua.' : het.vi + '.'}</p>`; c.innerHTML = t; return; }
  const lap = lapLai(); if (lap) t += `<p class="cham lo">${lap}</p>`;
  if (loiMay) { c.innerHTML = t + `<p class="the">${di}</p><p class="bao">${loiMay}</p>`; return; }
  if (!kq) { c.innerHTML = t + `<p class="the">${di}</p><h2>Đang nghĩ</h2><p class="cho">${may[v.g] && may[v.g].mo ? '' : 'Lần đầu mở trang cần tải máy cờ, chưa tới 2 MB.'}</p>`; return; }
  if (may[v.g]) may[v.g].mo = true;
  const i = Math.min(dong, kq.d.length - 1), d = kq.d[i], m = L.tuUci(P, d.pv[0]), y = kq.y[i];
  t += `<p class="the">${di}. ${chuoi(G.theCo(P, kq.d[0]))}.</p><h2>${chuoi(L.kyHieu(P, m, 1))}</h2><p class="doc">${chuoi(docDai(P, m))}${i ? `, ${kemMay(kq.d[0], d)} so với nước đầu` : ''}</p>`;
  if (y) {
    const ds = i === 0 && kq.s ? y.concat(kq.s) : y;
    t += '<ul class="vi">' + ds.map((x, n) => `<li><button data-vi="${n}" aria-pressed="${nhan && nhan === x.o ? 'true' : 'false'}" class="${/^(ngang|nhieu|duynhat|khong)$/.test(x.k) ? 'so' : ''}">${chuoi(x.t)}</button></li>`).join('') + '</ul>';
  } else t += '<p class="cho">Đang tìm lý do</p>';
  t += '<div class="lam"><button class="to" id="xem">Xem diễn biến</button><button class="vien" id="theo">Đi nước này</button></div>';
  if (kq.d.length > 1) t += '<h3>Nước khác</h3><ul class="khac">' + kq.d.map((z, n) => n === i ? '' : `<li><button data-dong="${n}"><b>${chuoi(L.kyHieu(P, L.tuUci(P, z.pv[0]), 1))}</b><span>${n === 0 ? 'nước máy chọn' : kemMay(kq.d[0], z)}</span></button></li>`).join('') + '</ul>';
  c.innerHTML = t;
}
function lapLai() {
  const dem = {}; let P = L.tuFen(v.g, v.fen), n = 0; const k = Q => L.fen(Q).split(' ').slice(0, 4).join(' ');
  dem[k(P)] = 1; for (let i = 0; i < v.vt; i++) { P = L.di(P, L.tuUci(P, v.ds[i])); n = dem[k(P)] = (dem[k(P)] || 0) + 1; }
  return n >= 3 ? (v.g === 'vua' ? 'Thế này đã lặp lại ba lần, một bên xin hòa là được hòa.' : 'Thế này đã lặp lại ba lần. Bên nào chiếu mãi hoặc đuổi bắt mãi thì phải đổi nước, không thì xử thua.') : '';
}
$('chinh').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const kq = nho.get(khoa(nay.P, nay.truoc));
  if (b.dataset.vi) { const ds = dong === 0 && kq.s ? kq.y[0].concat(kq.s) : kq.y[dong], x = ds[+b.dataset.vi]; nhan = nhan === x.o ? null : x.o; veDau(); veLoi(); }
  else if (b.dataset.dong) { dong = +b.dataset.dong; nhan = null; veLoi(); veDau(); const l = luot; giai(() => l === luot).catch(() => {}); }
  else if (b.id === 'xem') xemThu(); else if (b.id === 'theo') diNuoc(L.tuUci(nay.P, kq.d[dong].pv[0]));
  else if (b.dataset.k) { dungChay(); datK(+b.dataset.k); }
  else if (b.id === 've-the') veVe(); else if (b.id === 'chay') { xt.chay ? dungChay() : chay(); veLoi(); }
  else if (b.id === 'nhan-the') { const n = xt.uci.slice(0, xt.k); v.ds = v.ds.slice(0, v.vt).concat(n); v.vt += n.length; vaoThe(); }
});

/* ---------- xem trước diễn biến ---------- */
let hen = 0;
const dungChay = () => { clearTimeout(hen); if (xt) xt.chay = false; };
function xemThu() {
  const kq = nho.get(khoa(nay.P, nay.truoc)), d = kq.d[dong], n = d.mate > 0 ? 80 : 12; let P = nay.P; const the = [P], nuoc = [], uci = [], ten = [];
  for (const u of d.pv.slice(0, n)) { const m = L.tuUci(P, u); if (!m) break; ten.push(L.kyHieu(P, m)); nuoc.push(m); uci.push(u); P = L.di(P, m); the.push(P); }
  xt = { the, nuoc, uci, ten, k: 0 }; nhan = null; cam = -1; chay(); veLoi(); if (innerWidth < 900) $('khung').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function chay() { if (xt.k >= xt.nuoc.length) xt.k = 0; xt.chay = true; const b = () => { if (!xt || !xt.chay) return; datK(xt.k + 1); if (xt.k < xt.nuoc.length) hen = setTimeout(b, 1150); else { xt.chay = false; veLoi(); } }; hen = setTimeout(b, 350); }
function datK(k) { if (!xt) return; xt.k = Math.max(0, Math.min(k, xt.nuoc.length)); veQuan(xt.the[xt.k].b); veDau(); veO(); veLoi(); }
function veVe() { dungChay(); xt = null; datBan(); veLoi(); }
function veXem() {
  const P = nay.P, z = xt.the[xt.k], het = L.ketThuc(z), T = xt.k ? xt.the[xt.k - 1] : null, x = G.duocMat(P, xt.uci);
  const cuoi = xt.k === xt.nuoc.length, hon = !het && cuoi && x && Math.abs(x.net) >= 0.8 && x.k <= xt.k;
  const so = i => { const den = P.s === 'b', n = i + (den ? 1 : 0); return i === 0 || n % 2 === 0 ? (P.m + (n >> 1)) + '. ' + (i === 0 && den ? '… ' : '') : ''; };
  $('chinh').innerHTML = `<p class="the">Diễn biến máy dự tính, nước ${xt.k} trên ${xt.nuoc.length}</p><h2>${T ? chuoi(L.kyHieu(T, xt.nuoc[xt.k - 1], 1)) : 'Bắt đầu'}</h2><p class="doc">${T ? L.tenBen(T, T.s) + ' đi. ' + chuoi(docDai(T, xt.nuoc[xt.k - 1])) + '.' : L.tenBen(P, P.s) + ' đi trước.'}${het ? ` <b>${het.loai === 'hoa' ? 'Hòa cờ.' : L.tenBen(z, het.thang) + ' thắng.'}</b>` : ''}</p>` +
    `<ul class="dien">${xt.ten.map((t, i) => `<li><button data-k="${i + 1}" aria-current="${xt.k === i + 1}" class="${(P.s === 'b') !== (i % 2 === 1) ? 'd' : ''}">${so(i)}${chuoi(t)}</button></li>`).join('')}</ul>` +
    (hon ? `<p>Tới đây ${L.tenBen(P, P.s)} ${x.net > 0 ? 'hơn' : 'kém'} so với lúc đầu.</p>` : '') +
    `<div class="lam"><button class="to" id="chay">${xt.chay ? 'Dừng' : cuoi ? 'Chạy lại' : 'Chạy tiếp'}</button><button class="vien" id="ve-the">Về thế cũ</button>${xt.k && !xt.chay ? '<button class="vien" id="nhan-the">Chơi tiếp từ đây</button>' : ''}</div>`;
}

/* ---------- biên bản ván ---------- */
function veBien() {
  if (!v.ds.length) { $('bien').innerHTML = ''; return; }
  let P = L.tuFen(v.g, v.fen), t = '', mo = false; const den = P.s === 'b';
  v.ds.forEach((u, i) => {
    const m = L.tuUci(P, u), n = i + (den ? 1 : 0), nut = `<button data-n="${i + 1}" aria-current="${v.vt === i + 1 && !xt}">${chuoi(L.kyHieu(P, m))}</button>`;
    if (n % 2 === 0 || i === 0) { t += (mo ? '</li>' : '') + `<li><span>${P.m}</span>` + (n % 2 ? '<i></i>' : ''); mo = true; } t += nut; P = L.di(P, m);
  });
  $('bien').innerHTML = `<h3>Ván đang xem</h3><ol>${t}</li></ol>`;
}
$('bien').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) nhay(+b.dataset.n); });

/* ---------- bày thế ---------- */
function batBay() {
  dungChay(); xt = null; luot++; cam = -1; hop = 'bay'; bay = Object.assign({}, nay.P, { b: nay.P.b.slice(), ep: -1 }); bay.chon = ''; veQuan(bay.b); veDau(); veO(); veBay();
}
function datQuan(i) {
  if (bay.chon === '') { if (bay.nhac >= 0) { const q = bay.b[bay.nhac]; if (i !== bay.nhac) { bay.b[bay.nhac] = ''; bay.b[i] = q; } bay.nhac = -1; cam = -1; } else if (bay.b[i]) { bay.nhac = i; cam = i; } }
  else if (bay.chon === 'x') bay.b[i] = ''; else bay.b[i] = bay.b[i] === bay.chon ? '' : bay.chon;
  veQuan(bay.b); veDau(); veO(); veBay();
}
function veBay() {
  const loi = L.loiThe(bay) || (L.nuoc(bay).length ? '' : 'Bên đi trước không còn nước nào'), ds = L.QUAN[v.g];
  const khay = f => `<div class="khay" style="grid-template-columns:repeat(${ds.length},1fr)">${[...ds].map(k => f(k)).map(q => `<button data-q="${q}" aria-pressed="${bay.chon === q}" aria-label="${L.TEN[v.g][q.toUpperCase()]} ${L.tenBen(bay, L.ben(q))}">${hinh(q)}</button>`).join('')}</div>`;
  $('chinh').innerHTML = `<h2>Bày thế</h2><p class="doc">Chọn quân rồi chạm vào bàn để đặt. Bỏ chọn thì chạm quân trên bàn để dời.</p>${khay(k => k)}${khay(k => k.toLowerCase())}
  <div class="hang"><button data-b="x" aria-pressed="${bay.chon === 'x'}">Nhấc bỏ quân</button><button data-b="trong">Dọn hết</button><button data-b="dau">Thế ban đầu</button></div>
  <div class="hang" role="group" aria-label="Bên đi trước"><button data-b="w" aria-pressed="${bay.s === 'w'}">${L.tenBen(bay, 'w')} đi trước</button><button data-b="b" aria-pressed="${bay.s === 'b'}">Đen đi trước</button></div>
  <p class="bao">${chuoi(loi)}</p><div class="lam"><button class="to" data-b="xong" ${loi ? 'disabled style="opacity:.45"' : ''}>Dùng thế này</button><button class="vien" data-b="thoi">Thôi</button></div>`;
  $('bien').innerHTML = '';
}
$('chinh').addEventListener('click', e => {
  if (!bay) return; const b = e.target.closest('button'); if (!b) return; bay.nhac = -1; cam = -1;
  if (b.dataset.q) bay.chon = bay.chon === b.dataset.q ? '' : b.dataset.q;
  const k = b.dataset.b;
  if (k === 'x') bay.chon = bay.chon === 'x' ? '' : 'x';
  if (k === 'trong') bay.b = bay.b.map(q => q.toUpperCase() === 'K' ? q : '');
  if (k === 'dau') bay.b = L.tuFen(v.g, L.DAU[v.g]).b;
  if (k === 'w' || k === 'b') bay.s = k;
  if (k === 'xong') { const N = Object.assign({}, bay, { c: 'KQkq', n: 0, m: 1 }); if (v.g === 'tuong') N.c = ''; const f = L.fen(L.tuFen(v.g, L.fen(N))); $('mau').value = ''; return moThe(f); }
  if (k === 'thoi') return vaoThe(true);
  veQuan(bay.b); veDau(); veO(); veBay();
});

/* ---------- dán ván ---------- */
function batDan() {
  dungChay(); xt = null; bay = null; luot++; hop = 'dan'; cam = -1; datBan(); $('bien').innerHTML = '';
  $('chinh').innerHTML = `<h2>Dán ván</h2><p class="doc"><label for="van">Dán các nước đi hoặc mã FEN. Cờ vua đọc được Mf3 lẫn Nf3, cờ tướng đọc được P2-5 lẫn Pháo 2 bình 5.</label></p><textarea id="van" spellcheck="false" placeholder="${v.g === 'vua' ? '1. e4 e5 2. Mf3 Mc6' : '1. P2-5 M8.7 2. M2.3 X9-8'}"></textarea><p class="bao" id="bao" role="alert"></p><div class="lam"><button class="to" id="doc-van">Mở ván</button><button class="vien" id="thoi-van">Thôi</button></div>
  <h3>Mã thế cờ đang xem</h3><p style="overflow-wrap:anywhere;margin:0">${chuoi(L.fen(nay.P))}</p><div class="hang"><button id="chep">Chép mã</button></div>`;
  $('van').focus({ preventScroll: true }); if (innerWidth < 900) $('loi').scrollIntoView({ behavior: 'smooth' });
}
$('chinh').addEventListener('click', e => {
  const i = e.target.id; if (hop !== 'dan') return;
  if (i === 'thoi-van') vaoThe();
  if (i === 'chep') { const b = e.target; navigator.clipboard.writeText(L.fen(nay.P)).then(() => b.textContent = 'Đã chép', () => b.textContent = 'Không chép được, bạn bôi đen rồi chép tay'); }
  if (i === 'doc-van') docVao($('van').value);
});
function docVao(t) {
  t = t.trim(); const bao = x => $('bao').textContent = x; if (!t) return bao('Chưa có gì để đọc.');
  const f = /((?:[A-Za-z0-9]+\/){7,9}[A-Za-z0-9]+)(\s+[wbr](?:\s+[KQkq-]+)?(?:\s+[a-h1-8-]+)?(?:\s+\d+)?(?:\s+\d+)?)?/.exec(t), trongThe = f && !/\[FEN/i.test(t);
  const g = f ? (f[1].split('/').length === 10 ? 'tuong' : 'vua') : v.g;
  try {
    let fen, ds = [];
    if (trongThe) { const s = (f[2] || ' w').trim().replace(/^r/, 'w'); const P = L.tuFen(g, f[1] + ' ' + s); const loi = L.loiThe(P); if (loi) return bao(loi + '.'); fen = L.fen(P); }
    else { const r = L.docVan(g, t); if (r.loi) { const kia = g === 'vua' ? 'tuong' : 'vua', r2 = L.docVan(kia, t); if (!r2.loi && r2.ds.length) return doiCo(kia, r2); return bao(r.loi + '.'); } if (!r.ds.length && !f) return bao('Không thấy nước đi nào.'); return doiCo(g, r); }
    doiCo(g, { fen, ds });
  } catch (e) { bao(e.message + '.'); }
}
function doiCo(g, r) {
  let P = L.tuFen(g, r.fen); const u = r.ds.map(m => { const k = L.uci(P, m); P = L.di(P, m); return k; });
  if (g !== v.g) { luu(); v = { g, x: false }; } $('mau').innerHTML = dsMau(); $('mau').value = ''; tab(); moThe(L.fen(L.tuFen(g, r.fen)), u);
}

/* ---------- nút ---------- */
const dsMau = () => '<option value="">Thế mẫu</option>' + MAU[v.g].map((m, i) => `<option value="${i}">${m[0]}</option>`).join('');
function tab() { for (const b of $('chon').children) b.setAttribute('aria-selected', b.dataset.g === v.g); $('nhan-chu').hidden = v.g === 'vua'; document.body.dataset.g = v.g; }
function moMau(i) { const m = MAU[v.g][i], r = m[1].includes('/') ? { fen: m[1], ds: [] } : L.docVan(v.g, m[1]); let P = L.tuFen(v.g, r.fen); moThe(r.fen, r.ds.map(n => { const u = L.uci(P, n); P = L.di(P, n); return u; })); $('mau').value = i; }
$('chon').onclick = e => { const g = e.target.dataset.g; if (!g || g === v.g) return; luu(); loiMay = ''; if (cat[g]) { v = cat[g]; $('mau').innerHTML = dsMau(); tab(); vaoThe(true); } else { v = { g, fen: L.DAU[g], ds: [], vt: 0, x: false }; $('mau').innerHTML = dsMau(); tab(); nay = theO(0); moMau(0); } };
$('mau').onchange = e => { if (e.target.value !== '') moMau(+e.target.value); };
$('lui').onclick = () => { if (xt) { dungChay(); xt.k ? datK(xt.k - 1) : veVe(); } else nhay(v.vt - 1); };
$('toi').onclick = () => { if (xt) { dungChay(); datK(xt.k + 1); } else nhay(v.vt + 1); };
$('xoay').onclick = () => { v.x = !v.x; luu(); datBan(true); };
$('bay').onclick = () => bay ? vaoThe(true) : batBay();
$('dan').onclick = () => hop === 'dan' ? vaoThe() : batDan();
$('moi').onclick = () => { $('mau').value = ''; moThe(L.DAU[v.g]); };
// Bật lên thì máy chỉ đáp nếu nước cuối là của người; ở thế vừa mở, máy chờ người đi.
$('dap').onchange = e => { dap = e.target.checked; luu(); if (dap && v.vt) phan(); };
$('chu').onchange = e => { chuViet = e.target.checked; luu(); datBan(true); if (bay) veBay(); };
addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || bay || hop === 'dan') return; if (e.key === 'ArrowLeft') $('lui').click(); else if (e.key === 'ArrowRight') $('toi').click(); else if (e.key === 'Escape' && xt) veVe(); });

let cx = 0; const veLai = () => { clearTimeout(cx); cx = setTimeout(() => datBan(true), 120); }; let rongCu = innerWidth, caoCu = innerHeight;
addEventListener('resize', () => { if (innerWidth !== rongCu || innerWidth >= 900 && innerHeight !== caoCu) { rongCu = innerWidth; caoCu = innerHeight; veLai(); } });
const doiMau = () => { self.MatBan.nenDa($('da'), toiMau()); datBan(true); };
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', doiMau);
new MutationObserver(doiMau).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- mở trang ---------- */
let co = null; try { co = JSON.parse(localStorage.getItem(TOI)); } catch (e) {}
try { if (co && co.v) { chuViet = !!co.chuViet; dap = !!co.dap; Object.assign(cat, co.cat); v = co.v; if (v.may === undefined) v.may = v.vt; theO(v.vt); } else co = null; } catch (e) { co = null; v = { g: 'vua', fen: L.DAU.vua, ds: [], vt: 0, x: false }; }
$('chu').checked = chuViet; $('dap').checked = dap; $('mau').innerHTML = dsMau(); tab();
self.MatBan.nenDa($('da'), toiMau());
nay = theO(co ? v.vt : 0); if (co) vaoThe(true); else moMau(0);
document.fonts && document.fonts.ready.then(() => datBan(true));
}
