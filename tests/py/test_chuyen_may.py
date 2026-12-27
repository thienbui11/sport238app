"""Chuyển máy chính (chủ shop yêu cầu 24/12/2026): đóng gói ở máy cũ, mở gói ở máy mới. Hai "máy" là hai thư mục tạm."""
import json, pathlib, shutil, sqlite3, zipfile

import pytest

import chuyen_may as cm
from conftest import APP

ENV = """PORT=3000
ADMIN_PASSWORD=mat-khau-that
# ghi chú giữ nguyên
TAI_VE=C:\\Users\\Admin\\Desktop\\SPORT 238 - File Sapo
MAU_FILE=*.xlsx
THU_MUC_ANH=C:\\Users\\Admin\\My Drive\\SPORT 238\\Ảnh sản phẩm
INBOX=D:\\inbox
DEPLOY_CMD=npx wrangler pages deploy dist --project-name=sport238 --branch=dev
SITE_URL=https://sport238.pages.dev
"""


def db(app): return sqlite3.connect(app / "data" / "shop.db")


def cai(app):
    c = db(app); r = dict(c.execute("SELECT key,value FROM settings")); c.close(); return r


@pytest.fixture()
def cu(tmp_path):
    """Máy cũ: có dữ liệu, ảnh, bản sao lưu, .env thật; cơ sở dữ liệu đang mở (trang quản trị đang chạy, WAL)."""
    app = tmp_path / "cu" / "sport-shop-app"; d = app / "data"
    (d / "uploads").mkdir(parents=True); (d / "sao-luu").mkdir(); (app / "bao-cao").mkdir()
    (d / "seed-products.json").write_text("{}")
    c = db(app)
    c.executescript("""PRAGMA journal_mode=WAL;CREATE TABLE products(id TEXT,title TEXT,description TEXT,active INTEGER);
      CREATE TABLE images(product_id TEXT,color TEXT,url TEXT);CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT);
      INSERT INTO products VALUES('P1','Áo','Mô tả riêng',1),('P2','Giày','',0);INSERT INTO images VALUES('P1','','/uploads/a1.webp');
      INSERT INTO settings VALUES('_tuDongSapo','true'),('shopName','SPORT 238');""")
    c.commit()
    (d / "uploads" / "a1.webp").write_bytes(b"anh"); (d / "sao-luu" / "shop-20261201-101010-truoc-nhap.db").write_bytes(b"x")
    (d / "last_import.txt").write_text("20/12/2026"); (d / "da-nhap.json").write_text("{}"); (app / "bao-cao" / "cap-nhat-20261201-101010.html").write_text("bc")
    (d / "may-chu.log").write_text("nhật ký", encoding="utf-8")
    (app / ".env").write_text(ENV, encoding="utf-8-sig")        # Notepad có thể lưu kèm BOM
    yield app
    c.close()


@pytest.fixture()
def moi(tmp_path):
    app = tmp_path / "moi" / "sport-shop-app"; (app / "data").mkdir(parents=True)
    (app / "data" / "seed-products.json").write_text("{}")
    home = tmp_path / "moi" / "nha"; (home / "Desktop").mkdir(parents=True)
    return app, home


def mo(goi, moi): return cm.mo_goi(moi[0], goi, home=moi[1], dang_chay=lambda c: False)


def test_chuyen_du_du_lieu(cu, moi, tmp_path):
    goi = cm.dong_goi(cu, tmp_path)
    assert goi.name.startswith("SPORT238-chuyen-may-") and goi.suffix == ".zip"
    r = mo(goi, moi); app, home = moi
    assert r["sp"] == 1 and r["anh"] == 1 and r["thieu_anh"] == 0
    c = db(app); assert c.execute("SELECT description FROM products WHERE id='P1'").fetchone()[0] == "Mô tả riêng"; c.close()
    assert (app / "data/uploads/a1.webp").read_bytes() == b"anh" and (app / "data/last_import.txt").read_text() == "20/12/2026"
    assert (app / "data/sao-luu/shop-20261201-101010-truoc-nhap.db").exists() and (app / "bao-cao/cap-nhat-20261201-101010.html").exists()
    assert not (app / "data/may-chu.log").exists() and (app / "data/seed-products.json").exists()
    assert cai(app)["_tuDongSapo"] == "true", "máy mới giữ tự động như cũ"


def test_env_may_moi_sua_duong_dan(cu, moi, tmp_path):
    (moi[1] / "My Drive" / "SPORT 238" / "Ảnh sản phẩm").mkdir(parents=True)
    r = mo(cm.dong_goi(cu, tmp_path), moi)
    t = (moi[0] / ".env").read_text(encoding="utf-8"); e = cm.doc_env(t)
    assert not t.startswith("\ufeff") and "# ghi chú giữ nguyên" in t
    assert e["ADMIN_PASSWORD"] == "mat-khau-that" and e["DEPLOY_CMD"].startswith("npx wrangler") and e.get("TU_DONG", "") == ""
    assert pathlib.Path(e["TAI_VE"]) == moi[1] / "Desktop" / "SPORT 238 - File Sapo" and pathlib.Path(e["TAI_VE"]).is_dir()
    assert pathlib.Path(e["THU_MUC_ANH"]) == moi[1] / "My Drive" / "SPORT 238" / "Ảnh sản phẩm"
    assert e["INBOX"] == "" and any("npx.cmd wrangler login" in x for x in r["luu_y"])


def test_khong_co_thu_muc_anh_thi_tat_va_bao(cu, moi, tmp_path):
    r = mo(cm.dong_goi(cu, tmp_path), moi)
    assert cm.doc_env((moi[0] / ".env").read_text(encoding="utf-8"))["THU_MUC_ANH"] == "" and any("THU_MUC_ANH" in x for x in r["luu_y"])


