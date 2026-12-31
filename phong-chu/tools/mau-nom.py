# Tạo bản rút gọn của phông Nôm Na Tống, chỉ gồm chữ trong các câu mẫu,
# để trang hiện chữ Nôm ngay mà không phải tải cả 6,6 MB.
# Chạy lại mỗi khi sửa câu mẫu trong fonts.json:
#   python3 -m pip install fonttools brotli
#   python3 tools/mau-nom.py
import json, os
from fontTools import subset

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
data = json.load(open(os.path.join(root, 'fonts.json'), encoding='utf8'))
text = ''.join(s['nom'] + s['qn'] for s in data['samples'])
# Thêm chữ cái tiếng Việt và ký tự thường gặp để khung gõ không bị lẫn phông khác.
vowels = 'aăâeêioôơuưy'
marks = ['\u0300', '\u0301', '\u0303', '\u0309', '\u0323']
import unicodedata
extra = ''.join(unicodedata.normalize('NFC', v + m) for v in vowels for m in marks)
extra += ''.join(chr(c) for c in range(0x20, 0x7f)) + 'ăâđêôơưĂÂĐÊÔƠƯ' + '，。、；：？！「」'
chars = sorted(set(text + extra + extra.upper()) - {'\n'})

src = os.path.join(root, 'phong/nom-na-tong/NomNaTong-Regular.woff2')
out = os.path.join(root, 'phong/nom-na-tong/NomNaTong-mau.woff2')
opts = subset.Options()
opts.flavor = 'woff2'
opts.name_IDs = ['*']
opts.name_languages = ['*']
font = subset.load_font(src, opts)
sub = subset.Subsetter(opts)
sub.populate(text=''.join(chars))
sub.subset(font)
subset.save_font(font, out, opts)
print(out, os.path.getsize(out), 'byte,', len(chars), 'ký tự')
