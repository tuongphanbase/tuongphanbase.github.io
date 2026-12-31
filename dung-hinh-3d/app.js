import * as T from './lib/three.module.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { toGLB, toSTL, toOBJzip, toPLY, mauDinh } from './xuat.js';
const $ = i => document.getElementById(i), so = (v, n = 0) => v.toLocaleString('vi-VN', { maximumFractionDigits: n, minimumFractionDigits: n });

/* ---------- khung nhìn ---------- */
const ve = $('ve'), khung = $('khung');
let r;
try { r = new T.WebGLRenderer({ canvas: ve, antialias: true, preserveDrawingBuffer: false }); }
catch { bao('Trình duyệt này không mở được khung 3D (cần WebGL 2). Bạn thử Chrome, Edge hoặc Safari bản mới.', 1e7); }
const canh = new T.Scene(), may = new T.PerspectiveCamera(40, 1, .01, 1000), dk = new OrbitControls(may, ve);
canh.background = new T.Color(0xa9adad); dk.enableDamping = true; dk.dampingFactor = .12; dk.autoRotateSpeed = 1.2; dk.maxDistance = 1e4;
canh.add(new T.HemisphereLight(0xffffff, 0x7d7a72, 2.1)); const den = new T.DirectionalLight(0xffffff, 1.7); may.add(den); den.position.set(-.6, .8, 1); canh.add(may);
if (r) { r.localClippingEnabled = true; r.setPixelRatio(Math.min(devicePixelRatio, 2)); }
const nhom = new T.Group(); canh.add(nhom);
let L = null, luoi = null, vach = null, kieu = 'anh', hop = new T.Box3(), can = 1;
const phangCat = Array.from({ length: 6 }, () => new T.Plane());
const ro = new ResizeObserver(() => { const w = khung.clientWidth, h = khung.clientHeight; if (!r || !w || !h) return; r.setSize(w, h, false); may.aspect = w / h; may.updateProjectionMatrix(); can = 1; }); ro.observe(khung);
dk.addEventListener('change', () => { can = 1; });
function vong() { requestAnimationFrame(vong); if (!r) return; dk.update(); if (can) { can = 0; r.render(canh, may); datNhan(); } }

