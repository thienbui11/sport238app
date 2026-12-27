"""Đếm lượt truy cập (sport-shop-app/tools/cloudflare/_worker.js): chạy đúng tệp đưa lên Cloudflare bằng Node, kho D1 thay bằng SQLite có sẵn trong Node."""
import json, pathlib, subprocess

GOC = pathlib.Path(__file__).resolve().parents[2]
W = GOC / "sport-shop-app" / "tools" / "cloudflare" / "_worker.js"
CHAY = r"""
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
const w = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(process.argv[1], "utf8")))).default;
const viec = JSON.parse(process.argv[2]), db = new DatabaseSync(":memory:"), that = Date.now;
// D1 giả: cùng cách gọi (prepare, bind, batch, run); batch là một giao dịch
const cau = (sql, a = []) => ({ bind: (...b) => cau(sql, b), run: async () => chay(sql, a), chay: () => chay(sql, a) });
// D1 nhận tham số đánh số ?1, ?2…; node:sqlite cần truyền theo tên
const chay = (sql, a) => { const s = db.prepare(sql), n = Object.fromEntries(a.map((v, i) => ["?" + (i + 1), v])); return { results: a.length ? s.all(n) : s.all() }; };
const D1 = { prepare: (s) => cau(s), exec: async (s) => db.exec(s), batch: async (l) => { db.exec("BEGIN"); try { const r = l.map((x) => x.chay()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
const ra = []; console.error = () => {};
for (const v of viec) {
  Date.now = () => Date.parse(v.luc ?? "2026-12-26T05:00:00Z");
  for (let i = 0; i < (v.lan ?? 1); i++) {
    const h = { "User-Agent": v.ua ?? "Mozilla/5.0 (Windows NT 10.0) Chrome/140", ...(v.cach === "GET" ? {} : { Origin: v.tu ?? "https://sport238.pages.dev" }) };
    const env = { ASSETS: { fetch: async () => new Response("tệp tĩnh"), prepare() {}, batch() {} }, ...(v.kho === false ? {} : { [v.ten ?? "LUOT"]: v.kho === "hong" ? { batch: async () => { throw new Error("D1_ERROR: quá hạn mức"); }, prepare: D1.prepare } : D1 }) };
    const r = await w.fetch(new Request("https://sport238.pages.dev" + (v.duong ?? "/api/luot"), { method: v.cach ?? "POST", headers: h }), env);
    if (i === (v.lan ?? 1) - 1) { const t = await r.text(); ra.push({ ma: r.status, dem: r.headers.get("Cache-Control"), kq: t.startsWith("{") ? JSON.parse(t) : t }); }
  }
}
Date.now = that; console.log(JSON.stringify({ ra, cot: db.prepare("SELECT name FROM pragma_table_info('luot')").all().map((x) => x.name) }));
"""


def goi(*viec):
    r = subprocess.run(["node", "--disable-warning=ExperimentalWarning", "--input-type=module", "-e", CHAY, str(W), json.dumps(viec)], capture_output=True, text=True, encoding="utf-8", timeout=30)
    assert r.returncode == 0, r.stderr[-1500:]
    return json.loads(r.stdout.strip().splitlines()[-1])


def so(k): return [k["kq"][x] for x in ("ngay", "tuan", "thang", "nam")]


def test_cong_dan_theo_ngay_tuan_thang_nam_gio_viet_nam():
    # 2026-12-26 là thứ Bảy; tuần bắt đầu thứ Hai 21/12
    k = goi({"luc": "2026-01-05T05:00:00Z", "lan": 2}, {"luc": "2026-12-02T05:00:00Z", "lan": 3}, {"luc": "2026-12-20T05:00:00Z"}, {"luc": "2026-12-21T05:00:00Z", "lan": 4},
            {"luc": "2026-12-26T05:00:00Z", "lan": 5}, {"luc": "2026-12-26T06:00:00Z", "cach": "GET"})["ra"]
    assert so(k[4]) == [5, 9, 13, 15] and so(k[5]) == [5, 9, 13, 15], "xem lại thì không cộng thêm"


def test_ngay_moi_bat_dau_luc_0_gio_viet_nam():
    k = goi({"luc": "2026-12-26T16:59:59Z", "lan": 3}, {"luc": "2026-12-26T17:00:00Z"})["ra"]
    assert so(k[0])[0] == 3 and so(k[1]) == [1, 4, 4, 4], "17:00 giờ quốc tế = 0:00 hôm sau ở Việt Nam"


def test_tuan_vat_qua_nam_moi():
    # tuần 28/12/2026 – 03/01/2027
    k = goi({"luc": "2026-12-27T05:00:00Z"}, {"luc": "2026-12-30T05:00:00Z", "lan": 2}, {"luc": "2027-01-02T05:00:00Z"})["ra"]
    assert so(k[2]) == [1, 3, 1, 1], "sang năm mới: tuần gồm cả ngày cuối năm cũ, tháng và năm đếm lại"
    assert [x["kq"]["tu"] for x in k] == ["2026-12-27"] * 3, "luôn cho biết đếm từ ngày nào"


def test_khong_tinh_may_tim_kiem_va_trang_khac():
    k = goi({}, {"ua": "Mozilla/5.0 (compatible; Googlebot/2.1)"}, {"ua": "facebookexternalhit/1.1"}, {"tu": "https://trang-khac.vn"}, {"cach": "GET"})["ra"]
    assert so(goi({"ua": "Mozilla/5.0 (Linux; Android 14; CUBOT P80) Chrome/140"})["ra"][0])[0] == 1, "điện thoại hiệu CUBOT là khách thật"
    assert [so(x)[0] for x in k] == [1] * 5 and all(x["dem"] == "no-store" for x in k)


def test_chua_bat_kho_hoac_kho_loi_thi_tra_rong_khong_bao_loi():
    k = goi({"kho": False}, {"kho": "hong"}, {}, {"duong": "/san-pham/", "cach": "GET"}, {"cach": "DELETE"})["ra"]
    assert k[0] == {"ma": 200, "dem": "no-store", "kq": {"thieu": "chua-noi-kho"}} and k[1]["ma"] == 200 and k[1]["kq"] == {"thieu": "kho-loi"}, "nói rõ thiếu gì để xem từ ngoài biết đường sửa"
    assert so(k[2]) == [1] * 4, "kho mới tinh: tự tạo bảng"
    assert k[3]["kq"] == "tệp tĩnh" and k[4]["ma"] == 405


def test_go_ten_noi_kho_khac_van_dem():
    assert so(goi({"ten": "luot"}, {"ten": "sport238_luot"})["ra"][1])[0] == 2


def test_chi_luu_ngay_va_so_luot():
    assert goi({})["cot"] == ["ngay", "so"], "không lưu địa chỉ mạng hay thông tin của khách"
