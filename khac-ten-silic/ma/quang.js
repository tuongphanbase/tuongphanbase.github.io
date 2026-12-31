/* Mô phỏng ảnh quang học của một mặt nạ qua thấu kính có khẩu độ giới hạn.
   Cách tính: Abbe, nguồn sáng tròn kết hợp một phần, trường vô hướng, lấy nét chuẩn.
   Mọi thứ chỉ phụ thuộc tỉ số cỡ chữ / (λ/NA), nên tính một lần dùng cho mọi máy. */
(function (g) {
  'use strict';
  // Biến đổi Fourier nhanh, tại chỗ, độ dài là lũy thừa của 2
  function bang(n) {
    const c = new Float64Array(n / 2), s = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = Math.sin(2 * Math.PI * i / n); }
    const dao = new Uint32Array(n); const b = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let k = 0; k < b; k++) if (i >> k & 1) r |= 1 << (b - 1 - k); dao[i] = r; }
    return { n, c, s, dao };
  }
  const kho = {}; const layBang = n => kho[n] || (kho[n] = bang(n));
  function fft1(re, im, o, d, t, nguoc) {
    const n = t.n;
    for (let i = 0; i < n; i++) { const j = t.dao[i]; if (j > i) {
      const a = o + i * d, b = o + j * d; let x = re[a]; re[a] = re[b]; re[b] = x; x = im[a]; im[a] = im[b]; im[b] = x; } }
    for (let m = 2; m <= n; m <<= 1) {
      const h = m >> 1, buoc = n / m;
      for (let k = 0; k < h; k++) {
        const wr = t.c[k * buoc], wi = nguoc ? t.s[k * buoc] : -t.s[k * buoc];
        for (let i = k; i < n; i += m) {
          const a = o + i * d, b = o + (i + h) * d;
          const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        }
      }
    }
  }
  function fft2(re, im, W, H, nguoc, coHang) {
    const tw = layBang(W), th = layBang(H);
    for (let y = 0; y < H; y++) if (!coHang || coHang[y]) fft1(re, im, y * W, 1, tw, nguoc);
    for (let x = 0; x < W; x++) fft1(re, im, x, W, th, nguoc);
  }
  // Các điểm của nguồn sáng tròn (nửa mặt phẳng; nửa kia cho cùng cường độ vì mặt nạ là số thực)
  function nguon(sigma, vong) {
    const ds = [[0, 0, 0.5]];
    for (let r = 1; r <= vong; r++) { const n = 3 * r;
      for (let i = 0; i < n; i++) { const a = Math.PI * (i + 0.5) / n, p = sigma * r / vong; ds.push([p * Math.cos(a), p * Math.sin(a), r === vong ? 0.7 : 1]); } }
    return ds;
  }
  /* mat: Float32Array W*H, 1 là chỗ sáng lọt qua. L: λ/NA tính bằng điểm ảnh. */
  function anhQuang(mat, W, H, L, tuy) {
    const { sigma = 0.8, vong = 3 } = tuy || {};
    const N = W * H, Fr = new Float64Array(N), Fi = new Float64Array(N);
    Fr.set(mat); fft2(Fr, Fi, W, H, false);
    const I = new Float32Array(N), f0 = 1 / L; let tong = 0;
    const re = new Float64Array(N), im = new Float64Array(N);
    for (const [sx, sy, tr] of nguon(sigma, vong)) {
      const coHang = new Uint8Array(H); re.fill(0); im.fill(0); const ox = sx * f0, oy = sy * f0;
      for (let y = 0; y < H; y++) { const fy = (y < H / 2 ? y : y - H) / H + oy; const c2 = f0 * f0 - fy * fy; if (c2 < 0) continue; coHang[y] = 1;
        for (let x = 0; x < W; x++) { const fx = (x < W / 2 ? x : x - W) / W + ox;
          if (fx * fx <= c2) { const k = y * W + x; re[k] = Fr[k]; im[k] = Fi[k]; } } }
      fft2(re, im, W, H, true, coHang);
      for (let k = 0; k < N; k++) I[k] += tr * (re[k] * re[k] + im[k] * im[k]);
      tong += tr;
    }
    const s = 1 / (tong * N * N); for (let k = 0; k < N; k++) I[k] *= s;
    return I;
  }
  /* Ngưỡng chất cản quang: chọn liều sao cho diện tích in ra bằng diện tích trên mặt nạ. */
  function nguong(I, mat) {
    let can = 0; for (const v of mat) can += v;
    let mx = 0; for (const v of I) if (v > mx) mx = v;
    const n = 4096, h = new Uint32Array(n + 1); for (const v of I) h[Math.floor(v / mx * n)]++;
    let d = 0, i = n; for (; i > 0; i--) { d += h[i]; if (d >= can) break; }
    return i / n * mx;
  }
  /* Tương phản giữa nét và nền, đo ngay trên hình: 1 là trắng đen rõ, 0 là xám đều. */
  function tuongPhan(I, mat) {
    let a = 0, na = 0, b = 0, nb = 0;
    for (let k = 0; k < I.length; k++) if (mat[k] > 0.9) { a += I[k]; na++; }
    a /= na || 1; const t = a; for (let k = 0; k < I.length; k++) if (mat[k] < 0.1 && I[k] > t * 0.02) { b += I[k]; nb++; }
    b /= nb || 1; return (a - b) / (a + b || 1);
  }
  g.Quang = { fft2, anhQuang, nguong, tuongPhan };
})(typeof self !== 'undefined' ? self : globalThis);