/* ---------- lưới đang mở: {positions, normals, uvs, indices, colors, groups, img, ten, met} ---------- */
const xam = () => new T.MeshLambertMaterial({ color: 0xc9c6be, side: T.DoubleSide, clippingPlanes: phangCat });
function vatLieu() {
  const a = kieu === 'anh' && (L.anhVe || L.colors) ? new T.MeshBasicMaterial({ map: L.colors ? null : L.anhVe, vertexColors: !!L.colors, side: T.DoubleSide, clippingPlanes: phangCat }) : xam();
  return L.groups ? [a, xam()] : a;
}
function dat(moi, giuNhin) {
  nhom.traverse(o => { o.geometry?.dispose(); }); nhom.clear(); if (!moi.giuAnh) L?.anhVe?.dispose(); L = moi; boDo();
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(L.positions, 3));
  if (L.normals) g.setAttribute('normal', new T.BufferAttribute(L.normals, 3));
  if (L.uvs) g.setAttribute('uv', new T.BufferAttribute(L.uvs, 2));
  if (L.colors) { const c = Float32Array.from(L.colors, v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); g.setAttribute('color', new T.BufferAttribute(c, 3)); }
  g.setIndex(new T.BufferAttribute(L.indices, 1)); if (!L.normals) { g.computeVertexNormals(); L.normals = g.attributes.normal.array; }
  if (L.groups) { g.addGroup(...L.groups.front, 0); g.addGroup(...L.groups.back, 1); }
  g.computeBoundingBox(); g.computeBoundingSphere(); hop.copy(g.boundingBox);
  luoi = new T.Mesh(g, vatLieu()); nhom.add(luoi); veLai();
  for (const i of ['c-duoi', 'c-tren', 'c-ngoai']) $(i).value = 0; catLai(); if (!giuNhin) nhin('goc'); trangThai(); $('luu').disabled = false;
}
function veLai() {
  if (!luoi) return; if (vach) { nhom.remove(vach); vach = null; } luoi.material = vatLieu();
  if (kieu === 'luoi') { const m = new T.MeshBasicMaterial({ color: 0x33322f, wireframe: true, transparent: true, opacity: .45, clippingPlanes: phangCat }); vach = new T.Mesh(luoi.geometry, L.groups ? [m, m] : m); vach.renderOrder = 1; nhom.add(vach); for (const x of [luoi.material].flat()) { x.polygonOffset = true; x.polygonOffsetFactor = 1; x.polygonOffsetUnits = 1; } }
  for (const b of document.querySelectorAll('[data-ve]')) b.setAttribute('aria-pressed', b.dataset.ve === kieu); can = 1;
}
function trangThai() {
  const k = hop.getSize(new T.Vector3()), n = L.indices.length / 3;
  $('tt').textContent = `${L.ten}: ${so(n)} mặt, ` + (L.met ? `rộng ${so(k.x, 1)} m, sâu ${so(k.z, 1)} m, cao ${so(k.y, 1)} m` : 'chưa có tỉ lệ thật, dùng Đo để đặt');
}
function nhin(h) {
  if (!L) return; const c = hop.getCenter(new T.Vector3()), R = hop.getSize(new T.Vector3()).length() / 2 || 1;
  const d = { truoc: [0, .12, 1], sau: [0, .12, -1], phai: [1, .12, 0], trai: [-1, .12, 0], tren: [0, 1, .001], goc: L.groups ? [.45, .25, 1] : [.62, .5, .8] }[h];
  const v = d ? new T.Vector3(...d).normalize() : may.position.clone().sub(dk.target).normalize();
  const ty = Math.tan(may.fov * Math.PI / 360), tx = ty * may.aspect, x = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), v).normalize(), y = new T.Vector3().crossVectors(v, x), q = new T.Vector3(), P = L.positions, b = Math.max(1, Math.floor(P.length / 3 / 6000)) * 3; let xa = R * .1;
  for (let i = 0; i < P.length; i += b) { q.fromArray(P, i).sub(c); xa = Math.max(xa, q.dot(v) + 1.1 * Math.max(Math.abs(q.dot(x)) / tx, Math.abs(q.dot(y)) / ty)); }
  dk.target.copy(c); may.position.copy(c).addScaledVector(v, xa); may.near = xa / 200; may.far = xa * 20; may.updateProjectionMatrix(); dk.update(); can = 1;
}

