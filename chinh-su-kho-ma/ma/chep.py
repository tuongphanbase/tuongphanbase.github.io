"""Chép sử theo luật: đọc git của mọi kho công khai, viết su/<ngày>.txt cho từng ngày đã trọn.

    python ma/chep.py                 # chép từ ngày sau ngày chép cuối tới hôm qua (giờ Việt Nam)
    python ma/chep.py 2026-12-29      # in thử một ngày, không ghi

Chỉ dùng thư viện chuẩn và lệnh git. Không đọc email, không cần khóa nào:
GITHUB_TOKEN có sẵn trong Actions chỉ dùng để hỏi danh sách kho công khai.
Tệp nào mở đầu bằng "ai: tay" thì máy không bao giờ đè lên.
"""
import csv
import difflib
import io
import json
import os
import re
import subprocess
import sys
import urllib.request
from collections import OrderedDict
from datetime import date, datetime, timedelta, timezone

import ban
from doc import CHU, GOC, am, doc_kho, doc_su, hoa, so_chu

VN = timezone(timedelta(hours=7))
KHO_GIT = os.environ.get("KHO_GIT") or os.path.join(GOC, ".kho")
BANG = "emailer-dashboard"
TRANG_CHUNG = "tuongphanbase.github.io"
TOI_DA = 6          # số đoạn nhiều nhất trong một ngày

# Việc vặt không đáng chép: nối nhánh, sửa tờ giới thiệu, đồng bộ, kiểm thử tạm, số phiên bản.
VAT = re.compile(r"^(merge\b|readme|sync\b|bump\b|update readme|update github actions|save fresh source|use actions/|kiểm thử|"
                 r"trang kiểm thử|gỡ trang kiểm thử|thêm kiểm thử|dựng lại index|gắn (mã|số) phiên bản|đổi số phiên bản|"
                 r"cập nhật dữ liệu|cập nhật số liệu|chép sử|thêm (trang )?.* vào trang tổng|thêm \d+ trang)|mô tả thành|\[skip ci\]|\btests?\b.*\b(workflow|push)\b", re.I)
CO_DAU = re.compile(r"[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]", re.I)
# Thứ không bao giờ được lên trang: thư điện tử, số điện thoại, đường dẫn, chuỗi khóa.
KIN = re.compile(r"[\w.+-]+@[\w-]+\.\w+|(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)|https?://|www\.|"
                 r"\b(?=[A-Za-z_\-]*\d)[A-Za-z0-9_\-]{24,}\b|\b(?:ghp|gho|sk|AIza|xox)[_\-A-Za-z0-9]{8,}", re.I)
ANH = re.compile(r"\b(the|and|with|for|from|of|is|when|read|add|fix|keep)\b", re.I)
# Commit viết tiếng Anh thì không dịch từng chữ, chỉ nhận ra chủ ý hay gặp.
Y = [(re.compile(m, re.I), v) for m, v in [
    (r"morning (summary|email)|\bdigest\b", "dồn tin vào một bức thư buổi sáng"),
    (r"email only|instead of emailing|stop emailing|sending empty", "bớt gửi thư"),
    (r"\bcharts?\b|\bgraph", "vẽ thêm biểu đồ"),
    (r"offline", "để dùng được khi mất mạng"),
    (r"\b(mobile|narrow|phone) (screen|width|layout)|narrow screens", "cho vừa điện thoại"),
    (r"dark (mode|theme)", "làm bản nền tối"),
    (r"\bretry|time ?out|\b5xx\b|slow (page|source)", "gõ cửa lại khi không ai thưa"),
    (r"\bOCR\b", "tập đọc chữ trong tranh"),
    (r"shared|botkit", "dùng chung một bộ đồ nghề"),
    (r"restyle|redesign|\blook\b", "thay áo"),
    (r"\bfaster\b|\bspeed up", "cho chạy nhanh hơn"),
    (r"\bmap\b", "vẽ lại bản đồ"),
    (r"security|time limit|dependabot", "giữ cửa cho chắc"),
]]
LOAI_ANH = [
    ("chua", re.compile(r"^(fix|repair|stop|retry|handle|correct|wait|keep|reject|don't|leave out|skip)\b", re.I)),
    ("dang", re.compile(r"^(restyle|redesign|redraw|bigger|draw)\b", re.I)),
    ("them", re.compile(r"^(add|show|chart|new|support|send|email)\b", re.I)),
    ("bo", re.compile(r"^(remove|drop|delete)\b", re.I)),
]


