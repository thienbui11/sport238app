"""C3 trợ lý chọn đồ (/chon-do/) – chỉ bản Next.js (chủ shop duyệt). Kết quả đối chiếu độc lập với products.json.
Chạy:  py tests/test_chon_do.py http://localhost:3602      (in "KẾT QUẢ: N lỗi")"""
import json, pathlib, re, sys, urllib.request
from playwright.sync_api import sync_playwright

B = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3602").rstrip("/")
AXE = pathlib.Path(__file__).resolve().parent / "node_modules" / "axe-core" / "axe.min.js"
prods = json.load(urllib.request.urlopen(urllib.request.Request(B + "/products.json", headers={"User-Agent": "Mozilla/5.0"})))["products"]
fails, errs = [], []
PLAIN, CLB, KIDS = "Quần áo không logo", "Quần áo CLB/Đội tuyển", "Quần áo trẻ em"


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: fails.append(m)


def stock(p): return sum(max(0, v["inventory_quantity"]) for v in p["variants"])
def has(p, size=None, lo=0, hi=10**12):
    return any(max(0, v["inventory_quantity"]) > 0 and lo <= v["price"] <= hi and (size is None or v["option1"] == size) for v in p["variants"])


def show_all(pg):
    while pg.locator("#more:not([hidden]) button").count():
        pg.click("#more button"); pg.wait_for_timeout(100)


def ids(pg): return sorted(pg.eval_on_selector_all("#grid .card", "e=>e.map(x=>x.dataset.pid)"))