/* ---------- cắt bớt ---------- */
function gioiHan() { const a = hop.min, b = hop.max, k = +$('c-ngoai').value / 2; return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * $('c-duoi').value, a.z + (b.z - a.z) * k, b.x - (b.x - a.x) * k, b.y - (b.y - a.y) * $('c-tren').value, b.z - (b.z - a.z) * k]; }
function catLai() { const g = gioiHan(), e = hop.getSize(new T.Vector3()).length() * 1e-4 + 1e-9; [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((n, i) => { phangCat[i].normal.set(...n); phangCat[i].constant = -g[i] + e; phangCat[i + 3].normal.set(...n).negate(); phangCat[i + 3].constant = g[i + 3] + e; }); can = 1; }
/** Lưới sau khi cắt, để lưu */
function daCat() {
  if (!['c-duoi', 'c-tren', 'c-ngoai'].some(i => +$(i).value > 0)) return L;
  const g = gioiHan(), p = L.positions, n = p.length / 3, trong = new Uint8Array(n);
  for (let i = 0; i < n; i++) { trong[i] = 1; for (let k = 0; k < 3; k++) if (p[i * 3 + k] < g[k] || p[i * 3 + k] > g[k + 3]) trong[i] = 0; }
  const moi = new Int32Array(n).fill(-1), tu = [], loc = (b, c) => { const o = []; for (let t = b; t < b + c; t += 3) { const q = L.indices.subarray(t, t + 3); if (trong[q[0]] && trong[q[1]] && trong[q[2]]) for (const i of q) { if (moi[i] < 0) { moi[i] = tu.length; tu.push(i); } o.push(moi[i]); } } return o; };
  let I, G; if (L.groups) { const a = loc(...L.groups.front), b = loc(...L.groups.back); I = a.concat(b); G = { front: [0, a.length], back: [a.length, b.length] }; } else I = loc(0, L.indices.length);
  if (!I.length) throw Error('Đã cắt hết mô hình, không còn gì để lưu.');
  const lay = (a, k) => { if (!a) return a; const o = new a.constructor(tu.length * k); tu.forEach((i, j) => { for (let c = 0; c < k; c++) o[j * k + c] = a[i * k + c]; }); return o; };
  return { ...L, positions: lay(p, 3), normals: lay(L.normals, 3), uvs: lay(L.uvs, 2), colors: lay(L.colors, 3), indices: Uint32Array.from(I), groups: G };
}

/* ---------- đo ---------- */
const diem = [], dau = new T.Group(); canh.add(dau); let dai = 0;
function boDo() { diem.length = 0; dau.clear(); dai = 0; $('so-do').hidden = true; $('do-that').hidden = true; $('do-chu').textContent = 'Chạm hai điểm trên mô hình.'; can = 1; }
function chamDo(e) {
  const b = ve.getBoundingClientRect(), t = new T.Raycaster(); t.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), may);
  const c = t.intersectObject(luoi, false).find(h => phangCat.every(p => p.distanceToPoint(h.point) >= 0)); if (!c) return;
  if (diem.length === 2) boDo(); diem.push(c.point.clone()); veDo();
}
function veDo() {
  dau.clear(); const R = hop.getSize(new T.Vector3()).length() * .004, m = new T.MeshBasicMaterial({ color: 0xd9480f, depthTest: false });
  for (const p of diem) { const q = new T.Mesh(new T.SphereGeometry(R, 12, 8), m); q.position.copy(p); q.renderOrder = 5; dau.add(q); }
  if (diem.length === 2) { const g = new T.BufferGeometry().setFromPoints(diem), l = new T.Line(g, new T.LineBasicMaterial({ color: 0xd9480f, depthTest: false })); l.renderOrder = 5; dau.add(l); dai = diem[0].distanceTo(diem[1]);
    $('do-chu').textContent = L.met ? `Dài ${so(dai, 2)} m.` : 'Mô hình chưa có tỉ lệ thật.'; $('do-that').hidden = false; $('do-m').value = L.met ? dai.toFixed(2) : ''; $('so-do').textContent = L.met ? so(dai, 2) + ' m' : '?'; }
  can = 1;
}
function datNhan() { const o = $('so-do'); if (diem.length < 2) { o.hidden = true; return; } const p = diem[0].clone().lerp(diem[1], .5).project(may); o.hidden = p.z > 1; o.style.left = (p.x + 1) / 2 * khung.clientWidth + 'px'; o.style.top = (1 - p.y) / 2 * khung.clientHeight + 'px'; }
$('hop-do').addEventListener('submit', e => { e.preventDefault(); const m = +$('do-m').value; if (!(m > 0) || !(dai > 0)) return; const k = m / dai, p = L.positions; for (let i = 0; i < p.length; i++) p[i] *= k; const d = diem.map(q => q.clone().multiplyScalar(k)); const c = ['c-duoi', 'c-tren', 'c-ngoai'].map(i => $(i).value), huong = may.position.clone().multiplyScalar(k), tam = dk.target.clone().multiplyScalar(k);
  dat({ ...L, met: true, giuAnh: 1 }, true); ['c-duoi', 'c-tren', 'c-ngoai'].forEach((i, j) => { $(i).value = c[j]; }); catLai(); nhin('vua'); may.position.copy(huong); dk.target.copy(tam); dk.update(); diem.push(...d); veDo(); });
