# tuongphanbase.github.io

Trang chủ dẫn tới tất cả trang web của tuongphanbase: https://tuongphanbase.github.io/

## Thêm một trang mới

1. Thêm một dòng vào nhóm phù hợp trong `sites.json` (`repo`, `title`, `description`).
2. Chạy `node tools/build.mjs` để tạo lại `index.html`.
3. Chạy `node --test test/site.test.mjs`, rồi đẩy lên `main`.

Trang là HTML tĩnh, đọc được cả trên trình duyệt của Kindle. `app.js` và `fold.js` chỉ thêm ô tìm kiếm không dấu.

## Trang do Claude Duet làm, nằm ngay trong kho này

Mỗi trang dưới đây là một thư mục. Khi tách ra kho cùng tên thì địa chỉ giữ nguyên, chỉ cần xóa thư mục ở đây.

- Chính sử của kho mã: https://tuongphanbase.github.io/chinh-su-kho-ma/ (tự chép mỗi đêm bằng `.github/workflows/chep-su.yml`, xem `chinh-su-kho-ma/README.md`)
- Vì sao nước này: https://tuongphanbase.github.io/vi-sao-nuoc-nay/ (GPLv3, xem `vi-sao-nuoc-nay/README.md`)
- Rừng đêm 165 triệu năm trước: https://tuongphanbase.github.io/rung-ky-jura/
- Mặt đất đang nhấc nhà bạn: https://tuongphanbase.github.io/mat-dat-nhac-nha/
- Đá cầu trên hành tinh khác: https://tuongphanbase.github.io/da-cau-hanh-tinh/
- Dựng hình 3D: https://tuongphanbase.github.io/dung-hinh-3d/ (thư viện và mô hình trong `ort/`, `model/`, xem `dung-hinh-3d/README.md`)
