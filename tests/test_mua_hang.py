"""Đường mua hàng chính, đi như khách thật: tìm giày size 42 → thêm → thêm món khác khi hình món trước còn đang bay → mở giỏ → đổi số lượng → tin nhắn gửi shop đúng.
Hỏng chỗ này thì web coi như vô dụng, nên bài này so từng chữ với products.json và chạy cả điện thoại lẫn máy tính, có và không có chuyển động.

    py tests/test_mua_hang.py http://localhost:3602"""
import json, re, sys, time
from playwright.sync_api import sync_playwright

B = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3602").rstrip("/")
loi = []


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: loi.append(m)


def tien(n): return f"{n:,}".replace(",", ".") + "đ"
def so(s): return int(re.sub(r"\D", "", s) or 0)


with sync_playwright() as pw:
    b = pw.chromium.launch()
    for ten, k in [("Điện thoại 390", dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)), ("Điện thoại 320, giảm chuyển động", dict(viewport={"width": 320, "height": 640}, is_mobile=True, has_touch=True, reduced_motion="reduce")),
                   ("Máy tính 1366", dict(viewport={"width": 1366, "height": 860}))]:
        print(f"== {ten}"); js = []
        c = b.new_context(locale="vi-VN", permissions=["clipboard-read", "clipboard-write"], **k); c.route(re.compile(r"zalo\.me|m\.me|facebook"), lambda r: r.fulfill(body="ok"))
        pg = c.new_page(); pg.on("pageerror", lambda e: js.append(str(e)))
        pg.goto(B + "/"); pg.wait_for_selector("#grid .card"); ps = {p["id"]: p for p in pg.evaluate("fetch('/products.json').then(r=>r.json())")["products"]}
        t0 = time.time(); bam = 0
        if k.get("is_mobile"): pg.click("#flt"); bam += 1
        pg.click("[data-c='Giày bóng đá']"); pg.select_option("#fsz", "42"); bam += 3; pg.wait_for_timeout(120)
        the = pg.locator("#grid .card"); n = the.count()
        mong = [p["id"] for p in ps.values() if p["category"] == "Giày bóng đá" and any(v["option1"] == "42" and v["inventory_quantity"] > 0 for v in p["variants"])]
        ok(n == min(20, len(mong)) and n >= 2, f"giày đá bóng còn size 42: hiện {n}, dữ liệu có {len(mong)}")
        chon = []
        for i in (0, 1):                                      # bấm món thứ hai ngay khi hình món đầu còn đang bay
            x = the.nth(i); chon.append(x.get_attribute("data-pid"))
            x.locator("[data-quick]").scroll_into_view_if_needed(); x.locator("[data-quick]").click(); bam += 1
        ok(pg.inner_text("#cn") == "2", "bấm hai món liền nhau khi hình còn bay: giỏ nhận đủ 2")
        pg.click("#bc" if k.get("is_mobile") else "#cb"); bam += 1; pg.wait_for_selector("#dr.on"); pg.wait_for_timeout(350)
        ok(bam <= 8 and time.time() - t0 < 20, f"từ trang chủ tới tin nhắn: {bam} lần bấm, máy chạy hết {time.time() - t0:.1f} giây")
        gio = pg.evaluate("JSON.parse(localStorage.cart5)"); ok([g["qty"] for g in gio] == [1, 1], f"giỏ có 2 món khác nhau ({[g['lb'] for g in gio]})")
        tim = lambda g: next(((p, v) for p in ps.values() for v in p["variants"] if v["id"] == g["id"]), None)
        ds = [tim(g) for g in gio]; ok(all(ds) and all(v["option1"] == "42" and v["inventory_quantity"] > 0 and p["id"] == ch for (p, v), ch in zip(ds, chon)), "đúng món đã bấm, đúng size 42, còn hàng")
        pg.locator(".ci").first.get_by_role("button", name=re.compile("Tăng|Thêm")).first.click(); pg.wait_for_timeout(120)
        tong = ds[0][1]["price"] * 2 + ds[1][1]["price"]; ok(so(pg.inner_text("#dt")) == tong, f"tăng món đầu lên 2: tạm tính {tien(tong)}")
        txt = pg.input_value("#ordtxt"); dong = [d for d in txt.split("\n") if re.match(r"\d+\. ", d)]
        ok(len(dong) == 2 and all((p.get("display_title") or p["title"]) in d and "42" in d and tien(v["price"] * sl) in d for (p, v), d, sl in zip(ds, dong, (2, 1))), "tin nhắn: đủ tên, size, tiền từng món"); ok(tien(tong) in txt, "tin nhắn: đúng tổng tiền")
        ma = [m for p, v in ds for m in (p["id"], v["sku"]) if m in re.sub(r"https?://\S+", "", txt)]; ok(not ma, f"tin nhắn không ghi mã sản phẩm {ma}")
        cam = re.findall(r"giao hàng|\bship\b|phí giao|gửi hàng|ghé lấy|ghé shop nhận|giữ hàng cho", (txt + pg.inner_text("body")).lower()); ok(not cam, f"không có câu chủ shop cấm {cam}")
        with c.expect_page() as moi: pg.click("#zs")
        ok("zalo.me/0962374770" in moi.value.url, "mở đúng Zalo của shop"); pg.bring_to_front(); ok(pg.evaluate("navigator.clipboard.readText()").replace("\r", "") == txt, "đơn đã sao chép sẵn, dán là có")
        pg.reload(); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(300); ok(pg.inner_text("#cn") == "3", "tải lại trang: giỏ còn nguyên")
        ok(not js, f"không lỗi JavaScript {js[:2]}"); c.close()
    print("== Lọc từng size: mọi thẻ hiện ra đều chọn sẵn đúng size đó và còn hàng")
    pg = b.new_page(viewport={"width": 1366, "height": 860}); pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    sizes = pg.evaluate("[...document.querySelectorAll('#fsz option')].map(o=>o.value).filter(Boolean)"); dem, sai = 0, []
    for s in sizes:
        pg.select_option("#fsz", s); pg.wait_for_timeout(60)
        while pg.locator("#more button").is_visible(): pg.click("#more button"); pg.wait_for_timeout(40)
        for pid, sz, mau, tat in pg.evaluate("[...document.querySelectorAll('#grid .card')].map(c=>[c.dataset.pid,c.querySelector('.szb[aria-pressed=true]')?.dataset.sz??null,c.querySelector('.clb[aria-pressed=true]')?.dataset.col??null,c.querySelector('[data-quick]').disabled])"):
            dem += 1; v = [v for v in ps[pid]["variants"] if v["option1"] == sz and (mau is None or v["option2"] == mau) and v["inventory_quantity"] > 0]
            if sz != s or tat or not v: sai.append((s, pid, sz, mau))
    ok(dem > 100 and not sai, f"{len(sizes)} size, {dem} thẻ (sai: {len(sai)} {sai[:3]})")
    b.close()
print(f"KẾT QUẢ: {len(loi)} lỗi"); sys.exit(bool(loi))
