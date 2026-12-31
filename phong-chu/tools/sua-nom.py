# Tạo phong/nom-na-tong/NomNaTong-Regular.woff2 từ tệp TTF gốc (bản phát hành 5.210).
# Bảng cmap dạng 14 (biến thể chữ) của bản gốc có mục trùng, làm trình duyệt bỏ cả phông,
# nên ở đây bỏ mục trùng rồi lưu sang WOFF2. Không đổi gì khác.
#   python3 tools/sua-nom.py đường/dẫn/NomNaTong-Regular.ttf
import os, sys
from fontTools.ttLib import TTFont

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
font = TTFont(sys.argv[1])
removed = 0
for table in font['cmap'].tables:
    if table.format != 14:
        continue
    for vs, pairs in table.uvsDict.items():
        seen, keep = set(), []
        for uv, glyph in pairs:
            if uv in seen:
                removed += 1
                continue
            seen.add(uv)
            keep.append((uv, glyph))
        table.uvsDict[vs] = keep
font.flavor = 'woff2'
out = os.path.join(root, 'phong/nom-na-tong/NomNaTong-Regular.woff2')
font.save(out)
print(out, os.path.getsize(out), 'byte, bỏ', removed, 'mục trùng')
