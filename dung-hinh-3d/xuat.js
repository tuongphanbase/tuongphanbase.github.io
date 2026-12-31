// xuat.js - ghi STL / GLB / OBJ (zip) / PLY. Khong dung DOM.
// mesh: {positions:Float32Array, indices:Uint32Array, normals?, uvs?, colors?, groups?}
//   uvs: goc duoi trai (nhu three.js, OBJ); colors: 3 so/dinh, Uint8 0..255 hoac Float32 0..1
//   groups {front:[bat dau, so chi so], back:[...]}; khong co groups -> ca luoi la mat truoc
const enc = s => new TextEncoder().encode(s);
function hopBao(p, idx) { const a = [1 / 0, 1 / 0, 1 / 0], b = [-1 / 0, -1 / 0, -1 / 0]; for (const i of idx) for (let c = 0; c < 3; c++) { const v = p[i * 3 + c]; if (v < a[c]) a[c] = v; if (v > b[c]) b[c] = v; } return [a, b]; }
function tinhPhap(p, idx) { const n = new Float32Array(p.length);
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; } }
  chuanHoa(n); return n; }
function chuanHoa(n) { for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); if (l > 0) { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } else { n[i] = n[i + 1] = 0; n[i + 2] = 1; } } }
/** Gop cac dinh trung vi tri; tra ve {positions, indices, tu: chi so dinh goc dau tien, ve: dinh cu -> moi} */
export function hanDinh(p) {
  const n = p.length / 3, map = new Map(), ve = new Uint32Array(n), tu = [], u = new Uint32Array(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength));
  for (let i = 0; i < u.length; i++) if (u[i] === 0x80000000) u[i] = 0;
  for (let i = 0; i < n; i++) { const k = u[i * 3] + ',' + u[i * 3 + 1] + ',' + u[i * 3 + 2]; let j = map.get(k); if (j === undefined) { j = tu.length; map.set(k, j); tu.push(i); } ve[i] = j; }
  const q = new Float32Array(tu.length * 3); tu.forEach((i, j) => q.set(p.subarray(i * 3, i * 3 + 3), j * 3)); return { positions: q, tu, ve };
}
const f32 = a => a instanceof Float32Array ? a : Float32Array.from(a);

/** STL nhi phan, be ngang (truc x) = widthMm; dat duoi cung len z = 0. truc 'xy' (mac dinh, nam ngua de in) hoac 'dung' (nha dung thang) */
export function toSTL(mesh, { widthMm = 100, dung = false } = {}) {
  const p = mesh.positions, I = mesh.indices, [a, b] = hopBao(p, I), k = widthMm / Math.max(1e-9, b[0] - a[0]), n = I.length / 3, buf = new ArrayBuffer(84 + n * 50), d = new DataView(buf);
  new Uint8Array(buf).set(enc('khoi noi tu anh, don vi mm').subarray(0, 80)); d.setUint32(80, n, true);
  const P = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const x = (p[i] - a[0]) * k, y = (p[i + 1] - a[1]) * k, z = (p[i + 2] - a[2]) * k; P[i] = x; if (dung) { P[i + 1] = (b[2] - a[2]) * k - z; P[i + 2] = y; } else { P[i + 1] = y; P[i + 2] = z; } }
  for (let t = 0, o = 84; t < n; t++, o += 50) { const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, l = I[t * 3 + 2] * 3;
    const ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[l] - P[i], vy = P[l + 1] - P[i + 1], vz = P[l + 2] - P[i + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const L = Math.hypot(x, y, z) || 1;
    d.setFloat32(o, x / L, true); d.setFloat32(o + 4, y / L, true); d.setFloat32(o + 8, z / L, true); let q = o + 12; for (const s of [i, j, l]) for (let c = 0; c < 3; c++, q += 4) d.setFloat32(q, P[s + c], true); }
  return new Uint8Array(buf);
}

