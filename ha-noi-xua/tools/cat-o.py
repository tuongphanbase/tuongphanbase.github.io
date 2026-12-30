"""Cắt ô (tiles) Web Mercator cho bản đồ cũ đã nắn toạ độ.

Dùng: python3 -I tools/cat-o.py <anh-goc.png> <ban-do.json> <ma-ban-do> <thu-muc-ra> [zmin zmax]

ban-do.json là data/ban-do.json của trang. Phép nắn là phép affine từ toạ độ ảnh (x, y)
sang mét trong một mặt phẳng cục bộ quanh Hà Nội (gốc 21.03 N, 105.85 E), khớp bằng
bình phương tối thiểu từ các điểm khống chế ghi trong ban-do.json.
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

LAT0, LON0 = 21.03, 105.85
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574

def to_m(lat, lon):
    return (np.asarray(lon) - LON0) * KX, -(np.asarray(lat) - LAT0) * KY

def fit_affine(gcps):
    P = np.array([[g['x'], g['y'], 1.0] for g in gcps])
    Q = np.array([to_m(g['lat'], g['lon']) for g in gcps])
    X, *_ = np.linalg.lstsq(P, Q, rcond=None)
    return X.T  # 2x3: [mx, my] = M @ [x, y, 1]

def tile_bounds(z, x, y):
    n = 2 ** z
    lon0 = x / n * 360 - 180; lon1 = (x + 1) / n * 360 - 180
    lat = lambda t: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * t / n))))
    return lat(y), lon0, lat(y + 1), lon1

def lonlat_to_tile(lat, lon, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y

def main():
    src, cfgp, mid, outdir = sys.argv[1:5]
    zmin, zmax = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (12, 16)
    cfg = next(m for m in json.load(open(cfgp, encoding='utf-8'))['maps'] if m['id'] == mid)
    M = fit_affine(cfg['gcps'])
    A = M[:, :2]; b = M[:, 2]; Ai = np.linalg.inv(A)
    img = Image.open(src).convert('RGB')
    W, H = img.size
    mask = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mask)
    d.polygon([tuple(p) for p in cfg['khung']], fill=255)
    for poly in cfg.get('bo', []):
        d.polygon([tuple(p) for p in poly], fill=0)
    rgba = np.dstack([np.asarray(img), np.asarray(mask)]).astype(np.float32)
    # khung ảnh -> lat/lon để biết vùng cần cắt
    corners = []
    for x, y in cfg['khung']:
        mx, my = M @ np.array([x, y, 1.0])
        corners.append((LAT0 - my / KY, LON0 + mx / KX))
    lats = [c[0] for c in corners]; lons = [c[1] for c in corners]
    tiles = {}
    z = zmax; n = 2 ** z
    x0, y0 = lonlat_to_tile(max(lats), min(lons), z)
    x1, y1 = lonlat_to_tile(min(lats), max(lons), z)
    for tx in range(int(x0), int(x1) + 1):
        for ty in range(int(y0), int(y1) + 1):
            px = (tx + (np.arange(256) + 0.5) / 256) / n * 360 - 180
            tyy = ty + (np.arange(256) + 0.5) / 256
            py = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * tyy / n))))
            LON, LAT = np.meshgrid(px, py)
            mx, my = to_m(LAT, LON)
            sx = Ai[0, 0] * (mx - b[0]) + Ai[0, 1] * (my - b[1])
            sy = Ai[1, 0] * (mx - b[0]) + Ai[1, 1] * (my - b[1])
            x0f = np.floor(sx - 0.5); y0f = np.floor(sy - 0.5)
            fx = (sx - 0.5 - x0f)[..., None]; fy = (sy - 0.5 - y0f)[..., None]
            xi = x0f.astype(int); yi = y0f.astype(int)
            ok = (xi >= 0) & (yi >= 0) & (xi + 1 < W) & (yi + 1 < H)
            if not ok.any():
                continue
            xi = np.clip(xi, 0, W - 2); yi = np.clip(yi, 0, H - 2)
            v = (rgba[yi, xi] * (1 - fx) * (1 - fy) + rgba[yi, xi + 1] * fx * (1 - fy)
                 + rgba[yi + 1, xi] * (1 - fx) * fy + rgba[yi + 1, xi + 1] * fx * fy)
            v[..., 3] *= ok
            if (v[..., 3] < 8).all():
                continue
            tiles[(z, tx, ty)] = Image.fromarray(np.clip(v, 0, 255).astype(np.uint8), 'RGBA')
    # các mức nhỏ hơn: ghép 4 ô con rồi thu nhỏ, đỡ răng cưa
    for z in range(zmax - 1, zmin - 1, -1):
        parents = {(z, x // 2, y // 2) for (zz, x, y) in tiles if zz == z + 1}
        for (_, px_, py_) in parents:
            big = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
            for dx in (0, 1):
                for dy in (0, 1):
                    t = tiles.get((z + 1, 2 * px_ + dx, 2 * py_ + dy))
                    if t is not None:
                        big.paste(t, (dx * 256, dy * 256))
            # nhân trước với alpha để mép không bị viền tối
            a = np.asarray(big).astype(np.float32)
            a[..., :3] *= a[..., 3:4] / 255
            small = Image.fromarray(a.astype(np.uint8), 'RGBA').resize((256, 256), Image.LANCZOS)
            s = np.asarray(small).astype(np.float32)
            al = s[..., 3:4]
            s[..., :3] = np.where(al > 0, s[..., :3] * 255 / np.maximum(al, 1), 0)
            tiles[(z, px_, py_)] = Image.fromarray(np.clip(s, 0, 255).astype(np.uint8), 'RGBA')
    count = 0; total = 0
    for (z, tx, ty), im in tiles.items():
        p = os.path.join(outdir, str(z), str(tx)); os.makedirs(p, exist_ok=True)
        fn = os.path.join(p, f'{ty}.webp')
        a = np.asarray(im)[..., 3]
        if (a > 250).all():
            im.convert('RGB').save(fn, 'WEBP', quality=70, method=6)
        else:
            im.save(fn, 'WEBP', quality=70, method=6)
        count += 1; total += os.path.getsize(fn)
    print(mid, 'tiles', count, 'bytes', total)
    return corners

if __name__ == '__main__':
    main()
