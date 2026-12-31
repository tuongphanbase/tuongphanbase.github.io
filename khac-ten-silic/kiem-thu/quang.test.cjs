const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ma = f => path.join(__dirname, '..', 'ma', f); require(ma('quang.js'));
const W = 128, H = 32, Q = globalThis.Quang;
const soc = (p, k1) => { const m = new Float32Array(W * H); for (let i = 0; i < m.length; i++) m[i] = Math.floor(i % W / p) % 2; const I = Q.anhQuang(m, W, H, p / k1).slice(16 * W, 17 * W); const a = Math.min(...I), b = Math.max(...I); return (b - a) / (b + a); };
test('nền sáng đều cho cường độ 1', () => assert.ok(Math.abs(Q.anhQuang(new Float32Array(W * H).fill(1), W, H, 10)[300] - 1) < 1e-3));
test('vân sọc tắt dưới k1 = 0,5 / (1 + 0,8) và hiện lại phía trên', () => { assert.ok(soc(8, 0.27) < 0.01); assert.ok(soc(8, 0.3) > 0.05); assert.ok(soc(8, 0.8) > 0.8); });
test('thợ chạy nền cho cùng kết quả', () => { let r; const c = vm.createContext({ postMessage: m => { r = m; } }); c.self = c; c.importScripts = f => vm.runInContext(fs.readFileSync(ma(f), 'utf8'), c); vm.runInContext(fs.readFileSync(ma('tho.js'), 'utf8'), c);
  const mat = new Float32Array(W * H); mat.fill(1, 1500, 1540); c.onmessage({ data: { id: 1, mat, W, H, L: 9 } }); assert.deepEqual([...r.I], [...Q.anhQuang(mat, W, H, 9)]); });
test('mọi nguồn là https và có tên', () => { const { NGUON, MAY } = require(ma('so-lieu.js')); for (const [t, u] of Object.values(NGUON)) { assert.ok(t); assert.match(u, /^https:\/\//); } assert.equal(MAY.length, 6); });
