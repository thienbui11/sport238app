#!/usr/bin/env python3
"""Tự nạp ảnh sản phẩm từ thư mục chung (vd Google Drive "Ảnh sản phẩm") – chủ shop duyệt 24/12/2026.
Máy chủ quản trị (src/tudong.js) gọi khi thư mục THU_MUC_ANH có thay đổi. Tên tệp theo mã SKU như nap_anh.py, nhận cả thư mục con.

- Ảnh cũ trên web giữ nguyên, ảnh mới thêm vào sau. KHÔNG sửa, xóa, chuyển tệp trong thư mục chung.
- Mỗi tệp chỉ tự nạp một lần vào một sản phẩm/màu: ảnh đã bỏ trong trang quản trị thì không tự quay lại.
- Ghi kết quả vào DATA_DIR/anh-thu-muc.json (trang quản trị đọc để báo tệp sai tên, tệp lỗi).

Chạy tay: python tools/nap_anh_thu_muc.py "<thư mục>"   (cần SERVER_URL, ADMIN_PASSWORD trong .env)"""
import hashlib, io, json, os, pathlib, sys, time

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from daily_update import _path, load_env  # noqa: E402
from nap_anh import Admin, plan, to_webp  # noqa: E402

RAC = {"desktop.ini", "thumbs.db"}
CAP_LUU = "anh-thu-muc.json"


def doc_tep(f):
    return pathlib.Path(f).read_bytes()


def tep_trong(folder):
    """Mọi tệp trong thư mục và thư mục con, bỏ tệp ẩn, tệp tạm của Google Drive/Windows. {đường dẫn tương đối: Path}"""
    folder = pathlib.Path(folder)
    out = {}
    for f in folder.rglob("*"):
        rel = f.relative_to(folder)
        if any(x.startswith((".", "~$")) for x in rel.parts) or f.name.lower() in RAC or not f.is_file():
            continue
        out[rel.as_posix()] = f
    return out


def _doc(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _ghi(path, d):
    tam = path.with_suffix(".tmp")
    tam.write_text(json.dumps(d, ensure_ascii=False, indent=0), encoding="utf-8")
    os.replace(tam, path)


def chay(folder, data_dir, server, password):
    luu = pathlib.Path(data_dir) / CAP_LUU
    cu = _doc(luu)
    da_nap, tep_cu, tep_moi = cu.get("daNap", {}), cu.get("tep", {}), {}
    kq = {"luc": 0, "moi": 0, "tong": cu.get("tong", 0), "saiTen": [], "loi": [], "thuLai": False}
    adm = Admin(server, password)
    adm.login()
    files = tep_trong(folder)
    ten = {f: rel for rel, f in files.items()}
    groups, kq["saiTen"], khac = plan(folder, adm.products(), files)
    kq["loi"] = [[n, "không phải ảnh JPG, PNG, WEBP" + (" (ảnh HEIC của iPhone: đổi sang JPG)" if n.lower().endswith((".heic", ".heif")) else "")] for n in khac]

    for (pid, color), g in groups.items():
        key = f"{pid}:{color}" if color else pid
        them = []                                   # [(khóa đã nạp, url)]
        for _, _, f in g["files"]:
            rel, raw = ten[f], None
            try:
                st = f.stat()
                nho = tep_cu.get(rel)               # tệp không đổi thì khỏi đọc lại (Drive phải tải về mới đọc được)
                if nho and nho[:2] == [st.st_size, st.st_mtime_ns]:
                    h = nho[2]
                else:
                    raw = doc_tep(f)
                    h = hashlib.sha256(raw).hexdigest()
                tep_moi[rel] = [st.st_size, st.st_mtime_ns, h]
                k = f"{key}|{h}"
                if k in da_nap or any(k == x for x, _ in them):
                    continue
                raw = raw if raw is not None else doc_tep(f)
            except OSError:
                kq["loi"].append([rel, "chưa đọc được tệp (Drive chưa tải xong?), sẽ tự thử lại"])
                kq["thuLai"] = True
                continue
            try:
                data, _ = to_webp(io.BytesIO(raw))
            except Exception:                       # ảnh hỏng
                kq["loi"].append([rel, "không mở được ảnh (tệp hỏng hoặc không phải ảnh)"])
                continue
            them.append((k, adm.upload(data)))
        if them:
            # đọc lại ngay trước khi lưu: chủ shop có thể vừa sửa ảnh món này trong trang quản trị
            hien = adm.products().get("images", {}).get(key, [])
            moi = [u for i, (_, u) in enumerate(them) if u not in hien and u not in [x for _, x in them[:i]]]
            if moi:
                adm.set_images(pid, color, hien + moi)
            da_nap.update(them)
            kq["moi"] += len(moi)
            kq["tong"] += len(moi)
            _ghi(luu, {**cu, "daNap": da_nap})      # ghi từng món: bị ngắt giữa chừng cũng không nạp trùng
    kq["luc"] = int(time.time() * 1000)
    _ghi(luu, {**kq, "daNap": da_nap, "tep": tep_moi})
    return kq


if __name__ == "__main__":
    env = load_env()
    server = (env.get("SERVER_URL") or f"http://localhost:{env.get('PORT', '3000')}").rstrip("/")
    r = chay(sys.argv[1], _path(env, "DATA_DIR", "data"), server, env.get("ADMIN_PASSWORD", ""))
    print(f"Đã nạp {r['moi']} ảnh mới; {len(r['saiTen'])} tệp sai tên; {len(r['loi'])} tệp lỗi.")
