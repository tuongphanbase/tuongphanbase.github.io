import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import * as ort from 'onnxruntime-web';
import { Reader } from '../ocr.js';
import { loadKeys } from '../lib.js';

export const root = new URL('..', import.meta.url);
export const readPng = (p) => { const png = PNG.sync.read(readFileSync(new URL(p, root))); return { w: png.width, h: png.height, data: new Uint8ClampedArray(png.data) }; };
let reader;
export async function getReader() {
  if (reader) return reader;
  ort.env.wasm.numThreads = 1;
  const chars = loadKeys(readFileSync(new URL('models/bang-chu.txt', root), 'utf8'));
  const nomClasses = JSON.parse(readFileSync(new URL('models/chu-nom.json', root), 'utf8'));
  reader = await Reader.create(ort, readFileSync(new URL('models/tim-chu.onnx', root)), readFileSync(new URL('models/nhan-chu.onnx', root)), chars, {}, readFileSync(new URL('models/chu-nom.onnx', root)), nomClasses);
  return reader;
}
