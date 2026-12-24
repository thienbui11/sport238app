"""Nút tải file Sapo ngay trong trang quản trị (chủ shop yêu cầu 24/12/2026). Mọi dữ liệu ở thư mục tạm, không đưa lên mạng."""
import json, os, shutil, time, urllib.error, urllib.parse, urllib.request

import pytest

from test_nhap_an_toan import COLS, excel
from test_tu_dong import Srv


@pytest.fixture()
def s(tmp_path):
    x = Srv(tmp_path); x.inbox = tmp_path / "inbox"
    yield x
    x.close()


def tai(s, f, ten=None):
    raw = f.read_bytes() if hasattr(f, "read_bytes") else f
    c, b = s.req("/api/admin/file-sapo?ten=" + urllib.parse.quote(ten or f.name), raw=raw, ctype="application/octet-stream")
    return c, json.loads(b)


def it_hang(s):
    """Để 2 SP đang bán: file thử 1 SP không bị coi là giảm bất thường."""
    v = lambda i: [{"id": i, "sku": i, "option1": "M", "option2": "Đỏ", "price": 100000, "inventory_quantity": 2}]
    assert s.post("/api/admin/import", {"products": [{"id": "A1", "title": "Áo cũ 1", "variants": v("A1")}, {"id": "A2", "title": "Áo cũ 2", "variants": v("A2")}]})[0] == 200


def dang_ban(s): return [p["id"] for p in json.loads(s.req("/api/admin/products")[1])["products"] if p["active"]]


def test_tai_len_la_nhap_va_xuat_web(s, tmp_path):
    it_hang(s)
    c, r = tai(s, excel(tmp_path / "danh_sach_san_pham_24.12.xlsx"))
    assert c == 200 and r["ok"]
    e = s.cho_xong()["cuoi"]
    assert e["loai"] == "tai-len" and e["file"] == "danh_sach_san_pham_24.12.xlsx" and e["ketQua"] == "chua-dua-len" and e["tomTat"], e
    assert dang_ban(s) == ["T1"]
    ra = (s.dist / "products.json").read_text(encoding="utf-8")
    assert "Quần áo Thử" in ra and "90000" not in ra, "không lộ giá nhập"
    assert not list(s.inbox.glob("*.xlsx")) and len(list((s.inbox / "da-xu-ly").glob("*.xlsx"))) == 1


def test_file_vua_tai_duoc_uu_tien_hon_file_cu_trong_thu_muc(s, tmp_path):
    """File cũ bị dừng/chưa nhập trong thư mục theo dõi không được lấy lại sau khi đã tải file đúng lên."""
    it_hang(s)
    cu = excel(s.dl / "danh_sach_san_pham_cu.xlsx", [c for c in COLS if c != "PL_Giá nhập"]); t = time.time() - 3600; os.utime(cu, (t, t))
    assert tai(s, excel(tmp_path / "moi.xlsx"))[0] == 200
    assert s.cho_xong()["cuoi"]["file"] == "moi.xlsx"
    s.post("/api/admin/cap-nhat")
    e = s.cho_xong()["cuoi"]
    assert e["file"] == "" and "Không có file Excel mới" in "\n".join(e["log"])
    assert cu.exists()


def test_giam_manh_thi_dung_roi_nhap_neu_dong_y(s, tmp_path):
    assert tai(s, excel(tmp_path / "loc nham.xlsx"))[0] == 200
    e = s.cho_xong()["cuoi"]
    assert e["ketQua"] == "dung" and "giảm mạnh" in e["lyDo"] and s.dang_ban() == 175
    s.post("/api/admin/cap-nhat", {"force": True})
    assert s.cho_xong()["cuoi"]["file"] == "loc nham.xlsx" and s.dang_ban() == 1


def test_file_sai_bao_ro(s, tmp_path):
    assert tai(s, b"khong phai excel", "a.xlsx") == (400, {"error": "not_xlsx"})
    assert tai(s, b"", "a.xlsx") == (400, {"error": "not_xlsx"})
    assert not s.inbox.exists() or not list(s.inbox.glob("*.xlsx"))
    assert tai(s, excel(tmp_path / "thieu.xlsx", [c for c in COLS if c != "PL_Giá bán lẻ"]))[0] == 200
    e = s.cho_xong()["cuoi"]
    assert e["ketQua"] == "loi" and "PL_Giá bán lẻ" in e["lyDo"] and s.dang_ban() == 175


def test_ten_file_la_khong_ghi_ra_ngoai(s, tmp_path):
    it_hang(s)
    assert tai(s, excel(tmp_path / "x.xlsx"), "..\\..\\C:~$sản phẩm*?.XLSX")[0] == 200
    e = s.cho_xong()["cuoi"]
    assert e["ketQua"] == "chua-dua-len" and e["file"].endswith("sản phẩm.xlsx"), e["file"]
    assert not [f for f in tmp_path.glob("*.xlsx") if f.name != "x.xlsx"]


def test_dang_chay_thi_tu_choi_va_can_dang_nhap(s, tmp_path):
    f = excel(tmp_path / "a.xlsx")
    s.post("/api/admin/cap-nhat")
    assert tai(s, f) == (409, {"error": "dang_chay"})
    s.cho_xong()
    assert not s.inbox.exists() or not list(s.inbox.glob("*.xlsx"))
    with pytest.raises(urllib.error.HTTPError) as e:
        urllib.request.urlopen(urllib.request.Request(s.url + "/api/admin/file-sapo?ten=a.xlsx", data=f.read_bytes(), method="POST"))
    assert e.value.code == 401