def test_may_cu_thanh_may_phu_va_bat_lai_duoc(cu, tmp_path):
    cm.dong_goi(cu, tmp_path)
    e = cm.doc_env((cu / ".env").read_text(encoding="utf-8"))
    assert e["DEPLOY_CMD"] == "" and e["TU_DONG"] == "0" and e["ADMIN_PASSWORD"] == "mat-khau-that"
    assert [cai(cu)[k] for k in ("_tuDongSapo", "_tuDongSua", "_tuDongAnh")] == ["false"] * 3, "máy chủ đang chạy cũng ngừng tự đưa lên ngay"
    with pytest.raises(SystemExit, match="máy phụ"): cm.dong_goi(cu, tmp_path)
    cm.bat_lai(cu)
    assert (cu / ".env").read_text(encoding="utf-8") == ENV and cai(cu) == {"_tuDongSapo": "true", "shopName": "SPORT 238"}


def test_dong_goi_loi_thi_may_cu_giu_nguyen(cu, tmp_path):
    with pytest.raises(OSError): cm.dong_goi(cu, tmp_path / "khong-co")
    assert cm.doc_env((cu / ".env").read_text(encoding="utf-8-sig"))["DEPLOY_CMD"] and cai(cu)["_tuDongSapo"] == "true"


def test_may_moi_da_co_du_lieu_thi_cat_giu(cu, moi, tmp_path):
    app = moi[0]; goi = cm.dong_goi(cu, tmp_path)
    c = db(app); c.executescript("CREATE TABLE t(x);INSERT INTO t VALUES('cũ')"); c.close(); (app / ".env").write_text("ADMIN_PASSWORD=cu")
    mo(goi, moi)
    k = next((app / "data").glob("truoc-chuyen-may-*"))
    c = sqlite3.connect(k / "shop.db"); assert c.execute("SELECT x FROM t").fetchone()[0] == "cũ"; c.close()
    assert (k / "env-cu.txt").read_text() == "ADMIN_PASSWORD=cu"


def test_trang_quan_tri_dang_chay_thi_dung(cu, moi, tmp_path):
    goi = cm.dong_goi(cu, tmp_path)
    with pytest.raises(SystemExit, match="đang chạy"): cm.mo_goi(moi[0], goi, home=moi[1], dang_chay=lambda c: True)
    assert not (moi[0] / "data/shop.db").exists()


def test_goi_sai_hoac_co_tep_la(cu, moi, tmp_path):
    x = tmp_path / "x.zip"
    with zipfile.ZipFile(x, "w") as z: z.writestr("abc.txt", "1")
    with pytest.raises(SystemExit, match="không phải gói"): mo(x, moi)
    x.write_bytes(b"hong")
    with pytest.raises(SystemExit, match="không phải gói"): mo(x, moi)
    goi = cm.dong_goi(cu, tmp_path)
    with zipfile.ZipFile(goi, "a") as z: z.writestr("data/uploads/../../../thoat.txt", "1"); z.writestr("src/server.js", "1")
    mo(goi, moi)
    assert not list(tmp_path.rglob("thoat.txt")) and not (moi[0] / "src").exists()


def test_tim_goi_moi_nhat(tmp_path):
    (tmp_path / "Downloads").mkdir(); (tmp_path / "Desktop").mkdir()
    assert cm.tim_goi(tmp_path) is None
    (tmp_path / "Desktop" / "SPORT238-chuyen-may-20261224-100000.zip").write_bytes(b"")
    b = tmp_path / "Downloads" / "SPORT238-chuyen-may-20261225-100000.zip"; b.write_bytes(b"")
    assert cm.tim_goi(tmp_path) == b


def test_man_hinh_theo_windows_khi_onedrive_doi_cho(tmp_path, monkeypatch):
    """OneDrive hay chuyển màn hình sang OneDrive\\Desktop mà vẫn để lại thư mục Desktop cũ không ai thấy: hỏi Windows trước."""
    that = tmp_path / "OneDrive" / "Máy tính"; that.mkdir(parents=True); (tmp_path / "Desktop").mkdir()
    monkeypatch.setattr(cm, "_man_hinh_windows", lambda: that)
    assert cm.man_hinh() == that
    monkeypatch.setattr(cm.pathlib.Path, "home", classmethod(lambda c: tmp_path))
    g = that / "SPORT238-chuyen-may-20261224-100000.zip"; g.write_bytes(b"")
    assert cm.tim_goi() == g
    monkeypatch.setattr(cm, "_man_hinh_windows", lambda: None)
    assert cm.man_hinh() == tmp_path / "Desktop"


def test_node_cu_thi_dung_truoc_khi_doi_gi(moi, tmp_path, monkeypatch):
    goi = tmp_path / "SPORT238-chuyen-may-20261224-100000.zip"; goi.write_bytes(b"x")
    monkeypatch.setattr(cm.shutil, "which", lambda n: "node")
    monkeypatch.setattr(cm.subprocess, "run", lambda *a, **k: type("R", (), {"stdout": "v22.12.0\n", "returncode": 0})())
    with pytest.raises(SystemExit, match="22.13 trở lên.*v22.12.0"): cm.cai_dat(moi[0], goi)
    assert json.loads((APP / "package.json").read_text(encoding="utf-8"))["engines"]["node"] == ">=22.13"


def test_tep_bat_chi_dung_ascii():
    for n in ("dong-goi-chuyen-may.bat", "cai-dat-may-chinh.bat"): (APP / n).read_bytes().decode("ascii")
