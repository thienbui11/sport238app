"""Kiểm thử trang quản trị (B6 + N2): giao diện mới, lọc nhanh, sửa hàng loạt, sửa 1 sản phẩm, tải ảnh WebP, điện thoại, chế độ tối, axe.
Tự bật máy chủ quản trị Node riêng với dữ liệu mẫu trong thư mục tạm (không đụng dữ liệu thật của shop).
Kết quả lọc, sửa hàng loạt được đối chiếu với API /api/admin/products (không tin vào giao diện).
Chạy:  py tests/test_admin.py      (in "KẾT QUẢ: N lỗi")"""
import io, json, os, pathlib, shutil, socket, subprocess, sys, tempfile, time, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
APP = ROOT / "sport-shop-app"
AXE = pathlib.Path(__file__).resolve().parent / "node_modules" / "axe-core" / "axe.min.js"
PW = "mat-khau-kiem-thu"
fails, errs = [], []


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: fails.append(m)


def vkey(s):
    """Khóa so tên theo bảng chữ cái tiếng Việt (như web): a<ă<â, d<đ, e<ê, o<ô<ơ, u<ư; dấu thanh không tính; 3 từ đầu."""
    import unicodedata
    out = []
    for ch in " ".join(s.lower().split()[:3]):
        if ch == "đ": out.append(("d", 1)); continue
        d = unicodedata.normalize("NFD", ch)
        v = 1 if "̆" in d else 2 if "̂" in d else 3 if "̛" in d else 0
        out.append((d[0], v))
    return out


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); return s.getsockname()[1]


def axe(pg, where):
    if not AXE.exists(): print("  (chưa cài axe-core: cd tests && npm install)"); return
    pg.add_script_tag(path=str(AXE))
    v = pg.evaluate("async()=>(await axe.run(document,{resultTypes:['violations']})).violations.filter(x=>['critical','serious'].includes(x.impact)).map(x=>x.id+': '+x.nodes.slice(0,2).map(n=>n.target.join(' ')).join(', '))")
    ok(not v, f"{where}: axe 0 lỗi nặng ({v[:3]})")


ok((APP / "public" / "admin.html").read_bytes() == (ROOT / "sport-shop-next/frontend/public/admin/index.html").read_bytes(),
   "hai bản trang quản trị giống hệt (Node và Next.js/Spring Boot)")

