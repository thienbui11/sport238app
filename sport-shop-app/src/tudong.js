"use strict";
/* Cập nhật web ngay trong trang quản trị (chủ shop duyệt Q1–Q3, Q5, Q7 ngày 26/11/2026). Không cần thư viện ngoài.
   - Q1 start(): chạy tools/daily_update.py (đã có: lấy file Sapo, kiểm tra, sao lưu, nhập, báo cáo, xuất, đưa lên mạng); nhật ký trực tiếp.
   - Q2 theo dõi thư mục Tải về: có file Sapo mới (đã tải xong) thì tự chạy. File đã thử mà bị dừng thì không tự thử lại.
   - Q3 onEdit(): sửa trong trang quản trị xong, chờ một lúc không sửa nữa thì tự đưa lên web (gom nhiều lần sửa).
   - Q5 backups()/restore(): danh sách bản sao lưu (data/sao-luu), quay lại ngay, sao lưu dữ liệu hiện tại trước.
   - quetAnh(): theo dõi thư mục ảnh chung THU_MUC_ANH (vd Google Drive), có ảnh mới thì chạy tools/nap_anh_thu_muc.py (24/12/2026).
   - Q7 lanUrls()/qrSvg(): địa chỉ mở trang quản trị bằng điện thoại cùng Wi-Fi.
   Mặc định tự động BẬT với dữ liệu thật của shop (không đặt DATA_DIR), TẮT với dữ liệu thử; đặt TU_DONG=1/0 để ép. */
const { spawn, spawnSync } = require("child_process");
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

