"""Kiểm thử M7 (tìm theo tên CLB quen gọi) và M8 (gửi link giỏ hàng, link đơn đặt đội) – chỉ bản Next.js.
Kết quả tìm được đối chiếu độc lập với products.json (khớp nguyên từ trong tên sản phẩm, giữ dấu).
Chạy:  py tests/test_tim_clb_link.py http://localhost:3602      (in "KẾT QUẢ: N lỗi")"""
import json, pathlib, re, sys, urllib.parse, urllib.request
from playwright.sync_api import sync_playwright

B = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3602").rstrip("/")
AXE = pathlib.Path(__file__).resolve().parent / "node_modules" / "axe-core" / "axe.min.js"
prods = json.load(urllib.request.urlopen(B + "/products.json"))["products"]
# Chủ shop yêu cầu 25/11/2026: áo CLB/Đội tuyển hết hàng tạm ẩn khỏi danh sách web (trang riêng vẫn có)
def listed(p): return not (p["category"] == "Quần áo CLB/Đội tuyển" and sum(max(0, v["inventory_quantity"]) for v in p["variants"]) <= 0)
prods = [p for p in prods if listed(p)]
fails, errs = [], []


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: fails.append(m)


def word(p, *ws):
    t = f"{p['title']} {p.get('display_title') or ''}".lower()
    return any(re.search(rf"(?<![^\W_]){re.escape(w)}(?![^\W_])", t) for w in ws)


def ids_with(*ws): return sorted(p["id"] for p in prods if word(p, *ws))


def shown(pg):
    while pg.is_visible("#moreb"): pg.click("#moreb"); pg.wait_for_timeout(80)
    return sorted(pg.eval_on_selector_all("#grid .card", "e=>e.map(x=>x.dataset.pid)"))


def search(pg, q):
    pg.fill("#q", q); pg.wait_for_timeout(200); return shown(pg)


def instock(p): return [v for v in p["variants"] if v["inventory_quantity"] > 0]


