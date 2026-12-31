import os
import re
import shutil
import sys
import tempfile
import unittest
from datetime import date, datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "ma"))
import ban
import chep
import doc
import dung


def c(kho, loi, gio="2027-01-05T10:00:00+07:00", may=False):
    return {"kho": kho, "ma": "a" * 40, "luc": datetime.fromisoformat(gio), "may": may, "loi": loi}


class AmLich(unittest.TestCase):
    def test_ngay_da_biet(self):
        self.assertEqual(doc.am(date(2000, 1, 1))["can_chi"], "Mậu Ngọ")
        a = doc.am(date(2027, 2, 6))           # Tết Đinh Mùi
        self.assertEqual((a["n"], a["t"], a["can_chi_nam"], a["mua"]), (1, 1, "Đinh Mùi", "mùa xuân"))
        a = doc.am(date(2026, 12, 30))
        self.assertEqual((a["ten"], a["thang"], a["dau"], a["cuoi"]),
                         ("ngày hai mươi hai", "tháng mười một", date(2026, 12, 9), date(2027, 1, 7)))


class Luat(unittest.TestCase):
    def setUp(self):
        self.ten = doc.doc_kho()
        self.cu = [chep.suc_khoe, chep.khoi_mu, chep.gia_xang, chep.trang_moi]
        chep.trang_moi = lambda n: []
        chep.suc_khoe = lambda n: ({}, {}, {})
        chep.khoi_mu = chep.gia_xang = lambda n: None

    def tearDown(self):
        chep.suc_khoe, chep.khoi_mu, chep.gia_xang, chep.trang_moi = self.cu

    def ngay(self, *cs, su=()):
        k = {}
        for x in cs:
            k.setdefault(x["kho"], [c(x["kho"], "đầu", "2026-01-01T00:00:00+07:00")]).append(x)
        return chep.chep_ngay(date(2027, 1, 5), k, list(su), self.ten)

    def test_giau_thu_rieng(self):
        for x in ("gửi cho a.b@vidu.vn", "gọi 0912 345 678 để hỏi", "gọi +84 912345678 hỏi",
                  "xem https://vidu.vn/x", "khóa ghp_abcdefgh12345678"):
            d, _ = self.ngay(c("am-lich", "Sửa chỗ này: " + x))
            for chu, _n in d:
                self.assertNotRegex(chu, r"@|0912|84 9|http|ghp_")

    def test_bo_viec_vat(self):
        d, l = self.ngay(c("am-lich", "README: add live page link [skip ci]"), c("ca-dao", "Merge branch x"),
                         c("kindle", "Cập nhật dữ liệu 2027-01-05", may=True))
        self.assertEqual((d, l), ([], []))

    def test_viec_tieng_viet(self):
        d, _ = self.ngay(c("am-lich", "Khổ điện thoại: ngày âm nằm dưới ngày dương, không đè lên nhau"))
        self.assertEqual(d[0][0], "Ở kho Lịch âm, trên điện thoại, ngày âm nằm dưới ngày dương, không đè lên nhau.")

    def test_lenh_chung(self):
        d, l = self.ngay(*[c(k, "Save new items for the morning summary instead of emailing") for k in
                           ("am-lich", "ca-dao", "kindle", "house-price-emailer")])
        self.assertEqual(d[0][0], "Ban một lệnh chung cho bốn kho: dồn tin vào một bức thư buổi sáng.")
        self.assertEqual(l, [("lenh", "4")])

    def test_kho_moi_va_bot_do(self):
        chep.suc_khoe = lambda n: ({"gold-price-emailer": "b" * 40}, {}, {})
        d, l = chep.chep_ngay(date(2027, 1, 5), {"thu-moi": [c("thu-moi", "bản đầu")]}, [], self.ten)
        self.assertEqual([x[0] for x in d], ["Dựng kho thu-moi.", "Bot Giá vàng đổ."])
        self.assertIn(("do", "gold-price-emailer"), l)

    def test_trang_trong_kho_chung(self):
        chep.trang_moi = lambda n: [("thu-a", "b" * 40), ("thu-b", "b" * 40)]
        d, l = self.ngay()
        self.assertEqual(d, [("Dựng hai trang: thu-a và thu-b, đặt tạm trong kho trang chung.", [("tuongphanbase.github.io", "b" * 40)])])
        self.assertEqual(l, [("dung", "thu-a"), ("dung", "thu-b")])

    def test_bot_day(self):
        chep.suc_khoe = lambda n: ({}, {}, {"gold-price-emailer": "b" * 40})
        su = [(date(2027, 1, 3), {"loai": [("do", "gold-price-emailer")]})]
        d, _ = self.ngay(su=su)
        self.assertRegex(d[0][0], r"^Bot Giá vàng .*, sau hai ngày\.$")

    def test_khong_noi_ten_may_vao_dan_phim(self):
        d, _ = self.ngay(c("am-lich", "Thêm ?q=<script>alert(1)</script> vào trang của lịch âm"))
        self.assertEqual(d[0][0], "Sửa kho Lịch âm.")


class Trang(unittest.TestCase):
    def test_moi_doan_co_nguon(self):
        for d, t in doc.doc_su():
            self.assertTrue(t["doan"], d)
            for x in t["doan"]:
                self.assertTrue(x["nguon"], (d, x["chu"]))
                self.assertIsNone(chep.KIN.search(x["chu"]), (d, x["chu"]))
                for k, m in x["nguon"]:
                    self.assertRegex(k, r"^[\w.\-]+$")
                    self.assertRegex(m, r"^[0-9a-f]{40}$")

    def test_dung_va_ban_ca_nam(self):
        """Chép giả tới hết tháng 12 âm: có lời bàn, trang dựng được, qua năm Đinh Mùi."""
        t = tempfile.mkdtemp()
        try:
            for x in ("su", "ban"):
                shutil.copytree(os.path.join(doc.GOC, x), os.path.join(t, x))
            for x in ("mau.html", "kho.json"):
                shutil.copy(os.path.join(doc.GOC, x), t)
            for n in ("2027-01-20", "2027-02-06"):
                with open(os.path.join(t, "su", n + ".txt"), "w", encoding="utf-8") as f:
                    f.write(chep.viet_tep([("Dựng <b>thử</b>.", [("kindle", "c" * 40)])], [("dung", "x")]))
            s = dung.dung(t)
            self.assertIn('id="thang-2027-01"', s)
            self.assertIn("Tháng giêng Đinh Mùi", s)
            self.assertIn("&lt;b&gt;", s)
            self.assertNotIn("{{", s)
            self.assertEqual(len(re.findall(r"\bid=\"([^\"]+)\"", s)), len(set(re.findall(r"\bid=\"([^\"]+)\"", s))))
        finally:
            shutil.rmtree(t)

    def test_loi_ban_khong_thieu_cho(self):
        for l in ([("dung", "a")] * 3, [("do", "kindle"), ("do", "win7")], [("lenh", "4")] * 2, [("sua", "1")] * 4, []):
            cd, dien = ban.chon(l)
            for x in ban.LOI[cd]:
                self.assertNotIn("{", x.format(**dien))


if __name__ == "__main__":
    unittest.main()
