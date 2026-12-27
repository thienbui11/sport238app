"""Q1–Q3, Q5, Q7 (chủ shop duyệt 26/11/2026): cập nhật web ngay trong trang quản trị, tự cập nhật khi có file Sapo mới,
sửa xong tự đưa lên, lịch sử + quay lại bản sao lưu, địa chỉ mở bằng điện thoại. Máy chủ Node riêng, mọi dữ liệu ở thư mục tạm,
KHÔNG đưa lên mạng (DEPLOY_CMD để trống), không đụng thư mục Tải về thật."""
import hashlib, json, os, pathlib, shutil, sqlite3, subprocess, sys, time, urllib.error, urllib.request

import pandas as pd
import pytest

import nhap_an_toan as an
from conftest import APP, PASSWORD, free_port

REAL = pathlib.Path.home() / "Downloads" / "danh_sach_san_pham_14.11.2026_7dcf063c851a56535e5688c4e0180807.xlsx"
need_real = pytest.mark.skipif(not REAL.exists(), reason="không có file Excel thật 14/11 trong Tải về")


class Srv:
    def __init__(self, tmp, **extra):
        self.tmp = tmp
        self.data, self.dl, self.dist, self.bc = tmp / "data", tmp / "dl", tmp / "dist", tmp / "bc"
        for d in (self.data, self.dl): d.mkdir(exist_ok=True)
        shutil.copy(APP / "data" / "seed-products.json", self.data)
        self.port = free_port(); self.url = f"http://127.0.0.1:{self.port}"
        env = dict(os.environ, DATA_DIR=str(self.data), PORT=str(self.port), ADMIN_PASSWORD=PASSWORD, TAI_VE=str(self.dl), INBOX=str(tmp / "inbox"),
                   XUAT_WEB="html", THU_MUC_XUAT=str(self.dist), BAO_CAO=str(self.bc), DEPLOY_CMD="", SITE_URL="", NHAT_KY=str(tmp / "nhat-ky.log"),
                   TU_DONG="0", PYTHON=sys.executable)
        env.update({k: str(v) for k, v in extra.items()})
        self.p = subprocess.Popen(["node", "--disable-warning=ExperimentalWarning", "src/server.js"], cwd=APP, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try: urllib.request.urlopen(self.url + "/api/config", timeout=1); break
            except OSError: time.sleep(0.1)
        r = urllib.request.urlopen(urllib.request.Request(self.url + "/api/admin/login", data=json.dumps({"password": PASSWORD}).encode(), headers={"Content-Type": "application/json"}))
        self.ck = r.headers["Set-Cookie"].split(";")[0]

    def req(self, path, obj=None, method=None, raw=None, ctype="application/json"):
        data = raw if raw is not None else (json.dumps(obj).encode() if obj is not None else None)
        r = urllib.request.Request(self.url + path, data=data, method=method, headers={"Cookie": self.ck, "Content-Type": ctype})
        try:
            with urllib.request.urlopen(r, timeout=60) as x: return x.status, x.read()
        except urllib.error.HTTPError as e: return e.code, e.read()

    def get(self, path): c, b = self.req(path); return c, (json.loads(b) if b[:1] in (b"{", b"[") else b)
    def post(self, path, obj=None): c, b = self.req(path, obj or {}); return c, json.loads(b)

    def cho_xong(self, toi_da=300):
        for _ in range(toi_da * 5):
            st = self.get("/api/admin/cap-nhat")[1]
            if not st["chay"]: return st
            time.sleep(0.2)
        raise AssertionError("cập nhật chạy quá lâu")

    def dang_ban(self):
        c = sqlite3.connect(self.data / "shop.db"); n = c.execute("SELECT COUNT(*) FROM products WHERE active=1").fetchone()[0]; c.close(); return n

    def close(self): self.p.terminate(); self.p.wait(10)


@pytest.fixture()
def srv(tmp_path):
    s = Srv(tmp_path); yield s; s.close()


def test_cap_nhat_khong_co_file_moi_chi_xuat_web(srv):
    c, r = srv.post("/api/admin/cap-nhat")
    assert c == 200 and r["ok"]
    assert srv.post("/api/admin/cap-nhat")[0] == 409, "đang chạy thì không chạy chồng"
    st = srv.cho_xong()
    assert st["cuoi"]["ketQua"] == "chua-dua-len" and not st["coDuaLen"], "chưa đặt DEPLOY_CMD: báo chưa đưa lên mạng"
    assert "Không có file Excel mới" in "\n".join(st["cuoi"]["log"]) and (srv.dist / "index.html").exists()
    assert srv.get("/api/admin/lich-su")[1]["lichSu"][0]["ten"].startswith("Cập nhật web")


@need_real
def test_cap_nhat_nhap_file_sapo_va_bao_cao(srv):
    shutil.copy(REAL, srv.dl / REAL.name)
    srv.post("/api/admin/cap-nhat"); e = srv.cho_xong()["cuoi"]
    assert e["ketQua"] == "chua-dua-len" and e["file"] == REAL.name and e["tomTat"].startswith("0 SP mới")
    st = srv.get("/api/admin/cap-nhat")[1]
    assert st["cho"] is None, "bước nhập của chính lần cập nhật không bị tính là 'có thay đổi chưa lên web'"
    assert not any("Warning" in l for l in e["log"]), "nhật ký không có cảnh báo kỹ thuật"
    c, h = srv.get("/api/admin/bao-cao/" + e["baoCao"])
    assert c == 200 and "Báo cáo cập nhật hàng" in h.decode("utf-8")
    assert srv.get("/api/admin/bao-cao/..%2F..%2F.env")[0] == 404 and srv.get("/api/admin/bao-cao/abc.html")[0] == 404
    assert any("Trước khi nhập" in b["loai"] for b in srv.get("/api/admin/lich-su")[1]["saoLuu"])


@need_real
def test_file_thieu_dung_lai_roi_nhap_du(srv):
    df = pd.read_excel(REAL); df.head(len(df) // 3).to_excel(srv.dl / "danh_sach_san_pham_thieu.xlsx", index=False)
    srv.post("/api/admin/cap-nhat"); e = srv.cho_xong()["cuoi"]
    assert e["ketQua"] == "dung" and "giảm mạnh" in e["lyDo"] and srv.dang_ban() == 175
    srv.post("/api/admin/cap-nhat", {"force": True}); e = srv.cho_xong()["cuoi"]
    assert e["ketQua"] == "chua-dua-len" and "nhập dù" in e["ten"] and srv.dang_ban() < 175


@need_real
def test_tu_dong_khi_co_file_sapo_moi(tmp_path):
    s = Srv(tmp_path, TU_DONG=1, TU_DONG_MS=300)
    try:
        assert s.get("/api/admin/cap-nhat")[1]["caiDat"] == {"sapo": True, "sua": True, "anh": True}
        shutil.copy(REAL, s.dl / REAL.name); os.utime(s.dl / REAL.name)      # vừa "tải về"
        for _ in range(600):
            ls = s.get("/api/admin/lich-su")[1]["lichSu"]
            if ls and not s.get("/api/admin/cap-nhat")[1]["chay"]: break
            time.sleep(0.2)
        assert ls[0]["loai"] == "tu-dong" and ls[0]["ketQua"] == "chua-dua-len" and ls[0]["file"] == REAL.name
        time.sleep(2)
        assert len(s.get("/api/admin/lich-su")[1]["lichSu"]) == 1, "file đã nhập thì không tự chạy lại"
        s.post("/api/admin/cap-nhat/cai-dat", {"sapo": False})
        assert s.get("/api/admin/cap-nhat")[1]["caiDat"]["sapo"] is False
    finally:
        s.close()


def test_sua_xong_tu_dua_len(tmp_path):
    s = Srv(tmp_path, TU_DONG=1, TU_DONG_CHO_MS=1500, TAI_VE="khong")
    try:
        p = json.loads(s.req("/api/admin/products")[1])["products"][0]
        info = {"display_title": "", "description": "Vải thun lạnh – tự lên web", "hidden": False, "featured": False, "category": ""}
        assert s.req("/api/admin/products/" + p["id"], info, method="PUT")[0] == 200
        st = s.get("/api/admin/cap-nhat")[1]
        assert st["cho"] and st["cho"]["luc"] > time.time() * 1000, "có hẹn giờ đưa lên"
        for _ in range(100):
            ls = s.get("/api/admin/lich-su")[1]["lichSu"]
            if ls: break
            time.sleep(0.2)
        st = s.cho_xong()
        assert st["cuoi"]["loai"] == "web" and st["cho"] is None
        d = json.loads((s.dist / "products.json").read_text(encoding="utf-8"))
        assert next(x for x in d["products"] if x["id"] == p["id"])["description"] == "Vải thun lạnh – tự lên web"
    finally:
        s.close()


def test_tat_tu_dong_thi_chi_ghi_nhan(srv):
    p = json.loads(srv.req("/api/admin/products")[1])["products"][0]
    srv.req("/api/admin/products/" + p["id"], {"description": "x", "hidden": False, "featured": False, "category": "", "display_title": ""}, method="PUT")
    st = srv.get("/api/admin/cap-nhat")[1]
    assert st["caiDat"]["sua"] is False and st["cho"] == {"luc": 0} and not st["chay"], "dữ liệu thử: tắt tự động, chỉ báo 'có thay đổi chưa lên web'"


def test_khoi_phuc_ngay_khi_dang_chay(srv):
    pid = json.loads(srv.req("/api/admin/products")[1])["products"][0]["id"]
    bk = an.sao_luu(srv.data)
    srv.req("/api/admin/products/" + pid, {"description": "sửa nhầm", "hidden": True, "featured": False, "category": "", "display_title": ""}, method="PUT")
    ds = srv.get("/api/admin/lich-su")[1]["saoLuu"]
    assert ds[0]["ten"] == bk.name and ds[0]["soSp"] == 175
    assert srv.post("/api/admin/khoi-phuc", {"ten": "../shop.db"})[0] == 404 and srv.post("/api/admin/khoi-phuc", {"ten": "shop-20990101-000000-x.db"})[0] == 404
    c, r = srv.post("/api/admin/khoi-phuc", {"ten": bk.name})
    assert c == 200 and "truoc-khoi-phuc" in r["truoc"]
    p = next(x for x in json.loads(srv.req("/api/admin/products")[1])["products"] if x["id"] == pid)
    assert p["description"] == "" and p["hidden"] is False, "dữ liệu về như lúc sao lưu"
    con = sqlite3.connect(srv.data / "sao-luu" / r["truoc"])
    assert con.execute("SELECT description FROM products WHERE id=?", (pid,)).fetchone()[0] == "sửa nhầm"; con.close()
    assert srv.get("/api/admin/lich-su")[1]["lichSu"][0]["loai"] == "khoi-phuc"
    assert len(json.load(urllib.request.urlopen(srv.url + "/api/products"))["products"]) == 175, "web vẫn chạy bình thường"


def test_anh_trung_noi_dung_dung_lai_tep_cu(srv):
    from PIL import Image
    import io
    b = io.BytesIO(); Image.new("RGB", (50, 40), (200, 10, 30)).save(b, "PNG")
    u1 = json.loads(srv.req("/api/admin/upload", raw=b.getvalue(), ctype="application/octet-stream")[1])["url"]
    u2 = json.loads(srv.req("/api/admin/upload", raw=b.getvalue(), ctype="application/octet-stream")[1])["url"]
    assert u1 == u2 and u1.endswith(".png") and len(list((srv.data / "uploads").iterdir())) == 1


def test_mo_bang_dien_thoai(srv):
    r = srv.get("/api/admin/mang")[1]
    assert all(u.startswith("http://") and u.endswith(f":{srv.port}/admin") for u in r["urls"])
    if r["urls"]:
        assert r["qr"] is None or r["qr"].startswith("<svg")
        ip = r["urls"][0].split("//")[1].split(":")[0]
        assert urllib.request.urlopen(f"http://{ip}:{srv.port}/api/config", timeout=5).status == 200, "máy chủ nghe được từ mạng Wi-Fi"
    anon = urllib.request.Request(srv.url + "/api/admin/cap-nhat")
    with pytest.raises(urllib.error.HTTPError) as e: urllib.request.urlopen(anon)
    assert e.value.code == 401, "chưa đăng nhập thì không xem/chạy được"


@need_real
def test_thu_muc_rieng_nhan_moi_file_excel(tmp_path):
    """Thư mục riêng ngoài màn hình (TAI_VE + MAU_FILE=*.xlsx): bỏ file Sapo đã đổi tên, xuất từ mấy ngày trước vẫn tự cập nhật."""
    s = Srv(tmp_path, TU_DONG=1, TU_DONG_MS=300, MAU_FILE="*.xlsx")
    try:
        f = s.dl / "sapo thang 11.xlsx"; shutil.copy(REAL, f)
        cu = time.time() - 3 * 86400; os.utime(f, (cu, cu))
        (s.dl / "ghi chu.txt").write_text("không phải Excel", encoding="utf-8")
        for _ in range(600):
            ls = s.get("/api/admin/lich-su")[1]["lichSu"]
            if ls and not s.get("/api/admin/cap-nhat")[1]["chay"]: break
            time.sleep(0.2)
        assert ls and ls[0]["loai"] == "tu-dong" and ls[0]["file"] == f.name and ls[0]["ketQua"] == "chua-dua-len"
        assert f.exists(), "file trong thư mục giữ nguyên"
    finally:
        s.close()
