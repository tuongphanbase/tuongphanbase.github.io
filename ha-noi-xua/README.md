# Hà Nội xưa và nay

Trang bản đồ tĩnh: đặt bản đồ Hà Nội năm 1890 và năm 1929 chồng lên bản đồ OpenStreetMap hôm nay. Kéo thanh trượt để làm mờ dần bản đồ cũ, hoặc chuyển sang màn trượt để so hai bên một vạch chia. Bấm một chỗ để xem con đường hôm nay ở đó và mở nó trên trang [Tên đường kể chuyện](https://tuongphanbase.github.io/ten-duong/).

Trang: https://tuongphanbase.github.io/ha-noi-xua/

## Bản đồ cũ

| Năm | Bản đồ | Bản gốc | Bản quét | Giấy phép |
|---|---|---|---|---|
| 1890 | Plan de la ville de Hanoï, 1/10.000, Sở Lộ chính thành phố (V. Leclanger), F.-H. Schneider in, tháng 8/1890 | BnF, Cartes et plans, GE C-1731 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Plan_de_la_ville_de_Hano%C3%AF_en_1890.jpg) | Phạm vi công cộng |
| 1929 | Plan de la ville de Hanoi, 1/10.000, Service géographique de l'Indochine, in tháng 11/1929 | BnF, Cartes et plans, GE C-5660 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Plan_de_la_ville_de_Hano%C3%AF_en_1936.jpg) (tên tệp ghi 1936, bản đồ in năm 1929) | Phạm vi công cộng |

Ô bản đồ (thư mục `o/`) được cắt từ bản thu nhỏ 3840 điểm ảnh của Wikimedia, nên nét nhất ở mức phóng 16 (khoảng 2 đến 3 m một điểm ảnh). Khung chú giải của cả hai bản được bỏ đi để không che bản đồ. Toàn bộ ô khoảng 4 MB.

## Nắn toạ độ

Mỗi bản đồ cũ dùng một phép affine từ toạ độ ảnh sang mét trong mặt phẳng cục bộ quanh Hà Nội, khớp bằng bình phương tối thiểu. Điểm khống chế ở `data/ban-do.json`, kèm độ lệch của từng điểm sau khi nắn.

- **Điểm mốc:** công trình còn tới nay, toạ độ lấy từ Wikipedia: Tháp Rùa (21,0279; 105,8523), Cột cờ (21,03250; 105,83972), Nhà thờ Lớn (21,02861; 105,84889).
- **Bản 1929:** Tháp Rùa, Cột cờ và 57 điểm khớp lưới phố. Máy chia khu phố dày thành các ô khoảng 650 m, dò độ lệch để đường phố OpenStreetMap (lấy từ dữ liệu của trang Tên đường) rơi vào lòng phố trên bản cũ, rồi bỏ những ô lệch bất thường. Lệch trung vị khoảng 5 m; Tháp Rùa lệch khoảng 5 m, Cột cờ khoảng 15 m.
- **Bản 1890:** Tháp Rùa, Cột cờ, Nhà thờ Lớn và ba ngã tư (Hàng Bông với Hàng Gai, Đinh Tiên Hoàng với Hàng Khay, Hàng Đậu với Hàng Cót) so bằng mắt. Bản này in tay và méo hơn: điểm mốc lệch 10 đến 35 m ở trung tâm, ra rìa có thể lớn hơn.

Cách dò lại nằm trong `tools/nan/` (Python, cần numpy và Pillow; đặt biến `STREETS` trỏ tới `streets-hn.json` của trang Tên đường), điểm khống chế ban đầu ở `tools/nan/diem-*.json`. Cắt lại ô:

```
python3 -I tools/cat-o.py <anh-ghep.png> data/ban-do.json 1929 o/1929 12 16
```

Ảnh ghép đầu vào không nằm trong repo vì nặng; ghép lại từ bản thu nhỏ 3840 điểm ảnh trên Wikimedia Commons.

## Phần nào là tự động, phần nào đã kiểm

- **Ghi chú công trình** (thành Hà Nội, cầu Long Biên, ga Hà Nội, Nhà hát Lớn): nhãn "Đọc được trên bản 1929" khi chữ hay số trên bản đồ cũ khớp đúng chỗ; nhãn "Theo hiểu biết chung, chưa đối chiếu nguồn" cho phần kể thêm.
- **Hồ Thuyền Quang:** vị trí lấy từ chỗ chữ THUYỀN QUÔN trên bản 1890; phần "đã thành phố xá" ghi "Chưa kiểm".
- **Phố đổi tên:** Boulevard Rollandes (Hai Bà Trưng) và Avenue Puginier (Điện Biên Phủ) đọc được trên bản 1929; các tên khác theo hiểu biết chung, chưa đối chiếu sách.

## Nối với trang Tên đường

- Bấm một chỗ trên bản đồ: trang tải `https://tuongphanbase.github.io/ten-duong/data/streets-hn.json` một lần, tìm con đường gần nhất trong 60 m và đưa liên kết `ten-duong/?w=<mã đường>&ll=<vĩ độ>,<kinh độ>`.
- Mỗi phố đổi tên có liên kết tới đúng con đường đó trên trang Tên đường.
- Trang này không sửa gì của trang Tên đường.

## Dời sang repo riêng

Hiện trang nằm trong thư mục `ha-noi-xua/` của repo `tuongphanbase.github.io`. Khi có repo `tuongphanbase/ha-noi-xua`:

1. Chép nguyên thư mục này (kể cả `o/`, `data/`, `tools/`, `test/`) vào gốc repo mới, thêm tệp `.nojekyll` và workflow chạy `npm test`.
2. Bật Pages cho repo mới (nhánh main, thư mục gốc). Địa chỉ vẫn là `https://tuongphanbase.github.io/ha-noi-xua/` vì repo trùng tên thư mục.
3. Xoá thư mục `ha-noi-xua/` và bước `npm test` của nó trong `.github/workflows/tests.yml` ở repo trang tổng. Mục trong `sites.json` giữ nguyên.

Mọi đường dẫn trong trang đều tương đối hoặc trỏ tới `tuongphanbase.github.io`, nên không phải sửa mã.

## Chạy và kiểm thử

Trang không cần build. Mở qua một máy chủ tĩnh bất kỳ (ví dụ `python3 -m http.server`). Kiểm thử: `npm test` (Node 20 trở lên).
