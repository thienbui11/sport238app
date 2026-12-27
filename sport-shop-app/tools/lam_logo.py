#!/usr/bin/env python3
"""Tạo mọi cỡ logo và biểu tượng của web từ một ảnh gốc: tai-lieu/logo-goc.webp (chủ shop gửi 26/12/2026).
Đổi logo: thay ảnh gốc, sửa các số đo bên dưới nếu ảnh khác khung hình, chạy lại rồi chạy build_storefront.py.
Cách dùng:  python sport-shop-app/tools/lam_logo.py     (cần: pip install pillow numpy)"""
import pathlib
import numpy as np
from PIL import Image, ImageDraw

GOC = pathlib.Path(__file__).resolve().parent.parent.parent
WEB, QT = GOC / "sport-shop-next" / "frontend", GOC / "sport-shop-app" / "public"
TAM, BK, LE = (623.5, 626.5), 588, 12          # tâm, bán kính vòng đỏ ngoài trong ảnh gốc; bỏ LE điểm sát mép (mép ảnh gốc không tròn đều)
DO = (178, 2, 4)                               # màu vòng đỏ ngoài
HINH = (462, 119, 792, 514)                    # khung biểu tượng trắng phía trên chữ SPORT 238


def tron(co, bk, tam=None):
    """Mặt nạ hình tròn có mép mịn"""
    x, y = tam or (co / 2, co / 2); m = Image.new("L", (co * 4, co * 4)); ImageDraw.Draw(m).ellipse([(x - bk) * 4, (y - bk) * 4, (x + bk) * 4, (y + bk) * 4], fill=255)
    return m.resize((co, co), Image.LANCZOS)


anh = Image.open(GOC / "tai-lieu" / "logo-goc.webp").convert("RGB")
canh = BK * 2
trong = anh.crop([round(TAM[0] - BK), round(TAM[1] - BK), round(TAM[0] - BK) + canh, round(TAM[1] - BK) + canh])
nen = Image.new("RGB", (canh, canh), DO); nen.paste(trong, (0, 0), tron(canh, BK - LE))
day_du = nen.convert("RGBA"); day_du.putalpha(tron(canh, BK))       # logo đầy đủ, ngoài vòng tròn trong suốt

# Bản nhỏ (thẻ trình duyệt 16–48 px): chữ và quả bóng không đọc được nên chỉ giữ biểu tượng, trên nền đỏ và viền trắng của logo
v = np.asarray(anh.crop(HINH)).astype(float)[..., 1]
bt = Image.merge("RGBA", [Image.new("L", (v.shape[1], v.shape[0]), 255)] * 3 + [Image.fromarray(np.clip((v - 60) / 150 * 255, 0, 255).astype("uint8"))])
C = 768; yy, xx = np.mgrid[0:C, 0:C]; t = np.clip(np.hypot(xx - C / 2, yy - C / 2) / (C / 2), 0, 1)[..., None]
nho = Image.fromarray((np.array([200, 2, 2]) * (1 - t) + np.array([128, 0, 0]) * t).astype("uint8")).convert("RGBA")
cao = round(C * .7); nho.alpha_composite(b := bt.resize((round(bt.width * cao / bt.height), cao), Image.LANCZOS), ((C - b.width) // 2, (C - b.height) // 2))
nho.putalpha(tron(C, C / 2))


def co(a, n): return a.resize((n, n), Image.LANCZOS)
def vuong(n, ti_le):
    """Nền đỏ kín khung (điện thoại tự cắt góc), logo nằm giữa"""
    o = Image.new("RGBA", (n, n), DO + (255,)); k = co(day_du, round(n * ti_le)); o.alpha_composite(k, ((n - k.width) // 2,) * 2); return o.convert("RGB")
def png(a, *noi):
    for f in noi: a.save(f, optimize=True)      # không giảm số màu: nền đỏ chuyển sắc bị loang


png(co(day_du, 480), QT / "logo.png", WEB / "public" / "logo.png")
co(day_du, 144).save(WEB / "public" / "logo-144.webp", quality=90, method=6)
png(co(day_du, 192), WEB / "public" / "icon-192.png"); png(co(day_du, 512), WEB / "public" / "icon-512.png")
png(vuong(512, .8), WEB / "public" / "icon-maskable-512.png"); png(vuong(180, .94), WEB / "public" / "apple-touch-icon.png")
png(co(nho, 192), WEB / "app" / "icon.png")
for f in (QT / "favicon.ico", WEB / "public" / "favicon.ico"): co(nho, 256).save(f, sizes=[(16, 16), (32, 32), (48, 48)])
if __name__ == "__main__":
    for f in (QT / "logo.png", QT / "favicon.ico", WEB / "app" / "icon.png", *sorted((WEB / "public").glob("*.png")), WEB / "public" / "logo-144.webp"): print(f"{f.relative_to(GOC)}: {f.stat().st_size // 1024} KB")
