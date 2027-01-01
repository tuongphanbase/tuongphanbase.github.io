// Chạy mô hình trong một luồng riêng để trang không bị đứng.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs';
import { Reader } from './ocr.js';
import { loadKeys } from './lib.js';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

const MODELS = { det: 'models/tim-chu.onnx', rec: 'models/nhan-chu.onnx', keys: 'models/bang-chu.txt', nom: 'models/chu-nom.onnx', nomClasses: 'models/chu-nom.json' };
let readerPromise = null;

async function fetchBytes(url, label, part) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Không tải được ${url} (${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(); const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    chunks.push(value); got += value.length;
    self.postMessage({ type: 'progress', text: `Đang tải ${label}: ${Math.round(got / total * 100)}%`, part });
  }
  const out = new Uint8Array(got); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

function getReader() {
  if (!readerPromise) {
    readerPromise = (async () => {
      const [keys, det, rec, nom, nomClasses] = await Promise.all([
        fetch(MODELS.keys).then((r) => r.text()),
        fetchBytes(MODELS.det, 'mô hình tìm chữ', 'det'),
        fetchBytes(MODELS.rec, 'mô hình nhận chữ', 'rec'),
        fetchBytes(MODELS.nom, 'mô hình chữ Nôm', 'nom'),
        fetch(MODELS.nomClasses).then((r) => r.json()),
      ]);
      self.postMessage({ type: 'progress', text: 'Đang khởi động mô hình' });
      return Reader.create(ort, det, rec, loadKeys(keys), {}, nom, nomClasses);
    })();
    readerPromise.catch(() => { readerPromise = null; });
  }
  return readerPromise;
}

self.onmessage = async (e) => {
  const { id, type, img, options } = e.data;
  try {
    if (type === 'load') { await getReader(); self.postMessage({ id, type: 'ready' }); return; }
    const reader = await getReader();
    const result = await reader.read(img, { ...options, onProgress: (text) => self.postMessage({ type: 'progress', text }) });
    self.postMessage({ id, type: 'result', result });
  } catch (err) {
    self.postMessage({ id, type: 'error', message: String(err && err.message || err) });
  }
};