let xuong = null; ve.addEventListener('pointerdown', e => { xuong = [e.clientX, e.clientY, e.button]; ve.focus({ preventScroll: true }); });
ve.addEventListener('pointerup', e => { if (xuong && !xuong[2] && Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) < 5 && $('do').getAttribute('aria-pressed') === 'true' && luoi) chamDo(e); xuong = null; });
ve.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (!k) return; e.preventDefault(); const s = new T.Spherical().setFromVector3(may.position.clone().sub(dk.target)); s.theta += k[0]; s.phi = Math.min(3.1, Math.max(.04, s.phi + k[1])); may.position.setFromSpherical(s).add(dk.target); dk.update(); can = 1; });

/* ---------- mở tệp ---------- */
async function anhTu(bytes) { const u = URL.createObjectURL(new Blob([bytes], { type: bytes[0] === 0x89 ? 'image/png' : 'image/jpeg' })); try { const t = await new T.TextureLoader().loadAsync(u); t.colorSpace = T.SRGBColorSpace; t.anisotropy = r ? r.capabilities.getMaxAnisotropy() : 1; return t; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } }
async function docGLB(buf) {
  const { GLTFLoader } = await import('./lib/GLTFLoader.js'), ld = new GLTFLoader(); ld.register(p => { p.textureLoader = new T.TextureLoader(p.options.manager); return { name: 'anh-the-img' }; });
  const g = await ld.parseAsync(buf, ''), js = g.parser.json; if ((js.images || []).length > 1) throw Error('Tệp GLB này dùng nhiều ảnh dán, trang chỉ mở được tệp có một ảnh.');
  let img = null; const im = js.images?.[0]; if (im?.bufferView !== undefined) img = new Uint8Array(await g.parser.getDependency('bufferView', im.bufferView)).slice();
  const P = [], N = [], U = [], C = [], I = [], coUV = []; let n = 0, coU = !!img, coC = false; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry.clone().applyMatrix4(o.matrixWorld), a = q.attributes; if (!a.normal) q.computeVertexNormals(); const m = a.position.count, ix = q.index ? q.index.array : Uint32Array.from({ length: m }, (_, i) => i); const phang = (t, k) => { const u = new Float32Array(m * k); for (let i = 0; i < m; i++) for (let c = 0; c < k; c++) u[i * k + c] = t ? t.getComponent(i, c) : (k === 3 ? 1 : 0); return u; };
    P.push(phang(a.position, 3)); N.push(phang(q.attributes.normal, 3)); U.push(phang(a.uv, 2)); C.push(phang(a.color, 3)); coC ||= !!a.color; coUV.push(!!a.uv); I.push(Uint32Array.from(ix, i => i + n)); n += m; });
  if (!n) throw Error('Tệp GLB này không có lưới nào.');
  const noi = (d, K) => { const t = new K(d.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of d) { t.set(x, o); o += x.length; } return t; };
  // khối nổi do trang ghi ra: phần có ảnh trước, lưng và cạnh không ảnh sau
  let groups; const k = coUV.indexOf(false); if (coU && k > 0 && !coUV.slice(k).includes(true)) { const f = I.slice(0, k).reduce((s, x) => s + x.length, 0), t = I.reduce((s, x) => s + x.length, 0); groups = { front: [0, f], back: [f, t - f] }; }
  const uv = noi(U, Float32Array); for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
  return { positions: noi(P, Float32Array), normals: noi(N, Float32Array), uvs: coU ? uv : null, colors: !img && coC ? Uint8Array.from(noi(C, Float32Array), v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))) : null, indices: noi(I, Uint32Array), groups, img, anhVe: img ? await anhTu(img) : null };
}
async function docKhac(buf, duoi) {
  let g; if (duoi === 'ply') g = new (await import('./lib/PLYLoader.js')).PLYLoader().parse(buf); else if (duoi === 'stl') g = new (await import('./lib/STLLoader.js')).STLLoader().parse(buf);
  else { const o = new (await import('./lib/OBJLoader.js')).OBJLoader().parse(new TextDecoder().decode(buf)); const { mergeGeometries } = await import('./lib/BufferGeometryUtils.js'); const ds = []; o.traverse(m => { if (m.isMesh) { for (const k of Object.keys(m.geometry.attributes)) if (k !== 'position') m.geometry.deleteAttribute(k); ds.push(m.geometry); } }); if (!ds.length) throw Error('Tệp OBJ này không có mặt nào.'); g = ds.length > 1 ? mergeGeometries(ds) : ds[0]; }
  const a = g.attributes, n = a.position.count; if (duoi === 'ply' && !g.index) throw Error('Tệp PLY này chỉ có điểm, không có mặt.');
  return { positions: Float32Array.from(a.position.array), normals: a.normal ? Float32Array.from(a.normal.array) : null, uvs: null, colors: a.color ? Uint8Array.from({ length: n * 3 }, (_, i) => { const v = a.color.getComponent(i / 3 | 0, i % 3); return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); }) : null, indices: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i), img: null };
}
async function moTep(f) {
  const duoi = f.name.split('.').pop().toLowerCase(); if (/^(jpe?g|png|webp|heic|avif)$/.test(duoi)) { the('anh'); return nhanAnh(f); }
  if (/^(mp4|mov|webm|mkv|avi)$/.test(duoi)) return bao('Video cần dựng trên Colab trước. Làm theo ba bước ở thẻ Ngôi nhà rồi mở tệp GLB ở đây.');
  if (!/^(glb|ply|stl|obj)$/.test(duoi)) return bao('Trang mở được GLB, PLY, STL, OBJ.');
  cho('Đang mở ' + f.name); try { const b = await f.arrayBuffer(), m = duoi === 'glb' ? await docGLB(b) : await docKhac(b, duoi); dat({ ...m, ten: f.name.replace(/\.\w+$/, ''), met: false }); } catch (e) { bao('Không mở được tệp: ' + e.message); } finally { cho(); }
}
async function moMau(k = 'nha') {
  const goi = { nha: 'nhà mẫu', tuong: 'tượng mẫu' }[k]; cho('Tải ' + goi, 0); try {
    const tt = await (await fetch(`mau/${k}.json`)).json(), q = await fetch(`mau/${k}.glb`); if (!q.ok) throw Error('mạng báo lỗi ' + q.status); const dc = q.body.getReader(), kh = []; let n = 0; for (;;) { const { done, value } = await dc.read(); if (done) break; kh.push(value); n += value.length; cho(`Tải ${goi} ${so(n / 1e6, 1)}/${so(tt.byte / 1e6, 1)} MB`, n / tt.byte); }
    if (tt.chu) $('mau-chu').textContent = tt.chu; dat({ ...await docGLB(await new Blob(kh).arrayBuffer()), ten: goi[0].toUpperCase() + goi.slice(1), met: !!tt.met }); if (tt.huong) nhin(tt.huong);
  } catch (e) { bao(`Không tải được ${goi}: ` + e.message); } finally { cho(); }
}

