"""Lời bàn cuối tháng theo luật. Sử thần Cam Mít là người đặt ra, không có thật.

Tháng nào đã có ban/<năm>-<tháng>.txt thì giữ nguyên, nên muốn bàn tay hơn chỉ việc
viết đè tệp ấy, dòng đầu là "ai: tay".
"""
import os

from doc import GOC, am, doc_ban, doc_kho, doc_su, hoa, so_chu

LOI = {
    "dung": [
        "Tháng này dựng {n} kho. Dựng kho dễ, nhớ mình có kho nào mới khó. Kẻ giữ sổ xin chép tên cho đủ, để năm sau có người hỏi còn biết đường mà chỉ.",
        "Trong một tháng thêm {n} kho. Kho mới bao giờ cũng sạch, vì chưa ai dùng. Phải đợi có người vào, chê một câu, lúc ấy mới gọi là kho có chủ.",
        "Kho mới mọc lên {n} cái. Xem tên thì biết lòng người chủ đang để ở đâu, chẳng cần hỏi.",
    ],
    "do": [
        "Tháng này có {n} bot đổ, trong đó có {ten}. Bot đổ không đáng lo, đổ mà không ai biết mới đáng lo. Có dòng chép ở trên tức là đã có kẻ biết.",
        "{Ten} đổ rồi lại dậy. Máy không biết xấu hổ, cho nên đứng lên nhanh hơn người. Chỗ ấy cũng nên học.",
        "Xét {n} bot đổ trong tháng, phần nhiều là do cửa nhà người ta đổi khóa. Đi hỏi giá nhà người thì phải chịu có hôm không ai mở cửa.",
    ],
    "yen": [
        "Tháng này sử mỏng. Các bot đi rồi về, sổ vẫn có người ghi, thế là đủ. Trang giấy trắng cũng là một cách chép.",
        "Không có việc lớn. Người đọc sử thường tiếc những tháng như vậy, người sống trong đó thì không.",
        "Ít việc để bàn. Sử thần nhân lúc rảnh đọc lại các tháng trước, thấy chỗ nào cũng còn dùng được.",
    ],
    "lenh": [
        "Tháng này có lệnh ban chung cho nhiều kho một lúc. Một lần sửa mà mọi nơi cùng đổi, ấy là nhờ trước đó đã chịu khó cho chúng dùng chung một phép.",
        "Lệnh ra một chỗ, nhiều kho cùng theo. Được như thế thì nhẹ việc, nhưng lệnh sai thì sai cả loạt, cho nên trước khi ban phải thử ở một kho.",
        "Các kho nghe chung một lệnh mà không kho nào cãi. Triều nào cũng mong được như vậy.",
    ],
    "sua": [
        "Tháng này phần nhiều là sửa. Sửa thì không ai khen, vì chỗ đã lành trông như chưa từng hỏng. Sử chép lại để khỏi mất công ấy.",
        "Không dựng gì to, chỉ chữa chỗ này, nắn chỗ kia. Nhà ở được lâu là nhờ những việc như thế.",
        "Xem các việc trong tháng toàn chuyện nhỏ. Nhưng thử bỏ một việc đi thì có trang chữ đè lên nhau, có câu tìm mãi không ra.",
    ],
}


def chon(loai):
    """Các nhãn trong tháng -> (chủ đề, dữ liệu điền vào)."""
    dung = [l[1] for l in loai if l[0] == "dung"]
    do = [l[1] for l in loai if l[0] == "do"]
    lenh = [l for l in loai if l[0] == "lenh"]
    sua = [l for l in loai if l[0] == "sua"]
    if len(dung) >= 3:
        return "dung", {"n": so_chu(len(dung))}
    if len(set(do)) >= 2:
        ten = doc_kho().get(max(do, key=do.count), "một bot")
        return "do", {"n": so_chu(len(set(do))), "ten": ten, "Ten": hoa(ten)}
    if len(lenh) >= 2:
        return "lenh", {}
    if len(sua) >= 4:
        return "sua", {}
    return "yen", {}


def viet(ma):
    """Viết lời bàn cho tháng âm `ma` (như 2026-11) nếu chưa có."""
    if ma in doc_ban():
        return None
    loai = [l for d, t in doc_su() if am(d)["ma"] == ma for l in t["loai"]]
    chu_de, dien = chon(loai)
    nam, thang = int(ma[:4]), int(ma[5:7])
    s = LOI[chu_de][(nam * 12 + thang) % 3].format(**dien)
    with open(os.path.join(GOC, "ban", ma + ".txt"), "w", encoding="utf-8") as f:
        f.write("ai: may\n\n" + s + "\n")
    return s