const laPNG = b => b && b[0] === 0x89 && b[1] === 0x50;
/** GLB 2.0. imgBytes: JPEG hoac PNG (co the bo trong) */
export function toGLB(mesh, imgBytes = null, { name = 'khoi-noi', mauDay = [.78, .76, .72] } = {}) {
  const p = f32(mesh.positions), I = Uint32Array.from(mesh.indices), n = f32(mesh.normals || tinhPhap(p, I)), nd = p.length / 3, khuc = [], bv = [], ac = []; let o = 0;
  const them = (arr, target) => { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); bv.push({ buffer: 0, byteOffset: o, byteLength: b.length, ...(target && { target }) }); khuc.push([o, b]); o += b.length + 3 & ~3; return bv.length - 1; };
  const nn = Float32Array.from(n); chuanHoa(nn);
  const [mn, mx] = hopBao(p, Array.from({ length: nd }, (_, i) => i)); const at = {};
  ac.push({ bufferView: them(p, 34962), componentType: 5126, count: nd, type: 'VEC3', min: mn.map(Math.fround), max: mx.map(Math.fround) }); at.POSITION = 0;
  ac.push({ bufferView: them(nn, 34962), componentType: 5126, count: nd, type: 'VEC3' }); at.NORMAL = 1;
  const coAnh = !!(imgBytes?.length && mesh.uvs);
  if (coAnh) { const u = Float32Array.from(mesh.uvs); for (let i = 1; i < u.length; i += 2) u[i] = 1 - u[i]; at.TEXCOORD_0 = ac.push({ bufferView: them(u, 34962), componentType: 5126, count: nd, type: 'VEC2' }) - 1; }
  if (mesh.colors) { const c = mau8(mesh.colors, nd), q = new Float32Array(nd * 3); for (let i = 0; i < q.length; i++) { const v = c[i] / 255; q[i] = v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; } at.COLOR_0 = ac.push({ bufferView: them(q, 34962), componentType: 5126, count: nd, type: 'VEC3' }) - 1; }
  const vi = them(I, 34963), g = mesh.groups, pr = [], materials = [], md = (b, c) => { ac.push({ bufferView: vi, byteOffset: b * 4, componentType: 5125, count: c, type: 'SCALAR' }); return ac.length - 1; };
  materials.push({ name: 'mat-truoc', pbrMetallicRoughness: { ...(coAnh && { baseColorTexture: { index: 0 } }), metallicFactor: 0, roughnessFactor: .9 }, doubleSided: !g });
  const khoi = g ? [[g.front, 0], [g.back, 1]] : [[[0, I.length], 0]]; if (g) materials.push({ name: 'day', pbrMetallicRoughness: { baseColorFactor: [...mauDay.map(v => v ** 2.2), 1], metallicFactor: 0, roughnessFactor: 1 } });
  for (const [[b, c], m] of khoi) if (c) { const a = { ...at }; if (m) { delete a.TEXCOORD_0; delete a.COLOR_0; } pr.push({ attributes: a, indices: md(b, c), material: m, mode: 4 }); }
  const j = { asset: { version: '2.0', generator: 'xuat.js' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }], meshes: [{ name, primitives: pr }], materials, accessors: ac, bufferViews: bv };
  if (coAnh) { const v = them(Uint8Array.from(imgBytes)); j.images = [{ bufferView: v, mimeType: laPNG(imgBytes) ? 'image/png' : 'image/jpeg' }]; j.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }]; j.textures = [{ source: 0, sampler: 0 }]; }
  j.buffers = [{ byteLength: o }]; let s = enc(JSON.stringify(j)); const ls = s.length + 3 & ~3, tong = 12 + 8 + ls + 8 + o, out = new Uint8Array(tong), d = new DataView(out.buffer);
  d.setUint32(0, 0x46546c67, true); d.setUint32(4, 2, true); d.setUint32(8, tong, true); d.setUint32(12, ls, true); d.setUint32(16, 0x4e4f534a, true); out.fill(32, 20, 20 + ls); out.set(s, 20); d.setUint32(20 + ls, o, true); d.setUint32(24 + ls, 0x004e4942, true); for (const [k, b] of khuc) out.set(b, 28 + ls + k); return out;
}

