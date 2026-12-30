#!/bin/sh
# Dựng lại models/ từ gói rapidocr trên PyPI (Apache 2.0).
# Cần python3 với onnx và numpy. Chạy từ thư mục gốc của repo: sh tools/lam-mo-hinh.sh
set -e
TMP=$(mktemp -d)
python3 -m pip download --no-deps rapidocr==3.10.1 -d "$TMP"
python3 -I -c "import zipfile,sys,glob; zipfile.ZipFile(glob.glob(sys.argv[1]+'/rapidocr-*.whl')[0]).extractall(sys.argv[1]+'/x')" "$TMP"
M="$TMP/x/rapidocr/models"
python3 -I tools/luu-fp16.py "$M/PP-OCRv6_det_small.onnx" models/tim-chu.onnx
python3 -I tools/luu-fp16.py "$M/PP-OCRv6_rec_small.onnx" models/nhan-chu.onnx
python3 -I -c "
import onnx,sys
m=onnx.load(sys.argv[1],load_external_data=False)
v=[p.value for p in m.metadata_props if p.key=='character'][0]
open('models/bang-chu.txt','w',encoding='utf-8').write(v)" "$M/PP-OCRv6_rec_small.onnx"
echo "Xong. Chạy npm test để kiểm."
