"""am_lich.py: lịch âm Việt Nam (UTC+7), bản Python của amlich.js.

Thuật toán của Hồ Ngọc Đức. Bot email dùng file này; trang web dùng amlich.js.
Hai bản được kiểm tra với cùng một bảng mẫu (tests/fixtures/sample.json),
nên sửa một bản thì sửa cả bản kia.
"""
import math
from datetime import date, timedelta

TZ = 7
PI = math.pi


def INT(d):
    return math.floor(d)


def jd_from_date(dd, mm, yy):
    a = INT((14 - mm) / 12)
    y = yy + 4800 - a
    m = mm + 12 * a - 3
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045
    if jd < 2299161:
        jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083
    return jd


def jd_to_date(jd):
    if jd > 2299160:
        a = jd + 32044
        b = INT((4 * a + 3) / 146097)
        c = a - INT((b * 146097) / 4)
    else:
        b = 0
        c = jd + 32082
    d = INT((4 * c + 3) / 1461)
    e = c - INT((1461 * d) / 4)
    m = INT((5 * e + 2) / 153)
    day = e - INT((153 * m + 2) / 5) + 1
    month = m + 3 - 12 * INT(m / 10)
    year = b * 100 + d - 4800 + INT(m / 10)
    return day, month, year


def _new_moon(k):
    T = k / 1236.85
    T2 = T * T
    T3 = T2 * T
    dr = PI / 180
    Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
    Jd1 = Jd1 + 0.00033 * math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
    M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
    Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
    F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
    C1 = (0.1734 - 0.000393 * T) * math.sin(M * dr) + 0.0021 * math.sin(2 * dr * M)
    C1 = C1 - 0.4068 * math.sin(Mpr * dr) + 0.0161 * math.sin(dr * 2 * Mpr)
    C1 = C1 - 0.0004 * math.sin(dr * 3 * Mpr)
    C1 = C1 + 0.0104 * math.sin(dr * 2 * F) - 0.0051 * math.sin(dr * (M + Mpr))
    C1 = C1 - 0.0074 * math.sin(dr * (M - Mpr)) + 0.0004 * math.sin(dr * (2 * F + M))
    C1 = C1 - 0.0004 * math.sin(dr * (2 * F - M)) - 0.0006 * math.sin(dr * (2 * F + Mpr))
    C1 = C1 + 0.0010 * math.sin(dr * (2 * F - Mpr)) + 0.0005 * math.sin(dr * (2 * Mpr + M))
    if T < -11:
        deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    else:
        deltat = -0.000278 + 0.000265 * T + 0.000262 * T2
    return Jd1 + C1 - deltat


def _sun_longitude_rad(jdn):
    T = (jdn - 2451545.0) / 36525
    T2 = T * T
    dr = PI / 180
    M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2
    L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
    DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * math.sin(dr * M)
    DL = DL + (0.019993 - 0.000101 * T) * math.sin(dr * 2 * M) + 0.000290 * math.sin(dr * 3 * M)
    L = (L0 + DL) * dr
    return L - PI * 2 * INT(L / (PI * 2))


def _new_moon_day(k, tz=TZ):
    return INT(_new_moon(k) + 0.5 + tz / 24)


def _sun_longitude(day_number, tz=TZ):
    return INT(_sun_longitude_rad(day_number - 0.5 - tz / 24) / PI * 6)


def _lunar_month11(yy, tz=TZ):
    off = jd_from_date(31, 12, yy) - 2415021
    k = INT(off / 29.530588853)
    nm = _new_moon_day(k, tz)
    if _sun_longitude(nm, tz) >= 9:
        nm = _new_moon_day(k - 1, tz)
    return nm


def _leap_month_offset(a11, tz=TZ):
    k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5)
    i = 1
    arc = _sun_longitude(_new_moon_day(k + i, tz), tz)
    while True:
        last = arc
        i += 1
        arc = _sun_longitude(_new_moon_day(k + i, tz), tz)
        if arc == last or i >= 14:
            break
    return i - 1


