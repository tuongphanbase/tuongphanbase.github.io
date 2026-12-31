/* Nối mô phỏng với trang. */
{
  const $ = id => document.getElementById(id), vi = (n, d = 0) => n.toLocaleString('vi-VN', { maximumFractionDigits: d });
  const HOA = Ten.HOA, PHONG = 'Saira', BUI = 100, CAO_MIN = 30, CAO_MAX = 6000;
  const tao = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const l2 = n => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k; }; // hai chữ số có nghĩa
  const dai = nm => nm < 995 ? vi(l2(nm)) + ' nm' : vi(nm / 1000, nm < 9950 ? 1 : 0) + ' µm';
  const tuCao = nm => Math.round(1000 * Math.log(nm / CAO_MIN) / Math.log(CAO_MAX / CAO_MIN)), raCao = v => CAO_MIN * (CAO_MAX / CAO_MIN) ** (v / 1000);
  const s = { may: 4, cao: 104, nhin: 'khac', bui: [], buoc: 4, noi: 'Đài Loan', do: null };
  let X, m, r, vua = 0;

  /* Thợ chạy nền; nếu trình duyệt không cho thì tính ngay trên trang */
  let tho = null, stt = 0; const cho = new Map();
  try { tho = new Worker('ma/tho.js'); tho.onmessage = e => { const f = cho.get(e.data.id); cho.delete(e.data.id); f && f(e.data.I); };
    tho.onerror = () => { tho = null; for (const [, f] of cho) f(null); cho.clear(); }; } catch (e) { tho = null; }
  const tinh = async (mk, tiSo) => { const L = HOA / Math.min(tiSo, 8); let I = null;
    if (tho) I = await new Promise(ok => { const id = ++stt; cho.set(id, ok); tho.postMessage({ id, mat: mk.mat, W: mk.W, H: mk.H, L }); });
    else await new Promise(ok => setTimeout(ok));
    return X.dat(mk, I || Quang.anhQuang(mk.mat, mk.W, mk.H, L)); };
  const donVi = i => MAY[i].lam / MAY[i].na;

  /* ---- Hình lớn ---- */
  let banChay = false, banNua = false;
  async function veLai() { if (banChay) { banNua = true; return; } banChay = true;
    do { banNua = false; const mk = X.thaBui(m, s.bui, BUI / (s.cao / HOA)); const kq = await tinh(mk, s.cao / donVi(s.may)); if (!banNua) { r = kq; r.mk = mk; hien(); } } while (banNua);
    banChay = false; }
  function hien() { veAnh(); veDoc(); veCat(); }
  function khungNhin(cv) { const W = cv.clientWidth || 1200, H = cv.clientHeight || 360, d = Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2);
    const cw = Math.round(W * d), ch = Math.round(H * d); if (cv.width !== cw) cv.width = cw; if (cv.height !== ch) cv.height = ch; return { cw, ch, d }; }
  function truong(A, W, H, x0, y0, tl, cw, ch) { const F = new Float32Array(cw * ch);
    for (let j = 0; j < ch; j++) { const y = y0 + j / tl, iy = Math.floor(y); if (iy < 0 || iy >= H - 1) continue; const b = y - iy;
      for (let i = 0; i < cw; i++) { const x = x0 + i / tl, ix = Math.floor(x); if (ix < 0 || ix >= W - 1) continue; const a = x - ix, k = iy * W + ix;
        F[j * cw + i] = (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b; } }
    return F; }
  function veAnh() { const cv = $('anh'), { cw, ch, d } = khungNhin(cv), c = cv.getContext('2d');
    const rx = m.phai - m.trai + 36, ry = m.duoi - m.tren + 14, tl = Math.min(cw / rx, ch / ry), x0 = (m.trai + m.phai) / 2 - cw / tl / 2, y0 = (m.tren + m.duoi) / 2 - ch / tl / 2;
    const F = truong(s.nhin === 'mat' ? r.mk.mat : r.I, m.W, m.H, x0, y0, tl, cw, ch), im = c.createImageData(cw, ch), D = im.data;
    let mx = 0; for (const v of r.I) if (v > mx) mx = v;
    let g = 12345; const nhieu = () => (g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const k = j * cw + i, v = F[k]; let R, G, B;
      if (s.nhin === 'khac') { const gx = i + 1 < cw ? F[k + 1] - v : 0, gy = j + 1 < ch ? F[k + cw] - v : 0, gr = Math.hypot(gx, gy) + 1e-7, kc = (v - r.ng) / gr; // khoảng cách tới mép, theo điểm ảnh
        const mep = Math.exp(-Math.abs(kc) / (2.6 * d)), nen = kc > 0 ? 46 : 138; R = G = B = nen + (238 - nen) * mep + nhieu() * 26; }
      else if (s.nhin === 'sang') { const t = Math.min(1, v / mx); R = 255 * t ** 1.9; G = 235 * t ** 3; B = 40 + 215 * Math.min(1, t * 1.25); }
      else R = G = B = 20 + 230 * v;
      const q = k * 4; D[q] = R; D[q + 1] = G; D[q + 2] = B; D[q + 3] = 255; }
    c.putImageData(im, 0, 0);
    const nm = tl * HOA / s.cao; // điểm ảnh trên mỗi nanomet
    const dv = BUI * nm; c.font = 600 + ' ' + 14 * d + 'px ' + PHONG; c.lineWidth = 2 * d;
    if (dv > 5 * d && dv < ch * 0.62) { const x = cw - dv / 2 - 16 * d, y = ch - dv / 2 - 14 * d; c.strokeStyle = c.fillStyle = s.nhin === 'khac' ? '#111' : '#fff'; c.beginPath(); c.arc(x, y, dv / 2, 0, 7); c.stroke();
      c.textAlign = 'right'; c.textBaseline = 'middle'; const chu = cw / d < 560 ? 'virus corona' : 'một virus corona, khoảng 100 nm'; c.lineJoin = 'round'; c.fillText(chu, x - dv / 2 - 8 * d, ch - 22 * d); }
    let vach = 1; for (const b of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) if (b * nm / d <= 130) vach = b;
    $('vach').style.width = vach * nm / d + 'px'; $('tin-thuoc').textContent = vach < 1000 ? vach + ' nm' : vach / 1000 + ' µm';
    const y = MAY[s.may]; $('tin-may').textContent = 'ASML ' + y.may + ', bước sóng ' + vi(y.lam, 1) + ' nm, khẩu độ ' + vi(y.na, 2);
    $('tin-cao').textContent = 'Chữ hoa cao ' + dai(s.cao); $('tin-dai').textContent = 'Khoảng ' + vi(l2(Math.floor(90000 / (m.rong * s.cao)) || 1)) + ' cái tên nối nhau qua một sợi tóc';
    if (m.rong * s.cao > 90000) $('tin-dai').textContent = ''; $('cao-so').textContent = dai(s.cao); }
  function veDoc() { const goc = [...m.ten], ra = r.kq, bo = Doc.boDau, p = $('doc-lai'); p.textContent = ''; const doi = []; let hong = 0, tong = 0;
    goc.forEach((c, i) => { const k = ra[i].c, e = document.createElement('span'); e.textContent = k; if (c !== ' ') { tong++; if (k !== c) { const chiDau = bo(k) === bo(c); e.className = k === '□' ? 'mat' : 'hong'; if (chiDau) doi.push(c + ' thành ' + k); else hong++; } } p.append(e); });
    $('phan-xet').textContent = (s.bui.length ? s.bui.length + ' hạt bụi đang chắn sáng. ' : '') + (hong ? (hong === tong ? 'Không còn chữ nào đọc đúng. Máy này không in được nét nhỏ như vậy trong một lần chiếu.' : 'Sai ' + hong + ' trên ' + tong + ' chữ' + (doi.length ? ', và sai dấu ở ' + doi.length + ' chữ nữa.' : '.')) : doi.length ? 'Chữ còn nguyên, dấu đã hỏng: ' + [...new Set(doi)].join(', ') + '.' : 'Đủ từng chữ, từng dấu. Kéo nhỏ nữa thử xem.'); }

  /* ---- Lát cắt ---- */
  function veCat() { const cv = $('cat'), { cw, ch, d } = khungNhin(cv), c = cv.getContext('2d'); c.clearRect(0, 0, cw, ch);
    const y1 = m.tren, y2 = m.tren + HOA * 2, hang = Math.round(y1 + (y2 - y1) * $('hang').value / 100), rong = Math.min(m.phai - m.trai + 24, cw / d / 1.7), x0 = m.trai - 12, tl = cw / rong;
    const cao0 = Math.round(Math.min(ch * 0.4, (y2 - y1) * tl)), thay = cao0 / tl; // hình nhìn từ trên, cùng tỉ lệ với lát cắt
    const yTop = Math.min(Math.max(hang - thay / 2, y1), y2 - thay), dong = Math.min(cao0 - 1, Math.round((hang - yTop) * tl));
    const F = truong(r.I, m.W, m.H, x0, yTop, tl, cw, cao0), im = c.createImageData(cw, cao0);
    for (let k = 0; k < F.length; k++) { const o = F[k] >= r.ng, q = k * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = o ? 240 : 62; im.data[q + 3] = 255; } c.putImageData(im, 0, 0);
    c.fillStyle = '#ab95ff'; c.fillRect(0, dong - d, cw, 2 * d);
    const b = s.buoc, day = ch, si = ch * 0.74, film = ch * 0.07, can = ch * 0.085;
    const I = new Float32Array(cw); let mx = 0; for (let i = 0; i < cw; i++) I[i] = F[dong * cw + i]; for (const v of r.I) if (v > mx) mx = v;
    const mau = { si: '#8f949c', film: '#3f8fb5', can: '#d9573b', lo: '#f0a08d', ion: '#ab95ff' }, yF = si, yC = si - can; // film nằm trong [yF, yF+film]
    c.fillStyle = mau.si; c.fillRect(0, si + film, cw, day);
    for (let i = 0; i < cw; i++) { const ho = I[i] >= r.ng;
      if (!(b >= 4 && ho)) { c.fillStyle = mau.film; c.fillRect(i, yF, 1, film + 1); }
      if (b >= 1 && b < 6 && !(b >= 3 && ho)) { c.fillStyle = b === 2 && ho ? mau.lo : mau.can; c.fillRect(i, yC, 1, can); }
      if (b >= 5 && ho) { c.fillStyle = mau.ion; c.fillRect(i, si + film, 1, ch * 0.055); } }
    if (b === 2) { c.strokeStyle = mau.ion; c.lineWidth = 3 * d; c.beginPath(); for (let i = 0; i < cw; i++) c.lineTo(i, yC - 6 * d - I[i] / mx * ch * 0.15); c.stroke(); c.setLineDash([6 * d, 5 * d]); c.lineWidth = d; c.beginPath(); const yn = yC - 6 * d - r.ng / mx * ch * 0.15; c.moveTo(0, yn); c.lineTo(cw, yn); c.stroke(); c.setLineDash([]); }
    if (b === 5) { c.strokeStyle = mau.ion; c.lineWidth = 2 * d; for (let i = 8 * d; i < cw; i += 16 * d) { c.beginPath(); c.moveTo(i, yC - 30 * d); c.lineTo(i, yC - 9 * d); c.lineTo(i - 3 * d, yC - 14 * d); c.moveTo(i, yC - 9 * d); c.lineTo(i + 3 * d, yC - 14 * d); c.stroke(); } }
    c.font = '600 ' + 15 * d + 'px ' + PHONG; c.textBaseline = 'middle'; c.textAlign = 'left'; const nhan = (t, x, y, m2) => { c.fillStyle = m2; c.fillText(t, x, y); };
    nhan('Tấm silic', 12 * d, day - 22 * d, '#15130b'); if (b < 4) nhan('Lớp vừa phủ', 12 * d, yF + film / 2 + d, '#fff'); if (b === 1) nhan('Cản quang', 12 * d, yC + can / 2, '#fff');
    if (b === 2) nhan('Lượng sáng, vạch đứt là mức đủ để in', 12 * d, yC - ch * 0.15 - 16 * d, '#ab95ff'); if (b === 5) nhan('Ion', 12 * d, yC - 42 * d, '#ab95ff'); if (b >= 5) nhan('Màu tím: silic đã đổi tính dẫn điện', 100 * d, day - 22 * d, '#15130b');
    $('buoc-loi').textContent = BUOC[b][1]; for (const [i, e] of [...$('buoc').children].entries()) e.setAttribute('aria-pressed', i === b); }

  /* ---- Đo cỡ nhỏ nhất ---- */
  const nho = new Map(); let luot = 0;
  async function doTen() { const ten = m.ten, id = ++luot, mk = X.matNa(ten, 1); s.do = nho.get(ten) || null; veDo();
    if (s.do) return; let du = null, chu = null, conDu = true;
    for (let t = 6; t > 0.7; t *= 0.94) { const q = await tinh(mk, t); if (id !== luot) return; if (conDu) { if (X.duDau(mk, q)) du = t; else conDu = false; } if (X.conChu(mk, q)) chu = t; else break; }
    s.do = { du, chu, ten }; nho.set(ten, s.do); veDo(); }
  function veDo() { const k = s.do, ok = k && k.du && k.chu; $('nut-du').disabled = $('nut-chu').disabled = !ok;
    if (!ok) { $('ti-le').textContent = k ? 'Tên này máy đọc lại chưa chắc, nên chưa đo được cỡ nhỏ nhất. Bạn thử tên khác nhé.' : 'Đang đo cái tên này trên sáu máy…'; if (k) { $('bieu').innerHTML = ''; $('o-vuong').innerHTML = ''; } else for (const id of ['bieu', 'o-vuong']) $(id).style.opacity = 0.35; return; }
    for (const id of ['bieu', 'o-vuong']) $(id).style.opacity = 1;
    const lan = k.du / k.chu, coDau = Doc.boDau(k.ten) !== k.ten;
    $('ti-le').textContent = !coDau ? 'Tên này không có dấu nào nên rẻ nhất có thể: chữ còn là đủ.' : lan < 1.05 ? 'Với tên này, dấu và chữ hỏng gần như cùng lúc.' : 'Muốn đủ dấu, tên này phải viết cao gấp ' + vi(lan, 1) + ' lần so với chỉ cần ra chữ. Tính theo diện tích là tốn gấp ' + vi(lan * lan, 1) + ' lần.';
    const mxx = k.du * donVi(0); $('bieu').innerHTML = MAY.map((y, i) => { const a = k.du * donVi(i), b = k.chu * donVi(i); return `<div><b>${y.ten}</b><div class="ray"><i class="du" style="width:${a / mxx * 100}%"></i><i class="chu" style="width:${b / mxx * 100}%"></i></div><span>${dai(b)} ra chữ, ${dai(a)} đủ dấu</span></div>`; }).join('');
    const mk = X.matNa(k.ten, 1), rong = (mk.phai - mk.trai) / HOA, dt = i => { const h = k.du * donVi(i) * 1e-6; return (rong + 0.5) * 2.2 * h * h; }; // mm² cho một cái tên
    const dtich = v => vi(v < 100 ? Math.round(v) : l2(v)) + ' mm²';
    $('o-vuong').innerHTML = MAY.map((y, i) => { const a = dt(i) * DAN_SO, c = Math.sqrt(a); return `<div style="--w:${c};--h:${c}"><i></i><b>${y.ten}</b>${dtich(a)}</div>`; }).join('') + '<div class="sim" style="--w:12.3;--h:8.8"><i></i><b>Thẻ nano SIM</b>108 mm²</div>';
    const tam = Math.PI * 150 * 150 / dt(4); $('ca-nuoc-ghi').textContent = 'Các ô vẽ đúng tỉ lệ với nhau, thẻ nano SIM bên cạnh để so. Một tấm silic 300 mm chứa được cỡ ' + vi(l2(tam / 1e9)) + ' tỷ cái tên như vậy nếu in kín bằng máy EUV, và máy đó in xong một tấm trong khoảng ' + vi(3600 / MAY[4].gio) + ' giây, theo tốc độ hãng công bố.'; }

  /* ---- Điều khiển ---- */
  const sach = t => t.normalize('NFC').replace(/[^\p{Script=Latin}0-9 ]/gu, '').replace(/ +/g, ' ').trim();
  let hen; function doiTen() { const goc = $('ten').value, t = sach(goc); $('ten-ghi').textContent = !t ? 'Gõ ít nhất một chữ cái.' : t.length < goc.trim().normalize('NFC').replace(/ +/g, ' ').length ? 'Bỏ qua ký hiệu, chỉ khắc chữ và số.' : 'Tên bạn gõ chỉ nằm trong máy của bạn.';
    if (!t) return; s.bui = []; datMatNa(t); veLai(); clearTimeout(hen); hen = setTimeout(doTen, 350); $('nut-quet').hidden = true; }
  function datMatNa(t) { const hep = ($('anh').clientWidth || 1200) < 640; m = X.matNa(t, hep && t.length > 9 ? 2 : 1); const mot = X.matNa(t, 1); m.rong = (mot.phai - mot.trai) / HOA; }
  const datCao = nm => { s.cao = Math.min(CAO_MAX, Math.max(CAO_MIN, nm)); $('cao').value = tuCao(s.cao); veLai(); };
  /* Cỡ nhỏ nhất đo trên một dòng; màn hẹp xếp tên thành hai dòng nên phải thử lại, chưa đạt thì to thêm chút */
  async function nhoNhat(t, dat) { const mk = m; t *= 1.001; for (let i = 0; i < 12; i++) { const q = await tinh(mk, t); if (mk !== m) return; if (dat(mk, q)) break; t *= 1.03; } datCao(t * donVi(s.may)); }
  function noiDay() {
    $('may').innerHTML = MAY.map((y, i) => `<label><input type="radio" name="may" value="${i}" ${i === s.may ? 'checked' : ''}><span>${y.ten}<em>${vi(y.lam, 1)} nm</em></span></label>`).join('');
    $('buoc').innerHTML = BUOC.map((b, i) => `<button type="button" aria-pressed="false">${i + 1}. ${b[0]}</button>`).join('');
    $('noi').innerHTML = NOI.map(n => `<button type="button" aria-pressed="${n === s.noi}">${n}</button>`).join('');
    $('nguon').innerHTML = Object.values(NGUON).map(([t, u]) => `<li><a href="${u}">${t}</a></li>`).join('') + `<li>ASML, trang từng máy: ${MAY.map(y => `<a href="${y.url}">${y.may}</a>`).join(', ')}</li>`;
    $('ten').addEventListener('input', doiTen);
    $('cao').addEventListener('input', e => { s.cao = raCao(+e.target.value); veLai(); });
    $('may').addEventListener('change', e => { s.may = +e.target.value; veLai(); });
    $('nhin').addEventListener('change', e => { s.nhin = e.target.value; veAnh(); });
    $('nut-du').addEventListener('click', () => nhoNhat(s.do.du, X.duDau)); $('nut-chu').addEventListener('click', () => nhoNhat(s.do.chu, X.conChu));
    $('nut-bui').addEventListener('click', () => { const ung = []; for (let k = 0; k < m.mat.length; k++) if (m.mat[k] > 0.9) ung.push(k); const k = ung[Math.floor(Math.random() * ung.length)]; if (k === undefined) return; s.bui.push([k % m.W, Math.floor(k / m.W)]); $('nut-quet').hidden = false; veLai(); });
    $('nut-quet').addEventListener('click', () => { s.bui = []; $('nut-quet').hidden = true; veLai(); });
    $('buoc').addEventListener('click', e => { const i = [...$('buoc').children].indexOf(e.target.closest('button')); if (i >= 0) { s.buoc = i; veCat(); } });
    $('hang').addEventListener('input', veCat);
    $('noi').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { s.noi = b.textContent; for (const x of $('noi').children) x.setAttribute('aria-pressed', x === b); veKhau(); } });
    let rongCu = innerWidth; addEventListener('resize', () => { if (innerWidth === rongCu) return; rongCu = innerWidth; s.bui = []; datMatNa(m.ten); veLai(); veKhau(); });
  }
  function veKhau() { const rong = $('khau').clientWidth || 1100; $('khau').innerHTML = KHAU.map(k => { const co = k.phan.some(p => p[0] === s.noi); return `<div><p><b>${k.ten}</b><span>${k.ghi}${co ? '' : '. Nguồn không nêu riêng ' + s.noi}</span></p><div class="hang">${k.phan.map(([n, v]) => { const px = v / 100 * rong, chu = n + ' ' + v + '%', nho = rong < 520; return `<i class="${n === s.noi ? 'chon' : ''}" style="flex:0 1 ${v}%" title="${chu}">${nho ? (px > n.length * 6.6 + 6 ? n + '\n' : '') + (px > 28 ? v + '%' : '') : px > chu.length * 8.2 + 16 ? chu : px > 36 ? v + '%' : ''}</i>`; }).join('')}<i class="con"></i></div></div>`; }).join(''); }

  async function chay(d) { if (d && typeof d.ten === 'string') $('ten').value = d.ten;
    noiDay(); veKhau();
    try { await Promise.all(['Nguy', 'ễạđư'].map(t => document.fonts.load('600 40px ' + PHONG, t))); } catch (e) { /* dùng phông thay thế */ }
    X = Ten.Xuong(tao, PHONG + ', sans-serif'); datMatNa(sach($('ten').value) || 'Việt'); $('cao').value = tuCao(s.cao);
    await veLai(); doTen(); window.trangXong = true; }
  const nong = window.claude && window.claude.hot;
  if (nong && nong.snapshot) nong.snapshot(() => ({ ten: $('ten').value }));
  if (nong && nong.ready) nong.ready(chay); else chay(nong && nong.data);
}