tmp = pathlib.Path(tempfile.mkdtemp(prefix="qt-"))
(tmp / "data").mkdir(); (tmp / "dl").mkdir(); (tmp / "anh chung").mkdir()
shutil.copy(APP / "data" / "seed-products.json", tmp / "data" / "seed-products.json")
port = free_port(); B = f"http://127.0.0.1:{port}"
srv = subprocess.Popen(["node", "--disable-warning=ExperimentalWarning", "src/server.js"], cwd=APP,
                       env=dict(os.environ, DATA_DIR=str(tmp / "data"), PORT=str(port), ADMIN_PASSWORD=PW,
                                # Q1–Q3: chạy cập nhật thật nhưng mọi thứ ở thư mục tạm, KHÔNG đưa lên mạng, không đụng thư mục Tải về thật
                                TAI_VE=str(tmp / "dl"), INBOX=str(tmp / "inbox"), XUAT_WEB="html", THU_MUC_XUAT=str(tmp / "dist"),
                                BAO_CAO=str(tmp / "bc"), THU_MUC_ANH=str(tmp / "anh chung"), TU_DONG_MS="300", DEPLOY_CMD="", SITE_URL="", NHAT_KY=str(tmp / "nk.log"), TU_DONG="0", PYTHON=sys.executable),
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(100):
    try: urllib.request.urlopen(B + "/api/config", timeout=1); break
    except OSError: time.sleep(0.1)


def stock(p): return sum(max(0, v["inventory_quantity"]) for v in p["variants"])


def login(pg):
    pg.goto(B + "/admin"); pg.wait_for_selector("#pw", state="visible")
    pg.fill("#pw", PW); pg.click("#lb"); pg.wait_for_selector("#tb tr.r")


def api(ctx):
    return {p["id"]: p for p in ctx.request.get(B + "/api/admin/products").json()["products"]}


def put(ctx, p, **kw):
    info = {"display_title": p["display_title"], "description": p["description"], "hidden": p["hidden"], "featured": p["featured"], "category": p["category_override"]}
    info.update(kw)
    ctx.request.put(B + "/api/admin/products/" + p["id"], data=json.dumps(info), headers={"Content-Type": "application/json"})


def chip_count(pg, k):
    return int(pg.inner_text(f"[data-ch='{k}']").rsplit("(", 1)[1].rstrip(")"))


def wait_bulk(pg):
    pg.wait_for_function("document.getElementById('bulk').hidden&&!document.querySelector('#bulk button:disabled')", timeout=20000)


try:
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        print("\n===== Máy tính: lọc nhanh, sửa hàng loạt =====")
        ctx = b.new_context(viewport={"width": 1366, "height": 860}); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        login(pg)
        P = api(ctx); ids = list(P)
        # chuẩn bị: 1 SP có mô tả, 1 SP đặt tay danh mục (để kiểm tra sửa hàng loạt không xóa mất)
        keep = P[ids[0]]; put(ctx, keep, description="Vải thun lạnh, form rộng", display_title="Tên riêng");
        put(ctx, P[ids[1]], category="Cầu lông")
        pg.reload(); pg.wait_for_selector("#tb tr.r"); P = api(ctx)
        ok(pg.locator("#tb tr.r").count() == len(P), f"danh sách hiện đủ {len(P)} sản phẩm")
        import unicodedata
        k = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("đ", "d")) if not unicodedata.combining(c))
        names = pg.eval_on_selector_all("#tb tr.r .lnk", "e=>e.map(x=>x.textContent.trim())")
        cv = [i for i, n in enumerate(names) if k(n).startswith("quan ao cv")]
        ok(pg.input_value("#so") == "n" and cv and cv == list(range(cv[0], cv[0] + len(cv))) and all(vkey(names[i]) <= vkey(names[i + 1]) for i in range(len(names) - 1)),
           "mặc định xếp theo tên A–Z (các 'Quần áo CV…' liền nhau)")
        exp = {"all": len(P), "noimg": len(P), "out": sum(1 for p in P.values() if stock(p) <= 0),
               "nodesc": sum(1 for p in P.values() if not p["description"].strip()), "hidden": 0, "feat": sum(1 for p in P.values() if p["featured"])}
        got = {k: chip_count(pg, k) for k in exp}
        ok(got == exp, f"số trên các nút lọc đúng với dữ liệu ({got})")
        pg.click("[data-ch='out']")
        ok(pg.locator("#tb tr.r").count() == exp["out"] and all(stock(P[i]) <= 0 for i in pg.eval_on_selector_all("#tb tr.r", "r=>r.map(x=>x.dataset.id)")),
           f"lọc 'Hết hàng': đúng {exp['out']} sản phẩm hết hàng")
        pg.click("[data-ch='nodesc']")
        ok(pg.locator("#tb tr.r").count() == exp["nodesc"] and pg.locator(f"#tb tr.r[data-id='{keep['id']}']").count() == 0, "lọc 'Chưa có mô tả': bỏ SP đã có mô tả")
        pg.click("[data-ch='noimg']"); pg.select_option("#so", "sd")
        st = [stock(P[i]) for i in pg.eval_on_selector_all("#tb tr.r", "r=>r.map(x=>x.dataset.id)")]
        ok(len(st) == len(P) and st == sorted(st, reverse=True), "Chưa có ảnh + 'Tồn nhiều trước': xếp đúng theo tồn kho giảm dần")
        pg.select_option("#so", "sa"); st = [stock(P[i]) for i in pg.eval_on_selector_all("#tb tr.r", "r=>r.map(x=>x.dataset.id)")]
        ok(st == sorted(st), "'Tồn ít trước' xếp tăng dần")
        pg.select_option("#so", ""); pg.click("[data-ch='all']")
        ok(pg.eval_on_selector_all("#tb tr.r", "r=>r.map(x=>x.dataset.id)") == ids, "'Thứ tự như Sapo' trả về đúng thứ tự ban đầu")

        # chọn 3 SP → ẩn
        pick = ids[:3]
        for i in pick: pg.check(f"input.sel[data-id='{i}']")
        ok(pg.is_visible("#bulk") and "Đã chọn 3" in pg.inner_text("#bn"), "chọn 3 sản phẩm: hiện thanh sửa hàng loạt 'Đã chọn 3 sản phẩm'")
        pg.click("[data-b='hide']"); wait_bulk(pg); P2 = api(ctx)
        ok(all(P2[i]["hidden"] for i in pick) and sum(1 for p in P2.values() if p["hidden"]) == 3, "Ẩn khỏi web: đúng 3 SP bị ẩn, SP khác không đổi")
        ok(P2[keep["id"]]["description"] == "Vải thun lạnh, form rộng" and P2[keep["id"]]["display_title"] == "Tên riêng" and P2[ids[1]]["category_override"] == "Cầu lông",
           "sửa hàng loạt giữ nguyên tên riêng, mô tả, danh mục đặt tay")
        pub = {p["id"] for p in ctx.request.get(B + "/api/products").json()["products"]}
        ok(not (set(pick) & pub), "SP đã ẩn không còn trên web khách")
        ok(chip_count(pg, "hidden") == 3 and "Đã ẩn 3 sản phẩm" in pg.inner_text("#cnt"), "báo 'Đã ẩn 3 sản phẩm', nút lọc 'Đang ẩn (3)'")
        ok(not pg.is_visible("#bulk") and pg.locator("input.sel:checked").count() == 0, "xong thì bỏ chọn, ẩn thanh sửa hàng loạt")

        # lọc Đang ẩn → chọn tất cả → bật nổi bật rồi hiện lại
        pg.click("[data-ch='hidden']"); pg.check("#all")
        ok("Đã chọn 3" in pg.inner_text("#bn"), "'Chọn tất cả' chỉ chọn các SP đang hiện trong danh sách lọc")
        pg.click("[data-b='feat']"); wait_bulk(pg); P3 = api(ctx)
        ok(all(P3[i]["featured"] and P3[i]["hidden"] for i in pick) and sum(1 for p in P3.values() if p["featured"]) == 3, "Bật nổi bật: đúng 3 SP, vẫn giữ trạng thái ẩn")
        pg.click("[data-ch='hidden']"); pg.check("#all"); pg.click("[data-b='show']"); wait_bulk(pg); P4 = api(ctx)
        ok(not any(p["hidden"] for p in P4.values()) and all(P4[i]["featured"] for i in pick), "Hiện lại: hết SP ẩn, vẫn giữ nổi bật")

        # đổi danh mục hàng loạt, rồi trả về Tự động
        pg.click("[data-ch='feat']"); pg.check("#all"); pg.select_option("#bcat", "Vớ/tất ống đồng"); wait_bulk(pg); P5 = api(ctx)
        ok(all(P5[i]["category_override"] == "Vớ/tất ống đồng" and P5[i]["category"] == "Vớ/tất ống đồng" for i in pick), "Đổi danh mục hàng loạt: 3 SP sang 'Vớ/tất ống đồng'")
        pg.click("[data-ch='feat']"); pg.check("#all"); pg.select_option("#bcat", "__auto"); wait_bulk(pg); P6 = api(ctx)
        ok(all(P6[i]["category_override"] == "" and P6[i]["category"] == P6[i]["category_auto"] for i in pick), "Đổi danh mục 'Tự động': bỏ danh mục đặt tay")
        pg.click("[data-ch='feat']"); pg.check("#all"); pg.click("[data-b='unfeat']"); wait_bulk(pg)
        ok(not any(p["featured"] for p in api(ctx).values()), "Tắt nổi bật hàng loạt")
        pg.click("[data-ch='all']")

        print("\n===== Sửa 1 sản phẩm, tải ảnh WebP =====")
        tgt = ids[5]
        pg.fill("#s", tgt); pg.wait_for_timeout(100)
        ok(pg.locator("#tb tr.r").count() >= 1, "tìm theo mã sản phẩm")
        pg.click(f"[data-open='{tgt}']"); pg.wait_for_selector("#dg[open]")
        pg.fill("#f2", "Mô tả thử nghiệm")
        big = io.BytesIO(); Image.new("RGB", (2400, 1200), (163, 18, 42)).save(big, "PNG")
        pg.locator("[data-up]").first.set_input_files(files=[{"name": "anh.png", "mimeType": "image/png", "buffer": big.getvalue()}])
        pg.wait_for_function("document.getElementById('dm').textContent.indexOf('Đã tải lên')>-1", timeout=15000)
        src = pg.get_attribute("#imgs .th img", "src") or ""
        im = Image.open(io.BytesIO(ctx.request.get(B + src).body()))
        ok(src.endswith(".webp") and im.format == "WEBP" and max(im.size) == 1400, f"ảnh tải lên được đổi WebP, thu nhỏ còn 1400 px ({src}, {im.format} {im.size})")
        pg.click("#sv"); pg.wait_for_function("document.getElementById('dm').textContent.indexOf('Đã lưu')===0")
        ok("Cập nhật web" in pg.inner_text("#dm"), "lưu xong nhắc bấm Cập nhật web (tự động đang tắt)")
        p = api(ctx)[tgt]; imgs = ctx.request.get(B + "/api/admin/products").json()["images"]
        ok(p["description"] == "Mô tả thử nghiệm" and any(src in v for k, v in imgs.items() if k == tgt or k.startswith(tgt + ":")), "Lưu: mô tả và ảnh vào đúng sản phẩm")
        pg.click("#cl"); pg.fill("#s", ""); pg.wait_for_timeout(100)
        ok(chip_count(pg, "noimg") == len(P) - 1, "lọc 'Chưa có ảnh' bớt 1 sau khi thêm ảnh")
        axe(pg, "danh sách (máy tính, sáng)")
        pg.click(f"[data-open='{tgt}']"); pg.wait_for_selector("#dg[open]"); axe(pg, "hộp sửa SP (máy tính, sáng)")
        pg.click("#cl")

        print("\n===== Q1: Cập nhật web ngay trên trang =====")
        pg.wait_for_function("document.getElementById('wst-s').textContent.indexOf('Có thay đổi chưa lên web')>-1", timeout=20000)
        ok(pg.is_visible("#wst") and pg.is_visible("#wst-dl"), "thanh trên cùng báo 'Có thay đổi chưa lên web', có nút Đưa lên ngay")
        real = pathlib.Path.home() / "Downloads" / "danh_sach_san_pham_14.11.2026_7dcf063c851a56535e5688c4e0180807.xlsx"
        if real.exists(): shutil.copy(real, tmp / "dl" / real.name)      # tên file dài: kiểm tra không tràn màn hình điện thoại
        pg.click("#cn-ngay")
        pg.wait_for_function("document.getElementById('wst').className.indexOf('run')>-1", timeout=15000)
        ok(pg.is_disabled("#cn-ngay") and "Đang cập nhật web" in pg.inner_text("#wst-t"), "đang chạy: thanh báo tiến độ, khóa nút để không bấm chồng")
        pg.wait_for_function("document.getElementById('wst').className.indexOf('run')<0", timeout=240000)
        ok("CHƯA đưa lên mạng".lower() in pg.inner_text("#wst-t").lower() and pg.is_hidden("#wst-dl") and "Có thay đổi" not in pg.inner_text("#wst-s"),
           "xong: báo đã xuất nhưng chưa đưa lên mạng (chưa cài lệnh), hết 'thay đổi chưa lên web'")
        ok((tmp / "dist" / "index.html").exists(), "đã xuất web vào thư mục")
        pg.click("[data-t=t2]"); pg.wait_for_selector("#ls .li")
        ok(pg.is_visible("#cn-kq") and "chưa đưa lên mạng" in pg.inner_text("#cn-kq").lower() and "DEPLOY_CMD" in pg.inner_text("#cn-kq"), "tab Cập nhật web: kết quả lần chạy và cách sửa")
        ok(pg.locator("#ls .li").count() == 1, "lịch sử có lần vừa chạy")
        pg.check("#td-sua"); pg.wait_for_timeout(400)
        ok(ctx.request.get(B + "/api/admin/cap-nhat").json()["caiDat"]["sua"] is True, "bật 'Sửa xong tự đưa lên web' được lưu")
        pg.uncheck("#td-sua"); pg.wait_for_timeout(300)
        axe(pg, "tab Cập nhật web")

        print("\n===== Tải file Sapo lên từ trang quản trị =====")
        sys.path[:0] = [str(APP / "tools"), str(ROOT / "tests" / "py")]
        from test_nhap_an_toan import excel
        ok(pg.is_visible("#fs-go") and pg.locator("#fs-go").bounding_box()["height"] >= 40, "có nút 'Tải file Sapo lên'")
        pg.set_input_files("#fs-in", files=[{"name": "anh.jpg", "mimeType": "image/jpeg", "buffer": b"x"}])
        ok("không phải Excel" in pg.inner_text("#fs-m"), "chọn nhầm file: báo ngay")
        pg.set_input_files("#fs-in", str(excel(tmp / "sapo lọc nhầm.xlsx")))
        pg.wait_for_function("document.getElementById('wst').className.indexOf('run')>-1", timeout=15000)
        ok(pg.is_disabled("#fs-go") and pg.is_visible("#cn-run"), "đang nhập: khóa nút, hiện nhật ký")
        pg.wait_for_function("document.getElementById('wst').className.indexOf('run')<0", timeout=120000)
        ok("sapo lọc nhầm.xlsx" in pg.inner_text("#cn-kq") and "giảm mạnh" in pg.inner_text("#cn-kq") and pg.is_visible("#cn-force") and pg.inner_text("#fs-m") == "",
           "file chỉ có 1 sản phẩm: dừng, chưa nhập, hỏi lại")
        ok(sum(1 for p in api(ctx).values() if p["active"]) == len(P), "dữ liệu giữ nguyên")
        axe(pg, "nút tải file Sapo"); shutil.rmtree(tmp / "inbox", ignore_errors=True)

        print("\n===== Q5: quay lại dữ liệu cũ =====")
        sys.path.insert(0, str(APP / "tools")); import nhap_an_toan as an
        bk = an.sao_luu(tmp / "data")
        put(ctx, api(ctx)[tgt], description="Sửa nhầm rồi", hidden=True)
        pg.click("[data-t=t1]"); pg.click("[data-t=t2]"); pg.wait_for_selector(f"[data-kp='{bk.name}']")
        pg.click(f"[data-kp='{bk.name}']"); pg.wait_for_function("document.getElementById('bkm').textContent.indexOf('Đã quay lại')===0", timeout=15000)
        p = api(ctx)[tgt]
        ok(p["description"] == "Mô tả thử nghiệm" and p["hidden"] is False, "bấm Quay lại: dữ liệu về như lúc sao lưu (không phải tắt trang quản trị)")
        pg.wait_for_selector("[data-kp*='truoc-khoi-phuc']")
        ok(pg.locator("[data-kp*='truoc-khoi-phuc']").count() == 1, "dữ liệu trước khi quay lại cũng được sao lưu")

        print("\n===== Q4: nạp ảnh hàng loạt =====")
        P = api(ctx)
        multi = next(x for x in P.values() if len({v["option2"] for v in x["variants"]}) > 1 and not any(k.startswith(x["id"]) for k in ctx.request.get(B + "/api/admin/products").json()["images"]))
        cs = []
        for v in multi["variants"]:
            if v["option2"] not in [c for c, _ in cs]: cs.append((v["option2"], v["sku"]))
        one = next(x for x in P.values() if len({v["option2"] for v in x["variants"]}) == 1 and x["id"] not in (tgt, multi["id"]))
        def png(rgb):
            bb = io.BytesIO(); Image.new("RGB", (900, 600), rgb).save(bb, "PNG"); return bb.getvalue()
        files = [{"name": f"{cs[0][1]}.png", "mimeType": "image/png", "buffer": png((200, 20, 20))},
                 {"name": f"{cs[0][1].lower()}-1.png", "mimeType": "image/png", "buffer": png((20, 200, 20))},
                 {"name": f"{cs[1][1]} (2).png", "mimeType": "image/png", "buffer": png((20, 20, 200))},
                 {"name": f"{one['variants'][0]['sku']}.png", "mimeType": "image/png", "buffer": png((120, 120, 20))},
                 {"name": "KHONGCO999.png", "mimeType": "image/png", "buffer": png((1, 2, 3))},
                 {"name": "ghi-chu.txt", "mimeType": "text/plain", "buffer": b"x"}]
        pg.click("[data-t=t4]"); pg.set_input_files("#na-in", files=files)
        ok("4 ảnh" in pg.inner_text("#na-plan") and "3" in pg.inner_text("#na-plan") and "KHONGCO999.png" in pg.inner_text("#na-plan"),
           f"xem trước: 4 ảnh khớp 3 sản phẩm/màu, báo tệp sai tên ({pg.inner_text('#na-plan')[:120]!r})")
        axe(pg, "tab Nạp ảnh")
        pg.click("#na-go"); pg.wait_for_function("document.getElementById('na-kq').textContent.indexOf('Đã nạp')>-1", timeout=60000)
        im = ctx.request.get(B + "/api/admin/products").json()["images"]
        ok(len(im.get(f"{multi['id']}:{cs[0][0]}", [])) == 2 and len(im.get(f"{multi['id']}:{cs[1][0]}", [])) == 1 and len(im.get(one["id"], [])) == 1,
           "ảnh vào đúng sản phẩm, đúng màu (mã SKU của phiên bản); SP một màu → ảnh chung")
        ok(all(u.endswith(".webp") for u in im[f"{multi['id']}:{cs[0][0]}"]), "ảnh đổi sang WebP")
        ok("Đã nạp 4 ảnh mới" in pg.inner_text("#na-kq") and pg.locator("#na-miss li").count() > 0, "báo số ảnh đã nạp và SP còn thiếu ảnh (tồn nhiều trước)")
        pg.set_input_files("#na-in", files=files[:4]); pg.click("#na-go")
        pg.wait_for_function("document.getElementById('na-kq').textContent.indexOf('Đã nạp')>-1", timeout=60000)
        im2 = ctx.request.get(B + "/api/admin/products").json()["images"]
        ok("Đã nạp 0 ảnh mới" in pg.inner_text("#na-kq") and "4 ảnh đã có" in pg.inner_text("#na-kq") and im2 == im, "nạp lại cùng ảnh: bỏ qua, không trùng")

        print("\n===== Ảnh từ thư mục chung (Google Drive) =====")
        d = tmp / "anh chung"
        ok(pg.is_visible("#tc-box") and str(d) in pg.inner_text("#tc-tm") and not pg.is_checked("#tc-bat"), "hiện thư mục đang theo dõi; dữ liệu thử: tắt sẵn")
        p2 = next(x for x in P.values() if len({v["option2"] for v in x["variants"]}) == 1 and x["id"] not in im2 and x["id"] != tgt and x["active"] and not x["hidden"])
        (d / f"{p2['variants'][0]['sku']}.png").write_bytes(png((80, 10, 90))); (d / "áo mới.png").write_bytes(png((8, 100, 9)))
        pg.click("[data-t=t1]"); pg.fill("#s", p2["id"]); pg.wait_for_timeout(300); pg.click("#tb tr.r .nm" if pg.locator("#tb tr.r .nm").count() else "#tb tr.r button")
        pg.wait_for_selector("#dg[open]"); pg.fill("#f2", "Mô tả sửa trong lúc ảnh đang vào")
        ctx.request.post(B + "/api/admin/cap-nhat/cai-dat", data=json.dumps({"anh": True}), headers={"Content-Type": "application/json"})
        for _ in range(100):
            a = ctx.request.get(B + "/api/admin/cap-nhat").json()["anh"]
            if a["luc"] and not a["dangChay"]: break
            time.sleep(0.2)
        pg.click("#sv"); pg.wait_for_function("document.getElementById('dm').textContent.indexOf('Đã lưu')>-1")
        r = ctx.request.get(B + "/api/admin/products").json()
        ok(len(r["images"].get(p2["id"], [])) == 1 and next(x for x in r["products"] if x["id"] == p2["id"])["description"].startswith("Mô tả sửa"),
           "ảnh tự vào đúng sản phẩm; lưu mô tả lúc đó không làm mất ảnh vừa vào")
        pg.click("#cl"); pg.fill("#s", ""); pg.click("[data-t=t4]"); pg.wait_for_function("document.getElementById('tc-kq').textContent.indexOf('1 tệp sai tên')>-1")
        ok("áo mới" in pg.inner_text("#tc-kq") and "1 ảnh mới" in pg.inner_text("#tc-kq") and pg.is_checked("#tc-bat"), "báo kết quả và tệp sai tên")
        axe(pg, "thẻ Ảnh từ thư mục chung")
        pg.uncheck("#tc-bat"); pg.wait_for_function("document.getElementById('tc-kq').textContent.indexOf('Đang tắt')>-1")
        ok(ctx.request.get(B + "/api/admin/cap-nhat").json()["anh"]["bat"] is False, "công tắc tắt được")

        print("\n===== R1: chụp ảnh từng món =====")
        pg.click("[data-t=t1]"); pg.click("[data-t=t4]"); pg.wait_for_timeout(300)
        im0 = ctx.request.get(B + "/api/admin/products").json()["images"]; P = api(ctx)
        def cs_of(x):
            u = []
            for v in x["variants"]:
                if v["option2"] not in u: u.append(v["option2"])
            return u
        q = []
        for x in P.values():
            if not x["active"] or x["hidden"]: continue
            cs = cs_of(x); multi = len(cs) > 1
            for c in (cs if multi else [""]):
                k = f"{x['id']}:{c}" if multi else x["id"]
                st = sum(max(0, v["inventory_quantity"]) for v in x["variants"] if not c or v["option2"] == c)
                if st > 0 and not im0.get(k): q.append((st, k, x, c))
        q.sort(key=lambda t: -t[0])
        ok(f"{len(q)} món/màu" in pg.inner_text("#cp-tom"), f"đếm đúng món còn hàng chưa có ảnh ({len(q)}; {pg.inner_text('#cp-tom')})")
        pg.click("#cp-go"); pg.wait_for_selector("#cp-ten")
        st0, k0, x0, c0 = q[0]
        ok((x0.get("display_title") or x0["title"]) in pg.inner_text("#cp-ten") and str(st0) in pg.inner_text("#cp"), "món đầu là món tồn nhiều nhất, có tên, mã, size, tồn")
        ok(pg.get_attribute("#cp-cam", "capture") == "environment" and pg.get_attribute("#cp-cam", "accept") == "image/*", "nút Chụp ảnh mở camera sau của điện thoại")
        pg.set_input_files("#cp-cam", files=[{"name": "chup.jpg", "mimeType": "image/png", "buffer": png((10, 120, 200))}])
        pg.wait_for_function("document.getElementById('cp-m').textContent.indexOf('Đã lưu')===0", timeout=30000)
        im1 = ctx.request.get(B + "/api/admin/products").json()["images"]
        ok(len(im1.get(k0, [])) == 1 and pg.locator("#cp-th img").count() == 1 and "Món tiếp theo" in pg.inner_text("#cp-next"), "chụp xong: ảnh vào đúng SP/màu, hiện ảnh vừa chụp, nút 'Món tiếp theo'")
        pg.click("#cp-next")
        ok((q[1][2].get("display_title") or q[1][2]["title"]) in pg.inner_text("#cp-ten") and "Món 2/" in pg.inner_text("#cp"), "sang món tiếp theo")
        pg.click("#cp-back"); ok("Món 1/" in pg.inner_text("#cp"), "quay lại món trước")
        pg.click("#cp-stop"); pg.wait_for_timeout(800)
        ok(pg.is_hidden("#cp") and f"{len(q) - 1} món/màu" in pg.inner_text("#cp-tom"), "dừng chụp: còn lại bớt 1 món")

        print("\n===== Q7: mở bằng điện thoại =====")
        pg.click("[data-t=t3]"); pg.wait_for_timeout(1500)
        urls = ctx.request.get(B + "/api/admin/mang").json()["urls"]
        if urls:
            ok(pg.is_visible("#dt-box") and f":{port}/admin" in pg.inner_text("#dt-url"), f"Cài đặt: hiện địa chỉ cho điện thoại ({pg.inner_text('#dt-url')})")
            ok(pg.locator("#dt-qr svg").count() == 1, "có mã QR để quét")
        else:
            print("  (máy không có mạng Wi-Fi/LAN: bỏ qua)")
        axe(pg, "tab Cài đặt")
        ctx.close()

        for scheme in ("light", "dark"):
            print(f"\n===== Điện thoại 390 px – {'tối' if scheme == 'dark' else 'sáng'} =====")
            ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, color_scheme=scheme)
            pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/admin"); pg.wait_for_selector("#pw", state="visible")
            axe(pg, f"đăng nhập ({scheme})")
            pg.fill("#pw", PW); pg.click("#lb"); pg.wait_for_selector("#tb tr.r")
            ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "không tràn ngang 390 px")
            # mỗi SP là 1 thẻ: tên, danh mục, tồn, trạng thái đều nằm trong màn hình
            cut = pg.evaluate("""()=>[...document.querySelectorAll('#tb tr.r')].slice(0,12).flatMap(r=>[...r.querySelectorAll('td')].filter(td=>{const b=td.getBoundingClientRect();return b.width>0&&(b.right>innerWidth+1||b.left<-1)}).map(td=>r.dataset.id+'.'+td.className))""")
            ok(not cut, f"thẻ sản phẩm không bị cắt cột trạng thái ({cut[:3]})")
            small = pg.evaluate("""()=>[...document.querySelectorAll('.tabs button,.chips button,.top button,#tb .hit,#bulk button,label.ck')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height<40}).map(e=>e.textContent.trim().slice(0,20)||e.className)""")
            ok(not small, f"nút bấm đủ lớn cho ngón tay ({small[:4]})")
            dark = pg.evaluate("getComputedStyle(document.body).backgroundColor")
            ok((dark == "rgb(18, 17, 19)") == (scheme == "dark"), f"nền theo chế độ {scheme} ({dark})")
            pg.locator("#tb .hit").first.click()
            ok(pg.is_visible("#bulk") and not pg.is_visible("#dg"), "bấm ô chọn trên điện thoại: chọn SP, không mở hộp sửa")
            bb = pg.evaluate("(()=>{const r=document.getElementById('bulk').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
            ok(abs(bb[1] - bb[2]) < 2 and bb[1] - bb[0] < 200, f"thanh sửa hàng loạt nằm gọn ở đáy màn hình điện thoại ({bb[1]-bb[0]:.0f} px)")
            axe(pg, f"danh sách điện thoại ({scheme})")
            pg.locator("#tb .lnk").first.click(); pg.wait_for_selector("#dg[open]")
            w = pg.evaluate("document.getElementById('dg').getBoundingClientRect().width")
            ok(w >= 385 and pg.is_visible("#sv"), f"hộp sửa SP chiếm cả màn hình điện thoại ({w:.0f} px), thấy nút Lưu")
            axe(pg, f"hộp sửa SP điện thoại ({scheme})")
            pg.click("#cl")
            for t in ("t2", "t4", "t3"):
                pg.click(f"[data-t={t}]"); pg.wait_for_timeout(400)
                ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), f"tab {t}: không tràn ngang 390 px")
                axe(pg, f"tab {t} điện thoại ({scheme})")
            sm = pg.evaluate("""()=>[...document.querySelectorAll('#wst button,#t2 button,#t4 button,#t2 label.ck')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height<40}).map(e=>e.textContent.trim().slice(0,20))""")
            ok(not sm, f"nút trong tab mới đủ lớn ({sm[:3]})")
            pg.click("[data-t=t1]")
            if scheme == "light":
                ctx2 = b.new_context(viewport={"width": 320, "height": 700}, is_mobile=True, has_touch=True); p2 = ctx2.new_page()
                p2.goto(B + "/admin"); p2.wait_for_selector("#pw", state="visible"); p2.fill("#pw", PW); p2.click("#lb"); p2.wait_for_selector("#tb tr.r")
                ok(p2.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "không tràn ngang 320 px")
                ctx2.close()
            pg.click("#out"); pg.wait_for_load_state("load"); pg.wait_for_timeout(500)
            ok(pg.is_visible("#login") and ctx.request.get(B + "/api/admin/products").status == 401, "Đăng xuất: về màn hình đăng nhập, phiên cũ hết hiệu lực")
            ctx.close()
        b.close()
finally:
    srv.terminate(); srv.wait(10); shutil.rmtree(tmp, ignore_errors=True)

print("\nLỖI JS:", errs[:3]); print("KẾT QUẢ:", len(fails) + len(errs), "lỗi"); print(fails)
