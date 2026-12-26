"""Kiểm thử bước xuất web của nút cập nhật hằng ngày: Next.js là bản chính, lỗi thì tự dùng bản HTML dự phòng."""
import json

import pytest

import daily_update
import export_next


def test_luon_dung_html_khi_dat_xuat_web_html(server, tmp_path):
    out, kind = daily_update.xuat_web({"XUAT_WEB": "html"}, server["url"], "24/11/2026", out=str(tmp_path / "dist"))
    assert kind == "HTML" and (out / "index.html").exists() and not (out / "_next").exists()


def test_next_loi_thi_dung_html(server, tmp_path, monkeypatch):
    def hong(*a, **k):
        raise SystemExit("Build Next.js thất bại: giả lập mất mạng")
    monkeypatch.setattr(export_next, "available", lambda: True)
    monkeypatch.setattr(export_next, "export", hong)
    out, kind = daily_update.xuat_web({}, server["url"], "24/11/2026", out=str(tmp_path / "dist"))
    assert kind == "HTML" and (out / "products.json").exists()


@pytest.mark.skipif(not export_next.available(), reason="chưa cài thư viện Next.js")
def test_next_la_ban_chinh(server, tmp_path, monkeypatch):
    # M12: link hồ sơ Google Maps và link nhận đánh giá đặt trong .env → nút Chỉ đường, "Đánh giá shop trên Google", JSON-LD
    for k in ("GOOGLE_MAPS_URL", "GOOGLE_REVIEW_URL"): monkeypatch.setenv(k, "")   # để monkeypatch trả lại như cũ sau bài
    gm, gr = "https://maps.app.goo.gl/VIDUthu", "https://g.page/r/VIDUthu/review"
    out, kind = daily_update.xuat_web({"SITE_URL": "https://vidu.vn", "GOOGLE_MAPS_URL": gm, "GOOGLE_REVIEW_URL": gr}, server["url"], "24/11/2026", out=str(tmp_path / "dist"))
    home = (out / "index.html").read_text(encoding="utf-8")
    assert f'id="fgr" href="{gr}"' in home and f'id="gr" href="{gr}"' in home, "có nút Đánh giá shop trên Google"
    assert f'data-map="" href="{gm}"' in home or f'href="{gm}"' in home, "Chỉ đường mở đúng hồ sơ Google Maps"
    assert f'"sameAs":["https://www.facebook.com/Sport238","{gm}"]' in home, "JSON-LD nối web với hồ sơ Google"
    assert kind == "Next.js"
    assert (out / "san-pham").is_dir() and not (out / "admin").exists()
    d = json.loads((out / "products.json").read_text(encoding="utf-8"))
    assert d["updated"] == "24/11/2026" and len(d["products"]) == len(list((out / "san-pham").iterdir()))
    r = json.loads((out / "_routes.json").read_text(encoding="utf-8"))
    assert r["include"] == ["/api/luot"] and "/api/luot" in (out / "_worker.js").read_text(encoding="utf-8"), "đếm lượt: chỉ một đường dẫn chạy mã, các trang vẫn là tệp tĩnh"
    assert "https://vidu.vn/sitemap.xml" in (out / "robots.txt").read_text(encoding="utf-8")


def test_ban_html_van_mo_duoc_duong_dan_san_pham(server, tmp_path):
    """Mã QR dán ở shop và link chia sẻ dùng /san-pham/MÃ/: web đang dùng bản HTML dự phòng vẫn phải mở đúng sản phẩm."""
    out, kind = daily_update.xuat_web({"XUAT_WEB": "html"}, server["url"], "24/11/2026", out=str(tmp_path / "dist"))
    ids = [p["id"] for p in json.loads((out / "products.json").read_text(encoding="utf-8"))["products"]]
    assert all((out / "san-pham" / i / "index.html").exists() for i in ids)
    h = (out / "san-pham" / ids[0] / "index.html").read_text(encoding="utf-8")
    assert f'location.replace("/#p-{ids[0]}")' in h and "noindex" in h
    assert (out / "dat-doi" / "index.html").exists() and (out / "bang-size" / "index.html").exists()