def solar_to_lunar(dd, mm, yy, tz=TZ):
    """Dương lịch -> âm lịch: dict(day, month, year, leap, month_days, jd)."""
    day_number = jd_from_date(dd, mm, yy)
    k = INT((day_number - 2415021.076998695) / 29.530588853)
    month_start = _new_moon_day(k + 1, tz)
    if month_start > day_number:
        month_start = _new_moon_day(k, tz)
    a11 = _lunar_month11(yy, tz)
    b11 = a11
    if a11 >= month_start:
        lunar_year = yy
        a11 = _lunar_month11(yy - 1, tz)
    else:
        lunar_year = yy + 1
        b11 = _lunar_month11(yy + 1, tz)
    lunar_day = day_number - month_start + 1
    diff = INT((month_start - a11) / 29)
    leap = False
    lunar_month = diff + 11
    if b11 - a11 > 365:
        leap_diff = _leap_month_offset(a11, tz)
        if diff >= leap_diff:
            lunar_month = diff + 10
            if diff == leap_diff:
                leap = True
    if lunar_month > 12:
        lunar_month -= 12
    if lunar_month >= 11 and diff < 4:
        lunar_year -= 1
    next_start = _new_moon_day(INT((month_start - 2415021.076998695) / 29.530588853 + 0.5) + 1, tz)
    return {"day": lunar_day, "month": lunar_month, "year": lunar_year, "leap": leap,
            "month_days": next_start - month_start, "jd": day_number}


def lunar_to_solar(lunar_day, lunar_month, lunar_year, leap=False, tz=TZ):
    """Âm lịch -> (ngày, tháng, năm) dương lịch, hoặc None nếu năm đó không có tháng nhuận ấy."""
    if lunar_month < 11:
        a11 = _lunar_month11(lunar_year - 1, tz)
        b11 = _lunar_month11(lunar_year, tz)
    else:
        a11 = _lunar_month11(lunar_year, tz)
        b11 = _lunar_month11(lunar_year + 1, tz)
    k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853)
    off = lunar_month - 11
    if off < 0:
        off += 12
    if b11 - a11 > 365:
        leap_off = _leap_month_offset(a11, tz)
        leap_month = leap_off - 2
        if leap_month < 0:
            leap_month += 12
        if leap and lunar_month != leap_month:
            return None
        if leap or off >= leap_off:
            off += 1
    elif leap:
        return None
    month_start = _new_moon_day(k + off, tz)
    return jd_to_date(month_start + lunar_day - 1)


def leap_month_of(lunar_year):
    for m in range(1, 13):
        if lunar_to_solar(1, m, lunar_year, True):
            return m
    return 0


CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"]
CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"]
THANG = ["Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười một", "Chạp"]
THU = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"]
TIET_KHI = ["Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng",
            "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ",
            "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết",
            "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập"]


def can_chi_year(y):
    return f"{CAN[(y + 6) % 10]} {CHI[(y + 8) % 12]}"


def can_chi_month(m, y):
    return f"{CAN[(y * 12 + m + 3) % 10]} {CHI[(m + 1) % 12]}"


def can_chi_day(jd):
    return f"{CAN[(jd + 9) % 10]} {CHI[(jd + 1) % 12]}"


def weekday(jd):
    """0 = Chủ nhật."""
    return (jd + 1) % 7


def tiet_khi_index(jd, tz=TZ):
    return INT(_sun_longitude_rad(jd + 0.5 - tz / 24) / PI * 12)


def tiet_khi_starts(jd):
    return tiet_khi_index(jd) != tiet_khi_index(jd - 1)


def month_name(m, leap=False):
    return f"tháng {THANG[m - 1]}" + (" nhuận" if leap else "")


def day_name(d):
    return "Rằm" if d == 15 else (f"mùng {d}" if d <= 10 else str(d))


