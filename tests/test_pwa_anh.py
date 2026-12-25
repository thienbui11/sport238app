"""Kiểm thử cài web như ứng dụng (C3) và gửi đơn kèm ảnh (N1) – chỉ bản Next.js.
- manifest.webmanifest: tên, start_url, display standalone, màu; biểu tượng 192/512/maskable đúng kích thước; trang có link manifest, apple-touch-icon.
- Giỏ hàng (chủ shop yêu cầu 25/12/2026): tin nhắn không có link ảnh, dòng Tổng, câu nhờ xác nhận; máy tính có nút "Sao chép hình" chép MỘT hình thật
  (ảnh các món + tên, size, số lượng) để dán vào khung chat; ảnh không đọc được → báo rõ, không chép nhầm. Máy chia sẻ được tệp → nút "Gửi đơn kèm ảnh" gửi đúng ảnh + chữ đơn;
  không có ảnh → nút chỉ gửi chữ đơn (điền sẵn); một ảnh hỏng vẫn gửi các ảnh còn lại; máy tính không có bảng chia sẻ → không hiện nút.
(Chưa có ảnh thật nên bài này gắn tạm ảnh /icon-192.png cho 1 sản phẩm bằng cách chặn products.json.)
Chạy:  py tests/test_pwa_anh.py http://localhost:3602      (in "KẾT QUẢ: N lỗi")"""
import base64, http.server, io, json, re, sys, threading, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright

B = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3602").rstrip("/")
raw = urllib.request.urlopen(B + "/products.json").read()
data = json.loads(raw)
fails, errs = [], []


def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: fails.append(m)


print("\n===== Cài như ứng dụng =====")
man = json.load(urllib.request.urlopen(B + "/manifest.webmanifest"))
ok(man.get("short_name") == "SPORT 238" and man.get("start_url") == "/" and man.get("display") == "standalone" and man.get("lang") == "vi", "manifest: tên, start_url, display, lang")
for ic in man["icons"]:
    im = Image.open(io.BytesIO(urllib.request.urlopen(B + ic["src"]).read()))
    w = int(ic["sizes"].split("x")[0])
    ok(im.size == (w, w), f"biểu tượng {ic['src']} đúng {ic['sizes']} ({ic['purpose']})")
ok(any(i["purpose"] == "maskable" for i in man["icons"]), "có biểu tượng maskable (điện thoại cắt tròn không mất logo)")
ok(urllib.request.urlopen(B + "/favicon.ico").status == 200, "có favicon.ico (trình duyệt tự tìm; thiếu thì báo lỗi 404 trong console)")

