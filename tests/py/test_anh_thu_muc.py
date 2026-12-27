"""Tự nạp ảnh từ thư mục chung (Google Drive) – chủ shop duyệt 24/12/2026.
Dữ liệu, thư mục ảnh đều ở thư mục tạm; không đưa lên mạng."""
import json, shutil, time

import pytest
from PIL import Image

import nap_anh_thu_muc as tm
import nhap_an_toan as an
from conftest import PASSWORD
from test_tu_dong import Srv


def anh(path, mau=(200, 30, 40)):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", (300, 200), mau).save(path, "JPEG")


def cho(dk, giay=20):
    het = time.time() + giay
    while time.time() < het:
        r = dk()
        if r: return r
        time.sleep(0.1)
    raise AssertionError("chờ quá lâu")


def sp(s):
    """(SP một màu, SP nhiều màu, màu của biến thể đầu)."""
    ds = json.loads(s.req("/api/admin/products")[1])["products"]
    mau = lambda p: {v["option2"] for v in p["variants"]}
    return next(p for p in ds if len(mau(p)) == 1), next(p for p in ds if len(mau(p)) > 1)


def images(s): return json.loads(s.req("/api/admin/products")[1])["images"]


@pytest.fixture()
def s(tmp_path):
    """Máy chủ KHÔNG theo dõi thư mục ảnh: thử riêng công cụ."""
    x = Srv(tmp_path); x.anh = tmp_path / "Ảnh sản phẩm"; x.anh.mkdir()
    x.nap = lambda: tm.chay(x.anh, x.data, x.url, PASSWORD)
    yield x
    x.close()


@pytest.fixture()
def bat(tmp_path):
    """Máy chủ có theo dõi thư mục ảnh, quét nhanh."""
    d = tmp_path / "Ảnh sản phẩm"; d.mkdir()
    x = Srv(tmp_path, TU_DONG=1, TU_DONG_MS=200, TU_DONG_CHO_MS=600000, TAI_VE="khong", THU_MUC_ANH=d); x.anh = d
    yield x
    x.close()


def tt(s): return s.get("/api/admin/cap-nhat")[1]["anh"]


def test_nap_dung_cho_giu_anh_cu_va_tep_goc(s):
    mot, nhieu = sp(s)
    s.post("/api/admin/images", {"product_id": mot["id"], "color": "", "urls": ["https://example.com/cu.jpg"]})
    v = nhieu["variants"][0]
    anh(s.anh / f"{mot['variants'][0]['sku']}.jpg")
    anh(s.anh / "Áo" / f"{v['sku']}-1.jpg", (0, 90, 200))
    anh(s.anh / "IMG_2231.jpg", (9, 9, 9))
    (s.anh / f"{v['sku']}-2.jpg").write_bytes(b"hong")
    (s.anh / "anh.heic").write_bytes(b"x")
    for rac in ("desktop.ini", "Thumbs.db", ".DS_Store", ".tmp.driveupload/abc.jpg"):
        (s.anh / rac).parent.mkdir(exist_ok=True); (s.anh / rac).write_bytes(b"x")
    truoc = {p: p.read_bytes() for p in s.anh.rglob("*") if p.is_file()}
    r = s.nap()
    im = images(s)
    assert im[mot["id"]][0] == "https://example.com/cu.jpg" and len(im[mot["id"]]) == 2
    assert len(im[f"{nhieu['id']}:{v['option2']}"]) == 1
    assert r["moi"] == 2 and r["saiTen"] == ["IMG_2231.jpg"] and not r["thuLai"]
    assert sorted(x[0] for x in r["loi"]) == sorted(["anh.heic", f"{v['sku']}-2.jpg"])
    assert {p: p.read_bytes() for p in s.anh.rglob("*") if p.is_file()} == truoc
    assert s.nap()["moi"] == 0 and images(s) == im


def test_anh_da_bo_trong_quan_tri_khong_tu_quay_lai(s):
    mot, _ = sp(s)
    anh(s.anh / f"{mot['variants'][0]['sku']}.jpg"); s.nap()
    s.post("/api/admin/images", {"product_id": mot["id"], "color": "", "urls": []})
    assert s.nap()["moi"] == 0 and mot["id"] not in images(s)
    anh(s.anh / f"{mot['variants'][0]['sku']}.jpg", (1, 200, 1))        # thay tệp bằng ảnh khác: ảnh mới, nạp
    assert s.nap()["moi"] == 1 and len(images(s)[mot["id"]]) == 1


def test_cung_mot_anh_cho_hai_san_pham(s):
    mot, nhieu = sp(s)
    a, b = mot["variants"][0]["sku"], nhieu["variants"][0]["sku"]
    anh(s.anh / f"{a}.jpg"); shutil.copy(s.anh / f"{a}.jpg", s.anh / f"{b}.jpg"); shutil.copy(s.anh / f"{a}.jpg", s.anh / f"{a} (1).jpg")
    assert s.nap()["moi"] == 2, "mỗi sản phẩm một ảnh, bản chép trùng của cùng SP thì bỏ"


