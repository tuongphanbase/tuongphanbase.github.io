"""Dựng index.html từ su/, ban/ và mau.html."""
import os
from collections import OrderedDict
from datetime import timedelta
from html import escape

from doc import CHU, GOC, am, doc_ban, doc_su, hoa

DUONG = f"https://github.com/{CHU}"


def ngay_duong(d):
    return f"{d.day}-{d.month}-{d.year}"


def nguon(ds):
    """Nguồn cuối đoạn, chữ nhỏ trong ngoặc như lời chú của sách xưa."""
    kho = OrderedDict()
    for k, m in ds:
        kho.setdefault(k, []).append(m)
    muc = []
    for k, ms in kho.items():
        a = [f'<a href="{DUONG}/{k}/commit/{ms[0]}">{escape(k)}</a>']
        a += [f'<a href="{DUONG}/{k}/commit/{m}" aria-label="{escape(k)}, bản ghi {i}">{i}</a>' for i, m in enumerate(ms[1:], 2)]
        muc.append(", ".join(a))
    if len(muc) > 4:
        return f'<details><summary>nguồn: {len(muc)} kho</summary><small>{"; ".join(muc)}</small></details>'
    return f' <small>[{"; ".join(muc)}]</small>'


def doan_html(x, dau=False):
    n = nguon(x["nguon"])
    chu = escape(x["chu"])
    if dau:                              # chữ to mở đầu mỗi tháng
        chu = f'<span class="to">{x["chu"][0]}</span>{escape(x["chu"][1:])}'
    if n.startswith("<details"):
        return f"<p>{chu}</p>{n}"
    return f"<p>{chu}{n}</p>"


def dung(goc=GOC):
    su, ban = doc_su(goc), doc_ban(goc)
    thang = OrderedDict()
    for d, t in su:
        thang.setdefault(am(d)["ma"], []).append((d, t))
    cuoi = su[-1][0]
    than, muc = [], []
    nam_truoc = None
    for ma, ds in thang.items():
        a = am(ds[0][0])
        ten = hoa(a["thang"])
        nhieu_nam = len({m[:4] for m in thang}) > 1
        muc.append(f'<a href="#thang-{ma}">{ten}{" " + a["can_chi_nam"] if nhieu_nam and a["nam"] != nam_truoc else ""}</a>')
        nam_truoc = a["nam"]
        ra = [f'<section id="thang-{ma}">', f'<h2>{ten}</h2>',
              f'<p class="mua">{hoa(a["mua"])}, năm {a["can_chi_nam"]}. Từ {ngay_duong(a["dau"])} đến {ngay_duong(a["cuoi"])}.</p>']
        for so, (d, t) in enumerate(ds):
            b = am(d)
            may = "" if t["ai"] == "tay" else "<i>máy chép</i>"
            ra.append(f'<article id="ngay-{d}"><header><h3>{hoa(b["ten"])}</h3><span>{b["can_chi"]}</span>'
                      f'<time datetime="{d}">{ngay_duong(d)}</time>{may}</header>'
                      f'<div>{"".join(doan_html(x, not so and not i) for i, x in enumerate(t["doan"]))}</div></article>')
        if ma in ban:
            may = " <i>(máy viết)</i>" if ban[ma]["ai"] != "tay" else ""
            chu = "".join(f"<p>{escape(x['chu'])}</p>" for x in ban[ma]["doan"])
            ra.append(f'<blockquote><h3>Sử thần Cam Mít bàn{may}</h3>{chu}</blockquote>')
        elif a["cuoi"] >= cuoi:
            ra.append(f'<p class="cho">Tháng chưa hết, sử thần chưa bàn. Lời bàn chép vào ngày {ngay_duong(a["cuoi"] + timedelta(days=1))}.</p>')
        ra.append("</section>")
        than.append("\n".join(ra))
    c = am(cuoi)
    with open(os.path.join(goc, "mau.html"), encoding="utf-8") as f:
        s = f.read()
    for k, v in {"{{MUC}}": "\n".join(muc), "{{THAN}}": "\n".join(than), "{{CUOI_ID}}": f"ngay-{cuoi}",
                 "{{CUOI}}": f'{c["ten"]} {c["thang"]}, tức {ngay_duong(cuoi)}', "{{DAU}}": ngay_duong(su[0][0])}.items():
        s = s.replace(k, v)
    with open(os.path.join(goc, "index.html"), "w", encoding="utf-8") as f:
        f.write(s)
    return s


if __name__ == "__main__":
    dung()
