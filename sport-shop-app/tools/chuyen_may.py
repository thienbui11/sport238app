#!/usr/bin/env python3
"""Chuyển MÁY CHÍNH (máy chạy trang quản trị và đưa web lên mạng) sang máy khác – chủ shop yêu cầu 24/12/2026.

  Máy cũ:  bấm đúp dong-goi-chuyen-may.bat   → một tệp SPORT238-chuyen-may-….zip trên màn hình (dữ liệu, ảnh, sao lưu, .env).
           Máy cũ thành MÁY PHỤ: bỏ lệnh đưa web lên, tắt tự động, để hai máy không ghi đè web của nhau.
  Máy mới: kéo thả tệp .zip vào cai-dat-may-chinh.bat → cài thư viện, đặt dữ liệu, sửa đường dẫn, tự chạy khi bật máy.
  Đổi ý:   python tools/chuyen_may.py bat-lai   (chạy ở máy cũ) → máy cũ lại là máy chính.

Gói có mật khẩu quản trị và khóa đưa web lên: chỉ chép bằng USB hoặc mạng trong nhà, xong thì xóa.
Không đưa gì lên mạng. Dữ liệu có sẵn ở máy mới được cất vào data/truoc-chuyen-may-…, không xóa."""
import contextlib, datetime, json, os, pathlib, re, shutil, sqlite3, subprocess, sys, tempfile, urllib.request, zipfile

APP = pathlib.Path(__file__).resolve().parent.parent
TEN_GOI = "SPORT238-chuyen-may"
TEP = ["last_import.txt", "da-nhap.json", "lich-su-cap-nhat.json", "anh-da-nap.json", "anh-thu-muc.json"]
THU_MUC = ["uploads", "sao-luu"]
HOP_LE = re.compile(r"data/(shop\.db|" + "|".join(map(re.escape, TEP)) + r"|(uploads|sao-luu)/[\w-][\w.-]*)|bao-cao/cap-nhat-\d{8}-\d{6}\.html")
CONG_TAC = ["_tuDongSapo", "_tuDongSua", "_tuDongAnh"]
DAU = "#MAY_CHINH "                 # dòng .env gốc được cất sau dấu này khi máy thành máy phụ
DAU_CT = "#MAY_CHINH_CONG_TAC "
GHI_CHU = "# May nay la MAY PHU: khong dua web len mang. Muon lam may chinh lai: python tools/chuyen_may.py bat-lai"
FILE_SAPO = "SPORT 238 - File Sapo"
NODE_CAN = (22, 13)                 # bản cũ hơn chưa có sẵn node:sqlite (thử 22.12: trang quản trị không mở được)


# ---------- .env ----------
def doc_env(text):
    e = {}
    for line in text.lstrip("\ufeff").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            e.setdefault(k.strip(), v.strip().strip('"'))
    return e


def dat_env(text, doi):
    """Đặt giá trị cho các biến, giữ nguyên ghi chú và dòng khác. None = bỏ dòng đó."""
    con, out = dict(doi), []
    for line in text.lstrip("\ufeff").splitlines():
        k = line.split("=", 1)[0].strip() if "=" in line and not line.lstrip().startswith("#") else None
        if k in doi:
            if k in con and con[k] is not None: out.append(f"{k}={con[k]}")
            con.pop(k, None)
            continue
        out.append(line)
    out += [f"{k}={v}" for k, v in con.items() if v is not None]
    return "\n".join(out) + "\n"


def _doc(f): return f.read_text(encoding="utf-8-sig")


def _man_hinh_windows():
    """Chỗ thật của màn hình theo Windows (OneDrive có thể đã chuyển đi nơi khác). Không phải Windows → None."""
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders") as k:
            d = pathlib.Path(os.path.expandvars(winreg.QueryValueEx(k, "Desktop")[0]))
        return d if d.is_dir() else None
    except (ImportError, OSError):
        return None


def _cac_man_hinh(home=None):
    nha = pathlib.Path(home or pathlib.Path.home())
    return [d for d in (None if home else _man_hinh_windows(), nha / "Desktop", nha / "OneDrive" / "Desktop") if d and d.is_dir()]


def man_hinh(home=None):
    return next(iter(_cac_man_hinh(home)), pathlib.Path(home or pathlib.Path.home()))


