# Từ cũ

Trang web: https://tuongphanbase.github.io/tu-co/

Tạm thời trang nằm trong thư mục `tu-co/` của repo tuongphanbase.github.io; sau này sẽ chuyển sang repo riêng tuongphanbase/tu-co, địa chỉ trang giữ nguyên. Các lệnh dưới đây chạy trong thư mục `tu-co/`.

Từ điển nhỏ cho chữ và lối viết cũ trong sách báo tiếng Việt trước 1945: giọng Nam Bộ cũ (nhơn, sanh, chánh, bịnh), giọng miền Bắc cũ (giời, giăng, nhời, nhớn), chính tả cũ (rỏ, sẳn, giây), từ có nghĩa cũ (đặng, thầy, qua, bậu), chức việc xưa (thông ngôn, chánh tổng), tên phiên âm cũ (Langsa, Annam) và từ mượn tiếng Pháp (va li, ga, ô-tô).

- **Tra hai chiều:** gõ chữ cũ hay chữ nay, có dấu hay không dấu. Gõ "duoc" ra "đặng", gõ "nhon" ra "nhơn".
- **Câu ví dụ:** trích nguyên văn từ tác phẩm đã thuộc phạm vi công cộng, ghi tên sách và tác giả.
- **Dò đoạn văn:** dán một đoạn văn cũ, trang tô các chữ có trong từ điển, chạm vào chữ để xem nghĩa. Chữ tô nhạt (gạch chấm) là chữ nay vẫn dùng với nghĩa khác, như "qua", "thầy", nên có khi không phải nghĩa cũ.
- Trang tĩnh, không gửi gì đi đâu. Mã viết ES5 và dữ liệu nạp bằng thẻ script, nên chạy được trên trình duyệt Kindle và khi mở tệp trên máy. Trạng thái nằm trong địa chỉ: `#q=nhon`, `#loai=nam`, `#m=0`.

Danh sách từ, chữ nay và nghĩa do Claude soạn, **chưa có chuyên gia duyệt**.

## Dữ liệu

- `nguon/tu.txt`: danh sách từ. Mỗi dòng `chữ cũ|chữ nay|nghĩa|đoạn để tìm câu ví dụ`, chia loại bằng dòng `## mã`. Xem chú thích đầu tệp.
- `nguon/van-ban/`: chữ của mười tác phẩm làm nguồn câu ví dụ, mỗi đoạn văn hay mỗi câu thơ một dòng, đầu tệp ghi tên, tác giả, nguồn và giấy phép.
- `data/tu-co.js`: tệp trang nạp, dựng từ hai thứ trên. Đừng sửa tay.

Câu ví dụ không viết tay: công cụ dựng tìm "đoạn để tìm" trong các tác phẩm và lấy nguyên câu chứa nó (câu quá dài thì lấy các vế quanh đó, đánh dấu … chỗ lược). Với thơ lục bát, lấy cả cặp sáu tám, ngăn bằng " / ". Kiểm thử so lại từng câu với tác phẩm.

## Sửa và dựng lại

Cần Node 18 trở lên.

```
node tools/dung.mjs
npm test
```

Sửa `nguon/tu.txt` rồi chạy `node tools/dung.mjs`. Công cụ dừng và báo dòng nào nếu không thấy đoạn để tìm, hay câu tìm được không có chữ của mục. Sửa js hoặc css thì tăng số `?v=` trong `index.html`.

Chép lại chữ các tác phẩm (chỉ khi muốn đổi bản chữ):

```
node tools/xuat-van-ban.mjs --tu-truyen <repo tu-truyen-viet> --tho <thư mục có chinhphu.txt, cungoan.txt, lucvantien.txt>
```

## Tác phẩm làm nguồn câu ví dụ

| Tác phẩm | Tác giả | Năm |
| --- | --- | --- |
| Truyện thầy Lazaro Phiền | Nguyễn Trọng Quản | 1887 |
| Sống chết mặc bay | Phạm Duy Tốn | 1918 |
| Thề non nước | Tản Đà | 1922 |
| Kiếp phong trần | Tản Đà | 1922 |
| Gió lạnh đầu mùa | Thạch Lam | 1937 |
| Hai đứa trẻ | Thạch Lam | 1938 |
| Dưới bóng hoàng lan | Thạch Lam | không rõ |
| Lục Vân Tiên | Nguyễn Đình Chiểu | thế kỷ 19 |
| Chinh phụ ngâm (bản diễn Nôm) | Đặng Trần Côn; bản diễn Nôm thường ghi Đoàn Thị Điểm | thế kỷ 18 |
| Cung oán ngâm khúc | Nguyễn Gia Thiều | thế kỷ 18 |

Bảy truyện đầu lấy từ [Tủ truyện Việt](https://github.com/tuongphanbase/tu-truyen-viet); căn cứ hết hạn bản quyền của từng truyện ghi trong README bên đó. Các tác giả còn lại mất trước năm 1900. Bản chữ của Tủ truyện Việt chỉ sửa lỗi gõ rõ ràng và giữ lối viết cũ.

## Nguồn và giấy phép

- **Mã nguồn:** MIT, xem `LICENSE`.
- **Chữ các tác phẩm và câu ví dụ** (`nguon/van-ban/`, phần câu trong `data/tu-co.js`): tác phẩm gốc thuộc phạm vi công cộng; bản số hoá từ [Wikisource tiếng Việt](https://vi.wikisource.org/), giấy phép [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.vi). Phần này dùng lại theo CC BY-SA 4.0, ghi nguồn Wikisource.
- **Danh sách từ, chữ nay và nghĩa** (`nguon/tu.txt`): Claude soạn cho repo này, dùng theo MIT như mã nguồn.
