#!/usr/bin/env python3
"""M5: In mã QR dán tại shop – mở trang HTML rồi bấm Ctrl+P (khổ A4).
  Trang 1: tấm lớn treo ở quầy (QR về web + QR nhắn Zalo, địa chỉ, giờ mở cửa).
  Các trang sau: tem nhỏ từng sản phẩm (21 tem/trang A4, 3 × 7 – vừa giấy decal 21 tem 63,5 × 38,1 mm) dán lên kệ, móc áo:
  quét là mở đúng trang sản phẩm (xem size còn hàng, đặt giữ). Tem KHÔNG in giá (giá đổi thì tem cũ vẫn đúng).

Cách dùng:  python tools/in_ma_qr.py                    tem cho mọi sản phẩm còn hàng
            python tools/in_ma_qr.py --ma PVN3939,PVN3944   chỉ các mã này
            python tools/in_ma_qr.py --danh-muc "Giày bóng đá"
            python tools/in_ma_qr.py --tat-ca           cả sản phẩm đang hết hàng
            python tools/in_ma_qr.py --chi-tam-lon      chỉ tấm lớn treo quầy
Cần: SITE_URL (địa chỉ web thật) trong .env, hoặc --site https://sport238.pages.dev ; pip install segno"""
import argparse, base64, datetime, html, json, os, pathlib, sys, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from daily_update import APP, _path, _song, bat_may_chu, load_env  # noqa: E402

SLOGAN = "Áo bóng đá đẹp, chọn size vừa ý, đặt ngay tại Sport 238!"
ADDRESS = "238 ấp Thuận Điền, xã Phú Túc, tỉnh Vĩnh Long (Ngã 3 KCN An Hiệp)"
HOURS = "Mở cửa 8:00–21:00 tất cả các ngày"


def qr_svg(data, cls="qr"):
    import segno
    q = segno.make(data, error="m", micro=False)
    return q.svg_inline(scale=1, border=2, omitsize=True, svgclass=cls, dark="#000", light="#fff")


def logo_uri():
    for f, t in ((APP.parent / "sport-shop-next" / "frontend" / "public" / "logo-96.webp", "image/webp"), (APP / "public" / "logo.png", "image/png")):
        if f.is_file(): return f"data:{t};base64," + base64.b64encode(f.read_bytes()).decode()
    return ""


def build(products, site, shop, zalo, chi_tam_lon=False, review=""):
    e = html.escape
    logo = logo_uri()
    site = site.rstrip("/")
    poster = f"""<section class="page poster">
  {f'<img class="logo" src="{logo}" alt="">' if logo else ""}
  <h1>{e(shop)}</h1><p class="slogan">{e(SLOGAN)}</p>
  <div class="two{' three' if review else ''}">
    <figure>{qr_svg(site + "/")}<figcaption><b>Quét để xem hàng</b><span>Xem size còn hàng, chọn đồ, gửi đơn cho shop</span></figcaption></figure>
    <figure class="z">{qr_svg("https://zalo.me/" + zalo)}<figcaption><b>Nhắn Zalo shop</b><span>{e(zalo[:4] + " " + zalo[4:7] + " " + zalo[7:])}</span></figcaption></figure>
    {f'<figure class="z">{qr_svg(review)}<figcaption><b>Đánh giá shop</b><span>trên Google</span></figcaption></figure>' if review else ""}
  </div>
  <ol class="steps"><li>Quét mã, chọn size, màu</li><li>Gửi đơn qua Zalo hoặc Messenger</li><li>Shop giữ hàng, bạn <b>ghé shop nhận hàng</b></li></ol>
  <p class="addr">{e(ADDRESS)}<br>{e(HOURS)}</p>
  <p class="web">{e(site.replace("https://", "").replace("http://", ""))}</p>
</section>"""
    tags = []
    if not chi_tam_lon:
        for p in products:
            name = p.get("display_title") or p["title"]
            url = f"{site}/san-pham/{urllib.parse.quote(p['id'], safe='')}/"
            tags.append(f'<div class="tag" data-ma="{e(p["id"])}" data-url="{e(url)}">{qr_svg(url)}'
                        f'<div class="ti"><b>{e(name)}</b><span class="ma">Mã {e(p["id"])}</span><span class="hint">Quét xem size còn hàng</span></div></div>')
    pages = "".join(f'<section class="page tags">{"".join(tags[i:i + 21])}</section>' for i in range(0, len(tags), 21))
    return f"""<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mã QR dán tại shop – {e(shop)}</title><style>
@page{{size:A4;margin:0}}
*{{box-sizing:border-box}}body{{margin:0;background:#e9e6e7;font:14px/1.4 system-ui,"Segoe UI",Roboto,sans-serif;color:#1c1b1d}}
.bar{{position:sticky;top:0;z-index:2;background:#232326;color:#fff;padding:10px 16px;display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}}
.bar b{{font-size:16px}}.bar button{{min-height:40px;padding:0 16px;border:0;border-radius:8px;background:#a3122a;color:#fff;font:inherit;font-weight:700;cursor:pointer}}
.page{{width:210mm;height:297mm;margin:12px auto;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15);overflow:hidden;page-break-after:always;break-after:page}}
.poster{{padding:16mm 16mm 12mm;text-align:center;display:flex;flex-direction:column;align-items:center}}
.poster .logo{{width:28mm;height:28mm;border-radius:50%}}
.poster h1{{font-size:30pt;margin:4mm 0 1mm;color:#a3122a;letter-spacing:.02em}}
.slogan{{font-size:15pt;font-weight:700;margin:0 0 8mm}}
.two{{display:flex;gap:12mm;justify-content:center;align-items:flex-end}}
.two figure{{margin:0}}.two .qr{{width:92mm;height:92mm;display:block}}.two .z .qr{{width:52mm;height:52mm}}
.two.three{{gap:8mm}}.two.three .qr{{width:76mm;height:76mm}}.two.three .z .qr{{width:42mm;height:42mm}}
.two figcaption{{display:flex;flex-direction:column;margin-top:2mm}}.two figcaption b{{font-size:15pt}}.two figcaption span{{font-size:11pt;color:#444}}
.steps{{text-align:left;font-size:13pt;margin:9mm auto 6mm;padding-left:8mm;line-height:1.7}}
.addr{{font-size:12pt;margin:0}}.web{{font-size:14pt;font-weight:700;margin:4mm 0 0;color:#a3122a}}
.tags{{padding:15.15mm 7.25mm;display:grid;grid-template-columns:repeat(3,63.5mm);grid-auto-rows:38.1mm;column-gap:2.5mm}}
.tag{{display:flex;align-items:center;gap:2mm;padding:2.5mm;overflow:hidden;border:.2mm dashed #bbb}}
.tag .qr{{width:30mm;height:30mm;flex:none}}
.ti{{display:flex;flex-direction:column;gap:1mm;min-width:0}}
.ti b{{font-size:9pt;line-height:1.2;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}}
.ti .ma{{font-size:8pt;color:#333}}.ti .hint{{font-size:7pt;color:#a3122a;font-weight:700}}
@media print{{body{{background:#fff}}.bar{{display:none}}.page{{margin:0;box-shadow:none}}.tag{{border-color:transparent}}}}
</style></head><body>
<div class="bar"><b>Mã QR dán tại shop</b><span>{len(tags)} tem sản phẩm · tạo lúc {datetime.datetime.now():%d/%m/%Y %H:%M}</span>
<span>In: Ctrl+P → khổ A4, Lề: Không có (None), Tỉ lệ 100%. Đường nét đứt chỉ hiện trên màn hình.</span>
<button type="button" onclick="print()">In ngay</button></div>
{poster}{pages}
</body></html>"""


