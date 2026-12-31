# Vì sao nước này

Bàn cờ vua và cờ tướng: bày một thế, trang chỉ nước nên đi, nói vì sao bằng tiếng Việt, rồi cho chạy trước diễn biến.

Trang: https://tuongphanbase.github.io/vi-sao-nuoc-nay/

- Đi quân bằng chạm, kéo thả hoặc bàn phím. Bày thế tay, dán FEN hoặc cả ván (Mf3 hay Nf3, P2-5 hay Pháo 2 bình 5 đều đọc được).
- Lý do lấy từ sự việc trên bàn cờ: dọa gì, đỡ gì, ghim quân nào, lời lỗ bao nhiêu. Câu nào là "dọa", "đỡ" thì máy thử lại một lần trước khi nói. Không chắc thì nói ít.
- Mỗi nước bạn đi được chấm: tốt, kém hay hỏng, và hỏng vì sao.

## Tệp

- `luat.js` luật và ký hiệu nước đi của hai loại cờ
- `giai-thich.js` phần tìm lý do
- `may.js`, `may/` máy cờ chạy trong worker, một luồng nên GitHub Pages dùng được
- `mat-ban.js`, `quan.js`, `trang.js`, `trang.css` giao diện
- `nguon/` mã nguồn Fairy-Stockfish, bản vá chạy một luồng và lệnh dịch
- `kiem-thu/` chạy `node --test kiem-thu/*.test.js`

## Giấy phép

GPLv3 (xem `LICENSE`), vì trang dùng hai máy cờ GPLv3:

- [Stockfish 19](https://github.com/official-stockfish/Stockfish), bản [stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) lite single-threaded, giữ nguyên, mã nguồn ở kho đó
- [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish), mã nguồn lấy từ gói pyffish 0.0.91, có sửa để chạy một luồng (`nguon/chay-mot-luong.patch`), không dùng mạng nơ-ron

Quân cờ vua: bộ cburnett của Colin M.L. Burnett (GPLv2 trở lên), lấy từ [chessground](https://github.com/lichess-org/chessground). Chữ trên quân cờ tướng từ phông LXGW WenKai TC. Phông Phudu, Alegreya Sans, LXGW WenKai TC theo SIL OFL 1.1, giấy phép ở `chu/`.