# Giống hệt SOLAR_HOLIDAYS / LUNAR_HOLIDAYS trong amlich.js (test so khớp hai bản).
SOLAR_HOLIDAYS = [
    (1, 1, "Tết Dương lịch", True),
    (3, 2, "Ngày thành lập Đảng Cộng sản Việt Nam", False),
    (14, 2, "Lễ Tình nhân", False),
    (8, 3, "Quốc tế Phụ nữ", False),
    (30, 4, "Ngày Giải phóng miền Nam", True),
    (1, 5, "Quốc tế Lao động", True),
    (19, 5, "Ngày sinh Chủ tịch Hồ Chí Minh", False),
    (1, 6, "Quốc tế Thiếu nhi", False),
    (28, 6, "Ngày Gia đình Việt Nam", False),
    (27, 7, "Ngày Thương binh Liệt sĩ", False),
    (2, 9, "Quốc khánh", True),
    (10, 10, "Ngày Giải phóng Thủ đô", False),
    (20, 10, "Ngày Phụ nữ Việt Nam", False),
    (20, 11, "Ngày Nhà giáo Việt Nam", False),
    (22, 12, "Ngày thành lập Quân đội Nhân dân", False),
    (24, 12, "Đêm Giáng sinh", False),
    (25, 12, "Lễ Giáng sinh", False),
]
LUNAR_HOLIDAYS = [
    (1, 1, "Tết Nguyên đán (mùng 1)", True, True),
    (2, 1, "Tết Nguyên đán (mùng 2)", True, False),
    (3, 1, "Tết Nguyên đán (mùng 3)", True, False),
    (15, 1, "Tết Nguyên tiêu (Rằm tháng Giêng)", False, True),
    (3, 3, "Tết Hàn thực", False, False),
    (10, 3, "Giỗ tổ Hùng Vương", True, True),
    (15, 4, "Lễ Phật đản", False, False),
    (5, 5, "Tết Đoan ngọ", False, True),
    (15, 7, "Lễ Vu Lan", False, True),
    (15, 8, "Tết Trung thu", False, True),
    (23, 12, "Ông Công Ông Táo về trời", False, True),
]


def _lunar_of_jd(jd):
    d, m, y = jd_to_date(jd)
    return solar_to_lunar(d, m, y)


def events_on(d, personal=None):
    """Sự kiện của ngày d (datetime.date): list of dict(name, kind, off, major, quiet)."""
    info = solar_to_lunar(d.day, d.month, d.year)
    ev = []
    for sd, sm, name, off in SOLAR_HOLIDAYS:
        if sd == d.day and sm == d.month:
            ev.append({"name": name, "kind": "solar", "off": off, "major": off})
    if not info["leap"]:
        for ld, lm, name, off, major in LUNAR_HOLIDAYS:
            if ld == info["day"] and lm == info["month"]:
                ev.append({"name": name, "kind": "lunar", "off": off, "major": major})
    tomorrow = _lunar_of_jd(info["jd"] + 1)
    if tomorrow["day"] == 1 and tomorrow["month"] == 1 and not tomorrow["leap"]:
        ev.append({"name": "Giao thừa (Tất niên)", "kind": "lunar", "off": True, "major": True})
    if tiet_khi_starts(info["jd"]) and tiet_khi_index(info["jd"]) == 1:
        ev.append({"name": "Tết Thanh minh", "kind": "lunar", "off": False, "major": False})
    if personal and not info["leap"]:
        for p in personal:
            if p["month"] == info["month"] and min(p["day"], info["month_days"]) == info["day"]:
                ev.append({"name": p["name"], "kind": "personal", "off": False, "major": True})
    named = bool(ev)
    if info["day"] == 1:
        ev.append({"name": "Mùng một " + month_name(info["month"], info["leap"]), "kind": "moon",
                   "off": False, "major": False, "quiet": named})
    if info["day"] == 15:
        ev.append({"name": "Rằm " + month_name(info["month"], info["leap"]), "kind": "moon",
                   "off": False, "major": False, "quiet": named})
    return ev


def lunar_text(d):
    info = solar_to_lunar(d.day, d.month, d.year)
    return f"{day_name(info['day'])} {month_name(info['month'], info['leap'])} năm {can_chi_year(info['year'])}"


def upcoming(start, days, personal=None):
    """Các ngày có sự kiện trong `days` ngày từ start: list of (date, events)."""
    out = []
    for i in range(days):
        d = start + timedelta(days=i)
        ev = events_on(d, personal)
        if ev:
            out.append((d, ev))
    return out
