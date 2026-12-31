# Đọc chữ Hán Nôm từ ảnh

Trang web: https://tuongphanbase.github.io/doc-chu-nom/

Chọn hoặc chụp ảnh bức hoành phi, câu đối, bia hay trang sách. Trang tìm các cột chữ, đọc từng chữ, rồi cho âm Hán Việt, nghĩa và liên kết sang [Từ điển Hán Việt nhỏ](https://tuongphanbase.github.io/han-viet/) và [Bản đồ chữ Nôm](https://tuongphanbase.github.io/ban-do-chu-nom/).

**Ảnh không rời máy.** Mô hình chạy ngay trong trình duyệt bằng onnxruntime-web (WebAssembly). Trang chỉ tải về mã và mô hình, không gửi ảnh đi đâu.

**Máy đọc, cần người biết chữ soát lại.** Kết quả là bản nháp. Ô màu vàng là chữ máy không chắc; bấm vào một chữ để xem các chữ máy còn đoán, hoặc tự sửa.

## Đọc được tới đâu

- **Chữ Hán in rõ:** khá tốt. Trên ảnh mẫu dựng bằng phông chữ in, trang đọc đúng 100% các bài thơ thường gặp, và khoảng 86% khi chữ là chữ hiếm chọn ngẫu nhiên.
- **Ảnh chụp thật, mộc bản cũ, chữ viết tay:** kém hơn nhiều và chưa đo được ở đây. Một bài báo năm 2025 thử PaddleOCR trên văn bản Hán Nôm thật cho thấy chỉ khoảng 37% số dòng đọc đúng trọn vẹn.
- **Chữ Nôm riêng** (chữ người Việt tự tạo, phần lớn nằm ở vùng mã CJK Extension B trở đi): máy thường đọc sai, vì bảng chữ của mô hình có 18.708 chữ nhưng chỉ 204 chữ ở các vùng mã đó.

## Cách làm

1. Mô hình tìm chữ (DB) tìm các vùng có chữ.
2. Vùng cao hơn 1,5 lần bề ngang coi là cột dọc. Nếu phần lớn là cột dọc thì đọc cột từ phải sang trái.
3. Mỗi cột được cắt thành từng ô chữ theo khoảng trắng giữa các chữ, rồi xếp các ô thành một hàng ngang. Mô hình nhận chữ của PaddleOCR học chữ viết ngang, nên xếp lại như vậy đọc tốt hơn hẳn so với xoay cả cột.
4. Mô hình nhận chữ (CTC) đọc hàng đó, kèm xác suất và vài chữ ứng viên cho mỗi ô.
5. Chữ sáng trên nền tối (hoành phi chữ vàng nền đỏ) được đảo màu trước khi đọc.
6. Hàng ngang mặc định đọc từ phải sang trái như hoành phi xưa; bỏ ô đánh dấu để đọc trái sang phải.
7. Âm và nghĩa tra trong `data/tra-cuu.json`. Chữ giản thể máy đọc ra được tra theo chữ phồn thể tương ứng.

## Tệp

- `index.html`, `style.css`, `app.js`: giao diện.
- `worker.js`: chạy mô hình trong một luồng riêng. Nạp onnxruntime-web 1.31.1 từ jsDelivr.
- `ocr.js`: ghép mô hình với các bước trên. `lib.js`: các hàm thuần (xử lý ảnh, hậu xử lý, giải mã, tra cứu). `view.js`: dựng HTML kết quả.
- `models/tim-chu.onnx` (5 MB), `models/nhan-chu.onnx` (10,7 MB), `models/bang-chu.txt`: mô hình PP-OCRv6 cỡ nhỏ. Trọng số lưu dạng float16 để tệp nhỏ đi một nửa, khi chạy đổi lại float32 nên kết quả như bản gốc. Tổng khoảng 16 MB, dưới xa giới hạn 100 MB một tệp của GitHub nên không cần Git LFS.
- `data/tra-cuu.json`: dựng từ `data/du-lieu.json` của repo han-viet. Chữ không có âm Hán Việt soát tay thì lấy âm Unihan (kVietnamese), mà Unihan hay ghi âm Nôm (như 低 "đây" thay vì "đê"), nên trang in nghiêng các âm này. `data/sua-am.json` sửa tay âm Hán Việt của khoảng 260 chữ thường gặp; `tools/build-data.mjs` áp vào khi dựng lại.

## Dựng lại

```
sh tools/lam-mo-hinh.sh                                          # mô hình, từ gói rapidocr 3.10.1 trên PyPI
node tools/build-data.mjs ../han-viet/data/du-lieu.json          # dữ liệu tra cứu
python3 tools/tao-anh-mau.py                                     # ảnh mẫu kiểm thử
```

## Kiểm thử

```
npm ci
npm test
```

Kiểm thử chạy chính hai mô hình bằng onnxruntime-web trong Node trên ba ảnh mẫu ở `test/anh-mau/`: bài Nam quốc sơn hà viết dọc, ba câu Thiên tự văn trên nền giấy ngả vàng có nhiễu, và một hoành phi chữ vàng nền đỏ đọc từ phải sang trái. Ảnh mẫu do `tools/tao-anh-mau.py` dựng bằng phông WenQuanYi Zen Hei, không phải ảnh chụp thật.

## Nguồn và giấy phép

- **Mã nguồn:** MIT, xem `LICENSE`.
- **Mô hình** PP-OCRv6 det/rec small: PaddleOCR (PaddlePaddle), bản ONNX lấy từ gói RapidOCR, Apache 2.0. Xem `giay-phep/paddleocr-rapidocr-APACHE-2.0.txt`. Chỉ đổi cách lưu trọng số sang float16.
- **onnxruntime-web:** Microsoft, MIT, nạp từ jsDelivr khi mở trang.
- **Âm đọc, nghĩa tiếng Anh, chữ giản thể:** Unihan 17.0.0 của Unicode, Inc., giấy phép Unicode v3, qua repo han-viet. Xem `giay-phep/unihan-UNICODE-LICENSE-V3.txt`.
- **Nghĩa tiếng Việt và 300 từ Hán Việt:** repo han-viet (MIT), do Claude soạn, chưa có chuyên gia Hán Nôm duyệt.
- **Danh sách bức chữ của Bản đồ chữ Nôm:** cách đọc theo Wikipedia tiếng Việt, CC BY-SA 4.0, xem README của repo đó.

## Việc có thể làm tiếp

Bộ dữ liệu [Nôm OCR Training Corpus](https://huggingface.co/datasets/aerbote88/nom-ocr-data) (khoảng 51 nghìn chữ Nôm cắt sẵn, nhãn CC BY 4.0, ảnh từ bộ sưu tập Hán Nôm của Thư viện Đại học Columbia) đủ để dạy thêm một mô hình nhỏ nhận chữ Nôm riêng, dùng khi mô hình chữ Hán không chắc.