const APP = path.join(__dirname, "..");
const rel = (v, d) => { const p = v || d; return path.isAbsolute(p) ? p : path.join(APP, p); };
const MAU_FILE = /^danh_sach_san_pham.*\.xlsx$/i;
const stamp = (d = new Date()) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}`;

module.exports = function tuDong(db, { port, password }) {
  const env = process.env;
  const SAO_LUU = path.join(db.DATA, "sao-luu");
  const BAO_CAO = rel(env.BAO_CAO, "bao-cao");
  const LICH_SU = path.join(db.DATA, "lich-su-cap-nhat.json");
  const taiVe = () => { const t = (env.TAI_VE ?? "").trim(); return t.toLowerCase() === "khong" ? "" : t || path.join(os.homedir(), "Downloads"); };
  // Thư mục RIÊNG cho file Sapo (đặt TAI_VE, vd "SPORT 238 - File Sapo" ngoài màn hình): mọi file bỏ vào đều là cố ý,
  // nên nhận cả file cũ/đổi tên (MAU_FILE=*.xlsx). Thư mục Tải về chung: chỉ nhận file tên Sapo, xuất trong 24 giờ.
  const thuMucRieng = !!(env.TAI_VE ?? "").trim();
  const globRe = (g) => new RegExp("^" + g.split("").map((c) => (c === "*" ? ".*" : c === "?" ? "." : c.replace(/[.+^${}()|[\]\\/]/g, "\\$&"))).join("") + "$", "i");
  const mau = (env.MAU_FILE || "").trim() ? globRe(env.MAU_FILE.trim()) : MAU_FILE;
  const moiNhat = (st) => Math.max(st.mtimeMs, st.birthtimeMs || 0);   // chép file vào thư mục: giờ tạo = lúc chép
  const macDinh = env.TU_DONG === "1" ? true : env.TU_DONG === "0" ? false : !env.DATA_DIR;
  const CHO_MS = +env.TU_DONG_CHO_MS || 120000;     // Q3: chờ 2 phút không sửa nữa mới đưa lên
  const QUET_MS = +env.TU_DONG_MS || 30000;         // Q2: xem thư mục Tải về mỗi 30 giây

  const caiDat = () => ({
    sapo: (db.getSetting("tuDongSapo") ?? String(macDinh)) === "true",
    sua: (db.getSetting("tuDongSua") ?? String(macDinh)) === "true",
    anh: (db.getSetting("tuDongAnh") ?? String(macDinh)) === "true",
  });
  const docLichSu = () => { try { return JSON.parse(fs.readFileSync(LICH_SU, "utf8")); } catch { return []; } };
  const ghiLichSu = (e) => { const a = [e, ...docLichSu()].slice(0, 100); fs.writeFileSync(LICH_SU, JSON.stringify(a, null, 1)); };

  // ---------- tìm Python ----------
  let PY = null;
  const python = () => {
    if (PY) return PY;
    for (const c of [env.PYTHON, "py", "python", "python3"].filter(Boolean)) {
      try { if (spawnSync(c, ["--version"], { timeout: 10000 }).status === 0) return (PY = c); } catch { /* thử cái khác */ }
    }
    return null;
  };

  // ---------- Q1: chạy một lần cập nhật ----------
  let job = null, cho = null, choTimer = null, chayLai = false;
  const LOAI = { sapo: "Cập nhật web (file Sapo + đưa lên)", "tai-len": "Cập nhật web (file Sapo tải lên từ trang quản trị)", web: "Đưa phần vừa sửa lên web", "tu-dong": "Tự động: có file Sapo mới", "khoi-phuc": "Đưa dữ liệu vừa quay lại lên web" };

  function start(loai = "sapo", { force = false } = {}) {
    if (job) return { error: "dang_chay" };
    const py = python();
    if (!py) return { error: "khong_co_python" };
    if (choTimer) { clearTimeout(choTimer); choTimer = null; }
    cho = null;                                     // lần chạy này xuất dữ liệu mới nhất nên gồm luôn phần đang chờ
    const args = [path.join("tools", "daily_update.py"), ...(["sapo", "tu-dong", "tai-len"].includes(loai) ? ["--tu-dong"] : ["--export-only"]), ...(force ? ["--force"] : [])];
    const j = job = { loai, ten: LOAI[loai] + (force ? " – nhập dù số SP giảm" : ""), batDau: Date.now(), log: [], baoCao: "", file: "", lyDo: "" };
    const p = spawn(py, args, {
      cwd: APP, windowsHide: true,
      env: { ...env, ADMIN_PASSWORD: password, SERVER_URL: `http://127.0.0.1:${port}`, DATA_DIR: db.DATA, PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1", PYTHONWARNINGS: "ignore" },
    });
    let buf = "";
    const onData = (d) => {
      buf += d.toString("utf8");
      const lines = buf.split(/\r?\n/); buf = lines.pop();
      for (const raw of lines) {
        const l = raw.replace(/^\[\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\] /, "").trimEnd();
        if (!l || /^npm (notice|warn)/.test(l) || /Warning: |^\s*warn\(/.test(l)) continue;   // bỏ cảnh báo kỹ thuật
        j.log.push(l); if (j.log.length > 400) j.log.shift();
        let m;
        if ((m = l.match(/Báo cáo: (.+\.html)\s*$/))) j.baoCao = path.basename(m[1]);
        if ((m = l.match(/^Kiểm tra (.+?) …/))) j.file = m[1];
        if ((m = l.match(/^(DỪNG, CHƯA NHẬP: .*|FILE KHÔNG DÙNG ĐƯỢC.*|KHÔNG ĐĂNG NHẬP ĐƯỢC.*|Thiếu ADMIN_PASSWORD.*)$/))) j.lyDo = m[1];
        if ((m = l.match(/^Thay đổi: (.*?)\. Báo cáo:/))) j.tomTat = m[1];
      }
    };
    p.stdout.on("data", onData); p.stderr.on("data", onData);
    const giet = setTimeout(() => { j.log.push("Quá 20 phút chưa xong, dừng lại."); p.kill(); }, 20 * 60000);
    p.on("close", (code) => {
      clearTimeout(giet); onData("\n");
      const s = j.log.join("\n");
      const ketQua = code === 0 ? (/Đưa lên hosting thành công/.test(s) ? "ok" : /THẤT BẠI/.test(s) ? "loi" : "chua-dua-len") : code === 3 ? "dung" : "loi";
      const e = { luc: Date.now(), giay: Math.round((Date.now() - j.batDau) / 1000), loai: j.loai, ten: j.ten, ketQua, tomTat: j.tomTat || "", baoCao: j.baoCao, file: j.file, lyDo: j.lyDo || (ketQua === "loi" ? j.log.slice(-3).join(" | ") : ""), log: j.log.slice(-60) };
      ghiLichSu(e);
      job = null;
      if (chayLai) { chayLai = false; henDuaLen(5000); }
    });
    p.on("error", (err) => { j.log.push("Không chạy được công cụ cập nhật: " + err.message); });
    return { ok: true };
  }

  // ---------- Tải file Sapo lên từ trang quản trị (24/12/2026): để vào inbox rồi chạy như Q1 (kiểm tra, sao lưu, báo cáo) ----------
  function nhanFileSapo(ten, buf) {
    if (job) return { error: "dang_chay" };
    if (buf.length < 100 || buf.readUInt32BE(0) !== 0x504b0304) return { error: "not_xlsx" };     // .xlsx là tệp zip: "PK\x03\x04"
    const sach = String(ten || "").split(/[\\/]/).pop().replace(/\.xlsx$/i, "").replace(/[<>:"|?*\u0000-\u001f]/g, " ").replace(/^[\s.~$]+|[\s.]+$/g, "").slice(0, 100) || "file-sapo";
    const inbox = rel(env.INBOX, "inbox"), f = path.join(inbox, sach + ".xlsx");
    fs.mkdirSync(inbox, { recursive: true });
    fs.writeFileSync(f, buf);
    const r = start("tai-len");
    if (r.error) fs.rmSync(f, { force: true });
    return r;
  }

  // ---------- Q3: sửa xong tự đưa lên ----------
  function henDuaLen(ms = CHO_MS) {
    if (choTimer) clearTimeout(choTimer);
    cho = { luc: Date.now() + ms };
    choTimer = setTimeout(() => {
      choTimer = null;
      if (job) { chayLai = true; return; }
      start("web");
    }, ms);
  }
  function onEdit(nguon) {
    if (nguon === "import") anhXemLai();            // hàng vừa nhập có thể có mã mới khớp với ảnh đã bỏ sẵn vào thư mục
    if (job && nguon === "import") return;          // chính lần cập nhật đang chạy nhập file Sapo: nó sẽ tự xuất web sau đó
    if (!caiDat().sua) { cho = cho || { luc: 0 }; return; }   // tắt tự động: chỉ ghi nhận "có thay đổi chưa lên web"
    if (job) { chayLai = true; cho = { luc: 0 }; return; }
    henDuaLen();
  }

  // ---------- Q2: theo dõi thư mục Tải về ----------
  const daNhap = () => { try { return JSON.parse(fs.readFileSync(path.join(db.DATA, "da-nhap.json"), "utf8")); } catch { return {}; } };
  const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
  const batDauLuc = Date.now();
  let truoc = null;                                   // lần quét trước: {f, size, mtime} – cùng cỡ 2 lần liền = đã tải xong
  const daThu = new Set();                            // file đã tự thử (bị dừng/lỗi) – không tự thử lại
  function quet() {
    try {
      if (!caiDat().sapo || job) return;
      const dir = taiVe();
      if (!dir || !fs.existsSync(dir)) return;
      const files = fs.readdirSync(dir).filter((n) => mau.test(n) && !n.startsWith("~$"))
        .map((n) => { const f = path.join(dir, n), st = fs.statSync(f); return st.isFile() ? { f, size: st.size, mtime: moiNhat(st) } : null; })
        .filter(Boolean).sort((a, b) => b.mtime - a.mtime);
      const moi = files[0];
      if (!moi || (!thuMucRieng && moi.mtime < batDauLuc - 24 * 36e5)) { truoc = null; return; }   // Tải về chung: chỉ file xuất trong 24 giờ qua
      const on = truoc && truoc.f === moi.f && truoc.size === moi.size && truoc.mtime === moi.mtime;
      truoc = moi;
      if (!on || moi.size === 0) return;
      const h = sha256(moi.f);
      if (daThu.has(h) || daNhap()[h]) return;
      daThu.add(h);
      start("tu-dong");
    } catch { /* file đang ghi dở: lần sau quét lại */ }
  }
  const quetTimer = setInterval(quet, QUET_MS); quetTimer.unref?.();

  // ---------- Thư mục ảnh chung (THU_MUC_ANH, vd thư mục Google Drive "Ảnh sản phẩm") ----------
  const THU_MUC_ANH = (env.THU_MUC_ANH || "").trim();
  const ANH_JSON = path.join(db.DATA, "anh-thu-muc.json");
  const THU_LAI_MS = 10 * 60000;
  const docAnh = () => { try { return JSON.parse(fs.readFileSync(ANH_JSON, "utf8")); } catch { return {}; } };
  const gonAnh = ({ luc = 0, moi = 0, tong = 0, saiTen = [], loi = [] }) => ({ luc, moi, tong, soSaiTen: saiTen.length, saiTen: saiTen.slice(0, 100), soLoi: loi.length, loi: loi.slice(0, 100) });
  let kqAnh = gonAnh(docAnh()), anhChay = false, anhLoi = "", anhTruoc = null, anhXong = null, anhThuLaiLuc = 0, anhXemLaiSau = false;
  function anhXemLai() { anhXong = null; anhThuLaiLuc = 0; if (anhChay) anhXemLaiSau = true; }
  function dauVetAnh() {                              // danh sách tệp + cỡ + giờ sửa: đổi = có ảnh mới, đổi tên, thay ảnh
    return fs.readdirSync(THU_MUC_ANH, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && !path.relative(THU_MUC_ANH, path.join(e.parentPath, e.name)).split(path.sep).some((x) => x.startsWith(".")))
      .map((e) => { const f = path.join(e.parentPath, e.name), st = fs.statSync(f); return `${f}|${st.size}|${st.mtimeMs}`; }).sort().join("\n");
  }
  function quetAnh() {
    try {
      if (!THU_MUC_ANH || anhChay || job || !caiDat().anh || !fs.existsSync(THU_MUC_ANH)) return;
      const v = dauVetAnh(), on = v === anhTruoc;     // giống nhau 2 lần xem liền = Drive đã chép xong
      anhTruoc = v;
      if (!on) anhThuLaiLuc = 0;                      // thư mục vừa thay đổi: không cần đợi hết 10 phút thử lại
      if (!on || v === anhXong || Date.now() < anhThuLaiLuc) return;
      napAnh(v);
    } catch { /* tệp đang chép dở: lần sau xem lại */ }
  }
  function napAnh(v) {
    const py = python();
    if (!py) { anhLoi = "Máy chưa cài Python nên chưa tự nạp được ảnh."; anhThuLaiLuc = Date.now() + THU_LAI_MS; return; }
    anhChay = true; anhXemLaiSau = false;
    let ra = "";
    const p = spawn(py, [path.join("tools", "nap_anh_thu_muc.py"), THU_MUC_ANH], {
      cwd: APP, windowsHide: true,
      env: { ...env, ADMIN_PASSWORD: password, SERVER_URL: `http://127.0.0.1:${port}`, DATA_DIR: path.resolve(db.DATA), PYTHONIOENCODING: "utf-8" },
    });
    const nhan = (d) => { ra = (ra + d.toString("utf8")).slice(-4000); };
    p.stdout.on("data", nhan); p.stderr.on("data", nhan);
    const giet = setTimeout(() => p.kill(), 60 * 60000);
    let xong = false;
    const ket = (code) => {
      if (xong) return;
      xong = true; clearTimeout(giet); anhChay = false;
      const d = docAnh();
      if (code === 0) { kqAnh = gonAnh(d); anhLoi = ""; }
      else { anhLoi = "Chưa nạp được ảnh, 10 phút nữa tự thử lại."; console.error("Nạp ảnh từ thư mục chung bị lỗi:\n" + ra); }
      if (anhXemLaiSau) return;                       // vừa nhập hàng/quay lại bản cũ lúc đang nạp: lần quét tới chạy lại
      if (code === 0 && !d.thuLai) anhXong = v; else anhThuLaiLuc = Date.now() + THU_LAI_MS;
    };
    p.on("close", ket); p.on("error", (e) => { ra += e.message; ket(1); });
  }
  const quetAnhTimer = setInterval(quetAnh, QUET_MS); quetAnhTimer.unref?.();
  /** Quay lại bản sao lưu làm mất ảnh nạp sau lúc sao lưu: xóa dấu "đã nạp" của đúng các ảnh đó để nạp lại (ảnh chủ shop tự bỏ thì vẫn bỏ). */
  function anhSauKhoiPhuc(truoc, sau) {
    if (!THU_MUC_ANH) return;
    const d = docAnh();
    for (const [k, url] of Object.entries(d.daNap || {})) {
      const key = k.slice(0, k.lastIndexOf("|"));
      if ((truoc[key] || []).includes(url) && !(sau[key] || []).includes(url)) delete d.daNap[k];
    }
    if (d.daNap) fs.writeFileSync(ANH_JSON, JSON.stringify(d));
    anhXemLai();
  }
  const trangThaiAnh = () => (THU_MUC_ANH ? { thuMuc: THU_MUC_ANH, co: fs.existsSync(THU_MUC_ANH), bat: caiDat().anh, dangChay: anhChay, loiChay: anhLoi, ...kqAnh } : null);

  // ---------- Q5: bản sao lưu ----------
  const TEN_BK = /^shop-(\d{8})-(\d{6})-[\w-]+\.db$/;
  function backups() {
    if (!fs.existsSync(SAO_LUU)) return [];
    return fs.readdirSync(SAO_LUU).filter((n) => TEN_BK.test(n)).sort().reverse().map((n) => {
      const [, d, t] = n.match(TEN_BK);
      let soSp = null;
      try { const x = new DatabaseSync(path.join(SAO_LUU, n), { readOnly: true }); soSp = x.prepare("SELECT COUNT(*) n FROM products WHERE active=1").get().n; x.close(); } catch { /* bản hỏng */ }
      return { ten: n, luc: `${d.slice(6)}/${d.slice(4, 6)}/${d.slice(0, 4)} ${t.slice(0, 2)}:${t.slice(2, 4)}`, soSp, loai: /truoc-khoi-phuc/.test(n) ? "Trước khi quay lại" : /truoc-nhap/.test(n) ? "Trước khi nhập file Sapo" : "Sao lưu" };
    });
  }
  function restore(ten) {
    if (job || anhChay) return { error: "dang_chay" };
    if (!TEN_BK.test(ten || "") || !fs.existsSync(path.join(SAO_LUU, ten))) return { error: "khong_co" };
    fs.mkdirSync(SAO_LUU, { recursive: true });
    const truocKp = `shop-${stamp()}-truoc-khoi-phuc.db`;
    db.backupTo(path.join(SAO_LUU, truocKp));
    const anhTruocKp = db.catalog(true).images;
    db.restoreFrom(path.join(SAO_LUU, ten));
    anhSauKhoiPhuc(anhTruocKp, db.catalog(true).images);
    const b = backups().find((x) => x.ten === ten);
    ghiLichSu({ luc: Date.now(), giay: 0, loai: "khoi-phuc", ten: `Quay lại dữ liệu lúc ${b ? b.luc : ten}`, ketQua: "ok", tomTat: `${b?.soSp ?? "?"} sản phẩm đang bán. Dữ liệu trước đó giữ ở ${truocKp}`, baoCao: "", file: "", lyDo: "", log: [] });
    onEdit();
    return { ok: true, truoc: truocKp };
  }

  // ---------- Q7: mở bằng điện thoại cùng Wi-Fi ----------
  function lanUrls() {
    const out = [];
    for (const list of Object.values(os.networkInterfaces())) for (const a of list || [])
      if (a.family === "IPv4" && !a.internal && !/^169\.254\./.test(a.address)) out.push(`http://${a.address}:${port}/admin`);
    return out;
  }
  const qrCache = new Map();
  function qrSvg(text) {
    if (qrCache.has(text)) return qrCache.get(text);
    let svg = null;
    const py = python();
    if (py) try {
      const r = spawnSync(py, ["-c", "import segno,sys;sys.stdout.write(segno.make(sys.argv[1],error='m').svg_inline(scale=1,border=2,omitsize=True))", text], { timeout: 20000 });
      if (r.status === 0 && /^<svg/.test(String(r.stdout))) svg = String(r.stdout);
    } catch { /* không có segno: chỉ hiện địa chỉ */ }
    qrCache.set(text, svg);
    return svg;
  }

  function status() {
    const ls = docLichSu();
    return {
      chay: job ? { ten: job.ten, loai: job.loai, batDau: job.batDau, log: job.log.slice(-80) } : null,
      cuoi: ls[0] || null, cho, caiDat: caiDat(),
      coDuaLen: !!(env.DEPLOY_CMD || "").trim(), web: (env.SITE_URL || "").trim(), taiVe: taiVe(), anh: trangThaiAnh(),
    };
  }
  function setCaiDat(o) {
    if (typeof o.sapo === "boolean") db.setSetting("tuDongSapo", o.sapo);
    if (typeof o.sua === "boolean") db.setSetting("tuDongSua", o.sua);
    if (typeof o.anh === "boolean") db.setSetting("tuDongAnh", o.anh);
    if (caiDat().sua && cho && !choTimer && !job) henDuaLen();    // vừa bật lại mà đang có thay đổi chưa lên
    return caiDat();
  }
  const baoCao = (ten) => (/^cap-nhat-\d{8}-\d{6}\.html$/.test(ten || "") ? path.join(BAO_CAO, ten) : null);

  return { start, nhanFileSapo, status, onEdit, setCaiDat, lichSu: docLichSu, backups, restore, lanUrls, qrSvg, baoCao, quet };
};
