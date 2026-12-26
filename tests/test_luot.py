"""Lượt truy cập ở góc dưới bên phải chân trang (bản Next.js).  py tests/test_luot.py http://localhost:3602
Trang chỉ đếm trên web thật nên bài này mở web tĩnh bằng tên giả sport238.thu (trỏ về máy này) và trả số giả cho /api/luot.
Phần cộng số, chia tuần/tháng theo giờ Việt Nam: tests/py/test_dem_luot.py."""
import json, re, sys
from playwright.sync_api import sync_playwright

B = sys.argv[1].rstrip("/"); T = re.sub(r"//[^:/]+", "//sport238.thu", B); loi = 0
def ok(c, t):
    global loi; print("  ✓" if c else "  ✗", t); loi += not c
SO = {"ngay": 7, "tuan": 42, "thang": 318, "nam": 12345, "tu": "2026-12-27"}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--host-resolver-rules=MAP sport238.thu 127.0.0.1"]); errs = []
    def mo(tra=SO, ma=200, goc=T, w=1366, **k):
        ctx = b.new_context(viewport={"width": w, "height": 800}, **k); goi = []
        ctx.route("**/api/luot", lambda r: (goi.append(r.request.method), r.fulfill(status=ma, body=json.dumps(tra), content_type="application/json")))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.goto(goc + "/"); pg.wait_for_timeout(900); return ctx, pg, goi
    print("===== Lượt truy cập =====")
    ctx, pg, goi = mo()
    ok(goi == ["POST"] and pg.locator("footer #luot").count() == 1, f"khách mới vào: cộng một lượt, hiện ở chân trang ({goi})")
    t = pg.evaluate("[...document.querySelectorAll('#luot dl div')].map(x=>[x.querySelector('dt').textContent,x.querySelector('dd').textContent])")
    ok(t == [["Hôm nay", "7"], ["Tuần này", "42"], ["Tháng này", "318"], ["Năm nay", "12.345"]], f"đủ ngày, tuần, tháng, năm {t}")
    ok("đếm từ 27/12/2026" in pg.inner_text("#luot"), "ghi rõ đếm từ ngày nào")
    pg.click("header .menu a[href*='bang-size'], .menu a[href*='bang-size']"); pg.wait_for_url("**/bang-size/"); pg.wait_for_timeout(500); ok(goi == ["POST"] and pg.is_visible("#luot"), "chuyển trang trong web: không cộng thêm, số vẫn hiện")
    pg.reload(); pg.wait_for_timeout(900); ok(goi == ["POST", "GET"], "tải lại trang: chỉ xem số, không cộng")
    pg.evaluate("localStorage.setItem('luot',String(Date.now()-31*60e3))"); pg.reload(); pg.wait_for_timeout(900); ok(goi[-1] == "POST" and len(goi) == 3, "nghỉ hơn 30 phút rồi quay lại: tính lượt mới"); ctx.close()
    for ten, w, toi in (("máy tính", 1366, "light"), ("điện thoại 390", 390, "dark"), ("điện thoại 320", 320, "light")):
        ctx, pg, _ = mo({**{k: 123456 for k in SO}, "tu": "2026-12-27"}, w=w, color_scheme=toi, reduced_motion="reduce"); pg.evaluate("scrollTo({top:1e6,behavior:'instant'})"); pg.wait_for_timeout(500)
        r = pg.evaluate("""()=>{const q=s=>{const e=document.querySelector(s);return e&&e.offsetParent!==null||e&&getComputedStyle(e).position==='fixed'&&getComputedStyle(e).display!=='none'?e.getBoundingClientRect():null},
          a=q('#luot'),f=q('footer .fnote'),t=q('.bbar');return {phai:Math.abs(a.right-f.right),day:Math.abs(a.bottom-f.bottom),trai:a.left,duoi:a.bottom,che:t?t.top:innerHeight,tran:document.documentElement.scrollWidth-innerWidth}}""")
        ok(r["phai"] < 2 and r["day"] < 2 and r["trai"] >= 0 and r["duoi"] <= r["che"] + 1 and r["tran"] <= 0, f"{ten}: nằm sát góc dưới bên phải, không bị thanh nút che, không tràn ngang {({k: round(v) for k, v in r.items()})}"); ctx.close()
    for ten, tra, ma in (("chưa bật kho đếm", {"thieu": "chua-noi-kho"}, 200), ("máy đếm lỗi", {"loi": 1}, 500), ("trả sai kiểu", {"ngay": "x"}, 200)):
        ctx, pg, _ = mo(tra, ma); ok(pg.locator("#luot").count() == 0 and "Tồn kho" in pg.inner_text(".fnote"), f"{ten}: ẩn hẳn, chân trang vẫn bình thường"); ctx.close()
    ctx = b.new_context(); pg = ctx.new_page(); goi = []; pg.on("request", lambda r: goi.append(r.url) if "/api/luot" in r.url else None); pg.goto(B + "/"); pg.wait_for_timeout(700)
    ok(not goi, "mở thử trên máy shop (localhost): không đếm"); b.close()
ok(not errs, f"không lỗi JavaScript {errs}")
print(f"KẾT QUẢ: {loi} lỗi"); sys.exit(1 if loi else 0)
