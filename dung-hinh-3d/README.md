# Dựng hình 3D

Trang web: https://tuongphanbase.github.io/dung-hinh-3d/

Tạm thời trang nằm trong thư mục `dung-hinh-3d/` của repo tuongphanbase.github.io; sau này chuyển sang repo riêng cùng tên thì địa chỉ trang giữ nguyên.

Dựng mô hình 3D từ video và ảnh, xem, đo, cắt bớt rồi lưu ra GLB, OBJ, STL, PLY.

- **Cả ngôi nhà, đồ vật (từ video):** chạy `colab/dung-mo-hinh.ipynb` trên Google Colab có GPU T4, rồi mở tệp `mo-hinh.glb` ở trang.
- **Khối nổi từ một ảnh:** chạy ngay trong trình duyệt, ảnh không rời khỏi máy. Lần đầu tải 45 đến 59 MB từ chính trang này.

## Trong thư mục
| Đường dẫn | Là gì |
|---|---|
| `index.html`, `kieu.css`, `app.js` | trang và khung nhìn 3D |
| `tho.js`, `noi.js`, `xuat.js` | dựng khối nổi từ một ảnh (chạy trong Web Worker), ghi tệp |
| `colab/o-ma.txt`, `colab/dung-mo-hinh.ipynb` | ô mã Colab và sổ chứa đúng ô mã đó |
| `mau/nha.*`, `mau/mat-tien.jpg` | nhà mẫu, video mẫu, ảnh mặt tiền: đều do máy vẽ bằng Blender, không phải nhà thật |
| `mau/tuong.glb` | tượng dựng từ ảnh của [Buddha Dataset](https://github.com/alicevision/dataset_buddha) (S. Gasparini, F. Castan, Y. Lanthony, CC BY 4.0) |
| `cong-cu/`, `thu/` | lấy lại tệp nặng từ nguồn gốc; kiểm thử |
| `lib/`, `ort/`, `model/` | thư viện và mô hình của bên khác, kèm giấy phép |

## Tệp nặng
`ort/` (bộ chạy mô hình) và `model/` (mô hình) khoảng 99 MB, để ngay trong thư mục cho trang tự chạy, không gọi máy chủ khác. Muốn lấy lại từ nguồn gốc và nén lại y hệt từng byte:

```
python3 -m pip install onnx==1.24.0 onnxruntime==1.32.0 sympy
python3 cong-cu/lay-tep-lon.py
node --test thu/trang.test.mjs
```

## Phần mềm của bên khác
- [three.js](https://github.com/mrdoob/three.js) 0.188 (MIT). Đường dẫn import trong `lib/` được đổi sang tương đối.
- [onnxruntime-web](https://github.com/microsoft/onnxruntime) 1.31.1 (MIT).
- [Depth Anything V2 Small](https://github.com/DepthAnything/Depth-Anything-V2) (Apache 2.0), tệp ONNX từ [fabio-sim/Depth-Anything-ONNX](https://github.com/fabio-sim/Depth-Anything-ONNX), đã nén lại xuống 8 bit. Các cỡ Base và Large không cho dùng thương mại nên không dùng ở đây.
- [U²-Net](https://github.com/xuebinqin/U-2-Net) bản nhỏ (Apache 2.0).
- Trên Colab, cài từ conda-forge: [COLMAP](https://github.com/colmap/colmap) (BSD), [OpenMVS](https://github.com/cdcseacave/openMVS) (AGPL 3.0), FFmpeg (GPL).

Mô hình để xem và ước lượng, không đủ chính xác để đo xây sửa.
