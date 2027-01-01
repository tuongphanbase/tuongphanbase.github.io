# Bài hát thế giới đang nghe

https://tuongphanbase.github.io/bai-hat-the-gioi/

- Bảng các nước: `data/charts.json`, lấy mỗi sáng bằng `.github/workflows/bai-hat-the-gioi.yml` từ bảng "Most Played Songs" (100 bài) của Apple Music ở từng nước trong `lib.js` (`NUOC`). `data/history.json` giữ 90 ngày gần nhất để vẽ số nước có bài theo ngày.
- Tra một bài: trang hỏi thẳng Deezer và iTunes từ trình duyệt người xem (kiểu JSONP, không cần khóa).
- Last.fm: người xem tự dán khóa API của họ, khóa chỉ lưu trong trình duyệt của họ. Kho không chứa khóa nào.
- Chạy thử: `npm test`. Lấy số liệu bằng tay: `node tools/lay-so-lieu.mjs`.

Khi tách ra kho `bai-hat-the-gioi` riêng: chép thư mục này, chuyển tệp workflow sang kho mới (bỏ tiền tố `bai-hat-the-gioi/` trong đường dẫn), bật Pages, rồi xóa thư mục ở đây.
