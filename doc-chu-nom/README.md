# Đọc chữ Hán Nôm từ ảnh

Trang web: https://tuongphanbase.github.io/doc-chu-nom/

Chọn hoặc chụp ảnh bức hoành phi, câu đối, bia hay trang sách. Trang tìm các cột chữ, đọc từng chữ, rồi cho âm Hán Việt, nghĩa và liên kết sang [Từ điển Hán Việt nhỏ](https://tuongphanbase.github.io/han-viet/) và [Bản đồ chữ Nôm](https://tuongphanbase.github.io/ban-do-chu-nom/).

**Ảnh không rời máy.** Mô hình chạy ngay trong trình duyệt bằng onnxruntime-web (WebAssembly). Trang chỉ tải về mã và mô hình, không gửi ảnh đi đâu.

**Máy đọc, cần người biết chữ soát lại.** Kết quả là bản nháp. Ô màu vàng là chữ máy không chắc; bấm vào một chữ để xem các chữ máy còn đoán, hoặc tự sửa.

## Đọc được tới đâu

- **Chữ Hán in rõ:** khá tốt. Trên ảnh mẫu dựng bằng phông chữ in, trang đọc đúng 100% các bài thơ thường gặp, và khoảng 86% khi chữ là chữ hiếm chọn ngẫu nhiên.
- **Ảnh chụp thật, mộc bản cũ, chữ viết tay:** kém hơn nhiều và chưa đo được ở đây. Một bài báo năm 2025 thử PaddleOCR trên văn bản Hán Nôm thật cho thấy chỉ khoảng 37% số dòng đọc đúng trọn vẹn.
- **Chữ Nôm và sách chép tay, mộc bản:** trang có thêm một mô hình nhỏ tự dạy, nhận 2.407 chữ (875 chữ Nôm ở vùng mã Extension B trở đi), đoán từng ô chữ. Trên các trang để riêng của bộ dữ liệu (không dùng khi dạy), mô hình chữ Hán một mình đúng 67,9% số chữ và không đọc được chữ Nôm nào ở vùng Extension B; mô hình chữ Nôm một mình đúng 91,9%; gộp hai mô hình đúng 93,3% (chữ Nôm vùng Extension B đúng 87,7%), và chữ đúng nằm trong các chữ gợi ý 97,8%. Các trang để riêng vẫn thuộc cùng 14 cuốn sách đã dùng khi dạy, nên với sách khác nét chữ khác, kết quả sẽ thấp hơn.
- **Chữ Nôm ngoài 2.407 chữ đó** thì máy không đọc được.

## Cách làm

1. Mô hình tìm chữ (DB) tìm các vùng có chữ.
2. Vùng cao hơn 1,5 lần bề ngang coi là cột dọc. Nếu phần lớn là cột dọc thì đọc cột từ phải sang trái.
3. Các hộp chữ rời nằm chồng lên nhau trong cùng cột được gộp thành một cột. Mỗi cột được cắt thành từng ô chữ theo khoảng trắng giữa các chữ, rồi xếp các ô thành một hàng ngang. Mô hình nhận chữ của PaddleOCR học chữ viết ngang, nên xếp lại như vậy đọc tốt hơn hẳn so với xoay cả cột.
4. Mô hình nhận chữ (CTC) đọc hàng đó, kèm xác suất và vài chữ ứng viên cho mỗi ô.
5. Mô hình chữ Nôm đoán riêng từng ô (ô được chuẩn hoá thành 48x48: nét đen nền trắng, cắt sát nét). Mỗi ô lấy chữ của mô hình chữ Nôm nếu nó chắc từ 20% và không kém mô hình chữ Hán quá 30 điểm, còn lại lấy chữ của mô hình chữ Hán; chữ của mô hình kia nằm trong phần gợi ý. Ngưỡng này chọn bằng `tools/nom/danh-gia.py`.
6. Chữ sáng trên nền tối (hoành phi chữ vàng nền đỏ) được đảo màu trước khi đọc.
7. Hàng ngang mặc định đọc từ phải sang trái như hoành phi xưa; bỏ ô đánh dấu để đọc trái sang phải.
8. Âm và nghĩa tra trong `data/tra-cuu.json`. Chữ giản thể máy đọc ra được tra theo chữ phồn thể tương ứng.

## Tệp

- `index.html`, `style.css`, `app.js`: giao diện.
- `worker.js`: chạy mô hình trong một luồng riêng. Nạp onnxruntime-web 1.31.1 từ jsDelivr.
- `ocr.js`: ghép mô hình với các bước trên. `lib.js`: các hàm thuần (xử lý ảnh, hậu xử lý, giải mã, tra cứu). `view.js`: dựng HTML kết quả.
- `models/tim-chu.onnx` (5 MB), `models/nhan-chu.onnx` (10,7 MB), `models/bang-chu.txt`: mô hình PP-OCRv6 cỡ nhỏ. Trọng số lưu dạng float16 để tệp nhỏ đi một nửa, khi chạy đổi lại float32 nên kết quả như bản gốc. Cùng mô hình chữ Nôm tổng khoảng 20 MB, dưới xa giới hạn 100 MB một tệp của GitHub nên không cần Git LFS.
- `models/chu-nom.onnx` (3,6 MB), `models/chu-nom.json`: mô hình chữ Nôm tự dạy và danh sách 2.407 chữ.
- `data/tra-cuu.json`: dựng từ `data/du-lieu.json` của repo han-viet, thêm cách đọc kVietnamese của Unihan 18 cho 4.459 chữ khác (gồm nhiều chữ Nôm), tổng 8.340 chữ có âm. Chữ không có âm Hán Việt soát tay thì lấy âm Unihan (kVietnamese), mà Unihan hay ghi âm Nôm (như 低 "đây" thay vì "đê"), nên trang in nghiêng các âm này. `data/sua-am.json` sửa tay âm Hán Việt của khoảng 260 chữ thường gặp; `tools/build-data.mjs` áp vào khi dựng lại.
- `tools/nom/`: các bước dựng mô hình chữ Nôm (chuẩn hoá ảnh, dạy, xuất ONNX, đo).

## Dựng lại

```
sh tools/lam-mo-hinh.sh                                          # mô hình, từ gói rapidocr 3.10.1 trên PyPI
node tools/build-data.mjs ../han-viet/data/du-lieu.json          # dữ liệu tra cứu
python3 tools/tao-anh-mau.py                                     # ảnh mẫu kiểm thử
```

Mô hình chữ Nôm (cần Python với torch, pyarrow, pillow, onnx, onnxruntime, opencv; chạy CPU khoảng 35 phút):

```
# tải chars/train-00000-of-00001.parquet của Aerbote88/nom-ocr-data (bản e1a8556) về nomdata/chars.parquet
python3 tools/nom/build.py        # chuẩn hoá ảnh, chia 10% số trang để riêng
python3 tools/nom/train.py 12     # dạy 12 vòng
python3 tools/nom/export.py && python3 tools/luu-fp16.py nom.onnx models/chu-nom.onnx
python3 tools/nom/danh-gia.py models/chu-nom.onnx
```

Các tệp trong `tools/nom/` đọc dữ liệu ở `/home/user/nomdata/`; sửa đường dẫn nếu để chỗ khác.

## Kiểm thử

```
npm ci
npm test
```

Kiểm thử chạy chính hai mô hình bằng onnxruntime-web trong Node trên ba ảnh mẫu ở `test/anh-mau/`: bài Nam quốc sơn hà viết dọc, ba câu Thiên tự văn trên nền giấy ngả vàng có nhiễu, và một hoành phi chữ vàng nền đỏ đọc từ phải sang trái. Ba ảnh này do `tools/tao-anh-mau.py` dựng bằng phông WenQuanYi Zen Hei, không phải ảnh chụp thật. Ảnh thứ tư, `cot-nom.png`, là 8 chữ cắt từ các trang để riêng của bộ Nôm OCR Training Corpus (5 chữ Nôm vùng Extension B), xếp thành một cột bằng `tools/nom/tao-anh-mau-nom.py`; nguồn từng chữ ghi trong `cot-nom.json`.

## Nguồn và giấy phép

- **Mã nguồn:** MIT, xem `LICENSE`.
- **Mô hình** PP-OCRv6 det/rec small: PaddleOCR (PaddlePaddle), bản ONNX lấy từ gói RapidOCR, Apache 2.0. Xem `giay-phep/paddleocr-rapidocr-APACHE-2.0.txt`. Chỉ đổi cách lưu trọng số sang float16.
- **Phông `phong/nom-na-tong-tap-con.woff2`:** tập con 568 chữ (vùng Extension A và B trở đi) của phông Nôm Na Tống của Nom Foundation, MIT, xem `phong/nom-na-tong-LICENSE.txt`; cắt từ bản WOFF2 đã sửa trong thư mục phong-chu của trang tổng. Dùng để hiện chữ Nôm trên máy không có phông Nôm.
- **onnxruntime-web:** Microsoft, MIT, nạp từ jsDelivr khi mở trang.
- **Âm đọc, nghĩa tiếng Anh, chữ giản thể:** Unihan 17.0.0 của Unicode, Inc., giấy phép Unicode v3, qua repo han-viet. Xem `giay-phep/unihan-UNICODE-LICENSE-V3.txt`.
- **Nghĩa tiếng Việt và 300 từ Hán Việt:** repo han-viet (MIT), do Claude soạn, chưa có chuyên gia Hán Nôm duyệt.
- **Mô hình chữ Nôm:** Claude dạy trên bộ [Nôm OCR Training Corpus](https://huggingface.co/datasets/Aerbote88/nom-ocr-data) của Albert Errickson (nhãn CC BY 4.0), phần `chars`. Ảnh gốc là bản chụp của Quỹ Bảo tồn Di sản Chữ Nôm (VNPF, 1999–2018) cùng Thư viện Quốc gia Việt Nam, nay do Thư viện Đại học Columbia lưu giữ; bản gốc thuộc Thư viện Quốc gia Việt Nam, chùa Thắng Nghiêm (Hà Nội) và chùa Phổ Nhân (Hưng Yên). Nhãn ban đầu lấy từ Kandianguji rồi được người soát lại; trang Kandianguji ghi tài nguyên của họ để học và tham khảo, nên mô hình này dùng cho việc học, không thương mại. Tám chữ trong `test/anh-mau/cot-nom.png` lấy từ cùng bộ dữ liệu.
- **Cách đọc Unihan 18 thêm vào:** gói npm unicode-vietnamese-readings 1.0.0 (MIT), dữ liệu Unihan của Unicode, Inc., giấy phép Unicode v3.
- **Danh sách bức chữ của Bản đồ chữ Nôm:** cách đọc theo Wikipedia tiếng Việt, CC BY-SA 4.0, xem README của repo đó.

## Việc có thể làm tiếp

- Dạy thêm trên phần `lines` của bộ dữ liệu để đọc cả cột một lượt, và thử trên sách chưa có trong bộ dữ liệu.
