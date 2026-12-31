/* Mọi con số trên trang, đọc ngày 30/12/2026. Nguồn nằm trong NGUON. */
const NGUON = {
  asmlLam: ['ASML, How microchips are made (không đề ngày)', 'https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made'],
  rayleigh: ['ASML, The Rayleigh criterion (không đề ngày)', 'https://www.asml.com/en/technology/lithography-principles/rayleigh-criterion'],
  crs: ['Congressional Research Service, R47508, 19/4/2023, số liệu 2020 đến 2022', 'https://www.congress.gov/crs-product/R47508'],
  trend: ['TrendForce, 10/12/2026, quý 3 năm 2026', 'https://www.trendforce.com/presscenter/news/20261210-13349.html'],
  sumco: ['SUMCO, Production Processes (không đề ngày)', 'https://www.sumcosi.com/english/products/process/'],
  nso: ['Cục Thống kê, 6/1/2026, dân số trung bình ước tính năm 2025', 'https://www.nso.gov.vn/bai-top/2026/01/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iv-va-nam-2025/'],
  virus: ['StatPearls, NIH, cập nhật 14/9/2026: virus SARS-CoV-2 rộng khoảng 60 đến 140 nm', 'https://www.ncbi.nlm.nih.gov/books/NBK554776/'],
  toc: ['nano.gov: sợi tóc rộng khoảng 80.000 đến 100.000 nm', 'https://www.nano.gov/about-nanotechnology/just-how-small-is-nano/'],
  sim: ['Wikipedia, SIM card: nano SIM 12,3 × 8,8 mm', 'https://en.wikipedia.org/wiki/SIM_card'],
  vang: ['Wikipedia, Cleanroom: vì sao phòng quang khắc dùng đèn vàng', 'https://en.wikipedia.org/wiki/Cleanroom'],
  ql1018: ['Báo Chính phủ, 21/9/2024, Quyết định 1018/QĐ-TTg', 'https://baochinhphu.vn/viet-nam-dinh-huong-phat-trien-cong-nghiep-ban-dan-theo-lo-trinh-03-giai-doan-102240922000336532.htm'],
  hoalac: ['Báo Chính phủ, 16/1/2026, khởi công nhà máy ở Hòa Lạc', 'https://baochinhphu.vn/tong-bi-thu-thu-tuong-chinh-phu-du-le-khoi-cong-nha-may-che-tao-chip-ban-dan-dau-tien-tai-viet-nam-10226011609570293.htm'],
  hoalac2: ['Báo Chính phủ, 25/12/2026, 10 sự kiện công nghệ năm 2026', 'https://baochinhphu.vn/10-su-kien-cong-nghe-thong-tin-va-truyen-thong-tieu-bieu-nam-2026-102261225112030059.htm'],
  hoalac3: ['Báo Chính phủ, 16/1/2026, bài về lộ trình nhà máy', 'https://baochinhphu.vn/thu-tuong-nha-may-che-tao-chip-ban-dan-cong-nghe-cao-la-mat-xich-then-chot-ma-viet-nam-con-thieu-102260116112848429.htm'],
  intel: ['Báo Chính phủ, 25/12/2025, Intel Products Vietnam', 'https://baochinhphu.vn/tang-cuong-hop-tac-voi-intel-thuc-day-phat-trien-cong-nghiep-ban-dan-viet-nam-102251225125724807.htm'],
  hana: ['Báo Chính phủ, 16/9/2023, Hana Micron Vina', 'https://baochinhphu.vn/khanh-thanh-du-an-san-xuat-chat-ban-dan-dau-tien-tai-mien-bac-102230916130344943.htm'],
  amkor: ['Báo Chính phủ, 11/10/2023, Amkor Bắc Ninh', 'https://baochinhphu.vn/nha-may-ban-dan-thu-hai-o-mien-bac-di-vao-hoat-dong-102231011133254112.htm'],
  fpt: ['Báo Chính phủ, 3/11/2026, nhà máy FPT ở Bắc Ninh', 'https://baochinhphu.vn/fpt-van-hanh-thu-nghiem-nha-may-dong-goi-kiem-thu-chip-tai-bac-ninh-102261103123125315.htm']
};
const D = 'https://www.asml.com/en/products/duv-lithography-systems/', E = 'https://www.asml.com/en/products/euv-lithography-systems/';
/* lam: bước sóng nm; na: khẩu độ; hang: độ phân giải hãng công bố; gio: tấm mỗi giờ */
const MAY = [
  { ma: 'iline', ten: 'Tia i', may: 'XT:400M', lam: 365, na: 0.65, hang: '350', gio: 245, url: D + 'twinscan-xt-400m' },
  { ma: 'krf', ten: 'KrF', may: 'NXT:870B', lam: 248, na: 0.80, hang: '110', gio: 400, url: D + 'twinscan-nxt-870b' },
  { ma: 'arf', ten: 'ArF khô', may: 'XT:1460K', lam: 193, na: 0.93, hang: '65', gio: 205, url: D + 'twinscan-xt1460k' },
  { ma: 'arfi', ten: 'ArF nhúng nước', may: 'NXT:2150i', lam: 193, na: 1.35, hang: '38', gio: 310, url: D + 'twinscan-nxt-2150i' },
  { ma: 'euv', ten: 'EUV', may: 'NXE:3800E', lam: 13.5, na: 0.33, hang: '13', gio: 220, url: E + 'twinscan-nxe-3800e' },
  { ma: 'euvna', ten: 'EUV khẩu độ cao', may: 'EXE:5200B', lam: 13.5, na: 0.55, hang: '8', gio: 175, url: E + 'twinscan-exe-5200b' }
];
const DAN_SO = 102.3e6;
/* Khâu nào nằm ở đâu, phần trăm */
const KHAU = [
  { ten: 'Phần mềm và khối thiết kế có sẵn', ghi: 'doanh thu theo nơi đặt trụ sở, 2021', phan: [['Mỹ', 72], ['Châu Âu', 20]], ng: 'crs' },
  { ten: 'Thiết kế chip', ghi: 'doanh số của hãng chỉ thiết kế, 2020, khoảng', phan: [['Mỹ', 60]], ng: 'crs' },
  { ten: 'Làm tấm silic', ghi: 'theo nơi đặt trụ sở', phan: [['Nhật', 49], ['Đài Loan', 15], ['Châu Âu', 11], ['Hàn Quốc', 11]], ng: 'crs' },
  { ten: 'Chế tạo máy móc', ghi: 'doanh thu theo nơi đặt trụ sở, 2021', phan: [['Mỹ', 42], ['Nhật', 27], ['Châu Âu', 21]], ng: 'crs' },
  { ten: 'Khắc chip lên tấm silic', ghi: 'công suất đặt tại chỗ, mọi loại chip, 2021', phan: [['Trung Quốc', 21], ['Đài Loan', 19], ['Hàn Quốc', 17], ['Nhật', 16], ['Mỹ', 11]], ng: 'crs' },
  { ten: 'Đóng gói và kiểm thử', ghi: 'công suất đặt tại chỗ, 2021', phan: [['Trung Quốc', 38], ['Đài Loan', 19], ['Hàn Quốc', 9], ['Mỹ', 5]], ng: 'crs' }
];
const NOI = ['Đài Loan', 'Mỹ', 'Nhật', 'Hàn Quốc', 'Trung Quốc', 'Châu Âu'];
/* Bảy bước trên lát cắt */
const BUOC = [
  ['Phủ', 'Phủ một lớp mỏng lên tấm silic. Lớp này có thể dẫn điện, cách điện hoặc bán dẫn.'],
  ['Bôi cản quang', 'Phủ thêm một lớp nhạy sáng, gọi là cản quang. Từ đây tới lúc rửa, phòng chỉ bật đèn vàng.'],
  ['Chiếu', 'Ánh sáng qua mặt nạ rọi xuống. Đường cong là lượng sáng thật sự tới từng chỗ, đã nhòe vì nhiễu xạ.'],
  ['Nung, rửa', 'Chỗ đủ sáng bị rửa trôi, để lộ lớp bên dưới.'],
  ['Ăn mòn', 'Khí ăn xuống qua các khe hở. Cái tên giờ là những rãnh thật.'],
  ['Bắn ion', 'Ion lao vào chỗ hở và đổi tính dẫn điện của silic ở đó. Chữ "bán dẫn" nằm ở bước này: dẫn điện ra sao là do người ta chỉnh.'],
  ['Bóc', 'Bóc phần cản quang còn lại. Xong một lượt, rồi phủ lớp mới và làm lại, tới 100 lần cho một con chip.']
];
if (typeof module !== 'undefined') module.exports = { NGUON, MAY, KHAU, NOI, BUOC, DAN_SO };
