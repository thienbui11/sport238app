"""T1 (xem trước áo in tên số) + T3 (tìm mẫu đủ hàng cho cả đội) trên trang /dat-doi/ – chỉ bản Next.js (chủ shop duyệt 05/12/2026).
Kết quả "đủ hàng / thiếu" đối chiếu độc lập với products.json.
Chạy:  py tests/test_xem_ao.py http://localhost:3602      (in "KẾT QUẢ: N lỗi")"""
import json, pathlib, re, sys, urllib.parse, urllib.request
from playwright.sync_api import sync_playwright

B = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3602").rstrip("/")
AXE = pathlib.Path(__file__).resolve().parent / "node_modules" / "axe-core" / "axe.min.js"
prods = json.load(urllib.request.urlopen(B + "/products.json"))["products"]
fails, errs = [], []
KITS = ("Quần áo không logo", "Quần áo CLB/Đội tuyển")


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: fails.append(m)


def listed(p): return not (p["category"] == "Quần áo CLB/Đội tuyển" and sum(max(0, v["inventory_quantity"]) for v in p["variants"]) <= 0)


def colors(p):
    u = []
    for v in p["variants"]:
        if v["option2"] not in u: u.append(v["option2"])
    return u


def thieu(p, c, can):
    return sum(max(0, k - next((v["inventory_quantity"] for v in p["variants"] if v["option2"] == c and v["option1"] == z), 0)) for z, k in can.items())


def axe(pg, where):
    if not AXE.exists(): return
    pg.add_script_tag(path=str(AXE))
    v = pg.evaluate("async()=>(await axe.run(document,{resultTypes:['violations']})).violations.filter(x=>['critical','serious'].includes(x.impact)).map(x=>x.id+': '+x.nodes.slice(0,2).map(n=>n.target.join(' ')).join(', '))")
    ok(not v, f"{where}: axe 0 lỗi nặng ({v[:3]})")


