"""Đọc các tệp su/*.txt và ban/*.txt, tính ngày âm cho từng ngày."""
import json
import os
from datetime import date, timedelta

import am_lich as al

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHU = "tuongphanbase"
SO = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"]


def so_chu(n):
    """Số thành chữ, đủ dùng tới 99."""
    if n <= 10:
        return SO[n]
    if n > 99:
        return str(n)
    chuc, le = divmod(n, 10)
    dau = "mười" if chuc == 1 else SO[chuc] + " mươi"
    if le == 0:
        return dau
    duoi = "lăm" if le == 5 else ("mốt" if le == 1 and chuc > 1 else SO[le])
    return dau + " " + duoi


def hoa(s):
    return s[:1].upper() + s[1:]


def am(d):
    """Ngày dương -> dict: ngày, tháng, năm âm, can chi, mùa, chữ để in."""
    i = al.solar_to_lunar(d.day, d.month, d.year)
    n = i["day"]
    ten = "ngày rằm" if n == 15 else ("mùng " + so_chu(n) if n <= 10 else "ngày " + so_chu(n))
    mua = ["mùa xuân", "mùa hạ", "mùa thu", "mùa đông"][(i["month"] - 1) // 3]
    return {"n": n, "t": i["month"], "nam": i["year"], "nhuan": i["leap"], "ten": ten,
            "can_chi": al.can_chi_day(i["jd"]), "mua": mua,
            "thang": al.month_name(i["month"], i["leap"]).lower(),
            "can_chi_nam": al.can_chi_year(i["year"]),
            "ma": f"{i['year']}-{i['month']:02d}" + ("n" if i["leap"] else ""),
            "dau": d - timedelta(days=n - 1), "cuoi": d + timedelta(days=i["month_days"] - n)}


def doc_tep(p):
    """-> {"ai": "tay"|"may", "loai": [...], "doan": [{"chu", "nguon": [(kho, mã)]}]}"""
    r = {"ai": "may", "loai": [], "doan": []}
    moi = True
    with open(p, encoding="utf-8") as f:
        for dong in f:
            dong = dong.strip()
            if not dong:
                moi = True
            elif dong.startswith("ai:"):
                r["ai"] = dong[3:].strip()
            elif dong.startswith("~ "):
                r["loai"].append(tuple(dong[2:].split()))
            elif dong.startswith("= "):
                kho, ma = dong[2:].split()
                r["doan"][-1]["nguon"].append((kho, ma))
            elif moi:
                r["doan"].append({"chu": dong, "nguon": []})
                moi = False
            else:
                r["doan"][-1]["chu"] += " " + dong
    return r


def doc_su(goc=GOC):
    """Mọi ngày, theo thứ tự: [(date, dict)]"""
    th = os.path.join(goc, "su")
    return [(date.fromisoformat(t[:-4]), doc_tep(os.path.join(th, t)))
            for t in sorted(os.listdir(th)) if t.endswith(".txt")]


def doc_ban(goc=GOC):
    th = os.path.join(goc, "ban")
    return {t[:-4]: doc_tep(os.path.join(th, t)) for t in sorted(os.listdir(th)) if t.endswith(".txt")}


def doc_kho(goc=GOC):
    with open(os.path.join(goc, "kho.json"), encoding="utf-8") as f:
        return json.load(f)
