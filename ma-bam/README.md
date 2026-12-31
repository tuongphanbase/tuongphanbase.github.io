# Mã băm

Trang tĩnh: https://tuongphanbase.github.io/ma-bam/

- Tính MD5, SHA-1, SHA-256 của chữ (UTF-8) hoặc của tệp. MD5 viết tay trong `md5.js` vì Web Crypto không có MD5; SHA dùng `crypto.subtle`.
- So một mật khẩu hoặc tệp với mã có sẵn, tự nhận loại mã theo độ dài.
- Kiểm tra mật khẩu đã lộ bằng Pwned Passwords của Have I Been Pwned theo cách k-anonymity: chỉ gửi 5 ký tự đầu của mã SHA-1, chỉ khi bấm nút.
- `Content-Security-Policy` trong `index.html` chặn mọi kết nối khác.

Thư mục này tạm nằm trong repo trang tổng. Khi có repo riêng `ma-bam`, chép nguyên thư mục sang, bật Pages, rồi xoá ở đây (dòng `ma-bam` trong `sites.json` giữ nguyên vì địa chỉ không đổi).

Kiểm thử: `npm test` (Node 20 trở lên).