const mau8 = (c, nd) => { const k = c.length / nd | 0, fl = !(c instanceof Uint8Array || c instanceof Uint8ClampedArray), o = new Uint8Array(nd * 3); for (let i = 0; i < nd; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = fl ? Math.max(0, Math.min(255, Math.round(c[i * k + j] * 255))) : c[i * k + j]; return o; };
/** Lay mau tung dinh tu anh rgba (cho PLY cua khoi noi) */
export function mauDinh(mesh, { rgba, w, h }, day = [200, 194, 184]) {
  const nd = mesh.positions.length / 3, c = new Uint8Array(nd * 3), t = new Uint8Array(nd); const [b, n] = mesh.groups?.front || [0, mesh.indices.length]; for (let i = b; i < b + n; i++) t[mesh.indices[i]] = 1;
  for (let i = 0; i < nd; i++) { if (t[i]) { const x = Math.min(w - 1, Math.max(0, mesh.uvs[i * 2] * w | 0)), y = Math.min(h - 1, Math.max(0, (1 - mesh.uvs[i * 2 + 1]) * h | 0)), o = (y * w + x) * 4; c[i * 3] = rgba[o]; c[i * 3 + 1] = rgba[o + 1]; c[i * 3 + 2] = rgba[o + 2]; } else c.set(day, i * 3); } return c;
}
/** PLY nhi phan, mau theo dinh, dinh trung vi tri duoc han lai (giu mau mat truoc) */
export function toPLY(mesh) {
  const w = hanDinh(f32(mesh.positions)), nd = w.tu.length, I = mesh.indices, nt = I.length / 3, c = mesh.colors && mau8(mesh.colors, mesh.positions.length / 3);
  const n0 = mesh.normals ? f32(mesh.normals) : null, hd = enc(`ply\nformat binary_little_endian 1.0\ncomment khoi 3D tu anh\nelement vertex ${nd}\nproperty float x\nproperty float y\nproperty float z\n${n0 ? 'property float nx\nproperty float ny\nproperty float nz\n' : ''}${c ? 'property uchar red\nproperty uchar green\nproperty uchar blue\n' : ''}element face ${nt}\nproperty list uchar int vertex_indices\nend_header\n`);
  const cd = 12 + (n0 ? 12 : 0) + (c ? 3 : 0), out = new Uint8Array(hd.length + nd * cd + nt * 13), d = new DataView(out.buffer); out.set(hd); let o = hd.length;
  for (let j = 0; j < nd; j++) { const i = w.tu[j]; for (let k = 0; k < 3; k++, o += 4) d.setFloat32(o, w.positions[j * 3 + k], true); if (n0) for (let k = 0; k < 3; k++, o += 4) d.setFloat32(o, n0[i * 3 + k], true); if (c) for (let k = 0; k < 3; k++) out[o++] = c[i * 3 + k]; }
  for (let t = 0; t < nt; t++) { out[o++] = 3; for (let k = 0; k < 3; k++, o += 4) d.setInt32(o, w.ve[I[t * 3 + k]], true); } return out;
}

let BANG; const crc = b => { if (!BANG) { BANG = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; BANG[i] = c; } } let c = -1; for (let i = 0; i < b.length; i++) c = BANG[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
/** Zip khong nen. files: [[ten, Uint8Array], ...] */
export function zip(files, ngay = new Date()) {
  const dt = ngay.getFullYear() - 1980 << 9 | ngay.getMonth() + 1 << 5 | ngay.getDate(), tm = ngay.getHours() << 11 | ngay.getMinutes() << 5 | ngay.getSeconds() >> 1, ks = files.map(([t, b]) => ({ t: enc(t), b, c: crc(b) }));
  const n = ks.reduce((s, k) => s + 76 + 2 * k.t.length + k.b.length, 22), out = new Uint8Array(n), d = new DataView(out.buffer); let o = 0;
  const dau = (k, p) => { d.setUint16(p, 20, true); d.setUint16(p + 2, 0x800, true); d.setUint16(p + 4, 0, true); d.setUint16(p + 6, tm, true); d.setUint16(p + 8, dt, true); d.setUint32(p + 10, k.c, true); d.setUint32(p + 14, k.b.length, true); d.setUint32(p + 18, k.b.length, true); d.setUint16(p + 22, k.t.length, true); };
  for (const k of ks) { k.o = o; d.setUint32(o, 0x04034b50, true); dau(k, o + 4); out.set(k.t, o + 30); out.set(k.b, o + 30 + k.t.length); o += 30 + k.t.length + k.b.length; } const cd = o;
  for (const k of ks) { d.setUint32(o, 0x02014b50, true); d.setUint16(o + 4, 20, true); dau(k, o + 6); d.setUint32(o + 42, k.o, true); out.set(k.t, o + 46); o += 46 + k.t.length; }
  d.setUint32(o, 0x06054b50, true); d.setUint16(o + 8, ks.length, true); d.setUint16(o + 10, ks.length, true); d.setUint32(o + 12, o - cd, true); d.setUint32(o + 16, cd, true); return out;
}
/** OBJ + MTL + anh trong mot zip. Dinh han theo vi tri nen khoi van kin. */
export function toOBJzip(mesh, imgBytes = null, name = 'khoi-noi') {
  name = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'khoi';
  const p = f32(mesh.positions), I = mesh.indices, w = hanDinh(p), n = f32(mesh.normals || tinhPhap(p, I)), uv = mesh.uvs, nd = p.length / 3, c = mesh.colors && mau8(mesh.colors, nd), img = `${name}.${laPNG(imgBytes) ? 'png' : 'jpg'}`, coAnh = !!(imgBytes?.length && uv), f = v => String(+v.toFixed(6));
  const L = [`mtllib ${name}.mtl`, `o ${name}`], P = w.positions; for (let i = 0; i < P.length; i += 3) { const k = w.tu[i / 3] * 3; L.push(`v ${f(P[i])} ${f(P[i + 1])} ${f(P[i + 2])}` + (c ? ` ${f(c[k] / 255)} ${f(c[k + 1] / 255)} ${f(c[k + 2] / 255)}` : '')); }
  if (uv) for (let i = 0; i < nd; i++) L.push(`vt ${f(uv[i * 2])} ${f(uv[i * 2 + 1])}`); for (let i = 0; i < nd; i++) L.push(`vn ${f(n[i * 3])} ${f(n[i * 3 + 1])} ${f(n[i * 3 + 2])}`);
  const mat = (t, [b, m]) => { if (!m) return; L.push('usemtl ' + t); for (let k = b; k < b + m; k += 3) { let s = 'f'; for (let q = 0; q < 3; q++) { const i = I[k + q]; s += ` ${w.ve[i] + 1}/${uv ? i + 1 : ''}/${i + 1}`; } L.push(s); } };
  const g = mesh.groups; mat('mat_truoc', g ? g.front : [0, I.length]); if (g) mat('day', g.back);
  const mtl = `newmtl mat_truoc\nKa 1 1 1\nKd 1 1 1\nKs 0 0 0\nillum 1\n${coAnh ? `map_Kd ${img}\n` : ''}\nnewmtl day\nKa .78 .76 .72\nKd .78 .76 .72\nKs 0 0 0\nillum 1\n`;
  return zip([[`${name}.obj`, enc(L.join('\n') + '\n')], [`${name}.mtl`, enc(mtl)], ...(coAnh ? [[img, imgBytes]] : [])]);
}
