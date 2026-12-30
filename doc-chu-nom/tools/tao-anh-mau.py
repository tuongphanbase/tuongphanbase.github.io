# Dựng ảnh mẫu cho kiểm thử: chữ Hán in bằng phông WenQuanYi Zen Hei.
# python3 tools/tao-anh-mau.py  (cần Pillow, numpy và phông wqy-zenhei)
import json, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
OUT = 'test/anh-mau/'
rng = np.random.default_rng(7)

def cot(cols, size=46, bg='white', fg='black', cw=78, ch=60, noise=False):
    f = ImageFont.truetype(F, size)
    W = cw * len(cols) + 60; H = ch * max(map(len, cols)) + 60
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im)
    for ci, c in enumerate(cols):
        for ri, x in enumerate(c): d.text((W - cw - ci * cw + 4, 30 + ri * ch), x, font=f, fill=fg)
    if noise:
        im = im.filter(ImageFilter.GaussianBlur(1.1)); a = np.array(im).astype(np.int16)
        a += rng.integers(-28, 28, a.shape, dtype=np.int16); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return im

def ngang(text, size=70, bg=(150, 20, 20), fg=(240, 200, 90)):
    f = ImageFont.truetype(F, size)
    W = 100 * len(text) + 80; H = 160
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im)
    for i, x in enumerate(reversed(text)):  # hoành phi: đọc từ phải sang trái
        d.text((40 + i * 100, 40), x, font=f, fill=fg)
    return im

mau = []
tho = ['南國山河南帝居', '截然定分在天書', '如何逆虜來侵犯', '汝等行看取敗虛']
cot(tho).save(OUT + 'nam-quoc-son-ha.png'); mau.append({'tep': 'nam-quoc-son-ha.png', 'doc': tho, 'kieu': 'cot'})
c2 = ['天地玄黃宇宙洪荒', '日月盈昃辰宿列張', '寒來暑往秋收冬藏']
cot(c2, bg=(232, 220, 190), fg=(50, 35, 20), noise=True).save(OUT + 'thien-tu-van-cu.png'); mau.append({'tep': 'thien-tu-van-cu.png', 'doc': c2, 'kieu': 'cot'})
hp = '禪天啟聖'
ngang(hp).save(OUT + 'hoanh-phi.png'); mau.append({'tep': 'hoanh-phi.png', 'doc': [hp], 'kieu': 'ngang-phai-sang-trai'})
json.dump(mau, open(OUT + 'mau.json', 'w'), ensure_ascii=False, indent=1)
