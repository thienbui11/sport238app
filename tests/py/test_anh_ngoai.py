"""Ảnh dán bằng link trang khác: lúc xuất web phải tải về web của shop (để chép được hình, không hỏng khi trang kia xóa ảnh)."""
import http.server, io, json, sys, threading, urllib.request

import pytest
from PIL import Image

import export_next


@pytest.fixture()
def trang_khac():
    """Trang giả: /a.jpg là ảnh 2000x1000, /b.jpg báo 404, /c.jpg là trang HTML; đếm số lần bị hỏi."""
    f = io.BytesIO(); Image.new("RGB", (2000, 1000), (200, 30, 30)).save(f, "JPEG"); hoi = []

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a): pass

        def do_GET(self):
            hoi.append(self.path)
            ma, loai, b = {"/a.jpg": (200, "image/jpeg", f.getvalue()), "/%C3%A1o.jpg": (200, "image/jpeg", f.getvalue()), "/c.jpg": (200, "text/html", b"<html>")}.get(self.path, (404, "text/plain", b""))
            self.send_response(ma); self.send_header("Content-Type", loai); self.end_headers(); self.wfile.write(b)
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}", hoi
    s.shutdown()


def test_tai_ve_mot_lan_va_giu_link_khi_loi(trang_khac, tmp_path):
    goc, hoi = trang_khac
    links = [goc + "/a.jpg", goc + "/áo.jpg", goc + "/b.jpg", goc + "/c.jpg"]
    kq = export_next.tai_anh_ngoai(links, tmp_path)
    assert set(kq) == {goc + "/a.jpg", goc + "/áo.jpg"}, "chỉ thay link tải được; 404 và tệp không phải ảnh giữ nguyên"
    with Image.open(tmp_path / kq[goc + "/a.jpg"].split("/")[-1]) as im:
        assert im.format == "WEBP" and max(im.size) <= 1400
    n = hoi.count("/a.jpg")
    assert export_next.tai_anh_ngoai(links[:1], tmp_path) == {links[0]: kq[links[0]]} and hoi.count("/a.jpg") == n, "đã có rồi thì không tải lại"
    assert not list(tmp_path.glob("*.tmp"))


def test_loi_buoc_tai_anh_khong_dung_dua_web_len(trang_khac, tmp_path, monkeypatch, capsys):
    """Máy thiếu thư viện xử lý ảnh, hoặc không ghi được vào kho ảnh: giữ link cũ và nói rõ lý do, không làm hỏng lần đưa web lên."""
    goc, _ = trang_khac
    chan = tmp_path / "tep"; chan.write_text("x")          # kho ảnh nằm dưới một tệp thường → không tạo được thư mục
    assert export_next.tai_anh_ngoai([goc + "/a.jpg"], chan / "uploads") == {}
    monkeypatch.setitem(sys.modules, "nap_anh", None)      # như khi thiếu Pillow: import báo ImportError
    assert export_next.tai_anh_ngoai([goc + "/a.jpg"], tmp_path / "uploads") == {}
    assert capsys.readouterr().out.count("Không tải được ảnh dán bằng link") == 2


def test_nguon_chi_doi_link_anh(server, trang_khac, tmp_path):
    goc, _ = trang_khac
    with urllib.request.urlopen(server["url"] + "/api/products") as r: cu = json.load(r)
    cu["images"] = {cu["products"][0]["id"]: [goc + "/a.jpg", goc + "/b.jpg", "/uploads/x.webp"]}
    with export_next.nguon(server["url"], cu, {goc + "/a.jpg": "/uploads/ngoai-1.webp"}) as api:
        with urllib.request.urlopen(api + "/api/products") as r: moi = json.load(r)
        with urllib.request.urlopen(api + "/api/config") as r: cfg = json.load(r)
    assert moi["images"] == {cu["products"][0]["id"]: ["/uploads/ngoai-1.webp", goc + "/b.jpg", "/uploads/x.webp"]}
    assert moi["products"] == cu["products"]
    with urllib.request.urlopen(server["url"] + "/api/config") as r: assert cfg == json.load(r)


@pytest.mark.skipif(not export_next.available(), reason="chưa cài thư viện Next.js")
def test_web_xuat_ra_tu_chua_anh(server, trang_khac, tmp_path, monkeypatch):
    goc, _ = trang_khac
    monkeypatch.setenv("DATA_DIR", str(server["data"]))

    def goi(duong, d, ck=""):
        q = urllib.request.Request(server["url"] + duong, data=json.dumps(d).encode(), headers={"Content-Type": "application/json", "Cookie": ck})
        with urllib.request.urlopen(q) as r: return r.headers.get("Set-Cookie", "").split(";")[0]
    ck = goi("/api/admin/login", {"password": server["password"]})
    with urllib.request.urlopen(server["url"] + "/api/products") as r: pid = json.load(r)["products"][0]["id"]
    goi("/api/admin/images", {"product_id": pid, "color": "", "urls": [goc + "/a.jpg"]}, ck)
    out = export_next.export(server["url"], str(tmp_path / "dist"), "https://vidu.vn", quiet=True)
    u = json.loads((out / "products.json").read_text(encoding="utf-8"))["images"][pid][0]
    assert u.startswith("/uploads/") and (out / u.lstrip("/")).is_file()
    trang = (out / "san-pham" / pid / "index.html").read_text(encoding="utf-8")
    assert u in trang and goc not in trang, "trang sản phẩm dùng ảnh trên web của shop"
    with urllib.request.urlopen(server["url"] + "/api/products") as r: assert json.load(r)["images"][pid] == [goc + "/a.jpg"], "không sửa dữ liệu trong trang quản trị"
