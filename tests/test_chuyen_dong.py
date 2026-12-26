"""Chuyển động và lọc màu của bản Next.js (giao diện "phòng thay đồ", 25/12/2026).
Kiểm tra bằng số đo chứ không chỉ "có hiệu ứng": giá treo áo lắc rồi DỪNG HẲN, kéo/phím/bấm đều dùng được, món bay vào giỏ,
ảnh phóng sang trang chi tiết, bảng chiến thuật chạy theo cuộn, lọc màu đúng từng món; tắt hết khi máy bật giảm chuyển động; không JavaScript vẫn đủ nội dung.

    py tests/test_chuyen_dong.py http://localhost:3602"""
import re, sys, time
from playwright.sync_api import sync_playwright

B = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3602").rstrip("/")
loi, js = [], []


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: loi.append(m)


GOC = "[...document.querySelectorAll('.gt-ao')].map(a=>+((/rotate\\((-?[\\d.]+)/.exec(a.style.transform)||[0,0])[1]))"
MAC = "document.querySelector('#gt-mac b').textContent"
HOAT = "document.getAnimations().filter(a=>a.playState==='running'&&(a.timeline===document.timeline)).length"


def trang(b, w=1366, h=860, mob=False, **k):
    c = b.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob, locale="vi-VN", **k)
    pg = c.new_page(); pg.on("pageerror", lambda e: js.append(str(e)))
    return pg


def cho_yen(pg, toi_da=5.0):
    t = time.time()
    while time.time() - t < toi_da:
        if not any(pg.evaluate(GOC)): return time.time() - t
        pg.wait_for_timeout(60)
    return None


