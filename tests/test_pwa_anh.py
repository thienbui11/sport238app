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
    # khung chat giả: ghi lại những gì trang nhận được khi khách dán thật (Ctrl+V)
    KHUNG_CHAT = "<div id=e contenteditable style='height:200px'></div><script>addEventListener('paste',e=>{window.nhan={t:e.clipboardData.getData('text/plain'),f:[...e.clipboardData.files].map(x=>x.type)}})</script>"
    hai = [p for p in data["products"] if len([v for v in p["variants"] if v["inventory_quantity"] > 0]) >= 2][:2]
    con = [[v["id"] for v in p["variants"] if v["inventory_quantity"] > 0] for p in hai]
    d2 = dict(data); im2 = {k: v for k, v in data.get("images", {}).items() if k.split(":")[0] not in [p["id"] for p in hai]}
    im2[hai[0]["id"]] = ["/uploads/thu-do.png"]; im2[hai[1]["id"]] = ["/uploads/thu-xanh.png"]; d2["images"] = im2
    ctx = b.new_context(viewport={"width": 1366, "height": 860}, permissions=["clipboard-read", "clipboard-write"]); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    ctx.route(re.compile(r"^https://(www\.facebook\.com|zalo\.me)/"), lambda r: r.fulfill(body=KHUNG_CHAT, content_type="text/html"))
    pg.add_init_script("window.__ve=[];const f1=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){window.__ve.push(t);return f1.call(this,t,...a)}")   # chữ được vẽ vào hình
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
    ok(pg.is_visible("#cphinh") and "Chỉ sao chép hình" in pg.inner_text("#cphinh") and pg.locator("#cphinh").bounding_box()["height"] >= 44, "máy tính, món có ảnh: có nút 'Chỉ sao chép hình', cao ≥ 44 px")
    chu = lambda: pg.evaluate("navigator.clipboard.readText()").replace("\r\n", "\n")
    loai = lambda: pg.evaluate("navigator.clipboard.read().then(a=>[...a[0].types].sort().join())")
    lien = lambda t: re.sub(r"\s+", " ", t)
    xoa = lambda: pg.evaluate("navigator.clipboard.writeText('cu')")
    # chủ shop yêu cầu 26/12/2026: bấm một lần là chép cả tin nhắn lẫn hình
    xoa(); pg.click("#cp"); pg.wait_for_timeout(700)
    ok(chu() == pg.input_value("#ordtxt") and loai() == "image/png,text/plain" and co_mau(hinh(), (230, 20, 20)), f"bấm 'Sao chép' một lần: có cả tin nhắn và hình ({loai()})")
    ok("đơn hàng và hình" in pg.inner_text("#cpok") and "Ctrl+V" in pg.inner_text("#cpok") and "Messenger chỉ hiện hình" in pg.inner_text("#cpok") and "đủ đơn" in pg.inner_text("#cpok") and "hai nút" in pg.inner_text("#cpok"), "báo đã chép cả hai, cách dán, Messenger chỉ hiện hình là đủ đơn, cách chép riêng")
    for nut, noi in (("#fs", "Messenger"), ("#zs", "Zalo")):
        xoa()
        with ctx.expect_page() as pi: pg.click(nut)
        ch = pi.value; ch.wait_for_selector("#e"); pg.wait_for_timeout(700); ch.bring_to_front(); ch.click("#e"); ch.keyboard.press("Control+V"); ch.wait_for_timeout(250); n = ch.evaluate("window.nhan"); ch.close()
        ok(bool(n) and n["t"].replace("\r\n", "\n") == pg.input_value("#ordtxt") and n["f"] == ["image/png"] and noi in pg.inner_text("#cpok"), f"mở {noi}, dán một lần: khung chat nhận được cả chữ và hình")
    # Messenger thật chỉ lấy hình khi dán (chủ shop thử 26/12/2026): nói trước điều đó, và có nút chép riêng chữ để dán thêm
    with ctx.expect_page() as pi: pg.click("#fs")
    ch = pi.value; ch.wait_for_selector("#e"); pg.wait_for_timeout(700); bao = pg.inner_text("#cpok"); pg.bring_to_front(); co = pg.locator("#cpchu").count() == 1
    ok("Messenger chỉ hiện hình" in bao and "đủ đơn" in bao and "Chỉ sao chép chữ" in bao, f"mở Messenger: báo trước là chỉ hiện hình, hình đã đủ đơn, cách thêm chữ ({bao[:60]}…)")
    ok(co and all(pg.locator(x).bounding_box()["height"] >= 44 for x in ("#cpchu", "#cphinh")), "có nút 'Chỉ sao chép chữ', hai nút chép riêng cao ≥ 44 px")
    if co:
        pg.click("#cpchu"); pg.wait_for_timeout(300); bao = pg.inner_text("#cpok"); l1 = loai()
        ch.bring_to_front(); ch.click("#e"); ch.keyboard.press("Control+V"); ch.wait_for_timeout(250); n = ch.evaluate("window.nhan"); pg.bring_to_front()
        ok(l1 == "text/plain" and n["f"] == [] and n["t"].replace("\r\n", "\n") == pg.input_value("#ordtxt") and "Ctrl+V" in bao and "chữ" in bao, "'Chỉ sao chép chữ' rồi dán: khung chat nhận đúng tin nhắn, không kèm hình")
    ch.close()
    pg.evaluate("window.__ve.length=0"); pg.click(".ci [data-q='1']"); pg.wait_for_timeout(150); pg.click("#cp"); pg.wait_for_timeout(900); ve = lien(" ".join(pg.evaluate("window.__ve"))); dong = pg.input_value("#ordtxt").split("\n")[1]
    ok("x2 = " in dong and dong.split(" x2 = ")[1].split(" (")[0] in ve and "x2" in ve, "đổi số lượng rồi chép: hình ghi đúng số lượng và giá mới")
    gio([con[0][0]]); pg.click("#cphinh"); pg.wait_for_timeout(700); im = hinh()
    ok(loai() == "image/png", "'Chỉ sao chép hình': bộ nhớ chỉ có hình (dùng khi khung chat chỉ nhận chữ)")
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
    xoa(); pg.click("#cp"); pg.wait_for_timeout(700); ok(chu() == pg.input_value("#ordtxt") and "Đã sao chép đơn hàng" in pg.inner_text("#cpok") and "và hình" not in pg.inner_text("#cpok") and "chưa kèm được hình" in pg.inner_text("#cpok"), "hình không tạo được: vẫn chép chữ, nói rõ chưa kèm được hình")
    gio([con[0][0], con[1][0]]); pg.click("#cphinh"); pg.wait_for_timeout(700); im = hinh()
    ok(co_mau(im, (20, 60, 230)) and not co_mau(im, (230, 20, 20)) and "1/2 món" in pg.inner_text("#cpok"), "một ảnh đọc được, một không: chép ảnh đọc được, nói rõ 1/2")
    kh = next((v["id"] for p in data["products"] for v in p["variants"] if v["inventory_quantity"] > 0 and not any(k.split(":")[0] == p["id"] for k in im2)), None)
    if kh:
        gio([kh, con[1][0]]); pg.click("#cphinh"); pg.wait_for_timeout(700); ok("1/2 món" in pg.inner_text("#cpok"), "một món chưa có ảnh: nói rõ 1/2 món có ảnh")
        pg.click("#cp"); pg.wait_for_timeout(700); ve = lien(" ".join(pg.evaluate("window.__ve")))
        thieu = [x for d in pg.input_value("#ordtxt").split("\n")[1:] if re.match(r"\d+\. ", d) for x in (re.sub(r"^\d+\. ", "", d).split(" – ")[0], re.search(r"x\d+ = [\d.]+đ", d)[0]) if lien(x) not in ve]
        ok(not thieu, f"hình ghi đủ mọi món kèm giá, kể cả món chưa có ảnh (khung chat chỉ nhận hình vẫn không mất đơn) {thieu}")
        gio([kh]); ok(pg.locator("#cphinh").count() == 0, "món chưa có ảnh: không có nút Sao chép hình")
    # mạng chậm: chữ có ngay, hình thêm vào sau
    pg.add_init_script("const f0=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('thu-xanh'))await new Promise(r=>setTimeout(r,3000));return f0(u,o)}")
    gio([con[1][0]]); xoa(); pg.click("#cp"); pg.wait_for_timeout(1100); ok(chu() == pg.input_value("#ordtxt") and "đang thêm hình" in pg.inner_text("#cpok"), "mạng chậm: chữ đã chép ngay, báo đang thêm hình")
    pg.wait_for_timeout(2500); ok(loai() == "image/png,text/plain" and "đơn hàng và hình" in pg.inner_text("#cpok"), "tải xong: có thêm hình")
    # đang chờ hình của đơn cũ thì khách đổi giỏ, chép lại: hình cũ về sau không được đè đơn mới
    gio([con[1][0]]); xoa(); pg.click("#cp"); pg.wait_for_timeout(1000); pg.click(".ci [data-q='1']"); pg.wait_for_timeout(100); cu = pg.inner_text("#cpok"); pg.wait_for_timeout(2600)
    ok(not cu.strip() and not pg.inner_text("#cpok").strip() and loai() == "text/plain", "đổi giỏ khi đang chờ hình: bỏ lần chép cũ, không báo nhầm là đã chép")
    pg.click("#cp"); pg.wait_for_timeout(1200); ok(chu() == pg.input_value("#ordtxt") and "x2" in chu(), "chép lại: đúng đơn mới")
    if pg.locator("#cpchu").count():
        gio([con[1][0]]); pg.click("#cp"); pg.wait_for_timeout(1000); pg.click("#cpchu"); pg.wait_for_timeout(2600); ok(loai() == "text/plain" and "Đã sao chép chữ" in pg.inner_text("#cpok"), "đang chờ hình mà bấm 'Chỉ sao chép chữ': hình về sau không chen vào")
        gio([con[1][0]]); pg.click("#cphinh"); pg.wait_for_timeout(300); pg.click("#cpchu"); pg.wait_for_timeout(200); pg.click("#cphinh"); pg.wait_for_timeout(3200)
        ok(loai() == "image/png" and "Đã sao chép hình" in pg.inner_text("#cpok") and "Chỉ sao chép hình" in pg.inner_text("#cphinh"), "mạng chậm, bấm hình → chữ → hình: lần bấm cuối có tác dụng")
    # ảnh tải mãi không xong: thôi chờ, không để hình về muộn đè lên thứ khách vừa chép ở chỗ khác
    pg.add_init_script("const f2=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('thu-xanh'))await new Promise(r=>setTimeout(r,4000));return f2(u,o)}")   # cộng với 3 giây ở trên
    gio([con[1][0]]); pg.click("#cp"); pg.wait_for_timeout(1000); xoa(); pg.wait_for_timeout(6500); ok(chu() == "cu" and "chưa kèm được hình" in pg.inner_text("#cpok"), "ảnh quá chậm: thôi chờ, không đè bộ nhớ sao chép của khách, báo rõ")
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