# ---------- máy cũ ----------
def dong_goi(app, ra):
    app, ra = pathlib.Path(app), pathlib.Path(ra)
    f_env = app / ".env"
    if not f_env.exists(): raise SystemExit("Không thấy tệp .env: máy này chưa phải máy chính, không có gì để chuyển.")
    goc = _doc(f_env); env = doc_env(goc)
    if DAU_CT in goc: raise SystemExit("Máy này đã là máy phụ (đã đóng gói trước đó). Muốn đóng gói lại: chạy  python tools/chuyen_may.py bat-lai  trước.")
    data = app / (env.get("DATA_DIR") or "data")
    if not (data / "shop.db").exists(): raise SystemExit(f"Không thấy dữ liệu trong {data}.")
    goi = ra / f"{TEN_GOI}-{datetime.datetime.now():%Y%m%d-%H%M%S}.zip"
    dang_ghi = goi.with_suffix(".dang-ghi")
    with tempfile.TemporaryDirectory() as t:
        ban = pathlib.Path(t) / "shop.db"               # chép an toàn cả khi trang quản trị đang chạy
        with contextlib.closing(sqlite3.connect(data / "shop.db", timeout=20)) as a, contextlib.closing(sqlite3.connect(ban)) as b: a.backup(b)
        try:
            with zipfile.ZipFile(dang_ghi, "w", zipfile.ZIP_DEFLATED) as z:
                z.write(ban, "data/shop.db")
                for n in TEP:
                    if (data / n).is_file(): z.write(data / n, f"data/{n}")
                for d in THU_MUC:
                    for f in sorted((data / d).glob("*")):
                        if f.is_file(): z.write(f, f"data/{d}/{f.name}", zipfile.ZIP_STORED if d == "uploads" else None)
                bc = app / (env.get("BAO_CAO") or "bao-cao")
                for f in sorted(bc.glob("cap-nhat-*.html")) if bc.is_dir() else []: z.write(f, f"bao-cao/{f.name}")
                z.writestr("env.txt", goc)
                z.writestr("goi.json", json.dumps({"loai": TEN_GOI, "luc": f"{datetime.datetime.now():%d/%m/%Y %H:%M}"}))
            os.replace(dang_ghi, goi)
        except BaseException:
            dang_ghi.unlink(missing_ok=True)
            raise
    # Gói xong rồi mới cho máy này thành máy phụ. Công tắc ghi thẳng vào cơ sở dữ liệu: trang quản trị đang chạy ngừng tự động ngay.
    with contextlib.closing(sqlite3.connect(data / "shop.db", timeout=20)) as c, c:
        cu = dict(c.execute("SELECT key,value FROM settings WHERE key IN (?,?,?)", CONG_TAC))
        c.executemany("INSERT INTO settings(key,value) VALUES(?,'false') ON CONFLICT(key) DO UPDATE SET value='false'", [(k,) for k in CONG_TAC])
    f_env.write_text(dat_env(goc, {"DEPLOY_CMD": "", "TU_DONG": "0"}) + "\n".join([GHI_CHU, DAU_CT + json.dumps(cu), *(DAU + x for x in goc.splitlines())]) + "\n", encoding="utf-8")
    return goi


def bat_lai(app):
    """Máy phụ trở lại làm máy chính: trả .env và công tắc như trước khi đóng gói."""
    app = pathlib.Path(app); f_env = app / ".env"
    ds = _doc(f_env).splitlines() if f_env.exists() else []
    ct = next((x[len(DAU_CT):] for x in ds if x.startswith(DAU_CT)), None)
    if ct is None: raise SystemExit("Máy này không phải máy phụ, không cần bật lại.")
    goc = "\n".join(x[len(DAU):] for x in ds if x.startswith(DAU)) + "\n"
    with contextlib.closing(sqlite3.connect(app / (doc_env(goc).get("DATA_DIR") or "data") / "shop.db", timeout=20)) as c, c:
        c.execute("DELETE FROM settings WHERE key IN (?,?,?)", CONG_TAC)
        c.executemany("INSERT INTO settings(key,value) VALUES(?,?)", json.loads(ct).items())
    f_env.write_text(goc, encoding="utf-8")


# ---------- máy mới ----------
def tim_goi(home=None):
    ds = [f for d in [*_cac_man_hinh(home), pathlib.Path(home or pathlib.Path.home()) / "Downloads"] if d.is_dir() for f in d.glob(TEN_GOI + "-*.zip")]
    return max(ds, key=lambda f: f.name, default=None)


def _dang_chay(cong):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{cong}/api/config", timeout=3): return True
    except Exception:
        return False


def _tuyet_doi(p): return bool(re.match(r"[A-Za-z]:[\\/]|[\\/]", p))


def _sang_may_nay(p, home):
    """C:\\Users\\Admin\\Desktop\\X (máy cũ) → <thư mục người dùng máy này>/Desktop/X."""
    m = re.match(r"[A-Za-z]:[\\/]Users[\\/][^\\/]+[\\/](.+)", p, re.I)
    return pathlib.Path(home, *re.split(r"[\\/]+", m.group(1).rstrip("\\/"))) if m else pathlib.Path(p)