def test_khong_doc_duoc_tep_thi_hen_thu_lai(s, monkeypatch):
    mot, _ = sp(s)
    anh(s.anh / f"{mot['variants'][0]['sku']}.jpg")
    goc = tm.doc_tep
    def loi(f): raise OSError("Drive chưa tải xong")
    monkeypatch.setattr(tm, "doc_tep", loi)
    r = s.nap()
    assert r["thuLai"] and r["moi"] == 0 and r["loi"]
    monkeypatch.setattr(tm, "doc_tep", goc)
    r = s.nap()
    assert r["moi"] == 1 and not r["thuLai"] and not r["loi"]


def test_anh_sua_trong_quan_tri_luc_dang_nap_khong_mat(s, monkeypatch):
    mot, _ = sp(s)
    anh(s.anh / f"{mot['variants'][0]['sku']}.jpg")
    goc = tm.to_webp
    def cham(f):
        s.post("/api/admin/images", {"product_id": mot["id"], "color": "", "urls": ["https://example.com/vua-them.jpg"]})
        return goc(f)
    monkeypatch.setattr(tm, "to_webp", cham)
    s.nap()
    im = images(s)[mot["id"]]
    assert im[0] == "https://example.com/vua-them.jpg" and len(im) == 2


def test_khong_dat_thu_muc_thi_tat(tmp_path):
    x = Srv(tmp_path)
    try: assert tt(x) is None
    finally: x.close()


def test_tu_nap_sua_ten_thi_het_bao(bat):
    mot, _ = sp(bat); sku = mot["variants"][0]["sku"]
    anh(bat.anh / "ao moi.jpg")
    r = cho(lambda: tt(bat)["saiTen"] and tt(bat))
    assert r["saiTen"] == ["ao moi.jpg"] and r["thuMuc"] == str(bat.anh) and r["co"] and r["bat"]
    (bat.anh / "ao moi.jpg").rename(bat.anh / f"{sku}.jpg")
    cho(lambda: images(bat).get(mot["id"]))
    r = cho(lambda: not tt(bat)["saiTen"] and tt(bat))
    assert r["tong"] == 1
    assert bat.get("/api/admin/cap-nhat")[1]["cho"]["luc"] > 0, "có hẹn giờ đưa ảnh lên web"


def test_tat_cong_tac_thi_khong_nap_bat_lai_thi_nap(bat):
    mot, _ = sp(bat)
    assert bat.post("/api/admin/cap-nhat/cai-dat", {"anh": False})[1]["anh"] is False
    anh(bat.anh / f"{mot['variants'][0]['sku']}.jpg")
    time.sleep(2)
    assert mot["id"] not in images(bat)
    bat.post("/api/admin/cap-nhat/cai-dat", {"anh": True})
    cho(lambda: images(bat).get(mot["id"]))


def test_anh_den_truoc_ma_moi(bat):
    ds = json.loads((bat.data / "seed-products.json").read_text(encoding="utf-8"))["products"]
    anh(bat.anh / "PVNMOI1.jpg")
    cho(lambda: tt(bat)["saiTen"] == ["PVNMOI1.jpg"])
    moi = {"id": "PVNMOI1", "title": "Áo mới", "variants": [{"id": "PVNMOI1", "sku": "PVNMOI1", "option1": "M", "option2": "Đỏ", "price": 100000, "inventory_quantity": 2}]}
    assert bat.post("/api/admin/import", {"products": ds + [moi]})[0] == 200
    cho(lambda: images(bat).get("PVNMOI1"))
    cho(lambda: tt(bat)["saiTen"] == [])


def test_quay_lai_ban_cu_thi_nap_lai_anh_bi_mat(bat):
    mot, nhieu = sp(bat); a = mot["variants"][0]["sku"]; v = nhieu["variants"][0]; k = f"{nhieu['id']}:{v['option2']}"
    bk = an.sao_luu(bat.data)
    anh(bat.anh / f"{a}.jpg"); anh(bat.anh / f"{v['sku']}.jpg", (3, 3, 200))
    cho(lambda: images(bat).get(mot["id"]) and images(bat).get(k)); cho(lambda: not tt(bat)["dangChay"])
    bat.post("/api/admin/images", {"product_id": nhieu["id"], "color": v["option2"], "urls": []})     # chủ shop đã bỏ ảnh này
    assert bat.post("/api/admin/khoi-phuc", {"ten": bk.name})[0] == 200
    cho(lambda: images(bat).get(mot["id"]))
    cho(lambda: not tt(bat)["dangChay"]); time.sleep(1)
    assert k not in images(bat), "ảnh chủ shop đã bỏ thì vẫn bỏ"


def test_mat_thu_muc_bao_ro(bat):
    bat.anh.rename(bat.anh.with_name("doi ten"))
    assert tt(bat)["co"] is False
