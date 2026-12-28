# tuongphanbase.github.io

Trang chủ dẫn tới tất cả trang web của tuongphanbase: https://tuongphanbase.github.io/

## Thêm một trang mới

1. Thêm một dòng vào nhóm phù hợp trong `sites.json` (`repo`, `title`, `description`).
2. Chạy `node tools/build.mjs` để tạo lại `index.html`.
3. Chạy `node --test test/site.test.mjs`, rồi đẩy lên `main`.

Trang là HTML tĩnh, đọc được cả trên trình duyệt của Kindle. `app.js` và `fold.js` chỉ thêm ô tìm kiếm không dấu.
