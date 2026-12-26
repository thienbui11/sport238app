#!/usr/bin/env python3
"""Xuất WEB TĨNH bằng bản Next.js (sport-shop-next/frontend): mỗi sản phẩm có trang riêng /san-pham/<MÃ>/
(tiêu đề, mô tả, ảnh khi chia sẻ Zalo/Facebook, dữ liệu cho Google), kèm sitemap.xml khi có địa chỉ web thật.

Dữ liệu lấy lúc build từ trang quản trị đang chạy (giống export_static.py), nên KHÔNG bao giờ có giá nhập, giá vốn.
Cách dùng:  python tools/export_next.py [--server http://localhost:3000] [--out dist] [--site-url https://ten-mien.vn] [--updated 24/11/2026]
Cần: Node.js và thư mục sport-shop-next/frontend/node_modules (chạy "npm install" một lần trong thư mục đó).
Lần build cần mạng để tải phông chữ Be Vietnam Pro; mất mạng thì công cụ báo lỗi (cập nhật hằng ngày sẽ tự dùng bản HTML dự phòng)."""
import argparse, concurrent.futures, contextlib, datetime, hashlib, http.server, io, json, os, pathlib, shutil, subprocess, sys, threading, urllib.parse, urllib.request

APP = pathlib.Path(__file__).resolve().parent.parent
FRONT = APP.parent / "sport-shop-next" / "frontend"
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from export_static import HEADERS  # noqa: E402

PUBLIC_VARIANT_KEYS = {"id", "sku", "option1", "option2", "price", "inventory_quantity"}


def available():
    """Có đủ điều kiện để xuất bằng Next.js không (đã cài thư viện)."""
    return (FRONT / "node_modules" / "next").is_dir() and shutil.which("npm") is not None


def check_public(products_json):
    """Chặn lộ dữ liệu nội bộ: mỗi phiên bản chỉ được có các trường công khai."""
    d = json.loads(products_json.read_text(encoding="utf-8"))
    for p in d.get("products", []):
        for v in p.get("variants", []):
            extra = set(v) - PUBLIC_VARIANT_KEYS
            if extra:
                raise SystemExit(f"products.json có trường không được công khai: {sorted(extra)}")
    low = products_json.read_text(encoding="utf-8").lower()
    for bad in ("giá nhập", "giá vốn", "giá buôn", "cost_price", "costprice"):
        if bad in low:
            raise SystemExit(f"products.json có chữ '{bad}', dừng xuất web")
    return d


def phang_rsc(out):
    """Next.js 16 xuất tệp tải trước trang dạng thư mục (__next.dat-doi/__PAGE__.txt) nhưng trình duyệt lại hỏi tên có dấu chấm
    (__next.dat-doi.__PAGE__.txt) → lỗi 404, bấm link không tải trước được. Chép thêm một bản đúng tên trình duyệt hỏi."""
    n = 0
    for d in [x for x in out.rglob("__next.*") if x.is_dir() and not x.parent.name.startswith("__next.")]:
        for f in d.rglob("*"):
            if f.is_file():
                flat = d.parent / ".".join([d.name, *f.relative_to(d).parts])
                if not flat.exists():
                    shutil.copy(f, flat); n += 1
    return n


def tai_anh_ngoai(links, kho):
    """Ảnh dán bằng link trang khác (trang quản trị cho phép): tải một bản vào kho ảnh của shop, đổi sang WebP như ảnh nạp thường.
    Nhờ vậy khách chép/gửi được hình thật (trình duyệt cấm đọc ảnh của trang khác) và ảnh không mất khi trang kia xóa.
    Trả về {link: "/uploads/…"}; link nào không tải được thì không có trong kết quả (web vẫn dùng link cũ)."""
    if not links:
        return {}
    try:
        from nap_anh import to_webp
        kho.mkdir(parents=True, exist_ok=True)
    except (ImportError, OSError) as e:   # thiếu thư viện Pillow, không ghi được thư mục: chỉ bỏ bước này, web vẫn phải lên được
        print(f"Không tải được ảnh dán bằng link về máy ({e}).")
        return {}

    def mot(u):
        f = kho / ("ngoai-" + hashlib.sha256(u.encode()).hexdigest()[:20] + ".webp")
        try:
            if not f.is_file():
                q = urllib.request.Request(urllib.parse.quote(u, safe=":/?#[]@!$&'()*+,;=%~"), headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(q, timeout=10) as r:
                    data, _ = to_webp(io.BytesIO(r.read(20_000_000)))
                tam = f.with_suffix(".tmp"); tam.write_bytes(data); tam.replace(f)
            return [(u, "/uploads/" + f.name)]
        except Exception:   # mất mạng, trang chặn, không phải ảnh… → giữ link cũ, không dừng xuất web
            return []
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        return dict(x for kq in ex.map(mot, sorted(set(links))) for x in kq)


@contextlib.contextmanager
def nguon(server, sp, thay):
    """Địa chỉ dữ liệu cho Next.js lúc build: y như trang quản trị, riêng link ảnh ngoài đổi thành ảnh trên web của shop.
    Chỉ mở trên máy này trong lúc build; không sửa dữ liệu trong trang quản trị."""
    if not thay:
        yield server
        return
    moi = dict(sp, images={k: [thay.get(u, u) for u in v] for k, v in sp.get("images", {}).items()})
    than = json.dumps(moi, ensure_ascii=False).encode()

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a): pass

        def do_GET(self):
            try:
                if self.path.split("?")[0] == "/api/products": ma, b = 200, than
                else:
                    with urllib.request.urlopen(server + self.path, timeout=30) as r: ma, b = r.status, r.read()
            except OSError: ma, b = 502, b"{}"
            self.send_response(ma); self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    try: yield f"http://127.0.0.1:{s.server_port}"
    finally: s.shutdown(); s.server_close()


