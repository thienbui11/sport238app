"""Đường mua hàng chính, đi như khách thật: tìm giày size 42 → thêm → thêm món khác khi hình món trước còn đang bay → mở giỏ → đổi số lượng → tin nhắn gửi shop đúng.
Hỏng chỗ này thì web coi như vô dụng, nên bài này so từng chữ với products.json và chạy cả điện thoại lẫn máy tính, có và không có chuyển động.

    py tests/test_mua_hang.py http://localhost:3602"""
import io, json, re, sys, time
from PIL import Image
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
        ok(len(dong) == 2 and all((p.get("display_title") or p["title"]) in d and "42" in d and tien(v["price"] * sl) in d for (p, v), d, sl in zip(ds, dong, (2, 1))), "tin nhắn: đủ tên, size, tiền từng món"); ok("Tổng" not in txt and "http" not in txt, "tin nhắn không có dòng Tổng, không link (chủ shop yêu cầu 25/12)")
        ma = [m for p, v in ds for m in (p["id"], v["sku"]) if m in re.sub(r"https?://\S+", "", txt)]; ok(not ma, f"tin nhắn không ghi mã sản phẩm {ma}")
        cam = re.findall(r"giao hàng|\bship\b|phí giao|gửi hàng|ghé lấy|ghé shop nhận|giữ hàng cho", (txt + pg.inner_text("body")).lower()); ok(not cam, f"không có câu chủ shop cấm {cam}")
        with c.expect_page() as moi: pg.click("#zs")
        ok("zalo.me/0962374770" in moi.value.url, "mở đúng Zalo của shop"); pg.bring_to_front(); ok(pg.evaluate("navigator.clipboard.readText()").replace("\r", "") == txt, "đơn đã sao chép sẵn, dán là có")
        pg.reload(); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(300); ok(pg.inner_text("#cn") == "3", "tải lại trang: giỏ còn nguyên")
        ok(not js, f"không lỗi JavaScript {js[:2]}"); c.close()
    cung = lambda a, z: {"XXXL": "3XL"}.get(a, a) == {"XXXL": "3XL"}.get(z, z)       # Sapo ghi 3XL hai kiểu
    print("== Lọc từng size: mọi thẻ hiện ra đều chọn sẵn đúng size đó và còn hàng")
    pg = b.new_page(viewport={"width": 1366, "height": 860}); pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    sizes = pg.evaluate("[...document.querySelectorAll('#fsz option')].map(o=>o.value).filter(Boolean)"); dem, sai = 0, []
    for s in sizes:
        pg.select_option("#fsz", s); pg.wait_for_timeout(60)
        while pg.locator("#more button").is_visible(): pg.click("#more button"); pg.wait_for_timeout(40)
        for pid, sz, mau, tat in pg.evaluate("[...document.querySelectorAll('#grid .card')].map(c=>[c.dataset.pid,c.querySelector('.szb[aria-pressed=true]')?.dataset.sz??null,c.querySelector('.clb[aria-pressed=true]')?.dataset.col??null,c.querySelector('[data-quick]').disabled])"):
            dem += 1; v = [v for v in ps[pid]["variants"] if v["option1"] == sz and (mau is None or v["option2"] == mau) and v["inventory_quantity"] > 0]
            if not cung(sz, s) or tat or not v: sai.append((s, pid, sz, mau))
    ok(dem > 100 and not sai, f"{len(sizes)} size, {dem} thẻ (sai: {len(sai)} {sai[:3]})")
    print("== Đổi ý giữa chừng: bộ lọc sau cùng thắng lựa chọn cũ, khách bấm sau cùng thắng bộ lọc")
    pg = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True).new_page(); pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    chon = lambda pid: pg.evaluate("id=>{const c=document.querySelector(`#grid .card[data-pid='${id}']`);return [c.querySelector('.szb[aria-pressed=true]')?.dataset.sz??null,c.querySelector('.clb[aria-pressed=true]')?.dataset.col??null]}", pid)
    loc = lambda s: (pg.select_option("#fsz", s), pg.wait_for_timeout(120))
    hai = next(p["id"] for p in ps.values() if p["category"] == "Giày bóng đá" and all(any(v["option1"] == z and v["inventory_quantity"] > 0 for v in p["variants"]) for z in ("42", "43")))
    pg.click("[data-c='Giày bóng đá']"); loc("42"); pg.locator(f"[data-pid='{hai}'] a.nm").click(); pg.wait_for_selector(".det h1")
    ok(pg.locator(".opt[data-sz='42'][aria-pressed=true]").count() == 1, "lọc 42 rồi mở món: trang chi tiết chọn sẵn 42")
    pg.go_back(); pg.wait_for_selector("#grid .card"); loc("43"); ok(chon(hai)[0] == "43", f"quay lại, đổi sang lọc 43: thẻ theo 43 (đang là {chon(hai)[0]})")
    pg.locator(f"[data-pid='{hai}'] [data-quick]").click(); pg.wait_for_timeout(150); lb = pg.evaluate("JSON.parse(localStorage.cart5)[0].lb"); ok("43" in lb, f"thêm vào giỏ đúng size 43 ({lb})")
    loc(""); ok(chon(hai)[0] is None, f"bỏ lọc: size do web chọn sẵn không còn dính lại (đang là {chon(hai)[0]})")
    pg.evaluate("document.querySelectorAll('#grid .card').forEach(c=>c.querySelector('.szb:not([disabled])')?.click())"); pg.wait_for_timeout(150); loc("42")
    lech = [x.get_attribute("data-pid") for x in pg.locator("#grid .card").all() if x.locator(".szb[data-sz='42'][aria-pressed=true]").count() == 0]; ok(not lech, f"đã bấm size khác từ trước rồi mới lọc 42: mọi thẻ theo 42 (lệch {lech})")
    pg.locator(f"[data-pid='{hai}'] .szb[data-sz='43']").click(); pg.wait_for_timeout(80); ok(chon(hai)[0] == "43", "đang lọc 42 mà khách tự bấm 43 trên thẻ: theo khách")
    loc(""); pg.click("[data-c='Tất cả']"); pg.click(".mau[data-mau='do']"); pg.wait_for_timeout(120)
    x = pg.locator("#grid .card:has(.clb:not(.x)[aria-pressed=false])").first; pid = x.get_attribute("data-pid"); m = x.locator(".clb:not(.x)[aria-pressed=false]").first.get_attribute("data-col")
    pg.locator(f"[data-pid='{pid}'] .clb[data-col='{m}']").click(); pg.wait_for_timeout(80); ok(chon(pid)[1] == m, f"đang lọc đỏ mà khách bấm màu {m} trên thẻ: thẻ đổi sang màu đó")
    pg.goto(B + "/"); pg.fill("#q", "giày 42"); pg.wait_for_timeout(150); n = pg.evaluate("+/(\\d+) sản phẩm/.exec(document.querySelector('#cnt').textContent)[1]")
    mong = [p["id"] for p in ps.values() if "giày" in (p.get("display_title") or p["title"]).lower() and any(v["option1"] == "42" and v["inventory_quantity"] > 0 for v in p["variants"])]
    ok(n >= len(mong) > 5 and pg.locator("#grid .szb[data-sz='42'][aria-pressed=true]").count() >= min(20, len(mong)), f"gõ tìm “giày 42”: ra {n} mẫu còn size 42, chọn sẵn 42 (dữ liệu có {len(mong)})")
    print("== Tìm bằng chữ và lọc giá: thứ hiện ra đúng thứ khách nói")
    TEN = lambda p: p.get("display_title") or p["title"]; con = lambda p: [v for v in p["variants"] if v["inventory_quantity"] > 0]
    pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    THE = "[...document.querySelectorAll('#grid .card')].map(c=>[c.dataset.pid,c.querySelector('.nm').textContent.trim(),c.querySelector('.clb[aria-pressed=true]')?.dataset.col??'',+c.querySelector('.price').innerText.replace(/\\D/g,'')])"
    def the():
        pg.wait_for_timeout(120)
        while pg.locator("#more button").is_visible(): pg.click("#more button"); pg.wait_for_timeout(40)
        return pg.evaluate(THE)
    def mau_the(t):                                        # màu đang hiện trên thẻ; món một màu thì không có nút màu: đọc ở dữ liệu, tên không ghi màu thì lấy tên món
        c = t[2] or next(iter({v["option2"] for v in ps[t[0]]["variants"]} - {"", "Mặc định"}), ""); return (c or t[1]).lower()
    DO = r"(?<!\w)(đỏ|đô|red)(?!\w)"
    for cau, mau in (("áo đỏ", DO), ("ao do", DO), ("áo màu trắng", r"(?<!\w)(trắng|white)(?!\w)"), ("quần áo đen", r"(?<!\w)(?<!xanh )(đen|black)(?!\w)"), ("áo xanh", r"(?<!\w)(xanh|navy|bích|ngọc|cổ vịt|rêu|thiên thanh|lông công|blue)(?!\w)")):
        pg.fill("#q", cau); x = the(); lech = [t for t in x if not re.search(mau, mau_the(t))]
        # cần có: món còn hàng, tên có "áo", có phiên bản còn hàng ghi màu đó
        can = {p["id"] for p in ps.values() if re.search(r"(?<!\w)áo(?!\w)", TEN(p).lower()) and any(re.search(mau, (v["option2"] if v["option2"] not in ("", "Mặc định") else TEN(p)).lower()) for v in con(p))}
        ok(x and not lech and can <= {t[0] for t in x}, f"gõ “{cau}”: {len(x)} món, thẻ nào cũng đang hiện đúng màu (lệch {[t[1:3] for t in lech][:3]}, thiếu {len(can - {t[0] for t in x})})")
    pg.fill("#q", "đồ bóng đá"); n = len(the()); ok(n > 20, f"gõ “đồ bóng đá”: chữ “đồ” không bị hiểu là màu đỏ ({n} món)")
    pg.fill("#q", "áo đỏ"); pg.wait_for_timeout(120); cu = pg.inner_text("#chuaghi") if pg.locator("#chuaghi").count() else ""; ok("chưa ghi màu" in cu, f"gõ màu: cũng báo số mẫu chưa ghi màu ({cu[:40]})")
    pg.fill("#q", "")
    for ma, lo, hi in (("duoi-100", 0, 99999), ("100-150", 100000, 149999), ("150-200", 150000, 199999), ("200-400", 200000, 399999), ("tren-400", 400000, 10**12)):
        pg.select_option("#fgia", ma); x = the(); lech = [t[1::2] for t in x if not lo <= t[3] <= hi]
        can = {p["id"] for p in ps.values() if any(lo <= v["price"] <= hi for v in con(p))}; het = {p["id"] for p in ps.values() if not con(p)}
        ok(x and not lech and {t[0] for t in x} - het == can, f"lọc giá {ma}: {len(x)} món, giá trên thẻ đều nằm trong khoảng, đều còn hàng ở giá đó (lệch {lech[:3]})")
    pg.select_option("#fgia", ""); op = pg.evaluate("[...document.querySelectorAll('#fsz option')].map(o=>o.value).filter(Boolean)"); ok("XXXL" not in op or "3XL" not in op, "size 3XL và XXXL là một, không tách thành hai ô lọc")
    pg.select_option("#fsz", "3XL"); x = the(); can = {p["id"] for p in ps.values() if any(v["option1"] in ("3XL", "XXXL") for v in con(p))}; ok(can and {t[0] for t in x} == can, f"lọc 3XL: ra cả món ghi XXXL ({len(x)}/{len(can)})")
    ok(pg.locator("#grid .card").count() == pg.locator("#grid .szb[aria-pressed=true]").count() and set(pg.eval_on_selector_all("#grid .szb[aria-pressed=true]", "e=>e.map(x=>x.dataset.sz)")) <= {"3XL", "XXXL"}, "thẻ nào cũng chọn sẵn đúng size đó")
    pg.goto(B + "/dat-doi/"); pg.wait_for_selector(".team"); nh = pg.evaluate("[...document.querySelectorAll('.team input')].map(x=>x.getAttribute('aria-label')||x.closest('label')?.innerText||'').join('|')"); ok(not ("3XL" in nh and "XXXL" in nh), "trang đặt đội: 3XL và XXXL chung một ô")
    print("== Khi có trục trặc: mạng lỗi, bộ nhớ trình duyệt hỏng")
    v = next(v for p in ps.values() for v in p["variants"] if v["inventory_quantity"] > 0); cx = b.new_context(viewport={"width": 390, "height": 844}); pg = cx.new_page(); loi_js = []; pg.on("pageerror", lambda e: loi_js.append(str(e)))
    pg.goto(B + "/"); pg.evaluate("i=>localStorage.setItem('cart5',JSON.stringify([{id:i,lb:'Size 42',qty:2}]))", v["id"])
    pg.route("**/products.json", lambda r: r.abort()); pg.reload(); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(300); pg.locator(".bbar button").click(); pg.wait_for_timeout(400)
    ok(pg.locator("#ghong").is_visible() and "đang trống" not in pg.inner_text("#dr"), "mất mạng khi tải giỏ: báo chưa tải được, không nói giỏ trống")
    pg.unroute("**/products.json"); pg.click("#gtai"); pg.wait_for_selector("#dr .ci"); ok(pg.locator("#ghong").count() == 0 and pg.locator("#dr .ci").count() == 1, "bấm Thử lại: giỏ hiện đủ món đã lưu")
    pg.evaluate("localStorage.setItem('cart5',JSON.stringify([null,5,{id:7,qty:1},{id:'x'},{lb:'a',qty:'hai'}]))"); pg.reload(); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(400)
    ok(not loi_js and pg.locator("#grid .card").count() == 20, f"giỏ lưu trong máy bị hỏng: trang vẫn chạy ({loi_js[:1]})")
    print("== Hình thay ảnh: đúng loại hàng, nói rõ là hình vẽ")
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_selector("#grid .card")
    while pg.locator("#more button").is_visible(): pg.click("#more button"); pg.wait_for_timeout(60)
    hinh = {x[0]: x[1:] for x in pg.evaluate("[...document.querySelectorAll('#grid .card')].map(c=>[c.querySelector('.nm').textContent.trim(),c.querySelector('.thumb use')?.getAttribute('href')??'ảnh',!!c.querySelector('.badge.hinh')])")}
    quan = {n: h for n, h in hinh.items() if n.lower().startswith("quần") and "quần áo" not in n.lower()}
    ok(quan and all(h[0] in ("#art-shorts", "#art-pants", "#art-brief", "ảnh") for h in quan.values()), f"món là quần thì vẽ quần ({ {n: h[0] for n, h in quan.items()} })")
    ok(all(h[1] == (h[0] != "ảnh") for h in hinh.values()), f"{sum(h[1] for h in hinh.values())} thẻ dùng hình vẽ đều ghi rõ, thẻ có ảnh thật thì không")
    # hình vẽ phải nhìn rõ trên nền thẻ (đo từ ảnh chụp thật): màu nhiều nhất của hình so với nền
    def lum(c): v = [x / 255 / 12.92 if x / 255 <= .03928 else ((x / 255 + .055) / 1.055) ** 2.4 for x in c]; return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
    for che in ("light", "dark"):
        pg = b.new_context(viewport={"width": 1180, "height": 900}, color_scheme=che).new_page(); pg.goto(B + "/"); pg.wait_for_selector("#grid .card"); kem = []
        for cau in ("giày", "quần thể thao", "quần áo riki", "trẻ em"):
            pg.fill("#q", cau); pg.wait_for_timeout(500)
            for c in pg.locator("#grid .card:has(.badge.hinh)").all()[:12]:
                if "Chưa rõ" not in c.locator(".badge.hinh").inner_text(): continue
                im = Image.open(io.BytesIO(c.locator(".thumb").screenshot())).convert("RGB"); w, h = im.size; nen = im.getpixel((14, h // 2)); im = im.crop((int(w * .2), int(h * .25), int(w * .8), int(h * .75)))
                mau = next(m for _, m in sorted(im.getcolors(10**7), reverse=True) if sum(abs(a - z) for a, z in zip(m, nen)) > 9); a, z = sorted((lum(mau), lum(nen))); kem.append(((z + .05) / (a + .05), c.locator(".nm").inner_text()))
        ok(len(kem) > 10 and min(kem)[0] >= 3, f"{len(kem)} hình chưa rõ màu ({'sáng' if che == 'light' else 'tối'}): tương phản với nền thấp nhất {min(kem)[0]:.2f} ({min(kem)[1]})"); pg.context.close()
    pg = b.new_page(viewport={"width": 1180, "height": 900}); pg.goto(B + "/san-pham/PVN3386/"); pg.wait_for_selector(".mini")
    ok(pg.evaluate("[...document.querySelectorAll('.mini')].every(m=>m.querySelector('.mp .dong')&&!!m.querySelector('.badge.hinh')===!m.querySelector('img'))"), f"dải sản phẩm cùng loại ({pg.locator('.mini').count()} món): cũng ghi “Hình vẽ”, chữ đ sau giá không thành Đ")
    b.close()
print(f"KẾT QUẢ: {len(loi)} lỗi"); sys.exit(bool(loi))