def axe(pg, where):
    if not AXE.exists(): return
    pg.add_script_tag(path=str(AXE))
    v = pg.evaluate("async()=>(await axe.run(document,{resultTypes:['violations']})).violations.filter(x=>['critical','serious'].includes(x.impact)).map(x=>x.id+': '+x.nodes.slice(0,2).map(n=>n.target.join(' ')).join(', '))")
    ok(not v, f"{where}: axe 0 lỗi nặng ({v[:3]})")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    print("\n===== M7: tìm theo tên CLB / đội tuyển =====")
    ctx = b.new_context(viewport={"width": 1366, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    mu = ids_with("mu")
    ok(len(mu) >= 2 and search(pg, "mu") == mu, f"'mu' → đúng {len(mu)} áo MU (không lẫn chữ khác)")
    ok(search(pg, "man u") == mu and search(pg, "Manchester United") == mu, "'man u', 'Manchester United' → áo MU")
    ok(search(pg, "barcelona") == ids_with("barca") != [], "'barcelona' → áo Barca (tên trong Sapo ghi 'Barca')")
    ok(search(pg, "milan") == ids_with("milan"), "'milan' → mọi áo Milan đang hiện (Inter và AC)")
    ok(search(pg, "ac milan") == ids_with("ac milan"), "'ac milan' → chỉ AC Milan")
    ok(search(pg, "áo real madrid") == ids_with("real"), "'áo real madrid' → áo Real")
    ok(search(pg, "đtvn") == ids_with("vn", "việt nam") != [], "'đtvn' → áo đội tuyển Việt Nam")
    ok(search(pg, "england") == ids_with("anh") != [], "'england' → áo tuyển Anh")
    r = search(pg, "xanh")
    ok(len(r) > len(ids_with("anh")) and set(ids_with("xanh")) <= set(r), "'xanh' vẫn tìm chữ thường (không bị hiểu là đội Anh)")
    r = search(pg, "psg áo")
    ok(r == ids_with("psg"), "'psg áo' → tên đội + chữ còn lại tìm như thường")
    pg.fill("#q", "barc"); pg.wait_for_timeout(200)
    ok(pg.is_visible("#sugg") and pg.locator("#sugg [data-sg='barcelona']").count() == 1, "gõ 'barc' → gợi ý 'Barcelona (Barca)'")
    axe(pg, "trang chủ có gợi ý")
    h = pg.evaluate("document.querySelector('#sugg [data-sg]').getBoundingClientRect().height")
    ok(h >= 44, f"nút gợi ý đủ lớn ({h:.0f} px)")
    pg.click("#sugg [data-sg='barcelona']"); pg.wait_for_timeout(200)
    ok(pg.input_value("#q") == "barcelona" and shown(pg) == ids_with("barca") and not pg.is_visible("#sugg"), "bấm gợi ý → tìm đúng đội, ẩn gợi ý")
    pg.fill("#q", "manch"); pg.wait_for_timeout(200)
    sg = pg.eval_on_selector_all("#sugg [data-sg]", "e=>e.map(x=>x.dataset.sg)")
    ok("mu" in sg and ("man city" in sg) == bool(ids_with("mc")), f"gõ 'manch' → gợi ý MU (và Man City nếu còn áo đang hiện) ({sg})")
    ok(pg.locator("#grid .card").count() > 0 or "Bấm một gợi ý" in pg.inner_text("#grid"), "gõ dở chưa ra sản phẩm: chỉ khách bấm gợi ý")
    pg.fill("#q", "")

    print("\n===== M8: gửi link giỏ hàng =====")
    a, c = [p for p in prods if instock(p)][:2]
    va, vc = instock(a)[0], instock(c)[0]
    pg.evaluate("c=>localStorage.setItem('cart5',JSON.stringify(c))", [{"id": va["id"], "lb": "", "qty": 1}, {"id": vc["id"], "lb": "", "qty": 2}])
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#cb"); pg.wait_for_timeout(300)
    pg.click("#sharecart"); pg.wait_for_timeout(300)
    link = pg.evaluate("navigator.clipboard.readText()")
    want = f"{B}/?gio={urllib.parse.quote(va['id'])}:1,{urllib.parse.quote(vc['id'])}:2"
    ok(link == want, f"máy tính: 'Gửi link giỏ hàng' sao chép đúng link ({link})")
    order = pg.input_value("#ordtxt")
    ctx.close()

    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(link); pg.wait_for_selector("#dr.on", timeout=10000); pg.wait_for_timeout(300)
    ok(pg.input_value("#ordtxt") == order, "người nhận (giỏ trống): mở link là thấy đúng giỏ, đúng tin nhắn đơn")
    ok("?gio=" not in pg.url and "giỏ hàng được chia sẻ" in pg.inner_text("#toast"), "link được xóa khỏi thanh địa chỉ, có thông báo")
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(300)
    ok(pg.locator("#dr.on").count() == 0 and pg.inner_text("#cn") == "3", "tải lại trang không nhập lại giỏ lần nữa")
    # người nhận đang có giỏ riêng → hỏi thay / gộp / bỏ qua
    other = next(p for p in prods if instock(p) and p["id"] not in (a["id"], c["id"]))
    mine = [{"id": instock(other)[0]["id"], "lb": "", "qty": 1}]
    for btn, n_items, cnt in (("#incx", 1, "1"), ("#incm", 3, "4"), ("#incr", 2, "3")):
        pg.evaluate("c=>localStorage.setItem('cart5',JSON.stringify(c))", mine)
        pg.goto(link); pg.wait_for_selector("#inc", timeout=10000)
        if btn == "#incx": ok(len(pg.locator("#inc li").all()) == 2 and (a.get("display_title") or a["title"]) in pg.inner_text("#inc"), "giỏ đang có hàng: hỏi trước, liệt kê đúng 2 món được chia sẻ")
        pg.click(btn); pg.wait_for_timeout(250)
        ok(pg.locator("#dl .ci").count() == n_items and pg.inner_text("#cn") == cnt and not pg.is_visible("#inc"),
           {"#incx": "Bỏ qua: giữ nguyên giỏ của mình", "#incm": "Gộp vào giỏ: 3 món", "#incr": "Thay giỏ của tôi: đúng giỏ được chia sẻ"}[btn])
    axe(pg, "giỏ hàng (điện thoại)")
    pg.evaluate("localStorage.removeItem('cart5')")
    pg.goto(B + "/?gio=KHONGCO:1,abc"); pg.wait_for_selector("#grid .card"); pg.wait_for_timeout(600)
    ok(pg.inner_text("#cn") in ("", "0") and "không còn bán" in pg.inner_text("#toast"), "link hỏng / mã không còn bán: báo rõ, không thêm gì")
    ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "không tràn ngang 390 px")
    ctx.close()

    print("\n===== M8: link đơn đặt đội =====")
    kit = next(p for p in prods if p["category"] == "Quần áo không logo" and len([v for v in instock(p) if v["option1"]]) >= 2)
    ctx = b.new_context(viewport={"width": 1366, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + "/dat-doi/"); pg.wait_for_selector("#tm-sp"); pg.select_option("#tm-sp", kit["id"]); pg.wait_for_selector("[data-tq]")
    tq = pg.locator("[data-tq]"); tq.nth(0).fill("3"); tq.nth(1).fill("4"); pg.wait_for_timeout(100)
    pg.click("#tm-them"); pg.click("#tm-them")
    pg.fill("[data-pn='0']", "Văn An"); pg.fill("[data-pnum='0']", "10"); pg.fill("[data-pn='1']", "Bình"); pg.fill("[data-pnum='1']", "7")
    pg.check("#tm-logo"); pg.fill("#tm-doi", "FC KCN An Hiệp"); pg.fill("#tm-ten", "Anh Tuấn")
    msg = pg.input_value("#tm-msg")
    pg.click("#tm-link"); pg.wait_for_timeout(300)
    link = pg.evaluate("navigator.clipboard.readText()")
    ok(link.startswith(B + "/dat-doi/?don="), "Gửi link đơn: sao chép link /dat-doi/?don=…")
    ctx.close()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(link); pg.wait_for_selector("[data-tq]"); pg.wait_for_timeout(300)
    ok(pg.input_value("#tm-sp") == kit["id"] and pg.input_value("#tm-msg") == msg, "mở link đơn đội: đúng mẫu, số lượng, danh sách in, logo, tên đội, liên hệ (tin nhắn y hệt)")
    ok(pg.input_value("[data-pn='0']") == "VĂN AN" and pg.input_value("[data-pnum='1']") == "7" and pg.is_checked("#tm-logo"), "danh sách in tên số và logo được điền lại")
    ok("?don=" not in pg.url, "link được xóa khỏi thanh địa chỉ")
    pg.goto(B + "/dat-doi/?don=hong-roi"); pg.wait_for_selector("#tm-sp"); pg.wait_for_timeout(400)
    ok("không đúng" in pg.inner_text("#toast") and pg.input_value("#tm-sp") == "", "link đơn hỏng: báo rõ, không điền gì")
    ctx.close()

    print("\n===== M12: chưa đặt link Google thì không hiện nút đánh giá =====")
    ctx = b.new_context(); pg = ctx.new_page(); pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    mh = pg.get_attribute("[data-map]", "href") or ""
    ok(pg.locator("#fgr, #gr").count() == 0 and ("google.com/maps/search" in mh or mh.startswith("https://maps.app.goo.gl/")), f"chưa có GOOGLE_REVIEW_URL: không hiện nút đánh giá; Chỉ đường mở hồ sơ Google Maps (nếu đã đặt) hoặc tìm theo địa chỉ ({mh})")
    ctx.close(); b.close()

print("\nLỖI JS:", errs[:3]); print("KẾT QUẢ:", len(fails) + len(errs), "lỗi"); print(fails)
