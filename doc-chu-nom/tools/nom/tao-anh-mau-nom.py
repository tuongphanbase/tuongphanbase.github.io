# Dựng test/anh-mau/cot-nom.png: 8 chữ cắt từ các trang để riêng của bộ Nôm OCR Training Corpus
# (Aerbote88/nom-ocr-data, nhãn CC BY 4.0), xếp thành một cột trên nền giấy.
# python3 -I tools/nom/tao-anh-mau-nom.py <đường dẫn chars.parquet>
import sys, io, json, hashlib, random
import pyarrow.parquet as pq
from PIL import Image
t = pq.read_table(sys.argv[1], columns=['image', 'label', 'slug', 'page'])
L = t.column('label').to_pylist(); S = t.column('slug').to_pylist(); P = t.column('page').to_pylist()
classes = set(json.load(open('models/chu-nom.json')))
val = [i for i in range(t.num_rows) if int(hashlib.md5(f'{S[i]}/{P[i]}'.encode()).hexdigest(), 16) % 10 == 0 and L[i] in classes]
ext = [i for i in val if ord(L[i]) >= 0x20000]; han = [i for i in val if ord(L[i]) < 0x20000]
random.seed(2027); pick = random.sample(ext, 5) + random.sample(han, 3); random.shuffle(pick)
W = 64; cells = []
for i in pick:
    im = Image.open(io.BytesIO(t.column('image')[i].as_py()['bytes'])).convert('RGB')
    r = (W - 8) / max(im.size); cells.append(im.resize((max(1, round(im.width * r)), max(1, round(im.height * r)))))
H = sum(c.height + 12 for c in cells) + 40
col = Image.new('RGB', (W + 40, H), (228, 218, 196)); y = 20
for c in cells:
    col.paste(c, (20 + (W - c.width) // 2, y)); y += c.height + 12
col.save('test/anh-mau/cot-nom.png')
json.dump({'tep': 'cot-nom.png', 'doc': ''.join(L[i] for i in pick), 'nguon': [f'{S[i]} trang {P[i]}' for i in pick]}, open('test/anh-mau/cot-nom.json', 'w'), ensure_ascii=False, indent=1)
print(''.join(L[i] for i in pick))
