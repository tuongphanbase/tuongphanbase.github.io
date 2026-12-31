# Chính sử của kho mã

Trang web: https://tuongphanbase.github.io/chinh-su-kho-ma/

Việc xảy ra ở các kho công khai của tuongphanbase, chép theo lối sách sử xưa, chia theo tháng âm lịch. Mỗi đoạn dẫn tới commit thật. Cuối tháng có lời bàn của sử thần Cam Mít, một người đặt ra, tên đọc chệch từ chữ commit.

## Tự chép mỗi ngày

`.github/workflows/chep-su.yml` ở gốc kho chạy lúc 0:25 và 5:40 giờ Việt Nam. Nó tải lịch sử git của mọi kho công khai, viết `su/<ngày>.txt` cho từng ngày đã trọn, dựng lại `index.html` của thư mục này rồi đẩy lên `main`. Không cần khóa hay cài đặt gì. Hôm nào lỡ thì lần sau chép bù. Ngày không có gì đáng chép thì bỏ qua.

- `ma/chep.py`: luật chép. `python3 ma/chep.py 2026-12-30` in thử một ngày.
- `ma/ban.py`: lời bàn theo luật, viết vào ngày cuối tháng âm.
- `ma/dung.py`: dựng trang từ `su/`, `ban/` và `mau.html`.
- `kho.json`: tên gọi của từng kho trong sử. Kho chưa có tên thì lấy từ `sites.json` của trang chung.

Muốn sửa lời: sửa tệp trong `su/` hoặc `ban/`, đổi dòng đầu thành `ai: tay`, rồi chạy `python3 ma/dung.py`. Máy không viết đè lên tệp đã có.

## Không đưa lên trang

Lời commit nào có thư điện tử, số điện thoại, đường dẫn hay chuỗi giống khóa thì không được chép nguyên. Sử không chép giờ giấc làm việc.

## Kiểm thử

Trong thư mục này: `python3 -m unittest discover -s thu`

Lịch âm: thuật toán Hồ Ngọc Đức, lấy từ kho am-lich. Phông chữ: Old Standard, giấy phép OFL (`chu/OFL.txt`), rút gọn còn chữ Việt.