pool = [p for p in prods if p["category"] in KITS and listed(p)]
can = {"M": 2, "L": 3}
du = sorted((p["id"], c) for p in pool for c in colors(p) if thieu(p, c, can) == 0)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    print("\n===== T3: tìm mẫu còn đủ hàng cho cả đội =====")
    ctx = b.new_context(viewport={"width": 1366, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + "/dat-doi/"); pg.wait_for_selector("#tm-tim")
    for z, k in can.items(): pg.fill(f"[data-can='{z}']", str(k))
    pg.wait_for_timeout(200)
    rows = pg.eval_on_selector_all(".kq", "e=>e.map(x=>[x.dataset.kq, x.classList.contains('thieu'), x.innerText])")
    du_web = sorted(tuple(r[0].split("|", 1)) for r in rows if not r[1])
    ok(len(rows) > 0 and rows[0][1] is False, f"có kết quả, mẫu đủ hàng đứng đầu ({len(rows)} dòng)")
    ok(set(du_web) <= set(du) and len(du_web) == min(len(du), 12), f"mẫu 'Còn đủ hàng' đúng với tồn kho thật ({len(du_web)}/{len(du)})")
    lon = pg.eval_on_selector_all("[data-can]", "e=>e.map(x=>x.dataset.can)")
    ok(lon[:3] == ["S", "M", "L"] or lon[:4] == ["XS", "S", "M", "L"], f"size người lớn xếp S → M → L…, bỏ size nhập lộn trong Sapo ({lon})")
    ok(not any("-" in z or " " in z for z in lon), "không có 'size' lạ như 'S-Hồng'")
    pid, col = rows[0][0].split("|", 1)
    pg.click(f"[data-chon='{rows[0][0]}']"); pg.wait_for_timeout(300)
    ok(pg.input_value("#tm-sp") == pid and pg.input_value("[data-tq='M']") == "2" and pg.input_value("[data-tq='L']") == "3",
       "bấm 'Chọn mẫu này': chọn đúng mẫu, điền sẵn số lượng theo size")
    ok(f"màu {col}" in pg.input_value("#tm-msg") or col == "Mặc định", "đúng màu đã chọn")
    pg.fill("[data-can='M']", "500"); pg.wait_for_timeout(150)
    t = pg.inner_text(".kqs")
    ok("chưa có mẫu nào đủ hết" in t and "Thiếu: size M" in t, "đặt quá nhiều: báo chưa có mẫu đủ, ghi rõ thiếu size nào bao nhiêu áo")
    pg.click("#tm-nho"); pg.wait_for_timeout(150)
    kid = sorted({v["option1"] for p in prods if p["category"] == "Quần áo trẻ em" for v in p["variants"] if re.fullmatch(r"\d{1,2}|XS|S|M|L|XL|XXL|XXXL|[2-6]XL", v["option1"] or "")})
    got = sorted(pg.eval_on_selector_all("[data-can]", "e=>e.map(x=>x.dataset.can)"))
    ok(got == kid and pg.locator(".kq").count() == 0, f"chọn 'Trẻ em': hiện size áo trẻ em, xóa số đã nhập ({got[:6]})")

    print("\n===== T1: xem trước áo in tên số =====")
    pg.click("#tm-lon"); pg.select_option("#tm-sp", pid); pg.wait_for_selector("[data-tq]")
    ok(pg.is_visible("#tm-xem") and pg.locator("#tm-xem svg.jp").count() == 1, "chọn mẫu: hiện hình xem trước áo (mặc định in tên + số)")
    pg.click("#tm-them"); pg.fill("[data-pn='0']", "Văn An"); pg.fill("[data-pnum='0']", "7")
    svg = pg.inner_html("#tm-xem svg")
    ok("VĂN AN" in svg and ">7<" in svg, "gõ tên, số → hiện trên lưng áo")
    pg.click("[data-font='vien']"); pg.wait_for_timeout(100)
    ok('fill="none"' in pg.inner_html("#tm-xem svg") and "chữ viền" in pg.input_value("#tm-msg"), "chọn 'Chữ viền': áo đổi kiểu chữ, tin nhắn ghi kiểu in")
    pg.click("[data-ink='vang']"); pg.wait_for_timeout(100)
    ok("màu chữ vàng" in pg.input_value("#tm-msg") and "shop xác nhận khi chốt" in pg.input_value("#tm-msg"), "chọn màu chữ: ghi vào tin nhắn, nói rõ shop xác nhận")
    white = next(((p["id"], c) for p in pool for c in colors(p) if "trắng" in c.lower() and len(colors(p)) > 1), None) or next(((p["id"], c) for p in pool for c in colors(p) if "trắng" in c.lower()), None)
    if white:
        pg.select_option("#tm-sp", white[0]); pg.wait_for_selector("[data-tq]")
        if pg.locator(f"[data-tcol='{white[1]}']").count(): pg.click(f"[data-tcol='{white[1]}']")
        pg.click("[data-ink='trang']"); pg.wait_for_timeout(100)
        ok(pg.is_visible("#tm-kho"), f"áo trắng + chữ trắng: cảnh báo khó đọc ({white})")
        pg.click("[data-ink='den']"); pg.wait_for_timeout(100)
        ok(not pg.is_visible("#tm-kho"), "đổi chữ đen: hết cảnh báo")
    pg.check("#tm-logo"); pg.click("[data-logo='giua']"); pg.wait_for_timeout(100)
    ok("LOGO" in pg.inner_html("#tm-xem svg") and pg.get_attribute("#tm-truoc", "aria-pressed") == "true" and "giữa ngực" in pg.input_value("#tm-msg"),
       "chọn vị trí logo: chuyển sang mặt trước, hiện chỗ đặt logo, tin nhắn ghi vị trí")
    pg.evaluate("navigator.clipboard.writeText('')"); pg.click("#tm-link"); pg.wait_for_timeout(300)
    link = pg.evaluate("navigator.clipboard.readText()")
    ctx2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True); p2 = ctx2.new_page()
    p2.goto(link); p2.wait_for_selector("#tm-xem")
    ok(p2.get_attribute("[data-logo='giua']", "aria-pressed") == "true" and p2.get_attribute("[data-font='vien']", "aria-pressed") == "true",
       "link đơn đội giữ cả kiểu chữ, vị trí logo")
    ctx2.close()
    axe(pg, "trang Đặt đội (máy tính)")
    ctx.close()

    for scheme in ("light", "dark"):
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, color_scheme=scheme)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(B + "/dat-doi/"); pg.wait_for_selector("#tm-tim")
        pg.fill("[data-can='M']", "2"); pg.wait_for_timeout(150); pg.locator("[data-chon]").first.click(); pg.wait_for_selector("#tm-xem")
        ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), f"điện thoại ({scheme}): không tràn ngang")
        small = pg.evaluate("""()=>[...document.querySelectorAll('#tm-tim button,#tm-xem button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height<40}).map(e=>e.textContent.trim())""")
        ok(not small, f"điện thoại ({scheme}): nút đủ lớn ({small[:3]})")
        axe(pg, f"Đặt đội điện thoại ({scheme})")
        ctx.close()
    b.close()

print("\nLỖI JS:", errs[:3]); print("KẾT QUẢ:", len(fails) + len(errs), "lỗi"); print(fails)
