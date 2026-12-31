# Phông chữ Việt xưa

Trang gõ thử và tải phông chữ Nôm, Hán Nôm và chữ quốc ngữ kiểu in xưa: https://tuongphanbase.github.io/phong-chu/

Phông nào cũng có giấy phép cho dùng và chia sẻ tự do. Tệp giấy phép của tác giả nằm cạnh tệp phông trong `phong/<tên>/`.

| Phông | Giấy phép | Nguồn |
|---|---|---|
| Nôm Na Tống | MIT | https://github.com/nomfoundation/font (bản 5.210) |
| Old Standard | SIL OFL 1.1 | Google Fonts (google/fonts, thư mục ofl/oldstandardtt) |
| Playfair Display | SIL OFL 1.1 (tên giữ riêng "Playfair Display") | Google Fonts (ofl/playfairdisplay) |
| EB Garamond | SIL OFL 1.1 | Google Fonts (ofl/ebgaramond) |
| Alfa Slab One | SIL OFL 1.1 (tên giữ riêng "Alfa Slab") | Google Fonts (ofl/alfaslabone) |

Các tệp OFL giữ nguyên, không sửa, chỉ đổi tên tệp phông biến đổi (`[wght]` thành `-Variable`).
Nôm Na Tống: tệp TTF gốc nặng 16,7 MB nên trang dẫn về trang phát hành gốc để tải; trong repo chỉ có bản WOFF2 (6,6 MB, tạo bằng `tools/sua-nom.py`) để gõ thử. Bản gốc có một mục trùng trong bảng cmap dạng 14 nên trình duyệt từ chối cả phông; công cụ đó bỏ mục trùng rồi lưu sang WOFF2, không đổi gì khác. Ngoài ra có và bản rút gọn `NomNaTong-mau.woff2` chỉ gồm chữ trong câu mẫu để trang hiện chữ Nôm ngay.

## Sửa trang

1. Sửa `fonts.json` (phông, câu mẫu).
2. Nếu đổi câu mẫu: `python3 tools/mau-nom.py`; nếu đổi bản Nôm Na Tống: `python3 tools/sua-nom.py <tệp TTF>` rồi `tools/mau-nom.py` (cần `pip install fonttools brotli`).
3. `node tools/build.mjs` để tạo lại `index.html` và `phong.css`.
4. `npm test`, rồi đẩy lên `main`.
