# Lấy và dựng lại các tệp nặng của trang Dựng hình 3D (thư mục ort/ và model/).
# Chạy trong thư mục dung-hinh-3d/, cần Python 3.11 trở lên:
#   python3 -m pip install onnx==1.24.0 onnxruntime==1.32.0 sympy
#   python3 cong-cu/lay-tep-lon.py
# Mỗi tệp tải về và mỗi tệp làm ra đều phải khớp SHA-256 ghi dưới đây, lệch thì dừng.
# Chạy lại được nhiều lần: tệp nào đã đúng thì bỏ qua.
import hashlib, io, os, subprocess, sys, tarfile, tempfile, urllib.request

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
NPM = 'https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.31.1.tgz'
NPM_SHA = 'bdccdb9fbb9ab537247c0c734e9b1d2b1b338b4f2a09faa58f0dc1cfa27c312c'
DA = 'https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits_dynamic.onnx'
DA_SHA = '46c4e8eeda3a27f34701831b6a2ec7753d7b38779b215acb5633424703deed8f'
U2 = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx'
KQ = {
    'ort/ort-wasm-simd-threaded.asyncify.mjs': '59cf781530e1a16df2a291d78798e3ec1152467edaec402d6f9599d85047c302',
    'ort/ort-wasm-simd-threaded.mjs': '30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3',
    'ort/ort.wasm.min.mjs': 'c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234',
    'ort/ort.webgpu.min.mjs': '329cd956772397a1aedd668e911195d39afefb182f6fc14aafa4f08ac8d8f379',
    'ort/ort-wasm-simd-threaded.asyncify.wasm': 'ca319e9539cd0f1e291cf56074760121eaf39650f5dbf84b6e52c07f4b2944ec',
    'ort/ort-wasm-simd-threaded.wasm': '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d',
    'model/dav2s-s8.onnx': 'b7a0d8e502e0f6775930165ddeace9841bac1dbc12c379e84005154679a6a6e7',
    'model/dav2s-w8.onnx': 'b88a0c1a74f122de459d46ac6062829ede8db577b04f1866f6dbd8cb61b27b45',
    'model/u2netp.onnx': '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',
}


def bam(b):
    return hashlib.sha256(b).hexdigest()


def dung(ten):
    p = os.path.join(GOC, ten)
    return os.path.exists(p) and bam(open(p, 'rb').read()) == KQ[ten]


def tai(url, sha):
    print('tải', url, flush=True)
    b = urllib.request.urlopen(url, timeout=300).read()
    if bam(b) != sha:
        sys.exit(f'SAI SHA-256: {url}\n  có {bam(b)}\n  cần {sha}')
    return b


def ghi(ten, b):
    if bam(b) != KQ[ten]:
        sys.exit(f'SAI SHA-256: {ten}\n  có {bam(b)}\n  cần {KQ[ten]}')
    p = os.path.join(GOC, ten)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f:
        f.write(b)
    print('xong', ten, len(b), flush=True)


ort = [t for t in KQ if t.startswith('ort/') and not dung(t)]
if ort:
    goi = tarfile.open(fileobj=io.BytesIO(tai(NPM, NPM_SHA)), mode='r:gz')
    for t in ort:
        ghi(t, goi.extractfile('package/dist/' + t[4:]).read())
if not dung('model/u2netp.onnx'):
    ghi('model/u2netp.onnx', tai(U2, KQ['model/u2netp.onnx']))
if not (dung('model/dav2s-s8.onnx') and dung('model/dav2s-w8.onnx')):
    with tempfile.TemporaryDirectory() as tam:
        with open(os.path.join(tam, 'fp32.onnx'), 'wb') as f:
            f.write(tai(DA, DA_SHA))
        print('nén mô hình đo chiều sâu xuống 8 bit', flush=True)
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nen-mo-hinh.py'),
                        os.path.join(tam, 'fp32.onnx'), tam], check=True)
        for t in ('model/dav2s-s8.onnx', 'model/dav2s-w8.onnx'):
            with open(os.path.join(tam, t[6:]), 'rb') as f:
                ghi(t, f.read())
print(f'ĐỦ: {len(KQ)} tệp nặng đều đúng')