/* ---------- lưu ---------- */
async function luu(k) {
  if (!L) return; let b, ten = (L.ten || 'mo-hinh').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-').toLowerCase();
  cho('Đang ghi tệp'); await new Promise(q => setTimeout(q, 30));
  try {
    if (k === 'png') { r.render(canh, may); b = new Uint8Array(await (await new Promise(q => ve.toBlob(q))).arrayBuffer()); }
    else { const m = daCat(); if (k === 'glb') b = toGLB(m, m.img, { name: ten }); if (k === 'obj') { b = toOBJzip(m, m.img, ten); k = 'zip'; }
      if (k === 'stl') { let a = 1 / 0, z = -1 / 0; for (const i of m.indices) { const x = m.positions[i * 3]; if (x < a) a = x; if (x > z) z = x; } b = toSTL(m, { dung: true, widthMm: m.met ? (z - a) * 10 : 100 }); }
      if (k === 'ply') b = toPLY({ ...m, colors: m.colors || (m.img ? await mauTuAnh(m) : null) }); }
    ten += '.' + k; const dl = await window.claude?.use?.('downloads'); if (dl) await dl.save({ filename: ten, data: new Blob([b]) }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b])); a.download = ten; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    bao(k === 'stl' ? `Đã ghi ${ten}. ` + (L.met ? 'Tỉ lệ 1:100, đơn vị mm.' : 'Bề ngang 100 mm, chỉnh lại trong phần mềm in nếu cần.') : 'Đã ghi ' + ten);
  } catch (e) { bao('Chưa lưu được: ' + (e.message || e)); } finally { cho(); }
}
async function mauTuAnh(m) { const i = await createImageBitmap(new Blob([m.img])), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return mauDinh(m, { rgba: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }); }