def _sua_env(goc, home=None):
    env, doi, luu_y, nha = doc_env(goc), {}, [], pathlib.Path(home or pathlib.Path.home())
    if env.get("DATA_DIR"): doi["DATA_DIR"] = None
    for k in ("INBOX", "BAO_CAO", "THU_MUC_XUAT", "NHAT_KY", "PYTHON"):
        if _tuyet_doi(env.get(k, "")): doi[k] = ""
    sapo = env.get("TAI_VE", "")
    if _tuyet_doi(sapo):
        d = _sang_may_nay(sapo, nha)
        if not d.is_dir():
            d = man_hinh(home) / FILE_SAPO; d.mkdir(exist_ok=True)
        doi["TAI_VE"] = str(d); luu_y.append(f"Thư mục file Sapo trên máy này: {d}")
    anh = env.get("THU_MUC_ANH", "")
    if _tuyet_doi(anh):
        d = _sang_may_nay(anh, nha)
        doi["THU_MUC_ANH"] = str(d) if d.is_dir() else ""
        luu_y.append(f"Thư mục ảnh chung: {d}" if d.is_dir() else "Chưa thấy thư mục ảnh chung nên đang tắt. Cài Google Drive xong thì điền lại THU_MUC_ANH trong .env (HUONG-DAN-MAY-KHAC.md).")
    if not env.get("DEPLOY_CMD"): luu_y.append("Máy cũ chưa có lệnh đưa web lên (DEPLOY_CMD), xem HUONG-DAN-DUA-LEN-MANG.md.")
    elif "wrangler" in env["DEPLOY_CMD"] and not env.get("CLOUDFLARE_API_TOKEN"):
        luu_y.append("CẦN LÀM: đăng nhập Cloudflare một lần trên máy này, mở PowerShell gõ:  npx.cmd wrangler login")
    return dat_env(goc, doi), luu_y


def kiem_goi(app, goi, dang_chay=_dang_chay):
    """Gói đúng, trang quản trị trên máy này đang tắt → trả nội dung .env của máy cũ. Không đổi gì."""
    f_env = pathlib.Path(app) / ".env"
    try:
        with zipfile.ZipFile(goi) as z:
            if json.loads(z.read("goi.json")).get("loai") != TEN_GOI or z.testzip(): raise ValueError
            goc = z.read("env.txt").decode("utf-8-sig")
    except (zipfile.BadZipFile, KeyError, ValueError):
        raise SystemExit("Tệp này không phải gói chuyển máy SPORT 238, hoặc chép bị hỏng. Hãy chép lại từ máy cũ.")
    cong = {doc_env(goc).get("PORT") or "3000", (doc_env(_doc(f_env)).get("PORT") if f_env.exists() else "") or "3000"}
    if any(dang_chay(c) for c in cong):
        raise SystemExit("Trang quản trị đang chạy trên máy này. Hãy mở PowerShell trong thư mục sport-shop-app, gõ:  powershell -ExecutionPolicy Bypass -File cai-dat-tu-chay.ps1 -Go  rồi khởi động lại máy và làm lại bước này.")
    return goc


def mo_goi(app, goi, home=None, dang_chay=_dang_chay):
    app = pathlib.Path(app)
    data, f_env = app / "data", app / ".env"
    data.mkdir(parents=True, exist_ok=True)
    goc = kiem_goi(app, goi, dang_chay)
    with tempfile.TemporaryDirectory(dir=data, prefix="mo-goi-") as t:
        t = pathlib.Path(t)
        with zipfile.ZipFile(goi) as z:
            for n in z.namelist():
                if HOP_LE.fullmatch(n):                 # chỉ nhận đúng các tệp của gói, không cho ghi ra ngoài
                    f = t / n; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(z.read(n))
        with contextlib.closing(sqlite3.connect(t / "data" / "shop.db")) as c:
            if c.execute("PRAGMA integrity_check").fetchone()[0] != "ok": raise SystemExit("Dữ liệu trong gói bị hỏng. Hãy đóng gói lại ở máy cũ.")
            sp = c.execute("SELECT COUNT(*) FROM products WHERE active=1").fetchone()[0]
            anh = [u for (u,) in c.execute("SELECT url FROM images")]
        thieu = sum(1 for u in anh if u.startswith("/uploads/") and not (t / "data" / u.lstrip("/")).is_file())
        cat = data / f"truoc-chuyen-may-{datetime.datetime.now():%Y%m%d-%H%M%S}"
        co = [data / n for n in ["shop.db", "shop.db-wal", "shop.db-shm", *TEP, *THU_MUC] if (data / n).exists()]
        if co or f_env.exists():
            cat.mkdir()
            for f in co: shutil.move(str(f), str(cat / f.name))
            if f_env.exists(): shutil.move(str(f_env), str(cat / "env-cu.txt"))
        for f in (t / "data").iterdir(): shutil.move(str(f), str(data / f.name))
        if (t / "bao-cao").is_dir(): shutil.copytree(t / "bao-cao", app / "bao-cao", dirs_exist_ok=True)
    moi, luu_y = _sua_env(goc, home)
    f_env.write_text(moi, encoding="utf-8")
    if thieu: luu_y.append(f"{thieu} ảnh có trong danh sách nhưng thiếu tệp (đã thiếu từ máy cũ).")
    return {"sp": sp, "anh": len(anh), "thieu_anh": thieu, "luu_y": luu_y, "cat": str(cat) if cat.exists() else ""}


