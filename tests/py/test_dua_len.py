"""Đưa web lên mạng: báo "thành công" thì web chính phải thật sự đổi (25/12/2026: lệnh thiếu --branch=dev, máy đang ở nhánh git khác
→ wrangler đưa lên bản xem thử, trả mã 0, trang quản trị báo thành công trong khi web chính vẫn là bản cũ).
"Cloudflare" giả là một thư mục + máy chủ tạm trên máy này, KHÔNG đưa gì lên mạng thật."""
import functools, http.server, sys, threading

import pytest

import daily_update as du
from test_tu_dong import Srv

# Giống wrangler pages deploy: nhánh = --branch, không có thì nhánh git hiện tại (ở đây là main); chỉ nhánh dev mới là web chính. Luôn trả mã 0.
WRANGLER_GIA = '''import pathlib, shutil, sys
mang, a = pathlib.Path(sys.argv[1]), sys.argv[2:]
nhanh = "main"
for i, x in enumerate(a):
    if x.startswith("--branch"): nhanh = x.split("=", 1)[1] if "=" in x else a[i + 1]
shutil.rmtree(mang / nhanh, ignore_errors=True); shutil.copytree(sys.argv[2], mang / nhanh)
print("Deployment complete!")
'''


@pytest.fixture()
def mang(tmp_path):
    """Trả về (địa chỉ web chính, thư mục mạng, hàm tạo máy shop với DEPLOY_CMD cho trước)."""
    goc = tmp_path / "mang"; (goc / "dev").mkdir(parents=True); (goc / "dev" / "index.html").write_text("bản cũ", encoding="utf-8")
    h = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(type("H", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=str(goc / "dev")))
    threading.Thread(target=h.serve_forever, daemon=True).start()
    gia = tmp_path / "gia.py"; gia.write_text(WRANGLER_GIA, encoding="utf-8")
    mo = []

    def may(duoi, site=None, **them):
        s = Srv(tmp_path, DEPLOY_CMD=f'"{sys.executable}" "{gia}" "{goc}" "{tmp_path / "dist"}" wrangler pages deploy dist --project-name=sport238{duoi}',
                SITE_URL=site or f"http://127.0.0.1:{h.server_port}", CHO_WEB_DOI="3", **them)
        mo.append(s); return s
    yield goc, may
    for s in mo: s.close()
    h.shutdown()


def dua_len(s):
    s.post("/api/admin/cap-nhat", {"chiWeb": True}); return s.cho_xong()["cuoi"]


def test_lenh_thieu_nhanh_van_len_web_chinh(mang):
    goc, may = mang
    e = dua_len(may(""))
    assert e["ketQua"] == "ok", e["lyDo"]
    assert (goc / "dev" / "index.html").read_text(encoding="utf-8") != "bản cũ", "báo thành công mà web chính vẫn là bản cũ"


def test_len_nham_cho_thi_khong_bao_thanh_cong(mang):
    goc, may = mang
    e = dua_len(may(" --branch=thu-nghiem"))
    assert (goc / "dev" / "index.html").read_text(encoding="utf-8") == "bản cũ"
    assert e["ketQua"] == "loi" and "web chính chưa đổi" in e["lyDo"].lower(), (e["ketQua"], e["lyDo"])


def test_dung_nhanh_thi_thanh_cong(mang):
    goc, may = mang
    e = dua_len(may(" --branch=dev"))
    assert e["ketQua"] == "ok" and "đã đổi" in "\n".join(e["log"]).lower(), e


def test_khong_xem_duoc_web_thi_van_theo_ket_qua_lenh(mang):
    """Mất mạng lúc kiểm tra: không vu là lỗi, chỉ ghi rõ là chưa kiểm tra được."""
    _, may = mang
    e = dua_len(may(" --branch=dev", site="http://127.0.0.1:9"))
    assert e["ketQua"] == "ok" and "chưa kiểm tra được" in "\n".join(e["log"]).lower(), e


@pytest.mark.parametrize("cu,moi", [
    ("npx wrangler pages deploy dist --project-name=sport238", "npx wrangler pages deploy --branch=dev dist --project-name=sport238"),
    ("npx.cmd wrangler@latest pages deploy dist", "npx.cmd wrangler@latest pages deploy --branch=dev dist"),
    ("npx wrangler pages deploy dist --branch=dev", None), ("npx wrangler pages deploy dist --branch thu", None), ("rsync -a dist/ may:/web", None)])
def test_them_nhanh_dung_cho(cu, moi):
    assert du.lenh_dua_len(cu) == (moi or cu)


def test_ky_tu_la_cua_wrangler_khong_lam_hong(tmp_path):
    """Chạy theo lịch trên Windows, chỗ in chữ có thể chỉ hiểu cp1252: biểu tượng ✨ của wrangler không được làm dừng việc đưa web lên."""
    import os, subprocess
    from conftest import APP
    (tmp_path / "w.py").write_text("import sys; sys.stdout.buffer.write('✨ Deployment complete! Take a peek over at https://a1.sport238.pages.dev\\n'.encode())", encoding="utf-8")
    ma = f"import sys; sys.path.insert(0, r'{APP / 'tools'}'); import daily_update as d; r = d.chay_dua_len('\"' + sys.executable + '\" \"' + r'{tmp_path / 'w.py'}' + '\"', dict(__import__('os').environ)); print(r)"
    r = subprocess.run([sys.executable, "-c", ma], env=dict(os.environ, PYTHONIOENCODING="cp1252", PYTHONUTF8="0"), capture_output=True, text=True)
    assert "(0, ['https://a1.sport238.pages.dev'])" in r.stdout, r.stdout + r.stderr