/* ---------- từ một ảnh ---------- */
let anh = null, tho = null, luot = 0;
async function nhanAnh(f, ten) {
  try { const i = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 2048 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), jpg = new Uint8Array(await (await new Promise(q => c.toBlob(q, 'image/jpeg', .92))).arrayBuffer());
    anh = { rgba: d.data, w: c.width, h: c.height, jpg, ten: ten || f.name.replace(/\.\w+$/, ''), moi: true }; $('xem-anh').src = URL.createObjectURL(new Blob([jpg], { type: 'image/jpeg' })); $('xem-anh').hidden = false; $('dung').disabled = false; $('a-bao').textContent = '';
  } catch { bao('Không đọc được ảnh này. Ảnh HEIC của iPhone thì đổi sang JPG trước.'); }
}
const thongSo = () => ({ loai: document.querySelector('[name=loai]:checked').value, doNoi: +$('a-noi').value, deDay: +$('a-day').value, muot: +$('a-muot').value, canh: +$('a-luoi').value, phang: $('a-phang').checked, boTroi: $('a-troi').checked, boNen: $('a-nen').checked });
function dungAnh() {
  if (!anh) return; if (!tho) { tho = new Worker('tho.js', { type: 'module' }); tho.onerror = e => { cho(); $('dung').disabled = false; $('a-bao').textContent = 'Trình duyệt không chạy được phần dựng: ' + (e.message || 'không rõ lý do'); tho = null; anh.moi = true; };
    tho.onmessage = async ({ data: d }) => { if (d.bao) return cho(d.bao, d.so); $('dung').disabled = false; cho(); if (d.loi) { $('a-bao').textContent = 'Chưa dựng được: ' + d.loi; return; } if (d.so !== luot) return;
      const m = d.xong, i = m.thongTin; $('a-bao').textContent = [i?.khongThayTuong && 'Không tìm thấy mặt tường nào để nắn phẳng.', i?.boCat && 'Không tách được nền nên giữ cả ảnh.'].filter(Boolean).join(' '); dat({ positions: m.positions, normals: m.normals, uvs: m.uvs, indices: m.indices, groups: m.groups, img: anh.jpg, anhVe: await anhTu(anh.jpg), ten: anh.ten, met: false }); }; }
  $('dung').disabled = true; $('a-bao').textContent = ''; cho('Bắt đầu'); const t = { so: ++luot, opts: thongSo() }; if (anh.moi) { t.anh = { rgba: anh.rgba, w: anh.w, h: anh.h }; anh.moi = false; } tho.postMessage(t);
}
function hienSo() { $('a-noi').nextElementSibling.value = so($('a-noi').value * 100) + '%'; $('a-day').nextElementSibling.value = so($('a-day').value * 100, 1) + '%'; $('a-muot').nextElementSibling.value = so($('a-muot').value * 100) + '%'; $('a-luoi').nextElementSibling.value = $('a-luoi').value; }
for (const i of ['a-noi', 'a-day', 'a-muot', 'a-luoi']) $(i).addEventListener('input', hienSo); hienSo();
for (const x of document.querySelectorAll('[name=loai]')) x.addEventListener('change', () => { const n = x.value === 'nha'; $('a-phang').checked = $('a-troi').checked = n; $('a-nen').checked = !n; $('a-noi').value = n ? .1 : .45; hienSo(); });