pid = next(p for p in data["products"] if any(v["inventory_quantity"] > 0 for v in p["variants"]))
vid = next(v["id"] for v in pid["variants"] if v["inventory_quantity"] > 0)
with_img = dict(data); with_img["images"] = {**{k: v for k, v in data.get("images", {}).items() if k.split(":")[0] != pid["id"]}, pid["id"]: ["/icon-192.png"]}
body = json.dumps(with_img, ensure_ascii=False)
MOCK = """window.__sh=null;
Object.defineProperty(navigator,'canShare',{value:(d)=>!!(d&&d.files),configurable:true});
Object.defineProperty(navigator,'share',{value:(d)=>{window.__sh={text:d.text,files:(d.files||[]).map(f=>[f.name,f.type,f.size])};return Promise.resolve()},configurable:true});"""

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + "/"); pg.wait_for_selector("#grid .card")
    ok(pg.locator("link[rel='manifest']").count() == 1 and pg.locator("link[rel='apple-touch-icon']").count() >= 1, "trang có link manifest và apple-touch-icon")
    ok(pg.locator("meta[name='theme-color']").count() >= 1, "có màu chủ đạo cho thanh trình duyệt")

    print("\n===== Gửi đơn kèm ảnh =====")
    # 1) món chưa có ảnh: không có dòng Ảnh, không có nút gửi kèm ảnh (dù máy chia sẻ được)
    pg.add_init_script(MOCK)
    khong = json.dumps({**data, "images": {k: v for k, v in data.get("images", {}).items() if k.split(":")[0] != pid["id"]}}, ensure_ascii=False)
    pg.route("**/products.json*", lambda r: r.fulfill(body=khong, content_type="application/json"))
    pg.evaluate("id=>localStorage.setItem('cart5',JSON.stringify([{id,lb:'',qty:1}]))", vid)
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#bc"); pg.wait_for_timeout(500)
    ok("Ảnh:" not in pg.input_value("#ordtxt") and "ảnh)" not in pg.inner_text("#shareimg"), "món chưa có ảnh: không có dòng Ảnh; nút chia sẻ chỉ gửi chữ (không ghi số ảnh)")
    # 2) món có ảnh
    pg.route("**/products.json*", lambda r: r.fulfill(body=body, content_type="application/json"))
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#bc"); pg.wait_for_timeout(600)
    txt = pg.input_value("#ordtxt")
    ok(not re.search(r"Ảnh:|http|Tổng:|Shop xác nhận", txt) and txt.count("\n") == 1, f"tin nhắn chỉ có lời chào và món, không có link ảnh ({txt!r})")
    ok(pg.locator("#cphinh").count() == 0, "điện thoại: không có nút Sao chép hình (đã có nút gửi kèm ảnh)")
    ok(pg.locator("#shareimg").is_visible() and "1 ảnh" in pg.inner_text("#shareimg"), "máy chia sẻ được tệp: hiện nút 'Gửi đơn kèm ảnh (1 ảnh)'")
    pg.evaluate("navigator.clipboard.writeText('x')")
    pg.click("#shareimg"); pg.wait_for_timeout(600)
    sh = pg.evaluate("window.__sh")
    ok(bool(sh) and len(sh["files"]) == 1 and sh["files"][0][1] == "image/png" and sh["files"][0][2] > 1000, f"chia sẻ đúng 1 ảnh PNG ({sh and sh['files']})")
    ok(bool(sh) and sh["text"] == txt, "chia sẻ kèm đúng chữ của đơn")
    ok(pg.evaluate("navigator.clipboard.readText()").replace("\r\n", "\n") == txt, "chữ đơn cũng đã được sao chép (phòng ứng dụng bỏ chữ khi nhận ảnh)")
    ctx.close()
    # 3) máy không chia sẻ được tệp: không hiện nút
    ctx = b.new_context(viewport={"width": 1366, "height": 860}); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("Object.defineProperty(navigator,'canShare',{value:undefined,configurable:true})")
    pg.route("**/products.json*", lambda r: r.fulfill(body=body, content_type="application/json"))
    pg.goto(B + "/"); pg.evaluate("id=>localStorage.setItem('cart5',JSON.stringify([{id,lb:'',qty:1}]))", vid)
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#cb"); pg.wait_for_timeout(500)
    ok(pg.locator("#shareimg").count() == 0 and "Ảnh:" not in pg.input_value("#ordtxt"), "máy tính không chia sẻ được tệp: không hiện nút chia sẻ, tin nhắn không có link ảnh")
    ctx.close()

    print("\n===== Máy tính: sao chép hình để dán vào khung chat =====")
    # hai món ảnh khác nhau (đỏ, xanh), một món cùng ảnh nhưng khác size, một món ảnh ở trang khác không cho đọc
    def png(mau, cd=(400, 500)):
        f = io.BytesIO(); Image.new("RGB", cd, mau).save(f, "PNG"); return f.getvalue()
    # trang khác thật (cổng khác, không gửi CORS): ảnh hiện được nhưng trình duyệt không cho đọc. Không dùng route.fulfill vì Playwright tự thêm CORS
    class Khac(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self): self.send_response(200); self.send_header("Content-Type", "image/png"); self.end_headers(); self.wfile.write(png((230, 20, 20)))
    khac = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Khac); threading.Thread(target=khac.serve_forever, daemon=True).start(); KHAC = f"http://127.0.0.1:{khac.server_port}"
    hai = [p for p in data["products"] if len([v for v in p["variants"] if v["inventory_quantity"] > 0]) >= 2][:2]
    con = [[v["id"] for v in p["variants"] if v["inventory_quantity"] > 0] for p in hai]
    d2 = dict(data); im2 = {k: v for k, v in data.get("images", {}).items() if k.split(":")[0] not in [p["id"] for p in hai]}
    im2[hai[0]["id"]] = ["/uploads/thu-do.png"]; im2[hai[1]["id"]] = ["/uploads/thu-xanh.png"]; d2["images"] = im2
    ctx = b.new_context(viewport={"width": 1366, "height": 860}, permissions=["clipboard-read", "clipboard-write"]); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    ctx.route(re.compile(r"^https://(www\.facebook\.com|zalo\.me)/"), lambda r: r.fulfill(body="chat"))
    ngoai = {"on": False}
    def pj(r):
        d3 = json.loads(json.dumps(d2))
        if ngoai["on"]: d3["images"][hai[0]["id"]] = [KHAC + "/a.png"]
        r.fulfill(body=json.dumps(d3, ensure_ascii=False), content_type="application/json")
    ctx.route("**/products.json*", pj)
    ctx.route("**/uploads/thu-do.png", lambda r: r.fulfill(body=png((230, 20, 20)), content_type="image/png"))
    ctx.route("**/uploads/thu-xanh.png", lambda r: r.fulfill(body=png((20, 60, 230)), content_type="image/png"))
    def gio(ids):
        pg.goto(B + "/"); pg.evaluate("ids=>localStorage.setItem('cart5',JSON.stringify(ids.map(id=>({id,lb:'Size thử '+id.slice(-3),qty:1}))))", ids)
        pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#cb"); pg.wait_for_timeout(500)
    def hinh():
        s = pg.evaluate("""async()=>{for(const i of await navigator.clipboard.read()) if(i.types.includes('image/png')){const b=await i.getType('image/png');
          return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})} return null}""")
        return Image.open(io.BytesIO(base64.b64decode(s))).convert("RGB") if s else None
    def co_mau(im, c): return im is not None and any(all(abs(a - x) < 12 for a, x in zip(q, c)) for _, q in im.getcolors(1 << 24))
    gio([con[0][0]])
    ok(pg.is_visible("#cphinh") and "Sao chép hình" in pg.inner_text("#cphinh") and pg.locator("#cphinh").bounding_box()["height"] >= 44, "máy tính, món có ảnh: có nút 'Sao chép hình', cao ≥ 44 px")
    for nut, noi in (("#fs", "Messenger"), ("#zs", "Zalo")):
        with ctx.expect_page() as pi: pg.click(nut)
        pi.value.close(); pg.wait_for_timeout(300)
        ok("Sao chép hình" in pg.inner_text("#cpok") and pg.evaluate("navigator.clipboard.readText()").replace("\r\n", "\n") == pg.input_value("#ordtxt"), f"mở {noi}: vẫn sao chép chữ đơn, chỉ cách dán thêm hình")
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#cb"); pg.wait_for_timeout(500); pg.click("#cphinh"); pg.wait_for_timeout(700)
    ok("gửi chữ trước" in pg.inner_text("#cpok"), "chép hình khi chưa mở khung chat: nhắc gửi chữ trước (mở chat sau sẽ chép chữ đè lên hình)")
    with ctx.expect_page() as pi: pg.click("#zs")
    pi.value.close(); pg.wait_for_timeout(300); pg.click("#cphinh"); pg.wait_for_timeout(700); im = hinh()
    ok(im is not None and im.width >= 600 and co_mau(im, (230, 20, 20)), f"một món: hình thật vào bộ nhớ sao chép ({im and im.size})")
    ok("Ctrl+V" in pg.inner_text("#cpok") and "hình" in pg.inner_text("#cpok"), "báo đã sao chép hình và cách dán")
    if im: im.save("tests/out/hinh-1-mon.png")
    gio([con[0][0], con[0][1], con[1][0]]); pg.click("#cphinh"); pg.wait_for_timeout(700); im = hinh()
    ok(co_mau(im, (230, 20, 20)) and co_mau(im, (20, 60, 230)), f"nhiều món: ghép đủ ảnh vào một hình ({im and im.size})")
    ok(pg.evaluate("(()=>{const a=document.getElementById('cpok').getBoundingClientRect(),d=document.getElementById('dl').getBoundingClientRect();return a.height>0&&a.bottom<=d.bottom+1&&a.top>=d.top-1})()"), "giỏ nhiều món: dòng báo kết quả tự hiện trong tầm mắt")
    if im:
        im.save("tests/out/hinh-3-mon.png"); do = [x for x in range(im.width) if all(abs(a - c) < 12 for a, c in zip(im.getpixel((x, 60)), (230, 20, 20)))]
        ok(len(do) < im.width * .6, "hai size cùng một ảnh: chỉ vẽ ảnh một lần")
    ngoai["on"] = True
    gio([con[0][0]]); pg.evaluate("navigator.clipboard.writeText('cu')"); pg.click("#cphinh"); pg.wait_for_timeout(700)
    ok("Chưa sao chép được hình" in pg.inner_text("#cpok"), "ảnh ở trang khác không cho đọc: báo rõ chưa chép được")
    gio([con[0][0], con[1][0]]); pg.click("#cphinh"); pg.wait_for_timeout(700); im = hinh()
    ok(co_mau(im, (20, 60, 230)) and not co_mau(im, (230, 20, 20)) and "1/2" in pg.inner_text("#cpok"), "một ảnh đọc được, một không: chép ảnh đọc được, nói rõ 1/2")
    kh = next((v["id"] for p in data["products"] for v in p["variants"] if v["inventory_quantity"] > 0 and not any(k.split(":")[0] == p["id"] for k in im2)), None)
    if kh:
        gio([kh, con[1][0]]); pg.click("#cphinh"); pg.wait_for_timeout(700); ok("1/2 món" in pg.inner_text("#cpok"), "một món chưa có ảnh: nói rõ hình chỉ có 1/2 món")
        gio([kh]); ok(pg.locator("#cphinh").count() == 0, "món chưa có ảnh: không có nút Sao chép hình")
    ctx.close()
    # điện thoại: một ảnh hỏng vẫn chia sẻ được ảnh còn lại
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, permissions=["clipboard-read", "clipboard-write"]); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script(MOCK); ctx.route("**/products.json*", pj); ctx.route("**/uploads/thu-xanh.png", lambda r: r.fulfill(body=png((20, 60, 230)), content_type="image/png"))
    pg.goto(B + "/"); pg.evaluate("ids=>localStorage.setItem('cart5',JSON.stringify(ids.map(id=>({id,lb:'',qty:1}))))", [con[0][0], con[1][0]])
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#bc"); pg.wait_for_timeout(500); pg.click("#shareimg"); pg.wait_for_timeout(600); sh = pg.evaluate("window.__sh")
    ok(bool(sh) and len(sh["files"]) == 1 and sh["text"] == pg.input_value("#ordtxt"), "điện thoại: một ảnh không đọc được thì vẫn gửi ảnh còn lại và chữ đơn")
    ok("1/2 ảnh" in pg.inner_text("#cpok"), "điện thoại: nói rõ chỉ kèm được 1/2 ảnh")
    ctx.close()
    # điện thoại không có bảng chia sẻ (ví dụ trình duyệt trong ứng dụng): dùng nút Sao chép hình; mạng chậm thì nút báo đang chép
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, permissions=["clipboard-read", "clipboard-write"]); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'canShare',{value:undefined,configurable:true})")
    pg.add_init_script("const f0=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('thu-xanh'))await new Promise(r=>setTimeout(r,900));return f0(u,o)}")
    ctx.route("**/products.json*", pj); ctx.route("**/uploads/thu-xanh.png", lambda r: r.fulfill(body=png((20, 60, 230)), content_type="image/png"))
    pg.goto(B + "/"); pg.evaluate("ids=>localStorage.setItem('cart5',JSON.stringify(ids.map(id=>({id,lb:'',qty:1}))))", [con[1][0]])
    pg.reload(); pg.wait_for_selector("#grid .card"); pg.click("#bc"); pg.wait_for_timeout(500); ok(pg.locator("#shareimg").count() == 0 and pg.is_visible("#cphinh"), "điện thoại không có bảng chia sẻ: có nút Sao chép hình")
    pg.click("#cphinh"); pg.wait_for_timeout(250); ok("Đang chép" in pg.inner_text("#cphinh"), "mạng chậm: nút ghi 'Đang chép hình…'")
    pg.wait_for_timeout(1500); ok(co_mau(hinh(), (20, 60, 230)) and "Sao chép hình" in pg.inner_text("#cphinh") and "Ctrl" not in pg.inner_text("#cpok"), "chép xong: hình vào bộ nhớ, hướng dẫn không nhắc Ctrl+V trên điện thoại")
    ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), "không tràn ngang 390 px")
    ctx.close(); b.close(); khac.shutdown()

print("\nLỖI JS:", errs[:3]); print("KẾT QUẢ:", len(fails) + len(errs), "lỗi"); print(fails)