def export(server="http://localhost:3000", out="dist", site_url="", updated=None, quiet=False):
    server = server.rstrip("/")
    out = pathlib.Path(out) if pathlib.Path(out).is_absolute() else APP / out
    if not available():
        raise SystemExit("Chưa cài thư viện cho bản Next.js: mở sport-shop-next/frontend và chạy 'npm install'.")
    with urllib.request.urlopen(server + "/api/products", timeout=30) as r:
        sp = json.load(r)
    if not sp.get("products"):
        raise SystemExit("Không có sản phẩm nào để xuất. Hãy nhập dữ liệu từ Sapo vào trang quản trị trước.")
    up_src = pathlib.Path(os.environ.get("DATA_DIR") or APP / "data") / "uploads"
    ngoai = {u for v in sp.get("images", {}).values() for u in v if u.startswith(("http://", "https://"))}
    thay = tai_anh_ngoai(ngoai, up_src)
    if len(thay) < len(ngoai):
        print(f"{len(ngoai) - len(thay)} ảnh dán bằng link trang khác chưa tải về được, web vẫn dùng link cũ.")
    env = dict(os.environ, XUAT_TINH="1", SITE_URL=(site_url or "").rstrip("/"),
               CAP_NHAT_NGAY=updated or datetime.date.today().strftime("%d/%m/%Y"), NEXT_TELEMETRY_DISABLED="1")
    shutil.rmtree(FRONT / ".next", ignore_errors=True)   # tránh lẫn bản build cũ
    shutil.rmtree(FRONT / "out", ignore_errors=True)
    t = datetime.datetime.now()
    with nguon(server, sp, thay) as api:
        r = subprocess.run("npm run build", cwd=FRONT, env=dict(env, API_URL=api), shell=True, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise SystemExit("Build Next.js thất bại:\n" + (r.stdout + r.stderr)[-3000:])
    src = FRONT / "out"
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(src, out)
    shutil.rmtree(out / "admin", ignore_errors=True)       # trang quản trị KHÔNG đưa lên mạng
    phang_rsc(out)
    data = check_public(out / "products.json")
    (out / "_headers").write_text(HEADERS + "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n", encoding="utf-8")
    # đếm lượt truy cập: chỉ /api/luot chạy mã trên Cloudflare, các trang vẫn là tệp tĩnh (không tốn lượt chạy mã)
    shutil.copy(APP / "tools" / "cloudflare" / "_worker.js", out / "_worker.js")
    (out / "_routes.json").write_text(json.dumps({"version": 1, "include": ["/api/luot"], "exclude": []}), encoding="utf-8")
    # chép ảnh sản phẩm đang dùng
    (out / "uploads").mkdir(exist_ok=True)
    n_img = 0
    for urls in data.get("images", {}).values():
        for u in urls:
            f = up_src / u[len("/uploads/"):] if u.startswith("/uploads/") else None
            if f and f.is_file():
                shutil.copy(f, out / "uploads" / f.name)
                n_img += 1
    if not quiet:
        size = sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
        print(f"Đã xuất web tĩnh (Next.js) vào {out}: {len(data['products'])} sản phẩm, {n_img} ảnh, "
              f"{size / 1024 / 1024:.1f} MB, build {(datetime.datetime.now() - t).seconds} giây.")
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--server", default="http://localhost:3000"); ap.add_argument("--out", default="dist")
    ap.add_argument("--site-url", default=""); ap.add_argument("--updated", default=None)
    a = ap.parse_args()
    export(a.server, a.out, a.site_url, a.updated)