def gia_treo(b):
    print("\n===== 1. Giá treo áo =====")
    pg = trang(b); pg.goto(B + "/"); pg.wait_for_selector(".gt-ao")
    lon = 0
    for _ in range(12): lon = max(lon, *map(abs, pg.evaluate(GOC))); pg.wait_for_timeout(70)
    ok(2 < lon <= 16, f"vào trang: áo đung đưa nhẹ (góc lớn nhất {lon}°)")
    t = cho_yen(pg); ok(t is not None, f"áo dừng hẳn, không lắc mãi (sau khoảng {t and round(t + .84, 1)} giây)")
    x = pg.evaluate("document.querySelector('.gt ul').getBoundingClientRect().x"); pg.wait_for_timeout(300)
    ok(x == pg.evaluate("document.querySelector('.gt ul').getBoundingClientRect().x"), "giá đứng yên khi không ai chạm")
    n = pg.locator(".gt-ao").count(); ok(n >= 5, f"có {n} áo trên giá")
    api = {p["id"]: p for p in pg.evaluate("fetch('/products.json').then(r=>r.json())")["products"]}
    sai = []
    for a in pg.locator(".gt-ao").all():
        p, nhan = api[a.get_attribute("data-ao")], a.get_attribute("aria-label")
        con = [v for v in p["variants"] if v["inventory_quantity"] > 0]
        mau = re.search(r", màu (.+?), (?:[\d.]+đ)", nhan)
        if mau: con = [v for v in con if v["option2"] == mau[1]]
        size = nhan.split("còn size ")[1].split(", ")
        gia = int(re.search(r"([\d.]+)đ", nhan)[1].replace(".", ""))
        if not nhan.startswith(p.get("display_title") or p["title"]) or set(size) != {v["option1"] for v in con if v["option1"]} or gia != min(v["price"] for v in con): sai.append(nhan)
    ok(not sai, f"tên, giá, size trên mác khớp dữ liệu và đều còn hàng (sai: {sai[:2]})")
    m0, u = pg.evaluate(MAC), pg.url
    pg.click(".gt-nut[data-gt='1']"); pg.wait_for_timeout(700); m1 = pg.evaluate(MAC); ok(m1 != m0, f"bấm mũi tên: đổi sang áo kế ({m0} → {m1})")
    bx = pg.locator(".gt-khung").bounding_box(); x, y = 683, bx["y"] + 180
    pg.mouse.move(x, y); pg.mouse.down(); g = 0
    for i in range(1, 13): pg.mouse.move(x + i * 34, y); pg.wait_for_timeout(16); g = max(g, *map(abs, pg.evaluate(GOC)))
    pg.mouse.up(); pg.wait_for_timeout(900)
    ok(g > 1.5, f"kéo giá: áo văng theo tay (góc {g}°)")
    ok(pg.evaluate(MAC) != m1 and pg.url == u, "kéo xong mác đổi theo áo giữa, không bị mở nhầm trang")
    ok(cho_yen(pg) is not None, "thả tay: áo lắc rồi dừng")
    giua = pg.evaluate("(()=>{const r=document.querySelector('.gt-ao[data-giua=true]').parentElement.getBoundingClientRect();return r.x+r.width/2})()")
    ok(abs(giua - 683) < 3, f"áo được chọn nằm đúng giữa ({giua:.0f} px)")
    ben = pg.locator(".gt-ao[data-giua=false]").nth(3); ten = ben.get_attribute("aria-label"); ben.click(); pg.wait_for_timeout(700)
    ok(pg.url == u and pg.evaluate(MAC) in ten, "bấm áo bên cạnh: đưa ra giữa trước, chưa mở trang")
    pg.locator(".gt-ao").first.focus(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(700)
    ok(pg.evaluate("document.activeElement.dataset.giua") == "true", "bàn phím: mũi tên đi từng áo, áo được chọn ra giữa")
    ma = pg.evaluate("document.activeElement.dataset.ao"); pg.keyboard.press("Enter"); pg.wait_for_selector(".det h1"); ok(ma in pg.url, "Enter mở đúng trang sản phẩm")
    # mở từng áo trên giá: trang chi tiết phải đúng màu, đúng giá ghi trên mác (mẫu nhiều màu, mỗi màu một giá)
    pg.go_back(); pg.wait_for_selector(".gt-ao"); n, lech = pg.locator(".gt-ao").count(), []
    for k in range(n):
        a = pg.locator(".gt-ao").nth(k); a.focus(); pg.wait_for_timeout(60); nhan = a.get_attribute("aria-label")
        mau, gia = re.search(r", màu (.+?), (?:Từ )?[\d.]+đ", nhan), re.search(r"([\d.]+đ)", nhan)[1]
        pg.keyboard.press("Enter"); pg.wait_for_selector(".det h1")
        dung = pg.locator(".opt[data-col][aria-pressed=true]"); dang = dung.get_attribute("data-col") if dung.count() else None
        gm = pg.evaluate("document.querySelector('.bigp').innerText")
        if (mau and dang != mau[1]) or gia not in gm: lech.append((nhan, dang, gm))
        pg.go_back(); pg.wait_for_selector(".gt-ao")
    ok(not lech, f"mở {n} áo từ giá: đúng màu, đúng giá trên mác (lệch: {lech[:2]})")
    pg.context.close()
    # điện thoại: vuốt ngay trên mác áo cũng kéo được giá
    pg = b.new_context(viewport={"width": 390, "height": 844}).new_page(); pg.goto(B + "/"); pg.wait_for_selector(".gt-ao"); pg.wait_for_timeout(1500)
    m0, u, bx = pg.evaluate(MAC), pg.url, pg.locator("#gt-mac").bounding_box(); x, y = bx["x"] + bx["width"] / 2, bx["y"] + 60
    pg.mouse.move(x, y); pg.mouse.down(); [(pg.mouse.move(x - i * 14, y), pg.wait_for_timeout(16)) for i in range(1, 13)]; pg.mouse.up(); pg.wait_for_timeout(900)
    ok(pg.evaluate(MAC) != m0 and pg.url == u, "vuốt trên mác áo: giá trượt sang áo khác, không mở nhầm trang")
    pg.context.close()
    for w, h in ((1366, 650), (1366, 768), (844, 390), (390, 844), (360, 640), (320, 568), (280, 653)):
        pg = b.new_context(viewport={"width": w, "height": h}).new_page(); pg.goto(B + "/"); pg.wait_for_selector(".gt-ao"); pg.wait_for_timeout(300)
        g, d = pg.evaluate("[document.querySelector('.gt-sz').getBoundingClientRect().bottom, Math.min(innerHeight, ...[...document.querySelectorAll('.bbar')].filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect().top))]")
        ok(g <= d, f"màn hình {w}×{h}: thấy đủ mác áo (giá và size còn) ngay khi vào trang (mác tới {g:.0f}/{d:.0f} px)"); r = pg.evaluate("document.querySelector('#szl').getBoundingClientRect().right"); ok(r <= w and pg.evaluate("document.documentElement.scrollWidth") <= w, f"màn hình {w}×{h}: không tràn ngang, thấy đủ số Zalo ({r:.0f}/{w} px)"); pg.context.close()


def gio(b):
    print("\n===== 2. Món bay vào giỏ, ảnh phóng sang trang chi tiết =====")
    for ten, k in (("máy tính", {}), ("điện thoại", {"w": 390, "h": 844, "mob": True})):
        pg = trang(b, **k); pg.goto(B + "/"); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(300)
        nut = pg.locator("#grid .card:not(:has(.szb)) [data-quick]").first; nut.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
        t = time.time(); nut.click(); pg.wait_for_timeout(120)
        ok(pg.locator(".bay").count() == 1, f"{ten}: hình món hàng đang bay"); ok(pg.evaluate("getComputedStyle(document.querySelector('.bay')).pointerEvents") == "none", f"{ten}: lớp đang bay không chặn bấm")
        ok(pg.inner_text("#cn") == "1", f"{ten}: số trên giỏ đổi ngay, không đợi hiệu ứng")
        pg.wait_for_function("!document.querySelector('.bay')", timeout=2000); ok(time.time() - t < 1.5, f"{ten}: bay xong thì tự dọn ({time.time() - t:.1f} giây)")
        pg.click("#bc" if k else "#cb"); pg.wait_for_timeout(400); ok(pg.locator(".ci .cth img, .ci .cth svg").count() == 1, f"{ten}: giỏ có hình của món")
        pg.click("#dx"); pg.wait_for_timeout(300)
        if not k and pg.evaluate("!!document.startViewTransition"):
            pg.evaluate("()=>{window.__v=[];const o=document.startViewTransition;document.startViewTransition=function(...a){const t=o.apply(document,a);t.ready.then(()=>window.__v.push(...document.getAnimations().map(x=>x.effect?.pseudoElement||'').filter(x=>x.includes('group(sp-'))));return t}}")
            a = pg.locator("#grid .card .thumb").nth(1); a.hover(); pg.wait_for_timeout(500); a.click(); pg.wait_for_selector(".det h1"); pg.wait_for_timeout(600)
            ok(len(pg.evaluate("window.__v")) == 1, "ảnh trên thẻ phóng thành ảnh lớn ở trang chi tiết")
        pg.context.close()


def cuon(b):
    print("\n===== 3. Theo cuộn trang =====")
    pg = trang(b); pg.goto(B + "/"); pg.wait_for_selector(".bang")
    if pg.evaluate("CSS.supports('animation-timeline: view()')"):
        q = "parseFloat(getComputedStyle(document.querySelector('.bong')).offsetDistance)"
        a = pg.evaluate(q); pg.evaluate("document.querySelector('.bang').scrollIntoView({block:'center',behavior:'instant'})"); pg.wait_for_timeout(300); z = pg.evaluate(q)
        ok(a < 5 and z > 95, f"bóng chuyền từ bước 1 tới bước 3 khi cuộn tới ({a:.0f}% → {z:.0f}%)")
    pg.evaluate("scrollTo({top:0,behavior:'instant'})"); cho_yen(pg); pg.wait_for_timeout(500)
    ok(pg.evaluate(HOAT) == 0, "không còn hiệu ứng nào chạy khi khách không làm gì")
    pg.context.close()
    pg = trang(b, 390, 844); pg.goto(B + "/"); pg.wait_for_selector(".bang")
    vt = "(()=>{const t=e=>e.getBoundingClientRect(),n=[...document.querySelectorAll('.step i')].map(t),b=t(document.querySelector('.bong-doc svg'));return [b.top-n[0].bottom,n[2].top-b.bottom].map(Math.round)})()"
    if pg.evaluate("CSS.supports('animation-timeline: view()')"):
        dat = lambda y: (pg.evaluate(f"scrollTo({{top:document.querySelector('.bang').getBoundingClientRect().top+scrollY-{y},behavior:'instant'}})"), pg.wait_for_timeout(200), pg.evaluate(vt))[2]
        a, z = dat(800), dat(120); ok(abs(a[0]) < 8 and abs(z[1]) < 8, f"điện thoại: bóng lăn từ dưới bước 1 tới sát bước 3 theo tay cuộn (hở {a[0]} px, {z[1]} px)")
    pg.context.close()


def loc_mau(b):
    print("\n===== 4. Lọc theo màu =====")
    pg = trang(b); pg.goto(B + "/"); pg.wait_for_selector(".mau")
    # mẫu mà tên không ghi màu: phải được báo số và xem được, không biến mất lặng lẽ
    pg.click(".mau[data-mau='do']"); pg.wait_for_timeout(200); n = int(re.match(r"\d+", pg.inner_text("#chuaghi"))[0]); pg.click("#chuaghi button"); pg.wait_for_timeout(250)
    ok(n > 0 and int(re.search(r"(\d+) sản phẩm", pg.inner_text("#cnt"))[1]) == n and pg.locator("#chuaghi").count() == 0, f"lọc màu báo {n} mẫu chưa ghi màu, bấm vào thì thấy đúng {n} mẫu")
    pg.click("#fclear"); pg.wait_for_timeout(200)
    ds = [(m.get_attribute("data-mau"), int(re.search(r"(\d+) sản phẩm", m.get_attribute("aria-label"))[1])) for m in pg.locator(".mau").all()]
    ok(len(ds) >= 5, f"có {len(ds)} màu"); sai = []
    for id_, n in ds:
        pg.click(f".mau[data-mau='{id_}']"); pg.wait_for_timeout(120)
        if int(re.search(r"(\d+)(?=\s*sản phẩm)", pg.inner_text("#cnt"))[1]) != n: sai.append((id_, n, pg.inner_text("#cnt")))
        if pg.locator("#grid .stk.out").count(): sai.append((id_, "có thẻ hết hàng"))
    ok(not sai, f"số ghi ở mỗi màu đúng bằng số món hiện ra, mọi thẻ đều còn hàng (sai: {sai[:3]})")
    pg.click(".mau[data-mau='do']"); pg.select_option("#fsz", "L"); pg.wait_for_timeout(200)
    the = pg.locator("#grid .card").count(); ok(the > 0 and pg.locator("#grid .szb[data-sz='L'][aria-pressed=true]").count() == the, f"lọc đỏ + size L: {the} thẻ đều chọn sẵn size L")
    pg.locator("#grid [data-quick]").first.click(); pg.wait_for_timeout(150); ok(pg.inner_text("#cn") == "1", "thêm được ngay, không phải chọn lại size")
    ok(pg.locator("#dang [data-bo]").count() == 2, "hiện 2 mục đang lọc"); pg.click("#dang [data-bo='mau']"); pg.wait_for_timeout(200)
    ok(pg.locator("#dang [data-bo]").count() == 1 and pg.locator(".mau[aria-pressed=true]").count() == 0, "bỏ từng mục lọc được")
    pg.click("#fclear"); pg.wait_for_timeout(200); ok(pg.locator("#dang").count() == 0 and pg.locator("#grid .szb[aria-pressed=true]").count() == 0, "Xóa lọc: thẻ trở về như ban đầu")
    # đổi danh mục không để lại danh sách trống vì màu cũ
    pg.click(".mau[data-mau='do']"); trong = []
    for c in pg.locator(".chip[data-c]").all():
        c.click(); pg.wait_for_timeout(100)
        if not pg.locator("#grid .card").count(): trong.append(c.inner_text())
    ok(not trong, f"đang lọc màu mà đổi danh mục: không rơi vào danh sách trống (trống: {trong})")
    pg.context.close()


def giam(b):
    print("\n===== 5. Giảm chuyển động, không JavaScript =====")
    pg = trang(b, reduced_motion="reduce"); pg.goto(B + "/"); pg.wait_for_selector(".gt-ao"); lon = 0
    for _ in range(10): lon = max(lon, *map(abs, pg.evaluate(GOC))); pg.wait_for_timeout(70)
    ok(lon == 0, "giảm chuyển động: áo đứng yên"); m = pg.evaluate(MAC); pg.click(".gt-nut[data-gt='1']"); pg.wait_for_timeout(60)
    ok(pg.evaluate(MAC) != m, "giảm chuyển động: mũi tên vẫn đổi áo, đổi tức thì")
    pg.locator("#grid .card:not(:has(.szb)) [data-quick]").first.click(); pg.wait_for_timeout(60); ok(pg.locator(".bay").count() == 0 and pg.inner_text("#cn") == "1", "giảm chuyển động: thêm vào giỏ không bay")
    ok(pg.evaluate("document.getAnimations().length") == 0, "giảm chuyển động: không có hiệu ứng nào"); pg.context.close()
    pg = trang(b, java_script_enabled=False); pg.goto(B + "/")
    ok(pg.locator(".gt-ao").first.is_visible() and pg.locator("#gt-mac").is_visible() and pg.locator("#grid .card").count() == 20 and pg.locator("#grid .card").first.is_visible(), "tắt JavaScript: giá áo, mác, 20 sản phẩm vẫn hiện đủ")
    pg.context.close()


with sync_playwright() as p:
    b = p.chromium.launch()
    for f in (gia_treo, gio, cuon, loc_mau, giam): f(b)
    b.close()
print("\nLỖI JS:", js[:5]); loi += js
print(f"KẾT QUẢ: {len(loi)} lỗi"); print(loi)
sys.exit(1 if loi else 0)