def cai_dat(app, goi):
    """Máy mới: kiểm tra công cụ → thư viện → mở gói → tự chạy khi bật máy. Mở gói sau cùng để lỗi mạng thì chưa đổi gì."""
    if goi is None or not pathlib.Path(goi).is_file(): raise SystemExit("Chưa thấy gói chuyển máy. Kéo thả tệp SPORT238-chuyen-may-….zip vào cai-dat-may-chinh.bat (hoặc để tệp ngoài màn hình).")
    node = shutil.which("node")
    v = subprocess.run([node, "-v"], capture_output=True, text=True).stdout.strip() if node else ""
    if tuple(int(x) for x in re.findall(r"\d+", v)[:2]) < NODE_CAN: raise SystemExit(f"Máy cần Node.js {NODE_CAN[0]}.{NODE_CAN[1]} trở lên (đang có: {v or 'chưa cài'}). Mở PowerShell gõ:  winget install OpenJS.NodeJS.LTS  rồi mở lại cửa sổ và làm lại.")
    kiem_goi(app, goi)
    print("1/4 Cài thư viện Python …", flush=True)
    if subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--disable-pip-version-check", "--no-warn-script-location", "pandas", "openpyxl", "pillow", "segno"]).returncode: raise SystemExit("Cài thư viện Python bị lỗi. Kiểm tra mạng rồi làm lại.")
    print("2/4 Cài thư viện giao diện web (vài phút) …", flush=True)
    front = pathlib.Path(app).parent / "sport-shop-next" / "frontend"
    if subprocess.run("npm ci --no-audit --no-fund", cwd=front, shell=True).returncode: raise SystemExit("Cài thư viện giao diện bị lỗi. Kiểm tra mạng rồi làm lại (thiếu phần này web sẽ lên bằng giao diện dự phòng).")
    print("3/4 Đặt dữ liệu của shop …", flush=True)
    r = mo_goi(app, goi)
    print("4/4 Tự chạy trang quản trị khi bật máy …", flush=True)
    if os.name == "nt":
        if subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(pathlib.Path(app) / "cai-dat-tu-chay.ps1")]).returncode:
            r["luu_y"].append("Chưa đặt được tự chạy khi bật máy: bấm chuột phải cai-dat-tu-chay.ps1 → Run with PowerShell.")
    print(f"\nXONG. Máy này là máy chính: {r['sp']} sản phẩm đang bán, {r['anh']} ảnh.")
    if r["cat"]: print(f"Dữ liệu cũ trên máy này được cất ở: {r['cat']}")
    for x in r["luu_y"]: print(" - " + x)
    print("Mở biểu tượng \"SPORT 238 - Quan tri\" trên màn hình, đăng nhập bằng mật khẩu như ở máy cũ, xem lại rồi bấm \"Cập nhật web\".")
    print("Xong hết thì XÓA tệp gói .zip (trong đó có mật khẩu).")
    return r


def main(a):
    viec = a[0] if a else ""
    if viec == "dong-goi":
        print("Đóng gói dữ liệu để chuyển sang máy khác.\nXong bước này, máy này KHÔNG đưa web lên mạng nữa (đổi ý thì bật lại được).")
        if "--dong-y" not in a and input("Gõ c rồi Enter để làm: ").strip().lower() not in ("c", "co", "có"): print("Chưa làm gì."); return 0
        g = dong_goi(APP, man_hinh())
        print(f"\nXONG: {g}\n - Chép tệp này sang máy mới bằng USB. Tệp có mật khẩu: không gửi qua Zalo, email.\n"
              " - KHỞI ĐỘNG LẠI máy này để trang quản trị ở đây ngừng hẳn việc đưa web lên.\n - Từ giờ không sửa hàng ở máy này nữa, phần sửa sẽ không sang máy mới.")
    elif viec == "cai-dat":
        cai_dat(APP, a[1] if len(a) > 1 and a[1] else tim_goi())
    elif viec == "bat-lai":
        bat_lai(APP)
        print("Máy này lại là máy chính. Khởi động lại máy để có tác dụng. Nhớ tắt trang quản trị ở máy kia, chỉ một máy được đưa web lên.")
    else:
        print(__doc__); return 1
    return 0


if __name__ == "__main__":
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"): s.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