/* ---------- nút ---------- */
function bao(t, ms = 6000) { const b = $('bao'); b.textContent = t; b.hidden = false; clearTimeout(bao.h); bao.h = setTimeout(() => { b.hidden = true; }, ms); }
function cho(t, p) { $('cho').hidden = !t; if (!t) return; $('cho-chu').textContent = t; const g = $('cho-so'); if (p === undefined) g.removeAttribute('value'); else g.value = p; }
function the(t) { for (const k of ['nha', 'anh', 'vat']) { $('t-' + k).setAttribute('aria-selected', k === t); $('p-' + k).hidden = k !== t; } }
for (const k of ['nha', 'anh', 'vat']) $('t-' + k).onclick = () => the(k);
document.querySelector('.the').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const a = ['nha', 'anh', 'vat'], i = a.findIndex(k => $('t-' + k).getAttribute('aria-selected') === 'true'), k = a[(i + d + 3) % 3]; the(k); $('t-' + k).focus(); });
$('mo').onclick = $('mo2').onclick = () => $('f-mo').click(); $('f-mo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) moTep(f); };
$('chon-anh').onclick = () => $('f-anh').click(); $('f-anh').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) nhanAnh(f); };
$('anh-mau').onclick = async () => { try { await nhanAnh(await (await fetch('mau/mat-tien.jpg')).blob(), 'Mặt tiền mẫu'); } catch { bao('Không tải được ảnh mẫu.'); } }; $('dung').onclick = dungAnh; $('mau').onclick = () => moMau(); $('mau2').onclick = () => moMau('tuong');
const dongLuu = () => { $('luu-ds').hidden = true; $('luu').setAttribute('aria-expanded', false); };
$('luu').onclick = e => { e.stopPropagation(); const m = $('luu-ds').hidden; $('luu-ds').hidden = !m; $('luu').setAttribute('aria-expanded', m); }; document.addEventListener('click', dongLuu); document.addEventListener('keydown', e => { if (e.key === 'Escape') dongLuu(); });
for (const b of document.querySelectorAll('[data-luu]')) b.onclick = () => luu(b.dataset.luu);
for (const b of document.querySelectorAll('[data-nhin]')) b.onclick = () => nhin(b.dataset.nhin);
for (const b of document.querySelectorAll('[data-ve]')) b.onclick = () => { kieu = b.dataset.ve; veLai(); };
const bat = (i, f) => { $(i).onclick = () => { const m = $(i).getAttribute('aria-pressed') !== 'true'; $(i).setAttribute('aria-pressed', m); f(m); }; };
bat('do', m => { $('hop-do').hidden = !m; if (m && !$('hop-cat').hidden) $('cat').click(); if (!m) boDo(); }); bat('cat', m => { $('hop-cat').hidden = !m; if (m && !$('hop-do').hidden) $('do').click(); }); bat('quay', m => { dk.autoRotate = m; can = 1; });
for (const i of ['c-duoi', 'c-tren', 'c-ngoai']) $(i).addEventListener('input', catLai); $('c-thoi').onclick = () => { for (const i of ['c-duoi', 'c-tren', 'c-ngoai']) $(i).value = 0; catLai(); }; $('hop-cat').addEventListener('submit', e => e.preventDefault());
for (const i of ['chep', 'chep2']) $(i).onclick = async () => { try { const t = await (await fetch('colab/o-ma.txt')).text(); await navigator.clipboard.writeText(i === 'chep2' ? t.replace('LOAI = "Ngôi nhà"', 'LOAI = "Đồ vật"') : t); bao('Đã chép ô mã. Dán vào một ô trống trong Colab.'); } catch { bao('Trình duyệt không cho chép. Mở tệp colab/o-ma.txt để chép tay.'); } };
let keo = 0; addEventListener('dragenter', e => { if ([...e.dataTransfer?.types || []].includes('Files')) { keo++; $('tha').hidden = false; } }); addEventListener('dragleave', () => { if (--keo <= 0) { keo = 0; $('tha').hidden = true; } }); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); keo = 0; $('tha').hidden = true; const f = e.dataTransfer.files[0]; if (f) moTep(f); });
$('luu').disabled = true; vong(); if (r) moMau();