def main(args=None):
    ap = argparse.ArgumentParser(description="In mã QR dán tại shop")
    ap.add_argument("--site"); ap.add_argument("--server"); ap.add_argument("--out")
    ap.add_argument("--ma", help="danh sách mã sản phẩm, cách nhau bằng dấu phẩy")
    ap.add_argument("--danh-muc"); ap.add_argument("--tat-ca", action="store_true", help="cả sản phẩm đang hết hàng")
    ap.add_argument("--chi-tam-lon", action="store_true"); ap.add_argument("--mo", action="store_true", help="mở trang in sau khi tạo")
    a = ap.parse_args(args)
    env = load_env()
    site = (a.site or env.get("SITE_URL") or "").strip()
    if not site.startswith(("https://", "http://")):
        print("Chưa có địa chỉ web. Điền SITE_URL=https://ten-mien-cua-shop vào tệp .env (sau khi đưa web lên mạng),\n"
              "hoặc chạy kèm --site, ví dụ: python tools/in_ma_qr.py --site https://sport238.pages.dev")
        return 2
    server = (a.server or env.get("SERVER_URL") or f"http://localhost:{env.get('PORT', '3000')}").rstrip("/")
    tam = None
    if not _song(server):
        tam = bat_may_chu(server, env)
        if tam is None:
            print(f"Không kết nối được trang quản trị tại {server}. Hãy chạy chay-quan-tri.bat trước."); return 2
    try:
        with urllib.request.urlopen(server + "/api/products", timeout=30) as r: data = json.load(r)
        with urllib.request.urlopen(server + "/api/config", timeout=30) as r: cfg = json.load(r)
    finally:
        if tam: tam.terminate(); tam.wait(10)
    ps = data["products"]
    if a.ma:
        want = [x.strip() for x in a.ma.split(",") if x.strip()]
        by = {p["id"]: p for p in ps}
        for v in [x for x in want if x not in by]: print(f"Không có sản phẩm mã {v} trên web (bỏ qua).")
        ps = [by[x] for x in want if x in by]
    if a.danh_muc: ps = [p for p in ps if p.get("category") == a.danh_muc]
    if not a.tat_ca and not a.ma: ps = [p for p in ps if any(v["inventory_quantity"] > 0 for v in p["variants"])]
    out = pathlib.Path(a.out) if a.out else _path(env, "BAO_CAO", "bao-cao") / "ma-qr.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    zalo = "".join(ch for ch in (cfg.get("zaloPhone") or "0962374770") if ch.isdigit())
    review = (env.get("GOOGLE_REVIEW_URL") or "").strip()
    review = review if review.startswith("https://") else ""
    out.write_text(build(ps, site, cfg.get("shopName") or "SPORT 238", zalo, a.chi_tam_lon, review), encoding="utf-8")
    n = 0 if a.chi_tam_lon else len(ps)
    print(f"Đã tạo trang in: {out}\n  1 tấm lớn treo quầy + {n} tem sản phẩm ({-(-n // 21)} trang A4). Mở trang rồi bấm Ctrl+P.")
    if a.mo and hasattr(os, "startfile"):
        try: os.startfile(out)
        except OSError: pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
