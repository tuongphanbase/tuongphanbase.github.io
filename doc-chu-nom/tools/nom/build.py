import pyarrow.parquet as pq, io, numpy as np, collections, json, hashlib
from PIL import Image
from prep import norm
t = pq.read_table('/home/user/nomdata/chars.parquet', columns=['image', 'label', 'slug', 'page'])
labels = t.column('label').to_pylist(); slugs = t.column('slug').to_pylist(); pages = t.column('page').to_pylist()
cnt = collections.Counter(labels)
classes = sorted([c for c, n in cnt.items() if n >= 3])
idx = {c: i for i, c in enumerate(classes)}
X = []; Y = []; V = []
imgs = t.column('image')
for i in range(t.num_rows):
    l = labels[i]
    if l not in idx: continue
    im = Image.open(io.BytesIO(imgs[i].as_py()['bytes'])).convert('RGB')
    X.append(norm(im)); Y.append(idx[l])
    h = int(hashlib.md5(f'{slugs[i]}/{pages[i]}'.encode()).hexdigest(), 16) % 10
    V.append(h == 0)
X = np.stack(X); Y = np.array(Y); V = np.array(V)
np.savez_compressed('data.npz', X=X, Y=Y, V=V)
json.dump(classes, open('classes.json', 'w'), ensure_ascii=False)
print(X.shape, len(classes), V.sum())