def git(kho, *a, dau=None):
    r = subprocess.run(["git", "-C", os.path.join(KHO_GIT, kho + ".git"), *a],
                       input=dau, capture_output=True, check=True)
    return r.stdout


def ds_kho():
    """Tên mọi kho công khai của chủ. Hỏi GitHub; hỏi không được thì dùng kho.json."""
    ten = []
    try:
        for trang in range(1, 11):
            q = urllib.request.Request(
                f"https://api.github.com/users/{CHU}/repos?per_page=100&page={trang}",
                headers={"Accept": "application/vnd.github+json", "User-Agent": "chinh-su-kho-ma",
                         **({"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"]}
                            if os.environ.get("GITHUB_TOKEN") else {})})
            with urllib.request.urlopen(q, timeout=30) as r:
                lo = json.load(r)
            ten += [k["name"] for k in lo if not k.get("private")]
            if len(lo) < 100:
                break
    except Exception as e:  # mạng hỏng thì vẫn chép được các kho đã biết
        print("Không hỏi được danh sách kho:", type(e).__name__, file=sys.stderr)
    return sorted(set(ten) | set(doc_kho()))


def tai_kho(ten):
    os.makedirs(KHO_GIT, exist_ok=True)
    co = []
    for t in ten:
        if not re.fullmatch(r"[\w.\-]+", t):
            continue
        d = os.path.join(KHO_GIT, t + ".git")
        if not os.path.isdir(d):
            loc = [] if t == BANG else ["--filter=blob:none"]
            r = subprocess.run(["git", "clone", "-q", "--bare", *loc, f"https://github.com/{CHU}/{t}.git", d],
                               capture_output=True, env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
            if r.returncode:
                print("Không tải được", t, file=sys.stderr)
                continue
        co.append(t)
    return co


def doc_commit(ten):
    """{kho: [{"luc": datetime VN, "ma", "may": bool, "loi"}]} cũ trước mới sau."""
    ra = {}
    for t in ten:
        try:
            o = git(t, "log", "--reverse", "--first-parent", "--format=%x1e%H%x1f%cI%x1f%an%x1f%s%x1f%b", "HEAD").decode("utf-8", "replace")
        except subprocess.CalledProcessError:
            continue  # kho trống
        ds = []
        for d in o.split("\x1e")[1:]:
            ma, luc, ai, loi, than = d.split("\x1f", 4)
            if loi.startswith("Merge pull request"):   # lấy tên của PR thay cho câu máy viết
                loi = next((x for x in than.splitlines() if x.strip()), loi)
            ds.append({"kho": t, "ma": ma, "luc": datetime.fromisoformat(luc).astimezone(VN),
                       "may": ai.endswith("[bot]"), "loi": loi.strip()})
        if ds:
            ra[t] = ds
    return ra


# ---- Tên gọi ----

def goi(kho, ten):
    return ten.get(kho) or "kho " + kho


def ten_kho_moi(kho, ten):
    """Kho chưa có trong kho.json: lấy tên trang trong sites.json, không có thì gọi tên kho."""
    if kho in ten:
        return ten[kho]
    try:
        s = json.loads(git(TRANG_CHUNG, "show", "HEAD:sites.json"))
        for g in s["groups"]:
            for x in g["sites"]:
                if x["repo"] == kho and not KIN.search(x["title"]):
                    return "trang " + x["title"]
    except (subprocess.CalledProcessError, ValueError, KeyError):
        pass
    return "kho " + kho


def trang_moi(ngay):
    """Trang mới nằm trong một thư mục của kho trang chung, chưa có kho riêng: [(thư mục, mã)]."""
    try:
        o = git(TRANG_CHUNG, "log", "--reverse", "--first-parent", "-m", "--no-renames", "--diff-filter=A", "--name-only",
                "--format=%x1e%H %cI", "HEAD", "--", ":(glob)*/index.html").decode()
    except subprocess.CalledProcessError:
        return []
    ra = OrderedDict()
    for d in o.split("\x1e")[1:]:
        dau, *tep = d.split("\n")
        ma, luc = dau.split()
        for t in tep:
            if t.endswith("/index.html"):
                ra.setdefault(t.split("/")[0], (datetime.fromisoformat(luc).astimezone(VN).date(), ma))
    return [(k, m) for k, (n, m) in ra.items() if n == ngay]


def noi(ds):
    ds = list(OrderedDict.fromkeys(ds))
    if len(ds) > 6:
        return ", ".join(ds[:5]) + f" và {so_chu(len(ds) - 5)} kho nữa"
    return ds[0] if len(ds) == 1 else ", ".join(ds[:-1]) + " và " + ds[-1]


# ---- Từng loại việc ----

def sach(loi):
    """Lời commit tiếng Việt -> mẩu câu in được, hoặc None nếu có thứ phải giấu."""
    if KIN.search(loi):
        return None
    s = re.sub(r"\s*\([^()]*(gói|\bv\d|SHA|zip|Claude)[^()]*\)", "", loi)
    s = re.sub(r"\s*\([^()]*\)\s*$", "", s)
    s = re.sub(r"^(Bản sửa|Bản) v?\d+[^:]*:\s*", "", s)
    s = re.sub(r",?\s*(gói )?v\d+ của Claude Duet", "", s)
    s = re.sub(r"\s*\?v=\S+,?", "", s)
    s = re.sub(r"\s+v\d+\b", "", s)
    s = re.sub(r"\b(?:(?:trong|ở|của|cho) )?[\w\-]+\.(js|css|py|html|json|yml|md)\b,?\s*", "", s)
    s = s.replace("'", "").replace("`", "").strip(" .:;,")
    s = re.sub(r"\brepo\b", "kho", s)
    s = re.sub(r"\bgame\b", "trò", s)
    if len(s) < 8 or len(s) > 170 or re.search(r"[?=<>{}|\\/_#]|\w\.\w", s):
        return None
    return s


def viec_viet(c, ten):
    s = sach(c["loi"])
    if not s:
        return None
    g = goi(c["kho"], ten)
    if ":" in s:                       # "Khổ điện thoại: ngày âm nằm dưới ngày dương"
        dau, sau = [x.strip() for x in s.split(":", 1)]
        if len(sau) < 8:
            return None
        if dau.lower() == "khổ điện thoại":
            return f"Ở {g}, trên điện thoại, {thuong(sau)}."
        dau = thuong(dau)
        if re.match(r"(sửa|thêm|bỏ|vẽ|đổi|chữa|rút|tắt|mở)\b", dau):
            return f"{hoa(dau)} ở {g}: {thuong(sau)}."
        return f"Ở {g}, phần {dau}: {thuong(sau)}."
    return f"Ở {g}, {thuong(s)}."


def trong_ngay(cs, ngay):
    return [c for c in cs if c["luc"].date() == ngay]


def la_viet(loi):
    """Lời commit viết bằng tiếng Việt, không lẫn câu tiếng Anh."""
    t = re.findall(r"\w+", loi)
    return bool(t) and sum(bool(CO_DAU.search(x)) for x in t) / len(t) >= .25 and not ANH.search(loi)


THUONG = set("đọc nút trang thêm sửa bỏ mở đóng chữ thanh ô dòng bản đổi vẽ tìm tắt chọn lưới danh khung chạy nối "
             "dùng cho lọc khi mỗi hai ba bốn các không nhận tách rút để viết ghi báo tự".split())


def thuong(s):
    """Viết thường chữ đầu, trừ khi đó là tên riêng (chữ sau cũng viết hoa)."""
    t = s.split()
    if t and t[0].lower() in THUONG:
        return s[:1].lower() + s[1:]
    if len(t) > 1 and t[0][:1].isupper() and (t[1][:1].isupper() or t[0].isupper() and len(t[0]) > 1):
        return s
    return s[:1].lower() + s[1:]


def y_anh(loi):
    return next((v for r, v in Y if r.search(loi)), None)


def loai_anh(loi):
    for t, r in LOAI_ANH:
        if r.search(loi):
            return t
    return "sua"


def lenh_chung(ds):
    """Gom các commit gần giống nhau ở từ bốn kho trở lên, cách nhau không quá mười phút."""
    nhom, dung = [], set()
    for i, c in enumerate(ds):
        if i in dung:
            continue
        n = [i]
        for j in range(i + 1, len(ds)):
            e = ds[j]
            if j in dung or abs((e["luc"] - c["luc"]).total_seconds()) > 600:
                continue
            y = y_anh(c["loi"])
            if (y and y == y_anh(e["loi"])) or difflib.SequenceMatcher(None, c["loi"], e["loi"]).ratio() > .55:
                n.append(j)
        if len({ds[k]["kho"] for k in n}) >= 4:
            dung |= set(n)
            nhom.append([ds[k] for k in n])
    return nhom, [c for i, c in enumerate(ds) if i not in dung]


def suc_khoe(ngay):
    """Sổ sức khỏe bot trong ngày: (đổ {bot: mã bản ghi}, trang hỏng {bot: mã}, yên {bot: mã}).

    emailer-dashboard ghi data/summary.json mỗi vài giờ, trong đó mỗi bot có một dòng
    như "Send Gold Price lỗi lúc 23:09 12/10". Giờ là giờ Việt Nam.
    """
    do, hong, yen = {}, {}, {}
    tu, den = ngay.isoformat() + "T00:00:00+07:00", (ngay + timedelta(days=2)).isoformat() + "T00:00:00+07:00"
    try:
        o = git(BANG, "log", "--reverse", f"--since={tu}", f"--until={den}", "--format=%H %cI", "HEAD", "--", "data/summary.json")
    except subprocess.CalledProcessError:
        return do, hong, yen
    for d in o.decode().splitlines():
        ma, luc = d.split()
        try:
            s = json.loads(git(BANG, "show", f"{ma}:data/summary.json"))
        except (subprocess.CalledProcessError, ValueError):
            continue
        for m in s.get("sections", []):
            if m.get("id") != "health":
                continue
            for b in m.get("blocks", []):
                for r in b.get("rows", []):
                    bot = r[0][0] if isinstance(r[0], list) else r[0]
                    x = re.search(r"(.*?) lỗi lúc \d\d:\d\d (\d\d)/(\d\d)", str(r[-1]))
                    if x and (int(x[3]), int(x[2])) == (ngay.month, ngay.day):
                        if re.search(r"deploy pages", x[1], re.I):
                            hong.setdefault(bot, ma)
                        elif not re.search(r"check sources|tests?\b", x[1], re.I):
                            do.setdefault(bot, ma)
                    elif not x and "bình thường" in str(r[-1]) and datetime.fromisoformat(luc).astimezone(VN).date() == ngay:
                        yen[bot] = ma
    return do, hong, yen


def dang_do(su, ngay):
    """Bot còn đổ theo sử trước ngày này: {bot: ngày bắt đầu đổ}."""
    r = {}
    for d, t in su:
        if d >= ngay:
            break
        for l in t["loai"]:
            if l[0] == "do":
                r.setdefault(l[1], d)
            elif l[0] == "day":
                r.pop(l[1], None)
    return r


def khoi_mu(ngay):
    """Hà Nội từ 150 trở lên, hôm trước chưa tới: (chỉ số, mã nguồn)."""
    try:
        o = git("air-quality-emailer", "show", "HEAD:aqi_history.csv").decode()
        a = {r["date"]: int(float(r["aqi"])) for r in csv.DictReader(io.StringIO(o)) if r["city"] == "Hà Nội"}
        n, t = a.get(ngay.isoformat(), 0), a.get((ngay - timedelta(days=1)).isoformat(), 0)
        if n >= 150 > t:
            return n, git("air-quality-emailer", "log", "-1", "--format=%H", "--", "aqi_history.csv").decode().strip()
    except (subprocess.CalledProcessError, ValueError, KeyError):
        pass
    return None


def gia_xang(ngay):
    """Giá RON 95-III đổi trong ngày: (giá cũ, giá mới, mã nguồn)."""
    try:
        o = git("fuel-price-emailer", "show", "HEAD:history.csv").decode()
        g = [(r["timestamp"][:10], int(r["price"])) for r in csv.DictReader(io.StringIO(o))
             if re.fullmatch(r"Xăng E10 RON 95(-III| mức 3)", r["product"])]
        nay = [p for d, p in g if d == ngay.isoformat()]
        cu = [p for d, p in g if d < ngay.isoformat()]
        if nay and cu and nay[-1] != cu[-1]:
            return cu[-1], nay[-1], git("fuel-price-emailer", "log", "-1", "--format=%H", "--", "history.csv").decode().strip()
    except (subprocess.CalledProcessError, ValueError, KeyError):
        pass
    return None


# ---- Một ngày ----

def chep_ngay(ngay, commit, su, ten):
    """-> (các đoạn [(chữ, [(kho, mã)])], các nhãn cho lời bàn)."""
    doan, loai = [], []   # doan: (hạng, chữ, nguồn); hạng nhỏ đứng trước

    moi = [cs[0] for cs in commit.values() if cs[0]["luc"].date() == ngay]
    if moi:
        t = [ten_kho_moi(c["kho"], ten) for c in moi]
        dem = so_chu(len(t)) + " kho: " if len(t) > 1 else ""
        doan.append((0, f"Dựng {dem}{t[0] if len(t) == 1 else ', '.join(t[:-1]) + ' và ' + t[-1]}.", [(c["kho"], c["ma"]) for c in moi]))
        loai += [("dung", c["kho"]) for c in moi]
    kho_moi = {c["kho"] for c in moi}
    tm = [(k, m) for k, m in trang_moi(ngay) if k not in commit]
    if tm:
        t = [re.sub(r"^(trang|kho) ", "", ten_kho_moi(k, ten)) for k, _ in tm]
        dem = f"{so_chu(len(t))} trang: " if len(t) > 1 else "trang "
        doan.append((0, f"Dựng {dem}{noi(t)}, đặt tạm trong kho trang chung.",
                     [(TRANG_CHUNG, m) for m in OrderedDict.fromkeys(m for _, m in tm)]))
        loai += [("dung", k) for k, _ in tm]

    do, hong, yen = suc_khoe(ngay)
    truoc = dang_do(su, ngay)
    them = [b for b in do if b not in truoc]
    if them:
        t = [goi(b, ten) for b in them]
        doan.append((1, hoa(f"{noi(t)} đổ.") if len(t) == 1 else f"Trong ngày {so_chu(len(t))} bot đổ: {noi(t)}.",
                     [(BANG, m) for m in OrderedDict.fromkeys(do[b] for b in them)]))
        loai += [("do", b) for b in them]
    day = [b for b in truoc if b in yen and b not in do]
    for b in day:
        n = (ngay - truoc[b]).days
        cach = ["đã đứng dậy, chạy lại như thường", "dậy lại, đi làm như cũ", "yên trở lại"][ngay.toordinal() % 3]
        doan.append((1, hoa(f"{goi(b, ten)} {cach}" + (f", sau {so_chu(n)} ngày." if n > 1 else ".")),
                     [(BANG, yen[b])]))
        loai.append(("day", b))

    tay = [c for cs in commit.values() for c in trong_ngay(cs, ngay)
           if not c["may"] and c["kho"] not in kho_moi and not VAT.search(c["loi"])]
    tay.sort(key=lambda c: c["luc"])
    nhom, le = lenh_chung(tay)
    # Nhiều lệnh một ngày thì chép lệnh rõ ý trước, mỗi ý một lần, không quá hai lệnh.
    nhom.sort(key=lambda n: (not (la_viet(n[0]["loi"]) or y_anh(n[0]["loi"])), -len(n)))
    y_da = set()
    for n in nhom:
        y = y_anh(n[0]["loi"])
        if y in y_da or len(y_da) >= 2:
            continue
        y_da.add(y)
        nguon = list(OrderedDict((c["kho"], c["ma"]) for c in n).items())
        s = next((sach(c["loi"]) for c in n if la_viet(c["loi"])), None) or y_anh(n[0]["loi"])
        doan.append((2, f"Ban một lệnh chung cho {so_chu(len(nguon))} kho" + (f": {thuong(s)}." if s else "."), nguon))
        loai.append(("lenh", str(len(nguon))))

    x = gia_xang(ngay)
    if x:
        cu, nay, ma = x
        so = lambda v: f"{v:,}".replace(",", ".")
        doan.append((3, f"Petrolimex {'tăng' if nay > cu else 'giảm'} giá. Xăng E10 RON 95-III từ {so(cu)} "
                        f"{'lên' if nay > cu else 'xuống'} {so(nay)} đồng một lít.", [("fuel-price-emailer", ma)]))
    k = khoi_mu(ngay)
    if k:
        doan.append((3, f"Khói mù phủ Hà Nội, chỉ số không khí lên {k[0]}.", [("air-quality-emailer", k[1])]))
        loai.append(("diem", "khoi"))

    da = set()
    anh = OrderedDict()
    for c in le:
        s = viec_viet(c, ten) if la_viet(c["loi"]) else None
        if s:
            if c["kho"] not in da:      # mỗi kho một việc, kẻo ngày dài quá
                da.add(c["kho"])
                doan.append((4, s, [(c["kho"], c["ma"])]))
        else:
            y = None if la_viet(c["loi"]) else y_anh(c["loi"])
            anh.setdefault((loai_anh(c["loi"]), y), OrderedDict()).setdefault(c["kho"], c["ma"])
    cau = {"chua": "Chữa {}.", "them": "Thêm phần mới cho {}.", "dang": "Đổi dáng {}.", "bo": "Bớt đồ thừa ở {}.", "sua": "Sửa {}."}
    for (l, y), ks in sorted(anh.items(), key=lambda x: x[0][1] is None):   # việc rõ ý đứng trước
        ks = [(k, m) for k, m in ks.items() if k not in da]
        if ks:
            da |= {k for k, _ in ks}
            t = noi([goi(k, ten) for k, _ in ks])
            doan.append((5, f"Sửa {t}: {y}." if y else cau[l].format(t), ks))
    if da:
        loai.append(("sua", str(len(da))))

    if hong:
        t = [goi(b, ten) for b in hong]
        if not any(x[0] == "hong" for d, r in su if 0 < (ngay - d).days <= 7 for x in r["loai"]):
            doan.append((6, hoa(f"{noi(t)} vẫn chạy, nhưng trang không dựng lên được."), [(BANG, next(iter(hong.values())))]))
            loai.append(("hong", str(len(t))))

    doan.sort(key=lambda x: x[0])
    ra = [(c, n) for _, c, n in doan if not KIN.search(c)][:TOI_DA]
    return ra, loai


def viet_tep(doan, loai):
    r = ["ai: may"] + ["~ " + " ".join(l) for l in loai] + [""]
    for c, n in doan:
        r += [c] + [f"= {k} {m}" for k, m in n] + [""]
    return "\n".join(r).rstrip() + "\n"


def main(argv):
    ten = doc_kho()
    commit = doc_commit(tai_kho(ds_kho()))
    if len(commit) < len(ten) / 2 or BANG not in commit:
        sys.exit(f"Chỉ đọc được {len(commit)} kho. Tải thiếu kho, hôm nay chưa chép. Lần chạy sau sẽ chép bù.")
    print(f"Đọc được {len(commit)} kho.", file=sys.stderr)
    if argv:
        d = date.fromisoformat(argv[0])
        print(viet_tep(*chep_ngay(d, commit, doc_su(), ten)))
        return
    dau = os.path.join(GOC, "su", "da-chep")
    with open(dau) as f:
        ngay = date.fromisoformat(f.read().strip()) + timedelta(days=1)
    qua = datetime.now(VN).date() - timedelta(days=1)
    while ngay <= qua:
        p = os.path.join(GOC, "su", ngay.isoformat() + ".txt")
        if not os.path.exists(p):
            doan, loai = chep_ngay(ngay, commit, doc_su(), ten)
            if doan:
                with open(p, "w", encoding="utf-8") as f:
                    f.write(viet_tep(doan, loai))
                print("Đã chép", ngay)
        a = am(ngay)
        if ngay == a["cuoi"]:
            ban.viet(a["ma"])
        with open(dau, "w") as f:
            f.write(ngay.isoformat() + "\n")
        ngay += timedelta(days=1)


if __name__ == "__main__":
    main(sys.argv[1:])
