/* Thợ chạy nền: chỉ tính ảnh quang học, để trang không bị khựng. */
importScripts('quang.js');
onmessage = e => { const { id, mat, W, H, L } = e.data; const I = Quang.anhQuang(mat, W, H, L); postMessage({ id, I }, [I.buffer]); };