def axe(pg, where):
    if not AXE.exists(): return
    pg.add_script_tag(path=str(AXE))
    v = pg.evaluate("async()=>(await axe.run(document,{resultTypes:['violations']})).violations.filter(x=>['critical','serious'].includes(x.impact)).map(x=>x.id+': '+x.nodes.slice(0,2).map(n=>n.target.join(' ')).join(', '))")
    ok(not v, f"{where}: axe 0 lỗi nặng ({v[:3]})")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 1366, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))

    print("\n===== Lối vào =====")
    pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    pg.click("#go-chon-do"); pg.wait_for_selector("[data-can]")
    ok("/chon-do" in pg.url, "trang chủ: khối 'Chưa biết chọn gì?' mở trợ lý chọn đồ")
    ok(pg.locator("nav.menu a[href='/chon-do/']").count() == 1, "menu đầu trang có 'Chọn đồ'")

    print("\n===== Áo không logo, người lớn, size L, giá nào cũng được =====")
    plain_n = sum(1 for p in prods if p["category"] == PLAIN and stock(p) > 0)
    ok(f"{plain_n} mẫu người lớn" in pg.inner_text("[data-can='ao-tron']"), f"lựa chọn ghi đúng số mẫu còn hàng ({plain_n})")
    ok("Câu 1" in pg.inner_text("#cd-buoc"), "có chỉ số câu hỏi")
    pg.click("[data-can='ao-tron']"); pg.wait_for_selector("[data-ai]")
    ok(pg.evaluate("document.activeElement.id") == "cd-q" and "cho ai" in pg.inner_text("#cd-q").lower(), "sang câu 2: con trỏ ở tiêu đề câu hỏi (trình đọc màn hình đọc câu mới)")
    ok("Câu 2/4" in pg.inner_text("#cd-buoc"), "áo không logo: 4 câu (cần gì, cho ai, size, giá)")
    pg.click("[data-ai='lon']"); pg.wait_for_selector("[data-size]")
    sizes = pg.eval_on_selector_all(".cd-sz", "e=>e.map(x=>x.dataset.size)")
    exp_sz = {v["option1"] for p in prods if p["category"] == PLAIN for v in p["variants"] if v["inventory_quantity"] > 0 and re.fullmatch(r"XS|S|M|L|XL|XXL|XXXL|[2-6]XL", v["option1"])}
    ok(set(sizes) == exp_sz and sizes.index("S") < sizes.index("M") < sizes.index("L"), f"chỉ hiện size còn hàng, xếp S → M → L ({sizes})")
    pg.click(".cd-sz[data-size='L']"); pg.wait_for_selector("[data-gia]")
    pg.click("[data-gia='']"); pg.wait_for_selector("#grid .card")
    ok(pg.evaluate("document.activeElement.id") == "cd-q", "tới kết quả: con trỏ ở tiêu đề kết quả")
    if pg.locator("#more:not([hidden]) button").count():
        pg.click("#more button"); pg.wait_for_timeout(150)
        ok(pg.evaluate("document.activeElement.matches('#grid .card:nth-child(21) a.nm')"), "bấm 'Xem thêm': con trỏ tới mẫu đầu tiên vừa hiện")
    show_all(pg)
    exp = sorted(p["id"] for p in prods if p["category"] == PLAIN and has(p, "L"))
    ok(ids(pg) == exp, f"kết quả đúng: mọi áo không logo còn size L ({len(ids(pg))}/{len(exp)})")
    ok(all("Size L" in t for t in pg.eval_on_selector_all("#grid .card .stk", "e=>e.map(x=>x.innerText)")), "mỗi thẻ đã chọn sẵn size L")
    ok("can=ao-tron" in pg.url and "size=L" in pg.url, "câu trả lời ghi trên địa chỉ trang (gửi link được)")
    first = pg.locator("#grid .card").first
    pg.evaluate("localStorage.removeItem('cart5')")
    first.locator("[data-quick]").click(); pg.wait_for_timeout(300)
    cart = pg.evaluate("JSON.parse(localStorage.getItem('cart5')||'[]')")
    ok(len(cart) == 1 and "Size L" in cart[0]["lb"], f"bấm 'Thêm vào giỏ' ngay: thêm đúng size L, không phải chọn lại ({cart})")
    # quay lại từ trang sản phẩm / tải lại: vẫn thấy kết quả
    pg.reload(); pg.wait_for_selector("#grid .card")
    ok("hợp với bạn" in pg.inner_text("#cd-q"), "tải lại trang: vẫn ở kết quả")
    # câu hỏi gửi shop: có lựa chọn, có link, không có mã SP
    pg.evaluate("navigator.clipboard.writeText('')")
    with ctx.expect_page() as pop: pg.click("#askz")
    pop.value.close()
    q = pg.evaluate("navigator.clipboard.readText()")
    ok("áo không logo" in q and "người lớn" in q and "size L" in q and "/chon-do/?" in q, f"câu hỏi gửi shop ghi đủ lựa chọn + link ({q[:90]}…)")
    ok(not any(p["id"] in q for p in prods), "câu hỏi gửi shop không có mã sản phẩm")
    ok(not re.search(r"ship|giao hàng|gửi hàng|ghé", q, re.I), "không có chữ cấm (ship, giao hàng, ghé…)")
    # sửa một câu từ dòng tóm tắt
    pg.click("[data-sua='size']"); pg.wait_for_selector(".cd-sz")
    pg.click(".cd-sz[data-size='M']"); pg.wait_for_selector("#grid .card"); show_all(pg)
    ok(ids(pg) == sorted(p["id"] for p in prods if p["category"] == PLAIN and has(p, "M")), "bấm 'Size L' ở dòng tóm tắt → chọn M → kết quả đổi theo, giữ câu giá")
    axe(pg, "kết quả (máy tính)")

    print("\n===== Áo CLB theo chiều cao, cân nặng + tầm giá =====")
    pg.goto(B + "/chon-do/?can=ao-clb&ai=lon&doi="); pg.wait_for_selector(".cd-sz")
    ok("Câu 4/5" in pg.inner_text("#cd-buoc"), "mở link đã trả lời 3 câu: tới thẳng câu 4/5")
    pg.click("#cd-goi-y"); pg.wait_for_timeout(100)
    ok(pg.is_visible("#cd-err") and pg.get_attribute("#cd-cao", "aria-invalid") == "true", "bấm Gợi ý khi chưa nhập: báo lỗi rõ, ô nhập đánh dấu lỗi")
    pg.fill("#cd-cao", "170"); pg.fill("#cd-nang", "65"); pg.click("#cd-goi-y"); pg.wait_for_selector("[data-gia]")
    gia = pg.eval_on_selector_all("[data-gia]", "e=>e.map(x=>x.dataset.gia)")
    pick = gia[1] if len(gia) > 1 else ""
    pg.click(f"[data-gia='{pick}']"); pg.wait_for_selector(".cd-kq")
    show_all(pg)
    rng = {"duoi-100": (0, 99999), "100-150": (100000, 149999), "150-200": (150000, 199999), "200-400": (200000, 399999), "tren-400": (400000, 10**12), "": (0, 10**12)}[pick]
    bad = []
    for pid in ids(pg):
        p = next(x for x in prods if x["id"] == pid)
        t = pg.inner_text(f"#grid .card[data-pid='{pid}']")
        m = re.search(r"Size (\S+) · Còn", t)
        if not (p["category"] == CLB and m and has(p, m.group(1), *rng) and "theo bảng size của hãng" in t): bad.append(pid)
    ok(not bad, f"mỗi kết quả: đúng danh mục, size gợi ý còn hàng, đúng tầm giá, có ghi 'theo bảng size của hãng' ({len(ids(pg))} mẫu; sai: {bad[:3]})")
    if pg.locator("#cd-xem-no").count():
        n_no = int(re.search(r"(\d+) mẫu chưa gợi ý", pg.inner_text("#cd-nochart")).group(1))
        pg.click("#cd-xem-no"); pg.wait_for_timeout(200)
        ok(pg.locator("#cd-nochart .card").count() == n_no, f"mẫu chưa có bảng size: ghi riêng, bấm xem được ({n_no})")

    print("\n===== Không có mẫu đúng ý: gợi ý nới lựa chọn =====")
    pg.goto(B + "/chon-do/?can=ao-tron&ai=lon&size=XXXL&gia=duoi-100"); pg.wait_for_selector(".cd-kq")
    if pg.locator("#cd-empty").count():
        pg.click("[data-fix='gia']"); pg.wait_for_selector(".cd-kq"); show_all(pg)
        ok(ids(pg) == sorted(p["id"] for p in prods if p["category"] == PLAIN and has(p, "XXXL")), "bấm 'Xem mọi mức giá': ra áo còn XXXL ở mọi giá")
    else:
        ok(True, "(dữ liệu hiện có áo XXXL dưới 100.000đ – bỏ qua)")

    print("\n===== Giày đá bóng, trẻ em, vớ =====")
    pg.goto(B + "/chon-do/"); pg.wait_for_selector("[data-can]")
    pg.click("[data-can='giay-da']"); pg.wait_for_selector(".cd-sz")
    ok("giày size mấy" in pg.inner_text("#cd-q") and pg.locator("#cd-cao").count() == 0, "giày: hỏi size giày, không hỏi chiều cao cân nặng")
    sz = pg.eval_on_selector_all(".cd-sz", "e=>e.map(x=>x.dataset.size)")
    ok(sz == sorted(sz, key=int), f"size giày xếp tăng dần ({sz})")
    pg.click(f".cd-sz[data-size='{sz[-1]}']"); pg.click("[data-gia='']"); pg.wait_for_selector(".cd-kq"); show_all(pg)
    ok(ids(pg) == sorted(p["id"] for p in prods if p["category"] == "Giày bóng đá" and has(p, sz[-1])), f"giày còn size {sz[-1]}: đúng")
    pg.click("#cd-lai"); pg.wait_for_selector("[data-can]")
    pg.click("[data-can='ao-clb']"); pg.click("[data-ai='nho']"); pg.wait_for_selector("[data-doi]")
    pg.click("[data-doi='']"); pg.wait_for_selector(".cd-sz")
    ksz = pg.eval_on_selector_all(".cd-sz", "e=>e.map(x=>x.dataset.size)")
    ok(all(re.fullmatch(r"\d{1,2}", s) for s in ksz) and ksz, f"trẻ em: size số của áo trẻ em ({ksz})")
    pg.click("[data-size='']"); pg.click("[data-gia='']"); pg.wait_for_selector(".cd-kq"); show_all(pg)
    ok(ids(pg) == sorted(p["id"] for p in prods if p["category"] == KIDS and stock(p) > 0), "trẻ em, chưa rõ size: mọi áo trẻ em còn hàng")
    pg.click("#cd-back"); ok(pg.locator("[data-gia]").count() > 0, "nút 'Câu trước' quay lại câu giá")
    pg.goto(B + "/chon-do/"); pg.wait_for_selector("[data-can]"); pg.click("[data-can='vo']"); pg.wait_for_selector("[data-gia]")
    ok("Câu 2/2" in pg.inner_text("#cd-buoc"), "vớ: không hỏi size, chỉ hỏi giá")
    ctx.close()

    for scheme in ("light", "dark"):
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, color_scheme=scheme)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        for url in ("/chon-do/", "/chon-do/?can=ao-tron&ai=lon", "/chon-do/?can=ao-tron&ai=lon&size=L&gia="):
            pg.goto(B + url); pg.wait_for_selector(".cd-step,.cd-kq")
            ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), f"điện thoại ({scheme}) {url}: không tràn ngang")
            small = pg.evaluate("""()=>[...document.querySelectorAll('.cd button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height<44&&!e.classList.contains('lnk')}).map(e=>e.textContent.trim())""")
            ok(not small, f"điện thoại ({scheme}) {url}: nút cao ≥ 44 px ({small[:3]})")
            axe(pg, f"điện thoại ({scheme}) {url}")
        ctx.close()
    b.close()

print("\nLỖI JS:", errs[:3]); print("KẾT QUẢ:", len(fails) + len(errs), "lỗi"); print(fails)
