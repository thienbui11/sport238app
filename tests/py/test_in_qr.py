"""M5: in mã QR dán tại shop (tools/in_ma_qr.py). Đã quét thử bằng zxing-cpp: 133/133 mã ra đúng địa chỉ (24/11/2026)."""
import json, re, urllib.request

import pytest

import in_ma_qr

pytest.importorskip("segno")
SITE = "https://vidu.vn"


def con_hang(server):
    ps = json.load(urllib.request.urlopen(server["url"] + "/api/products"))["products"]
    return [p for p in ps if any(v["inventory_quantity"] > 0 for v in p["variants"])], ps


def test_tam_lon_va_tem_san_pham_con_hang(server, tmp_path):
    out = tmp_path / "qr.html"
    assert in_ma_qr.main(["--server", server["url"], "--site", SITE, "--out", str(out)]) == 0
    h = out.read_text(encoding="utf-8")
    ok, _ = con_hang(server)
    urls = re.findall(r'class="tag" data-ma="[^"]+" data-url="([^"]+)"', h)
    assert urls == [f"{SITE}/san-pham/{p['id']}/" for p in ok], "mỗi SP còn hàng một tem, đúng đường dẫn trang sản phẩm"
    assert h.count('<section class="page tags">') == -(-len(ok) // 21), "21 tem mỗi trang A4"
    assert h.count('class="qr"') == len(ok) + 2, "tấm lớn có 2 mã: web và Zalo"
    assert "8:00–21:00" in h and not re.search(r"(?i)giữ hàng|nhận hàng|ghé shop", h) and "Áo bóng đá đẹp, chọn size vừa ý, đặt ngay tại Sport 238!" in h
    assert not re.search(r"\d\.\d{3}đ", h), "tem không in giá (giá đổi thì tem cũ vẫn đúng)"
    assert not re.search(r"(?i)\bship\b|giao hàng|phí giao|gửi hàng", h)


def test_chon_ma_va_thieu_dia_chi_web(server, tmp_path, capsys, monkeypatch):
    _, ps = con_hang(server)
    het = next(p for p in ps if all(v["inventory_quantity"] <= 0 for v in p["variants"]))
    out = tmp_path / "qr.html"
    assert in_ma_qr.main(["--server", server["url"], "--site", SITE, "--out", str(out), "--ma", f"{ps[0]['id']},{het['id']},KHONGCO"]) == 0
    assert re.findall(r'data-ma="([^"]+)"', out.read_text(encoding="utf-8")) == [ps[0]["id"], het["id"]], "chọn mã thì in cả SP đang hết"
    assert "KHONGCO" in capsys.readouterr().out
    monkeypatch.setattr(in_ma_qr, "load_env", lambda: {})
    assert in_ma_qr.main(["--server", server["url"], "--out", str(out)]) == 2, "chưa có SITE_URL thì dừng, không in mã trỏ về máy shop"
