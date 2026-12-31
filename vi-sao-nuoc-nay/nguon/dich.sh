#!/bin/sh
# Dịch lại may/fairy-xiangqi.{js,wasm} từ mã nguồn kèm đây. Cần emscripten (đã dùng bản 3.1.6 của Ubuntu 24.04).
set -e
G="$(cd "$(dirname "$0")" && pwd)"; T="$(mktemp -d)"; cd "$T"
tar xzf "$G/pyffish-0.0.91.tar.gz"; mv pyffish-0.0.91 goc; patch -p1 -d goc < "$G/chay-mot-luong.patch"; mkdir o; cd goc/src
F="-O3 -std=c++17 -msimd128 -DNDEBUG -DLARGEBOARDS -DPRECOMPUTED_MAGICS -DNNUE_EMBEDDING_OFF -DIS_64BIT -DUSE_POPCNT -DNO_PREFETCH -Wno-everything"
for f in $(ls *.cpp syzygy/*.cpp nnue/*.cpp nnue/features/*.cpp | grep -v -E 'pyffish|ffishjs'); do emcc $F -c "$f" -o "../../o/$(echo "$f" | tr / _).o"; done
emcc -O3 -msimd128 ../../o/*.o -o ../../fairy-xiangqi.js -s MODULARIZE=1 -s EXPORT_NAME=FairyXiangqi -s ENVIRONMENT=worker,node -s EXPORTED_FUNCTIONS=_khoi_dong,_lenh -s EXPORTED_RUNTIME_METHODS=ccall -s INITIAL_MEMORY=128MB -s ALLOW_MEMORY_GROWTH=1 -s TOTAL_STACK=8MB -s FILESYSTEM=1 --no-entry
cp ../../fairy-xiangqi.js ../../fairy-xiangqi.wasm "$G/../may/"; echo "Xong"
