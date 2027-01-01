# Đo trên các trang để riêng (10% số trang, chọn theo băm tên sách/trang): mô hình chữ Hán (PaddleOCR),
# mô hình chữ Nôm, và cách gộp hai mô hình.
import pyarrow.parquet as pq, io, numpy as np, json, hashlib, onnxruntime as ort, cv2, sys
from PIL import Image
sys.path.insert(0, '/home/user/nomtrain'); from prep import norm
M = '/home/user/doc-chu-nom/models/'
rec = ort.InferenceSession(M + 'nhan-chu.onnx'); nom = ort.InferenceSession(sys.argv[1] if len(sys.argv) > 1 else 'nom.onnx')
chars = [''] + open(M + 'bang-chu.txt', encoding='utf-8').read().split('\n') + [' ']
classes = json.load(open('classes.json'))
t = pq.read_table('/home/user/nomdata/chars.parquet', columns=['image', 'label', 'slug', 'page'])
L = t.column('label').to_pylist(); S = t.column('slug').to_pylist(); P = t.column('page').to_pylist(); I = t.column('image')
val = [i for i in range(t.num_rows) if int(hashlib.md5(f'{S[i]}/{P[i]}'.encode()).hexdigest(), 16) % 10 == 0]
def paddle(im):
    a = np.asarray(im)[:, :, ::-1]; h, w = a.shape[:2]; side = max(w + 8, h + 8)
    sq = np.full((side, side, 3), 255, np.uint8); sq[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = a
    x = cv2.resize(sq, (48, 48)).astype(np.float32) / 255; x = (x - 0.5) / 0.5
    o = rec.run(None, {'x': x.transpose(2, 0, 1)[None]})[0][0]
    best = None
    for row in o:
        i = int(row.argmax())
        if i != 0 and chars[i] != ' ' and (best is None or row[i] > best[1]): best = (chars[i], float(row[i]), row)
    if best is None: return None
    top = np.argsort(-best[2])[:5]
    return {'ch': best[0], 'p': best[1], 'alts': [{'ch': chars[j], 'p': float(best[2][j])} for j in top if chars[j] and chars[j] != best[0] and j != 0]}
R = []
X = []
for i in val:
    im = Image.open(io.BytesIO(I[i].as_py()['bytes'])).convert('RGB')
    R.append(paddle(im)); X.append(norm(im))
X = np.stack(X).astype(np.float32)[:, None] / 255
lg = np.concatenate([nom.run(None, {'x': X[k:k + 256]})[0] for k in range(0, len(X), 256)])
e = np.exp(lg - lg.max(1, keepdims=True)); pr = e / e.sum(1, keepdims=True)
NT = [[{'ch': classes[j], 'p': float(pr[k, j])} for j in np.argsort(-pr[k])[:5]] for k in range(len(val))]
y = [L[i] for i in val]; n = len(y)
keys = set(chars); isnom = [len(c) == 1 and ord(c) >= 0x20000 for c in y]
def acc(pred, mask=None):
    idx = [k for k in range(n) if mask is None or mask[k]]
    return round(sum(pred[k] == y[k] for k in idx) / len(idx), 4), len(idx)
pp = [r['ch'] if r else None for r in R]; nn_ = [a[0]['ch'] for a in NT]
print('mẫu', n, 'chữ Ext B trở đi', sum(isnom))
print('PaddleOCR', acc(pp), 'chỉ chữ Ext B+', acc(pp, isnom))
print('mô hình Nôm', acc(nn_), 'chỉ chữ Ext B+', acc(nn_, isnom))
best = None
for mn in [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]:
    for mg in [-0.3, -0.2, -0.1, 0, 0.1, 0.2]:
        pred = []
        for k in range(n):
            nt = NT[k][0]; r = R[k]
            pred.append(nt['ch'] if nt['p'] >= mn and (r is None or nt['p'] > r['p'] + mg) else (r['ch'] if r else nt['ch']))
        a = acc(pred)[0]
        if best is None or a > best[0]: best = (a, mn, mg, acc(pred, isnom))
print('gộp tốt nhất', best)
top5 = sum(y[k] in [a['ch'] for a in NT[k]] + ([R[k]['ch']] + [a['ch'] for a in R[k]['alts']] if R[k] else []) for k in range(n)) / n
print('đúng nằm trong các chữ gợi ý', round(top5, 4))
